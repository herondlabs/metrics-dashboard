---
title: Herond Browser
sidebar_position: 1
max_width: 1400
hide_title: true
---

<style>
  :global(.px-6.sm\:px-8.md\:px-12) {
    padding-left: 1rem !important;
    padding-right: 1rem !important;
  }

  /* Header title — Evidence default is text-sm (14px); bump to look proportional */
  :global(header a[href="/"]) {
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  /* Level 1: page section headings — accent bar + heading color (theme-adaptive) */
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

  /* Level 2: subsection / chart-group label — uppercase eyebrow */
  :global(.subsection-heading) {
    font-size: 0.75rem;
    font-weight: 600;
    color: hsl(var(--twc-base-content-muted));
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-top: 1rem;
    margin-bottom: 0.5rem;
  }

  /* Level 3: column / mini-card label — centered, bordered, uppercase */
  :global(.column-heading) {
    font-size: 0.8125rem;
    font-weight: 700;
    color: hsl(var(--twc-base-content));
    text-align: center;
    padding-bottom: 0.5rem;
    margin-bottom: 0.75rem;
    border-bottom: 1px solid hsl(var(--twc-base-300));
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  /* Level 3 strong variant: top-level group label (Total/Desktop/Mobile) */
  :global(.group-heading) {
    font-size: 0.9375rem;
    font-weight: 700;
    color: hsl(var(--twc-base-heading));
    text-align: center;
    padding-bottom: 0.5rem;
    margin-bottom: 1rem;
    border-bottom: 2px solid hsl(var(--twc-base-content-muted));
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  /* Inline hover-info icon, designed to sit at end of a heading */
  :global(.info-icon) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.125rem;
    height: 1.125rem;
    margin-left: 0.5rem;
    border-radius: 9999px;
    background: hsl(var(--twc-base-300));
    color: hsl(var(--twc-base-content));
    font-size: 0.7rem;
    font-weight: 700;
    vertical-align: middle;
    cursor: help;
    text-transform: none;
    letter-spacing: 0;
  }
  :global(.info-icon.amber) {
    background: #fcd34d;
    color: #78350f;
    border: 1px solid #f59e0b;
  }
  :global(.info-tooltip) {
    visibility: hidden;
    position: absolute;
    left: 1.5rem;
    top: 1.4rem;
    z-index: 50;
    width: 24rem;
    background: hsl(var(--twc-base-100));
    border: 1px solid hsl(var(--twc-base-300));
    border-radius: 0.5rem;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.06);
    padding: 1rem;
    font-size: 0.875rem;
    font-weight: 400;
    color: hsl(var(--twc-base-content));
    line-height: 1.5;
    text-transform: none;
    letter-spacing: 0;
    text-align: left;
  }
  :global(.info-tooltip.amber) {
    border-color: #fbbf24;
  }
  :global(.info-wrap:hover .info-tooltip) {
    visibility: visible;
  }

  /* BigValue scorecard styling — wraps Evidence's plain BigValue in a polished card */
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
    min-height: 4.75rem;         /* reserve space so async comparison doesn't shift layout */
    overflow: hidden;
  }
  :global(.pt-2.pb-3.pl-0.mr-3:hover) {
    box-shadow: 0 4px 10px rgba(15, 23, 42, 0.06);
    border-color: hsl(var(--twc-base-content-muted));
  }

  /* BigValue title — small uppercase eyebrow */
  :global(.pt-2.pb-3.pl-0.mr-3 > p.text-sm) {
    font-size: 0.7rem !important;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: hsl(var(--twc-base-content-muted)) !important;
    font-weight: 600;
    line-height: 1.2 !important;
    margin-bottom: 0.25rem;
  }

  /* BigValue main value — much larger, bolder, tracked-tight */
  :global(.pt-2.pb-3.pl-0.mr-3 > div.text-xl) {
    font-size: 1.875rem !important;
    font-weight: 700 !important;
    margin-top: 0.4rem !important;
    line-height: 1.05;
    color: hsl(var(--twc-base-heading));
    letter-spacing: -0.02em;
  }

  /* BigValue comparison (WoW arrow + value) — smaller, muted */
  :global(.pt-2.pb-3.pl-0.mr-3 > p.text-xs) {
    font-size: 0.75rem;
    margin-top: 0.5rem !important;
    font-weight: 500;
  }

  /* Reset card styling when BigValue is inside a grouped column.
     Detected by: parent div has a sibling .group-heading or .column-heading. */
  :global(div:has(> .group-heading) > .pt-2.pb-3.pl-0.mr-3),
  :global(div:has(> .column-heading) > .pt-2.pb-3.pl-0.mr-3) {
    background: transparent !important;
    border: 0 !important;
    border-radius: 0 !important;
    padding: 0.35rem 0 !important;
    box-shadow: none !important;
    margin: 0 0 0.25rem !important;
  }
  :global(div:has(> .group-heading) > .pt-2.pb-3.pl-0.mr-3:hover),
  :global(div:has(> .column-heading) > .pt-2.pb-3.pl-0.mr-3:hover) {
    transform: none;
    box-shadow: none;
    border-color: transparent !important;
  }
  /* Grouped scorecards use a smaller value font (list style, not standalone card) */
  :global(div:has(> .group-heading) > .pt-2.pb-3.pl-0.mr-3 > div.text-xl),
  :global(div:has(> .column-heading) > .pt-2.pb-3.pl-0.mr-3 > div.text-xl) {
    font-size: 1.375rem !important;
    margin-top: 0.15rem !important;
  }
  /* Tighter title within grouped scorecards too */
  :global(div:has(> .group-heading) > .pt-2.pb-3.pl-0.mr-3 > p.text-sm),
  :global(div:has(> .column-heading) > .pt-2.pb-3.pl-0.mr-3 > p.text-sm) {
    font-size: 0.65rem !important;
    margin-bottom: 0 !important;
  }

  /* Apply button styling */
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
  :global(.apply-btn:hover) {
    filter: brightness(1.1);
  }
  :global(.apply-btn:disabled) {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>

<script>
  import { getInputContext } from '@evidence-dev/sdk/utils/svelte';
  const inputsStore = getInputContext();

  function isoDateNDaysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  }

  // Synchronously seed `range` BEFORE queries read inputs.range.
  // Without this, queries race the DateRange initialization and stay unresolved.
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

