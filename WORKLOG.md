# Worklog

Running log of substantial changes, **why** they were made, and **how to reproduce / extend**
them. Newest first. Companion docs: [REFACTOR_PLAN.md](REFACTOR_PLAN.md) (cleanup backlog),
[METRICS_ROADMAP.md](METRICS_ROADMAP.md) (north-star + instrumentation roadmap).

---

## 2026-06 — Analytics expansion + cleanup

### Dashboard identity — own logo
- **What:** added [static/dashboard-logo.svg](static/dashboard-logo.svg) (a neutral "metrics"
  mark: ascending bars + trend line on a brand-blue rounded square) and pointed the header
  (`pages/+layout.svelte` `logo=`) and splash (`app.html`) at it.
- **Why:** the dashboard previously reused the company logo (`herond-logo.svg`); this is a
  separate internal tool, so it gets its own mark. The company logo file is kept but
  unreferenced.
- **Note:** `app.html` is overlaid into the Evidence template by `scripts/patch-evidence-template.mjs`
  (runs on `postinstall`). After editing `app.html`, run `node scripts/patch-evidence-template.mjs`
  or it won't show locally. `static/` and `pages/` hot-reload on their own.

### Event-tracking catalog — Excel sheet  *(uncommitted)*
- **What:** [event-tracking.xlsx](event-tracking.xlsx) — every event currently in BigQuery, in two
  sheets (Desktop / Mobile), columns
  `# · Phase · Prio · Design · Category · Event Name · Behavior · Parameters · Success/Fail · Trigger · Vol(90d) · Last seen · Both platforms`.
  Phase/Prio/Design are blank for the team to fill.
- **Why:** a living tracking-plan / data dictionary, editable in Excel / Google Sheets. (An earlier
  `/event-tracking` Evidence page was built then **removed** — the dev server was fragile serving
  the 200 KB+ static table; the spreadsheet is the deliverable instead.)
- **Key finding:** `analytics.events` is **not** desktop-only — it is Herond Browser custom telemetry
  across **all** builds (`platform` field: `-bc` = browser client; `winx64-bc`/`osxarm64-bc` = desktop,
  `android-bc`/`ios` = mobile). Most product events fire on **both** (column *Both platforms* = Yes).
  `analytics_511186310` is Firebase GA4, mobile-only (16 auto events).
- **Regenerate:** `npm run build:event-catalog` →
  [build.mjs](scripts/event-tracking/build.mjs) (BigQuery → `catalog.json`) then
  [to-xlsx.py](scripts/event-tracking/to-xlsx.py) (→ `event-tracking.xlsx`). Category / Behavior /
  Trigger / Success-Fail are derived from event names in build.mjs — e.g. the **Herond Point**
  category groups quest / check-in / lottery / referral events. Edit the `CAT` heuristics there.

### Mobile crash-free rate — "Stability" tab  *(commit `8d94f4d`, pushed/deployed)*
- **What:** new **Stability** tab on `pages/index.md` + 3 sources
  (`sources/herond_apac/mobile_crash_free_30d.sql`, `_daily.sql`, `_by_version.sql`):
  crash-free users % by OS, 60-day trend, top-crashing versions.
- **Why / key finding:** crash data was thought to be store-console-only, but a BigQuery probe found
  Firebase already auto-logs crashes as the **`app_exception`** event in GA4 — so a crash rate is
  computable **with no new instrumentation**. Current: **Android ~97.9% / iOS ~98.8%** crash-free
  (30d); release **2.6.6 ~92%** crash-free was the worst (flagged to the mobile team).
- **Extend:** for stack traces (not just the rate), enable Firebase Crashlytics → BigQuery export
  (`firebase_crashlytics.*` dataset; currently NOT enabled). See METRICS_ROADMAP.md §1.1.
- **How crash data was explored:** a throwaway Node script using `@google-cloud/bigquery` with the
  `.env` `EVIDENCE_SOURCE__*` creds (`NODE_PATH="$PWD/node_modules" node script.js`), dry-run +
  `maximumBytesBilled` cap for cost control. Same pattern powers `scripts/event-tracking/build.mjs`.

### Metrics roadmap + north-star metrics  *(METRICS_ROADMAP.md, committed in `8d94f4d`)*
- **What:** [METRICS_ROADMAP.md](METRICS_ROADMAP.md) — defines crash strategy, **north-star metrics**,
  user-understanding analyses, and the **events still missing** to instrument. A Word export
  (`METRICS_ROADMAP.docx`, git-ignored) was generated for sharing.
- **Decisions:** Herond = privacy browser + browse/quest-to-earn token economy + own ads network
  (attention-economy model). North-Stars:
  - **Company:** Weekly Engaged Attention.
  - **Product:** **WHU** = Weekly Habitual Users (≥3 active days/week) — buildable now from `user_engagement`.
  - **Growth/Monetization:** **WMA** = Weekly Monetizable Attention (ad-viewing users × impressions);
    $ form ARPDAU once ad/earn events land. (Swap volume is a Web3-adoption metric, not the money NSM.)
- **Word doc:** generated from the markdown (no pandoc/LibreOffice on this machine; built via a
  small OOXML generator). Regenerate on request — kept out of git via `*.docx` in `.gitignore`.

### Codebase cleanup (safe tier)  *(commit `d1e4dd4`, pushed/deployed)*
- **What:** [REFACTOR_PLAN.md](REFACTOR_PLAN.md) (full review of 120 findings) + the safe-tier fixes:
  deleted 14 unreferenced source SQL files + 2 dead snapshot queries; fixed stale `vc.md`→`snapshot.md`
  refs; translated all Vietnamese source/config comments to English (verified comment-only, no SQL
  changed); a11y fixes; relabeled the Total-MAU card delta as "WAU WoW"; middleware tidy.
- **Checkpoint:** annotated tag **`milestone/pre-refactor`** (local) marks the pre-refactor state.
- **Deferred (need a real build / your call):** CSS dedup, component extraction, source-SQL dedup,
  number-changing logic fixes, and the **M10 security item** (the middleware asset bypass exposes the
  gated pages' parquet publicly). See REFACTOR_PLAN.md.

---

## How to reproduce / run things

| Task | Command |
|---|---|
| Dev server | `npm run dev` (→ http://localhost:3000) |
| Re-pull all data from BigQuery | `npm run sources` |
| Regenerate the event-tracking catalog | `npm run build:event-catalog` |
| Re-apply `app.html` into the Evidence template | `node scripts/patch-evidence-template.mjs` |
| Production build | `npm run build` |

Deploy: push to `main` → Vercel builds (`npm ci` → `npm run sources` → `npm run build`) and deploys.

## Open items / next up
- Commit + push the aurora re-theme + logo + event-catalog scripts + worklog to deploy.
- Event catalog is delivered as `event-tracking.xlsx` (the Evidence page was removed). If a web
  version is wanted later, revive a data-driven `<DataTable>` (small page, not the 200 KB static one).
- Optional: add "Events"/other links to the top nav (`pages/+layout.svelte`).
- Roadmap P1: build WHU + a WMA-proxy from existing data.
- Security: address REFACTOR_PLAN.md **M10** (gated-page data is currently public via the middleware bypass).
