# North Star Audit — 2026-07-22 (đêm)

> Phạm vi: trang `/north-star`, code (page/lib/SQL), công thức, event tracking, BigQuery.
> Người thực hiện: Claude (tự động, theo yêu cầu PO). Mọi con số đều chạy lại trực tiếp trên BigQuery.

## 1. Kết quả kiểm chứng số liệu (cross-verify trên BigQuery)

| Kiểm tra | Kết quả | Trạng thái |
|---|---|---|
| Confirmed = browsing ∪ wallet, dedup | 1.371 + 673 − 204 (giao) = **1.840** ✓ khớp UI | ✅ |
| Potential = det ∪ herond + tier-2 estimate | 1.840 + 8.005 + 2.524 = **12.369** ✓ khớp UI | ✅ |
| Weekly union vs 30d | 702/950/946 mỗi tuần vs 1.840/30d — tỷ lệ hợp lý (user quay lại nhiều tuần) | ✅ |
| Funnel L1 (MAU 30d) = mẫu số headline | cùng CTE, cùng cửa sổ | ✅ |
| QWA task set | `task_id` values verify trên BQ: create_keyless_wallet 544 / first_deposit 155 / swap 3 loại — đúng danh sách phân tích | ✅ |
| Vế ví có phủ mobile không? | wallet_status/connect có trên **cả android-bc lẫn desktop** (174 anons android/30d) — caveat "floor" trên trang đúng, không phải desktop-only | ✅ |

## 2. Lỗi phát hiện & đã sửa trong đêm

### 2.1 [Important] Chart category đo trên population khác con số Confirmed — ĐÃ SỬA
- `web3_audience_category` (cũ) phân loại theo **keyword regex**, không theo whitelist 807.
- Đo thực (14d): regex bắt 1.492 anons, whitelist bắt 1.255, **giao nhau chỉ 803** → chart mô tả một tập ~46% không thuộc Confirmed và bỏ sót ~36% thành viên thật.
- Fix: nguồn mới `sources/herond_us/web3_ns_category.sql` — chỉ đếm trên domain thuộc whitelist tier-1 (marker generate), cửa sổ 30d khớp headline, bucket "Other web3" để phủ 100% vế browsing. Loader đổi sang bảng mới; bảng cũ giữ nguyên cho trang Snapshot.

### 2.2 Các sửa nhỏ kèm theo
- Nhãn chart category: "14 days" → "30 days" + ghi rõ population = đúng tập Confirmed.
- (Đầu phiên) đã sửa: correlated subquery trong flow SQL; gate growth-accounting mở sớm; nhãn superset L5⊇L4; baseline browsing % chuyển sang tính live.

## 3. Câu hỏi địa lý — kết luận đo đạc

**Không thể biết chính xác từng user Confirmed ở nước nào** với tracking hiện tại. Đã thử cả 4 đường:
1. `domain_view` chỉ mang đúng 2 param: `domain`, `anon_token` — không có country.
2. Param `country` (ISO-2) chỉ tồn tại trên `user_engagement` (desktop) — event này **không có anon_token**, và `session_id` trên domain_view = 0%.
3. `anon_token` ↔ `device_id`: overlap = **0** (hai hệ ID khác nhau hoàn toàn).
4. GA4 mobile (có geo.country) **không nhận** domain_view/wallet events.

**Giải pháp đã ship (ước lượng có phương pháp):**
- Đo chính xác **device split** của Confirmed: desktop 1.165 (63%) / mobile 675 (37%) — nguồn mới `web3_ns_platform.sql`. (Insight: base 90% mobile nhưng web3 users chủ yếu desktop.)
- Phân bổ mỗi phần theo phân bố quốc gia của platform đó: mobile = GA4 top markets (`mobile_geo_top`, có sẵn), desktop = `web3_ns_desktop_geo.sql` (mới, từ `user_engagement.country`).
- Bản đồ thế giới (d3-geo, topology tự host `public/geo/countries-110m.json`, không thêm lib map nặng) + top-10 list, gắn nhãn **ESTIMATE** + ghi phương pháp ngay dưới bản đồ.
- Thêm điều kiện #7 vào checklist: "GeoIP country trên domain_view (server-side, không thu vị trí chính xác)" → mở khóa geo exact.

## 4. Metric còn thiếu — đề xuất (chưa làm, chờ PO chốt)

