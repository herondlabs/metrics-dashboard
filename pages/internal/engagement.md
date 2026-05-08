---
title: Internal — Engagement
sidebar_position: 6
---

# Internal — Engagement

Layout port từ Eden's PDF Page 2 — sessions per DAU + median engagement seconds, per platform.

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
  <BigValue data={_avg_android} value=sessions_per_dau title="sessions_per_dau" fmt=num2/>
  <BigValue data={_avg_android} value=median_engagement_sec title="median_engagement_sec" fmt=num2/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">iOS</h3>
  <BigValue data={_avg_ios} value=sessions_per_dau title="sessions_per_dau" fmt=num2/>
  <BigValue data={_avg_ios} value=median_engagement_sec title="median_engagement_sec" fmt=num2/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">Windows</h3>
  <BigValue data={_avg_windows} value=sessions_per_dau title="sessions_per_dau" fmt=num2/>
  <BigValue data={_avg_windows} value=median_engagement_sec title="median_engagement_sec" fmt=num2/>
</div>

<div>
  <h3 class="text-base font-bold text-center mb-2">macOS</h3>
  <BigValue data={_avg_macos} value=sessions_per_dau title="sessions_per_dau" fmt=num2/>
  <BigValue data={_avg_macos} value=median_engagement_sec title="median_engagement_sec" fmt=num2/>
</div>

</Grid>

<Note>⚠️ Desktop sessions là approximation: `session_id` top-level KHÔNG populated trên custom desktop pipeline, nên `sessions_per_dau` Desktop dùng count of `user_engagement` events (proxy) chia DAU. Mobile dùng đúng `ga_session_id` từ Firebase nên chính xác.</Note>

## Sessions per DAU — daily trend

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
    title="Desktop sessions per DAU — approximate"
  />
</div>

</Grid>

## Median engagement seconds — daily trend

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

---

**Methodology**

- `median_engagement_sec`: P50 of `engagement_time_msec` event param trên `user_engagement` events, convert ms → sec.
- `sessions_per_dau` Mobile: `COUNT DISTINCT (user_pseudo_id || ga_session_id) / COUNT DISTINCT user_pseudo_id` (Firebase chuẩn).
- `sessions_per_dau` Desktop: `COUNTIF(event_name='user_engagement') / COUNT DISTINCT device_id` (proxy — over-counts vs true sessions vì mỗi session ~10 engagement events).
- 30-day window, exclude hôm nay (chưa đầy đủ).

<LinkButton url='/internal/overview'>← Back to internal overview</LinkButton>
