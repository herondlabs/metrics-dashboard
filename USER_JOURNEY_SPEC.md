# Herond — User Journey Spec (acquisition, screens, onboarding funnel, retention)

> Mục đích: tài liệu làm việc tiếp phía Claude Code + đọc sức khoẻ sản phẩm (góc product owner).
> Gồm: **nguồn acquisition**, **new user/tháng**, **retention 30d (W4)**, **map màn + funnel onboarding**,
> **churn (đến từ đâu + mẫu số chung)**, **product-health vital signs** (uninstall, stickiness, crash,
> retention theo nước, push), và **activation Day-0** (đòn bẩy retention đã chứng minh bằng số).
> Mọi con số bên dưới là số THẬT từ query (không phải static). As-of: **2026-06-30** (window 14–120 ngày tuỳ phần).
> Nguồn: `herond-browser-prod.analytics.events` (custom telemetry, mọi nền tảng, location **US**) +
> `herond-browser-prod.analytics_511186310.events_*` (GA4/Firebase, **mobile-only**, location **asia-southeast1**).

---

## 0. Cách query (để chạy lại / mở rộng)

Hai dataset nằm ở **2 location khác nhau** — đây là lý do query GA4 hay lỗi "Dataset not found in location US":

| Dataset | Nội dung | Location | Source/cred trong `.env` |
|---|---|---|---|
| `analytics.events` | Custom telemetry, mọi platform (`platform` field: `*-bc` browser, `winx64-bc`/`osxarm64-bc` desktop, `android-bc`/`ios` mobile) | **US** | `EVIDENCE_SOURCE__herond_us__*` |
| `analytics_511186310.events_*` | GA4 Firebase, **mobile only**, có `user_pseudo_id` (device-id ổn định) | **asia-southeast1** | `EVIDENCE_SOURCE__herond_apac__*` |

Node probe pattern (đọc cred từ `.env`, KHÔNG in secret ra ngoài):
```js
const { BigQuery } = require('@google-cloud/bigquery');
function mk(prefix, loc){ const P='EVIDENCE_SOURCE__'+prefix+'__';
  return new BigQuery({ projectId: env[P+'project_id'],
    credentials:{ client_email: env[P+'client_email'],
      private_key: env[P+'private_key'].replace(/\\n/g,'\n') }, location: loc }); }
const bqUS = mk('herond_us','US');                 // custom telemetry
const bqAP = mk('herond_apac','asia-southeast1');   // GA4 mobile
```
Luôn `dryRun:true` trước để xem GB, rồi chạy với `maximumBytesBilled`. GA4 query phải lọc
`_TABLE_SUFFIX BETWEEN ... AND ...` để giới hạn số bảng ngày (giảm chi phí scan).

Trích param GA4: `(SELECT value.string_value FROM UNNEST(event_params) WHERE key='...')`.
Trích param custom: `(SELECT value FROM UNNEST(parameters) WHERE key='...')`.

---

## 1. 3 câu hỏi — DB trả lời được tới đâu

| Câu hỏi | Mobile (GA4) | Desktop/Wallet (custom telemetry) |
|---|---|---|
| **Last screen user dropped (where)** | ✅ Đầy đủ — exit-screen theo từng `ga_session_id` | ⚠️ Một phần — `session_id` rỗng 100% nên chỉ làm được "màn cuối theo user đã đăng nhập" |
| **New user / month (how much)** | ✅ Đầy đủ — `first_open` | ⚠️ Một phần — chỉ user có `user_id` (T4 bị bot bơm 606K) |
| **Retention 30d / W4 (why they stay)** | ✅ Đầy đủ — cohort tuần theo `user_pseudo_id` | ❌ Yếu — thiếu device-id ổn định |

---

## 2. ACQUISITION — "Họ đến với Herond từ nguồn nào?" (GA4 mobile, 60 ngày)

### 2.1 Install source
| Install source | Users |
|---|--:|
| Google Play (`com.android.vending`) | 71,523 |
| App Store (`iTunes`) | 4,798 |
| Sideload (`manual_install`) | 356 |
| Store TQ (vivo, xiaomi mipicks, heytap…) | vài chục–trăm mỗi store |

### 2.2 Traffic source / medium
| Source / Medium | Users | % |
|---|--:|--:|
| **google-play / organic** | 68,059 | **~88%** |
| (direct) / (none) | 8,626 | ~11% |
| google / organic (web) | 492 | <1% |
| ext_shared / referral / `wa` (WhatsApp) | 86 | <1% |
| Paid (google cpc, twitter, x-ads, social-ads) | < 30 mỗi nguồn | ~0% |
| Khác đáng chú ý: `chatgpt.com`, `instagramweb`, `copy/client_share` | vài user | — |