```_total_kpi
WITH m AS (SELECT * FROM herond_apac.mobile_scorecards_wow),
     d AS (SELECT * FROM herond_us.desktop_scorecards_wow)
SELECT
  m.mau + d.mau AS total_mau,
  (m.wau + d.wau - m.wau_prev_week - d.wau_prev_week) * 1.0
    / NULLIF(m.wau_prev_week + d.wau_prev_week, 0) AS wow_growth
FROM m, d
```

```_stickiness_kpi
SELECT dau * 1.0 / NULLIF(mau, 0) AS dau_mau_ratio
FROM herond_apac.mobile_scorecards_wow
```

```_retention_kpi
SELECT SUM(d1_rate * cohort_size) / NULLIF(SUM(cohort_size), 0) AS d1_rate
FROM herond_apac.mobile_retention_cohort
WHERE cohort_age_days BETWEEN 2 AND 8
```

```_downloads_kpi
SELECT total_downloads FROM herond_us.desktop_downloads_total
```

```_mobile_scorecards
SELECT
  dau, dau_android, dau_ios,
  wau, wau_android, wau_ios,
  mau, mau_android, mau_ios,
  dau * 1.0 / NULLIF(wau, 0) AS dau_wau_ratio
FROM herond_apac.mobile_scorecards_wow
```

