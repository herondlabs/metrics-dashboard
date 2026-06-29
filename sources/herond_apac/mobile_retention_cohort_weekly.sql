-- Source: Cohort week (Mobile) (Eden's Browser Dashboard 2.0)
-- Page: 3 — Retention
--
-- ===== COHORT FIX v1 — merged 2026-05-14 =====
-- Backup of old version at: _backup/cohort_fix_v1_pre_merge_<timestamp>/mobile_retention_cohort_weekly.sql.bak
-- Audit pack: docs/analysis/cohort_fix_v1/
--
-- OLD BUG:
--   cohort_date used the `first_open` event_date, but the W0 numerator used
--   the `user_engagement` event_date. These two events are not consistent:
--   first_open fires as soon as the app opens, user_engagement only fires when the user
--   is in foreground >= 10s. ~5% of Android users open the app then exit immediately -> no
--   user_engagement in that week -> W0 ~ 95% instead of 100%.
--
-- FIX:
--   1. cohort_date = MIN(user_engagement active_date) for users that have
--      a first_open within the 60-day window (still keeps the "new user" semantic).
--   2. Automatically excludes install-only users (never engage).
--   3. W0 = 100% by construction (cohort_date == first active_date).
--   4. Add a maturity guard for W0: cohort_week younger than 7 days -> NULL.
--
-- Measured IMPACT (audit on 2026-05-14):
--   - Android: cohort_size drops 4-6% (excludes install-only), W0 from ~95% -> 100%.
--   - iOS: no change (iOS user_engagement almost always fires together with first_open).
-- ===============================================
--
-- Notes (kept from old version):
--   * Weekly cohort retention (week_0 → week_5) with conditional NULL when the cohort is not old enough to observe.
--   * Cohort identification: `first_open` event (Mobile/Firebase pattern) — still used to identify the "new user".
--   * ISOWEEK boundaries for cohort_week + observation windows.
--   * Pair with `Cohort_windows` for Desktop (uses `is_new_user` instead of `first_open`).
--   * Does not use @DS_START_DATE/@DS_END_DATE — date logic is self-included in the query.

WITH latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
),

-- Users that have a first_open event in the most recent 60 days (identifies "new user")
first_open_users AS (
  SELECT
    device.operating_system AS platform,
    user_pseudo_id AS uid,
    MIN(PARSE_DATE('%Y%m%d', event_date)) AS first_open_date
  FROM `herond-browser-prod.analytics_511186310.events_*`, latest
  WHERE event_name = 'first_open'
    AND _TABLE_SUFFIX BETWEEN
        FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', latest.last_date), INTERVAL 59 DAY))
        AND latest.last_date
    AND device.operating_system IN ('Android', 'iOS')
  GROUP BY platform, uid
),

-- Engagement activity of the users above.
-- Use an explicit CROSS JOIN so the precedence with INNER JOIN does not cause a parse error.
activity AS (
  SELECT DISTINCT
    e.device.operating_system AS platform,
    e.user_pseudo_id AS uid,
    PARSE_DATE('%Y%m%d', e.event_date) AS active_date
  FROM `herond-browser-prod.analytics_511186310.events_*` e
  CROSS JOIN latest
  INNER JOIN first_open_users f
    ON f.uid = e.user_pseudo_id
   AND f.platform = e.device.operating_system
  WHERE e.event_name = 'user_engagement'
    AND e._TABLE_SUFFIX BETWEEN
        FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', latest.last_date), INTERVAL 59 DAY))
        AND latest.last_date
    AND e.device.operating_system IN ('Android', 'iOS')
),

-- ⭐ cohort_date = MIN(active_date), does NOT use first_open_date.
-- Ensures W0 = 100% by construction (cohort_date == first active_date).
-- (activity is already filtered by first_open_users so no need to JOIN again.)
cohorts AS (
  SELECT
    platform,
    uid,
    MIN(active_date) AS cohort_date
  FROM activity
  GROUP BY platform, uid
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
    WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, DAY) >= 6
    THEN ROUND(SAFE_DIVIDE(w.week_0, w.cohort_size), 3)
  END AS week_0_rate,

  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 2
       THEN ROUND(SAFE_DIVIDE(w.week_1, w.cohort_size), 3) END AS week_1_rate,
  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 3
       THEN ROUND(SAFE_DIVIDE(w.week_2, w.cohort_size), 3) END AS week_2_rate,
  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 4
       THEN ROUND(SAFE_DIVIDE(w.week_3, w.cohort_size), 3) END AS week_3_rate,
  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 5
       THEN ROUND(SAFE_DIVIDE(w.week_4, w.cohort_size), 3) END AS week_4_rate,
  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 6
       THEN ROUND(SAFE_DIVIDE(w.week_5, w.cohort_size), 3) END AS week_5_rate

FROM weekly w
CROSS JOIN latest l
ORDER BY w.platform, w.cohort_week DESC
