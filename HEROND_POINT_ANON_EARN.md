# Herond Point — Thiết kế "Earn ẩn danh, dùng point sau khi login" + chống cheat sửa file local

> Tài liệu thiết kế cho team dev. Mục tiêu: cho phép user **kiếm điểm khi CHƯA login**, và **chỉ dùng/đổi
> điểm sau khi login**, đồng thời đảm bảo **chỉnh sửa file local KHÔNG cheat được điểm**.
> Phạm vi: KHÔNG bàn chống bot/automation (đã loại). Tập trung vào (a) kiến trúc earn ẩn danh, (b) vì sao
> sửa file local bị vô hiệu, (c) bề mặt tấn công còn lại do mở earn ẩn danh.
> As-of 2026-06-30. Liên quan: `HP_DATA_ISSUES.md`, `HEROND_POINT_METRICS.md`.

---

## 0. TL;DR

1. **Không thể** làm file local bất khả xâm phạm trên máy user. Đừng cố "chặn sửa file".
2. **Làm cho sửa file vô nghĩa** bằng kiến trúc **server-authoritative**: client chỉ gửi *earn-event*,
   **server** validate và là nguồn sự thật duy nhất của số dư điểm. Sửa file local chỉ đổi *số hiển thị*.
3. **Earn ẩn danh** = server cấp 1 **anon_account** (server-issued token), điểm cộng vào ledger server-side
   của anon_account; **login → merge** anon_account vào account thật; **redeem chỉ mở sau login**.
4. Herond **đã** lưu point balance ở backend DB (đúng nền tảng). Cần bổ sung: (i) anon-id server-cấp,
   (ii) server validate earn-event + rate-limit, (iii) cap điểm pending của anon.
5. Sau khi server-authoritative, vector cheat còn lại **không phải sửa file** mà là **bịa earn-event** và
   **multi-account farm** → chống bằng rule phía server, không phải bảo vệ client.

---

## 1. Vấn đề & nguyên tắc

### 1.1 Yêu cầu
- User chưa login vẫn earn được điểm (giảm ma sát onboarding, tăng activation — xem `USER_JOURNEY_SPEC.md` §10).
- Điểm chỉ **dùng/đổi (redeem)** được sau khi login.
- Sửa file/local storage để tự cộng điểm phải **không có tác dụng**.

### 1.2 Nguyên tắc bất biến (đọc kỹ)
> **Mọi thứ client lưu hoặc tính đều có thể bị user đọc & sửa.** Mã hoá file, ký số, obfuscate chỉ *nâng
> chi phí tấn công*, không phải phòng tuyến. Tuyệt đối không đặt "sự thật" về điểm ở client.

Hệ quả thiết kế:
- **Balance = hàm của ledger phía server**, không lưu authoritative ở client.
- **Client gửi tín hiệu hành động (event), KHÔNG gửi số điểm.** Giá trị điểm/mỗi event do **server** tra cấu hình.
- **Anon-id phải do server cấp** (không phải UUID client tự sinh).
- **Server bỏ qua client timestamp** khi tính rate-limit/credit (dùng server time).

### 1.3 Anti-pattern (tránh tuyệt đối)
- ❌ Lưu balance trong `localStorage`/`IndexedDB`/file JSON rồi tin nó.
- ❌ Cho client gửi `delta`/`points` lên ("cộng cho tôi 100 điểm").
- ❌ Dùng id client tự sinh làm đích cộng điểm.
- ❌ Tin `status=success` hoặc timestamp do client gửi.

---

## 2. Kiến trúc tổng thể

```
                         (chưa login)                         (đã login)
  ┌────────────┐   register   ┌─────────────────┐   merge    ┌──────────────┐
  │  Client    │ ───────────► │  anon_account   │ ─────────► │ real account │
  │ (browser)  │              │  (server DB)    │            │  (user_id)   │
  └────┬───────┘              └────────┬────────┘            └──────┬───────┘
       │  POST /hp/earn (event + token)│                           │
       │  ────────────────────────────►  validate + ledger.insert  │
       │  ◄──── balance (server-computed, cache-only)               │
       │                                                            │
       │  redeem/spend  ──────────────────────────────────────────►│  (chỉ sau login)
```

