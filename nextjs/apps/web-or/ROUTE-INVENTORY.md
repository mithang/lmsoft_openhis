# ROUTE INVENTORY — OR / Phòng mổ (Next.js đợt 2, phạm vi hạn chế)

- **Ngày lập:** 2026-12-11
- **Nguồn đối chiếu:** `~/workspace/openhis-core/Newtouch.HIS.OR` — web OR
  (`Newtouch.OR.Web`, port .NET 5231 — **đang SHED, chỉ đọc**),
  OR.API (`Newtouch.OR.API`, port 5331 — **đang SHED, chỉ đọc**),
  framework web dùng chung (`NewtouchHIS.Framework.Web` — các `*BaseController`),
  BaseAPI (`HIS.BaseAPI`, port 7001),
  `Newtouch.OR.Web/appsettings.json` (`AppId: OR`,
  `Top_OrganizeId: 6d5752a7-234a-403e-aa1c-df8b45d3469f`,
  `Is_CheckChkCode: false`, `LoginFailedTimesLimit_Count: 3`,
  `EnableMultipleLoginLimit: true`, `MultipleLoginLimit_Count: 10`,
  `MainDB: UnionDb`, `OrDb: Newtouch_OR`).
- **Số liệu đo thật từ repo (sửa plan §2):** plan ghi “26 controllers, 46 views”
  cho `Newtouch.OR.Web`. Đếm thật:
  - **26 controllers ✓** (10 root + 11 area `Operation` + 1 area `ReportManage`
    + 4 area `SystemManage`) — khớp plan về số lượng.
  - **49 file `.cshtml` — plan ghi 46 là sai**: 32 file trang (22
    `Areas/Operation/Views` + 2 `Areas/ReportManage/Views` + 3
    `Areas/SystemManage/Views` gồm 1 partial `SysManageNotice.cshtml` + 3
    `Views/Home` + 1 `Views/Login` + 1 `Views/Shared/Error.cshtml`) + 11
    partial/layout bắt đầu `_` (7 `Views/Shared` + 4 `Views/Home/_Index*`) +
    6 file cấu hình view (`_ViewImports` × 4, `_ViewStart` × 2).
  - **123 action** public routable (119 action tự viết + 4 action kế thừa từ
    `LoginBaseController` mà `LoginController` dùng được: `GetAuthCode`,
    `CheckLogin`, `OutLogin`, `GetUALoginAddres`; `Index` đã override nên
    tính 1 lần). Hai overload trùng tên (`OpApply.GetPatGridList` × 2,
    `OpApply.GetGridListOP` × 2, `OpArrangement.GetGridList` × 2) tính 1 lần
    theo tên — tổng 126 chữ ký.
  - **4 nhóm endpoint OR.API** (`Auth`, `Default`, `ORPatient`, `UA`) + 1
    controller `Default` scaffold.
- **Nguyên tắc:** không bịa route. Route nào chưa có dữ liệu thật thì ghi rõ
  trạng thái chặn + điều kiện mở khóa, không mock số liệu, không trang trống.

## 0. Trạng thái dùng chung

| Ký hiệu | Nghĩa | Điều kiện mở khóa |
|---|---|---|
| DONE | Làm được thật, đã verify live qua BFF → BaseAPI .NET | — |
| SHELL | UI shell Next.js đã có (đủ loading/empty/error/success, không nút giả); dữ liệu thật chưa về được | Theo từng dòng dưới |
| BLOCKED-JWT | Dữ liệu cần JWT BaseAPI hoặc token AuthCenter; BFF không tự mint JWT, không đoán credential | User quyết “internal-client credential source” (chờ từ 2026-10-27) + chạy lại AuthCenter 8015/8016 |
| BLOCKED-NO-API | Dữ liệu nằm ở DB `Newtouch_OR` qua domain service/repo của OR Web .NET 5231, không có endpoint API nào cho BFF gọi | Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint mổ vào OR.API 5331 |
| HARD-BAN | Bản .NET gốc cũng không làm được / cấm làm | Không mở |

