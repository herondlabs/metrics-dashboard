-- Source: Cohort_windows (Desktop) (Eden's Browser Dashboard 2.0)
-- Page: 3 — Retention
--
-- ===== COHORT FIX v1 — merged 2026-05-14 =====
-- Old version backup at: _backup/cohort_fix_v1_pre_merge_<timestamp>/desktop_retention_cohort_weekly.sql.bak
-- Audit pack: docs/analysis/cohort_fix_v1/
--
-- OLD BUG:
--   cohort_date used `first_seen_date` (static user property, can be
--   back-dated far) while activity used DATE(event_timestamp) (real event
--   time). The two time axes were not in sync:
--     - User with first_seen_date = Mar 30 but first event_timestamp
--       = Apr 20 -> assigned to cohort_week Mar 30 but days_since = 21
--       -> NOT in Week 0 (falls into Week 3).
--   Consequence: W0 jumps 0-100% between weeks. Mar 30-Apr 13 dropped 87% -> 62%.
--
-- FIX:
--   1. cohort_date = MIN(DATE(event_timestamp)) within the 60-day window.
--   2. HAVING MIN(active_date) = MIN(first_seen_date)
--      -> keep only users whose first activity matches the first_seen_date claim
--      -> exclude users with SDK inconsistency / device_id reuse / back-dated.
--   3. W0 = 100% by construction.
--   4. Maturity guard for W0: cohort_week younger than 7 days -> NULL.
--
-- Measured IMPACT (audit on 2026-05-14):
--   - W0 jumping 0-100% -> stable 100% on matured cohorts.
--   - cohort_size DROPPED significantly in some weeks (noise removed).
--
-- ⚠️ DATA QUALITY WARNINGS after the fix (exposed by the audit, NOT created by the fix):
--   (1) Cohort week 2026-04-06 abnormally large (Windows: 16,678 users;
--       macOS: 2,418) but W1 only 0.1-0.3%. Likely: install farm /
--       bot traffic / bundled installer / regression release Apr 06.
--       → Need to investigate acquisition source + review build release notes.
--   (2) Audit found ~37% of users in cohort Apr 06 excluded due to
--       MIN(active_date) ≠ MIN(first_seen_date) — SDK reporting
--       inconsistency at large scale. Need to audit SDK lifecycle + device_id
--       stability for the Windows/macOS build.
--   (3) Cohort week 2026-03-23 abnormally high retention (W1 = 61.5%
--       Windows, 47.9% macOS) — survivorship bias from the 60-day window, not
--       real retention. Should not be used for benchmarking.
--
-- Notes (kept from the old version):
--   * Weekly cohort retention (week_0 → week_5) with conditional NULL when the cohort is not old enough.
--   * Pair with Cohort week (mobile_retention_cohort_weekly).
--   * Cohort: still uses `is_new_user` + `first_seen_date` to cross-check, NOT used as cohort_date.
--   * `winia32-bc` ADDED to the platform filter + Windows CASE branch.
--   * Observation date ALIGNED to DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY) — was INTERVAL 1 DAY,
--     standardize cohort age threshold = 2 days per convention with daily cohort queries.
-- ===============================================

WITH events_in_window AS (
  -- Pre-extract & normalize columns (avoid repeated UNNEST)
  SELECT
    CASE
      WHEN platform IN ('winx64-bc', 'winia32-bc') THEN 'Windows'
      WHEN platform IN ('osxarm64-bc', 'osx-bc')  THEN 'macOS'
    END AS platform,
    (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') AS uid,
    PARSE_DATE('%Y-%m-%d',
      (SELECT value FROM UNNEST(parameters) WHERE key = 'first_seen_date')
    ) AS first_seen_date,
    (SELECT value FROM UNNEST(parameters) WHERE key = 'is_new_user') AS is_new_user_flag,
    DATE(event_timestamp) AS active_date
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'user_engagement'
    AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
    AND DATE(event_timestamp) BETWEEN
        DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
        AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
),

activity AS (
  SELECT DISTINCT platform, uid, active_date
  FROM events_in_window
  WHERE uid IS NOT NULL
),

-- ⭐ cohort_date = MIN(active_date) instead of first_seen_date.
-- HAVING:
--   (a) first_seen_date >= window_start -> exclude far back-dated users.
--   (b) MIN(active_date) = MIN(first_seen_date) -> the user's first event
--       matches the first_seen_date claim, ensuring the user is truly new.
cohorts AS (
  SELECT
    platform,
    uid,
    MIN(active_date) AS cohort_date
  FROM events_in_window
  WHERE uid IS NOT NULL
  GROUP BY platform, uid
  HAVING MIN(first_seen_date) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
     AND MIN(active_date)     = MIN(first_seen_date)
),

daily AS (
  SELECT
    c.platform,
    c.cohort_date,
    DATE_TRUNC(c.cohort_date, ISOWEEK) AS cohort_week,
    c.uid,
    DATE_DIFF(a.active_date, c.cohort_date, DAY) AS days_since
  FROM cohorts c
  LEFT JOIN activity a
    ON c.uid = a.uid AND c.platform = a.platform
),

weekly AS (
  SELECT
    platform,
    cohort_week,
    COUNT(DISTINCT uid) AS cohort_size,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 0  AND 6  THEN uid END) AS week_0,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 7  AND 13 THEN uid END) AS week_1,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 14 AND 20 THEN uid END) AS week_2,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 21 AND 27 THEN uid END) AS week_3,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 28 AND 34 THEN uid END) AS week_4,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 35 AND 41 THEN uid END) AS week_5
  FROM daily
  GROUP BY platform, cohort_week
)

SELECT
  w.platform,
  w.cohort_week,
  w.cohort_size,

  -- Week 0 maturity guard: cohort_week must be >= 7 days old to show.
  CASE
    WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, DAY) >= 6
    THEN ROUND(SAFE_DIVIDE(w.week_0, w.cohort_size), 3)
  END AS week_0_rate,

  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 2
       THEN ROUND(SAFE_DIVIDE(w.week_1, w.cohort_size), 3) END AS week_1_rate,
  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 3
       THEN ROUND(SAFE_DIVIDE(w.week_2, w.cohort_size), 3) END AS week_2_rate,
  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 4
       THEN ROUND(SAFE_DIVIDE(w.week_3, w.cohort_size), 3) END AS week_3_rate,
  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 5
       THEN ROUND(SAFE_DIVIDE(w.week_4, w.cohort_size), 3) END AS week_4_rate,
  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 6
       THEN ROUND(SAFE_DIVIDE(w.week_5, w.cohort_size), 3) END AS week_5_rate

FROM weekly w
ORDER BY w.platform, w.cohort_week DESC
