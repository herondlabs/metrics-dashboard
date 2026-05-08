---
title: Internal — Retention
sidebar_position: 3
---

# Internal — Retention

Layout port từ Eden's PDF Page 3 — D1 scorecards + weekly cohort tables + D1 retention trends.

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
GROUP BY cohort_week
ORDER BY cohort_week DESC
LIMIT 10
```

```_mobile_d1_trend
SELECT cohort_date, platform, d1_rate
FROM herond_apac.mobile_retention_cohort
ORDER BY cohort_date, platform
```

```_desktop_d1_trend
SELECT cohort_date, platform, d1_rate
FROM herond_us.desktop_retention_cohort
ORDER BY cohort_date, platform
```

## Latest D1 retention by platform

<Grid cols=4>

<div>
  <h3 class="text-base font-bold text-center mb-2">Android</h3>
  <BigValue data={_d1_rate_android} value=value title="d1_rate" fmt=pct1/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">iOS</h3>
  <BigValue data={_d1_rate_ios} value=value title="d1_rate" fmt=pct1/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">Windows</h3>
  <BigValue data={_d1_rate_windows} value=value title="d1_rate" fmt=pct1/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">macOS</h3>
  <BigValue data={_d1_rate_macos} value=value title="d1_rate" fmt=pct1/>
</div>

</Grid>

<Note>* D1 bị ảnh hưởng bởi campaign traffic. Organic D1 ~14%</Note>

## Cohort tables (weekly)

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Mobile Cohort</h3>
  <DataTable data={_mobile_cohort_weekly} rows=10>
    <Column id=cohort_week title="cohort_week" fmt="mmm d, yyyy"/>
    <Column id=week_0_rate title="week_0_rate" fmt=pct2/>
    <Column id=week_1_rate title="week_1_rate" fmt=pct2/>
    <Column id=week_2_rate title="week_2_rate" fmt=pct2/>
    <Column id=week_3_rate title="week_3_rate" fmt=pct2/>
  </DataTable>
</div>

<div>
  <h3 class="text-base font-bold mb-2">Desktop Cohort</h3>
  <DataTable data={_desktop_cohort_weekly} rows=10>
    <Column id=cohort_week title="cohort_week" fmt="mmm d, yyyy"/>
    <Column id=week_0_rate title="week_0_rate" fmt=pct2/>
    <Column id=week_1_rate title="week_1_rate" fmt=pct2/>
    <Column id=week_2_rate title="week_2_rate" fmt=pct2/>
    <Column id=week_3_rate title="week_3_rate" fmt=pct2/>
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

---

**Methodology**

Retention = % người mới cài app vào ngày X quay lại đúng ngày 1 / 7 / 14 / 30 sau đó. Cài lại app tính như user mới.

- Mobile cohort: `first_open` event (Firebase auto)
- Desktop cohort: `is_new_user='true'` flag + `first_seen_date` param
- Cells trống trong cohort table = cohort chưa đủ tuổi để observe (xem `cohort_age_days`)
- D1 mới được hiện sau khi cohort ≥ 2 ngày tuổi (standardized threshold)

<LinkButton url='/internal/overview'>← Back to internal overview</LinkButton>
