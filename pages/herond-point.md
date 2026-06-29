---
title: Herond Point
sidebar_position: 3
max_width: 1400
hide_title: true
---

```_hp_kpi
SELECT * FROM herond_us.hp_kpi
```
```_hp_sessions_daily
SELECT date, active_earners, session_starts, hp_events FROM herond_us.hp_sessions_daily ORDER BY date
```
```_hp_actions_daily
SELECT date, action, events FROM herond_us.hp_actions_daily ORDER BY date, action
```
```_hp_end_reason
SELECT end_reason, sessions FROM herond_us.hp_session_end_reason ORDER BY sessions DESC
```
```_hp_entry
SELECT entry, sessions FROM herond_us.hp_entry_source ORDER BY sessions DESC
```
```_hp_checkin_streak
SELECT day_in_cycle, checkins, users FROM herond_us.hp_checkin_streak ORDER BY day_in_cycle
```
```_hp_browse_depth
SELECT cycle_in_day, cycles FROM herond_us.hp_browse_cycle_depth ORDER BY cycle_in_day
```
```_hp_weekly_cycles
SELECT weekly_cycles_done, observations FROM herond_us.hp_weekly_cycles ORDER BY weekly_cycles_done
```
```_hp_quest_funnel
SELECT step_order, step, events FROM herond_us.hp_quest_funnel ORDER BY step_order
```
```_hp_quest_group
SELECT ab_group, metric, events FROM herond_us.hp_quest_by_group ORDER BY ab_group, metric
```
```_hp_quest_dest
SELECT destination, clicks FROM herond_us.hp_quest_destination ORDER BY clicks DESC
```
```_hp_quest_oauth
SELECT oauth_provider, completed FROM herond_us.hp_quest_oauth ORDER BY completed DESC
```
```_hp_referral_funnel
SELECT step_order, step, events FROM herond_us.hp_referral_funnel ORDER BY step_order
```
```_hp_banner
SELECT banner, clicks FROM herond_us.hp_banner_clicks ORDER BY clicks DESC
```
```_hp_onboarding
SELECT step_order, step, events FROM herond_us.hp_onboarding_funnel ORDER BY step_order
```
```_hp_tooltip
SELECT action, events FROM herond_us.hp_tooltip_actions ORDER BY events DESC
```
```_hp_event_volume
SELECT event_name, events, identified_users, first_seen FROM herond_us.hp_event_volume ORDER BY events DESC
```
```_hp_newtab
SELECT impressions, clicks, dismisses, ctr, dismiss_rate FROM herond_us.hp_newtab_banner
```
```_hp_newtab_daily
SELECT date, metric, events FROM herond_us.hp_newtab_banner_daily ORDER BY date, metric
```

<h1 class="text-2xl font-bold mb-1">Herond Point</h1>
<p class="text-sm text-gray-500 mb-4">Browse-to-earn rewards — sessions, daily check-in, browse cycles, quests, lottery &amp; referral. KPIs over the last 30 days; trends &amp; breakdowns over the last 60 days. Hover the <span class="info-icon">i</span> on any heading for a full explanation.</p>

<h2 class="section-heading">Headline KPIs · Last 30 days<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">A Herond Point event is any event carrying the <code>hp_session_id</code> parameter (19 event types).<br/><br/><strong>Active earners</strong> — distinct logged-in <code>user_id</code> with ≥1 HP event. A floor: many HP events don't carry <code>user_id</code>.<br/><strong>Session starts</strong> — count of <code>start_hp_session</code> (one per HP open).<br/><strong>Median session (sec)</strong> — median <code>hp_session_duration_sec</code> on <code>end_hp_session</code>.<br/><strong>Earn actions</strong> — successful daily check-ins + browse cycles + quest claims + lottery tickets.<br/><strong>Daily check-ins / Browse cycles / Quest claims / Lottery tickets</strong> — count of successful events of that type.<br/><strong>Quest claim success</strong> — successful <code>claim_quest</code> ÷ all <code>claim_quest</code>.<br/><strong>Referral success / attempts</strong> — outcomes of <code>claim_ref_code</code>.</span></span></h2>

