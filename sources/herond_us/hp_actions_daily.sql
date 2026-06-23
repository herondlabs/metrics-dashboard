-- Source: Herond Point — daily earn actions by type (last 60 days). Page: pages/herond-point.md
-- Output (long): date, action, events
SELECT DATE(event_timestamp) AS date,
  CASE event_name
    WHEN 'complete_daily_checkin'  THEN 'Daily check-in'
    WHEN 'complete_browse_cycle'   THEN 'Browse cycle'
    WHEN 'claim_quest'             THEN 'Quest claim'
    WHEN 'claim_lottery_ticket'    THEN 'Lottery ticket'
  END AS action,
  COUNT(*) AS events
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
  AND event_name IN ('complete_daily_checkin','complete_browse_cycle','claim_quest','claim_lottery_ticket')
  AND (SELECT value FROM UNNEST(parameters) WHERE key = 'status') = 'success'
GROUP BY date, action
ORDER BY date, action
