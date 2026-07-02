-- Source: Herond Point earners + events by platform (last 30 days).
-- Page: Herond Point (Acquisition by platform). Platform normalised from the
-- telemetry build-id field; earners are a floor (user_id missing on many events).
SELECT
  CASE
    WHEN LOWER(platform) LIKE 'android%' THEN 'Android'
    WHEN LOWER(platform) LIKE 'ios%' OR platform = 'iOS' THEN 'iOS'
    WHEN LOWER(platform) LIKE 'win%' THEN 'Windows'
    WHEN LOWER(platform) LIKE 'osx%' OR LOWER(platform) LIKE 'mac%' THEN 'macOS'
    ELSE 'Other'
  END AS platform,
  COUNT(DISTINCT IF(user_id NOT IN ('', '0'), user_id, NULL)) AS earners,
  COUNT(*) AS hp_events
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'hp_session_id')
GROUP BY 1
ORDER BY hp_events DESC
