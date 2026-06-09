-- Source: Wallet · Web3 Audience per month (organic)
-- Purpose: Snapshot KPI + trend.
--
-- Definition: distinct users in a calendar month who touched ANY Web3 surface:
--   * any wallet onboarding screen (view_onboarding_*),
--   * any onboarding action click (create / password / import / restore / get-started),
--   * any signing or swap-result event (swap_confirm, send_confirm, approve_confirm,
--     view_swap_transaction_success / _failure).
-- Organic filter applied (NOT EXISTS script parameter).
-- Current partial month excluded so the right-edge of the trend isn't dragged down.
--
-- Output: month, web3_users

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
  COUNT(DISTINCT user_id) AS web3_users
FROM `herond-browser-prod.analytics.events`
WHERE event_timestamp >= '2025-11-01'
  AND user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  AND event_name IN (
    -- Onboarding screens
    'view_onboarding_welcome_screen',
    'view_onboarding_setup_wallet_screen',
    'view_onboarding_create_password_screen',
    'view_onboarding_wallet_created_success_screen',
    'view_onboarding_wallet_created_fail_screen',
    'view_onboarding_import_wallet_seed_screen',
    'view_onboarding_import_wallet_private_key_screen',
    'view_onboarding_recovery_code_screen',
    'view_swap_transaction_success',
    'view_swap_transaction_failure',
    -- Onboarding actions
    'click_onboarding_setup_wallet_create_wallet_button',
    'click_onboarding_create_password_confirm_button',
    'click_onboarding_wallet_created_success_get_started_button',
    'click_onboarding_import_wallet_seed_confirm_button',
    'click_onboarding_import_wallet_private_key_confirm_button',
    'click_onboarding_recovery_code_restore_wallet_button',
    -- Signing / transaction actions
    'click_swap_confirm_button',
    'click_send_confirm_button',
    'click_approve_confirm_button'
  )
  AND DATE_TRUNC(DATE(event_timestamp), MONTH) < DATE_TRUNC(CURRENT_DATE(), MONTH)
GROUP BY 1
ORDER BY 1
