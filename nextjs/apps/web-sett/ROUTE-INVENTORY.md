# ROUTE-INVENTORY — Portal Sett (Kế toán viện phí) Next.js

Đếm thật từ `Newtouch.Sett.Web` (canonical — xem §1), đối chiếu plan §2.
Ngày đếm: 2026-12-11. AppId BFF: `Sett` (xem §5).

## §0. Tóm tắt số đếm thật

| Hạng mục | Plan §2 | Đếm thật | Kết luận |
|---|---|---|---|
| Controllers (`*Controller.cs`) | 127 | **127** | ✓ Khớp |
| Views (`.cshtml`) | 473 | **474** | Plan sai 1 — sửa thành 474 (xem §0.1) |
| Action routable | — | **1340** (1122 khai báo + 218 kế thừa) | Đếm mới (xem §0.2) |
| Sett.API controllers / endpoints | — | **4 class / 15 endpoint** | Xem §4 |

Phân loại 1340 action:

| Loại | Số | Nghĩa |
|---|---|---|
| DONE | 4 | Đã làm live trong Next.js qua BFF (Login/Index, CheckLogin, OutLogin, Home/Index) |
| SHELL | 538 | Trang shell Next.js đã code (form đúng field gốc, submit hiện chặn thật) |
| BLOCKED-JWT | 3 | Cần JWT BaseAPI (UALogin, GetModuleDataJson, GetMenuList kế thừa) |
| BLOCKED-NO-API | 767 | Dữ liệu chỉ Sett Web 5221 đọc trực tiếp DB được (xem §3) |
| HARD-BAN | 28 | Không mở (GetNewFieldUniqueValue, GetAuthCode, ExampleManage 10, Sample1–16) |

### §0.1. Views 474 (plan ghi 473 — sai 1)

- `find Newtouch.Sett.Web -name '*.cshtml' | wc -l` = **474**.
- Trong đó: 447 view trang (không có tiền tố `_`), 27 partial/layout `_*.cshtml`
  (gồm 6 `_ViewImports.cshtml` / `_ViewStart.cshtml`).
- Phân bố lớn nhất: `Areas/ReportManage/Views/Report/` 93 file (báo cáo),
  `Areas/HospitalizationManage/Views/DischargeSettle/` 23,
  `Areas/OutpatientManage/Views/OutpatCharge/` 19, `Views/Shared/` 16,
  `Areas/HospitalizationManage/Views/BookkeepInHos/` 16,
  `Areas/HighchartsManage/Views/Samples/` 16 (dữ liệu mẫu — HARD-BAN).
- 25 view không có action cùng tên (được action khác trả về tường minh hoặc
  load làm partial — không bịa route): vd `SysChargeClassify.cshtml`,
  `SysChargeMajorClass.cshtml`, `SysChargeItem...` (11 view SystemManage),
  `OutPatientChargeQuery.cshtml`, `UnoriginalCharge.cshtml`,
  `originalCharge.cshtml`, `AccAddPay.cshtml`, `PatBasic.cshtml`,
  `MicroPay.cshtml`, `patientDataDetail.cshtml`, `DealGuiAnNotConfirm.cshtml`,
  `AccountingInpatientInputArea.cshtml`, `AccountingOutpatientInputArea.cshtml`.
- 18 action SHELL khai báo không có file view cùng tên (trả `View("tên khác")`
  hoặc `View(model)`): vd `User/RevisePassword`, `User/Details`,
  `User/PersonalInfo`, `User/Roles`, `User/Selector`, `Staff/Selector`,
  `Log/RemoveLog`, `Treatment/Login`, `Error/HttpError`,
  `BookkeepInHos/GetChargeItemData`, `OutpatCharge/ChargeConfirm`,
  `OutpatientReg/OutpatientAppointment`, `HospiterRes/MZRegister`,
  `PatientOutOfHosList/LoadData`, `Report/PatientDataDetail`,
  `Report/TreatmentplanQueryOutpatient`, `SiteStatistics/RevenueForm`,
  `TherapeutistCompleteList/AddItem`.
- 14 controller không có thư mục view riêng (dùng view Shared/kế thừa hoặc
  chỉ trả JSON): DataAnalysis (ReportManage + HighchartsManage), BaseData
  (SystemManage + root), Department, FinanicalReceipt, RoleAuthorize, Staff,
  SysChargeCategory, User, Log, ClientsData, Com, Error.

### §0.2. Actions 1340 — cách đếm

- Khai báo: grep `public [virtual|override|async] <ReturnType> <Name>(` trong
  127 file `*Controller.cs`, loại constructor, loại `[NonAction]`, loại 7 dòng
  comment (`// public ... IActionResult`) → **1122**.
- Kế thừa từ Framework (`Newtouch.HIS.SSO/NewtouchHIS.Framework.Web/Controllers/`):
  `BaseController` có `virtual Index()` + `virtual Form()` → mọi controller
  (trừ 3 controller kế thừa thẳng `Controller`: Home, Error, FeeConfirm) được
  cộng Index/Form nếu chưa khai báo; `LoginBaseController` cộng `CheckLogin` +
  `GetAuthCode` + `OutLogin`; `ClientsDataBaseController` cộng 6 helper
  (`GetMenuList`, `GetItemDetailsList`, `GetCataloguesComparisonList`,
  `GetEnumList`, `GetsysNationalityList`, `GetsysNationList`) → **218**.
- Tổng routable: **1122 + 218 = 1340**. (So sánh: CIS 814, Base HOSP 500,
  PDS 536 — Sett lớn nhất, đúng như plan §4 "đợt cuối".)
- Phân loại bằng quy tắc ghi ở §3 (thân action có `return View(` →
  trang/SHELL; còn lại → dữ liệu/ghi/BLOCKED-NO-API), cộng danh sách
  DONE/JWT/HARD-BAN tường minh. Toàn bộ 127 controller liệt kê ở §2.

## §1. Cây canonical vs 3 bản copy stage

Plan §2 ghi "(+3 bản Sett stage)". Repo có 4 cây Sett.Web:

