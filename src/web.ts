// Public web search. Kept apart from the client's data in both directions:
// - nothing about the client may go out: the query is checked by code before it is sent;
// - nothing from the web may come in as evidence: code prints the quotes, and the investigating AI never sees them.
import { z } from "zod";
import { PermissionError } from "./data.ts";
import type { Meta } from "./data.ts";
import { endpoint, limitedFetch } from "./llm.ts";

export interface PublicQuote { quote: string; title: string; url: string }
export interface PublicSearch { query: string; quotes: PublicQuote[] }

export const webSchema = z.object({
  client_id: z.string().describe("Must be this session's client"),
  query: z.string().min(5).max(200).describe("General public question, for example: Google Ads outage December 2026. No client name and no account figures"),
});
export const webDescription = "Search the public web for outside context (outages, holidays, platform news). Use it only when the user asks about outside factors. The quotes are printed for the user in a separate section. You do not see them, and they are not evidence for any cause.";

/** Returns why a query may not leave the building, or null if it may. */
export function queryProblem(query: string, meta: Meta): string | null {
  const text = query.toLowerCase();
  const names = [meta.client_id, meta.client_name, ...meta.client_name.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3)];
  const found = names.find((n) => text.includes(n.toLowerCase()));
  if (found) return `The query contains "${found}", which is part of the client's name. Search without it.`;
  if (/@|https?:/.test(text)) return "The query contains an email address or a link.";
  // Dates are fine. Any other number could be an account figure or an account ID.
  const numbers = text.replace(/\b20\d\d-\d\d-\d\d\b/g, " ").match(/\d[\d.,-]*\d|\d/g) ?? [];
  const bad = numbers.find((n) => !/^(20\d\d|[12]?\d|3[01])$/.test(n));
  if (bad || /[%$€£₹]/.test(text)) return "The query contains a figure. Only dates are allowed.";
  return null;
}

/** Makes text from a web page safe to print: one line, no Markdown or HTML, limited length. */
const plain = (v: unknown, max: number) => {
  const t = String(v ?? "").replace(/[<>*_#|`[\]\\]/g, " ").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max)}...` : t;
};

export function readQuotes(body: any): PublicQuote[] {
  const m = body?.choices?.[0]?.message ?? {};
  const items = [m.provider_specific_fields?.citations, m.annotations].flat(3).filter(Boolean).map((c: any) => c.url_citation ?? c);
  const quotes = items.filter((c: any) => /^https?:\/\/[^\s<>()]+$/.test(String(c.url)))
    .map((c: any) => ({ quote: plain(c.cited_text ?? c.content, 300), title: plain(c.title, 120), url: String(c.url) }));
  return [...new Map(quotes.map((q) => [q.url + q.quote, q])).values()].slice(0, 5);
}

export async function searchWeb(args: unknown, meta: Meta, notify: (text: string) => void, signal: AbortSignal): Promise<PublicSearch> {
  if ((args as { client_id?: unknown } | null)?.client_id !== meta.client_id) throw new PermissionError("Refused: this session can only read its own client's data.");
  const { query } = webSchema.parse(args);
  const problem = queryProblem(query, meta);
  if (problem) throw new Error(problem);
  const { baseURL, apiKey } = endpoint();
  const res = await limitedFetch(notify)(`${baseURL}/chat/completions`, {
    method: "POST", signal: AbortSignal.any([signal, AbortSignal.timeout(120_000)]),
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: process.env.LLM_SEARCH_MODEL || "claude-haiku-5-5", max_tokens: 1500, web_search_options: { search_context_size: "low" },
      messages: [{ role: "user", content: `Search the web and answer in at most three sentences, citing your sources: ${query}` }],
    }),
  });
  if (!res.ok) { await res.body?.cancel(); throw new Error(`Web search is not available (HTTP ${res.status}).`); }
  return { query, quotes: readQuotes(await res.json()) };
}

export function renderPublic(searches: PublicSearch[]) {
  return [
    "### Public context from the web",
    "Not from this client's data. Not checked, and not used as evidence for any cause above.",
    ...searches.flatMap((s) => [`- Search: "${plain(s.query, 200)}"`,
      ...(s.quotes.length ? s.quotes.map((q) => `  - ${q.quote ? `"${q.quote}" ` : ""}${q.title}: ${q.url}`) : ["  - No quotable source was found."])]),
  ].join("\n");
}
