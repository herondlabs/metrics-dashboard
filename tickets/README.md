# Tickets — instrumentation & data work for the dev team

Engineering tickets surfaced by the metrics dashboard. Each is self-contained:
problem, evidence, what to build, acceptance criteria, and dashboard wiring.

| Ticket | Severity | What it's about |
|---|---|---|
| [WEB3_DOMAIN_VIEW_ALLOWLIST.md](WEB3_DOMAIN_VIEW_ALLOWLIST.md) | **P1** | `domain_view` (category web3) ships the user's entire browsing history (107k domains, anon_token per user) instead of matching a web3 allowlist → privacy risk for a privacy browser + web3-audience metric inflated ~90×. Move matching client-side, unify anon_token↔user_id, purge collected data. |
| [ENGAGEMENT_TIME_MSEC_FIX.md](ENGAGEMENT_TIME_MSEC_FIX.md) | High | Desktop `engagement_time_msec` is a cumulative counter, not a per-interval delta → over-counts ~100× and inflated the Engaged Attention north-star. Dashboard mitigated (mobile-only); needs the client/pipeline fix. |
| [DESKTOP_CRASH_TRACKING.md](DESKTOP_CRASH_TRACKING.md) | Medium | Desktop (Windows/macOS) emits no crash/exception telemetry → the Stability cards read "not tracked." Add a fatal `app_exception` event mirroring mobile so crash-free % is computable. |
| [WALLET_METRICS_SPEC.md](WALLET_METRICS_SPEC.md) | Medium | Roadmap to a Phantom/MetaMask-grade wallet dashboard: NSM → MTU, plus the instrumentation gaps (funded-wallet rate, fee revenue/take rate, transacting-user retention, security blocks, dApp-session stub, wallet-scoped platform breakdown). |
| [INSTRUMENTATION_SPEC_ACTIVATION.md](INSTRUMENTATION_SPEC_ACTIVATION.md) | — | Activation & core-feature events the dashboard needs to measure *value, not just usage* (Shield, set-default, etc.). |
| [HP_DATA_ISSUES.md](HP_DATA_ISSUES.md) | — | Herond Point instrumentation issues found in BigQuery (missing/zero-volume events). |

> These are the actionable build tickets. Planning/analysis docs (METRICS_ROADMAP, OVERVIEW_PAGE_SPEC, NEW_EVENTS_REPORT, HEROND_POINT_METRICS, SPEC_v0, REFACTOR_PLAN) remain at the repo root.
