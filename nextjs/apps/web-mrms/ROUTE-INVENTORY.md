# ROUTE INVENTORY — MRMS (Next.js đợt 2, phạm vi hạn chế)

- **Ngày lập:** 2026-12-11
- **Nguồn đối chiếu:** `~/workspace/openhis-core/Newtouch.HIS.MRMS/Newtouch.MRMS.Web` (web, port .NET 5232 — đang SHED, không chạy),
  `~/workspace/openhis-core/Newtouch.HIS.MRMS/Newtouch.MRMS.API` (API, port 5332 — đang SHED, không chạy),
  `~/workspace/openhis-core/Newtouch.HIS.MRMS/Newtouch.MRMS.Web/appsettings.json` (`AppId: MR`, `AppName: "MRMS Hệ thống bệnh án"`,
  `Top_OrganizeId: 6d5752a7-234a-403e-aa1c-df8b45d3469f`, `ConnId: MrmsDb`, `DBName: Newtouch_MRMS`).
- **Số liệu đo thật từ repo (khác plan §2):** plan ghi 32 controllers / 63 views.
  Đếm thật: **32 controllers** ✓, **64 file `.cshtml`** (18 `Views/` + 46 `Areas/`) — plan thiếu 1 file (đếm bằng
  `find … -name '*.cshtml' | wc -l`). **143 action** public (xem bảng dưới).
- **Nguyên tắc:** không bịa route. Route nào chưa có dữ liệu thật thì ghi rõ
  trạng thái chặn + điều kiện mở khóa, không mock số liệu, không trang trống.

## 0. Trạng thái dùng chung

| Ký hiệu | Nghĩa | Điều kiện mở khóa |
|---|---|---|
| DONE | Làm được thật, đã verify live qua BFF → BaseAPI .NET | — |
| SHELL | UI shell Next.js đã có (đủ loading/empty/error/success, không nút giả); dữ liệu thật chưa về được | Theo từng dòng dưới |
| BLOCKED-JWT | Dữ liệu cần JWT BaseAPI hoặc token AuthCenter; BFF không tự mint JWT, không đoán credential | User quyết “internal-client credential source” (chờ từ 2026-10-27) + chạy lại AuthCenter 8015/8016 |
| BLOCKED-NO-API | Dữ liệu nằm ở DB MRMS nội bộ, chỉ .NET Web 5232 (đang shed) hoặc domain service mới đọc được; MRMS.API 5332 không có endpoint nào cho nó | Khởi động lại .NET Web/API (quyết RAM/shed) hoặc thêm endpoint MRMS.API — ngoài phạm vi đợt 2 hạn chế |
| HARD-BAN | Bản .NET gốc cũng không làm được an toàn / cấm làm | Không mở |

**Đã verify live 2026-12-11 (đợt 2):** `POST /api/login/CheckPwd` với
`AppId=MR` → 200, `code 10000`, `userId b245a633-1976-4dae-9153-58afed9d2b70`,
`account 000000` (khớp đúng Sys_User demo); `GetMediUsageList` /
`GetDrugFormulationUsageList` (AllowAnonymous) dùng được. `GetMenuList`,
`GetUserInfo`, `OrgList`, `GetsysDepartList`, `GetSysUserPage` không JWT → 401
“Xác thực token thất bại” (đã verify ở Phase 0, probe lại live qua BFF
`/api/connection-status` ở app này). **Không test sai mật khẩu ở đợt 2** (đã có
2 lần sai tích lũy ở P1 — lần thứ 3 khóa tài khoản demo; thông điệp 40004 đã
verify live ở Phase 0/P1 qua cùng đường CheckPwd).

**Lưu ý:** MRMS không có controller nào gọi `GetMediUsageList` /
`GetDrugFormulationUsageList`. Hai endpoint này chỉ dùng ở dashboard làm
**dữ liệu tham chiếu thuốc thật** chứng minh BFF → BaseAPI còn sống (theo mẫu
web-sample), ghi rõ nhãn — không phải dữ liệu hồ sơ bệnh án.

