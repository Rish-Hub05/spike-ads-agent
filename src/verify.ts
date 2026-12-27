// Checks the AI's draft answer before anyone sees it. Plain code, no AI.
import { z } from "zod";
import { typedNumbers } from "./sandbox.ts";
import type { ToolRecord } from "./tools.ts";

export interface Evidence extends ToolRecord { id: string }

/** Some models send a list as JSON text. Read it as the list it is. */
const list = <T extends z.ZodType>(item: T) => z.preprocess((v) => {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
}, z.array(item));
const sources = list(z.string()).describe('IDs of the tool results that contain every figure in this item, for example ["T2"]');

const DRIVERS = ["click_mix", "cost_per_click", "conversion_rate"] as const;
export const answerSchema = z.object({
  headline: z.string().describe("Direct answer to the question in 1 to 3 sentences"),
  findings: list(z.object({ statement: z.string(), sources })).default([]),
  breakdown_source: z.preprocess((v) => (v === "" || v === "null" ? null : v), z.string().nullable()).default(null).describe("ID of the explain_cpa_change result to print as a contribution table, or null"),
  causes: list(z.object({
    cause: z.string(), label: z.enum(["supported", "ruled out", "cannot be determined"]),
    evidence: z.string().describe("Why this label fits, including what is missing or conflicting"), sources,
    change_event_id: z.string().nullable().default(null).describe("The account change this cause is about, or null"),
    explains: z.array(z.object({ segment: z.string().describe('A segment from explain_cpa_change. Use "ALL" for click_mix'), driver: z.enum(DRIVERS) })).default([])
      .describe("For supported causes only: the parts of the contribution table this cause can explain. Code adds them up."),
  })).default([]),
  gaps: list(z.object({ statement: z.string(), sources })).default([]).describe("Missing data, disagreements and assumptions"),
  client_message: z.preprocess((v) => v ?? "", z.string()).default("").describe("What to tell the client in plain language. Empty if not useful for this question"),
  save_as_draft: z.boolean().default(false).describe("true only if the user asked for a report draft"),
});
export type Answer = z.infer<typeof answerSchema>;

interface Leaf { value: number; path: string; row: number | null; group: string }
export type Period = [start: string, end: string];
export interface Use { id: string; row: number | null }

/** Every number a tool result contains, with the place it came from. */
function leaves(e: Evidence): Leaf[] {
  const out: Leaf[] = [];
  const typed = new Set(e.tool === "run_sql" ? typedNumbers(String(e.params.sql)) : []);
  const walk = (v: unknown, path: string, row: number | null, group: string) => {
    if (typeof v === "number") { if (!typed.has(v)) out.push({ value: v, path, row, group }); }
    // Budgets and bids are stored as text, for example "TARGET_CPA (target 30.00)".
    else if (typeof v === "string") {
      if (/(old_value|new_value)$/.test(path)) for (const n of v.match(/\d+(?:\.\d+)?/g) ?? []) out.push({ value: Number(n), path, row, group });
    } else if (Array.isArray(v)) {
      const isRows = path === "rows" || path === "by_segment", named = isRows || path === "landing_pages";
      v.forEach((x, i) => walk(x, path, isRows ? i : row, named ? String(x?.group ?? x?.segment ?? x?.campaign_name ?? "") : group));
    } else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) if (k !== "source_row_ids") walk(x, path ? `${path}.${k}` : k, row, group);
    }
  };
  walk(e.output, "", null, "");
  return out;
}

function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, out));
  return out;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
const UP = /\b(rose|risen|rises|up|increased?|grew|grown|climbed|jumped|gained)\b/gi;
const DOWN = /\b(fell|fallen|falls|dropped|down|declined?|decreased?|reduced|shrank)\b/gi;

