// Saves each conversation to disk, so it survives a restart. One session belongs to one client for good.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ModelMessage } from "ai";
import { PermissionError } from "./data.ts";
import type { Evidence } from "./verify.ts";

export interface Session {
  client_id: string; session_id: string;
  messages: ModelMessage[]; evidence: Evidence[];
  turns: { at: string; message: string; reply: string; refused: string[]; rejected_drafts: string[][]; tokens: { input: number; output: number } }[];
}
export const dataDir = () => resolve(process.env.DATA_DIR || "./data");
// The ID is hashed, so nothing a user types can become a file path.
const fileOf = (id: string) => join(dataDir(), "sessions", `${createHash("sha256").update(id).digest("hex").slice(0, 32)}.json`);

export function loadSession(clientId: string, sessionId: string): Session {
  let text: string;
  try { text = readFileSync(fileOf(sessionId), "utf8"); } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    return { client_id: clientId, session_id: sessionId, messages: [], evidence: [], turns: [] };
  }
  const session = JSON.parse(text) as Session;
  if (session.client_id !== clientId) throw new PermissionError("Refused: this session belongs to a different client. Start a new session.");
  return session;
}

export function saveSession(s: Session) {
  const file = fileOf(s.session_id);
  mkdirSync(join(dataDir(), "sessions"), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(s));
  renameSync(`${file}.tmp`, file); // replaced in one step, so a crash cannot leave half a file
}

export function saveDraft(s: Session, body: string) {
  const dir = join(dataDir(), "drafts", s.client_id);
  mkdirSync(dir, { recursive: true });
  const now = new Date().toISOString(), file = join(dir, `${now.slice(0, 19).replace(/[:T]/g, "-")}.md`);
  writeFileSync(file, `# Client report draft: ${s.client_id}\n\n**Status: DRAFT. A person must review this before it is sent.**\n\nReviewer: ____________  Approved: [ ]  \nCreated: ${now}  \nSession: ${JSON.stringify(s.session_id)}\n\n${body}\n`);
  return file;
}
