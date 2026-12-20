# ROUTE INVENTORY — CIS / Khám chữa bệnh ngoại trú (Next.js đợt 4, phạm vi hạn chế)

- **Ngày lập:** 2026-12-11
- **Nguồn đối chiếu:** `~/workspace/openhis-core/Newtouch.HIS.CIS` — web CIS
  (`Newtouch.CIS.Web`, port .NET 5234 — **đang SHED, chỉ đọc**),
  CIS.API (`Newtouch.CIS.API`, port 5334 — **đang SHED, chỉ đọc**),
  framework web dùng chung (`NewtouchHIS.Framework.Web` — các `*BaseController`),
  BaseAPI (`HIS.BaseAPI`, port 7001), Sett.API (`Sett.API`, port 7002),
  `Newtouch.CIS.Web/appsettings.json` (`AppId: CIS`,
  `AppName: CIS Hệ thống khám chữa bệnh`,
  `Top_OrganizeId: 6d5752a7-234a-403e-aa1c-df8b45d3469f`,
  `Is_CheckChkCode: false`, `LoginFailedTimesLimit_Count: 3`,
  `EnableMultipleLoginLimit: true`, `MultipleLoginLimit_Count: 10`,
  `UALoginAddress: Login/UALogin`).
- **Số liệu đo thật từ repo (sửa plan §2):** plan ghi "65 controllers, 311 views"
  cho `Newtouch.CIS.Web`. Đếm thật:
  - **65 controllers ✓** (13 root + 2 `Areas/ClinicManage` + 11 `Areas/DoctorManage`
    + 20 `Areas/NurseManage` + 1 `Areas/QueueManage` + 1 `Areas/ReportManage`
    + 11 `Areas/SystemManage` + 6 `Areas/TemplateManage`) — khớp plan về số lượng.
  - **312 file `.cshtml` — plan ghi 311 là sai**: 85 `Views/` + 227 `Areas/`
    (266 file trang không bắt đầu `_` + 46 partial/layout bắt đầu `_`).
  - **814 action routable**: 704 action tự viết + 110 action kế thừa.
    Cách đếm tự viết: regex `public … (IActionResult|ActionResult|JsonResult|
    FileResult|ContentResult|ViewResult|PartialViewResult|RedirectResult|object|
    List<…>|string|Task) …(…)` trên file đã bỏ comment, loại constructor, loại
    `[NonAction]` (`OrderExecutionController.doOrderExecution`; `Validatepatryrq`
    trả `void` nên regex không đếm ngay từ đầu). Kế thừa: 38 `Index()` + 57 `Form()`
    từ `BaseController` cho 59 controller `OrgControllerBase` không tự viết;
    6 action `object`/`List` từ `ClientsDataBaseController` (`GetItemDetailsList`,
    `GetCataloguesComparisonList`, `GetMenuList`, `GetEnumList`,
    `GetsysNationalityList`, `GetsysNationList`); 4 action từ `LoginBaseController`
    (`GetAuthCode`, `CheckLogin`, `OutLogin`, `GetUALoginAddres` — không tính
    `CheckChkCode` bool, cùng quy ước PDS); 2 `Index()`/`Form()` cho
    `ClientsDataController`; 3 cho 2 controller `ControllerBase`
    (`ClinicMetting` kế thừa `Form()`; `InfusionManage` kế thừa `Index()`+`Form()`).
  - **CIS.API: 14 controller, 24 endpoint** (xem §5).
- **Nguyên tắc:** không bịa route. Route nào chưa có dữ liệu thật thì ghi rõ
  trạng thái chặn + điều kiện mở khóa, không mock số liệu, không trang trống.

## 0. Trạng thái dùng chung

| Ký hiệu | Nghĩa | Điều kiện mở khóa |
|---|---|---|
| DONE | Làm được thật, đã verify live qua BFF → BaseAPI .NET | — |
| SHELL | UI shell Next.js đã có (đủ loading/empty/error/success, không nút giả); dữ liệu thật chưa về được | Theo từng dòng dưới |
| BLOCKED-JWT | Dữ liệu cần JWT BaseAPI / token Sett.API / token CIS.API; BFF không tự mint JWT, không đoán credential | User quyết "internal-client credential source" (chờ từ 2026-10-27) + chạy lại AuthCenter 8015/8016 (token Sett.API: quyết F-API-01) |
| BLOCKED-NO-API | Dữ liệu nằm ở DB `Newtouch_CIS` / `NewtouchHIS_Base` qua domain service/repo của CIS Web .NET 5234, không có endpoint API nào cho BFF gọi | Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám vào CIS.API 5334 |
| HARD-BAN | Bản .NET gốc cũng không làm được / cấm làm | Không mở |