### 2.3 Platform & quốc gia (new users)
- **Platform:** Android 72,340 (~93%) · iOS 5,081 (~7%).
- **Top country:** Indonesia 24,979 · India 13,581 · Vietnam 3,824 · Pakistan 3,719 · US 2,293 ·
  Bangladesh 2,247 · Algeria 1,773 · Philippines 1,569 · Egypt 1,251 · Singapore 1,080 · Mexico 1,077.

**Kết luận:** ~88% organic Google Play, Android-heavy, tập trung **Indonesia + India** (thị trường Android giá rẻ).
**Hầu như không chạy paid.** Cơ hội: organic discovery mạnh ở SEA/Nam Á; chưa khai thác paid/referral.

### 2.4 SQL (GA4, asia-southeast1)
```sql
-- Install source
SELECT app_info.install_source, COUNT(DISTINCT user_pseudo_id) users
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d',DATE_SUB(CURRENT_DATE(),INTERVAL 60 DAY))
                        AND FORMAT_DATE('%Y%m%d',CURRENT_DATE())
  AND event_name='first_open'
GROUP BY 1 ORDER BY users DESC;

-- Traffic source / medium / campaign (acquisition mix)
SELECT traffic_source.source, traffic_source.medium, traffic_source.name campaign,
       COUNT(DISTINCT user_pseudo_id) users
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d',DATE_SUB(CURRENT_DATE(),INTERVAL 60 DAY))
                        AND FORMAT_DATE('%Y%m%d',CURRENT_DATE())
  AND event_name='first_open'
GROUP BY 1,2,3 ORDER BY users DESC;
```

---

## 3. NEW USERS / THÁNG (GA4 `first_open`, mobile)

| Tháng | New users | Ghi chú |
|---|--:|---|
| 2025-12 | 17,195 | data bắt đầu 20/12 (partial) |
| 2026-01 | 54,478 | |
| 2026-02 | **83,487** | đỉnh |
| 2026-03 | 71,404 | |
| 2026-04 | 44,452 | (T4 là tháng bot ở mảng wallet, nhưng first_open mobile vẫn organic) |
| 2026-05 | 40,841 | |
| 2026-06 | 36,580 | partial (chưa hết tháng) |

→ Tăng mạnh tới T2 rồi **giảm dần** (-51% từ đỉnh). Lưu ý: Firebase `first_open` thấp hơn số Play/App
Store Connect thật (miss pre-install & re-download); khi set target download nên dùng số store.

```sql
SELECT FORMAT_DATE('%Y-%m', PARSE_DATE('%Y%m%d', event_date)) month,
       COUNT(DISTINCT user_pseudo_id) new_users
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE event_name='first_open'
GROUP BY month ORDER BY month;
```

---

## 4. RETENTION 30d / W4 (GA4 cohort tuần, mobile)

W4 = quay lại hoạt động trong **ngày 28–34** sau lần `first_open`. Active = có `session_start` /
`user_engagement` / `first_open`. Chỉ tính cohort đã đủ 35 ngày.

| Cohort (tuần bắt đầu) | Size | W4 retained | **W4 %** |
|---|--:|--:|--:|
| 2025-12-22 | 11,458 | 1,012 | 8.8% |
| 2025-12-29 | 13,545 | 1,230 | 9.1% |
| 2026-01-19 | 11,890 | 903 | 7.6% |
| 2026-02-09 | 31,020 | 1,386 | 4.5% |
| 2026-03-09 | 19,705 | 1,200 | 6.1% |
| 2026-04-27 | 9,603 | 668 | 7.0% |
| 2026-05-11 | 9,231 | 636 | 6.9% |
| 2026-05-18 | 9,005 | 592 | 6.6% |

→ W4 ổn định **~6–7%** (cohort gần đây). "Bao nhiêu người ở lại" trả lời được ngay.
**"Vì sao họ ở lại"** đã phân tích ở **§8 (churn)** + **§10 (activation)**: người ở lại là người chạm
feature sticky sớm; người rời là single-session, không activate.

```sql
WITH fo AS (SELECT user_pseudo_id, MIN(PARSE_DATE('%Y%m%d',event_date)) d0
  FROM `herond-browser-prod.analytics_511186310.events_*` WHERE event_name='first_open' GROUP BY 1),
act AS (SELECT DISTINCT user_pseudo_id, PARSE_DATE('%Y%m%d',event_date) d
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE event_name IN ('session_start','user_engagement','first_open'))
SELECT DATE_TRUNC(fo.d0, WEEK(MONDAY)) cohort_week,
  COUNT(DISTINCT fo.user_pseudo_id) cohort_size,
  COUNT(DISTINCT IF(DATE_DIFF(act.d,fo.d0,DAY) BETWEEN 28 AND 34, act.user_pseudo_id, NULL)) ret_w4,
  ROUND(COUNT(DISTINCT IF(DATE_DIFF(act.d,fo.d0,DAY) BETWEEN 28 AND 34, act.user_pseudo_id, NULL))
        *100.0/COUNT(DISTINCT fo.user_pseudo_id),1) ret_w4_pct
FROM fo JOIN act USING(user_pseudo_id)
WHERE fo.d0 <= DATE_SUB(CURRENT_DATE(), INTERVAL 35 DAY)
GROUP BY cohort_week ORDER BY cohort_week;
```

