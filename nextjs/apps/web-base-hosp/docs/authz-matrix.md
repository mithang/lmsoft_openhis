# Ma trận phân quyền action ghi X-07 — web-base-hosp (dot-2640 review114; cập nhật dot-2764 review139, dot-2771 review140 chốt audit, dot-2794 review143 +Staff_FileUpLoad)

Base: V2.2 `7b04e00f7`, mở rộng dot-2794. Phạm vi: đúng **101 action ghi** trong
`BASE_WRITE_ACTIONS` (`src/lib/base-actions.ts`, POST `/api/base`).
Ngoài phạm vi 101: 170 action đọc, route POST riêng
(`/api/doi-mat-khau` tự đổi mật khẩu, `/api/thong-bao` +
`/api/hosp/notice` gửi thông báo — đều bắt session 401 + org
phiên), `User_SubmitRevisePassword` A346 (dot-2764 mở riêng
trong `base-bff.ts` qua gate admin bộ ba, không vào allowlist
generic) và action bị chặn tường minh
(`SysMedicineAuthorityRelation_SubmitForm` BLOCKED_DEAD_AT_ORIGIN).
Khóa bằng `tests/unit/dot2640-basehosp-review114-x07-authz-audit.test.ts`
(registry `WRITE_ACTION_AUTHZ_CLASS` trong `src/lib/authority.ts`
phải khớp đúng 101 khóa allowlist — action ghi mới chưa phân loại
phân quyền sẽ đỏ test).

Quy trình 6 bước: Planning (kiểm kê 100 action + gốc MVC/API +
BFF gate hiện có) → Review (senior tự approve định nghĩa lớp dưới
đây, nghiên cứu app tương tự) → Development (registry + ma trận +
lock test; không sửa `base-bff.ts`, không bịa gate mới) → Testing
(targeted vitest + eslint; tsc khi RAM đủ) → Review (đối chiếu
từng dòng với controller gốc) → Publishing (commit local, chờ
parent merge + live web-check; **không tự promote X-07**, vẫn
PARTIAL chờ quyết định tiêu chí nhóm 4).

## Nghiên cứu app tương tự + quyết định senior tự approve

