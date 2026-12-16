# web-mrqc — Portal MRQC Next.js (pilot P1, PHẠM VI HẠN CHẾ)

Portal Next.js cho website .NET `Newtouch.MRQC.Web` (port .NET 5220 — đang SHED)
+ `Newtouch.MRQC.API` (port 5320 — đang chạy .NET 8). Chạy ở **http://127.0.0.1:3020**.

Route inventory đầy đủ (45 action .NET đối chiếu từng route): xem
[`ROUTE-INVENTORY.md`](./ROUTE-INVENTORY.md).

## Chạy

```bash
cp .env.local.example .env.local   # đã có sẵn .env.local (gitignored)
pnpm --filter @his-next/web-mrqc dev    # http://127.0.0.1:3020
pnpm --filter @his-next/web-mrqc build  # build 1 app 1 lúc (VM yếu)
pnpm --filter @his-next/web-mrqc start  # http://127.0.0.1:3020
```

Yêu cầu backend .NET đang chạy: BaseAPI `http://127.0.0.1:7001`, SSO `http://127.0.0.1:5208`.
Không cần MRQC Web 5220 / MRQC.API 5320 chạy (đang shed — xem blocker).

## Làm được thật (DONE)

| BFF / Trang | Backend .NET | Kết quả live |
|---|---|---|
| `POST /api/auth/login` | `POST {BASE_API_URL}/api/login/CheckPwd` (`AppId=MRQC`, password MD5 ở server) | Session BFF httpOnly sliding 30 phút; sai mật khẩu trả đúng 40004 “Mật khẩu không đúng, vui lòng nhập lại” |
| `GET /api/drug-usage`, `/api/drug-formulations` | `GetMediUsageList`, `GetDrugFormulationUsageList` (AllowAnonymous) | Cách dùng thuốc thật trên dashboard (dữ liệu tham chiếu — MRQC không có luồng QC nào dùng tới, ghi rõ nhãn) |
| `GET /api/connection-status` | Probe live `OrgList`, `GetsysDepartList`, `GetSysUserPage`, `GetMenuList` | Trả trạng thái thật từng endpoint (hiện đều 401) |
| `/` dashboard | — | Số liệu thật + bảng trạng thái kết nối + mô-đun QC kèm trạng thái chặn |
| `/login`, shell điều hướng, trang lỗi 404/500 | — | Đủ trạng thái loading/empty/error/success, không nút giả |

## Chưa làm được — trạng thái thật, không mock (SHELL / BLOCKED)

- `/ho-so` (danh sách hồ sơ), `/ho-so/xem-truoc`, `/tin-nhan`, `/nguoi-dung`,
  `/don-xin` (phê duyệt), `/thong-bao`: **BLOCKED-JWT** — dữ liệu qua central API
  cần token AuthCenter (8015/8016 đang chạy .NET 8) / JWT BaseAPI.
- `/ho-so/cham-diem`, `/hang-muc`, `/cai-dat`, `/don-xin` (danh sách): **BLOCKED-NO-API**
  — dữ liệu ở DB MRQC nội bộ, chỉ MRQC Web 5220 (đang shed) đọc được, MRQC.API
  không có endpoint.
- `Home/Default` (KPI demo 268/12/8… của vendor): **HARD-BAN** — không copy số demo.
- `DCSoft.Writer`: **HARD-BAN** — ActiveX Windows/IE-only, bản .NET cũng trả lỗi.

Mở khóa cần: (1) user quyết credential app nội bộ + chạy lại AuthCenter → mở
BLOCKED-JWT; (2) chạy lại MRQC Web 5220 / MRQC.API 5320 (quyết RAM) hoặc thêm
endpoint QC vào MRQC.API → mở BLOCKED-NO-API. BFF **không tự mint JWT, không đoán
credential, không ghi/đọc trực tiếp DB**.

## Đăng nhập

Nhập tài khoản demo của hệ .NET vào form ở `/login`. Credential **không** ghi
trong repo — xem README vận hành của hệ .NET. Nhận phiên SSO về portal cần JWT
nên blocked theo — trang login chỉ link sang SSO .NET và ghi rõ.

## Thiết kế (§10.1 — tự approve, vai senior)

Pattern chart-review của Epic/Cerner: luồng danh sách hồ sơ → xem hồ sơ → chấm
điểm → thiếu sót → phản hồi → thống kê; layout cockpit 3-pane (sidebar — dữ liệu —
panel trạng thái); alert chặn cố định, không toast dismiss được; bảng rỗng ghi rõ
*vì sao* rỗng (endpoint nào chặn, mở khóa bằng gì). Responsive (sidebar thu gọn ở
mobile), a11y cơ bản (label, `role=alert/status`, tương phản token, target 44px).

## Verify

```bash
pnpm --filter @his-next/web-mrqc lint
pnpm --filter @his-next/web-mrqc typecheck
pnpm --filter @his-next/web-mrqc test        # vitest (unit: lib/blocked)
pnpm --filter @his-next/web-mrqc build
# E2E (cần server start ở 3020 + env MRQC_E2E_PASSWORD lúc chạy, không ghi vào file):
MRQC_E2E_PASSWORD='...' pnpm --filter @his-next/web-mrqc test:e2e
```

E2E chạy trên Firefox đã cache sẵn (`~/.cache/ms-playwright/firefox-1555`,
khớp `@playwright/test` 1.55.0 — không tải thêm browser).
