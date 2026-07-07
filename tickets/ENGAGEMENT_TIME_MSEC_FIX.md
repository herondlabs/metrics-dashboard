# Fix: desktop `engagement_time_msec` is cumulative, not a per-interval delta

**Severity:** High (corrupts the company north-star, Engaged Attention)
**Status:** Dashboard mitigated (mobile-only); client/pipeline fix pending
**Owner:** Desktop client telemetry + Data pipeline
**Date filed:** 2026-06-30

---

## Summary

The desktop browser sends `engagement_time_msec` as a **cumulative lifetime total**
(the running sum of a user's engaged time since install), re-reported in full on
**every** `user_engagement` event. GA4 / mobile sends the **incremental delta**
since the previous event. Every metric that does `SUM(engagement_time_msec)`
therefore over-counts desktop by ~100× (it adds each user's lifetime total once per
event, across all events and all users).

## Symptom

Engaged Attention (north-star) is dominated and inflated by desktop:

- Desktop reports **~64 h of "engaged time" per user per week** — physically impossible (9 h/day).
- All-platform Engaged Attention ≈ **204.7K h/week**, of which **desktop ≈ 157K h (77%)**
  vs **mobile ≈ 63K h** — even though mobile has **~15× more users**.

## Root cause (evidence)

Per-event value of `engagement_time_msec`, latest complete day:

| | Median / event | Avg / event | p99 / event | Max / event |
|---|---|---|---|---|
| **Desktop (Windows)** | **64.8 min** | 15.9 h | 175 h (7.3 days) | 552 h (~23 days) |
| **Mobile (Android)** | **26.8 s** | 3.1 min | 44.6 min | 120 min |

A single desktop event reporting **7–23 days** of "engagement" cannot be a per-interval delta.

It is a **cumulative counter** — it tracks `session_number` and increases monotonically.
Same desktop user (first_seen 2026-03-25), three events on the same day:

| session_number | event time | engagement_time_msec (h) |
|---|---|---|
| 428 | 02:27 | 318.96 |
| 429 | 09:41 | 319.33 |
| 431 | 15:03 | 320.40 |

Across 3 sessions the value rises only **+1.44 h total** — i.e. each event carries the
user's **lifetime cumulative** engaged time; the small inter-event difference is the
real per-session engagement. Desktop also fires only ~1 `user_engagement` event per
user per day (avg 4.5/user/week), each re-stamping the lifetime total.

Mobile (GA4) behaves correctly: many small events (median 27 s), which is the standard
GA4 semantic — `engagement_time_msec` = foreground-engaged time since the last event.

## Impact (queries that are wrong for desktop)

- `sources/herond_us/overview_engaged_attention.sql` — north-star (weekly). **Inflated.**
- `sources/herond_us/overview_engaged_attention_monthly.sql` — north-star (monthly). **Inflated.**
- `sources/herond_us/desktop_engagement_daily.sql` — "median engagement seconds" is actually
  median *cumulative lifetime*, not per-session. **Wrong.**

Mobile sources (`herond_apac/*`) are **correct** (GA4 delta semantics).

## Interim mitigation (already shipped in this repo)

`overview-react/lib/data.ts` — Engaged Attention now queries **mobile only**
(`herond_apac.overview_engaged_attention[_monthly]`); the desktop UNION is removed.
Card + methodology relabelled "mobile (Android + iOS)" with the reason. This keeps the
north-star trustworthy while the field is fixed.

## Fix options

### Option A — Client fix (correct, permanent) ✅ recommended
Desktop client should emit `engagement_time_msec` as the **incremental engaged time
since the previous `user_engagement` event**, matching the GA4 convention:
- measure **foreground/active** engagement only (pause on blur/idle, cap idle gaps,
  e.g. stop counting after ~5 s of no interaction), not wall-clock window-open time;
- send the **delta per heartbeat/event**, not a running total;
- typical per-event values should land in the **seconds-to-minutes** range (cf. mobile).

### Option B — Pipeline interim (no client change)
Treat the existing field as a per-user cumulative counter and derive period-engaged
from its growth, instead of summing raw values:
```
-- per user, per period: engaged = (last cumulative in period) − (last cumulative before period)
-- handle counter resets (reinstall / new device_id): if current < previous, treat previous as 0
```
Sum the per-user deltas for the period total. This can un-break the desktop number
server-side before the client ships Option A. Watch for device_id churn (anonymous IDs
reset on reinstall → spurious "new" counters).

## Acceptance criteria

- [ ] Desktop per-event `engagement_time_msec` median falls to the seconds–minutes range
      (same order of magnitude as mobile), with no single event exceeding a sane per-event cap.
- [ ] Desktop engaged time per user per week is plausible (target ≈ **1–10 h/user/week**,
      not 64 h).
- [ ] After the fix, re-enable desktop in `overview_engaged_attention[_monthly]` (restore the
      UNION in `data.ts`) and revert the card/methodology to "all platforms".
- [ ] `desktop_engagement_daily` median engagement reflects per-session engagement, not lifetime.

## Verification queries

Re-run the per-event distribution (expect desktop ≈ mobile after the fix):
```sql
-- Desktop, latest day (BigQuery, project herond-browser-prod, location US)
WITH dl AS (SELECT MAX(DATE(event_timestamp)) AS d FROM `herond-browser-prod.analytics.events`
            WHERE DATE(event_timestamp) < CURRENT_DATE())
SELECT
  APPROX_QUANTILES(ms,100)[OFFSET(50)]/1000 AS p50_sec,
  APPROX_QUANTILES(ms,100)[OFFSET(99)]/1000 AS p99_sec,
  MAX(ms)/60000 AS max_min
FROM (
  SELECT SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key='engagement_time_msec') AS INT64) AS ms
  FROM `herond-browser-prod.analytics.events`, dl
  WHERE DATE(event_timestamp)=dl.d AND platform IN ('winx64-bc','winia32-bc') AND event_name='user_engagement'
) WHERE ms > 0;
```
(Reusable runner + all investigation queries: this session's scratchpad `bqrun.mjs`, `q1`–`q6`.)
