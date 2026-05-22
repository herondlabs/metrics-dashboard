-- Source: Wallet — Recovery code backup rate (weekly)
-- Purpose: Internal Web3 dashboard backup-rate chart + critical signal card.
-- Origin:  index(3).html query #12.
--
-- Notes:
--   * created = distinct users who reached wallet_created_success_screen that week.
--   * backed_up = distinct users who hit toast_setup_recovery_code_success same week.
--   * backup_pct = backed_up / created · 100, rounded 2dp.
--   * Keyless wallets have NO seed phrase — recovery code is the only safety net.
--     Backup rate <1% → critical security risk.
--
-- Output schema: week_start, created, backed_up, backup_pct

WITH cr AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
    COUNT(DISTINCT user_id) AS created
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name = 'view_onboarding_wallet_created_success_screen'
    AND user_id IS NOT NULL
  GROUP BY 1
),
bu AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
    COUNT(DISTINCT user_id) AS backed_up
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name = 'toast_setup_recovery_code_success'
    AND user_id IS NOT NULL
  GROUP BY 1
)
SELECT
  cr.week_start,
  cr.created,
  COALESCE(bu.backed_up, 0) AS backed_up,
  ROUND(SAFE_DIVIDE(COALESCE(bu.backed_up, 0), cr.created) * 100, 2) AS backup_pct
FROM cr
LEFT JOIN bu USING (week_start)
ORDER BY 1
