// Turns a checked answer into Markdown. The table and the source list are written by code, not by the AI.
import { round } from "./metrics.ts";
import type { Answer, Evidence, Use } from "./verify.ts";

/** "a-001, a-002, a-003, a-007" becomes "a-001 to a-003, a-007". Exact: a range never covers a row that was not used. */
export function compactIds(ids: string[]) {
  const parsed = [...new Set(ids)].sort().map((id) => ({ id, m: id.match(/^(.*?)(\d+)$/) }));
  const runs: { first: string; last: string; prefix: string; n: number }[] = [];
  for (const { id, m } of parsed) {
    const prefix = m?.[1] ?? id, n = m ? Number(m[2]) : NaN, run = runs.at(-1);
    if (run && run.prefix === prefix && run.n + 1 === n) { run.last = id; run.n = n; } else runs.push({ first: id, last: id, prefix, n });
  }
  return runs.map((r) => (r.first === r.last ? r.first : `${r.first} to ${r.last}`)).join(", ");
}
const flatIds = (v: unknown): string[] => typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(flatIds) : [];

export function periodOf(e: Evidence) {
  const p = { ...e.params, ...(e.output as { compared_periods?: object }).compared_periods } as Record<string, string>;
  if (p.before_start) return `${p.before_start} to ${p.before_end} vs ${p.after_start} to ${p.after_end}`;
  return p.start_date ? `${p.start_date} to ${p.end_date}` : "";
}
const cite = (ids: string[], evidence: Evidence[]) => {
  const list = ids.flatMap((id) => { const e = evidence.find((x) => x.id === id); const p = e && periodOf(e); return e ? [p ? `${id}: ${p}` : id] : []; });
  return list.length ? ` [${list.join("; ")}]` : "";
};
const cell = (s: string) => s.replace(/\|/g, "/").replace(/\s*\n\s*/g, " ");

function breakdown(e: Evidence) {
  const o = e.output as any, d = o.drivers, c = o.cost_per_conversion, signed = (n: number) => (n > 0 ? "+" : "") + n.toFixed(2);
  const row = (name: string, x: any, total: number) => `| ${cell(name)} | ${signed(x.click_mix)} | ${signed(x.cost_per_click)} | ${signed(x.conversion_rate)} | ${signed(total)} |`;
  // Each column's own rounding is hidden in the per-segment cells, so the table states it in its own rows.
  return [
    `### How the change adds up (${e.id})`,
    `Cost per conversion went from ${c.before.toFixed(2)} to ${c.after.toFixed(2)} ${o.currency}: ${signed(c.change)} (${signed(c.change_pct)}%). Period: ${periodOf(e)}.`, "",
    "| Segment | Click mix | Cost per click | Conversion rate | Total |", "|---|---:|---:|---:|---:|",
    ...o.by_segment.map((s: any) => row(s.segment, s, s.total)),
    `| Unexplained remainder | | | | ${signed(o.unexplained_remainder)} |`,
    `| Rounding | | | | ${signed(o.rounding_difference.segments)} |`,
    `| **Total change** | **${signed(d.click_mix)}** | **${signed(d.cost_per_click)}** | **${signed(d.conversion_rate)}** | **${signed(c.change)}** |`, "",
    "Click mix means clicks moved between cheaper and dearer segments. It belongs to all segments together, because one gains share only when another loses it. This table shows where the change happened, not why.",
  ].join("\n");
}

/** Adds up the parts each supported cause can explain. What no cause explains is stated. */
function byCause(e: Evidence, causes: Answer["causes"]) {
  const o = e.output as any, signed = (n: number) => (n > 0 ? "+" : "") + n.toFixed(2);
  const value = (p: Answer["causes"][number]["explains"][number]) => p.segment === "ALL" ? o.drivers[p.driver] : o.by_segment.find((s: any) => s.segment === p.segment)[p.driver];
  const rows = causes.filter((c) => c.label === "supported" && c.explains.length).map((c) => ({ c, amount: round(c.explains.reduce((t, p) => t + value(p), 0)) }));
  // An answer may look at only one possible cause. An empty table would then read as "nothing explains the change".
  if (!rows.length) return "None of the causes discussed in this answer is supported, so no part of the change is credited to one here.";
  const change = o.cost_per_conversion.change, rest = round(change - rows.reduce((t, r) => t + r.amount, 0));
  return [
    `### How much the supported causes can explain (${e.id})`,
    "| Cause | Parts of the table above | Amount |", "|---|---|---:|",
    ...rows.map((r) => `| ${cell(r.c.cause)} | ${r.c.explains.map((p) => `${p.segment === "ALL" ? "all campaigns" : cell(p.segment)}: ${p.driver.replaceAll("_", " ")} ${signed(value(p))}`).join("; ")} | ${signed(r.amount)} |`),
    `| **Not linked to a supported cause in this answer** | everything else | ${signed(rest)} |`,
    `| **Total change** | | **${signed(change)}** |`, "",
    "These amounts are the most each cause could explain, because other things may have moved the same parts.",
  ].join("\n");
}

