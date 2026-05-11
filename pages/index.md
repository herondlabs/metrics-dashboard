---
title: Herond Browser
sidebar_position: 1
full_width: true
---

The privacy-first browser built for Web3.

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

```_dau_trend_mobile
SELECT date, 'Android' AS platform, dau_android AS dau FROM herond_apac.mobile_daily_metrics
UNION ALL
SELECT date, 'iOS', dau_ios FROM herond_apac.mobile_daily_metrics
ORDER BY date, platform
```

```_dau_trend_desktop
SELECT date, 'Windows' AS platform, dau_windows AS dau FROM herond_us.desktop_daily_metrics
UNION ALL
SELECT date, 'macOS', dau_macos FROM herond_us.desktop_daily_metrics
ORDER BY date, platform
```

```_geo
SELECT country, users, pct_share FROM herond_apac.mobile_geo_top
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

```_wallet_completed
SELECT wallets_total, wallets_real_users FROM herond_us.wallet_completed_total
```

```_wallet_funnel
SELECT step, unique_devices FROM herond_us.wallet_funnel
```

<Grid cols=4>
  <BigValue
    data={_total_kpi}
    value=total_mau
    comparison=wow_growth
    comparisonFmt=pct1
    comparisonTitle="WoW"
    title="Total MAU"
    fmt=num0
  />
  <BigValue
    data={_stickiness_kpi}
    value=dau_mau_ratio
    title="Mobile DAU/MAU"
    fmt=pct1
  />
  <BigValue
    data={_retention_kpi}
    value=d1_rate
    title="Mobile D1 retention"
    fmt=pct1
  />
  <BigValue
    data={_downloads_kpi}
    value=total_downloads
    title="Desktop downloads (30d)"
    fmt=num0
  />
</Grid>

<div class="my-3"><span class="relative inline-block group">
  <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-300 text-gray-700 text-xs font-bold cursor-help">i</span>
  <span class="invisible group-hover:visible absolute left-7 top-0 z-50 w-96 bg-white border border-gray-200 rounded-lg shadow-xl p-4 text-sm text-gray-700 leading-relaxed font-normal">
    <strong>DAU/MAU 19%</strong> means roughly 19% of monthly users open the browser on any given day. This sits within the normal range for a consumer browser (industry benchmark: 15–25%).
    <br><br>
    <strong>D1 retention 21%</strong> means 21% of new installs come back the next day. This figure currently includes campaign-driven devices; the organic baseline is estimated around 14%.
  </span>
</span></div>

## Growth trajectory

Daily active users across platforms, last 30 days. Android leads in volume; Windows has fewer users but deeper engagement per session.

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Mobile (Android + iOS)</h3>
  <LineChart
    data={_dau_trend_mobile}
    x=date
    y=dau
    series=platform
    yAxisTitle="Daily Active Users"
    title="Mobile DAU (last 30 days)"
  />
</div>

<div>
  <h3 class="text-base font-bold mb-2">Desktop (Windows + macOS)</h3>
  <LineChart
    data={_dau_trend_desktop}
    x=date
    y=dau
    series=platform
    yAxisTitle="Daily Active Users"
    title="Desktop DAU (last 30 days)"
  />
</div>

</Grid>

## Where Herond users are

Most users come from Vietnam, Indonesia, and the Philippines. All three have active crypto communities, a good fit for Herond's Web3 focus.

<BarChart
  data={_geo}
  x=country
  y=users
  swapXY=true
  title="Top markets by mobile MAU (last 30 days)"
/>

<DataTable data={_geo}>
  <Column id=country/>
  <Column id=users title="MAU" fmt=num0/>
  <Column id=pct_share title="% share" fmt=num1/>
</DataTable>

## Real users, retention quality

D1 retention averages cohorts aged 2 to 8 days, which smooths day-to-day noise. Mobile D1 is pulled up by campaign installs; the organic rate sits closer to 14%. Desktop figures swing more because the sample is small.

<Grid cols=4>
  <BigValue data={_d1_android} value=d1_rate title="Android D1" fmt=pct1/>
  <BigValue data={_d1_ios} value=d1_rate title="iOS D1" fmt=pct1/>
  <BigValue data={_d1_windows} value=d1_rate title="Windows D1" fmt=pct1/>
  <BigValue data={_d1_macos} value=d1_rate title="macOS D1" fmt=pct1/>
</Grid>

<div class="my-3"><span class="relative inline-block group">
  <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-300 text-gray-700 text-xs font-bold cursor-help">i</span>
  <span class="invisible group-hover:visible absolute left-7 top-0 z-50 w-96 bg-white border border-gray-200 rounded-lg shadow-xl p-4 text-sm text-gray-700 leading-relaxed font-normal">
    D1 retention is the share of newly installed users who return the next day. A device that uninstalls and reinstalls is counted as a new user.
    <br><br>
    Only cohorts at least 2 days old are included, ensuring enough observation time. The headline figure averages cohorts aged 2 to 8 days to reduce day-to-day noise.
  </span>
</span></div>

## Web3 adoption

Wallets created in the last 30 days. "Real users" counts only devices that opened the browser; "Total" counts everyone, including campaign-only installs.

<Grid cols=2>
  <BigValue
    data={_wallet_completed}
    value=wallets_real_users
    title="Wallets (real users, 30 days)"
    fmt=num0
  />
  <BigValue
    data={_wallet_completed}
    value=wallets_total
    title="Wallets (total incl. campaigns, 30 days)"
    fmt=num0
  />
</Grid>

<BarChart
  data={_wallet_funnel}
  x=step
  y=unique_devices
  swapXY=true
  title="Onboarding funnel (engaged users only)"
/>

<div class="my-3"><span class="relative inline-block group">
  <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-300 text-gray-700 text-xs font-bold cursor-help">i</span>
  <span class="invisible group-hover:visible absolute left-7 top-0 z-50 w-96 bg-white border border-gray-200 rounded-lg shadow-xl p-4 text-sm text-gray-700 leading-relaxed font-normal">
    The funnel counts only devices that actually opened the browser at least once within the last 30 days. Devices that participated only in airdrop campaigns and never returned are excluded.
    <br><br>
    Additional metrics such as swap volume and sign-in will follow once the tracking pipeline is complete.
  </span>
</span></div>

<details class="my-6">
<summary class="cursor-pointer text-xl font-bold text-gray-900 hover:text-gray-600 select-none py-2">Roadmap Q3 2026</summary>

<div class="mt-4">
<Grid cols=3>

<div class="rounded-lg bg-gray-100 p-6 h-full">
  <span class="inline-block px-2 py-1 text-xs font-medium bg-gray-300 text-gray-700 rounded-full mb-3">Coming Q3</span>
  <h3 class="text-lg font-semibold mb-2">Privacy & Shield</h3>
  <p class="text-sm text-gray-600">The number of ads and trackers blocked by Shield in each browsing session. Awaiting instrumentation of the <code>shield_blocked</code> event on desktop. This is a core differentiator for Herond and will have official numbers after the Q3 launch.</p>
</div>

<div class="rounded-lg bg-gray-100 p-6 h-full">
  <span class="inline-block px-2 py-1 text-xs font-medium bg-gray-300 text-gray-700 rounded-full mb-3">Coming Q3</span>
  <h3 class="text-lg font-semibold mb-2">Cross-platform Sync</h3>
  <p class="text-sm text-gray-600">Share of users syncing data between mobile and desktop. Pending the Sync feature GA and cross-platform user identification via <code>Firebase.setUserId</code>.</p>
</div>

<div class="rounded-lg bg-gray-100 p-6 h-full">
  <span class="inline-block px-2 py-1 text-xs font-medium bg-gray-300 text-gray-700 rounded-full mb-3">Coming Q3</span>
  <h3 class="text-lg font-semibold mb-2">Earn engagement</h3>
  <p class="text-sm text-gray-600">Quests and reward points serve as a retention lever. Pending the Earn feature launch alongside tracking events such as <code>quest_complete</code> and <code>points_redeem</code>.</p>
</div>

</Grid>
</div>
</details>

<details class="mt-8 border-t border-gray-200 pt-4">
<summary class="cursor-pointer text-base font-semibold text-gray-800 hover:text-gray-600 select-none py-2">Methodology</summary>
<ul class="mt-3 text-sm text-gray-700 list-disc list-inside space-y-1.5 leading-relaxed">
  <li>Data source: BigQuery, including the <code>analytics</code> and <code>analytics_511186310</code> datasets.</li>
  <li>Refresh: daily at 6:00 AM UTC+7 via Vercel build.</li>
  <li>All metrics are aggregated; no user-level data is exposed.</li>
  <li>Wallet "real users": devices with both a wallet event and a user_engagement event in the last 30 days.</li>
  <li>D1 retention is averaged over cohorts aged 2 to 8 days to reduce single-day noise.</li>
  <li>Threshold suppression: mobile cohorts are shown only if they include at least 100 users. Desktop is exempt due to small sample size.</li>
  <li>WoW growth: change in WAU compared with the prior week.</li>
</ul>
</details>
