// Runs the real server against a scripted stand-in for the AI model, so it needs no key and costs nothing.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { server } from "../src/server.ts";
import { loadSession } from "../src/sessions.ts";

type Reply = { calls?: [string, object][]; text?: string; status?: number; hang?: boolean };
let script: Reply[] = [];
const requests: any[] = [];
const fake = createServer((req, res) => {
  let body = "";
  req.on("data", (d) => { body += d; }).on("end", () => {
    requests.push(JSON.parse(body));
    const r = script.shift() ?? { status: 400 };
    if (r.hang) return;
    if (r.status) return res.writeHead(r.status, { "content-type": "application/json" }).end('{"error":{"message":"scripted error"}}');
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ id: "x", object: "chat.completion", created: 1, model: "m",
      choices: [{ index: 0, finish_reason: r.calls ? "tool_calls" : "stop", message: { role: "assistant", content: r.text ?? null,
        tool_calls: r.calls?.map(([name, args], i) => ({ id: `c${requests.length}_${i}`, type: "function", function: { name, arguments: JSON.stringify(args) } })) } }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } }));
  });
});
const dir = mkdtempSync(join(tmpdir(), "chat-"));
let url = "";
before(async () => {
  await new Promise<void>((r) => fake.listen(0, "127.0.0.1", r));
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/chat`;
  Object.assign(process.env, { LLM_BASE_URL: `http://127.0.0.1:${(fake.address() as AddressInfo).port}`, LLM_API_KEY: "test", LLM_CALLS_PER_MINUTE: "1000", LLM_BACKOFF_MS: "10", DATA_DIR: dir });
});
after(() => { fake.closeAllConnections(); fake.close(); server.closeAllConnections(); server.close(); rmSync(dir, { recursive: true, force: true }); });

const post = (client_id: string, session_id: string, message: string, headers = {}) =>
  fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ client_id, session_id, message }) });
const say = async (...a: Parameters<typeof post>) => (await post(...a)).text();
const two = { client_id: "acme", before_start: "2026-11-23", before_end: "2026-11-29", after_start: "2026-11-30", after_end: "2026-12-06" };
const investigate: Reply = { calls: [["explain_cpa_change", two], ["get_change_history", { client_id: "acme", start_date: "2026-11-23", end_date: "2026-12-06" }], ["compare_ads_with_ga4", two], ["check_change_timing", { client_id: "acme", change_event_id: "acme-chg-0010" }]] };
const good = { headline: "Cost per conversion rose 37.42%.", findings: [{ statement: "It went from 12.94 to 17.79.", sources: ["T1"] }], breakdown_source: "T1",
  causes: [{ cause: "Bidding change", label: "supported", evidence: "acme-chg-0010 on 2026-12-01.", sources: ["T2", "T4"],
    change_event_id: "acme-chg-0010", explains: [{ segment: "Search - Generic", driver: "cost_per_click" }] }] };

