---
title: Downloads
sidebar_position: 5
full_width: true
---

Desktop downloads in total, broken down by day, version, and operating system.

```_total_downloads
SELECT total_downloads FROM herond_us.desktop_downloads_total
```

```_downloads_daily
SELECT date, downloads FROM herond_us.desktop_downloads_daily
ORDER BY date
```

```_version_by_platform
SELECT platform_group, browser_version, downloads
FROM herond_us.desktop_downloads_by_version
ORDER BY platform_group, downloads DESC
```

```_platform_share
SELECT platform_group, SUM(downloads) AS downloads
FROM herond_us.desktop_downloads_by_version
GROUP BY platform_group
ORDER BY downloads DESC
```

## Total downloads (last 30 days)

<BigValue
  data={_total_downloads}
  value=total_downloads
  fmt=num0
/>

## Downloads by date

<LineChart
  data={_downloads_daily}
  x=date
  y=downloads
  yAxisTitle="Downloads"
  title="Daily click_download events"
/>

## Version adoption & platform share

<Grid cols=2>

<div>
  <h3 class="text-base font-bold mb-2">Version adoption by platform</h3>
  <BarChart
    data={_version_by_platform}
    x=platform_group
    y=downloads
    series=browser_version
    type=stacked
    swapXY=true
    title="Stacked by browser_version"
  />
</div>

<div>
  <h3 class="text-base font-bold mb-2">Platform share</h3>
  <BarChart
    data={_platform_share}
    x=platform_group
    y=downloads
    swapXY=true
    title="Total downloads (Windows vs Mac)"
  />
</div>

</Grid>

<div class="my-3"><span class="relative inline-block group">
  <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-300 text-gray-700 text-xs font-bold cursor-help">i</span>
  <span class="invisible group-hover:visible absolute left-7 top-0 z-50 w-96 bg-white border border-gray-200 rounded-lg shadow-xl p-4 text-sm text-gray-700 leading-relaxed font-normal">
    The "Platform share" chart currently renders as a bar and will be replaced with a donut in a later version.
    <br><br>
    On the Downloads page, OS (Windows / Mac) is derived from the visitor's browser at click time. This is <strong>different</strong> from other pages, where OS is taken from the installed build identifier such as <code>winx64-bc</code> or <code>osxarm64-bc</code>.
  </span>
</span></div>

<LinkButton url='/internal/overview'>← Back to internal overview</LinkButton>
