// Ask from the terminal:  npm run ask -- acme s1 "What happened last week?" transcripts/run.md
// The last argument is optional. It adds the exchange to a transcript file.
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const [client_id, session_id, message, file] = process.argv.slice(2);
if (!client_id || !session_id || !message) { console.error('Usage: npm run ask -- <client_id> <session_id> "message" [transcript file]'); process.exit(1); }
try {
  const res = await fetch(process.env.CHAT_URL || "http://localhost:8080/chat", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ client_id, session_id, message }) });
  let reply = res.ok ? "" : `HTTP ${res.status} `;
  process.stdout.write(reply);
  for await (const part of res.body!.pipeThrough(new TextDecoderStream())) { process.stdout.write(part); reply += part; }
  console.log();
  if (file) {
    mkdirSync(dirname(file), { recursive: true });
    appendFileSync(file, `## ${client_id} / ${session_id} (${new Date().toISOString()})\n\n**Account manager:** ${message}\n\n**Agent:**\n\n${reply.trim()}\n\n---\n\n`);
  }
} catch (e) { console.error(`Could not reach the server. Is "npm start" running? (${(e as Error).message})`); process.exit(1); }
