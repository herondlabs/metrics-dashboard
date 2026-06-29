# Herond Metrics — North-Star & Instrumentation Roadmap

> Planning doc (2026-06-12). Answers four asks: (1) surface **crash rate** on the
> dashboard, (2) **implement desktop crash tracking**, (3) define **North-Star metrics**
> for Product and Growth/Monetization, (4) **understand users** (why they come, what they
> use most, where they drop off) — and defines the **events still missing** so they can be
> instrumented. Confirmed inputs: revenue = **token/rewards economy + ads network**;
> primary value prop = **privacy / Shield (adblock)**.

---

## 0. Current state — what we can and can't answer today

Every metric in BigQuery comes from just three event families:

| Family | Events (existing) | Powers |
|---|---|---|
| Engagement / reach | `user_engagement`, `first_open`, `click_download` + device/geo/version | DAU/MAU/WAU, downloads, retention, audience |
| Wallet / Web3 | `view_onboarding_wallet_created_success_screen`, `click_swap_confirm_button`, `view_swap_transaction_success/failure`, `swap_volume`, `connect_dapp_session`, `toast_setup_recovery_code_success` | Wallet funnel, swap volume, chain mix |
| Bot filter | param `script` | Organic-only filtering |

**Two structural gaps (the whole reason for this roadmap):**

1. **Crash = 0 events.** Nothing crash/error-related exists in BigQuery. Crash rate lives
   only in App Store Connect + Play Console, and **desktop has no crash signal at all**.
2. **Browser features = 0 events.** Herond's *core value* — Shield/adblock, VPN, search,
   media download, news feed, set-default, sync, earn/quests — is **entirely
   un-instrumented**. Only engagement + downloads + the wallet flow are tracked.

**Consequence:** "why users come / what they use most / where they drop off" can be answered
for the **wallet funnel only**, not for the **browser**. Closing gap #2 is the single
biggest unlock in this doc.

---

## 1. Crash rate on the dashboard

### 1.1 Mobile (iOS / Android) — **already in BigQuery** (verified 2026-06-19)
A live BigQuery probe found Firebase **already auto-logs crashes** as the **`app_exception`**
event in `analytics_511186310` — so a mobile crash rate is computable **today, with no new
instrumentation**. Measured over the last 30 days:

| OS | Crash-free users % | Crashed / active users |
|---|---|---|
| Android | **97.93%** | 1,621 / 78,121 |
| iOS | **98.81%** | 54 / 4,538 |

