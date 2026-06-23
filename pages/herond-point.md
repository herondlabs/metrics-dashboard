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

<h1 class="text-2xl font-bold mb-1">Herond Point</h1>
<p class="text-sm text-gray-500 mb-4">Browse-to-earn rewards — sessions, daily check-in, browse cycles, quests, lottery & referral. KPIs over the last 30 days; trends &amp; breakdowns over the last 60 days. Engagement unit = HP session (<code>hp_session_id</code>).</p>

<h2 class="section-heading">Headline KPIs · Last 30 days</h2>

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

<h2 class="section-heading">Engagement · Last 60 days</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">HP events / day</h3>
  <LineChart data={_hp_sessions_daily} x=date y=hp_events yAxisTitle="HP events"/>
</div>
<div>
  <h3 class="subsection-heading">Active earners / day</h3>
  <LineChart data={_hp_sessions_daily} x=date y=active_earners yAxisTitle="Earners"/>
</div>
</Grid>

<h3 class="subsection-heading">Earn actions / day (by type)</h3>
<LineChart data={_hp_actions_daily} x=date y=events series=action yAxisTitle="Successful actions"/>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Session end reason</h3>
  <BarChart data={_hp_end_reason} x=end_reason y=sessions swapXY=true yAxisTitle="Sessions"/>
</div>
<div>
  <h3 class="subsection-heading">Session entry source · surface</h3>
  <BarChart data={_hp_entry} x=entry y=sessions swapXY=true yAxisTitle="Sessions"/>
</div>
</Grid>

<h2 class="section-heading">Browse-to-earn loop · Last 60 days</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Browse cycles by position in day</h3>
  <BarChart data={_hp_browse_depth} x=cycle_in_day y=cycles yAxisTitle="Cycles"/>
</div>
<div>
  <h3 class="subsection-heading">Weekly cycle progress (cycles done in week)</h3>
  <BarChart data={_hp_weekly_cycles} x=weekly_cycles_done y=observations yAxisTitle="Observations"/>
</div>
</Grid>

<h2 class="section-heading">Daily check-in streak · Last 60 days</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Check-ins by day in 7-day cycle</h3>
  <BarChart data={_hp_checkin_streak} x=day_in_cycle y=checkins yAxisTitle="Check-ins"/>
</div>
<div>
  <h3 class="subsection-heading">Distinct users by day in cycle</h3>
  <BarChart data={_hp_checkin_streak} x=day_in_cycle y=users yAxisTitle="Users"/>
</div>
</Grid>

<h2 class="section-heading">Quests · Last 60 days</h2>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Quest funnel (event counts)</h3>
  <BarChart data={_hp_quest_funnel} x=step y=events swapXY=true sort=false yAxisTitle="Events"/>
</div>
<div>
  <h3 class="subsection-heading">Quest by A/B group</h3>
  <BarChart data={_hp_quest_group} x=ab_group y=events series=metric type=grouped yAxisTitle="Events"/>
</div>
</Grid>

<Grid cols=2>
<div>
  <h3 class="subsection-heading">Quest card clicks by destination</h3>
  <BarChart data={_hp_quest_dest} x=destination y=clicks swapXY=true yAxisTitle="Clicks"/>
</div>
<div>
  <h3 class="subsection-heading">Completed quests by social provider</h3>
  <BarChart data={_hp_quest_oauth} x=oauth_provider y=completed swapXY=true yAxisTitle="Completed"/>
</div>
</Grid>

<h2 class="section-heading">Referral · Last 60 days</h2>

<BarChart data={_hp_referral_funnel} x=step y=events swapXY=true sort=false yAxisTitle="Events"/>

<h2 class="section-heading">Promo, onboarding &amp; UI · Last 60 days</h2>

<Grid cols=3>
<div>
  <h3 class="subsection-heading">Promo banner clicks</h3>
  <BarChart data={_hp_banner} x=banner y=clicks swapXY=true yAxisTitle="Clicks"/>
</div>
<div>
  <h3 class="subsection-heading">HP onboarding funnel</h3>
  <BarChart data={_hp_onboarding} x=step y=events swapXY=true sort=false yAxisTitle="Events"/>
</div>
<div>
  <h3 class="subsection-heading">Tooltip interactions</h3>
  <BarChart data={_hp_tooltip} x=action y=events yAxisTitle="Events"/>
</div>
</Grid>

<h2 class="section-heading">All Herond Point events · Last 60 days</h2>

<BarChart data={_hp_event_volume} x=event_name y=events swapXY=true sort=true yAxisTitle="Events"/>

<DataTable data={_hp_event_volume} rows=20>
  <Column id=event_name       title="Event"/>
  <Column id=events           title="Events" fmt=num0 align=right/>
  <Column id=identified_users title="Identified users" fmt=num0 align=right/>
  <Column id=first_seen       title="First seen"/>
</DataTable>