---

## 5. MAP TÊN MÀN: Chromium class → tên thân thiện

GA4 chỉ ghi `firebase_screen_class` (tên class Android Activity / iOS ViewController);
`firebase_screen` (tên đẹp) **NULL toàn bộ** → bắt buộc map thủ công. Đây là bảng tra + sẵn 1 snippet
SQL `CASE` để dùng trực tiếp trong source.

### 5.1 Android (Activity)
| screen_class | Tên thân thiện | Loại |
|---|---|---|
| `ChromeTabbedActivity` | Trình duyệt chính (tabs + new tab) | Core browsing |
| `CustomTabActivity` | In-app browser (Custom Tab) | Core browsing |
| `TranslucentCustomTabActivity` | In-app browser (trong suốt) | Core browsing |
| `WebappActivity` / `SameTaskWebApkActivity` | Ứng dụng web (PWA) | Core browsing |
| `SearchActivity` | Tìm kiếm | Core browsing |
| `DownloadActivity` | Quản lý tải xuống | Feature |
| `HistoryActivity` | Lịch sử duyệt web | Feature |
| `BraveBookmarkActivity` / `BookmarkEditActivity` | Dấu trang / Sửa dấu trang | Feature |
| `BraveSettingsActivity` | Cài đặt | Feature |
| `ManageSpaceActivity` | Quản lý dung lượng/dữ liệu | Feature |
| `PictureInPictureActivity` | Trình phát Picture-in-Picture | Feature |
| `HerondWelcomeOnboardingActivity` | Onboarding chào mừng (browser first-run) | Onboarding |
| `HerondOnboardingSigninAndHistorySyncActivity` | Onboarding: đăng nhập & đồng bộ | Onboarding |
| `SigninAndHistorySyncActivity` | Đăng nhập & đồng bộ lịch sử | Auth |
| `HerondLoginActivity` | Đăng nhập Herond | Auth |
| `HerondAuthenticatorActivity` | Xác thực Herond (Authenticator) | Auth |
| `HerondPointActivity` | Herond Point | Herond Point |
| `NotificationIntentInterceptor$TrampolineActivity` | Mở từ thông báo (trung gian) | System |
| `LicenseActivity` | Giấy phép / thông tin | System |

### 5.2 iOS (ViewController)
| screen_class | Tên thân thiện | Loại |
|---|---|---|
| `BrowserViewController` | Trình duyệt chính (iOS) | Core browsing |
| `FavoritesViewController` | Trang yêu thích / new tab (iOS) | Core browsing |
| `FloatBottomSheetController` | Bảng trượt dưới (bottom sheet) | UI |
| `PopoverController` | Popover (menu nổi) | UI |
| `UIAlertController` | Hộp thoại cảnh báo (alert) | UI |
| `UIViewController` | Màn hệ thống (generic) | System |
| `AVFullScreenViewController` | Video toàn màn hình | Feature |
| `LinkPreviewViewController` | Xem trước liên kết | Feature |
| `WKImagePreviewViewController` / `PHPickerViewController` | Xem trước / chọn ảnh | Feature/System |
| `HistoryViewController` | Lịch sử (iOS) | Feature |
| `BookmarksViewController` | Dấu trang (iOS) | Feature |
| `SettingsViewController` / `SearchSettingsTableViewController` | Cài đặt / Cài đặt tìm kiếm | Feature |
| `WelcomeViewController` | Chào mừng (iOS onboarding) | Onboarding |
| `WalletWebViewController` | Ví (webview, iOS) | Wallet |
| `ChromeWebViewController` | Webview nội bộ | Core browsing |
| `TabTrayController` | Khay chuyển tab (iOS) | UI |
| `...LockedViewController` (WindowProtection) | Màn khoá bảo vệ (app lock) | Security |

