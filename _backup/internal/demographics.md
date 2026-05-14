---
title: Demographics
sidebar_position: 4
full_width: true
---

Mobile user distribution by country, operating system, brand, app version, and language.

```_country_users
SELECT country, os, users FROM herond_apac.mobile_country_users_top10
ORDER BY users DESC
```

```_os_distribution
SELECT os, users FROM herond_apac.mobile_os_distribution
ORDER BY users DESC
```

```_device_category
SELECT category, users FROM herond_apac.mobile_device_category
ORDER BY users DESC
```

```_brands
SELECT brand, users FROM herond_apac.mobile_brands_top5
ORDER BY users DESC
```

```_os_version_distribution
SELECT os, os_version, users FROM herond_apac.mobile_os_version_users
ORDER BY os, users DESC
```

```_app_version
WITH ranked AS (
  SELECT app_version, users, ROW_NUMBER() OVER (ORDER BY users DESC) AS rn
  FROM herond_apac.mobile_app_version_users
),
labeled AS (
  SELECT
    CASE WHEN rn <= 7 THEN app_version ELSE 'Others' END AS app_version,
    users,
    rn
  FROM ranked
)
SELECT app_version, SUM(users) AS users
FROM labeled
GROUP BY app_version
ORDER BY MIN(rn)
```

```_language
SELECT language, users FROM herond_apac.mobile_language_users
ORDER BY users DESC
```

## Users by Country & OS

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Users by Country</h3>
  <BarChart
    data={_country_users}
    x=country
    y=users
    series=os
    swapXY=true
    title="Top 10 markets (Android vs iOS)"
  />
</div>

<div>
  <h3 class="text-base font-bold mb-2">OS distribution</h3>
  <BarChart
    data={_os_distribution}
    x=os
    y=users
    swapXY=true
    title="Android vs iOS share"
  />

  <h3 class="text-base font-bold mb-2 mt-4">Device category</h3>
  <BarChart
    data={_device_category}
    x=category
    y=users
    swapXY=true
    title="mobile / tablet / smart_tv split"
  />
</div>

</Grid>

## Top brands & OS version

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Top brands</h3>
  <BarChart
    data={_brands}
    x=brand
    y=users
    swapXY=true
    title="Top 5 device brands"
  />
</div>

<div>
  <h3 class="text-base font-bold mb-2">OS version (stacked)</h3>
  <BarChart
    data={_os_version_distribution}
    x=os
    y=users
    series=os_version
    type=stacked
    title="Android & iOS by version"
  />
</div>

</Grid>

## App Version & Language

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">App version adoption</h3>
  <BarChart
    data={_app_version}
    x=app_version
    y=users
    sort=false
    title="Top 7 versions + Others"
  />
</div>

<div>
  <h3 class="text-base font-bold mb-2">Device language by users</h3>
  <BarChart
    data={_language}
    x=language
    y=users
    swapXY=true
    title="Top 10 languages"
  />
</div>

</Grid>

<div class="my-3"><span class="relative inline-block group">
  <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-300 text-gray-700 text-xs font-bold cursor-help">i</span>
  <span class="invisible group-hover:visible absolute left-7 top-0 z-50 w-96 bg-white border border-gray-200 rounded-lg shadow-xl p-4 text-sm text-gray-700 leading-relaxed font-normal">
    All metrics on this page aggregate the <strong>last 30 days</strong>, counting distinct mobile users.
    <br><br>
    The "OS distribution" and "Device category" charts currently render as bars. They will be replaced with donut charts in a later version.
  </span>
</span></div>

<LinkButton url='/internal/overview'>← Back to internal overview</LinkButton>
