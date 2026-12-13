# Auth Mobile

## Luồng hiện tại (làm được)

```
Form login (Username / Password)
  → Zod validate (bắt buộc nhập)
  → MD5(password) ở client (src/lib/md5.ts — expo-crypto không có MD5)
  → POST api/login/CheckPwd { AppId, Timestamp, Data: LoginBO } (AllowAnonymous)
  → 10000: lưu danh tính đã xác minh vào expo-secure-store
  → 40004: hiển thị đúng thông điệp .NET "Mật khẩu không đúng, vui lòng nhập lại"
  → Logout: xóa sạch key SecureStore + token RAM
```

- **Lưu trữ:** `expo-secure-store` — key `his-next.session.v1`, JSON
  `{ userId, account, topOrganizeId, appId, verifiedAt, token: null }`.
  **KHÔNG AsyncStorage, KHÔNG lưu mật khẩu (kể cả MD5).**
- **AppId mặc định `His.SSO`** — đã verify live ở P2 (CheckPwd AppId=His.SSO
  trả 10000). AppId riêng cho mobile **chưa verify** — cần 1 lần login thật
  sau khi cài dep + chạy app (xem § "Chưa verify" dưới).
- **1 lần login thật tối đa** khi verify (lệnh cấm: đã tích lũy 2 lần sai mật
  khẩu ở P1 — lần thứ 3 khóa tài khoản demo 000000). **Không test sai mật khẩu.**

## PHẦN BLOCKED — token AuthCenter / JWT (chờ quyết của user)

**CheckPwd chỉ xác minh danh tính — nó KHÔNG cấp token.** Token `OHIS:<guid>`
của hệ .NET do SSO/AuthCenter cấp qua luồng token (`GetTokenFromApi` /
`GetAppToken`, AuthCenter port 8015/8016 — đang SHED) và cần app đã đăng ký +
key. Đây chính là quyết định **"internal-client credential source"** chờ user
từ 2026-10-27 + quyết **auth mobile/F-API-01** (plan §7-Q4).

Vì vậy:

- `VerifiedIdentity.token` hiện **luôn `null`** — ghi rõ trong code, không tự
  gán giá trị giả.
- Mọi gọi API cần JWT (menu, tổ chức, khoa/phòng, người dùng, vai trò/khoa,
  toàn bộ dữ liệu nghiệp vụ 9 mô-đun) đều **BLOCKED-JWT** — màn hình hiển thị
  banner chặn + cách mở khóa, không gọi lén, không mock.
- Nhận phiên SSO .NET về app cũng **BLOCKED-JWT** (cần `GetUserInfo` + JWT) —
  màn login chỉ có link mở cổng SSO trên trình duyệt, không giả vờ adopt session.
- App **KHÔNG** tự mint JWT, **KHÔNG** đoán credential, **KHÔNG** gọi trực tiếp
  DB, **KHÔNG** nhúng client secret.

## Mở khóa (khi user quyết)

1. User quyết credential app nội bộ + chạy lại AuthCenter 8015/8016.
2. Quyết auth mobile/F-API-01: endpoint cấp/refresh token cho mobile
   (`GetTokenFromApi` hiện thiếu Password — xem plan §6-R2).
3. Vòng sau: `session.ts` lưu token thật vào SecureStore (`setMemoryToken` đã
   có sẵn interface RAM), `base-api.ts` gắn `Authorization: Bearer <token>`,
   probe lại 4 endpoint JWT → phải chuyển "Hoạt động", rồi mới mở từng mô-đun.

## Chưa verify (cần làm ở vòng sau khi cài dep)

- Login thật 1 lần từ app (đúng mật khẩu demo) → CheckPwd qua app phải trả
  10000 + SecureStore lưu được + tabs mở được.
- AppId mobile (mặc định `His.SSO`) có được chấp nhận cho luồng mobile không,
  hay cần AppId riêng đã đăng ký.