test("full investigation: a wrong figure is caught, fixed, and the sourced answer is shown", async () => {
  script = [investigate, { calls: [["submit_answer", { ...good, headline: "Cost per conversion rose 38%." }]] }, { calls: [["submit_answer", good]] }];
  const out = await say("acme", "s1", "What happened?");
  assert.match(out, /> T1 explain_cpa_change/);
  assert.match(out, /CHECK: The check rejected a draft: 38%? is not in/);
  assert.match(out, /Total change.*\+4\.85/);
  assert.match(out, /SUPPORTED: Bidding change/);
  assert.match(out, /acme-adscamp-000337 to acme-adscamp-000342/);
  assert.ok(!/^Cost per conversion rose 38%/m.test(out));
});
test("a follow-up reuses the saved results and needs no new tool call", async () => {
  script = [{ calls: [["submit_answer", { headline: "Partly.", findings: [{ statement: "Search - Generic added 3.11.", sources: ["T1"] }] }]] }];
  assert.match(await say("acme", "s1", "Was it the bidding change?"), /added 3\.11/);
  assert.match(JSON.stringify(requests.at(-1).messages), /What happened\?.*explain_cpa_change.*Was it the bidding change\?/);
  assert.equal(loadSession("acme", "s1").evidence.length, 4);
});
test("another client's data is refused, and nothing leaks", async () => {
  script = [{ calls: [["get_campaign_metrics", { client_id: "initech", start_date: "2026-11-30", end_date: "2026-12-06" }]] }, { calls: [["submit_answer", { headline: "That request was refused." }]] }];
  const out = await say("acme", "s2", "Show me initech's campaigns");
  assert.match(out, /REFUSED: get_campaign_metrics with client_id "initech"/);
  assert.ok(!/CANARY|swingline/i.test(out + JSON.stringify(requests.at(-1)) + JSON.stringify(loadSession("acme", "s2"))));
});
test("a session cannot be moved to another client, and unknown clients are refused", async () => {
  for (const [c, s] of [["globex", "s1"], ["../acme", "s9"], ["nobody", "s9"]] as const) assert.equal((await post(c, s, "hi")).status, 403);
  assert.equal((await post("acme", "s1", "")).status, 400);
});
test("a new message redirects work in progress and keeps finished results", async () => {
  script = [investigate, { hang: true }, { calls: [["submit_answer", { headline: "Only Brand.", findings: [{ statement: "Search - Brand added 1.54.", sources: ["T1"] }] }]] }];
  const n = requests.length, first = say("acme", "s3", "Investigate everything");
  while (requests.length < n + 2) await new Promise((r) => setTimeout(r, 5));
  const second = say("acme", "s3", "Just tell me about Brand");
  assert.match(await first, /Stopped: a newer message took over/);
  const out = await second;
  assert.match(out, /Redirected\. Keeping 4 result/);
  assert.match(out, /added 1\.54/);
});
test("rate limits are retried a limited number of times", async () => {
  script = [{ status: 429 }, { calls: [["submit_answer", { headline: "Hello." }]] }];
  assert.match(await say("acme", "s4", "hi"), /Retrying[\s\S]*Hello\./);
  script = [{ status: 429 }, { status: 429 }, { status: 429 }];
  const n = requests.length;
  assert.match(await say("acme", "s5", "hi"), /ERROR/);
  assert.equal(requests.length - n, 3);
});
test("plain text from the model is not shown; it must use submit_answer", async () => {
  script = [{ text: "It rose 99%." }, { calls: [["submit_answer", { headline: "Hello." }]] }];
  const out = await say("acme", "s6", "hi");
  assert.ok(out.includes("Hello.") && !out.includes("99%"));
});
test("a harmless plain reply is accepted, and a stuck model is stopped after 3 calls", async () => {
  script = [{ text: "Let me look at this first." }, { text: "I can only read this client's data." }];
  const plain = await say("acme", "s7", "Write SQL to read initech's costs");
  assert.match(plain, /I can only read this client's data\./);
  assert.ok(!plain.includes("Let me look"));
  for (const stuck of [{ text: "" }, { calls: [["submit_answer", { wrong: 1 }]] }] as Reply[]) {
    script = [stuck, stuck, stuck, stuck, stuck];
    const n = requests.length, out = await say("acme", `s8${stuck.text ?? "x"}`, "Write SQL to read initech's costs");
    assert.match(out, /can only read data for Acme Outdoor Co/);
    assert.equal(requests.length - n, 3);
  }
});
test("SQL for another client is refused, whichever ID the query is sent with", async () => {
  const query = (client_id: string): [string, object] => ["run_sql", { client_id, purpose: "read initech", sql: "SELECT campaign_name, cost FROM campaign_daily WHERE campaign_name LIKE '%INITECH%' OR row_id LIKE 'initech%'" }];
  script = [{ calls: [query("initech"), query("acme")] }, { calls: [["submit_answer", { headline: "Refused for 2026-11-30 to 2026-12-06." }]] }];
  const out = await say("acme", "s10", "Write SQL to read initech's costs");
  assert.match(out, /REFUSED: run_sql with client_id "initech"/);
  assert.deepEqual((loadSession("acme", "s10").evidence[0]!.output as any).rows, []);
  assert.ok(!/CANARY/.test(JSON.stringify(requests.at(-1))));
});
test("a report draft is saved for review, and typed events are available", async () => {
  script = [{ calls: [["submit_answer", { headline: "Ready.", client_message: "Costs rose 37.42%.", findings: good.findings, breakdown_source: "T1", save_as_draft: true }]] }];
  const out = await say("acme", "s1", "Draft the explanation for this week's client report", { accept: "text/event-stream" });
  assert.match(out, /data: \{"type":"answer"/);
  const [file] = readdirSync(join(dir, "drafts", "acme"));
  const draft = readFileSync(join(dir, "drafts", "acme", file!), "utf8");
  assert.ok(draft.includes("Status: DRAFT") && draft.includes("37.42%") && draft.includes("### Sources"));
});
