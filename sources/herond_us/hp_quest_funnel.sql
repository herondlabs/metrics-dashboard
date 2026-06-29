-- Source: Herond Point — quest funnel (last 60 days). Page: pages/herond-point.md
-- Output: step_order, step, events
WITH q AS (
  SELECT event_name, (SELECT value FROM UNNEST(parameters) WHERE key = 'status') AS status
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
    AND event_name IN ('click_quest_card','complete_quest','claim_quest')
)
SELECT 1 AS step_order, '1. Card clicks'       AS step, COUNTIF(event_name = 'click_quest_card') AS events FROM q
UNION ALL
SELECT 2, '2. Completed',          COUNTIF(event_name = 'complete_quest') FROM q
UNION ALL
SELECT 3, '3. Claimed (success)',  COUNTIF(event_name = 'claim_quest' AND status = 'success') FROM q
UNION ALL
SELECT 4, '4. Claim failed',       COUNTIF(event_name = 'claim_quest' AND status = 'fail') FROM q
ORDER BY step_order
