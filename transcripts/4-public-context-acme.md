## acme / final-b (2026-12-25T19:22:00.506Z)

**Account manager:** Could a Google Ads outage have caused it?

**Agent:**

> Investigating
> Web search: Google Ads outage or reporting issue December 2026 (3 quotes, shown separately)
> CHECK: The check rejected a draft: "expected to" is general knowledge, not evidence from this account. Remove it or show the data. In: "The rise sits in specific campaigns and starts on specific dates. Generic cost per convers..."

An outage cannot be determined from our data. The account data does not show one, and the timing and campaigns fit the account changes, but nothing here can rule an outage out.

### What the data shows
- The rise sits in specific campaigns and starts on specific dates. Generic cost per conversion moved on 2026-12-01, the day of the bidding change. Brand impression share lost to budget stepped up on 2026-12-02, the day of the budget cut. Shopping stayed close to flat, with cost per conversion going from 18.94 to 20.4 USD in the check around the bidding change. [T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06; T6: 2026-11-25 to 2026-12-01 vs 2026-12-03 to 2026-12-06]
- Google Ads and GA4, which are separate systems, show similar falls in conversions: -19.27% and -18.71%. That makes a reporting or tracking fault less likely, but it does not rule out an outage. [T4: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]

### How the change adds up (T1)
Cost per conversion went from 12.94 to 17.79 USD: +4.85 (+37.42%). Period: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06.

| Segment | Click mix | Cost per click | Conversion rate | Total |
|---|---:|---:|---:|---:|
| Search - Generic | +0.72 | +1.59 | +0.80 | +3.11 |
| Search - Brand | +0.82 | -0.02 | +0.73 | +1.54 |
| Search - Competitor | +0.09 | +0.10 | +0.01 | +0.20 |
| Unexplained remainder | | | | 0.00 |
| Rounding | | | | 0.00 |
| **Total change** | **+1.63** | **+1.67** | **+1.54** | **+4.85** |

Click mix means clicks moved between cheaper and dearer segments. It belongs to all segments together, because one gains share only when another loses it. This table shows where the change happened, not why.

### How much the supported causes can explain (T1)
| Cause | Parts of the table above | Amount |
|---|---|---:|
| **Not linked to a supported cause** | everything else | +4.85 |
| **Total change** | | **+4.85** |

These amounts are the most each cause could explain, because other things may have moved the same parts.

### Suspected causes
- **CANNOT BE DETERMINED: Google Ads outage or platform problem.** The account data has no field for platform incidents, so it cannot confirm or contradict an outage. The movements line up with account changes (Generic bidding on 2026-12-01, Brand budget on 2026-12-02), and Ads and GA4 agree. Neither point excludes an outage. The public web search results are shown separately and are not used as evidence here. [T4: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06; T6: 2026-11-25 to 2026-12-01 vs 2026-12-03 to 2026-12-06]

### Gaps and assumptions
- No account data records platform incidents, so an outage can be neither confirmed nor ruled out from it. [T4: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]

### Sources
**T1: `explain_cpa_change`**, 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06
- Query: `{"client_id":"acme","before_start":"2026-11-23","before_end":"2026-11-29","after_start":"2026-11-30","after_end":"2026-12-06","campaign_type":"SEARCH","segment_by":"campaign"}`
- Data: ads_campaign_daily.json
- Calculation: CPA = sum(click share x CPC) / sum(click share x conversion rate). Drivers switched one at a time, averaged over all 6 orders (Shapley). Calculated before rounding.
- Rows: acme-adscamp-000337 to acme-adscamp-000342, acme-adscamp-000345 to acme-adscamp-000350, acme-adscamp-000353 to acme-adscamp-000358, acme-adscamp-000361 to acme-adscamp-000366, acme-adscamp-000369 to acme-adscamp-000374, acme-adscamp-000377 to acme-adscamp-000382, acme-adscamp-000385 to acme-adscamp-000390, acme-adscamp-000393 to acme-adscamp-000398, acme-adscamp-000401 to acme-adscamp-000406, acme-adscamp-000409 to acme-adscamp-000414, acme-adscamp-000417 to acme-adscamp-000422, acme-adscamp-000425 to acme-adscamp-000430, acme-adscamp-000433 to acme-adscamp-000438, acme-adscamp-000441 to acme-adscamp-000446

