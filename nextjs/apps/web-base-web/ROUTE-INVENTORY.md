# ROUTE INVENTORY — Base Web / Quản trị dữ liệu cơ sở (Next.js đợt 2, phạm vi hạn chế)

- **Ngày lập:** 2026-12-11
- **Nguồn đối chiếu:** `~/workspace/openhis-core/Newtouch.HIS.Base/Newtouch.HIS.Base.Web`
  (port .NET 5238 — **đang SHED, chỉ đọc**), framework web dùng chung
  (`NewtouchHIS.Framework.Web` — các `*BaseController` trong `Newtouch.HIS.SSO`),
  BaseAPI (`HIS.BaseAPI`, port 7001),
  `Newtouch.HIS.Base.Web/appsettings.json` (`AppId: BASE.BASE`,
  `Top_OrganizeId: 6d5752a7-234a-403e-aa1c-df8b45d3469f`,
  `Is_CheckChkCode: false`, `LoginFailedTimesLimit_Count: 3`,
  `EnableMultipleLoginLimit: true`, `MultipleLoginLimit_Count: 10`,
  `LoginStatusKeepMinute: 100`).
- **Số liệu đo thật từ repo (sửa plan §2 — plan đã sai 2 lần trước):**
  plan ghi Base HOSP + Base Web “chung 72 controllers / 184 views”. Đếm thật:
  - **Base Web: 21 file controller** (20 concrete + `ControllerBase` abstract) —
    **không phải 72**; 72 là số đếm gộp cả 2 project (và cũng không khớp: HOSP có
    52 file, Web có 21 file, trùng tên 21 file — tổng distinct 52).
  - **Base Web: 51 file `.cshtml`** (đếm bằng `find Views -name '*.cshtml' | wc -l`) —
    **không phải 184**; 184 là con số gần đúng của HOSP (131) + Web (51) = 182,
    còn toàn cây `Newtouch.HIS.Base` có 235 file `.cshtml`.
  - **131 action** public routable (xem bảng dưới — gồm action kế thừa `Index` /
    `Form` / `Details` từ `BaseController`/`OrgControllerBase`/`ControllerBase`
    mà controller con dùng được; các method `[NonAction]`/helper không tính).
  - **26 endpoint BaseAPI** mà Base Web dùng tới (chỉ 3 AllowAnonymous dùng được;
    còn lại probe JWT — xem §3). Khác SSO: dữ liệu danh mục Base Web KHÔNG có
    endpoint BaseAPI tương đương — toàn bộ đọc repository/domain service trực tiếp
    trong Base Web 5238 (BLOCKED-NO-API).
- **Nguyên tắc:** không bịa route. Route nào chưa có dữ liệu thật thì ghi rõ
  trạng thái chặn + điều kiện mở khóa, không mock số liệu, không trang trống.

## 0. Trạng thái dùng chung

| Ký hiệu | Nghĩa | Điều kiện mở khóa |
|---|---|---|
| DONE | Làm được thật, đã verify live qua BFF → BaseAPI .NET | — |
| SHELL | UI shell Next.js đã có (đủ loading/empty/error/success, không nút giả); dữ liệu thật chưa về được | Theo từng dòng dưới |
| BLOCKED-JWT | Dữ liệu cần JWT BaseAPI hoặc token AuthCenter; BFF không tự mint JWT, không đoán credential | User quyết “internal-client credential source” (chờ từ 2026-10-27) + chạy lại AuthCenter 8015/8016 |
| BLOCKED-NO-API | Dữ liệu nằm ở DB qua repository/domain service của Base Web .NET 5238, không có endpoint API nào cho BFF gọi | Thêm endpoint (BaseAPI hoặc API riêng) cho dữ liệu đó, hoặc giữ trang đó ở bản .NET |
| HARD-BAN | Bản .NET gốc cũng không làm được / cấm làm | Không mở |

