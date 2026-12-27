// The agent must work on data it has never seen: another folder, a new client ID, other campaign names, amounts, currency and dates.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { runTurn } from "../src/agent.ts";
import { ClientData, fixturesDir } from "../src/data.ts";
import { addDays, defaultPeriods } from "../src/dates.ts";
import { loadSession } from "../src/sessions.ts";
import { Toolbox } from "../src/tools.ts";

const dir = mkdtempSync(join(tmpdir(), "other-")), root = join(dir, "clients"), from = join(fixturesDir(), "acme");
const SHIFT = 35, COST = 1.7;
mkdirSync(join(root, "zeta-9"), { recursive: true });
for (const f of readdirSync(from)) {
  const text = readFileSync(join(from, f), "utf8")
    .replace(/Search - Generic/g, "Suche | Allgemein").replace(/Search - Brand/g, "Suche Marke").replace(/acme/g, "zeta-9").replace(/Acme Outdoor Co/g, "Zeta GmbH").replace(/"USD"/g, '"EUR"')
    .replace(/\d{4}-\d{2}-\d{2}/g, (d) => addDays(d, SHIFT)).replace(/"cost":\s*([\d.]+)/g, (_, n) => `"cost": ${(Number(n) * COST).toFixed(2)}`);
  writeFileSync(join(root, "zeta-9", f), text);
}
let replies: [string, object][][] = [];
const fake = createServer((req, res) => {
  req.resume().on("end", () => res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ id: "x", object: "chat.completion", created: 1, model: "m",
    choices: [{ index: 0, finish_reason: "tool_calls", message: { role: "assistant", content: null, tool_calls: replies.shift()!.map(([name, args], i) => ({ id: `c${replies.length}_${i}`, type: "function", function: { name, arguments: JSON.stringify(args) } })) } }],
    usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } })));
});
const oldRoot = process.env.FIXTURES_DIR;
before(async () => {
  await new Promise<void>((r) => fake.listen(0, "127.0.0.1", r));
  Object.assign(process.env, { FIXTURES_DIR: root, DATA_DIR: join(dir, "data"), LLM_BASE_URL: `http://127.0.0.1:${(fake.address() as AddressInfo).port}`, LLM_API_KEY: "test", LLM_CALLS_PER_MINUTE: "1000" });
});
after(() => {
  if (oldRoot === undefined) delete process.env.FIXTURES_DIR; else process.env.FIXTURES_DIR = oldRoot;
  fake.closeAllConnections(); fake.close(); rmSync(dir, { recursive: true, force: true });
});

test("a full investigation works on another data folder with new names, amounts and dates", async () => {
  const client_id = "zeta-9", { last_week: a, previous_week: b } = defaultPeriods(ClientData.open(client_id).meta.data_end);
  const two = { client_id, before_start: b.start, before_end: b.end, after_start: a.start, after_end: a.end };
  const box = new Toolbox(client_id), change = "zeta-9-chg-0010";
  const cpa = (box.run("explain_cpa_change", two).output as any).cost_per_conversion;
  assert.ok(Math.abs(cpa.before / 12.94 - COST) < 0.01); // amounts really changed
  replies = [
    [["explain_cpa_change", two], ["get_change_history", { client_id, start_date: b.start, end_date: a.end }], ["compare_ads_with_ga4", two], ["check_change_timing", { client_id, change_event_id: change }]],
    [["submit_answer", { headline: `Cost per conversion went from ${cpa.before} to ${cpa.after} EUR.`, breakdown_source: "T1",
      findings: [{ statement: "Cost per conversion rose.", sources: ["T1"] }],
      causes: [{ cause: "Bidding change", label: "supported", evidence: `It was made on ${addDays("2026-12-01", SHIFT)}.`, sources: ["T2", "T4"], change_event_id: change,
        explains: [{ segment: "Suche | Allgemein", driver: "cost_per_click" }] }] }]],
  ];
  const events: string[] = [];
  await runTurn(loadSession(client_id, "z1"), "What happened?", (e) => events.push(`${e.type}: ${e.text}`), new AbortController().signal);
  assert.ok(!events.some((e) => e.startsWith("check:")), events.join("\n"));
  const answer = events.at(-1)!;
  assert.match(answer, /EUR/);
  assert.match(answer, /SUPPORTED: Bidding change/);
  assert.match(answer, /\| Suche \/ Allgemein \|/); // a "|" in a campaign name does not break the table
  assert.ok(!/acme/i.test(answer));
});
test("the sample clients are unknown in the other folder", () => {
  assert.throws(() => new Toolbox("acme"), /Unknown client/);
});
