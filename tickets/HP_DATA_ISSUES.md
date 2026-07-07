# Herond Point — instrumentation issues (for the dev team)

Evidence from BigQuery `herond-browser-prod.analytics.events`, **last 60 days**. HP events = events
that carry the `hp_session_id` parameter (19 event types, 22,794 events, 511 distinct `user_id`).
These three issues make session- and user-level Herond Point metrics unreliable.

---

## 1. `hp_session_id` is a hardcoded constant (cannot identify sessions)

Across **22,794 HP events from 511 distinct users**, there is **only 1 distinct `hp_session_id`** —
every single HP event (all users, all sessions) carries the same value:

```
018f0000-0000-7000-8000-000000000001
```

(36-char UUIDv7-shaped string, identical on every row — a hardcoded placeholder, not generated.)

**Impact:** sessions cannot be counted or reconstructed; events cannot be grouped into a session;
session-scoped funnels are impossible. (Dashboard works around it by counting earners via `user_id`
and "sessions" via the `start_hp_session` event.)

**Fix:** generate a fresh per-session UUID when an HP session starts and attach the *same* value to
every event for that session's lifetime.

```sql
-- repro
SELECT COUNT(*) AS hp_events, COUNT(DISTINCT user_id) AS users,
  COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key='hp_session_id')) AS distinct_session_ids
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key='hp_session_id');
-- → hp_events=22794, users=511, distinct_session_ids=1
```

---

## 2. `start_hp_session` and `end_hp_session` do not pair (session lifecycle broken)

| Event | Events (60d) | Distinct user_id |
|---|--:|--:|
| `start_hp_session` | **85** | 25 |
| `end_hp_session` | **2,010** | 36 |

`end_hp_session` fires **~24× more often than `start_hp_session`**. The reason: end fires on every
tab-switch, not at a real session end —

| `end_reason` | count | share |
|---|--:|--:|
| `tab_switch_away` | 1,922 | 95.6% |
| `inactivity_timeout` | 58 | 2.9% |
| `browser_close` | 30 | 1.5% |

**Impact:** there is no clean session boundary — start barely fires, end fires per tab-away, and (with
issue #1) they can't be matched. Session duration / count / per-session metrics are untrustworthy.

**Fix:** emit `start_hp_session` once when a session begins and `end_hp_session` once when it truly
ends, both carrying the same per-session `hp_session_id` (issue #1). A "tab switch away" should not be
a session end (or, if it is, a matching start must fire on return).

---

## 3. `user_id` is missing on 55–100% of HP events

`user_id` is NULL/empty on the majority of HP events — so most reward activity can't be attributed to
a user, and earner counts are a floor (identified subset only):

| Event | Events | `user_id` missing | % missing | Distinct users |
|---|--:|--:|--:|--:|
| `claim_lottery_ticket` | 63 | 63 | **100%** | 0 |
| `share_referral_code` | 5 | 5 | **100%** | 0 |
| `click_history_item` | 1 | 1 | **100%** | 0 |
| `complete_browse_cycle` | 332 | 329 | 99.1% | 3 |
| `complete_daily_checkin` | 1,026 | 989 | 96.4% | 32 |
| `end_hp_session` | 2,010 | 1,924 | 95.7% | 36 |
| `switch_tab` | 1,375 | 1,303 | 94.8% | 20 |
| `click_banner` | 446 | 407 | 91.3% | 8 |
| `complete_quest` | 94 | 80 | 85.1% | 8 |
| `claim_quest` | 10,682 | 8,758 | 82.0% | 492 |
| `click_quest_card` | 5,934 | 4,788 | 80.7% | 243 |
| `claim_ref_code` | 43 | 31 | 72.1% | 7 |
| `start_hp_session` | 85 | 58 | 68.2% | 25 |
| `skip_ref_code` | 42 | 25 | 59.5% | 16 |
| `view_onboarding_step` | 265 | 155 | 58.5% | 22 |
| `interact_onboarding_step` | 217 | 120 | 55.3% | 20 |

Even the best-identified event still drops `user_id` ~55% of the time. The reward events
(lottery, browse cycle, daily check-in) are essentially 100% anonymous.

**Impact:** can't measure active earners, per-user earning, retention, or fraud reliably.

**Fix:** attach the authenticated `user_id` to **every** HP event (and, for not-logged-in users, a
stable anonymous/device id) so each event is attributable.

```sql
-- repro (per-event missing-user_id rate)
SELECT event_name, COUNT(*) AS events,
  COUNTIF(user_id IS NULL OR user_id='') AS missing_uid,
  ROUND(COUNTIF(user_id IS NULL OR user_id='')*100.0/COUNT(*),1) AS pct_missing
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key='hp_session_id')
GROUP BY event_name ORDER BY pct_missing DESC;
```

---

### Priority order
1. **`user_id` on every event** (#3) — unblocks all user/earner/retention metrics.
2. **Real per-session `hp_session_id`** (#1) — unblocks session metrics & funnels.
3. **Pair start/end** (#2) — unblocks session duration & lifecycle.

(Reward *points balances* are intentionally tracked in the product backend DB, not in events — that
is by design, not a bug.)