- **anon_account**: bản ghi server-side, có token server cấp. Tích điểm vào đây khi chưa login.
- **points_ledger**: sổ cái append-only; balance = `SUM(delta)`. Là nguồn sự thật.
- **earn_event**: log mỗi hành động + kết quả validate.
- **merge**: khi login, dồn ledger anon → user (1 lần, có Sybil-check + cap).
- **redeem**: chỉ chấp nhận khi có auth user thật.

---

## 3. Data model (đề xuất)

```sql
-- Tài khoản ẩn danh do SERVER cấp (không phải id client tự sinh)
CREATE TABLE hp_anon_account (
  anon_account_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash        TEXT NOT NULL,           -- hash của token đã cấp (không lưu token thô)
  device_fp         TEXT,                    -- fingerprint (best-effort, chống Sybil mềm)
  status            TEXT NOT NULL DEFAULT 'active', -- active | merged | blocked
  merged_into_user  BIGINT,                  -- user_id sau khi merge
  pending_points    INT  NOT NULL DEFAULT 0, -- cache nhanh = SUM(ledger) của anon (optional)
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  merged_at         TIMESTAMPTZ
);

-- Sổ cái điểm: append-only, balance = SUM(delta) theo owner
CREATE TABLE hp_points_ledger (
  id            BIGSERIAL PRIMARY KEY,
  owner_type    TEXT NOT NULL,               -- 'anon' | 'user'
  owner_id      TEXT NOT NULL,               -- anon_account_id hoặc user_id
  delta         INT  NOT NULL,               -- + earn, - redeem
  reason        TEXT NOT NULL,               -- event_type hoặc 'redeem:<sku>' / 'merge'
  earn_event_id BIGINT,                      -- trỏ về earn_event (nếu là earn)
  status        TEXT NOT NULL DEFAULT 'confirmed', -- pending | confirmed | reversed
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON hp_points_ledger (owner_type, owner_id);

-- Log earn-event + kết quả validate (audit + chống replay)
CREATE TABLE hp_earn_event (
  id               BIGSERIAL PRIMARY KEY,
  owner_type       TEXT NOT NULL,
  owner_id         TEXT NOT NULL,
  event_type       TEXT NOT NULL,            -- daily_checkin | browse_cycle | quest_claim | ...
  idempotency_key  TEXT NOT NULL,            -- chống double-count / replay
  server_verified  BOOLEAN NOT NULL DEFAULT false, -- có dấu vết server xác thực không
  accepted         BOOLEAN NOT NULL,
  reject_reason    TEXT,
  client_context   JSONB,                    -- chỉ để audit, KHÔNG dùng để tính điểm
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_type, owner_id, idempotency_key)
);

-- Cấu hình điểm + hạn mức theo loại event (SERVER-side, client không thấy giá trị)
CREATE TABLE hp_earn_rule (
  event_type     TEXT PRIMARY KEY,
  points         INT  NOT NULL,              -- server tra ở đây, KHÔNG nhận từ client
  daily_cap      INT,                        -- tối đa lần/ngày/owner
  min_interval_s INT,                        -- khoảng cách tối thiểu giữa 2 lần (server time)
  requires_server_verify BOOLEAN NOT NULL DEFAULT false
);
```

Balance đọc bằng:
```sql
SELECT COALESCE(SUM(delta),0) FROM hp_points_ledger
WHERE owner_type=$1 AND owner_id=$2 AND status IN ('confirmed','pending');
```

---

## 4. API contract

### 4.1 Đăng ký anon (first run, chưa login)
```
POST /hp/anon/register
Body: { device_fp?: string }
Resp: { anon_account_id, anon_token }   // token server-signed (JWT HS256/opaque DB session)
```
- Token **bound** với `anon_account_id`. Client lưu token cục bộ.
- Sửa/mất token cục bộ ⇒ chỉ ảnh hưởng *chính anon_account đó*, không forge được account khác.

### 4.2 Earn (gửi event, KHÔNG gửi điểm)
```
POST /hp/earn
Auth: Bearer <anon_token | user_token>
Body: { event_type, idempotency_key, context? }
Resp: { accepted: bool, balance, reject_reason? }
```
Server xử lý:
1. Auth token → resolve `owner_type/owner_id` (anon hoặc user).
2. Tra `hp_earn_rule[event_type]`. Nếu không có rule ⇒ reject.
3. **Idempotency**: nếu `(owner, idempotency_key)` đã tồn tại ⇒ trả balance cũ, không cộng lại.
4. **Rate-limit/plausibility** (server time): vượt `daily_cap` hoặc nhỏ hơn `min_interval_s` ⇒ reject.
5. Nếu `requires_server_verify` ⇒ kiểm tra dấu vết server (xem §5.3); thiếu ⇒ reject.
6. Cộng ledger: `delta = rule.points` (server quyết), `status = pending` nếu owner=anon, `confirmed` nếu user.
7. Trả `balance` (server-computed).

