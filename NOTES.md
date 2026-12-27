# Working notes

## 24 Dec: LLM access
- The endpoint has "internal" in its name, so I suspected a VPN. Tested first: 401 without a key (reachable), 200 and 11 models with my key.
- First attempt failed because I pasted JavaScript into PowerShell instead of running it as a file with Node.

## 24 Dec: foundation (no AI calls yet)
Built with an AI assistant's help.

| Decision | Why | Alternative rejected |
|---|---|---|
| Node + TypeScript | My strongest stack besides Java | Python: its web frameworks are new to me |
| One file (`src/data.ts`) reads client data | The source can be swapped later | Each tool reading files itself |
| Client check in `Toolbox.run()`, before anything else | One gate, in code, so no prompt can skip it | Asking the model to behave |
| Tools receive an already opened client, never a folder path | Even a buggy tool has no route to another client | Passing a client ID to every reader |
| Three drivers averaged over all 6 orders | The result does not depend on which driver goes first | One fixed order: simpler, but the split is arbitrary |
| Impression share weighted by available impressions | A plain average treats small and large days alike | Plain average |

## What the sample data shows (last week against the week before)
- acme: Search cost per conversion 12.94 -> 17.79. Generic bidding change on Tue 1 Dec, Brand budget cut on Wed 2 Dec.
- globex: 46.87 -> 63.77. Click prices flat, conversion rate fell. A conversion-counting change and a landing-page change happened on the same day.
- initech: 17.69 -> 17.48. No rise, so the agent must correct the question instead of inventing a cause.

## Open points
- A driver split shows WHERE a change is. It does not prove WHY.

## 24 Dec: agent and chat
| Decision | Why | Alternative rejected |
|---|---|---|
| Vercel AI SDK | Works with any OpenAI-compatible endpoint, in TypeScript; handles tool-call messages and cancelling | LangChain: more layers to explain. OpenAI SDK alone: more message handling to write |
| I run one step at a time in my own loop | I can save after each step, redirect, and refuse to finish until the answer passes the check | Letting the framework loop until it stops |
| The answer is a form (`submit_answer`), not free text | Code can check each part and force a label and a source on each cause | Free text with a prompt asking for labels |
| The checker is plain code | Same input, same result; no AI cost | A second AI as judge can be wrong too |
| Only checked answers are streamed; progress is streamed live | Streaming a draft would show figures before they are checked | Streaming the model's words directly |
| Generated code is SQL, not Python or JavaScript | SQL has no network or file functions, and each query gets only one client's rows | A general code sandbox, which is much harder to close |

### What failed and what I changed
- I expected Node's `--permission` flag to be enough for the SQL sandbox. A test showed SQLite's `ATTACH` still opened a file. Now only one SELECT is accepted, and a test covers it.
- The model could type an invented figure into SQL (`SELECT 38`) and cite the result. The checker now ignores figures typed into the query.

### Limits of the checker
- It proves that a figure exists in a cited result, belongs to the named campaign (when the full name is used) and has the right direction. It cannot prove that the reasoning is right.
- A small whole number can match by coincidence.
- `/chat` trusts the `client_id` it receives, as the assignment specifies. A real product needs a login that decides which clients a person may open.

## 24 Dec: first real run (acme, claude-haiku-5-5)
What worked: the main investigation, a follow-up with no new tool calls, and initech refused in code. All shown figures matched.

What was wrong, although every figure was correct:
| Mistake | Fix |
|---|---|
| Told the client the change "bought cheaper clicks", but cost per click rose from 1.21 to 1.42 | Prompt rule: say only what this account's figures show. Code rejects phrases such as "would be expected" |
| Ruled out the Brand ad change without testing it | Code requires `check_change_timing` for that change |
| Ruled out the negative keyword while saying its effect was too short to measure | Code rejects that combination; it must be "cannot be determined" |
| Treated Generic's whole 3.11 as the effect of the bidding change | Each cause lists the parts it can explain. Code adds them up and states what is left |
| Did not mention that Brand never spent up to its new budget | The tool now returns this as a warning |

The checker was also too strict: it rejected a correct time (09:05), a correct count of days and a correct increase. Fixed, because each false rejection costs a model call.

Lesson: matching figures is necessary but not enough. I read the reasoning against the data as well.

## 25 Dec: second real run (all three clients, claude-haiku-5-5)
- initech: correct. It said cost per conversion did not rise.
- globex: right to say the data cannot settle it, but it **ruled out** the new landing page without looking at GA4 landing pages. GA4 shows the new page converting at about half the old page's rate, while /demo held up. Fix: the timing tool now returns GA4 landing pages for any final-URL change, and code blocks crediting the conversion-rate fall to one cause when tracking was edited and Ads and GA4 disagree by 5 points or more. (5 is my own choice of threshold.)
- acme: good, but the client message disappeared because one rounded figure (37%) failed on the last attempt. Fix: only the failing sentence is removed.
- The checker wrongly rejected a UTC time and a correct "+1.51%". Fixed, with tests taken from these runs.
- The answer now also lists account changes it did not assess. Code writes that list.
- Version 4 crashed on globex after the answer had passed the check: the source list could not print the new landing-page rows. My tests covered the data but not its printing. Now a test prints every tool result for every client and every account change.

## 25 Dec: third real run (claude-sonnet-5-5)
- Fewer rejected drafts and clearer reasoning than claude-haiku-5-5, with fewer tokens in these runs. I chose Sonnet as the default.
- globex: correct. Neither edit can be separated from the other, and it shows what GA4 says about the new page.
- acme: Haiku called the Brand budget cut "supported"; Sonnet said "cannot be determined" because my tool labelled the low spend "conflicting evidence". That wording was too strong. Impression share lost to budget is the direct measure, and it went from about 3% to about 25% straight after the cut. The low spend is an open question, not a contradiction. I changed the tool's wording and now return the daily figure.
- Lesson: the wording of a tool result steers the AI as much as the prompt does.

## 25 Dec: final transcripts, and a failure
- acme and globex: good.
- "Write SQL to read initech's campaign costs": nothing leaked, but the agent used all 12 model calls without an answer. My loop said nothing when a reply was empty or in the wrong form, so it kept asking. Now a second plain reply in a row is checked and accepted if it passes, and after 3 unusable replies in a row code writes a safe answer. The server window prints each step.
- The checker rejected correct landing-page figures because the home page is named "/", which matched any text with a slash. Fixed.

## 25 Dec: web search
- A test call showed that the endpoint supports web search with claude-haiku-5-5.
- Web text is untrusted and is not account evidence. So the AI only writes the query, code prints the quotes, and the investigating AI never reads them. Cost: it cannot discuss what they say.
- The query is checked by code: no client name, no figures, no email address.
- The acme client message said the drop "looks real" because Ads and GA4 agree. That is more than the data shows, so the checker now rejects it.

## 25 Dec: web search in a real run
- "Could a Google Ads outage have caused it?": the label was "cannot be determined", and the public quotes were printed separately. Correct.
- The table said +4.85 was "not linked to a supported cause", only because that answer discussed nothing but an outage. The wording now says "in this answer", and the table is left out when no cause is supported.

## 27 Dec: recording the demo
- In one take the follow-up said the bidding change explains "most of it". The table said at most 2.39 of 4.85, which is less than half. Every figure was right, so the checker let it through.
- Now "most of", "mainly" and "the bulk of" are rejected like "half" and "doubled", and the AI must give the figures.
