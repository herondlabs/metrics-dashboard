-- Source: Herond Point — referral funnel & claim health (last 60 days). Page: pages/herond-point.md
-- Output: step_order, step, events
WITH r AS (
  SELECT event_name, (SELECT value FROM UNNEST(parameters) WHERE key = 'status') AS status
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
    AND event_name IN ('skip_ref_code','claim_ref_code','share_referral_code')
)
SELECT 1 AS step_order, '1. Skipped'        AS step, COUNTIF(event_name = 'skip_ref_code') AS events FROM r
UNION ALL
SELECT 2, '2. Claim attempts',  COUNTIF(event_name = 'claim_ref_code') FROM r
UNION ALL
SELECT 3, '3. Claim success',   COUNTIF(event_name = 'claim_ref_code' AND status = 'success') FROM r
UNION ALL
SELECT 4, '4. Shares',          COUNTIF(event_name = 'share_referral_code') FROM r
ORDER BY step_order
