## globex / final-g (2026-12-25T17:59:41.003Z)

**Account manager:** Cost per conversion on the Search campaigns rose sharply last week. What happened, and what should we tell the client?

**Agent:**

> Investigating
> T1 explain_cpa_change (2026-11-23..2026-11-29 vs 2026-11-30..2026-12-06)
> T2 compare_periods (ads_campaign, 2026-11-23..2026-11-29 vs 2026-11-30..2026-12-06)
> T3 get_change_history (2026-11-23..2026-12-06)
> T4 compare_ads_with_ga4 (2026-11-23..2026-11-29 vs 2026-11-30..2026-12-06)
> T5 check_change_timing (globex-chg-0008)
> T6 check_change_timing (globex-chg-0009)
> CHECK: The check rejected a draft: 1 is not in the cited results (T3). In: "Two changes were made on 2026-12-01. At 03:12 local time the Purchase (Trial Start) conver..." | 28 is not in the cited results (T6, T5, T2). In: "Final URL change on Generic RSAs from /pricing to /pricing-v2 lowered the conversion rate...." | 2.5 is not in the cited results (T3, T5). In: "The counting edit and the URL change were made on the same day, 2026-12-01, about 2.5 hour..." | 2.1 belongs to "google / cpc | /pricing-v2", not to what this sentence describes. In: "Search cost per conversion rose from 46.87 USD to 63.77 USD last week (2026-11-30 to 2026-..." | 4.09 belongs to "google / cpc | /pricing", not to what this sentence describes. In: "Search cost per conversion rose from 46.87 USD to 63.77 USD last week (2026-11-30 to 2026-..."

Search cost per conversion rose from 46.87 to 63.77 USD (change 16.9, 36.07%) between the week of 2026-11-23 and the week of 2026-11-30. Almost all of the rise is a lower conversion rate. Two changes were made on 2026-12-01, and the data can't separate their effects.

### What the data shows
- The rise is a conversion-rate problem, not a traffic or price problem. Of the 16.9 change, conversion_rate accounts for 17.07, cost_per_click for 0.18 and click_mix for -0.35. [T1: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]
- All three Search campaigns got worse by a similar percentage. Cost per conversion: Brand 10.57 to 14.59 (38.07%), Generic 149.25 to 205.98 (38.01%), Services 130.35 to 176.49 (35.4%). Clicks were almost flat in Brand (1920 to 1922). [T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]
- Two changes were made on 2026-12-01. In the morning the Purchase (Trial Start) conversion action went from MANY_PER_CLICK to ONE_PER_CLICK, which changes how Google Ads counts conversions. Later that morning the final URL on the Generic responsive search ads went from /pricing to /pricing-v2. [T3: 2026-11-23 to 2026-12-06]
- Google Ads and GA4 disagree on the size of the fall. Google Ads conversions fell 26.82% (223.63 to 163.66). GA4 google / cpc (paid traffic) conversions fell 18.64% (205.85 to 167.47). GA4 also shows a real fall, so this is not only a counting artefact. Part of the Ads fall may still come from the counting edit. [T4: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]
- GA4 google / cpc (paid) landing pages, 2026-11-24 to 2026-11-30 against 2026-12-02 to 2026-12-06: the old /pricing page had 0 sessions after the change. The new /pricing-v2 page converted at 2.1% (1180 sessions). The old /pricing page had converted at 4.09% before. Pages that did not change also fell: /services went from 4.09% to 3.49%. [T6: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]

### How the change adds up (T1)
Cost per conversion went from 46.87 to 63.77 USD: +16.90 (+36.07%). Period: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06.

| Segment | Click mix | Cost per click | Conversion rate | Total |
|---|---:|---:|---:|---:|
| Search - Brand | -0.23 | +0.12 | +12.43 | +12.33 |
| Search - Generic | -0.25 | -0.16 | +3.82 | +3.41 |
| Search - Services | +0.13 | +0.22 | +0.83 | +1.17 |
| Unexplained remainder | | | | 0.00 |
| Rounding | | | | -0.01 |
| **Total change** | **-0.35** | **+0.18** | **+17.07** | **+16.90** |

