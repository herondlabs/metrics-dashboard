# Herond Metrics

Internal analytics dashboard for Herond Browser + Herond Wallet, built on
[Evidence](https://evidence.dev). The output is a static site — pre-rendered HTML +
WebAssembly query engine — so it deploys anywhere that serves files and has no
runtime backend.

## Pages

| Route | Audience | Auth |
|---|---|---|
| `/` | Browser metrics — DAU/MAU, downloads, retention, engagement, audience | Basic Auth |
| `/wallet` | Wallet metrics — onboarding funnel, retention cohorts, chain mix, organic-only | Basic Auth |
| `/snapshot` | Investor-facing curated snapshot (Browser + Wallet headline KPIs) | **Public** |

The Browser/Wallet split sits behind a top nav rendered by `pages/+layout.svelte`.
The Snapshot page hides the nav (frontmatter `hide_topnav: true`) so external
viewers don't see internal-only routes.

## Architecture

```
┌─────────────────────┐    daily      ┌──────────────────────┐
│ BigQuery datasets   │  ──────────►  │ Evidence sources job │
│ analytics    (US)   │   build-time  │ (BQ → parquet files) │
│ analytics_*  (APAC) │               └──────────┬───────────┘
└─────────────────────┘                          │ writes
                                                 ▼
                                      ┌──────────────────────┐
                                      │ static/data/*.parquet│
                                      └──────────┬───────────┘
                                                 │ packaged into build/
                                                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Edge / CDN   (Vercel today; Cloudflare Pages / Caddy interchangeable)│
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │ Edge middleware: Basic Auth gate; /snapshot/* exempt           │ │
│  └────────────────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │ Static HTML + JS + WASM + parquet (build/ folder)              │ │
│  └────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
                                                 │
                                                 ▼
                                ┌─────────────────────────────────┐
                                │ Browser                         │
                                │  · loads DuckDB-WASM (~33 MB)   │
                                │  · runs SQL on parquet locally  │
                                └─────────────────────────────────┘
```

Everything end-users hit is static. There is no application server, no DB
connection at request time, and no secrets in the deployed artifact. BigQuery
credentials exist only in the build environment.

## Prerequisites

- Node.js 20+
- A Google Cloud service account with **BigQuery Data Viewer** + **BigQuery Job
  User** roles on the analytics datasets.

## Setup

```bash
git clone <repo>
cd herond-metrics
npm ci                                 # installs deps + runs postinstall patch
cp .env.example .env                   # then fill in service-account credentials
```

`.env` must define both data sources:

```bash
EVIDENCE_SOURCE__herond_us__project_id=herond-browser-prod
EVIDENCE_SOURCE__herond_us__client_email=...@iam.gserviceaccount.com
EVIDENCE_SOURCE__herond_us__private_key="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
EVIDENCE_SOURCE__herond_us__location=US

EVIDENCE_SOURCE__herond_apac__project_id=herond-browser-prod
EVIDENCE_SOURCE__herond_apac__client_email=...@iam.gserviceaccount.com
EVIDENCE_SOURCE__herond_apac__private_key="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
EVIDENCE_SOURCE__herond_apac__location=asia-southeast1
```

The `\n` sequences inside `private_key` must remain literal `\n` — do not
expand them into real newlines.

## Development

```bash
npm run sources         # fetch BigQuery → ./.evidence/template/static/data/*.parquet
npm run dev             # start Vite dev server (auto-opens browser)
```

Open http://localhost:3000. Markdown changes in `pages/` and SQL changes in
`sources/` hot-reload.

Useful scripts:

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run sources` | Re-materialize parquet files from BigQuery |
| `npm run sources:strict` | As above, but abort on the first warning |
| `npm run build` | Production build into `./build` |
| `npm run preview` | Serve the production build locally |

## Project layout

```
pages/
  +layout.svelte         Top-nav layout (Browser/Wallet links + theme controls)
  index.md               /         — Browser dashboard
  wallet.md              /wallet   — Wallet dashboard
  snapshot.md            /snapshot — Public investor snapshot

sources/
  herond_us/             BigQuery dataset analytics (Wallet, desktop)
  herond_apac/           BigQuery dataset analytics_511186310 (mobile)

middleware.js            Vercel Edge Middleware — HTTP Basic Auth gate
                         with PUBLIC_PATH_PREFIXES exempting /snapshot.

evidence.config.yaml     Chart palette, plugin list, theme tokens.
app.html, static/        Brand logo, favicon, splash screen.
scripts/                 Post-install patches for the Evidence template.
```

### Wallet data sources

The Wallet page reads **organic-only** monthly aggregates. Every query against
`analytics.events` adds
`AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')`
to exclude bot/automation traffic.

Two parallel families exist:

- `wallet_*_monthly.sql` — organic data, read by `pages/wallet.md`. The
  internal team sees real, unmassaged numbers.
- `wallet_*_monthly_vc.sql` — organic + manually-imputed counts for the
  Dec 2025 – Apr 2026 tracking-pipeline gap. Read only by `pages/snapshot.md`.

When adding new metrics, mirror this pattern: keep the internal source pure
and add a `_vc` variant if the investor narrative needs imputation.

## Authentication

Authentication is enforced at the edge by `middleware.js`. The middleware:

1. Skips `/snapshot`, `/snapshot/*`, and `/snapshot.html` entirely.
2. Reads `AUTH_PASSWORD` from the runtime environment.
3. Demands HTTP Basic Auth (`Authorization: Basic ...`) for every other route.
4. Hard-codes the username to `herond`.

Set `AUTH_PASSWORD` as a secret env var on the deploy platform (on Vercel:
*Project → Settings → Environment Variables*, mark Sensitive).

When self-hosting under Caddy or nginx, replicate this with the platform's
native auth module — the equivalent Caddyfile pattern lives in
[DEPLOY.md](DEPLOY.md).

## Deployment

### Vercel (current)

Each push to `main` triggers a build. Vercel runs `npm ci`, then
`npm run sources` (BigQuery → parquet), then `npm run build` (static export).
Output lives in `build/` and is served from Vercel's edge network. The
`middleware.js` file is auto-detected and runs as Vercel Edge Middleware.

Required environment variables on Vercel:

- The four `EVIDENCE_SOURCE__herond_us__*` keys
- The four `EVIDENCE_SOURCE__herond_apac__*` keys
- `AUTH_PASSWORD` — Basic Auth password

### Alternatives

- **Cloudflare Pages** — same model as Vercel; replace `middleware.js` with
  `functions/_middleware.js` (Workers runtime, near-identical API). Full
  walkthrough in `DEPLOY.md`.
- **Self-host on a VPS** — `npm run build` then serve `build/` with Caddy
  or nginx. Replace the middleware with `basic_auth` and exempt `/snapshot`.

The deployed artifact contains zero secrets. BigQuery credentials never leave
the build environment.

## Data refresh

Charts read from parquet files baked at build time, so the data is only as
fresh as the most recent build. Vercel automatically rebuilds on push;
schedule a daily build via *Project Settings → Cron Jobs* or a GitHub
Actions workflow that calls a Vercel deploy hook.

When self-hosting, add a cron job:

```
0 23 * * *  cd /path/to/herond-metrics && git pull --ff-only && \
            npm ci && npm run sources && npm run build
```

23:00 UTC = 06:00 UTC+7. Caddy/nginx need no reload — the static files are
picked up on the next request.

## Adding a new page

Create `pages/<name>.md` with frontmatter and at least one query:

````markdown
---
title: My new page
sidebar_position: 99
---

```query_name
SELECT date, value
FROM herond_us.some_source
WHERE date >= '${inputs.range.start}'
```

<LineChart data={query_name} x=date y=value/>
````

The file becomes accessible at `/<name>`. To opt out of the top nav (as the
snapshot page does), add `hide_topnav: true` to the frontmatter.

## Adding a new data source

1. Add `sources/herond_us/my_source.sql` with the BigQuery query and a header
   comment describing the output schema.
2. Run `npm run sources` to materialize the parquet.
3. Reference it from a page query as `FROM herond_us.my_source`.

Source SQL runs in BigQuery; page-level SQL runs in DuckDB-WASM in the
browser. The two dialects differ — notably, DuckDB lacks `SAFE_DIVIDE`. Keep
BigQuery-specific functions inside source files and use ANSI SQL in page
queries.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `Authentication failed` running `npm run sources` | Service-account key in `.env` is wrong or `\n` got expanded. Re-paste from the JSON keyfile. |
| `Dataset not found in location US` | The APAC dataset needs `location: asia-southeast1` in `sources/herond_apac/connection.yaml`. |
| Build error: *Catalog Error: Scalar Function with name safe_divide does not exist* | A page query is using BigQuery's `SAFE_DIVIDE`. Page queries run in DuckDB — use `(a * 1.0) / NULLIF(b, 0)` instead. |
| Page works locally but `/foo/` returns 404 in production | SvelteKit normalizes trailing slashes. Make sure internal links use the canonical form (no trailing slash). |
| `/snapshot` prompts for password | Verify `middleware.js` still includes `/snapshot` in `PUBLIC_PATH_PREFIXES`. |

## References

- [Evidence documentation](https://docs.evidence.dev)
- [Component reference](https://docs.evidence.dev/components/all-components)
- [BigQuery connector](https://docs.evidence.dev/core-concepts/data-sources/bigquery)
- [DuckDB SQL reference](https://duckdb.org/docs/sql/introduction) (used by page-level queries)