**Đã verify live ở Phase 0 + P1 (cùng đường BaseAPI):**
`POST /api/login/CheckPwd` → 200, `code 10000`, `userId b245a633-1976-4dae-9153-58afed9d2b70`,
`account 000000`; sai mật khẩu → `code 40004` "Mật khẩu không đúng, vui lòng nhập lại".
`GetMediUsageList` / `GetDrugFormulationUsageList` (AllowAnonymous) dùng được.
`GetMenuList`, `GetUserInfo`, `OrgList`, `GetsysDepartList`, `GetSysUserPage` không JWT → 401 "Xác thực token thất bại".
**AppId BFF của portal này là `CIS`** (đọc trong `Newtouch.CIS.Web/appsettings.json`,
`BusinessConfig.AppId`) — CheckPwd với AppId=`CIS` chưa từng verify trước vòng này,
sẽ verify ở E2E vòng này (login đúng 1 lần).

**Phân loại action (814) theo nguồn dữ liệu — không trùng lặp:**
DONE 4 (`Login/Index`, `Login/CheckLogin`, `Login/OutLogin`, `Home/Index` — trang
dashboard Next.js `/` với dữ liệu tham chiếu thật + probe live) / **BLOCKED-JWT 14**
/ **BLOCKED-NO-API 793** / **HARD-BAN 3** (`Home/Default`, `Home/GetNewFieldUniqueValue`,
`Login/GetAuthCode`). **Route Next.js: 43 route** — DONE 4 (`/login`, `/`, `/gioi-thieu`,
`/chon-co-so`) + SHELL 39 (bao phủ toàn bộ 65 controller). SHELL là trạng thái route,
không phải phân loại action: mỗi trang shell hiển thị đúng panel chặn theo nguồn dữ liệu
của controller gốc.

**Lưu ý 1 — dữ liệu khám đọc ở đâu:** gần như toàn bộ controller nghiệp vụ CIS
(`MedicalRecord`, `PatientList`, `DoctorsAdvice`, `Prescription`, `Infusion`,
`OrderAudit`, `OrderExecution`, `InpatientList`, `EntryRegistration`...) đọc trực tiếp
qua domain service / repository SqlSugar của CIS Web (`IMedicalRecordDmnService`,
`IInpatientPatientDmnService`, `IDoctorsAdviceDmnService`...) vào DB `Newtouch_CIS`
(đọc `Sys_Organize`/`Sys_Department` ở `NewtouchHIS_Base` qua `SqlSugarDbContext` —
xem `HomeController.GetOrgName`). Không controller nào trong số đó gọi BaseAPI.
Vì vậy dữ liệu khám là **BLOCKED-NO-API**, không phải BLOCKED-JWT — kể cả khi có
JWT BaseAPI thì BFF vẫn không có đường nào lấy được bệnh án / đơn thuốc / y lệnh.

**Lưu ý 2 — 6 action CIS gọi Sett.API thật (BLOCKED-JWT, không phải NO-API):**
`SiteSettAPIHelper.Request` xuất hiện ở 4 file (6 chỗ gọi):
`MedicalRecordController.SaveMedicalRecord` (:559, ký bệnh án — SignInState) và
`pullHistoryMRApi` (:947), `PatientListController.SelectNotYetTreateList` (:223,
danh sách chờ khám), `EntryRegistrationController.GetPatList` (:214, danh sách chờ
nhập viện), `QueueInfoController.CallNumber` (:91, gọi số — SignInState),
`InfusionController.SyncSettRpDetail` (đồng bộ chi tiết toa). Token Sett.API do
`SiteSettAPIHelper.GetToken()` cấp qua `GetTokenFromApi` (F-API-01 localhost-trust —
chờ user quyết); CIS Web **không** gọi `GetTokenFromApi` trực tiếp (0 kết quả).
Stub BFF `GET /api/cis/sett-query` 503 (0 caller) đã gỡ dot-2001; panel F-API-01 giữ ở trang chủ / hàng đợi, không dữ liệu giả.

**Lưu ý 3 — CIS.API 5334 không phải đường dữ liệu của CIS Web:** appsettings CIS Web
không có `SiteCisAPIHost` (chỉ có `SiteYfykAPIHost` 5337 — PDS.API, dùng cho
`MedicalRecord.SyncToPDSRequest`); CIS Web không gọi CIS.API. CIS.API phục vụ
client ngoài/mobile: 24 endpoint, hầu hết `[DefaultAuthorize]` — cần token Redis do
CIS.API `Auth/GetToken` cấp (kiểm tra credential thật qua BaseAPI CheckPwd;
`GetTokenbyProxy` thì kiểm tra qua `IAccessAuthDmnService.Authorized` — bảng
`xt_accessregistor`; `Authorized()` false vẫn trả SUCCESS nhưng `sub_msg` khác
— client phải kiểm tra `sub_msg`). Ngoại lệ không gắn `[DefaultAuthorize]` ở cấp
controller: `UAController` (`GetUserInfo`), `InsideGeneralController`;
`CmmTestsController` và `DefaultController` cũng không gắn ở cấp controller
(chưa xác minh `ApiControllerBase` có bắt token không).
`TestsController` 0 action (scaffold trống).

