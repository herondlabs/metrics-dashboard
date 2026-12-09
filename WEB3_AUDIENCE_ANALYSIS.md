# Web3 Audience Analysis — BigQuery Deep-Dive

> Session date: 2026-07-22 · Analyst: Vu Tran (PO) + Claude
> Source: `herond-browser-prod.analytics.events` · Window: rolling 30 ngày (domain_view + wallet), quests 2026-05-18 → 2026-07-21
> Live dashboard: `/north-star` · Data & scripts: [`reports/web3-audience/`](reports/web3-audience/)
> Report HTML (đọc nhanh): [`reports/web3-audience/web3-audience-report.html`](reports/web3-audience/web3-audience-report.html)

## TL;DR — mô hình North Star hiện tại

North Star = **Web3 Audience** (bao nhiêu user chạm web3), chia làm 2 phần **không đếm trùng**:
**Web3 Audience = Confirmed + Potential**.

> **Cập nhật 2026-07-22:** `herond.org` được **gộp vào tier-1** (web3 product của mình) → toàn bộ 8,117 visitor gia nhập **Confirmed**. Vì đây là quyết định "rộng rãi" nên báo cáo luôn tách thêm **bằng chứng bên ngoài (1,846 / 2.9%)** — con số so được với chuẩn ngành. Tier-1 cũng đã được kiểm định & loại 19 domain không phải crypto (xem §2).

| Chỉ số | Giá trị | % user tracked | Ý nghĩa |
|---|---|---|---|
| **★ Web3 Audience (North Star)** | **12,511** | **~19.3%** | Tổng = Confirmed + Potential |
| **Confirmed** (tier-1 hoặc ví; **herond.org = tier-1**) | **9,963** | **15.4%** | trong đó **1,846 (2.9%) là bằng chứng bên ngoài** (site crypto/ví, không tính site nhà) |
| **Potential** (ước lượng, không phải bằng chứng) | **2,548** | 3.9% | phần thống kê từ site pha tier-2 (co-visitation) |
| Tổng user tracked bởi `domain_view` (MAU) | 64,757 | 100% | Mẫu đo được trong 30 ngày |

**Bên trong nhánh bằng chứng bên ngoài (1,846) — không gồm herond.org:**

| Nhóm | Users |
|---|---|
| Ghé site crypto tier-1 (browsing) | 1,377 |
| Dùng ví (wallet) | 673 |
| Cả hai | 204 |
| → Chỉ browsing | 1,173 |
| → Chỉ ví | 469 |

**Verified web3 actions (QWA, quest system):** ~100–120 user/tuần làm hành động thật (tạo ví / deposit / swap), trong đó ~40–55 bỏ tiền thật (funded). Tuần gần nhất: **119 verified, 41 funded**.

**Kết luận:** Bằng chứng *bên ngoài* của Herond ≈ **2.9% user base** (khớp chuẩn ngành browser-wallet 1–3%; Brave ~1%) — dùng con số này khi so benchmark. Confirmed đầy đủ **9,963 (15.4%)** gồm cả 8,117 visitor herond.org (surface web3 lớn nhất của mình). North Star **12,511 (~19%)** = Confirmed + 2,548 Potential ước lượng. ⚠️ `domain_view` thô tracking 64.8K user — **không** phải web3 audience: audience nhỏ hơn ~5×, còn bằng chứng bên ngoài nhỏ hơn ~35×. Luôn nói rõ đang dùng con số nào.

## 1. Vấn đề phát hiện: `domain_view` là browsing-history logger

Event `domain_view` (category `web3`, chạy từ 30/6) ghi **mọi domain user ghé** — ~107,800 domains, bao gồm google.com, youtube.com và nhiều trang người lớn trong top — kèm `anon_token` per-user.

- **Data quality:** không hề filter theo web3. Metric đo từ event này vô nghĩa nếu không xử lý hậu kỳ (whitelist).
- **Privacy (P1):** browser định vị "private adblock" đang thu browsing history có định danh. Cần chuyển sang client-side allowlist matching — xem ticket [`tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md`](tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md).
- Event `web3_rpc_detected` (category "Web3 Audience" — thiết kế đúng ban đầu) **đã chết từ 11/6** (16 events trong 1 ngày).
- `domain_view` chỉ ship trên **browser 2.6.7+** và đang rollout → Confirmed hiện là **floor** (đếm thiếu), số thật cao hơn.

## 2. Phương pháp: 3-tier domain whitelist + co-visitation

Toàn bộ ~107,835 domains được phân loại (script `reports/web3-audience/classify_domains.py`, rerun được):

