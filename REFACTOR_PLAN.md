# Herond Metrics — Refactor Plan

Checkpoint: git tag **`milestone/pre-refactor`** (annotated, at `bc30827`). Roll back any
step with `git checkout milestone/pre-refactor -- <path>`.

Generated from a 9-agent code review (122 findings → **120 confirmed**, 2 refuted after
adversarial verification). Hard constraint: **the site cannot be built locally** (`static/data`
is empty; `npm run build` needs BigQuery creds), so every change below is graded by how it can
be validated — *by reading* (safe) vs *needs a real build/data* (deferred).

## Findings at a glance

| Category | # | Category | # |
|---|--:|---|--:|
| dead-code | 31 | structure | 13 |
| duplication | 25 | stale-comment | 14 |
| inconsistency | 19 | docs | 4 |
| bug | 4 | a11y | 3 |
| security | 2 | config / style / perf | 5 |

Severity: 10 high · 54 medium · 56 low.

### Verified-and-dismissed (do NOT act on these)
- **`_backup/` is not committed** — it is gitignored (`.gitignore:14`) and 7 tracked source
  files cite it as provenance. Leave it.
- **Desktop "sessions are estimated" caveat already exists** on the page (`index.md` intro +
  `(estimate)` chart label). Not a bug.

---

## Status — pass 1 (safe tier, 2026-06-11)

**Done** (52 files, +217 / −777; all verified by reading — no behavior change):
- ✅ **M1** — deleted 14 grep-verified dead sources + 2 dead snapshot queries (`_kpi_top`, `_kpi_static_rates`).
- ✅ **M2** — stale `vc.md`→`snapshot.md` refs, dropped a comment pointing at a now-deleted `_vc` file,
  fixed 2 APAC headers (`30`→`200` days), fixed public typos on `/snapshot`.
- ✅ **M3** — all Vietnamese comments translated to English across 26 source/config files
  (machine-translated in a workflow, then **verified comment-only**: 31/31 changed files had zero
  SQL/YAML code-line changes vs the checkpoint).
- ✅ **M4** — `aria-hidden` on decorative emoji, titled the table "Group" column.
- ✅ **M5 (safe parts)** — removed no-op `test` script, fixed middleware matcher + added `webmanifest`,
  corrected the `app.css` comment.
- ✅ **M9 (label-only)** — relabeled the Total-MAU card delta to `WAU WoW`.

**Deferred** (need a real build / BigQuery data, or are a design decision — see below):
M5 dep-removal · M6 CSS dedup · M7 component extraction · M8 source-SQL dedup ·
M9 number-changing logic · **M10 security**. Roll back any step with
`git checkout milestone/pre-refactor -- <path>`.

---

## Milestones (ordered low-risk → high-risk)

### M1 — Dead code removal · risk: LOW · verify: grep
Confirmed unreferenced by any page (grep-verified). Deleting them cannot break a build.
- **Dead sources (US):** `wallet_chain_weekly`, `wallet_chain_monthly`, `wallet_new_weekly`,
  `wallet_signing_weekly`, `wallet_swap_weekly`, `wallet_swap_volume_total`, `wallet_wau_weekly`,
  `wallet_linked_monthly`, `wallet_web3_audience_monthly`, `wallet_volume_monthly_vc`,
  `desktop_mau_latest`.
- **Dead sources (APAC):** `mobile_mau_latest`, `mobile_retention_d30`, `mobile_country_users_daily`.
- **Dead page queries:** `snapshot.md` `_kpi_top` (~65 lines, never rendered) and
  `_kpi_static_rates` (cards hardcode the same numbers in HTML).
- Trim unused `SELECT` columns in `wallet.md` queries.

### M2 — Stale references, docs & user-visible typos · risk: NONE · verify: read
- `vc.md`→`snapshot.md`, "VC Dashboard"→"Snapshot" in `+layout.svelte:76` and source headers
  (`wallet_new_monthly.sql:15`, `desktop_scorecards_wow.sql`, `mobile_scorecards_wow.sql`, …).