**Đã verify live ở Phase 0 + P1/P2 (cùng đường BaseAPI):**
`POST /api/login/CheckPwd` → 200, `code 10000`, `userId b245a633-1976-4dae-9153-58afed9d2b70`,
`account 000000`; sai mật khẩu → `code 40004` “Mật khẩu không đúng, vui lòng nhập lại”.
`GetMediUsageList` / `GetDrugFormulationUsageList` (AllowAnonymous) dùng được.
`GetMenuList`, `GetUserInfo`, `OrgList`, `GetsysDepartList`, `GetSysUserPage`,
`GetRegAppList` không JWT → 401 “Xác thực token thất bại”.
**AppId BFF của portal này là `BASE.BASE`** (đọc trong
`Newtouch.HIS.Base.Web/appsettings.json`, `BusinessConfig.AppId`).

**Lưu ý:** Base Web không có luồng nghiệp vụ nào dùng tới `GetMediUsageList` /
`GetDrugFormulationUsageList`. Hai endpoint này chỉ dùng ở trang chủ làm
**dữ liệu tham chiếu thật** chứng minh BFF → BaseAPI còn sống (theo mẫu
web-sample / web-mrqc / web-sso), ghi rõ nhãn — không phải số liệu Base Web.

## 1. Tách Base Web khỏi Base HOSP — đối chiếu bằng code

Base HOSP (5233) và Base Web (5238) là **2 project riêng** (không phải 1 project
chung như plan §2 viết): `Newtouch.HIS.Base.HOSP.Web` (52 file controller,
131 view) vs `Newtouch.HIS.Base.Web` (21 file controller, 51 view). Phần giao
nhau là 21 file trùng tên (ClientsData/Home/Login + 5 Pharmacy + 2 Rehab +
2 Settlement + 8 Sys + ControllerBase) — nhưng **nội dung không giống hệt**:
Base Web có thêm `ApplicationController`, `SysGlobalConfigController`,
`SysMedicineStorageIOModeController` mà HOSP không có; HOSP có thêm 31
controller mà Web không có (User, Role, Staff, Department, Module, Ward,
SysMedicine, ChargeCategory...). **Portal này chỉ port đúng 21 file của Web.**

| Phân biệt | Base Web 5238 | Base HOSP 5233 |
|---|---|---|
| Menu | **STATIC hardcode** trong `Views/Home/Index.cshtml`, `data-loadnavtree='false'`, không lọc DB/quyền | Động qua `GetMenuList` (`data-loadnavtree` theo `IsRoot`), 44 node |
| Home/Index | Redirect về `/Login/Index` nếu `OperatorProvider.GetCurrent()` null | Tương tự nhưng menu nạp từ DB |
| Login | Có `UALogin` + `ReturnSSOHome`, **không có** `GetWebClientIp` | Có thêm `GetWebClientIp` |
| Controller riêng | Application, SysGlobalConfig, SysMedicineStorageIOMode | User, Role, Staff, Department, Module, Ward, SysMedicine, ChargeCategory, Notice, Error, ReportManagement... |
| AppId | `BASE.BASE` | (xem inventory Base HOSP — không thuộc phạm vi này) |

**Menu tĩnh đo thật từ code (sửa ghi nhớ cũ “6 nhóm”): chỉ có 3 nhóm** —
`Quản trị hệ thống` (1 mục: Quản lý từ điển), `Tổ chức` (1 mục: Quản lý cơ sở),
`Dữ liệu cơ bản` (10 mục). Các `<span>` “Người liên hệ / Hợp đồng / Sản phẩm /
Khách hàng” trong file là code **comment Razor `@* ... *@`** (menu mẫu đã tắt),
không phải nhóm thật. Đây là vendor design, không phải defect — giữ nguyên hành vi.

**Phát hiện đối chiếu:**
- `Organize/Applications.cshtml` TỒN TẠI nhưng **không có action nào** trong
  `OrganizeController` trả về nó (grep toàn repo = 0 tham chiếu) — view mồ côi.
  Trang Next.js `/co-so/ung-dung` giữ route để đối chiếu đủ, dùng dữ liệu của
  action gần nhất (`GetAuthOrganizeList`).