**T4: `compare_ads_with_ga4`**, 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06
- Query: `{"client_id":"acme","before_start":"2026-11-23","before_end":"2026-11-29","after_start":"2026-11-30","after_end":"2026-12-06"}`
- Data: ads_campaign_daily.json, ga4_source_medium.json
- Filters: google_ads: all campaign types; ga4: session_source = google AND session_medium = cpc
- Rows: acme-adscamp-000337 to acme-adscamp-000448, acme-ga4sm-000298, acme-ga4sm-000305, acme-ga4sm-000312, acme-ga4sm-000319, acme-ga4sm-000326, acme-ga4sm-000333, acme-ga4sm-000340, acme-ga4sm-000347, acme-ga4sm-000354, acme-ga4sm-000361, acme-ga4sm-000368, acme-ga4sm-000375, acme-ga4sm-000382, acme-ga4sm-000389

**T5: `check_change_timing`**, 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06
- Query: `{"client_id":"acme","change_event_id":"acme-chg-0010"}`
- Data: ads_change_history.json, ads_campaign_daily.json
- Filter: campaign_type = ALL
- Change event: acme-chg-0010
- Rows for Shopping - All Products: acme-adscamp-000351 to acme-adscamp-000352, acme-adscamp-000359 to acme-adscamp-000360, acme-adscamp-000367 to acme-adscamp-000368, acme-adscamp-000375 to acme-adscamp-000376, acme-adscamp-000383 to acme-adscamp-000384, acme-adscamp-000391 to acme-adscamp-000392, acme-adscamp-000399 to acme-adscamp-000400, acme-adscamp-000415 to acme-adscamp-000416, acme-adscamp-000423 to acme-adscamp-000424, acme-adscamp-000431 to acme-adscamp-000432, acme-adscamp-000439 to acme-adscamp-000440, acme-adscamp-000447 to acme-adscamp-000448
- Daily rows for Search - Generic: acme-adscamp-000347 to acme-adscamp-000348, acme-adscamp-000355 to acme-adscamp-000356, acme-adscamp-000363 to acme-adscamp-000364, acme-adscamp-000371 to acme-adscamp-000372, acme-adscamp-000379 to acme-adscamp-000380, acme-adscamp-000387 to acme-adscamp-000388, acme-adscamp-000395 to acme-adscamp-000396, acme-adscamp-000403 to acme-adscamp-000404, acme-adscamp-000411 to acme-adscamp-000412, acme-adscamp-000419 to acme-adscamp-000420, acme-adscamp-000427 to acme-adscamp-000428, acme-adscamp-000435 to acme-adscamp-000436, acme-adscamp-000443 to acme-adscamp-000444

**T6: `check_change_timing`**, 2026-11-25 to 2026-12-01 vs 2026-12-03 to 2026-12-06
- Query: `{"client_id":"acme","change_event_id":"acme-chg-0011"}`
- Data: ads_change_history.json, ads_campaign_daily.json
- Filter: campaign_type = ALL
- Change event: acme-chg-0011
- Daily rows for Search - Brand: acme-adscamp-000353 to acme-adscamp-000354, acme-adscamp-000361 to acme-adscamp-000362, acme-adscamp-000369 to acme-adscamp-000370, acme-adscamp-000377 to acme-adscamp-000378, acme-adscamp-000385 to acme-adscamp-000386, acme-adscamp-000393 to acme-adscamp-000394, acme-adscamp-000401 to acme-adscamp-000402, acme-adscamp-000409 to acme-adscamp-000410, acme-adscamp-000417 to acme-adscamp-000418, acme-adscamp-000425 to acme-adscamp-000426, acme-adscamp-000433 to acme-adscamp-000434, acme-adscamp-000441 to acme-adscamp-000442
- Warning: Open question to mention: after the change, daily spend never reached the new budget of 220 (highest day: 188.86). Weigh this against impression share lost to budget, which directly measures ads not shown because of the budget.

### Automatic check
4 figures in the text matched tool output exactly.
The check rejected 1 earlier draft(s) and caught:
- "expected to" is general knowledge, not evidence from this account. Remove it or show the data. In: "The rise sits in specific campaigns and starts on specific dates. Generic cost per convers..."

### Public context from the web
Not from this client's data. Not checked, and not used as evidence for any cause above.
- Search: "Google Ads outage or reporting issue December 2026"
  - "No incidents · Last updated time: Dec 24, 2026, 3:30 PM UTC · View incident history Google Ads Status Dashboard This page provides status infor..." Google Ads Status Dashboard: https://ads.google.com/status/publisher/
  - "Current Status and Outages Current Google Ads status Google Ads is working normally IsDown last checked Google Ads status on December 22, 2026 at ..." Is Google Ads Down? Check current status and user reports: https://isdown.app/status/google-ads
  - "Check what they count: on December 5, 2026, StatusGator's Google Ads page named November 23, 2026 as the last acknowledged outage , an incident Goo..." Is Google Ads down? Check the status dashboard, then your account: https://tofuads.com/resources/is-google-ads-down

---

