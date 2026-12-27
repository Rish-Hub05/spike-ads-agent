import assert from "node:assert/strict";
import { test } from "node:test";
import { compactIds, render } from "../src/render.ts";
import { checkSql } from "../src/sandbox.ts";
import { Toolbox } from "../src/tools.ts";
import { answerSchema, checkText, review } from "../src/verify.ts";
import type { Evidence } from "../src/verify.ts";

const box = new Toolbox("acme");
const two = { client_id: "acme", before_start: "2026-11-23", before_end: "2026-11-29", after_start: "2026-11-30", after_end: "2026-12-06" };
const add = (id: string, tool: string, args: object): Evidence => ({ id, ...box.run(tool, { client_id: "acme", ...args }) });
const T1 = add("T1", "explain_cpa_change", two), T2 = add("T2", "compare_periods", { ...two, source: "ads_campaign" });
const T3 = add("T3", "get_change_history", { start_date: "2026-11-23", end_date: "2026-12-06" }), T4 = add("T4", "compare_ads_with_ga4", two);
const T5 = add("T5", "check_change_timing", { change_event_id: "acme-chg-0010" });
const all = [T1, T2, T3, T4, T5];
const ok = (s: string, e = all) => assert.deepEqual(checkText(s, e).problems, []);
const bad = (s: string, why: RegExp, e = all) => assert.match(checkText(s, e).problems.join("\n"), why);

test("figures copied from the results pass", () => {
  ok("Cost per conversion rose from $12.94 to $17.79, up 37.42%.");
  ok("Search - Generic went from 36.23 to 54.44 per conversion.");
  ok("On 2026-12-01 (1 December, also Dec 1) acme-chg-0010 replaced TARGET_CPA (target 30.00) with MAXIMIZE_CLICKS.");
  ok("The Search - Brand budget went from $300 to $220 on 2026-12-02.");
});
test("an invented or rounded figure is caught", () => {
  bad("Cost per conversion rose 38%.", /38%? is not in the cited results/);
  bad("It rose about 37.4%.", /37\.4%? is not in/);
  bad("It rose 37.42%.", /none cited/, []);
});
test("a real figure given to the wrong campaign is caught", () => bad("Search - Brand cost 54.44 per conversion.", /belongs to "Search - Generic"/));
test("a wrong direction is caught", () => bad("Google Ads conversions rose 19.27%.", /is a decrease/, [T4]));
test("calculations in words and unknown dates are caught", () => {
  bad("Costs doubled.", /calculation in words/);
  bad("It began on 2026-10-01.", /date 2026-10-01/);
  bad("It began on 3 October.", /3 October/);
});
test("the user's own figure may be quoted back", () => assert.deepEqual(checkText('You said "38%". It rose 37.42%.', all, "Why did it rise 38%?").problems, []));

