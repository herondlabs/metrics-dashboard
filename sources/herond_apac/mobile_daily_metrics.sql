-- Source: DS-C1 — Mobile Daily Metrics (Eden's Browser Dashboard 2.0)
-- Page: 1 — Overview
-- Notes:
--   * Time series daily với pivot Android/iOS thành column riêng (DAU + Sessions + New Users).
--   * Sessions count via CONCAT(user_id, ga_session_id) — mobile-only pattern (Desktop session_id NULL).
--   * New users dùng `first_open` event (Firebase auto) — Desktop dùng `is_new_user` flag thay thế.
--   * @DS_START_DATE / @DS_END_DATE đã thay bằng last 30 days từ CURRENT_DATE.

SELECT
  PARSE_DATE('%Y%m%d', event_date) AS date,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'Android' THEN user_pseudo_id END) AS dau_android,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'iOS' THEN user_pseudo_id END) AS dau_ios,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'Android' THEN
    CONCAT(user_pseudo_id, CAST((SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'ga_session_id') AS STRING)) END) AS sessions_android,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'iOS' THEN
    CONCAT(user_pseudo_id, CAST((SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'ga_session_id') AS STRING)) END) AS sessions_ios,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'Android' AND event_name = 'first_open' THEN user_pseudo_id END) AS new_users_android,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'iOS' AND event_name = 'first_open' THEN user_pseudo_id END) AS new_users_ios
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE event_name IN ('user_engagement', 'first_open')
  AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 200 DAY))
    AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
GROUP BY 1
ORDER BY 1