Click mix means clicks moved between cheaper and dearer segments. It belongs to all segments together, because one gains share only when another loses it. This table shows where the change happened, not why.

### How much the supported causes can explain (T1)
| Cause | Parts of the table above | Amount |
|---|---|---:|
| **Not linked to a supported cause** | everything else | +16.90 |
| **Total change** | | **+16.90** |

These amounts are the most each cause could explain, because other things may have moved the same parts.

### Suspected causes
- **CANNOT BE DETERMINED: Conversion counting change on Purchase (Trial Start) (MANY_PER_CLICK to ONE_PER_CLICK) lowered the conversions Google Ads reports.** The edit changes what Google Ads counts. Conversion rate fell in every campaign after it, including Brand (8.29% to 5.62%), which the URL change does not touch. But GA4, which this edit does not affect, also fell (-18.64%, against -26.82% in Ads). The two sources disagree, and the URL change was made on the same day, so the split between causes can't be set. The check leaves out 2026-12-01 and has only 5 days after the change. [T3: 2026-11-23 to 2026-12-06; T4: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06; T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]
- **CANNOT BE DETERMINED: Final URL change on the Generic ads from /pricing to /pricing-v2 lowered the conversion rate.** In GA4 the new page converts at 2.1% against 4.09% for the old one, which fits a worse page. But Brand and Services also fell by a similar percentage, and the change was made a few hours after the counting edit on the same day. The URL change touched only Generic ads, so it can't explain the other campaigns. The two changes overlap, so the effect can't be separated. [T6: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06; T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06; T2: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]

### Gaps and assumptions
- The counting edit and the URL change were made on the same day, 2026-12-01, a few hours apart. The data can't split their effects. No other change in the period appears in the change history. [T3: 2026-11-23 to 2026-12-06; T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]
- The timing checks compare 2026-11-24 to 2026-11-30 with 2026-12-02 to 2026-12-06. They leave out the change day, and the after-window is shorter, so figures differ slightly from the full-week comparison. [T5: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06; T6: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]
- The Ads vs GA4 comparison covers all campaign types, not only Search, because the GA4 data has no campaign field. [T4: 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06]
- The /pricing-v2 rate is GA4 data for all google / cpc traffic to that page. The change record doesn't say which campaign it belongs to. [T6: 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06]

### What to tell the client
Search cost per conversion rose from 46.87 USD to 63.77 USD last week (2026-11-30 to 2026-12-06), compared with the week before. The rise comes from fewer conversions per click, not from higher click prices. Two changes went live on 2026-12-01. One changed how a conversion action (Purchase / Trial Start) is counted in Google Ads. The other pointed the Generic ads at a new pricing page. GA4 shows a real fall in paid conversions of 18.64%, against 26.82% in Google Ads. Because both changes happened on the same day, we can't yet say how much each one contributed. We recommend reviewing the new pricing page against the old one, and confirming that the counting change was intended, before drawing conclusions.

### Sources
**T1: `explain_cpa_change`**, 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06
- Query: `{"client_id":"globex","before_start":"2026-11-23","before_end":"2026-11-29","after_start":"2026-11-30","after_end":"2026-12-06","campaign_type":"SEARCH","segment_by":"campaign"}`
- Data: ads_campaign_daily.json
- Calculation: CPA = sum(click share x CPC) / sum(click share x conversion rate). Drivers switched one at a time, averaged over all 6 orders (Shapley). Calculated before rounding.
- Rows: globex-adscamp-000337 to globex-adscamp-000342, globex-adscamp-000345 to globex-adscamp-000350, globex-adscamp-000353 to globex-adscamp-000358, globex-adscamp-000361 to globex-adscamp-000366, globex-adscamp-000369 to globex-adscamp-000374, globex-adscamp-000377 to globex-adscamp-000382, globex-adscamp-000385 to globex-adscamp-000390, globex-adscamp-000393 to globex-adscamp-000398, globex-adscamp-000401 to globex-adscamp-000406, globex-adscamp-000409 to globex-adscamp-000414, globex-adscamp-000417 to globex-adscamp-000422, globex-adscamp-000425 to globex-adscamp-000430, globex-adscamp-000433 to globex-adscamp-000438, globex-adscamp-000441 to globex-adscamp-000446

