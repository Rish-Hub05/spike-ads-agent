// Run one tool by hand:  npm run tool -- acme explain_cpa_change
// Optional third argument: JSON parameters. Dates default to last week and the week before.
import { ClientData } from "./data.ts";
import { defaultPeriods } from "./dates.ts";
import { Toolbox, tools } from "./tools.ts";

const [clientId, name, json] = process.argv.slice(2);
if (!clientId || !name || !tools[name]) {
  console.error(`Usage: npm run tool -- <client_id> <tool> [json]\nTools: ${Object.keys(tools).join(", ")}`);
  process.exit(1);
}
try {
  const { last_week: a, previous_week: b } = defaultPeriods(ClientData.open(clientId).meta.data_end);
  const defaults: Record<string, unknown> = {
    client_id: clientId, start_date: a.start, end_date: a.end, traffic: "google_ads",
    before_start: b.start, before_end: b.end, after_start: a.start, after_end: a.end,
  };
  const used = Object.fromEntries(Object.entries(defaults).filter(([k]) => k in tools[name]!.schema.shape));
  const record = new Toolbox(clientId).run(name, { ...used, ...(json ? JSON.parse(json) : {}) });
  // Shorten long ID lists on screen only; the tool itself returns every ID.
  console.log(JSON.stringify(record, (_, v) => Array.isArray(v) && typeof v[0] === "string" && v.length > 4
    ? `${v[0]} ... ${v.at(-1)} (${v.length} rows)` : v, 2));
} catch (e) {
  console.error(`${(e as Error).name}: ${(e as Error).message}`);
  process.exit(1);
}
