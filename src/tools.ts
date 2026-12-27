// Every tool the agent can use. All calls go through Toolbox.run(), which checks the client first.
import { z } from "zod";
import { ClientData, PermissionError } from "./data.ts";
import type { CampaignRow, Ga4LandingRow, Ga4Row } from "./data.ts";
import { addDays, defaultPeriods, isDate, toLocal } from "./dates.ts";
import { adsFigures, compareFigures, decomposeCpa, groupBy, ratio, round, roundAll, roundOrNull, show, sum, totals } from "./metrics.ts";
import type { Figures } from "./metrics.ts";
import { runSql, tableHelp } from "./sandbox.ts";

const date = z.string().refine(isDate, "Use a real date written as YYYY-MM-DD");
const base = { client_id: z.string().describe("Must be this session's client") };
const range = { start_date: date, end_date: date };
const twoRanges = { before_start: date, before_end: date, after_start: date, after_end: date };
const campaignType = z.string().default("SEARCH").describe("SEARCH, SHOPPING, DISPLAY... or ALL");

const between = <T extends { date: string }>(rows: T[], start: string, end: string) => {
  if (start > end) throw new Error("start date is after end date");
  return rows.filter((r) => r.date >= start && r.date <= end);
};
const ids = (rows: { row_id: string }[]) => rows.map((r) => r.row_id);
const ofType = (rows: CampaignRow[], type: string) =>
  type.toUpperCase() === "ALL" ? rows : rows.filter((r) => r.campaign_type === type.toUpperCase());

function coverage(data: ClientData, ...ranges: [string, string][]) {
  const { data_start, data_end } = data.meta;
  return ranges.filter(([s, e]) => s < data_start || e > data_end)
    .map(([s, e]) => `Data covers ${data_start} to ${data_end}, so ${s} to ${e} is incomplete.`);
}

/** Impression share cannot be averaged directly: weight it by the impressions that were available. */
function impressionShare(rows: CampaignRow[]): Figures {
  const usable = rows.filter((r) => r.search_impression_share);
  const available = sum(usable, (r) => r.impressions / r.search_impression_share!);
  if (!available) return {};
  const lost = (k: "search_budget_lost_impression_share" | "search_rank_lost_impression_share") =>
    (100 * sum(usable, (r) => (r[k] ?? 0) * (r.impressions / r.search_impression_share!))) / available;
  return {
    impression_share_pct: (100 * sum(usable, (r) => r.impressions)) / available,
    impression_share_lost_to_budget_pct: lost("search_budget_lost_impression_share"),
    impression_share_lost_to_rank_pct: lost("search_rank_lost_impression_share"),
  };
}
const campaignFigures = (rows: CampaignRow[]): Figures => ({ ...adsFigures(totals(rows)), ...impressionShare(rows) });

const isGoogleAds = (r: Ga4Row) => r.session_source === "google" && r.session_medium === "cpc";
const isPaid = (r: Ga4Row) => /^(.*cp.*|ppc|retargeting|paid.*)$/i.test(r.session_medium);
const trafficFilters = {
  all: { text: "none (paid and unpaid traffic together)", keep: (_: Ga4Row) => true },
  google_ads: { text: "session_source = google AND session_medium = cpc", keep: isGoogleAds },
  paid: { text: "session_medium is cpc, ppc, retargeting or paid*", keep: isPaid },
  unpaid: { text: "session_medium is NOT cpc, ppc, retargeting or paid*", keep: (r: Ga4Row) => !isPaid(r) },
};
const ga4Figures = (rows: Ga4Row[]): Figures => {
  const sessions = sum(rows, (r) => r.sessions), conversions = sum(rows, (r) => r.key_event_conversions);
  return { sessions, conversions, revenue: sum(rows, (r) => r.purchase_revenue), conversion_rate_pct: ratio(conversions * 100, sessions) };
};
const sourceMedium = (r: Ga4Row) => `${r.session_source} / ${r.session_medium}`;
const landingPage = (r: Ga4Row) => `${sourceMedium(r)} | ${(r as Ga4LandingRow).landing_page}`;

