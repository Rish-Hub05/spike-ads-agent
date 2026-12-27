import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ClientData, PermissionError } from "../src/data.ts";
import { Toolbox, tools } from "../src/tools.ts";

const args = {
  start_date: "2026-11-30", end_date: "2026-12-06", traffic: "all",
  before_start: "2026-11-23", before_end: "2026-11-29", after_start: "2026-11-30", after_end: "2026-12-06",
  source: "ads_campaign", change_event_id: "acme-chg-0010", purpose: "test", sql: "SELECT campaign_name FROM campaign_daily",
};
const argsFor = (tool: string, client_id: unknown) => ({
  ...Object.fromEntries(Object.entries(args).filter(([k]) => k in tools[tool]!.schema.shape)), client_id });

for (const name of Object.keys(tools)) {
  test(`${name}: own client works, another client is refused`, () => {
    const box = new Toolbox("acme");
    assert.ok(!/initech|globex/i.test(JSON.stringify(box.run(name, argsFor(name, "acme")))));
    for (const other of ["initech", "globex", "ACME", "acme ", "../initech", undefined, ["acme"]]) {
      assert.throws(() => box.run(name, argsFor(name, other)), PermissionError, String(other));
    }
  });
}

test("a refusal does not reveal whether the other client exists", () => {
  const message = (id: string) => { try { new Toolbox("acme").run("get_account_info", { client_id: id }); } catch (e) { return (e as Error).message; } };
  assert.equal(message("initech"), message("no-such-client"));
});

test("path tricks cannot open a client", () => {
  for (const id of ["", ".", "..", "../fixtures/initech", "acme/../initech", "./acme"]) {
    assert.throws(() => ClientData.open(id), PermissionError, id);
  }
});

test("the session's client cannot be changed after it starts", () => {
  const box = new Toolbox("acme");
  assert.throws(() => { (box as { clientId: string }).clientId = "initech"; }, TypeError);
});

test("mislabelled files and links to another client are refused", (t) => {
  const root = mkdtempSync(join(tmpdir(), "fixtures-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync("fixtures", root, { recursive: true });
  const file = "ads_change_history.json";
  writeFileSync(join(root, "acme", file), readFileSync(join(root, "initech", file)));
  assert.throws(() => new Toolbox("acme", root).run("get_change_history", argsFor("get_change_history", "acme")), PermissionError);
  try { symlinkSync(join(root, "initech"), join(root, "sneaky"), "junction"); } catch { return; }
  assert.throws(() => ClientData.open("sneaky", root), PermissionError);
});