```_desktop_scorecards
SELECT
  dau, dau_windows, dau_macos,
  wau, wau_windows, wau_macos,
  mau, mau_windows, mau_macos,
  dau * 1.0 / NULLIF(wau, 0) AS dau_wau_ratio
FROM herond_us.desktop_scorecards_wow
```

```_total_scorecards
WITH m AS (SELECT * FROM herond_apac.mobile_scorecards_wow),
     d AS (SELECT * FROM herond_us.desktop_scorecards_wow)
SELECT
  m.dau + d.dau AS dau,
  m.wau + d.wau AS wau,
  m.mau + d.mau AS mau,
  (m.dau + d.dau) * 1.0 / NULLIF(m.wau + d.wau, 0) AS dau_wau_ratio
FROM m, d
```

```_dau_trend_mobile
SELECT date, 'Android' AS platform, dau_android AS dau
FROM herond_apac.mobile_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT date, 'iOS', dau_ios
FROM herond_apac.mobile_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date, platform
```

```_dau_trend_desktop
SELECT date, 'Windows' AS platform, dau_windows AS dau
FROM herond_us.desktop_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT date, 'macOS', dau_macos
FROM herond_us.desktop_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date, platform
```

```_new_user_trend_mobile
SELECT date, 'Android' AS platform, new_users_android AS new_users
FROM herond_apac.mobile_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT date, 'iOS', new_users_ios
FROM herond_apac.mobile_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date, platform
```

```_new_user_trend_desktop
SELECT date, 'Windows' AS platform, new_users_windows AS new_users
FROM herond_us.desktop_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT date, 'macOS', new_users_macos
FROM herond_us.desktop_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date, platform
```

```_geo
SELECT country, users, pct_share FROM herond_apac.mobile_geo_top
```

```_country_users
SELECT country, os, users FROM herond_apac.mobile_country_users_top10 ORDER BY users DESC
```

```_brands
SELECT brand, users FROM herond_apac.mobile_brands_top5 ORDER BY users DESC
```

```_language
SELECT language, users FROM herond_apac.mobile_language_users ORDER BY users DESC
```

```_os_distribution
SELECT os, users FROM herond_apac.mobile_os_distribution ORDER BY users DESC
```

```_device_category
SELECT category, users FROM herond_apac.mobile_device_category ORDER BY users DESC
```

```_os_version_distribution
SELECT os, os_version, users FROM herond_apac.mobile_os_version_users ORDER BY os, users DESC
```

```_app_version
WITH ranked AS (
  SELECT app_version, users, ROW_NUMBER() OVER (ORDER BY users DESC) AS rn
  FROM herond_apac.mobile_app_version_users
),
labeled AS (
  SELECT CASE WHEN rn <= 7 THEN app_version ELSE 'Others' END AS app_version, users, rn FROM ranked
)
SELECT app_version, SUM(users) AS users FROM labeled GROUP BY app_version ORDER BY MIN(rn)
```

```_d1_android
SELECT AVG(d1_rate) AS d1_rate FROM herond_apac.mobile_retention_cohort
WHERE platform = 'Android' AND cohort_age_days BETWEEN 2 AND 8
```

```_d1_ios
SELECT AVG(d1_rate) AS d1_rate FROM herond_apac.mobile_retention_cohort
WHERE platform = 'iOS' AND cohort_age_days BETWEEN 2 AND 8
```

```_d1_windows
SELECT AVG(d1_rate) AS d1_rate FROM herond_us.desktop_retention_cohort
WHERE platform = 'Windows' AND cohort_age_days BETWEEN 2 AND 8
```

```_d1_macos
SELECT AVG(d1_rate) AS d1_rate FROM herond_us.desktop_retention_cohort
WHERE platform = 'macOS' AND cohort_age_days BETWEEN 2 AND 8
```

```_mobile_d1_trend
SELECT cohort_date, platform, d1_rate
FROM herond_apac.mobile_retention_cohort
WHERE cohort_date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY cohort_date, platform
```

