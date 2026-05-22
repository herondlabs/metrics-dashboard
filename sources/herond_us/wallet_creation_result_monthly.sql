-- Source: Wallet — Creation success vs failure (monthly event counts, organic)
-- Purpose: Internal Wallet dashboard "Wallet Creation: Success vs Failure" chart.
-- Origin:  Replaces wallet_creation_result_weekly.sql — now MONTHLY + organic-only.
--
-- Notes:
--   * Organic filter: drop events tagged `script` (bot/automation).
--   * Counts EVENTS (not distinct users) — same user can retry; we want raw failure volume.
--
-- Output schema: month_start, success_events, fail_events

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
  COUNTIF(event_name = 'view_onboarding_wallet_created_success_screen') AS success_events,
  COUNTIF(event_name = 'view_onboarding_wallet_created_fail_screen')    AS fail_events
FROM `herond-browser-prod.analytics.events`
WHERE event_timestamp >= '2025-11-01'
  AND event_name IN (
    'view_onboarding_wallet_created_success_screen',
    'view_onboarding_wallet_created_fail_screen'
  )
  AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
GROUP BY 1
ORDER BY 1