All `app_exception` rows are `fatal=1`. The 14-day trend shows a **regression from ~99.6% →
~98.8% starting 2026-06-12**, traced to app versions **2.6.5 / 2.6.6** (the top crashers) —
exactly the kind of bad-release signal a Stability section should surface. (~98% crash-free is
below the ≥99.5% bar good apps target → worth the team's attention now.)

- **Path A — `app_exception` (buildable NOW, P1).** Crash-free users % (and crash-free sessions
  via `ga_session_id`) straight from GA4, sliceable by `app_version` / `os` / `os_version`. No
  SDK change. Gives the *rate*, not stack traces.
- **Path B — Firebase Crashlytics → BigQuery export (upgrade, for triage).** Not yet enabled
  (no `firebase_crashlytics` dataset exists). Turn it on to also get symbolicated **stack
  traces** + the official crash-free metric for debugging — complements Path A, doesn't replace
  the rate. Crash data would land as `firebase_crashlytics.*` tables, queryable like GA4.
- **Path C — store reporting APIs (optional cross-check / parity).**
  - Google Play: **Play Developer Reporting API** exposes `crashRateMetricSet` /
    `userPerceivedCrashRate` + ANR rate.
  - App Store Connect: the **App Store Connect API** exposes power/performance metrics, but
    programmatic crash-rate is weaker than Crashlytics — treat as best-effort parity.
  - A small scheduled job (GitHub Action / Cloud Function) pulls these weekly into a tiny BQ
    table for reconciliation against Crashlytics.

> **Recommendation:** ship the dashboard rate now from **`app_exception`** (Path A) — the data
> is already there; enable **Crashlytics export** (Path B) in parallel for stack-trace triage;
> keep store APIs (Path C) as optional parity. No more hand-copying console numbers.

### 1.2 Desktop (PC) — not trackable yet, how to implement
Herond Browser is a Chromium fork, so **Crashpad** (Chromium's crash reporter) is already
compiled in. Two implementation tiers:

- **Tier 1 — custom `app_crash` analytics event (fastest, fits the existing pipeline).**
  On the next launch after an unclean shutdown (Chromium already tracks this via its
  `Stability.*` state / "restore after crash" signal), emit an `app_crash` event into
  `analytics.events` with `{process_type, crash_type, app_version, os, platform, is_fatal}`.
  Pair it with a launch/session denominator (`app_launch` or reuse session start).
  - **Crash rate** = crashed sessions / total sessions, or **crash-free users %**.
  - Pros: ships fast, lands in the same table as every other metric, gives the *rate* now.
  - Cons: no stack traces (a rate, not a debugging tool).
- **Tier 2 — Crashpad → Sentry / collector (full triage).**
  Point Crashpad at a **Sentry** project (native minidump endpoint) or a self-hosted
  minidump collector. Get symbolicated stack traces; pull aggregates via the Sentry API into
  BQ for the dashboard.
  - Pros: debuggable, version-regression triage. Cons: infra + integration work.

> **Recommendation:** Phase 1 = `app_crash` event (unblocks the dashboard rate immediately);
> Phase 2 = Crashpad+Sentry for engineering triage. Event schema in §4.1.

### 1.3 Unified "Stability" dashboard section
One cross-platform section once 1.1 + 1.2 land:
- 4 KPI cards: **crash-free users %** for Android / iOS / Windows / macOS.
- Trend line of crash-free % (regression alarm when a release dips).
- Crash-free % **by app version** (catch a bad release fast).
- Top crashing versions / processes table (desktop, once Tier 2 exists).

---

## 2. North-Star metrics

Herond is a privacy browser + **browse/quest-to-earn token economy** + **own ads network** +
wallet — an **attention-economy** model (Brave-like). The value loop: *protected browsing →
engaged attention → monetized via ads + rewarded with tokens → which drives more browsing.*
North-Stars must sit on that loop, not on generic active-user or swap-fee counts.

**Framework: one company North-Star + each team owns its inputs (no overlap).**

> **Company North-Star: Weekly Engaged Attention** — total *engaged* browsing time/week from
> real (organic) users. It is simultaneously the product (browsing) and the thing sold (ad
> attention). **Product** grows the renewable base of engaged, habitual users; **Growth**
> converts that attention into monetizable impressions + revenue.

### 2.1 Product team — owns the renewable attention base (value, habit, retention)

- **North-Star: Weekly Habitual Users (WHU)** — unique users with **≥3 active days in a week**
  (active = ≥1 `user_engagement`). A browser wins by becoming the *daily default habit*;
  return frequency is the truest product-health signal, and it is the upstream supply that
  feeds Growth's monetizable attention.
- **Buildable today** (no new events — `user_engagement` per day already exists). Unlike the
  earlier WEPU proposal, WHU ships in P1.
- **Refinement (P2):** *Habitual Protected Users* = WHU who also have Shield active, once §4.2
  events land. Base stays WHU so the metric is live now.
- **Guardrail:** keep the organic/`script` filter — reward-farming bots must not inflate WHU.

| Input metric (Product owns) | Definition | Status |
|---|---|---|
| Activation rate | new users reaching the aha (`first_ad_blocked` / set-default) in session 1 | needs §4.2 (interim: D1) |
| D1 / D7 / D30 retention | early habit-formation curve → feeds WHU | ✅ exists (extend, organic-only) |
| Set-default-browser rate | the strongest habit enabler | needs §4.2 |
| Active days / user | frequency depth of the active base | ✅ exists (sessions proxy) |
| Crash-free % (stability) | a crashing browser kills the habit | needs §1 / §4.1 |
| Sync adoption | cross-device use = stickier habit | needs §4.5 |

### 2.2 Growth / Monetization team — converts attention into revenue (acquire + monetize)

Revenue = **ads + token/rewards** (swap stays a Web3-adoption metric, not monetization).

- **North-Star: Weekly Monetizable Attention (WMA)** — the ad attention actually sold per
  week: **(ad-viewing active users) × (avg qualified ad impressions per user)** = total
  qualified weekly ad impressions to real users. Measures sellable attention even before exact
  $ revenue is wired.
- **$ form (P3):** once `ad_revenue` / the ad-network reporting API lands, express WMA as
  **Net Ad+Token Revenue** and **ARPDAU** (revenue / DAU).
- **Interim proxy (before ad events):** weekly engaged-attention minutes from organic users —
  the supply that WILL be monetized.
- **Guardrail:** pair with **net reward-adjusted revenue** (ad revenue − token reward cost) so
  growth isn't bought by burning tokens; and an **ad-load vs retention** guardrail so
  over-serving ads doesn't erode WHU.

| Input metric (Growth owns) | Definition | Status |
|---|---|---|
| New-user growth | installs / `first_open`, organic vs paid | ✅ exists (organic) |
| Ad coverage % | % of WAU who saw ≥1 ad | needs §4.3 |
| Impressions / active user | ad load (capped by the retention guardrail) | needs §4.3 |
| Ad CTR / RPM / eCPM | yield per impression | needs §4.3 / ad-network API |
| Earn participation rate | % MAU completing ≥1 quest/claim (reward-driven reactivation) | needs §4.4 |
| Reward cost / monetized user | sustainability of the earn economy | needs §4.4 |

**How they ladder:** Product raises **WHU** → more engaged-attention supply → Growth raises the
**share + yield** of that attention as **WMA/revenue**. Company-level **Weekly Engaged
Attention** is the shared scoreboard both move.

---

## 3. Understanding users — acquisition → engagement → churn

Three questions, three analyses, each tied to specific events.

### 3.1 "Why they come" — acquisition driver & activation
- Define **activation = aha moment**. Given Shield is the hook:
  `first_ad_blocked` in session 1 (alternatives: `set_default_browser`, first protected
  browse). Pick one and hold it stable.
- Track **first core feature touched** in session 1 → *acquisition-driver* breakdown
  (Shield vs Wallet vs VPN vs Search vs Content).
- **Show:** activation-rate trend; "first feature used" distribution (bar); time-to-activation.

### 3.2 "What they use most" — feature adoption & frequency
- Needs the per-feature events in §4.5.
- **Show — Feature adoption matrix:** per feature → % of MAU who used it, avg uses/user, and
  **retention lift of adopters vs non-adopters** (the "power feature" signal that tells
  Product where to invest). Plus a feature-usage leaderboard and adoption-over-time trend.

### 3.3 "Where they drop off" — funnels & churn
- **Activation funnel:** install → first open → set default → first Shield block → D1 → D7 →
  D30; flag the biggest drop step.
- **Per-feature discovery funnels:** discovered → enabled → habitual (≥3 uses/week).
- **Churn/decay curve:** retention-by-day with the steepest-drop annotated; resurrection rate.
- Wallet already has a funnel (§0) — extend the same pattern to the browser.
- **Show:** funnel bars, retention decay curve, a "drop-off step" callout, cohort heatmap.

---

## 4. Event instrumentation spec (define-to-implement)

Conventions: keep `snake_case`; always send `app_version` + `os`/`platform`; keep the
anonymous `device_id` / logged-in `user_id` identity split; keep the `script` bot filter;
**set Firebase `user_id`** so mobile↔desktop can be deduped (also unblocks the Sync metric).
Privacy stays aggregate-only with threshold suppression (existing principle). High-frequency
events must be **pre-aggregated client-side** to control BQ scan cost (see §4.2).

### 4.1 Stability / crash — *unblocks §1*
| Event | Trigger | Key params |
|---|---|---|
| `app_crash` | next launch after unclean shutdown (desktop); Crashlytics covers mobile | `process_type` (browser/renderer/gpu/utility), `crash_type`, `is_fatal`, `app_version`, `os`, `platform` |
| `app_launch` | every cold start (denominator) | `app_version`, `os`, `platform`, `cold_start` |

### 4.2 Shield / privacy — *CORE: powers Product NSM + activation*
| Event | Trigger | Key params |
|---|---|---|
| `shield_blocks_summary` | once per session (pre-aggregated, **not** per block — volume control) | `blocks_count`, `trackers_count`, `ads_count`, `session_id` |
| `shield_toggle` | user turns Shield on/off | `state` (on/off), `scope` (global/site) |
| `set_default_browser` | default-browser prompt result | `result` (success/dismissed) |
| `first_ad_blocked` | first block per user (activation marker) | `app_version`, `platform` |

### 4.3 Ads — *monetization stream #1*
| Event | Trigger | Key params |
|---|---|---|
| `ad_impression` | ad rendered | `placement` (newtab/search/sponsored_tile/feed), `ad_id`, `app_version` |
| `ad_click` | ad clicked | `placement`, `ad_id` |
| `ad_revenue` | revenue attributed (or pull from ad-network reporting API → BQ) | `placement`, `revenue_usd`, `currency` |

> If the ad network already reports revenue, **pull its reporting API into BQ** instead of
> trusting client `ad_revenue` — more accurate for the NSM.

### 4.4 Token / rewards / earn — *monetization stream #2 + retention lever*
| Event | Trigger | Key params |
|---|---|---|
| `quest_view` / `quest_start` / `quest_complete` | quest lifecycle | `quest_id`, `reward_points` |
| `points_earned` | points credited | `points`, `source` |
| `reward_claim` / `token_claim` | reward/token claimed | `amount`, `token`, `tx_hash?` |
| `airdrop_eligible` / `airdrop_claim` | airdrop lifecycle | `campaign_id`, `amount` |
| `streak_continue` | daily streak maintained | `streak_days` |

### 4.5 Other features — *"what they use most"*
| Event | Trigger | Key params |
|---|---|---|
| `vpn_toggle` / `vpn_session` | VPN on-off / session end | `state`, `server_region`, `duration_sec` |
| `search_performed` | search issued | `provider`, `result_clicked` |
| `media_download` | video/media download | `media_type` |
| `sync_enabled` | cross-device sync linked | `devices_linked` (also sets `user_id`) |
| `news_feed_open` / `feed_item_click` | feed engagement | `item_category` |

> Lower-cost alternative to many discrete events: a single `feature_used` `{feature_name,…}`
> event. Cheaper to ship, but per-feature columns are easier to query — recommend discrete
> events for the **core** features (Shield, VPN, Wallet, Search) and `feature_used` for the
> long tail.

---

## 5. Build plan — what ships when

| Phase | Depends on | Dashboard output | New source SQL (examples) |
|---|---|---|---|
| **P1 — Crash + NSMs (buildable now)** | **Mobile crash = `app_exception` (already in BQ)**; desktop crash needs `app_crash`/`app_launch` (new) | Stability section: **mobile crash-free % ships now** (by OS/version, regression alarm); desktop card pending its event. Plus **WHU** + **WMA-proxy** (engaged-attention minutes) from existing data | `mobile_crash_free_rate.sql`, `desktop_crash_free_rate.sql`, `product_nsm_whu.sql`, `growth_wma_proxy_attention.sql` |
| **P2 — Shield + activation** | §4.2 events | WHU refinement (Habitual Protected Users), activation-rate, acquisition-driver breakdown, activation funnel + drop-off | `shield_adoption_monthly.sql`, `activation_funnel.sql`, `acquisition_driver.sql` |
| **P3 — Ads + earn revenue** | §4.3/§4.4 (+ ad-network API) | Full **WMA** + Net Ad+Token Revenue / ARPDAU, ad & earn dashboards | `wma_monetizable_attention.sql`, `ad_revenue_monthly.sql`, `earn_participation.sql`, `arpdau_trend.sql` |
| **P4 — Feature adoption + churn** | §4.5 events | Feature adoption matrix, power-feature retention lift, churn decay curve | `feature_adoption_matrix.sql`, `feature_retention_lift.sql`, `churn_curve.sql` |

Dashboard surfaces: add a **Stability** section to `pages/index.md` (P1); consider dedicated
internal pages `/product` and `/growth` (or sections) for the team NSMs (P2–P3). Keep the
public `/snapshot` curated.

---

## 6. Open decisions for the team
1. **Ad revenue source:** client `ad_revenue` events vs ad-network reporting API → BQ?
   (recommend API for accuracy).
2. **Token economy source of truth:** on-chain claims (tx) vs off-chain points ledger — which
   feeds `reward_claim`/revenue?
3. **Desktop crash:** ship Tier-1 `app_crash` now, Tier-2 Crashpad+Sentry later — confirm.
4. **Identity:** adopt Firebase `setUserId` / a stable cross-device id for dedup + the Sync
   metric? (needed for true cross-platform users).
5. **Event-volume budget:** `shield_block` is enormous — confirm the per-session
   `shield_blocks_summary` aggregation approach to control BQ cost.
6. **Activation definition:** lock one aha event (proposed: `first_ad_blocked` in session 1).