```_desktop_d1_trend
SELECT cohort_date, platform, d1_rate
FROM herond_us.desktop_retention_cohort
WHERE cohort_date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY cohort_date, platform
```

```_mobile_cohort_weekly
SELECT
  cohort_week,
  SUM(cohort_size) AS cohort_size,
  SUM(week_0_rate * cohort_size) / NULLIF(SUM(CASE WHEN week_0_rate IS NOT NULL THEN cohort_size ELSE 0 END), 0) AS week_0_rate,
  SUM(week_1_rate * cohort_size) / NULLIF(SUM(CASE WHEN week_1_rate IS NOT NULL THEN cohort_size ELSE 0 END), 0) AS week_1_rate,
  SUM(week_2_rate * cohort_size) / NULLIF(SUM(CASE WHEN week_2_rate IS NOT NULL THEN cohort_size ELSE 0 END), 0) AS week_2_rate,
  SUM(week_3_rate * cohort_size) / NULLIF(SUM(CASE WHEN week_3_rate IS NOT NULL THEN cohort_size ELSE 0 END), 0) AS week_3_rate
FROM herond_apac.mobile_retention_cohort_weekly
GROUP BY cohort_week ORDER BY cohort_week DESC LIMIT 10
```

```_desktop_cohort_weekly
SELECT
  cohort_week,
  SUM(cohort_size) AS cohort_size,
  SUM(week_0_rate * cohort_size) / NULLIF(SUM(CASE WHEN week_0_rate IS NOT NULL THEN cohort_size ELSE 0 END), 0) AS week_0_rate,
  SUM(week_1_rate * cohort_size) / NULLIF(SUM(CASE WHEN week_1_rate IS NOT NULL THEN cohort_size ELSE 0 END), 0) AS week_1_rate,
  SUM(week_2_rate * cohort_size) / NULLIF(SUM(CASE WHEN week_2_rate IS NOT NULL THEN cohort_size ELSE 0 END), 0) AS week_2_rate,
  SUM(week_3_rate * cohort_size) / NULLIF(SUM(CASE WHEN week_3_rate IS NOT NULL THEN cohort_size ELSE 0 END), 0) AS week_3_rate
FROM herond_us.desktop_retention_cohort_weekly
GROUP BY cohort_week ORDER BY cohort_week DESC LIMIT 10
```

```_avg_android
SELECT AVG(sessions_per_dau) AS sessions_per_dau, AVG(median_engagement_sec) AS median_engagement_sec
FROM herond_apac.mobile_engagement_daily WHERE platform = 'Android'
```

```_avg_ios
SELECT AVG(sessions_per_dau) AS sessions_per_dau, AVG(median_engagement_sec) AS median_engagement_sec
FROM herond_apac.mobile_engagement_daily WHERE platform = 'iOS'
```

```_avg_windows
SELECT AVG(sessions_per_dau) AS sessions_per_dau, AVG(median_engagement_sec) AS median_engagement_sec
FROM herond_us.desktop_engagement_daily WHERE platform = 'Windows'
```

```_avg_macos
SELECT AVG(sessions_per_dau) AS sessions_per_dau, AVG(median_engagement_sec) AS median_engagement_sec
FROM herond_us.desktop_engagement_daily WHERE platform = 'macOS'
```

```_mobile_engagement
SELECT date, platform, sessions_per_dau, median_engagement_sec
FROM herond_apac.mobile_engagement_daily
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date, platform
```

```_desktop_engagement
SELECT date, platform, sessions_per_dau, median_engagement_sec
FROM herond_us.desktop_engagement_daily
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date, platform
```

```_downloads_daily
SELECT date, downloads FROM herond_us.desktop_downloads_daily
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date
```

```_version_by_platform
SELECT platform_group, browser_version, downloads FROM herond_us.desktop_downloads_by_version
ORDER BY platform_group, downloads DESC
```

