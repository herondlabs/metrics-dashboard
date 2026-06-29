---
title: Overview
sidebar_position: 0
max_width: 1400
hide_title: true
---

```_pulse
WITH d AS (SELECT * FROM herond_us.desktop_scorecards_wow),
     m AS (SELECT * FROM herond_apac.mobile_scorecards_wow),
     wu AS (SELECT * FROM herond_us.overview_whu),
     wm AS (SELECT * FROM herond_apac.overview_whu)
SELECT
  d.wau + m.wau                                                                 AS total_wau,
  ((d.wau + m.wau) * 1.0 / NULLIF(d.wau_prev_week + m.wau_prev_week, 0)) - 1     AS wau_wow,
  d.dau + m.dau                                                                 AS total_dau,
  (d.dau + m.dau) * 1.0 / NULLIF(d.wau + m.wau, 0)                              AS stickiness,
  wu.whu + wm.whu                                                               AS total_whu,
  ((wu.whu + wm.whu) * 1.0 / NULLIF(wu.whu_prev_week + wm.whu_prev_week, 0)) - 1 AS whu_wow,
  m.wau                                                                         AS mobile_wau,
  d.wau                                                                         AS desktop_wau,
  (m.wau * 1.0 / NULLIF(m.wau_prev_week, 0)) - 1                                AS mobile_wow,
  (d.wau * 1.0 / NULLIF(d.wau_prev_week, 0)) - 1                                AS desktop_wow,
  m.mau                                                                         AS mobile_mau,
  (m.mau * 1.0 / NULLIF(m.mau_prev_month, 0)) - 1                               AS mobile_mau_mom,
  d.data_as_of                                                                  AS data_as_of
FROM d, m, wu, wm
```
```_newusers
WITH dd AS (
  SELECT date, (new_users_windows + new_users_macos) AS n FROM herond_us.desktop_daily_metrics
  UNION ALL
  SELECT date, (new_users_android + new_users_ios) AS n FROM herond_apac.mobile_daily_metrics
),
mx AS (SELECT MAX(date) AS last_date FROM dd)
SELECT
  SUM(CASE WHEN date > last_date - INTERVAL 7 DAY THEN n ELSE 0 END)                                              AS new_cur,
  SUM(CASE WHEN date > last_date - INTERVAL 14 DAY AND date <= last_date - INTERVAL 7 DAY THEN n ELSE 0 END)      AS new_prev,
  (SUM(CASE WHEN date > last_date - INTERVAL 7 DAY THEN n ELSE 0 END) * 1.0
    / NULLIF(SUM(CASE WHEN date > last_date - INTERVAL 14 DAY AND date <= last_date - INTERVAL 7 DAY THEN n ELSE 0 END), 0)) - 1 AS new_wow
FROM dd, mx
```
```_wau_weekly
SELECT week_start AS period, os AS platform, active_users
FROM (
  SELECT week_start, os, active_users FROM herond_us.overview_active_weekly
  UNION ALL
  SELECT week_start, os, active_users FROM herond_apac.overview_active_weekly
)
WHERE week_start >= '2026-04-20'   -- exclude the Mar–Apr 2026 bot-spike weeks (see Methodology)
ORDER BY period
```
```_au_monthly
SELECT period, platform, active_users FROM (
  SELECT month AS period, platform, mau AS active_users
  FROM herond_us.desktop_mau_monthly WHERE platform IN ('Windows', 'macOS')
  UNION ALL
  SELECT month AS period, platform, mau AS active_users
  FROM herond_apac.mobile_mau_monthly
)
ORDER BY period
```
```_crash
SELECT
  MAX(CASE WHEN platform = 'Android' THEN crash_free_users_rate END) AS android_cf,
  MAX(CASE WHEN platform = 'iOS' THEN crash_free_users_rate END)     AS ios_cf
FROM herond_apac.mobile_crash_free_30d
```
```_totals
SELECT
  (SELECT total_volume_usd FROM herond_us.wallet_lifetime_totals)  AS swap_volume,
  (SELECT total_wallets    FROM herond_us.wallet_lifetime_totals)  AS wallets,
  (SELECT earn_actions     FROM herond_us.hp_kpi)                  AS hp_earn_actions,
  (SELECT COUNT(*) FROM herond_apac.mobile_geo_top)                AS markets
```
```_geo
SELECT country, users, pct_share FROM herond_apac.mobile_geo_top ORDER BY users DESC LIMIT 8
```
```_funnel
SELECT step_label, unique_users
FROM herond_us.wallet_full_funnel
WHERE step_order IN (2, 3, 5, 6, 8)
ORDER BY step_order
```
```_chain
SELECT chain_name, volume_usd FROM herond_us.wallet_chain_breakdown ORDER BY volume_usd DESC
```
```_retention
SELECT strftime(cohort_week, '%b %-d') AS cohort, week_1_rate
FROM herond_us.desktop_retention_cohort_weekly
WHERE platform = 'Windows' AND week_1_rate IS NOT NULL
ORDER BY cohort_week
```
```_hp
SELECT active_earners, quest_claim_rate, referral_attempts, referral_ok FROM herond_us.hp_kpi
```

