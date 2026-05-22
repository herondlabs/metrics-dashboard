-- Source: Wallet — Wallet type mix (lifetime)
-- Purpose: Internal Web3 dashboard — share of signing activity by wallet_tag.
-- Origin:  index(3).html query #11.
--
-- Notes:
--   * Reads parameter `wallet_tag` (values: keyless | seed | private_key).
--   * Counts distinct event_ids per wallet_tag across swap/send signing events.
--   * Friendly label normalized: "Keyless", "Seed", "Private Key".
--
-- Output schema: wallet_tag, wallet_tag_label, signing_events

SELECT
  wt.value AS wallet_tag,
  CASE wt.value
    WHEN 'keyless'     THEN 'Keyless'
    WHEN 'seed'        THEN 'Seed phrase'
    WHEN 'private_key' THEN 'Private key'
    ELSE INITCAP(wt.value)
  END AS wallet_tag_label,
  COUNT(DISTINCT e.event_id) AS signing_events
FROM `herond-browser-prod.analytics.events` e,
     UNNEST(e.parameters) AS wt
WHERE e.event_timestamp >= '2025-11-01'
  AND e.event_name IN (
    'click_swap_confirm_button',
    'view_swap_transaction_success',
    'click_send_confirm_button'
  )
  AND wt.key = 'wallet_tag'
  AND NOT EXISTS (SELECT 1 FROM UNNEST(e.parameters) p WHERE p.key = 'script')
GROUP BY 1, 2
ORDER BY signing_events DESC
