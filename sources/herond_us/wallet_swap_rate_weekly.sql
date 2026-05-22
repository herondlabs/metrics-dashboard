-- Source: Wallet — Swap success rate (weekly, RAW — no organic filter)
-- Purpose: Internal Web3 dashboard "Swap Success Rate / Week" chart.
-- Origin:  index(3).html query #6.
-- Differs from `wallet_swap_weekly` which filters organic-only via NOT EXISTS(script) —
-- the internal dashboard wants raw rates including bot/automation noise to detect
-- infrastructure-level issues (RPC, MEV, routing).
--
-- Notes:
--   * succ / fail / initiated = COUNTIF over view_swap_transaction_success/failure
--     and click_swap_confirm_button.
--   * success_rate = succ / (succ + fail), rounded 1dp, NULL when no attempts.
--   * Used to detect step-change degradation: e.g., 92% (Dec) → 51% (Mar 2026+).
--
-- Output schema: week_start, succ, fail, initiated, success_rate

SELECT
  DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
  COUNTIF(event_name = 'view_swap_transaction_success') AS succ,
  COUNTIF(event_name = 'view_swap_transaction_failure') AS fail,
  COUNTIF(event_name = 'click_swap_confirm_button')     AS initiated,
  ROUND(SAFE_DIVIDE(
    COUNTIF(event_name = 'view_swap_transaction_success'),
    NULLIF(
      COUNTIF(event_name = 'view_swap_transaction_success')
      + COUNTIF(event_name = 'view_swap_transaction_failure'),
      0)
  ) * 100, 1) AS success_rate
FROM `herond-browser-prod.analytics.events`
WHERE event_timestamp >= '2025-11-01'
  AND event_name IN (
    'view_swap_transaction_success',
    'view_swap_transaction_failure',
    'click_swap_confirm_button'
  )
GROUP BY 1
ORDER BY 1
