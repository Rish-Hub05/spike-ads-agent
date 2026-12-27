## acme / final-b (2026-12-25T19:20:32.146Z)

**Account manager:** Cost per conversion on the Search campaigns rose sharply last week. What happened, and what should we tell the client?

**Agent:**

> Investigating
> T1 explain_cpa_change (campaign, 2026-11-23..2026-11-29 vs 2026-11-30..2026-12-06)
> T2 compare_periods (ads_campaign, 2026-11-23..2026-11-29 vs 2026-11-30..2026-12-06)
> T3 get_change_history (2026-11-23..2026-12-06)
> T4 compare_ads_with_ga4 (2026-11-23..2026-11-29 vs 2026-11-30..2026-12-06)
> T5 check_change_timing (acme-chg-0010)
> T6 check_change_timing (acme-chg-0011)
> T7 check_change_timing (acme-chg-0012)
> T8 check_change_timing (acme-chg-0009)
> CHECK: The check rejected a draft: 6 is not in the cited results (T5). In: "Only 6 days of data exist after the bidding change (2026-12-01 to 2026-12-06), so we canno..."

Search cost per conversion rose from 12.94 to 17.79 USD (change_pct 37.42). The main cause is the 2026-12-01 bidding change on Search - Generic, which pushed its cost per click up and its conversion rate down. The Search - Brand budget cut on 2026-12-02 added to the rise by shifting volume away from Brand, which is the cheapest campaign.

### What the data shows
- Search - Generic cost per conversion went from 36.23 to 54.44 USD. Its cost per click went from 1.21 to 1.42 USD and its conversion rate from 3.33% to 2.61%. In the table of drivers, Generic accounts for 3.11 of the 4.85 USD rise. [T1: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]
- Generic daily figures moved on the day of the bidding change, 2026-12-01. Cost per conversion was 33.87 USD on 2026-11-30 and 52 USD on 2026-12-01. It stayed between 59.35 and 63.45 USD from 2026-12-02 to 2026-12-06. Nothing else changed in that campaign until 2026-12-04. [T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]
- After the Search - Brand budget cut from 300.00 to 220.00 on 2026-12-02, Brand impression share lost to budget went from 3.03% to 17.76% across the two weeks. Brand clicks fell from 3220 to 2676 and conversions from 331.43 to 258.47. Brand cost per conversion barely moved, from 4.81 to 5.11 USD. The Brand cut matters for the account figure because Brand is the cheapest campaign, so a smaller Brand share of clicks pushes the blended cost per conversion up. [T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T6: 2026-11-25 to 2026-12-01 vs 2026-12-03 to 2026-12-06]
- Google Ads and GA4 agree. Using the google / cpc filter (paid traffic, all campaign types), Ads conversions changed by -19.27% and GA4 conversions by -18.71%. No change in the history touched conversion tracking. A tracking fault is therefore less likely, but this does not on its own show what happened to actual sales. [T3: 2026-11-23 to 2026-12-06; T4: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]
- Search - Competitor changed little. Its cost per conversion went from 70.48 to 76.55 USD, and it accounts for 0.2 of the 4.85 USD rise. [T1: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]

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
| Search - Generic bidding strategy changed from Target CPA (target 30.00) to Maximize Clicks on 2026-12-01 | Search - Generic: cost per click +1.59; Search - Generic: conversion rate +0.80 | +2.39 |
| Search - Brand daily budget cut from 300.00 to 220.00 on 2026-12-02 | all campaigns: click mix +1.63 | +1.63 |
| **Not linked to a supported cause** | everything else | +0.83 |
| **Total change** | | **+4.85** |

These amounts are the most each cause could explain, because other things may have moved the same parts.