**Đã verify live ở Phase 0 + P1 (cùng đường BaseAPI):**
`POST /api/login/CheckPwd` → 200, `code 10000`, `userId b245a633-1976-4dae-9153-58afed9d2b70`,
`account 000000`; sai mật khẩu → `code 40004` “Mật khẩu không đúng, vui lòng nhập lại”.
`GetMediUsageList` / `GetDrugFormulationUsageList` (AllowAnonymous) dùng được.
`GetMenuList`, `GetUserInfo`, `OrgList`, `GetsysDepartList`, `GetSysUserPage` không JWT → 401 “Xác thực token thất bại”.
**AppId BFF của portal này là `OR`** (đọc trong `Newtouch.OR.Web/appsettings.json`,
`BusinessConfig.AppId`) — khác MRQC (`MRQC`) và SSO (`His.SSO`). CheckPwd với
AppId=`OR` chưa từng verify trước vòng này — sẽ verify ở E2E vòng này (login đúng 1 lần).

**Lưu ý:** OR không có luồng nghiệp vụ nào dùng tới `GetMediUsageList` /
`GetDrugFormulationUsageList`. Hai endpoint này chỉ dùng ở dashboard làm
**dữ liệu tham chiếu thật** chứng minh BFF → BaseAPI còn sống (theo mẫu
web-sample / web-mrqc / web-sso), ghi rõ nhãn — không phải số liệu mổ.

**Lưu ý 2 — dữ liệu mổ đọc ở đâu:** toàn bộ controller nghiệp vụ OR
(`OpApply`, `OpArrangement`, `OpOperation`, `OpRegister`, `OPAnesthesia`,
`OpRoom`, `OPStaff`, `OpNotchGrade`, `SysChargeTemplate`, `BaseData`) đọc
trực tiếp qua domain service / repository SqlSugar của OR Web
(`OpApplyDmnService`, `OpArrangementDmnService`, `OPRegisterDmnService`,
`CommonDmnService`, `ORApplyInfoRepo`, `ORArrangementRepo`, `ORStaffRepo`,
`OROperationRepo`, `SysChargeItemDmnService`, `SysDiagnosisRepo`…) vào DB
`Newtouch_OR` (`OrDb`). Không controller nào trong số đó gọi BaseAPI hay
OR.API. Vì vậy dữ liệu mổ là **BLOCKED-NO-API**, không phải BLOCKED-JWT —
kể cả khi có JWT BaseAPI thì BFF vẫn không có đường nào lấy được lịch mổ.
OR.API 5331 cũng không cứu được: endpoint duy nhất có dữ liệu mổ là
`ORPatList` (cần token Redis mà `GetToken` từ chối cấp — xem §4).

