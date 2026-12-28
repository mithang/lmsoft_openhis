# ROUTE INVENTORY — Base HOSP (Quản trị bệnh viện)

> **⚠️ SUPERSEDED (dot-2524, review 75; cập nhật dot-2534, review 79, 2026-12-25, base V2.2 `74aa2d228`):**
> Toàn bộ §0–§7 bên dưới là **ảnh chụp lịch sử đợt 4 (2026-12-11)** và đã bị
> thay thế (superseded) bởi ma trận review-100 verify386
> (`verify386-basehosp-review100-matrix.md`, ngoài repo, trong
> `~/workspace/goals/openhis-next-js-portals-and-expo-mobile-app/hidden_files/`).
> **Không dùng số DONE/SHELL/BLOCKED-JWT/BLOCKED-NO-API/HARD-BAN, số route hay
> bảng BFF ở §1–§7 để kết luận trạng thái hiện hành.** Giữ nguyên văn để đối
> chiếu lịch sử; số hiện hành + định nghĩa đếm ở mục ngay dưới đây.
> X-29/X-30 của ma trận là hai mục theo dõi việc này.

## Hiện hành (đếm bằng script từ ma trận + code, 2026-12-25, base `74aa2d228`)

### Định nghĩa đếm (CHỐT dot-2534 review79; hằng số `src/lib/inventory-count.ts`, khóa test dot-2534 + script `scripts/count-inventory.mjs` chạy qua `pnpm count:inventory`, lệch số exit 1)

- **Ma trận 538 mục** = **502 dòng action (A001–A502)** + **36 mục
  cross-cutting (X-01–X-36)**. Đây là đơn vị đếm hiện hành duy nhất cho
  tiến độ review-100; không cộng/trộn với phân loại đợt 4
  (DONE/SHELL/BLOCKED-*) ở §1.
- **502 action** = **358 signature public khai báo** (unique theo
  class+action, đếm lại bằng script trên 72 file `*Controller.cs` của
  `Newtouch.HIS.Base.HOSP.Web`: 387 chữ ký thô gồm trùng mirror
  Areas↔Controllers → 358 unique; gồm cả hook `Login/OprBeforeSave`
  return `void`, A095 — không phải action UI routable nhưng vẫn là một
  dòng ma trận để không mất dấu) + **144 action kế thừa**
  (`Index`/`Form`/`Details` từ base + nhóm `LoginBaseController`) cho
  class chưa tự khai báo.
- **Lệch 356/500 của đợt 4 (§0–§1) đã superseded:** inventory cũ ghi
  356 khai báo + 144 kế thừa = 500. Đếm lại theo định nghĩa trên cho
  358 + 144 = 502; phương pháp grep ghi ở §0
  (`IActionResult`/`JsonResult`/…) không tái tạo được 356 (script hiện
  hành: chỉ `IActionResult`+`JsonResult` = 353 unique, mọi return type
  = 358 unique) nên **không sửa ngược số lịch sử**, chỉ ghi rõ nó đã bị
  thay thế bởi định nghĩa 358/502.
- **Số nội bộ §1/§3 đợt 4 tự mâu thuẫn** (giữ nguyên, không dùng):
  §1 cộng 14+195+1+284+4 = 498 ≠ 500; cộng từng dòng §3 cho
  Tổng 500 nhưng D/S/J/N/H = 14/195/1/285/4 = 499 (dòng `SysWardBed`
  Tổng 8, các cột cộng 7); dòng Tổng in ở cuối §3 là 11/197/2/285/4.
  Đây là lý do nữa để coi §1/§3 là lịch sử, không phải nguồn số.
- **Allowlist BFF** = khóa của `BASE_READ_ACTIONS` + `BASE_WRITE_ACTIONS`
  trong `src/lib/base-actions.ts` (action `<Controller>_<ActionGốc>` gọi
  qua `/api/base`). Không phải tổng số action gốc và không phải số PASS.
- **Page** = file `src/app/**/page.tsx`; **BFF route** = file
  `src/app/**/route.ts`. Hai số này đếm file, không đếm tính năng.

### Số đếm script tại base `74aa2d228`

| Hạng mục | Số | Nguồn đếm |
|---|---:|---|
| Dòng ma trận verify386 | **538** (502 A + 36 X, 538 ID unique) | parse bảng ma trận, cột trạng thái |
| Trạng thái ma trận (ảnh chụp r78 trong file) | **393 PASS / 124 PARTIAL / 1 STUB / 4 MISSING / 16 BLOCKED** | recount độc lập từ file ma trận (538 ID unique); stated−file = 0. Promote sau r78 do parent ghi, tài liệu này không tự nâng |
| Signature public khai báo unique (class+action) | **358** (387 thô) | script trên 72 file `*Controller.cs` HOSP.Web (+ `ControllerBase.cs` = 73 file controller như §0) |
| Class controller unique / file `.cshtml` | **60** (12 class 2 file mirror) / **184** (131 ngoài Areas + 53 Areas; Index 66, Form 51, `_*.cshtml` 16) | script trên cây HOSP.Web — khớp §0 đợt 4 |
| Allowlist BFF | **271** = đọc 170 + ghi 101, giao nhau 0 | khóa `BASE_READ_ACTIONS`/`BASE_WRITE_ACTIONS` (ma trận X-29 từng ghi 271 — đã đổi theo code, số này mới là hiện hành tại base trên) |
| Page Next.js | **69** `page.tsx` | script trên `src/app` (69 = 61 href menu + 4 page tĩnh ngoài menu + 4 page động; page thứ 69 `/doi-mat-khau` thêm ở dot-2865; đợt 4: 59 route; X-29 từng ghi 66 page) |
| BFF route | **41** `route.ts` | script trên `src/app` (bảng §6 đợt 4 đã superseded) |
| File unit test | **355** | `tests/unit/*.test.ts` gồm test dot-2534 của vòng này |