| # | Metric | Vì sao cần | Làm được ngay? |
|---|---|---|---|
| 1 | **NSM growth % (WoW/MoM) + đường target** | North Star không có mục tiêu/quỹ đạo thì không lái được planning; hiện trang chỉ có giá trị tuyệt đối | Sau ~6 tuần data (tránh đọc noise thành trend) |
| 2 | **Tỷ lệ Confirmed → QWA theo thời gian** | Công thức leadership cần TỶ LỆ chuyển đổi, không phải 2 con số rời; đây chính là "Web3 Conversion" | ❌ chờ thống nhất ID (checklist #2) |
| 3 | **Web3 habitual users (≥3 ngày web3/tuần)** | Phân biệt "khách vãng lai" với "dân bản địa" — cùng logic WHU của Browser Pulse; NSM tăng mà habitual không tăng = tăng trưởng rỗng | ✅ tính được ngay từ domain_view |
| 4 | **New vs Returning Confirmed theo tuần** | Growth accounting tháng bị khóa tới 09/2026; bản tuần cho tín hiệu retention sớm ngay bây giờ | ✅ tính được ngay |
| 5 | **Time-to-first-web3-touch** | Đo hiệu quả onboarding: cài browser bao lâu thì chạm web3 lần đầu; feature nào rút ngắn được thời gian này là feature đáng đầu tư | ✅ (bị cắt cụt bởi rollout 2.6.7, đọc thận trọng) |
| 6 | **Concentration risk: share của top domain trong Confirmed** | Nếu 1 domain (vd tradingview) chiếm >30% NSM thì sửa whitelist là số nhảy — cần biết độ phụ thuộc | ✅ tính được ngay |
| 7 | **Wallet-arm coverage ratio** | Đo độ "floor" của vế ví: anon có wallet event (673) ÷ active wallet users stitched (1.891) ≈ 36% — theo dõi tỷ lệ này tăng dần khi dev gắn anon_token | ✅ tính được ngay |
| 8 | **Geo exact** | Thay bản đồ ước lượng | ❌ chờ checklist #7 |

Khuyến nghị thứ tự: #3 và #4 trước (đo được ngay, trả lời "tăng trưởng có thật không"), #6 + #7 là chỉ số sức khỏe của chính hệ đo, #1 khi đủ lịch sử, #2/#8 theo tiến độ dev.

## 5. Code review độc lập — kết quả & xử lý

Reviewer độc lập (đọc diff + file thật + chạy typecheck + đối chiếu CSV) trả về **WARNING, không có Critical**. Toàn bộ findings đã xử lý trong đêm:

| Mức | Finding | Xử lý |
|---|---|---|
| Important | `her30` dùng `REGEXP 'herond'` — substring không neo, khớp cả deploy-preview và domain giả mạo tương lai, trong khi copy khẳng định "herond.org". Đây là thành phần LỚN NHẤT của Potential (8k/12.4k) | ✅ Đổi sang danh sách tường minh `IN ('herond.org','herondlabs.com','herond-luckydraw.vercel.app')` (đã liệt kê thực tế 7 domain match — toàn bộ là property Herond, 3 domain ổn định chiếm 99,9% user). Copy/spec cập nhật "explicit Herond domain list" |
| Medium | Con số "~4%" co-visit của herond.org hardcode trong copy, không có ngày, sẽ stale khi refresh tháng | ✅ Chuyển thành hằng `HEROND_SURFACE {covisitPct, asOf}`, caveat render từ hằng số |
| Medium | `NOT IN (subquery)` — một NULL trong subquery làm cả cột về 0 âm thầm | ✅ Đổi sang `NOT EXISTS` + comment giải thích |
| Minor | Header comment của headline SQL chưa mô tả các cột potential | ✅ Viết lại header 2 lớp Confirmed/Potential |
| Minor | `WHITELIST`/`TIER2_COVISIT` là bản copy tay từ CSV, sẽ trôi khi CSV đổi | ✅ Generator giờ tự sinh cả 2 khối TS từ CSV (marker `WEB3_GEN_*`), cùng lệnh với allowlist SQL |

Những gì reviewer xác nhận sạch: cửa sổ 30d re-filter đúng ở mọi CTE; toán potential = confirmed + herond_only + tier2 đúng theo cấu trúc; t2pct SQL khớp 100% hằng TS khớp CSV; type ↔ SQL ↔ schema khớp 13/13 cột; không phá trang nào khác; copy chính xác với data ở các điểm spot-check.

Sau fix: query verify lại trên BigQuery — Confirmed 1.841 / Potential **12.377** (lệch +8 so với bản regex, đúng hướng: bỏ deploy-preview, thêm dịch chuyển thời gian).
