// Runs SQL written by the AI, for questions the ready-made tools do not cover. Why it is isolated:
//  1. A new process is started for every query and given only this client's rows, through stdin.
//  2. Node's --permission flag blocks files and other programs, and the process gets no environment
//     variables, so it cannot see the API key or FIXTURES_DIR.
//  3. Only a single SELECT is accepted. This matters: testing showed that SQLite's ATTACH command can
//     open files in spite of --permission.
//  4. A time limit, a memory limit and a row limit stop runaway queries.
import { spawnSync } from "node:child_process";
import type { ClientData } from "./data.ts";
import { toLocal } from "./dates.ts";

const MAX_ROWS = 200;
export const tableHelp = "Tables: "
  + "campaign_daily(row_id, date, campaign_id, campaign_name, campaign_type, device, impressions, clicks, cost, conversions, conversions_value, search_impression_share, search_budget_lost_impression_share, search_rank_lost_impression_share); "
  + "keyword_daily(row_id, date, campaign_id, campaign_name, ad_group, keyword, match_type, device, impressions, clicks, cost, conversions, conversions_value); "
  + "change_history(change_event_id, timestamp_utc, local_date, user_email, resource_type, resource_name, change_type, old_value, new_value); "
  + "ga4_source_medium(row_id, date, session_source, session_medium, sessions, total_users, engaged_sessions, key_event_conversions, purchase_revenue); "
  + "ga4_landing_page(same columns as ga4_source_medium, plus landing_page). "
  + "Google Ads traffic in GA4 is session_source = 'google' AND session_medium = 'cpc'.";

const worker = `
const { DatabaseSync } = require('node:sqlite');
let input = '';
process.stdin.on('data', (d) => { input += d; }).on('end', () => {
  try {
    const { tables, sql, max } = JSON.parse(input);
    const db = new DatabaseSync(':memory:');
    for (const [name, rows] of Object.entries(tables)) {
      const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
      if (!cols.length) continue;
      db.exec('CREATE TABLE ' + name + ' (' + cols.map((c) => JSON.stringify(c)).join(',') + ')');
      const insert = db.prepare('INSERT INTO ' + name + ' VALUES (' + cols.map(() => '?').join(',') + ')');
      db.exec('BEGIN');
      for (const r of rows) insert.run(...cols.map((c) => r[c] ?? null));
      db.exec('COMMIT');
    }
    db.exec('PRAGMA query_only = ON');
    const rows = [];
    let more = false;
    for (const r of db.prepare(sql).iterate()) { if (rows.length === max) { more = true; break; } rows.push(r); }
    process.stdout.write(JSON.stringify({ rows, more }));
  } catch (e) { process.stdout.write(JSON.stringify({ error: String(e.message) })); }
});`;

/** Removes comments and quoted text, so neither can hide a second statement. */
const bare = (sql: string) => sql.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g, " ");

export function checkSql(sql: string) {
  const text = bare(sql).trim().replace(/;\s*$/, "");
  if (text.includes(";")) throw new Error("Only one statement is allowed");
  if (!/^(select|with)\b/i.test(text)) throw new Error("Only SELECT queries are allowed");
  if (/\b(attach|detach|pragma\w*|load_extension|insert|update|delete|drop|create|alter|vacuum)\b/i.test(text)) throw new Error("This query uses a command that is not allowed");
  if (!/\b(campaign_daily|keyword_daily|change_history|ga4_source_medium|ga4_landing_page)\b/i.test(text)) throw new Error("The query must read one of the client's tables");
}

/** Numbers typed into the query. The checker refuses these as evidence. */
export const typedNumbers = (sql: string) => (sql
  .replace(/\d{4}-\d{2}-\d{2}/g, " ").replace(/,\s*\d\s*\)/g, ")") // dates and ROUND(x, 2) are not figures
  .match(/(?<![\w.])\d+(?:\.\d+)?/g) ?? []).map(Number);

export function runSql(data: ClientData, sql: string) {
  checkSql(sql);
  const tables = {
    campaign_daily: data.campaigns(), keyword_daily: data.keywords(),
    ga4_source_medium: data.sourceMedium(), ga4_landing_page: data.landingPages(),
    change_history: data.changes().map((r) => ({ ...r, local_date: toLocal(r.timestamp_utc, data.meta.timezone).date })),
  };
  const run = spawnSync(process.execPath, ["--permission", "--max-old-space-size=256", "--no-warnings", "-e", worker], {
    input: JSON.stringify({ tables, sql, max: MAX_ROWS }), env: {}, encoding: "utf8", timeout: 8000, killSignal: "SIGKILL", maxBuffer: 5_000_000, windowsHide: true,
  });
  if (run.error || run.status !== 0) throw new Error("The query was stopped: it took too long or used too much memory");
  const out = JSON.parse(run.stdout) as { rows?: Record<string, unknown>[]; more?: boolean; error?: string };
  if (out.error) throw new Error(`SQL error: ${out.error}`);
  return {
    warnings: out.more ? [`Only the first ${MAX_ROWS} rows are shown`] : [],
    rows: out.rows!.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k,
      k === "source_row_ids" && typeof v === "string" ? v.split(",") : typeof v === "number" ? Number(v.toFixed(4)) : v]))),
  };
}