| Cây | Controllers | `.cshtml` | Vai trò |
|---|---|---|---|
| `Newtouch.Sett.Web` (top-level) | **127** | **474** | **CANONICAL** — dùng để đếm + đối chiếu |
| `sett-stage-outpatient/Newtouch.Sett.Web` | 17 | 80 | Bản làm việc staging ngoại trú (tập con + đã sửa khác) |
| `sett-stage-hospitalization/Newtouch.Sett.Web` | 9 | 67 | Bản làm việc staging nội trú (tập con + đã sửa khác) |
| `sett-stage-pay/Newtouch.Sett.Web` | 5 | 18 | Bản làm việc staging thanh toán (tập con + đã sửa khác) |

- `diff -rq` (loại `bin/`/`obj/`): cả 3 bản stage đều **khác canonical ở
  nhiều file chung** (vd stage-outpatient khác 8 controller OutpatientManage;
  stage-hospitalization khác 5 controller HospitalizationManage + view
  BookkeepInHos; stage-pay khác cả `ClientsDataController.cs`,
  `HomeController.cs`, `ControllerBase.cs`).
- Chỉ stage-outpatient có file riêng không có ở canonical (4 view):
  `OutBook/FormDoctor.cshtml`, `OutpatCharge/OutpatientRegLayer.cshtml`,
  `OutpatientReg/ChosseCwInvoice.cshtml`, `OutpatientReg/OutpatientReg.cshtml`.
  2 bản stage còn lại là tập con thuần (0 file riêng).
- Kết luận: 3 bản stage là **bản làm việc đã sửa khác**, không phải bản sao
  canonical — inventory này chỉ đếm canonical; không merge nội dung stage,
  không sửa bất kỳ cây nào (openhis-core chỉ đọc).

## §2. Bảng chi tiết 127 controller

