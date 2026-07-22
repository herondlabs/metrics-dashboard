# [P1] `domain_view` thu toàn bộ browsing history — chuyển sang allowlist matching

> Phát hiện: 2026-07-22 · Phân tích đầy đủ: [`WEB3_AUDIENCE_ANALYSIS.md`](../WEB3_AUDIENCE_ANALYSIS.md)
> Bảng: `herond-browser-prod.analytics.events` · Event: `domain_view` (category `web3`)

## Vấn đề

Event `domain_view` (live từ 30/6/2026) gửi về server **mọi domain user ghé thăm** kèm `anon_token` định danh per-user:

- 1.98M events / 63,752 users / **107,804 domains** trong 3 tuần — bao gồm google.com, youtube.com và hàng chục trang người lớn trong top 60 domains.
- Herond định vị "private adblock browser" → thu browsing history có định danh là rủi ro privacy/pháp lý trực tiếp, gần như chắc chắn không có consent tương xứng.
- Mục đích gốc của event (đo web3 audience) chỉ cần ~800 domains → 99.3% dữ liệu đang thu là thừa và độc hại.
- Event `web3_rpc_detected` (category "Web3 Audience") — thiết kế đúng hướng hơn — đã chết từ 11/6 (16 events duy nhất). Cần xác nhận vì sao bị tắt/hỏng.

## Yêu cầu

### 1. Client-side allowlist matching (bắt buộc)

- Client chỉ gửi `domain_view` khi domain khớp allowlist đóng gói sẵn (hoặc fetch từ remote config, cache local).
- Allowlist nguồn: [`reports/web3-audience/web3_domain_whitelist.csv`](../reports/web3-audience/web3_domain_whitelist.csv) — 773 tier-1 + 34 tier-2 (PO sẽ review chốt trước khi ship).
- Gửi kèm param `tier` (1/2) để phân tích không phải join lại.
- Domain ngoài allowlist: **không gửi gì cả** (kể cả hashed).

### 2. Subdomain/path granularity cho property của mình

- Hiện `domain_view` normalize về root domain → points.herond.org bị gộp vào herond.org, không đo được web3 surface riêng.
- Với herond.org (và property mình sở hữu): gửi thêm param `subdomain` (vd: `points`, `www`).

### 3. Thống nhất ID (blocker cho QWA)

- `domain_view` dùng `anon_token`, quest events (`complete_quest`/`claim_quest`) dùng `user_id` → không cross được browsing intent với verified action, không tính được QWA = Retained × Conversion.
- Yêu cầu: gắn `anon_token` vào quest events (hoặc bảng mapping anon_token ↔ user_id khi user đăng nhập).

### 4. Purge dữ liệu đã thu (quyết định với legal/leadership)

- Đề xuất: xoá hoặc ẩn danh hoá (drop `anon_token`) toàn bộ `domain_view` rows có domain ngoài allowlist. Giữ lại aggregate đã export ở `reports/web3-audience/` phục vụ phân tích.

### 5. Sửa event deposit hỏng

- `click_portfolio_deposit_modal_receive_button`: 19,926 events / 19,752 users (≈1 event/user, dừng 1/7) → pattern auto-fire. Xác nhận và fix hoặc deprecate.

### 6. GeoIP country cho `domain_view` (mở khóa geography chính xác của Web3 Audience)

- Hiện `domain_view` không mang thông tin vị trí và không nối được với event nào có `country` → dashboard North Star chỉ hiển thị bản đồ ƯỚC LƯỢNG (phân bổ theo platform mix).
- Yêu cầu: gắn param `country` (mã ISO-2) vào `domain_view` **ở tầng ingest, server-side GeoIP** — không thu vị trí chính xác, không thêm quyền client.
- **Bắt buộc kèm phân loại VPN/datacenter**: audit 2026-07-22 cho thấy desktop traffic có 42.7% gắn nhãn US, và trong nhóm ví hoạt động (join `user_id`) US-labeled chiếm 66% — gần như chắc chắn phần lớn là user châu Á ngồi sau VPN Mỹ (các sàn chặn theo quốc gia nên dân crypto bật VPN thường trực). Nếu chỉ có GeoIP thô thì bản đồ "chính xác" sẽ lặp lại đúng distortion này.
  - Đề xuất: thêm param `ip_type` = `residential` / `datacenter_or_vpn` (dùng ASN database hoặc dịch vụ IP-intelligence như IPinfo/MaxMind anonymous-IP list).
  - Dashboard sẽ hiển thị country cho residential, còn datacenter/VPN gom thành nhóm "Behind VPN" riêng.
- Mobile không cần thay đổi (GA4 geo theo SIM/app đã đáng tin).

## Acceptance criteria

- [ ] `domain_view` mới chỉ chứa domains thuộc allowlist (verify bằng query distinct domains sau 7 ngày rollout)
- [ ] Param `tier` và `subdomain` (cho herond.org) xuất hiện trong events mới
- [ ] Quest events có `anon_token` (hoặc mapping table live)
- [ ] Quyết định purge được log lại (ai quyết, phạm vi, ngày thực hiện)
- [ ] `web3_rpc_detected` được xác nhận trạng thái: sửa lại hoặc deprecate chính thức
- [ ] `domain_view` mới có param `country` (ISO-2, server-side GeoIP) + `ip_type` (residential / datacenter_or_vpn)

## Query verify sau rollout

```sql
-- Phải trả về 0 sau khi allowlist live
SELECT COUNT(DISTINCT (SELECT p.value FROM UNNEST(parameters) p WHERE p.key='domain')) AS non_allowlist_domains
FROM `herond-browser-prod.analytics.events`
WHERE event_name='domain_view' AND LOWER(category)='web3'
  AND event_timestamp >= TIMESTAMP('<rollout_date>')
  AND (SELECT p.value FROM UNNEST(parameters) p WHERE p.key='domain')
      NOT IN (SELECT domain FROM `<allowlist_table>`)
```
