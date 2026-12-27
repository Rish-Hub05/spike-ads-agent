# Ads investigator

An agent that answers "what happened to this metric?" from Google Ads and GA4 data. Every figure comes from a tool, is checked by code before you see it, and is listed with its source rows.

- [`WRITEUP.md`](WRITEUP.md): the one-page write-up
- [`transcripts/`](transcripts): saved real runs
- [`NOTES.md`](NOTES.md): what I tried, what failed and why

## Run it (about 5 minutes)

You need Node.js 22.13 or newer.

1. `npm ci`
2. Copy `.env.example` to `.env` and put your key in `LLM_API_KEY`. `.env` is ignored by Git.
3. Put the provided sample data in `fixtures/`, so that `fixtures/acme/meta.json` exists. It is not in this repository because it is client data.
4. `npm start`, then open http://localhost:8080

On Windows PowerShell, type `npm.cmd` instead of `npm` if scripts are blocked.

### Use a different data directory

Set `FIXTURES_DIR` in `.env`, for example `FIXTURES_DIR=D:/other-data`, and restart. Client IDs are the folder names, so nothing in the code changes.

### Settings (`.env`)

| Name | Default | Meaning |
|---|---|---|
| `LLM_BASE_URL`, `LLM_API_KEY` | none | OpenAI-compatible endpoint and key |
| `LLM_MODEL` | `claude-sonnet-5-5` | Model name |
| `LLM_SEARCH_MODEL` | `claude-haiku-5-5` | Model used for web search; it must support it |
| `FIXTURES_DIR` | `./fixtures` | Client data |
| `DATA_DIR` | `./data` | Saved sessions and report drafts |
| `LLM_CALLS_PER_MINUTE` | `9` | Kept below the key's limit of 10 |
| `PORT`, `HOST` | `8080`, `localhost` | Server address |

## Use it

**Chat page:** http://localhost:8080. You can send a message while it is working to redirect it.

**API:** `POST http://localhost:8080/chat`

```json
{"client_id": "acme", "session_id": "s-123", "message": "What happened to cost per conversion last week?"}
```

The reply streams as plain text: progress lines start with `>`, then comes the checked answer. Send the header `Accept: text/event-stream` to get typed JSON events instead. Reusing a `session_id` continues the conversation, also after a restart. A session belongs to one client; using it with another returns HTTP 403.

**Terminal** (with the server running). The last argument is optional and saves a transcript:

```
npm run ask -- acme s1 "What happened to cost per conversion last week?" transcripts/acme.md
```

**One tool, without AI:** `npm run tool -- acme explain_cpa_change`

**Outside factors:** ask "Was there a Google Ads outage last week?" and it also searches the public web. The quotes are printed in their own section and are never used as evidence.

**Report draft:** ask "draft the explanation for this week's client report". It is saved in `data/drafts/<client_id>/`.

## Test it

`npm test` needs no key and makes no AI calls. It uses the provided sample clients, so put them in `fixtures/` first and leave `FIXTURES_DIR` unset.

- `permissions.test.ts`: every tool refuses another client's ID
- `verify.test.ts`: invented, rounded, misattributed and wrong-direction figures are caught; generated SQL cannot leave its sandbox
- `web.test.ts`: client names and figures cannot be sent to a web search, and web text never reaches the investigating AI
- `other-data.test.ts`: a full investigation on another data folder, with a new client ID, names, amounts and dates
- `metrics.test.ts`: contributions add up to the total change
- `chat.test.ts`: the whole server with a scripted stand-in for the AI

## Where things are

| File | Job |
|---|---|
| `src/data.ts` | The only code that reads client data. Replace it to use the real APIs. |
| `src/tools.ts` | The tools, and the permission check in `Toolbox.run()` |
| `src/metrics.ts` | Calculations, including the split of a cost-per-conversion change |
| `src/sandbox.ts` | Isolated process for SQL written by the AI |
| `src/verify.ts`, `src/render.ts` | Checks the draft answer, then prints it with its sources |
| `src/web.ts` | Public web search, kept apart from client data |
| `src/agent.ts`, `src/llm.ts` | Agent loop, prompt, rate limit |
| `src/server.ts`, `src/sessions.ts` | `/chat`, redirecting, saved sessions |
