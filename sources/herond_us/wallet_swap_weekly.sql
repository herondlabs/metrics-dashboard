-- Source: Wallet — Total Swap Transactions / Week (success/fail + cumulative)
-- Purpose: VC Dashboard "Swap Volume" card + chart.
-- Origin:  Tài liệu tham khảo/Herond_Wallet_SQL_Metrics.docx — Section 03
--
-- Notes:
--   * Hiện counts transactions (success + failure), CHƯA có USD volume —
--     event swap chưa log amount_usd parameter. Khi có sẽ thêm SUM(amount_usd).
--   * Success rate organic ~89% (so với ~54% khi bao gồm bot traffic).
--   * COUNTIF tách success/fail trong cùng 1 GROUP BY pass.
--
-- Output schema:
--   week_start, swap_success_weekly, swap_fail_weekly, swap_total_weekly, swap_total_cumul

SELECT
  week_start,
  swap_success_weekly,
  swap_fail_weekly,
  swap_success_weekly + swap_fail_weekly AS swap_total_weekly,
  SUM(swap_success_weekly + swap_fail_weekly)
    OVER (ORDER BY week_start) AS swap_total_cumul
FROM (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
    COUNTIF(event_name = 'view_swap_transaction_success') AS swap_success_weekly,
    COUNTIF(event_name = 'view_swap_transaction_failure') AS swap_fail_weekly
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= '2025-11-01'
    AND DATE(event_timestamp) < CURRENT_DATE()
    AND event_name IN (
      'view_swap_transaction_success',
      'view_swap_transaction_failure'
    )
    AND NOT EXISTS (
      SELECT 1 FROM UNNEST(parameters) WHERE key = 'script'
    )
  GROUP BY 1
)
ORDER BY 1