OpenMRS/Bahmni (HIS mã nguồn mở): privilege là quyền đặt tên
(`Manage Roles`, `Manage Global Properties`…), role gom
privilege, backend kiểm privilege server-side ở service/REST bất
kể frontend có ẩn nút hay không; superuser bypass mọi kiểm tra
nên test bằng admin không chứng minh được wiring
(https://o3-docs.openmrs.org/en-US/docs/backend/privileges-and-roles/).
Bài học áp dụng: (1) mỗi endpoint ghi phải có khai báo quyền
tường minh — registry 100/100 ở đây; (2) ẩn nút UI không phải
bảo mật — gate phải ở BFF như 5 action ModuleButton + tạo user;
(3) không suy ra ma trận role/privilege khi hệ gốc không có dữ
liệu đó — phần login-only ghi residual chờ user quyết, không tự
gán admin/role cho 92 action rồi khóa oan nghiệp vụ thật (vd
nhân viên danh mục, điều dưỡng tạo hội chẩn).

## Bằng chứng gốc Web MVC / API

- `FrameworkAuthorizationFilter` (Lib.Framework, đăng ký toàn cục
  trong HOSP.Web `Program.cs`): chỉ kiểm đăng nhập/session
  (SIDELINED/timeout), không kiểm role/action.
- `[HandlerAuthorize]` (bypass root/administrator/hosp
  administrator, còn lại kiểm role×module×url qua callback
  `Register()` — callback không được đăng ký ở đâu, cookie
  moduleId thiếu thì fail-open `return true`): **không active ở
  bất kỳ action nào** của HOSP.Web; bị comment ở đúng 6 chỗ —
  `Module_DeleteForm`, `Organize_DeleteForm`, `Role_DeleteForm`,
  `User_DisabledAccount`, `User_EnabledAccount` (5 action trong
  allowlist) và `User_SubmitRevisePassword` (ngoài allowlist,
  đã BLOCKED ở BFF — A346, không tự quyết ở dot này).
- Gate view tường minh duy nhất chạm action ghi:
  `Views/ModuleButton/Index.cshtml` chỉ hiện Tạo mới/Sửa/Xóa/Ủy
  quyền cơ sở khi `IsRoot` (5 action ModuleButton — BFF đã gate
  root dot-2405); `Views/User/Index.cshtml` gỡ `#btnAdd` khi
  không `IsRoot && !IsAdministrator` (tạo user — BFF đã gate
  admin bộ ba dot-2553, sửa vẫn mở như nút Sửa gốc).
- `authorize="yes"` trên 62 nút ở 36 view gốc là cơ chế chết:
  `ClientsDataController` comment `authorizeButton`, JS client
  không xử lý thuộc tính này — nút hiện cho mọi user đã login,
  không phải bằng chứng gate theo role.
- Logic org-scope trong controller không phải gate quyền:
  `Module_SubmitForm` ép `OrganizeId` theo phiên khi không
  root/admin và chặn sửa khác org; `RoleApp.GetPagintionList`
  chỉ nới phạm vi đọc role `*` cho root/admin ở top org.
- HOSP.API `BaseController [DefaultAuthorize]`: bắt identity/
  token dịch vụ hợp lệ, không kiểm role của người dùng cuối —
  phân quyền người dùng phải ở BFF (session + authority enrich
  khớp userId, lỗi enrich 502 fail-closed).

## Tổng hợp lớp phân quyền (101/101 đã phân loại)

| Lớp | Số | Ý nghĩa / gate BFF hiện có |
| --- | ---: | --- |
| `root-only` | 5 | ModuleButton ghi; BFF 403 khi không IsRoot |
| `admin-create-branch` | 1 | `User_SubmitForm` tạo mới chỉ admin; sửa như gốc |
| `self` | 1 | `User_SubmitPersonalPassword` chỉ chính mình |
| `export-login` | 1 | `Staff_OutpatientExport` xuất file, không ghi DB |
| `admin-only-sensitive-identity` | 20 | Tổ chức/vai trò/menu/ứng dụng/cấu hình/cấp quyền — dot-2764 gate admin bộ ba + audit (decisions mục 3) |
| `login-only-org-structure` | 13 | Khoa/nhân viên/chức vụ/khu-phòng-giường — gốc không gate |
| `login-only-master-data` | 60 | Danh mục/giá/thuốc/hội chẩn/báo cáo/vật tư — gốc không gate |
| **Tổng** | **101** | Gate: 5 root + 1 nhánh admin-create + 20 admin nhạy cảm (dot-2764); 73 login-only còn lại là residual giai đoạn 2 |

Kết luận audit: **không còn action nào gốc gate root/admin tường
minh mà BFF chưa gate** — hai gate hiện có phủ đúng toàn bộ bằng
chứng gốc однознач, nên dot này không thêm gate code mới (thêm
gate cho 92 action còn lại là tự quyết tiêu chí nhóm 4). Defect
phòng thủ đã sửa: trước dot này phân loại phân quyền chỉ nằm
trong comment residual của `authority.ts`, action ghi mới thêm
vào allowlist sẽ lặng lẽ thành login-only; nay registry +
lock test bắt khai báo tường minh từng action.

## Residual sau dot-2764 (không tự promote X-07/A346)

1. 73 login-only còn lại (13 org-structure + 60 master-data):
   giữ login-only + org-scope vòng này theo decisions mục 3;
   production map role×module theo Sys_ModuleButton khi bệnh
   viện có ma trận role thật (giai đoạn 2), chờ user/bệnh viện
   cấp ma trận — không bịa.
2. A346 residual: (a) backend HOSP.API không kiểm admin của
   caller (chỉ token dịch vụ) — gate BFF là biên duy nhất,
   production bổ sung kiểm phía API khi identity ký kèm được;
   (b) buộc đổi mật khẩu lần đăng nhập kế đã nối dot-2865
   (cột Sys_UserLogOn.MustChangePassword + domain đặt/xóa cờ +
   login/operator mang cờ + BFF phiên hạn chế 403 trừ tự đổi +
   UI /doi-mat-khau; ack mustChangeEnforced=false tới khi parent
   chạy DDL/deploy, live ZZ đảo ngược chờ web-checker);
   dot-2878 chặn thêm 31 route BFF dữ liệu ngoài /api/base
   (41 route = 31 guard + 10 exempt, audit test phân loại toàn
   bộ) và dot-2881 audit lại 41 route/69 page + khóa DDL GO
   batch + script ZZ dynamic SQL + nút đăng xuất ở
   /doi-mat-khau — residual còn lại là live ép đổi ZZ chờ
   web-checker, không còn route/trang hở theo kiểm kê tĩnh;
   (c) UI RevisePassword đã nối dot-2854 (mật khẩu tạm sinh
   ngẫu nhiên hiển thị 1 lần);
   (d) mật khẩu tạm admin nhập/sinh ngoài hệ thống, BFF không
   lưu plaintext/log.
3. Audit residual: audit authz hiện là dòng JSON stdout của
   BFF (chưa có bảng/API audit backend) — production phải thu
   thập vào lưu trữ audit tập trung chống sửa, hạn lưu theo hồ
   sơ; không trình bày stdout là audit DB.
4. Live-check fake không-admin thật (403 cả 20 + A346) + admin
   qua gate invalid payload chưa chạy ở slice này (cấm
   login/DB ghi thật) — parent/web-checker sau merge, 0 POST
   ghi ngoài ý muốn. IsRoot hiện không tài khoản nào mang cờ
   (7-fix bỏ root đặc biệt; IsAdministrator=account admin,
   IsHospAdministrator=role) — gate bộ ba giữ cả ba cờ.
5. dot-2771 (review140) chốt 3 lỗ audit của gate dot-2764
   (gate chặn đúng nhưng vết thiếu/sai): GET/biến thể
   hoa-thường/đệm trắng của 20 action nay 403
   FORBIDDEN_ADMIN_ONLY + audit `denied_method_or_case_403`
   tên chuẩn như A346; probe chưa login/thiếu cơ sở vào
   20 action + A346 audit `denied_401`/`denied_no_organize_403`
   kèm IP; audit admin qua gate ghi 1 dòng theo kết quả cuối
   (`allowed_success`/`validation_400`/`upstream_502`) thay
   `allowed` trước validator. Kiểm bypass route khác:
   chỉ `/api/base` dispatch tới 20 action (route POST còn lại
   là tự đổi mật khẩu/thông báo/login), client UI đều qua
   `/api/base`. Gate root-only ModuleButton + tạo user chưa
   audit (ngoài phạm vi decisions mục 3) — residual giai
   đoạn 2 cùng map role×module.

## Ma trận 101 action

| # | Action ghi | Controller gốc (HOSP.Web) | Bằng chứng gốc | Lớp | Gate BFF |
| ---: | --- | --- | --- | --- | --- |
| 1 | `Organize_DeleteForm` | Controllers/Sys/OrganizeController.cs | [HandlerAuthorize] bị comment ở gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 2 | `Organize_SubmitForm` | Areas/Sys/Controllers/OrganizeController.cs<br>Controllers/Sys/OrganizeController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 3 | `Department_SubmitForm` | Controllers/Sys/DepartmentController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 4 | `Department_UpdateDeptWard` | Controllers/Sys/DepartmentController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 5 | `Department_UpdateYbUpload` | Controllers/Sys/DepartmentController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 6 | `Staff_SubmitForm` | Controllers/Sys/StaffController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 7 | `Staff_UpdateStaffConsult` | Controllers/Sys/StaffController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 8 | `Staff_UpdateStaffDuty` | Controllers/Sys/StaffController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 9 | `Staff_UpdateStaffWard` | Controllers/Sys/StaffController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 10 | `Staff_OutpatientExport` | Controllers/Sys/StaffController.cs | Không gate tường minh ở controller/view gốc | `export-login` | Login + org phiên (xuất file, không ghi DB) |
| 11 | `Duty_SubmitForm` | Areas/Sys/Controllers/DutyController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 12 | `Role_DeleteForm` | Controllers/Sys/RoleController.cs | [HandlerAuthorize] bị comment ở gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 13 | `Role_SubmitForm` | Controllers/Sys/RoleController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 14 | `Role_SubmitRoleUser` | Controllers/Sys/RoleController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 15 | `User_DisabledAccount` | Controllers/Sys/UserController.cs | [HandlerAuthorize] bị comment ở gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 16 | `User_EnabledAccount` | Controllers/Sys/UserController.cs | [HandlerAuthorize] bị comment ở gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 17 | `User_SubmitForm` | Controllers/Sys/UserController.cs | View gốc gỡ #btnAdd khi không root/administrator | `admin-create-branch` | BFF 403 FORBIDDEN_ADMIN_ONLY khi tạo mới không admin; sửa có khóa không gate như gốc |
| 18 | `User_SubmitPersonalPassword` | Controllers/Sys/UserController.cs | Không gate tường minh ở controller/view gốc | `self` | Chỉ chính mình (UserIdentity.UserId gốc; BFF validator {newpwd}) |
| 19 | `User_UpdateUserRole` | Controllers/Sys/UserController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 20 | `User_SubmitUserStaff` | Controllers/Sys/UserController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 21 | `User_SubmitUserYfbm` | Controllers/Sys/UserController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 22 | `Module_DeleteForm` | Controllers/Sys/ModuleController.cs | [HandlerAuthorize] bị comment ở gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 23 | `Module_SubmitForm` | Controllers/Sys/ModuleController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 24 | `ModuleButton_AuthAllOrganize` | Controllers/Sys/ModuleButtonController.cs | View gốc chỉ hiện nút khi IsRoot | `root-only` | BFF 403 FORBIDDEN_ROOT_ONLY khi không IsRoot (enrich lỗi 502) |
| 25 | `ModuleButton_AuthCancelAllOrganize` | Controllers/Sys/ModuleButtonController.cs | View gốc chỉ hiện nút khi IsRoot | `root-only` | BFF 403 FORBIDDEN_ROOT_ONLY khi không IsRoot (enrich lỗi 502) |
| 26 | `ModuleButton_DeleteForm` | Controllers/Sys/ModuleButtonController.cs | View gốc chỉ hiện nút khi IsRoot | `root-only` | BFF 403 FORBIDDEN_ROOT_ONLY khi không IsRoot (enrich lỗi 502) |
| 27 | `ModuleButton_SubmitForm` | Controllers/Sys/ModuleButtonController.cs | View gốc chỉ hiện nút khi IsRoot | `root-only` | BFF 403 FORBIDDEN_ROOT_ONLY khi không IsRoot (enrich lỗi 502) |
| 28 | `ModuleButton_UpdateAuthOrganizeList` | Controllers/Sys/ModuleButtonController.cs | View gốc chỉ hiện nút khi IsRoot | `root-only` | BFF 403 FORBIDDEN_ROOT_ONLY khi không IsRoot (enrich lỗi 502) |
| 29 | `Application_AuthAllOrganize` | Areas/Sys/Controllers/ApplicationController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 30 | `Application_AuthCancelAllOrganize` | Areas/Sys/Controllers/ApplicationController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 31 | `Application_SubmitForm` | Areas/Sys/Controllers/ApplicationController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 32 | `Application_UpdateAuthOrganizeList` | Areas/Sys/Controllers/ApplicationController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 33 | `Project_InsertProjectMx` | Controllers/Sys/ProjectController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 34 | `Project_UpdateProjectMx` | Controllers/Sys/ProjectController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 35 | `Project_DeleteMl` | Controllers/Sys/ProjectController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 36 | `Project_InsertMl` | Controllers/Sys/ProjectController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 37 | `Project_UpdateMl` | Controllers/Sys/ProjectController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 38 | `ItemsData_SubmitForm` | Areas/Sys/Controllers/ItemsDataController.cs<br>Controllers/Sys/ItemsDataController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 39 | `ItemsType_SubmitForm` | Areas/Sys/Controllers/ItemsTypeController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 40 | `SysGlobalConfig_SubmitForm` | Areas/Sys/Controllers/SysGlobalConfigController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 41 | `Registor_SubmitForm` | Areas/AccessManage/Controllers/RegistorController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 42 | `ReportManagement_ReportDel` | Controllers/ReportManagementController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 43 | `ReportManagement_ReportDelMain` | Controllers/ReportManagementController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 44 | `ReportManagement_ReportStopOrON` | Controllers/ReportManagementController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 45 | `ReportManagement_SubmitForm` | Controllers/ReportManagementController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 46 | `ReportManagement_SubmitFormMain` | Controllers/ReportManagementController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 47 | `CommonLibrary_Sync` | Controllers/Sys/CommonLibraryController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 48 | `Consult_CreateExpertConsult` | Controllers/Sys/ConsultController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 49 | `Consult_CreateNormalConsult` | Controllers/Sys/ConsultController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 50 | `SysNation_SubmitForm` | Areas/Sys/Controllers/SysNationController.cs<br>Controllers/Sys/SysNationController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 51 | `SysNationality_SubmitForm` | Areas/Sys/Controllers/SysNationalityController.cs<br>Controllers/Sys/SysNationalityController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 52 | `SysDiagnosis_SubmitForm` | Areas/Settlement/Controllers/SysDiagnosisController.cs<br>Controllers/Settlement/SysDiagnosisController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 53 | `SysDiagnosis_SurSubmitForm` | Controllers/Settlement/SysDiagnosisController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 54 | `SysTCMSyndrome_SubmitForm` | Areas/Settlement/Controllers/SysTCMSyndromeController.cs<br>Controllers/Settlement/SysTCMSyndromeController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 55 | `SysMedicineUsage_DeleteForm` | Areas/PharmacyDrugStorage/Controllers/SysMedicineUsageController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 56 | `SysMedicineUsage_SubmitForm` | Areas/PharmacyDrugStorage/Controllers/SysMedicineUsageController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 57 | `SysMedicineFormulation_SubmitForm` | Areas/PharmacyDrugStorage/Controllers/SysMedicineFormulationController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 58 | `SysMedicineFormulation_SubmitUsage` | Areas/PharmacyDrugStorage/Controllers/SysMedicineFormulationController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 59 | `SysMedicineUnit_SubmitForm` | Areas/PharmacyDrugStorage/Controllers/SysMedicineUnitController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 60 | `SysMedicineClassification_SubmitForm` | Areas/PharmacyDrugStorage/Controllers/SysMedicineClassificationController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 61 | `SysMedicineStorageIOMode_DeleteForm` | Areas/PharmacyDrugStorage/Controllers/SysMedicineStorageIOModeController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 62 | `SysMedicineStorageIOMode_SubmitForm` | Areas/PharmacyDrugStorage/Controllers/SysMedicineStorageIOModeController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 63 | `SysMedicine_SubmitEmpowermentPharmacyDepartment` | Controllers/PharmacyDrugStorage/SysMedicineController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 64 | `SysMedicine_SubmitKssForm` | Controllers/PharmacyDrugStorage/SysMedicineController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 65 | `SysMedicine_SubmitForm` | Controllers/PharmacyDrugStorage/SysMedicineController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 66 | `MedicineSupplier_SubmitForm` | Controllers/PharmacyDrugStorage/MedicineSupplierController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 67 | `PharmacyDepartment_OpenMedicineSubmitForm` | Controllers/PharmacyDrugStorage/PharmacyDepartmentController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 68 | `PharmacyDepartment_SubmitForm` | Controllers/PharmacyDrugStorage/PharmacyDepartmentController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 69 | `PharmacyWindow_SubmitForm` | Controllers/PharmacyDrugStorage/PharmacyWindowController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 70 | `AntibioticType_DeleteData` | Controllers/PharmacyDrugStorage/AntibioticTypeController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 71 | `AntibioticType_SubmitForm_AntibioticType` | Controllers/PharmacyDrugStorage/AntibioticTypeController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 72 | `ChargeCategory_SubmitForm` | Controllers/Settlement/ChargeCategoryController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 73 | `ChargeCategory_UpdateZt` | Controllers/Settlement/ChargeCategoryController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 74 | `SysChargeClassification_SubmitForm` | Controllers/Settlement/SysChargeClassificationController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 75 | `SysChargeItem_SubmitForm` | Controllers/Settlement/SysChargeItemController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 76 | `SysChargeItem_UpdateZt` | Controllers/Settlement/SysChargeItemController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 77 | `SysChargeItem_SaveYbblValue` | Controllers/Settlement/SysChargeItemController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 78 | `SysChargeCategoryTypeRelation_SubmitForm` | Controllers/Settlement/SysChargeCategoryTypeRelationController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 79 | `SysMedicalOrderFrequency_DeleteForm` | Controllers/Settlement/SysMedicalOrderFrequencyController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 80 | `SysMedicalOrderFrequency_SubmitForm` | Controllers/Settlement/SysMedicalOrderFrequencyController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 81 | `SysAgriInsuranceChargeCategory_SubmitForm` | Controllers/Settlement/SysAgriInsuranceChargeCategoryController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 82 | `SysMedicalRecordChargeCategory_SubmitForm` | Controllers/Settlement/SysMedicalRecordChargeCategoryController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 83 | `SysMedicineAuthority_SubmitForm` | Controllers/Settlement/SysMedicineAuthorityController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 84 | `SysMedicineAuthorityRelation_UpdateAuthority` | Controllers/Settlement/SysMedicineAuthorityRelationController.cs | Không gate tường minh ở controller/view gốc | `admin-only-sensitive-identity` | BFF 403 FORBIDDEN_ADMIN_ONLY khi không admin bộ ba + audit mọi lần gọi (dot-2764) |
| 85 | `Ward_SubmitForm` | Controllers/Settlement/WardController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 86 | `SysWardRoom_SubmitForm` | Controllers/Settlement/SysWardRoomController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 87 | `SysWardBed_DeleteForm` | Controllers/Settlement/SysWardBedController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 88 | `SysWardBed_SubmitForm` | Controllers/Settlement/SysWardBedController.cs | Không gate tường minh ở controller/view gốc | `login-only-org-structure` | Login-only như gốc — residual chờ user quyết gate |
| 89 | `RehabChargeClassification_DeleteForm` | Controllers/Rehabilitation/RehabChargeClassificationController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 90 | `RehabChargeClassification_SubmitForm` | Controllers/Rehabilitation/RehabChargeClassificationController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 91 | `RehabChargeItem_DeleteForm` | Controllers/Rehabilitation/RehabChargeItemController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 92 | `RehabChargeItem_SubmitForm` | Controllers/Rehabilitation/RehabChargeItemController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 93 | `RehabChargeItemComparison_DeleteForm` | Controllers/Rehabilitation/RehabChargeItemComparisonController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 94 | `RehabChargeItemComparison_SubmitForm` | Controllers/Rehabilitation/RehabChargeItemComparisonController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 95 | `ProductType_DeleteForm` | Areas/ProductManage/Controllers/ProductTypeController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 96 | `ProductType_SubmitForm` | Areas/ProductManage/Controllers/ProductTypeController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 97 | `ProductUnit_DeleteForm` | Areas/ProductManage/Controllers/ProductUnitController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 98 | `ProductUnit_SubmitForm` | Areas/ProductManage/Controllers/ProductUnitController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 99 | `ProductCrkfs_DeleteForm` | Areas/ProductManage/Controllers/ProductCrkfsController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 100 | `ProductCrkfs_SubmitForm` | Areas/ProductManage/Controllers/ProductCrkfsController.cs | Không gate tường minh ở controller/view gốc | `login-only-master-data` | Login-only như gốc — residual chờ user quyết gate |
| 101 | `Staff_FileUpLoad` | Controllers/Sys/StaffController.cs | Không gate tường minh ở controller/view gốc ([HandlerAjaxOnly]+antiforgery); dot-2794 mở base64 có trần + validator strict BFF/backend + scope cơ sở con | `login-only-org-structure` | Login-only như gốc + org-scope — residual chờ user quyết gate |