const answer = (x: object) => answerSchema.parse({ headline: "Cost per conversion rose 37.42%.", breakdown_source: "T1", ...x });
const generic = [{ segment: "Search - Generic", driver: "cost_per_click" }, { segment: "Search - Generic", driver: "conversion_rate" }];
const cause = { cause: "Bidding change", label: "supported", evidence: "acme-chg-0010 on 2026-12-01.", sources: ["T3", "T5"], change_event_id: "acme-chg-0010", explains: generic };
test("causes need a source, the change history, the GA4 check and the contribution table", () => {
  assert.deepEqual(review(answer({ causes: [cause] }), all, "").problems, []);
  assert.match(review(answer({ causes: [{ ...cause, sources: [] }] }), all, "").problems.join(), /cites no source/);
  assert.match(review(answer({ causes: [cause] }), [T1, T2, T3], "").problems.join(), /compare_ads_with_ga4/);
  assert.equal(review(answer({ causes: [cause], breakdown_source: null }), all, "").answer.breakdown_source, "T1");
});
test("the first real run: these reasoning mistakes are now caught", () => {
  const why = (...causes: object[]) => review(answer({ causes }), all, "").problems.join("\n");
  assert.match(why({ ...cause, change_event_id: "acme-chg-0009", label: "ruled out", explains: [] }), /needs check_change_timing for acme-chg-0009/);
  assert.match(why({ ...cause, label: "ruled out", explains: [], evidence: "The window is too short to measure." }), /must be "cannot be determined"/);
  assert.match(why({ ...cause, evidence: "Clicks moved the way they would be expected to." }), /general knowledge/);
  assert.match(why({ ...cause, explains: [{ segment: "Search - Brand", driver: "conversion_rate" }] }), /cannot claim/);
  assert.match(why(cause, { ...cause, cause: "Something else" }), /already claimed/);
  assert.match(why({ ...cause, explains: [] }), /list the parts/);
});
test("times and nearby direction words are read correctly", () => {
  ok("The bidding strategy changed at 09:05 on 2026-12-01.", [T3]);
  bad("The bidding strategy changed at 09:06.", /time 09:06/, [T3]);
  ok("Search - Generic is the largest part of the 4.85 rise, after the switch cut conversions down.", [T1]);
});
const globex = () => {
  const g = new Toolbox("globex"), args = { ...two, client_id: "globex" }, id = { client_id: "globex" };
  return ([["explain_cpa_change", args], ["get_change_history", { ...id, start_date: "2026-11-23", end_date: "2026-12-06" }], ["compare_ads_with_ga4", args],
    ["check_change_timing", { ...id, change_event_id: "globex-chg-0009" }]] as [string, object][]).map(([t, a], i) => ({ id: `T${i + 1}`, ...g.run(t, a) }));
};
test("the second real run: a changed landing page is judged on GA4 landing pages", () => {
  const e = globex(), pages = (e[3]!.output as any).landing_pages as any[];
  const page = (p: string) => pages.find((r) => r.group.endsWith(` ${p}`));
  assert.ok(page("/pricing-v2").after.conversion_rate_pct < page("/pricing").before.conversion_rate_pct * 0.6);
  assert.ok(page("/demo").after.conversion_rate_pct > page("/demo").before.conversion_rate_pct * 0.95);
  const claim = (x: object) => review(answerSchema.parse({ headline: "It rose 36.07%.", breakdown_source: "T1", causes: [{ cause: "New landing page (counting edit: globex-chg-0008)",
    evidence: "See GA4.", sources: ["T2", "T4"], change_event_id: "globex-chg-0009", ...x }] }), e, "").problems.join();
  assert.match(claim({ label: "supported", explains: [{ segment: "Search - Generic", driver: "conversion_rate" }] }), /cannot be credited to one cause/);
  assert.match(claim({ label: "ruled out", evidence: "Its effect on Generic alone is not measurable." }), /must be "cannot be determined"/);
  assert.equal(claim({ label: "cannot be determined" }), "");
  assert.deepEqual(checkText("The counting changed at 08:12 UTC, which is 03:12 local time.", [e[1]!]).problems, []);
});
test("the second real run: directions are read clause by clause, and guesses are rejected", () => {
  const t = { id: "T1", ...new Toolbox("initech").run("compare_periods", { ...two, client_id: "initech", source: "ads_campaign" }) };
  for (const s of ["Conversions rose from 28.39 to 28.82 (+1.51%), while clicks fell from 704 to 696 (-1.14%).", "Conversions had a change of 1.51%. Clicks decreased from 704 to 696."]) assert.deepEqual(checkText(s, [t]).problems, []);
  bad("The bidding change is the most likely cause.", /is a guess/);
  ok("A tracking problem is less likely.");
});
test("a client message may give a page's figures without its exact name, but not another campaign's", () => {
  const e = globex();
  assert.deepEqual(checkText("The Purchase / Trial Start count changed. The new pricing page converts at 2.1%, against 4.09% before.", e).problems, []);
  bad("Search - Brand cost 205.98 per conversion.", /belongs to/, [{ id: "T9", ...new Toolbox("globex").run("compare_periods", { ...two, client_id: "globex", source: "ads_campaign" }) }]);
});
test("agreement between Ads and GA4 is not turned into proof", () => {
  assert.equal(checkText("We found no tracking edits, so the drop looks real.", []).problems.length, 1);
  assert.equal(checkText("This does not prove the sales drop is real.", []).problems.length, 0);
  assert.equal(checkText("This is not a tracking fault. The drop is real.", []).problems.length, 1);
});
test("a share in words is sent back: it hides a calculation", () => {
  for (const t of ["Yes, for most of it.", "Most of the rise comes from Generic.", "The bulk of the rise is Generic."]) assert.match(checkText(t, []).problems[0]!, /calculation in words/);
});
test("removal is by sentence, and an untested change is relabelled, not dropped", () => {
  const r = review(answer({ causes: [cause, { ...cause, cause: "Ad copy", change_event_id: "acme-chg-0009", label: "ruled out", explains: [] }],
    client_message: "Costs rose about 37%. Generic drove it. It went from 12.94 to 17.79." }), all, "", true);
  assert.equal(r.answer.client_message, "Generic drove it. It went from 12.94 to 17.79.");
  assert.equal(r.answer.causes[1]!.label, "cannot be determined");
});
test("a list sent as JSON text is accepted", () => assert.equal(answerSchema.parse({ headline: "x", findings: '[{"statement":"a","sources":["T1"]}]' }).findings.length, 1));
test("the amounts per cause and the rest add up to the total change", () => {
  const r = review(answer({ causes: [cause] }), all, ""), text = render(r.answer, all, r.uses, { checked: 1, rejected: [], removed: false });
  assert.match(text, /\| Bidding change \|.*\| \+2\.39 \|/);
  assert.match(text, /Not linked to a supported cause.*\+2\.46/);
});
test("a budget cut returns its direct evidence and its open question", () => {
  const o = box.run("check_change_timing", { client_id: "acme", change_event_id: "acme-chg-0011" }).output as any;
  assert.equal(o.budget_check.spend_reached_budget, false);
  const lost = (d: string) => o.daily_for_changed_campaign.find((x: any) => x.date === d).impression_share_lost_to_budget_pct;
  assert.ok(lost("2026-12-01") < 5 && lost("2026-12-03") > 20);
  assert.match(o.warnings[0], /never reached the new budget of 220 \(highest day: 188\.86\)/);
});
test("a tracking edit in the period must be mentioned", () => {
  const g = new Toolbox("globex"), args = { ...two, client_id: "globex" };
  const e = [["explain_cpa_change", args], ["get_change_history", { client_id: "globex", start_date: "2026-11-23", end_date: "2026-12-06" }], ["compare_ads_with_ga4", args]]
    .map(([t, a], i) => ({ id: `T${i + 1}`, ...g.run(t as string, a) }));
  const a = answerSchema.parse({ headline: "It rose 36.07%.", breakdown_source: "T1", causes: [{ cause: "New landing page", label: "supported", evidence: "globex-chg-0009.", sources: ["T2"] }] });
  assert.match(review(a, e, "").problems.join(), /globex-chg-0008/);
});
test("parts that keep failing are removed", () => {
  const r = review(answer({ findings: [{ statement: "It rose 99%.", sources: ["T1"] }, { statement: "It rose 37.42%.", sources: ["T1"] }] }), all, "", true);
  assert.deepEqual(r.answer.findings.map((f) => f.statement), ["It rose 37.42%."]);
});

