---
title: Herond Wallet
sidebar_position: 2
max_width: 1400
hide_title: true
---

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
  // Monthly aggregation: default to ~6 months so multiple bars show out of the box.
  inputsStore.update(v => v?.range ? v : ({
    ...v,
    range: { start: isoDateNDaysAgo(182), end: isoDateNDaysAgo(0) }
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
    FROM herond_us.wallet_backup_monthly
  ),
  retention AS (
    -- last full cohort with ≥100 creators (skip current partial month + tiny early months)
    SELECT retention_pct / 100.0 AS retention_rate, creators AS cohort_size, cohort_month
    FROM herond_us.wallet_retention_7d
    WHERE creators >= 100
    ORDER BY cohort_month DESC
    LIMIT 1 OFFSET 1
  ),
  wt AS (
    SELECT
      SUM(signing_events) AS total_signing_tagged,
      SUM(CASE WHEN wallet_tag = 'keyless' THEN signing_events END) AS keyless_signing
    FROM herond_us.wallet_type_mix
  ),
  mau_latest AS (
    SELECT mau AS latest_full_mau, month_start AS latest_full_mau_month
    FROM herond_us.wallet_active_users_monthly
    WHERE mau IS NOT NULL
    ORDER BY month_start DESC
    LIMIT 1 OFFSET 1
  )
SELECT
  b.backup_rate,
  b.lifetime_created,
  b.lifetime_backed_up,
  r.retention_rate,
  r.cohort_size       AS retention_cohort_size,
  r.cohort_month      AS retention_cohort_month,
  (wt.keyless_signing * 1.0) / NULLIF(wt.total_signing_tagged, 0) AS keyless_share,
  m.latest_full_mau,
  m.latest_full_mau_month
FROM backup b, retention r, wt, mau_latest m
```

```_w3_signing_monthly
SELECT month_start, signing_monthly, signing_cumul
FROM herond_us.wallet_signing_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY month_start
```

```_w3_new_wallets_monthly
SELECT month_start, new_wallets
FROM herond_us.wallet_new_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY month_start
```

```_w3_volume_monthly
SELECT month_start, volume_total_usd, volume_uniswap_usd, volume_events_usd
FROM herond_us.wallet_volume_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY month_start
```

```_w3_swap_rate_monthly
SELECT month_start, succ, fail, initiated, success_rate
FROM herond_us.wallet_swap_rate_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY month_start
```

```_w3_swap_results_monthly
SELECT month_start, 'Success' AS result, succ AS events
FROM herond_us.wallet_swap_rate_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT month_start, 'Failed', fail
FROM herond_us.wallet_swap_rate_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY month_start, result
```

```_w3_mau_monthly
SELECT month_start, mau
FROM herond_us.wallet_active_users_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY month_start
```

```_w3_creation_result_monthly
SELECT month_start, 'Success' AS result, success_events AS events
FROM herond_us.wallet_creation_result_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT month_start, 'Failed', fail_events
FROM herond_us.wallet_creation_result_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY month_start, result
```

```_w3_backup_rate_monthly
SELECT month_start, created, backed_up, backup_pct
FROM herond_us.wallet_backup_monthly
WHERE month_start BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY month_start
```

```_w3_retention_7d
-- LIFETIME — not range-filtered. Cohort analysis loses meaning when sliced by an arbitrary window.
SELECT cohort_month, creators, retained_7d, retention_pct
FROM herond_us.wallet_retention_7d
ORDER BY cohort_month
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

<h2 class="section-heading">Lifetime KPIs · Since Nov 2025</h2>

<Grid cols=4>
  <BigValue data={_w3_lifetime_totals}    value=total_wallets        title="Total wallets activated" fmt=num0/>
  <BigValue data={_w3_lifetime_totals}    value=total_signing        title="Cumulative signing events" fmt=num0/>
  <BigValue data={_w3_lifetime_totals}    value=total_volume_usd     title="Total trading volume" fmt=usd0/>
  <BigValue data={_w3_lifetime_breakdown} value=latest_full_mau      title="MAU (latest full month)" fmt=num0/>
</Grid>

<h2 class="section-heading">Critical signals · Lifetime</h2>

<Grid cols=3>
  <BigValue data={_w3_lifetime_breakdown} value=backup_rate    title="Recovery code backup rate" fmt=pct2/>
  <BigValue data={_w3_lifetime_breakdown} value=retention_rate title="7D first-txn retention (last cohort)" fmt=pct2/>
  <BigValue data={_w3_lifetime_breakdown} value=keyless_share  title="Keyless share of signing" fmt=pct1/>
</Grid>

<div class="flex items-center flex-wrap gap-2 mt-8 mb-2">
  <span class="text-xs uppercase tracking-wider text-gray-500 font-semibold mr-2">Filter monthly charts below</span>
  <DateRange name=range_draft defaultValue="Last 6 Months" presetRanges={['Last 30 Days', 'Last 90 Days', 'Last 6 Months', 'Last 12 Months']}/>
  <button class="apply-btn" on:click={applyRange} disabled={!hasPending}>Apply</button>
</div>

<h2 class="section-heading">Core trends · Filtered by date range</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Signing events / month</h3>
  <BarChart data={_w3_signing_monthly} x=month_start y=signing_monthly yAxisTitle="Monthly signings"/>
</div>
<div>
  <h3 class="subsection-heading">New wallets created / month</h3>
  <BarChart data={_w3_new_wallets_monthly} x=month_start y=new_wallets yAxisTitle="Distinct creators"/>
</div>
</Grid>

<h2 class="section-heading">Trading activity · Filtered by date range</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Monthly trading volume (USD)</h3>
  <BarChart data={_w3_volume_monthly} x=month_start y=volume_total_usd yAxisTitle="USD" yFmt=usd0/>
</div>
<div>
  <h3 class="subsection-heading">Swap success rate / month</h3>
  <BarChart data={_w3_swap_rate_monthly} x=month_start y=success_rate yAxisTitle="Success %" yFmt=num1 yMin=0 yMax=100/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Swap results — success vs failure (stacked)</h3>
  <BarChart data={_w3_swap_results_monthly} x=month_start y=events series=result type=stacked yAxisTitle="Confirmed swaps"/>
</div>
<div>
  <h3 class="subsection-heading">Monthly active users (any event)</h3>
  <LineChart data={_w3_mau_monthly} x=month_start y=mau yAxisTitle="Distinct users"/>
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
  <h3 class="subsection-heading">Recovery code backup rate / month</h3>
  <BarChart data={_w3_backup_rate_monthly} x=month_start y=backup_pct yAxisTitle="Backup %" yFmt=num2/>
</div>
<div>
  <h3 class="subsection-heading">Wallet creation: success vs failure / month</h3>
  <BarChart data={_w3_creation_result_monthly} x=month_start y=events series=result type=stacked yAxisTitle="Events"/>
</div>
</Grid>

<h3 class="subsection-heading">Onboarding conversion · Unique users · Lifetime</h3>
<BarChart data={_w3_funnel_create} x=step_label y=unique_users swapXY=true sort=false yAxisTitle="Unique users"/>

<h2 class="section-heading">Retention · 7D first-txn rate by cohort (lifetime)</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">7D first-txn retention by cohort month (%)</h3>
  <BarChart data={_w3_retention_7d} x=cohort_month y=retention_pct yAxisTitle="Retention %" yFmt=num2/>
</div>
<div>
  <h3 class="subsection-heading">Cohort size (creators per month)</h3>
  <BarChart data={_w3_retention_7d} x=cohort_month y=creators yAxisTitle="Creators"/>
</div>
</Grid>

<DataTable data={_w3_retention_7d} rows=10>
  <Column id=cohort_month  title="Cohort month" fmt="mmm yyyy"/>
  <Column id=creators      title="Creators"     fmt=num0/>
  <Column id=retained_7d   title="Retained 7D"  fmt=num0/>
  <Column id=retention_pct title="Retention %"  fmt=num2/>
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
