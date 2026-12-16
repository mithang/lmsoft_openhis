# web-mrms — Portal MRMS Next.js (đợt 2, PHẠM VI HẠN CHẾ)

Portal Next.js cho website .NET `Newtouch.MRMS.Web` (port .NET 5232 — đang SHED)
+ `Newtouch.MRMS.API` (port 5332 — đang chạy .NET 8). Chạy ở **http://127.0.0.1:3532**.

Route inventory đầy đủ (143 action .NET đối chiếu từng route): xem
[`ROUTE-INVENTORY.md`](./ROUTE-INVENTORY.md).

## Chạy

```bash
cp .env.local.example .env.local   # đã có sẵn .env.local (gitignored)
pnpm --filter @his-next/web-mrms dev    # http://127.0.0.1:3532
pnpm --filter @his-next/web-mrms build  # build 1 app 1 lúc (VM yếu)
pnpm --filter @his-next/web-mrms start  # http://127.0.0.1:3532
```

Yêu cầu backend .NET đang chạy: BaseAPI `http://127.0.0.1:7001`, SSO `http://127.0.0.1:5208`.
Không cần MRMS Web 5232 / MRMS.API 5332 chạy (đang shed — xem blocker).

## Làm được thật (DONE)

| BFF / Trang | Backend .NET | Kết quả live |
|---|---|---|
| `POST /api/auth/login` | `POST {BASE_API_URL}/api/login/CheckPwd` (`AppId=MR`, password MD5 ở server) | Session BFF httpOnly sliding 30 phút; sai mật khẩu trả đúng 40004 “Mật khẩu không đúng, vui lòng nhập lại” (đã verify ở Phase 0/P1 — **không test sai mật khẩu ở đợt 2**) |
| `GET /api/drug-usage`, `/api/drug-formulations` | `GetMediUsageList`, `GetDrugFormulationUsageList` (AllowAnonymous) | Cách dùng thuốc thật trên dashboard (dữ liệu tham chiếu — MRMS không có luồng hồ sơ nào dùng tới, ghi rõ nhãn) |
| `GET /api/connection-status` | Probe live `OrgList`, `GetsysDepartList`, `GetSysUserPage`, `GetMenuList` | Trả trạng thái thật từng endpoint (hiện đều 401) |
| `GET /api/records/patients` | — | 503 BLOCKED-NO-API (không danh sách giả) |
| `GET /api/records/receive` | — | 503 BLOCKED-NO-API (không danh sách giả) |
| `POST /api/records/export` | — | 451 HARD-BAN — **không gọi** `MedicalRecordExportQuery` (action ghi CSV xuống đĩa máy chủ, cấm probe) |
| `/`, shell điều hướng, trang lỗi 404/500 | — | Đủ trạng thái loading/empty/error/success, không nút giả |

## Chưa làm được — trạng thái thật, không mock (SHELL / BLOCKED)

- `/trang-dau-benh-an` (+ 9 trang con: xem trước, chỉnh sửa, thông tin BN, chẩn đoán, phẫu thuật, tra cứu xuất viện, nội trú, phí): **BLOCKED-NO-API** — dữ liệu ở DB MRMS nội bộ, chỉ MRMS Web 5232 (đang shed) đọc/ghi được, MRMS.API không có endpoint hồ sơ.
- `/nhan-ho-so` (+ xem trước, xem trước v2): **BLOCKED-NO-API** — ký nhận/mượn-trả, cây văn bản, khóa/mở khóa bệnh án.
- `/danh-muc/*` (khoa, phí, chi tiết phí, liên kết phí, báo cáo bệnh viện), `/bao-cao/*` (tử vong, bệnh tật, nội trú, phẫu thuật, lịch sử, báo cáo trang đầu, khoa): **BLOCKED-NO-API** — danh mục DB MRMS; báo cáo qua report server ngoài (ReportUrl/ReportServer.HOST) chưa có cấu hình trong Next.js.
- `/he-thong/nguoi-dung`, `/he-thong/vai-tro`, `/he-thong/module`: **BLOCKED-JWT** — dữ liệu người dùng/vai trò/menu cần JWT BaseAPI (trang gốc MRMS chỉ là thông báo trỏ sang SSO).
- `Home/Default` (biểu đồ random của vendor): **HARD-BAN** — không copy số demo.
- `MedicalRecordExportQuery` (xuất CSV): **HARD-BAN** — ghi file xuống đĩa máy chủ, cấm gọi.
- `DCSoft.Writer`: **HARD-BAN** — ActiveX Windows/IE-only, bản .NET cũng trả lỗi.

Mở khóa cần: (1) user quyết credential app nội bộ + chạy lại AuthCenter → mở
BLOCKED-JWT; (2) chạy lại MRMS Web 5232 / MRMS.API 5332 (quyết RAM) hoặc thêm
endpoint hồ sơ vào MRMS.API → mở BLOCKED-NO-API; (3) làm lại luồng xuất CSV
thành xuất file tải về có xác nhận → mở HARD-BAN xuất. BFF **không tự mint JWT,
không đoán credential, không ghi/đọc trực tiếp DB, không gọi action ghi file**.

## Đăng nhập

Nhập tài khoản demo của hệ .NET vào form ở `/login`. Credential **không** ghi
trong repo — xem README vận hành của hệ .NET. Nhận phiên SSO về portal cần JWT
nên blocked theo — trang login chỉ link sang SSO .NET và ghi rõ. (MRMS có
`UALogin` thật trong code .NET, nhưng nhận phiên về Next.js vẫn cần JWT.)

## Thiết kế (§10.1 — tự approve, vai senior)

Pattern quản lý hồ sơ bệnh án của Epic/Cerner: luồng lưu trữ trang đầu → ký
nhận / mượn-trả → số hóa / xem trước (cây văn bản) → danh mục → báo cáo thống
kê → xuất kho hồ sơ; layout cockpit 3-pane (sidebar — dữ liệu — panel trạng
thái); alert chặn cố định, không toast dismiss được; bảng rỗng ghi rõ *vì sao*
rỗng (endpoint nào chặn, mở khóa bằng gì). Responsive (sidebar thu gọn ở
mobile), a11y cơ bản (label, `role=alert/status`, tương phản token, target 44px).