| Controller | Area | Khai báo | Kế thừa | SHELL | BLOCKED-NO-API | BLOCKED-JWT | HARD-BAN | DONE |
|---|---|---|---|---|---|---|---|---|
| OutPatientChargeQuery | BusinessManage | 2 | 2 | 2 | 2 | 0 | 0 | 0 |
| OutPatient | BusinessManage | 15 | 2 | 4 | 13 | 0 | 0 | 0 |
| Refund | BusinessManage | 5 | 2 | 2 | 5 | 0 | 0 | 0 |
| DRGTradUpload | DRGManage | 6 | 2 | 3 | 5 | 0 | 0 | 0 |
| DRGUpload | DRGManage | 2 | 1 | 2 | 1 | 0 | 0 | 0 |
| DaySettle | DaySettleManage | 27 | 1 | 11 | 17 | 0 | 0 | 0 |
| BusinessRanking | DeanInquiryManage | 5 | 1 | 2 | 4 | 0 | 0 | 0 |
| ConsumableTracking | DeanInquiryManage | 4 | 1 | 2 | 3 | 0 | 0 | 0 |
| DailyUpdates | DeanInquiryManage | 9 | 1 | 2 | 8 | 0 | 0 | 0 |
| DrugTracking | DeanInquiryManage | 4 | 1 | 2 | 3 | 0 | 0 | 0 |
| HospitalizationWorkload | DeanInquiryManage | 5 | 1 | 2 | 4 | 0 | 0 | 0 |
| InpatientCostAnalysis | DeanInquiryManage | 5 | 1 | 2 | 4 | 0 | 0 | 0 |
| OutpatientBenefits | DeanInquiryManage | 5 | 1 | 2 | 4 | 0 | 0 | 0 |
| OutpatientComprehensiveAnalysis | DeanInquiryManage | 3 | 1 | 2 | 2 | 0 | 0 | 0 |
| OutpatientCostAnalysis | DeanInquiryManage | 5 | 1 | 2 | 4 | 0 | 0 | 0 |
| OutpatientWorkload | DeanInquiryManage | 3 | 1 | 2 | 2 | 0 | 0 | 0 |
| BarCode | ExampleManage | 0 | 2 | 0 | 0 | 0 | 2 | 0 |
| Print | ExampleManage | 0 | 2 | 0 | 0 | 0 | 2 | 0 |
| SendMail | ExampleManage | 0 | 2 | 0 | 0 | 0 | 2 | 0 |
| SendMessages | ExampleManage | 0 | 2 | 0 | 0 | 0 | 2 | 0 |
| Signet | ExampleManage | 0 | 2 | 0 | 0 | 0 | 2 | 0 |
| FeeConfirm | FeeConfirmManage | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| Common | HighchartsManage | 2 | 2 | 3 | 1 | 0 | 0 | 0 |
| DataAnalysis | HighchartsManage | 0 | 2 | 2 | 0 | 0 | 0 | 0 |
| Highcharts | HighchartsManage | 16 | 2 | 2 | 0 | 0 | 16 | 0 |
| Inpatient | HighchartsManage | 7 | 2 | 5 | 4 | 0 | 0 | 0 |
| Outpatient | HighchartsManage | 8 | 2 | 5 | 5 | 0 | 0 | 0 |
| BookkeepInHos | HospitalizationManage | 47 | 1 | 15 | 33 | 0 | 0 | 0 |
| DischargeSettle | HospitalizationManage | 68 | 1 | 24 | 45 | 0 | 0 | 0 |
| HospitalRefund | HospitalizationManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| InpatientRefund | HospitalizationManage | 4 | 1 | 3 | 2 | 0 | 0 | 0 |
| Settlement | HospitalizationManage | 16 | 2 | 8 | 10 | 0 | 0 | 0 |
| CommercialInsurance | InsuranceManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| CommercialInsuranceFiling | InsuranceManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| ComfirmIssue | IssueTreatRecord | 2 | 2 | 2 | 2 | 0 | 0 | 0 |
| JGTradUpload | JGManage | 7 | 2 | 3 | 6 | 0 | 0 | 0 |
| JGUpload | JGManage | 2 | 1 | 2 | 1 | 0 | 0 | 0 |
| MedicalOrg | KPI | 8 | 1 | 4 | 5 | 0 | 0 | 0 |
| Therapeutist | KPI | 8 | 1 | 4 | 5 | 0 | 0 | 0 |
| MedicalInsurance | KnowledgeBaseManage | 6 | 0 | 2 | 4 | 0 | 0 | 0 |
| NonTreatmentItem | NonTreatmentItemManage | 10 | 2 | 6 | 6 | 0 | 0 | 0 |
| CancelOutpatientReg | OutpatientManage | 3 | 2 | 3 | 2 | 0 | 0 | 0 |
| DealGuiAnNotConfirm | OutpatientManage | 1 | 2 | 2 | 1 | 0 | 0 | 0 |
| OutBook | OutpatientManage | 30 | 1 | 8 | 23 | 0 | 0 | 0 |
| OutpatCharge | OutpatientManage | 74 | 2 | 20 | 56 | 0 | 0 | 0 |
| OutpatientAccounting | OutpatientManage | 17 | 1 | 7 | 11 | 0 | 0 | 0 |
| OutpatientChargeQuery | OutpatientManage | 12 | 2 | 4 | 10 | 0 | 0 | 0 |
| OutpatientRefund | OutpatientManage | 21 | 2 | 7 | 16 | 0 | 0 | 0 |
| OutpatientReg | OutpatientManage | 35 | 2 | 8 | 29 | 0 | 0 | 0 |
| OutpatientRegSchedule | OutpatientManage | 8 | 1 | 2 | 7 | 0 | 0 | 0 |
| Pay | OutpatientManage | 3 | 2 | 4 | 1 | 0 | 0 | 0 |
| QueryForSettle | OutpatientManage | 2 | 2 | 4 | 0 | 0 | 0 | 0 |
| Refund | OutpatientManage | 5 | 2 | 3 | 4 | 0 | 0 | 0 |
| Settlement | OutpatientManage | 3 | 2 | 3 | 2 | 0 | 0 | 0 |
| AccountManage | PatientManage | 16 | 2 | 6 | 12 | 0 | 0 | 0 |
| HospiterRes | PatientManage | 57 | 1 | 14 | 44 | 0 | 0 | 0 |
| Inpatient | PatientManage | 30 | 2 | 11 | 21 | 0 | 0 | 0 |
| PatientCenter | PatientManage | 23 | 2 | 12 | 13 | 0 | 0 | 0 |
| PatientInHosList | PatientManage | 1 | 2 | 2 | 1 | 0 | 0 | 0 |
| PatientOutOfHosList | PatientManage | 1 | 2 | 3 | 0 | 0 | 0 | 0 |
| SysPatientMedicalRecord | PatientManage | 6 | 1 | 3 | 4 | 0 | 0 | 0 |
| MicroPay | PayManage | 8 | 2 | 5 | 5 | 0 | 0 | 0 |
| DataAnalysis | ReportManage | 0 | 2 | 2 | 0 | 0 | 0 | 0 |
| Echarts | ReportManage | 3 | 2 | 3 | 2 | 0 | 0 | 0 |
| Report | ReportManage | 114 | 2 | 96 | 20 | 0 | 0 | 0 |
| SiteStatistics | SiteManage | 22 | 1 | 7 | 16 | 0 | 0 | 0 |
| APILog | SystemManage | 1 | 2 | 2 | 1 | 0 | 0 | 0 |
| AccoutManage | SystemManage | 2 | 2 | 2 | 2 | 0 | 0 | 0 |
| Area | SystemManage | 5 | 2 | 2 | 5 | 0 | 0 | 0 |
| BaseData | SystemManage | 2 | 2 | 2 | 2 | 0 | 0 | 0 |
| Department | SystemManage | 1 | 2 | 2 | 1 | 0 | 0 | 0 |
| Duty | SystemManage | 5 | 2 | 2 | 5 | 0 | 0 | 0 |
| ExpenseManage | SystemManage | 0 | 2 | 2 | 0 | 0 | 0 | 0 |
| FinancialInvoice | SystemManage | 8 | 1 | 4 | 5 | 0 | 0 | 0 |
| FinanicalReceipt | SystemManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| InpatientAccountManage | SystemManage | 8 | 1 | 2 | 7 | 0 | 0 | 0 |
| ItemsData | SystemManage | 5 | 2 | 2 | 5 | 0 | 0 | 0 |
| ItemsType | SystemManage | 6 | 2 | 2 | 6 | 0 | 0 | 0 |
| ModuleButton | SystemManage | 8 | 2 | 3 | 7 | 0 | 0 | 0 |
| Module | SystemManage | 10 | 2 | 3 | 9 | 0 | 0 | 0 |
| MoneyUpperLimitReminder | SystemManage | 8 | 0 | 2 | 6 | 0 | 0 | 0 |
| Organize | SystemManage | 2 | 2 | 2 | 2 | 0 | 0 | 0 |
| PatientCharacteristics | SystemManage | 6 | 1 | 2 | 5 | 0 | 0 | 0 |
| RoleAuthorize | SystemManage | 1 | 2 | 2 | 1 | 0 | 0 | 0 |
| Role | SystemManage | 6 | 2 | 2 | 6 | 0 | 0 | 0 |
| Staff | SystemManage | 2 | 2 | 3 | 1 | 0 | 0 | 0 |
| SysAgInsurChargeCateg | SystemManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| SysCIRemindContent | SystemManage | 5 | 2 | 2 | 5 | 0 | 0 | 0 |
| SysCISpecialMark | SystemManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| SysChargeAddCateg | SystemManage | 5 | 2 | 3 | 4 | 0 | 0 | 0 |
| SysChargeCategory | SystemManage | 2 | 2 | 2 | 2 | 0 | 0 | 0 |
| SysChargeClassify | SystemManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| SysChargeItem | SystemManage | 4 | 2 | 3 | 3 | 0 | 0 | 0 |
| SysChargeMajorClass | SystemManage | 5 | 2 | 2 | 5 | 0 | 0 | 0 |
| SysChargeProjPriceAdj | SystemManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| SysConfig | SystemManage | 4 | 2 | 3 | 3 | 0 | 0 | 0 |
| SysDepartmentBinding | SystemManage | 6 | 1 | 3 | 4 | 0 | 0 | 0 |
| SysFailedCodeMessageMapp | SystemManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| SysForCashPay | SystemManage | 6 | 2 | 2 | 6 | 0 | 0 | 0 |
| SysMRChargeClass | SystemManage | 5 | 2 | 2 | 5 | 0 | 0 | 0 |
| SysMSItemCompared | SystemManage | 6 | 2 | 2 | 6 | 0 | 0 | 0 |
| SysModule | SystemManage | 2 | 1 | 2 | 1 | 0 | 0 | 0 |
| SysParameterConfig | SystemManage | 7 | 2 | 4 | 5 | 0 | 0 | 0 |
| SysPatiChargeAdd | SystemManage | 5 | 2 | 2 | 5 | 0 | 0 | 0 |
| SysPatiChargeLogic | SystemManage | 7 | 2 | 2 | 7 | 0 | 0 | 0 |
| SysPatiChargeRange | SystemManage | 5 | 2 | 2 | 5 | 0 | 0 | 0 |
| SysPatiChargeWaiver | SystemManage | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| SysRole | SystemManage | 8 | 0 | 2 | 6 | 0 | 0 | 0 |
| SysShortcutMenu | SystemManage | 7 | 2 | 3 | 6 | 0 | 0 | 0 |
| SysStaff | SystemManage | 2 | 2 | 3 | 1 | 0 | 0 | 0 |
| SysUser | SystemManage | 2 | 2 | 3 | 1 | 0 | 0 | 0 |
| TTCataloguesComparison | SystemManage | 13 | 2 | 6 | 9 | 0 | 0 | 0 |
| User | SystemManage | 9 | 0 | 7 | 2 | 0 | 0 | 0 |
| DbBackup | SystemSecurity | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| FilterIP | SystemSecurity | 5 | 2 | 3 | 4 | 0 | 0 | 0 |
| Log | SystemSecurity | 3 | 2 | 3 | 2 | 0 | 0 | 0 |
| ServerMonitoring | SystemSecurity | 0 | 2 | 2 | 0 | 0 | 0 | 0 |
| NonChargeableItems | TherapeutistManage | 5 | 2 | 4 | 3 | 0 | 0 | 0 |
| TherapeutistCompleteList | TherapeutistManage | 16 | 2 | 8 | 10 | 0 | 0 | 0 |
| TherapistAdvice | TherapeutistManage | 2 | 2 | 2 | 2 | 0 | 0 | 0 |
| BaseData | ROOT | 1 | 2 | 2 | 1 | 0 | 0 | 0 |
| ClientsData | ROOT | 3 | 8 | 2 | 7 | 2 | 0 | 0 |
| Com | ROOT | 4 | 2 | 2 | 4 | 0 | 0 | 0 |
| Error | ROOT | 3 | 0 | 1 | 2 | 0 | 0 | 0 |
| Home | ROOT | 9 | 0 | 3 | 4 | 0 | 1 | 1 |
| Login | ROOT | 2 | 4 | 1 | 0 | 1 | 1 | 3 |
| Treatment | ROOT | 10 | 1 | 4 | 7 | 0 | 0 | 0 |

