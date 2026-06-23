-- Source: Herond Point — quest metrics by A/B group (last 60 days). Page: pages/herond-point.md
-- The `group` param (A1/A2/B1/B2) marks an active quest A/B experiment.
-- Output (long): ab_group, metric, events
WITH q AS (
  SELECT event_name,
    (SELECT value FROM UNNEST(parameters) WHERE key = 'group')  AS ab_group,
    (SELECT value FROM UNNEST(parameters) WHERE key = 'status') AS status
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
    AND event_name IN ('click_quest_card','complete_quest','claim_quest')
),
agg AS (
  SELECT ab_group,
    COUNTIF(event_name = 'click_quest_card')                          AS card_clicks,
    COUNTIF(event_name = 'complete_quest')                           AS completed,
    COUNTIF(event_name = 'claim_quest' AND status = 'success')       AS claimed
  FROM q WHERE ab_group IS NOT NULL GROUP BY ab_group
)
SELECT ab_group, '1. Card clicks' AS metric, card_clicks AS events FROM agg
UNION ALL SELECT ab_group, '2. Completed', completed FROM agg
UNION ALL SELECT ab_group, '3. Claimed', claimed FROM agg
ORDER BY ab_group, metric
