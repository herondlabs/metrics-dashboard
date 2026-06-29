-- Source: Herond Point — headline KPIs (single row, last 30 days)
-- Page: pages/herond-point.md. HP marker = the `hp_session_id` parameter on every HP event.
-- NOTE: `hp_session_id` is currently a single constant value across all users (instrumentation
--   bug), so it cannot count sessions. We count earners via `user_id` and sessions via the
--   `start_hp_session` event instead.
-- Output: active_earners, session_starts, median_session_sec, daily_checkins, browse_cycles,
--   quest_claims, quest_claim_rate, lottery_tickets, referral_ok, referral_attempts, earn_actions
WITH hp AS (
  SELECT event_name, user_id,
    (SELECT value FROM UNNEST(parameters) WHERE key = 'status') AS status,
    SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'hp_session_duration_sec') AS INT64) AS dur
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'hp_session_id')
)
SELECT
  COUNT(DISTINCT user_id)                                                              AS active_earners,
  COUNTIF(event_name = 'start_hp_session')                                             AS session_starts,
  CAST(APPROX_QUANTILES(IF(event_name = 'end_hp_session', dur, NULL), 100 IGNORE NULLS)[OFFSET(50)] AS INT64) AS median_session_sec,
  COUNTIF(event_name = 'complete_daily_checkin' AND status = 'success')                AS daily_checkins,
  COUNTIF(event_name = 'complete_browse_cycle'  AND status = 'success')                AS browse_cycles,
  COUNTIF(event_name = 'claim_quest'            AND status = 'success')                AS quest_claims,
  ROUND(SAFE_DIVIDE(COUNTIF(event_name = 'claim_quest' AND status = 'success'),
                    COUNTIF(event_name = 'claim_quest')) * 100, 1)                     AS quest_claim_rate,
  COUNTIF(event_name = 'claim_lottery_ticket'   AND status = 'success')                AS lottery_tickets,
  COUNTIF(event_name = 'claim_ref_code'         AND status = 'success')                AS referral_ok,
  COUNTIF(event_name = 'claim_ref_code')                                               AS referral_attempts,
  COUNTIF(event_name IN ('complete_daily_checkin','complete_browse_cycle','claim_quest','claim_lottery_ticket')
          AND status = 'success')                                                      AS earn_actions
FROM hp