/** The direction word that goes with a figure: the closest one in the same clause. */
function directionOf(text: string, figure: string) {
  const at = text.indexOf(figure);
  const breaks = [...text.matchAll(/[,;:](?!\d)|[()]|[.!?](?=\s|$)|\b(?:while|whereas|but|and)\b/g)];
  const from = breaks.filter((m) => m.index < at).at(-1), to = breaks.find((m) => m.index >= at + figure.length);
  const start = from ? from.index + from[0].length : 0, clause = text.slice(start, to?.index), pos = at - start;
  let best = Infinity, found: "up" | "down" | null = null;
  for (const [name, words] of [["up", UP], ["down", DOWN]] as const) {
    for (const m of clause.matchAll(words)) if (Math.abs(m.index - pos) < best) { best = Math.abs(m.index - pos); found = name; }
  }
  return found;
}
const GENERAL = /\b(would be expected|as expected|expected to|typically|usually|normally|tends? to|is known to|generally)\b/i;
const UNMEASURED = /\b(too short|too early|cannot (?:be )?(?:isolate|separate|measure|determine|tell)\w*|can't (?:isolate|separate|measure|tell)|not (?:be )?(?:measurable|separable|possible to)|not enough data|mixed with)\b/i;
const GUESS = /(?<!less )\b(probably|(?:most |very |more )?likely|presumably|perhaps|must have been)\b/i;
const REAL = /\b(?:drop|fall|decline|decrease)\b[^.]{0,30}\b(?:is|looks|appears|seems)(?: to be)? (?:real|genuine)\b/i;
const VAGUE = /\b(most of|mostly|mainly|the (?:majority|bulk) of|doubled?|doubling|halved|tripled?|quadrupled|twice|half of|(?:one|two|three)[- ](?:thirds?|quarters?|fifths?)|a (?:third|quarter|fifth) of|\w+ per ?cent)\b/i;

/** Checks one piece of text against the results it cites. Returns problems and the rows it used. */
export function checkText(text: string, cited: Evidence[], userMessage = "", periods: Period[] = []) {
  const problems: string[] = [], uses: Use[] = [];
  const quote = text.length > 90 ? `${text.slice(0, 90)}...` : text;
  let rest = text;

  // The user's own words may be quoted back.
  for (const q of text.match(/"[^"]+"|“[^”]+”/g) ?? []) if (userMessage.includes(q.slice(1, -1))) rest = rest.replace(q, " ");

  const general = rest.match(GENERAL);
  if (general) problems.push(`"${general[0]}" is general knowledge, not evidence from this account. Remove it or show the data. In: "${quote}"`);
  const guess = rest.match(GUESS);
  if (guess) problems.push(`"${guess[0]}" is a guess. Say what the data shows and what it cannot show. In: "${quote}"`);
  // "This does not prove the drop is real" is honest, so a sentence with a "not" in it is allowed.
  const real = rest.split(/(?<=[.!?])\s+/).filter((t) => !/\b(?:not|cannot|whether|if)\b|n't\b/i.test(t)).join(" ").match(REAL);
  if (real) problems.push(`"${real[0]}" claims more than the data shows. Two systems agreeing is not proof that sales fell. In: "${quote}"`);
  const vague = rest.match(VAGUE);
  if (vague) problems.push(`"${vague[0]}" is a calculation in words. Give the tool's figure instead. In: "${quote}"`);

  // Times must be shown by a cited result.
  const times = new Set(cited.flatMap((e) => strings(e.output)).flatMap((s) => s.match(/(?<!\d)\d{2}:\d{2}/g) ?? []));
  rest = rest.replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, (t) => {
    if (!times.has(t.padStart(5, "0").slice(0, 5))) problems.push(`The time ${t} is not in the cited results. In: "${quote}"`);
    return " ";
  });

  // Dates must appear in a cited result, or lie inside a period that a cited result covers.
  const texts = cited.flatMap((e) => [...strings(e.params), ...strings(e.output)]);
  const known = new Set(texts.flatMap((s) => s.match(/\d{4}-\d{2}-\d{2}/g) ?? []));
  const ranges: Period[] = [...periods, ...cited.flatMap((e) => {
    const p = { ...e.params, ...(e.output as { compared_periods?: object }).compared_periods } as Record<string, string>;
    return ([[p.start_date, p.end_date], [p.before_start, p.before_end], [p.after_start, p.after_end]] as Period[]).filter(([s, t]) => s && t);
  })];
  const years = new Set([...known, ...ranges.flat()].map((d) => d.slice(0, 4)));
  const dateOk = (d: string) => known.has(d) || ranges.some(([s, t]) => d >= s && d <= t);
  const takeDate = (match: string, month: string, day: string, year?: string) => {
    const md = `${String(MONTHS.indexOf(month.slice(0, 3).toLowerCase()) + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
    if (![...(year ? [year] : years)].some((y) => dateOk(`${y}-${md}`))) problems.push(`The date "${match}" is not in the cited results. In: "${quote}"`);
    return " ";
  };
  // Known names and IDs that contain digits ("Brand RSA #3", "acme-chg-0010") are not figures.
  for (const s of [...new Set(texts)].filter((s) => /\d/.test(s) && /[a-z]/i.test(s) && s.length > 3).sort((a, b) => b.length - a.length)) rest = rest.split(s).join(" ");
  rest = rest.replace(/\d{4}-\d{2}-\d{2}/g, (d) => { if (!dateOk(d)) problems.push(`The date ${d} is not in the cited results. In: "${quote}"`); return " "; });
  rest = rest.replace(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH}(?:,?\\s+(\\d{4}))?`, "gi"), (m, d, mo, y) => takeDate(m, mo, d, y));
  rest = rest.replace(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`, "gi"), (m, mo, d, y) => takeDate(m, mo, d, y));
  rest = rest.replace(/\bT\d+\b/g, " ");

  const all = cited.flatMap((e) => leaves(e).map((l) => ({ ...l, id: e.id })));
  const line = text.toLowerCase();
  // If the text names a group (say, one campaign), figures from the same table must come from that group's rows.
  // Very short names such as the home page "/" are ignored: they match by accident.
  const nameParts = (g: string) => g.toLowerCase().split(" | ").filter((n) => n.length > 3);
  const tableOf = (l: Leaf & { id: string }) => `${l.id} ${l.path.split(".")[0]}`;
  const named = new Map<string, Set<string>>();
  for (const l of all) for (const n of l.group ? nameParts(l.group) : []) {
    if (line.includes(n)) named.set(tableOf(l), (named.get(tableOf(l)) ?? new Set()).add(n));
  }

  for (const m of rest.matchAll(/(?<![\w.])[-+−–]?\s?[$€£₹]?\d[\d,]*(?:\.\d+)?/g)) {
    const shown = m[0].trim(), n = Math.abs(Number(shown.replace(/[^\d.]/g, "")));
    const matches = all.filter((l) => Math.abs(Math.abs(l.value) - n) < 1e-9);
    if (!matches.length) { problems.push(`${shown} is not in the cited results (${cited.map((e) => e.id).join(", ") || "none cited"}). In: "${quote}"`); continue; }
    const right = matches.filter((l) => { const names = named.get(tableOf(l)); return !l.group || !names || nameParts(l.group).some((p) => names.has(p)); });
    if (!right.length) { problems.push(`${shown} belongs to "${matches[0]!.group}", not to what this sentence describes. In: "${quote}"`); continue; }
    const changes = right.every((l) => /change(_pct)?(\.|$)/.test(l.path) && !/before|after/.test(l.path));
    const direction = directionOf(text, shown);
    if (changes && direction === "up" && right.every((l) => l.value < 0)) problems.push(`${shown} is a decrease, but the text says it went up. In: "${quote}"`);
    if (changes && direction === "down" && right.every((l) => l.value > 0)) problems.push(`${shown} is an increase, but the text says it went down. In: "${quote}"`);
    const best = right.find((l) => l.group && nameParts(l.group).every((p) => line.includes(p))) ?? right[0]!;
    uses.push({ id: best.id, row: best.row });
  }
  return { problems, uses };
}

/** Points between the Ads and GA4 change in conversions from which a tracking edit is treated as mixed into the result. */
const TRACKING_GAP = 5;

function trackingEdits(evidence: Evidence[], table: Evidence) {
  const p = table.params as Record<string, string>;
  return [...new Set(evidence.filter((e) => e.tool === "get_change_history")
    .flatMap((e) => (e.output as { rows: { change_event_id: string; date: string; affects_conversion_tracking: boolean }[] }).rows)
    .filter((r) => r.affects_conversion_tracking && r.date >= p.before_start! && r.date <= p.after_end!).map((r) => r.change_event_id))];
}
const timingTest = (id: string | null, evidence: Evidence[]) => evidence.find((e) => e.tool === "check_change_timing" && e.params.change_event_id === id);
const isTested = (c: Answer["causes"][number], evidence: Evidence[]) => {
  const test = timingTest(c.change_event_id, evidence);
  return !!test && c.sources.includes(test.id);
};

/** Rules for one cause: is the label backed by the right test, and which parts of the change may it claim? */
function causeProblems(c: Answer["causes"][number], evidence: Evidence[], table: Evidence | undefined, claimed: Set<string>, mixed: string[]) {
  const out: string[] = [], say = (s: string) => out.push(`Cause "${c.cause}": ${s}`);
  if (!c.sources.length) say("cites no source.");
  const id = c.change_event_id, test = timingTest(id, evidence);
  if (id && c.label !== "cannot be determined" && !isTested(c, evidence)) {
    say(`the label "${c.label}" needs check_change_timing for ${id}. Run it and cite it, or use "cannot be determined".`);
  }
  if (c.label === "ruled out" && UNMEASURED.test(c.evidence)) say('the evidence says the effect could not be measured, so the label must be "cannot be determined", not "ruled out".');
  if (c.label !== "supported") { if (c.explains.length) say("only a supported cause may list parts in explains."); return out; }
  if (!table) return out;
  const segments = (table.output as { by_segment: { segment: string }[] }).by_segment.map((s) => s.segment);
  const campaign = (test?.output as { changed_campaign?: string } | undefined)?.changed_campaign;
  if (!c.explains.length) say(`list the parts of ${table.id} it can explain. If it explains none, it is not supported.`);
  for (const p of c.explains) {
    const key = `${p.segment} / ${p.driver}`;
    if (p.driver === "click_mix" ? p.segment !== "ALL" : !segments.includes(p.segment)) say(`"${key}" is not a part of ${table.id}. Use segment "ALL" for click_mix, or one of: ${segments.join("; ")}.`);
    else if (campaign && segments.includes(campaign) && p.segment !== "ALL" && p.segment !== campaign) say(`the change was made to ${campaign}, so it cannot claim ${key}.`);
    if (claimed.has(key)) say(`${key} is already claimed by another cause. If the data cannot separate them, label both "cannot be determined".`);
    claimed.add(key);
    if (mixed.length && p.driver === "conversion_rate") say(`conversion counting was edited in this period (${mixed.join(", ")}) and Google Ads and GA4 disagree, so ${key} cannot be credited to one cause. Use "cannot be determined".`);
  }
  return out;
}

export interface Review { answer: Answer; problems: string[]; checked: number; uses: Use[] }

/** Checks the whole answer. `removeBad` drops failing parts; it is used only after the AI has had its chances to fix them. */
export function review(draft: Answer, evidence: Evidence[], userMessage: string, removeBad = false, periods: Period[] = []): Review {
  // If causes are given, the contribution table is always shown.
  const latest = evidence.filter((e) => e.tool === "explain_cpa_change" && "by_segment" in e.output).at(-1);
  const answer = draft.causes.length && !draft.breakdown_source && latest ? { ...draft, breakdown_source: latest.id } : draft;
  const byId = new Map(evidence.map((e) => [e.id, e]));
  const problems: string[] = [], uses: Use[] = [];
  const check = (text: string, ids: string[]) => {
    const missing = ids.filter((id) => !byId.has(id));
    const r = checkText(text, ids.flatMap((id) => byId.get(id) ?? []), userMessage, periods);
    const found = [...missing.map((id) => `Source ${id} does not exist.`), ...r.problems];
    problems.push(...found);
    if (!found.length) uses.push(...r.uses);
    return !found.length;
  };

  const findings = answer.findings.filter((f) => check(f.statement, f.sources));
  const table = answer.breakdown_source ? byId.get(answer.breakdown_source) : undefined;
  const tableOk = table?.tool === "explain_cpa_change" && "by_segment" in table.output;
  if (answer.breakdown_source && !tableOk) problems.push(`breakdown_source ${answer.breakdown_source} is not a usable explain_cpa_change result.`);
  const edits = tableOk ? trackingEdits(evidence, table) : [];
  // Ads and GA4 disagree after a tracking edit: the fall in conversion rate cannot be credited to one cause.
  const comparison = evidence.filter((e) => e.tool === "compare_ads_with_ga4" && e.params.after_start === table?.params.after_start).at(-1);
  const gap = Math.abs((comparison?.output as { gap_in_change_pct_points?: number | null } | undefined)?.gap_in_change_pct_points ?? 0);
  const mixed = gap >= TRACKING_GAP ? edits : [];
  const claimed = new Set<string>(), untested: Answer["causes"] = [];
  const causes = answer.causes.filter((c) => {
    if (removeBad && c.change_event_id && c.label !== "cannot be determined" && !isTested(c, evidence)) {
      untested.push({ ...c, label: "cannot be determined", evidence: "This change was not tested against the data.", explains: [] });
      return false;
    }
    const found = causeProblems(c, evidence, tableOk ? table : undefined, claimed, mixed);
    problems.push(...found);
    return check(`${c.cause}. ${c.evidence}`, c.sources) && !found.length;
  });
  const gaps = answer.gaps.filter((g) => check(g.statement, g.sources));

  // Summary parts may use any result cited elsewhere in the answer.
  const cited = [...new Set([...answer.findings, ...answer.causes, ...answer.gaps].flatMap((x) => x.sources).concat(answer.breakdown_source ?? []))].filter((id) => byId.has(id));
  const headlineOk = check(answer.headline, cited), messageOk = check(answer.client_message, cited);

  const keepGood = (text: string) => text.split(/(?<=[.!?])\s+(?=[A-Z"])/)
    .filter((t) => !checkText(t, cited.flatMap((id) => byId.get(id) ?? []), userMessage, periods).problems.length).join(" ");

  // Rules for any answer that names causes.
  if (answer.causes.length) {
    const ran = (tool: string) => evidence.some((e) => e.tool === tool);
    for (const tool of ["get_change_history", "compare_ads_with_ga4"]) if (!ran(tool)) problems.push(`Run ${tool} before giving causes.`);
    const everything = JSON.stringify(answer);
    for (const id of edits) if (!everything.includes(id)) problems.push(`Conversion tracking was edited in this period (${id}). Mention it by ID and say how it limits the conclusion.`);
  }
  const cleaned: Answer = removeBad ? {
    ...answer, findings, causes: [...causes, ...untested], gaps, breakdown_source: tableOk ? answer.breakdown_source : null,
    headline: (headlineOk ? answer.headline : keepGood(answer.headline)) || "I could not produce a summary that passed the check. Only the parts that passed are shown below.",
    client_message: messageOk ? answer.client_message : keepGood(answer.client_message),
  } : answer;
  return { answer: cleaned, problems: [...new Set(problems)], checked: uses.length, uses };
}