```_platform_share
SELECT platform_group, SUM(downloads) AS downloads
FROM herond_us.desktop_downloads_by_version
GROUP BY platform_group ORDER BY downloads DESC
```

```_wallet_completed
SELECT wallets_total, wallets_real_users FROM herond_us.wallet_completed_total
```

```_wallet_funnel
SELECT step, unique_devices FROM herond_us.wallet_funnel
```

<h2 class="section-heading">
  Headline KPIs<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip"><strong>DAU/MAU</strong> measures how many of the month's users open the browser on a given day.<br/><br/><strong>D1 retention</strong> is the share of new installs that return the next day. The current figure includes campaign-driven devices and does not yet isolate organic users.</span></span>
</h2>

<Grid cols=4>
  <BigValue data={_total_kpi} value=total_mau comparison=wow_growth comparisonFmt=pct1 comparisonTitle="WoW" title="Total MAU" fmt=num0/>
  <BigValue data={_stickiness_kpi} value=dau_mau_ratio title="Mobile DAU/MAU" fmt=pct1/>
  <BigValue data={_retention_kpi} value=d1_rate title="Mobile D1 retention" fmt=pct1/>
  <BigValue data={_downloads_kpi} value=total_downloads title="Desktop downloads (30d)" fmt=num0/>
</Grid>

<h2 class="section-heading">Platform totals</h2>

<Grid cols=3>

<div>
  <h3 class="group-heading">Total</h3>
  <BigValue data={_total_scorecards} value=dau title="DAU" fmt=num0/>
  <BigValue data={_total_scorecards} value=wau title="WAU" fmt=num0/>
  <BigValue data={_total_scorecards} value=mau title="MAU" fmt=num0/>
  <BigValue data={_total_scorecards} value=dau_wau_ratio title="DAU/WAU" fmt=num2/>
</div>

<div>
  <h3 class="group-heading">Desktop</h3>
  <BigValue data={_desktop_scorecards} value=dau title="DAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=wau title="WAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=mau title="MAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=dau_wau_ratio title="DAU/WAU" fmt=num2/>
</div>

<div>
  <h3 class="group-heading">Mobile</h3>
  <BigValue data={_mobile_scorecards} value=dau title="DAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=wau title="WAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=mau title="MAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=dau_wau_ratio title="DAU/WAU" fmt=num2/>
</div>

</Grid>

<h2 class="section-heading">Per-platform breakdown</h2>

<Grid cols=4>

<div>
  <h4 class="column-heading">Android</h4>
  <BigValue data={_mobile_scorecards} value=dau_android title="DAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=wau_android title="WAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=mau_android title="MAU" fmt=num0/>
</div>

<div>
  <h4 class="column-heading">iOS</h4>
  <BigValue data={_mobile_scorecards} value=dau_ios title="DAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=wau_ios title="WAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=mau_ios title="MAU" fmt=num0/>
</div>

<div>
  <h4 class="column-heading">Windows</h4>
  <BigValue data={_desktop_scorecards} value=dau_windows title="DAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=wau_windows title="WAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=mau_windows title="MAU" fmt=num0/>
</div>

<div>
  <h4 class="column-heading">macOS</h4>
  <BigValue data={_desktop_scorecards} value=dau_macos title="DAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=wau_macos title="WAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=mau_macos title="MAU" fmt=num0/>
</div>

</Grid>

<div class="flex items-center flex-wrap gap-2 mt-8 mb-2">
  <span class="text-xs uppercase tracking-wider text-gray-500 font-semibold mr-2">Filter charts below</span>
  <DateRange name=range_draft defaultValue="Last 30 Days" presetRanges={['Last 7 Days', 'Last 30 Days', 'Last 90 Days']}/>
  <button class="apply-btn" on:click={applyRange} disabled={!hasPending}>Apply</button>
</div>

<Tabs fullWidth=true>

<Tab label="Growth" id="growth">

