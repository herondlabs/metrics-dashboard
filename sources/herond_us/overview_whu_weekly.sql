-- Desktop Weekly Habitual Users (>=3 active days in the ISO week), as a weekly
-- SERIES for the last 14 complete weeks. Powers the habitual-users sparkline at
-- WEEK grain. Identity + platform mirror desktop_scorecards_wow.sql; the current
-- partial week is excluded.
WITH days AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
    DATE(event_timestamp) AS d,
    CASE
      WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
      WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
    END AS active_id
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 14 WEEK)
    AND DATE(event_timestamp) <  DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY))
    AND platform IN ('winx64-bc', 'winia32-bc', 'Windows', 'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
),
per_user AS (
  SELECT week_start, active_id, COUNT(DISTINCT d) AS active_days
  FROM days
  WHERE active_id IS NOT NULL
  GROUP BY week_start, active_id
)
SELECT week_start, COUNT(*) AS whu
FROM per_user
WHERE active_days >= 3
GROUP BY week_start
ORDER BY week_start