function source(e: Evidence, used: Set<number | null>) {
  const o = e.output as any, lines = [`**${e.id}: \`${e.tool}\`**${periodOf(e) ? `, ${periodOf(e)}` : ""}`];
  if (e.tool === "run_sql") lines.push(`- Purpose: ${cell(String(e.params.purpose))}`, "- Code that ran:", "```sql", String(e.params.sql), "```");
  else lines.push(`- Query: \`${JSON.stringify(e.params)}\``);
  lines.push(`- Data: ${[o.source_file ?? o.source_files].flat().join(", ")}`);
  if (o.filter_applied) lines.push(`- Filter: ${o.filter_applied}`);
  if (o.filters_applied) lines.push(`- Filters: ${Object.entries(o.filters_applied).map(([k, v]) => `${k}: ${v}`).join("; ")}`);
  if (o.method) lines.push(`- Calculation: ${o.method}`);
  if (o.change?.change_event_id) lines.push(`- Change event: ${o.change.change_event_id}`);
  if (e.tool === "get_change_history") lines.push(`- Change events: ${compactIds(o.rows.map((r: any) => r.change_event_id)) || "none in this period"}`);
  else if (o.source_row_ids) lines.push(`- Rows: ${compactIds(flatIds(o.source_row_ids))}`);
  else {
    const picked = (o.rows ?? []).filter((_: unknown, i: number) => used.has(i));
    for (const r of picked.length || o.daily_for_changed_campaign || o.landing_pages ? picked : (o.rows ?? []).slice(0, 5)) {
      const ids = flatIds(r.source_row_ids);
      if (ids.length) lines.push(`- Rows for ${r.group ?? "this result"}: ${compactIds(ids)}`);
    }
  }
  if (o.daily_for_changed_campaign) lines.push(`- Daily rows for ${o.changed_campaign}: ${compactIds(o.daily_for_changed_campaign.flatMap((d: any) => d.source_row_ids))}`);
  if (o.landing_pages) lines.push(`- GA4 landing-page rows (${o.landing_pages_note.split(". ")[0]}): ${compactIds(flatIds(o.landing_pages.map((r: any) => r.source_row_ids)))}`);
  for (const w of o.warnings ?? []) lines.push(`- Warning: ${w}`);
  return lines.join("\n");
}

export interface CheckLog { checked: number; rejected: string[][]; removed: boolean }

export function render(a: Answer, evidence: Evidence[], uses: Use[], log: CheckLog) {
  const out = [a.headline];
  if (a.findings.length) out.push("### What the data shows\n" + a.findings.map((f) => `- ${f.statement}${cite(f.sources, evidence)}`).join("\n"));
  const table = evidence.find((e) => e.id === a.breakdown_source);
  if (table) out.push(breakdown(table));
  if (table && a.causes.length) out.push(byCause(table, a.causes));
  if (a.causes.length) out.push("### Suspected causes\n" + a.causes.map((c) => `- **${c.label.toUpperCase()}: ${c.cause.replace(/[.\s]+$/, "")}.** ${c.evidence}${cite(c.sources, evidence)}`).join("\n"));
  // Code, not the AI, lists the account changes that the answer never assessed.
  const p = table?.params as Record<string, string> | undefined, everything = JSON.stringify(a);
  const skipped = !p || !a.causes.length ? [] : [...new Map(evidence.filter((e) => e.tool === "get_change_history").flatMap((e) => (e.output as any).rows)
    .filter((r: any) => r.date >= p.before_start! && r.date <= p.after_end!).map((r: any) => [r.change_event_id, r])).values()]
    .filter((r: any) => !everything.includes(r.change_event_id) && !evidence.some((e) => e.tool === "check_change_timing" && e.params.change_event_id === r.change_event_id));
  const gaps = [...a.gaps.map((g) => `- ${g.statement}${cite(g.sources, evidence)}`),
    ...skipped.map((r: any) => `- Account change not assessed: ${r.change_event_id}, ${r.change_type} on ${r.resource_name}, ${r.date}.`)];
  if (gaps.length) out.push("### Gaps and assumptions\n" + gaps.join("\n"));
  if (a.client_message) out.push(`### What to tell the client\n${a.client_message}`);

  const cited = new Set([...a.findings, ...a.causes, ...a.gaps].flatMap((x) => x.sources).concat(a.breakdown_source ?? []));
  const list = evidence.filter((e) => cited.has(e.id));
  if (list.length) out.push("### Sources\n" + list.map((e) => source(e, new Set(uses.filter((u) => u.id === e.id).map((u) => u.row)))).join("\n\n"));

  const caught = [...new Set(log.rejected.flat())];
  out.push("### Automatic check\n" + [
    log.checked ? `${log.checked} figures in the text matched tool output exactly.` : "This answer contains no figures to check.",
    ...(caught.length ? [`The check rejected ${log.rejected.length} earlier draft(s) and caught:`, ...caught.map((p) => `- ${p}`)] : []),
    ...(log.removed ? ["Statements that still failed were removed from this answer."] : []),
  ].join("\n"));
  return out.join("\n\n");
}
