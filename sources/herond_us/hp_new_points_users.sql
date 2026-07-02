-- New Points Users = distinct accounts whose FIRST HP earn event falls in the last 7 days.
-- Earn = successful complete_daily_checkin / complete_browse_cycle / claim_quest / claim_lottery_ticket.
-- Floor: user_id is missing on many HP events, so this undercounts.
WITH earns AS (
  SELECT user_id, MIN(DATE(event_timestamp)) AS first_earn
  FROM `herond-browser-prod.analytics.events`
  WHERE EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'hp_session_id')
    AND event_name IN ('complete_daily_checkin','complete_browse_cycle','claim_quest','claim_lottery_ticket')
    AND (SELECT value FROM UNNEST(parameters) WHERE key = 'status') = 'success'
    AND user_id IS NOT NULL AND user_id NOT IN ('', '0')
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
  GROUP BY user_id
)
SELECT
  COUNTIF(first_earn >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)) AS new_points_users_7d,
  COUNTIF(first_earn >= DATE_SUB(CURRENT_DATE(), INTERVAL 14 DAY) AND first_earn < DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)) AS prev_7d
FROM earns
