// POST /chat streams the reply. GET / is a small chat page.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { runTurn } from "./agent.ts";
import type { AgentEvent } from "./agent.ts";
import { ClientData, PermissionError } from "./data.ts";
import { loadSession, saveSession } from "./sessions.ts";

const page = readFileSync(new URL("./chat.html", import.meta.url));
const requestSchema = z.object({ client_id: z.string().min(1).max(200), session_id: z.string().min(1).max(200), message: z.string().trim().min(1).max(8000) });

// One turn at a time per session. A new message stops the running turn and then continues with its results.
const running = new Map<string, { stop: AbortController; done: Promise<void> }>();

async function readBody(req: IncomingMessage) {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const c of req) { size += c.length; if (size > 100_000) throw new Error("Request is too large"); parts.push(c); }
  return Buffer.concat(parts).toString("utf8");
}

const label = { progress: "> ", refused: "> REFUSED: ", check: "> CHECK: ", notice: "> NOTE: ", error: "ERROR: ", answer: "" };

async function chat(req: IncomingMessage, res: ServerResponse) {
  const fail = (status: number, error: string) => { res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify({ error })); };
  let input: z.infer<typeof requestSchema>;
  try { input = requestSchema.parse(JSON.parse(await readBody(req))); } catch { return fail(400, "Send JSON with client_id, session_id and message (all text, not empty)."); }
  try { ClientData.open(input.client_id); loadSession(input.client_id, input.session_id); } catch (e) {
    if (e instanceof PermissionError) return fail(403, e.message);
    throw e;
  }

  // Plain text by default. Send "Accept: text/event-stream" to get typed JSON events instead.
  const sse = (req.headers.accept ?? "").includes("text/event-stream");
  res.writeHead(200, { "content-type": sse ? "text/event-stream; charset=utf-8" : "text/plain; charset=utf-8", "cache-control": "no-cache", "x-accel-buffering": "no" });
  const write = (type: string, text: string) => { if (!res.destroyed) res.write(sse ? `data: ${JSON.stringify({ type, text })}\n\n` : text); };
  let answer = "";
  const emit = (e: AgentEvent) => { if (e.type === "answer") answer = e.text; else write(e.type, sse ? e.text : `${label[e.type]}${e.text}\n`); };

  const previous = running.get(input.session_id), stop = new AbortController();
  let finish!: () => void;
  const me = { stop, done: new Promise<void>((r) => { finish = r; }) };
  running.set(input.session_id, me);
  previous?.stop.abort();
  try {
    await previous?.done;
    const session = loadSession(input.client_id, input.session_id);
    if (previous) emit({ type: "notice", text: `Redirected. Keeping ${session.evidence.length} result(s) already collected` });
    if (stop.signal.aborted) { // an even newer message arrived while this one was waiting
      session.messages.push({ role: "user", content: input.message });
      saveSession(session);
    }
    stop.signal.throwIfAborted();
    // If the browser disconnects, the work continues and is saved, so it is there on return.
    await runTurn(session, input.message, emit, stop.signal);
  } catch (e) {
    if (stop.signal.aborted) emit({ type: "notice", text: "Stopped: a newer message took over. Finished results are kept" });
    else { console.error(e); emit({ type: "error", text: (e as Error).message }); }
  } finally {
    if (running.get(input.session_id) === me) running.delete(input.session_id);
    finish();
  }
  // The answer is sent only after it passed the check, then streamed in pieces.
  if (answer && !sse) write("answer", "\n");
  for (const piece of answer.match(/[\s\S]{1,60}(?:\s|$)|[\s\S]{1,60}/g) ?? []) { write("answer", piece); await sleep(8); }
  if (sse) write("done", ""); else if (answer) write("answer", "\n");
  res.end();
}

export const server = createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  if (req.method === "POST" && path === "/chat") {
    chat(req, res).catch((e) => { console.error(e); if (!res.headersSent) res.writeHead(500); res.end(); });
  } else if (req.method === "GET" && path === "/") res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(page);
  else res.writeHead(404).end("Not found");
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { process.loadEnvFile(); } catch { /* no .env file: use the environment */ }
  const port = Number(process.env.PORT || 8080);
  server.listen(port, process.env.HOST || "localhost", () => console.log(`Chat page and API: http://localhost:${port}   Data: ${process.env.FIXTURES_DIR || "./fixtures"}   Model: ${process.env.LLM_MODEL || "claude-sonnet-5-5"}`));
}
