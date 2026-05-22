-- Source: Wallet — Chain breakdown (lifetime, from Uniswap Campaign)
-- Purpose: Internal Web3 dashboard chain volume + swap count.
-- Origin:  index(3).html query #10.
--
-- Notes:
--   * Uses `analytics.uniswap-campaign` (validated swaps only for $ volume; all rows for count).
--   * chainId is INT in the source → CAST to STRING so page can map via CHAIN_NAMES.
--   * Friendly chain_name resolves common EVM chain IDs; falls back to "Chain <id>".
--
-- Output schema: chain_id, chain_name, swap_count, volume_usd

SELECT
  CAST(chainId AS STRING) AS chain_id,
  CASE CAST(chainId AS STRING)
    WHEN '1'     THEN 'Ethereum'
    WHEN '10'    THEN 'Optimism'
    WHEN '56'    THEN 'BSC'
    WHEN '137'   THEN 'Polygon'
    WHEN '8453'  THEN 'Base'
    WHEN '42161' THEN 'Arbitrum'
    WHEN '43114' THEN 'Avalanche'
    ELSE CONCAT('Chain ', CAST(chainId AS STRING))
  END AS chain_name,
  COUNT(*) AS swap_count,
  SUM(CASE
    WHEN status = 'validated'
    THEN COALESCE(valueUSD.float, CAST(valueUSD.integer AS FLOAT64))
  END) AS volume_usd
FROM `herond-browser-prod.analytics.uniswap-campaign`
WHERE collectedAt >= '2025-11-01'
GROUP BY 1, 2
ORDER BY swap_count DESC