<Grid cols=4>
  <BigValue data={_hp_kpi} value=active_earners      title="Active earners" fmt=num0/>
  <BigValue data={_hp_kpi} value=session_starts      title="Session starts" fmt=num0/>
  <BigValue data={_hp_kpi} value=median_session_sec  title="Median session (sec)" fmt=num0/>
  <BigValue data={_hp_kpi} value=earn_actions        title="Earn actions (total)" fmt=num0/>
</Grid>

<Grid cols=4>
  <BigValue data={_hp_kpi} value=daily_checkins   title="Daily check-ins" fmt=num0/>
  <BigValue data={_hp_kpi} value=browse_cycles    title="Browse cycles" fmt=num0/>
  <BigValue data={_hp_kpi} value=quest_claims     title="Quest claims (success)" fmt=num0/>
  <BigValue data={_hp_kpi} value=quest_claim_rate title="Quest claim success" fmt='#,##0.0"%"'/>
</Grid>

<Grid cols=3>
  <BigValue data={_hp_kpi} value=lottery_tickets    title="Lottery tickets claimed" fmt=num0/>
  <BigValue data={_hp_kpi} value=referral_ok        title="Referral claims (success)" fmt=num0/>
  <BigValue data={_hp_kpi} value=referral_attempts  title="Referral claim attempts" fmt=num0/>
</Grid>

<h2 class="section-heading">Engagement · Last 60 days<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Daily Herond Point activity and how sessions begin and end. Trends are by calendar day over the last 60 days.</span></span></h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">HP events / day<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Total Herond Point events fired per day across all 19 HP event types — the overall activity volume of the feature.</span></span></h3>
  <LineChart data={_hp_sessions_daily} x=date y=hp_events yAxisTitle="HP events"/>
</div>
<div>
  <h3 class="subsection-heading">Active earners / day<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Distinct logged-in users (<code>user_id</code>) with ≥1 HP event each day. Undercounts — most HP events do not carry a <code>user_id</code>, so treat this as a floor.</span></span></h3>
  <LineChart data={_hp_sessions_daily} x=date y=active_earners yAxisTitle="Earners"/>
</div>
</Grid>

<h3 class="subsection-heading">Earn actions / day (by type)<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Successful earn actions per day, split by type: <strong>daily check-in</strong>, <strong>browse cycle</strong>, <strong>quest claim</strong>, <strong>lottery ticket</strong>. Only rows with <code>status = success</code> are counted.</span></span></h3>
<LineChart data={_hp_actions_daily} x=date y=events series=action yAxisTitle="Successful actions"/>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Session end reason<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Why Herond Point sessions ended (<code>end_hp_session.end_reason</code>). Note: <code>end_hp_session</code> currently fires on every tab-switch-away, so it far outnumbers session starts.</span></span></h3>
  <BarChart data={_hp_end_reason} x=end_reason y=sessions swapXY=true yAxisTitle="Sessions"/>
</div>
<div>
  <h3 class="subsection-heading">Session entry source · surface<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Where a session started: <code>start_hp_session</code>'s <code>entry_source</code> · <code>surface_type</code>. Currently all sessions enter from the new-tab badge into the sidebar surface.</span></span></h3>
  <BarChart data={_hp_entry} x=entry y=sessions swapXY=true yAxisTitle="Sessions"/>
</div>
</Grid>

<h2 class="section-heading">Browse-to-earn loop · Last 60 days<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">The core earn mechanic: users earn by completing <strong>browse cycles</strong> while an HP session is active.</span></span></h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Browse cycles by position in day<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip"><code>complete_browse_cycle.cycle_in_day</code> — whether it was the 1st, 2nd, 3rd or 4th cycle completed that day. Shows how deep users go each day before stopping.</span></span></h3>
  <BarChart data={_hp_browse_depth} x=cycle_in_day y=cycles yAxisTitle="Cycles"/>
