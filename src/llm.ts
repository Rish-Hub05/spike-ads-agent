// The connection to the AI model: settings, the 10-calls-a-minute limit and back-off.
import { setTimeout as sleep } from "node:timers/promises";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

const starts: number[] = [];
const MINUTE = 60_000;

export function endpoint() {
  const { LLM_BASE_URL, LLM_API_KEY } = process.env;
  if (!LLM_BASE_URL || !LLM_API_KEY) throw new Error("Set LLM_BASE_URL and LLM_API_KEY in the .env file (see .env.example).");
  const base = LLM_BASE_URL.replace(/\/+$/, "");
  return { baseURL: base.endsWith("/v1") ? base : `${base}/v1`, apiKey: LLM_API_KEY };
}

/** fetch() with the shared rate limit and back-off. Every call to the AI service goes through it. */
export function limitedFetch(notify: (text: string) => void): typeof fetch {
  const perMinute = Number(process.env.LLM_CALLS_PER_MINUTE || 9); // one below the limit of 10

  return async (url, init) => {
    const signal = init?.signal ?? undefined;
    for (let attempt = 0; ; attempt++) {
      for (;;) {
        while (starts.length && Date.now() - starts[0]! >= MINUTE) starts.shift();
        if (starts.length < perMinute) break;
        const wait = MINUTE - (Date.now() - starts[0]!) + 50;
        notify(`Waiting ${Math.ceil(wait / 1000)}s to stay under the AI rate limit`);
        await sleep(wait, undefined, { signal });
      }
      starts.push(Date.now());
      const res = await fetch(url, init);
      // Only temporary errors are retried, and at most twice, so a failure cannot burn the budget.
      if (![429, 500, 502, 503, 504].includes(res.status) || attempt === 2) return res;
      await res.body?.cancel();
      const asked = Number(res.headers.get("retry-after"));
      const wait = Math.min(asked > 0 ? asked * 1000 : Number(process.env.LLM_BACKOFF_MS || 5000) * 3 ** attempt, MINUTE);
      notify(`The AI service is busy (HTTP ${res.status}). Retrying in ${Math.ceil(wait / 1000)}s`);
      await sleep(wait, undefined, { signal });
    }
  };
}

export function createModel(notify: (text: string) => void) {
  return createOpenAICompatible({ name: "litellm", ...endpoint(), fetch: limitedFetch(notify) })(process.env.LLM_MODEL || "claude-sonnet-5-5");
}
