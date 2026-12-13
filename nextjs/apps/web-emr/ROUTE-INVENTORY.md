# ROUTE INVENTORY — EMR / Bệnh án điện tử (Next.js đợt 3, phạm vi hạn chế)

- **Ngày lập:** 2026-12-11
- **Nguồn đối chiếu:** `~/workspace/openhis-core/Newtouch.HIS.EMR` — web EMR
  (`Newtouch.EMR.Web`, port .NET 5235 — **đang SHED, chỉ đọc**),
  EMR.API (`Newtouch.EMR.API`, port 5335 — **đang SHED, chỉ đọc**),
  framework web dùng chung (`NewtouchHIS.Framework.Web` — các `*BaseController`),
  BaseAPI (`HIS.BaseAPI`, port 7001),
  `Newtouch.EMR.Web/appsettings.json` (`AppId: EMR`,
  `HisAppBaseAPIHost: http://127.0.0.1:7001/`, `SiteAuthCenterHost: http://127.0.0.1:8015/`,
  `SiteApiManageHost: http://127.0.0.1:8016/`, `SiteStaticHost: http://127.0.0.1:41142/`).
- **Số liệu đo thật từ repo (sửa plan §2):** plan ghi “25 controllers, 118 views”
  cho `Newtouch.EMR.Web`. Đếm thật:
  - **25 controllers ✓** (4 root + 2 area `MRHomePage` + 10 area `MedicalRecordManage`
    + 9 area `SystemManage`) — khớp plan về số lượng.
  - **122 file `.cshtml` — plan ghi 118 là sai**: 84 file trang theo controller
    (9 `MRHomePage` + 64 `MedicalRecordManage` + 11 `SystemManage` — gồm 1 view
    `SysManageNotice.cshtml` dùng chung cho 4 controller stub) + 7 `Views/Home` + 1
    `Views/Login` + 1 `Views/Shared/Error.cshtml` + 19 partial/layout bắt đầu `_`
    (11 `MedicalRecordManage/Views/Shared` gồm 3 `_DCSW.*` + 8 `Views/Shared`/`Views/Home/_Index*`)
    + 11 file cấu hình view (`_ViewImports` × 5, `_ViewStart` × 6 — gồm 1 file
    `Areas/_ViewImports.cshtml`). Trong 122 file có 2 file test của vendor
    (`MedRecordTemplate/testbl.cshtml` và `testbl - 复制.cshtml`) — không phải route.
  - **247 chữ ký action** public routable (đếm bằng regex `public [override] IActionResult/JsonResult…`,
    gồm cả `override Index()/Form()` của 4 controller stub SystemManage — lần đếm đầu bỏ sót
    16 action `override` nên chỉ ra 231; đã đếm lại đủ 247). Hai cặp overload trùng tên
    (`MedRecordTemplate.MedicalTemplate` × 2, `PatInfo.MedRecordTreeEdit` × 2) tính 1 lần
    theo tên → **245 tên action routable**. 9 action đã comment trong code (vd
    `MRHomePage/Index`, `Report/Index`, `Outpatient/Index`, `TemplateDesign/Index`,
    `Common/GetXtbrxz`) **không tính** — view chết thì ghi rõ, không bịa route.
  - **3 controller EMR.API** (`Auth`, `BljgData`, `Default`) + 9 endpoint — xem §5.
- **Nguyên tắc:** không bịa route. Route nào chưa có dữ liệu thật thì ghi rõ
  trạng thái chặn + điều kiện mở khóa, không mock số liệu, không trang trống.

## 0. Trạng thái dùng chung

| Ký hiệu | Nghĩa | Điều kiện mở khóa |
|---|---|---|
| DONE | Làm được thật, đã verify live qua BFF → BaseAPI .NET | — |
| SHELL | UI shell Next.js đã có (đủ loading/empty/error/success, không nút giả); dữ liệu thật chưa về được | Theo từng dòng dưới |
| BLOCKED-JWT | Dữ liệu cần JWT BaseAPI hoặc token AuthCenter; BFF không tự mint JWT, không đoán credential | User quyết “internal-client credential source” (chờ từ 2026-10-27) + chạy lại AuthCenter 8015/8016 |
| BLOCKED-NO-API | Dữ liệu nằm ở DB `Newtouch_EMR` qua domain service/repo của EMR Web .NET 5235, không có endpoint API nào cho BFF gọi | Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint bệnh án vào EMR.API 5335 |
| HARD-BAN | Bản .NET gốc cũng không làm được / cấm làm | Không mở |

**Đã verify live ở Phase 0 + P1/P2/đợt 2 (cùng đường BaseAPI):**
`POST /api/login/CheckPwd` → 200, `code 10000`, `userId b245a633-1976-4dae-9153-58afed9d2b70`,
`account 000000`; sai mật khẩu → `code 40004` “Mật khẩu không đúng, vui lòng nhập lại”
(đã có 2 lần sai tích lũy ở P1 — **cấm test sai mật khẩu ở đợt 3**).
`GetMediUsageList` / `GetDrugFormulationUsageList` (AllowAnonymous) dùng được.
`GetMenuList`, `GetUserInfo`, `OrgList`, `GetsysDepartList`, `GetSysUserPage` không JWT → 401 “Xác thực token thất bại”.
**AppId BFF của portal này là `EMR`** (đọc trong `Newtouch.EMR.Web/appsettings.json`,
`BusinessConfig.AppId`) — khác MRQC (`MRQC`), SSO (`His.SSO`), MRMS (`MR`), OR (`OR`),
Base Web (`BASE.BASE`). CheckPwd với AppId=`EMR` chưa từng verify trước vòng này — sẽ verify ở E2E vòng này (login đúng 1 lần).

