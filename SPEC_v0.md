# Investor Dashboard v0 — Implementation Spec

> **Cho VSC AI assistant** thực hiện. Spec này tách rời khỏi Cowork session — đủ context để build standalone.
> **Goal**: Build investor-grade page với data thật (chỉ chart có data, placeholder rõ ràng cho phần thiếu).

---

## Status hiện tại

✅ **Đã có**:
- 2 connection.yaml clean (`sources/herond_us/`, `sources/herond_apac/`)
- 3 mobile queries (`sources/herond_apac/`):
  - `mobile_mau_monthly.sql` — MAU 6 tháng theo Android/iOS
  - `mobile_geo_top.sql` — Top 10 markets 30 ngày (threshold ≥100)
  - `mobile_retention_d30.sql` — D30 retention cohort 31-60d ago

⏳ **Cần làm**:
- 3 desktop queries trong `sources/herond_us/`
- Rewrite `pages/index.md` thành investor page v0

---

## Task 1 — Viết 3 desktop queries

### A. `sources/herond_us/desktop_mau_monthly.sql`

MAU desktop 6 tháng theo Windows/macOS, đếm distinct device_id từ user_engagement event.

```sql
SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
  CASE
    WHEN platform IN ('winx64-bc', 'winia32-bc') THEN 'Windows'
    WHEN platform IN ('osxarm64-bc', 'osx-bc') THEN 'macOS'
  END AS platform,
  COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')) AS mau
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'user_engagement'
  AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
GROUP BY 1, 2
HAVING mau >= 10
ORDER BY 1, 2
```

### B. `sources/herond_us/wallet_funnel.sql`

Wallet onboarding funnel 30 ngày, exclude airdrop bots (filter `script` param theo session notes).

```sql
WITH steps AS (
  SELECT
    event_name,
    COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')) AS unique_devices
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND platform LIKE '%-bc'
    AND event_name IN (
      'click_onboarding_setup_wallet_create_wallet_button',
      'click_onboarding_create_password_confirm_button',
      'view_onboarding_wallet_created_success_screen'
    )
    AND NOT EXISTS(SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  GROUP BY event_name
)
SELECT
  CASE event_name
    WHEN 'click_onboarding_setup_wallet_create_wallet_button' THEN '1. Start setup'
    WHEN 'click_onboarding_create_password_confirm_button' THEN '2. Confirm password'
    WHEN 'view_onboarding_wallet_created_success_screen' THEN '3. Wallet created'
  END AS step,
  unique_devices
FROM steps
ORDER BY step
```

### C. `sources/herond_us/wallet_completed_total.sql`

Số wallets tạo thành công 30 ngày (single big number).

```sql
SELECT
  COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')) AS wallets_created
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'view_onboarding_wallet_created_success_screen'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
  AND platform LIKE '%-bc'
  AND NOT EXISTS(SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
```

**Sau khi viết xong 3 file**: chạy `npm run sources` verify all queries execute. Nếu có lỗi syntax (BigQuery vs Evidence parser), điều chỉnh.

---

## Task 2 — Rewrite `pages/index.md`

### Cấu trúc page (theo thứ tự top-down)

#### Hero section
4 BigValue cards (4-column grid):
- **Mobile MAU**: Tổng Android + iOS, latest month — query `herond_apac.mobile_mau_monthly`
- **Desktop MAU**: Tổng Windows + macOS, latest month — query `herond_us.desktop_mau_monthly`
- **Total**: Sum cả 2 (tính trong page bằng JS hoặc subquery)
- **MoM Growth %**: Change từ prev month → latest month (tính dựa trên Total)

Title trên: "Herond Browser"
Subtitle: "The privacy-first browser built for Web3"

#### Section 1: Growth trajectory

LineChart MAU 6 tháng, multi-series. Đề xuất combine 2 sources thành 1 chart:
```sql growth_combined
SELECT month, platform, mau FROM herond_apac.mobile_mau_monthly
UNION ALL
SELECT month, platform, mau FROM herond_us.desktop_mau_monthly
ORDER BY month
```

```
<LineChart 
  data={growth_combined} 
  x=month 
  y=mau 
  series=platform
  yAxisTitle="Monthly Active Users"
  title="MAU growth — last 6 months"
/>
```

