---
title: Internal — Overview
sidebar_position: 2
---

# Internal — Overview

Layout port từ Eden's PDF Page 1 — Total / Desktop / Mobile + per-platform mini-scorecards + DAU & New User trends.

```_mobile_scorecards
SELECT
  data_as_of,
  dau, dau_android, dau_ios,
  wau, wau_android, wau_ios,
  mau, mau_android, mau_ios,
  dau * 1.0 / NULLIF(wau, 0) AS dau_wau_ratio
FROM herond_apac.mobile_scorecards_wow
```

```_desktop_scorecards
SELECT
  data_as_of,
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

```_dau_trend
SELECT date, 'Android' AS platform, dau_android AS dau FROM herond_apac.mobile_daily_metrics
UNION ALL
SELECT date, 'iOS' AS platform, dau_ios FROM herond_apac.mobile_daily_metrics
UNION ALL
SELECT date, 'Windows' AS platform, dau_windows FROM herond_us.desktop_daily_metrics
UNION ALL
SELECT date, 'macOS' AS platform, dau_macos FROM herond_us.desktop_daily_metrics
ORDER BY date, platform
```

```_new_user_trend
SELECT date, 'Android' AS platform, new_users_android AS new_users FROM herond_apac.mobile_daily_metrics
UNION ALL
SELECT date, 'iOS' AS platform, new_users_ios FROM herond_apac.mobile_daily_metrics
UNION ALL
SELECT date, 'Windows' AS platform, new_users_windows FROM herond_us.desktop_daily_metrics
UNION ALL
SELECT date, 'macOS' AS platform, new_users_macos FROM herond_us.desktop_daily_metrics
ORDER BY date, platform
```

## Headline scorecards

<Grid cols=3>

<div>
  <h2 class="text-lg font-bold mb-2">Total</h2>
  <BigValue data={_total_scorecards} value=dau title="DAU" fmt=num0/>
  <BigValue data={_total_scorecards} value=wau title="WAU" fmt=num0/>
  <BigValue data={_total_scorecards} value=mau title="MAU" fmt=num0/>
  <BigValue data={_total_scorecards} value=dau_wau_ratio title="DAU/WAU" fmt=num2/>
</div>

<div>
  <h2 class="text-lg font-bold mb-2">Desktop</h2>
  <BigValue data={_desktop_scorecards} value=dau title="DAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=wau title="WAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=mau title="MAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=dau_wau_ratio title="DAU/WAU" fmt=num2/>
</div>

<div>
  <h2 class="text-lg font-bold mb-2">Mobile</h2>
  <BigValue data={_mobile_scorecards} value=dau title="DAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=wau title="WAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=mau title="MAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=dau_wau_ratio title="DAU/WAU" fmt=num2/>
</div>

</Grid>

## Per-platform breakdown

<Grid cols=4>

<div>
  <h3 class="text-base font-bold text-center mb-2">Android</h3>
  <BigValue data={_mobile_scorecards} value=dau_android title="dau_android" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=wau_android title="wau_android" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=mau_android title="mau_android" fmt=num0/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">iOS</h3>
  <BigValue data={_mobile_scorecards} value=dau_ios title="dau_ios" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=wau_ios title="wau_ios" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=mau_ios title="mau_ios" fmt=num0/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">Windows</h3>
  <BigValue data={_desktop_scorecards} value=dau_windows title="dau_windows" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=wau_windows title="wau_windows" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=mau_windows title="mau_windows" fmt=num0/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">macOS</h3>
  <BigValue data={_desktop_scorecards} value=dau_macos title="dau_macos" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=wau_macos title="wau_macos" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=mau_macos title="mau_macos" fmt=num0/>
</div>

</Grid>

## DAU Trend

<LineChart
  data={_dau_trend}
  x=date
  y=dau
  series=platform
  yAxisTitle="DAU"
  title="Daily Active Users — last 30 days, all platforms"
/>

## New User Trend

<LineChart
  data={_new_user_trend}
  x=date
  y=new_users
  series=platform
  yAxisTitle="New users"
  title="New users acquired per day"
/>

<LinkButton url='/'>← Back to investor view</LinkButton>