**Lưu ý:** EMR không có luồng nghiệp vụ nào dùng tới `GetMediUsageList` /
`GetDrugFormulationUsageList`. Hai endpoint này chỉ dùng ở dashboard làm
**dữ liệu tham chiếu thật** chứng minh BFF → BaseAPI còn sống (theo mẫu
web-sample / web-mrqc / web-sso / web-or), ghi rõ nhãn — không phải số liệu bệnh án.

**Lưu ý 2 — dữ liệu bệnh án đọc ở đâu:** toàn bộ controller nghiệp vụ EMR
(`MRHomePage`, `MedicalRecord`, `PatInfo`, `NursingRecord`, `Blctgl`, `Bljgh`, `Blys`,
`MedicalRules`, `Outpatient`, `Common`, `BaseData`, `SysConfig`, `YzPreView`) đọc trực tiếp
qua domain service / repository SqlSugar của EMR Web vào DB `Newtouch_EMR` (vd
`MedicalRecordDmnService`, `PatInfoDmnService`, `NursingRecordDmnService`, `BasyRepo`).
Không controller nào trong số đó gọi BaseAPI hay EMR.API. Vì vậy dữ liệu bệnh án là
**BLOCKED-NO-API**, không phải BLOCKED-JWT — kể cả khi có JWT BaseAPI thì BFF vẫn không
có đường nào lấy được danh sách bệnh nhân / bệnh án. EMR.API 5335 cũng không cứu được:
endpoint duy nhất có dữ liệu bệnh án là `BljghDataDealwith` — HARD-BAN vì SQLi (xem §5).

**Lưu ý 3 — UALogin:** EMR có action `Login/UALogin` thật, định nghĩa trực tiếp
trong `Newtouch.EMR.Web/Controllers/LoginController.cs:58` (`UALogin(string
access_token, string returnUrl)` — chỉ `GetUALoginAddress` mới kế thừa
`LoginBaseController`; ghi chú cũ "kế thừa `LoginBaseController`" là sai).
Giống OR/MRMS/HOSP — khác SSO không có. Next.js nhận phiên SSO đã đăng nhập
qua BFF `GET /api/auth/sso-adopt?next=...` (**DONE dot-94**, theo mẫu dot-84 +
fix deep link dot-91): middleware rewrite khi có cookie SSO (kèm header
`x-adopt-next` giữ deep link), route đọc Redis `OHIS:<token>`, từ chối
`SIDELINED`, refresh TTL 30 phút, mint session BFF. Ghi chú cũ "cần
`GetUserInfo` (JWT) để xác thực token, BLOCKED-JWT" là **sai** — đã đính
chính trong vòng này (như dot-90/91/92/93).

**Lưu ý 4 — đổi mật khẩu:** EMR **không có action đổi mật khẩu nào**
(grep `RevisePassword` trong `Newtouch.HIS.EMR/` = 0 kết quả). Không port form đổi mật khẩu,
không bịa đường đổi mật khẩu.

**Lưu ý 5 — Home/Default là HARD-BAN:** `Views/Home/Default.cshtml` là dashboard mẫu của
vendor với biểu đồ Chart.js sinh số ngẫu nhiên mỗi lần tải (`randomScalingFactor`, 2 dataset
12 tháng) — không phải số liệu thật. Không copy sang dashboard mới (như MRQC/OR `Home/Default`).

**Lưu ý 6 — 8 template items là HARD-BAN (LOOP-1000):** toàn bộ `MedRecordTemplateController`
(23 action) + `TemplateDesignController` (7 action) + `SysConfig/TemplateIndex`, `TemplateForm`
không migrate — mẫu bệnh án DCSoft + trình soạn template là công nghệ Windows-only, xem §3/B28.
Trang `/mau-benh-an` trong portal mới chỉ hiện panel HARD-BAN giải thích, không có trình soạn mẫu.

**Lưu ý 7 — K17-D1 / K39-D1-D3 (LOOP-1000, deferred):** `PatInfo/MedicalApplySend` có 2 nhãn
bị clipped trên user-code lines (K17-D1); `MRHomePage/MainEdit` nav overflow, `Home/Default` links,
`.rd-grid-scroll` (K39-D1/D2/D3) — tất cả deferred, chưa sửa ở vòng này; ghi rõ để vòng sau không
tưởng đã xong.

## 1. Root controllers — `Newtouch.EMR.Web/Controllers`