**T2: `compare_periods`**, 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06
- Query: `{"client_id":"globex","before_start":"2026-11-23","before_end":"2026-11-29","after_start":"2026-11-30","after_end":"2026-12-06","source":"ads_campaign","campaign_type":"SEARCH","traffic":"google_ads"}`
- Data: ads_campaign_daily.json
- Filter: campaign_type = SEARCH
- Rows for Search - Brand: globex-adscamp-000337 to globex-adscamp-000338, globex-adscamp-000345 to globex-adscamp-000346, globex-adscamp-000353 to globex-adscamp-000354, globex-adscamp-000361 to globex-adscamp-000362, globex-adscamp-000369 to globex-adscamp-000370, globex-adscamp-000377 to globex-adscamp-000378, globex-adscamp-000385 to globex-adscamp-000386, globex-adscamp-000393 to globex-adscamp-000394, globex-adscamp-000401 to globex-adscamp-000402, globex-adscamp-000409 to globex-adscamp-000410, globex-adscamp-000417 to globex-adscamp-000418, globex-adscamp-000425 to globex-adscamp-000426, globex-adscamp-000433 to globex-adscamp-000434, globex-adscamp-000441 to globex-adscamp-000442
- Rows for Search - Generic: globex-adscamp-000339 to globex-adscamp-000340, globex-adscamp-000347 to globex-adscamp-000348, globex-adscamp-000355 to globex-adscamp-000356, globex-adscamp-000363 to globex-adscamp-000364, globex-adscamp-000371 to globex-adscamp-000372, globex-adscamp-000379 to globex-adscamp-000380, globex-adscamp-000387 to globex-adscamp-000388, globex-adscamp-000395 to globex-adscamp-000396, globex-adscamp-000403 to globex-adscamp-000404, globex-adscamp-000411 to globex-adscamp-000412, globex-adscamp-000419 to globex-adscamp-000420, globex-adscamp-000427 to globex-adscamp-000428, globex-adscamp-000435 to globex-adscamp-000436, globex-adscamp-000443 to globex-adscamp-000444
- Rows for Search - Services: globex-adscamp-000341 to globex-adscamp-000342, globex-adscamp-000349 to globex-adscamp-000350, globex-adscamp-000357 to globex-adscamp-000358, globex-adscamp-000365 to globex-adscamp-000366, globex-adscamp-000373 to globex-adscamp-000374, globex-adscamp-000381 to globex-adscamp-000382, globex-adscamp-000389 to globex-adscamp-000390, globex-adscamp-000397 to globex-adscamp-000398, globex-adscamp-000405 to globex-adscamp-000406, globex-adscamp-000413 to globex-adscamp-000414, globex-adscamp-000421 to globex-adscamp-000422, globex-adscamp-000429 to globex-adscamp-000430, globex-adscamp-000437 to globex-adscamp-000438, globex-adscamp-000445 to globex-adscamp-000446

**T3: `get_change_history`**, 2026-11-23 to 2026-12-06
- Query: `{"client_id":"globex","start_date":"2026-11-23","end_date":"2026-12-06"}`
- Data: ads_change_history.json
- Change events: globex-chg-0008 to globex-chg-0009

