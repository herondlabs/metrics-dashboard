---
title: Internal — Downloads
sidebar_position: 5
---

# Internal — Downloads

Layout port từ Eden's PDF Page 0 — Homepage / Downloads.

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
    title="Total downloads — Windows vs Mac"
  />
</div>

</Grid>

<Note>Platform share rendered as horizontal bar (Evidence v40 không có built-in pie/donut; có thể switch sang ECharts custom config sau). 6C platform field = OS string từ user-agent click_download events (KHÁC với `winx64-bc`-style platform code dùng cho user_engagement).</Note>

<LinkButton url='/internal/overview'>← Back to internal overview</LinkButton>