Daily active users across platforms over the selected range.

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Mobile DAU</h3>
  <LineChart data={_dau_trend_mobile} x=date y=dau series=platform yAxisTitle="DAU"/>
</div>
<div>
  <h3 class="subsection-heading">Desktop DAU</h3>
  <LineChart data={_dau_trend_desktop} x=date y=dau series=platform yAxisTitle="DAU"/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Mobile new users</h3>
  <LineChart data={_new_user_trend_mobile} x=date y=new_users series=platform yAxisTitle="New users"/>
</div>
<div>
  <h3 class="subsection-heading">Desktop new users</h3>
  <LineChart data={_new_user_trend_desktop} x=date y=new_users series=platform yAxisTitle="New users"/>
</div>
</Grid>

</Tab>

<Tab label="Audience" id="audience">

Top markets by mobile monthly active users, last 30 days.

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Top 10 markets</h3>
  <BarChart data={_geo} x=country y=users swapXY=true/>
</div>
<div>
  <h3 class="subsection-heading">Top 10 markets (Android vs iOS)</h3>
  <BarChart data={_country_users} x=country y=users series=os swapXY=true/>
</div>
</Grid>

<DataTable data={_geo}>
  <Column id=country/>
  <Column id=users title="MAU" fmt=num0/>
  <Column id=pct_share title="% share" fmt=num1/>
</DataTable>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Top 5 device brands</h3>
  <BarChart data={_brands} x=brand y=users swapXY=true/>
</div>
<div>
  <h3 class="subsection-heading">Top 10 languages</h3>
  <BarChart data={_language} x=language y=users swapXY=true/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">OS distribution</h3>
  <BarChart data={_os_distribution} x=os y=users swapXY=true/>
</div>
<div>
  <h3 class="subsection-heading">Device category</h3>
  <BarChart data={_device_category} x=category y=users swapXY=true/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">OS version (stacked)</h3>
  <BarChart data={_os_version_distribution} x=os y=users series=os_version type=stacked/>
</div>
<div>
  <h3 class="subsection-heading">App version adoption</h3>
  <BarChart data={_app_version} x=app_version y=users sort=false/>
</div>
</Grid>

</Tab>

<Tab label="Retention" id="retention">

D1 retention averages cohorts aged 2 to 8 days, which smooths day-to-day noise. Mobile D1 includes campaign-driven installs and does not yet isolate organic users. Desktop figures swing more because the sample is small.

<Grid cols=4>
  <BigValue data={_d1_android} value=d1_rate title="Android D1" fmt=pct1/>
  <BigValue data={_d1_ios} value=d1_rate title="iOS D1" fmt=pct1/>
  <BigValue data={_d1_windows} value=d1_rate title="Windows D1" fmt=pct1/>
  <BigValue data={_d1_macos} value=d1_rate title="macOS D1" fmt=pct1/>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Mobile D1 by cohort date</h3>
  <LineChart data={_mobile_d1_trend} x=cohort_date y=d1_rate series=platform yAxisTitle="D1" yFmt=pct1/>
</div>
<div>
  <h3 class="subsection-heading">Desktop D1 by cohort date</h3>
  <LineChart data={_desktop_d1_trend} x=cohort_date y=d1_rate series=platform yAxisTitle="D1" yFmt=pct1/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Mobile weekly cohort</h3>
  <DataTable data={_mobile_cohort_weekly} rows=10>
    <Column id=cohort_week title="Cohort week" fmt="mmm d, yyyy"/>
    <Column id=week_0_rate title="Week 0" fmt=pct2/>
    <Column id=week_1_rate title="Week 1" fmt=pct2/>
    <Column id=week_2_rate title="Week 2" fmt=pct2/>
    <Column id=week_3_rate title="Week 3" fmt=pct2/>
  </DataTable>
