-- Wallet onboarding funnel 30 days, engaged users only (with at least 1 user_engagement event).
-- Always emits 3 rows even when no devices match — prevents missing-parquet error in Evidence
-- (Evidence skips writing parquet for empty queries, which breaks downstream views).

WITH real_users AS (
  SELECT DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') AS device_id
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'user_engagement'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
),
funnel_devices AS (
  SELECT
    event_name,
    (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') AS device_id
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND platform LIKE '%-bc'
    AND event_name IN (
      'click_onboarding_setup_wallet_create_wallet_button',
      'click_onboarding_create_password_confirm_button',
      'view_onboarding_wallet_created_success_screen'
    )
),
steps AS (
  SELECT
    f.event_name,
    COUNT(DISTINCT f.device_id) AS unique_devices
  FROM funnel_devices f
  INNER JOIN real_users r ON f.device_id = r.device_id
  GROUP BY f.event_name
),
all_steps AS (
  SELECT 'click_onboarding_setup_wallet_create_wallet_button' AS event_name, '1. Start setup' AS step
  UNION ALL SELECT 'click_onboarding_create_password_confirm_button', '2. Confirm password'
  UNION ALL SELECT 'view_onboarding_wallet_created_success_screen', '3. Wallet created'
)
SELECT
  a.step,
  COALESCE(s.unique_devices, 0) AS unique_devices
FROM all_steps a
LEFT JOIN steps s ON a.event_name = s.event_name
ORDER BY a.step