- `patch-evidence-template.mjs`: correct the "app.css is overlaid" comment (no root `app.css` exists).
- APAC headers "last 30 days" → "last 200 days" (`mobile_engagement_daily`, `mobile_daily_metrics`).
- `snapshot.md` public typos: "identifed"→"identified", "Browser downloaded in month"→"Browser downloads (in month)".
- `snapshot.md` "Refreshed daily" → accurate "reference (period …)" wording (only `_data_as_of` is live).

### M3 — Comment language standardization (VI→EN) · risk: NONE · verify: read
`middleware.js`, `evidence.config.yaml`, `connection.yaml`, `refresh.yml`, and the
VI/EN-mixed source headers → one language (English, matching README/pages).

### M4 — a11y on the public /snapshot page · risk: LOW · verify: read
- `aria-hidden="true"` on decorative emoji icons.
- Give the DataTable "Group" column a real header title.
- Ensure a single logical `h1` + section landmarks.

### M5 — Infra/config tidy · risk: LOW–MED · verify: needs build for dep removal
- `package.json`: drop the no-op `test` script (aliases `evidence build`).
- `middleware.js`: drop `_next/static` from the matcher (Next-ism; this is SvelteKit), add
  `webmanifest` to `PUBLIC_ASSET_EXTENSIONS`.
- **(needs build)** Remove 11 unused datasource deps from `package.json` + `evidence.config.yaml`
  plugins, keeping only `@evidence-dev/bigquery` (+ core). Can't verify locally → do as an
  isolated, clearly-labeled change or defer.

### M6 — CSS deduplication · risk: MED · verify: needs render
`section-heading` / `subsection-heading` / `apply-btn` / BigValue card chrome are duplicated
across `+layout.svelte` + `index.md` + `snapshot.md`. Remove the byte-identical copies from
pages, keep genuine per-page overrides, give snapshot's distinct card a unique class. Brittle
`.pt-2.pb-3.pl-0.mr-3` Tailwind-signature selector should be replaced with an owned wrapper class.

### M7 — Page-level DRY (Svelte) · risk: MED · verify: needs build
- Extract the duplicated DateRange seed/apply `<script>` (index + wallet) into a shared module/component.
- Drive copy-pasted scorecard BigValue grids from an array with `{#each}`.

### M8 — Source SQL deduplication · risk: HIGH · verify: needs BigQuery
*Behavior-preserving but unverifiable locally — defer until a real build/data review is possible.*
- Shared normalized identity/event view (kills the `COALESCE(user_id, device_id)` CASE copied ×6).
- One "organic events" base view (the `NOT EXISTS … key='script'` filter copied ×25–30).
- Centralize the `2025-11-01` launch floor (hardcoded in 26 files).
- `_vc` variants should `SELECT FROM` their base + LEFT JOIN the imputed CTE (≈90% dup today).
- Standardize the monthly period column name (`month` vs `month_start`) across families.

### M9 — Correctness / logic · risk: SPLIT · verify: label-only safe, number-changing needs data
- **Safe (label-only):** Total-MAU card shows a WAU-based WoW delta — relabel `comparisonTitle="WAU WoW"`.
- **Needs data review (changes numbers):** unify D1 retention aggregation (weighted vs plain AVG);
  engagement AVG-of-averages; `desktop_mau_monthly` `HAVING mau>=10` vs its stated goal;
  `wallet_funnel`/`wallet_completed_total` missing the organic filter that `wallet_full_funnel` applies.

### M10 — SECURITY (needs your decision, do not silently "fix")
`middleware.js` blanket-bypasses auth for **all** `/data/**` + `*.parquet`/`*.json` so the public
`/snapshot` can load — but Evidence emits **every** page's query results under `/data/`, so the
parquet feeding the *gated* `/` and `/wallet` pages is effectively public to anyone who knows the
URLs. Tightening this risks breaking the public snapshot, so it's a design call, not a mechanical edit.

---

## Suggested execution order
M1 → M2 → M3 → M4 → M9(label-only) → M5(safe parts) → M6 → M7, then a real build to validate,
then M5(dep removal) / M8 / M9(number-changing) / M10 with data in hand.