</div>
<div>
  <h3 class="subsection-heading">Desktop weekly cohort</h3>
  <DataTable data={_desktop_cohort_weekly} rows=10>
    <Column id=cohort_week title="Cohort week" fmt="mmm d, yyyy"/>
    <Column id=week_0_rate title="Week 0" fmt=pct2/>
    <Column id=week_1_rate title="Week 1" fmt=pct2/>
    <Column id=week_2_rate title="Week 2" fmt=pct2/>
    <Column id=week_3_rate title="Week 3" fmt=pct2/>
  </DataTable>
</div>
</Grid>

</Tab>

<Tab label="Engagement" id="engagement">

Sessions per day and median time spent, by platform. Mobile is measured precisely via Firebase; Desktop sessions are estimated.<span class="relative inline-block info-wrap"><span class="info-icon amber">!</span><span class="info-tooltip amber"><strong>Sessions / DAU</strong> on Desktop is an <strong>estimate</strong>. The desktop tracker does not yet record individual sessions accurately, so the page uses the total count of "engagement events" as a proxy.<br/><br/>Mobile is accurate because Firebase records session_id in full.<br/><br/>Use the Desktop numbers to read direction over time; do not compare them directly against Mobile.</span></span>

<Grid cols=4>
<div>
  <h4 class="column-heading">Android</h4>
  <BigValue data={_avg_android} value=sessions_per_dau title="Sessions / DAU" fmt=num2/>
  <BigValue data={_avg_android} value=median_engagement_sec title="Median engagement (sec)" fmt=num2/>
</div>
<div>
  <h4 class="column-heading">iOS</h4>
  <BigValue data={_avg_ios} value=sessions_per_dau title="Sessions / DAU" fmt=num2/>
  <BigValue data={_avg_ios} value=median_engagement_sec title="Median engagement (sec)" fmt=num2/>
</div>
<div>
  <h4 class="column-heading">Windows</h4>
  <BigValue data={_avg_windows} value=sessions_per_dau title="Sessions / DAU" fmt=num2/>
  <BigValue data={_avg_windows} value=median_engagement_sec title="Median engagement (sec)" fmt=num2/>
</div>
<div>
  <h4 class="column-heading">macOS</h4>
  <BigValue data={_avg_macos} value=sessions_per_dau title="Sessions / DAU" fmt=num2/>
  <BigValue data={_avg_macos} value=median_engagement_sec title="Median engagement (sec)" fmt=num2/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Mobile sessions / DAU</h3>
  <LineChart data={_mobile_engagement} x=date y=sessions_per_dau series=platform yAxisTitle="Sessions / DAU"/>
</div>
<div>
  <h3 class="subsection-heading">Desktop sessions / DAU (estimate)</h3>
  <LineChart data={_desktop_engagement} x=date y=sessions_per_dau series=platform yAxisTitle="Sessions / DAU"/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Mobile median engagement (sec)</h3>
  <LineChart data={_mobile_engagement} x=date y=median_engagement_sec series=platform yAxisTitle="Seconds"/>
</div>
<div>
  <h3 class="subsection-heading">Desktop median engagement (sec)</h3>
  <LineChart data={_desktop_engagement} x=date y=median_engagement_sec series=platform yAxisTitle="Seconds"/>
</div>
</Grid>

</Tab>

<Tab label="Web3" id="web3">

Wallets created in the last 30 days. "Real users" counts only devices that opened the browser; "Total" counts everyone, including campaign-only installs.<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">The funnel counts only devices that opened the browser at least once within the last 30 days. Devices that participated only in airdrop campaigns and never returned are excluded.<br/><br/>Additional metrics such as swap volume and sign-in will follow once the tracking pipeline is complete.</span></span>

<Grid cols=2>
  <BigValue data={_wallet_completed} value=wallets_real_users title="Wallets (real users, 30 days)" fmt=num0/>
  <BigValue data={_wallet_completed} value=wallets_total title="Wallets (total incl. campaigns, 30 days)" fmt=num0/>
</Grid>

