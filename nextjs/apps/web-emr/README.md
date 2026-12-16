# web-emr — Portal EMR Next.js (đợt 3, PHẠM VI HẠN CHẾ)

Portal Next.js cho website .NET `Newtouch.EMR.Web` (port .NET 5235 — đang SHED)
+ `Newtouch.EMR.API` (port 5335 — đang chạy .NET 8). Chạy ở **http://127.0.0.1:3535**.

Route inventory đầy đủ (247 chữ ký action .NET đối chiếu từng route — plan §2
ghi 118 views là sai, đếm thật 122): xem
[`ROUTE-INVENTORY.md`](./ROUTE-INVENTORY.md).

## Chạy

```bash
cp .env.local.example .env.local   # đã có sẵn .env.local (gitignored)
pnpm --filter @his-next/web-emr dev    # http://127.0.0.1:3535
pnpm --filter @his-next/web-emr build  # build 1 app 1 lúc (VM yếu)
pnpm --filter @his-next/web-emr start  # http://127.0.0.1:3535
```

Yêu cầu backend .NET đang chạy: BaseAPI `http://127.0.0.1:7001`, SSO `http://127.0.0.1:5208`.
Không cần EMR Web 5235 / EMR.API 5335 chạy (đang shed — xem blocker).

## Làm được thật (DONE)

| BFF / Trang | Backend .NET | Kết quả live |
|---|---|---|
| `POST /api/auth/login` | `POST {BASE_API_URL}/api/login/CheckPwd` (`AppId=EMR`, password MD5 ở server) | Session BFF httpOnly sliding 30 phút; sai mật khẩu trả đúng 40004 “Mật khẩu không đúng, vui lòng nhập lại” (đã verify ở Phase 0/P1 qua cùng BaseAPI; AppId `EMR` verify ở E2E vòng này) |
| `GET /api/drug-usage`, `/api/drug-formulations` | `GetMediUsageList`, `GetDrugFormulationUsageList` (AllowAnonymous) | Cách dùng thuốc thật trên dashboard (dữ liệu tham chiếu — EMR không có luồng nghiệp vụ nào dùng tới, ghi rõ nhãn) |
| `GET /api/connection-status` | Probe live `OrgList`, `GetsysDepartList`, `GetSysUserPage`, `GetMenuList` | Trả trạng thái thật từng endpoint (hiện đều 401) |
| `GET /api/emr/patients` | — (không có endpoint) | Trả 503 BLOCKED-NO-API (dữ liệu ở DB `Newtouch_EMR`, chỉ EMR Web 5235 đọc được; EMR.API chỉ có `BljghDataDealwith` — HARD-BAN vì SQLi); không danh sách giả |
| `GET /api/menu` | `POST api/system/GetMenuList` (BaseAPI) | Trả 503 BLOCKED-JWT (cần JWT); không menu giả |
| `/` dashboard | — | Số liệu thật + bảng trạng thái kết nối + bảng bệnh án hôm nay (khung chart review) + mô-đun bệnh án kèm trạng thái chặn |
| `/login`, shell điều hướng, trang lỗi 404/500 | — | Đủ trạng thái loading/empty/error/success, không nút giả |

## Chưa làm được — trạng thái thật, không mock (SHELL / BLOCKED)

- `/benh-an` (bệnh nhân / bệnh án), `/benh-an/trang-bia` (trang bìa BASY:
  thông tin, chẩn đoán, phẫu thuật, phí, phí BHYT), `/ghi-chep` (ghi chép lâm
  sàng: soạn, xem trước, in, gộp), `/ghi-chep/y-lenh` (y lệnh + LIS/PACS),
  `/dieu-duong` (hồ sơ điều dưỡng: theo dõi, sau mổ, vào/ra),
  `/benh-an-ngoai-tru`, `/quan-ly-benh-an`, `/benh-an/cau-truc`, `/xem-y-lenh`,
  `/quy-tac`, `/bao-cao`, `/danh-muc`, `/cau-hinh`, `/nhat-ky`, `/nhan-vien`:
  **BLOCKED-NO-API** — dữ liệu ở DB `Newtouch_EMR` nội bộ, chỉ EMR Web 5235
  (đang shed) đọc trực tiếp qua domain service được; EMR.API 5335 không có
  endpoint bệnh án dùng được.
