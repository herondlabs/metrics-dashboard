-- Source: Wallet · Monthly Active Wallets (MAW)
-- Purpose: Snapshot wallet row "MAW" + "% MAW growth (MoM)".
--
-- Definition: distinct users who interacted with wallet signing/approval flow
-- in the calendar month. Includes the click_*_confirm events plus the
-- approval review + status events so users who attempted but didn't fully
-- confirm are still counted as an active wallet (matches Excel's broader
-- "Active Wallet" definition).
-- Organic only. Excludes current partial month.
--
-- Output: month, active_wallets

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
  COUNT(DISTINCT user_id) AS active_wallets
FROM `herond-browser-prod.analytics.events`
WHERE event_timestamp >= '2025-11-01'
  AND user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  AND event_name IN (
    'click_swap_confirm_button',
    'click_send_confirm_button',
    'click_approve_confirm_button',
    'view_swap_transaction_success',
    'view_swap_transaction_failure',
    'view_approve_review_screen',
    'status_approve_tnx',
    'view_send_review_screen',
    'view_swap_review_screen'
  )
  AND DATE_TRUNC(DATE(event_timestamp), MONTH) < DATE_TRUNC(CURRENT_DATE(), MONTH)
GROUP BY 1
ORDER BY 1
