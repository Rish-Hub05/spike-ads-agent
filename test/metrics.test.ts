import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { ClientData, fixturesDir } from "../src/data.ts";
import { defaultPeriods, toLocal } from "../src/dates.ts";
import { decomposeCpa, round } from "../src/metrics.ts";
import type { Segment, Totals } from "../src/metrics.ts";
import { Toolbox } from "../src/tools.ts";

const t = (clicks: number, cost: number, conversions: number): Totals => ({ impressions: 0, clicks, cost, conversions, conversions_value: 0 });
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const parts = (s: Segment[]) => {
  const r = decomposeCpa(s)!;
  const add = (k: "click_mix" | "cost_per_click" | "conversion_rate") => r.contributions.reduce((x, c) => x + c[k], 0);
  return { r, mix: add("click_mix"), cpc: add("cost_per_click"), cvr: add("conversion_rate") };
};
const clients = readdirSync(fixturesDir(), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

test("only click prices changed: all of the change is cost per click", () => {
  const { r, mix, cpc, cvr } = parts([{ name: "A", before: t(100, 100, 10), after: t(100, 200, 10) }]);
  near(r.change, 10); near(cpc, 10); near(mix, 0); near(cvr, 0);
});
test("only conversion rate changed: all of the change is conversion rate", () => {
  const { r, mix, cpc, cvr } = parts([{ name: "A", before: t(100, 100, 10), after: t(100, 100, 5) }]);
  near(r.change, 10); near(cvr, 10); near(mix, 0); near(cpc, 0);
});
test("only the balance of clicks changed: all of the change is click mix", () => {
  const { r, mix, cpc, cvr } = parts([
    { name: "cheap", before: t(100, 100, 20), after: t(50, 50, 10) }, { name: "dear", before: t(100, 300, 10), after: t(150, 450, 15) }]);
  assert.ok(r.change > 0); near(mix, r.change); near(cpc, 0); near(cvr, 0);
});
test("new and stopped segments still add up", () => {
  const { r } = parts([{ name: "stopped", before: t(100, 100, 10), after: t(0, 0, 0) },
    { name: "new", before: t(0, 0, 0), after: t(80, 200, 4) }, { name: "steady", before: t(50, 60, 5), after: t(55, 70, 5) }]);
  near(r.unexplained, 0);
});
test("activity without clicks is reported as unexplained, not hidden", () => {
  const { r } = parts([{ name: "A", before: t(100, 100, 10), after: t(100, 100, 10) }, { name: "view-through", before: t(0, 0, 0), after: t(0, 0, 5) }]);
  assert.ok(r.change < 0); near(r.unexplained, r.change);
});
test("no conversions means the split cannot be calculated", () => {
  assert.equal(decomposeCpa([{ name: "A", before: t(100, 100, 10), after: t(100, 100, 0) }]), null);
});

for (const id of clients) {
  test(`${id}: displayed contributions add up, and Search totals match the raw rows`, () => {
    const data = ClientData.open(id), box = new Toolbox(id);
    const { last_week: a, previous_week: b } = defaultPeriods(data.meta.data_end);
    const two = { client_id: id, before_start: b.start, before_end: b.end, after_start: a.start, after_end: a.end };
    for (const segment_by of ["campaign", "campaign_device", "keyword"]) {
      const o = box.run("explain_cpa_change", { ...two, segment_by }).output as any;
      if (o.result) continue;
      const d = o.drivers, change = o.cost_per_conversion.change;
      near(round(d.click_mix + d.cost_per_click + d.conversion_rate + o.unexplained_remainder + o.rounding_difference.drivers), change);
      near(round(o.by_segment.reduce((x: number, s: any) => x + s.total, 0) + o.unexplained_remainder + o.rounding_difference.segments), change);
      near(o.unexplained_remainder, 0);
    }
    let cost = 0;
    for (const r of data.campaigns()) if (r.campaign_type === "SEARCH" && r.date >= a.start && r.date <= a.end) cost += r.cost;
    const total = box.run("get_campaign_metrics", { client_id: id, start_date: a.start, end_date: a.end, group_by: "total" }).output as any;
    near(total.rows[0].cost, round(cost));
  });
}

test("last week is the last full Monday-to-Sunday week", () => {
  const want = { last_week: { start: "2026-11-30", end: "2026-12-06" }, previous_week: { start: "2026-11-23", end: "2026-11-29" } };
  assert.deepEqual(defaultPeriods("2026-12-06"), want);
  assert.deepEqual(defaultPeriods("2026-12-09"), want);
});
test("UTC change times become account-local dates", () => {
  assert.deepEqual(toLocal("2026-12-02T03:00:00Z", "America/New_York"), { date: "2026-12-01", time: "22:00", weekday: "Tuesday" });
});
test("bad dates and misspelt parameters are rejected", () => {
  const box = new Toolbox(clients[0]!), ok = { client_id: clients[0], start_date: "2026-11-30", end_date: "2026-12-06" };
  assert.throws(() => box.run("get_campaign_metrics", { ...ok, start_date: "2026-02-30" }));
  assert.throws(() => box.run("get_campaign_metrics", { ...ok, campain_name: "x" }));
});