**dot-76 — BFF ĐÃ gọi CIS.API cho 2 tra cứu chỉ-đọc (E4 + E5):** JWT AuthCenter
không dùng được cho CIS.API (probe `auth-probe.json`: JWT trong body thiếu
TokenType → 40004 `TOKEN_TYPE_IS_REQUIRED`; JWT qua header Bearer →
40004 `TOKEN_IS_REQUIRED` — CIS.API không có Bearer filter; token phải nằm
trong body). `GetTokenbyProxy` chết 20000 (bảng `xt_accessregistor` thiếu trên
demo DB). Đường dùng được: `Auth/GetToken` bằng tài khoản dịch vụ `svc-nextjs`
(credential chỉ qua env `SVC_NEXTJS_*`, BFF tự MD5; token GUID Redis, TTL 20
phút trượt; `GetToken` kiểm tra credential thật qua BaseAPI CheckPwd — KHÔNG
qua `Authorized()`/`xt_accessregistor`, chỉ `GetTokenbyProxy` mới dùng
`Authorized()`). BFF: `GET /api/cis/treatment-info?mzh=` ←
`PatientTreatmentInfoQuery` (E4, 1 lượt khám; demo 3 mzh) và
`GET /api/cis/inpatient-info?zyh=&xm=` ← `InpatientBaseInfo` (E5, 1 BN;
demo duy nhất 01000/A Binh; xm sai → 10000 + data null = không tìm thấy).
Số giấy tờ `zjh`/`sfzh` + số thẻ `kh`/`cardno` strip ở BFF, không trả browser. **Không build:**
E1/E2/E3 (`MzBespeakRegister*` — `mz_yygh` + `xt_bespeakRegister` rỗng toàn
bảng demo, mở lại khi có dữ liệu hẹn thật); E6 `GetBaShData` (không expose qua
BFF — bản chất gọi duyệt/ghi audit, chờ quyết luồng duyệt riêng).

**Lưu ý 4 — UALogin (DONE dot-87, theo mẫu dot-84 đã merge ở web-sso):** CIS **có** action `Login/UALogin` thật (kế thừa `LoginBaseController`,
đọc `OperatorModel` từ Redis theo `access_token`, giống OR/MRMS/HOSP — khác SSO).
Portal Next.js NHẬN phiên SSO .NET: route `GET /api/auth/sso-adopt?next=...` + middleware rewrite khi có cookie SSO
(đọc Redis `OHIS:<token>` trực tiếp, từ chối `SIDELINED`, map OperatorModel tường minh — KHÔNG qua BaseAPI `GetUserInfo`
vì đã chứng minh trả 40001 cả với token sống, lỗi điều kiện ngược của vendor, ngoài phạm vi). `ReturnSSOHome` có thật.
`GetUALoginAddres` kế thừa từ `LoginBaseController`. `UALoginPre` / `SSOCallback` không có trong cây CIS
(xem comment `LoginController.cs:28-35`). Đăng nhập trực tiếp bằng form BFF CheckPwd giữ nguyên.

**Lưu ý 5 — không có form đổi mật khẩu:** `RevisePassword` = 0 kết quả trong cây CIS
(comment `SysUserController.cs:25` ghi rõ không port form đổi mật khẩu). Không port
form đổi mật khẩu.

**Lưu ý 6 — Home/Default là trang trống, Home/GetNewFieldUniqueValue là HARD-BAN:**
`Views/Home/Default.cshtml` chỉ 17 dòng — trang trống với ảnh nền (`index.png`), không
có nội dung để migrate → HARD-BAN (dashboard Next.js `/` là khung mới theo chuẩn
Epic Ambulatory, không copy trang trống). `HomeController.GetNewFieldUniqueValue`
ghi live DB để sinh mã duy nhất (`EFDBBaseFuncHelper.GetNewFieldUniqueValue`) —
không bao giờ gọi như probe, giống Base Web → HARD-BAN. `Home/SwithOrg` chỉ chấp nhận
đổi về đúng org hiện tại (đơn cơ sở); `/chon-co-so` hiển thị org hiện tại từ session,
không cho chọn org khác. `Home/MSGQuery` + `NoticeReadSync` là action phụ của header —
BLOCKED-NO-API (đọc DB CIS/Base qua CIS Web).

**Lưu ý 7 — controller 0 action tự viết vẫn có trang:** `DietaryAdvice` (DoctorManage),
`Takemedicine`, `Words`, `sldAPPlication`, `DiagnosticTemplate` chỉ kế thừa
`Index()`/`Form()` từ `OrgControllerBase` — nhưng đều có view `.cshtml` riêng
(`Views/DietaryAdvice`, `Views/Takemedicine`, `Views/Words`, `Views/sldAPPlication`,
`Views/DiagnosticTemplate`) do `Index()` kế thừa render. Trang Next.js tương ứng
là shell (tu-van-dinh-duong, tu-vung-bac-si, mau-benh-an...), không bịa thêm action.