- `Details` chỉ có view cho `Organize` (`Views/Organize/Details.cshtml`); 16
  controller còn lại có action `Details` kế thừa nhưng **không có view** (gọi sẽ
  lỗi thiếu view ở .NET) — ghi riêng ở §4, không tạo trang Next.js cho 16 action này.
- `Home/GetNewFieldUniqueValue` **HARD-BAN**: ghi vào live Sett DB qua
  `EFDBBaseFuncHelper` (sinh số chứng từ) — không bao giờ gọi như probe đọc.
- `LoginController` kế thừa `LoginBaseController`: `Index` (override, xóa cookie
  `LoginFromFlag`), `CheckLogin`, `GetAuthCode`, `OutLogin`, `GetUALoginAddres`
  là action kế thừa; `UALogin` + `ReturnSSOHome` là action riêng của Base Web.
- `Home/Index` có guard null-opr (redirect `/Login/Index`); `Home/GetVisitNum`
  phân nhánh theo `UserCode`: `root` → null, `admin` → toàn top org, còn lại →
  org của mình; thiếu org thì ném `FailedCodeException`.

## 2. Root controllers — `Newtouch.HIS.Base.Web/Controllers`

### 2.1 `LoginController` (`[HandlerLogin]`, kế thừa `LoginBaseController`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GET Login/Index` | `/login` | **DONE** | Form đăng nhập → BFF `POST /api/auth/login` → BaseAPI `CheckPwd` (AllowAnonymous, AppId `BASE.BASE`). Sai mật khẩu trả đúng thông điệp .NET 40004. Session BFF httpOnly, sliding 30 phút (chỉ danh tính đã verify Id/Account/TopOrganizeId — không bịa vai trò/khoa vì `BuildLoginStatusOpr` cần JWT). Không captcha (xem #5). |
| 2 | `GET Login/GetAuthCode` | — (không route) | **HARD-BAN** | Captcha đang TẮT (`Is_CheckChkCode=false` ở appsettings Base Web); code .NET trả 404 khi tắt. Không bật lại captcha trong portal mới. |
| 3 | `POST Login/CheckLogin` | BFF `POST /api/auth/login` | **DONE** | Xem #1. Gốc còn gọi `BuildLoginStatusOpr` sau CheckPwd — bước này BLOCKED-JWT nên BFF bỏ qua, ghi rõ trong session (xem `src/lib/session.ts`). |
| 4 | `GET Login/OutLogin` | BFF `POST /api/auth/logout` + nút Đăng xuất | **DONE** | Xóa session BFF + cookie. Lưu ý: chỉ hết phiên portal này; phiên SSO .NET 5208 của các portal khác giữ nguyên (ghi rõ ở form login). |
| 5 | `GET Login/UALogin?access_token=&returnUrl=` | — (không route nhận phiên) | **DONE** (dot-96) | Base Web CÓ action UALogin (đọc token SSO trực tiếp từ Redis + `AddCurrent`; token hết hạn / `SIDELINED` / JSON rỗng → về Login). ĐÃ DONE (dot-96): nhận phiên SSO đã đăng nhập qua BFF `GET /api/auth/sso-adopt?next=...` (mẫu dot-84 + fix deep link dot-91): middleware rewrite khi có cookie SSO (kèm header `x-adopt-next` giữ deep link), route đọc Redis `OHIS:<token>`, từ chối `SIDELINED`, refresh TTL 30 phút, mint session BFF. Ghi chú cũ "cần `GetUserInfo` (JWT), BLOCKED-JWT" là **sai** — đã đính chính trong vòng này (như dot-87..95). |
| 6 | `GET Login/GetUALoginAddres?appId=` | — (không route riêng) | **BLOCKED-JWT** | Kế thừa `LoginBaseController`: trả địa chỉ `Login/UALogin?access_token=` của portal đích. Cần token SSO đang sống + `GetUserInfo` (JWT). |
| 7 | `GET Login/ReturnSSOHome` | BFF `POST /api/auth/logout` + link về SSO .NET 5208 | **DONE** | Gốc: ghi log thoát, xóa cookie `LoginFlag`, redirect về `SSOHomeHost` trong cấu hình (appsettings Base Web không đặt `SSOHomeHost` → fallback về `/Login/Index`). Portal mới: đăng xuất BFF + link về `http://127.0.0.1:5208/Login/Index`. |