### `MRHomePageController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Index` | /benh-an/trang-bia | **SHELL** | dot-85: sửa đường dẫn — trước ghi `/trang-bia`, trang thật ở `/benh-an/trang-bia` (đã có từ trước). |
| 2 | `Main` | /benh-an/trang-bia | **SHELL** | dot-85: sửa đường dẫn như #1. |
| 3 | `MainPreView` | /benh-an/xem-truoc | **SHELL** |  |
| 4 | `MainEdit` | /benh-an/trang-bia/soan | **SHELL** | dot-85: sửa đường dẫn — trước ghi `/trang-bia/soan`, trang thật ở `/benh-an/trang-bia/soan` (đã có từ trước). |
| 5 | `MainPatInfo` | /benh-an/thong-tin | **SHELL** |  |
| 6 | `MainDiag` | /benh-an/chan-doan | **SHELL** |  |
| 7 | `MainOplist` | /benh-an/phau-thuat | **SHELL** |  |
| 8 | `MainOpEdit` | /benh-an/phau-thuat/soan | **SHELL** |  |
| 9 | `OutHosPatQuery` | /benh-an-ngoai-tru | **SHELL** |  |
| 10 | `MainZyInfo` | /benh-an/noi-tru | **SHELL** |  |
| 11 | `MainFeeInfo` | /benh-an/phi | **SHELL** |  |
| 12 | `MainFYInfo` | /benh-an/phi-bao-hiem | **SHELL** |  |
| 13 | `GetGridList` | — | **BLOCKED-NO-API** |  |
| 14 | `GetEMRPatGridList` | — | **BLOCKED-NO-API** |  |
| 15 | `GetFormJson` | — | **BLOCKED-NO-API** |  |
| 16 | `GetFormJsonFee` | — | **BLOCKED-NO-API** |  |
| 17 | `GetZdGridList` | — | **BLOCKED-NO-API** |  |
| 18 | `GetOpGridList` | — | **BLOCKED-NO-API** |  |
| 19 | `SubmitZdList` | — | **BLOCKED-NO-API** |  |
| 20 | `SubmitOpList` | — | **BLOCKED-NO-API** |  |
| 21 | `SubmitPatBasic` | — | **BLOCKED-NO-API** | Lưu thông tin cơ bản bệnh nhân trang bìa (theo `keyValue`, `zyh`). |
| 22 | `SubmitMR` | — | **BLOCKED-NO-API** | Nộp trang bìa bệnh án: **không có transaction** (D-G20-SUBMITMR-TX-001) — khi mở khóa phải giữ đúng hành vi gốc, không tự thêm transaction lén. Trả lỗi khi cả 2 danh sách chẩn đoán + phẫu thuật đều rỗng (G19). |
| 23 | `HomePageUploadJS` | — | **BLOCKED-NO-API** |  |
| 24 | `HomePageUpload` | — | **BLOCKED-NO-API** | Upload file trang bìa (JS + cập nhật trạng thái upload `UpdateUploadStu`). |
| 25 | `UpdateUploadStu` | — | **BLOCKED-NO-API** |  |
| 26 | `SettlementQuery` | — | **BLOCKED-NO-API** | Tra cứu quyết toán viện phí cho trang bìa. |
| 27 | `DiagnosticSave` | — | **BLOCKED-NO-API** |  |

### `ReportController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 28 | `Index` | /bao-cao | **SHELL** |  |
| 29 | `BasyReport` | /bao-cao | **SHELL** |  |

### `BlctglController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 30 | `CTGLList` | /quan-ly-benh-an | **SHELL** |  |
| 31 | `YXFHlist` | /quan-ly-benh-an/hieu-luc | **SHELL** |  |
| 32 | `GetTreeList` | — | **BLOCKED-NO-API** |  |
| 33 | `GetFormJson` | — | **BLOCKED-NO-API** |  |
| 34 | `SubmitForm` | — | **BLOCKED-NO-API** |  |
| 35 | `DeleteForm` | — | **BLOCKED-NO-API** |  |
| 36 | `ShowTab` | /quan-ly-benh-an/xem | **SHELL** | dot-85: đã tạo trang (F-EMR-1) — 2 tab Từ Dòng / Chẩn đoán đúng field gốc Blctgl/ShowTab, dữ liệu BLOCKED-NO-API. |
| 37 | `DiagList` | /quan-ly-benh-an/chan-doan | **SHELL** |  |
| 38 | `ShowDiagList` | /quan-ly-benh-an/chan-doan | **SHELL** |  |
| 39 | `GetDiagnosisList` | — | **BLOCKED-NO-API** |  |
| 40 | `GetDiagnosisGrid` | — | **BLOCKED-NO-API** |  |
| 41 | `Getyxfhlist` | — | **BLOCKED-NO-API** |  |

### `BljghController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 42 | `Index` | /benh-an/cau-truc | **SHELL** |  |
| 43 | `BlmlAdd` | /benh-an/cau-truc/them | **SHELL** | dot-85: đã tạo trang (F-EMR-1) — form đúng 4 trường gốc Bljgh/BlmlAdd, submit chặn trung thực. |
| 44 | `Form` | /benh-an/cau-truc | **SHELL** |  |
| 45 | `GetElementTree` | — | **BLOCKED-NO-API** |  |
| 46 | `GetGridJson` | — | **BLOCKED-NO-API** |  |
| 47 | `GetYsList` | — | **BLOCKED-NO-API** |  |
| 48 | `SubmitForm` | — | **BLOCKED-NO-API** |  |
| 49 | `DeleteForm` | — | **BLOCKED-NO-API** |  |
| 50 | `GetTableColumnList` | — | **BLOCKED-NO-API** |  |
| 51 | `GetElementMx` | — | **BLOCKED-NO-API** |  |
| 52 | `GetBlTable` | — | **BLOCKED-NO-API** |  |
| 53 | `GetBljgMain` | — | **BLOCKED-NO-API** |  |
| 54 | `BljgMainSubmitForm` | — | **BLOCKED-NO-API** |  |
| 55 | `DeleteBljgMainForm` | — | **BLOCKED-NO-API** |  |