<h1 class="text-2xl font-bold mb-1">Herond — Weekly Pulse</h1>
<p class="text-sm text-gray-500 mb-4">One cross-product read: are real users growing, and where do we fix things? Default is week-over-week. Use the period filter to switch the trends below.</p>

<ButtonGroup name=grain title="Period">
    <ButtonGroupItem valueLabel="Week (WoW)" value="week" default=true/>
    <ButtonGroupItem valueLabel="Month (MoM)" value="month"/>
    <ButtonGroupItem valueLabel="Last 12 months" value="all"/>
</ButtonGroup>

<!-- ══════════════ A. KEY HEADLINES ══════════════ -->
<h2 class="section-heading">Key headlines<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">The company pulse, total-first. <strong>Total WAU</strong> (desktop + mobile, rolling 7 days) is the clean real-user signal for a weekly read — Total <em>MAU</em> is distorted by the April-2026 bot spike, so we headline WAU. <strong>WHU</strong> = Weekly Habitual Users with ≥3 active days in the week (the Product north-star, METRICS_ROADMAP §2.1). <strong>New users / week</strong> = first-opens this week vs last. <strong>Stickiness</strong> = DAU ÷ WAU. <strong>Mobile MAU</strong> shown with a clean MoM. <strong>Crash-free</strong> from <code>app_exception</code> (mobile).</span></span></h2>

<Grid cols=4>
  <BigValue data={_pulse} value=total_wau comparison=wau_wow comparisonFmt=pct1 comparisonTitle="WoW" fmt=num0 title="Total WAU (desktop + mobile)"/>
  <BigValue data={_pulse} value=total_whu comparison=whu_wow comparisonFmt=pct1 comparisonTitle="WoW" fmt=num0 title="WHU · habitual (≥3 days/wk)"/>
  <BigValue data={_newusers} value=new_cur comparison=new_wow comparisonFmt=pct1 comparisonTitle="WoW" fmt=num0 title="New users / week"/>
  <BigValue data={_pulse} value=total_dau fmt=num0 title="Total DAU"/>
</Grid>
<Grid cols=4>
  <BigValue data={_pulse} value=stickiness fmt=pct1 title="Stickiness (DAU/WAU)"/>
  <BigValue data={_pulse} value=mobile_mau comparison=mobile_mau_mom comparisonFmt=pct1 comparisonTitle="MoM" fmt=num0 title="Mobile MAU"/>
  <BigValue data={_pulse} value=desktop_wau comparison=desktop_wow comparisonFmt=pct1 comparisonTitle="WoW" fmt=num0 title="Desktop WAU"/>
  <BigValue data={_crash} value=android_cf fmt=pct1 title="Crash-free (Android)"/>
</Grid>

<!-- ══════════════ B. INSIGHTS (auto, rule-based) ══════════════ -->
<h2 class="section-heading">What the numbers say<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Generated from the data by rules: direction + magnitude of the WoW delta, the biggest-moving platform, and standing product flags. Refreshes with each build.</span></span></h2>

