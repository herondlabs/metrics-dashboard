-- Desktop Monthly Habitual Users (>=10 active days in the calendar month),
-- as a monthly SERIES for the last 12 complete months. Includes the April-2026
-- desktop bot-spike month on purpose — the dashboard's "Clean bot spike" toggle
-- decides whether to drop it; this source stays raw.
-- Identity + platform mirror desktop_scorecards_wow.sql.
WITH days AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
    DATE(event_timestamp) AS d,
    CASE
      WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
      WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
    END AS active_id
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 12 MONTH)
    AND DATE(event_timestamp) <  DATE_TRUNC(CURRENT_DATE(), MONTH)
    AND platform IN ('winx64-bc', 'winia32-bc', 'Windows', 'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
),
per_user AS (
  SELECT month, active_id, COUNT(DISTINCT d) AS active_days
  FROM days
  WHERE active_id IS NOT NULL
  GROUP BY month, active_id
)
SELECT month, COUNT(*) AS mhu
FROM per_user
WHERE active_days >= 10
GROUP BY month
ORDER BY month
