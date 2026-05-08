-- Source: DS9 — Device Language by Users (Eden's Browser Dashboard 2.0)
-- Page: 4 — Demographics
-- Notes:
--   * Top 10 languages by mobile MAU. CASE statement maps `device.language` codes (en%, vi%, ...) thành full names.
--   * Indonesian merged 'in%' + 'id%' (legacy iso code).
--   * @DS_START_DATE / @DS_END_DATE đã thay bằng last 30 days.

SELECT
  CASE
    WHEN device.language LIKE 'en%' THEN 'English'
    WHEN device.language LIKE 'in%' OR device.language LIKE 'id%' THEN 'Indonesian'
    WHEN device.language LIKE 'vi%' THEN 'Vietnamese'
    WHEN device.language LIKE 'ar%' THEN 'Arabic'
    WHEN device.language LIKE 'es%' THEN 'Spanish'
    WHEN device.language LIKE 'hi%' THEN 'Hindi'
    WHEN device.language LIKE 'ur%' THEN 'Urdu'
    WHEN device.language LIKE 'bn%' THEN 'Bengali'
    WHEN device.language LIKE 'fr%' THEN 'French'
    WHEN device.language LIKE 'pt%' THEN 'Portuguese'
    WHEN device.language LIKE 'tr%' THEN 'Turkish'
    WHEN device.language LIKE 'th%' THEN 'Thai'
    WHEN device.language LIKE 'ja%' THEN 'Japanese'
    WHEN device.language LIKE 'zh%' THEN 'Chinese'
    WHEN device.language LIKE 'ko%' THEN 'Korean'
    WHEN device.language LIKE 'de%' THEN 'German'
    WHEN device.language LIKE 'ru%' THEN 'Russian'
    WHEN device.language LIKE 'ms%' THEN 'Malay'
    ELSE device.language
  END AS language,
  COUNT(DISTINCT user_pseudo_id) AS users
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE event_name = 'user_engagement'
  AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
    AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
GROUP BY 1
ORDER BY 2 DESC
LIMIT 10
