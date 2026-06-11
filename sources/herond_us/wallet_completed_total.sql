-- Total wallets successfully created in the last 30 days
-- Split "total" (includes campaign airdrop bots) vs "real users" (have a browser engagement event)
-- Note: the `script` param filter was removed because the audit showed every wallet event has a `script` param

WITH wallet_creators AS (
  SELECT DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') AS device_id
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'view_onboarding_wallet_created_success_screen'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND platform LIKE '%-bc'
),
real_users AS (
  SELECT DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') AS device_id
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'user_engagement'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
)
SELECT
  (SELECT COUNT(*) FROM wallet_creators) AS wallets_total,
  (SELECT COUNT(*) FROM wallet_creators WHERE device_id IN (SELECT device_id FROM real_users)) AS wallets_real_users