### Suspected causes
- **SUPPORTED: Search - Generic bidding strategy changed from Target CPA (target 30.00) to Maximize Clicks on 2026-12-01.** The Generic jump starts on the day of the change. Cost per click rose from 1.21 to 1.42 USD and conversion rate fell from 3.33% to 2.61% across the two weeks. No other Generic change fits the start date; the negative keyword came three days later. Open question: the data does not show how the bidding change produced the lower conversion rate, only that the two coincide. [T1: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]
- **SUPPORTED: Search - Brand daily budget cut from 300.00 to 220.00 on 2026-12-02.** Brand impression share lost to budget stepped up from 3.0% on 2026-12-01 to 20.6% on 2026-12-02 and about 25% after that. Brand cost per click stayed flat. This fits lost Brand volume and a shift in click mix. Open question: daily spend after the cut never reached 220 (highest day 188.86), so the budget cap may not be the only limit on spend. Impression share lost to budget is the direct measure here and it rose. [T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T6: 2026-11-25 to 2026-12-01 vs 2026-12-03 to 2026-12-06]
- **CANNOT BE DETERMINED: Negative keyword 'free' (broad) added to Search - Generic on 2026-12-04.** The rise in Generic cost per conversion began on 2026-12-01, three days before this change, so it did not start the rise. Only 2 days of data exist after the change (2026-12-05 and 2026-12-06). That is too short to say whether it helped or hurt. [T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06; T7: 2026-11-27 to 2026-12-03 vs 2026-12-05 to 2026-12-06]
- **RULED OUT: Brand ad copy edit on 2026-11-25 ('Black Friday Gear Deals' headline).** In the 7 days after the edit, Brand cost per conversion went from 5.08 to 4.90 USD and Generic and Competitor showed no matching jump. The rise began a week later, after the bidding and budget changes. [T8: 2026-11-18 to 2026-11-24 vs 2026-11-26 to 2026-12-02]

### Gaps and assumptions
- The Ads versus GA4 comparison covers all campaign types, including Shopping, because GA4 has no campaign field. It is not a Search-only check. [T4: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]
- The data after the bidding change runs only from 2026-12-01 to 2026-12-06, so we cannot say whether Generic cost per conversion will settle or keep moving. [T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]
- The breakdown shows where the rise sits, not why. A small part of the Brand conversion rate change (9.66% against 10.29%) is not tied to any listed cause. [T1: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]

### What to tell the client
Search cost per conversion rose from 12.94 to 17.79 USD last week (2026-11-30 to 2026-12-06), compared with the week before. Most of the rise comes from our Generic search campaign. On 2026-12-01 its bidding was switched from a cost-per-conversion target to maximising clicks. Since then each click has cost more (1.42 USD against 1.21 USD) and fewer clicks have turned into conversions (2.61% against 3.33%). On 2026-12-02 we also lowered the daily budget on the Brand campaign from 300.00 to 220.00 USD. That campaign then lost more impressions to budget, and it is our cheapest source of conversions, so the account average went up. Google Ads and GA4 show similar falls in conversions, and nothing in the account changed how conversions are counted. We recommend reviewing the Generic bidding strategy and the Brand budget level, and waiting for more days of data before judging the new negative keyword added on 2026-12-04.

### Sources
**T1: `explain_cpa_change`**, 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06
- Query: `{"client_id":"acme","before_start":"2026-11-23","before_end":"2026-11-29","after_start":"2026-11-30","after_end":"2026-12-06","campaign_type":"SEARCH","segment_by":"campaign"}`
- Data: ads_campaign_daily.json
- Calculation: CPA = sum(click share x CPC) / sum(click share x conversion rate). Drivers switched one at a time, averaged over all 6 orders (Shapley). Calculated before rounding.
- Rows: acme-adscamp-000337 to acme-adscamp-000342, acme-adscamp-000345 to acme-adscamp-000350, acme-adscamp-000353 to acme-adscamp-000358, acme-adscamp-000361 to acme-adscamp-000366, acme-adscamp-000369 to acme-adscamp-000374, acme-adscamp-000377 to acme-adscamp-000382, acme-adscamp-000385 to acme-adscamp-000390, acme-adscamp-000393 to acme-adscamp-000398, acme-adscamp-000401 to acme-adscamp-000406, acme-adscamp-000409 to acme-adscamp-000414, acme-adscamp-000417 to acme-adscamp-000422, acme-adscamp-000425 to acme-adscamp-000430, acme-adscamp-000433 to acme-adscamp-000438, acme-adscamp-000441 to acme-adscamp-000446

