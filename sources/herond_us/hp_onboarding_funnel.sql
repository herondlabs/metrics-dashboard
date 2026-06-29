-- Source: Herond Point — in-HP onboarding/tutorial funnel (last 60 days). Page: pages/herond-point.md
-- Output: step_order, step, events
WITH o AS (
  SELECT event_name FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
    AND event_name IN ('view_onboarding_step','interact_onboarding_step','skip_onboarding_step')
    AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'hp_session_id')
)
SELECT 1 AS step_order, '1. Step viewed'    AS step, COUNTIF(event_name = 'view_onboarding_step') AS events FROM o
UNION ALL
SELECT 2, '2. Interacted',  COUNTIF(event_name = 'interact_onboarding_step') FROM o
UNION ALL
SELECT 3, '3. Skipped',     COUNTIF(event_name = 'skip_onboarding_step') FROM o
ORDER BY step_order
