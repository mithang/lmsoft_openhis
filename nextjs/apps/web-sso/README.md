# web-sso — Portal SSO Next.js (P2, PHẠM VI HẠN CHẾ)

Portal Next.js cho website .NET `HIS.SSO` (port .NET **5208 — đang chạy production**)
+ `HIS.BaseAPI` (port 7001). Portal Next.js chạy ở **http://127.0.0.1:3520**
(cổng staging riêng — **KHÔNG dùng 5208**, không động SSO .NET prod).

Route inventory đầy đủ (49 action .NET + 26 endpoint BaseAPI đối chiếu từng route): xem
[`ROUTE-INVENTORY.md`](./ROUTE-INVENTORY.md).

## Chạy

```bash
cp .env.local.example .env.local   # đã có sẵn .env.local (gitignored)
pnpm --filter @his-next/web-sso dev    # http://127.0.0.1:3520
pnpm --filter @his-next/web-sso build  # build 1 app 1 lúc (VM yếu)
pnpm --filter @his-next/web-sso start  # http://127.0.0.1:3520
```

Yêu cầu backend .NET đang chạy: BaseAPI `http://127.0.0.1:7001`, SSO .NET `http://127.0.0.1:5208`.
SSO .NET 5208 là cổng lõi — **không bao giờ kill/shed/restart nó**; mọi probe so sánh
đều qua HTTP.

## Làm được thật (DONE)

| BFF / Trang | Backend .NET | Kết quả live |
|---|---|---|
| `POST /api/auth/login` | `POST {BASE_API_URL}/api/login/CheckPwd` (`AppId=His.SSO`, password MD5 ở server) | Session BFF httpOnly sliding 30 phút; sai mật khẩu trả đúng 40004 “Mật khẩu không đúng, vui lòng nhập lại” |
| `GET /api/drug-usage`, `/api/drug-formulations` | `GetMediUsageList`, `GetDrugFormulationUsageList` (AllowAnonymous) | Cách dùng thuốc thật ở cổng ứng dụng (dữ liệu tham chiếu — SSO không có luồng nghiệp vụ nào dùng tới, ghi rõ nhãn) |
| `GET /api/connection-status` | Probe live `OrgList`, `GetsysDepartList`, `GetSysUserPage`, `GetMenuList`, `GetRegAppList` | Trả trạng thái thật từng endpoint (hiện đều 401) |
| `GET /api/apps`, `/api/menu` | `GetRegAppList`, `GetMenuList` | Đã login → 503 BLOCKED-JWT với lý do thật; chưa login → 401 |
| `GET /api/clients-data` | `GetClientsDataJson` / `GetAsyncClientsDataJson` | Đã login → 503 BLOCKED-NO-API với lý do thật; chưa login → 401 |
| `/` cổng ứng dụng | — | Launcher 11 portal (cấu hình appsettings + probe sống HTTP từng cổng) + số liệu thật + bảng trạng thái kết nối |
| `/dashboard` | — | Redirect về `/`, đúng hành vi `Home/DashBoard` .NET |
| `/privacy` | — | Trang tĩnh “Cổng công việc” (đúng bản chất view `Home/Privacy` .NET) |
| `/login`, shell điều hướng, trang lỗi 404/500 | — | Đủ trạng thái loading/empty/error/success, không nút giả |

## Chưa làm được — trạng thái thật, không mock (SHELL / BLOCKED)

- `/quan-tri/menu`, `/quan-tri/ung-dung`, `/sso-index`, `/quan-tri/nguoi-dung`
  (phần probe): **BLOCKED-JWT** — menu theo vai trò, ứng dụng đã đăng ký, thông tin
  người dùng cần JWT BaseAPI / token AuthCenter (8015/8016 đang chạy .NET 8).
- `/workspace`, `/quan-tri/vai-tro`, `/quan-tri/nguoi-dung` (grid),
  `/quan-tri/nguoi-dung/chon`, `/quan-tri/nguoi-dung/vai-tro`,
  `/quan-tri/thong-bao`, `/quan-tri/menu` (cây/lưu/xóa/đồng bộ menu):
  **BLOCKED-NO-API** — dữ liệu ở DB qua domain service của SSO Web .NET 5208,
  không có endpoint API cho BFF.
- `Login/GetAuthCode` (captcha): **HARD-BAN** — captcha đang TẮT
  (`Is_CheckChkCode=false`), bản .NET trả 404 khi tắt.
- Nhận phiên SSO .NET về portal Next.js (`Login/UALogin` + `GetUserInfo`):
  **BLOCKED-JWT** — trong code SSO không có action `UALogin` nào; SSO chỉ cấp địa
  chỉ UALogin cho portal đích. Route nhận phiên đã xóa ở Phase 0 thay vì chạy giả.

Mở khóa cần: (1) user quyết credential app nội bộ + chạy lại AuthCenter → mở
BLOCKED-JWT (kèm `BuildLoginStatusOpr` để có vai trò — `GetMenuList` còn yêu cầu
`RoleIdList` không rỗng); (2) thêm endpoint cho dữ liệu domain SSO Web (bàn làm
việc, vai trò, người dùng, thông báo, menu, dữ liệu client) hoặc giữ các trang đó
ở bản .NET → mở BLOCKED-NO-API. BFF **không tự mint JWT, không đoán credential,
không ghi/đọc trực tiếp DB, không động SSO .NET 5208**.

## Đăng nhập

Nhập tài khoản demo của hệ .NET vào form ở `/login`. Credential **không** ghi
trong repo — xem README vận hành của hệ .NET. Nhận phiên SSO về portal cần JWT
nên blocked — trang login chỉ link sang SSO .NET và ghi rõ.

## Thiết kế (§10.1 — tự approve, vai senior)

Pattern cổng SSO SaaS chuẩn (Okta/Azure AD/Keycloak: đăng nhập 1 lần → launcher
ứng dụng → mở app bằng token, hết phiên → quay về login) + Epic/Cerner cockpit
3-pane; alert chặn cố định, không toast dismiss được; bảng rỗng ghi rõ *vì sao*
rỗng (endpoint nào chặn, mở khóa bằng gì). Responsive (sidebar thu gọn ở mobile),
a11y cơ bản (label, `role=alert/status`, tương phản token, target 44px).

## Verify

```bash
pnpm --filter @his-next/web-sso lint
pnpm --filter @his-next/web-sso typecheck
pnpm --filter @his-next/web-sso test        # vitest (unit: lib/blocked)
pnpm --filter @his-next/web-sso build
# E2E (cần server start ở 3520 + env SSO_E2E_PASSWORD lúc chạy, không ghi vào file):
SSO_E2E_PASSWORD='...' pnpm --filter @his-next/web-sso test:e2e
```

E2E chạy trên Firefox đã cache sẵn (`~/.cache/ms-playwright/firefox-1555`,
khớp `@playwright/test` 1.55.0 — không tải thêm browser).
**KHÔNG test sai mật khẩu trong suite này** — đã có 2 lần sai mật khẩu tích lũy ở
P1, lần sai thứ 3 = ngưỡng khóa tài khoản demo 000000 (bài học 2026-11-07).
