---
title: Herond Wallet
sidebar_position: 2
max_width: 1400
hide_title: true
---

<style>
  /* Layout overrides — match index.md so the wallet page reads identically. */
  :global(.px-6.sm\:px-8.md\:px-12) {
    padding-left: 1rem !important;
    padding-right: 1rem !important;
  }
  :global(header a[href="/"]) {
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  /* Heading hierarchy */
  :global(.section-heading) {
    font-size: 1.5rem;
    font-weight: 700;
    color: hsl(var(--twc-base-heading));
    border-left: 4px solid hsl(var(--twc-primary));
    padding-left: 0.75rem;
    margin-top: 2.5rem;
    margin-bottom: 1rem;
    letter-spacing: -0.01em;
  }
  :global(.subsection-heading) {
    font-size: 0.75rem;
    font-weight: 600;
    color: hsl(var(--twc-base-content-muted));
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-top: 1rem;
    margin-bottom: 0.5rem;
  }

  /* BigValue scorecards — polished card chrome */
  :global(.pt-2.pb-3.pl-0.mr-3) {
    background: hsl(var(--twc-base-100));
    border: 1px solid hsl(var(--twc-base-300));
    border-radius: 0.625rem;
    padding: 1.1rem 1.25rem !important;
    margin: 0 !important;
    display: block !important;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    transition: box-shadow 0.2s, border-color 0.2s;
    box-sizing: border-box;
    min-height: 4.75rem;
    overflow: hidden;
  }
  :global(.pt-2.pb-3.pl-0.mr-3:hover) {
    box-shadow: 0 4px 10px rgba(15, 23, 42, 0.06);
    border-color: hsl(var(--twc-base-content-muted));
  }
  :global(.pt-2.pb-3.pl-0.mr-3 > p.text-sm) {
    font-size: 0.7rem !important;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: hsl(var(--twc-base-content-muted)) !important;
    font-weight: 600;
    line-height: 1.2 !important;
    margin-bottom: 0.25rem;
  }
  :global(.pt-2.pb-3.pl-0.mr-3 > div.text-xl) {
    font-size: 1.875rem !important;
    font-weight: 700 !important;
    margin-top: 0.4rem !important;
    line-height: 1.05;
    color: hsl(var(--twc-base-heading));
    letter-spacing: -0.02em;
  }

  /* Apply button (date filter commit) */
  :global(.apply-btn) {
    display: inline-flex;
    align-items: center;
    padding: 0.4rem 0.9rem;
    font-size: 0.875rem;
    font-weight: 500;
    background: hsl(var(--twc-primary));
    color: hsl(var(--twc-primary-content));
    border-radius: 0.375rem;
    margin-left: 0.5rem;
    cursor: pointer;
    border: none;
    transition: filter 0.15s;
  }
  :global(.apply-btn:hover) { filter: brightness(1.1); }
  :global(.apply-btn:disabled) { opacity: 0.5; cursor: not-allowed; }
</style>

<script>
  import { getInputContext } from '@evidence-dev/sdk/utils/svelte';
  const inputsStore = getInputContext();

  function isoDateNDaysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  }

  // Synchronously seed `range` BEFORE queries read inputs.range,
  // otherwise queries race the DateRange initialization and stay unresolved.
  inputsStore.update(v => v?.range ? v : ({
    ...v,
    range: { start: isoDateNDaysAgo(29), end: isoDateNDaysAgo(0) }
  }));

  function applyRange() {
    inputsStore.update(v => v?.range_draft ? ({ ...v, range: v.range_draft }) : v);
  }

  $: hasPending = $inputsStore?.range_draft && (
    $inputsStore?.range?.start !== $inputsStore?.range_draft?.start ||
    $inputsStore?.range?.end !== $inputsStore?.range_draft?.end
  );
</script>

```_w3_lifetime_totals
SELECT total_wallets, total_signing, total_volume_usd
FROM herond_us.wallet_lifetime_totals
```