**Lưu ý 3 — UALogin:** OR có action `Login/UALogin` thật (`LoginController.cs:53`,
khác SSO — SSO không có). Nó đọc `OperatorModel` từ Redis theo `access_token`
(`RedisHelper.GetString`, từ chối `SIDELINED`) rồi đổi phiên — đúng mẫu HOSP
NX2-002. Nhận phiên SSO về Next.js đã DONE ở dot-91 (theo mẫu dot-84: route
BFF `GET /api/auth/sso-adopt` đọc Redis `OHIS:<token>` trực tiếp, không qua
`GetUserInfo` — lỗi điều kiện ngược của vendor, xem §1.1 #5). Portal Next.js
vẫn đăng nhập bằng form riêng qua BFF CheckPwd khi chưa có phiên SSO.

**Lưu ý 4 — đổi mật khẩu:** OR **không có action đổi mật khẩu nào**
(grep `RevisePassword` trong `Newtouch.HIS.OR/` = 0 kết quả). Không port form
đổi mật khẩu, không bịa đường đổi mật khẩu.

**Lưu ý 5 — Home/Default là HARD-BAN:** `Views/Home/Default.cshtml` ghi rõ
trong comment đầu file: KPI (8/12/2/6/268), biểu đồ random và danh sách tin
2016 là nội dung placeholder của chính vendor trong bản gốc. Không copy số
demo sang dashboard mới (giống MRQC `Home/Default`).

## 1. Root controllers — `Newtouch.OR.Web/Controllers`

### 1.1 `LoginController` (`[HandlerLogin]`, kế thừa `LoginBaseController`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GET Login/Index` | `/login` | **DONE** | Form đăng nhập → BFF `POST /api/auth/login` → BaseAPI `CheckPwd` (AllowAnonymous, AppId `OR`). Sai mật khẩu trả đúng thông điệp .NET 40004. Session BFF httpOnly, sliding 30 phút (chỉ danh tính đã verify Id/Account/TopOrganizeId — không bịa vai trò/khoa vì `BuildLoginStatusOpr` cần JWT). Không captcha (xem #2). Gốc còn xóa cookie `<AppId>_LoginFromFlag` khi mở trang login. |
| 2 | `GET Login/GetAuthCode` (kế thừa) | — (không route) | **HARD-BAN** | Captcha đang TẮT (`Is_CheckChkCode=false` ở appsettings OR); code .NET trả 404 khi tắt. Không bật lại captcha trong portal mới. |
| 3 | `POST Login/CheckLogin` (kế thừa) | BFF `POST /api/auth/login` | **DONE** | Xem #1. Gốc còn gọi `BuildLoginStatusOpr` sau CheckPwd — bước này BLOCKED-JWT nên BFF bỏ qua, ghi rõ trong session (xem `src/lib/session.ts`). |
| 4 | `GET Login/OutLogin` (kế thừa) | BFF `POST /api/auth/logout` + nút Đăng xuất | **DONE** | Xóa session BFF + cookie. Lưu ý: chỉ hết phiên portal này; phiên SSO .NET 5208 của các portal khác giữ nguyên (ghi rõ ở form login). |
| 5 | `GET Login/UALogin?access_token=&returnUrl=` | BFF `GET /api/auth/sso-adopt?next=...` | **DONE (dot-91, theo mẫu dot-84)** | .NET có UALogin thật (`LoginController.cs:53`: Redis-direct, từ chối `SIDELINED`). BFF adopt tương đương: middleware rewrite sang `/api/auth/sso-adopt` khi có cookie SSO, đọc Redis `OHIS:<token>`, mint session BFF, 302 về đích (giữ deep link). Không qua `GetUserInfo` (lỗi điều kiện ngược của vendor). |
| 6 | `GET Login/GetUALoginAddres?appId=` (kế thừa) | — (không route riêng) | **BLOCKED-JWT** | Trả địa chỉ `Login/UALogin?access_token=…` của portal đích. Cần token SSO đang sống + `GetUserInfo` (JWT). Trang `/login` chỉ link sang SSO .NET 5208 và ghi rõ phải đăng nhập lại bằng form. |

### 1.2 `HomeController` (kế thừa `OrgControllerBase`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 7 | `GET Home/Index` | `/` (dashboard) | **SHELL** | Shell portal (layout + menu). Dữ liệu thật trên dashboard: cách dùng thuốc / dạng bào chế (AllowAnonymous) + probe live 4 endpoint JWT + bảng trạng thái ca mổ hôm nay (khung OpTime, BLOCKED-NO-API, không ca mổ giả). Gốc cấp `ViewBag.MediOrgList` (1 org duy nhất) + `OrgName`, `NeedChooseOrg=false`. |
| 8 | `GET Home/Default` | — (không route) | **HARD-BAN** | Dashboard mẫu của vendor: KPI 8/12/2/6/268, biểu đồ random, tin 2016 — placeholder của chính vendor (comment đầu file). Không copy. |
| 9 | `GET Home/UserOrgChoose` | `/chon-co-so` | **SHELL** | Hiển thị đúng `TopOrganizeId` từ session đã verify (đơn cơ sở — 1 org). Tên cơ sở chưa hiển thị được vì `OrgList` cần JWT (BLOCKED-JWT). Không cho chọn org khác — gốc cũng trả lỗi khi đổi org khác. |
| 10 | `GET/POST Home/SwithOrg?dstnOrgId=` | — (không route riêng) | **BLOCKED-JWT** | Đổi org cần operator đầy đủ (`BuildLoginStatusOpr` + JWT). Đơn cơ sở nên không có nhu cầu thực. |
| 11 | `Home/SyncSysConfigParams?orgId=` | — (không route riêng) | **BLOCKED-JWT** | Đồng bộ `Sys_Config` theo org — cần operator + JWT. Không có UI riêng trong portal mới. |

### 1.3 `ClientsDataController` (dữ liệu client: menu, từ điển, tổ chức)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 12 | `GetModuleDataJson` | BFF `GET /api/menu` | **DONE (dot-107 #59)** | Menu thật theo AppId OR: BFF `GET /api/menu` qua BaseAPI `GetMenuListbyAppId` bằng JWT theo user thật (GetUserToken, caller His.NextJS) — probe-gate dot-107 2026-12-13: code 10000, 17 node / 3 nhóm gốc / 2 node mồ côi, tất cả zt=1. Component `RealMenu.tsx` (copy mẫu dot-54) nhóm theo workspace + mục mồ côi riêng; chỉ HospAdmin thấy menu thật, user thường giữ menu tĩnh tới #62. `Shell.tsx` chưa nối `<RealMenu />` — parent nối lúc merge. Menu theo vai trò (`GetMenuList`) vẫn BLOCKED — cần #62. |
| 13 | `GetClientsDataJson` | — | **BLOCKED-NO-API** | Từ điển client (tổ chức/khoa/người dùng…) đọc qua domain service của OR Web — không có endpoint API. |
| 14 | `GetAsyncClientsDataJson` | — | **BLOCKED-NO-API** | Như #13, bản async. |

### 1.4 `ErrorController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 15 | `HttpError` | `src/app/error.tsx` | **DONE** | Trang lỗi chung Next.js (đủ trạng thái error, nút thử lại). |
| 16 | `NotFound` | `src/app/not-found.tsx` | **DONE** | Trang 404 Next.js, link về dashboard. |
| 17 | `Forbidden` | `src/app/error.tsx` (403) | **DONE** | Trang lỗi chung xử lý cả 403. |

### 1.5 Các controller API nội bộ root — `OR*Controller` (không có view riêng, phục vụ jqGrid/form của các trang Operation)

Tất cả đọc/ghi DB `Newtouch_OR` qua repo/domain service của OR Web — **BLOCKED-NO-API** toàn bộ (không có endpoint OR.API tương đương, trừ `ORPatList` cho đăng ký — xem §4).

| # | Controller / Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 18 | `ORApplyInfo/GetFormJson, SubmitForm, DeleteForm` | `/lich-mo/*` (form) | **BLOCKED-NO-API** | Chi tiết / lưu / xóa đơn xin mổ mở rộng (`ORApplyInfoExpandRepo`). |
| 19 | `ORArrangement/GetFormJson, DeleteForm` | `/sap-xep/*` (form) | **BLOCKED-NO-API** | Chi tiết / xóa sắp xếp (`ORArrangementRepo`). |
| 20 | `OROperation/GetPagintionGridJson, GetFormJson, SubmitForm, DeleteForm` | `/ca-mo` (form) | **BLOCKED-NO-API** | Lưới phân trang / chi tiết / lưu / xóa ca mổ. |
| 21 | `ORRegistration/GetFormJson, SubmitForm, DeleteForm` | `/ca-mo/dang-ky-sau-mo` (form) | **BLOCKED-NO-API** | Chi tiết / lưu / xóa đăng ký sau mổ. |
| 22 | `ORRoom/GetFormJson, SubmitForm, DeleteForm` | `/phong-mo` (form) | **BLOCKED-NO-API** | Chi tiết / lưu / xóa phòng mổ. |
| 23 | `ORStaff/GetFormJson, SubmitForm, DeleteForm` | `/nhan-vien` (form) | **BLOCKED-NO-API** | Chi tiết / lưu / xóa nhân viên phòng mổ. |

## 2. Area `Operation` — `Areas/Operation/Controllers` (11 controllers, 71 action)

### 2.1 `CommonController` — dữ liệu nền dùng chung cho mọi trang Operation

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 24 | `Getbqlist` (danh sách khoa) | dùng trong `/lich-mo`, `/sap-xep`, `/ca-mo/dang-ky-sau-mo` | **BLOCKED-NO-API** | `CommonDmnService` → DB OR. |
| 25 | `GetOplist` (danh sách phẫu thuật) | dùng trong `/lich-mo`, `/ca-mo` | **BLOCKED-NO-API** | Như trên. |
| 26 | `GetOperationAjax` | dùng trong `/ca-mo` | **BLOCKED-NO-API** | Như trên. |
| 27 | `GetOperations` | dùng trong `/ca-mo` | **BLOCKED-NO-API** | Như trên. |
| 28 | `GetStafflist` (danh sách nhân viên) | dùng trong `/nhan-vien`, `/sap-xep` | **BLOCKED-NO-API** | Như trên. |
| 29 | `GetAneslist` (danh sách gây mê) | dùng trong `/gay-me`, `/sap-xep` | **BLOCKED-NO-API** | Như trên. |
| 30 | `GetRoomlist` (danh sách phòng mổ) | dùng trong `/phong-mo`, `/sap-xep` | **BLOCKED-NO-API** | Như trên. |
| 31 | `GetNotchGradelist` (danh sách cấp bậc vết mổ) | dùng trong `/cap-bac` | **BLOCKED-NO-API** | Như trên. |

### 2.2 `OpApplyController` — đơn xin mổ / lịch mổ (17 action)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 32 | `GET Index` | `/lich-mo` | **SHELL** | Danh sách đơn xin mổ (jqGrid `GetPatGridList` / `GetGridListOP`). Trang shell có form lọc đúng field gốc (`zyh`, `bq`, `ssmc`) + ô tìm bệnh nhân mổ (`PatientSearch` → BFF `/api/or/patients` → 503 BLOCKED-NO-API). |
| 33 | `GET ApplyIndex` | `/lich-mo` (cùng trang) | **SHELL** | View lịch mổ thứ hai của cùng controller — gộp vào `/lich-mo` (cùng dữ liệu `GetPatGridList`). |
| 34 | `GET ApplyCard` | `/lich-mo/dang-ky` | **SHELL** | Form lập đơn xin mổ. Field gốc đúng trong view: `zyh`, `xm`, `xb`, `nl`, `bqmc`, `ssmc`, `ssdm`, `ryzdmc`, `bedcode`. Submit hiện chặn — không lưu đơn giả. |
| 35 | `GET OpApplyCard` | `/lich-mo/dang-ky` (cùng trang) | **SHELL** | Biến thể form đơn mổ thứ hai — gộp vào `/lich-mo/dang-ky` (cùng field). |
| 36 | `GET ApplyOPDetail` | `/lich-mo/chi-tiet` | **SHELL** | Chi tiết đơn mổ. Field gốc: `Applyno`, `ssmc`, `ssdm`, `ssbw`, `sssj`, `mzys`, `AnesCode`, `ysgh`, `isgl`. |
| 37 | `Getbqlist / GetOplist / GetStafflist / GetAneslist` | dùng trong các form trên | **BLOCKED-NO-API** | Xem §2.1 — cùng `CommonDmnService`. |
| 38 | `GetPatGridList` (× 2 overload) | `/lich-mo` (lưới) | **BLOCKED-NO-API** | Lưới bệnh nhân chờ mổ (`OpApplyDmnService`). |
| 39 | `GetPatInfo` | `/lich-mo/chi-tiet` | **BLOCKED-NO-API** | Thông tin bệnh nhân theo đơn. |
| 40 | `GetGridListOP` (× 2 overload) | `/lich-mo` (lưới) | **BLOCKED-NO-API** | Lưới đơn xin mổ theo phẫu thuật. |
| 41 | `GetFormJson` | `/lich-mo/chi-tiet` | **BLOCKED-NO-API** | Chi tiết đơn theo khóa. |
| 42 | `SubmitForm / SubmitForm1` | `/lich-mo/dang-ky` (submit) | **BLOCKED-NO-API** | Lưu đơn xin mổ (2 biến thể lưu). Form submit hiện chặn. |
| 43 | `DeleteApply / DeleteApplyExtend` | `/lich-mo` | **BLOCKED-NO-API** | Xóa đơn xin mổ (+ mở rộng). Không có nút xóa giả trong shell. |

### 2.3 `OpArrangementController` — sắp xếp ca mổ (8 action)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 44 | `GET Index` | `/sap-xep` | **SHELL** | Sắp xếp ca mổ: phòng, ekip, gây mê, giờ mổ. Field lọc gốc: `bqlist`, `roomlist`, `stafflist`, `staffname`, `sszt`. |
| 45 | `GET ArrangementDetail` | `/sap-xep/chi-tiet` | **SHELL** | Chi tiết sắp xếp. Field gốc: `bq`, `oproom`, `mzfs`, `ryzd`, `ssbw`, `sqzt`. |
| 46 | `GET OperationProcDetail` | `/sap-xep/chi-tiet` (cùng trang) | **SHELL** | Chi tiết quy trình ca mổ — gộp vào `/sap-xep/chi-tiet` (cùng dữ liệu sắp xếp). |
| 47 | `GetGridList` (× 2 overload) | `/sap-xep` (lưới) | **BLOCKED-NO-API** | Lưới ca mổ đã xếp (`OpArrangementDmnService`). |
| 48 | `submitForm` | `/sap-xep/chi-tiet` (submit) | **BLOCKED-NO-API** | Lưu sắp xếp. Form submit hiện chặn. |
| 49 | `GetArrangeObjByApplyId / GetApplyInfoByKey` | `/sap-xep/chi-tiet` | **BLOCKED-NO-API** | Lấy đối tượng sắp xếp theo đơn / theo khóa. |
| 50 | `DeleteForm` | `/sap-xep` | **BLOCKED-NO-API** | Xóa sắp xếp. Không có nút xóa giả trong shell. |

### 2.4 `OpRegisterController` — đăng ký sau mổ (6 action)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 51 | `GET Index` | `/ca-mo/dang-ky-sau-mo` | **SHELL** | Đăng ký sau mổ. Field lọc gốc: `bqlist`, `djzt`, `gridList`. |
| 52 | `GET PostoperativeReg` | `/ca-mo/dang-ky-sau-mo` (cùng trang) | **SHELL** | Form đăng ký sau mổ — gộp vào cùng trang (cùng dữ liệu đăng ký). |
| 53 | `GetPagintionListForRegistration` | `/ca-mo/dang-ky-sau-mo` (lưới) | **BLOCKED-NO-API** | Lưới đăng ký phân trang (`OPRegisterDmnService`). |
| 54 | `getRegistrationInfo` | `/ca-mo/dang-ky-sau-mo` | **BLOCKED-NO-API** | Thông tin đăng ký theo khóa. |
| 55 | `submitForm` | `/ca-mo/dang-ky-sau-mo` (submit) | **BLOCKED-NO-API** | Lưu đăng ký sau mổ. Form submit hiện chặn. |
| 56 | `DeleteData` | `/ca-mo/dang-ky-sau-mo` | **BLOCKED-NO-API** | Xóa đăng ký. Không có nút xóa giả trong shell. |

### 2.5 Các controller danh mục Operation — mẫu chung `Index / GetGridList / GetPagintionList / GetFormJson / submitForm / DeleteData`

Tất cả đọc/ghi DB `Newtouch_OR` qua `CommonDmnService` — **BLOCKED-NO-API** cho dữ liệu, **SHELL** cho trang (form đúng field gốc, submit hiện chặn).

| # | Controller .NET | View gốc | Route Next.js | Trạng thái trang |
|---|---|---|---|---|
| 57 | `OPAnesthesiaController` (6 action) | `OPAnesthesia/Index.cshtml`, `Form.cshtml` | `/gay-me` | **SHELL** — field gốc `mzys`, `AnesCode` |
| 58 | `OpRoomController` (6 action) | `OpRoom/Index.cshtml`, `Form.cshtml` | `/phong-mo` | **SHELL** — field gốc `roomname`, `roomcode` |
| 59 | `OPStaffController` (6 action) | `OPStaff/Index.cshtml`, `Form.cshtml` | `/nhan-vien` | **SHELL** — field gốc `staffname`, `staffcode` |
| 60 | `OpNotchGradeController` (6 action) | `OpNotchGrade/Index.cshtml`, `Form.cshtml` | `/cap-bac` | **SHELL** — field gốc `gradename`, `gradecode` |
| 61 | `OpOperationController` (6 action) | `OpOperation/Index.cshtml`, `Form.cshtml` | `/ca-mo` | **SHELL** — field gốc `ssmc`, `ssdm` |

### 2.6 `OpFeeReportController` + `OpRegisterReportController` — báo cáo qua Report Server

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 62 | `OpFeeReport/Index` (override, `ViewBag.ReportServerHOST` + `OrgId`) | `/phi-mo` | **SHELL** | Khung xem báo cáo phí mổ qua Report Server. Không có form nhập riêng. Mở khóa cần OR Web 5231 + Report Server chạy lại. View gốc `Index.cshtml` còn tồn tại (action `Index()` cũ đã comment, override đang dùng). |
| 63 | `OpRegisterReport/Index` (override, `ViewBag.ReportServerHOST` + `OrgId`) | `/bao-cao` | **SHELL** | Khung xem báo cáo đăng ký mổ qua Report Server — gộp với `Report/OperationNoticeReport` (#64, cùng dữ liệu báo cáo). |

## 3. Area `ReportManage` + `SystemManage`

### 3.1 `ReportController` (`ReportManage`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 64 | `GET OperationNoticeReport(ReportReqDto req)` (`ViewBag.zyh`, `applyno`, `ReportServerHOST`, `OrgId`) | `/bao-cao` | **SHELL** | Thông báo mổ theo số nhập viện + số đơn. Field gốc: `zyh`, `applyno`. View `Report/Index.cshtml` tồn tại nhưng action `Index()` đã comment — **không có route** cho `Report/Index` (view chết, ghi rõ để không bịa route). |

### 3.2 `BaseDataController` (`SystemManage`) — dữ liệu nền

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 65 | `GetDiagnosisList?keyword&zdlx&ybnhlx` | dùng trong form đơn mổ | **BLOCKED-NO-API** | `ISysDiagnosisRepo` → DB OR. |
| 66 | `GetOperationList?keyword&type` | dùng trong `/ca-mo` | **BLOCKED-NO-API** | `IOROperationRepo` → DB OR. |
| 67 | `GetFloatStaffList?organizeId&keyword` | dùng trong `/nhan-vien`, `/sap-xep` | **BLOCKED-NO-API** | `IORStaffRepo` → DB OR. |

### 3.3 `CommonController` (`SystemManage`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 68 | `GetNewFieldUniqueValueDB` | — | **BLOCKED-NO-API** | Sinh giá trị duy nhất cho field mới — cần DB OR trực tiếp. Không có UI riêng trong portal mới. |

### 3.4 `SysChargeTemplateController` (`SystemManage`) — mẫu phí mổ (6 action)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 69 | `GET ChargeTemplateIndex` | `/mau-phi` | **SHELL** | Danh sách mẫu phí mổ. Field gốc: `chargename`, `chargecode`. |
| 70 | `GET ChargeTemplate_EditForm` | `/mau-phi` (cùng trang) | **SHELL** | Form sửa mẫu phí — gộp vào `/mau-phi` (cùng dữ liệu mẫu phí). |
| 71 | `ChargeTemplate_GetGridJson` | `/mau-phi` (lưới) | **BLOCKED-NO-API** | Lưới mẫu phí (`SysChargeItemDmnService`). |
| 72 | `ChargeTemplate_SubmitForm` | `/mau-phi` (submit) | **BLOCKED-NO-API** | Lưu mẫu phí. Form submit hiện chặn. |
| 73 | `GetDicChargeItems` | `/mau-phi` | **BLOCKED-NO-API** | Từ điển khoản phí. |
| 74 | `ChargeTemplate_EditForm_Data` | `/mau-phi` | **BLOCKED-NO-API** | Dữ liệu form sửa mẫu phí. |

### 3.5 `SysUserController` (`SystemManage`) — người dùng (6 action)

Ghi chú quan trọng: cả 4 action view (`PersonalInfo`, `Roles`, `Selector`,
`Index` kế thừa) đều **trả `SysManageNotice.cshtml` thay vì `View()`**
(comment trong code: tránh 500 vì thiếu view) — không có view vendor nào cho
các mục này.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 75 | `GET PersonalInfo` | `/nguoi-dung` (gộp) | **SHELL** | Gộp vào `/nguoi-dung` (cùng trang hiển thị probe `GetSysUserPage` live). |
| 76 | `GET Roles` | `/nguoi-dung` (gộp) | **SHELL** | Như trên — vai trò cần `GetUserInfo`/`BuildLoginStatusOpr` (JWT). |
| 77 | `GET Selector` | `/nguoi-dung` (gộp) | **SHELL** | Như trên — chọn người dùng. |
| 78 | `GetPagintionGridJson` | `/nguoi-dung` (probe) | **BLOCKED-JWT** | Trang probe live BaseAPI `GetSysUserPage` khi tải trang, hiển thị 401 thật. |
| 79 | `GetSysUserSelectorTree` | `/nguoi-dung` | **BLOCKED-JWT** | Cây chọn người dùng — cần operator đầy đủ (JWT). |
| 80 | `UpdateUserRole` | `/nguoi-dung` | **BLOCKED-JWT** | Cập nhật vai trò người dùng — cần JWT + quyền. Không có nút giả trong shell. |

## 4. OR.API — `Newtouch.OR.API` (port 5331, đang SHED)

| # | Endpoint | Trạng thái (BFF) | Ghi chú |
|---|---|---|---|
| A1 | `POST api/Auth/GetToken` | **HARD-BAN (khóa có chủ đích)** | **Stub lỗi `GETTOKEN_DISABLED`, KHÔNG BAO GIỜ trả token.** Bản gốc không xác thực credential mà vẫn cấp token Redis thật — port nguyên vẹn sẽ là hồi quy bảo mật (xem `README-OR-API.md`). Muốn mở lại phải gắn kiểm tra credential thật (vd BaseAPI CheckPwd) trước — quyết bảo mật, không tự mở. |
| A2 | `POST api/Auth/GetTokenbyProxy` | **HARD-BAN** | Như A1 — proxy cấp token, cùng lý do khóa. |
| A3 | `POST api/ORPatient/ORPatList` (`[DefaultAuthorize]`) | **BLOCKED-NO-API** | Chạy thật qua `IOPRegisterDmnService.GetPatOpRegistList` (DB `OR_Registration`) — nhưng cần token Redis (xem A1). Demo DB: bảng rỗng → `data []` khi có token. BFF route `GET /api/or/patients` trả 503 + lý do. Tham số đúng `QueryRequest`: `OrganizeId`, `ksrq`, `jsrq`, `zyh`, `djzt` (1 chờ đăng ký, 2 đã đăng ký, 3 đăng ký đã hủy). |
| A4 | `POST api/UA/GetUserInfo` (`[IgnoreTokenDecrypt]`) | **BLOCKED-JWT** | Token thô → Redis, gia hạn 120 phút; thiếu/sai → `AUTH_FAILED`. Cần token SSO đang sống — BFF không có. |
| A5 | `POST api/Default/Query` | **BLOCKED-NO-API** | Trả toàn bộ `Sys_GlobalConfig` (demo DB: bảng rỗng → `data []`). Không phải dữ liệu mổ; OR.API đang SHED. |
| A6 | `GET api/Default/{id}`, `POST/PUT/DELETE api/Default` | **HARD-BAN** | Stub `NOT_IMPLEMENTED` — scaffold template gốc không có nghiệp vụ. |

## 5. BaseAPI — endpoint OR dùng tới (qua BFF)

| # | Endpoint BaseAPI | Trạng thái | Ghi chú |
|---|---|---|---|
| B1 | `POST api/login/CheckPwd` | **DONE** | AllowAnonymous. Login BFF AppId `OR`. |
| B2 | `POST api/system/GetMediUsageList` | **DONE** | AllowAnonymous. Dữ liệu tham chiếu thật ở dashboard (43 dòng). |
| B3 | `POST api/system/GetDrugFormulationUsageList` | **DONE** | AllowAnonymous. Dữ liệu tham chiếu thật ở dashboard. |
| B4 | `POST api/login/BuildLoginStatusOpr` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status` (qua `getMenuList`/`getUserInfo` gián tiếp) + dashboard. |
| B5 | `POST api/login/GetUserInfo` | **BLOCKED-JWT** | 401 không JWT. |
| B6 | `POST api/organize/OrgList` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status`. |
| B7 | `POST api/organize/GetsysDepartList` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status`. |
| B8 | `POST api/sysuser/GetSysUserPage` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status` + trang `/nguoi-dung`. |
| B9 | `POST api/system/GetMenuList` | **BLOCKED-JWT** | 401 không JWT — probe ở `/api/connection-status`. Cần thêm `OrganizeId` + `RoleIdList` không rỗng (kinh nghiệm P2 SSO). |

## 6. Tổng hợp trạng thái

| Trạng thái | Số lượng | Gồm |
|---|---|---|
| **DONE** | 6 action | `#1, #3, #4` (login/logout) + `#15–#17` (trang lỗi/404) |
| **SHELL** | 18 trang Next.js (25 action trang) | `/` + 14 trang shell mổ + `/nguoi-dung` + `/chon-co-so` (+ 2 trang lỗi) |
| **BLOCKED-JWT** | 8 action + 5 endpoint BaseAPI | #5, #6, #10, #11, #12, #78–#80 (+ `GetUserInfo`/`BuildLoginStatusOpr` trong session — không phải action route), B4–B9; A4 |
| **BLOCKED-NO-API** | 82 action + A3, A5 | Toàn bộ dữ liệu mổ qua domain service OR Web (#13–#14, #18–#23, #24–#31, #37–#43, #47–#50, #53–#56, #57–#61 dữ liệu, #62–#63 dữ liệu, #64 dữ liệu, #65–#68, #71–#74) + `ORPatList` |
| **HARD-BAN** | 2 action + 3 endpoint OR.API | #2 (captcha tắt), #8 (`Home/Default` KPI demo vendor), A1, A2, A6 (cấp token không xác thực + stub) |

**Chưa làm trong vòng này (ghi rõ, không giấu):** dữ liệu mổ thật (lịch mổ,
sắp xếp, ca mổ, sau mổ, phòng, gây mê, nhân viên, mẫu phí, báo cáo) — tất cả
BLOCKED-NO-API; menu/tổ chức/khoa/người dùng thật — BLOCKED-JWT; nhận phiên
SSO — BLOCKED-JWT; cutover — DOD §5 chưa đạt (chưa có dữ liệu mổ thật, chưa
UAT). Mở khóa cần: (1) user quyết credential app nội bộ + chạy lại AuthCenter
cho JWT; (2) chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint mổ vào
OR.API 5331 + mở lại cấp token có kiểm tra credential thật.
