-- Source: Wallet — Recovery code backup rate (monthly, organic)
-- Purpose: Internal Wallet dashboard backup-rate chart + critical signal card.
-- Origin:  Replaces wallet_backup_weekly.sql — now MONTHLY + organic-only.
--
-- Notes:
--   * Organic filter: drop events tagged `script` (bot/automation).
--   * created = distinct users who reached wallet_created_success_screen that month.
--   * backed_up = distinct users who hit toast_setup_recovery_code_success same month.
--   * backup_pct = backed_up / created · 100, rounded 2dp.
--
-- Output schema: month_start, created, backed_up, backup_pct

WITH cr AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
    COUNT(DISTINCT user_id) AS created
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name = 'view_onboarding_wallet_created_success_screen'
    AND user_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  GROUP BY 1
),
bu AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
    COUNT(DISTINCT user_id) AS backed_up
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name = 'toast_setup_recovery_code_success'
    AND user_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  GROUP BY 1
)
SELECT
  cr.month_start,
  cr.created,
  COALESCE(bu.backed_up, 0) AS backed_up,
  ROUND(SAFE_DIVIDE(COALESCE(bu.backed_up, 0), cr.created) * 100, 2) AS backup_pct
FROM cr
LEFT JOIN bu USING (month_start)
ORDER BY 1
