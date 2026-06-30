# Add crash-free / crash-rate tracking for desktop (Windows & macOS)

**Severity:** Medium (stability blind spot on the desktop product)
**Status:** Not tracked — desktop emits no crash/exception telemetry
**Owner:** Desktop client + Data pipeline
**Date filed:** 2026-06-30

---

## Summary

Mobile (Android/iOS) has crash-free % from the Firebase `app_exception` event, so the
Stability section shows real crash-free rates and a bad-release radar. **Desktop has no
crash/exception telemetry at all** — the Windows & macOS Stability cards read
"desktop crash not tracked yet", and we cannot detect a bad desktop release the way we
caught mobile v2.6.6 (91.3% crash-free).

We need the desktop client to emit a crash/exception event and the pipeline to land it,
so we can compute the **same** crash-free metric for desktop as for mobile.

## Current state

- **Mobile (works):** GA4 `analytics_511186310`, event `app_exception` (Firebase auto-logged, fatal).
  Sources: `mobile_crash_free_30d.sql`, `mobile_crash_by_version.sql`.
  `crash_free_users_rate = 1 − distinct(users with app_exception) / distinct(engaged users)`, 30-day window.
- **Desktop (missing):** custom telemetry `herond-browser-prod.analytics.events`. The event stream
  has `user_engagement`, wallet, homepage, quest events, etc. — **no crash/exception event**
  (confirmed: no such `event_name`, no fatal/exception param in the `parameters` array).

## What's needed

### 1. Desktop client — emit a crash/exception event
On an unhandled crash / fatal exception (renderer or main process), send an event into the
same `analytics.events` pipeline:

- `event_name = 'app_exception'` (reuse the mobile name for a clean UNION), **fatal crashes only**
  (or include a `fatal` param and let the query filter `fatal='true'`).
- Required identity/dimensions (mirror `desktop_scorecards_wow.sql`):
  - identity: `user_id` if logged in, else `device_id` param (same anonymous identity rule);
  - `platform` (winx64-bc / winia32-bc / osxarm64-bc / osx-bc);
  - `browser_version` and/or `service_version` (for the by-version bad-release radar);
  - `event_timestamp`.
- Nice to have for triage: `exception_type` / error code, `process` (main vs renderer), and a
  crash-signature/hash for grouping (NOT a raw stack trace in telemetry).
- Best-effort delivery: queue the crash report locally and flush on next launch (a crashing
  process often can't send synchronously).

### 2. Pipeline — make it queryable
Land the desktop `app_exception` events in `analytics.events` (same as other desktop events).
No schema change needed if it uses the existing `parameters` array + top-level columns.

## Definition (match mobile for comparability)

```
crash_free_users_rate (30d, per platform) =
  1 − distinct(users with ≥1 app_exception) / distinct(engaged users)
```
Window: 30 complete days up to the latest complete day (exclude today's partial data).
Use the desktop identity rule (COALESCE(user_id, device_id)) consistently in numerator and denominator.

## Acceptance criteria

- [ ] `app_exception` (fatal) events flowing from Windows & macOS into `analytics.events`,
      carrying identity + platform + version.
- [ ] Crash-free users rate (30d) computable per platform **and** per `browser_version`.
- [ ] New sources `desktop_crash_free_30d.sql` + `desktop_crash_by_version.sql` (mirror the mobile
      pair) produce sane numbers (expect ≳ 99% crash-free for healthy builds).
- [ ] Dashboard Stability section shows real Windows/macOS crash-free % (replace
      "desktop crash not tracked yet"), and the bad-release callout fires for desktop too.

## Dashboard wiring (once data exists)

1. Add `sources/herond_us/desktop_crash_free_30d.sql` and `desktop_crash_by_version.sql`
   (copy the mobile SQL; swap to `analytics.events`, the desktop identity expression, and
   `platform IN ('winx64-bc','winia32-bc',...)` mapped to Windows/macOS).
2. Register the tables in `overview-react/lib/duckdb.ts`; query them in `lib/data.ts`.
3. In `app/page.tsx` Stability section, fill the Windows/macOS cards from the new desktop crash
   data (today they render the "not tracked yet" placeholder), and include desktop versions in
   the "Recent app versions" table / bad-release radar.

## Notes

- Crash-free is a **users** rate (not events), so one user crashing repeatedly counts once —
  matches mobile and is the industry-standard definition.
- Keep the desktop crash signature/grouping out of band (Sentry/Crashlytics-style) if deep
  stack traces are needed; telemetry only needs enough to compute the rate + flag a bad version.