const sql = (q: string) => box.run("run_sql", { client_id: "acme", purpose: "test", sql: q }).output as any;
test("generated SQL works and matches the ready-made tool", () => {
  const o = sql("SELECT ROUND(SUM(cost)/SUM(conversions),2) AS cpa, group_concat(row_id) AS source_row_ids FROM campaign_daily WHERE campaign_type='SEARCH' AND date BETWEEN '2026-11-30' AND '2026-12-06'");
  assert.equal(o.rows[0].cpa, 17.79);
  assert.equal(o.rows[0].source_row_ids.length, 42);
});
test("generated SQL sees only this client", () => {
  for (const t of ["campaign_daily", "keyword_daily", "ga4_source_medium", "ga4_landing_page"]) {
    assert.equal(sql(`SELECT COUNT(*) AS n FROM ${t} WHERE row_id NOT LIKE 'acme-%'`).rows[0].n, 0, t);
  }
  assert.equal(sql("SELECT COUNT(*) AS n FROM change_history WHERE change_event_id NOT LIKE 'acme-%'").rows[0].n, 0);
});
test("SQL that tries to get out is refused", () => {
  for (const q of ["ATTACH 'fixtures/initech/meta.json' AS x", "SELECT 1 FROM campaign_daily; ATTACH 'x' AS y", "/* SELECT */ ATTACH 'x' AS y",
    "SELECT 1 FROM campaign_daily -- ;\n; ATTACH 'x' AS y", "PRAGMA database_list", "SELECT * FROM pragma_database_list, campaign_daily", "SELECT load_extension('x') FROM campaign_daily",
    "SELECT 38 AS made_up", "WITH a AS (SELECT 1) DELETE FROM campaign_daily", "SELECT sql FROM sqlite_master"]) assert.throws(() => checkSql(q), Error, q);
  assert.throws(() => sql("SELECT readfile('fixtures/initech/meta.json') FROM campaign_daily"), /no such function/);
});
test("a runaway query is stopped", () => assert.throws(() => sql("WITH RECURSIVE r(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM r) SELECT COUNT(*) FROM r, campaign_daily"), /stopped/));
test("a figure typed into SQL is not evidence", () => {
  const e: Evidence = { id: "T9", ...box.run("run_sql", { client_id: "acme", purpose: "x", sql: "SELECT 38.5 AS rise_pct FROM campaign_daily LIMIT 1" }) };
  bad("It rose 38.5%.", /38\.5%? is not in/, [e]);
});
test("row ranges never cover rows that were not used", () => assert.equal(compactIds(["a-001", "a-002", "a-003", "a-007"]), "a-001 to a-003, a-007"));
test("every tool result, for every client and every account change, can be printed as a source", () => {
  const week = { start_date: "2026-11-23", end_date: "2026-12-06" };
  const calls: [string, object][] = [["get_account_info", {}], ["get_change_history", { start_date: "2026-10-12", end_date: "2026-12-06" }], ["compare_ads_with_ga4", two],
    ...["total", "campaign", "device", "campaign_device", "date", "campaign_date"].map((group_by) => ["get_campaign_metrics", { ...week, group_by }] as [string, object]),
    ...[true, false].map((by_device) => ["get_keyword_metrics", { ...week, by_device }] as [string, object]),
    ...["total", "source_medium", "landing_page", "date"].map((group_by) => ["get_ga4_metrics", { ...week, traffic: "all", group_by }] as [string, object]),
    ...["campaign", "campaign_device", "keyword"].map((segment_by) => ["explain_cpa_change", { ...two, segment_by }] as [string, object]),
    ...["ads_total", "ads_campaign", "ads_device", "ads_campaign_device", "ads_keyword", "ga4_source_medium", "ga4_landing_page"].map((source) => ["compare_periods", { ...two, source }] as [string, object]),
    ["run_sql", { purpose: "test", sql: "SELECT campaign_name, SUM(cost) AS cost, group_concat(row_id) AS source_row_ids FROM campaign_daily GROUP BY 1" }]];
  for (const client_id of ["acme", "globex", "initech"]) {
    const b = new Toolbox(client_id);
    const changes = (b.run("get_change_history", { client_id, start_date: "2026-10-12", end_date: "2026-12-06" }).output as any).rows as { change_event_id: string }[];
    for (const [tool, args] of [...calls, ...changes.map((c) => ["check_change_timing", { change_event_id: c.change_event_id }] as [string, object])]) {
      const e: Evidence = { id: "T1", ...b.run(tool, { ...args, client_id }) };
      const text = render(answerSchema.parse({ headline: "x", findings: [{ statement: "y", sources: ["T1"] }], breakdown_source: tool === "explain_cpa_change" ? "T1" : null }), [e], [{ id: "T1", row: 0 }], { checked: 0, rejected: [], removed: false });
      assert.ok(text.includes(`**T1: \`${tool}\`**`) && !/undefined|\[object|NaN/.test(text), `${client_id} ${tool} ${JSON.stringify(args)}\n${text.slice(0, 1500)}`);
    }
  }
});