> **Quan trọng:** giá trị điểm lấy từ `hp_earn_rule`, không bao giờ từ body client.

### 4.3 Merge khi login
```
POST /hp/merge
Auth: Bearer <user_token>            // bắt buộc đã login
Body: { anon_token }
Resp: { merged_points, balance }
```
Server:
1. Verify cả `user_token` và `anon_token`.
2. Check `anon_account.status='active'` (chưa merge, chưa block).
3. **Sybil/cap check** (§6): áp `pending_cap`, giới hạn số anon merge / account / thời gian.
4. Chuyển ledger: `UPDATE owner→user` hoặc insert dòng `merge` tổng hợp; set anon rows `confirmed`.
5. `anon_account.status='merged'`, `merged_into_user=user_id`; **invalidate anon_token**.
6. Idempotent (gọi lại không cộng đôi).

### 4.4 Redeem (chỉ sau login)
```
POST /hp/redeem
Auth: Bearer <user_token>            // anon KHÔNG được redeem
Body: { sku, idempotency_key }
Resp: { ok, balance }
```
- Kiểm tra balance đủ → insert ledger `delta = -cost`.
- Đây là chỗ thực thi luật "earn ẩn danh, dùng sau login".

---

## 5. Chống cheat (server-side)

### 5.1 Vì sao sửa file local bị vô hiệu
| Hành vi tấn công | Kết quả |
|---|---|
| Sửa balance trong localStorage/IndexedDB/file | Chỉ đổi **số hiển thị**; lần sync/login server ghi đè bằng `SUM(ledger)` → **0 tác dụng** |
| Sửa/đổi anon_token cục bộ | Cùng lắm trỏ về **chính anon_account của mình** (token bound + server-signed). Không forge được account/điểm khác |
| Gửi body earn kèm `points: 1000000` | Server **bỏ qua**, chỉ lấy điểm từ `hp_earn_rule` |
| Sửa client timestamp để lách interval | Server dùng **server time**, bỏ qua client time |

→ Điều kiện đủ để các dòng trên đúng: **balance không authoritative ở client** + **điểm do server tra** +
**anon-id server-cấp** + **server time**. Đủ 4 cái này thì cheat-bằng-sửa-file chết.

### 5.2 Rate-limit & plausibility (bắt buộc)
- Mỗi `event_type` có `daily_cap` + `min_interval_s` (ví dụ `daily_checkin`: cap 1/ngày; `browse_cycle`:
  cap N/ngày, interval ≥ vài chục giây).
- Đếm theo **server time**, theo owner. Vượt ⇒ reject (vẫn log để audit).
- Chuỗi bất hợp lý (cycle xong trong 0.1s, 100 event trong 1s) ⇒ reject.

### 5.3 Server-verifiable action (ưu tiên cho event giá trị cao)
Hành động nào có thể để **dấu vết phía server** thì xác thực từ dấu vết đó, đừng tin client:
- **Quest qua OAuth** (twitter/telegram/discord): xác nhận bằng **callback OAuth server nhận được**, không
  phải client báo "đã làm". (Hiện Herond đã có `complete_quest` qua oauth_provider — nối vào đây.)
- **Ad-reward** (nếu có): dùng **server-side verification (SSV)** của ad-network, không tin client.
- **Browse cycle**: nếu có thể, gắn 1 tín hiệu server (vd ping định kỳ có chữ ký phiên) để xác nhận phiên thật.

### 5.4 Idempotency & replay
- Mỗi earn có `idempotency_key` (uuid/phiên). `UNIQUE(owner, idempotency_key)` ⇒ gửi lại không cộng đôi.
- Chống replay gói tin: token có hạn (TTL), xoay token định kỳ.

---

## 6. Bề mặt tấn công CÒN LẠI (do mở earn ẩn danh)

Sau khi server-authoritative, cheat **không còn là sửa file** mà chuyển sang:

