-- Source: Wallet — Active users by platform (lifetime)
-- Purpose: Internal Web3 dashboard platform-distribution donut.
-- Origin:  index(3).html query #8.
--
-- Notes:
--   * Counts distinct user_ids per `platform` value since Nov 2025.
--   * `-bc` suffix = Herond Browser built-in wallet; bare names = browser extension installs.
--   * platform_label collapses near-duplicates (e.g., "ios" / "iOS" / "ios-bc") for cleaner UI.
--
-- Output schema: platform_raw, platform_label, surface, users

WITH raw AS (
  SELECT
    platform AS platform_raw,
    COUNT(DISTINCT user_id) AS users
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND user_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  GROUP BY 1
)
SELECT
  platform_raw,
  CASE platform_raw
    WHEN 'winx64-bc'    THEN 'Windows (Herond)'
    WHEN 'osxarm64-bc'  THEN 'macOS (Herond)'
    WHEN 'osx-bc'       THEN 'macOS (Herond)'
    WHEN 'android-bc'   THEN 'Android (Herond)'
    WHEN 'ios-bc'       THEN 'iOS (Herond)'
    WHEN 'ios'          THEN 'iOS (Herond)'
    WHEN 'Windows'      THEN 'Windows (Extension)'
    WHEN 'Mac OS X'     THEN 'macOS (Extension)'
    WHEN 'Android'      THEN 'Android (Extension)'
    WHEN 'iOS'          THEN 'iOS (Extension)'
    WHEN 'Linux'        THEN 'Linux'
    ELSE COALESCE(platform_raw, 'Other')
  END AS platform_label,
  CASE
    WHEN platform_raw LIKE '%-bc' OR platform_raw = 'ios' THEN 'Herond Browser'
    WHEN platform_raw IN ('Windows','Mac OS X','Android','iOS') THEN 'Extension'
    ELSE 'Other'
  END AS surface,
  users
FROM raw
ORDER BY users DESC
