-- Desktop MAU 6 months — all platforms, breakdown Windows/macOS/Other
--
-- ===== MODIFIED 2026-05-21: include 'Other' bucket =====
-- Previously filtered platform IN (Win/Mac) → chart total did NOT match scorecard
-- (scorecard `mau` counts all active_id regardless of platform). Now add the 'Other'
-- bucket for every other platform → chart total = scorecard total.
-- =======================================================
--
-- Identity rule (COALESCE user_id, device_id-from-engagement) unchanged.

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
  CASE
    WHEN platform IN ('winx64-bc', 'winia32-bc', 'Windows')          THEN 'Windows'
    WHEN platform IN ('osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')  THEN 'macOS'
    ELSE 'Other'
  END AS platform,
  COUNT(DISTINCT
    CASE
      WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
      WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
    END
  ) AS mau
FROM `herond-browser-prod.analytics.events`
WHERE ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
  AND DATE(event_timestamp) < CURRENT_DATE()
GROUP BY 1, 2
HAVING mau >= 10
  AND month < DATE_TRUNC(CURRENT_DATE(), MONTH)
ORDER BY 1, 2