Trạng thái từng action/mục X, bằng chứng live và blocker: **chỉ tra ma
trận verify386**, không tra §3 dưới đây. Chưa đủ 538/538 PASS thì chưa
xóa Web MVC HOSP (cổng review-100).

---


> **ĐỪNG NHẦM 2 PORTAL:** đây là **Base HOSP** — project riêng
> `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web` (port .NET **5233**,
> AppId **`newtouch.base.web`** — verify `appsettings.json:20`),
> khác **Base Web** (`Newtouch.HIS.Base.Web`, port 5238, AppId `BASE.BASE`,
> menu TĨNH — đã làm ở đợt 2, port staging 3538).
> Portal Next.js này chạy staging ở **`http://127.0.0.1:3533`**.

## §0. Số đếm thật (đếm lại từ code, 2026-12-11)

| Hạng mục | Số thật | Cách đếm |
|---|---|---:|
| File `*Controller.cs` | **73** | `find … -name "*Controller.cs"` (gồm `ControllerBase.cs`) |
| File controller concrete | **72** | 73 − `ControllerBase` (65 kế thừa `ControllerBase`, 6 kế thừa `Controller`, 1 kế thừa `LoginBaseController`) |
| Class controller duy nhất | **60** | tên class (12 class có **2 file** — bản mirror `Areas/` + `Controllers/`, xem §4.7) |
| File `.cshtml` | **184** | 131 `Views/` + 53 `Areas/` |
| Trong đó `Index.cshtml` / `Form.cshtml` / partial-layout `_*.cshtml` | 66 / 51 / 16 | đếm theo tên file |
| Action public khai báo (unique theo class+action) | **356** | grep `public … IActionResult/JsonResult/…(...)` sau khi bỏ comment (385 chữ ký thô, gồm trùng lặp giữa 2 file mirror) |
| Action kế thừa (`Index`/`Form`/`Details` từ `BaseController`+`ControllerBase`, `CheckLogin`/`OutLogin`/`GetAuthCode`/`GetUALoginAddres` từ `LoginBaseController`) | **144** | cộng thêm cho class chưa tự khai báo |
| **Tổng action routable** | **500** | 356 + 144 |
| Controller HOSP.API (`Newtouch.HIS.Base.HOSP.API`) | **9** | xem §2 |

**Đính chính plan §2:** plan ghi Base HOSP “72\* controllers / 184\* views” (dấu \*
chung cho cả Base) — con số này **đúng cho riêng project HOSP** (72 file concrete /
184 cshtml). Con số “52 file / 131 view” mà vòng Base Web ghi cho HOSP là **đếm thiếu**:
52 = chỉ file trong `Controllers/` (bỏ 21 file `Areas/`), 131 = chỉ `.cshtml` trong
`Views/` (bỏ 53 file `Areas/`). Số thật dùng ở vòng này: **72 file / 60 class /
184 view / 500 action**.

## §1. Phân loại toàn bộ 500 action

| Trạng thái | Số action | Nghĩa |
|---|---:|---|
| DONE | **14** | Làm được thật qua BFF AllowAnonymous hoặc trang tĩnh / trang lỗi |
| SHELL | **195** | Có trang Next.js shell (form đúng trường gốc, submit hiện chặn thật, không dữ liệu giả) |
| BLOCKED-JWT | **1** | `Login/GetUALoginAddres` — cần JWT/token SSO |
| BLOCKED-NO-API | **284** | Đọc/ghi DB trực tiếp qua repository/domain service trong HOSP .NET 5233, không có endpoint API cho BFF |
| HARD-BAN | **4** | Không bao giờ gọi: `GetAuthCode` (captcha tắt → 404), `Home/GetNewFieldUniqueValue` (ghi DB Sett live), `SysChargeItem/YibaoUploadApi`, `SysMedicine/YibaoUploadApi` (gọi API BHYT ngoài) |

Quy tắc phân loại (giống các vòng trước): action trả view (`Index`/`Form`/`Details`
và các trang con) → SHELL; action dữ liệu (`Get*Json`/`SubmitForm`/`DeleteForm`/
`Update*`/`Save*`) → BLOCKED-NO-API trừ các trường hợp đặc biệt ở §4.
**Lưu ý phương pháp:** 144 action kế thừa được tính là routable theo base class,
nhưng **57 action trong số đó không có file `.cshtml` cùng tên** (chủ yếu là
`Details` — chỉ 7 controller có `Details.cshtml`: Organize, Department, Module,
ModuleButton, Role, Staff, User) nên trong .NET chúng sẽ lỗi lookup view khi gọi.
Xem danh sách ở §4.6 — đây là khiếm khuyết của code gốc, không phải của inventory.

### DONE (11)
- `Login/Index`, `Login/CheckLogin` (BFF CheckPwd, AppId `newtouch.base.web`),
  `Login/OutLogin`, `Login/ReturnSSOHome` (redirect về SSOHomeHost đã cấu hình,
  fallback về `/login`), `Login/GetWebClientIp` (đọc `X-Forwarded-For` rồi
  `RemoteIpAddress` — BFF trả IP từ request).
