-- Source: Wallet — Signing events / week (RAW — no organic filter, with cumulative)
-- Purpose: Internal Web3 dashboard "Signing Events / Week" chart.
-- Origin:  index(3).html query #2.
-- Differs from `wallet_signing_weekly`:
--   * RAW: includes bot/automation events (no NOT EXISTS script filter).
--   * Event set matches HTML exactly: click_swap_confirm + click_send_confirm + click_approve_confirm.
--     (VC version also counts view_approve_review_screen / status_approve_tnx.)
--
-- Output schema: week_start, signing_weekly, signing_cumul

WITH w AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
    COUNT(*) AS signing_weekly
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name IN (
      'click_swap_confirm_button',
      'click_send_confirm_button',
      'click_approve_confirm_button'
    )
  GROUP BY 1
)
SELECT
  week_start,
  signing_weekly,
  SUM(signing_weekly) OVER (ORDER BY week_start) AS signing_cumul
FROM w
ORDER BY week_start