**Lưu ý 8 — tên menu CIS chưa có dấu (deferred, LOOP-1000):** tên mục menu CIS trong
`Sys_Module` chưa có dấu — nhãn Next.js dùng tiếng Việt có dấu đã dịch, không đổi
dữ liệu gốc, không tự sửa bừa.

## 1. Bảng controller → route Next.js (số action = tự viết; kế thừa xem §0)

### 1.1. Root (13 controller)

| Controller (.NET) | Action tự viết | Route Next.js | Trạng thái |
|---|---|---|---|
| `LoginController` (Index, UALogin, ReturnSSOHome + 4 kế thừa LoginBase) | 3 | `/login` | DONE (Index/CheckLogin/OutLogin); UALogin + GetAuthCode: BLOCKED-JWT / HARD-BAN (captcha tắt, `Is_CheckChkCode: false`) |
| `HomeController` (Index, Default, UserOrgChoose, SwithOrg, GetNewFieldUniqueValue, MSGQuery, NoticeReadSync) | 7 | `/`, `/chon-co-so` | DONE (`/` dashboard + chọn cơ sở đơn org); Default + GetNewFieldUniqueValue: HARD-BAN |
| `MedicalRecordController` (OutpatientPatientQuery, GetPatJzJson, SaveMedicalRecord, GetcfByJzId, pullHistoryMRApi, GetLisSqdhGridJson, SyncToPDSRequest...) | 75 | `/kham-benh` | BLOCKED-NO-API; SaveMedicalRecord + pullHistoryMRApi: BLOCKED-JWT (Sett.API) |
| `PatientListController` (PatientList, SelectNotYetTreateList, PatZySettInfobyJsnm...) | 27 | `/danh-sach-benh-nhan` | BLOCKED-NO-API; SelectNotYetTreateList: BLOCKED-JWT (Sett.API) |
| `PrescriptionController` | 24 | `/don-thuoc` | BLOCKED-NO-API |
| `MainBusinessController` | 14 | `/nghiep-vu-chinh` | BLOCKED-NO-API |
| `OutpatientNurseController` | 14 | `/dieu-duong-ngoai-tru` | BLOCKED-NO-API |
| `ApplyController` (root) | 3 | `/chi-dinh-xet-nghiem` | BLOCKED-NO-API |
| `BespeakRegisterController` | 1 | `/dang-ky-kham` | BLOCKED-NO-API |
| `ClientsDataController` (GetClientsDataJson, GetAsyncClientsDataJson + 6 kế thừa ClientsDataBase + Index/Form) | 2 | — (BFF `/api/menu`) | BLOCKED-JWT (GetMenuList… cần JWT) |
| `ErrorController` (HttpError, Forbidden) | 2 | `error.tsx` / `not-found.tsx` | DONE (trang lỗi Next.js) |
| `InfusionManageController` (Query + Index/Form kế thừa) | 1 | `/truyen-dich` | BLOCKED-NO-API |
| `SysObjectActionRecordController` | 1 | `/he-thong` | BLOCKED-NO-API |

### 1.2. Areas/DoctorManage (11 controller)

| Controller | Action | Route Next.js | Trạng thái |
|---|---|---|---|
| `DoctorsAdviceController` (AdviceList, AdviceStop, TransferWardStop, HistoricalOrders, saveAsTemplate...) | 32 | `/chi-dinh` | BLOCKED-NO-API |
| `MedicineController` | 15 | `/don-thuoc` (tra cứu thuốc kê đơn) | BLOCKED-NO-API |
| `OutpatientQueryController` | 13 | `/tra-cuu-ngoai-tru` | BLOCKED-NO-API |
| `OperationController` | 10 | `/chi-dinh-phau-thuat` | BLOCKED-NO-API |
| `ElectronicPrescriptionController` (examForm, medicineForm, cfForm, backForm, GetGridJson) | 6 | `/don-thuoc-dien-tu` | BLOCKED-NO-API |
| `ApplyController` (sqdh) | 3 | `/chi-dinh-xet-nghiem` | BLOCKED-NO-API |
| `OrginalController` | 3 | `/benh-an-goc` | BLOCKED-NO-API |
| `RehabController` (chỉ kế thừa Index/Form) | 2 | `/vat-ly-tri-lieu` | BLOCKED-NO-API |
| `DietaryAdviceController` (chỉ kế thừa Index/Form) | 0 | `/tu-van-dinh-duong` | BLOCKED-NO-API |
| `TakemedicineController` (chỉ kế thừa Index/Form) | 0 | `/don-thuoc` (hướng dẫn uống thuốc) | BLOCKED-NO-API |
| `WordsController` (chỉ kế thừa Index/Form) | 0 | `/tu-vung-bac-si` | BLOCKED-NO-API |

### 1.3. Areas/NurseManage (20 controller)

