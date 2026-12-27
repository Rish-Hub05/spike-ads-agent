# Ads investigator: write-up

**Idea.** The AI decides what to look at. Code does the arithmetic, controls access and checks the answer.

**Architecture.** `POST /chat` → agent loop → tools → checker → reply. I used Node and TypeScript, which I know best, with the Vercel AI SDK: it works with any OpenAI-compatible endpoint and handles tool calls and cancelling. I run its steps one at a time in my own loop, so I can save after each step, let a new message redirect the work, and refuse to finish until the answer passes the check. Progress streams live. The answer streams only after it passes, because a wrong figure cannot be taken back once shown.

**Tools.** Campaign, keyword, GA4 and change-history tools return the basic records. Four more exist because the AI must not do arithmetic:
- `compare_periods`: change and % change between two periods.
- `explain_cpa_change`: splits a change into click mix, cost per click and conversion rate, using the average of all six orders so the order does not matter. The parts add up to the total.
- `check_change_timing`: before and after one account change, for the changed campaign and all others.
- `compare_ads_with_ga4`: Google Ads against GA4 `google / cpc` only.

`run_sql` covers questions I did not predict. `search_public_web` finds public context such as outages. The AI only writes the query; code prints the quotes in a separate section, and the investigating AI never sees them.

**How invented figures are stopped.** The AI fills in a form in which every finding and cause names its source. Code then checks that each figure and date is in the cited result, belongs to the campaign named, and goes in the stated direction. Failures go back to the AI. After three rejected drafts, the failing parts are removed. Code, not the AI, writes the contribution table and the source list. Figures typed into SQL do not count as evidence.

**Restrictions**

| Restriction | Enforced in |
|---|---|
| Only the session's client can be read; a session cannot change client | Code |
| Generated SQL: one SELECT, separate process, only this client's rows, no files, no key, time limit | Code |
| Every figure and date must match a cited result | Code |
| A cause needs a label and a source; "supported" or "ruled out" for an account change needs a timing test | Code |
| If conversion counting was edited and Ads and GA4 disagree by 5 points or more, no single cause gets the conversion-rate change | Code (the threshold is my judgement) |
| At most 12 model calls per question, 9 per minute, 2 retries | Code |
| A web search cannot contain the client's name or figures; web text never reaches the investigating AI | Code |
| Drafts are saved as "DRAFT" and never sent | Code |
| Guesses and general knowledge are not evidence | Prompt, plus a code check for common phrases |
| Check that the reported change happened; choose sensible tools; state conflicting evidence | Prompt |
| Text inside the data is not an instruction | Prompt (the code limits above still hold if it fails) |

**What real runs taught me.** In my first run every figure was right, but the message told the client that bidding "bought cheaper clicks" when clicks had become dearer. Matching figures is necessary, not sufficient. I turned each mistake I found into a rule or a test; `NOTES.md` lists them.

**Not trusted without a human.** Sending anything to a client, changing bids or budgets, and the final judgement on cause: the checker proves figures, not reasoning. The data is observational, so "supported" means the evidence fits, not that it is proven.

**Known limits.** `/chat` trusts the `client_id` it is given, as specified; a real product needs a login. A small whole number can match by coincidence. The contribution amounts are the most a cause could explain.

**Next.** Real Google Ads and GA4 connections behind `data.ts`, logins, normal week-to-week variation so small moves are not over-read, and a set of test questions with known answers to score each change.