### 5.3 Snippet SQL CASE (paste vào source để có cột `screen_friendly`)
```sql
CASE screen_class
  WHEN 'ChromeTabbedActivity' THEN 'Trình duyệt chính (tabs)'
  WHEN 'CustomTabActivity' THEN 'In-app browser'
  WHEN 'TranslucentCustomTabActivity' THEN 'In-app browser (trong suốt)'
  WHEN 'BrowserViewController' THEN 'Trình duyệt chính (iOS)'
  WHEN 'FavoritesViewController' THEN 'New tab / Yêu thích (iOS)'
  WHEN 'DownloadActivity' THEN 'Quản lý tải xuống'
  WHEN 'HistoryActivity' THEN 'Lịch sử duyệt web'
  WHEN 'BraveSettingsActivity' THEN 'Cài đặt'
  WHEN 'ManageSpaceActivity' THEN 'Quản lý dung lượng'
  WHEN 'HerondWelcomeOnboardingActivity' THEN 'Onboarding (browser first-run)'
  WHEN 'SigninAndHistorySyncActivity' THEN 'Đăng nhập & đồng bộ'
  WHEN 'HerondLoginActivity' THEN 'Đăng nhập Herond'
  WHEN 'HerondPointActivity' THEN 'Herond Point'
  WHEN 'WebappActivity' THEN 'Ứng dụng web (PWA)'
  WHEN 'FloatBottomSheetController' THEN 'Bottom sheet'
  WHEN 'WelcomeViewController' THEN 'Chào mừng (iOS)'
  WHEN 'WalletWebViewController' THEN 'Ví (iOS webview)'
  ELSE screen_class
END AS screen_friendly
```

---

## 6. LAST SCREEN / EXIT (where users drop)

### 6.1 Mobile — exit screen per session (GA4, 14d)
Màn `screen_view` cuối cùng trong mỗi `ga_session_id`:

| Exit screen (raw) | Tên thân thiện | Sessions |
|---|---|--:|
| ChromeTabbedActivity | Trình duyệt chính (tabs) | 374,262 |
| CustomTabActivity | In-app browser | 46,984 |
| BrowserViewController | Trình duyệt chính (iOS) | 17,947 |
| ManageSpaceActivity | Quản lý dung lượng | 8,795 |
| DownloadActivity | Quản lý tải xuống | 8,082 |
| HistoryActivity | Lịch sử | 3,645 |
| HerondWelcomeOnboardingActivity | Onboarding (browser) | 3,145 |
| HerondPointActivity | Herond Point | 204 |

⚠️ **Cách đọc đúng:** màn chính (`ChromeTabbedActivity` / `BrowserViewController`) đội sổ vì đó là
**bề mặt duyệt web bình thường** — exit ở đây = user lướt web xong thoát app, KHÔNG phải điểm kẹt.
Điểm drop-off đáng chú ý là các màn **feature** (download, manage-space, onboarding). Muốn phân tích
"kẹt" thì lọc bỏ 2 màn core, hoặc so exit-rate (exit/entries) theo từng màn.

```sql
WITH sv AS (
  SELECT (SELECT value.string_value FROM UNNEST(event_params) WHERE key='firebase_screen_class') screen_class,
    ROW_NUMBER() OVER (PARTITION BY user_pseudo_id,
        (SELECT value.int_value FROM UNNEST(event_params) WHERE key='ga_session_id')
      ORDER BY event_timestamp DESC) rn
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d',DATE_SUB(CURRENT_DATE(),INTERVAL 14 DAY))
                          AND FORMAT_DATE('%Y%m%d',CURRENT_DATE())
    AND event_name='screen_view')
SELECT screen_class exit_screen, COUNT(*) sessions FROM sv WHERE rn=1
GROUP BY 1 ORDER BY sessions DESC;
```

### 6.2 Desktop/Wallet — KHÔNG làm exit-per-session được
`session_id` (cột top-level) **rỗng 100%** trên screen events của custom telemetry → chỉ làm được
"màn cuối theo `user_id` đã đăng nhập" (mẫu nhỏ, top = onboarding welcome). Muốn làm đúng cần fix
instrumentation (xem §12).

---

## 7. FUNNEL ONBOARDING

Có **2 luồng tách biệt** — phải tách khi phân tích:

### 7.1 WALLET setup (custom telemetry `view_onboarding_*_screen`, mọi platform)
Số dưới là **distinct `user_id`**, mobile `android-bc`, 60 ngày. Đây là luồng tạo/khôi phục ví.

| # | Bước | Event | Users | Drop so với bước trước |
|--:|---|---|--:|--:|
| 1 | Xem Welcome | `view_onboarding_welcome_screen` | 1,343 ⚠️ | — |
| 2 | Bấm Login / Get started | `click_onboarding_welcome_login_button` | 652 | **−51%** |
| 3 | Xem Setup Wallet | `view_onboarding_setup_wallet_screen` | 565 | −13% |
| 4a | Chọn **Tạo ví mới** | `click_onboarding_setup_wallet_create_wallet_button` | 305 | (nhánh tạo) |
| 4b | Chọn **Import ví** | `click_onboarding_setup_wallet_import_wallet_button` | 139 | (nhánh import) |
| 5 | Xem Create Password | `view_onboarding_create_password_screen` | 349 | — |
| 6 | Xác nhận password | `click_onboarding_create_password_confirm_button` | 164 | −53% |
| 7 | Ví tạo thành công | `view_onboarding_wallet_created_success_screen` | 191 | — |
| 8 | Bấm Get Started (xong) | `click_onboarding_wallet_created_success_get_started_button` | 187 | −2% |

