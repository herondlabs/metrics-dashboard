# Web3 North Star — Framework & Dashboard Design

> Ngày: 2026-07-22 · Tác giả: Vu Tran (PO) + Claude
> Nền tảng: [`WEB3_AUDIENCE_ANALYSIS.md`](../../../WEB3_AUDIENCE_ANALYSIS.md) · Ticket instrumentation: [`tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md`](../../../tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md)
> Nhánh thực thi: `feat/web3-northstar` · Trang mới: `/north-star` (tab đầu nav, trang mặc định)

## 1. Quyết định thiết kế (đã chốt)

| # | Quyết định | Lựa chọn |
|---|---|---|
| 1 | Headline North Star | **Web3 Audience** = user Herond Browser *(a)* browse ≥1 domain tier-1 **HOẶC** *(b)* có ví trên browser. QWA verified là lớp chất lượng bên dưới, không phải headline. |
| 2 | Cách hợp nhất 2 vế (a)∪(b) | **Union sạch trên `anon_token`** — chỉ dùng events mang `anon_token` (`domain_view` tier-1; `wallet_status` wallet_present=true; `wallet_connect`). Không đếm trùng, một hệ tọa độ. Vế ví là floor cho tới khi dev gắn `anon_token` vào mọi wallet event. |
| 3 | Nhịp đo | **Headline = rolling 30 ngày; trend = tuần ISO.** Không dùng MTD (gây hiểu nhầm đầu tháng). |
| 4 | Framework phân rã | **Lai: funnel dọc làm xương sống + growth accounting ở tầng NSM + panel điều kiện cần/đủ** đánh dấu live/pending. |
| 5 | Vị trí | Tab mới **North Star** đứng đầu nav, là trang mặc định. Section Web3 audience cũ trên Browser Pulse rút còn 1 card + link sang. |

## 2. Hệ tọa độ chung

Mọi con số trên trang tuân theo và **ghi rõ trên card** của nó:

| Trục | Chuẩn | Ghi chú |
|---|---|---|
| Danh tính | `anon_token` (device) cho mọi metric thuộc union NSM; `user_id` cho wallet-action/QWA | Hai hệ chưa nối được (gap instrumentation). Card dùng hệ nào phải hiện nhãn hệ đó. Hợp nhất khi ticket P1 mục 3 xong. |
| Thời gian | Rolling 30d cho headline; tuần ISO cho trend; UTC | |
| Đơn vị | Unique users. Không bao giờ đếm lượt (views/events). | Quy tắc từ WEB3_AUDIENCE_ANALYSIS.md |
| Tier | Tier-1 (807-domain whitelist, deterministic) vào NSM. Tier-2 chỉ dùng cho modeled sizing, **không** cộng vào NSM. | Tier-2 % đo bằng co-visitation, refresh tháng |

## 3. Metric tree

```
L0 · Sizing (ước tính, KHÔNG phải KPI): Modeled potential ~4.5k (tier-2 co-visit weighted)
     + benchmark: ngành wallet-in-browser 1-3% · VN sở hữu crypto 17-21%
L1 · Browser MAU (~63.7k anon trên domain_view)          ← mẫu số, context
L2 · Exposed: chạm bề mặt web3 của product               ← NTP banner (live) · points.herond.org (PENDING subdomain)
L3 · ★ WEB3 AUDIENCE (NSM headline)
     = COUNT(DISTINCT anon_token): (domain_view ∈ tier-1) ∪ (wallet_status present / wallet_connect)
     · breakdown: chỉ-browsing / chỉ-ví / cả hai
     · category mix tier-1 (CEX, DeFi, DePIN, NFT, quest, wallet-infra)
     · % trên Browser MAU
     · growth accounting: new / retained / resurrected / churned theo tháng (bật khi ≥2 tháng data, ~09/2026)
L4 · Wallet: created (task_create_keyless_wallet 775) · active 1,891 (hệ user_id, stitch address→user_id)
     · type: keyless / import / extension (PENDING — chưa có event, wallet_name chỉ có "herond")
L5 · QWA verified: 855 = quest success (create wallet ∪ deposit ∪ swap), dedup theo user
     · funded: 351 = deposit ∪ swap
L6 · Retained QWA (D7/D30) → QWA = Retained × Conversion  ← Leadership Decision #1 · PENDING ID unification
```

### Mapping feature → cạnh funnel

| Cạnh | Feature đẩy | Tracking |
|---|---|---|
| L1→L2 | New-tab banner · points.herond.org · quest landing | `hp_newtab_banner` live · subdomain PENDING |
| L2→L3 | Quest destination đẩy sang trang tier-1 · nurture pool tier-2 | `quest_destination` live |
| L3→L4 | Wallet onboarding funnel | đủ event, live |
| L4→L5 | Quest deposit / swap | live · event `click_portfolio_deposit_modal_receive_button` auto-fire, KHÔNG dùng |
| L5→L6 | Points check-in streak · leaderboard · lucky spin | live (retention join PENDING ID) |

### Panel điều kiện cần & đủ (instrumentation/product to-do)

