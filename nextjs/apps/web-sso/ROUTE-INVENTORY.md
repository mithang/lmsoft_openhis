# ROUTE INVENTORY — SSO (Next.js P2, phạm vi hạn chế)

- **Ngày lập:** 2026-12-11
- **Nguồn đối chiếu:** `~/workspace/openhis-core/Newtouch.HIS.SSO` — web SSO
  (`HIS.SSO`, port .NET 5208 — **đang chạy production, chỉ đọc**),
  framework web dùng chung (`NewtouchHIS.Framework.Web` — các `*BaseController`),
  BaseAPI (`HIS.BaseAPI`, port 7001),
  `HIS.SSO/appsettings.json` (`AppId: His.SSO`,
  `Top_OrganizeId: 6d5752a7-234a-403e-aa1c-df8b45d3469f`,
  `Is_CheckChkCode: false`, `LoginFailedTimesLimit_Count: 3`,
  `EnableMultipleLoginLimit: true`, `MultipleLoginLimit_Count: 10`).
- **Số liệu đo thật từ repo (sửa plan §2):** plan ghi “8 controllers, 0 view”
  cho `NewtouchHIS.Framework.Web`. Đếm thật:
  - **8 controllers cụ thể của SSO** ✓ (3 root + 5 area `SysManage`) — khớp plan
    về số lượng, nhưng plan nhầm project: đó là controller của `HIS.SSO`,
    còn `NewtouchHIS.Framework.Web` là **9 file controller cơ sở** (5 abstract:
    `BaseController`, `LoginBaseController`, `HomeController`,
    `ClientsDataBaseController`, `OrgControllerBase` + 4 `SysManage/*BaseController`).
  - **30 file `.cshtml`** (đếm bằng `find … -name '*.cshtml' | wc -l`) —
    **plan ghi 0 là sai**: 16 view trang (5 `Views/Home` + 1 `Views/Login` +
    10 `Areas/SysManage/Views`) + 12 partial/layout `Views/Shared` + 2 file
    cấu hình view (`_ViewImports`, `_ViewStart`). Trong 10 view area có 1 file
    backup (`SyncForm-bak.cshtml`, không phải route).
  - **49 action** public routable (xem bảng dưới — gồm action kế thừa từ base
    controller mà controller con dùng được và có view/route; các method
    `[NonAction]` và helper `void` không tính).
  - **26 endpoint BaseAPI** mà SSO dùng tới (5 controller: Login 3,
    OrgService 9, SysUser 2, System 10, Systemed 2).
- **Nguyên tắc:** không bịa route. Route nào chưa có dữ liệu thật thì ghi rõ
  trạng thái chặn + điều kiện mở khóa, không mock số liệu, không trang trống.

## 0. Trạng thái dùng chung

| Ký hiệu | Nghĩa | Điều kiện mở khóa |
|---|---|---|
| DONE | Làm được thật, đã verify live qua BFF → BaseAPI .NET | — |
| SHELL | UI shell Next.js đã có (đủ loading/empty/error/success, không nút giả); dữ liệu thật chưa về được | Theo từng dòng dưới |
| BLOCKED-JWT | Dữ liệu cần JWT BaseAPI hoặc token AuthCenter; BFF không tự mint JWT, không đoán credential | User quyết “internal-client credential source” (chờ từ 2026-10-27) + chạy lại AuthCenter 8015/8016 |
| BLOCKED-NO-API | Dữ liệu nằm ở DB qua domain service của SSO Web .NET 5208, không có endpoint API nào cho BFF gọi | Thêm endpoint (BaseAPI hoặc API riêng) cho dữ liệu đó, hoặc giữ trang đó ở bản .NET |
| HARD-BAN | Bản .NET gốc cũng không làm được / cấm làm | Không mở |

**Đã verify live ở Phase 0 + P1 (mẫu MRQC, cùng đường BaseAPI):**
`POST /api/login/CheckPwd` → 200, `code 10000`, `userId b245a633-1976-4dae-9153-58afed9d2b70`,
`account 000000`; sai mật khẩu → `code 40004` “Mật khẩu không đúng, vui lòng nhập lại”.
`GetMediUsageList` / `GetDrugFormulationUsageList` (AllowAnonymous) dùng được.
`GetMenuList`, `GetUserInfo`, `OrgList`, `GetsysDepartList`, `GetSysUserPage`,
`GetRegAppList` không JWT → 401 “Xác thực token thất bại”.
**AppId BFF của portal này là `His.SSO`** (đọc trong `HIS.SSO/appsettings.json`,
`BusinessConfig.AppId`) — khác MRQC (`MRQC`).

