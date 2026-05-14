---
title: Overview
sidebar_position: 2
full_width: true
---

Whole user base at a glance: DAU, WAU, and MAU across every platform.

<DateRange name=range defaultValue="Last 30 Days"/>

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

```_dau_trend_mobile
SELECT date, 'Android' AS platform, dau_android AS dau
FROM herond_apac.mobile_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT date, 'iOS' AS platform, dau_ios
FROM herond_apac.mobile_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date, platform
```

```_dau_trend_desktop
SELECT date, 'Windows' AS platform, dau_windows AS dau
FROM herond_us.desktop_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT date, 'macOS' AS platform, dau_macos
FROM herond_us.desktop_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date, platform
```

```_new_user_trend_mobile
SELECT date, 'Android' AS platform, new_users_android AS new_users
FROM herond_apac.mobile_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT date, 'iOS' AS platform, new_users_ios
FROM herond_apac.mobile_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
ORDER BY date, platform
```

```_new_user_trend_desktop
SELECT date, 'Windows' AS platform, new_users_windows AS new_users
FROM herond_us.desktop_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
UNION ALL
SELECT date, 'macOS' AS platform, new_users_macos
FROM herond_us.desktop_daily_metrics
WHERE date BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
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
  <BigValue data={_mobile_scorecards} value=dau_android title="DAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=wau_android title="WAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=mau_android title="MAU" fmt=num0/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">iOS</h3>
  <BigValue data={_mobile_scorecards} value=dau_ios title="DAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=wau_ios title="WAU" fmt=num0/>
  <BigValue data={_mobile_scorecards} value=mau_ios title="MAU" fmt=num0/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">Windows</h3>
  <BigValue data={_desktop_scorecards} value=dau_windows title="DAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=wau_windows title="WAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=mau_windows title="MAU" fmt=num0/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">macOS</h3>
  <BigValue data={_desktop_scorecards} value=dau_macos title="DAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=wau_macos title="WAU" fmt=num0/>
  <BigValue data={_desktop_scorecards} value=mau_macos title="MAU" fmt=num0/>
</div>

</Grid>

<div class="my-3"><span class="relative inline-block group">
  <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-300 text-gray-700 text-xs font-bold cursor-help">i</span>
  <span class="invisible group-hover:visible absolute left-7 top-0 z-50 w-96 bg-white border border-gray-200 rounded-lg shadow-xl p-4 text-sm text-gray-700 leading-relaxed font-normal">
    The scorecards above are a <strong>fixed snapshot of the last 30 days</strong>. They do not change when you pick a different date range.
    <br><br>
    The charts below (DAU Trend, New User Trend) <strong>update with the date range</strong> selected at the top of the page.
  </span>
</span></div>

## DAU Trend

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Mobile (Android + iOS)</h3>
  <LineChart
    data={_dau_trend_mobile}
    x=date
    y=dau
    series=platform
    yAxisTitle="DAU"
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
    yAxisTitle="DAU"
    title="Desktop DAU (last 30 days)"
  />
</div>

</Grid>

## New User Trend

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Mobile (Android + iOS)</h3>
  <LineChart
    data={_new_user_trend_mobile}
    x=date
    y=new_users
    series=platform
    yAxisTitle="New users"
    title="Mobile new users per day"
  />
</div>

<div>
  <h3 class="text-base font-bold mb-2">Desktop (Windows + macOS)</h3>
  <LineChart
    data={_new_user_trend_desktop}
    x=date
    y=new_users
    series=platform
    yAxisTitle="New users"
    title="Desktop new users per day"
  />
</div>

</Grid>

<LinkButton url='/'>← Back to investor view</LinkButton>

