-- Source: Wallet — Swap success rate / month (organic)
-- Purpose: Internal Wallet dashboard "Swap success rate / month" chart.
-- Origin:  Replaces wallet_swap_rate_weekly.sql — now MONTHLY + organic-only.
--
-- Notes:
--   * Organic filter: drop events tagged `script` (bot/automation).
--   * succ / fail / initiated = COUNTIF over view_swap_transaction_success/failure
--     and click_swap_confirm_button per calendar month.
--   * success_rate = succ / (succ + fail), rounded 1dp, NULL when no attempts.
--
-- Output schema: month_start, succ, fail, initiated, success_rate

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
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
  AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
GROUP BY 1
ORDER BY 1