| Controller | Action | Route Next.js | Trạng thái |
|---|---|---|---|
| `OrderAuditController` (submitOrderList, InputresultsSkintest, PrepareMedicineApply...) | 35 | `/duyet-y-lenh` | BLOCKED-NO-API |
| `WardMaintenanceController` | 31 | `/quan-ly-giuong` | BLOCKED-NO-API (cột BedNo còn thiếu — deferred, §6) |
| `PrepareMedicineController` | 25 | `/chuan-bi-thuoc` | BLOCKED-NO-API |
| `OrderExecutionController` (submitOrderExecutionList...; 2 `[NonAction]`) | 21 | `/thuc-hien-y-lenh` | BLOCKED-NO-API |
| `EntryRegistrationController` (EntryAreaFrom, GetPatList, GetBedList, ChangeBed...) | 20 | `/nhap-vien` | BLOCKED-NO-API; GetPatList: BLOCKED-JWT (Sett.API) |
| `InfusionController` (PatientListQuery, StartInfusion, EndInfusion, SyncSettRpDetail...) | 20 | `/truyen-dich` | BLOCKED-NO-API; SyncSettRpDetail: BLOCKED-JWT (Sett.API) |
| `InpatientVitalSignsController` | 18 | `/sinh-hieu` | BLOCKED-NO-API |
| `InpatientListController` (Inpatient, MedicalorderQuery, InHosFee, InHosMedReturn...) | 16 | `/danh-sach-noi-tru` | BLOCKED-NO-API |
| `OutpatientConsultController` | 16 | `/tu-van-benh-nhan` | BLOCKED-NO-API |
| `DepartmentSuppliesController` | 15 | `/kho-khoa` | BLOCKED-NO-API |
| `AllergyController` (GetMzPatientListJson, GetZyPatientListJson, SaveAllergyInfo...) | 13 | `/di-ung` | BLOCKED-NO-API |
| `ProfitAndLossController` | 12 | `/kho-khoa` | BLOCKED-NO-API |
| `DietaryAdviceController` (NurseManage) | 11 | `/tu-van-dinh-duong` | BLOCKED-NO-API |
| `StockInventoryController` | 9 | `/kho-khoa` | BLOCKED-NO-API |
| `InpatientMedReturnController` | 6 | `/tra-thuoc-noi-tru` | BLOCKED-NO-API |
| `ExceReportPrintController` | 6 | `/in-an` | BLOCKED-NO-API |
| `StockCarryOverController` | 6 | `/kho-khoa` | BLOCKED-NO-API |
| `BedLevelChargeController` | 4 | `/quan-ly-giuong` | BLOCKED-NO-API |
| `TreatmentPrintController` | 2 | `/in-an` | BLOCKED-NO-API |
| `sldAPPlicationController` (chỉ kế thừa Index/Form) | 0 | `/chuan-bi-thuoc` | BLOCKED-NO-API |

### 1.4. Areas/ClinicManage + QueueManage + ReportManage (4 controller)

| Controller | Action | Route Next.js | Trạng thái |
|---|---|---|---|
| `ClinicApplyController` (GetClinicApplyGridJson, Accept, Back, EnterMetting, yczlEndOpetration) | 7 | `/lich-hen-phong-kham` | BLOCKED-NO-API |
| `ClinicMettingController` (override Index) | 1 | `/hoi-chan` | BLOCKED-NO-API |
| `QueueInfoController` (Index, CallNumber) | 3 | `/hang-doi` | BLOCKED-NO-API; CallNumber: BLOCKED-JWT (Sett.API SignInState) |
| `ReportController` (ReportManage; 18 view Report) | 23 | `/bao-cao` | BLOCKED-NO-API |

### 1.5. Areas/SystemManage (11 controller)

| Controller | Action | Route Next.js | Trạng thái |
|---|---|---|---|
| `BespeakRegisterManageController` | 19 | `/danh-muc` | PARTIAL (dot-2006: đọc lịch `SelectSysBespeakregister` qua workspace `quan-ly-dat-lich`; xếp lịch ghi chờ quyết, lưu/hủy hẹn ở `/dang-ky-kham`) |
| `BodyPartsController` | 13 | `/tu-dien-phu` | BLOCKED-NO-API |
| `BaseDataController` | 11 | `/danh-muc` | BLOCKED-NO-API |
| `SysRoleController` | 8 | `/he-thong` | BLOCKED-NO-API |
| `SysUserController` (không có form đổi mật khẩu) | 7 | `/he-thong` | BLOCKED-NO-API |
| `AuxiliaryDictionaryController` | 5 | `/tu-dien-phu` | BLOCKED-NO-API |
| `DoctorRemarkController` | 5 | `/tu-dien-phu` | BLOCKED-NO-API |
| `InspectionCategoryController` | 5 | `/danh-muc` | PARTIAL (dot-2006: đọc loại xét nghiệm `GetListByOrg` qua workspace `loai-xet-nghiem`; thêm/sửa/xóa ghi chờ quyết) |
| `VisitDeptSetController` | 5 | `/danh-muc` | BLOCKED-NO-API |
| `UsageLinkageController` | 4 | `/tu-dien-phu` | BLOCKED-NO-API |
| `SysDepartmentController` (GetSelectJson) | 1 | `/khoa-phong` | BLOCKED-NO-API |