**T2: `compare_periods`**, 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06
- Query: `{"client_id":"acme","before_start":"2026-11-23","before_end":"2026-11-29","after_start":"2026-11-30","after_end":"2026-12-06","source":"ads_campaign","campaign_type":"SEARCH","traffic":"google_ads"}`
- Data: ads_campaign_daily.json
- Filter: campaign_type = SEARCH
- Rows for Search - Brand: acme-adscamp-000337 to acme-adscamp-000338, acme-adscamp-000345 to acme-adscamp-000346, acme-adscamp-000353 to acme-adscamp-000354, acme-adscamp-000361 to acme-adscamp-000362, acme-adscamp-000369 to acme-adscamp-000370, acme-adscamp-000377 to acme-adscamp-000378, acme-adscamp-000385 to acme-adscamp-000386, acme-adscamp-000393 to acme-adscamp-000394, acme-adscamp-000401 to acme-adscamp-000402, acme-adscamp-000409 to acme-adscamp-000410, acme-adscamp-000417 to acme-adscamp-000418, acme-adscamp-000425 to acme-adscamp-000426, acme-adscamp-000433 to acme-adscamp-000434, acme-adscamp-000441 to acme-adscamp-000442
- Rows for Search - Generic: acme-adscamp-000339 to acme-adscamp-000340, acme-adscamp-000347 to acme-adscamp-000348, acme-adscamp-000355 to acme-adscamp-000356, acme-adscamp-000363 to acme-adscamp-000364, acme-adscamp-000371 to acme-adscamp-000372, acme-adscamp-000379 to acme-adscamp-000380, acme-adscamp-000387 to acme-adscamp-000388, acme-adscamp-000395 to acme-adscamp-000396, acme-adscamp-000403 to acme-adscamp-000404, acme-adscamp-000411 to acme-adscamp-000412, acme-adscamp-000419 to acme-adscamp-000420, acme-adscamp-000427 to acme-adscamp-000428, acme-adscamp-000435 to acme-adscamp-000436, acme-adscamp-000443 to acme-adscamp-000444
- Rows for Search - Competitor: acme-adscamp-000341 to acme-adscamp-000342, acme-adscamp-000349 to acme-adscamp-000350, acme-adscamp-000357 to acme-adscamp-000358, acme-adscamp-000365 to acme-adscamp-000366, acme-adscamp-000373 to acme-adscamp-000374, acme-adscamp-000381 to acme-adscamp-000382, acme-adscamp-000389 to acme-adscamp-000390, acme-adscamp-000397 to acme-adscamp-000398, acme-adscamp-000405 to acme-adscamp-000406, acme-adscamp-000413 to acme-adscamp-000414, acme-adscamp-000421 to acme-adscamp-000422, acme-adscamp-000429 to acme-adscamp-000430, acme-adscamp-000437 to acme-adscamp-000438, acme-adscamp-000445 to acme-adscamp-000446

