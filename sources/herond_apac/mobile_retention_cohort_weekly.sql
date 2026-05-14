-- Source: Cohort week (Mobile) (Eden's Browser Dashboard 2.0)
-- Page: 3 — Retention
--
-- ===== COHORT FIX v1 — merged 2026-05-14 =====
-- Backup version cũ tại: _backup/cohort_fix_v1_pre_merge_<timestamp>/mobile_retention_cohort_weekly.sql.bak
-- Audit pack: docs/analysis/cohort_fix_v1/
--
-- BUG CŨ:
--   cohort_date dùng `first_open` event_date, nhưng numerator W0 dùng
--   `user_engagement` event_date. Hai event này không đồng nhất:
--   first_open fire ngay khi app mở, user_engagement chỉ fire khi user
--   foreground >= 10s. ~5% Android user mở app rồi thoát ngay -> không
--   có user_engagement trong tuần đó -> W0 ~ 95% thay vì 100%.
--
-- FIX:
--   1. cohort_date = MIN(user_engagement active_date) cho user có
--      first_open trong window 60 ngày (vẫn giữ semantic "new user").
--   2. Tự động loại install-only users (không bao giờ engage).
--   3. W0 = 100% by construction (cohort_date == first active_date).
--   4. Thêm maturity guard cho W0: cohort_week < 7 ngày tuổi -> NULL.
--
-- IMPACT đo được (audit ngày 2026-05-14):
--   - Android: cohort_size giảm 4-6% (loại install-only), W0 từ ~95% -> 100%.
--   - iOS: không thay đổi (iOS user_engagement gần như luôn fire cùng first_open).
-- ===============================================
--
-- Notes (giữ từ version cũ):
--   * Weekly cohort retention (week_0 → week_5) với conditional NULL khi cohort chưa đủ tuổi quan sát.
--   * Cohort identification: `first_open` event (Mobile/Firebase pattern) — vẫn dùng để xác định "new user".
--   * ISOWEEK boundaries cho cohort_week + observation windows.
--   * Pair với `Cohort_windows` cho Desktop (dùng `is_new_user` thay vì `first_open`).
--   * Không dùng @DS_START_DATE/@DS_END_DATE — date logic tự include trong query.

WITH latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
),

-- Users có first_open event trong 60 ngày gần nhất (xác định "new user")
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

-- Engagement activity của những user trên.
-- Dùng CROSS JOIN explicit để precedence với INNER JOIN không lỗi parse.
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

-- ⭐ cohort_date = MIN(active_date), KHÔNG dùng first_open_date.
-- Đảm bảo W0 = 100% by construction (cohort_date == first active_date).
-- (activity đã filter sẵn theo first_open_users nên không cần JOIN lại.)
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

  -- Week 0 maturity guard: cohort_week phải >= 7 ngày tuổi mới show.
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