```_w3_lifetime_breakdown
WITH
  backup AS (
    SELECT
      SUM(created)  AS lifetime_created,
      SUM(backed_up) AS lifetime_backed_up,
      (SUM(backed_up) * 1.0) / NULLIF(SUM(created), 0) AS backup_rate
    FROM herond_us.wallet_backup_weekly
  ),
  retention AS (
    -- last full cohort with ≥100 creators (skip current partial week + tiny early weeks)
    SELECT retention_pct / 100.0 AS retention_rate, creators AS cohort_size, cohort_week
    FROM herond_us.wallet_retention_7d
    WHERE creators >= 100
    ORDER BY cohort_week DESC
    LIMIT 1 OFFSET 1
  ),
  wt AS (
    SELECT
      SUM(signing_events) AS total_signing_tagged,
      SUM(CASE WHEN wallet_tag = 'keyless' THEN signing_events END) AS keyless_signing
    FROM herond_us.wallet_type_mix
  ),
  wau_latest AS (
    SELECT wau AS latest_full_wau, week_start AS latest_full_wau_week
    FROM herond_us.wallet_active_users_weekly
    WHERE wau IS NOT NULL
    ORDER BY week_start DESC
    LIMIT 1 OFFSET 1
  )
SELECT
  b.backup_rate,
  b.lifetime_created,
  b.lifetime_backed_up,
  r.retention_rate,
  r.cohort_size      AS retention_cohort_size,
  r.cohort_week      AS retention_cohort_week,
  (wt.keyless_signing * 1.0) / NULLIF(wt.total_signing_tagged, 0) AS keyless_share,
  w.latest_full_wau,
  w.latest_full_wau_week
FROM backup b, retention r, wt, wau_latest w
```

```_w3_signing_weekly
SELECT week_start, signing_weekly, signing_cumul
FROM herond_us.wallet_signing_weekly_raw
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY week_start
```

```_w3_new_wallets_weekly
SELECT week_start, new_wallets
FROM herond_us.wallet_new_weekly_raw
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY week_start
```

```_w3_volume_weekly
SELECT week_start, volume_total_usd, volume_uniswap_usd, volume_events_usd
FROM herond_us.wallet_volume_weekly
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY week_start
```

```_w3_swap_rate_weekly
SELECT week_start, succ, fail, initiated, success_rate
FROM herond_us.wallet_swap_rate_weekly
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY week_start
```

```_w3_swap_results_weekly
SELECT week_start, 'Success' AS result, succ AS events
FROM herond_us.wallet_swap_rate_weekly
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT week_start, 'Failed', fail
FROM herond_us.wallet_swap_rate_weekly
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY week_start, result
```

```_w3_wau_weekly
SELECT week_start, wau
FROM herond_us.wallet_active_users_weekly
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY week_start
```

```_w3_creation_result_weekly
SELECT week_start, 'Success' AS result, success_events AS events
FROM herond_us.wallet_creation_result_weekly
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT week_start, 'Failed', fail_events
FROM herond_us.wallet_creation_result_weekly
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY week_start, result
```

```_w3_backup_rate_weekly
SELECT week_start, created, backed_up, backup_pct
FROM herond_us.wallet_backup_weekly
WHERE week_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY week_start
```

```_w3_retention_7d
-- LIFETIME — not range-filtered. Cohort analysis loses meaning when sliced by an arbitrary window.
SELECT cohort_week, creators, retained_7d, retention_pct
FROM herond_us.wallet_retention_7d
ORDER BY cohort_week
```

```_w3_funnel_create
SELECT step_order, step_label, total_events, unique_users
FROM herond_us.wallet_full_funnel
WHERE path = 'create'
ORDER BY step_order
```

```_w3_funnel_import_recovery
SELECT step_order, step_label, total_events
FROM herond_us.wallet_full_funnel
WHERE path IN ('import', 'recovery')
ORDER BY step_order
```

