-- Source: Wallet — Multi-Chain Active Users / Month (EVM vs Solana, organic)
-- Purpose: VC dashboard "Multichain" chart.
-- Origin:  Monthly counterpart of wallet_chain_weekly.sql.
--
-- Notes:
--   * Chain from parameter `address_type` (value: 'evm' | 'solana').
--   * LOWER(TRIM(...)) normalizes 'Sol', 'SOL', 'solana' → 'solana'.
--   * Organic filter: drop events tagged `script` (bot/automation).
--     With organic filter, Solana cohort shrinks to ~few users/month — Mar/Apr 2026
--     spike was bot traffic.
--
-- Output schema: month_start, chain, active_users

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
  LOWER(TRIM(
    (SELECT value FROM UNNEST(parameters) WHERE key = 'address_type' LIMIT 1)
  )) AS chain,
  COUNT(DISTINCT user_id) AS active_users
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= '2025-11-01'
  AND DATE(event_timestamp) < CURRENT_DATE()
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) WHERE key = 'address_type')
  AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) WHERE key = 'script')
  AND user_id IS NOT NULL
GROUP BY 1, 2
HAVING chain IN ('evm', 'solana')
ORDER BY 1, 2
