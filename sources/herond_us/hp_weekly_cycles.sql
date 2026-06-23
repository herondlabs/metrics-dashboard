-- Source: Herond Point — weekly browse-cycle progress distribution (last 60 days).
-- Page: pages/herond-point.md. weekly_cycles_done = cumulative cycles in the week at event time.
-- Output: weekly_cycles_done, observations
SELECT
  SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'weekly_cycles_done') AS INT64) AS weekly_cycles_done,
  COUNT(*) AS observations
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'complete_browse_cycle'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY weekly_cycles_done
HAVING weekly_cycles_done IS NOT NULL
ORDER BY weekly_cycles_done