## §3. Quy tắc phân loại + danh sách tường minh

Quy tắc (áp cho 1340 action, theo thứ tự ưu tiên):

1. **DONE (4)** — action đã làm live trong Next.js qua BFF:
   `Login/Index` (trang `/login`), `Login/CheckLogin` (kế thừa LoginBase —
   BFF CheckPwd AppId `Sett`), `Login/OutLogin` (kế thừa — BFF logout),
   `Home/Index` (dashboard `/`).
2. **HARD-BAN (28)** — không mở, không gọi:
   - `Home/GetNewFieldUniqueValue` (1): gọi `SettKeyHelper` → stored proc
     `spFieldGetNewID` TĂNG bộ đếm serial (INSERT/UPDATE EntityFieldSerialNo)
     — gọi là ghi live DB. Giống CIS/Base Web/HOSP. Các caller trong code
     (`AccountManage:165`, `InpatientAccountManage:143`,
     `SysChargeClassify:87`, `SysChargeMajorClass:111`) là helper, không phải
     action — không gọi.
   - `Login/GetAuthCode` (1, kế thừa): captcha tắt (`Is_CheckChkCode=false`
     trong appsettings.json). Giống SSO.
   - ExampleManage 5 controller × Index/Form kế thừa (10): BarCode, Print,
     SendMail, SendMessages, Signet — 0 action tự viết, chỉ có view ví dụ
     của vendor. Trang `/vi-du` hiển thị đúng trạng thái HARD-BAN.
   - HighchartsController `Sample1`–`Sample16` (16): trả view Samples với dữ
     liệu biểu đồ mẫu cứng của vendor (vd Sample3: 35000, 33000, 31000...).
     Trang `/bieu-do` hiển thị đúng trạng thái HARD-BAN.
3. **BLOCKED-JWT (2)** — cần JWT BaseAPI (AuthCenter + credential app nội bộ
   — chờ user quyết từ 2026-10-27; BFF không tự mint JWT):
   `ClientsData/GetModuleDataJson` (gọi `GetMenuList()` kế thừa),
   `ClientsData/GetMenuList` (kế thừa — cần `OrganizeId` + `RoleIdList`
   không rỗng, tức cần cả `BuildLoginStatusOpr`).
4. **SHELL (538)** — trang đã code trong Next.js (46 route, xem §7): mọi
   action có `return View(`/`PartialView(` trong thân (309 khai báo) + Index/
   Form kế thừa (209) + `ClientsData/GetClientsDataJson` (trả `{}` rỗng —
   trang nào cũng load được, không có dữ liệu). Form đúng tên field gốc,
   submit hiện chặn thật, không nút giả.
