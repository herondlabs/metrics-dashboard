-- Source: Wallet — Full Onboarding Funnel (lifetime, all 14 events)
-- Purpose: Internal Web3 dashboard create+import+recovery funnel breakdown.
-- Origin:  index(3).html query #7.
--
-- Notes:
--   * Emits one row per event_name with both event count and unique user count.
--   * step_order enforces funnel display order in BarChart sort=step_order.
--   * Labels are human-readable; raw event_name kept for joining/debug.
--
-- Output schema: step_order, event_name, step_label, total_events, unique_users

WITH raw AS (
  SELECT
    event_name,
    COUNT(*) AS total_events,
    COUNT(DISTINCT user_id) AS unique_users
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name IN (
      'view_onboarding_welcome_screen',
      'view_onboarding_setup_wallet_screen',
      'click_onboarding_setup_wallet_create_wallet_button',
      'view_onboarding_create_password_screen',
      'click_onboarding_create_password_confirm_button',
      'view_onboarding_wallet_created_success_screen',
      'view_onboarding_wallet_created_fail_screen',
      'click_onboarding_wallet_created_success_get_started_button',
      'view_onboarding_import_wallet_seed_screen',
      'click_onboarding_import_wallet_seed_confirm_button',
      'view_onboarding_import_wallet_private_key_screen',
      'click_onboarding_import_wallet_private_key_confirm_button',
      'view_onboarding_recovery_code_screen',
      'click_onboarding_recovery_code_restore_wallet_button'
    )
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  GROUP BY 1
),
labels AS (
  SELECT 'view_onboarding_welcome_screen' AS event_name, 1 AS step_order, '01 · Welcome screen viewed' AS step_label, 'create' AS path UNION ALL
  SELECT 'view_onboarding_setup_wallet_screen',                2, '02 · Setup wallet screen viewed',                'create' UNION ALL
  SELECT 'click_onboarding_setup_wallet_create_wallet_button', 3, '03 · Create-wallet button clicked',              'create' UNION ALL
  SELECT 'view_onboarding_create_password_screen',             4, '04 · Password screen viewed',                    'create' UNION ALL
  SELECT 'click_onboarding_create_password_confirm_button',    5, '05 · Password confirmed',                        'create' UNION ALL
  SELECT 'view_onboarding_wallet_created_success_screen',      6, '06 · ✅ Wallet created (success)',                'create' UNION ALL
  SELECT 'view_onboarding_wallet_created_fail_screen',         7, '07 · ❌ Wallet creation FAILED',                  'create' UNION ALL
  SELECT 'click_onboarding_wallet_created_success_get_started_button', 8, '08 · Get-started clicked (activated)',  'create' UNION ALL
  SELECT 'view_onboarding_import_wallet_seed_screen',          9, '09 · ↩ Import: seed phrase screen',              'import' UNION ALL
  SELECT 'click_onboarding_import_wallet_seed_confirm_button', 10, '10 · ↩ Import: seed phrase confirmed',          'import' UNION ALL
  SELECT 'view_onboarding_import_wallet_private_key_screen',   11, '11 · ↩ Import: private key screen',             'import' UNION ALL
  SELECT 'click_onboarding_import_wallet_private_key_confirm_button', 12, '12 · ↩ Import: private key confirmed',  'import' UNION ALL
  SELECT 'view_onboarding_recovery_code_screen',               13, '13 · 🔑 Recovery code screen viewed',           'recovery' UNION ALL
  SELECT 'click_onboarding_recovery_code_restore_wallet_button', 14, '14 · 🔑 Recovery code: restore proceeded',    'recovery'
)
SELECT
  l.step_order,
  l.event_name,
  l.step_label,
  l.path,
  COALESCE(r.total_events, 0) AS total_events,
  COALESCE(r.unique_users, 0) AS unique_users
FROM labels l
LEFT JOIN raw r USING (event_name)
ORDER BY l.step_order