| # | Điều kiện | Trạng thái | Mở khóa |
|---|---|---|---|
| 1 | Client-side allowlist + param `tier` | Ticket P1 đã tạo | Data quality + privacy |
| 2 | `anon_token` trên quest/wallet events | PENDING | L6 (công thức QWA) + dedup vế ví |
| 3 | Event detect ví extension (so extension ID với danh sách ví) | PENDING | Vế (b2) của định nghĩa NSM |
| 4 | Param `subdomain` cho property của mình | PENDING | Đo L2 (points.herond.org) |
| 5 | `web3_rpc_detected` — hồi sinh hoặc deprecate | Chết từ 11/6 | Tín hiệu web3 độc lập với whitelist |
| 6 | Fix event deposit auto-fire | PENDING | Độ tin cậy L4→L5 |

## 4. Pipeline data

- **Whitelist single source of truth:** `reports/web3-audience/web3_domain_whitelist.csv` (807 domains). Script mới `scripts/gen-web3-allowlist.mjs` sinh SQL fragment (IN-list) → các query source dùng fragment, không lặp regex thủ công. Đổi whitelist = sửa CSV + rerun script.
- **SQL sources mới** (`sources/herond_us/`), chạy chung pipeline `npm run sources` → parquet → `public/data` → DuckDB-WASM:

| File | Nuôi | Nội dung |
|---|---|---|
| `web3_ns_headline.sql` | L3 | Union anon 30d + trend tuần + breakdown 3 nhóm + % MAU |
| `web3_ns_funnel.sql` | L1→L6 | Một row/tầng: count + conversion % (ghi rõ hệ ID mỗi tầng, không ép nối 2 hệ) |
| `web3_ns_qwa.sql` | L5-L6 | Verified/funded theo tuần · cột retention chờ bật |
| `web3_ns_flow.sql` | L3 flow | New/retained/resurrected/churned theo tháng (UI ẩn tới khi đủ data) |

- Tái dùng: `web3_audience_category.sql`. Số modeled ~4.5k đọc tĩnh từ `tier2_covisit.csv`, refresh theo tháng cùng co-visitation.
- Đăng ký 4 bảng mới vào `overview-react/lib/duckdb.ts` + loader `overview-react/lib/web3northstar.ts`.

## 5. Trang `/north-star` — cấu trúc đọc từ trên xuống

```
STEP 0  HERO: ★ Web3 Audience (30d) + % MAU + sparkline tuần + định nghĩa 1 dòng
        + nhãn "union anon_token — không đếm trùng"
STEP 1  BỐI CẢNH: 3 vòng lồng nhau Modeled ⊃ NSM ⊃ QWA + benchmark ngành/VN
STEP 2  FUNNEL: L1→L6 bậc thang — số + % chuyển đổi + chip feature mỗi bậc
STEP 3  ZOOM NSM: breakdown browsing/ví/cả-hai · category mix · trend tuần
        · khối growth accounting (khóa, ghi "bật từ 09/2026")
STEP 4  QWA & RETENTION: 855/351 theo tuần · công thức QWA = Retained × Conversion
        · Retained hiện PENDING + link ticket
STEP 5  ĐIỀU KIỆN CẦN & ĐỦ: bảng 6 mục, trạng thái live/pending/broken, link ticket
```

**Card chuẩn mọi con số** — mặt trước: số + delta + nhãn hệ ID; mở rộng: *Trả lời câu gì / Không phải là gì / Công thức / Event nguồn + trạng thái / Query BigQuery copy được / Caveats*. Format tương thích Metric Wiki (bản production) để hợp nhất sau.

## 6. Kiểm chứng đã chạy (2026-07-22, BigQuery)

- Union content 30d ≈ 10,179 anon theo regex production — con số này sẽ **giảm** khi chuyển sang whitelist 807 vì regex production match rộng (keyword `crypto|nft|web3...`); tier-1 thuần của phân tích là 1,370. Chênh lệch này là chủ đích: NSM mới dùng whitelist đã curate, không dùng regex keyword.
- Wallet arm mang anon_token: ~590 anon (floor). Active wallet theo user_id: 1,891.
- QWA: 855 verified / 351 funded (quest success, dedup user).
- Ví extension: chưa có event nào — `wallet_name` chỉ có giá trị `herond`. Xác nhận vế (b2) phụ thuộc điều kiện #3.

## 7. Rủi ro & ràng buộc

1. **Production đang chạy code chưa push** (Metric Wiki, Web3 Northstar section — build 21/07). Nhánh này độc lập với code đó; trước khi merge/deploy cần người giữ code kia push lên GitHub, nếu không deploy mới sẽ ghi đè mất Metric Wiki trên production.
2. `domain_view` mới chạy từ 30/6 — mọi trend <2 tháng đọc là early signal; growth accounting để chế độ khóa.
3. Whitelist 807 có 617 domain match bằng keyword cần PO spot-check (đã ghi trong analysis doc).
4. Headline sẽ nhỏ hơn con số "Web3 Audience 16.5%" đang hiện trên production (regex rộng + SUM) — cần 1 dòng chú thích chuyển đổi định nghĩa để team không hoang mang khi số "tụt".

## 8. Ngoài phạm vi (YAGNI)

- Không đưa tier-2 vào NSM, không làm weighted-NSM.
- Không dựng lại Metric Wiki (thuộc code chưa push của production).
- Không làm auth/route mới ngoài `/north-star`.
- Chưa làm alerting/target line cho tới khi có ≥2 tháng lịch sử.