**HARD-BAN — `MedicalRecordExportQuery` (xem §2.1, #57):** action gốc GHI FILE CSV
xuống đĩa máy chủ mỗi lần gọi (`MainRecordDmnService.MedicalRecordExportQuery`:
`usp_sync_basy_Exportscv*` → `FileStream` + `StreamWriter`, tên file cứng
`N041_<tên bệnh viện cũ>.csv` trong thư mục cấu hình `MedicalRecordExport`).
**Không bao giờ gọi nó như probe đọc.** BFF `/api/records/export` chỉ trả 451
HARD-BAN, không gọi .NET, không ghi file; nút “Xuất” trên giao diện gọi BFF này.

## 1. Root controllers — `Newtouch.MRMS.Web/Controllers`

### 1.1 `LoginController` (`[HandlerLogin]`, kế thừa `LoginBaseController`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GET Login/Index` | `/login` | **DONE** | Form đăng nhập → BFF `POST /api/auth/login` → BaseAPI `CheckPwd` (AllowAnonymous, `AppId=MR`). Session BFF httpOnly, sliding 30 phút (chỉ danh tính đã verify Id/Account/TopOrganizeId — không bịa vai trò/khoa vì `BuildLoginStatusOpr` cần JWT). |
| 2 | `Login/UALogin?access_token=&returnUrl=` | BFF `GET /api/auth/sso-adopt?next=...` | **DONE** (dot-92, theo mẫu dot-84 + fix deep link dot-91) | MRMS **có** `UALogin` thật (NX16-001, `LoginController.cs`: đọc `RedisHelper.GetString(access_token)`, từ chối `SIDELINED`, mint trực tiếp từ Redis như HOSP). Next.js nhận phiên SSO đã đăng nhập: middleware rewrite sang `/api/auth/sso-adopt` khi có cookie SSO (kèm header `x-adopt-next` giữ deep link, fix dot-91), route đọc Redis `OHIS:<token>`, từ chối `SIDELINED`, refresh TTL 30 phút, mint session BFF. Ghi chú cũ "cần GetUserInfo (JWT), BLOCKED-JWT" là **sai** — đã đính chính trong vòng này (như dot-90/91). |

### 1.2 `HomeController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 3 | `GET Home/Index` | `/` (shell + dashboard) | **DONE** (shell) + **SHELL** (phần hồ sơ) | Shell theo luồng hồ sơ (lưu trữ → ký nhận → số hóa → danh mục → báo cáo). Dashboard chỉ hiển thị số liệu thật đã verify (cách dùng thuốc, dạng bào chế, trạng thái kết nối live); **không** copy biểu đồ demo của `Home/Default` (xem HARD-BAN #4). Menu theo vai trò (`GetMenuList`) BLOCKED-JWT nên sidebar dùng menu tĩnh theo route inventory này, ghi rõ. `Home/Index` gốc đọc tên org từ `[NewtouchHIS_Base].[dbo].[Sys_Organize]` — Next.js hiển thị `TopOrganizeId` từ session thay vì tên org (chưa có `GetUserInfo`). |
| 4 | `GET Home/Default` | `/` (tab mặc định, gộp vào dashboard) | **HARD-BAN** (số liệu demo) | Gốc là trang demo tĩnh: biểu đồ Chart.js với dữ liệu **sinh ngẫu nhiên mỗi lần tải** (`randomScalingFactor`). Không có dữ liệu máy chủ. Không migrate sang Next.js — dashboard mới chỉ đếm dữ liệu thật. |
| 5 | `GET Home/UserOrgChoose` | `/chon-co-so` | **SHELL** | Chọn cơ sở y tế. Triển khai đơn cơ sở: chỉ 1 org hiện tại (`TopOrganizeId` demo). Trang hiển thị org thật từ session, không cho chọn org khác. |
| 6 | `POST Home/SwithOrg?dstnOrgId=` | (action trong `/chon-co-so`, cùng org mới nhận) | **SHELL** | Gốc chỉ chấp nhận đổi về đúng org hiện tại; đổi sang org khác trả lỗi tường minh. Không có đa cơ sở thật. |
| 7 | `Home/SyncSysConfigParams?orgId=` | (chưa có route — ghi nhận) | **BLOCKED-NO-API** | **Ghi** `Sys_Config` (copy dòng mẫu `OrganizeId='*'` sang org đích, có dedup theo Code — G22). Ghi dữ liệu thật chỉ được làm khi có đường API thật — không ghi trực tiếp DB từ BFF. |

### 1.3 `ErrorController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 8 | `Error/HttpError` | `src/app/error.tsx` + `not-found.tsx` | **DONE** | Trang lỗi thân thiện Next.js (error boundary + 404), đủ trạng thái error, không lộ stack trace. |
| 9 | `Error/NotFound` | `not-found.tsx` | **DONE** | Trả nội dung “Không tìm thấy trang” (gốc trả text `Not Found`). |
| 10 | `Error/Forbidden` | (dùng chung error UI, mã 403) | **DONE** | Gốc trả text `Forbidden`. |

### 1.4 `ClientsDataController` (JSON, `[HandlerAjaxOnly]`)

| # | Action .NET | Route Next.js / BFF | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 11 | `GET ClientsData/GetModuleDataJson` | BFF `GET /api/connection-status` (phần menu) | **BLOCKED-JWT** | Trả `authorizeMenu` = `GetMenuList()` → BaseAPI cần JWT → 401. BFF probe live và trả trạng thái thật thay vì menu giả. |
| 12 | `GET ClientsData/GetClientsDataJson` | — | **DONE** (tương đương) | Gốc trả `{}` rỗng (không có dữ liệu đồng bộ). Không cần route. |
| 13 | `GET ClientsData/GetAsyncClientsDataJson` | (chưa có route — ghi nhận) | **SHELL** | Trả `itemDetails` + enum. Enum lấy từ code .NET (không phải dữ liệu production) — có thể đưa vào `@his-next/shared-types` ở vòng sau; đợt 2 hạn chế chưa làm. |

### 1.5 Các controller CRUD gốc — `Mrbasy`, `Mrbasyss`, `Mrbasyzd`, `Mrdicblzd`, `Mrdicdept`, `Mrreldept` (không có view)

6 controller × 3 action (`GetFormJson` / `SubmitForm` / `DeleteForm`), đều đọc/ghi
DB MRMS nội bộ qua repo (`MrbasyRepo`, …). Không có file `.cshtml` nào cho nhóm
này — chỉ là endpoint JSON phục vụ form trang đầu bệnh án.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 14–31 | `Mrbasy{,ss,zd}/GetFormJson`, `Mrdicblzd/GetFormJson`, `Mrdicdept/GetFormJson`, `Mrreldept/GetFormJson` (6) + `SubmitForm` (6) + `DeleteForm` (6) | (qua form trang đầu bệnh án, khi mở khóa) | **BLOCKED-NO-API** (18) | Đọc/ghi trực tiếp repo DB MRMS (`FindEntity` / `SubmitForm` / `DeleteForm` với `OrganizeId` + `zt=1`). Web 5232 shed, MRMS.API không có endpoint. Ghi/xóa dữ liệu thật chỉ được làm khi có đường API thật — không ghi trực tiếp DB từ BFF. |

## 2. Area `MRHomePage`

### 2.1 `MainRecordController` — trang đầu bệnh án (cốt lõi MRMS)

Views: `Index` (“Danh sách trang đầu bệnh án”), `Main` (tab chính), `MainPreView`
(“Xem trước”), `MainEdit` (“Chỉnh sửa”), `MainPatInfo` (“Thông tin bệnh nhân”),
`MainDiag` (“Chẩn đoán”), `MainOplist` (“Danh sách phẫu thuật”), `MainOpEdit`
(“Sửa phẫu thuật”), `MainZyInfo` (“Thông tin nội trú”), `MainFeeInfo`
(“Thông tin phí”), `OutHosPatQuery` (“Tra cứu bệnh nhân xuất viện”).
Lưu ý: `Index()` override đang bị comment trong code (`//public override IActionResult Index()`) — view `Index.cshtml` dùng `Index()` kế thừa từ `OrgControllerBase`.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 32 | `GET MainRecord/Main` | `/trang-dau-benh-an` (tab chính, gộp) | **SHELL** | Tab chính của trang đầu — gộp vào `/trang-dau-benh-an`, không làm trang riêng rỗng. Trang `/trang-dau-benh-an` dùng view `Index.cshtml` (action `Index()` kế thừa từ `OrgControllerBase`, override đang bị comment trong code) + form lọc thật (`ksrq`, `jsrq`, `bazt`, `keyword`, `sfzh`, `cykb` — đúng tên field `GetGridList`); submit gọi BFF `/api/records/patients` và nhận trạng thái chặn thật (không bảng giả). Nút tải CSV danh sách (dot-2007: GET `/api/records/export`, dữ liệu lưới thật, tối đa 500 dòng đầu) + nút xuất gốc gọi POST `/api/records/export` → 451 HARD-BAN (xem §0). |
| 33 | `GET MainRecord/MainPreView` | `/trang-dau-benh-an/xem-truoc` | **SHELL** | Xem trước trang đầu trước khi lưu trữ. Nội dung qua `GetMainRecord` (DB MRMS) → BLOCKED-NO-API. |
| 34 | `GET MainRecord/MainEdit` | `/trang-dau-benh-an/chinh-sua` | **SHELL** | Form sửa thông tin cơ bản (`SubmitPatBasic`). Nút lưu là `BlockedActionForm` trả trạng thái chặn thật, không lưu giả. |
| 35 | `GET MainRecord/MainPatInfo` | `/trang-dau-benh-an/thong-tin-benh-nhan` | **SHELL** | Thông tin bệnh nhân (`GetMainRecord`). |
| 36 | `GET MainRecord/MainDiag` | `/trang-dau-benh-an/chan-doan` | **SHELL** | Danh sách chẩn đoán (`GetZdGridList` / `GetPatHisZDInfo`) + form lưu (`SubmitZdList`, `BlockedActionForm`). |
| 37 | `GET MainRecord/MainOplist` | `/trang-dau-benh-an/phau-thuat` | **SHELL** | Danh sách phẫu thuật (`GetOpGridList` / `GetPatHisOperInfo`). |
| 38 | `GET MainRecord/MainOpEdit` | `/trang-dau-benh-an/sua-phau-thuat` | **SHELL** | Sửa phẫu thuật (`SubmitOpList`, `BlockedActionForm`). |
| 39 | `GET MainRecord/OutHosPatQuery` | `/trang-dau-benh-an/tra-cuu-xuat-vien` | **SHELL** | Tra cứu BN xuất viện (`GetEMRPatGridList` qua `EMRDmnService`). |
| 40 | `GET MainRecord/MainZyInfo` | `/trang-dau-benh-an/thong-tin-noi-tru` | **SHELL** | Thông tin nội trú. |
| 41 | `GET MainRecord/MainFeeInfo` | `/trang-dau-benh-an/thong-tin-phi` | **SHELL** | Thông tin phí (`GetFormJsonFee` / `GetMainRecordZyFeeDetail`). |
| 42 | `GET MainRecord/GetGridList?pagination&ksrq&jsrq&bazt&keyword&sfzh&cykb` | BFF `GET /api/records/patients` | **BLOCKED-NO-API** | `MainRecordDmnService.PatMainList` (DB MRMS). BFF trả 503 + lý do chặn thật. |
| 43 | `GET MainRecord/GetEMRPatGridList?pagination&keyword&ksrq&jsrq&cyts&blzt` | (qua BFF khi mở khóa) | **BLOCKED-NO-API** | `EMRDmnService.GetPatList` (DB MRMS, cần `UserIdentity.rygh`). |
| 44 | `GET MainRecord/GetFormJson?keyValue&zyh` | (qua BFF khi mở khóa) | **BLOCKED-NO-API** | `GetMainRecord` / `GetMainRecordbybrjbxx` (DB MRMS). |
| 45 | `GET MainRecord/GetFormJsonFee?keyValue&zyh` | `/trang-dau-benh-an/thong-tin-phi` (dữ liệu) | **BLOCKED-NO-API** | `GetMainRecordZyFeeDetail` (DB MRMS). |
| 46 | `GET MainRecord/GetZdGridList?bah&zyh` | `/trang-dau-benh-an/chan-doan` (dữ liệu) | **BLOCKED-NO-API** | `GetDiagLsit` / `GetPatHisZDInfo` (DB MRMS). |
| 47 | `GET MainRecord/GetOpGridList?bah&zyh` | `/trang-dau-benh-an/phau-thuat` (dữ liệu) | **BLOCKED-NO-API** | `GetOPLsit` / `GetPatHisOperInfo` (DB MRMS). |
| 48 | `MainRecord/SubmitZdList` | `/trang-dau-benh-an/chan-doan` (nút lưu) | **BLOCKED-NO-API** | Ghi DB MRMS (`ZdListSubmit`). Không lưu giả. |
| 49 | `MainRecord/SubmitOpList` | `/trang-dau-benh-an/sua-phau-thuat` (nút lưu) | **BLOCKED-NO-API** | Ghi DB MRMS (`OpListSubmit`). Không lưu giả. |
| 50 | `MainRecord/SubmitPatBasic` | `/trang-dau-benh-an/chinh-sua` (nút lưu) | **BLOCKED-NO-API** | Ghi DB MRMS (`PatBasicSubmit`, cần `UserIdentity.rygh`). Không lưu giả. |
| 51 | `MainRecord/SubmitMR` | `/trang-dau-benh-an/chinh-sua` (nút lưu trữ) | **BLOCKED-NO-API** | Lưu trữ hồ sơ: `PatBasicSubmit` + `SettlementQuery` + `DiagnosticSave` (DB MRMS). Lưu ý PDS: `SubmitMR` không có transaction (ghi chú D-G20-SUBMITMR-TX-001) — khi mở khóa phải giữ đúng hành vi gốc, không tự thêm transaction lén. |
| 52 | `MainRecord/guidang?dataId&ZYH&XM` | `/trang-dau-benh-an` (nút lưu trữ) | **BLOCKED-NO-API** | Lưu trữ hồ sơ (DB MRMS). |
| 53 | `MainRecord/CXguidang?dataId&ZYH&XM` | `/trang-dau-benh-an` (nút hủy lưu trữ) | **BLOCKED-NO-API** | Hủy lưu trữ hồ sơ (DB MRMS). |
| 54 | `MainRecord/CXGDZT?dataId&ZYH&XM` | `/trang-dau-benh-an` (nút hủy trạng thái) | **BLOCKED-NO-API** | Hủy trạng thái lưu trữ (DB MRMS). |
| 55 | `MainRecord/AjaxValueIndex` | (nội bộ — cấu hình report) | **BLOCKED-NO-API** | Chỉ trả `{orgId, ReportServerHOST}` từ session + config — không có dữ liệu nghiệp vụ riêng; khi mở khóa thì lấy từ BFF session/config. |
| 56 | `MainRecord/SettlementQuery?zyh` | (qua BFF khi mở khóa) | **BLOCKED-NO-API** | `SettlementQuery` (DB MRMS, quyết toán). |
| 57 | `MainRecord/MedicalRecordExportQuery?kssj&jssj` | BFF `POST /api/records/export` | **HARD-BAN** | **KHÔNG BAO GIỜ GỌI NHƯ PROBE.** Ghi file CSV xuống đĩa máy chủ (xem §0). POST chỉ trả 451 HARD-BAN; dot-2007 thêm GET tải CSV danh sách trang đầu từ `GetGridList` thật (không phải file N041 gốc, tối đa 500 dòng đầu). |
| 58 | `MainRecord/DiagnosticSave?Code` | (qua BFF khi mở khóa) | **BLOCKED-NO-API** | `DiagnosticSave` (DB MRMS). |

## 3. Area `RecordManage`

### 3.1 `RecordController` — ký nhận / mượn-trả hồ sơ + xem trước bệnh án

Views: `Receive` (“Ký nhận bệnh án”), `PreView`, `PreViewV2`. Không có `Index.cshtml` — `Index()` kế thừa base (không có view riêng, menu trỏ `Receive`).

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 59 | `GET Record/Receive` | `/nhan-ho-so` | **SHELL** | Ký nhận bệnh án + form lọc thật (`keyword`, `zyh`, `type`, `cyts`, `blzt`, `kssj`, `jssj` — đúng tên field `PatList`); submit gọi BFF `/api/records/receive` và nhận trạng thái chặn thật. |
| 60 | `GET Record/PatList?pagination&keyword&zyh&type&cyts&blzt&kssj&jssj` | BFF `GET /api/records/receive` | **BLOCKED-NO-API** | `EMRDmnService.GetPagintionList` (DB MRMS, cần `UserIdentity.rygh`). BFF trả 503 + lý do chặn thật. |
| 61 | `GET Record/GetMedRecordTree?zyh` | `/nhan-ho-so` (cây văn bản, khi mở khóa) | **BLOCKED-NO-API** | `EMRDmnService.GetPatMedRecordTree` (DB MRMS). |
| 62 | `GET Record/PreViewV2` | `/nhan-ho-so/xem-truoc-v2` | **SHELL** | Xem trước bệnh án v2 (`LoadMedicalRecordHtml` / `GetMedicalRecord`). |
| 63 | `GET Record/LoadMedicalRecordHtml?blid&bllx&zyh` | `/nhan-ho-so/xem-truoc` (dữ liệu) | **BLOCKED-NO-API** | `RecordDmnService.GetMedicalRecord` (DB MRMS). |
| 64 | `GET Record/PreView?blid&bllx&zyh` | `/nhan-ho-so/xem-truoc` | **SHELL** | Xem trước bệnh án (`GetZymeddocsrelation` + `GetPatBasicInfo_basy`). Trang ghi rõ DCSoft HARD-BAN (#67). |
| 65 | `GET Record/HandleDCWriterServicePage` | — (không route) | **HARD-BAN** | Trình soạn thảo DCSoft.Writer (ActiveX, Windows/IE-only). Bản .NET cũng trả lỗi tường minh “Trang dịch vụ DCSoft Writer không khả dụng trên .NET Core/Linux”. Không giả vờ có trình soạn thảo. |
| 66 | `Record/LockRecord?blid&bllx&isToLock` | `/nhan-ho-so/xem-truoc` (nút khóa/mở, khi mở khóa) | **BLOCKED-NO-API** | Khóa/mở khóa bệnh án (`LockRecord`, `isToLock` chỉ 1/2 hợp lệ — G22). Ghi DB MRMS, không đổi trạng thái giả. |
| 67 | `Record/updateRecordStu?Id&blzt` | `/nhan-ho-so` (nút đổi trạng thái, khi mở khóa) | **BLOCKED-NO-API** | Cập nhật trạng thái bệnh án (`updateRecordStu`, DB MRMS). |

### 3.2 `MrDeptController` — danh mục khoa

Views: `Index`, `Form`.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 68 | `GET MrDept/Index` | `/danh-muc/khoa` | **SHELL** | Danh mục khoa + form lưu (`SubmitForm`, `BlockedActionForm` với đúng field `hisdept`/`hisdeptname`/`baksId`). |
| 69 | `GET MrDept/Form` | `/danh-muc/khoa` (form, gộp) | **SHELL** | Form thêm/sửa khoa — gộp vào `/danh-muc/khoa`, không trang riêng rỗng. |
| 70–76 | `GetPagintionList`, `GetDicDeptList`, `SubmitForm`, `GetPagintionDicDeptList`, `SubmitDicDept`, `GetFormJson`, `DeleteData` | `/danh-muc/khoa` (dữ liệu/nút, khi mở khóa) | **BLOCKED-NO-API** (7) | Đọc/ghi DB MRMS (domain service khoa). Không ghi/xóa giả. |

### 3.3 `MrFeeController` — danh mục phí

Views: `Index` (không có `Form.cshtml` riêng).

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 77 | `GET MrFee/Index` | `/danh-muc/phi` | **SHELL** | Danh mục phí trang đầu bệnh án. |
| 78–83 | `GetPagintionList`, `GetFormJson`, `GetFeeOne`, `GetFeeTwo`, `submitForm`, `DeleteData` | `/danh-muc/phi` (khi mở khóa) | **BLOCKED-NO-API** (6) | Đọc/ghi DB MRMS. |

### 3.4 `MrFeeItemController` — chi tiết phí

Views: `Index`, `Form`.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 84 | `GET MrFeeItem/Index` | `/danh-muc/chi-tiet-phi` | **SHELL** | Chi tiết phí theo loại phí (cây phí + grid). |
| 85–91 | `getFeeTree`, `GetPagintionListById`, `GetPagintionItem`, `Save`, `SavebyHISsfdl`, `SavebySfxm`, `DeleteForm` | `/danh-muc/chi-tiet-phi` (khi mở khóa) | **BLOCKED-NO-API** (7) | Đọc/ghi DB MRMS (`MrFeeRepo` / `MrFeeRelDmnService`). |

### 3.5 `MrFeeRelController` — liên kết phí

Views: `Index`, `Form`.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 92 | `GET MrFeeRel/Index` | `/danh-muc/lien-ket-phi` | **SHELL** | Liên kết phí trang đầu với phí HIS. |
| 93–96 | `GetPagintionList`, `GetFeeSel`, `GetFormJson`, `Save` | `/danh-muc/lien-ket-phi` (khi mở khóa) | **BLOCKED-NO-API** (4) | Đọc/ghi DB MRMS. |

### 3.6 `MrHospitalReportController` — báo cáo bệnh viện

Views: `Index`.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 97 | `GET MrHospitalReport/Index` | `/danh-muc/bao-cao-benh-vien` | **SHELL** | Báo cáo bệnh viện — hiển thị qua report server ngoài (nhúng iframe theo tempCode). |
| 98 | `GET MrHospitalReport/getOrgId` | (nội bộ — org từ session) | **SHELL** | Chỉ trả `OrganizeId` từ session — Next.js lấy từ session BFF, không cần route riêng. |

## 4. Area `ReportManage` — báo cáo thống kê (report server ngoài)

Tất cả các view báo cáo đều nhúng **report server ngoài** qua iframe:
`ReportUrl` + `?tempCode=…&orgId=…&systemCode=…` (`ReportServer.HOST` từ
`ViewBag`). Chưa có cấu hình `ReportUrl`/`ReportServer.HOST` trong Next.js nên
toàn bộ nhóm này là **BLOCKED-NO-API** (không nhúng iframe giả, không bịa
tempCode). Các trang shell giữ đúng form lọc gốc (vd. `ksrq`/`jsrq` + nút
“Truy vấn” ở DeathReport/DiseaseReport) và trả trạng thái chặn thật khi submit.

| # | Controller / Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 99 | `DeathReport/Index` (“Sổ đăng ký tử vong”) | `/bao-cao/tu-vong` | **SHELL** | Form lọc ngày xuất viện `ksrq`/`jsrq` + nút “Truy vấn” (`BlockedActionForm`). |
| 100 | `DiseaseReport/Index` (“Báo cáo bệnh tật”) | `/bao-cao/benh-tat` | **SHELL** | Như trên, form lọc ngày + “Truy vấn”. |
| 101 | `InHospitalReport/Index` | `/bao-cao/noi-tru` | **SHELL** | Báo cáo nội trú (trang tổng). |
| 102 | `InHospitalReport/Hospitalizationstatistics` | `/bao-cao/noi-tru/thong-ke-nam-vien` | **SHELL** | Thống kê nằm viện. |
| 103 | `InHospitalReport/CyvrkyKs` | `/bao-cao/noi-tru/chuyen-vien-khoa` | **SHELL** | Chuyển viện theo khoa. |
| 104 | `InHospitalReport/CyvrkyQy` | `/bao-cao/noi-tru/chuyen-vien-khu-vuc` | **SHELL** | Chuyển viện theo khu vực. |
| 105 | `InHospitalReport/Typesetting` | `/bao-cao/noi-tru/sap-xep` | **SHELL** | Sắp xếp báo cáo nội trú. |
| 106 | `InHospitalReport/MedicalRecord_Summary` | `/bao-cao/noi-tru/tom-tat-benh-an` | **SHELL** | Tóm tắt bệnh án. |
| 107 | `OpRegisterReport/Index` (“Sổ đăng ký phẫu thuật”) | `/bao-cao/dang-ky-phau-thuat` | **SHELL** | Qua report server ngoài. |
| 108 | `OperationReport/Index` (“Báo cáo phẫu thuật”) | `/bao-cao/phau-thuat` | **SHELL** | Qua report server ngoài. |
| 109 | `PatientHistory/Index` | `/bao-cao/lich-su-benh-nhan` | **SHELL** | Lịch sử bệnh nhân (danh sách nằm viện + chẩn đoán + phẫu thuật). |
| 110 | `PatientHistory/GetPagintionHospitalList` | (qua BFF khi mở khóa) | **BLOCKED-NO-API** | `MrbasyRepo.GetPagintionHospitalList` (DB MRMS). |
| 111 | `PatientHistory/GetFormJson?id` | (qua BFF khi mở khóa) | **BLOCKED-NO-API** | `MrbasyRepo.FindEntity` (DB MRMS). |
| 112 | `PatientHistory/GetPagintionZdList` | (qua BFF khi mở khóa) | **BLOCKED-NO-API** | `PatientHistoryDmnService.GetmzzdList` / `GetzdList` (DB MRMS). |
| 113 | `PatientHistory/GetPagintionSSList?id` | (qua BFF khi mở khóa) | **BLOCKED-NO-API** | `PatientHistoryDmnService` (DB MRMS). |
| 114 | `Report/Index` | `/bao-cao/bao-cao` | **SHELL** | Báo cáo trang đầu (trang tổng). |
| 115 | `Report/HomePageReport` | `/bao-cao/bao-cao/trang-dau` | **SHELL** | Báo cáo trang đầu (cần `UserIdentity.IsHospAdministrator` + `rygh` — cần JWT). |
| 116 | `Report/EMRBasyPrintReport` | `/bao-cao/bao-cao/in-trang-dau` | **SHELL** | In trang đầu bệnh án EMR. |
| 117 | `WardReport/Index` (“Báo cáo khoa”) | `/bao-cao/khoa` | **SHELL** | Qua report server ngoài. |

## 5. Area `SystemManage`

### 5.1 `CommonController` — danh mục dùng chung (JSON, không có view)

| # | Action .NET | Route Next.js / BFF | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 118–129 | `GetDiagList`, `GetDiagnosisList`, `GetOperationList`, `GetAnesList`, `GetNotchGradeList`, `GetCommonList`, `GetDepartment`, `GetXtbrxz`, `GetNationality`, `GetNationas`, `GetStaffListByDutyCode`, `GetHisSfdl` | (picker nội bộ bởi các form, khi mở khóa) | **BLOCKED-NO-API** (12) | Đọc DB MRMS/Base nội bộ (`CommonDmnService` / `SysDiagnosisRepo` / `SysDepartmentRepo`). Không có view riêng — JSON phục vụ picker (chọn chẩn đoán, phẫu thuật, khoa, nhân sự…). |

### 5.2 `SysConfigController` / `SysLogController` / `SysModuleController` / `SysRoleController` / `SysStaffController` / `SysUserController` (stub theo mẫu EMR)

Lưu ý đối chiếu: 6 controller này trong repo hiện tại là **stub** (comment trong
code: “controller gốc SysLog/SysModule/SysRole/SysConfig/SysUser/SysStaff chỉ có
trong nhị phân FrameworkBase.MultiOrg.Web, không có mã nguồn”) — các action
trả `SysManageNotice.cshtml` (thông báo tiếng Việt + link sang cổng SSO nếu có
trang tương đương). Inventory ghi đúng trạng thái stub này, không bịa dữ liệu.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 130 | `SysConfig/Index` | `/he-thong/tham-so` | **SHELL** | Thông báo “Tham số hệ thống” — không có trang tương đương trên SSO. |
| 131 | `SysConfig/Form` | `/he-thong/tham-so` (gộp) | **SHELL** | Gộp vào `/he-thong/tham-so`. |
| 132 | `SysConfig/TemplateIndex` | `/he-thong/tham-so` (gộp) | **SHELL** | Mẫu tham số hệ thống — gộp. |
| 133 | `SysConfig/TemplateForm` | `/he-thong/tham-so` (gộp) | **SHELL** | Gộp. |
| 134 | `SysLog/Index` | `/he-thong/nhat-ky` | **SHELL** | Thông báo “Nhật ký hệ thống” — không có trang tương đương trên SSO. |
| 135 | `SysModule/Index` | `/he-thong/module` | **SHELL** | Thông báo + link SSO `/SysManage/SysModule/Index`. Dữ liệu module thật cần JWT → panel BLOCKED-JWT. |
| 136 | `SysModule/Form` | `/he-thong/module` (gộp) | **SHELL** | Gộp. |
| 137 | `SysRole/Index` | `/he-thong/vai-tro` | **SHELL** | Thông báo + link SSO `/SysManage/SysRole/Index`. Dữ liệu vai trò thật cần JWT → panel BLOCKED-JWT. |
| 138 | `SysRole/Form` | `/he-thong/vai-tro` (gộp) | **SHELL** | Gộp. |
| 139 | `SysStaff/Selector` | `/he-thong/chon-nhan-vien` | **SHELL** | Thông báo “Chọn nhân viên” — không có trang tương đương trên SSO. |
| 140 | `SysUser/Index` | `/he-thong/nguoi-dung` | **SHELL** | Thông báo + link SSO `/SysManage/User/Index`. Dữ liệu người dùng thật cần JWT → panel BLOCKED-JWT. |
| 141 | `SysUser/PersonalInfo` | `/he-thong/nguoi-dung` (gộp) | **SHELL** | Thông tin cá nhân — gốc chỉ trả notice (không có form đổi mật khẩu; `RevisePassword` không có trong MRMS). |
| 142 | `SysUser/Roles` | `/he-thong/nguoi-dung` (tab vai trò, gộp) | **SHELL** | Vai trò người dùng + link SSO `/SysManage/User/UserRoles`. |
| 143 | `SysUser/Selector` | `/he-thong/nguoi-dung` (gộp) | **SHELL** | Chọn người dùng + link SSO `/SysManage/User/Selector`. |

> Tổng kiểm: 13 (root §1.1–1.4) + 18 (§1.5) + 27 (§2.1) +
> 9 + 9 + 7 + 8 + 5 + 2 (§3) + 19 (§4) + 12 + 14 (§5) = **143**.
> (View `MainRecord/Index.cshtml` dùng action `Index()` kế thừa từ
> `OrgControllerBase` — không nằm trong 27 action khai báo trong file
> `MainRecordController.cs`, nên không có số thứ tự riêng; trang
> `/trang-dau-benh-an` vẫn đối chiếu đủ view này.)

## 6. MRMS.API — `Newtouch.MRMS.API` (port 5332, đang SHED)

| # | Endpoint | Trạng thái | Ghi chú |
|---|---|---|---|
| A1 | `POST api/Auth/GetToken` (Account + Password md5 → token, verify qua BaseAPI `CheckPwd`) | **BLOCKED** (API shed) | Logic đã port thật trong .NET (không còn stub). Nhưng API 5332 đang dừng nên BFF không gọi qua nó — BFF login gọi `CheckPwd` trực tiếp, cùng đường xác thực. Khi API chạy lại, BFF có thể dùng `GetToken` để lấy token MRMS.API thay vì session BFF-local (quyết P2). |
| A2 | `POST api/Auth/GetTokenbyProxy` (UserId + AppId + OrganizeId, không Password, kiểm tra `xt_accessregistor`) | **BLOCKED** (API shed) + **chưa rõ** | Cần app đã đăng ký trong `xt_accessregistor` — chính là quyết định credential chờ user. Không dùng ở đợt 2. |
| A3 | `POST api/Default/Query` (`[DefaultAuthorize]`, trả toàn bộ `Sys_Config` DB MRMS) | **BLOCKED** (API shed) | Cần token MRMS.API + API chạy lại. Route Next.js `/cai-dat` là SHELL hiển thị trạng thái này. |
| A4 | `GET/POST/PUT/DELETE api/Default[/\{id\}]` (scaffold mẫu) | **HARD-BAN** | Gốc chỉ trả `"value"`/rỗng, không nghiệp vụ; bản port trả `NOT_IMPLEMENTED` tường minh. Không migrate. |

## 7. Tổng kết đếm

| Nhóm | Số lượng | DONE | SHELL | BLOCKED-JWT | BLOCKED-NO-API | HARD-BAN |
|---|---:|---:|---:|---:|---:|---:|
| Action Web (controller) | 143 | 6 (#1, #3, #8, #9, #10, #12) | 52 | 2 (#2, #11) | 80 | 3 (#4, #58, #66) |
| Endpoint MRMS.API | 4 nhóm (A1–A4) | 0 | 1 (`/cai-dat` shell) | 0* | 2 (A1, A3) | 1 (A4) |
| View `.cshtml` | 64 file (18 root + 46 area) | — | — | — | — | — |

\* A2 `GetTokenbyProxy` vừa BLOCKED (API shed) vừa phụ thuộc quyết định credential —
ghi “chưa rõ” trong bảng §6.

**Kết luận phạm vi đợt 2 hạn chế:** portal làm được thật login + shell điều hướng +
dashboard dữ liệu tham chiếu thật + probe trạng thái kết nối live. Toàn bộ dữ liệu
nghiệp vụ hồ sơ (trang đầu bệnh án, ký nhận/mượn-trả, danh mục, báo cáo, lịch sử)
đều chặn ở DB MRMS nội bộ (Web 5232 đang shed, MRMS.API 5332 không có endpoint)
hoặc ở JWT/AuthCenter — không có đường nào làm được thật trong đợt 2 mà không vi
phạm blocker (không tự mint JWT, không đoán credential, không ghi trực tiếp DB từ
BFF, không khởi động lại service shed khi chưa có lệnh, không gọi action ghi CSV).
Mở khóa cần, theo thứ tự: (1) user quyết credential app nội bộ + chạy lại
AuthCenter 8015/8016 → mở BLOCKED-JWT; (2) quyết định chạy lại MRMS Web 5232 /
MRMS.API 5332 (RAM) hoặc thêm endpoint hồ sơ vào MRMS.API → mở BLOCKED-NO-API;
(3) làm lại luồng xuất CSV thành xuất file tải về có xác nhận → mở HARD-BAN #58.

## 8. Thiết kế UI theo §10.1 (nghiên cứu trước khi thiết kế — tự approve)

Nguồn pattern (chỉ học pattern/flow, không copy thiết kế có bản quyền):
Epic “cockpit” + Cerner 3-pane (menu trái — dữ liệu giữa — trao đổi phải), nghiên
cứu usability EHR PMC 2025, và pattern quản lý hồ sơ bệnh án của Epic/Cerner
(xem `docs/architecture/research-references.md`).
Áp dụng cho MRMS — module quản lý hồ sơ bệnh án:

- **Luồng chuẩn:** lưu trữ trang đầu bệnh án → ký nhận / mượn-trả hồ sơ → số hóa /
  xem trước (cây văn bản) → danh mục (khoa, phí) → báo cáo thống kê → xuất kho hồ sơ.
- **Layout:** sidebar điều hướng theo luồng trên; trang `/trang-dau-benh-an` và
  `/nhan-ho-so` dùng form lọc thật + bảng rỗng có lý do (đúng cột grid gốc);
  alert chặn (BLOCKED-NO-API / BLOCKED-JWT / HARD-BAN) hiển thị cố định, không
  phải toast dismiss được (chuẩn an toàn lâm sàng).
- **Trạng thái:** mọi trang đủ loading/empty/error/success; bảng rỗng ghi rõ
  *vì sao* rỗng (endpoint nào chặn, mở khóa bằng gì) thay vì “Chưa có dữ liệu”
  chung chung; nút bị chặn vẫn bấm được để thấy lý do chặn (không nút chết,
  không nút giả thành công). Nút “Xuất” CSV bấm được và trả HARD-BAN thật —
  không gọi action ghi file của .NET.
- **Tự approve (vai senior, §10.2):** thiết kế trên đạt chuẩn duyệt — không trang
  trống, không nút giả, responsive (sidebar thu gọn ở mobile), a11y cơ bản
  (label, `role=alert/status`, tương phản ≥ 4.5:1 theo token, touch target 44px).
