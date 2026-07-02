# Biên bản thay đổi — USER_JOURNEY_SPEC.md

> Dành cho người/AI **đã đọc bản cũ** (chỉ có §0–§9: acquisition, new-user, retention W4, map màn,
> last-screen, funnel onboarding, next-steps, instrumentation). File này liệt kê **chỉ phần delta** của
> bản mới (2026-06-30). Nếu chưa đọc bản cũ thì đọc thẳng `USER_JOURNEY_SPEC.md`.

## TL;DR — có gì mới
Bản cũ trả lời "where / how-much / why-they-stay" ở mức mô tả. Bản mới **thêm 3 mảng phân tích churn &
product-health** (Android, GA4), trả lời được **"churn đến từ đâu, mẫu số chung của người rời đi, và
đòn bẩy giữ chân"** — đều có số thật:
- **77% gỡ app, 56% gỡ ngay trong ngày** (tín hiệu mới: `app_remove`).
- **67% người churn chỉ dùng đúng 1 ngày**; mẫu số chung = **không activate feature nào**.
- **Activate Day-0 nâng retention 28% → 45%** (đòn bẩy đã chứng minh).

## Map thay đổi theo section

| Section | Trạng thái | Nội dung |
|---|---|---|
| Intro | **Sửa** | Thêm phạm vi churn/product-health/activation; window 14–60 → **14–120 ngày** |
| §0–§5 | Giữ nguyên | Cách query, 3 câu hỏi, acquisition, new-user, retention W4, map tên màn |
| §6 Last screen | Giữ nguyên | (Vẫn nhấn: "last screen của session" ≠ churn) |
| §7 Funnel onboarding | Giữ nguyên | Wallet flow + browser flow |
| **§8 CHURN** | **MỚI** | Churn thật theo `user_pseudo_id`; mẫu số chung; churn-rate theo màn cuối; funnel người rời đi |
| **§9 PRODUCT HEALTH** | **MỚI** | Uninstall, stickiness, crash-confounder, retention theo nước, push |
| **§10 ACTIVATION** | **MỚI** | Đòn bẩy Day-0 (28%→45%) + hành động đáng tiền nhất |
| §11 Next steps | **Đổi số (cũ §8) + mở rộng** | Thêm tab Product Health, định nghĩa activation event, push + privacy |
| §12 Instrumentation | **Đổi số (cũ §9) + thêm 2 mục** | Thêm: `load_new_tab_banner` over-fire; core privacy value chưa track |
| Cross-refs | **Sửa** | §8→§11, §9→§12; mục "why they stay" giờ trỏ §8+§10 |

## Số liệu MỚI quan trọng (không có ở bản cũ)

**§8 Churn (GA4 Android, 90d):**
- Churned 117,339 vs retained 40,757 → churn blended **~74%**.
- Churned: TB **2.85 ngày active**, **66.8% chỉ 1 ngày**. Retained: 30.9 ngày, 76.6% ≥7 ngày.
- Churn-rate theo màn cuối (baseline 74%): Login **89.5%**, Settings 88.5%, Clear-data 88.1% (exit-intent);
  Trình duyệt chính 73.5% (= baseline, không phải thủ phạm).
- Ever-reached churned% vs retained%: in-app browser 9.2 vs 36.7 · download 6.3 vs 29.1 · signin 5.5 vs 21.9
  · bookmark 1.2 vs 6.0 · onboarding 64 vs 24.8 → người churn **không chạm feature nào**.

**§9 Product Health (Android):**
- Uninstall (120d): installs 191,060 / uninstalls 146,625 = **76.7%**; gỡ same-day **55.8%**; TB **2.6 ngày**.
- Stickiness (28d): MAU 81,757 · DAU 17,314 · **DAU/MAU 21.2%** · 2.14 session/ngày · **33.7 phút/ngày active**.
- Crash→churn (confounder): crashed 27.2% vs no-crash 74.9% → **crash KHÔNG gây churn** (chỉ là marker engagement).
- Still-active theo nước: Indonesia 8.6% · India 7.7% · US **6.5% (tệ nhất)** · Philippines **15.4% (tốt nhất)**
  → volume tỉ lệ nghịch retention.
- Push: 14d chỉ **711 nhận / 32 mở** → kênh re-engagement bỏ trống.

**§10 Activation (Android):**
- Activate Day-0: **44.7%** quay lại vs **28.4%** (không) → **+57% tương đối**; chỉ **19% user activate**.
- Hành động đáng tiền nhất: bookmark 54.5% · download 54.4% · open-link 45.9% · signin 44.6% · (onboarding-only 31.1%).

**§12 Instrumentation — 2 phát hiện mới:**
- `load_new_tab_banner` over-fire ~900 lần/user.
- **Core privacy value (Shield/adblock, search, page-load) gần như KHÔNG instrument** → không đo được giá trị lõi.

## Nguồn tín hiệu mới khai thác
GA4 Android (`analytics_511186310`, asia-southeast1): `app_remove` (uninstall), `app_exception` (crash),
`notification_*` (push), `engagement_time_msec`, cohort theo `user_pseudo_id` (device-id ổn định).
Custom telemetry (US) **không** dùng cho churn/retention vì thiếu device-id ổn định.

---
*As-of 2026-06-30. File gốc: `USER_JOURNEY_SPEC.md`. Số live từ BigQuery, window 14–120 ngày tuỳ phần.*