Nhánh import & backup (nhỏ): import seed view 139 / confirm 25 · import private-key view 41 / confirm 8 ·
recovery-code view 28 / restore 23.

**Drop-off chính: Welcome → Login (−51%)** và **Create Password → Confirm (−53%)**.
⚠️ **Caveat bắt buộc:** đây KHÔNG phải funnel tuần tự chặt chẽ — vì `user_id` thiếu khác nhau ở mỗi
bước nên distinct-user mỗi bước không khớp 1-1 (bằng chứng: bước 5 = 349 > bước 4a = 305). Coi là
**độ lớn tương đối**, không phải tỉ lệ chuyển đổi chính xác. Welcome (bước 1) còn bị **over-fire**
(374,400 events / chỉ 1,343 user ≈ 279 lần/user) nên 1,343 có thể lẫn returning user → đừng dùng làm
mẫu số tin cậy. Funnel chuẩn cần `user_id` trên mọi event (§12).

### 7.2 BROWSER first-run (custom telemetry `*_onboardingN`, **desktop only**)
`user_id = 0` (chưa đăng nhập lúc first-run) → đếm **events**, không phải users. Các bước là lựa chọn click.

| Step | Hành động | Event | Events |
|---|---|---|--:|
| 1 | Mở intro | `open_introduction_onboarding1` | 1,867 |
| 2 | "Để sau" (không đặt default) | `click_doitlater_onboarding2` | 1,005 |
| 2 | **Đặt làm browser mặc định** | `click_setdefaultbrowser_onboarding2` | 292 |
| 2 | Import (từ browser cũ) | `click_import_onboarding2` | 223 |
| 3 | Bỏ qua bước | `click_skipthisstep_onboarding3` | 1,183 |
| 3 | Bắt đầu dùng Herond | `click_startusingherond_onboarding2/3` | 200 |
| 4 | Đăng nhập | `click_signin_onboarding4` | 184 |
| 5 | Sửa Herond ID / bỏ qua | `click_editherondid_onboarding5` / `click_nextwithoutedit_onboarding5` | 28 / 51 |

**Insight:** chỉ **~22% đặt làm browser mặc định** (292 set vs 1,005 "do it later") và đa số bấm "skip
this step" (1,183). First-run browser desktop có completion các hành động "giá trị" rất thấp.
(Mobile browser onboarding tương ứng = `HerondWelcomeOnboardingActivity` trong GA4: 17,816 users →
`SigninAndHistorySyncActivity` 2,595 → `HerondLoginActivity` 1,861.)

### 7.3 SQL nguồn cho funnel wallet (mobile)
```sql
-- sources/herond_us/onboarding_wallet_funnel.sql  (Evidence source, location US)
WITH steps AS (
  SELECT event_name, COUNT(*) events, COUNT(DISTINCT user_id) users
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
    AND category='Onboarding' AND platform='android-bc'
    AND event_name IN (
      'view_onboarding_welcome_screen','click_onboarding_welcome_login_button',
      'view_onboarding_setup_wallet_screen','click_onboarding_setup_wallet_create_wallet_button',
      'view_onboarding_create_password_screen','click_onboarding_create_password_confirm_button',
      'view_onboarding_wallet_created_success_screen','click_onboarding_wallet_created_success_get_started_button')
  GROUP BY event_name)
SELECT * FROM steps;
-- (sắp xếp + đặt nhãn bước ở tầng page/markdown bằng CASE; xem §7.1 thứ tự.)
```

### 7.4 Evidence markup mẫu (BarChart funnel)
```markdown
```_wallet_funnel
SELECT step_order, step, users FROM herond_us.onboarding_wallet_funnel ORDER BY step_order
```
<BarChart data={_wallet_funnel} x=step y=users swapXY=true sort=false yAxisTitle="Users"/>
```
(Thêm cột `step_order`/`step` thân thiện ngay trong source bằng `CASE event_name ...`.)

---

## 8. CHURN — đến từ màn nào & mẫu số chung (GA4 Android)

> **Quan trọng:** "màn cuối của 1 session" (§6) KHÔNG phải churn — user vẫn quay lại session sau.
> Churn THẬT = user không quay lại nữa. Đo theo `user_pseudo_id` (device-id ổn định). Định nghĩa:
> **churned = không hoạt động ≥28 ngày**; cohort = user xuất hiện ≥28 ngày trước (đã có cơ hội quay lại).

