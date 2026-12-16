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

## PHẦN BLOCKED — token cho app mobile (chờ quyết F-API-01; JWT web đã mở qua BFF)

**CheckPwd chỉ xác minh danh tính — nó KHÔNG cấp token.** dot-160 cập nhật:
JWT phía web ĐÃ mở từ 2026-12-13 — BFF Next.js giữ credential dịch vụ
svc-nextjs + gọi AuthCenter `GetAppToken` (AppId `His.NextJS`) ở phía máy chủ,
token không ra browser. App mobile không có máy chủ đi kèm: nhúng secret dịch
vụ vào client là không an toàn, route BFF đòi cookie phiên SSO mà app không
có, danh tính CheckPwd không có chữ ký để trình cho BFF. Phần còn chờ là
quyết **auth mobile/F-API-01** (plan §7-Q4): endpoint backend cấp token ngắn
hạn cho mobile sau đăng nhập đã xác minh.

Vì vậy:

- `VerifiedIdentity.token` hiện **luôn `null`** — ghi rõ trong code, không tự
  gán giá trị giả.
- Mọi gọi API cần JWT (menu, tổ chức, khoa/phòng, người dùng, vai trò/khoa,
  toàn bộ dữ liệu nghiệp vụ 9 mô-đun) đều **BLOCKED-MOBILE-TOKEN** — màn hình hiển thị
  banner chặn + cách mở khóa, không gọi lén, không mock.
- Nhận phiên SSO .NET về app cũng **BLOCKED-MOBILE-TOKEN** (cần `GetUserInfo` + JWT) —
  màn login chỉ có link mở cổng SSO trên trình duyệt, không giả vờ adopt session.
- App **KHÔNG** tự mint JWT, **KHÔNG** đoán credential, **KHÔNG** gọi trực tiếp
  DB, **KHÔNG** nhúng client secret.

## Mở khóa (khi user quyết)

1. Quyết auth mobile/F-API-01: endpoint backend cấp/refresh token ngắn hạn
   cho mobile sau đăng nhập đã xác minh (không nhúng secret svc-nextjs vào app,
   không mượn token BFF).
3. Vòng sau: `session.ts` lưu token thật vào SecureStore (`setMemoryToken` đã
   có sẵn interface RAM), `base-api.ts` gắn `Authorization: Bearer <token>`,
   probe lại 4 endpoint JWT → phải chuyển "Hoạt động", rồi mới mở từng mô-đun.

## Chưa verify (cần làm ở vòng sau khi cài dep)

- Login thật 1 lần từ app (đúng mật khẩu demo) → CheckPwd qua app phải trả
  10000 + SecureStore lưu được + tabs mở được.
- AppId mobile (mặc định `His.SSO`) có được chấp nhận cho luồng mobile không,
  hay cần AppId riêng đã đăng ký.

## Phương án token mobile (dot-181 điều tra — chờ user quyết F-API-01, chưa tự chọn)

Hiện trạng backend đã kiểm chứng trong code: `HIS.BaseAPI api/login` chỉ có
`CheckPwd` (AllowAnonymous, không cấp token), `BuildLoginStatusOpr`,
`GetUserInfo` (đều cần token sẵn). `GetAppToken` của AuthCenter là token
ứng dụng-dịch vụ (cần secret của app gọi) — đúng cơ chế BFF web đang dùng
phía máy chủ, không phù hợp nhúng vào client mobile.

Phương án an toàn để user quyết (xếp theo khuyến nghị kỹ thuật):

1. **Endpoint đổi đăng nhập lấy token ngắn hạn (khuyến nghị):** backend thêm
   `POST api/login/MobileToken` — nhận account + MD5 password như CheckPwd,
   xác minh xong cấp token ngắn hạn (15–30 phút) mang userId/organize/role
   + refresh token xoay vòng lưu SecureStore, thu hồi được phía máy chủ.
   App không giữ secret dịch vụ; token lộ chỉ ảnh hưởng 1 người dùng,
   hết hạn nhanh. Cần quyết: thời hạn, refresh, thu hồi, AppId mobile riêng.
2. **BFF mobile riêng phía máy chủ:** app gọi một BFF (như BFF web) giữ
   credential dịch vụ; BFF xác minh đăng nhập rồi proxy API theo allowlist.
   An toàn secret nhưng thêm hạ tầng vận hành + BFF phải tự quản phiên/
   phân quyền từng người dùng, không mượn cookie SSO.
3. **OAuth2/OIDC + PKCE qua SSO:** chuẩn nhất dài hạn nhưng SSO hiện tại
   không có authorization server OIDC — dự án riêng, không phải vòng nhỏ.

Không chấp nhận: nhúng secret svc-nextjs vào app, tự mint JWT ở client,
gửi userId trần cho BFF (mạo danh), mượn token BFF web.
