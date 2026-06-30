# Wallet metrics — instrumentation spec (toward a Phantom/MetaMask-grade dashboard)

**Owner:** Wallet client + Data pipeline
**Status:** Proposal — some metrics surfaced now (see §Done), the rest need new events
**Date filed:** 2026-06-30

---

## Why

Today the dashboard measures the wallet as a *feature* (adoption, creation funnel, swaps,
backup). A top-tier wallet (Phantom, MetaMask) measures it as a *financial product* and
adds three layers we don't capture: **funding/balance**, **fee revenue**, and **trust/security**.

The single biggest finding the current data already exposes:

> **Only ~0.8% of monthly-active wallets transact** (≈20 transacting wallets vs 2,432 wallet
> MAU). The wallet has a severe **activation gap** — almost everyone who opens it never
> transacts. Funding + first-transaction are the metrics that would explain and fix this.

## North-star shift

| | Today | Target |
|---|---|---|
| NSM | Wallet **MAU** (opened the wallet) | **MTU — Monthly Transacting Users** (signed ≥1 swap/send/approve) |

MTU is now surfaced (`wallet_active_signing_users_monthly`), but it should become the headline
the team manages by, with **funded wallets** as the activation gate beneath it.

## Done in this pass (already had data, now on /wallet)

- **Transacting wallets / mo (MTU)** — `wallet_active_signing_users_monthly`
- **Transacting rate** = MTU ÷ MAU (the activation gap, ~0.8%)
- **7-day swap retention** by cohort — `wallet_retention_7d` (meaningful "did they use it" retention)
- **Signing events / mo** — `wallet_signing_monthly` (events, incl. anonymous — labelled as such)
- Per-platform deltas + sparklines, computed funnel leak, computed chain concentration

## Gaps — new instrumentation needed

### Tier 1 — Activation & money (highest leverage)

| Metric | Event / source needed | Definition |
|---|---|---|
| **Funded-wallet rate** | `wallet_funded` (first time balance > 0) with `user_id`, `chain`, `source` (receive/buy/bridge) | % of created wallets that ever hold a balance. Unfunded wallet = dead signup. |
| **First-transaction rate** + time-to-first-tx | reuse signing events; needs `created_at` join | % of created wallets that transact, and median days to first tx |
| **Assets held / balance** | periodic `wallet_balance_snapshot` (or on-chain indexer) with `usd_value`, `chain` | Total + median USD held — the wallet's "TVL"; net inflow/outflow |
| **Swap fee revenue + take rate** | add `fee_usd`, `fee_bps` params to `view_swap_transaction_success` | Revenue line (how the wallet monetises); revenue per MTU, take rate in bps, by chain |

### Tier 2 — Transacting depth & retention

| Metric | Event / source | Definition |
|---|---|---|
| Transaction-type mix | tag existing confirm events with `tx_type` (swap/send/receive/approve/stake/NFT) | What users actually do |
| Failed-tx rate + reason | `tx_failed` with `reason` (gas/slippage/RPC/user-reject) | Reliability beyond swaps (we only have swap success today) |
| **Transacting-user retention** cohort (D1/D7/D30) | derive from signing events keyed to first-tx date | Retention of *transactors*, not openers |
| **dApp sessions** | **`connect_dapp_session` is NOT shipping** — `wallet_dapp_sessions_monthly` is a stub | Distinct dApp-connected users + sessions/mo |

### Tier 3 — Trust & security (Phantom/MetaMask differentiators)

| Metric | Event / source | Definition |
|---|---|---|
| Scam/phishing blocks | `tx_simulation_warning_shown` + `..._heeded`, `malicious_dapp_blocked` | Warnings shown and how many users backed off — a trust KPI *and* a marketing line |
| Hardware-wallet connect rate | `hardware_wallet_connected` | Power-user / security signal |
| Approval hygiene | `token_approval_revoked` | Risk surface management |

## Data-quality fixes to file alongside

- **`wallet_platform_users` is mislabeled** — it counts *all browser users* by platform
  (`COUNT(DISTINCT user_id)` over all events, no wallet filter; ~1M users), not wallet users.
  It was pulled from the page for that reason. Needs a **wallet-scoped** rewrite
  (filter to wallet/signing events) before "wallet adoption by platform/surface" can ship.
- **`wallet_signing_monthly` counts events without `user_id`** — fine as event volume, but it
  must not be read as a user count (it's ~90× the transacting-wallet count). Keep them distinct.

## Priority order

1. **Funded-wallet rate + first-transaction** — explains the 0.8% activation gap; highest leverage.
2. **MTU as the formal NSM** (done in dashboard; formalize the definition).
3. **Swap fee revenue + take rate** — the money layer.
4. **Transacting-user retention cohort** + transaction-type mix.
5. **Security blocks** — trust KPI + go-to-market story.

## Acceptance criteria

- [ ] `wallet_funded` (or balance snapshot) flowing → funded-wallet rate computable per cohort.
- [ ] Swap success events carry `fee_usd` → fee revenue + take rate per month/chain.
- [ ] Funded-wallet & transacting-user retention cohorts (D1/D7/D30) computable.
- [ ] `connect_dapp_session` ships → dApp sessions un-stubbed.
- [ ] `wallet_platform_users` rewritten wallet-scoped, or replaced with a wallet-signing-by-platform source.

## Dashboard wiring (once events exist)

Mirror the existing pattern: add a source under `sources/herond_us/wallet_*`, register it in
`overview-react/lib/duckdb.ts`, query it in `lib/data.ts`, and add a `MetricCard` (info tooltip
+ MoM delta + sparkline) on `/wallet`. Funding/activation belongs at the top of **Adoption**;
fee revenue in a new **Monetization** block; security in a **Trust & safety** block.
