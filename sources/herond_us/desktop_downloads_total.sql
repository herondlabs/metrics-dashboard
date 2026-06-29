-- Source: 6A — Scorecard Total Downloads (Eden's Browser Dashboard 2.0)
-- Page: 0 — Homepage
-- Notes:
--   * Single-row scorecard: total click_download events over 30 days.
--   * Eden's PDF reference: 1,552 downloads.
--   * Original event_timestamp BETWEEN TIMESTAMP(...) was replaced with DATE(event_timestamp) BETWEEN
--     DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY) AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY).

SELECT
  COUNT(DISTINCT event_id) AS total_downloads
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'click_download'
  AND DATE(event_timestamp) BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
