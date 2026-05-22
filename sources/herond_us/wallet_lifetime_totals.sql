-- Source: Wallet — Lifetime KPI totals (since Nov 2025)
-- Purpose: Internal Web3 dashboard headline KPIs.
-- Origin:  index(3).html queries #1 (total wallets), #2 (cumul signing), #3a+#3b (volume USD).
--
-- Notes:
--   * Counts are RAW (no organic filter) — internal dashboard shows reality.
--   * total_volume_usd combines Uniswap Campaign validated rows + swap_volume events.
--   * Cumulative signing = clicks on swap/send/approve confirm buttons.
--
-- Output schema: total_wallets, total_signing, total_volume_usd

WITH wallets AS (
  SELECT COUNT(DISTINCT user_id) AS total_wallets
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'view_onboarding_wallet_created_success_screen'
    AND event_timestamp >= '2025-11-01'
    AND user_id IS NOT NULL
),
signing AS (
  SELECT COUNT(*) AS total_signing
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name IN (
      'click_swap_confirm_button',
      'click_send_confirm_button',
      'click_approve_confirm_button'
    )
),
uniswap_vol AS (
  SELECT SUM(COALESCE(valueUSD.float, CAST(valueUSD.integer AS FLOAT64))) AS vol
  FROM `herond-browser-prod.analytics.uniswap-campaign`
  WHERE collectedAt >= '2025-11-01'
    AND status = 'validated'
),
events_vol AS (
  SELECT SUM(CAST(p.value AS FLOAT64)) AS vol
  FROM `herond-browser-prod.analytics.events`, UNNEST(parameters) AS p
  WHERE event_timestamp >= '2025-11-01'
    AND event_name = 'swap_volume'
    AND p.key = 'volume_usd'
)
SELECT
  wallets.total_wallets,
  signing.total_signing,
  COALESCE(uniswap_vol.vol, 0) + COALESCE(events_vol.vol, 0) AS total_volume_usd
FROM wallets, signing, uniswap_vol, events_vol