- `/nguoi-dung` (người dùng, vai trò), `/vai-tro`, `/module`, `/chon-co-so`
  (tên cơ sở), menu theo vai trò: **BLOCKED-JWT** — dữ liệu qua BaseAPI cần JWT
  (AuthCenter 8015/8016 đang chạy .NET 8, JWT dịch vụ His.NextJS đã nối dot-160).
- `Home/Default` (biểu đồ Chart.js sinh số ngẫu nhiên của vendor):
  **HARD-BAN** — không copy số demo.
- `Home/GetNewFieldUniqueValue` (ghi live DB), `Blys/toCS` (ghi file
  `DataSourceDescriptor.xml` xuống đĩa máy chủ): **HARD-BAN** — không gọi dưới
  bất kỳ hình thức nào.
- Toàn bộ mẫu bệnh án (`MedRecordTemplateController` 23 action +
  `TemplateDesignController` 7 action + `SysConfig/TemplateIndex`,
  `TemplateForm`): **HARD-BAN** — 8 template items (LOOP-1000) + DCSoft DCWriter
  Windows-only (B28). Trang `/mau-benh-an` chỉ hiện panel HARD-BAN.
- `EMR.API BljghDataDealwith` (`[IgnoreTokenDecrypt]`, không auth): **HARD-BAN**
  — SQLi (LOOP-1000 cycle 65), không bao giờ gọi.
- `EMR.API Auth/GetToken`, `GetTokenbyProxy`: **BLOCKED-JWT** — cấp token sau
  kiểm tra ủy quyền app (`xt_accessregistor`); cần credential app đã đăng ký.

Mở khóa cần: (1) user quyết credential app nội bộ + chạy lại AuthCenter → mở
BLOCKED-JWT; (2) chạy lại EMR Web 5235 (quyết RAM) hoặc thêm endpoint bệnh án
vào EMR.API 5335 → mở BLOCKED-NO-API; (3) quyết thay thế DCSoft DCWriter cho
trình soạn bệnh án; (4) quyết template bệnh án (8 items hard-ban).
BFF **không tự mint JWT, không đoán credential, không ghi/đọc trực tiếp DB**.

## Đăng nhập

Nhập tài khoản demo của hệ .NET vào form ở `/login`. Credential **không** ghi
trong repo — xem README vận hành của hệ .NET. Nhận phiên SSO về portal cần JWT
nên blocked theo — trang login chỉ link sang SSO .NET và ghi rõ.

## Thiết kế (§10.1 — tự approve, vai senior)

Pattern bệnh án điện tử của Epic Hyperspace (chart review) / Cerner PowerChart:
luồng bệnh nhân → bệnh án → ghi chép lâm sàng → chỉ định → kết quả → ký duyệt;
encounter 1 trang + sticky header bệnh nhân (dị ứng/thuốc đang dùng luôn thấy);
bảng bệnh án hôm nay theo trạng thái (Chờ viết → Đang viết → Đã ký duyệt);
bệnh án đã ký thì khóa, sửa sau = addendum; alert chặn cố định, không toast
dismiss được; bảng rỗng ghi rõ *vì sao* rỗng (endpoint nào chặn, mở khóa bằng
gì). Responsive (sidebar thu gọn ở mobile), a11y cơ bản (label,
`role=alert/status`, tương phản token, target 44px). Deferred từ LOOP-1000:
K17-D1 (MedicalApplySend 2 nhãn clipped), K39-D1/D2/D3 (MainEdit nav overflow,
Home/Default links, `.rd-grid-scroll`) — chưa sửa ở vòng này.

## Verify

```bash
pnpm --filter @his-next/web-emr lint
pnpm --filter @his-next/web-emr typecheck
pnpm --filter @his-next/web-emr test        # vitest (unit: lib/blocked)
pnpm --filter @his-next/web-emr build
# E2E (cần server start ở 3535 + env EMR_E2E_PASSWORD lúc chạy, không ghi vào file):
EMR_E2E_PASSWORD='...' pnpm --filter @his-next/web-emr test:e2e
```

E2E chạy trên Firefox đã cache sẵn (`~/.cache/ms-playwright/firefox-1555`,
khớp `@playwright/test` 1.55.0 — không tải thêm browser). **KHÔNG test sai mật
khẩu** (đã có 2 lần sai tích lũy ở P1 — lần thứ 3 khóa tài khoản demo 000000).
