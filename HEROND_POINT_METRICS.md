# Herond Point — Complete Metrics Spec

> As of **2026-06-23**. Source: BigQuery `herond-browser-prod.analytics.events` (Herond Browser
> custom telemetry, all platforms). **The authoritative marker for a Herond Point event is the
> `hp_session_id` parameter** — every HP interaction carries it. Using that signal, the *complete*
> set is **19 events** (below). Quests launched **2026-05-18**; the full program (sessions, daily
> check-in, browse cycles, lottery, referral, onboarding) shipped **2026-06-19**.

## What Herond Point is
A **browse-to-earn / attention-rewards** program inside the browser: the user opens an **HP session**
(from a new-tab badge / sidebar), and earns by **completing browse cycles**, a **daily check-in**
(7-day cycle), **quests** (incl. social/OAuth tasks, run as an A/B test), a **weekly lottery**, and
**referrals**. Promo **banners** drive entry to spin/invite.

---

## 1. Complete event inventory (19 events, all carry `hp_session_id`)

| Area | Event | Vol (90d) | Users\* | Since | Key params (beyond hp_session_id) |
|---|---|--:|--:|---|---|
| **Session** | `start_hp_session` | 82 | 23 | 06-19 | `entry_source` (newtab_badge), `surface_type` (sidebar), `status` |
| **Session** | `end_hp_session` | 1,987 | 34 | 06-19 | `end_reason` (tab_switch_away/inactivity_timeout/browser_close), `hp_session_duration_sec` |
| **Earn loop** | `complete_browse_cycle` | 330 | 3 | 06-19 | `cycle_in_day` (1–4), `weekly_cycles_done` (0–28), `status` |
| **Earn loop** | `complete_daily_checkin` | 1,018 | 31 | 06-19 | `day_in_cycle` (1–7), `cycle_number`, `status` |
| **Quests** | `click_quest_card` | 5,925 | 241 | 05-18 | `action` (cta), `destination` (wallet/external_oauth/in_app/browser_settings), `group` (A1/A2/B1/B2), `quest_status` (in_progress/ready/claimed), `section`, `task_id` |
| **Quests** | `click_more_quests` | 111 | 8 | 06-19 | `location` (home_section) |
| **Quests** | `complete_quest` | 93 | 8 | 06-19 | `task_id`, `group` (A/B), `is_first_time`, `completion_type`, `oauth_provider` (telegram/twitter/discord), `status` |
| **Quests** | `claim_quest` | 10,676 | 492 | 05-18 | `claim_source` (ready_section), `task_id`, `status` (success/fail), `fail_reason` (api_error) |
| **Lottery** | `claim_lottery_ticket` | 63 | 0\* | 06-19 | `claim_type` (weekly_5d_bonus), `status` |
| **Referral** | `claim_ref_code` | 39 | 5 | 06-19 | `referrer_id`, `referral_code`, `status` (⚠ mostly error), `fail_reason` (api_error) |
| **Referral** | `skip_ref_code` | 41 | 15 | 06-19 | — |
| **Referral** | `share_referral_code` | 5 | 0\* | 06-19 | `referral_code`, `share_method` (copy_link/native) |
| **Promo** | `click_banner` | 446 | 8 | 06-19 | `banner_type` (spin_promo/invite), `destination` (spin // /profile/invite), `placement` (sidebar), `banner_id` |
| **Onboarding** | `view_onboarding_step` | 254 | 20 | 06-19 | (HP tutorial step shown) |
| **Onboarding** | `interact_onboarding_step` | 207 | 18 | 06-19 | `status` |
| **Onboarding** | `skip_onboarding_step` | 14 | 3 | 06-19 | — |
| **In-session UI** | `switch_tab` | 1,348 | 19 | 06-19 | (tab switch during an HP session) |
| **In-session UI** | `click_tooltip` | 43 | 3 | 06-19 | `action` (opened/closed/cta_clicked) |
| **In-session UI** | `click_history_item` | 1 | 0\* | 06-22 | (point history) |

\* **Identity caveat:** HP events carry `user_id` only sparsely (and **no `device_id`**), so the
`Users` column is `COUNT(DISTINCT user_id)` and undercounts (0 where `user_id` is null on every row).
For reliable user counts, **count `hp_session_id`** (proxy for active earners) and **instrument a
stable user id on all HP events** — see §6.

To re-derive this list (no-miss):
```sql
SELECT event_name, COUNT(*) AS events
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 200 DAY)
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'hp_session_id')
GROUP BY event_name ORDER BY events DESC;
```

---

## 2. Metrics catalog

All snippets are **BigQuery** against `analytics.events`. Helper used throughout:
`param(k) = (SELECT value FROM UNNEST(parameters) WHERE key = k)`. For organic-only, add
`AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')`.

### A. Engagement & sessions
| Metric | Definition |
|---|---|
| **HP active sessions / day** | distinct `hp_session_id` per day |
| **HP active earners** | distinct `user_id` (or sessions) with ≥1 HP event in the period |
| **Sessions per earner** | sessions ÷ earners |
| **Median / p75 session duration** | from `end_hp_session.hp_session_duration_sec` (current: **median 9s, p75 21s**) |
| **Session end-reason mix** | `end_hp_session.end_reason` (current: 96% `tab_switch_away`, 3% `inactivity_timeout`, 1% `browser_close`) |
| **Entry-source / surface mix** | `start_hp_session.entry_source` (`newtab_badge`), `surface_type` (`sidebar`) |

```sql
-- Daily HP sessions + earners + duration
SELECT DATE(event_timestamp) AS day,
  COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key='hp_session_id')) AS sessions,
  COUNT(DISTINCT user_id)                                                          AS earners_uid,
  ROUND(APPROX_QUANTILES(
    IF(event_name='end_hp_session',
       SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key='hp_session_duration_sec') AS INT64), NULL),
    100 IGNORE NULLS)[OFFSET(50)]) AS median_session_sec
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key='hp_session_id')
GROUP BY day ORDER BY day;
```

### B. Browse-cycle earn loop
| Metric | Definition |
|---|---|
| **Browse cycles / day** | count `complete_browse_cycle` (success) |
| **Cycles per session / user** | cycles ÷ sessions |
| **Weekly target progress** | distribution of `weekly_cycles_done` (0–28); % reaching the weekly cap |
| **Cycle position in day** | `cycle_in_day` (1–4) — how deep users go each day |

```sql
SELECT SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key='cycle_in_day') AS INT64) AS cycle_in_day,
       COUNT(*) AS cycles, COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key='hp_session_id')) AS sessions
FROM `herond-browser-prod.analytics.events`
WHERE event_name='complete_browse_cycle'
  AND (SELECT value FROM UNNEST(parameters) WHERE key='status')='success'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
GROUP BY cycle_in_day ORDER BY cycle_in_day;
```

### C. Daily check-in & streak (7-day cycle)
| Metric | Definition |
|---|---|
| **Daily check-ins** | count `complete_daily_checkin` (success) |
| **Check-in success rate** | success ÷ (success + error) — current ≈ 99.4% |
| **Streak depth funnel** | `day_in_cycle` 1→7 retention (current drops 483 → 98 by day 7) |
| **Cycle completion rate** | % of cycle-starters reaching `day_in_cycle=7` |

```sql
SELECT SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key='day_in_cycle') AS INT64) AS day_in_cycle,
       COUNT(*) AS checkins, COUNT(DISTINCT user_id) AS users
FROM `herond-browser-prod.analytics.events`
WHERE event_name='complete_daily_checkin'
  AND (SELECT value FROM UNNEST(parameters) WHERE key='status')='success'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY day_in_cycle ORDER BY day_in_cycle;
```

### D. Quests (with the A/B experiment)
| Metric | Definition |
|---|---|
| **Quest funnel** | `click_quest_card` → `complete_quest` → `claim_quest(success)` |
| **Quest completion rate** | completes ÷ card-clicks |
| **Quest claim success rate** | `claim_quest` success ÷ all claims (current ≈ **93.3%**, 6.7% `api_error`) |
| **By A/B group** | split every quest metric by `group` (A1/A2/B1/B2) — an experiment is live |
| **Social quests** | `complete_quest.oauth_provider` (telegram/twitter/discord) share |
| **First-time vs repeat** | `complete_quest.is_first_time` |
| **Destination mix** | `click_quest_card.destination` (wallet/external_oauth/in_app/browser_settings) |

```sql
-- Quest funnel + claim success, split by A/B group
SELECT (SELECT value FROM UNNEST(parameters) WHERE key='group') AS ab_group,
  COUNTIF(event_name='click_quest_card') AS card_clicks,
  COUNTIF(event_name='complete_quest')   AS completes,
  COUNTIF(event_name='claim_quest' AND (SELECT value FROM UNNEST(parameters) WHERE key='status')='success') AS claims_ok,
  COUNTIF(event_name='claim_quest' AND (SELECT value FROM UNNEST(parameters) WHERE key='status')='fail')    AS claims_fail
FROM `herond-browser-prod.analytics.events`
WHERE event_name IN ('click_quest_card','complete_quest','claim_quest')
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
GROUP BY ab_group ORDER BY card_clicks DESC;
```

### E. Lottery
| Metric | Definition |
|---|---|
| **Tickets claimed** | count `claim_lottery_ticket` (success) |
| **By claim type** | `claim_type` (currently only `weekly_5d_bonus` — the 5-day-streak reward) |

### F. Referral
| Metric | Definition |
|---|---|
| **Referral entry funnel** | `skip_ref_code` vs `claim_ref_code` (skip rate) |
| **Referral claim success rate** | ⚠ **currently ~20%** — `claim_ref_code.status` is mostly `error/api_error` (31 error vs 8 success). **Likely a broken referral-claim API — flag to the team.** |
| **Shares** | `share_referral_code` by `share_method` (copy_link / native) |
| **Top referrers** | distinct `referrer_id` |

```sql
SELECT
  COUNTIF(event_name='skip_ref_code')  AS skipped,
  COUNTIF(event_name='claim_ref_code') AS claim_attempts,
  COUNTIF(event_name='claim_ref_code' AND (SELECT value FROM UNNEST(parameters) WHERE key='status')='success') AS claim_ok,
  COUNTIF(event_name='share_referral_code') AS shares
FROM `herond-browser-prod.analytics.events`
WHERE event_name IN ('skip_ref_code','claim_ref_code','share_referral_code')
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY);
```

### G. Promo banners
| Metric | Definition |
|---|---|
| **Banner clicks** | `click_banner` by `banner_type` (spin_promo / invite) & `destination` |
| **Banner CTR** | ⚠ **not computable** — there is no banner *impression* event, only the click (see §6) |

### H. HP onboarding (tutorial)
| Metric | Definition |
|---|---|
| **Onboarding step funnel** | `view_onboarding_step` → `interact_onboarding_step` → (`skip_onboarding_step`) |
| **Skip rate** | skips ÷ views |

### I. Business / North-Star alignment
| Metric | Definition |
|---|---|
| **Weekly Active Earners (WAE)** | distinct earners with ≥1 earn action/week — the HP contribution to the Growth **WMA** north-star (see METRICS_ROADMAP.md §2.2) |
| **Earn actions / earner** | (check-ins + cycles + quest claims + lottery) ÷ earners |
| **Reward-claim volume** | `claim_quest` + `claim_lottery_ticket` + `claim_ref_code` successes |

---

## 3. Funnels (explicit)

- **Acquisition → first earn:** `click_banner`/`start_hp_session` → `view_onboarding_step` → `interact_onboarding_step` → first `complete_browse_cycle` / `complete_daily_checkin`.
- **Quest:** `click_quest_card` → `complete_quest` → `claim_quest(success)`.
- **Referral:** banner (`click_banner` destination=invite) → `claim_ref_code`/`skip_ref_code`; and `share_referral_code` → (referred installs, needs join with `referrer_id`).
- **Streak:** `complete_daily_checkin` day 1 → … → day 7 → `claim_lottery_ticket(weekly_5d_bonus)`.

---

## 4. Suggested dashboard layout (if surfaced)
A "Herond Point" page/section: **(1)** KPI row — Active Earners, Sessions, Median session sec,
Quest claim success %, Daily check-in rate; **(2)** Engagement — sessions/day trend, session-duration,
end-reason mix, browse-cycle depth; **(3)** Quests — funnel + A/B group split + social-provider mix;
**(4)** Streak — day_in_cycle retention curve; **(5)** Referral — funnel + **claim-error alert**;
**(6)** Banner/promo clicks. (Build as `sources/herond_us/hp_*.sql` + an Evidence page when ready.)

---

## 5. Parameter dictionary (quick reference)
`hp_session_id` (all) · `status` + `fail_reason` (success/fail/error, api_error) · `entry_source`,
`surface_type`, `end_reason`, `hp_session_duration_sec` (session) · `cycle_in_day`, `weekly_cycles_done`
(browse) · `day_in_cycle`, `cycle_number` (check-in) · `task_id`, `group` (A1/A2/B1/B2), `quest_status`,
`action`, `destination`, `section`, `completion_type`, `is_first_time`, `oauth_provider`, `claim_source`
(quests) · `claim_type` (lottery) · `referrer_id`, `referral_code`, `share_method` (referral) ·
`banner_type`, `banner_id`, `placement`, `destination` (banner).

---

## 6. Data-quality flags & missing instrumentation (for the team)
1. **No points/amount param.** No HP event carries the **reward amount earned** — you can count
   *claims/check-ins/cycles* but **cannot sum total HP points** from events. Add a `reward_amount` /
   `points` param to claim/earn events, or expose a backend points ledger to join.
2. **Referral claim is failing.** `claim_ref_code` is ~80% `error`/`api_error` — almost certainly a
   broken referral-claim API. Highest-priority fix; metric will be meaningless until then.
3. **Sparse user identity.** HP events have `user_id` only sometimes and **no `device_id`** → user-level
   counts undercount. Count `hp_session_id` as the engagement unit and add a stable user id to every HP event.
4. **No banner impression event.** Only `click_banner` exists → banner CTR / conversion isn't measurable.
   Add a `view_banner` / `impression` event with the same `banner_id`/`placement`.
5. **Quest claim** has ~7% `api_error` — monitor; could erode trust if it grows.
6. The auto-categorizer in `scripts/event-tracking/build.mjs` should treat **`hp_session_id`** as the
   Herond Point signal (more reliable than name keywords, which miss `switch_tab`/`*_onboarding_step`/`click_tooltip`).