| Tier | Định nghĩa | Domains | Web3 % | Vai trò |
|---|---|---|---|---|
| **1** | Rõ ràng web3: CEX, DEX, ví, explorer, NFT, quest, crypto news + **herond.org** | **755** (157 curated gồm herond.org + 598 keyword) | 100% | Ghé 1 lần = **Confirmed** (deterministic) |
| **2** | Site pha có hàm lượng web3: social, dev, news, AI chat | **33** | Đo thực nghiệm | Chỉ đóng góp vào **Potential** (ước lượng) |
| **0** | Không liên quan | ~107,000 | 0% | Bỏ |

**Kiểm định danh sách (2026-07-22):** phần keyword-match được audit — mở & kiểm tra các domain khả nghi, **loại 19 domain không phải crypto** (deepswap.ai = AI faceswap, swappa.com = chợ đồ cũ, leboncoin.fr = rao vặt, coinmill.com = đổi tiền, coinmastergame.com = game mobile, wallet.google, cccambtc.com = IPTV, hdmovieswap.com = phim lậu, swap.ai = domain parked, + 7 site người lớn dính "swap", gopay-wallet.com, faucet.casacam.net). Tác động ~51 lượt (đuôi single-domain) → số liệu gần như không đổi. Các domain hợp lệ nhìn giống (swapped.com, sakuraswap.com, tartswap.com, kindswap.world) đã verify là DEX/on-ramp thật → **giữ**. Bộ phân loại `classify_domains.py` đã hard-block các pattern này.

**Co-visitation calibration:** thay vì đoán % ("x.com chắc 30%"), % tier-2 được **đo từ chính data** — trong số user ghé domain X, bao nhiêu % cũng ghé ≥1 domain tier-1. Baseline toàn bộ user = **2.1%**; domain vượt xa baseline là có hàm lượng web3 thật:

| Domain | Users | Web3 % đo được |
|---|---|---|
| investing.com | 26 | 73.1% |
| medium.com | 86 | 37.2% |
| discord.com | 1,009 | 34.1% |
| claude.ai | 225 | 29.3% |
| telegram.org | 586 | 25.1% |
| chatgpt.com | 904 | 23.0% |
| github.com | 712 | 21.6% |
| x.com | 4,207 | 12.9% |
| t.me | 3,096 | 10.8% |
| reddit.com | 1,121 | 10.2% |
| youtube.com | 7,981 | 7.6% |
| google.com | 46,582 | 2.5% ≈ baseline, không tính |

**Quy tắc chống đếm trùng:**
1. **Confirmed** đếm trực tiếp anon_token chạm tier-1 hoặc ví (deterministic).
2. **Potential** chỉ gồm phần *chưa* Confirmed: (a) visitor herond.org tính **100%** (quyết định sản phẩm — herond.org là web3 product của mình) trừ đi overlap với Confirmed, cộng (b) Σ max(co-visit %) áp cho các anon **chỉ** chạm tier-2.
3. Luôn tính trên **unique users**, không tính trên lượt (views).

⇒ Confirmed + Potential = Web3 Audience, một user không bao giờ bị đếm 2 lần giữa 2 phần.

### Vai trò từng con số (dùng đúng chỗ)

| Mục đích | Dùng số nào |
|---|---|
| North Star tăng trưởng, báo cáo có thể bị thách thức | **Confirmed 1,846** — chứng minh được từng người |
| Sizing thị trường / dư địa conversion | **Potential 10,665** (ghi rõ là estimate + herond.org 100%) |
| Tổng "chạm web3" cho slide leadership | **Web3 Audience 12,511** — luôn show kèm split Confirmed/Potential |
| Chất lượng tăng trưởng (quality core) | **QWA weekly** (119 verified / 41 funded tuần gần nhất) |

## 3. Confirmed users là ai? (device + hành vi + chủ đề)

- **Platform (đo chính xác từ anon_token):** Desktop **1,167 (~63%)** vs Mobile **679 (~37%)**. Trái ngược hoàn toàn với tổng user base (~90% mobile) → **công việc crypto diễn ra ở bàn phím**. Định hướng sản phẩm web3 nên ưu tiên desktop/extension.
- **Hành vi:** 1,173 chỉ browsing, 469 chỉ ví, 204 cả hai → 3 nhóm cần 3 cách nurture khác nhau.
- **Chủ đề crypto họ ghé (tier-1):** dẫn đầu là *Data/explorers* (528) và *Exchanges CEX* (421) → user web3 của mình chủ yếu là **trader theo dõi thị trường** (TradingView, CoinMarketCap, OKX, Binance là top domains).

## 4. Verified web3 actions (QWA — quality core)