5. **BLOCKED-NO-API (767)** — còn lại: dữ liệu/ghi qua domain service/repo
   của Sett Web 5221 đọc thẳng DB `NewtouchHIS_Sett` / `NewtouchHIS_Base`
   (chỉ Sett Web 5221 đọc được). **Sett Web KHÔNG gọi Sett.API**:
   grep `SiteSettAPIHelper|GetTokenFromApi|7002` trong `.cs` = 0 kết quả
   (chỉ `Program.cs:36` đăng ký `IHttpClientHelper` singleton, không nơi nào
   dùng). Vì vậy dữ liệu viện phí không có đường API ở bản .NET — khác CIS
   (6 action gọi Sett.API) và PDS (9 action gọi Sett.API).
   - 5 helper kế thừa của ClientsDataBaseController
     (`GetItemDetailsList`, `GetCataloguesComparisonList`, `GetEnumList`,
     `GetsysNationalityList`, `GetsysNationList`) xếp BLOCKED-NO-API (đọc
     DB/dictionary qua domain service — chưa có endpoint API; `GetEnumList`
     là enum tĩnh nhưng chưa wire BFF, ghi rõ để vòng sau mở riêng).
   - `Home/SwithOrg` xếp BLOCKED-NO-API: đổi org đa cơ sở đầy đủ nằm trong
     base nhị phân `FrameworkBase.MultiOrg` đã mất (`SwithOrgSuccessOprBeforeSave`
     + `yfbm` + `UALoginPre` đã xóa ở NX18-002) — xem `HomeController.cs:118`.
   - `Home/Default` + `GetVisitNum`/`GetWeekNum`/`GetLastWeek` xếp
     BLOCKED-NO-API (số lượt khám THẬT qua `CommonDmnService`, không phải số
     demo — dashboard hiển thị panel chặn, không vẽ biểu đồ giả).
   - Endpoint GHI của Sett.API (`OrderCreate`, `LockerApply`, `PayOrder`,
     `PayOutpOrder`, `PayInHosOrder`) + `BookingESB` KHÔNG tính trong 1340
     action Web (không có action Web nào gọi chúng) — xem §4, bảng riêng.

### Phân loại theo area

| Area | Controllers | Tổng action | DONE | SHELL | BLOCKED-JWT | BLOCKED-NO-API | HARD-BAN |
|---|---|---|---|---|---|---|---|
| ROOT (Controllers/) | 7 | 49 | 4 | 15 | 3 | 25 | 2 |
| OutpatientManage | 13 | 237 | 0 | 75 | 0 | 162 | 0 |
| HospitalizationManage | 5 | 146 | 0 | 52 | 0 | 94 | 0 |
| PatientManage | 7 | 146 | 0 | 51 | 0 | 95 | 0 |
| SystemManage | 47 | 312 | 0 | 117 | 0 | 195 | 0 |
| ReportManage | 3 | 123 | 0 | 101 | 0 | 22 | 0 |
| DeanInquiryManage | 10 | 58 | 0 | 20 | 0 | 38 | 0 |
| HighchartsManage | 5 | 43 | 0 | 25 | 0 | 10 | 8 |
| TherapeutistManage | 3 | 29 | 0 | 14 | 0 | 15 | 0 |
| DaySettleManage | 1 | 28 | 0 | 11 | 0 | 17 | 0 |
| BusinessManage | 3 | 28 | 0 | 8 | 0 | 20 | 0 |
| SiteManage | 1 | 23 | 0 | 7 | 0 | 16 | 0 |
| SystemSecurity | 4 | 20 | 0 | 10 | 0 | 10 | 0 |
| KPI | 2 | 18 | 0 | 8 | 0 | 10 | 0 |
| InsuranceManage | 2 | 12 | 0 | 4 | 0 | 8 | 0 |
| JGManage | 2 | 12 | 0 | 5 | 0 | 7 | 0 |
| NonTreatmentItemManage | 1 | 12 | 0 | 6 | 0 | 6 | 0 |
| DRGManage | 2 | 11 | 0 | 5 | 0 | 6 | 0 |
| PayManage | 1 | 10 | 0 | 5 | 0 | 5 | 0 |
| IssueTreatRecord | 1 | 4 | 0 | 2 | 0 | 2 | 0 |
| KnowledgeBaseManage | 1 | 6 | 0 | 2 | 0 | 4 | 0 |
| FeeConfirmManage | 1 | 3 | 0 | 3 | 0 | 0 | 0 |
| ExampleManage | 5 | 10 | 0 | 0 | 0 | 0 | 10 |
| **Tổng** | **127** | **1340** | **4** | **538** | **3** | **767** | **28** |

## §4. Sett.API 7002 — 15 endpoint (khác 10 portal trước: KHÔNG cần JWT)

`Newtouch.HIS.Sett/Newtouch.Sett.API`: 2 file controller, 4 class, 15 endpoint.
**Không có auth middleware** (`Program.cs`: không `UseAuthentication` /
`UseAuthorization`, controller không có `[Authorize]`); comment gốc:
"toàn bộ route gốc đều `[IgnoreTokenDecrypt]`". Đã probe live 2026-12-11
(Sett.API 7002 đang chạy; SSO 5208 + BaseAPI 7001 cũng UP; Sett Web 5221
đang SHED — đúng như RAM shed).

