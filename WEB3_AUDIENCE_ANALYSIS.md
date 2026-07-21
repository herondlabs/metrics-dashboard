# Web3 Audience Analysis — BigQuery Deep-Dive

> Session date: 2026-07-22 · Analyst: Vu Tran (PO) + Claude
> Source: `herond-browser-prod.analytics.events` · Window: 2026-06-30 → 2026-07-21 (domain_view), 2026-05-18 → 2026-07-21 (quests)
> Data files & scripts: [`reports/web3-audience/`](reports/web3-audience/)

## TL;DR

| Metric | Value | Method |
|---|---|---|
| **QWA baseline (verified web3 action)** | **855 users** | Quest completions: wallet ∪ deposit ∪ swap (deduped) |
| — trong đó funded (deposit/swap thật) | 351 users | `task_first_deposit` ∪ `task_*_swap` success |
| — tạo ví keyless | 775 users | `task_create_keyless_wallet` success |
| — first deposit | 284 users | `task_first_deposit` success |
| Web3 browsing intent (tier-1 domains) | 1,370 users | Distinct `anon_token` ghé ≥1 domain tier-1 |
| Modeled upper bound (tier-2 weighted) | ~4,470 users | 1,370 + Σ max co-visit % của tier-2-only users |
| Tổng user tracked bởi `domain_view` | 63,752 | 30/6 → 21/7 |

**Kết luận:** Web3 audience thực của Herond hiện ở mức **~1-2% user base** (khớp chuẩn ngành wallet-in-browser 1-3%; Brave cũng ~1%). Nếu ai báo cáo "web3 audience = 63k" từ event `domain_view` thì con số đó sai ~90x — 63k là toàn bộ user bị sample, không phải web3 audience.

## 1. Vấn đề phát hiện: `domain_view` là browsing-history logger

Event `domain_view` (category `web3`, chạy từ 30/6) ghi **mọi domain user ghé** — 107,804 domains, bao gồm google.com, youtube.com và hàng chục trang người lớn trong top 60 — kèm `anon_token` per-user.

- **Data quality:** không hề filter theo web3. Metric đo từ event này vô nghĩa nếu không xử lý hậu kỳ.
- **Privacy (P1):** browser định vị "private adblock" đang thu browsing history có định danh. Cần chuyển sang client-side allowlist matching — xem ticket [`tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md`](tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md).
- Event `web3_rpc_detected` (category "Web3 Audience" — có vẻ là thiết kế đúng ban đầu) **đã chết từ 11/6** với 16 events duy nhất trong 1 ngày.

## 2. Phương pháp: 3-tier domain whitelist

Toàn bộ 107,835 domains được phân loại (xem `reports/web3-audience/classify_domains.py`):

| Tier | Định nghĩa | Domains | Web3 % |
|---|---|---|---|
| **1** | Rõ ràng web3: CEX, DEX, wallet, explorer, NFT, quest platform, crypto news | 773 (156 curated + 617 keyword-matched) | 100% |
| **2** | Mixed content có hàm lượng web3: social, dev, news, AI chat | 34 | Đo thực nghiệm (co-visitation) |
| **0** | Không liên quan | 107,028 | 0% |

**Co-visitation calibration:** thay vì ước đoán % (kiểu "x.com chắc 30%"), tier-2 % được **đo từ chính data**: trong số user ghé domain X, bao nhiêu % cũng ghé ≥1 domain tier-1. Baseline toàn bộ user = **2.1%**; domain vượt xa baseline là có hàm lượng web3 thật:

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
| **herond.org** | 8,379 | **4.2%** ← traffic vào site mình đa số KHÔNG phải dân web3 |
| google.com | 46,582 | 2.5% ≈ baseline, không tính |

**Quy tắc chống đếm trùng:** Tier-1 users đếm trực tiếp (deterministic). % tier-2 chỉ áp cho users **chưa từng chạm tier-1** (dùng max % trong các domain tier-2 họ ghé). Luôn tính trên unique users, không tính trên lượt (views).

### Vai trò từng con số

| Mục đích | Dùng số nào |
|---|---|
| Báo cáo VC / north-star QWA | **855 verified** — không ai bác bỏ được |
| Funnel giữa (intent) | 1,370 browsing tier-1 |
| Sizing thị trường cho ad platform | ~4,470 modeled (ghi rõ là estimate) |

## 3. Verified web3 actions (quest system)

`complete_quest`/`claim_quest` với `status='success'`, dedup theo user, 18/5 → 21/7:

| task_id | Users |
|---|---|
| task_create_keyless_wallet | 775 |
| task_first_deposit | 284 |
| task_first_swap / task_daily_send_swap / task_onboarding_swap | 329 |
| **Union (any web3 action)** | **855** |
| **Union deposit ∪ swap (funded)** | **351** |

⚠️ **Đừng dùng** `click_portfolio_deposit_modal_receive_button` (19,752 "users") làm proxy deposit — tỷ lệ ~1 event/user và dừng đột ngột 1/7 → gần như chắc chắn là event bắn tự động (bug).

## 4. Benchmark ngành

- Sở hữu crypto toàn cầu: ~7% internet users. **Việt Nam: ~17-21% dân số** (top 5 Chainalysis Adoption Index).
- Browser có ví tích hợp: MAU thực sự dùng wallet thường **1-3%** (Brave ~85M MAU, wallet active chỉ vài trăm nghìn).
- Herond verified ~1.3% → đúng chuẩn ngành, nhưng thấp hơn nhiều tiềm năng của user base VN/ID. Khoảng cách 2.1% (browse crypto site) vs 17-20% (sở hữu crypto ở VN) = phần lớn crypto users dùng app CEX mobile, không duyệt web3 qua browser → **đây là dư địa của chiến lược web2→web3 conversion (Q4)**.

## 5. QWA linkage

> **QWA = Retained Users × Web3 Conversion Rate** (Direction Deck H2/2026, Leadership Decision #1)

Session này định lượng lần đầu vế "Web3 Conversion": **QWA baseline ≈ 855 (chưa lọc retention), funded = 351.**

Vế "Retained" chưa cross được vì **gap instrumentation**: quest events dùng `user_id`, `domain_view` dùng `anon_token` — hai hệ ID không nối được. Xem ticket allowlist để fix.

## 6. Known limitations & next steps

1. `domain_view` không tách subdomain (points.herond.org gộp vào herond.org) → dev cần gửi thêm param subdomain/path.
2. Cửa sổ quan sát mới 3 tuần → co-visitation % sẽ ổn định dần, nên refresh monthly.
3. 617 domain tier-1 match bằng keyword (đa số faucet/earn sites) → cần spot-check khi review whitelist.
4. TODO: cross 855 verified users với retention (D7/D30) để ra QWA đúng công thức → cần dev thống nhất ID trước.
5. TODO: dựng scheduled query / Evidence page track QWA weekly.

## Files

| File | Nội dung |
|---|---|
| `reports/web3-audience/web3_domain_whitelist.csv` | **Whitelist 807 domains** (tier + web3_pct + weighted users) — file chính để review & đưa dev |
| `reports/web3-audience/domain_view_all_domains_classified.csv` | Toàn bộ 107,835 domains kèm tier |
| `reports/web3-audience/domain_view_all_domains.csv` | Raw export (domain, users, views) |
| `reports/web3-audience/tier2_covisit.csv` | Co-visitation chi tiết tier-2 |
| `reports/web3-audience/classify_domains.py` | Script phân loại (rerun được) |
| `reports/web3-audience/covisit_query.sql`, `extended_query.sql` | SQL tái lập các con số |
