---
title: Retention
sidebar_position: 3
full_width: true
---

How often new users come back after installing: daily D1 retention plus weekly cohort tables.

<DateRange name=range defaultValue="Last 30 Days"/>

```_d1_rate_android
SELECT d1_rate AS value FROM herond_apac.mobile_retention_cohort
WHERE platform = 'Android' ORDER BY cohort_date DESC LIMIT 1
```

```_d1_rate_ios
SELECT d1_rate AS value FROM herond_apac.mobile_retention_cohort
WHERE platform = 'iOS' ORDER BY cohort_date DESC LIMIT 1
```

```_d1_rate_windows
SELECT d1_rate AS value FROM herond_us.desktop_retention_cohort
WHERE platform = 'Windows' ORDER BY cohort_date DESC LIMIT 1
```

```_d1_rate_macos
SELECT d1_rate AS value FROM herond_us.desktop_retention_cohort
WHERE platform = 'macOS' ORDER BY cohort_date DESC LIMIT 1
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
WHERE cohort_week BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
GROUP BY cohort_week
ORDER BY cohort_week DESC
LIMIT 10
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
WHERE cohort_week BETWEEN '${inputs.range.start}' AND '${inputs.range.end}'
GROUP BY cohort_week
ORDER BY cohort_week DESC
LIMIT 10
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

## Latest D1 retention by platform

<Grid cols=4>

<div>
  <h3 class="text-base font-bold text-center mb-2">Android</h3>
  <BigValue data={_d1_rate_android} value=value title="D1 rate" fmt=pct1/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">iOS</h3>
  <BigValue data={_d1_rate_ios} value=value title="D1 rate" fmt=pct1/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">Windows</h3>
  <BigValue data={_d1_rate_windows} value=value title="D1 rate" fmt=pct1/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">macOS</h3>
  <BigValue data={_d1_rate_macos} value=value title="D1 rate" fmt=pct1/>
</div>

</Grid>

<div class="my-3"><span class="relative inline-block group">
  <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-300 text-gray-700 text-xs font-bold cursor-help">i</span>
  <span class="invisible group-hover:visible absolute left-7 top-0 z-50 w-96 bg-white border border-gray-200 rounded-lg shadow-xl p-4 text-sm text-gray-700 leading-relaxed font-normal">
    The D1 figures above currently include devices acquired through advertising campaigns. These devices show unusual return patterns that inflate D1 above the underlying organic rate.
    <br><br>
    Organic-only D1 is estimated around 14%.
  </span>
</span></div>

## Cohort tables (weekly)

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Mobile Cohort</h3>
  <DataTable data={_mobile_cohort_weekly} rows=10>
    <Column id=cohort_week title="Cohort week" fmt="mmm d, yyyy"/>
    <Column id=week_0_rate title="Week 0" fmt=pct2/>
    <Column id=week_1_rate title="Week 1" fmt=pct2/>
    <Column id=week_2_rate title="Week 2" fmt=pct2/>
    <Column id=week_3_rate title="Week 3" fmt=pct2/>
  </DataTable>
</div>

<div>
  <h3 class="text-base font-bold mb-2">Desktop Cohort</h3>
  <DataTable data={_desktop_cohort_weekly} rows=10>
    <Column id=cohort_week title="Cohort week" fmt="mmm d, yyyy"/>
    <Column id=week_0_rate title="Week 0" fmt=pct2/>
    <Column id=week_1_rate title="Week 1" fmt=pct2/>
    <Column id=week_2_rate title="Week 2" fmt=pct2/>
    <Column id=week_3_rate title="Week 3" fmt=pct2/>
  </DataTable>
</div>

</Grid>

## Mobile D1 Retention

<LineChart
  data={_mobile_d1_trend}
  x=cohort_date
  y=d1_rate
  series=platform
  yAxisTitle="D1 retention"
  yFmt=pct1
  title="Mobile D1 retention by cohort date"
/>

## Desktop D1 Retention

<LineChart
  data={_desktop_d1_trend}
  x=cohort_date
  y=d1_rate
  series=platform
  yAxisTitle="D1 retention"
  yFmt=pct1
  title="Desktop D1 retention by cohort date"
/>

<details class="mt-8 border-t border-gray-200 pt-4">
<summary class="cursor-pointer text-base font-semibold text-gray-800 hover:text-gray-600 select-none py-2">Methodology</summary>
<div class="mt-3 text-sm text-gray-700 leading-relaxed">
  <p class="mb-2">Retention is the share of users who installed on day X and return on day 1 / 7 / 14 / 30. A device that reinstalls is counted as a new user.</p>
  <ul class="list-disc list-inside space-y-1.5">
    <li>Mobile cohort: <code>first_open</code> event (Firebase auto).</li>
    <li>Desktop cohort: <code>is_new_user='true'</code> flag with the <code>first_seen_date</code> param.</li>
    <li>Blank cells in the cohort table indicate the cohort is not yet old enough to observe.</li>
    <li>D1 is shown only once a cohort reaches 2 days of age (standardized threshold).</li>
  </ul>
</div>
</details>

<LinkButton url='/internal/overview'>← Back to internal overview</LinkButton>
