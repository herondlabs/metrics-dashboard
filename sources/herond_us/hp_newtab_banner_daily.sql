-- Source: Herond Point — new-tab banner daily impressions / clicks / dismisses (last 60 days).
-- Page: pages/herond-point.md. Separate surface (no hp_session_id). Shows the rollout ramp.
-- Output (long): date, metric, events
SELECT DATE(event_timestamp) AS date,
  CASE event_name
    WHEN 'load_new_tab_banner'    THEN 'Impressions'
    WHEN 'click_new_tab_banner'   THEN 'Clicks'
    WHEN 'dismiss_new_tab_banner' THEN 'Dismisses'
  END AS metric,
  COUNT(*) AS events
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
  AND event_name IN ('load_new_tab_banner','click_new_tab_banner','dismiss_new_tab_banner')
GROUP BY date, metric
ORDER BY date, metric