| # | Endpoint | Loại | Probe live 2026-12-11 | BFF |
|---|---|---|---|---|
| 1 | `POST api/Patient/OutPatientRegistrationQuery` | Đọc | **200, code 10000, 1 dòng thật** (mzh 2410120860003, "A Binh", Khoa Noi, `queno:3`) | DONE — `/api/sett/registration` |
| 2 | `POST api/PatientAnon/OutpatRegRecord` | Đọc | **200, code 10000, 4 dòng thật** (kh=10000 + OrganizeId Top; ghf 0.00, zlf 5.00/15.00 thật). Không gửi OrganizeId → 40004 "Không tìm thấy bản ghi liên quan" (đã đo) | DONE — `/api/sett/reg-record` |
| 3 | `POST api/PatientAnon/InHosPatientQuery` | Đọc | 200, code 40004 "Không tìm thấy bản ghi liên quan" khi không có bản ghi khớp (kết quả đúng) | DONE — `/api/sett/in-hos-patients` |
| 4 | `POST api/PatientAnon/InHosBillUnpaid` | Đọc | 200, code 40004 "Không tìm thấy bệnh nhân nội trú" (kh=10000, không có hóa đơn chưa trả) | DONE — `/api/sett/in-hos-bill-unpaid` |
| 5 | `POST api/PatientAnon/PatientLisReport` | Đọc | **200, code 40004 "Không tìm thấy báo cáo xét nghiệm"** (probe 2026-12-12: ywlx "1" + mzh 2410120860003, ywlx "1" + kh 10000, ywlx "2" + kh 10000 đều 40004 — demo 0 dòng trong Lis_Report_MZ/ZY, kết quả đúng) | DONE — `/api/sett/lis-report` (40004 → `[]` + note) |
| 6 | `POST api/PatientAnon/PatientLisReportDetail` | Đọc | **200, code 40004 "Không tìm thấy chi tiết báo cáo xét nghiệm"** (probe 2026-12-12: sqdh=NOPE + ywlx "1"; thiếu sqdh/ywlx → 40004 "Thông tin quan trọng(sqdh,ywlx) không được để trống") | DONE — `/api/sett/lis-report-detail` (40004 → `[]` + note) |
| 7 | `POST api/OrderCenter/OrderQuery` | Đọc | 200, code 40004 "Không tìm thấy đơn hàng" (CardNo=10000 / VisitNo=2410120860003 — demo chưa có đơn hàng nào, kết quả đúng); thiếu cả 3 khóa → 40004 "Thông tin khám bệnh không được để trống" | DONE — `/api/sett/orders` |
| 8 | `POST api/OrderCenter/OrderDetailQuery` | Đọc | Chưa probe riêng (cần OrderNo thật; demo không có đơn) — endpoint mở | DONE — `/api/sett/order-detail` |
| 9 | `POST api/OutpBook/BookingESB` (+ `api/Booking/BookingESB`) | Hỗn hợp | **KHÔNG probe** — dispatch theo `methodcode`, có thể ghi | KHÔNG wire (cần quyết ghi) |
| 10 | `POST api/OrderCenter/OrderCreate` | **Ghi** | **KHÔNG probe** — ghi đơn thật | KHÔNG wire (cần quyết ghi) |
| 11 | `POST api/OrderCenter/LockerApply` | **Ghi** | **KHÔNG probe** — khóa đơn / ghi thật | KHÔNG wire |
| 12 | `POST api/OrderCenter/PayOrder` | **Ghi tiền** | **KHÔNG probe** — thanh toán tiền thật | KHÔNG wire |
| 13 | `POST api/OrderCenter/PayOutpOrder` | **Ghi tiền** | **KHÔNG probe** — thanh toán ngoại trú thật | KHÔNG wire |
| 14 | `POST api/OrderCenter/PayInHosOrder` | **Ghi tiền** | **KHÔNG probe** — thanh toán nội trú thật | KHÔNG wire |
| 15 | `POST api/OrderCenter/test` | Test | Không gọi (endpoint test của vendor) | KHÔNG wire |

Envelope Sett.API: `{code, msg, data, sub_code, sub_msg}`, luôn HTTP 200;
code 10000 = OK, 40004 = không tìm thấy / thiếu tham số, 20000 = lỗi.
BFF `lib/settapi.ts` parse envelope bằng Zod, ném `SettApiError` khi code ≠ 10000;
route BFF chuyển 40004 "không có bản ghi khớp" thành danh sách rỗng + ghi rõ
(vì 0 dòng là kết quả đúng, không phải lỗi kết nối).

Lưu ý dữ liệu thật: các giá trị `jiuzhenbzValue`/`mjzbzValue`/`maritalStatusValue`
trong DB demo còn tiếng Trung chưa dịch (vd "待就诊", "普通门诊") — hiển thị
đúng như DB trả về, **không tự dịch bừa** (quy tắc dịch của chương trình).

## §5. Phát hiện đối chiếu (Sett Web)

- **AppId BFF = `Sett`** — verify `Newtouch.Sett.Web/appsettings.json`:
  `BusinessConfig.AppId: "Sett"`, `AppName: "Sett"`,
  `LoginFailedTimesLimit_Count: 3` (3 lần sai khóa tài khoản — đã tích lũy 2
  lần sai ở P1, vòng này KHÔNG test sai mật khẩu),
  `LoginStatusKeepMinute: 100`, `EnableMultipleLoginLimit: true`,
  `MultipleLoginLimit_Count: 10`, `Top_OrganizeId: 6d5752a7-234a-403e-aa1c-df8b45d3469f`,
  DB: BaseDb `NewtouchHIS_Base`, SettDb `NewtouchHIS_Sett`, MainDB `UnionDb`.
- **Login có `UALogin` thật** (`LoginController.cs:51`, mint trực tiếp từ
  Redis như HOSP — comment NX16-001); nhận phiên SSO về Next.js đã DONE
  (dot-89, 2026-12-13): route `/api/auth/sso-adopt` đọc Redis `OHIS:<token>`
  trực tiếp, mint session BFF — không cần `GetUserInfo` (đã chứng minh trả
  40001 cả với token sống, lỗi điều kiện ngược của vendor, dot-84).
  `CheckLogin`/`OutLogin`/`GetAuthCode`
  kế thừa `LoginBaseController` (Framework).
- **`User/RevisePassword` có thật** (SystemManage `UserController` — action
  trả View, SHELL): Sett là portal duy nhất có form đổi mật khẩu riêng
  (CIS/OR/MRMS/EMR đều 0 kết quả) — trang `/doi-mat-khau` đã code shell,
  submit chặn BLOCKED-NO-API (ghi DB cần Sett Web 5221).
- **`TreatmentController`**: 9 action (`Index`, `AForm`, `Login`, `tianjia`,
  `loginfy`, `deleteid`, `deletemc`, `rowdata`, `Tjchaxun`, `Codecx`...) —
  quản lý gói điều trị, toàn bộ BLOCKED-NO-API (trừ `Index`/`AForm` SHELL).
- **`Home/Default` KHÔNG phải trang trống** (khác CIS 17 dòng, khác OR/MRQC
  số demo): Default đọc shortcut menu theo vai trò + cấu hình biểu đồ
  `Metod_VisitsCountChart_Outpatient` + `GetVisitNum` thật — BLOCKED-NO-API.