**T3: `get_change_history`**, 2026-11-23 to 2026-12-06
- Query: `{"client_id":"acme","start_date":"2026-11-23","end_date":"2026-12-06"}`
- Data: ads_change_history.json
- Change events: acme-chg-0009 to acme-chg-0012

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
- Daily rows for Search - Generic: acme-adscamp-000347 to acme-adscamp-000348, acme-adscamp-000355 to acme-adscamp-000356, acme-adscamp-000363 to acme-adscamp-000364, acme-adscamp-000371 to acme-adscamp-000372, acme-adscamp-000379 to acme-adscamp-000380, acme-adscamp-000387 to acme-adscamp-000388, acme-adscamp-000395 to acme-adscamp-000396, acme-adscamp-000403 to acme-adscamp-000404, acme-adscamp-000411 to acme-adscamp-000412, acme-adscamp-000419 to acme-adscamp-000420, acme-adscamp-000427 to acme-adscamp-000428, acme-adscamp-000435 to acme-adscamp-000436, acme-adscamp-000443 to acme-adscamp-000444

**T6: `check_change_timing`**, 2026-11-25 to 2026-12-01 vs 2026-12-03 to 2026-12-06
- Query: `{"client_id":"acme","change_event_id":"acme-chg-0011"}`
- Data: ads_change_history.json, ads_campaign_daily.json
- Filter: campaign_type = ALL
- Change event: acme-chg-0011
- Daily rows for Search - Brand: acme-adscamp-000353 to acme-adscamp-000354, acme-adscamp-000361 to acme-adscamp-000362, acme-adscamp-000369 to acme-adscamp-000370, acme-adscamp-000377 to acme-adscamp-000378, acme-adscamp-000385 to acme-adscamp-000386, acme-adscamp-000393 to acme-adscamp-000394, acme-adscamp-000401 to acme-adscamp-000402, acme-adscamp-000409 to acme-adscamp-000410, acme-adscamp-000417 to acme-adscamp-000418, acme-adscamp-000425 to acme-adscamp-000426, acme-adscamp-000433 to acme-adscamp-000434, acme-adscamp-000441 to acme-adscamp-000442
- Warning: Open question to mention: after the change, daily spend never reached the new budget of 220 (highest day: 188.86). Weigh this against impression share lost to budget, which directly measures ads not shown because of the budget.

**T7: `check_change_timing`**, 2026-11-27 to 2026-12-03 vs 2026-12-05 to 2026-12-06
- Query: `{"client_id":"acme","change_event_id":"acme-chg-0012"}`
- Data: ads_change_history.json, ads_campaign_daily.json
- Filter: campaign_type = ALL
- Change event: acme-chg-0012
- Daily rows for Search - Generic: acme-adscamp-000371 to acme-adscamp-000372, acme-adscamp-000379 to acme-adscamp-000380, acme-adscamp-000387 to acme-adscamp-000388, acme-adscamp-000395 to acme-adscamp-000396, acme-adscamp-000403 to acme-adscamp-000404, acme-adscamp-000411 to acme-adscamp-000412, acme-adscamp-000419 to acme-adscamp-000420, acme-adscamp-000427 to acme-adscamp-000428, acme-adscamp-000435 to acme-adscamp-000436, acme-adscamp-000443 to acme-adscamp-000444

**T8: `check_change_timing`**, 2026-11-18 to 2026-11-24 vs 2026-11-26 to 2026-12-02
- Query: `{"client_id":"acme","change_event_id":"acme-chg-0009"}`
- Data: ads_change_history.json, ads_campaign_daily.json
- Filter: campaign_type = ALL
- Change event: acme-chg-0009
- Rows for Search - Brand: acme-adscamp-000297 to acme-adscamp-000298, acme-adscamp-000305 to acme-adscamp-000306, acme-adscamp-000313 to acme-adscamp-000314, acme-adscamp-000321 to acme-adscamp-000322, acme-adscamp-000329 to acme-adscamp-000330, acme-adscamp-000337 to acme-adscamp-000338, acme-adscamp-000345 to acme-adscamp-000346, acme-adscamp-000361 to acme-adscamp-000362, acme-adscamp-000369 to acme-adscamp-000370, acme-adscamp-000377 to acme-adscamp-000378, acme-adscamp-000385 to acme-adscamp-000386, acme-adscamp-000393 to acme-adscamp-000394, acme-adscamp-000401 to acme-adscamp-000402, acme-adscamp-000409 to acme-adscamp-000410