### 8.1 Mẫu số chung lớn nhất: "1 ngày rồi biến mất" (90d window)
| Nhóm | Users | Ngày active TB | Chỉ 1 ngày | 2–3 ngày | ≥7 ngày |
|---|--:|--:|--:|--:|--:|
| **CHURNED** | 117,339 | 2.85 | **66.8%** | 19% | 8.6% |
| Retained | 40,757 | 30.9 | 0% | 13.3% | 76.6% |

→ Churn-rate blended ≈ **74%**. **2/3 người churn chỉ mở app đúng 1 ngày** rồi không quay lại.
Churn là vấn đề **Day-0/Day-1**, không phải vấn đề ở sâu trong sản phẩm.

### 8.2 Churn-rate theo MÀN CUỐI trước khi rời (baseline 74%)
**Màn "exit-intent" — churn vượt baseline:**
| Màn cuối | Users | Churn-rate |
|---|--:|--:|
| Đăng nhập (`HerondLoginActivity`) | 342 | **89.5%** ⚠️ |
| Cài đặt (`BraveSettingsActivity`) | 322 | **88.5%** |
| Quản lý dung lượng / clear-data (`ManageSpaceActivity`) | 3,128 | **88.1%** |
| Trình duyệt chính iOS (`BrowserViewController`) | 6,603 | 77.1% |

**Màn churn theo baseline (chỉ vì đông, KHÔNG phải thủ phạm):**
`ChromeTabbedActivity` 117,539 users / 73.5% · `HerondWelcomeOnboardingActivity` 7,436 / 74.4%.

→ Màn trình duyệt chính churn = đúng baseline → **không *gây* churn, chỉ là nơi ai cũng ở**.
Thủ phạm thật: **Login (89.5%), Settings, Clear-data** (dấu hiệu pre-uninstall).

### 8.3 Mẫu số chung thật: người churn KHÔNG chạm feature nào
% churned vs retained *từng chạm* mỗi màn (ever-reached):
| Feature | % churned chạm | % retained chạm | Retained gấp |
|---|--:|--:|--:|
| In-app browser / mở link (`CustomTabActivity`) | 9.2% | 36.7% | **4.0x** |
| Tải xuống (`DownloadActivity`) | 6.3% | 29.1% | **4.6x** |
| Cài đặt | 9.2% | 24.3% | 2.6x |
| Lịch sử | 7.6% | 24.0% | 3.2x |
| Đăng nhập + đồng bộ | 5.5% | 21.9% | 4.0x |
| Video PiP | 4.1% | 17.8% | 4.3x |
| Dấu trang | 1.2% | 6.0% | 5.0x |
| **Onboarding welcome** | **64%** | 24.8% | (ngược: churned kẹt ở đây) |

→ Người churn chỉ thấy **onboarding + tab chính, rồi thôi**, gần như không chạm tiện ích nào.
Người ở lại thì mở link / tải file / đăng nhập đồng bộ / bookmark sớm.

### 8.4 Funnel của người rời đi
```
first_open (100%)
 └─ Onboarding welcome ......... 64% chạm (nhiều người rớt ngay đây)
      └─ Trình duyệt chính ..... 81% chạm
           └─ [không chạm feature nào] → rời đi
                → 67% biến mất sau ĐÚNG 1 ngày, không quay lại
```

### 8.5 SQL (GA4, 90d window; CHURN = last_day ≤ today−28; HADCHANCE = first_day ≤ today−28)
```sql
-- 8.1 churn overview
WITH u AS (SELECT user_pseudo_id,
    MAX(PARSE_DATE('%Y%m%d',event_date)) last_day, MIN(PARSE_DATE('%Y%m%d',event_date)) first_day,
    COUNT(DISTINCT event_date) active_days
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d',DATE_SUB(CURRENT_DATE(),INTERVAL 90 DAY)) AND FORMAT_DATE('%Y%m%d',CURRENT_DATE())
  GROUP BY 1)
SELECT CASE WHEN last_day<=DATE_SUB(CURRENT_DATE(),INTERVAL 28 DAY) THEN 'CHURNED' ELSE 'retained' END status,
  COUNT(*) users, ROUND(AVG(active_days),2) avg_active_days,
  ROUND(COUNTIF(active_days=1)*100.0/COUNT(*),1) pct_only_1_day
FROM u WHERE first_day<=DATE_SUB(CURRENT_DATE(),INTERVAL 28 DAY) GROUP BY 1;

-- 8.2 churn-rate per last screen: ROW_NUMBER() last screen_view/user, join last_day, churn-rate per screen_class.
-- 8.3 ever-reached: DISTINCT (user, screen_class), join churned flag, % reached trên tổng churned vs tổng retained.
-- (full queries: scratchpad probe_churn.cjs / probe_q1.cjs)
```

---

## 9. PRODUCT HEALTH — vital signs (Android)

