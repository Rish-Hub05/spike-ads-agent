// Pure arithmetic. No file access and no AI, so every figure can be re-run and tested.
export interface Totals { impressions: number; clicks: number; cost: number; conversions: number; conversions_value: number }

/** Round only when showing a figure, never in the middle of a calculation. */
export const round = (n: number, dp = 2) => {
  const r = Number(n.toFixed(dp));
  return r === 0 ? 0 : r;
};
/** null means "undefined", for example cost per conversion with no conversions. It is not zero. */
export const ratio = (a: number, b: number) => (b === 0 ? null : a / b);
export const roundOrNull = (n: number | null, dp = 2) => (n === null ? null : round(n, dp));

export function groupBy<T>(rows: T[], key: (r: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const r of rows) {
    const k = key(r);
    const list = out.get(k);
    if (list) list.push(r); else out.set(k, [r]);
  }
  return out;
}

export function sum<T>(rows: T[], get: (r: T) => number) { return rows.reduce((t, r) => t + get(r), 0); }

export function totals(rows: Totals[]): Totals {
  return {
    impressions: sum(rows, (r) => r.impressions), clicks: sum(rows, (r) => r.clicks), cost: sum(rows, (r) => r.cost),
    conversions: sum(rows, (r) => r.conversions), conversions_value: sum(rows, (r) => r.conversions_value),
  };
}

export type Figures = Record<string, number | null>;

/** Unrounded figures. */
export const adsFigures = (t: Totals): Figures => ({
  impressions: t.impressions, clicks: t.clicks, cost: t.cost, conversions: t.conversions, conversions_value: t.conversions_value,
  cost_per_conversion: ratio(t.cost, t.conversions), cost_per_click: ratio(t.cost, t.clicks),
  conversion_rate_pct: ratio(t.conversions * 100, t.clicks),
});
export const roundAll = (f: Figures): Figures => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, roundOrNull(v)]));
export const show = (t: Totals) => roundAll(adsFigures(t));

/** Before, after, change and % change. The change matches the displayed figures; the % uses unrounded ones. */
export function compareFigures(before: Figures, after: Figures) {
  const b = roundAll(before), a = roundAll(after), change: Figures = {}, change_pct: Figures = {};
  for (const k of Object.keys(before)) {
    const x = before[k] ?? null, y = after[k] ?? null;
    change[k] = x === null || y === null ? null : round(a[k]! - b[k]!);
    change_pct[k] = x === null || y === null ? null : roundOrNull(ratio(100 * (y - x), x));
  }
  return { before: b, after: a, change, change_pct };
}

export interface Segment { name: string; before: Totals; after: Totals }
export interface Contribution { segment: string; click_mix: number; cost_per_click: number; conversion_rate: number; total: number }

/**
 * Splits a change in cost per conversion (CPA) into three drivers for each segment:
 *   click_mix        clicks moved between cheap and expensive segments
 *   cost_per_click   the segment's clicks got dearer or cheaper
 *   conversion_rate  the segment's clicks converted less or more often
 *
 * CPA = sum(share * cpc) / sum(share * cvr), where share = the segment's share of clicks.
 * We switch the drivers from "before" to "after" one at a time. The result depends on the order,
 * so we average all 6 possible orders (the Shapley method). The parts then add up to the change.
 */
export function decomposeCpa(segments: Segment[]) {
  const all = (p: "before" | "after") => totals(segments.map((s) => s[p]));
  const t0 = all("before"), t1 = all("after");
  const cpa0 = ratio(t0.cost, t0.conversions), cpa1 = ratio(t1.cost, t1.conversions);
  if (cpa0 === null || cpa1 === null || t0.clicks === 0 || t1.clicks === 0) return null;

  // A segment with no clicks in one period has no rates there. We reuse the other period's rates,
  // so its arrival or disappearance counts as click mix.
  const side = (s: Segment, p: "before" | "after", clicks: number) => {
    const own = s[p], src = own.clicks > 0 ? own : s[p === "before" ? "after" : "before"];
    return {
      share: own.clicks / clicks,
      cpc: src.clicks > 0 ? src.cost / src.clicks : 0,
      cvr: src.clicks > 0 ? src.conversions / src.clicks : 0,
    };
  };
  const a = segments.map((s) => side(s, "before", t0.clicks));
  const b = segments.map((s) => side(s, "after", t1.clicks));

  type Driver = "share" | "cpc" | "cvr";
  const orders: Driver[][] = [
    ["share", "cpc", "cvr"], ["share", "cvr", "cpc"], ["cpc", "share", "cvr"],
    ["cpc", "cvr", "share"], ["cvr", "share", "cpc"], ["cvr", "cpc", "share"],
  ];
  const parts = segments.map(() => ({ share: 0, cpc: 0, cvr: 0 }));

  for (const order of orders) {
    const now = a.map((x) => ({ ...x }));
    for (const d of order) {
      const cost0 = sum(now, (x) => x.share * x.cpc), conv0 = sum(now, (x) => x.share * x.cvr);
      const old = now.map((x) => ({ ...x }));
      now.forEach((x, i) => { x[d] = b[i]![d]; });
      const conv1 = sum(now, (x) => x.share * x.cvr);
      if (conv0 === 0 || conv1 === 0) return null;
      // new CPA - old CPA = sum(change in cost - old CPA * change in conversions) / new conversions,
      // which gives each segment its own exact share of this step.
      now.forEach((x, i) => {
        const o = old[i]!;
        const dCost = x.share * x.cpc - o.share * o.cpc, dConv = x.share * x.cvr - o.share * o.cvr;
        parts[i]![d] += (dCost - (cost0 / conv0) * dConv) / conv1 / orders.length;
      });
    }
  }

  const contributions: Contribution[] = segments.map((s, i) => {
    const p = parts[i]!;
    return { segment: s.name, click_mix: p.share, cost_per_click: p.cpc, conversion_rate: p.cvr, total: p.share + p.cpc + p.cvr };
  });
  const change = cpa1 - cpa0;
  return { before: cpa0, after: cpa1, change, contributions, unexplained: change - sum(contributions, (c) => c.total) };
}
