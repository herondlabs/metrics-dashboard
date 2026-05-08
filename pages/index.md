---
title: Herond Browser
sidebar_position: 1
---

# Herond Browser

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

```_dau_trend
SELECT date, 'Android' AS platform, dau_android AS dau FROM herond_apac.mobile_daily_metrics
UNION ALL
SELECT date, 'iOS', dau_ios FROM herond_apac.mobile_daily_metrics
UNION ALL
SELECT date, 'Windows', dau_windows FROM herond_us.desktop_daily_metrics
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

<Note>Mobile chiếm phần lớn base. DAU/MAU ~19% là baseline cho consumer browser (benchmark ngành: 15-25%). D1 retention ~21% bao gồm cả campaign traffic; organic baseline ước tính ~14%.</Note>

## Growth trajectory

Daily active users 30 ngày, tách 4 platform — Android dẫn về volume, iOS cao về stickiness, Windows base nhỏ nhưng chuyển sang power-user pattern (xem Internal Engagement page).

<LineChart
  data={_dau_trend}
  x=date
  y=dau
  series=platform
  yAxisTitle="Daily Active Users"
  title="DAU — last 30 days, all platforms"
/>

## Where Herond users are

SEA dominance — VN + ID + PH chiếm phần lớn user base. Crypto-native markets phù hợp với Web3 positioning.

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

D1 retention measured trên cohorts aged 2-8 ngày (smooth single-day noise). Mobile D1 cao một phần do campaign traffic — organic baseline ~14%. Desktop sample size nhỏ nên variance cao.

<Grid cols=4>
  <BigValue data={_d1_android} value=d1_rate title="Android D1" fmt=pct1/>
  <BigValue data={_d1_ios} value=d1_rate title="iOS D1" fmt=pct1/>
  <BigValue data={_d1_windows} value=d1_rate title="Windows D1" fmt=pct1/>
  <BigValue data={_d1_macos} value=d1_rate title="macOS D1" fmt=pct1/>
</Grid>

<Note>Mobile cohort = Firebase `first_open` event. Desktop cohort = `is_new_user='true'` flag từ custom pipeline. Cohort age threshold = 2 days (đảm bảo D1 quan sát đủ).</Note>

## Web3 adoption (more datasources pending)

Wallet onboarding 30 ngày — split "real users" (có browser engagement) vs "total" (gồm campaign airdrop devices). Funnel hiện chỉ track engaged users.

<Grid cols=2>
  <BigValue
    data={_wallet_completed}
    value=wallets_real_users
    title="Wallets — real users (30d)"
    fmt=num0
  />
  <BigValue
    data={_wallet_completed}
    value=wallets_total
    title="Wallets — total incl. campaign (30d)"
    fmt=num0
  />
</Grid>

<BarChart
  data={_wallet_funnel}
  x=step
  y=unique_devices
  swapXY=true
  title="Onboarding funnel — engaged users only"
/>

<Note>Funnel chỉ đếm devices có ≥ 1 user_engagement event trong 30 ngày (loại campaign-only). Swap volume + sign-in metrics đang trong pipeline tracking — sẽ có ở v2.</Note>

## Roadmap — Q3 2026

<Grid cols=3>

<div class="rounded-lg bg-gray-100 p-6 h-full">
  <span class="inline-block px-2 py-1 text-xs font-medium bg-gray-300 text-gray-700 rounded-full mb-3">Coming Q3</span>
  <h3 class="text-lg font-semibold mb-2">Privacy & Shield</h3>
  <p class="text-sm text-gray-600">Shield blocks per session — chờ instrumentation event `shield_blocked` trên desktop client. Privacy-first là core differentiation, sẽ có data sau Q3 launch.</p>
</div>

<div class="rounded-lg bg-gray-100 p-6 h-full">
  <span class="inline-block px-2 py-1 text-xs font-medium bg-gray-300 text-gray-700 rounded-full mb-3">Coming Q3</span>
  <h3 class="text-lg font-semibold mb-2">Cross-platform Sync</h3>
  <p class="text-sm text-gray-600">Sync rate giữa mobile + desktop — chờ feature Sync GA + identity binding (`Firebase.setUserId` để link cùng user across platforms).</p>
</div>

<div class="rounded-lg bg-gray-100 p-6 h-full">
  <span class="inline-block px-2 py-1 text-xs font-medium bg-gray-300 text-gray-700 rounded-full mb-3">Coming Q3</span>
  <h3 class="text-lg font-semibold mb-2">Earn engagement</h3>
  <p class="text-sm text-gray-600">Quest / point engagement — retention lever. Chờ Earn feature launch + tracking events (`quest_complete`, `points_redeem`).</p>
</div>

</Grid>

---

**Methodology**

- Data source: BigQuery (`analytics` + `analytics_511186310` datasets)
- Refresh: Daily 6am UTC+7 via Vercel build
- Aggregate-only — không expose user-level data
- Wallet "real users" = devices có cả wallet event lẫn user_engagement event trong 30 ngày
- D1 retention trung bình cohorts age 2-8 ngày (avoid single-day variance)
- Cohort threshold suppression (≥ 100 users mobile, no threshold desktop vì sample nhỏ)
- WoW growth từ scorecard `wau` vs `wau_prev_week` (same source query)
