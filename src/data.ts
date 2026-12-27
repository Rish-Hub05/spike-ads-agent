// The ONLY file that reads client data. To move to the real Google Ads / GA4 APIs, replace this file.
import { readFileSync, readdirSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";

export interface Meta {
  client_id: string; client_name: string; currency: string; timezone: string;
  google_ads_customer_id: string; ga4_property: string; data_start: string; data_end: string;
}
export interface AdsRow {
  row_id: string; date: string; campaign_id: number; campaign_name: string; device: string;
  impressions: number; clicks: number; cost: number; conversions: number; conversions_value: number;
}
export interface CampaignRow extends AdsRow {
  campaign_type: string;
  search_impression_share: number | null;
  search_budget_lost_impression_share: number | null;
  search_rank_lost_impression_share: number | null;
}
export interface KeywordRow extends AdsRow { ad_group: string; keyword: string; match_type: string }
export interface ChangeRow {
  change_event_id: string; timestamp_utc: string; user_email: string; resource_type: string;
  resource_name: string; change_type: string; old_value: string; new_value: string;
}
export interface Ga4Row {
  row_id: string; date: string; session_source: string; session_medium: string; sessions: number;
  total_users: number; engaged_sessions: number; key_event_conversions: number; purchase_revenue: number;
}
export interface Ga4LandingRow extends Ga4Row { landing_page: string }

export class PermissionError extends Error { override name = "PermissionError" }

export const fixturesDir = () => resolve(process.env.FIXTURES_DIR || "./fixtures");

/** One client's data. It never exposes a path, so a tool holding it cannot reach another client. */
export class ClientData {
  readonly meta: Meta;
  readonly #dir: string;
  readonly #cache = new Map<string, unknown[]>();

  private constructor(dir: string, meta: Meta) { this.#dir = dir; this.meta = meta; }

  static open(clientId: string, root = fixturesDir()): ClientData {
    // Exact match against real folder names: "../x", "a/b" and links to elsewhere can never match.
    const found = readdirSync(root, { withFileTypes: true })
      .some((e) => e.isDirectory() && e.name === clientId);
    if (!found) throw new PermissionError("Unknown client, or no access to it.");
    const dir = realpathSync(join(root, clientId));
    const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as Meta;
    if (meta.client_id !== clientId) throw new PermissionError("Client folder and meta.json do not match.");
    return new ClientData(dir, meta);
  }

  #rows<T>(file: string): T[] {
    let rows = this.#cache.get(file);
    if (!rows) {
      const json = JSON.parse(readFileSync(join(this.#dir, file), "utf8")) as { client_id: string; rows: unknown[] };
      // Second check: a file with another client's label is refused even if it sits in this folder.
      if (json.client_id !== this.meta.client_id) throw new PermissionError(`${file} belongs to a different client.`);
      rows = json.rows;
      this.#cache.set(file, rows);
    }
    return rows as T[];
  }

  campaigns() { return this.#rows<CampaignRow>("ads_campaign_daily.json"); }
  keywords() { return this.#rows<KeywordRow>("ads_keyword_daily.json"); }
  changes() { return this.#rows<ChangeRow>("ads_change_history.json"); }
  sourceMedium() { return this.#rows<Ga4Row>("ga4_source_medium.json"); }
  landingPages() { return this.#rows<Ga4LandingRow>("ga4_landing_page.json"); }
}