- **`ReportController`**: 20+ action trang báo cáo (doanh thu theo bệnh nhân/
  theo bác sĩ, báo cáo tháng, hiệu suất điều trị...) — 101 SHELL; riêng
  `SubmitMonthReportData(int year, int month, decimal calcZje, decimal resultZje...)`
  là ghi báo cáo tháng → BLOCKED-NO-API.
- **`MicroPayController`**: 9 action (`MicroPaySubmit(out_trade_no, subject,
  total_amount, auth_code, djjesszffs, patid)`, `Opr_TradeRefund...`) — cổng
  thanh toán ngoài + DB nội bộ → BLOCKED-NO-API (không hard-ban: không phải
  trang ví dụ, chỉ thiếu credential cổng + đường DB).
- **DRG/JG upload**: `DRGUpload(List<DRGUploadDto>)` / `JGUpload` gọi
  `DRGUploadDmnService` đọc DB nội bộ → BLOCKED-NO-API (tải lên bảo hiểm
  ngoài nhưng qua service nội bộ; chưa probe vì cần dữ liệu DRG thật).
- **`SysChargeMajorClass:111`**: `dlCode = SettKeyHelper.GetNewFieldUniqueValue("xt_sfdl.dl")`
  — liên quan xt_sfdl (PDS G40, chờ user quyết A–F) nhưng đây là code Sett
  đọc helper sinh mã, không phải quan hệ xt_sfdl — ghi rõ, không sửa.
- **3 bản copy stage** (xem §1) — không động.
- **`city.json`**: `Newtouch.Sett.Web/wwwroot/Content/js/city.json` — file của
  user, **KHÔNG ĐỤNG** (không sửa, không thay, không copy đè). Vòng này không
  chạm tới file đó dưới bất kỳ hình thức nào.

## §6. Mục CHƯA XỬ LÝ — ghi rõ trạng thái, KHÔNG tự sửa

| # | Mục | Trạng thái |
|---|---|---|
| 1 | `PatientBasic.cshtml` :883/:885 — địa chỉ mặc định (`setTheDefaultCity()`: tỉnh "Quảng Tây", thành phố "南宁", quận "隆安") | **CHƯA SỬA** — file `Areas/PatientManage/Views/HospiterRes/PatientBasic.cshtml`, đã đọc lại đúng 2 dòng (function `setTheDefaultCity`, chọn option chứa 'Quảng Tây'/'南宁'/'隆安'). Cần quyết user (địa chỉ mặc định đúng cho bệnh viện Việt Nam là gì) trước khi sửa. Trang `/trung-tam-benh-nhan` ghi rõ trong inventory, không sửa code gốc. |
| 2 | Payload `:3100` + K16 (K16-01) | **CHƯA XỬ LÝ, deferred từ LOOP-1000** (carry trong K24: "K16-01" cùng K17-D1/K20-D1/HO71/G40). Grep literal `3100` / `K16` trong `Newtouch.Sett.Web` (`.cs`/`.cshtml`/`.js`, loại `bin/`/`obj/`): **0 kết quả** (chỉ có dữ liệu mẫu biểu đồ `31000` trong `Samples/Sample12.cshtml:54` và `Sample3.cshtml:73` — đó là số mẫu cứng, không phải payload). Không tự đoán nội dung payload để sửa; chờ parent/user cho biết vị trí chính xác. |
| 3 | `city.json` (file của user) | **KHÔNG ĐỤNG** — xem §5. |
| 4 | xt_sfdl A–F / G40 (PDS) | Deferred chờ user quyết (đề xuất C+D+E ở vòng F43) — không động trong vòng Sett. |
| 5 | Tên menu CIS chưa có dấu; cột BedNo thiếu (CIS WardMaintenance); GetBllxList / BlysRepo.GetYsTree (EMR) | Deferred của portal khác, không phải Sett — ghi đúng chỗ, không sửa ở đây. |
| 6 | K4-01 Lib.Base stale `5a54af46` (Sett/PDS/Herp/EMR/MRMS) | Hạ tầng, vòng riêng — BFF đi qua đường API đã verify, không động Lib. |
| 7 | `SubmitMR` không có transaction (D-G20-SUBMITMR-TX-001) | EMR, không phải Sett — ghi rõ để khỏi nhầm. |

## §7. Route Next.js đã code (47 route, port staging 3521)