</div>
<div>
  <h3 class="subsection-heading">Weekly cycle progress<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Distribution of <code>weekly_cycles_done</code> (cumulative cycles completed in the week, captured at each event) — progress toward the weekly cycle target.</span></span></h3>
  <BarChart data={_hp_weekly_cycles} x=weekly_cycles_done y=observations yAxisTitle="Observations"/>
</div>
</Grid>

<h2 class="section-heading">Daily check-in streak · Last 60 days<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip"><strong>Daily check-in</strong> runs on a 7-day cycle; completing the streak unlocks the weekly lottery bonus (<code>claim_lottery_ticket</code>, <code>claim_type = weekly_5d_bonus</code>).</span></span></h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Check-ins by day in 7-day cycle<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Successful <code>complete_daily_checkin</code> grouped by <code>day_in_cycle</code> (1–7). The fall from day 1 to day 7 is streak attrition — how many make it through the week.</span></span></h3>
  <BarChart data={_hp_checkin_streak} x=day_in_cycle y=checkins yAxisTitle="Check-ins"/>
</div>
<div>
  <h3 class="subsection-heading">Distinct users by day in cycle<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Distinct identified users reaching each day of the 7-day cycle — retention through the streak (subject to the same <code>user_id</code> gaps noted above).</span></span></h3>
  <BarChart data={_hp_checkin_streak} x=day_in_cycle y=users yAxisTitle="Users"/>
</div>
</Grid>

<h2 class="section-heading">Quests · Last 60 days<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip"><strong>Quests</strong> are tasks that grant points. A live A/B experiment splits users into groups <code>A1 / A2 / B1 / B2</code> (the <code>group</code> param).</span></span></h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Quest funnel (event counts)<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Event counts: card clicks → completed → claimed (success / fail). <strong>This is NOT a clean sequential funnel</strong> — <code>claim_quest</code> fires far more often than <code>complete_quest</code> (claims repeat / auto-fire), so "claimed" can exceed "completed". Read it as raw event volume, not a conversion funnel.</span></span></h3>
  <BarChart data={_hp_quest_funnel} x=step y=events swapXY=true sort=false yAxisTitle="Events"/>
</div>
<div>
  <h3 class="subsection-heading">Quest by A/B group<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Card clicks / completed / claimed split by experiment group (<code>A1 / A2 / B1 / B2</code>) so the variants can be compared.</span></span></h3>
  <BarChart data={_hp_quest_group} x=ab_group y=events series=metric type=grouped yAxisTitle="Events"/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Quest card clicks by destination<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Where a quest card sends the user (<code>click_quest_card.destination</code>): <code>wallet</code>, <code>external_oauth</code>, <code>in_app</code>, or <code>browser_settings</code>.</span></span></h3>
  <BarChart data={_hp_quest_dest} x=destination y=clicks swapXY=true yAxisTitle="Clicks"/>
</div>
<div>
  <h3 class="subsection-heading">Completed quests by social provider<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip"><code>complete_quest.oauth_provider</code> — social-task quests completed via Telegram / Twitter / Discord. "none / non-social" = quests that aren't OAuth-based.</span></span></h3>
  <BarChart data={_hp_quest_oauth} x=oauth_provider y=completed swapXY=true yAxisTitle="Completed"/>
</div>
</Grid>

<h2 class="section-heading">Referral · Last 60 days<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Referral entry (claim a code vs skip), claim outcome, and sharing. Note: <code>claim_ref_code</code> is currently mostly <code>api_error</code>, so "claim success" is far below "claim attempts".</span></span></h2>

<BarChart data={_hp_referral_funnel} x=step y=events swapXY=true sort=false yAxisTitle="Events"/>