<BarChart data={_wallet_funnel} x=step y=unique_devices swapXY=true title="Onboarding funnel (engaged users only)"/>

</Tab>

<Tab label="Downloads" id="downloads">

<Grid cols=2>
  <BigValue data={_downloads_kpi} value=total_downloads title="Total downloads (30 days)" fmt=num0/>
  <LineChart data={_downloads_daily} x=date y=downloads yAxisTitle="Downloads" title="Downloads per day"/>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Version adoption by platform</h3>
  <BarChart data={_version_by_platform} x=platform_group y=downloads series=browser_version type=stacked swapXY=true/>
</div>
<div>
  <h3 class="subsection-heading">Platform share</h3>
  <BarChart data={_platform_share} x=platform_group y=downloads swapXY=true/>
</div>
</Grid>

</Tab>

</Tabs>

{#if false}
<!-- Roadmap Q3 2026 section hidden. Reactivate by removing the {#if false}/{/if} wrapper. -->
<details class="my-6">
<summary class="cursor-pointer text-xl font-bold text-gray-900 hover:text-gray-600 select-none py-2">Roadmap Q3 2026</summary>

<div class="mt-4">
<Grid cols=3>

<div class="rounded-lg bg-gray-100 p-6 h-full">
  <span class="inline-block px-2 py-1 text-xs font-medium bg-gray-300 text-gray-700 rounded-full mb-3">Coming Q3</span>
  <h3 class="text-lg font-semibold mb-2">Privacy & Shield</h3>
  <p class="text-sm text-gray-600">The number of ads and trackers blocked by Shield in each browsing session. Awaiting instrumentation of the <code>shield_blocked</code> event on desktop; numbers will be available after the Q3 launch.</p>
</div>

<div class="rounded-lg bg-gray-100 p-6 h-full">
  <span class="inline-block px-2 py-1 text-xs font-medium bg-gray-300 text-gray-700 rounded-full mb-3">Coming Q3</span>
  <h3 class="text-lg font-semibold mb-2">Cross-platform Sync</h3>
  <p class="text-sm text-gray-600">Share of users syncing data between mobile and desktop. Pending the Sync feature GA and cross-platform user identification via <code>Firebase.setUserId</code>.</p>
</div>

<div class="rounded-lg bg-gray-100 p-6 h-full">
  <span class="inline-block px-2 py-1 text-xs font-medium bg-gray-300 text-gray-700 rounded-full mb-3">Coming Q3</span>
  <h3 class="text-lg font-semibold mb-2">Earn engagement</h3>
  <p class="text-sm text-gray-600">Engagement with quests and reward points. Pending the Earn feature launch alongside tracking events such as <code>quest_complete</code> and <code>points_redeem</code>.</p>
</div>

</Grid>
</div>
</details>
{/if}

<details class="mt-8 border-t border-gray-200 pt-4">
<summary class="cursor-pointer text-base font-semibold text-gray-800 hover:text-gray-600 select-none py-2">Methodology</summary>
<ul class="mt-3 text-sm text-gray-700 list-disc list-inside space-y-1.5 leading-relaxed">
  <li>Data source: BigQuery, including the <code>analytics</code> and <code>analytics_511186310</code> datasets.</li>
  <li>Refresh: daily at 6:00 AM UTC+7 via Vercel build.</li>
  <li>All metrics are aggregated; no user-level data is exposed.</li>
  <li>Wallet "real users": devices with both a wallet event and a user_engagement event in the last 30 days.</li>
  <li>D1 retention is averaged over cohorts aged 2 to 8 days to reduce single-day noise.</li>
  <li>Threshold suppression: mobile cohorts shown only with at least 100 users. Desktop is exempt due to small sample size.</li>
  <li>WoW growth: change in WAU compared with the prior week.</li>
  <li>Desktop sessions are estimated from <code>user_engagement</code> event counts; Mobile sessions use Firebase <code>ga_session_id</code>.</li>
</ul>
</details>