**Lưu ý:** SSO không có luồng nghiệp vụ nào dùng tới `GetMediUsageList` /
`GetDrugFormulationUsageList`. Hai endpoint này chỉ dùng ở cổng ứng dụng làm
**dữ liệu tham chiếu thật** chứng minh BFF → BaseAPI còn sống (theo mẫu
web-sample / web-mrqc), ghi rõ nhãn — không phải số liệu SSO.

**Lưu ý 2 — UALogin:** trong toàn bộ code SSO **không có action `UALogin` nào**
(grep `public.*UALogin` chỉ thấy `GetUALoginAddres` + `GetUserInfoAsync(Request<UALoginBO>)`).
`Login/UALogin` là địa chỉ SSO **cấp cho portal đích** (qua `GetUALoginAddres`:
`{host}{UALoginAddress}?access_token={token}`); portal đích tự nhận token bằng
filter/session của nó. Vì vậy portal Next.js này không có route nhận phiên SSO
— tương đương `sso-adopt` đã **xóa** ở Phase 0 thay vì chạy giả (cần `GetUserInfo` + JWT).
**dot-84 DONE thí điểm:** route `GET /api/auth/sso-adopt?next=...` nhận phiên SSO
đã đăng nhập (middleware rewrite khi có cookie SSO, Location tương đối để
không vỡ host 127.0.0.1 — N-01). Vì sao không qua BaseAPI `GetUserInfo`:
`SysCacheDmnService.GetUserDataCache` chỉ SUCCESS khi UserCode VÀ OrganizeId
đều trống (điều kiện ngược — lỗi vendor), probe live dot-84 với token SSO vừa
login xong vẫn trả 40001 "Không tìm thấy thông tin người dùng"; sửa nó là sửa
code .NET (ngoài phạm vi). Route adopt đọc Redis trực tiếp `OHIS:<token>` theo
đúng hợp đồng UA + mẫu HOSP NX2-002 (xem `src/lib/sso-adopt.ts`).

**Lưu ý 3 — đổi mật khẩu:** SSO **không có action đổi mật khẩu nào**
(grep `RevisePassword` trong `Newtouch.HIS.SSO/` = 0 kết quả). Không port form
đổi mật khẩu, không bịa đường đổi mật khẩu.

## 1. Root controllers — `HIS.SSO/Controllers` (+ base framework)

### 1.1 `LoginController` (`[HandlerLogin]`, kế thừa `LoginBaseController`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GET Login/Index` | `/login` | **DONE** | Form đăng nhập → BFF `POST /api/auth/login` → BaseAPI `CheckPwd` (AllowAnonymous, AppId `His.SSO`). Sai mật khẩu trả đúng thông điệp .NET 40004. Session BFF httpOnly, sliding 30 phút (chỉ danh tính đã verify Id/Account/TopOrganizeId — không bịa vai trò/khoa vì `BuildLoginStatusOpr` cần JWT). Không captcha (xem #5). |
| 2 | `GET Login/GetAuthCode` | — (không route) | **HARD-BAN** | Captcha đang TẮT (`Is_CheckChkCode=false` ở appsettings SSO); code .NET trả 404 khi tắt. Không bật lại captcha trong portal mới. |
| 3 | `POST Login/CheckLogin` | BFF `POST /api/auth/login` | **DONE** | Xem #1. Gốc còn gọi `BuildLoginStatusOpr` sau CheckPwd — bước này BLOCKED-JWT nên BFF bỏ qua, ghi rõ trong session (xem `src/lib/session.ts`). |
| 4 | `GET Login/OutLogin` | BFF `POST /api/auth/logout` + nút Đăng xuất | **DONE** | Xóa session BFF + cookie. Lưu ý: chỉ hết phiên portal này; phiên SSO .NET 5208 của các portal khác giữ nguyên (ghi rõ ở form login). |
| 5 | `Login/GetUALoginAddres?appId=` | `GET /api/auth/sso-adopt?next=...` + middleware rewrite khi có cookie SSO | **DONE (dot-84, thí điểm)** | Nhận phiên SSO đã đăng nhập: đọc Redis `OHIS:<token>` (đúng hợp đồng UA + mẫu NX2-002), mint session BFF từ OperatorModel đầy đủ, giữ deep link qua `?next=`. Token hết hạn/bị đá/Redis lỗi → về form login. GetUserInfo (JWT) KHÔNG dùng được — probe live token sống vẫn 40001 (lỗi điều kiện ngược GetUserDataCache, xem Lưu ý 2). Trang `/login` vẫn link sang SSO .NET 5208 và ghi rõ phải đăng nhập lại bằng form khi chưa có phiên SSO. |