### 9.1 Uninstall (`app_remove`) — xô thủng đáy, gỡ gần như tức thì (120d cohort)
| Metric | Giá trị |
|---|--:|
| Installs | 191,060 |
| Uninstalls | 146,625 |
| **Uninstall rate** | **76.7%** |
| **Gỡ NGAY trong ngày** | 106,542 = **55.8% số install** |
| Gỡ trong 1 ngày | 122,944 (84% các vụ gỡ) |
| Gỡ trong 7 ngày | 135,600 (92% các vụ gỡ) |
| TB ngày tới khi gỡ | **2.6 ngày** |

→ 77% gỡ, **quá nửa gỡ ngay ngày cài**. Confirm "one-and-done" từ tín hiệu khác. *(Caveat: `app_remove`
do Play báo cáo, undercount; nhưng hướng quá rõ.)*
```sql
WITH fo AS (SELECT user_pseudo_id, MIN(PARSE_DATE('%Y%m%d',event_date)) d0 FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d',DATE_SUB(CURRENT_DATE(),INTERVAL 120 DAY)) AND FORMAT_DATE('%Y%m%d',CURRENT_DATE()) AND event_name='first_open' GROUP BY 1),
rm AS (SELECT user_pseudo_id, MIN(PARSE_DATE('%Y%m%d',event_date)) dr FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d',DATE_SUB(CURRENT_DATE(),INTERVAL 120 DAY)) AND FORMAT_DATE('%Y%m%d',CURRENT_DATE()) AND event_name='app_remove' GROUP BY 1)
SELECT COUNT(DISTINCT fo.user_pseudo_id) installs, COUNT(DISTINCT rm.user_pseudo_id) uninstalls,
  ROUND(COUNT(DISTINCT rm.user_pseudo_id)*100.0/COUNT(DISTINCT fo.user_pseudo_id),1) uninstall_rate_pct,
  COUNTIF(DATE_DIFF(rm.dr,fo.d0,DAY)=0) same_day, COUNTIF(DATE_DIFF(rm.dr,fo.d0,DAY) BETWEEN 0 AND 7) within_7d
FROM fo LEFT JOIN rm USING(user_pseudo_id);
```

### 9.2 Stickiness — engaged-when-active nhưng chưa thành thói quen (28d)
| Metric | Giá trị | Đọc |
|---|--:|---|
| MAU | 81,757 | — |
| DAU TB | 17,314 | — |
| **DAU/MAU** | **21.2%** | Thấp (browser tốt ~40%+); ~6.3 ngày dùng/tháng |
| Sessions / ngày active | 2.14 | OK |
| **Engagement / ngày active** | **33.7 phút** | Khi dùng thì dùng SÂU |

→ Engagement không phải vấn đề; **habit/giữ chân** mới là vấn đề.

### 9.3 Crash KHÔNG phải thủ phạm churn (confounder) — 90d
| Nhóm | Users | Churn-rate |
|---|--:|--:|
| Có crash (`app_exception`) | 2,673 | **27.2%** |
| Không crash | 147,381 | **74.9%** |

→ Ngược trực giác: crashed churn *ít* hơn. Lý do: **phải active nhiều mới gặp crash** → crash là *dấu
hiệu engagement*, không phải nguyên nhân rời. **Đừng đổ lỗi churn cho crash** (vẫn fix 2.6.6 vì chất lượng).

### 9.4 Chất lượng acquisition tỉ lệ NGHỊCH với volume (still-active 28d theo nước, 90d cohort)
| Nước | New users | Còn active |
|---|--:|--:|
| Indonesia | 27,764 | **8.6%** |
| India | 14,628 | **7.7%** |
| Pakistan | 4,530 | 13.1% |
| Vietnam | 2,719 | 9.7% |
| United States | 1,941 | **6.5%** (tệ nhất) |
| Philippines | 1,543 | **15.4%** (tốt nhất) |
| Egypt | 1,432 | 14.1% |

→ 2 thị trường lớn nhất (ID, IN ≈ 50% install) retain **kém nhất**; PH/EG/PK retain ~2x. US tệ nhất.
**Cân nhắc dồn UA vào nước retain cao, soi lại nguồn ID/IN.**

### 9.5 Push notification gần như bỏ không (14d)
`notification_receive` 711 user · `notification_dismiss` 609 · **`notification_open` chỉ 32** · foreground 36.
→ Kênh re-engagement mạnh nhất cho mobile mà **chưa dùng** — đòn bẩy chống churn D1/D3/D7 đang để trống.

---

## 10. ACTIVATION — đòn bẩy Day-0 (đã chứng minh bằng số)

### 10.1 Activate ngày 0 → retention tăng 28% → 45%
"Activated" = trong **ngày đầu**, user chạm ≥1 màn sticky (mở link / tải / lịch sử / đăng nhập+đồng bộ / bookmark).
Cohort first_open trong [today−35, today−9]; "return" = active lại ngày 1–14.
| Nhóm | Users | Return D1–14 |
|---|--:|--:|
| **Có activate ngày 0** | 6,202 | **44.7%** |
| Không (chỉ xem onboarding) | 26,309 | **28.4%** |