### `BlysController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 56 | `YSList` | /danh-muc/bac-si | **SHELL** |  |
| 57 | `GetGridJson` | — | **BLOCKED-NO-API** |  |
| 58 | `GetDataSourceList` | — | **BLOCKED-NO-API** |  |
| 59 | `GetYsTree` | — | **BLOCKED-NO-API** |  |
| 60 | `GetFormJson` | — | **BLOCKED-NO-API** |  |
| 61 | `SubmitForm` | — | **BLOCKED-NO-API** |  |
| 62 | `DeleteForm` | — | **BLOCKED-NO-API** |  |
| 63 | `toCS` | — (không route) | **HARD-BAN** | Ghi file `DataSourceDescriptor.xml` xuống đĩa máy chủ (`~/File/`) mỗi lần gọi — KHÔNG gọi dưới bất kỳ hình thức nào; nút “Tạo mô tả nguồn dữ liệu” chỉ hiện HARD-BAN, không gọi .NET, không ghi file. `XMLCreate` đã là `[NonAction]` (fix probe #10a). |

### `MedRecordTemplateController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 64 | `FormQX` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 65 | `MedicalTemplate` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. (overload × 2 — tính 1 tên route). |
| 66 | `LeftMedicalTemplate` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 67 | `RightMedicalTemplate` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 68 | `BlTemplate` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 69 | `testbl` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 70 | `MedicalOpenEditor` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 71 | `GetGridJson` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 72 | `GetFormJson` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 73 | `submitForm` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 74 | `DeleteForm` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 75 | `GetSysDept` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 76 | `GetSysStaff` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 77 | `GetblmbDuty` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 78 | `SubmitAssigned` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 79 | `TemplateEdit` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 80 | `HandelDCWriterServicePage` | — (không route) | **HARD-BAN** | Trang trung gian gọi DCSoft DCWriter (ActiveX/COM Windows-only) — xem B28. |
| 81 | `MoreHandleDCWriterServicePage` | — (không route) | **HARD-BAN** | Trang trung gian gọi DCSoft DCWriter (ActiveX/COM Windows-only) — xem B28. |
| 82 | `MedicalTemplate` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. (overload × 2 — tính 1 tên route). |
| 83 | `GetTemplateXml` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 84 | `SaveTemplateXml` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 85 | `GetTemplateHtml` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 86 | `SaveTemplateHtml` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |

### `MedicalRecordController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 87 | `HandleDCWriterServicePage` | — (không route) | **HARD-BAN** | Trang trung gian gọi DCSoft DCWriter (ActiveX/COM Windows-only) — xem B28. |
| 88 | `MedicalRecordEdiForAdd` | /ghi-chep/soan-thao | **SHELL** |  |
| 89 | `MedicalRecordEdit` | /ghi-chep/soan-thao | **SHELL** |  |
| 90 | `LockRecord` | — | **BLOCKED-NO-API** | Khóa bệnh án sau ký duyệt — bệnh án đã ký thì khóa, sửa sau = addendum (quy tắc EMR §10.1). |
| 91 | `PreView` | /ghi-chep/xem-truoc | **SHELL** |  |
| 92 | `PreViewEdit` | /ghi-chep/xem-truoc | **SHELL** |  |
| 93 | `PrintView` | /ghi-chep/in | **SHELL** |  |
| 94 | `RecordList` | /ghi-chep | **SHELL** |  |
| 95 | `GetWSTreeList` | — | **BLOCKED-NO-API** |  |
| 96 | `GetWSTreeListIndex` | — | **BLOCKED-NO-API** |  |
| 97 | `Doctor` | /ghi-chep/bac-si | **SHELL** |  |
| 98 | `GetBFTreeListIndex` | — | **BLOCKED-NO-API** |  |
| 99 | `GetBlxxbyJydm` | — | **BLOCKED-NO-API** |  |
| 100 | `UpdateYBUploadStu` | — | **BLOCKED-NO-API** | Cập nhật trạng thái upload BHYT của bệnh án. |
| 101 | `GetLisSqdhGridJson` | — | **BLOCKED-NO-API** | Lưới phiếu xét nghiệm LIS theo số đơn (`Sqdh`); `GetPacsSqdh*` tương tự cho PACS. |
| 102 | `GetPacsSqdhGridJson` | — | **BLOCKED-NO-API** |  |
| 103 | `GetLisSqdhMxGridJson` | — | **BLOCKED-NO-API** |  |
| 104 | `GetPacsSqdhMxGridJson` | — | **BLOCKED-NO-API** |  |
| 105 | `YZForm` | /ghi-chep/y-lenh | **SHELL** |  |
| 106 | `AdviceGridView` | — | **BLOCKED-NO-API** |  |
| 107 | `MergeView` | /ghi-chep/gop | **SHELL** |  |
| 108 | `UpdateLockzt` | — | **BLOCKED-NO-API** | Cập nhật trạng thái khóa bệnh án. |
| 109 | `MedicalRecordEdiForAddV2` | /ghi-chep/soan-thao | **SHELL** |  |
| 110 | `MedicalRecordEditV2` | /ghi-chep/soan-thao | **SHELL** |  |
| 111 | `LoadTemplateHtml` | — | **BLOCKED-NO-API** |  |
| 112 | `SavePatientBl` | — | **BLOCKED-NO-API** |  |
| 113 | `LoadMedicalRecordHtml` | — | **BLOCKED-NO-API** |  |
| 114 | `UpdatePatientBl` | — | **BLOCKED-NO-API** |  |
| 115 | `LoadHistoryBackBl` | — | **BLOCKED-NO-API** |  |

### `MedicalRulesController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 116 | `Index` | /quy-tac | **SHELL** |  |
| 117 | `Form` | /quy-tac | **SHELL** |  |
| 118 | `GetBllxTree` | — | **BLOCKED-NO-API** |  |
| 119 | `GetRulesList` | — | **BLOCKED-NO-API** |  |
| 120 | `GetItemMXData` | — | **BLOCKED-NO-API** |  |
| 121 | `SubmitForm` | — | **BLOCKED-NO-API** |  |
| 122 | `RulesDel` | — | **BLOCKED-NO-API** |  |

### `NursingRecordController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 123 | `Index` | /dieu-duong | **SHELL** |  |
| 124 | `Form` | /dieu-duong | **SHELL** |  |
| 125 | `WZForm` | /dieu-duong/theo-doi | **SHELL** |  |
| 126 | `SSForm` | /dieu-duong/sau-mo | **SHELL** |  |
| 127 | `OpenOutForm` | /dieu-duong/ra | **SHELL** |  |
| 128 | `OpenPutForm` | /dieu-duong/vao | **SHELL** |  |
| 129 | `GetPatWard` | — | **BLOCKED-NO-API** |  |
| 130 | `SubmitSrl` | — | **BLOCKED-NO-API** |  |
| 131 | `SubmitScl` | — | **BLOCKED-NO-API** |  |
| 132 | `GetPatWardTree` | — | **BLOCKED-NO-API** |  |
| 133 | `SubmitForm` | — | **BLOCKED-NO-API** |  |
| 134 | `SubmitFormWZ` | — | **BLOCKED-NO-API** |  |
| 135 | `SubmitFormSS` | — | **BLOCKED-NO-API** |  |
| 136 | `GetGridJson` | — | **BLOCKED-NO-API** |  |
| 137 | `GetFormJson` | — | **BLOCKED-NO-API** |  |
| 138 | `GetFormJsonWZ` | — | **BLOCKED-NO-API** |  |
| 139 | `GetFormJsonSS` | — | **BLOCKED-NO-API** |  |
| 140 | `DeleteForm` | — | **BLOCKED-NO-API** |  |
| 141 | `GetSrlScl` | — | **BLOCKED-NO-API** |  |
| 142 | `GetScl` | — | **BLOCKED-NO-API** |  |
| 143 | `Getzyhrq` | — | **BLOCKED-NO-API** |  |
| 144 | `Getzyhcqrq` | — | **BLOCKED-NO-API** |  |

### `OutpatientController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 145 | `Index` | /benh-an-ngoai-tru | **SHELL** |  |
| 146 | `PatList` | — | **BLOCKED-NO-API** |  |
| 147 | `MedRecordTreeEditJson` | — | **BLOCKED-NO-API** |  |
| 148 | `GetMedRecordTree` | — | **BLOCKED-NO-API** |  |

### `PatInfoController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 149 | `Index` | /benh-an | **SHELL** |  |
| 150 | `CommitShow` | /benh-an/nop-duyet | **SHELL** |  |
| 151 | `MedicalApplySend` | /benh-an/gui-duyet | **SHELL** | Gửi duyệt bệnh án. Lưu ý LOOP-1000 K17-D1: 2 nhãn bị clipped trên user-code lines — deferred, chưa sửa ở vòng này. |
| 152 | `patientFloatingSelectorSource` | — | **BLOCKED-NO-API** |  |
| 153 | `GetzbqPatientList` | — | **BLOCKED-NO-API** |  |
| 154 | `GetycqPatientList` | — | **BLOCKED-NO-API** |  |
| 155 | `GetmyPatientList` | — | **BLOCKED-NO-API** |  |
| 156 | `PatList` | — | **BLOCKED-NO-API** |  |
| 157 | `GetPatinfo` | — | **BLOCKED-NO-API** |  |
| 158 | `PatMedRecordList` | /benh-an/danh-sach | **SHELL** |  |
| 159 | `GetMedRecordTree` | — | **BLOCKED-NO-API** |  |
| 160 | `MedRecordTreeEdit` | /benh-an/cay-benh-an | **SHELL** |  (overload × 2 — tính 1 tên route). |
| 161 | `MedRecordTreeEdit` | /benh-an/cay-benh-an | **SHELL** |  (overload × 2 — tính 1 tên route). |
| 162 | `MedRecordTreeEditV2` | /benh-an/cay-benh-an | **SHELL** |  |
| 163 | `MedRecordTreeEditJson` | — | **BLOCKED-NO-API** |  |
| 164 | `GetMedRecordType` | — | **BLOCKED-NO-API** |  |
| 165 | `GetMedRecordTempList` | — | **BLOCKED-NO-API** |  |
| 166 | `UpdatePatMedRecordRel` | — | **BLOCKED-NO-API** |  |
| 167 | `UpdatePlanStu` | — | **BLOCKED-NO-API** |  |
| 168 | `CommitPatMedRecord` | — | **BLOCKED-NO-API** | Nộp bệnh án; `BackPatMedRecord` trả lại; `UpdatePlanStu` cập nhật trạng thái kế hoạch. |
| 169 | `BackPatMedRecord` | — | **BLOCKED-NO-API** |  |
| 170 | `PatHistoricalMedRecord` | /benh-an/lich-su | **SHELL** |  |
| 171 | `getRepeatBl` | — | **BLOCKED-NO-API** |  |
| 172 | `checkBlRules` | — | **BLOCKED-NO-API** | Kiểm tra quy tắc bệnh án trước khi nộp (`getRepeatBl` kiểm tra trùng bệnh án). |
| 173 | `SubmitForm` | — | **BLOCKED-NO-API** |  |
| 174 | `MrqcAdd` | /benh-an/them-mrqc | **SHELL** | Thêm bệnh án vào kiểm soát chất lượng (MRQC) + `GetMrqcScore` lấy điểm QC. |
| 175 | `GetMrqcScore` | — | **BLOCKED-NO-API** |  |

### `TemplateDesignController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 176 | `Index` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 177 | `HljlGraph` | /mau-benh-an | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 178 | `BtnSubmit` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 179 | `HljlLoadData` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 180 | `HljlCtrlQx` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 181 | `Infodiv` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |
| 182 | `DelRecords` | /mau-benh-an (dữ liệu) | **HARD-BAN** | Template bệnh án — HARD-BAN (xem §3): DCSoft DCWriter Windows-only + 8 template items LOOP-1000. Không migrate trình soạn mẫu. |

### `BaseDataController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 183 | `GetAuthedWardSelectJson` | — | **BLOCKED-NO-API** |  |

### `CommonController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 184 | `RecordType` | /danh-muc/loai-benh-an | **SHELL** |  |
| 185 | `RecordTypeForm` | /danh-muc/loai-benh-an | **SHELL** |  |
| 186 | `RecordTypeChildForm` | /danh-muc/loai-benh-an | **SHELL** |  |
| 187 | `GetBllxListGrid` | — | **BLOCKED-NO-API** |  |
| 188 | `GetBllxListTreeGrid` | — | **BLOCKED-NO-API** |  |
| 189 | `GetBllxbyId` | — | **BLOCKED-NO-API** |  |
| 190 | `SubmitForm` | — | **BLOCKED-NO-API** |  |
| 191 | `DeleteForm` | — | **BLOCKED-NO-API** |  |
| 192 | `GetBllxTreeList` | — | **BLOCKED-NO-API** |  |
| 193 | `GetBlmbTreeList` | — | **BLOCKED-NO-API** |  |
| 194 | `GetYsTreeList` | — | **BLOCKED-NO-API** |  |
| 195 | `GetYsMXList` | — | **BLOCKED-NO-API** |  |
| 196 | `GetStaffSign` | — | **BLOCKED-NO-API** |  |
| 197 | `GetBllxList` | — | **BLOCKED-NO-API** |  |
| 198 | `GetDiagList` | — | **BLOCKED-NO-API** |  |
| 199 | `GetDiagnosisList` | — | **BLOCKED-NO-API** |  |
| 200 | `GetDiagnosisGrid` | — | **BLOCKED-NO-API** |  |
| 201 | `GetOperationList` | — | **BLOCKED-NO-API** |  |
| 202 | `GetOperationListPage` | — | **BLOCKED-NO-API** |  |
| 203 | `GetAnesList` | — | **BLOCKED-NO-API** |  |
| 204 | `GetNotchGradeList` | — | **BLOCKED-NO-API** |  |
| 205 | `GetCommonList` | — | **BLOCKED-NO-API** |  |
| 206 | `GetDepartment` | — | **BLOCKED-NO-API** |  |
| 207 | `GetInpatientArea` | — | **BLOCKED-NO-API** |  |
| 208 | `GetXtbrxz` | — | **BLOCKED-NO-API** |  |
| 209 | `GetNationality` | — | **BLOCKED-NO-API** |  |
| 210 | `GetNationas` | — | **BLOCKED-NO-API** |  |
| 211 | `GetStaffListByDutyCode` | — | **BLOCKED-NO-API** |  |
| 212 | `GetDutyList` | — | **BLOCKED-NO-API** |  |

### `SysConfigController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 213 | `Index` | /cau-hinh | **SHELL** |  |
| 214 | `Form` | /cau-hinh | **SHELL** |  |
| 215 | `TemplateIndex` | /mau-benh-an/cau-hinh | **HARD-BAN** | dot-85: đã tạo trang (F-EMR-1) — chỉ hiện panel HARD-BAN, không có trình soạn mẫu. |
| 216 | `TemplateForm` | /mau-benh-an/cau-hinh | **HARD-BAN** | dot-85: như #215. |

### `SysLogController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 217 | `Index` | /nhat-ky | **SHELL** |  |

### `SysModuleController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 218 | `Index` | /module | **SHELL** |  |
| 219 | `Form` | /module | **SHELL** |  |

### `SysRoleController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 220 | `Index` | /vai-tro | **SHELL** |  |
| 221 | `Form` | /vai-tro | **SHELL** |  |

### `SysStaffController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 222 | `Selector` | /nhan-vien | **SHELL** |  |

### `SysUserController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 223 | `Index` | /nguoi-dung | **SHELL** |  |
| 224 | `PersonalInfo` | /nguoi-dung | **SHELL** |  |
| 225 | `Roles` | /nguoi-dung | **SHELL** |  |
| 226 | `Selector` | /nguoi-dung | **SHELL** |  |

### `YzPreViewController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 227 | `MoreHandleDCWriterServicePage` | — (không route) | **HARD-BAN** | Xem trước y lệnh qua DCSoft DCWriter (Windows-only) — xem B28. |
| 228 | `YzPreView` | /xem-y-lenh | **SHELL** |  |
| 229 | `GetZyCqYzData` | — | **BLOCKED-NO-API** |  |
| 230 | `GetZyLsYzData` | — | **BLOCKED-NO-API** |  |
| 231 | `GetInpatInfo` | — | **BLOCKED-NO-API** |  |
| 232 | `GetHljldData` | — | **BLOCKED-NO-API** |  |
| 233 | `GetPrintTempleate` | — | **BLOCKED-NO-API** |  |

### `ClientsDataController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 234 | `GetModuleDataJson` | BFF `GET /api/menu` | **BLOCKED-JWT** | Menu theo vai trò: BFF tương đương là BaseAPI `GetMenuList` — cần JWT (401 đã verify). Dashboard probe qua `/api/connection-status`. |
| 235 | `GetClientsDataJson` | — | **BLOCKED-NO-API** |  |
| 236 | `GetAsyncClientsDataJson` | — | **BLOCKED-NO-API** |  |

### `ErrorController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 237 | `HttpError` | `src/app/error.tsx` | **DONE** |  |
| 238 | `NotFound` | `src/app/not-found.tsx` | **DONE** |  |
| 239 | `Forbidden` | `src/app/error.tsx` (403) | **DONE** |  |

### `HomeController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 240 | `Index` | / | **SHELL** |  |
| 241 | `UserOrgChoose` | /chon-co-so | **SHELL** |  |
| 242 | `SwithOrg` | — (không route riêng) | **BLOCKED-JWT** | Đổi org cần operator đầy đủ (`BuildLoginStatusOpr` + JWT). Đơn cơ sở nên không có nhu cầu thực. |
| 243 | `Default` | — (không route) | **HARD-BAN** | Dashboard mẫu vendor: biểu đồ Chart.js sinh ngẫu nhiên mỗi lần tải (`randomScalingFactor`), không phải số liệu thật — không copy (như MRQC/OR `Home/Default`). |
| 244 | `GetNewFieldUniqueValue` | — (không route) | **HARD-BAN** | Sinh giá trị duy nhất ghi live vào DB qua `FieldValueHelper` — KHÔNG gọi như probe (như Base Web HARD-BAN). Không có UI riêng. |
| 245 | `SyncSysConfigParams` | — (không route riêng) | **BLOCKED-NO-API** | Copy dòng `Sys_Config` gốc (“*”) sang org — ghi DB `Newtouch_EMR` trực tiếp, cần operator đầy đủ; không có endpoint API. |

### `LoginController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 246 | `Index` | /login | **DONE** |  |
| 247 | `UALogin` | BFF `GET /api/auth/sso-adopt?next=...` | **DONE** (dot-94, theo mẫu dot-84 + fix deep link dot-91) | EMR **có** `UALogin` thật (`LoginController.cs:58`, định nghĩa trực tiếp — chỉ `GetUALoginAddress` kế thừa `LoginBaseController`; appsettings `UALoginAddress: "Login/UALogin"`): đọc `RedisHelper.GetString(access_token)`, từ chối `SIDELINED`, deserialize `OperatorModel`, kiểm tra `UserId`/`UserCode`, `AddCurrent`, returnUrl chỉ qua `Url.IsLocalUrl`. Next.js nhận phiên SSO đã đăng nhập: middleware rewrite sang `/api/auth/sso-adopt` khi có cookie SSO (kèm header `x-adopt-next` giữ deep link, fix dot-91), route đọc Redis `OHIS:<token>`, từ chối `SIDELINED`, refresh TTL 30 phút, mint session BFF. Ghi chú cũ "cần GetUserInfo (JWT), BLOCKED-JWT" là **sai** — đã đính chính trong vòng này (như dot-90/91/92/93). |

## 3. Template bệnh án — HARD-BAN (không migrate)

`MedRecordTemplateController` (23 action: `FormQX`, `MedicalTemplate` × 2, `LeftMedicalTemplate`,
`RightMedicalTemplate`, `BlTemplate`, `testbl`, `MedicalOpenEditor`, `GetGridJson`, `GetFormJson`,
`submitForm`, `DeleteForm`, `GetSysDept`, `GetSysStaff`, `GetblmbDuty`, `SubmitAssigned`, `TemplateEdit`,
`HandelDCWriterServicePage`, `MoreHandleDCWriterServicePage`, `GetTemplateXml`, `SaveTemplateXml`,
`GetTemplateHtml`, `SaveTemplateHtml`) + `TemplateDesignController` (7 action: `Index`, `HljlGraph`,
`BtnSubmit`, `HljlLoadData`, `HljlCtrlQx`, `Infodiv`, `DelRecords`) + `SysConfig/TemplateIndex`,
`TemplateForm` (2 action) = **32 action template — tất cả HARD-BAN**.
Lý do: (1) LOOP-1000: 8 template items là HARD-BAN; (2) trình soạn mẫu dùng DCSoft DCWriter
(ActiveX/COM, Windows-only — xem B28 dưới); (3) `SaveTemplateXml`/`SaveTemplateHtml` ghi file mẫu
xuống đĩa máy chủ; (4) 2 file test của vendor (`testbl.cshtml`, `testbl - 复制.cshtml`) không phải route.
Trang `/mau-benh-an` trong portal mới chỉ hiện panel HARD-BAN + danh sách các mục template bị chặn,
không có trình soạn mẫu, không lưu mẫu giả.

## 4. DCSoft / B28 — Windows-only (ghi rõ giới hạn, không giả vờ chạy được)

DCSoft DCWriter xuất hiện ở: `MedicalRecord/HandleDCWriterServicePage`,
`MedRecordTemplate/HandelDCWriterServicePage` + `MoreHandleDCWriterServicePage`,
`YzPreView/MoreHandleDCWriterServicePage`, 3 partial `Views/Shared/_DCSW.*.cshtml`
(`_DCSW.JS`, `_DCSW.SaveAS`, `_DCSW.ToolList`), các view `MedicalRecordEdit`,
`MedicalRecordEdiForAdd`, `MedicalRecord/Index`, `MergeView`, `PreView`, `PrintView`,
`MedRecordTemplate/MedicalTemplate`, `BlTemplate`, `TemplateEdit`, `YzPreView/YzPreView.cshtml`
và stub `Stubs/DcWriterStub.cs`. DCWriter là ActiveX/COM chỉ chạy trên Windows + IE/Edge-IE-mode;
portal Next.js chạy trên Linux/browser hiện đại **không thể** nhúng DCWriter. Các trang ghi chép
(`/ghi-chep/*`) vì vậy là shell hiển thị đúng trường + panel chặn, không giả vờ soạn được bệnh án
bằng DCWriter. Mở khóa cần thay thế trình soạn văn bản bệnh án (quyết thay thế DCSoft — chưa có).

## 5. EMR.API — `Newtouch.EMR.API` (port 5335, đang SHED)

| # | Endpoint | Trạng thái (BFF) | Ghi chú |
|---|---|---|---|
| A1 | `POST api/Auth/GetToken` | **BLOCKED-JWT** | Cấp token EMR (`EMR:ApiIdentity:{token}`, TTL 2 giờ) sau kiểm tra ủy quyền app qua `IAccessAuthDmnService.Authorized` (bảng `xt_accessregistor`, DB Base). Cần credential app đã đăng ký — cùng quyết “internal-client credential source” chờ user. BFF không gọi. |
| A2 | `POST api/Auth/GetTokenbyProxy` | **BLOCKED-JWT** | Như A1, grant theo `AppId` của app gọi (`UserId` + `AppId` + `OrganizeId` bắt buộc, không cần Password). Quirk gốc: code vẫn là SUCCESS ngay cả khi `Authorized()` false (chỉ khác `sub_msg`) — client phải kiểm tra `data.token` null. BFF không gọi. |
| A3 | `POST api/BljgData/BljghDataDealwith` (`[IgnoreTokenDecrypt]`, không auth) | **HARD-BAN** | **Không bao giờ gọi.** LOOP-1000 cycle 65: endpoint nội suy 6 field request + tên bảng/cột từ DB dictionary vào DELETE/INSERT/UPDATE không tham số hóa (SQLi); regex gate qua được bằng 3 dòng template-name literal. Có 3 call site trong EMR Web với `blId` từ request. |
| A4 | `POST api/Default/Query` | **BLOCKED-NO-API** | Trả toàn bộ `Sys_Config` (DB `Newtouch_EMR`). EMR.API đang SHED; không phải dữ liệu bệnh án. |
| A5 | `GET api/Default/{id}` | **HARD-BAN** | Stub scaffold template gốc — trả chuỗi `"value"`, không có nghiệp vụ. |
| A6 | `POST api/Default`, `PUT api/Default/{id}`, `DELETE api/Default/{id}` | **HARD-BAN** | Stub scaffold template gốc — thân rỗng, không có nghiệp vụ. |

## 6. BaseAPI — endpoint EMR dùng tới (qua BFF)

| # | Endpoint BaseAPI | Trạng thái | Ghi chú |
|---|---|---|---|
| B1 | `POST api/login/CheckPwd` | **DONE** | AllowAnonymous. Login BFF AppId `EMR`. |
| B2 | `POST api/system/GetMediUsageList` | **DONE** | AllowAnonymous. Dữ liệu tham chiếu thật ở dashboard (43 dòng). |
| B3 | `POST api/system/GetDrugFormulationUsageList` | **DONE** | AllowAnonymous. Dữ liệu tham chiếu thật ở dashboard. |
| B4 | `POST api/login/BuildLoginStatusOpr` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status` + dashboard. |
| B5 | `POST api/login/GetUserInfo` | **BLOCKED-JWT** | 401 không JWT. |
| B6 | `POST api/organize/OrgList` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status`. |
| B7 | `POST api/organize/GetsysDepartList` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status`. |
| B8 | `POST api/sysuser/GetSysUserPage` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status` + trang `/nguoi-dung`. |
| B9 | `POST api/system/GetMenuList` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status`. Cần thêm `OrganizeId` + `RoleIdList` không rỗng (kinh nghiệm P2 SSO). |

## 7. Tổng hợp trạng thái

| Trạng thái | Số lượng | Gồm |
|---|---|---|
| **DONE** | 5 action | |
| **SHELL** | 70 action | |
| **BLOCKED-JWT** | 2 action | |
| **BLOCKED-NO-API** | 133 action | |
| **HARD-BAN** | 37 action | |

Tổng: **247 chữ ký action** (245 tên routable sau khi gộp 2 cặp overload) + 9 action đã comment (không tính).
Trang Next.js: `apps/web-emr/src/app` — dashboard + 50 trang shell theo luồng bệnh án (bệnh nhân → trang bìa → ghi chép → chỉ định → kết quả → ký duyệt).

**Chưa làm trong vòng này (ghi rõ, không giấu):** dữ liệu bệnh nhân/bệnh án thật (danh sách
bệnh nhân, trang bìa, ghi chép lâm sàng, chẩn đoán, phẫu thuật, điều dưỡng, chỉ định, kết quả LIS/PACS,
ký duyệt) — tất cả BLOCKED-NO-API; menu/tổ chức/khoa/người dùng thật — BLOCKED-JWT;
mẫu bệnh án + trình soạn DCSoft — HARD-BAN; cutover — DOD §5 chưa đạt (chưa có
dữ liệu bệnh án thật, chưa UAT). Mở khóa cần: (1) user quyết credential app nội bộ + chạy lại AuthCenter
cho JWT; (2) chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint bệnh án vào EMR.API 5335;
(3) quyết thay thế DCSoft DCWriter cho trình soạn bệnh án; (4) quyết template bệnh án (8 items hard-ban).
