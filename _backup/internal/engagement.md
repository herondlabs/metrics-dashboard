---
title: Engagement
sidebar_position: 6
full_width: true
---

Engagement quality, measured by sessions per day and median time spent, broken down by platform.

```_avg_android
SELECT AVG(sessions_per_dau) AS sessions_per_dau,
       AVG(median_engagement_sec) AS median_engagement_sec
FROM herond_apac.mobile_engagement_daily
WHERE platform = 'Android'
```

```_avg_ios
SELECT AVG(sessions_per_dau) AS sessions_per_dau,
       AVG(median_engagement_sec) AS median_engagement_sec
FROM herond_apac.mobile_engagement_daily
WHERE platform = 'iOS'
```

```_avg_windows
SELECT AVG(sessions_per_dau) AS sessions_per_dau,
       AVG(median_engagement_sec) AS median_engagement_sec
FROM herond_us.desktop_engagement_daily
WHERE platform = 'Windows'
```

```_avg_macos
SELECT AVG(sessions_per_dau) AS sessions_per_dau,
       AVG(median_engagement_sec) AS median_engagement_sec
FROM herond_us.desktop_engagement_daily
WHERE platform = 'macOS'
```

```_mobile_engagement
SELECT date, platform, sessions_per_dau, median_engagement_sec
FROM herond_apac.mobile_engagement_daily
ORDER BY date, platform
```

```_desktop_engagement
SELECT date, platform, sessions_per_dau, median_engagement_sec
FROM herond_us.desktop_engagement_daily
ORDER BY date, platform
```

## Latest 30-day averages

<Grid cols=4>

<div>
  <h3 class="text-base font-bold text-center mb-2">Android</h3>
  <BigValue data={_avg_android} value=sessions_per_dau title="Sessions / DAU" fmt=num2/>
  <BigValue data={_avg_android} value=median_engagement_sec title="Median engagement (sec)" fmt=num2/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">iOS</h3>
  <BigValue data={_avg_ios} value=sessions_per_dau title="Sessions / DAU" fmt=num2/>
  <BigValue data={_avg_ios} value=median_engagement_sec title="Median engagement (sec)" fmt=num2/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">Windows</h3>
  <BigValue data={_avg_windows} value=sessions_per_dau title="Sessions / DAU" fmt=num2/>
  <BigValue data={_avg_windows} value=median_engagement_sec title="Median engagement (sec)" fmt=num2/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">macOS</h3>
  <BigValue data={_avg_macos} value=sessions_per_dau title="Sessions / DAU" fmt=num2/>
  <BigValue data={_avg_macos} value=median_engagement_sec title="Median engagement (sec)" fmt=num2/>
</div>

</Grid>

<div class="my-3"><span class="relative inline-block group">
  <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-200 text-amber-800 text-xs font-bold cursor-help border border-amber-300">!</span>
  <span class="invisible group-hover:visible absolute left-7 top-0 z-50 w-96 bg-white border border-amber-300 rounded-lg shadow-xl p-4 text-sm text-gray-700 leading-relaxed font-normal">
    <strong>Sessions / DAU</strong> on Desktop is an <strong>estimate</strong>. The desktop tracker does not yet record individual sessions accurately, so the page uses the total count of "engagement events" as a proxy.
    <br><br>
    Mobile is accurate because Firebase records session_id in full.
    <br><br>
    Use the Desktop numbers to read <strong>direction over time</strong>; do not compare them directly against Mobile.
  </span>
</span></div>

## Sessions per DAU (daily trend)

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Mobile (Android + iOS)</h3>
  <LineChart
    data={_mobile_engagement}
    x=date
    y=sessions_per_dau
    series=platform
    yAxisTitle="Sessions / DAU"
    title="Mobile sessions per DAU"
  />
</div>

<div>
  <h3 class="text-base font-bold mb-2">Desktop (Windows + macOS)</h3>
  <LineChart
    data={_desktop_engagement}
    x=date
    y=sessions_per_dau
    series=platform
    yAxisTitle="Sessions / DAU (proxy)"
    title="Desktop sessions per DAU (estimate)"
  />
</div>

</Grid>

## Median engagement seconds (daily trend)

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Mobile (Android + iOS)</h3>
  <LineChart
    data={_mobile_engagement}
    x=date
    y=median_engagement_sec
    series=platform
    yAxisTitle="Median seconds"
    title="Mobile median engagement"
  />
</div>

<div>
  <h3 class="text-base font-bold mb-2">Desktop (Windows + macOS)</h3>
  <LineChart
    data={_desktop_engagement}
    x=date
    y=median_engagement_sec
    series=platform
    yAxisTitle="Median seconds"
    title="Desktop median engagement"
  />
</div>

</Grid>

<details class="mt-8 border-t border-gray-200 pt-4">
<summary class="cursor-pointer text-base font-semibold text-gray-800 hover:text-gray-600 select-none py-2">Methodology</summary>
<ul class="mt-3 text-sm text-gray-700 list-disc list-inside space-y-1.5 leading-relaxed">
  <li><strong>Median engagement (sec):</strong> P50 of the <code>engagement_time_msec</code> event param on <code>user_engagement</code> events, converted from ms to sec.</li>
  <li><strong>Sessions/DAU Mobile:</strong> <code>COUNT DISTINCT (user_pseudo_id || ga_session_id) / COUNT DISTINCT user_pseudo_id</code>. Standard Firebase definition.</li>
  <li><strong>Sessions/DAU Desktop:</strong> <code>COUNTIF(event_name='user_engagement') / COUNT DISTINCT device_id</code>. This is a proxy that over-counts roughly 10× the true session count.</li>
  <li>30-day rolling window; today is excluded because it is incomplete.</li>
</ul>
</details>

<LinkButton url='/internal/overview'>← Back to internal overview</LinkButton>
