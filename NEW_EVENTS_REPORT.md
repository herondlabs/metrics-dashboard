# New Events Report — last 30 days

> As of **2026-06-22**. Source: BigQuery `analytics.events` (Herond Browser custom telemetry, all
> platforms) + `analytics_511186310` (Firebase GA4, mobile). Method: scanned a 200-day window for
> each event's first appearance, kept events whose `first_seen ≥ today − 30d`. **25 new events** in
> two clear instrumentation waves (2026-06-19 and 2026-06-22). "Events" = count over the window
> (≈ lifetime, since these are new). "Feature" is the human grouping — the auto-categorizer does
> not yet cover several of these (see Notes).

## Summary by wave

| Wave | Feature | # events |
|---|---|---|
| **2026-06-22** | New Tab Banner | 3 |
| **2026-06-19** | Herond Point (sessions, quests, check-in, referral, lottery) | 11 |
| **2026-06-19** | Onboarding (new step flow) | 3 |
| **2026-06-19** | Browser / UI | 2 |
| **2026-06-08 → 12** | Web3 / dApp | 3 |
| **2026-06-08 → 11** | Community links | 2 |
| **2026-06-08** | Notification (mobile GA4) | 1 |

## Full list (newest first)

| # | Event Name | First seen | Feature | Platform | Events | Users | Trigger | Behavior |
|--:|---|---|---|---|--:|--:|---|---|
| 1 | `load_new_tab_banner` | 2026-06-22 | New Tab Banner | Browser (D+M) | 1,158 | 5 | Load | New-tab banner loaded |
| 2 | `click_new_tab_banner` | 2026-06-22 | New Tab Banner | Browser (D+M) | 51 | 1 | Tap | Taps the new-tab banner |
| 3 | `dismiss_new_tab_banner` | 2026-06-22 | New Tab Banner | Browser (D+M) | 28 | 3 | Tap | Dismisses the new-tab banner |
| 4 | `end_hp_session` | 2026-06-19 | Herond Point | Browser (D+M) | 1,286 | 25 | Auto | Ends a Herond Point session |
| 5 | `switch_tab` | 2026-06-19 | Browser / UI | Browser (D+M) | 843 | 12 | Tap | Switches browser tab |
| 6 | `complete_daily_checkin` | 2026-06-19 | Herond Point | Browser (D+M) | 612 | 23 | Action | Completes the daily check-in |
| 7 | `click_banner` | 2026-06-19 | Herond Point | Browser (D+M) | 257 | 4 | Tap | Taps a (Herond Point) banner |
| 8 | `complete_browse_cycle` | 2026-06-19 | Herond Point | Browser (D+M) | 166 | 2 | Action | Completes a browse cycle (earn loop) |
| 9 | `view_onboarding_step` | 2026-06-19 | Onboarding | Browser (D+M) | 143 | 9 | Screen view | Views an onboarding step |
| 10 | `interact_onboarding_step` | 2026-06-19 | Onboarding | Browser (D+M) | 124 | 9 | Action | Interacts with an onboarding step |
| 11 | `click_more_quests` | 2026-06-19 | Herond Point | Browser (D+M) | 64 | 2 | Tap | Taps "more quests" |
| 12 | `claim_lottery_ticket` | 2026-06-19 | Herond Point | Browser (D+M) | 63 | 0* | Action | Claims a lottery ticket |
| 13 | `complete_quest` | 2026-06-19 | Herond Point | Browser (D+M) | 51 | 4 | Action | Completes a quest |
| 14 | `start_hp_session` | 2026-06-19 | Herond Point | Browser (D+M) | 42 | 12 | Auto | Starts a Herond Point session |
| 15 | `click_tooltip` | 2026-06-19 | Browser / UI | Browser (D+M) | 26 | 2 | Tap | Taps a tooltip |
| 16 | `skip_ref_code` | 2026-06-19 | Herond Point | Browser (D+M) | 22 | 7 | Tap | Skips entering a referral code |
| 17 | `claim_ref_code` | 2026-06-19 | Herond Point | Browser (D+M) | 16 | 2 | Action | Claims a referral code |
| 18 | `skip_onboarding_step` | 2026-06-19 | Onboarding | Browser (D+M) | 7 | 0* | Tap | Skips an onboarding step |
| 19 | `share_referral_code` | 2026-06-19 | Herond Point | Browser (D+M) | 5 | 0* | Tap | Shares a referral code |
| 20 | `sign_dapp_request_confirmed` | 2026-06-12 | Web3 / dApp | Browser (D+M) | 21 | 0* | Success | Confirms a dApp sign request |
| 21 | `web3_rpc_detected` | 2026-06-11 | Web3 / dApp | Browser (D+M) | 16 | 0* | Auto | A web3 RPC call detected |
| 22 | `click_about_community_telegram` | 2026-06-11 | Community | Browser (D+M) | 2 | 1 | Tap | Taps the Telegram community link |
| 23 | `confirm_dapp_token_approval` | 2026-06-10 | Web3 / dApp | Browser (D+M) | 1 | 0* | Action | Confirms a dApp token approval |
| 24 | `click_about_community_discord` | 2026-06-08 | Community | Browser (D+M) | 2 | 1 | Tap | Taps the Discord community link |
| 25 | `notification_dismiss` | 2026-06-08 | Notification | Mobile (GA4) | 1 | 1 | Notification | Dismisses a notification |

\* `Users = 0` means `user_id` is null on those rows (fired by anonymous / device-only sessions, or
airdrop-bot traffic). Count by `device_id` instead for a real reach number.

## Notes & recommendations
1. **Two instrumentation waves:** the big one on **2026-06-19** is the **Herond Point** program
   (sessions, daily check-in, quests, referral, lottery) + a **new onboarding step flow**; a smaller
   **New Tab Banner** wave shipped **2026-06-22** (still ramping — only 1–5 users, looks like a staged
   rollout).
2. **Category gaps** — the auto-categorizer in `scripts/event-tracking/build.mjs` mis-buckets several
   of these: `start_hp_session`/`end_hp_session` → *Engagement (auto)* (the word "session"),
   `complete_browse_cycle` / `click_banner` / `*_new_tab_banner` / `switch_tab` / `click_tooltip` →
   *Other*, `confirm_dapp_token_approval` → *Portfolio* ("token"). Recommend extending the **Herond
   Point** rule with `hp_session|browse_cycle|daily_checkin|banner` and adding a **Browser / UI** rule
   for `tab|tooltip`.
3. **`click_point_entry`** (the event you asked about earlier) is still **not shipped** — but the
   Herond Point entry/engagement is already captured by `start_hp_session` / `click_banner`. Worth
   confirming the intended event name with the client team.
4. **Web3/dApp surface** is growing (`web3_rpc_detected`, `confirm_dapp_token_approval`,
   `sign_dapp_request_confirmed`) — candidates for a future dApp-usage section.
