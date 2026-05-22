-- Source: Wallet — Signing events / month (organic, with cumulative)
-- Purpose: Internal Wallet dashboard "Signing events / month" chart.
-- Origin:  Replaces wallet_signing_weekly_raw.sql — now MONTHLY + organic-only.
--
-- Notes:
--   * Organic filter: drop events tagged `script` (bot/automation).
--   * Event set: click_swap_confirm + click_send_confirm + click_approve_confirm.
--   * Cumulative via window function for S-curve overlay (if reintroduced).
--
-- Output schema: month_start, signing_monthly, signing_cumul

WITH m AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
    COUNT(*) AS signing_monthly
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name IN (
      'click_swap_confirm_button',
      'click_send_confirm_button',
      'click_approve_confirm_button'
    )
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  GROUP BY 1
)
SELECT
  month_start,
  signing_monthly,
  SUM(signing_monthly) OVER (ORDER BY month_start) AS signing_cumul
FROM m
ORDER BY month_start
