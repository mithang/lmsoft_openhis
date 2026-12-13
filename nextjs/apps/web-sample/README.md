# web-sample — App Next.js MẪU (Phase 0)

App mẫu chứng minh kiến trúc. **KHÔNG phải portal thật** — portal thật đầu tiên
(MRQC) làm ở P1.

## Chạy

```bash
cp .env.local.example .env.local
pnpm --filter @his-next/web-sample dev   # http://127.0.0.1:3000
```

Yêu cầu backend .NET đang chạy: SSO `http://127.0.0.1:5208`,
BaseAPI `http://127.0.0.1:7001`.

## Nó gọi endpoint nào (đều là API .NET THẬT, đã verify live 2026-12-11)

| BFF (Next.js Route Handler) | Backend .NET | Kết quả live |
|---|---|---|
| `POST /api/auth/login` | `POST {BASE_API_URL}/api/login/CheckPwd` (password MD5 ở server) | Session BFF httpOnly, sliding 30 phút |
| `GET /api/drug-usage?q&page&rows&yplx` | `POST /api/system/GetMediUsageList` | 43 cách dùng thuốc thật; BFF lọc + phân trang (`pagedByBff: true` — API gốc không có phân trang) |
| `GET /api/drug-formulations` | `POST /api/system/GetDrugFormulationUsageList` | Dạng bào chế ↔ cách dùng thật |
| `GET /api/orgs`, `/api/departments`, `/api/users`, `/api/menu` | `POST /api/organize/OrgList`, `GetsysDepartList`, `POST /api/sysuser/GetSysUserPage`, `POST /api/system/GetMenuList` | **401 passthrough** — cần JWT (xem blocker dưới) |

Trang `/` (dashboard) hiển thị cách dùng thuốc thật (tìm kiếm + phân trang) và
bảng **trạng thái tích hợp API** probe trực tiếp từng endpoint khi tải trang.

## Đăng nhập

Nhập tài khoản demo của hệ .NET vào form ở `/login`. Credential **không** ghi
trong repo — xem README vận hành của hệ .NET. Sai mật khẩu trả về đúng thông
điệp .NET (“Mật khẩu không đúng, vui lòng nhập lại”, code 40004).

## ⚠️ BLOCKER — JWT BaseAPI (không phải lỗi code, không tự chữa bằng cách bịa endpoint)

BaseAPI có **global `AuthorizeFilter`** (`Program.cs`): mọi controller mặc định
yêu cầu JWT Bearer, trừ `[AllowAnonymous]` (CheckPwd, GetMediUsageList,
GetDrugFormulationUsageList). JWT do **AuthCenter** cấp (`GetAppToken`, port
8015/8016 — đang tạm dừng theo RAM SHED) và cần app đã đăng ký + key. Vì vậy:

- `BuildLoginStatusOpr` (lấy OperatorModel đầy đủ: vai trò/khoa), `GetUserInfo`,
  `OrgList`, `GetsysDepartList`, `GetSysUserPage`, `GetMenuList` đều **401
  “Xác thực token thất bại”** khi gọi không có JWT — đã probe trực tiếp.
- Session BFF Phase 0 chỉ chứa danh tính đã verify từ CheckPwd
  (Id/Account/TopOrganizeId), **không bịa** vai trò/khoa.
- Nhận phiên SSO đã đăng nhập về app mẫu (`GetUserInfo` với token SSO) cũng
  cần JWT nên **blocked theo** — trang login chỉ link sang SSO .NET và ghi rõ.
- Mở khóa cần: AuthCenter chạy lại + credential app nội bộ — chính là quyết
  định **“internal-client credential source”** của user đang chờ từ 2026-10-27
  (AppSecret trong `appsettings.json` đang để trống, secret thật chỉ qua
  env/launcher). BFF **không tự mint JWT** (cần AppSecret), không đoán credential.

## Bảo vệ route

- `src/middleware.ts`: chặn mọi route (trừ `/login`, `/api/auth/*`) khi thiếu
  cookie session. API không cookie → 401 JSON; page không cookie → **rewrite**
  sang `/login` (không redirect).
- Page/API route tự validate lại qua `getSession()` (hết hạn 30 phút sliding).

### N-01 — Next.js tự suy ra host là `localhost` (đã verify live)

`next start --hostname 127.0.0.1` (kể cả `HOSTNAME` env) vẫn khiến Next 15.5.4
đặt `req.url`/`nextUrl` thành `http://localhost:3000` (bất kể Host header).
Hệ quả: `NextResponse.redirect` tuyệt đối bị viết lại thành `localhost`, còn
Location tương đối bị Next từ chối (`Invalid URL`). Vì vậy middleware dùng
**rewrite** thay cho redirect để browser giữ nguyên `127.0.0.1:3000` (cookie
SSO host-bound không vỡ). Hướng xử lý ở P1: custom server, nginx + trustHostHeader
khi có HTTPS, hoặc thử Next mới hơn.

## Wire format — 3 phát hiện đã verify live (khác với comment trong code .NET)

1. Response bọc: `{httpStatus, message, busData:{code,msg,data}, timeOut}`
   (lỗi 401 dùng PascalCase `{HttpStatus, Message, BusData}`).
2. Response body **camelCase** (System.Text.Json); request PascalCase vẫn được
   chấp nhận.
3. `Timestamp` **phải là ISO 8601** — `"yyyy-MM-dd HH:mm:ss"` (như comment trong
   `RequestBase.cs`) bị lỗi parse `DateTime`.
4. `SysUserVEntity.zt` có thể `null` dù C# ghi `[Required]`.

## Giới hạn đã biết (không giấu)

1. Session BFF là **in-memory, 1 instance** — production phải dùng Redis +
   cookie `Secure` + HTTPS.
2. `SysModuleVO` (menu item) chưa kiểm chứng field — BFF trả nguyên data.
3. `mzzybz` hiển thị theo giá trị đã thấy trong code; giá trị lạ thì UI ghi rõ
   mã số thay vì đoán nghĩa.

## Lưu ý vận hành

- Sau khi thêm/xóa route, chạy `pnpm build` trước `pnpm typecheck` để tái
  sinh `.next/types` (nếu không `tsc` sẽ báo thiếu module của route đã xóa).
- File `.env.local` đã tạo từ `.env.local.example` (không commit).