→ **+57% tương đối.** Nhưng **chỉ 19% user activate**; 81% chỉ xem onboarding rồi đi.

### 10.2 Hành động "đáng tiền" nhất (làm ngày 0 → quay lại)
| Hành động ngày 0 | Users | Return |
|---|--:|--:|
| Lưu **bookmark** | 292 | **54.5%** |
| **Tải file** | 1,506 | **54.4%** |
| Mở 1 link (in-app browser) | 2,418 | 45.9% |
| Đăng nhập + đồng bộ | 1,294 | 44.6% |
| Xem lịch sử | 1,948 | 39.8% |
| Chỉ xem onboarding | 30,660 | 31.1% |

→ Khoảnh khắc "aha": **bookmark / download / mở link / đăng nhập**. Onboarding nên đẩy user mới làm
ngay 1 trong số đó (import bookmark từ Chrome, đặt default, mở link demo, đăng nhập đồng bộ).
SQL: scratchpad `probe_po2.cjs` (CTE: fo cohort → day0 sticky-screen → return D1–14).

---

## 11. NEXT STEPS (gợi ý làm tiếp phía Claude Code)

1. **Tab "Acquisition & Retention"** trên dashboard: new-users/tháng (line), nguồn install + quốc gia
   (bar), W4 retention theo cohort tuần (line). Nguồn GA4 → tạo `sources/herond_apac/*.sql`.
2. **Tab "Product Health" (Android)**: uninstall same-day %, DAU/MAU, **activation rate** (§10),
   still-active theo nước (§9.4). Đây là bộ vital signs PO theo dõi hàng tuần.
3. **Funnel onboarding** (§7) + **funnel của người rời đi** (§8.4) — nhớ khử event over-fire & ghi caveat.
4. **Định nghĩa "activation event"** chính thức (1 trong: bookmark / download / open-link / signin)
   rồi đo retention theo nhóm activate/không — biến §10 thành metric theo dõi liên tục.
5. **Bật push re-engagement** (§9.5) + **instrument core privacy value** (§12 mục 5) để đo & truyền thông.

---

## 12. LỖI / KHOẢNG TRỐNG INSTRUMENTATION (báo dev — bổ sung cho HP_DATA_ISSUES.md)

1. **`firebase_screen` (tên màn) NULL toàn bộ** trên `screen_view` → chỉ có class name khó đọc.
   *Fix:* set `setCurrentScreen()` / `firebase_screen` với tên màn thân thiện cho mọi màn quan trọng.
2. **`view_onboarding_welcome_screen` over-fire** ~279 lần/user (374,400 events / 1,343 user) → bóp méo
   mọi thống kê "last screen" và funnel. *Fix:* chỉ bắn 1 lần khi màn welcome thực sự hiển thị, không
   bắn lại mỗi re-render/mở app.
3. **`load_new_tab_banner` over-fire** ~900 lần/user (31,759 events / 35 user, android-bc 30d) → nhiễu
   nặng category NewTab. *Fix:* bắn 1 lần khi banner thực sự hiển thị.
4. **`session_id` (cột top-level custom telemetry) rỗng 100%** trên screen events → không dựng được
   session/exit-per-session cho desktop & wallet. *Fix:* gắn `session_id` thật (per-session) vào mọi event.
5. **⚠️ Core privacy value KHÔNG được instrument.** Custom telemetry chỉ track ví/HP/onboarding/new-tab;
   **Shield/adblock (ads & trackers blocked), search, page-load, tab** gần như không có event → **không
   đo được giá trị lõi** (chặn được bao nhiêu quảng cáo/tracker) lẫn việc nó có giữ chân user không.
   *Fix:* thêm event `block_ad`/`block_tracker` (đếm/ngày), `search_performed`, `page_load`.
6. (Đã biết, nhắc lại) **`user_id` thiếu trên phần lớn event** → funnel/retention/earner đều chỉ là sàn.
   Desktop first-run còn `user_id=0`. *Fix:* gắn `user_id` (hoặc anon/device-id ổn định) lên mọi event.

→ Ưu tiên: (6) user_id mọi event → (4) session_id thật → (5) instrument privacy value → (2)(3) chống
over-fire → (1) tên màn.

---

*Tất cả con số sinh từ query live trên BigQuery (custom US + GA4 APAC), window 14–120 ngày tuỳ phần,
as-of 2026-06-30. Tham chiếu chéo: `metrics-report-2026-06-24.md` (báo cáo business tổng),
`HP_DATA_ISSUES.md` (lỗi instrumentation Herond Point), `USER_JOURNEY_SPEC.changelog.md` (delta so với bản trước).*
