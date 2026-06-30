# Instrumentation Spec — Activation & Core-Feature Events (for the dev team)

> Draft 2026-06-30. Owner: Metrics. Goal: let the dashboard measure **value, not just
> presence** — did a user reach Herond's "aha" (a protected, default browser) and which
> features deliver that value. Today only engagement / downloads / wallet are tracked, so
> "why users come / what they use / where they drop off" is unanswerable for the browser
> itself. Companion: [METRICS_ROADMAP.md](METRICS_ROADMAP.md) §4 (broader event backlog).

## Why this is P0
The product is a **privacy browser** (Shield/adblock) + attention economy. Its core promise —
private, default, daily browsing — has **zero events**. We can count installs and active users
but cannot tell whether anyone actually turned on protection or made Herond their default. Every
"is the product working?" question depends on the events below.

## Conventions (keep consistent with existing pipeline)
- `snake_case` event + param names. Always send `app_version`, `os`/`platform`.
- Keep the anonymous `device_id` / logged-in `user_id` split; **set Firebase `user_id`** so
  mobile↔desktop dedup works.
- Keep the `script` bot-filter param so organic-only filtering still works.
- High-frequency events must be **pre-aggregated client-side** (see `shield_blocks_summary`) to
  control BigQuery scan cost. Never emit one event per ad blocked.

## Events to add (priority order)

### Tier 1 — Activation (unblocks the activation funnel + Product NSM)
| Event | Trigger | Key params | Notes |
|---|---|---|---|
| `set_default_browser` | OS default-browser prompt resolves | `result` (`success`/`dismissed`/`failed`), `surface` (onboarding/settings/nudge) | The single strongest habit signal. |
| `first_ad_blocked` | first ever ad/tracker blocked for this user | `app_version`, `platform` | The proposed **aha moment**. Fire once per user. |
| `app_launch` | every cold start | `app_version`, `os`, `platform`, `cold_start` (bool) | Denominator for crash rate + session/activation timing. |

### Tier 2 — Shield / privacy (the core value; powers feature adoption)
| Event | Trigger | Key params |
|---|---|---|
| `shield_blocks_summary` | **once per session** (pre-aggregated, NOT per block) | `blocks_count`, `trackers_count`, `ads_count`, `session_id` |
| `shield_toggle` | user turns Shield on/off | `state` (`on`/`off`), `scope` (`global`/`site`) |

### Tier 3 — Other core features ("what they use most")
| Event | Trigger | Key params |
|---|---|---|
| `vpn_toggle` / `vpn_session` | VPN on-off / session end | `state`, `server_region`, `duration_sec` |
| `search_performed` | search issued | `provider`, `result_clicked` (bool) |
| `media_download` | media/video download | `media_type` |
| `sync_enabled` | cross-device sync linked | `devices_linked` (also sets `user_id`) |

### Tier 4 — Desktop crash (parity with mobile `app_exception`)
| Event | Trigger | Key params |
|---|---|---|
| `app_crash` | next launch after an unclean shutdown (Chromium Crashpad already tracks this) | `process_type` (browser/renderer/gpu), `crash_type`, `is_fatal`, `app_version`, `os` |

> Desktop crash rate = `app_crash` distinct sessions ÷ `app_launch` sessions. Mobile already has
> the rate via `app_exception`; for stack traces enable Firebase Crashlytics → BigQuery export.

## What each tier unblocks on the dashboard
| Tier | Dashboard capability |
|---|---|
| 1 | **Activation rate** + funnel (`install → open → set-default → first block → D1/D7`); the drop-off step; time-to-aha. |
| 2 | **Habitual Protected Users** (WHU who use Shield) = the real Product north-star; Shield adoption %, blocks/user. |
| 3 | Feature-adoption matrix + power-feature retention lift (which feature predicts retention). |
| 4 | Cross-platform **Stability** for Windows/macOS (today "not tracked"). |

## Acceptance criteria (definition of done)
- [ ] Each event lands in `analytics.events` (desktop) / `analytics_511186310` (mobile) with the
      params above, visible in BigQuery within 24h.
- [ ] `first_ad_blocked` and `set_default_browser(success)` fire **at most once per user** (verify
      `COUNT(*) ≈ COUNT(DISTINCT user_id)`).
- [ ] `shield_blocks_summary` fires ≤ ~1×/session (verify volume ≈ session count, not block count).
- [ ] Every new event carries `app_version` + `platform` and respects the `script` bot filter.
- [ ] `user_id` populated on ≥90% of authenticated-user events (today HP events miss it 55–100%).
- [ ] Sample query returns non-null for each param (dev provides a 1-day smoke-test query).

## Rollout
1. **Tier 1 first** — three events unblock the activation funnel + a value-based NSM, the biggest
   single dashboard upgrade. Ship behind the normal release; no dashboard change needed until data
   appears (the page will pick them up via new source SQL).
2. Tier 2 next (Shield), then 3 (features), then 4 (desktop crash).
3. Ping Metrics when each tier is live in BigQuery so we add the source SQL + dashboard sections.

## Open questions for the team
- Activation definition: lock `first_ad_blocked` in session 1 as the aha? (alt: `set_default_browser`).
- `shield_blocks_summary` per-session aggregation approach — confirm it won't blow up BQ scan cost.
- Desktop `app_crash`: ship Tier-1 event now, Crashpad→Sentry later for stack traces — confirm.