| Route Next.js | Gốc .NET | Trạng thái |
|---|---|---|
| `/login` | Login/Index + CheckLogin | DONE (BFF CheckPwd AppId `Sett`, MD5 ở server) |
| `/` (dashboard) | Home/Index + Home/Default (biểu đồ) | DONE 1 phần: đăng ký chờ khám thật (Sett.API) + cách dùng thuốc thật (BaseAPI); biểu đồ lượt khám BLOCKED-NO-API; 4 probe JWT BLOCKED-JWT |
| `/dashboard-van-hanh` | — (dashboard vận hành #11 + góc quản trị #77, nghiên cứu đợt 8) | DỮ LIỆU THẬT (#11: Sett.API registration + in-hos-patients, demo 1 ca chờ + 1 BN đã ra viện; #77 dot-79: KPI tổng + widget theo khoa + BN chờ lâu nhất, BFF mới /api/danh-muc/khoa\|khu-benh\|khu-theo-khoa qua BaseAPI app-token — 18 khoa / 3 khu / 4 quan hệ; reg-record kh=10000 4 lần 50đ; thuốc 43/36; % lấp đầy LOẠI + thuốc hết hạn CHƯA CÓ DỮ LIỆU #82) |
| `/gioi-thieu` | — (trang tĩnh mô tả luồng) | DONE (tĩnh, không cần BFF) |
| `/chon-co-so` | Home/UserOrgChoose + SwithOrg | SHELL (đơn cơ sở; SwithOrg BLOCKED-NO-API) |
| `/dang-ky-ngoai-tru` | OutpatientReg | DỮ LIỆU THẬT (Sett.API registration) + ghi mới BLOCKED-NO-API |
| `/dat-lich-kham` | OutBook | SHELL |
| `/huy-dang-ky` | CancelOutpatientReg | SHELL |
| `/dang-ky-giu-cho` | DealGuiAnNotConfirm | SHELL |
| `/thu-ngan-ngoai-tru` | OutpatCharge | SHELL |
| `/hoan-tien-ngoai-tru` | OutpatientRefund (+ BusinessManage/Refund) | SHELL |
| `/quyet-toan-ngoai-tru` | OutpatientAccounting | SHELL |
| `/tra-cuu-thu-phi` | OutpatientChargeQuery (+ BusinessManage) | SHELL |
| `/tra-cuu-quyet-toan` | QueryForSettle | SHELL |
| `/nhap-vien` | Inpatient | DỮ LIỆU THẬT (Sett.API in-hos-patients) + nhập mới BLOCKED-NO-API |
| `/danh-sach-noi-tru` | PatientInHosList | SHELL |
| `/danh-sach-ra-vien` | PatientOutOfHosList | SHELL |
| `/ca-truc-hom-nay` | — (bảng tin ca trực / bàn giao ca #74, nghiên cứu đợt 6) | DỮ LIỆU THẬT (BFF đã wire: booking-schedule Y009 + in-hos-patients; demo lịch trực hôm nay rỗng thật, 0 BN đang nằm / 1 BN đã ra viện; thông báo DỪNG — thêm ở vòng dot-74, 2026-12-13) |
| `/ghi-so-noi-tru` | BookkeepInHos | SHELL |
| `/quyet-toan-ra-vien` | DischargeSettle (+ Settlement) | SHELL |
| `/hoan-tien-noi-tru` | InpatientRefund (+ HospitalRefund) | SHELL |
| `/tai-khoan-benh-nhan` | AccountManage | DỮ LIỆU THẬT (Sett.API reg-record, tiền ghf/zlf) + nạp tiền BLOCKED-NO-API |
| `/trung-tam-benh-nhan` | PatientCenter | SHELL (PatientBasic :883/:885 xem §6.1) |
| `/ho-so-benh-nhan` | SysPatientMedicalRecord | SHELL |
| `/xac-nhan-phi` | FeeConfirm | SHELL |
| `/phieu-dieu-tri` | TherapistAdvice | SHELL |
| `/danh-sach-hoan-thanh` | TherapeutistCompleteList | SHELL |
| `/khoan-muc-khong-tinh-phi` | NonChargeableItems | SHELL |
| `/bao-hiem` | CommercialInsurance (+ Filing) | SHELL |
| `/bao-hiem-y-te` | MedicalInsurance (KnowledgeBase) | SHELL |
| `/drg` | DRGUpload (+ JGUpload, TradUpload) | SHELL |
| `/thanh-toan-vi` | MicroPay | SHELL |
| `/don-hang` | Sett.API OrderCenter | DỮ LIỆU THẬT (Sett.API orders — demo 0 đơn) + ghi/thanh toán KHÔNG mở |
| `/tra-cuu-xet-nghiem` | Sett.API PatientAnon | DỮ LIỆU THẬT (Sett.API lis-report + lis-report-detail — demo 0 báo cáo, 40004 → rỗng thật) + ghi/thanh toán KHÔNG mở — thêm ở vòng dot-6 (2026-12-12) |
| `/quyet-toan-ngay` | DaySettle | SHELL |
| `/bao-cao` | Report | SHELL |
| `/bao-cao-thang` | Report.MonthReport* | SHELL |
| `/vien-truong` | DeanInquiryManage (10 ctrl) | SHELL |
| `/he-thong` | SystemManage (47 ctrl) | SHELL |
| `/danh-muc-phi` | SysChargeItem (+ Category/Classify) | SHELL |
| `/danh-muc-khoa` | Department (+ SysDepartmentBinding) | SHELL |
| `/nguoi-dung` | SysUser (+ User) | SHELL |
| `/vai-tro` | SysRole (+ RoleAuthorize) | SHELL |
| `/doi-mat-khau` | User/RevisePassword | SHELL |
| `/bao-mat` | SystemSecurity (4 ctrl) | SHELL |
| `/vi-du` | ExampleManage (5 ctrl) | HARD-BAN |
| `/bieu-do` | Highcharts Sample1–16 | HARD-BAN |

BFF: `/api/auth/*` (login/logout/session), `/api/connection-status` (probe live
4 endpoint JWT), `/api/drug-usage`, `/api/drug-formulations`, `/api/menu`
(503 BLOCKED-JWT), `/api/sett/registration`, `/api/sett/reg-record`,
`/api/sett/in-hos-patients`, `/api/sett/in-hos-bill-unpaid`, `/api/sett/orders`,
`/api/sett/order-detail`, `/api/sett/lis-report`, `/api/sett/lis-report-detail`
(8 route Sett.API — đủ 8/8 endpoint đọc, xem §4; lis-report +
lis-report-detail wire ở vòng dot-6, 2026-12-12), `/api/danh-muc/khoa`,
`/api/danh-muc/khu-benh`, `/api/danh-muc/khu-theo-khoa` (3 route danh mục
BaseAPI qua app-token AuthCenter — GetsysDepartList 18 khoa / GetsysPatiAreaList
3 khu / GetsysWardDeptRelation 4 dòng, wire ở vòng dot-79 #77, 2026-12-13).

## §8. Tiền tệ / số thập phân vi-VN (Sett là portal viện phí — bắt buộc)

- Bài học D-CULTURE-FIX-001: form POST decimal `37.5` thành `375` khi sai
  culture. Sett.API `Program.cs` đã đặt culture vi-VN toàn cục + converter
  ngày `ViDateTimeJsonConverter` (dd/MM trước, ISO sau).
- Next.js: mọi số tiền qua `lib/money.ts` (`formatVND`, `formatDecimalVi`,
  `parseDecimalVi`, `formatDateTimeVi` Asia/Ho_Chi_Minh) dùng
  `Intl.NumberFormat('vi-VN')` — unit test `tests/unit/money.test.ts`
  khóa hành vi: `37.5` → `"37,50"` (không thành 375), `15000` → `"15.000 ₫"`,
  parse `"37,5"` → 37.5, `"15.000"` → 15000.
- Dữ liệu tiền thật đã hiển thị: `ghf`/`zlf` trong `/tai-khoan-benh-nhan`
  (OutpatRegRecord: ghf 0.00, zlf 5.00/15.00).
