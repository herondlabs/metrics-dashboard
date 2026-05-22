-- Source: Wallet — Multi-Chain Active Users / Week (EVM vs Solana)
-- Purpose: VC Dashboard "Multichain" chart.
-- Origin:  Tài liệu tham khảo/Herond_Wallet_SQL_Metrics.docx — Section 05
--
-- Notes:
--   * Lấy chain từ parameter `address_type` (value: 'evm' | 'solana').
--   * LOWER(TRIM(...)) normalize 'Sol', 'SOL', 'solana' → 'solana'.
--   * Sau organic filter:
--     - EVM: data đáng tin cậy.
--     - Solana: chỉ còn 4-12 users/tuần — Mar/Apr 2026 spike trước đó là bot.
--
-- Output schema: week_start, chain, active_users

SELECT
  DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
  LOWER(TRIM(
    (SELECT value FROM UNNEST(parameters)
     WHERE key = 'address_type' LIMIT 1)
  )) AS chain,
  COUNT(DISTINCT user_id) AS active_users
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= '2025-11-01'
  AND DATE(event_timestamp) < CURRENT_DATE()
  AND EXISTS (
    SELECT 1 FROM UNNEST(parameters) WHERE key = 'address_type'
  )
  AND NOT EXISTS (
    SELECT 1 FROM UNNEST(parameters) WHERE key = 'script'
  )
  AND user_id IS NOT NULL
GROUP BY 1, 2
HAVING chain IN ('evm', 'solana')
ORDER BY 1, 2
