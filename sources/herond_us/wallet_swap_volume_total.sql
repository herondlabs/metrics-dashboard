-- Source: Wallet — Total Swap Transactions (lifetime, organic)
-- Purpose: VC Dashboard "Swap Transactions" KPI card (lifetime aggregate).
-- Origin:  Tài liệu tham khảo/Herond_Wallet_SQL_Metrics.docx — Section 03 (aggregate)
--
-- Notes:
--   * Hiện đếm số transactions (success + failure). USD volume chưa có vì
--     event swap chưa log amount_usd parameter. Khi available, đổi SELECT
--     thành SUM(amount_usd) WHERE status='success'.
--   * Filter organic-only (NOT EXISTS script param).
--
-- Output schema: total_swap_tx, total_swap_success, total_swap_fail, success_rate, as_of_date

SELECT
  COUNTIF(event_name IN ('view_swap_transaction_success', 'view_swap_transaction_failure')) AS total_swap_tx,
  COUNTIF(event_name = 'view_swap_transaction_success') AS total_swap_success,
  COUNTIF(event_name = 'view_swap_transaction_failure') AS total_swap_fail,
  SAFE_DIVIDE(
    COUNTIF(event_name = 'view_swap_transaction_success'),
    COUNTIF(event_name IN ('view_swap_transaction_success', 'view_swap_transaction_failure'))
  ) AS success_rate,
  CAST(MAX(DATE(event_timestamp)) AS STRING) AS as_of_date
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= '2025-11-01'
  AND DATE(event_timestamp) < CURRENT_DATE()
  AND event_name IN ('view_swap_transaction_success', 'view_swap_transaction_failure')
  AND NOT EXISTS (
    SELECT 1 FROM UNNEST(parameters) WHERE key = 'script'
  )