### 2.2 `HomeController` (`: Controller`, `[HandlerLogin]` đã bỏ — xem comment NX16-001 trong code)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 8 | `GET Home/Index` | `/` (trang chủ, khung shell) | **DONE** (shell + tổng quan) | Khung shell với menu tĩnh 3 nhóm + trang tổng quan (xem #9–#11). Guard null-opr redirect về Login giữ đúng hành vi .NET. |
| 9 | `GET Home/Default` | `/` (nội dung trang chủ) | **SHELL** | Trang tổng quan trong iframe của khung Home: biểu đồ đường 12 tháng số người khám (ngoại trú/nội trú) qua `GetVisitNum` (#10) + link điều hướng các trang danh mục. Biểu đồ BLOCKED-NO-API nên trang chủ hiển thị panel chặn thật, không vẽ số bịa. |
| 10 | `GET Home/About` | `/gioi-thieu` | **DONE** (tĩnh) | Trang tĩnh giới thiệu framework Newtouch (Apache 2.0) — không có dữ liệu máy chủ. |
| 11 | `GET Home/GetVisitNum` | BFF `GET /api/visit-num` | **BLOCKED-NO-API** | Qua `ICommonDmnService.GetVisitNum` (Base Web 5238). BFF trả 503 BLOCKED-NO-API với lý do thật. |
| 12 | `Home/GetNewFieldUniqueValue` | — (không route, không BFF) | **HARD-BAN** | GHI vào live Sett DB (`EFDBBaseFuncHelper.GetNewFieldUniqueValue`) — không bao giờ gọi như probe đọc. |

### 2.3 `ClientsDataController` (`: Controller`)

| # | Action .NET | Route Next.js / BFF | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 13 | `GET ClientsData/GetClientsDataJson` | — (không route; BFF 503 đã gỡ dot-1999) | **BLOCKED-NO-API** | Trả từ điển (kể cả vô hiệu) + top org qua repository trực tiếp của Base Web 5238 (`ISysItemsRepository` / `ISysItemsDetailRepository` / `ISysModuleDmnService` / `ISysOrganizeRepository` / `ISysDepartmentRepository`). Không có endpoint BaseAPI tương đương và caller UI trong portal = 0, nên BFF `GET /api/clients-data` chỉ trả 503 chết đã bị gỡ (dot-1999) thay vì giữ route giả; action .NET vẫn chưa chuyển đổi — mở khóa cần API thật + caller thật. Lưu ý: Base Web **không có** `GetAsyncClientsDataJson` như SSO. |

## 3. Các controller danh mục (kế thừa `ControllerBase` → `Index`/`Form`/`Details`)

Mỗi controller dưới đây đều có `Index` + `Form` kế thừa từ `BaseController`
(trả `View()` — có đủ file `.cshtml` tương ứng) và `Details` kế thừa từ
`ControllerBase` (chỉ `Organize` có view). Dữ liệu (grid/form/lưu/xóa) đều đọc
repository/domain service trực tiếp trong Base Web 5238 — **BLOCKED-NO-API**,
không có endpoint BaseAPI tương đương. Trang Next.js cho mỗi controller gồm:
bảng trạng thái chặn + form đúng trường gốc (`Form.cshtml`) với submit hiện
trạng thái chặn thật (không ghi giả).

### 3.1 Nhóm “Quản trị hệ thống” + “Tổ chức” (menu tĩnh)

| # | Controller .NET | Route Next.js | Trạng thái | Trường form gốc (`Form.cshtml`) |
|---|---|---|---|---|
| 14 | `ItemsData` — Quản lý từ điển | `/tu-dien` | **SHELL** (Index + Form); GetSelectJson/GetGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | Code, Name, Description, px, zt |
| 15 | `ItemsType` — Loại từ điển | gộp vào `/tu-dien` (cây loại) | **SHELL** (Index + Form); GetTreeSelectJson/GetTreeJson/GetTreeGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | Code, Name, Description, ParentId, px, zt |
| 16 | `Organize` — Quản lý cơ sở | `/co-so` (+ `/co-so/chi-tiet`, `/co-so/ung-dung`) | **SHELL** (Index + Form + Details); GetGridJson/GetFormJson/SubmitForm/GetAuthOrganizeList **BLOCKED-NO-API** | Name, ShortName, Code, CategoryCode, ParentId, TopOrganizeId, Address, TelePhone, Email, Fax, WeChat, Description, px, zt |
| 17 | `Application` — Ứng dụng hệ thống (không có trong menu tĩnh) | `/ung-dung` (+ `/ung-dung/co-so`) | **SHELL** (Index + Form + Organizes); GetGridJson/GetFormJson/SubmitForm/UpdateAuthOrganizeList/AuthAllOrganize/AuthCancelAllOrganize **BLOCKED-NO-API** | Host, Id, Name, zt |

### 3.2 Nhóm “Dữ liệu cơ bản” (menu tĩnh, 10 mục)

| # | Controller .NET | Route Next.js | Trạng thái | Trường form gốc |
|---|---|---|---|---|
| 18 | `SysMedicineUnit` — Đơn vị thuốc | `/du-lieu-co-ban/don-vi-thuoc` | **SHELL**; GetGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | ypdwCode, ypdwmc, px, zt |
| 19 | `SysMedicineFormulation` — Dạng bào chế thuốc | `/du-lieu-co-ban/dang-bao-che` (+ `/du-lieu-co-ban/dang-bao-che/lien-he-cach-dung`) | **SHELL**; GetGridJson/GetFormJson/submitForm/GetDosageTree/submitUsage **BLOCKED-NO-API** | jxCode, jxmc, px, py, zt |
| 20 | `SysMedicineUsage` — Cách dùng thuốc | `/du-lieu-co-ban/cach-dung-thuoc` | **SHELL**; GetGridJson/GetFormJson/SubmitForm/DeleteForm **BLOCKED-NO-API** | yfCode, yfmc, py, zt |
| 21 | `SysMedicineClassification` — Phân loại thuốc | `/du-lieu-co-ban/phan-loai-thuoc` | **SHELL**; GetListSelectJson/GetGridJson/GetFormJson/submitForm **BLOCKED-NO-API** | ypflCode, ypflmc, bz, px, py, zt |
| 22 | `Duty` — Vị trí hệ thống | `/du-lieu-co-ban/vi-tri` | **SHELL**; GetGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | Code, Name, Description, px, zt |
| 23 | `SysDiagnosis` — Chẩn đoán hệ thống | `/du-lieu-co-ban/chan-doan` | **SHELL**; GetGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | zdCode, zdmc, zdlx, icd10, icd10fjm, py, wb, px, zt |
| 24 | `SysNationality` — Quốc tịch hệ thống | `/du-lieu-co-ban/quoc-tich` | **SHELL**; GetGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | gjCode, gjmc, px, py, zt |
| 25 | `SysNation` — Dân tộc hệ thống | `/du-lieu-co-ban/dan-toc` | **SHELL**; GetGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | mzCode, mzmc, px, py, zt |
| 26 | `SysMedicineStorageIOMode` — Phương thức nhập/xuất thuốc | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | **SHELL**; GetGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | crkfsCode, crkfsmc, crkbz, px, zt |
| 27 | `SysTCMSyndrome` — Chứng hậu Đông y | `/du-lieu-co-ban/chung-hau-dong-y` | **SHELL**; GetGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | zhCode, zhmc, py, wb, px, zt |

Ghi chú #19/#20: dữ liệu THẬT dạng bào chế ↔ cách dùng đã hiển thị ở trang chủ
qua BaseAPI `GetDrugFormulationUsageList` / `GetMediUsageList` (AllowAnonymous,
dữ liệu tham chiếu) — nhưng bảng quản trị thêm/sửa/xóa và thao tác liên hệ
(`CorrelationUsage`: `GetDosageTree` + `submitUsage`) vẫn BLOCKED-NO-API vì ghi
qua repo Base Web.

### 3.3 Ngoài menu tĩnh (có trong code, không có trong menu)

| # | Controller .NET | Route Next.js | Trạng thái | Trường form gốc |
|---|---|---|---|---|
| 28 | `SysGlobalConfig` — Cấu hình toàn cục | `/cau-hinh-toan-cuc` | **SHELL**; GetGridJson/GetFormJson/SubmitForm **BLOCKED-NO-API** | Code, Name, Value, Memo, px, zt |
| 29 | `RehabChargeClassification` — Phân loại phí phục hồi | `/phuc-hoi/phan-loai-phi` | **SHELL**; GetRehabChargeClassificationList/GetFormJson/SubmitForm/DeleteForm **BLOCKED-NO-API** | Code, Name, py, zt |
| 30 | `RehabChargeItem` — Khoản thu phục hồi | `/phuc-hoi/khoan-thu` | **SHELL**; GetsfflBindSelect/GetRehabChargeItemList/GetFormJson/SubmitForm/DeleteForm **BLOCKED-NO-API** | Code, Name, py, sfflCode, zt |

### 3.4 Action `Details` kế thừa — chỉ `Organize` có view

`ControllerBase.Details()` (virtual, trả `View()`) áp dụng cho cả 17 controller
kế thừa. Chỉ `Organize` có `Views/Organize/Details.cshtml` → trang
`/co-so/chi-tiet` (**SHELL**). 16 action còn lại (SysMedicineUnit,
SysMedicineFormulation, SysMedicineUsage, SysMedicineClassification, Duty,
SysDiagnosis, SysNationality, SysNation, SysMedicineStorageIOMode,
SysTCMSyndrome, ItemsData, ItemsType, Application, SysGlobalConfig,
RehabChargeClassification, RehabChargeItem) **không có view** — gọi ở .NET sẽ
lỗi thiếu view; không tạo trang Next.js cho 16 action này (ghi rõ ở §4).

## 4. Tổng kết đếm

| Nhóm | Số lượng | DONE | SHELL | BLOCKED-JWT | BLOCKED-NO-API | HARD-BAN | Không view |
|---|---:|---:|---:|---:|---:|---:|---:|
| Action Web (controller Base Web) | 131 | 7 (#1, #3, #4, #5, #7, #8, #10) | 38 (17 Index + 17 Form + #9, #16-Details, #17-Organizes, #19-CorrelationUsage) | 1 (#6) | 67 (#11, #13 + 65 action dữ liệu) | 2 (#2, #12) | 16 (Details không view, §3.4) |
| Endpoint BaseAPI (Base Web dùng tới) | 26 | 3 (B1, B23, B24) | 0 | 23 | 0 | 0 | — |
| View `.cshtml` | 51 file (21 trang + 17 Form + 4 phụ + 7 Shared + 2 cấu hình) | — | — | — | — | — | — |

Kiểm tra tổng: 7 + 38 + 1 + 67 + 2 + 16 = 131 ✓ (80 action khai báo tường minh
+ 51 action kế thừa Index/Form/Details của 17 controller).

**Kết luận phạm vi đợt 2 hạn chế:** portal làm được thật login (AppId `BASE.BASE`) +
trang chủ tổng quan (menu tĩnh 3 nhóm + dữ liệu tham chiếu thật + probe trạng thái
kết nối live) + trang tĩnh giới thiệu + 21 trang shell danh mục (đủ trạng thái
chặn, form đúng trường gốc, không nút giả) + BFF probe/blocked cho các endpoint
chưa mở. Toàn bộ dữ liệu danh mục (từ điển, cơ sở, ứng dụng, cấu hình, thuốc,
phục hồi, chẩn đoán, biểu đồ lượt khám, dữ liệu client) chặn ở “không có endpoint
API” (đọc repository/domain service trực tiếp trong Base Web 5238); toàn bộ dữ
liệu có phân quyền (menu/vai trò, tổ chức/khoa/người dùng) chặn
ở JWT/AuthCenter; nhận phiên SSO đã DONE (dot-96, xem #5). Không có đường nào làm được thật trong đợt 2 mà không vi phạm
blocker (không tự mint JWT, không đoán credential, không ghi/đọc trực tiếp DB
từ BFF, không gọi `GetNewFieldUniqueValue`, không động Base Web .NET đang SHED).
Mở khóa cần, theo thứ tự: (1) user quyết credential app nội bộ + chạy lại
AuthCenter 8015/8016 → mở BLOCKED-JWT (kèm `BuildLoginStatusOpr` để có vai trò);
(2) thêm endpoint cho dữ liệu danh mục Base Web (từ điển, cơ sở, thuốc, phục hồi,
chẩn đoán, lượt khám, dữ liệu client) hoặc giữ các trang đó ở bản .NET → mở
BLOCKED-NO-API.

## 5. BaseAPI — `HIS.BaseAPI` (port 7001) mà Base Web dùng tới

Global `AuthorizeFilter` (`HIS.BaseAPI/Program.cs:29`): mọi controller mặc định
yêu cầu JWT Bearer, trừ `[AllowAnonymous]`. Danh sách này giống SSO (P2) vì
cùng đường login + probe; khác ở chỗ Base Web không dùng `GetClientsDataJson`
kiểu SSO và không có endpoint riêng cho dữ liệu danh mục của nó.

| # | Endpoint | Trạng thái | Ghi chú |
|---|---|---|---|
| B1 | `POST api/login/CheckPwd` `[AllowAnonymous]` | **DONE** | Login BFF (AppId `BASE.BASE`). |
| B2 | `POST api/login/BuildLoginStatusOpr` | **BLOCKED-JWT** | Lấy `OperatorModel` đầy đủ (vai trò/khoa) sau CheckPwd — session BFF vì vậy chỉ có danh tính CheckPwd. |
| B3 | `POST api/login/GetUserInfo` | **BLOCKED-JWT** | Xác thực token SSO (`UALoginBO.access_token`) — chìa khóa nhận phiên SSO về Next.js (Base Web CÓ action UALogin). |
| B4 | `POST api/organize/OrgList` | **BLOCKED-JWT** | Tổ chức. Probe ở `/api/connection-status`. |
| B5 | `POST api/organize/GetsysStaffDutyList` | **BLOCKED-JWT** | Nhân sự theo nhiệm vụ. |
| B6 | `POST api/organize/GetsysDepartList` | **BLOCKED-JWT** | Khoa/phòng. Probe ở `/api/connection-status`. |
| B7 | `POST api/organize/GetsysPatiAreaList` | **BLOCKED-JWT** | Khu bệnh. |
| B8 | `POST api/organize/GetsysMajorClassList` | **BLOCKED-JWT** | Nhóm lớn. |
| B9 | `POST api/organize/GetStaffByDutyCode` | **BLOCKED-JWT** | Nhân sự theo mã nhiệm vụ. |
| B10 | `POST api/organize/GetsysPatientNatureList` | **BLOCKED-JWT** | Tính chất bệnh nhân. |
| B11 | `POST api/organize/GetsysWardDeptRelation` | **BLOCKED-JWT** | Quan hệ khu–khoa. |
| B12 | `POST api/organize/GetSysFailedCodeMessageMapList` | **BLOCKED-JWT** | Mã lỗi. |
| B13 | `POST api/sysuser/GetSysUserPage` | **BLOCKED-JWT** | Trang người dùng. Probe ở `/api/connection-status`. |
| B14 | `POST api/sysuser/GetOrgUserTreeWithDept` | **BLOCKED-JWT** | Cây org+khoa+user. |
| B15 | `POST api/system/GetMenuList` | **BLOCKED-JWT** | Menu theo vai trò. Lưu ý: ngoài JWT còn yêu cầu `OrganizeId` + `RoleIdList` không rỗng — session BFF hiện không có vai trò nên kể cả khi có JWT vẫn cần `BuildLoginStatusOpr` trước. Probe ở `/api/connection-status` + BFF `/api/menu`. |
| B16 | `POST api/system/GetAppMenuList` | **BLOCKED-JWT** | Menu theo ứng dụng. |
| B17 | `POST api/system/GetMenuListbyAppId` | **BLOCKED-JWT** | Menu hệ thống theo AppId. |
| B18 | `POST api/system/GetItemDetailsList` | **BLOCKED-JWT** | Từ điển hệ thống. |
| B19 | `POST api/system/GetsysNationalityList` | **BLOCKED-JWT** | Quốc tịch. |
| B20 | `POST api/system/GetsysNationList` | **BLOCKED-JWT** | Dân tộc. |
| B21 | `POST api/system/GetSysForCashPayList` | **BLOCKED-JWT** | Phương thức thanh toán tiền mặt. |
| B22 | `POST api/system/GetRegAppList` | **BLOCKED-JWT** | Ứng dụng đã đăng ký. Probe ở `/api/connection-status`. |
| B23 | `POST api/system/GetMediUsageList` `[AllowAnonymous]` | **DONE** | Cách dùng thuốc — dữ liệu tham chiếu thật ở trang chủ. |
| B24 | `POST api/system/GetDrugFormulationUsageList` `[AllowAnonymous]` | **DONE** | Dạng bào chế ↔ cách dùng — dữ liệu tham chiếu thật ở trang chủ. |
| B25 | `POST api/systemed/GetMenubyId` | **BLOCKED-JWT** | Chi tiết 1 menu. |
| B26 | `POST api/systemed/AddMenu` | **BLOCKED-JWT** | Thêm menu. |

## 6. Thiết kế UI theo §10.1 (nghiên cứu trước khi thiết kế — tự approve)

Nguồn pattern (chỉ học pattern/flow, không copy thiết kế có bản quyền):
admin console / quản trị hệ thống của SaaS healthcare chuẩn — quản trị người dùng
(Okta / Azure AD admin center: danh sách + tìm kiếm + phân trang server-side +
form chi tiết), quản trị tổ chức (cây tổ chức + chi tiết + phân quyền ứng dụng),
tham số hệ thống (bảng key-value + form sửa có validation), danh mục dùng chung
(dạng bào chế/cách dùng, chẩn đoán ICD-10, quốc tịch/dân tộc) + Epic “cockpit” /
Cerner 3-pane (menu trái — dữ liệu giữa — trao đổi phải) và nghiên cứu usability
EHR PMC 2025 (xem `docs/architecture/research-references.md`).
Áp dụng cho Base Web — quản trị dữ liệu cơ sở:

- **Luồng chuẩn:** đăng nhập (không captcha, captcha đang tắt) → trang chủ tổng
  quan (trạng thái kết nối + biểu đồ lượt khám + dữ liệu tham chiếu) → menu tĩnh
  3 nhóm (Quản trị hệ thống → Tổ chức → Dữ liệu cơ bản) → trang danh mục
  (grid + form thêm/sửa + xóa + tìm kiếm/phân trang) → hết phiên 30 phút → quay
  về login; đăng xuất 1 nơi (ghi rõ phạm vi phiên).
- **Layout:** sidebar điều hướng theo đúng menu tĩnh 3 nhóm (giữ nguyên cấu trúc
  bản .NET, thêm mục “Ngoài menu tĩnh” cho route có trong code nhưng không có
  trong menu); trang `/` là tổng quan (nhóm danh mục + probe kết nối + dữ liệu
  tham chiếu thật); alert chặn (BLOCKED-NO-API / BLOCKED-JWT) hiển thị cố định,
  không phải toast dismiss được (chuẩn an toàn lâm sàng).
- **Trạng thái:** mọi trang đủ loading/empty/error/success; bảng rỗng ghi rõ
  *vì sao* rỗng (endpoint nào chặn, mở khóa bằng gì) thay vì “Chưa có dữ liệu”
  chung chung; nút bị chặn vẫn bấm được để thấy lý do chặn (không nút chết,
  không nút giả thành công).
- **Tự approve (vai senior, §10.2):** thiết kế trên đạt chuẩn duyệt — không trang
  trống, không nút giả, responsive (sidebar thu gọn ở mobile), a11y cơ bản
  (label, `role=alert/status`, tương phản ≥ 4.5:1 theo token, touch target 44px).
