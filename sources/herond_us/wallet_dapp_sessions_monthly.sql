-- Source: Wallet · Connected dApp Sessions per month (organic)
-- Purpose: Snapshot KPI + trend for Peak WAU / Connected Sessions.
--
-- STATUS: stub. The event this query depends on does not yet exist in
-- the wallet client. When product instruments `connect_dapp_session`
-- (or whatever the final name is), uncomment the live query below and
-- delete the placeholder UNION.
--
-- Expected event schema (proposal, to confirm with mobile + extension team):
--   event_name: connect_dapp_session
--   parameters:
--     - session_id    (string, UUID)
--     - dapp_origin   (string, full URL of the dApp)
--     - chain_id      (string, EVM chain id or 'solana')
--     - wallet_tag    (string, 'keyless' | 'seed' | 'private_key')
--   identity: user_id (existing pattern, organic filter via script param)
--
-- Once instrumented, the query becomes:
--
--   SELECT
--     DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
--     COUNT(DISTINCT user_id)                  AS active_dapp_users,
--     COUNT(DISTINCT
--       (SELECT value FROM UNNEST(parameters) WHERE key = 'session_id')
--     ) AS dapp_sessions
--   FROM `herond-browser-prod.analytics.events`
--   WHERE event_timestamp >= '2025-11-01'
--     AND event_name = 'connect_dapp_session'
--     AND user_id IS NOT NULL
--     AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
--   GROUP BY 1 ORDER BY 1
--
-- Output schema: month, active_dapp_users, dapp_sessions
--
-- One-row stub with NULL month so Evidence still generates a parquet with the
-- correct column layout. Replace with the real query (commented above) the
-- moment the event ships.

SELECT
  CAST(NULL AS DATE)  AS month,
  CAST(NULL AS INT64) AS active_dapp_users,
  CAST(NULL AS INT64) AS dapp_sessions