```_w3_chain_volume
SELECT chain_name, volume_usd
FROM herond_us.wallet_chain_breakdown
WHERE volume_usd IS NOT NULL AND volume_usd > 0
ORDER BY volume_usd DESC
```

```_w3_chain_count
SELECT chain_name, swap_count
FROM herond_us.wallet_chain_breakdown
ORDER BY swap_count DESC
```

```_w3_wallet_type_mix
SELECT wallet_tag_label, signing_events
FROM herond_us.wallet_type_mix
ORDER BY signing_events DESC
```

```_w3_platform_mix
SELECT platform_label, SUM(users) AS users
FROM herond_us.wallet_platform_users
GROUP BY platform_label
ORDER BY users DESC
```

```_wallet_completed
SELECT wallets_total, wallets_real_users FROM herond_us.wallet_completed_total
```

```_wallet_funnel
SELECT step, unique_devices FROM herond_us.wallet_funnel
```

<h3 class="subsection-heading">Lifetime KPIs · Since Nov 2025</h3>

<Grid cols=4>
  <BigValue data={_w3_lifetime_totals}    value=total_wallets        title="Total wallets activated" fmt=num0/>
  <BigValue data={_w3_lifetime_totals}    value=total_signing        title="Cumulative signing events" fmt=num0/>
  <BigValue data={_w3_lifetime_totals}    value=total_volume_usd     title="Total trading volume" fmt=usd0/>
  <BigValue data={_w3_lifetime_breakdown} value=latest_full_wau      title="WAU (latest full week)" fmt=num0/>
</Grid>

<h3 class="subsection-heading">Critical Signals · Lifetime</h3>

<Grid cols=3>
  <BigValue data={_w3_lifetime_breakdown} value=backup_rate    title="Recovery code backup rate" fmt=pct2/>
  <BigValue data={_w3_lifetime_breakdown} value=retention_rate title="7D first-txn retention (last cohort)" fmt=pct2/>
  <BigValue data={_w3_lifetime_breakdown} value=keyless_share  title="Keyless share of signing" fmt=pct1/>
</Grid>

<div class="flex items-center flex-wrap gap-2 mt-8 mb-2">
  <span class="text-xs uppercase tracking-wider text-gray-500 font-semibold mr-2">Filter weekly charts below</span>
  <DateRange name=range_draft defaultValue="Last 30 Days" presetRanges={['Last 7 Days', 'Last 30 Days', 'Last 90 Days', 'Last 6 Months']}/>
  <button class="apply-btn" on:click={applyRange} disabled={!hasPending}>Apply</button>
</div>

<h2 class="section-heading">Core trends · Filtered by date range</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Signing events / week</h3>
  <BarChart data={_w3_signing_weekly} x=week_start y=signing_weekly yAxisTitle="Weekly signings"/>
</div>
<div>
  <h3 class="subsection-heading">New wallets created / week</h3>
  <BarChart data={_w3_new_wallets_weekly} x=week_start y=new_wallets yAxisTitle="Distinct creators"/>
</div>
</Grid>

<h2 class="section-heading">Trading activity · Filtered by date range</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Weekly trading volume (USD)</h3>
  <BarChart data={_w3_volume_weekly} x=week_start y=volume_total_usd yAxisTitle="USD" yFmt=usd0/>
</div>
<div>
  <h3 class="subsection-heading">Swap success rate / week</h3>
  <BarChart data={_w3_swap_rate_weekly} x=week_start y=success_rate yAxisTitle="Success %" yFmt=num1 yMin=0 yMax=100/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Swap results — success vs failure (stacked)</h3>
  <BarChart data={_w3_swap_results_weekly} x=week_start y=events series=result type=stacked yAxisTitle="Confirmed swaps"/>
</div>
<div>
  <h3 class="subsection-heading">Weekly active users (any event)</h3>
  <LineChart data={_w3_wau_weekly} x=week_start y=wau yAxisTitle="Distinct users"/>