### 1.2 `HomeController` (SSO, kế thừa `OrgControllerBase`; override `Index`/`DashBoard` của framework `HomeController`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 6 | `GET Home/Index` | `/` (cổng ứng dụng) | **DONE** (shell + launcher) | Cổng chọn ứng dụng: launcher 11 portal theo cấu hình `AppAPIHost`/`AppAPIHostName` + probe sống HTTP từng cổng lúc tải trang; dashboard chỉ hiển thị số liệu thật đã verify (cách dùng thuốc, dạng bào chế, trạng thái kết nối live 5 endpoint JWT). Menu theo vai trò (`GetMenuList`) BLOCKED-JWT nên sidebar dùng menu tĩnh theo route inventory này, ghi rõ. |
| 7 | `GET Home/DashBoard` | `/dashboard` → redirect `/` | **DONE** | Gốc là trang scaffold ASP.NET mặc định, không link từ menu nào; code SSO đã đổi thành `RedirectToAction("Index")`. Route Next.js giữ đúng hành vi redirect. |
| 8 | `GET Home/WorkSpace` | `/workspace` | **SHELL** | Bàn làm việc: menu phím tắt + chọn vai trò/vị trí + thống kê theo vai trò. Dữ liệu qua domain service SSO Web → BLOCKED-NO-API (xem #12–#15). |
| 9 | `GET Home/SSOIndex` | `/sso-index` | **SHELL** | Shell cổng SSO thứ hai (cùng nội dung điều hướng với `Index`, khác file view). Ở Next.js 2 shell hợp nhất thành 1 cổng ở `/`; trang này giữ để đối chiếu route + dẫn về cổng chính. Menu trong shell gốc nạp qua `GetModuleDataJson` → BLOCKED-JWT. |
| 10 | `GET Home/Privacy` | `/privacy` | **DONE** (tĩnh) | Lưu ý đối chiếu: dù tên action là Privacy, view .NET thực chất là trang tĩnh “cổng công việc” (title `cổng công việc`, không có dữ liệu máy chủ, không có chính sách bảo mật nào). Trang Next.js là trang tĩnh tương đương. |
| 11 | `GET Home/Error` | `src/app/error.tsx` + `not-found.tsx` | **DONE** | Trang lỗi thân thiện Next.js (error boundary + 404), đủ trạng thái error, không lộ stack trace. |
| 12 | `POST Home/GetShortcutMenuList?keyWord=` | `/workspace` (menu phím tắt) | **BLOCKED-NO-API** | Đọc DB qua `_shortcutmenudmnservice` (SSO Web 5208). Không có endpoint API. |
| 13 | `POST Home/SaveShortcutMenu` | `/workspace` (nút ghim menu) | **BLOCKED-NO-API** | Ghi DB qua `_shortcutmenudmnservice` + cần `access_token` để suy AppId. Không ghi giả. |
| 14 | `POST Home/GetUserDutyList` | `/workspace` (chọn vai trò) | **BLOCKED-NO-API** | Đọc DB qua `_sysuserstaffdutydmnservice` (chỉ 3 duty: `tollman`/`Doctor`/`Nurse`). |
| 15 | `POST Home/GetDutyTotalList?dutycode&tjrq` | `/workspace` (thống kê) | **BLOCKED-NO-API** | Đọc DB qua `_shortcutmenudmnservice` + cộng dòng “Tổng cộng” ở server. Không có endpoint API. |

### 1.3 `ClientsDataController` (kế thừa `ClientsDataBaseController`; `[NonAction]` ở base không tính)

| # | Action .NET | Route Next.js / BFF | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 16 | `GET ClientsData/GetModuleDataJson` | BFF `GET /api/menu` | **BLOCKED-JWT** | Trả `authorizeMenu` = `GetMenuList()` → BaseAPI cần JWT → 401. BFF probe live (`/api/menu` trả 503 BLOCKED-JWT khi đã login, 401 khi chưa login) thay vì menu giả. |
| 17 | `GET ClientsData/GetClientsDataJson` | — (không BFF) | **BLOCKED-NO-API** | Trả nhóm lớn / nhân sự theo nhiệm vụ / mã lỗi… qua domain service SSO Web (`IOrganizeAppService`). dot-2000: gỡ BFF `/api/clients-data` 503 chết (không trang nào gọi) — action vẫn chặn, không tính DONE. (Khác MRQC: ở MRQC action này trả `{}` rỗng nên tính DONE-tương đương; ở SSO nó trả dữ liệu thật nên chặn.) |
| 18 | `GET ClientsData/GetAsyncClientsDataJson` | — (không BFF) | **BLOCKED-NO-API** | Trả `itemDetails` + quốc tịch/dân tộc/khoa/khu bệnh/từ điển + `ypjxyfdy`/`ypyf` (2 mục cuối là AllowAnonymous nhưng cả gói cần domain service). dot-2000: gỡ BFF 503 chết như #17 — action vẫn chặn. |

## 2. Area `SysManage`

### 2.1 `SysModuleController` (kế thừa `SysModuleBaseController`; `Index`/`Form` từ `BaseController`)

Views: `Index` (“Danh sách”), `Form` (“Biểu mẫu”), `SyncForm` (+ file backup
`SyncForm-bak.cshtml`, không phải route).

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 19 | `GET SysModule/Index` | `/quan-tri/menu` | **SHELL** | Quản trị menu hệ thống. Cây menu + lưu/xóa/đồng bộ xem #22–#30. |
| 20 | `GET SysModule/Form` | `/quan-tri/menu` (form lưu menu, gộp) | **SHELL** | Form thêm/sửa menu có đúng trường gốc (`menuName`, `menuUrl`, `menuAppId`); submit trả trạng thái chặn thật (#28). |
| 21 | `GET SysModule/SyncForm` | `/quan-tri/menu` (form đồng bộ, gộp) | **SHELL** | Form đồng bộ menu giữa các app (`fromAppId`, `parentMenu`); submit trả trạng thái chặn thật (#30). |
| 22 | `SysModule/GetBsTreeSelectJson` | `/quan-tri/menu` (cây menu) | **BLOCKED-NO-API** | Qua `_sysConfigDmn.GetMenuListbyAppId` (domain service SSO Web, đọc DB trực tiếp). BaseAPI có endpoint tương đương (`GetMenuListbyAppId`, cần JWT) nhưng SSO Web không gọi nó. |
| 23 | `SysModule/GetTreeSelectJson` | `/quan-tri/menu` (cây menu) | **BLOCKED-NO-API** | Như #22 (domain service SSO Web). |
| 24 | `SysModule/GetAppMenuTreeGridJson` | `/quan-tri/menu` (grid menu) | **BLOCKED-NO-API** | Domain service SSO Web. |
| 25 | `SysModule/GetTreeGridJson` | `/quan-tri/menu` (grid menu) | **BLOCKED-NO-API** | Domain service SSO Web. |
| 26 | `SysModule/GetFormJson?keyValue` | `/quan-tri/menu` (chi tiết) | **BLOCKED-NO-API** | Qua `_sysModuleDmnService.GetEntity` (domain service SSO Web). |
| 27 | `SysModule/GetPermissionTree?roleId` | `/quan-tri/vai-tro` (cây quyền) | **BLOCKED-NO-API** | Qua `_sysModuleDmnService` + `_roleAuthorizeApp` (domain service SSO Web). |
| 28 | `SysModule/SubmitForm` | `/quan-tri/menu` (nút lưu) | **BLOCKED-NO-API** | Ghi DB qua `_sysModuleDmnService.AddEntity/UpdateEntity` (domain service SSO Web). BaseAPI có `api/systemed/AddMenu` nhưng SSO Web không gọi nó — khi mở khóa cần nối 2 đường này (AddMenu cần JWT). Không ghi giả. |
| 29 | `SysModule/DeleteForm?keyValue` | `/quan-tri/menu` (nút xóa) | **BLOCKED-NO-API** | Xóa DB qua `_sysModuleDmnService.DelEntity`. Không xóa giả. |
| 30 | `SysModule/SubmitMenuSync` | `/quan-tri/menu` (nút đồng bộ) | **BLOCKED-NO-API** | Chỉ có ở SSO Web, chưa có endpoint API nào. |

### 2.2 `NoticeController` (kế thừa `SysNoticeBaseController`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 31 | `GET Notice/Index` | `/quan-tri/thong-bao` | **SHELL** | Hộp thông báo hệ thống. Danh sách + đánh dấu đã đọc xem #32–#33. |
| 32 | `POST Notice/GetNoticeList` | `/quan-tri/thong-bao` (danh sách) | **BLOCKED-NO-API** | Qua `_msgQueueDmn.NoticeQueryPage` (MsgQueue domain service, SSO Web 5208). Mặc định lọc 12 tháng gần nhất + theo `msgtype` (1 = đã nhận, 2 = đã gửi). |
| 33 | `POST Notice/NoticeStuRead?keyValue` | `/quan-tri/thong-bao` (nút đã đọc) | **BLOCKED-NO-API** | Qua `_msgQueueDmn.NoticeStuModify` (đánh dấu Read). Không đổi trạng thái giả. |

### 2.3 `SysRoleController` (kế thừa `OrgControllerBase`; `Form` từ `BaseController`)

Views: `Index` (“Danh sách”), `Form` (“Biểu mẫu”).

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 34 | `GET SysRole/Index` | `/quan-tri/vai-tro` | **SHELL** | Vai trò hệ thống. Dữ liệu + ghi xem #36–#41. |
| 35 | `GET SysRole/Form` | `/quan-tri/vai-tro` (form lưu, gộp) | **SHELL** | Form thêm/sửa vai trò có đúng trường gốc (`roleName`, `permissionIds`); submit trả trạng thái chặn thật (#39). |
| 36 | `SysRole/GetRoleList?orgId&userId` | `/quan-tri/vai-tro` (danh sách) | **BLOCKED-NO-API** | Qua `_sysRoleDmnService` (domain service SSO Web). |
| 37 | `SysRole/GetGridJson` | `/quan-tri/vai-tro` (grid) | **BLOCKED-NO-API** | Qua `_sysRoleDmnService` (domain service SSO Web). |
| 38 | `SysRole/GetFormJson?keyValue` | `/quan-tri/vai-tro` (chi tiết) | **BLOCKED-NO-API** | Qua `_sysRoleDmnService` (domain service SSO Web). |
| 39 | `SysRole/SubmitForm` | `/quan-tri/vai-tro` (nút lưu) | **BLOCKED-NO-API** | Ghi DB qua `_sysRoleDmnService.SubmitForm` (role + `SysRoleAuthorizeEntity`, `zt="1"`). Không ghi giả. |
| 40 | `SysRole/submitRoleUser` | `/quan-tri/vai-tro` (gán user) | **BLOCKED-NO-API** | Qua `_userRoleAuthDmnService.submitRoleUser` (domain service SSO Web). |
| 41 | `SysRole/DeleteForm?keyValue` | `/quan-tri/vai-tro` (nút xóa) | **BLOCKED-NO-API** | Qua `_sysRoleDmnService.DeleteForm`. Không xóa giả. |

### 2.4 `UserController` (kế thừa `OrgControllerBase`; `Index` từ `BaseController`)

Views: `Index` (“Danh sách”), `Selector` (“Chọn người dùng”), `UserRoles` (“Vai trò”).

Lưu ý đối chiếu: `SysUserBaseController` trong Framework.Web cũng có
`UpdateUserRole` / `GetPagintionGridJson` / `GetSysUserSelectorTree` với cùng
signature, nhưng **không có controller con nào kế thừa nó** nên các action đó
không tới được qua route; SSO `UserController` đã tự triển khai lại
`UpdateUserRole` (có ghi chú NX26-404 / D-NX26-404-002 trong code).

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 42 | `GET User/Index` | `/quan-tri/nguoi-dung` | **SHELL** | Người dùng hệ thống. Grid gốc qua domain service → BLOCKED-NO-API (#45); trang probe LIVE endpoint BaseAPI tương ứng (`GetSysUserPage` — cần JWT) và hiển thị kết quả thật. Không có form đổi mật khẩu (xem Lưu ý 3). |
| 43 | `GET User/Selector` | `/quan-tri/nguoi-dung/chon` | **SHELL** | Picker chọn người dùng (cây org + khoa + user). Dữ liệu xem #47. |
| 44 | `GET User/UserRoles` | `/quan-tri/nguoi-dung/vai-tro` | **SHELL** | Gán vai trò cho người dùng. Ghi xem #46. |
| 45 | `User/GetPagintionGridJson` | `/quan-tri/nguoi-dung` (grid) | **BLOCKED-NO-API** | Qua `_sysUserDmnService.GetSatffVOListByOrgorKeyvalue` (domain service SSO Web). |
| 46 | `POST User/UpdateUserRole` | `/quan-tri/nguoi-dung/vai-tro` (nút cập nhật) | **BLOCKED-NO-API** | Qua `_userRoleAuthDmnService.UpdateUserRole` (domain service SSO Web). Không đổi vai trò giả. |
| 47 | `User/GetSysUserSelectorTree` | `/quan-tri/nguoi-dung/chon` (cây) | **BLOCKED-NO-API** | Qua `_sysOrgDmnService` + `_sysDepartmentDmnService` + `_sysUserDmnService` (domain service SSO Web). BaseAPI có endpoint tương đương (`GetOrgUserTreeWithDept`) nhưng cũng cần JWT. |

### 2.5 `CommonController` (kế thừa `SystemBaseController`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 48 | `Common/GetOrgTreeSelectJson?orgId` | `/quan-tri/ung-dung` (cây org, gộp) | **BLOCKED-NO-API** | Qua `_sysOrgDmn.GetOrganizeTree` (domain service SSO Web). BaseAPI có endpoint tương đương (`OrgList`, cần JWT). |
| 49 | `Common/GetRegAppList` | `/quan-tri/ung-dung` | **BLOCKED-JWT** | Kế thừa `SystemBaseController.GetRegAppList` → `ISystemAppService.GetRegAppListAsync` → BaseAPI `POST api/system/GetRegAppList` (cần JWT → 401). Trang probe LIVE endpoint này khi tải. |
| 50 | `AppManage/ApplicationQuery` (WebAPI.Manage 8016) | `/quan-tri/ung-dung/[appId]` | **DONE** (dot-103 #102) | Chi tiết 1 ứng dụng đã đăng ký (mở rộng #58): BFF gọi `POST api/AppManage/ApplicationQuery` bằng app-token His.NextJS → API.Manage (AuthCenter 8015). Envelope `RequestBus.AppId` = AppId cần tra cứu (service dùng nó làm khóa — khác các action khác). 6 field thật: AuthId/AppId/AppName/AuthType/Domain/Host; AppId lạ → 40004 "Không tìm thấy ứng dụng đích" → trang 404. Chỉ-đọc; thêm/xóa app là ghi, chờ quyết #1. |

## 3. BaseAPI — `HIS.BaseAPI` (port 7001) mà SSO dùng tới

Global `AuthorizeFilter` (`HIS.BaseAPI/Program.cs:29`): mọi controller mặc định
yêu cầu JWT Bearer, trừ `[AllowAnonymous]`.

| # | Endpoint | Trạng thái | Ghi chú |
|---|---|---|---|
| B1 | `POST api/login/CheckPwd` `[AllowAnonymous]` | **DONE** | Login BFF (AppId `His.SSO`). |
| B2 | `POST api/login/BuildLoginStatusOpr` | **BLOCKED-JWT** | Lấy `OperatorModel` đầy đủ (vai trò/khoa) sau CheckPwd — session BFF vì vậy chỉ có danh tính CheckPwd. |
| B3 | `POST api/login/GetUserInfo` | **BLOCKED-JWT** | Xác thực token SSO (`UALoginBO.access_token`) — chìa khóa nhận phiên SSO về Next.js. |
| B4 | `POST api/organize/OrgList` | **BLOCKED-JWT** | Tổ chức. Probe ở `/api/connection-status`. |
| B5 | `POST api/organize/GetsysStaffDutyList` | **BLOCKED-JWT** | Nhân sự theo nhiệm vụ (dùng trong `GetClientsDataJson`/`GetAsyncClientsDataJson`). |
| B6 | `POST api/organize/GetsysDepartList` | **BLOCKED-JWT** | Khoa/phòng. Probe ở `/api/connection-status`. |
| B7 | `POST api/organize/GetsysPatiAreaList` | **BLOCKED-JWT** | Khu bệnh (`GetAsyncClientsDataJson`). |
| B8 | `POST api/organize/GetsysMajorClassList` | **BLOCKED-JWT** | Nhóm lớn (`GetClientsDataJson`). |
| B9 | `POST api/organize/GetStaffByDutyCode` | **BLOCKED-JWT** | Nhân sự theo mã nhiệm vụ (`GetClientsDataJson`). |
| B10 | `POST api/organize/GetsysPatientNatureList` | **BLOCKED-JWT** | Tính chất bệnh nhân (`GetAsyncClientsDataJson`). |
| B11 | `POST api/organize/GetsysWardDeptRelation` | **BLOCKED-JWT** | Quan hệ khu–khoa (`GetAsyncClientsDataJson`). |
| B12 | `POST api/organize/GetSysFailedCodeMessageMapList` | **BLOCKED-JWT** | Mã lỗi (`GetClientsDataJson`). |
| B13 | `POST api/sysuser/GetSysUserPage` | **BLOCKED-JWT** | Trang người dùng. Probe ở `/api/connection-status` + `/quan-tri/nguoi-dung`. |
| B14 | `POST api/sysuser/GetOrgUserTreeWithDept` | **BLOCKED-JWT** | Cây org+khoa+user (tương đương `GetSysUserSelectorTree`). |
| B15 | `POST api/system/GetMenuList` | **BLOCKED-JWT** | Menu theo vai trò. Lưu ý: ngoài JWT còn yêu cầu `OrganizeId` + `RoleIdList` không rỗng — session BFF hiện không có vai trò nên kể cả khi có JWT vẫn cần `BuildLoginStatusOpr` trước. Probe ở `/api/connection-status` + BFF `/api/menu`. |
| B16 | `POST api/system/GetAppMenuList` | **BLOCKED-JWT** | Menu theo ứng dụng (cổng chọn app). |
| B17 | `POST api/system/GetMenuListbyAppId` | **BLOCKED-JWT** | Menu hệ thống theo AppId (đồng bộ/quản trị menu). |
| B18 | `POST api/system/GetItemDetailsList` | **BLOCKED-JWT** | Từ điển hệ thống (`GetAsyncClientsDataJson`). |
| B19 | `POST api/system/GetsysNationalityList` | **BLOCKED-JWT** | Quốc tịch (`GetAsyncClientsDataJson`). |
| B20 | `POST api/system/GetsysNationList` | **BLOCKED-JWT** | Dân tộc (`GetAsyncClientsDataJson`). |
| B21 | `POST api/system/GetSysForCashPayList` | **BLOCKED-JWT** | Phương thức thanh toán tiền mặt (`GetAsyncClientsDataJson`). |
| B22 | `POST api/system/GetRegAppList` | **BLOCKED-JWT** | Ứng dụng đã đăng ký. Probe ở `/api/connection-status` + `/quan-tri/ung-dung` + BFF `/api/apps`. |
| B23 | `POST api/system/GetMediUsageList` `[AllowAnonymous]` | **DONE** | Cách dùng thuốc — dữ liệu tham chiếu thật ở cổng ứng dụng. |
| B24 | `POST api/system/GetDrugFormulationUsageList` `[AllowAnonymous]` | **DONE** | Dạng bào chế ↔ cách dùng — dữ liệu tham chiếu thật ở cổng ứng dụng. |
| B25 | `POST api/systemed/GetMenubyId` | **BLOCKED-JWT** | Chi tiết 1 menu (tương đương `SysModule/GetFormJson` nhưng SSO Web không gọi). |
| B26 | `POST api/systemed/AddMenu` | **BLOCKED-JWT** | Thêm menu (tương đương `SysModule/SubmitForm` thêm mới nhưng SSO Web không gọi). |

## 4. Tổng kết đếm

| Nhóm | Số lượng | DONE | SHELL | BLOCKED-JWT | BLOCKED-NO-API | HARD-BAN |
|---|---:|---:|---:|---:|---:|---:|
| Action Web (controller SSO) | 49 | 7 (#1, #3, #4, #6, #7, #10, #11) | 11 (#8, #9, #19, #20, #21, #31, #34, #35, #42, #43, #44) | 3 (#5, #16, #49) | 27 | 1 (#2) |
| Endpoint BaseAPI (SSO dùng tới) | 26 | 3 (B1, B23, B24) | 0 | 23 | 0 | 0 |
| View `.cshtml` | 30 file (16 trang + 12 shared + 2 cấu hình) | — | — | — | — | — |

**Kết luận phạm vi P2 hạn chế:** portal làm được thật login (AppId `His.SSO`) +
cổng chọn ứng dụng (launcher cấu hình + probe sống từng cổng + dữ liệu tham chiếu
thật) + shell điều hướng + probe trạng thái kết nối live. Toàn bộ dữ liệu có phân
quyền (menu/vai trò, ứng dụng đã đăng ký, tổ chức/khoa/người dùng, thông tin cá
nhân) chặn ở JWT/AuthCenter; toàn bộ dữ liệu domain SSO Web (bàn làm việc, vai trò,
người dùng quản trị, thông báo, cây menu, dữ liệu client) chặn ở “không có endpoint
API”. Không có đường nào làm được thật trong P2 mà không vi phạm blocker (không tự
mint JWT, không đoán credential, không ghi/đọc trực tiếp DB từ BFF, không động
SSO .NET 5208 đang chạy production). Mở khóa cần, theo thứ tự: (1) user quyết
credential app nội bộ + chạy lại AuthCenter 8015/8016 → mở BLOCKED-JWT (kèm
`BuildLoginStatusOpr` để có vai trò — không chỉ có JWT là đủ cho `GetMenuList`);
(2) thêm endpoint cho dữ liệu domain SSO Web (bàn làm việc, vai trò, người dùng,
thông báo, menu, dữ liệu client) hoặc giữ các trang đó ở bản .NET → mở BLOCKED-NO-API.

## 5. Thiết kế UI theo §10.1 (nghiên cứu trước khi thiết kế — tự approve)

Nguồn pattern (chỉ học pattern/flow, không copy thiết kế có bản quyền):
cổng SSO SaaS chuẩn (Okta / Azure AD / Keycloak — 1 lần đăng nhập → launcher
ứng dụng → mở app bằng token, hết phiên → quay về login, đăng xuất mọi nơi) +
Epic “cockpit” / Cerner 3-pane (menu trái — dữ liệu giữa — trao đổi phải) và
nghiên cứu usability EHR PMC 2025 (xem `docs/architecture/research-references.md`).
Áp dụng cho SSO — cổng đăng nhập tập trung + chọn ứng dụng + quản trị hệ thống:

- **Luồng chuẩn:** đăng nhập 1 lần (không captcha, captcha đang tắt) → cổng chọn
  ứng dụng (launcher 11 portal, trạng thái sống probe live, mở bằng token UALogin
  khi mở khóa) → bàn làm việc (phím tắt + thống kê theo vai trò) → quản trị
  (menu / vai trò / người dùng / thông báo / ứng dụng đã đăng ký) → hết phiên
  30 phút → quay về login; đăng xuất 1 nơi (ghi rõ phạm vi phiên).
- **Layout:** sidebar điều hướng theo luồng trên; trang `/` là launcher (danh sách
  ứng dụng + trạng thái sống + dữ liệu tham chiếu thật + probe kết nối); alert chặn
  (BLOCKED-JWT) hiển thị cố định, không phải toast dismiss được (chuẩn an toàn lâm sàng).
- **Trạng thái:** mọi trang đủ loading/empty/error/success; bảng rỗng ghi rõ
  *vì sao* rỗng (endpoint nào chặn, mở khóa bằng gì) thay vì “Chưa có dữ liệu”
  chung chung; nút bị chặn vẫn bấm được để thấy lý do chặn (không nút chết,
  không nút giả thành công).
- **Tự approve (vai senior, §10.2):** thiết kế trên đạt chuẩn duyệt — không trang
  trống, không nút giả, responsive (sidebar thu gọn ở mobile), a11y cơ bản
  (label, `role=alert/status`, tương phản ≥ 4.5:1 theo token, touch target 44px).