- `Login/UALogin` (dot-95): nhận phiên SSO đã đăng nhập qua BFF
  `GET /api/auth/sso-adopt?next=...` (theo mẫu dot-84 + fix deep link dot-91):
  middleware rewrite khi có cookie SSO (kèm header `x-adopt-next` giữ deep
  link), route đọc Redis `OHIS:<token>`, từ chối `SIDELINED`, refresh TTL
  30 phút, mint session BFF. Ghi chú cũ "cần `GetUserInfo` (JWT) để xác thực
  token, BLOCKED-JWT" là **sai** — đã đính chính trong vòng này (như
  dot-87..94).
- `Home/About` (trang tĩnh `/gioi-thieu`).
- `Error/HttpError`, `Error/NotFound`, `Error/Forbidden` (`error.tsx` /
  `not-found.tsx`).
- `MedicineSupplier` (dot-77 #70): trang bảng `/du-lieu-co-ban/nha-cung-cap-thuoc`
  + trang chi tiết `[gysCode]` qua BFF `/api/hosp/suppliers` ← HOSP.API 5333
  `MedicineSupplier/Query` (token GUID tài khoản dịch vụ `svc-nextjs`); chỉ đọc,
  demo 3 NCC thật. Form thêm/sửa NCC vẫn là ghi (chờ quyết #1).
- `SysWardBed/Index` + `SysWardBed/GetGridJson` (dot-78, `/thanh-toan/giuong-benh`):
  trang sơ đồ giường chỉ-đọc thật — khu bệnh qua BaseAPI `GetsysPatiAreaList`
  (app-token AuthCenter His.NextJS → HIS.BaseAPI, 3 khu), quan hệ khoa–khu qua
  `GetsysWardDeptRelation` (4 dòng, không lọc DeptId), BN nội trú + giường đang
  dùng qua Sett.API `InHosPatientQuery` (tokenless, demo 1 BN zyh 01000, giường 01).
  `Form`/`Details` vẫn SHELL; `GetFormJson`/`GetWardBindSelect`/`SubmitForm`/
  `DeleteForm` vẫn BLOCKED-NO-API (ghi chờ quyết #1). **Không có endpoint đọc
  trạng thái giường / tổng số giường** (HOSP.API `WardController` chỉ có
  `UpdateBedOccupy` ghi; BaseAPI không có endpoint đọc giường) — UI chỉ hiện
  giường đang có BN, không bịa tổng số, không tính % chiếm.

- `BaseData` qua WebAPI.Manage 8016 (dot-81 #81): danh mục thuốc / nhóm thu phí /
  hạng mục thu phí / vật tư CHỈ ĐỌC, dữ liệu thật demo — thuốc `GetMedicinePage`
  (300 dòng; tìm "Hong hoa" → 1 dòng, lsj 0.684), nhóm thu phí `GetChargeCategory`
  (57 dòng), hạng mục thu phí `GetChargeItemPage` (total 23949; tìm "门诊" → 72),
  vật tư `GetMaterialItemPage` (total 0, sfdlCode=18 — empty-state trung thực).
  BFF `/api/danh-muc/thuoc`, `/api/danh-muc/thu-phi`, `/api/danh-muc/vat-tu`,
  `/api/danh-muc/nhom-thu-phi` (app-token PDS → API.Manage, tái dùng tạm vì
  His.NextJS chưa có friend-relation tới API.Manage — xem `src/lib/manage-api.ts`).
  Trang `/du-lieu-co-ban/danh-muc-thuoc` (+ `[ypCode]`), `/du-lieu-co-ban/danh-muc-thu-phi`
  (+ `[sfxmCode]`), `/du-lieu-co-ban/vat-tu`. Thêm/sửa/xóa vẫn là ghi (chờ quyết #1).
  KHÔNG dùng HOSP.API `Medicine/Get`, `MedicineFormulation/Get`, `ChargeCategory/Get`
  (scaffold hardcode "value1"/"value2", không đọc DB). Quirk vendor: action `List`
  của hạng mục/vật tư dùng `LIKE '%'+@keyword+'%'` nên keyword rỗng → 0 dòng —
  chỉ dùng action `Page`.

### BLOCKED-JWT (1)
- `Login/GetUALoginAddres` (kế thừa `LoginBaseController`) — trả địa chỉ nhận
  phiên SSO, cùng chờ JWT.
- `Login/UALogin` — ĐÃ DONE (dot-95): CÓ action thật, mint trực tiếp từ Redis
  (đọc token SSO trong Redis Db 0 + `AddCurrent`, không gọi API ngoài — giống
  MRMS, khác CIS/EMR/OR). Next.js nhận phiên SSO đã đăng nhập qua BFF
  `GET /api/auth/sso-adopt?next=...` (mẫu dot-84 + fix deep link dot-91):
  đọc Redis `OHIS:<token>`, từ chối `SIDELINED`, refresh TTL 30 phút, mint
  session BFF. Ghi chú cũ "cần `GetUserInfo` (JWT), BLOCKED-JWT" là **sai** —
  đã đính chính trong vòng này.

### HARD-BAN (4)
- `Login/GetAuthCode` — captcha đang TẮT (`Is_CheckChkCode=false`), bản .NET trả
  404 khi tắt; không bật lại captcha.
- `Home/GetNewFieldUniqueValue` — `EFDBBaseFuncHelper` **GHI vào DB Sett live**
  (sinh số chứng từ); không bao giờ gọi như probe (quyết định đã chốt từ đợt 2).
- `SysChargeItem/YibaoUploadApi`, `SysMedicine/YibaoUploadApi` — **GỌI API BHYT
  bên ngoài** (ghi dữ liệu bảo hiểm thật); không bao giờ gọi như probe.

## §2. HOSP.API 5333 — 9 controller, ~13 endpoint (đều cần token)

| Controller | Endpoint | Trạng thái |
|---|---|---|
| `Auth` | `GetTokenbyProxy`, `GetToken` | `GetToken` kiểm tra credential thật qua BaseAPI CheckPwd (KHÔNG qua `Authorized()`/`xt_accessregistor` — chỉ `GetTokenbyProxy` mới dùng `Authorized()`; dot-77 sửa sai tài liệu cũ). Token GUID qua tài khoản dịch vụ `svc-nextjs` đã verify sống (dot-77: `MedicineSupplier/Query` 10000). `GetTokenbyProxy` chưa probe trên HOSP.API — không gọi từ BFF. |
| `ChargeCategory` | `Get` ×2 | BLOCKED-JWT (`[DefaultAuthorize]`) — KHÔNG dùng ở dot-81: scaffold hardcode "value1"/"value2", không đọc DB; phần đọc nhóm thu phí đi qua WebAPI.Manage `BaseData/GetChargeCategory` (DONE dot-81, xem §3). |
| `Items` | (không có action public) | — |
| `Medicine` | `Get` ×2 | BLOCKED-JWT (`[DefaultAuthorize]`) — KHÔNG dùng ở dot-81: scaffold hardcode "value1"/"value2", không đọc DB; phần đọc thuốc đi qua WebAPI.Manage `BaseData/GetMedicinePage` (DONE dot-81, xem §3). |
| `MedicineFormulation` | `Get` ×2 | BLOCKED-JWT (`[DefaultAuthorize]`) |
| `MedicineStorageIOMode` | `Query` | BLOCKED-JWT (`[DefaultAuthorize]`) |
| `MedicineSupplier` | `Query` | **DONE (dot-77 #70)** — BFF `/api/hosp/suppliers` ← Query (token GUID `svc-nextjs`); trang bảng + chi tiết `/du-lieu-co-ban/nha-cung-cap-thuoc` (+ `[gysCode]`), demo 3 NCC thật. |
| `Notice` | `Get`, `SendNoticeToUser` | BLOCKED-JWT (`[DefaultAuthorize]`) — BFF `/api/hosp/notice` trả 503 BLOCKED-JWT |
| `Ward` | `UpdateBedOccupy` | BLOCKED-JWT (`[DefaultAuthorize]`) — ghi, chờ quyết #1 (không gọi ở dot-78). KHÔNG có endpoint đọc trạng thái giường / tổng số giường trong HOSP.API hay BaseAPI — phần đọc của sơ đồ giường đi qua BaseAPI `GetsysPatiAreaList`/`GetsysWardDeptRelation` + Sett.API `InHosPatientQuery` (DONE dot-78, xem §3 SysWardBed). |

HOSP.API 5333 đã chạy lại ngày 2026-12-13 (dot-77, launcher chuẩn
`run-base-api.sh`, Release DLL) sau thời gian SHED; BFF lấy token qua
`Auth/GetToken` bằng tài khoản dịch vụ `svc-nextjs` (đã verify sống cho
`MedicineSupplier/Query`) — không tự mint, không dùng app-token AuthCenter
(`base.api` không có trong `Sys_Auth_App`).

## §3. Bảng từng controller → route Next.js → trạng thái

Cột “Tổng” = action routable (khai báo + kế thừa). Cột D/S/J/N/H = DONE / SHELL /
BLOCKED-JWT / BLOCKED-NO-API / HARD-BAN.

| Controller (.NET) | Tổng | D | S | J | N | H | Route Next.js |
|---|---:|---:|---:|---:|---:|---:|---|
| AntibioticType | 10 | 0 | 5 | 0 | 5 | 0 | `/du-lieu-co-ban/loai-khang-sinh` |
| Application | 10 | 0 | 3 | 0 | 7 | 0 | `/to-chuc/ung-dung` |
| ChargeCategory | 8 | 0 | 3 | 0 | 5 | 0 | `/thanh-toan/phan-loai-phi` — phần ĐỌC nhóm thu phí DONE dot-81 #81 qua Manage `BaseData/GetChargeCategory` (57 nhóm), trang lọc nhóm ở `/du-lieu-co-ban/danh-muc-thu-phi` |
| ClientsData | 1 | 0 | 0 | 0 | 1 | 0 | *(không có BFF — route 503 chết `/api/clients-data` đã xóa dot-1998, không caller; menu/từ điển gốc vẫn BLOCKED-NO-API)* |
| Combination | 16 | 0 | 6 | 0 | 10 | 0 | `/to-chuc/to-hop` |
| CommonLibrary | 13 | 0 | 8 | 0 | 5 | 0 | `/he-thong/thu-vien-chung` |
| Consult | 11 | 0 | 5 | 0 | 6 | 0 | `/he-thong/tu-van` |
| DataMedicalInsurance | 3 | 0 | 3 | 0 | 0 | 0 | `/thanh-toan/du-lieu-bao-hiem-y-te` |
| Demo | 3 | 0 | 3 | 0 | 0 | 0 | *(không có trang — controller rỗng, xem §4.5)* |
| Department | 11 | 0 | 4 | 0 | 7 | 0 | `/to-chuc/khoa-phong` |
| Duty | 7 | 0 | 3 | 0 | 4 | 0 | `/to-chuc/chuc-vu` |
| Error | 3 | 3 | 0 | 0 | 0 | 0 | `error.tsx` / `not-found.tsx` |
| GzybBaseInfo | 6 | 0 | 2 | 0 | 4 | 0 | `/thanh-toan/co-so-bao-hiem-y-te` |
| Home | 8 | 1 | 4 | 0 | 2 | 1 | `/` + `/chon-co-so` + `/gioi-thieu` + `/thong-bao` |
| ItemsData | 7 | 0 | 3 | 0 | 4 | 0 | `/tu-dien` |
| ItemsType | 8 | 0 | 3 | 0 | 5 | 0 | `/tu-dien/loai-tu-dien` |
| Login | 8 | 6 | 0 | 1 | 0 | 1 | `/login` |
| MedicineSupplier | 6 | 2 | 1 | 0 | 3 | 0 | `/du-lieu-co-ban/nha-cung-cap-thuoc` (+ chi tiết `[gysCode]`) — DONE dot-77 #70 (bảng + chi tiết qua HOSP.API Query); Form thêm/sửa vẫn SHELL-ghi (chờ quyết #1) |
| Module | 8 | 0 | 3 | 0 | 5 | 0 | `/to-chuc/menu` |
| ModuleButton | 11 | 0 | 3 | 0 | 8 | 0 | `/to-chuc/nut-chuc-nang` |
| Notice | 2 | 0 | 0 | 0 | 2 | 0 | `/thong-bao` (kèm panel HOSP.API BLOCKED-JWT) |
| Organize | 11 | 0 | 3 | 0 | 8 | 0 | `/to-chuc` |
| PharmacyDepartment | 11 | 0 | 5 | 0 | 6 | 0 | `/du-lieu-co-ban/khoa-duoc` |
| PharmacyWindow | 7 | 0 | 3 | 0 | 4 | 0 | `/du-lieu-co-ban/cua-so-phat-thuoc` |
| ProductCrkfs | 7 | 0 | 3 | 0 | 4 | 0 | `/san-pham/phuong-thuc-nhap-xuat` |
| ProductType | 8 | 0 | 3 | 0 | 5 | 0 | `/san-pham/loai-san-pham` |
| ProductUnit | 8 | 0 | 3 | 0 | 5 | 0 | `/san-pham/don-vi-san-pham` |
| Project | 16 | 0 | 6 | 0 | 10 | 0 | `/to-chuc/du-an` |
| Registor | 7 | 0 | 3 | 0 | 4 | 0 | `/he-thong/dang-ky-truy-cap` |
| RehabChargeClassification | 7 | 0 | 3 | 0 | 4 | 0 | `/phuc-hoi/phan-loai-phi` |
| RehabChargeItem | 8 | 0 | 3 | 0 | 5 | 0 | `/phuc-hoi/hang-muc-phi` |
| RehabChargeItemComparison | 9 | 0 | 3 | 0 | 6 | 0 | `/phuc-hoi/doi-chieu-hang-muc` |
| ReportManagement | 12 | 0 | 4 | 0 | 8 | 0 | `/he-thong/bao-cao` |
| Role | 9 | 0 | 3 | 0 | 6 | 0 | `/to-chuc/vai-tro` |
| RoleAuthorize | 4 | 0 | 3 | 0 | 1 | 0 | `/to-chuc/phan-quyen` |
| Staff | 20 | 0 | 8 | 0 | 12 | 0 | `/to-chuc/nhan-vien` |
| SysAgriInsuranceChargeCategory | 7 | 0 | 3 | 0 | 4 | 0 | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep` |
| SysChargeCategoryTypeRelation | 6 | 0 | 3 | 0 | 3 | 0 | `/thanh-toan/quan-he-phan-loai-phi` |
| SysChargeClassification | 7 | 0 | 3 | 0 | 4 | 0 | `/thanh-toan/danh-muc-phan-loai-phi` |
| SysChargeItem | 11 | 0 | 4 | 0 | 6 | 1 | `/thanh-toan/hang-muc-phi` — phần ĐỌC hạng mục thu phí DONE dot-81 #81 qua Manage `BaseData/GetChargeItemPage` (total 23949), trang `/du-lieu-co-ban/danh-muc-thu-phi` (+ `[sfxmCode]`) |
| SysDiagnosis | 11 | 0 | 5 | 0 | 6 | 0 | `/du-lieu-co-ban/chan-doan` |
| SysGlobalConfig | 6 | 0 | 3 | 0 | 3 | 0 | `/he-thong/cau-hinh-toan-cuc` |
| SysMedicalOrderFrequency | 7 | 0 | 3 | 0 | 4 | 0 | `/thanh-toan/tan-suat-y-lenh` |
| SysMedicalRecordChargeCategory | 7 | 0 | 3 | 0 | 4 | 0 | `/thanh-toan/phan-loai-phi-benh-an` |
| SysMedicine | 19 | 0 | 4 | 0 | 14 | 1 | `/du-lieu-co-ban/thuoc` — phần ĐỌC thuốc DONE dot-81 #81 qua Manage `BaseData/GetMedicinePage` (300 dòng), trang `/du-lieu-co-ban/danh-muc-thuoc` (+ `[ypCode]`); vật tư DONE-với-empty-state dot-81 qua `GetMaterialItemPage` (total 0), trang `/du-lieu-co-ban/vat-tu` |
| SysMedicineAuthority | 6 | 0 | 3 | 0 | 3 | 0 | `/thanh-toan/uy-quyen-thuoc` |
| SysMedicineAuthorityRelation | 9 | 0 | 3 | 0 | 6 | 0 | `/thanh-toan/quan-he-uy-quyen-thuoc` |
| SysMedicineClassification | 7 | 0 | 3 | 0 | 4 | 0 | `/du-lieu-co-ban/phan-loai-thuoc` |
| SysMedicineElectronicPrescription | 2 | 0 | 1 | 0 | 1 | 0 | `/du-lieu-co-ban/don-thuoc-dien-tu` |
| SysMedicineFormulation | 10 | 0 | 3 | 0 | 7 | 0 | `/du-lieu-co-ban/dang-bao-che` |
| SysMedicineStorageIOMode | 7 | 0 | 3 | 0 | 4 | 0 | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` |
| SysMedicineUnit | 7 | 0 | 3 | 0 | 4 | 0 | `/du-lieu-co-ban/don-vi-thuoc` |
| SysMedicineUsage | 7 | 0 | 3 | 0 | 4 | 0 | `/du-lieu-co-ban/cach-dung-thuoc` |
| SysNation | 6 | 0 | 3 | 0 | 3 | 0 | `/du-lieu-co-ban/dan-toc` |
| SysNationality | 6 | 0 | 3 | 0 | 3 | 0 | `/du-lieu-co-ban/quoc-tich` |
| SysTCMSyndrome | 6 | 0 | 3 | 0 | 3 | 0 | `/du-lieu-co-ban/chung-hau-dong-y` |
| SysWardBed | 8 | 2 | 1 | 0 | 4 | 0 | `/thanh-toan/giuong-benh` |
| SysWardRoom | 7 | 0 | 3 | 0 | 4 | 0 | `/thanh-toan/phong-benh` |
| User | 20 | 0 | 8 | 0 | 12 | 0 | `/to-chuc/nguoi-dung` |
| Ward | 7 | 0 | 3 | 0 | 4 | 0 | `/thanh-toan/khu-phong` |
| **Tổng** | **500** | **11** | **197** | **2** | **285** | **4** | **59 route Next.js** |

## §4. Phát hiện đối chiếu (ghi đúng trạng thái, không tự sửa logic .NET)

### 4.1. Menu động theo vai trò — khác Base Web
- HOSP **không** có menu tĩnh. Menu lấy qua `ClientsData/GetClientsDataJson`
  (action duy nhất của `ClientsDataController`) → `GetMenuList()` private →
  `SysModuleDmnService.GetMenuListByTopOrg(opr.OrganizeId, opr.RoleIdList, …)`
  đọc `Sys_Module` của **Base DB** (53 zt=1, 44 nodes — số LOOP-1000 đã verify).
- Khác 9 portal còn lại (đọc UnionDb): code gốc đã có fallback BHOSP-001 —
  `RoleIdList` session xây từ MainDB=UnionDb không khớp quyền Base nên menu rỗng
  thì re-resolve quyền trên chính Base DB
  (`ClientsDataController.cs:134-143`, `GetUserRoleList(opr.UserId, opr.OrganizeId)`).
- Sidebar Next.js là nhóm điều hướng tĩnh theo inventory (ghi rõ không phải menu
  theo vai trò); khi mở khóa JWT + `BuildLoginStatusOpr` mới thay bằng menu động thật.

### 4.2. UALogin mint trực tiếp từ Redis (giống MRMS)
- `Login/UALogin` (`LoginController.cs:67`): `access_token` CHÍNH LÀ khóa phiên SSO
  trong Redis Db 0 — đọc JSON, kiểm tra `UserId`/`UserCode`, `AddCurrent` rồi về
  `returnUrl`; token hết hạn / `SIDELINED` / JSON rỗng → về trang Login. Không gọi
  API ngoài, không tạo identity từ token chưa kiểm chứng.
- Nhận phiên SSO về Next.js ĐÃ DONE (dot-95): BFF `GET /api/auth/sso-adopt?next=...`
  (mẫu dot-84 + fix deep link dot-91) — middleware rewrite khi có cookie SSO
  (kèm header `x-adopt-next` giữ deep link), route đọc Redis `OHIS:<token>`,
  từ chối `SIDELINED`, refresh TTL 30 phút, mint session BFF. Ghi chú cũ
  "cần `GetUserInfo` (JWT), BLOCKED-JWT" là **sai** — đã đính chính trong
  vòng này (như dot-87..94).

### 4.3. Home/Default là biểu đồ thật (không phải số demo cứng)
- `Views/Home/Default.cshtml` vẽ biểu đồ đường 12 tháng từ `Home/GetVisitNum`
  (ngoại trú / nội trú), đệm `{num:0}` khi tháng thiếu số liệu; `randomScalingFactor`
  đã comment. `GetVisitNum` phân nhánh theo vai trò: `root` → null, `admin` → toàn
  top org, user → org mình (`ICommonDmnService.GetVisitNum`) → BLOCKED-NO-API.
- `Home/UserOrgChoose` + `SwithOrg`: chọn/chuyển cơ sở theo danh sách
  `GetMedicalOrganizeListByUserId`; `SwithOrg` viết lại session (vai trò theo cơ
  sở đích, cờ `IsHospAdministrator`) → BLOCKED-NO-API.
- `Home/Notice`: trang thông báo, `ViewBag.UserCode`/`OrganizeId` từ phiên.

### 4.4. HARD-BAN đã xác minh từ code
- `GetNewFieldUniqueValue` ghi DB Sett live (sinh số chứng từ) — cùng quyết định
  đợt 2 (Base Web).
- `YibaoUploadApi` (SysChargeItem + SysMedicine) gọi API BHYT ngoài — mới phát
  hiện ở vòng này, không có ở Base Web.
- `GetAuthCode` captcha tắt → 404 (kế thừa `LoginBaseController`, giống mọi portal).

### 4.5. DemoController rỗng, ProjectController thiếu view
- `DemoController : ControllerBase` **không có action nào** tự viết; chỉ kế thừa
  `Index`/`Form`/`Details` — nhưng có `Views/Demo/Index.cshtml` +
  `Form.cshtml` mồ côi. Không dựng trang Next.js riêng cho Demo (ghi rõ, không bịa route).
- `ProjectController` có 3 action trả `View()` (`ProjectType`, `ProjectTypeForm`,
  `ProjectTypeChildForm`) nhưng **không có file `.cshtml` nào** cho Project trong
  toàn cây HOSP → bản .NET lỗi lookup view. Trang Next.js `/to-chuc/du-an` vẫn
  dựng khung theo action gốc và ghi rõ khiếm khuyết này.

### 4.6. 57 action kế thừa không có view cùng tên
Chủ yếu là `Details` (chỉ 7 controller có `Details.cshtml`: Organize, Department,
Module, ModuleButton, Role, Staff, User) và `Index`/`Form` của: AntibioticType
(3 — view thật là `AntibioticTypeQuerry`/`AntibioticTypeSettingForm`),
Combination (`Form`/`Details`), CommonLibrary (`Form`/`Details`), Consult
(`Form`/`Details`), DataMedicalInsurance (`Form`/`Details`), Demo (`Details`),
Project (`Index`/`Form`/`Details`), RoleAuthorize (`Index`/`Form`/`Details`),
SysMedicine (`Form`/`Details`). Đã tính vào SHELL theo base class (cùng phương
pháp các vòng trước) nhưng ghi rõ: gọi các action này trong .NET sẽ lỗi view.

### 4.7. 12 class controller tồn tại ở 2 file (mirror Areas ↔ Controllers)
`SysMedicineClassification`, `SysMedicineFormulation`, `SysMedicineUnit`,
`SysMedicineUsage`, `SysDiagnosis`, `SysTCMSyndrome`, `Duty`, `ItemsType`,
`SysNation`, `SysNationality`, `ItemsData`, `Organize` — mỗi class có 1 file
trong `Areas/*/Controllers/` và 1 file trong `Controllers/` (cùng tên class,
action gần như trùng nhau; ví dụ `OrganizeController` Areas có thêm
`GetAuthOrganizeList`, `ItemsDataController` hai file khác nhau ở `GetSelectJson`).
Inventory đếm theo **class duy nhất** (60), không nhân đôi route. Hành vi route
thực tế phụ thuộc area routing của .NET — không tự kết luận file nào thắng.

### 4.8. Deferred từ LOOP-1000 (không tự quyết, không tự sửa)
- **K10-03** — lưới tổ chức (`Organize`) 0 dòng (chờ quyết BA/PM).
- **K10-06** — thiếu bảng `xt_sffl` (vendor DDL — `RehabChargeItem/GetsfflBindSelect`
  không có dữ liệu nguồn).
- **K4-05** — `PurchasePlan:96` là dòng user-code của portal PDS (không phải HOSP),
  ghi ở đây để khỏi nhầm là mục HOSP.
- Các fix K10-01/02/04/05 đã DONE trên .NET (login bg, Staff grid, Role banner,
  Role/Form tràn) — portal Next.js không cần port các fix CSS đó.

### 4.9. Điểm khác Base Web cần nhớ khi đọc code
- HOSP có riêng `GetWebClientIp` (Base Web không có), `ReturnSSOHome` riêng,
  `Home/GetVisitNum` + `GetNewFieldUniqueValue` (Base Web cũng có 2 action này).
- HOSP có `SysGlobalConfig`, `Application`, `Module`/`ModuleButton`,
  `RoleAuthorize/GetPermissionTree` đầy đủ; Base Web chỉ có 21 file controller.
- HOSP **không** có `GetModuleDataJson` (chỉ SSO có); menu lấy qua
  `GetClientsDataJson` như §4.1.
- Không có action đổi mật khẩu cho user tự đổi (`User/RevisePassword` là đổi
  mật khẩu quản trị + `SubmitPersonalPassword` đổi mật khẩu cá nhân — cả hai đều
  BLOCKED-NO-API, không có form đổi mật khẩu riêng như portal khác).

## §5. Route Next.js đã làm (59 route)

- Core (5): `/login`, `/` (dashboard), `/gioi-thieu` (DONE tĩnh),
  `/chon-co-so`, `/thong-bao`.
- Tổ chức (12), Từ điển (2), Dữ liệu cơ bản (15), Thanh toán (14),
  Phục hồi (3), Sản phẩm (3), Hệ thống (5) — xem `src/components/Shell.tsx`.
- Mọi trang shell: form đúng tên field gốc (trích từ `Form.cshtml` tương ứng;
  11 trang có `formNote` ghi rõ thay vì bịa tên trường: Phân quyền vai trò
  (chỉ có `GetPermissionTree(roleId)`), Tổ hợp, Dự án, Thuốc, Loại kháng sinh,
  Đơn thuốc điện tử, Quan hệ ủy quyền thuốc, Dữ liệu BHYT, Cơ sở BHYT,
  Thư viện dùng chung, Hội chẩn).
- Không có trang Demo (xem §4.5). Không nút giả, không số liệu giả.

## §6. BFF (chỉ endpoint AllowAnonymous đã verify + route 503 trạng thái thật)

| Route BFF | Nguồn .NET | Trạng thái live |
|---|---|---|
| `POST /api/auth/login` | BaseAPI `CheckPwd` (AppId `newtouch.base.web`) | DONE — 200 khi đúng mật khẩu |
| `GET /api/auth/session`, `POST /api/auth/logout` | Session BFF httpOnly, sliding 30 phút | DONE |
| `GET /api/drug-usage`, `GET /api/drug-formulations` | `GetMediUsageList`, `GetDrugFormulationUsageList` | DONE — dữ liệu thật (43 / 36 mục) |
| `GET /api/danh-muc/khu-benh` | BaseAPI `GetsysPatiAreaList` (app-token His.NextJS → HIS.BaseAPI) | DONE dot-78 — dữ liệu thật (3 khu) |
| `GET /api/danh-muc/thuoc`, `GET /api/danh-muc/thuoc/[ypCode]` | WebAPI.Manage `BaseData/GetMedicinePage` (app-token PDS → API.Manage; queryParams.ypdm cho chi tiết) | DONE dot-81 — dữ liệu thật (total 300; "Hong hoa" → 1 dòng, lsj 0.684) |
| `GET /api/danh-muc/nhom-thu-phi` | WebAPI.Manage `BaseData/GetChargeCategory` (app-token PDS → API.Manage) | DONE dot-81 — dữ liệu thật (57 nhóm) |
| `GET /api/danh-muc/thu-phi`, `GET /api/danh-muc/thu-phi/[sfxmCode]` | WebAPI.Manage `BaseData/GetChargeItemPage` (app-token PDS → API.Manage; lọc nhóm qua queryParams.code) | DONE dot-81 — dữ liệu thật (total 23949; "门诊" → 72; nhóm 104 → 0 dòng thật) |
| `GET /api/danh-muc/vat-tu` | WebAPI.Manage `BaseData/GetMaterialItemPage` (app-token PDS → API.Manage) | DONE dot-81 — dữ liệu thật rỗng (total 0, sfdlCode=18; empty-state) |
| `GET /api/danh-muc/khu-theo-khoa` | BaseAPI `GetsysWardDeptRelation` (app-token His.NextJS → HIS.BaseAPI) | DONE dot-78 — dữ liệu thật (4 dòng; không lọc DeptId — lệch vendor) |
| `GET /api/noi-tru/benh-nhan` | Sett.API `InHosPatientQuery` (tokenless) | DONE dot-78 — dữ liệu thật (demo 1 BN zyh 01000, giường 01; 40004 → rỗng) |
| `GET /api/connection-status` | Probe live 5 endpoint JWT | DONE — 200, 5/5 blocked với lỗi 401 thật |
| `GET /api/menu` | `POST api/system/GetMenuList` | 503 BLOCKED-JWT (không cookie → 401) |
| `GET /api/hosp/notice` | HOSP.API `Notice/Get` `[DefaultAuthorize]` | 503 BLOCKED-JWT |
| `GET /api/visit-num` | `Home/GetVisitNum` | 503 BLOCKED-NO-API |
| `GET /api/applications` | `Application/GetGridJson` | 503 BLOCKED-NO-API |
| *(đã xóa dot-1998)* `GET /api/clients-data`, `GET /api/hosp/organize`, `GET /api/hosp/staff` | `ClientsData/GetClientsDataJson`, `Organize/GetTreeGridJson`, `Staff/GetGridJson` | Route 503 BLOCKED-NO-API chết, không caller — đã gỡ; tổ chức/nhân viên đọc thật qua BaseCrudClient (`Organize_GetTreeGridJson`/`Staff_GetGridJson`), K10-03 vẫn ghi ở §4 |

## §7. DOD §5 — trạng thái vòng đợt 4 (phạm vi hạn chế)

- [x] Route inventory đối chiếu đủ code gốc (500 action, 60 class, 184 view).
- [x] BFF chỉ cho endpoint AllowAnonymous đã verify; vùng JWT/NO-API hiển thị trạng thái thật.
- [x] UI shell 59 trang, đủ trạng thái loading/empty/error/success, responsive, a11y cơ bản, không tràn ngang (đo ở báo cáo vòng).
- [x] Lint + typecheck + unit + E2E + build pass (bằng chứng ở báo cáo vòng).
- [ ] Dữ liệu quản trị thật — **chưa đạt**: cần JWT (credential app nội bộ + AuthCenter) và/hoặc endpoint mới cho dữ liệu domain HOSP.
- [ ] UAT user + cutover — **chưa đạt** (phạm vi hạn chế, không cutover).
