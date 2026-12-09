-- Source: QWA verified/funded per ISO week (quest completions, status=success, by user_id).
-- verified = wallet ∪ deposit ∪ swap; funded = deposit ∪ swap. Excludes in-progress week.
-- Window: 180d. Page: /north-star.
WITH q AS (
  SELECT user_id,
         (SELECT value FROM UNNEST(parameters) WHERE key='task_id') AS task_id,
         DATE_TRUNC(DATE(event_timestamp), ISOWEEK) AS week
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name IN ('complete_quest','claim_quest')
    AND (SELECT value FROM UNNEST(parameters) WHERE key='status')='success'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
    AND user_id IS NOT NULL AND user_id NOT IN ('','0')
)
SELECT week,
  COUNT(DISTINCT IF(task_id IN ('task_create_keyless_wallet','task_first_deposit','task_first_swap','task_daily_send_swap','task_onboarding_swap'), user_id, NULL)) AS verified,
  COUNT(DISTINCT IF(task_id IN ('task_first_deposit','task_first_swap','task_daily_send_swap','task_onboarding_swap'), user_id, NULL)) AS funded,
  COUNT(DISTINCT IF(task_id='task_create_keyless_wallet', user_id, NULL)) AS wallet_created
FROM q
WHERE week < DATE_TRUNC(CURRENT_DATE(), ISOWEEK)
GROUP BY week
ORDER BY week