| Vector | Bản chất | Giảm thiểu |
|---|---|---|
| **Bịa earn-event** | Client gọi `/hp/earn` nhiều lần dù không làm thật | Rate-limit + plausibility + server-verify (§5.2–5.3) |
| **Multi-account farm** | Tạo nhiều anon_account thủ công, gom điểm rồi merge | **Cap pending_points/anon**; chỉ credit thật **sau** login; device_fp; giới hạn merge/account/ngày; chống Sybil ở §4.3 |
| **Replay request** | Gửi lại gói earn đã ký | Idempotency_key + token TTL (§5.4) |

> Multi-account nằm giữa "sửa file" (đã chặn) và "bot" (bạn loại trừ). Vì earn ẩn danh **làm rẻ** việc tạo
> account, nên **cap điểm pending** và **đẩy điểm thật về sau bước login** là biện pháp quan trọng nhất:
> điểm anon chỉ "tiềm năng", chỉ thành điểm dùng được khi qua được cổng login + Sybil-check.

Tuỳ khẩu vị rủi ro, có thể chọn 1 trong 2 chính sách credit:
- **Pending-then-confirm (an toàn hơn):** điểm anon ở trạng thái `pending`, chỉ `confirmed` sau merge + check.
- **Confirm-on-earn (mượt hơn):** cộng luôn nhưng vẫn cap pending; rủi ro farm cao hơn.
Khuyến nghị **pending-then-confirm** cho giai đoạn đầu.

---

## 7. Đối chiếu hiện trạng Herond & việc cần làm

**Đã đúng nền tảng:**
- Point balance đã ở **backend DB** (không ở event/client) — theo `HP_DATA_ISSUES.md`: *"Reward points balances
  are intentionally tracked in the product backend DB, not in events, by design."* ⇒ điều kiện "server-authoritative" đã có.

**Khoảng trống cần lấp:**
1. **Anon-id server-cấp** — hiện `hp_session_id` là **hằng số** và nhiều event thiếu `user_id`
   (`HP_DATA_ISSUES.md` §1, §3). Cần thêm `hp_anon_account` + endpoint `register`.
2. **Server validate earn-event** — hiện `status=success` do client khẳng định; cần chuyển sang server tra
   `hp_earn_rule` + rate-limit (§5).
3. **Cap pending của anon** + **merge-on-login** (§4.3, §6).
4. **Nối quest-OAuth vào server-verify** (§5.3) — tận dụng `complete_quest` đã có.

**Việc KHÔNG cần làm:** mã hoá/khoá file client để chống sửa (lãng phí, không phải phòng tuyến).

---

## 8. Quyết định cần team chốt (open questions)

1. Chính sách credit: **pending-then-confirm** (khuyến nghị) hay confirm-on-earn?
2. `pending_cap` cho 1 anon_account = bao nhiêu điểm? (đề xuất: bằng ~1–2 ngày earn tối đa).
3. Giới hạn merge: tối đa bao nhiêu anon merge vào 1 account / khoảng thời gian?
4. `device_fp` lấy từ đâu (chấp nhận best-effort, không phải định danh cứng)?
5. Những `event_type` nào **bắt buộc** server-verify (quest/ad), cái nào chỉ rate-limit (check-in/browse)?
6. TTL của anon_token + cơ chế xoay token.

---

## 9. Checklist triển khai (gợi ý thứ tự)

- [ ] Bảng `hp_anon_account`, `hp_points_ledger`, `hp_earn_event`, `hp_earn_rule`.
- [ ] `POST /hp/anon/register` (token server-signed, bound anon_account).
- [ ] `POST /hp/earn` (tra rule, idempotency, rate-limit, server time, ledger pending/confirmed).
- [ ] `POST /hp/merge` (Sybil-check, cap, one-time, invalidate anon_token).
- [ ] `POST /hp/redeem` (chỉ user auth).
- [ ] Rule + cap cho từng event_type (`hp_earn_rule`).
- [ ] Nối quest-OAuth/ad vào server-verify.
- [ ] Client: bỏ mọi balance authoritative ở local; chỉ cache hiển thị; gửi event không gửi điểm.

---

*Tài liệu thiết kế, as-of 2026-06-30. Không chứa số liệu live. Liên quan: `HP_DATA_ISSUES.md` (lỗi
instrumentation HP), `HEROND_POINT_METRICS.md` (định nghĩa metric), `USER_JOURNEY_SPEC.md` §10 (activation).*