`complete_quest`/`claim_quest` với `status='success'`, dedup theo `user_id`:

| task | Ý nghĩa |
|---|---|
| task_create_keyless_wallet | tạo ví |
| task_first_deposit | nạp lần đầu (funded) |
| task_first_swap / daily_send_swap / onboarding_swap | swap (funded) |

- Cadence tuần: **~100–120 verified / ~40–55 funded**. Đây là tín hiệu *sớm & thật* nhất cho việc North Star tăng trưởng chất lượng (không phải tò mò).
- ⚠️ **Đừng dùng** `click_portfolio_deposit_modal_receive_button` (~19,752 "users") làm proxy deposit — ~1 event/user và dừng đột ngột 1/7 → gần như chắc chắn là event bắn tự động (bug).

## 5. Benchmark ngành

- Sở hữu crypto toàn cầu ~7% internet users. **Việt Nam ~17–21% dân số** (top 5 Chainalysis Adoption Index).
- Browser có ví tích hợp: MAU thực sự dùng ví thường **1–3%** (Brave ~85M MAU, wallet active chỉ vài trăm nghìn).
- Herond bằng chứng bên ngoài ≈ **2.9%** → **đúng/nhỉnh hơn chuẩn ngành** (Confirmed 15.4% có gồm herond.org nên không dùng để so benchmark ví). Nhưng chỉ ~2% user browse crypto site bên ngoài trong khi 17–21% dân VN sở hữu crypto → phần lớn crypto owner sống trong **app CEX mobile**, không duyệt web3 qua browser. Khoảng cách đó chính là dư địa chiến lược **web2→web3 conversion (Q4)** mà con số Potential đang mô tả.

## 6. QWA linkage

> **QWA = Retained Users × Web3 Conversion Rate** (Direction Deck H2/2026, Leadership Decision #1)

Session này định lượng vế "Web3 Conversion": Confirmed 1,846 (2.9%), QWA weekly ~119. Vế "Retained" **chưa cross được** vì gap instrumentation: quest events dùng `user_id`, `domain_view` dùng `anon_token` — hai hệ ID chưa nối. Xem ticket allowlist §3 để fix.

## 7. Known limitations & next steps

1. `domain_view` mới rollout (browser 2.6.7+) → Confirmed là floor, sẽ tăng khi phủ sóng.
2. `domain_view` không tách subdomain (points.herond.org gộp vào herond.org) → dev gửi thêm param subdomain/path.
3. Cửa sổ quan sát mới vài tuần → co-visitation % còn ổn định dần, refresh **monthly**.
4. 617 domain tier-1 match bằng keyword (đa số faucet/earn) → spot-check khi review whitelist.
5. `domain_view` **không có geo** → bản đồ địa lý trên dashboard là **ước lượng** (phân bổ theo country-mix của từng platform). Cần thêm GeoIP country vào event.
6. TODO: hợp nhất `anon_token ↔ user_id` để cross 1,846 Confirmed / QWA với retention (D7/D30) → ra "Retained QWA" đúng công thức.
7. Ví extension (MetaMask/Phantom) chưa đo được → wallet arm của Confirmed vẫn thiếu.

## Files

| File | Nội dung |
|---|---|
| [`reports/web3-audience/web3-audience-report.html`](reports/web3-audience/web3-audience-report.html) | **Web3 North Star Metric Report (HTML, self-contained)** — EN; bản VI: [`.vi.html`](reports/web3-audience/web3-audience-report.vi.html) |
| [`reports/web3-audience/tier1_domains.csv`](reports/web3-audience/tier1_domains.csv) | **Tier-1** (755 domains gồm herond.org, đã kiểm định 22/7, web3 100%) |
| [`reports/web3-audience/tier2_covisit.csv`](reports/web3-audience/tier2_covisit.csv) | **Tier-2** (34 site pha + co-visit % đo được) |
| [`reports/web3-audience/web3_domain_whitelist.csv`](reports/web3-audience/web3_domain_whitelist.csv) | **Tổng** whitelist 807 (tier + web3_pct + weighted users) — file chính đưa dev |
| [`reports/web3-audience/domain_view_all_domains_classified.csv`](reports/web3-audience/domain_view_all_domains_classified.csv) | Toàn bộ 107,835 domains kèm tier |
| [`reports/web3-audience/classify_domains.py`](reports/web3-audience/classify_domains.py) | Script phân loại (rerun được) |
| [`reports/web3-audience/covisit_query.sql`](reports/web3-audience/covisit_query.sql), [`extended_query.sql`](reports/web3-audience/extended_query.sql) | SQL tái lập các con số |
</content>
</invoke>