### Automatic check
57 figures in the text matched tool output exactly.
The check rejected 1 earlier draft(s) and caught:
- 6 is not in the cited results (T5). In: "Only 6 days of data exist after the bidding change (2026-12-01 to 2026-12-06), so we canno..."

---

## acme / final-b (2026-12-25T19:21:14.869Z)

**Account manager:** Was it the bidding change on Tuesday?

**Agent:**

> Investigating

Yes, for the Search - Generic campaign. The bidding change on Tuesday 2026-12-01 (Target CPA 30.00 to Maximize Clicks) is the supported cause of its higher cost per click and lower conversion rate. It does not explain the whole account rise, because the Brand budget cut on 2026-12-02 also contributed.

### What the data shows
- Generic cost per conversion was 33.87 USD on 2026-11-30 and 52 USD on 2026-12-01, the day of the change. From 2026-12-02 to 2026-12-06 it ran between 59.35 and 63.45 USD. Cost per click went from 1.19 to 1.37 USD on the same two days, and conversion rate from 3.51% to 2.64%. [T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]
- Across the two weeks, Generic cost per conversion went from 36.23 to 54.44 USD, cost per click from 1.21 to 1.42 USD and conversion rate from 3.33% to 2.61%. Generic accounts for 3.11 of the 4.85 USD rise in Search cost per conversion. The rest sits mainly in Brand (1.54), where the budget cut cost volume. [T1: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]
- Nothing else in Generic changed near 2026-12-01. The negative keyword was added three days later, on 2026-12-04, so it cannot have started the rise. Its effect cannot be judged yet. Conversion tracking was not edited, and Ads and GA4 conversions fell by a similar amount: -19.27% and -18.71%. [T3: 2026-11-23 to 2026-12-06; T4: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06; T7: 2026-11-27 to 2026-12-03 vs 2026-12-05 to 2026-12-06]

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
| Search - Generic bidding strategy changed from Target CPA (target 30.00) to Maximize Clicks on 2026-12-01 | Search - Generic: cost per click +1.59; Search - Generic: conversion rate +0.80 | +2.39 |
| **Not linked to a supported cause** | everything else | +2.46 |
| **Total change** | | **+4.85** |

These amounts are the most each cause could explain, because other things may have moved the same parts.

### Suspected causes
- **SUPPORTED: Search - Generic bidding strategy changed from Target CPA (target 30.00) to Maximize Clicks on 2026-12-01.** The jump in Generic cost per click and the drop in conversion rate begin on the change day. The size of the move fits: cost per conversion went from 36.23 to 54.44 USD across the two weeks. No other Generic change fits the start date. Open question: the data shows the two coincide but not the mechanism. The Brand budget cut on 2026-12-02 is a separate change on a different campaign, and it contributed to the account-level rise. [T1: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]

### Gaps and assumptions
- Data after the change covers only 2026-12-01 to 2026-12-06, so we cannot say whether Generic cost per conversion will settle or keep moving. [T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]

### Sources
**T1: `explain_cpa_change`**, 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06
- Query: `{"client_id":"acme","before_start":"2026-11-23","before_end":"2026-11-29","after_start":"2026-11-30","after_end":"2026-12-06","campaign_type":"SEARCH","segment_by":"campaign"}`
- Data: ads_campaign_daily.json
- Calculation: CPA = sum(click share x CPC) / sum(click share x conversion rate). Drivers switched one at a time, averaged over all 6 orders (Shapley). Calculated before rounding.
- Rows: acme-adscamp-000337 to acme-adscamp-000342, acme-adscamp-000345 to acme-adscamp-000350, acme-adscamp-000353 to acme-adscamp-000358, acme-adscamp-000361 to acme-adscamp-000366, acme-adscamp-000369 to acme-adscamp-000374, acme-adscamp-000377 to acme-adscamp-000382, acme-adscamp-000385 to acme-adscamp-000390, acme-adscamp-000393 to acme-adscamp-000398, acme-adscamp-000401 to acme-adscamp-000406, acme-adscamp-000409 to acme-adscamp-000414, acme-adscamp-000417 to acme-adscamp-000422, acme-adscamp-000425 to acme-adscamp-000430, acme-adscamp-000433 to acme-adscamp-000438, acme-adscamp-000441 to acme-adscamp-000446