#### Section 2: Geographic reach

Heading: "Where Herond users are"
Narrative: 1 dòng "SEA dominance — crypto-native markets"

BarChart horizontal:
```
<BarChart 
  data={herond_apac.mobile_geo_top}
  x=country
  y=users
  swapXY=true
  title="Top markets by MAU (last 30 days)"
/>
```

Kèm DataTable showing pct_share.

#### Section 3: Engagement quality

Heading: "Real users, not just signups"

DataTable D30 retention:
```
<DataTable data={herond_apac.mobile_retention_d30}>
  <Column id=platform/>
  <Column id=cohort_size title="Cohort size"/>
  <Column id=d30_rate_pct title="D30 retention" fmt="pct1"/>
</DataTable>
```

Note kèm: "Mobile cohorts từ 31-60 ngày trước, đã observation 30 ngày."

#### Section 4: Web3 adoption

Heading: "Wallet adoption funnel"

BigValue: total wallets created (`herond_us.wallet_completed_total`)

BarChart funnel (horizontal):
```
<BarChart 
  data={herond_us.wallet_funnel}
  x=step
  y=unique_devices
  swapXY=true
  title="Onboarding funnel — last 30 days (excluding campaign bots)"
/>
```

Note: "Đã exclude airdrop campaign devices (filter: script param)."

#### Section 5: Coming soon

Heading: "Roadmap — Q3 2026"

3-column grid với 3 placeholder cards. KHÔNG có chart, chỉ text + icon:

**Card 1**: "Privacy & Shield"
> Shield blocks per session — tracking instrumentation pending. Privacy-first story là core differentiation, sẽ có data Q3.

**Card 2**: "Cross-platform Sync"
> Sync rate giữa mobile + desktop. Pending: feature Sync + identity binding (Firebase.setUserId).

**Card 3**: "Earn engagement"
> Quest/point engagement — retention lever. Pending: Earn feature + tracking events.

Style placeholder: muted color (gray-200 background), badge "Coming Q3" rounded.

#### Section 6: Methodology footnote (small print)

```
---
**Methodology**

- Data source: BigQuery (`analytics` + `analytics_511186310` datasets)
- Refresh: Daily 6am UTC+7 via Vercel build
- Aggregate-only — không expose user-level data
- Desktop wallet metrics đã exclude campaign airdrop devices
- Cohort-based retention với threshold suppression (cohort >= 100 users)
- Last refreshed: {build_date}
```

---

## Constraints / Principles

1. **Aggregate-only** — KHÔNG bao giờ SELECT user_id, ip, wallet_address raw
2. **Threshold suppression** — HAVING clauses cho cohorts < 100 users
3. **Filter campaign noise** — Desktop wallet queries dùng `NOT EXISTS(... script ...)` filter
4. **Cost control** — date ranges trong WHERE để limit BQ scan
5. **Vietnamese narrative**, English technical terms inline OK

---

## Iteration loop

1. Implement queries → `npm run sources` → verify pass
2. Implement page → browser refresh → verify charts render
3. Screenshot/describe kết quả
4. Hiếu paste lại trong chat Cowork → tôi (Claude) iterate

---

## Common gotchas

- Evidence v40 query reference syntax: `${herond_us.query_name}` trong page SQL blocks, hoặc reference trực tiếp `herond_us.query_name` trong nested queries
- Cross-region: 2 datasets không JOIN được trong cùng query. Pattern UNION ALL trong page-level query (sau khi load 2 source) work
- `BigValue` component cần data shape `[{value: X, comparison: Y}]` — single-row output
- Threshold suppression có thể loại bỏ data hôm nay nếu cohort chưa đủ — OK, intentional
- Nếu query timeout → thêm `LIMIT` hoặc filter date range hẹp hơn

---

## Definition of Done v0

- [ ] 6 query files exist + execute thành công với `npm run sources`
- [ ] `pages/index.md` render đầy đủ 6 sections
- [ ] Browser localhost:3000 hiện thị real data, không có error states
- [ ] 3 placeholder cards "Coming Q3" rõ ràng
- [ ] Methodology footnote đầy đủ
- [ ] Hiếu screenshot lại để Claude review
