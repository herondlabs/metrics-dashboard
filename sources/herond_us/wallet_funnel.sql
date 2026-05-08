-- Wallet onboarding funnel 30 ngày, chỉ đếm engaged users (có user_engagement event)
-- Filter `script` đã bỏ. Thay vào đó intersect với real_users để loại bỏ campaign-only devices.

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
)
SELECT
  CASE event_name
    WHEN 'click_onboarding_setup_wallet_create_wallet_button' THEN '1. Start setup'
    WHEN 'click_onboarding_create_password_confirm_button' THEN '2. Confirm password'
    WHEN 'view_onboarding_wallet_created_success_screen' THEN '3. Wallet created'
  END AS step,
  unique_devices
FROM steps
ORDER BY step
