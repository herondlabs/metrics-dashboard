-- Source: Herond Point — new-tab banner funnel (load → click / dismiss), last 60 days.
-- Page: pages/herond-point.md.
-- NOTE: the *_new_tab_banner events are a SEPARATE surface (the promo banner on the browser
--   new-tab page) and do NOT carry hp_session_id, so they are not part of the 19 HP events;
--   counted directly by event_name here. Counts ALL new-tab banners — no banner_id param is
--   available to isolate the "Herond Point" promo specifically. Shipped 2026-06-22 (staged
--   rollout), so volumes are small and mostly anonymous (user_id sparse).
-- Output: impressions, clicks, dismisses, ctr, dismiss_rate
WITH b AS (
  SELECT event_name
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
    AND event_name IN ('load_new_tab_banner','click_new_tab_banner','dismiss_new_tab_banner')
)
SELECT
  COUNTIF(event_name = 'load_new_tab_banner')    AS impressions,
  COUNTIF(event_name = 'click_new_tab_banner')   AS clicks,
  COUNTIF(event_name = 'dismiss_new_tab_banner') AS dismisses,
  ROUND(SAFE_DIVIDE(COUNTIF(event_name = 'click_new_tab_banner'),
                    COUNTIF(event_name = 'load_new_tab_banner')) * 100, 1) AS ctr,
  ROUND(SAFE_DIVIDE(COUNTIF(event_name = 'dismiss_new_tab_banner'),
                    COUNTIF(event_name = 'load_new_tab_banner')) * 100, 1) AS dismiss_rate
FROM b
