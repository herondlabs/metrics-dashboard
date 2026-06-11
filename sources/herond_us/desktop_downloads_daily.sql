-- Source: 6B — Downloads by Date (Eden's Browser Dashboard 2.0)
-- Page: 0 — Homepage
-- Notes:
--   * Time series daily click_download events.
--   * Original event_timestamp BETWEEN TIMESTAMP(...) was replaced with DATE(event_timestamp) BETWEEN
--     DATE_SUB(CURRENT_DATE(), INTERVAL 200 DAY) AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY).

SELECT
  DATE(event_timestamp) AS date,
  COUNT(DISTINCT event_id) AS downloads
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'click_download'
  AND DATE(event_timestamp) BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 200 DAY)
    AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
GROUP BY 1
ORDER BY 1
