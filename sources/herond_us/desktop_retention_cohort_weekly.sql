-- Source: Cohort_windows (Desktop) (Eden's Browser Dashboard 2.0)
-- Page: 3 — Retention
--
-- ===== COHORT FIX v1 — merged 2026-05-14 =====
-- Backup version cũ tại: _backup/cohort_fix_v1_pre_merge_<timestamp>/desktop_retention_cohort_weekly.sql.bak
-- Audit pack: docs/analysis/cohort_fix_v1/
--
-- BUG CŨ:
--   cohort_date dùng `first_seen_date` (user property tĩnh, có thể bị
--   back-date xa) trong khi activity dùng DATE(event_timestamp) (event
--   time thực). Hai trục thời gian không đồng bộ:
--     - User có first_seen_date = Mar 30 nhưng first event_timestamp
--       = Apr 20 -> gán vào cohort_week Mar 30 nhưng days_since = 21
--       -> KHÔNG vào Week 0 (rơi vào Week 3).
--   Hệ quả: W0 nhảy 0-100% giữa các tuần. Mar 30-Apr 13 tụt 87% -> 62%.
--
-- FIX:
--   1. cohort_date = MIN(DATE(event_timestamp)) trong window 60 ngày.
--   2. HAVING MIN(active_date) = MIN(first_seen_date)
--      -> chỉ giữ user có first activity khớp first_seen_date claim
--      -> loại user có SDK inconsistency / device_id reuse / back-dated.
--   3. W0 = 100% by construction.
--   4. Maturity guard cho W0: cohort_week < 7 ngày tuổi -> NULL.
--
-- IMPACT đo được (audit ngày 2026-05-14):
--   - W0 từ 0-100% nhảy -> 100% ổn định trên cohort đã chín.
--   - cohort_size GIẢM đáng kể ở vài tuần (loại noise).
--
-- ⚠️ DATA QUALITY WARNINGS sau khi fix (phơi ra bởi audit, KHÔNG do fix tạo):
--   (1) Cohort tuần 2026-04-06 cực lớn bất thường (Windows: 16,678 user;
--       macOS: 2,418) nhưng W1 chỉ 0.1-0.3%. Khả năng cao: install farm /
--       bot traffic / bundled installer / regression release Apr 06.
--       → Cần điều tra source acquisition + review build release notes.
--   (2) Audit thấy ~37% user trong cohort Apr 06 bị loại do
--       MIN(active_date) ≠ MIN(first_seen_date) — SDK reporting
--       inconsistency ở quy mô lớn. Cần audit SDK lifecycle + device_id
--       stability cho Windows/macOS build.
--   (3) Cohort tuần 2026-03-23 retention cao bất thường (W1 = 61.5%
--       Windows, 47.9% macOS) — survivorship bias từ window 60-day, không
--       phải retention thật. Không nên dùng để benchmark.
--
-- Notes (giữ từ version cũ):
--   * Weekly cohort retention (week_0 → week_5) với conditional NULL khi cohort chưa đủ tuổi.
--   * Pair với Cohort week (mobile_retention_cohort_weekly).
--   * Cohort: vẫn dùng `is_new_user` + `first_seen_date` để cross-check, KHÔNG dùng làm cohort_date.
--   * `winia32-bc` ĐÃ THÊM vào platform filter + Windows CASE branch.
--   * Observation date ALIGNED to DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY) — was INTERVAL 1 DAY,
--     standardize cohort age threshold = 2 days theo convention với daily cohort queries.
-- ===============================================

WITH events_in_window AS (
  -- Pre-extract & normalize columns (tránh UNNEST lặp lại)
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

-- ⭐ cohort_date = MIN(active_date) thay vì first_seen_date.
-- HAVING:
--   (a) first_seen_date >= window_start -> loại user back-dated xa.
--   (b) MIN(active_date) = MIN(first_seen_date) -> first event của user
--       khớp với first_seen_date claim, đảm bảo user thực sự mới.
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

  -- Week 0 maturity guard: cohort_week phải >= 7 ngày tuổi mới show.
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
