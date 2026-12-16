# web-or — Portal OR Next.js (đợt 2, PHẠM VI HẠN CHẾ)

Portal Next.js cho website .NET `Newtouch.OR.Web` (port .NET 5231 — đang SHED)
+ `Newtouch.OR.API` (port 5331 — đang chạy .NET 8). Chạy ở **http://127.0.0.1:3531**.

Route inventory đầy đủ (123 action .NET đối chiếu từng route): xem
[`ROUTE-INVENTORY.md`](./ROUTE-INVENTORY.md).

## Chạy

```bash
cp .env.local.example .env.local   # đã có sẵn .env.local (gitignored)
pnpm --filter @his-next/web-or dev    # http://127.0.0.1:3531
pnpm --filter @his-next/web-or build  # build 1 app 1 lúc (VM yếu)
pnpm --filter @his-next/web-or start  # http://127.0.0.1:3531
```

Yêu cầu backend .NET đang chạy: BaseAPI `http://127.0.0.1:7001`, SSO `http://127.0.0.1:5208`.
Không cần OR Web 5231 / OR.API 5331 chạy (đang shed — xem blocker).

## Làm được thật (DONE)

| BFF / Trang | Backend .NET | Kết quả live |
|---|---|---|
| `POST /api/auth/login` | `POST {BASE_API_URL}/api/login/CheckPwd` (`AppId=OR`, password MD5 ở server) | Session BFF httpOnly sliding 30 phút; sai mật khẩu trả đúng 40004 “Mật khẩu không đúng, vui lòng nhập lại” (đã verify ở Phase 0/P1 qua cùng BaseAPI; AppId `OR` verify ở E2E vòng này) |
| `GET /api/drug-usage`, `/api/drug-formulations` | `GetMediUsageList`, `GetDrugFormulationUsageList` (AllowAnonymous) | Cách dùng thuốc thật trên dashboard (dữ liệu tham chiếu — OR không có luồng nghiệp vụ nào dùng tới, ghi rõ nhãn) |
| `GET /api/connection-status` | Probe live `OrgList`, `GetsysDepartList`, `GetSysUserPage`, `GetMenuList` | Trả trạng thái thật từng endpoint (hiện đều 401) |
| `GET /api/or/patients` | `POST api/ORPatient/ORPatList` (OR.API 5331) | Trả 503 BLOCKED-NO-API (ORPatList cần token mà GetToken từ chối cấp — `GETTOKEN_DISABLED`); không danh sách giả |
| `/` dashboard | — | Số liệu thật + bảng trạng thái kết nối + bảng trạng thái ca mổ hôm nay (khung OpTime) + mô-đun mổ kèm trạng thái chặn |
| `/login`, shell điều hướng, trang lỗi 404/500 | — | Đủ trạng thái loading/empty/error/success, không nút giả |

## Chưa làm được — trạng thái thật, không mock (SHELL / BLOCKED)

- `/lich-mo` (đơn xin mổ / lịch mổ), `/sap-xep` (sắp xếp ca mổ), `/ca-mo`
  (quản lý ca mổ), `/ca-mo/dang-ky-sau-mo`, `/gay-me`, `/phong-mo`,
  `/nhan-vien`, `/cap-bac`, `/phi-mo`, `/bao-cao`, `/mau-phi`:
  **BLOCKED-NO-API** — dữ liệu ở DB `Newtouch_OR` nội bộ, chỉ OR Web 5231
  (đang shed) đọc trực tiếp qua domain service được; OR.API 5331 không có
  endpoint mổ (chỉ `ORPatList` — lại cần token bị khóa cấp).
- `/nguoi-dung` (người dùng, vai trò), `/chon-co-so` (tên cơ sở), menu theo
  vai trò: **BLOCKED-JWT** — dữ liệu qua BaseAPI cần JWT (AuthCenter
  8015/8016 đang chạy .NET 8, JWT dịch vụ His.NextJS đã nối dot-160).
- `Home/Default` (KPI demo 8/12/2/6/268, biểu đồ random, tin 2016 của vendor):
  **HARD-BAN** — không copy số demo.
- `Login/GetAuthCode` (captcha tắt): **HARD-BAN** — không bật lại captcha.
- `OR.API GetToken / GetTokenbyProxy`: **HARD-BAN** — stub `GETTOKEN_DISABLED`
  có chủ đích (bản gốc cấp token không xác thực credential); muốn mở lại phải
  gắn kiểm tra credential thật trước.

Mở khóa cần: (1) user quyết credential app nội bộ + chạy lại AuthCenter → mở
BLOCKED-JWT; (2) chạy lại OR Web 5231 (quyết RAM) hoặc thêm endpoint mổ vào
OR.API 5331 + mở lại cấp token có kiểm tra credential thật → mở BLOCKED-NO-API.
BFF **không tự mint JWT, không đoán credential, không ghi/đọc trực tiếp DB**.

## Đăng nhập

Nhập tài khoản demo của hệ .NET vào form ở `/login`. Credential **không** ghi
trong repo — xem README vận hành của hệ .NET. Nhận phiên SSO về portal cần JWT
nên blocked theo — trang login chỉ link sang SSO .NET và ghi rõ.

## Thiết kế (§10.1 — tự approve, vai senior)

Pattern quản lý phòng mổ của Epic OpTime / Cerner SurgiNet: luồng đơn xin mổ →
sắp xếp (phòng, ekip, gây mê) → ca mổ → đăng ký sau mổ → báo cáo; bảng trạng
thái ca mổ hôm nay theo trạng thái (Chờ mổ → Đang mổ → Đã mổ xong, cập nhật
theo thời gian thực khi mở khóa); checklist an toàn phẫu thuật gắn với từng ca
mổ; layout cockpit 3-pane (sidebar — dữ liệu — panel trạng thái); alert chặn
cố định, không toast dismiss được; bảng rỗng ghi rõ *vì sao* rỗng (endpoint
nào chặn, mở khóa bằng gì). Responsive (sidebar thu gọn ở mobile), a11y cơ
bản (label, `role=alert/status`, tương phản token, target 44px).

## Verify

```bash
pnpm --filter @his-next/web-or lint
pnpm --filter @his-next/web-or typecheck
pnpm --filter @his-next/web-or test        # vitest (unit: lib/blocked)
pnpm --filter @his-next/web-or build
# E2E (cần server start ở 3531 + env OR_E2E_PASSWORD lúc chạy, không ghi vào file):
OR_E2E_PASSWORD='...' pnpm --filter @his-next/web-or test:e2e
```

E2E chạy trên Firefox đã cache sẵn (`~/.cache/ms-playwright/firefox-1555`,
khớp `@playwright/test` 1.55.0 — không tải thêm browser). **KHÔNG test sai mật
khẩu** (đã có 2 lần sai tích lũy ở P1 — lần thứ 3 khóa tài khoản demo 000000).