### 1.6. Areas/TemplateManage (6 controller)

| Controller | Action | Route Next.js | Trạng thái |
|---|---|---|---|
| `DoctorServiceTemplateController` | 11 | `/mau-chi-dinh` | BLOCKED-NO-API |
| `PresTemplateController` | 11 | `/mau-don-thuoc` | BLOCKED-NO-API |
| `InspectionTemplateController` | 10 | `/mau-chi-dinh` | BLOCKED-NO-API |
| `GroupPackageController` | 5 | `/mau-chi-dinh` | BLOCKED-NO-API |
| `MRecordTemplateController` | 4 | `/mau-benh-an` | BLOCKED-NO-API |
| `DiagnosticTemplateController` (chỉ kế thừa Index/Form) | 2 | `/mau-benh-an` | BLOCKED-NO-API |

## 2. Route Next.js đã làm (46 route)

| Route | Nguồn .NET | Trạng thái |
|---|---|---|
| `/login` | `Login/Index` + CheckPwd qua BFF | DONE |
| `/` (dashboard) | `Home/Index` + dữ liệu tham chiếu thật + probe live 4 endpoint JWT | DONE |
| `/gioi-thieu` | Trang tĩnh mô tả luồng khám (CIS không có action About riêng) | DONE |
| `/chon-co-so` | `Home/UserOrgChoose` + SwithOrg (đơn cơ sở) | DONE |
| `/tra-cuu-ngoai-tru/dieu-tri` | CIS.API `PatientTreatmentInfoQuery` (E4, mzh) | DONE (dot-76, dữ liệu thật; dot-108 thêm deep-link `?mzh=`) |
| `/danh-sach-noi-tru/thong-tin-co-ban` | CIS.API `InpatientBaseInfo` (E5, zyh+xm) | DONE (dot-76, dữ liệu thật; dot-108 thêm deep-link `?zyh=&xm=`) |
| `/danh-sach-noi-tru/y-lenh` | WebAPI.Manage 8016 `GetDoctorAdviceRecore` (zyh + yzlx cq/ls/dr/zx; gốc `InpatientListController.MedicalorderQuery`) | DONE (dot-101 #96, dữ liệu thật: 4 y lệnh dài hạn zyh 01000, đều Dừng; 3 tab còn lại rỗng thật; dot-108 thêm deep-link `?zyh=&yzlx=`) |
| `/ho-so-benh-nhan-360` | Ghép E4 + E5 + y lệnh #96 + DRG #90 thành 1 trang 5 tab (mẫu Epic OneChart/Chart Review) | DONE (dot-108 #116, dữ liệu thật; tab Xét nghiệm chỉ link sang `/tra-cuu-lis-pacs/*`, không bảng kết quả giả; không tab Đơn thuốc — #88 dừng) |
| `/tu-dien-chan-doan` | WebAPI.Manage 8016 `HisDiagnoseQuery` (V_HIS_DIAGNOSE, 37.781 dòng; ô tìm kiếm lớn + phân trang server-side, BFF cache 60s) | DONE (dot-102 #98, dữ liệu thật; ZDDM_ICD10 = ZDDM ở mọi dòng — không phải map ICD-10 chuẩn; lẫn mã Đông y ZY*/ZZ*) |
| `/tu-dien-thu-thuat` | WebAPI.Manage 8016 `HisOperationQuery` (V_HIS_OPERATION, 13.470 dòng; mã ICD-9-CM + SSJB) | DONE (dot-102 #98, dữ liệu thật; toàn bộ SSJB=1 ở demo) |
| `/danh-muc-xet-nghiem-lis` | WebAPI.Manage 8016 `LisFeeItemQuery` (V_Lis_FeeItem, 20 hạng mục có giá LIS) | DONE (dot-102 #99a, dữ liệu thật; chỉ 20 hạng mục LIS, không phải toàn bộ danh mục xét nghiệm; #99b HisFeeItemQuery DỪNG — 0 dòng) |
| 39 trang shell (§1) | Toàn bộ 65 controller (§1.1–1.6) | SHELL — panel chặn đúng loại (NO-API / JWT) + form đúng tên field gốc, submit hiện chặn thật |

## 3. BFF (Route Handlers)

| Route BFF | Nguồn .NET | Trạng thái |
|---|---|---|
| `POST /api/auth/login` | BaseAPI `CheckPwd` (AllowAnonymous), AppId `CIS` | DONE (verify live ở E2E) |
| `POST /api/auth/logout`, `GET /api/auth/session` | Session BFF httpOnly, sliding 30 phút | DONE |
| `GET /api/connection-status` | Probe live `OrgList`, `GetsysDepartList`, `GetSysUserPage`, `GetMenuList` | DONE (200, 4/4 blocked 401 thật) |
| `GET /api/drug-usage`, `GET /api/drug-formulations` | BaseAPI AllowAnonymous | DONE (dữ liệu thật 43 / 36) |
| `GET /api/menu` | BaseAPI `GetMenuList` | 503 BLOCKED-JWT |
| `GET /api/cis/patients` (`mzh/xm/ksrq/jsrq`) | `PatientListController` (DB CIS) | 503 BLOCKED-NO-API |
| `GET /api/cis/treatment-info` (`mzh`) | CIS.API `PatientSeekingInfo/PatientTreatmentInfoQuery` (E4) | DONE (dot-76, dữ liệu thật; `zjh`/`kh` strip ở BFF) |
| `GET /api/cis/inpatient-info` (`zyh/xm`) | CIS.API `PatInfo/InpatientBaseInfo` (E5) | DONE (dot-76, dữ liệu thật; `sfzh`/`cardno` strip ở BFF; data null = không tìm thấy) |
| `GET /api/cis/y-lenh-noi-tru` (`zyh/yzlx/yzzt/page/pageSize`) | WebAPI.Manage 8016 `MedicalDoctorsAdvice/GetDoctorAdviceRecore` (app-token His.NextJS) | DONE (dot-101 #96, dữ liệu thật; 4 tab cq/ls/dr/zx, lọc Yzzt BFF-side; yzlx 6/7 bị service lọc cứng nên không hiện) |
| `GET /api/cis/nhom-drg` (`zyh`) | WebAPI.Manage 8016 `DRGGrouper/DrgGroupByMedRecord` (app-token His.NextJS; record dựng từ `MedicalCenterPatInfo` + `MedicalCenterDiaglist`, cùng mẫu dot-86 web-mrqc) | DONE (dot-108 #116, dữ liệu thật: hồ sơ 01000 → mã DRG 0000, status 无法入组; chỉ mã nhóm, không tên; không batch/ví dụ vendor) |
| `GET /api/lis-pacs/his-diagnose` (`keyword/page/pageSize`) | WebAPI.Manage 8016 `lis/HisDiagnoseQuery` (app-token His.NextJS) | DONE (dot-72 route + dot-102 trang riêng; 37.781 dòng, cache full list 60s + lọc/phân trang BFF-side) |
| `GET /api/lis-pacs/his-operation` (`keyword/page/pageSize`) | WebAPI.Manage 8016 `lis/HisOperationQuery` (app-token His.NextJS) | DONE (dot-72 route + dot-102 trang riêng; 13.470 dòng, cache full list 60s + lọc/phân trang BFF-side) |
| `GET /api/lis-pacs/lis-fee-item` (`keyword/page/pageSize`) | WebAPI.Manage 8016 `lis/LisFeeItemQuery` (app-token His.NextJS) | DONE (dot-72 route + dot-102 trang riêng; 20 hạng mục LIS có giá) |
| `GET /api/cis/encounter` (`jzId/mzh/xm`) | `MedicalRecord.OutpatientPatientQuery` (DB CIS) | 503 BLOCKED-NO-API |
| ~~`GET /api/cis/sett-query`~~ | Sett.API qua `SiteSettAPIHelper` (6 action §0 lưu ý 2) | ĐÃ GỠ dot-2001 (stub 503, 0 caller; panel F-API-01 giữ) |

## 4. Những gì KHÔNG làm ở đợt 4 (ghi rõ, không giấu)

- Dữ liệu khám thật (bệnh án, đơn thuốc, y lệnh, hàng đợi, sinh hiệu...): BLOCKED-NO-API / BLOCKED-JWT — chờ mở khóa (§0).
- Nhận phiên SSO .NET về Next.js (`UALogin`): DONE dot-87 (route adopt + middleware rewrite, theo mẫu dot-84).
- Form đổi mật khẩu: không tồn tại ở CIS (RevisePassword = 0) — không port.
- `Home/Default`: HARD-BAN (trang trống gốc).
- `Home/GetNewFieldUniqueValue`: HARD-BAN (ghi live DB).
- `GetAuthCode`: HARD-BAN (captcha tắt, `Is_CheckChkCode: false`).
- Cutover / UAT: chưa đủ DOD §5 (chưa có dữ liệu khám thật, chưa UAT).

## 5. CIS.API (`Newtouch.CIS.API`, port 5334 — 14 controller, 24 endpoint)

CIS Web không gọi CIS.API (không có `SiteCisAPIHost` trong appsettings).
API phục vụ client ngoài/mobile. Hầu hết endpoint cần token Redis do
`Auth/GetToken` cấp (kiểm tra credential thật qua `Authorized()`).

| Controller (CIS.API) | Endpoint | Auth | Ghi chú |
|---|---|---|---|
| `AuthController` | `GetToken`, `GetTokenbyProxy` | Kiểm tra credential thật (`Authorized()`, `xt_accessregistor`) | Cấp token Redis; `Authorized()` false vẫn SUCCESS nhưng `sub_msg` khác |
| `PatInfoController` | `UpdateInpatientBasicInfo`, `UpdatebrxzInfo`, `InpatientBaseInfo` | `[DefaultAuthorize]` | Thông tin bệnh nhân nội trú; `InpatientBaseInfo` (E5) ĐÃ MỞ qua BFF dot-76 (token GUID svc-nextjs); 2 action Update là ghi — không build |
| `PrescriptionController` | `UpdateChargeStatus`, `UpdateChargeStatusApi`, `UpdateChargeTbz` | `[DefaultAuthorize]` | Cập nhật trạng thái thu phí đơn thuốc; caller hợp pháp là Sett Web |
| `MzBespeakRegisterController` | `MzBespeakRegisterQuery`, `MzBespeakRegisterSchedulingQuery`, `MzAlreadyBespeakRegisterCountQuery`, `KeepAnAppointment` | `[DefaultAuthorize]` (4 action) | Đặt lịch hẹn khám ngoại trú; E1/E2/E3 KHÔNG build (dot-76: `mz_yygh` + `xt_bespeakRegister` rỗng toàn bảng demo — mở lại khi có dữ liệu hẹn thật); `KeepAnAppointment` là ghi — không build |
| `HospitalizedBusinessController` | 2 endpoint | `[DefaultAuthorize]` | Nghiệp vụ nội trú |
| `PatientTreatmentInfoController` | 1 endpoint | `[DefaultAuthorize]` | Thông tin điều trị bệnh nhân; `PatientTreatmentInfoQuery` (E4) ĐÃ MỞ qua BFF dot-76 (token GUID svc-nextjs) |
| `ReviewController` | `GetBaShData` | `[DefaultAuthorize]` | Review bệnh án; E6 KHÔNG expose qua BFF (dot-76: bản chất gọi duyệt/ghi audit, chờ quyết luồng duyệt riêng) |
| `CQKRLIsController` | `GetLisReport` | Chưa xác minh (không gắn `[DefaultAuthorize]` ở controller; `ApiControllerBase` có thể bắt token) | Kết quả LIS |
| `InsideGeneralController` | `MqGeneralTask` | Không gắn `[DefaultAuthorize]` | `MqGeneralTask` chạy thật |
| `UAController` | `GetUserInfo` | Không gắn `[DefaultAuthorize]` | Lấy thông tin user theo token UA |
| `CmmTestsController` | `TcmHis01` | Chưa xác minh (không gắn `[DefaultAuthorize]` ở controller) | Test chung (cmm_his_01 — xem G6 #7) |
| `DefaultController` | `Get`, `Post`, `Put`, `Delete` | Chưa xác minh (không gắn `[DefaultAuthorize]` ở controller) | Scaffold mặc định |
| `TestsController` | 0 endpoint | — | Scaffold trống (48 dòng, không action) |

**BFF gọi CIS.API cho 2 tra cứu chỉ-đọc (dot-76, E4 + E5)** — token GUID do
`Auth/GetToken` cấp bằng tài khoản dịch vụ `svc-nextjs` (xem §0 lưu ý 3).
Các endpoint CIS.API còn lại vẫn cần token Redis; E1/E2/E3 demo 0 dòng,
E6 chờ quyết luồng duyệt.

## 6. Deferred — chờ user quyết (không tự quyết, không tự sửa)

1. **Tên menu CIS chưa có dấu** (LOOP-1000): tên mục menu CIS trong `Sys_Module`
   chưa có dấu. Nhãn Next.js đã dịch có dấu; không đổi dữ liệu gốc.
2. **PatientBasic.cshtml :883/:885 địa chỉ mặc định — KHÔNG phải file CIS:**
   tìm trong toàn cây CIS không có `PatientBasic.cshtml`; file này chỉ có ở
   `Newtouch.HIS.Sett/Newtouch.Sett.Web/Areas/PatientManage/Views/HospiterRes/PatientBasic.cshtml`.
   Ghi đúng chỗ (Sett), không sửa ở vòng CIS.
3. **GetBllxList / BlysRepo.GetYsTree (bỏ qua OrganizeId) — KHÔNG phải code CIS:**
   `GetBllxList` chỉ có ở EMR (`MRHomePageController`, `MedRecordTemplateController`,
   `MedicalRecordController`, `CommonController`); `BlysRepo`/`GetYsTree` chỉ có ở EMR
   (`BlysController`, `CommonController`, `ClientsDataController`, `BlysRepo.cs`).
   Ghi đúng chỗ (EMR), không sửa ở vòng CIS.
4. **Cột BedNo còn thiếu (WardMaintenance):** quyết chờ user (danh sách quyết
   còn tồn ở plan §11). Không tự thêm cột/đổi schema.
5. **BLOCKED-JWT chính:** chờ user quyết credential app nội bộ + chạy lại
   AuthCenter (kèm `BuildLoginStatusOpr` để có vai trò/khoa).
6. **BLOCKED-NO-API:** chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint
   khám vào CIS.API 5334 (+ cấp token Redis qua CIS.API `GetToken`).
7. **Token Sett.API (6 action §0 lưu ý 2):** chờ quyết F-API-01 localhost-trust.
8. **Chưa UAT, chưa cutover.**

