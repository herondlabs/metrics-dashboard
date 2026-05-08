# herond-metrics — Evidence.dev Dashboard

> Polished dashboard cho Herond Browser metrics. Audience: investor (main), partner, internal team.
> Built với [Evidence.dev](https://evidence.dev) v40 framework.
> Owner: Hiếu · Updated: May 7, 2026.

---

## TL;DR — Nếu anh muốn chạy thử ngay

Mở terminal trong VS Code:

```bash
cd "/Users/hieu/Claude Cowork/Herond dashboard/app/herond-metrics"
cp .env.example .env       # rồi điền credentials (xem Section 3)
npm run sources            # test BigQuery connection
npm run dev                # mở localhost:3000
```

Note: `npm install` đã chạy sẵn. Nếu localhost:3000 hiện ra trang dashboard với data → success. Nếu lỗi → đọc Section 3+4.

---

## 1. Project là gì

- **Framework**: Evidence.dev v40 — viết dashboard bằng Markdown + SQL → render thành static website đẹp
- **Data source**: BigQuery (2 datasets: `analytics` US + `analytics_511186310` asia-southeast1)
- **Deploy target**: Vercel free tier
- **Refresh**: Daily 6am qua GitHub Actions
- **Auth**: Không có (public URL hoặc obscure slug)

## 2. Prerequisites

Đã verify trên máy (anh đã làm bước này):

| Tool | Check version |
|---|---|
| Node.js ≥ 18 | `node --version` |
| npm ≥ 9 | `npm --version` |
| git | `git --version` |
| Dependencies installed | `ls node_modules` (1311 packages) |

## 3. BigQuery Service Account — Setup (CRITICAL)

### 3.1 Service Account là gì?

LookerStudio dùng **Google account của anh** để login → query BigQuery. Tiện vì anh đã login Google trên browser.

Evidence chạy trên server (Vercel) thì không có browser, không có anh đứng đó để login. Nó cần **"robot account" với JSON key** để tự authenticate khi query BQ. Đây là "service account".

Service account giống như user thường nhưng:
- Không có password để login web
- Có **JSON key file** (file có private key) để authenticate qua API
- Được grant permissions cụ thể (chỉ đọc 2 datasets, không sửa)

### 3.2 Tạo service account — 6 bước

**Bước 1**: Mở https://console.cloud.google.com/

**Bước 2**: Chọn project `herond-browser-prod` (top dropdown bên trái header)

**Bước 3**: Vào menu hamburger (≡) → **IAM & Admin** → **Service Accounts**

**Bước 4**: Click **+ CREATE SERVICE ACCOUNT** ở top
- **Service account name**: `evidence-readonly`
- **Service account ID**: tự generate (giữ nguyên)
- **Description**: `Read-only access for Evidence dashboard`
- Click **CREATE AND CONTINUE**

**Bước 5**: Grant 2 roles
- Role 1: `BigQuery Data Viewer`
- Role 2: `BigQuery Job User`
- Click **CONTINUE** → **DONE**

**Bước 6**: Tạo JSON key
- Click vào service account vừa tạo (`evidence-readonly@...`)
- Tab **KEYS** → **ADD KEY** → **Create new key**
- Chọn **JSON** → **CREATE**
- File `.json` sẽ được download về máy. **Đừng commit file này lên git!**

### 3.3 Setup .env file

Mở file JSON vừa download. Cấu trúc nó sẽ giống thế này:

```json
{
  "type": "service_account",
  "project_id": "herond-browser-prod",
  "client_email": "evidence-readonly@herond-browser-prod.iam.gserviceaccount.com",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvgI...\n-----END PRIVATE KEY-----\n",
  ...
}
```

Copy `.env.example` thành `.env`:
```bash
cp .env.example .env
```

Mở `.env` và điền 3 giá trị từ JSON:
```
BIGQUERY_PROJECT_ID=herond-browser-prod
BIGQUERY_CLIENT_EMAIL=evidence-readonly@herond-browser-prod.iam.gserviceaccount.com
BIGQUERY_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgI...\n-----END PRIVATE KEY-----\n"
```

⚠️ **Quan trọng**:
- `BIGQUERY_PRIVATE_KEY` phải có dấu nháy kép `"..."` bao quanh (vì nó chứa `\n`)
- Copy chính xác cả `\n` literals — đừng convert thành newlines thật

### 3.4 Test connection

```bash
npm run sources
```

Output mong muốn:
```
✓ Connected to herond_us
✓ Connected to herond_apac
```

Nếu lỗi → xem [Troubleshooting](#7-troubleshooting).

## 4. Local Development

```bash
npm run sources  # test BQ + fetch data
npm run dev      # khởi chạy dev server (auto-open browser)
```

Mở browser → http://localhost:3000

Edit file `pages/index.md` → save → browser auto-reload.

## 5. Project Structure (Evidence v40)

```
app/herond-metrics/
├── README.md                     ← (file này) setup guide
├── package.json                  ← Dependencies + scripts
├── package-lock.json             ← Pinned versions (commit lên git)
├── evidence.config.yaml          ← ⭐ Theme + plugins config (v40)
├── .gitignore                    ← Đã include .env, node_modules, build outputs
├── .npmrc                        ← npm config (loglevel, audit settings)
├── .env.example                  ← Template cho .env
├── .env                          ← (anh tạo) secrets thực — KHÔNG commit
├── .vscode/
│   └── extensions.json           ← Recommend Evidence VS Code extension
├── .github/
│   └── workflows/
│       └── refresh.yml           ← Daily auto-rebuild via Vercel hook
│
├── sources/                      ← Data source configs
│   ├── herond_us/
│   │   └── connection.yaml       ← BigQuery US connector
│   ├── herond_apac/
│   │   └── connection.yaml       ← BigQuery asia-southeast1 connector
│   └── needful_things/           ← ⚠️ Demo data (xem Section 11 - cần xóa thủ công)
│
├── pages/                        ← Dashboard pages (Markdown + SQL)
│   ├── index.md                  ← Investor overview (homepage)
│   └── internal/
│       └── overview.md           ← Internal team detail
│
└── static/                       ← Logos, images
    └── .gitkeep
```

⚠️ **Khác Evidence v39**: v40 không có `svelte.config.js` và `vite.config.js` — framework manage internally. Theme + plugin config trong `evidence.config.yaml`.

## 6. Deployment (Vercel)

### 6.1 Prerequisites
- GitHub account
- Vercel account (free) - sign in with GitHub

### 6.2 Push to GitHub

```bash
cd "/Users/hieu/Claude Cowork/Herond dashboard/app/herond-metrics"
git init
git add .
git commit -m "Initial commit: Evidence dashboard scaffold"
git branch -M main
# Tạo repo private trên github.com đầu tiên, sau đó:
git remote add origin git@github.com:YOUR_USERNAME/herond-metrics.git
git push -u origin main
```

### 6.3 Connect Vercel

1. https://vercel.com/new
2. Click **Import Git Repository** → chọn `herond-metrics`
3. Framework Preset: tự detect Evidence
4. **Environment Variables** — paste 3 biến giống trong `.env`:
   - `BIGQUERY_PROJECT_ID`
   - `BIGQUERY_CLIENT_EMAIL`
   - `BIGQUERY_PRIVATE_KEY`
5. Click **Deploy**

Đợi 2-5 phút → dashboard live tại `https://herond-metrics.vercel.app/`

### 6.4 Custom domain (optional)
- Vercel project settings → **Domains** → add `metrics.herond.org` (hoặc tên anh muốn)
- Vercel cho hướng dẫn DNS records cụ thể

### 6.5 Auto-refresh data — GitHub Actions

File `.github/workflows/refresh.yml` đã có sẵn — schedule daily 6am UTC+7.

Setup:
1. Vercel project → Settings → Git → **Deploy Hooks** → tạo hook mới (ghi nhận URL)
2. GitHub repo → Settings → Secrets → **New secret** name `VERCEL_DEPLOY_HOOK_URL` value là URL từ bước 1
3. Enable workflows trong tab **Actions** của GitHub repo

Mỗi sáng 6am, GitHub Actions sẽ POST hook URL → Vercel rebuild → site có data mới.

## 7. Troubleshooting

### "Authentication failed" khi `npm run sources`
→ Check `.env` file:
- 3 biến đã điền đầy đủ chưa
- `BIGQUERY_PRIVATE_KEY` có dấu nháy kép `"..."` không
- `\n` trong private key có giữ nguyên không (đừng convert thành newline thật)

### "Permission denied" khi query
→ Service account chưa có role đủ. Vào Google Cloud Console → IAM → kiểm tra `evidence-readonly` có 2 roles:
- BigQuery Data Viewer
- BigQuery Job User

### "Dataset not found in location US"
→ Service account đang query dataset `analytics_511186310` ở asia-southeast1 với location US. Check `sources/herond_apac/connection.yaml` có set `location: asia-southeast1` chưa.

### Build chậm hơn 5 phút trên Vercel
→ Có query nặng. Optimize: thêm `LIMIT`, filter date range, hoặc cache trong Evidence.

## 8. Adding New Pages

1. Tạo file `pages/<name>.md` (hoặc `pages/<folder>/<name>.md`)
2. Viết content theo cú pháp Evidence:

````markdown
# Page Title

Some narrative text với {placeholder.value} từ query.

```sql my_query
SELECT date, count(*) AS n
FROM herond_us.events
GROUP BY 1
```

<LineChart data={my_query} x=date y=n />
````

3. Save → browser auto-reload với page mới
4. URL: `localhost:3000/<name>` (hoặc `<folder>/<name>`)

Docs đầy đủ: https://docs.evidence.dev

## 9. Useful Commands

```bash
npm run dev              # Dev server với hot reload (auto-open browser)
npm run sources          # Test data sources, refresh cache
npm run sources:strict   # Refresh với strict mode (fail nhỏ cũng dừng)
npm run build            # Production build (giống Vercel)
npm run build:strict     # Build với strict mode
npm run preview          # Preview production build local
```

## 10. Theme Customization

Theme được config trong `evidence.config.yaml`:

```yaml
theme:
  colors:
    primary:
      light: "#2563eb"   # ← Đổi sang Herond brand color
      dark: "#3b82f6"
    accent:
      light: "#c2410c"
      dark: "#fdba74"
```

Sau khi đổi → save → dev server rebuild auto. Default theme dùng blue + orange — sẽ swap khi có Herond brand kit.

## 11. Cleanup demo source

Fresh template ship với folder `sources/needful_things/` (demo data về một cửa hàng tên "Needful Things"). **Cần xóa thủ công** để project clean:

```bash
rm -rf sources/needful_things
```

Đừng lo — Evidence chỉ build các source đang reference trong pages, nên needful_things không bị bundle vào output cuối. Nhưng giữ folder này thì project nhìn lung tung. Xóa cho gọn.

## 12. Next steps sau khi setup xong

1. ✅ Setup local + npm install (đã xong)
2. ⏳ Anh tạo BigQuery service account (Section 3) + điền .env
3. ⏳ Anh chạy `npm run sources` verify connection
4. ⏳ Anh chạy `npm run dev` xem placeholder page
5. ⏳ Tôi (Claude) viết queries thật vào `sources/herond_us/queries/` + `sources/herond_apac/queries/`
6. ⏳ Tôi viết investor overview page (`pages/index.md`) với real metrics
7. ⏳ Anh review preview → feedback → tôi iterate
8. ⏳ Deploy Vercel
9. ⏳ Add internal pages
10. ⏳ Add partner pages template

---

## Resources

- **Evidence docs**: https://docs.evidence.dev
- **Component reference**: https://docs.evidence.dev/components/all-components
- **BigQuery connector**: https://docs.evidence.dev/core-concepts/data-sources/bigquery
- **Examples**: https://github.com/evidence-dev/evidence/tree/main/examples
- **Slack community**: https://slack.evidence.dev/
