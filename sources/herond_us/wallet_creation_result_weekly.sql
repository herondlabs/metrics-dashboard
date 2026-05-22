-- Source: Wallet — Creation success vs failure (weekly event counts)
-- Purpose: Internal Web3 dashboard "Wallet Creation: Success vs Failure" chart.
-- Origin:  index(3).html query #13.
--
-- Notes:
--   * Counts EVENTS (not distinct users) — same user can retry; we want raw failure volume.
--   * High fail_events suggests systemic creation issues (low-end devices, key-gen errors,
--     iOS/Android edge cases, extension conflicts).
--
-- Output schema: week_start, success_events, fail_events

SELECT
  DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
  COUNTIF(event_name = 'view_onboarding_wallet_created_success_screen') AS success_events,
  COUNTIF(event_name = 'view_onboarding_wallet_created_fail_screen')    AS fail_events
FROM `herond-browser-prod.analytics.events`
WHERE event_timestamp >= '2025-11-01'
  AND event_name IN (
    'view_onboarding_wallet_created_success_screen',
    'view_onboarding_wallet_created_fail_screen'
  )
GROUP BY 1
ORDER BY 1