**T2: `compare_periods`**, 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06
- Query: `{"client_id":"acme","before_start":"2026-11-23","before_end":"2026-11-29","after_start":"2026-11-30","after_end":"2026-12-06","source":"ads_campaign","campaign_type":"SEARCH","traffic":"google_ads"}`
- Data: ads_campaign_daily.json
- Filter: campaign_type = SEARCH
- Rows for Search - Generic: acme-adscamp-000339 to acme-adscamp-000340, acme-adscamp-000347 to acme-adscamp-000348, acme-adscamp-000355 to acme-adscamp-000356, acme-adscamp-000363 to acme-adscamp-000364, acme-adscamp-000371 to acme-adscamp-000372, acme-adscamp-000379 to acme-adscamp-000380, acme-adscamp-000387 to acme-adscamp-000388, acme-adscamp-000395 to acme-adscamp-000396, acme-adscamp-000403 to acme-adscamp-000404, acme-adscamp-000411 to acme-adscamp-000412, acme-adscamp-000419 to acme-adscamp-000420, acme-adscamp-000427 to acme-adscamp-000428, acme-adscamp-000435 to acme-adscamp-000436, acme-adscamp-000443 to acme-adscamp-000444

**T3: `get_change_history`**, 2026-11-23 to 2026-12-06
- Query: `{"client_id":"acme","start_date":"2026-11-23","end_date":"2026-12-06"}`
- Data: ads_change_history.json
- Change events: acme-chg-0009 to acme-chg-0012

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
- Daily rows for Search - Generic: acme-adscamp-000347 to acme-adscamp-000348, acme-adscamp-000355 to acme-adscamp-000356, acme-adscamp-000363 to acme-adscamp-000364, acme-adscamp-000371 to acme-adscamp-000372, acme-adscamp-000379 to acme-adscamp-000380, acme-adscamp-000387 to acme-adscamp-000388, acme-adscamp-000395 to acme-adscamp-000396, acme-adscamp-000403 to acme-adscamp-000404, acme-adscamp-000411 to acme-adscamp-000412, acme-adscamp-000419 to acme-adscamp-000420, acme-adscamp-000427 to acme-adscamp-000428, acme-adscamp-000435 to acme-adscamp-000436, acme-adscamp-000443 to acme-adscamp-000444

**T7: `check_change_timing`**, 2026-11-27 to 2026-12-03 vs 2026-12-05 to 2026-12-06
- Query: `{"client_id":"acme","change_event_id":"acme-chg-0012"}`
- Data: ads_change_history.json, ads_campaign_daily.json
- Filter: campaign_type = ALL
- Change event: acme-chg-0012
- Daily rows for Search - Generic: acme-adscamp-000371 to acme-adscamp-000372, acme-adscamp-000379 to acme-adscamp-000380, acme-adscamp-000387 to acme-adscamp-000388, acme-adscamp-000395 to acme-adscamp-000396, acme-adscamp-000403 to acme-adscamp-000404, acme-adscamp-000411 to acme-adscamp-000412, acme-adscamp-000419 to acme-adscamp-000420, acme-adscamp-000427 to acme-adscamp-000428, acme-adscamp-000435 to acme-adscamp-000436, acme-adscamp-000443 to acme-adscamp-000444

### Automatic check
23 figures in the text matched tool output exactly.

---

