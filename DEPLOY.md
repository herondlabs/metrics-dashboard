# Deploy — Cloudflare Pages

Hướng dẫn deploy Herond Metrics dashboard lên Cloudflare Pages với Basic Auth gate.

**Tổng quan kiến trúc:**
- Source code: `github.com/grintraitao/herond-metrics` (private)
- Build: CF Pages chạy `npm run sources && npm run build` trên CF infra
- BQ credentials: env vars trên CF Pages (encrypted at rest, không bao giờ vào artifact)
- Auth: Pages Functions middleware (`functions/_middleware.js`) → Basic Auth prompt cho mọi request
- Custom domain: optional, qua CF DNS

---

## Phase 1 — GitHub App (1 lần duy nhất)

1. GitHub: `github.com/organizations/grintraitao/settings/installations`
2. Configure (hoặc Install) **Cloudflare Workers & Pages** GitHub App
3. Repository access → **Only select repositories** → chọn `herond-metrics`
4. Save

---

## Phase 2 — CF Pages Project

5. CF dashboard → **Workers & Pages** → **Create application** → tab **Pages** → **Connect to Git**
6. Chọn repo `grintraitao/herond-metrics`, branch **`main`**
7. Project name: `herond-metrics` (sẽ thành subdomain `herond-metrics.pages.dev`)

**Build configuration:**
- Framework preset: **None**
- Build command: `npm run sources && npm run build`
- Build output directory: `build`
- Root directory: (để trống)

**Environment variables (Production + Preview):**

| Variable | Value | Type |
|---|---|---|
| `NODE_VERSION` | `20` | Plaintext |
| `EVIDENCE_SOURCE__herond_apac__project_id` | `herond-browser-prod` | Plaintext |
| `EVIDENCE_SOURCE__herond_apac__keyfile__client_email` | `<client_email>` từ JSON key | Encrypt |
| `EVIDENCE_SOURCE__herond_apac__keyfile__private_key` | `<private_key>` từ JSON key (giữ `\n` literal) | Encrypt |
| `EVIDENCE_SOURCE__herond_us__project_id` | `herond-browser-prod` | Plaintext |
| `EVIDENCE_SOURCE__herond_us__keyfile__client_email` | `<client_email>` (cùng giá trị trên) | Encrypt |
| `EVIDENCE_SOURCE__herond_us__keyfile__private_key` | `<private_key>` (cùng giá trị trên) | Encrypt |
| `AUTH_PASSWORD` | Password cho dashboard | Encrypt |

> **Lưu ý private_key**: copy nguyên giá trị từ JSON, bao gồm `-----BEGIN PRIVATE KEY-----...END...-----` và các `\n` literal (không phải newline thật). CF Pages text field accept multi-line — paste nguyên cũng OK, hoặc giữ `\n` escape đều work.

8. **Save and Deploy** → CF chạy build lần đầu (~3-5 phút)

**Nếu build fail:**
- Check log: thường do thiếu env var hoặc `private_key` format sai
- Build log sẽ in tên source nào fail (`herond_apac` hoặc `herond_us`)

---

## Phase 3 — Verify

9. Khi build success, mở `https://herond-metrics.pages.dev`
10. Browser pop up password prompt → username `herond`, password = giá trị `AUTH_PASSWORD`
11. Sau khi auth: site load bình thường, charts hiện đầy đủ
12. **Test gate cho data file**: mở thẳng `https://herond-metrics.pages.dev/data/herond_apac/mobile_daily_metrics.parquet` → phải bị prompt lại (chứng minh middleware gate cả static asset)

---

## Phase 4 — Custom domain (optional)

13. Pages project → **Custom domains** → **Set up a custom domain**
14. Nhập domain (vd `metrics.herond.io`)
15. Nếu domain đã trong CF DNS → auto setup. Nếu ở Registrar khác → CF cung cấp CNAME record để add tại Registrar
16. Đợi DNS propagate (~vài phút) → site live tại custom domain

---

## Operations

### Đổi password
- Pages → Settings → Environment variables → edit `AUTH_PASSWORD`
- Re-deploy: Deployments tab → Retry deployment (hoặc push commit mới)
- User cũ vẫn vào được bằng password cũ đến khi đóng tab → thông báo team logout

### Rotate BQ key
1. GCP → service account → Keys → tạo new JSON, copy `client_email` + `private_key`
2. CF Pages → Settings → Environment variables → update 4 fields liên quan keyfile (apac + us)
3. Trigger redeploy → verify build pass với key mới
4. GCP → delete old key

### Trigger manual rebuild
- `git push` bất kỳ commit nào vào `main` → auto-rebuild
- Hoặc: Deployments tab → **Retry deployment**

### Source-only update (data fresh, code không đổi)
- Push commit có chạm `sources/` (vd update comment) → CF rebuild → parquet refresh
- Hoặc setup cron-triggered rebuild qua CF API webhook (advanced)

---

## Phase 5 — Cleanup (sau khi production OK)

17. **Rotate BQ key** lần cuối nếu key gốc đã leak (xem Operations → Rotate BQ key)
18. **Xoá `.env` local trên máy dev** (optional, nếu không cần local sources nữa):
    ```bash
    rm /Users/hieu/Claude\ Cowork/Herond\ dashboard/app/herond-metrics/.env
    ```
    Local `npm run dev` vẫn work với parquet đã cache trong `.evidence/`.

---

## Troubleshooting

| Triệu chứng | Khả năng cao | Fix |
|---|---|---|
| Build fail: `Cannot find module '@evidence-dev/...'` | Node version sai | Đảm bảo `NODE_VERSION=20` |
| Build fail: BQ auth error | `private_key` format sai (newline) | Re-paste, đảm bảo có `-----BEGIN...END-----` và escape sequences đúng |
| Browser không prompt password | Middleware không deploy | Check `functions/_middleware.js` tồn tại, redeploy |
| Prompt password đúng nhưng vẫn 401 | `AUTH_PASSWORD` chưa set hoặc typo | Check env var, redeploy |
| Site 500 với "AUTH_PASSWORD env var not set" | Quên set secret | Thêm `AUTH_PASSWORD` env var |