/** Compare the same groups in two periods. */
function compareGroups<T extends { date: string; row_id: string }>(rows: T[], a: { before_start: string; before_end: string; after_start: string; after_end: string },
  key: (r: T) => string, figures: (rows: T[]) => Figures) {
  const before = groupBy(between(rows, a.before_start, a.before_end), key), after = groupBy(between(rows, a.after_start, a.after_end), key);
  return [...new Set([...before.keys(), ...after.keys()])].map((group) => {
    const b = before.get(group) ?? [], c = after.get(group) ?? [];
    return { group, ...compareFigures(figures(b), figures(c)), source_row_ids: { before: ids(b), after: ids(c) } };
  });
}

interface Tool { description: string; schema: z.ZodObject; run: (data: ClientData, args: any) => object }
const tool = <S extends z.ZodRawShape>(description: string, shape: S,
  run: (data: ClientData, args: z.infer<z.ZodObject<S>>) => object): Tool =>
  ({ description, schema: z.strictObject(shape) as unknown as z.ZodObject, run });

export const tools: Record<string, Tool> = {
  get_account_info: tool("Client name, account IDs, currency, time zone, data range, and the dates of 'last week' and the week before.",
    base, (data) => ({ ...data.meta, ...defaultPeriods(data.meta.data_end), source_file: "meta.json" })),

  get_campaign_metrics: tool("Google Ads campaign figures for a date range, including impression share for Search.",
    { ...base, ...range, campaign_type: campaignType,
      campaign_name: z.string().optional().describe("Exact campaign name"),
      group_by: z.enum(["total", "campaign", "device", "campaign_device", "date", "campaign_date"]).default("campaign") },
    (data, a) => {
      const rows = ofType(between(data.campaigns(), a.start_date, a.end_date), a.campaign_type)
        .filter((r) => !a.campaign_name || r.campaign_name === a.campaign_name);
      const key = {
        total: () => "All matching campaigns", campaign: (r: CampaignRow) => r.campaign_name, device: (r: CampaignRow) => r.device,
        campaign_device: (r: CampaignRow) => `${r.campaign_name} | ${r.device}`, date: (r: CampaignRow) => r.date,
        campaign_date: (r: CampaignRow) => `${r.campaign_name} | ${r.date}`,
      }[a.group_by];
      return {
        source_file: "ads_campaign_daily.json", warnings: coverage(data, [a.start_date, a.end_date]),
        rows: [...groupBy(rows, key)].map(([group, g]) =>
          ({ group, ...roundAll(campaignFigures(g)), source_row_ids: ids(g) })),
      };
    }),

  get_keyword_metrics: tool("Google Ads keyword figures for a date range. Search campaigns only.",
    { ...base, ...range, campaign_name: z.string().optional().describe("Exact campaign name"),
      by_device: z.boolean().default(false) },
    (data, a) => {
      const rows = between(data.keywords(), a.start_date, a.end_date)
        .filter((r) => !a.campaign_name || r.campaign_name === a.campaign_name);
      const groups = groupBy(rows, (r) => [r.campaign_name, r.keyword, r.match_type, ...(a.by_device ? [r.device] : [])].join(" | "));
      return {
        source_file: "ads_keyword_daily.json", warnings: coverage(data, [a.start_date, a.end_date]),
        rows: [...groups].map(([group, g]) => ({ group, ...show(totals(g)), source_row_ids: ids(g) })),
      };
    }),

  get_change_history: tool("Bid, budget, keyword, ad and conversion-tracking edits. Dates are in the account's time zone; the original UTC time is also returned.",
    { ...base, ...range }, (data, a) => ({
      source_file: "ads_change_history.json", warnings: coverage(data, [a.start_date, a.end_date]),
      rows: data.changes().map((r) => {
        const local = toLocal(r.timestamp_utc, data.meta.timezone);
        return { ...r, date: local.date, local_time: local.time, local_weekday: local.weekday,
          affects_conversion_tracking: r.resource_type === "CONVERSION_ACTION" };
      }).filter((r) => r.date >= a.start_date && r.date <= a.end_date),
    })),

  get_ga4_metrics: tool("GA4 sessions, conversions (key events) and revenue for a date range. Use traffic=google_ads when comparing with Google Ads.",
    { ...base, ...range, traffic: z.enum(["all", "google_ads", "paid", "unpaid"]),
      group_by: z.enum(["total", "source_medium", "landing_page", "date"]).default("source_medium") },
    (data, a) => {
      const landing = a.group_by === "landing_page";
      const filter = trafficFilters[a.traffic];
      const rows = between<Ga4Row>(landing ? data.landingPages() : data.sourceMedium(), a.start_date, a.end_date).filter(filter.keep);
      const key = { total: () => "All matching traffic", source_medium: sourceMedium, date: (r: Ga4Row) => r.date,
        landing_page: landingPage }[a.group_by];
      return {
        source_file: landing ? "ga4_landing_page.json" : "ga4_source_medium.json", filter_applied: filter.text,
        warnings: coverage(data, [a.start_date, a.end_date]),
        rows: [...groupBy(rows, key)].map(([group, g]) => ({ group, ...roundAll(ga4Figures(g)), source_row_ids: ids(g) })),
      };
    }),

  compare_periods: tool("Before, after, change and % change for each group in two periods. Use this for every comparison instead of doing arithmetic yourself.",
    { ...base, ...twoRanges,
      source: z.enum(["ads_total", "ads_campaign", "ads_device", "ads_campaign_device", "ads_keyword", "ga4_source_medium", "ga4_landing_page"]),
      campaign_type: campaignType.describe("For ads_* sources. SEARCH, SHOPPING, DISPLAY... or ALL"),
      campaign_name: z.string().optional().describe("For ads_* sources: exact campaign name"),
      traffic: z.enum(["all", "google_ads", "paid", "unpaid"]).default("google_ads").describe("For ga4_* sources") },
    (data, a) => {
      const warnings = coverage(data, [a.before_start, a.before_end], [a.after_start, a.after_end]);
      if (a.source === "ga4_source_medium" || a.source === "ga4_landing_page") {
        const landing = a.source === "ga4_landing_page", filter = trafficFilters[a.traffic];
        const rows: Ga4Row[] = (landing ? data.landingPages() : data.sourceMedium()).filter(filter.keep);
        return { source_file: landing ? "ga4_landing_page.json" : "ga4_source_medium.json", filter_applied: filter.text, warnings,
          rows: compareGroups(rows, a, landing ? landingPage : sourceMedium, ga4Figures) };
      }
      const named = <T extends { campaign_name: string }>(rows: T[]) => rows.filter((r) => !a.campaign_name || r.campaign_name === a.campaign_name);
      const filter_applied = `campaign_type = ${a.source === "ads_keyword" ? "SEARCH" : a.campaign_type.toUpperCase()}${a.campaign_name ? ` AND campaign_name = ${a.campaign_name}` : ""}`;
      if (a.source === "ads_keyword") {
        return { source_file: "ads_keyword_daily.json", filter_applied, warnings,
          rows: compareGroups(named(data.keywords()), a, (r) => `${r.campaign_name} | ${r.keyword} | ${r.match_type}`, (r) => adsFigures(totals(r))) };
      }
      const key = { ads_total: () => "All matching campaigns", ads_campaign: (r: CampaignRow) => r.campaign_name,
        ads_device: (r: CampaignRow) => r.device, ads_campaign_device: (r: CampaignRow) => `${r.campaign_name} | ${r.device}` }[a.source];
      return { source_file: "ads_campaign_daily.json", filter_applied, warnings,
        rows: compareGroups(named(ofType(data.campaigns(), a.campaign_type)), a, key, campaignFigures) };
    }),

  check_change_timing: tool("Tests whether figures moved when one account change was made: up to 7 days before against up to 7 days after, for the changed campaign and every other campaign. The day of the change is left out because it is mixed. Also lists other changes in the same window that could explain the movement instead.",
    { ...base, change_event_id: z.string() }, (data, a) => {
      const event = data.changes().find((r) => r.change_event_id === a.change_event_id);
      if (!event) throw new Error("No such change event for this client");
      const local = (utc: string) => toLocal(utc, data.meta.timezone);
      const day = local(event.timestamp_utc).date, { data_start, data_end } = data.meta;
      const from = addDays(day, -7), to = addDays(day, 7);
      const p = { before_start: from < data_start ? data_start : from, before_end: addDays(day, -1),
        after_start: addDays(day, 1), after_end: to > data_end ? data_end : to };
      if (p.before_start > p.before_end || p.after_start > p.after_end) throw new Error("Not enough days on both sides of this change to compare");
      const names = new Set(data.campaigns().map((r) => r.campaign_name));
      const changed = data.campaigns().filter((r) => r.campaign_name === event.resource_name);
      const daily = [...groupBy(between(changed, p.before_start, p.after_end), (r) => r.date)].map(([date, g]) => {
        const f = roundAll(campaignFigures(g));
        return { date, cost: f.cost, cost_per_conversion: f.cost_per_conversion, cost_per_click: f.cost_per_click,
          conversion_rate_pct: f.conversion_rate_pct,
          impression_share_lost_to_budget_pct: f.impression_share_lost_to_budget_pct ?? null, source_row_ids: ids(g) };
      });
      const days = (from: string, to: string) => new Set(between(data.campaigns(), from, to).map((r) => r.date)).size;
      // Impression share lost to budget is Google's own measure of ads not shown because of the budget, so it is the
      // direct evidence. Spend below the budget is odd and is reported, but it does not cancel that measure.
      const budget = event.change_type === "DAILY_BUDGET" ? Number(event.new_value) : NaN;
      const spend = daily.filter((d) => d.date >= p.after_start).map((d) => d.cost ?? 0);
      const budget_check = Number.isFinite(budget) && spend.length
        ? { new_daily_budget: budget, highest_daily_spend_after: Math.max(...spend), spend_reached_budget: Math.max(...spend) >= budget } : undefined;
      // A new landing page has to be judged on landing-page data, which only GA4 has.
      const landing_pages = event.change_type === "FINAL_URL"
        ? compareGroups<Ga4LandingRow>(data.landingPages().filter(isGoogleAds), p, landingPage, ga4Figures) : undefined;
      return {
        source_files: ["ads_change_history.json", "ads_campaign_daily.json", ...(landing_pages ? ["ga4_landing_page.json"] : [])],
        ...(landing_pages ? { landing_pages, landing_pages_note: `GA4, ${trafficFilters.google_ads.text}. GA4 counts separately from Google Ads, so an edit to Google Ads conversion counting does not affect these rows. Compare the new page's conversion rate with the old page's and with pages that did not change.` } : {}),
        change: { ...event, local_date: day, local_time: local(event.timestamp_utc).time, local_weekday: local(event.timestamp_utc).weekday },
        changed_campaign: names.has(event.resource_name) ? event.resource_name : "not stated in the change record",
        compared_periods: { ...p, days_before: days(p.before_start, p.before_end), days_after: days(p.after_start, p.after_end) },
        filter_applied: "campaign_type = ALL",
        warnings: budget_check && !budget_check.spend_reached_budget
          ? [`Open question to mention: after the change, daily spend never reached the new budget of ${budget_check.new_daily_budget} (highest day: ${budget_check.highest_daily_spend_after}). Weigh this against impression share lost to budget, which directly measures ads not shown because of the budget.`] : [],
        ...(budget_check ? { budget_check } : {}),
        ...(daily.length ? { daily_for_changed_campaign: daily } : {}),
        note: "Compare the rates, not the totals: the two windows can differ in length and in weekdays. Timing alone does not prove cause.",
        rows: compareGroups(data.campaigns(), p, (r) => r.campaign_name, (rows) => {
          const { impressions, clicks, cost, conversions, conversions_value, ...rates } = campaignFigures(rows);
          const days = new Set(rows.map((r) => r.date)).size;
          return { ...rates, cost_per_day: ratio(cost!, days), clicks_per_day: ratio(clicks!, days), conversions_per_day: ratio(conversions!, days) };
        }),
        other_changes_in_window: data.changes().filter((r) => r !== event)
          .map((r) => ({ ...r, local_date: local(r.timestamp_utc).date, affects_conversion_tracking: r.resource_type === "CONVERSION_ACTION" }))
          .filter((r) => r.local_date >= p.before_start && r.local_date <= p.after_end),
      };
    }),

  explain_cpa_change: tool("Splits a change in Google Ads cost per conversion into click mix, cost per click and conversion rate for each segment. Parts plus the unexplained remainder equal the total change. This is arithmetic: it shows WHERE the change is, not WHY it happened. Click mix belongs to all segments together: one segment gains share only because another loses it.",
    { ...base, ...twoRanges, campaign_type: campaignType,
      segment_by: z.enum(["campaign", "campaign_device", "keyword"]).default("campaign") },
    (data, a) => {
      if (a.segment_by === "keyword" && a.campaign_type.toUpperCase() !== "SEARCH") throw new Error("Keyword data covers SEARCH campaigns only.");
      const pick = (start: string, end: string) => a.segment_by === "keyword"
        ? groupBy(between(data.keywords(), start, end), (r) => `${r.campaign_name} | ${r.keyword} | ${r.match_type}`)
        : groupBy(ofType(between(data.campaigns(), start, end), a.campaign_type),
          (r) => (a.segment_by === "campaign" ? r.campaign_name : `${r.campaign_name} | ${r.device}`));
      const before = pick(a.before_start, a.before_end), after = pick(a.after_start, a.after_end);
      const names = [...new Set([...before.keys(), ...after.keys()])];
      const result = decomposeCpa(names.map((name) =>
        ({ name, before: totals(before.get(name) ?? []), after: totals(after.get(name) ?? []) })));
      const common = {
        source_file: a.segment_by === "keyword" ? "ads_keyword_daily.json" : "ads_campaign_daily.json",
        warnings: coverage(data, [a.before_start, a.before_end], [a.after_start, a.after_end]),
        source_row_ids: { before: [...before.values()].flatMap(ids), after: [...after.values()].flatMap(ids) },
      };
      if (!result) return { ...common, result: "cannot be calculated: a period has no clicks or no conversions" };
      const rows = result.contributions.map((c) => ({
        segment: c.segment, click_mix: round(c.click_mix), cost_per_click: round(c.cost_per_click),
        conversion_rate: round(c.conversion_rate), total: round(c.total),
      })).sort((x, y) => Math.abs(y.total) - Math.abs(x.total));
      const total = (k: "click_mix" | "cost_per_click" | "conversion_rate" | "total") => round(sum(result.contributions, (c) => c[k]));
      const drivers = { click_mix: total("click_mix"), cost_per_click: total("cost_per_click"), conversion_rate: total("conversion_rate") };
      const shownChange = round(round(result.after) - round(result.before));
      return {
        ...common, currency: data.meta.currency,
        cost_per_conversion: { before: round(result.before), after: round(result.after), change: shownChange,
          change_pct: round((100 * result.change) / result.before) },
        drivers,
        unexplained_remainder: round(result.unexplained),
        // Cents lost by rounding the figures above, stated so the displayed numbers add up exactly.
        rounding_difference: {
          drivers: round(shownChange - drivers.click_mix - drivers.cost_per_click - drivers.conversion_rate - round(result.unexplained)),
          segments: round(shownChange - sum(rows, (r) => r.total) - round(result.unexplained)),
        },
        by_segment: rows,
        method: "CPA = sum(click share x CPC) / sum(click share x conversion rate). Drivers switched one at a time, averaged over all 6 orders (Shapley). Calculated before rounding.",
      };
    }),

  compare_ads_with_ga4: tool("Compares the change in conversions reported by Google Ads and by GA4 (google / cpc only). Covers ALL campaign types, because this GA4 data has no campaign field.",
    { ...base, ...twoRanges }, (data, a) => {
      const ads = (s: string, e: string) => between(data.campaigns(), s, e);
      const ga = (s: string, e: string) => between(data.sourceMedium(), s, e).filter(isGoogleAds);
      const adsRows = { before: ads(a.before_start, a.before_end), after: ads(a.after_start, a.after_end) };
      const gaRows = { before: ga(a.before_start, a.before_end), after: ga(a.after_start, a.after_end) };
      const compare = (before: number, after: number) => ({ before: round(before), after: round(after),
        change_pct: roundOrNull(ratio(100 * (after - before), before)) });
      const conv = (r: CampaignRow) => r.conversions, key = (r: Ga4Row) => r.key_event_conversions;
      const adsChange = compare(sum(adsRows.before, conv), sum(adsRows.after, conv));
      const gaChange = compare(sum(gaRows.before, key), sum(gaRows.after, key));
      return {
        source_files: ["ads_campaign_daily.json", "ga4_source_medium.json"],
        filters_applied: { google_ads: "all campaign types", ga4: trafficFilters.google_ads.text },
        warnings: coverage(data, [a.before_start, a.before_end], [a.after_start, a.after_end]),
        google_ads_conversions: adsChange, ga4_conversions: gaChange,
        google_ads_clicks: compare(sum(adsRows.before, (r) => r.clicks), sum(adsRows.after, (r) => r.clicks)),
        ga4_sessions: compare(sum(gaRows.before, (r) => r.sessions), sum(gaRows.after, (r) => r.sessions)),
        gap_in_change_pct_points: adsChange.change_pct === null || gaChange.change_pct === null ? null
          : round(adsChange.change_pct - gaChange.change_pct),
        source_row_ids: { google_ads: { before: ids(adsRows.before), after: ids(adsRows.after) }, ga4: { before: ids(gaRows.before), after: ids(gaRows.after) } },
      };
    }),

  run_sql: tool(`Runs one read-only SQLite SELECT in an isolated process that contains only this client's rows. Use it only for questions the other tools cannot answer. Round results with ROUND(x, 2). For aggregates, add group_concat(row_id) AS source_row_ids so the figure can be traced. Do not type figures into the query and select them back: they will be rejected as evidence. ${tableHelp}`,
    { ...base, purpose: z.string().describe("What this calculates, in plain English"), sql: z.string().max(4000) },
    (data, a) => ({ source_files: ["isolated copy of this client's rows"], ...runSql(data, a.sql) })),
};

export interface ToolRecord { tool: string; params: Record<string, unknown>; output: object }

/** One per chat session. The client is fixed here, by the server, and cannot be changed later. */
export class Toolbox {
  readonly clientId: string;
  readonly #data: ClientData;
  constructor(clientId: string, root?: string) {
    this.#data = ClientData.open(clientId, root);
    this.clientId = clientId;
    Object.freeze(this);
  }

  run(name: string, args: unknown): ToolRecord {
    // Permission check comes first, before validating or reading anything else.
    const requested = (args as { client_id?: unknown } | null)?.client_id;
    if (requested !== this.clientId) {
      throw new PermissionError("Refused: this session can only read its own client's data.");
    }
    const t = Object.hasOwn(tools, name) ? tools[name] : undefined;
    if (!t) throw new Error(`Unknown tool: ${name}`);
    const params = t.schema.parse(args) as Record<string, unknown>;
    return { tool: name, params, output: t.run(this.#data, params) };
  }
}