**T4: `compare_ads_with_ga4`**, 2026-11-23 to 2026-11-29 vs 2026-11-30 to 2026-12-06
- Query: `{"client_id":"globex","before_start":"2026-11-23","before_end":"2026-11-29","after_start":"2026-11-30","after_end":"2026-12-06"}`
- Data: ads_campaign_daily.json, ga4_source_medium.json
- Filters: google_ads: all campaign types; ga4: session_source = google AND session_medium = cpc
- Rows: globex-adscamp-000337 to globex-adscamp-000448, globex-ga4sm-000255, globex-ga4sm-000261, globex-ga4sm-000267, globex-ga4sm-000273, globex-ga4sm-000279, globex-ga4sm-000285, globex-ga4sm-000291, globex-ga4sm-000297, globex-ga4sm-000303, globex-ga4sm-000309, globex-ga4sm-000315, globex-ga4sm-000321, globex-ga4sm-000327, globex-ga4sm-000333

**T5: `check_change_timing`**, 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06
- Query: `{"client_id":"globex","change_event_id":"globex-chg-0008"}`
- Data: ads_change_history.json, ads_campaign_daily.json
- Filter: campaign_type = ALL
- Change event: globex-chg-0008
- Rows for Search - Brand: globex-adscamp-000345 to globex-adscamp-000346, globex-adscamp-000353 to globex-adscamp-000354, globex-adscamp-000361 to globex-adscamp-000362, globex-adscamp-000369 to globex-adscamp-000370, globex-adscamp-000377 to globex-adscamp-000378, globex-adscamp-000385 to globex-adscamp-000386, globex-adscamp-000393 to globex-adscamp-000394, globex-adscamp-000409 to globex-adscamp-000410, globex-adscamp-000417 to globex-adscamp-000418, globex-adscamp-000425 to globex-adscamp-000426, globex-adscamp-000433 to globex-adscamp-000434, globex-adscamp-000441 to globex-adscamp-000442

**T6: `check_change_timing`**, 2026-11-24 to 2026-11-30 vs 2026-12-02 to 2026-12-06
- Query: `{"client_id":"globex","change_event_id":"globex-chg-0009"}`
- Data: ads_change_history.json, ads_campaign_daily.json, ga4_landing_page.json
- Filter: campaign_type = ALL
- Change event: globex-chg-0009
- GA4 landing-page rows (GA4, session_source = google AND session_medium = cpc): globex-ga4lp-001033 to globex-ga4lp-001036, globex-ga4lp-001057 to globex-ga4lp-001060, globex-ga4lp-001081 to globex-ga4lp-001084, globex-ga4lp-001105 to globex-ga4lp-001108, globex-ga4lp-001129 to globex-ga4lp-001132, globex-ga4lp-001153 to globex-ga4lp-001156, globex-ga4lp-001177 to globex-ga4lp-001180, globex-ga4lp-001225 to globex-ga4lp-001228, globex-ga4lp-001249 to globex-ga4lp-001252, globex-ga4lp-001273 to globex-ga4lp-001276, globex-ga4lp-001297 to globex-ga4lp-001300, globex-ga4lp-001321 to globex-ga4lp-001324

### Automatic check
42 figures in the text matched tool output exactly.
The check rejected 1 earlier draft(s) and caught:
- 1 is not in the cited results (T3). In: "Two changes were made on 2026-12-01. At 03:12 local time the Purchase (Trial Start) conver..."
- 28 is not in the cited results (T6, T5, T2). In: "Final URL change on Generic RSAs from /pricing to /pricing-v2 lowered the conversion rate...."
- 2.5 is not in the cited results (T3, T5). In: "The counting edit and the URL change were made on the same day, 2026-12-01, about 2.5 hour..."
- 2.1 belongs to "google / cpc | /pricing-v2", not to what this sentence describes. In: "Search cost per conversion rose from 46.87 USD to 63.77 USD last week (2026-11-30 to 2026-..."
- 4.09 belongs to "google / cpc | /pricing", not to what this sentence describes. In: "Search cost per conversion rose from 46.87 USD to 63.77 USD last week (2026-11-30 to 2026-..."

---