<h2 class="section-heading">Promo, onboarding &amp; UI · Last 60 days<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Promo banners that drive entry, the in-HP tutorial, and in-session UI interactions.</span></span></h2>

<Grid cols=3>
<div>
  <h3 class="subsection-heading">Promo banner clicks<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip"><code>click_banner</code> by <code>banner_type</code> → <code>destination</code> (e.g. spin promo, invite). No banner <em>impression</em> event exists, so click-through rate isn't measurable yet.</span></span></h3>
  <BarChart data={_hp_banner} x=banner y=clicks swapXY=true yAxisTitle="Clicks"/>
</div>
<div>
  <h3 class="subsection-heading">HP onboarding funnel<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">The in-Herond-Point tutorial: a step is viewed → interacted with → (or) skipped.</span></span></h3>
  <BarChart data={_hp_onboarding} x=step y=events swapXY=true sort=false yAxisTitle="Events"/>
</div>
<div>
  <h3 class="subsection-heading">Tooltip interactions<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip"><code>click_tooltip.action</code>: opened / closed / cta_clicked — how users engage with in-session helper tooltips.</span></span></h3>
  <BarChart data={_hp_tooltip} x=action y=events yAxisTitle="Events"/>
</div>
</Grid>

<h2 class="section-heading">New-tab banner · Herond Point promo · Last 60 days<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">The Herond Point promo banner on the browser <strong>new-tab page</strong> (the "Building your Proof of Contribution" card), tracked by <code>load_new_tab_banner</code> → <code>click_new_tab_banner</code> / <code>dismiss_new_tab_banner</code>.<br/><br/><strong>Separate surface:</strong> these events do <em>not</em> carry <code>hp_session_id</code>, so they sit outside the 19 HP events and aren't yet linked into the HP session funnel.<br/><strong>CTR is computable here</strong> (unlike the in-HP sidebar banner above) because an impression event (<code>load</code>) exists.<br/>Counts <em>all</em> new-tab banners — no <code>banner_id</code> is available to isolate the HP promo. Shipped 2026-06-22 (staged rollout), so volumes are small and mostly anonymous.</span></span></h2>

<Grid cols=4>
  <BigValue data={_hp_newtab} value=impressions  title="Impressions (loads)" fmt=num0/>
  <BigValue data={_hp_newtab} value=clicks       title="Clicks" fmt=num0/>
  <BigValue data={_hp_newtab} value=ctr          title="Click-through rate" fmt='#,##0.0"%"'/>
  <BigValue data={_hp_newtab} value=dismisses    title="Dismisses" fmt=num0/>
</Grid>

<h3 class="subsection-heading">New-tab banner daily (impressions vs clicks vs dismisses)<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Daily volume of <code>load_new_tab_banner</code> (impressions), <code>click_new_tab_banner</code> and <code>dismiss_new_tab_banner</code> over the last 60 days. Shows the staged-rollout ramp since 2026-06-22.</span></span></h3>
<LineChart data={_hp_newtab_daily} x=date y=events series=metric yAxisTitle="Events"/>

<h2 class="section-heading">All Herond Point events · Last 60 days<span class="relative inline-block info-wrap"><span class="info-icon">i</span><span class="info-tooltip">Every HP event (those carrying <code>hp_session_id</code>) by total volume. "Identified users" = distinct <code>user_id</code> — a floor, since most events lack <code>user_id</code>.</span></span></h2>

<BarChart data={_hp_event_volume} x=event_name y=events swapXY=true sort=true yAxisTitle="Events"/>

<DataTable data={_hp_event_volume} rows=20>
  <Column id=event_name       title="Event"/>
  <Column id=events           title="Events" fmt=num0 align=right/>
  <Column id=identified_users title="Identified users" fmt=num0 align=right/>
  <Column id=first_seen       title="First seen"/>
</DataTable>

<style>
  /* Hover-info icon + tooltip (mirrors the pattern used on the Browser page) */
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