</div>
</Grid>

<h2 class="section-heading">Onboarding deep dive</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Create wallet funnel · Lifetime · event counts</h3>
  <BarChart data={_w3_funnel_create} x=step_label y=total_events swapXY=true sort=false yAxisTitle="Events"/>
</div>
<div>
  <h3 class="subsection-heading">Import + recovery paths · Lifetime · event counts</h3>
  <BarChart data={_w3_funnel_import_recovery} x=step_label y=total_events swapXY=true sort=false yAxisTitle="Events"/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Recovery code backup rate / week (filtered)</h3>
  <BarChart data={_w3_backup_rate_weekly} x=week_start y=backup_pct yAxisTitle="Backup %" yFmt=num2/>
</div>
<div>
  <h3 class="subsection-heading">Wallet creation: success vs failure / week (filtered)</h3>
  <BarChart data={_w3_creation_result_weekly} x=week_start y=events series=result type=stacked yAxisTitle="Events"/>
</div>
</Grid>

<h3 class="subsection-heading">Onboarding conversion · Unique users · Lifetime</h3>
<BarChart data={_w3_funnel_create} x=step_label y=unique_users swapXY=true sort=false yAxisTitle="Unique users"/>

<h2 class="section-heading">Retention · 7D first-transaction · Lifetime cohorts</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">7D first-txn retention by cohort week (%)</h3>
  <BarChart data={_w3_retention_7d} x=cohort_week y=retention_pct yAxisTitle="Retention %" yFmt=num2/>
</div>
<div>
  <h3 class="subsection-heading">Cohort size (creators per week)</h3>
  <BarChart data={_w3_retention_7d} x=cohort_week y=creators yAxisTitle="Creators"/>
</div>
</Grid>

<DataTable data={_w3_retention_7d} rows=10>
  <Column id=cohort_week  title="Cohort week" fmt="mmm d, yyyy"/>
  <Column id=creators     title="Creators"    fmt=num0/>
  <Column id=retained_7d  title="Retained 7D" fmt=num0/>
  <Column id=retention_pct title="Retention %" fmt=num2/>
</DataTable>

<h2 class="section-heading">Chain &amp; wallet type mix · Lifetime</h2>

<Grid cols=3>
<div>
  <h3 class="subsection-heading">Volume by chain (USD)</h3>
  <BarChart data={_w3_chain_volume} x=chain_name y=volume_usd swapXY=true yAxisTitle="USD" yFmt=usd0/>
</div>
<div>
  <h3 class="subsection-heading">Swap count by chain</h3>
  <BarChart data={_w3_chain_count} x=chain_name y=swap_count swapXY=true yAxisTitle="Swaps"/>
</div>
<div>
  <h3 class="subsection-heading">Wallet type — signing activity</h3>
  <BarChart data={_w3_wallet_type_mix} x=wallet_tag_label y=signing_events swapXY=true yAxisTitle="Signing events"/>
</div>
</Grid>

<h2 class="section-heading">Platform distribution · Lifetime</h2>

<BarChart data={_w3_platform_mix} x=platform_label y=users swapXY=true sort=false yAxisTitle="Distinct users"/>

<details class="mt-6 border-t border-gray-200 pt-4">
<summary class="cursor-pointer text-sm font-semibold text-gray-700 hover:text-gray-600 select-none py-2">Legacy 30-day funnel (engaged-users-only)</summary>

<div class="mt-3">
  <Grid cols=2>
    <BigValue data={_wallet_completed} value=wallets_real_users title="Wallets (real users, 30d)" fmt=num0/>
    <BigValue data={_wallet_completed} value=wallets_total      title="Wallets (total incl. campaigns, 30d)" fmt=num0/>
  </Grid>
  <BarChart data={_wallet_funnel} x=step y=unique_devices swapXY=true title="Onboarding funnel (engaged users only, 30d)"/>
</div>

</details>