{#if _pulse[0].wau_wow < 0}
<div class="insight bad"><p><span class="tag">▼ Reach down.</span> Total WAU <Value data={_pulse} column=wau_wow fmt=pct1/> WoW — biggest drag is {#if _pulse[0].mobile_wow < _pulse[0].desktop_wow}Mobile (<Value data={_pulse} column=mobile_wow fmt=pct1/>){:else}Desktop (<Value data={_pulse} column=desktop_wow fmt=pct1/>){/if}. Drill platform → OS below.</p></div>
{:else}
<div class="insight good"><p><span class="tag">▲ Reach up.</span> Total WAU <Value data={_pulse} column=wau_wow fmt=pct1/> WoW — led by {#if _pulse[0].mobile_wow > _pulse[0].desktop_wow}Mobile (<Value data={_pulse} column=mobile_wow fmt=pct1/>){:else}Desktop (<Value data={_pulse} column=desktop_wow fmt=pct1/>){/if}.</p></div>
{/if}

{#if _pulse[0].whu_wow < 0}
<div class="insight warn"><p><span class="tag">🟡 Habit softening.</span> WHU (≥3 days/wk) <Value data={_pulse} column=whu_wow fmt=pct1/> WoW — fewer users are returning as a daily habit, the leading indicator of future WAU.</p></div>
{:else}
<div class="insight good"><p><span class="tag">🟢 Habit building.</span> WHU (≥3 days/wk) <Value data={_pulse} column=whu_wow fmt=pct1/> WoW — the habitual base that feeds future WAU is growing.</p></div>
{/if}

<div class="insight bad"><p><span class="tag">🔴 Wallet creation leaks.</span> Of everyone who confirms a password, ~38% never reach "wallet created" — the single biggest fixable funnel drop (see below).</p></div>
<div class="insight warn"><p><span class="tag">🟡 HP referral loop is flat.</span> <Value data={_hp} column=referral_attempts fmt=num0/> claim attempts, only <Value data={_hp} column=referral_ok fmt=num0/> succeed — virality ≈ 0.</p></div>

<h3 class="subsection-heading">Lifetime totals</h3>
<Grid cols=4>
  <BigValue data={_totals} value=swap_volume fmt='"$"#,##0' title="Cumulative swap volume"/>
  <BigValue data={_totals} value=wallets fmt=num0 title="Wallets created*"/>
  <BigValue data={_totals} value=hp_earn_actions fmt=num0 title="HP earn actions"/>
  <BigValue data={_totals} value=markets fmt=num0 title="Markets (≥100 users)"/>
</Grid>
<p class="text-xs text-gray-500 mt-1">*Includes the April-2026 bot spike (~205K of these are non-organic). Organic wallet creation runs ~150–230/month.</p>

<!-- ══════════════ C. TRENDS (grain-aware) ══════════════ -->
<h2 class="section-heading">Trend — active users<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Switches with the period filter: <strong>Week</strong> = weekly active users (recent clean weeks); <strong>Month / Last 12 months</strong> = monthly active users. Split by OS so you can localize a move.</span></span></h2>

{#if inputs.grain === 'week'}
<LineChart data={_wau_weekly} x=period y=active_users series=platform yAxisTitle="Weekly active users" title="Weekly active users by OS (recent weeks)"/>
<p class="text-xs text-gray-500">Recent weeks shown; the Mar–Apr 2026 bot-spike weeks are excluded (see Methodology).</p>
{:else}
<LineChart data={_au_monthly} x=period y=active_users series=platform yAxisTitle="Monthly active users" title="Monthly active users by OS"/>
<p class="text-xs text-gray-500">⚠ April 2026 desktop (Windows/macOS) is inflated by a tracking anomaly — read the desktop line with suspicion.</p>
{/if}

<!-- ══════════════ D. GRAPHS ══════════════ -->
<h2 class="section-heading">Where it's happening</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Top markets (mobile)<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Mobile users by country, last 200 days. Indonesia + India ≈ 40% — concentration to watch.</span></span></h3>
  <BarChart data={_geo} x=country y=users swapXY=true yAxisTitle="Users"/>
</div>
<div>
  <h3 class="subsection-heading">Wallet creation funnel<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Unique users per step (lifetime). The drop from "password confirmed" to "wallet created" is the ~38% creation-failure leak.</span></span></h3>
  <BarChart data={_funnel} x=step_label y=unique_users swapXY=true sort=false yAxisTitle="Users"/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Swap volume by chain<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Cumulative swap volume (USD) by chain — BSC is ~98.5% of all volume.</span></span></h3>
  <BarChart data={_chain} x=chain_name y=volume_usd swapXY=true yAxisTitle="Volume (USD)"/>
</div>
<div>
  <h3 class="subsection-heading">Windows week-1 retention<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">% of each weekly install cohort still active 7 days later. The genuine bright spot — climbing from ~9% to ~27%.</span></span></h3>
  <LineChart data={_retention} x=cohort y=week_1_rate yAxisTitle="Week-1 retention" yFmt=pct0/>
</div>
</Grid>

<!-- ══════════════ E. ANALYSIS ══════════════ -->
<h2 class="section-heading">What to do next</h2>

<Grid cols=3>
<div class="action-col">
  <h3 class="subsection-heading" style="color:var(--bad-fg)">🔴 Fix first</h3>
  <ul>
    <li>Wallet creation failures (~38% after password)</li>
    <li>Swap success rate sliding (92% → 68.5%)</li>
    <li>HP identity instrumentation (earner counts unreliable)</li>
  </ul>
</div>
<div class="action-col">
  <h3 class="subsection-heading" style="color:var(--warn-fg)">🟡 Invest in</h3>
  <ul>
    <li>Mobile reactivation in Indonesia / India</li>
    <li>Wallet day-1 / day-7 return hooks</li>
    <li>HP referral reward &amp; share flow</li>
  </ul>
</div>
<div class="action-col">
  <h3 class="subsection-heading" style="color:var(--good-fg)">🟢 Protect</h3>
  <ul>
    <li>Windows retention gains (9% → 27%)</li>
    <li>Crash-free rate (98–99%)</li>
    <li>HP quest-claim loop (93.6%)</li>
  </ul>
</div>
</Grid>

<details>
<summary class="text-sm text-gray-500" style="cursor:pointer;margin-top:1rem">What we can't answer yet (instrumentation gaps)</summary>
<p class="text-sm text-gray-500">Shield / VPN / search / media usage (0 events), ad coverage &amp; revenue / WMA (0 ad events), desktop crash rate, and true HP active earners (identity fix needed) — see METRICS_ROADMAP.md and HP_DATA_ISSUES.md.</p>
</details>

<!-- ══════════════ Methodology ══════════════ -->
<h2 class="section-heading">Methodology &amp; data quality</h2>
<ul class="text-sm text-gray-500">
  <li><strong>April 2026 anomaly</strong> — a bot/automation spike inflates desktop active users (~615K vs ~4–8K) and new wallets (205K in one month). Weekly trend excludes the contaminated weeks; monthly view flags them.</li>
  <li><strong>Wallet Jan–Apr volume gap</strong> — a known tracking-pipeline gap (zeros), recovered from May.</li>
  <li><strong>Herond Point</strong> — <code>user_id</code> is missing on 55–100% of HP events and <code>hp_session_id</code> is a constant, so earner counts are a floor (HP_DATA_ISSUES.md).</li>
  <li><strong>Organic only</strong> — wallet / HP metrics exclude <code>script</code>-tagged bot traffic.</li>
  <li>Active-user identity: <code>user_id</code> if present, else <code>device_id</code> (desktop) / <code>user_pseudo_id</code> (mobile GA4). Data as of <Value data={_pulse} column=data_as_of/>.</li>
</ul>

<style>
  /* Insight callouts (rule-based) — shadcn Alert-like, using the design tokens */
  :global(.insight) {
    border-left: 3px solid hsl(var(--twc-primary));
    background: color-mix(in oklch, hsl(var(--twc-primary)) 8%, transparent);
    padding: 0.75rem 1rem; border-radius: 0.5rem; margin: 0.5rem 0;
  }
  :global(.insight p) { margin: 0; font-size: 0.9rem; }
  :global(.insight .tag) { font-weight: 700; }
  :global(.insight.bad)  { border-left-color: #dc2626; background: color-mix(in oklch, #dc2626 8%, transparent); }
  :global(.insight.warn) { border-left-color: #d97706; background: color-mix(in oklch, #d97706 10%, transparent); }
  :global(.insight.good) { border-left-color: #16a34a; background: color-mix(in oklch, #16a34a 10%, transparent); }
  :root { --bad-fg: #dc2626; --warn-fg: #b45309; --good-fg: #15803d; }
  :global(.action-col ul) { margin: 0; padding-left: 1.1rem; font-size: 0.9rem; line-height: 1.7; }

  /* Hover-info icon + tooltip (same pattern as the other pages) */
  :global(.info-icon) {
    display: inline-flex; align-items: center; justify-content: center;
    width: 1.125rem; height: 1.125rem; margin-left: 0.5rem; border-radius: 9999px;
    background: hsl(var(--twc-base-300)); color: hsl(var(--twc-base-content));
    font-size: 0.7rem; font-weight: 700; vertical-align: middle; cursor: help;
    text-transform: none; letter-spacing: 0;
  }
  :global(.info-tooltip) {
    visibility: hidden; position: absolute; left: 1.5rem; top: 1.4rem; z-index: 50;
    width: 24rem; max-width: 80vw; background: hsl(var(--twc-base-100));
    border: 1px solid hsl(var(--twc-base-300)); border-radius: 0.5rem;
    box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.06);
    padding: 1rem; font-size: 0.8125rem; font-weight: 400;
    color: hsl(var(--twc-base-content)); line-height: 1.55;
    text-transform: none; letter-spacing: 0; text-align: left;
  }
  :global(.info-tooltip code) { font-size: 0.75rem; background: hsl(var(--twc-base-200)); padding: 0 3px; border-radius: 3px; }
  :global(.info-wrap:hover .info-tooltip) { visibility: visible; }
</style>
