# ROUTE INVENTORY — MRQC (Next.js pilot P1, phạm vi hạn chế)

- **Ngày lập:** 2026-12-11
- **Nguồn đối chiếu:** `~/workspace/openhis-core/Newtouch.MRQC.Web` (web, port .NET 5220 — đang SHED, không chạy),
  `~/workspace/openhis-core/Newtouch.MRQC.API` (API, port 5320 — đang SHED, không chạy),
  `~/workspace/openhis-core/Newtouch.MRQC.Web/appsettings.json` (`AppId: MRQC`,
  `Top_OrganizeId: 6d5752a7-234a-403e-aa1c-df8b45d3469f`).
- **Số liệu đo thật từ repo (khác plan §2):** plan ghi 9 controllers / 28 views.
  Đếm thật: **9 controllers** (4 root + 5 area) ✓, **30 file `.cshtml`**
  (19 `Views/` + 11 `Areas/`) — plan thiếu 2 file (đếm bằng
  `find … -name '*.cshtml' | wc -l`). **45 action** public (xem bảng dưới).
- **Nguyên tắc:** không bịa route. Route nào chưa có dữ liệu thật thì ghi rõ
  trạng thái chặn + điều kiện mở khóa, không mock số liệu, không trang trống.

## 0. Trạng thái dùng chung

| Ký hiệu | Nghĩa | Điều kiện mở khóa |
|---|---|---|
| DONE | Làm được thật, đã verify live qua BFF → BaseAPI .NET | — |
| SHELL | UI shell Next.js đã có (đủ loading/empty/error/success, không nút giả); dữ liệu thật chưa về được | Theo từng dòng dưới |
| BLOCKED-JWT | Dữ liệu cần JWT BaseAPI hoặc token AuthCenter; BFF không tự mint JWT, không đoán credential | User quyết “internal-client credential source” (chờ từ 2026-10-27) + chạy lại AuthCenter 8015/8016 |
| BLOCKED-NO-DATA | Endpoint + xác thực chạy được, nhưng bảng dữ liệu demo đang rỗng nên API trả rỗng/không tìm thấy | Bổ sung dữ liệu demo thật (quyết user, không tự ghi) |
| BLOCKED-NO-API | Dữ liệu nằm ở DB MRQC nội bộ, chỉ .NET Web 5220 (đang shed) hoặc domain service mới đọc được; MRQC.API 5320 không có endpoint nào cho nó | Khởi động lại .NET Web/API (quyết RAM/shed) hoặc thêm endpoint MRQC.API — ngoài phạm vi P1 hạn chế |
| HARD-BAN | Bản .NET gốc cũng không làm được / cấm làm | Không mở |

**Đã verify live 2026-12-11 (P1):** `POST /api/login/CheckPwd` với
`AppId=MRQC` → 200, `code 10000`, `userId b245a633-1976-4dae-9153-58afed9d2b70`,
`account 000000` (khớp đúng Sys_User demo); sai mật khẩu → `code 40004`
“Mật khẩu không đúng, vui lòng nhập lại”. `GetMediUsageList` /
`GetDrugFormulationUsageList` (AllowAnonymous) dùng được. `GetMenuList`,
`GetUserInfo`, `OrgList`, `GetsysDepartList`, `GetSysUserPage` không JWT → 401
“Xác thực token thất bại” (đã verify ở Phase 0, probe lại live qua BFF
`/api/connection-status` ở app này).

**Đã verify live 2026-12-13 (dot-83, #86a):** `POST /api/qc/cay-loai-mau` (BFF gộp
`MedicalbllxRecord` + `MedicalblmbRecord` qua 8016, app-token AuthCenter) → 200,
**6 loại + 14 mẫu** (`bl_bllx zt=1` = 6, `bl_mblb zt=1` = 14, khớp SQL EMR DB);
`/loai-benh-an` 6 dòng, `/mau-benh-an` 14 dòng; không session → 401 cả 3 route.
**DỪNG dot-83:** #86(b) tin nhắn (`Msg_NoticeQueue` demo = 0 dòng → 40004) và
#86(c) điểm QC (`Mr_Qc_Score zt=1` = 0 dòng → `data=[]`) — endpoint chạy được,
0 dữ liệu demo (BLOCKED-NO-DATA), không build trang giả.

**Lưu ý:** MRQC không có controller nào gọi `GetMediUsageList` /
`GetDrugFormulationUsageList`. Hai endpoint này chỉ dùng ở dashboard làm
**dữ liệu tham chiếu thuốc thật** chứng minh BFF → BaseAPI còn sống (theo mẫu
web-sample), ghi rõ nhãn — không phải dữ liệu kiểm soát chất lượng.

## 1. Root controllers — `Newtouch.MRQC.Web/Controllers`

### 1.1 `LoginController` (`[HandlerLogin]`, kế thừa `LoginBaseController`)

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `GET Login/Index` | `/login` | **DONE** | Form đăng nhập → BFF `POST /api/auth/login` → BaseAPI `CheckPwd` (AllowAnonymous). Sai mật khẩu trả đúng thông điệp .NET 40004. Session BFF httpOnly, sliding 30 phút (chỉ danh tính đã verify Id/Account/TopOrganizeId — không bịa vai trò/khoa vì `BuildLoginStatusOpr` cần JWT). |
| 2 | `Login/UALogin?access_token=&returnUrl=` | BFF `GET /api/auth/sso-adopt?next=...` (+ middleware rewrite khi có cookie SSO) | **DONE** (dot-90, theo mẫu dot-84) | Nhận phiên SSO: đọc Redis `OHIS:<token>` (đúng hợp đồng UA + đúng mẫu UALogin .NET MRQC NX16-001 — Redis-trực-tiếp, từ chối `SIDELINED`, refresh TTL 30 phút), mint session BFF từ OperatorModel đầy đủ, giữ deep link. Không qua BaseAPI `GetUserInfo` (trả 40001 cả với token sống — lỗi điều kiện ngược của vendor, đã chứng minh ở dot-84). `.NET MRQC CÓ UALogin thật` (LoginController.cs:51, NX16-001) — ghi chú P1 cũ "MRQC không có UALogin" là sai, đã sửa ở đây. |

### 1.2 `HomeController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 3 | `GET Home/Index` | `/` (shell + dashboard) | **DONE** (shell) + **SHELL** (phần QC) | Shell 3-pane (sidebar — nội dung — panel trạng thái) theo pattern cockpit Epic/Cerner. Dashboard chỉ hiển thị số liệu thật đã verify (cách dùng thuốc, dạng bào chế, trạng thái kết nối live); **không** copy số KPI demo của `Home/Default` (xem HARD-BAN #34). Menu theo vai trò (`GetMenuList`) BLOCKED-JWT nên sidebar dùng menu tĩnh theo route inventory này, ghi rõ. |
| 4 | `GET Home/Default` | `/` (tab mặc định, gộp vào dashboard) | **HARD-BAN** (số liệu demo) | Gốc là trang demo tĩnh: biểu đồ Chart.js + KPI cứng của vendor (268, 12, 8, 6, 2…). Không có dữ liệu máy chủ. Không migrate số demo sang Next.js — dashboard mới chỉ đếm dữ liệu thật. |
| 5 | `GET Home/MessageBox` | `/thong-bao` | **SHELL** | Trang hộp tin nhắn (view tĩnh). Nội dung tin nhắn thật nằm ở `MsgQueue/NoticeQuery` (central API) → BLOCKED-JWT. |
| 6 | `GET Home/UserOrgChoose` | `/chon-co-so` | **DONE (code, chờ verify live)** | Vòng 18 S3: danh sách cơ sở tài khoản được chuyển tới lấy từ backend theo liên kết nhân viên (`POST api/organize/GetMedicalOrganizeListByUserId` bổ sung, mẫu gốc `GetMedicalOrganizeListByUserId`), hiện cơ sở hiện tại + nút chuyển từng cơ sở khác. Lỗi tải danh sách hiện tường minh, không khẳng định chỉ có một cơ sở. |
| 7 | `POST Home/SwithOrg?dstnOrgId=` | `POST /api/auth/switch-org` (từ `/chon-co-so`) | **DONE (code, chờ verify live)** | Vòng 18 S3: BFF gọi BaseAPI `POST api/login/SwithOrg` (bổ sung; `BuildLoginStatusOpr(userId, dstnOrgId)` kiểm staff thuộc cơ sở đích, nạp vai trò/khoa theo cơ sở đích), cập nhật operator vào chính phiên BFF hiện tại (`organizeId = topOrganizeId =` cơ sở đích) nên envelope + dữ liệu mọi route theo cơ sở mới; không mint phiên mới, không đụng cookie/Redis SSO. Chưa liên kết nhân viên tại cơ sở đích (gồm admin) -> 403, phiên giữ cơ sở cũ. Cần deploy BaseAPI mới + dữ liệu đa cơ sở (ZZFAKE) để verify live. |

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
| 13 | `GET ClientsData/GetAsyncClientsDataJson` | (chưa có route — ghi nhận) | **SHELL** | Trả `itemDetails` + enum `ApplyTypeEnum`/`ApplyStatusEnum`. Enum lấy từ code .NET (không phải dữ liệu production) — có thể đưa vào `@his-next/shared-types` ở vòng sau; P1 hạn chế chưa làm, trang `/don-xin` ghi rõ. |

## 2. Area `QualityControlManage`

### 2.1 `MedicalCenterController` — trung tâm kiểm soát chất lượng (cốt lõi MRQC)

View: `Index` (“Trung tâm kiểm soát chất lượng”), `PreView` (“Xem trước hồ sơ”),
`MessageQuery` (“Tra cứu tin nhắn kiểm soát chất lượng”),
`ScoreFrom` (“Chấm điểm kiểm soát chất lượng”),
`QcMessageManage` (“Tin nhắn kiểm soát chất lượng”).

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 14 | `GET MedicalCenter/Index` | `/ho-so` | **SHELL** | Worklist hồ sơ 3-pane (danh sách bệnh nhân — cây văn bản — chi tiết), theo pattern chart-review của Epic/Cerner: danh sách → xem hồ sơ → chấm điểm → thiếu sót → phản hồi. Form lọc (`brbz`, `ksrq`, `jsrq`, `srz`) có thật; submit gọi BFF `/api/qc/patients` và nhận trạng thái chặn thật (không bảng giả). |
| 15 | `GET MedicalCenter/PreView` | `/ho-so/xem-truoc` | **SHELL** | Xem trước hồ sơ. Nội dung hồ sơ lấy qua `GetMedicalCenterBlTree` (central API) → BLOCKED-JWT. Trang ghi rõ cần mở khóa mới xem được. |
| 16 | `GET MedicalCenter/MessageQuery` | `/tin-nhan` | **BLOCKED-NO-DATA** | Tra cứu tin nhắn QC đã gửi (`MessageSendQuery` / `NoticeQuery` central API) — endpoint chạy được (app-token đã có từ dot-60) nhưng `Msg_NoticeQueue` demo = 0 dòng → 40004. **DỪNG dot-83 #86(b)**, cần dữ liệu demo thật. |
| 17 | `GET MedicalCenter/ScoreFrom` | `/ho-so/cham-diem` | **SHELL** | Form chấm điểm QC. Dữ liệu chấm (`Getybbxbldata`) + lưu điểm (`SaveScoreDate`) đi qua domain service DB MRQC nội bộ → BLOCKED-NO-API (web 5220 shed, MRQC.API không có endpoint). Điểm QC central (`GetMrqcScore`) **DỪNG dot-83 #86(c)**: `Mr_Qc_Score zt=1` demo = 0 dòng. Form hiển thị cấu trúc thật (tiêu chí chấm theo `bllx`/`zyh`) nhưng nút lưu trả trạng thái chặn thật, không lưu giả. |
| 18 | `GET MedicalCenter/QcMessageManage` | `/tin-nhan/quan-ly` (gộp vào `/tin-nhan`) | **BLOCKED-NO-DATA** | Quản lý tin nhắn QC (`GetDclMsgJson` — lọc `GroupTag` chứa `ZKNoticeBl`) — cùng nguyên nhân #16: `Msg_NoticeQueue` demo = 0 dòng. **DỪNG dot-83 #86(b)**. Gộp tab vào `/tin-nhan`, không làm trang riêng rỗng. |
| 19 | `MedicalCenter/MoreHandleDCWriterServicePage` | — (không route) | **HARD-BAN** | Trình soạn thảo DCSoft.Writer (ActiveX, Windows/IE-only). Bản .NET cũng trả lỗi tường minh “tạm thời chưa được hỗ trợ trong phiên bản .NET Core”. Không giả vờ có trình soạn thảo. |
| 20 | `GET MedicalCenter/GetPatList?brbz&ksrq&jsrq&srz` | BFF `GET /api/qc/patients` | **BLOCKED-JWT** | Gọi central API `api/MedicalBl/MedicalCenterPatInfo` với token `AuthenManageHelper.GetToken()` (AuthCenter 8015/8016 đang SHED) + `SiteConmonAPIHost`. BFF trả 503 + lý do chặn thật. |
| 21 | `GET MedicalCenter/GetMedicalCenterDiag?zyh` | (qua BFF khi mở khóa) | **BLOCKED-JWT** | Central `api/MedicalBl/MedicalCenterDiaglist`, cần token AuthCenter. |
| 22 | `GET MedicalCenter/GetMedicalCenterBlTree?zyh` | (qua BFF khi mở khóa) | **BLOCKED-JWT** | Central `api/MedicalBl/MedicalCenterBlwsTree`, cần token AuthCenter. |
| 23 | `GET MedicalCenter/GetDoctorsAdviceRecord?zyh&yzlx` | (qua BFF khi mở khóa) | **BLOCKED-JWT** | Central `api/MedicalDoctorsAdvice/GetDoctorAdviceRecore`, cần `UserIdentity` (JWT). |
| 24 | `GET MedicalCenter/GetInspectionExaminationRecore?jzh&ksrq&jsrq&reportType&mzzybz` | (qua BFF khi mở khóa) | **BLOCKED-JWT** | Central `api/MedicalDoctorsAdvice/GetInspectionExaminationRecore`, cần `UserIdentity` (JWT). |
| 25 | `GET MedicalCenter/GetTyzkxm?bllx&keyword` | (qua BFF khi mở khóa) | **BLOCKED-NO-API** | Đọc trực tiếp repo QC nội bộ (`QcItemData`, DB MRQC). Không qua central API, nhưng web 5220 shed + MRQC.API không có endpoint → chưa có đường cho BFF. |
| 26 | `MedicalCenter/SendMsg` (+ `GetMessageSendData`, `MessageSendQuery`, `GetDclMsgJson`) | `/tin-nhan` (form gửi) | **BLOCKED-JWT** | Gửi tin nhắn QC qua central `api/MsgQueue/GetNoticeGroup` / `NewNoticeGroup` / `NewNotice` (cần `UserIdentity` = JWT). Đọc tin đã gửi **DỪNG dot-83 #86(b)** (`Msg_NoticeQueue` demo = 0 dòng). Form gửi hiển thị đủ trường thật (người nhận `zyysgh`, nội dung phản hồi, mức độ, hạn xử lý) nhưng submit trả trạng thái chặn thật. |
| 27 | `GET MedicalCenter/Getybbxbldata?bllx&zyh` | `/ho-so/cham-diem` (dữ liệu chấm) | **BLOCKED-NO-API** | Domain service DB MRQC nội bộ (`_qcblzkDmn`). Xem #17. |
| 28 | `MedicalCenter/SaveScoreDate` | `/ho-so/cham-diem` (nút lưu) | **BLOCKED-NO-API** | Ghi điểm vào DB MRQC (`_qcblzkDmn.SaveScoreDate`). Viết dữ liệu thật chỉ được làm khi có đường API thật — không lưu giả, không ghi trực tiếp DB từ BFF. |

### 2.2 `ApplyController` — đơn xin bệnh án EMR

View: `Index` (“Đơn đăng ký hồ sơ kiểm soát chất lượng”). Grid jqGrid thật có các
cột: Khoa đăng ký, Số giường, Họ tên, Bác sĩ đăng ký, Loại đăng ký, Tên hồ sơ
đăng ký, Thời gian hoàn thành QC, Thời gian đăng ký, Thời gian hoàn thành đăng ký,
Lý do đăng ký, Trạng thái đăng ký, Khoa phê duyệt, Người phê duyệt, Thời gian
phê duyệt, Thời gian nhập viện, Thời gian xuất viện. Lọc trạng thái: Tất cả /
Chưa phê duyệt / Đã phê duyệt.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 29 | `GET Apply/Index` | `/don-xin` | **SHELL** | Danh sách đơn xin + lọc trạng thái + form phê duyệt (đủ cột như grid gốc, bảng rỗng với trạng thái chặn thật, không dòng giả). |
| 30 | `GET Apply/GetBlApplyList?applyStutas&ksrq&jsrq` (+ `Pagination`) | BFF (khi mở khóa) | **BLOCKED-NO-API** | Đọc DB MRQC qua `_mrapplyDmnservice` (web 5220 shed). Không qua BaseAPI/JWT nhưng không có endpoint MRQC.API. |
| 31 | `Apply/ApprovalApply?shbhlist` | `/don-xin` (nút phê duyệt) | **BLOCKED-JWT** | Gọi central `api/MedicalApplyHandle/ModifyApplyApprove` (cần `UserIdentity` = JWT) rồi mới cập nhật trạng thái local. Nút phê duyệt trả trạng thái chặn thật, không đổi trạng thái giả. |

### 2.3 `SysItemController` — bảo trì hạng mục kiểm soát chất lượng

Views: `Index` (“Bảo trì hạng mục kiểm soát chất lượng”), `Form` (“Biểu mẫu”).

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 32 | `GET SysItem/Index` | `/hang-muc` | **SHELL** | Cây loại mẫu bệnh án + danh sách hạng mục QC (theo `BlmbId`, sắp xếp `Px`). Dữ liệu thật chưa về được (xem #34–36). |
| 33 | `GET SysItem/Form` | `/hang-muc/bieu-mau` (gộp vào `/hang-muc`) | **SHELL** | Form thêm/sửa hạng mục QC. Submit trả trạng thái chặn thật (#36). |
| 34 | `GET SysItem/GetQcBllxMbTree?keyword` | (qua BFF khi mở khóa) | **DONE** (dot-83) | Central `api/MedicalBl/MedicalbllxTreeRecord` qua app-token AuthCenter (không cần JWT user). BFF `/api/qc/cay-loai-mau-benh-an` (dot-60, 6 dòng phẳng) + BFF gộp `/api/qc/cay-loai-mau` và trang cây thật `/cay-loai-mau-benh-an` (dot-83: 6 loại → 14 mẫu con, ghép bằng `Bllx`). |
| 35 | `GET SysItem/GetZkxmList?keyword` | `/hang-muc` (danh sách) | **BLOCKED-NO-API** | Repo QC nội bộ (`BlmbId` + `OrganizeId` + `zt=1`, order `Px`). |
| 36 | `GET SysItem/GetItemMXData?Id` | `/hang-muc` (chi tiết) | **BLOCKED-NO-API** | Repo QC nội bộ theo `Id`. |
| 37 | `SysItem/SubmitForm` | `/hang-muc` (nút lưu) | **BLOCKED-NO-API** | Ghi DB MRQC (`_qcblzkdmnservice.SubmitForm`). Không ghi giả. |
| 38 | `SysItem/ZkDetailDel?Id` | `/hang-muc` (nút xóa) | **BLOCKED-NO-API** | Xóa DB MRQC (`DeleteForm`). Không xóa giả. |

### 2.4 #86(a) — Loại / mẫu / cây bệnh án qua WebAPI.Manage 8016 (dot-83, DONE)

Endpoint central `MedicalBl` (app-token AuthCenter, không cần JWT user). Tên route
thật đã đính chính ở probe dot-83 (tên nghiên cứu đợt 8 là tên method C#, probe
trả 404 — phải dùng route thật).

| # | Endpoint central (route thật) | Route Next.js / BFF | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 47 | `POST api/MedicalBl/MedicalbllxRecord` (`Data:""`) | `/loai-benh-an` + BFF `GET /api/qc/loai-benh-an` | **DONE** (dot-83; trang + BFF dot-64, tìm kiếm dot-83) | 6 loại (`bllxRecord`, `bl_bllx zt=1` org demo). Bảng có tìm kiếm client-side theo tên/mã + phân trang 5/trang; bấm 1 dòng → chi tiết (dữ liệu đã tải). Chỉ đọc. |
| 48 | `POST api/MedicalBl/MedicalblmbRecord` (`Data:""`) | `/mau-benh-an` + BFF `GET /api/qc/mau-benh-an` | **DONE** (dot-83; trang + BFF dot-64, lọc/tìm dot-83) | 14 mẫu (`blmbRecord`, `bl_mblb zt=1` org demo). Bảng có lọc theo loại `Bllx` + tìm kiếm theo tên/mã mẫu + phân trang 5/trang; bấm 1 dòng → chi tiết gồm `Mblj` nguyên văn. Chỉ đọc. |
| 49 | `POST api/MedicalBl/MedicalbllxTreeRecord` (`Data:""`) + 2 endpoint trên | `/cay-loai-mau-benh-an` + BFF `GET /api/qc/cay-loai-mau` | **DONE** (dot-83) | Cây thật 6 node loại → mẫu con (ghép bằng `Bllx`: 1→4, 3→4, 2→2, yzd→2, 5→1, 4→1; 0 mẫu lạc). BFF gộp trả `{types, templates}`; cây expandable + tìm mẫu theo tên/mã; bấm loại/mẫu → chi tiết (dữ liệu đã tải). BFF dot-60 `/api/qc/cay-loai-mau-benh-an` (6 dòng phẳng) giữ nguyên. `/cay-benh-an` (cây văn bản theo BN, `zyh=01000`) đã DONE dot-60, không đổi. |

**DỪNG dot-83 (không trang, không BFF):** #86(b) tin nhắn — `NoticeQuery` /
`GetNoticeInfo` 40004, `Msg_NoticeQueue` demo = 0 dòng; #86(c) điểm QC —
`GetMrqcScore` 10000 nhưng `data=[]`, `Mr_Qc_Score zt=1` demo = 0 dòng. Cả hai
đều BLOCKED-NO-DATA (lịch sử dot-83; dot-2003 đã prune `mrqc-score` khỏi catalog
`src/lib/blocked.ts` cùng 5 mục cũ menu/orgs/departments/users/user-info —
catalog chặn chỉ còn `mrqc-full-preview` + `dcsoft`, DRG completed/stopped giữ
nguyên; `/api/connection-status` giữ nguyên contract probe/unlock).

### 2.5 #101 — Thông báo chưa đọc / chờ xử lý qua WebAPI.Manage 8016 (dot-104, DONE — empty thật)

Endpoint central `NoticeJobController` (HisJob, cả 2 action đọc đều
`[AllowAnonymous]` — không cần JWT/app-token, khác `MsgQueue/NoticeQuery`
cần token). Mở rộng #86 (cùng bảng `Msg_NoticeQueue`, khác action đọc);
không trùng tab "Thông báo" tĩnh #57 (`/thong-bao`).

| # | Endpoint central (route thật) | Route Next.js / BFF | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 101a | `POST api/NoticeJob/NoticeImmediatelyWaitProc` (`Data:""`) | `/thong-bao-chua-doc` (tab Chờ xử lý) + BFF `GET /api/qc/thong-bao/cho-xu-ly` | **DONE** (dot-104, empty thật) | Probe-gate 2026-12-13 (không token): 10000 + `Data=null` (0 tin). SQL đối chiếu: `Msg_NoticeQueue` = 0 dòng toàn bảng ở demo Base DB. Vendor trả null khi 0 tin — BFF chuẩn hóa về `[]`. Chỉ đọc. |
| 101b | `POST api/NoticeJob/NoticeUnReadProc` (`Data:""`) | `/thong-bao-chua-doc` (tab Chưa đọc) + BFF `GET /api/qc/thong-bao/chua-doc` | **DONE** (dot-104, empty thật) | Probe-gate 2026-12-13 (không token): 10000 + `Data=[]` (0 tin). Badge sidebar (`src/components/UnreadNoticeBadge.tsx`) đọc CHÍNH route này nên số badge = số tab, hiện `(0)` trung thực khi 0 tin. Chỉ đọc. |

**Không làm (ghi, chờ quyết #1):** `NoticeRead` / `NoticeListRead` (ghi
`NoticeStu=Read`) + `NoticeProcSuccess/Failed` + `NoticeSendSuccess/Failed`
(ghi trạng thái job) — không hàm, không route, không nút. Nav + badge trên
sidebar do parent gắn vào `Shell.tsx` lúc merge (coordinator không chạm
`Shell.tsx`, §10.6); component badge đã có sẵn
(`UnreadNoticeBadge`, fetch `/api/qc/thong-bao/chua-doc`).

## 3. Area `SystemManage`

### 3.1 `CommonController`

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 39 | `GET Common/GetStaffListByDutyCode?dutyCode&keyword` | (dùng nội bộ bởi picker, khi mở khóa) | **BLOCKED-NO-API** | Đọc DB qua `_CommonDmnService` (web 5220 shed). Không có view riêng (JSON phục vụ picker chọn nhân sự, vd. chọn bác sĩ nhận tin nhắn QC). |

### 3.2 `SysUserController`

View: không có view vendor nào — cả 4 action view đều trả
`SysManageNotice.cshtml` (thông báo, không dữ liệu giả). Header .NET
“Thông tin cá nhân” trỏ tới `PersonalInfo`.

| # | Action .NET | Route Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 40 | `GET SysUser/Index` | `/nguoi-dung` | **SHELL** | Trang người dùng hệ thống. Dữ liệu qua `GetSysUserPage` → BLOCKED-JWT; trang hiển thị probe live của endpoint đó. |
| 41 | `GET SysUser/PersonalInfo` | `/nguoi-dung/ca-nhan` (gộp vào `/nguoi-dung`) | **SHELL** | Thông tin cá nhân. Gốc chỉ trả notice (không có form). **Không** port form đổi mật khẩu — `RevisePassword` không có trong MRQC (ghi chú .NET D-NX28-AUDIT-003). |
| 42 | `GET SysUser/Roles` | `/nguoi-dung/[account]` (vai trò đang giữ + Gán vai trò) | **DONE-code (vòng 18 S2, chờ live-check ZZFAKE)** | Đọc vai trò thật qua `GetRoleList`; phần ghi gán/đổi vai trò ở mục 46. |
| 43 | `GET SysUser/Selector` | (picker nội bộ, khi mở khóa) | **BLOCKED-JWT** | Chọn người dùng (cây org + user). Cần `GetOrgUserTreeWithDeptAsync` (BaseAPI, JWT). |
| 44 | `GET SysUser/GetPagintionGridJson?pagination&keyword&organizeId` | BFF `GET /api/connection-status` (probe) | **BLOCKED-JWT** | Gọi BaseAPI `POST api/sysuser/GetSysUserPage` → 401 không JWT. Probe live ở dashboard + `/nguoi-dung`. |
| 45 | `GET SysUser/GetSysUserSelectorTree?...` | (khi mở khóa) | **BLOCKED-JWT** | Như #43. |
| 46 | `POST SysUser/UpdateUserRole` | `/nguoi-dung/[account]` mục Gán vai trò + BFF `GET/POST /api/nguoi-dung/[account]/vai-tro` | **DONE-code (vòng 18 S2, chờ live-check ZZFAKE)** | Gán/đổi vai trò qua SsoAdmin `UpdateUserRole`/`GetRoleList` đã có ở backend; xác nhận hai bước + `confirm:true`, roleId phải thuộc tổ chức phiên, ghi xong đọc lại đối chiếu. |

## 3.3 WebAPI.Manage — DRGGrouper (central API, cổng 8016, dot-86 #90)

Không thuộc controller MRQC Web — endpoint central `DRGGrouperController` gọi
qua app-token AuthCenter (như các endpoint dot-60/dot-64). Engine `chs_drg_11`
chạy thật, chỉ trả MÃ nhóm (`mdc`/`adrg`/`drg`) + `status`/`messages` — không
có tên DRG (377 tên DRG vẫn chặn). Route thật là `DrgGroupByMedRecord` /
`DrgGroupByMedRecordList`; tên method nghiên cứu `GroupRecord`/`GroupRecordList`
trả 404 (đã chứng minh ở dot-83), không dùng.

| # | Endpoint | Route Next.js / BFF | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 90a | `POST api/DRGGrouper/DrgGroupByMedRecord` | BFF `GET /api/qc/nhom-drg?zyh=` + trang `/nhom-drg` | **DONE** | Probe PASS 2026-12-13: hồ sơ thật 01000 → `status` “无法入组”, `mdc` 0000 / `adrg` 00 / `drg` 0000 (chẩn đoán demo 0.001 không phải mã ICD-10 thật — kết quả trung thực của engine, không phải lỗi); ví dụ vendor 22058878 → MDCH/HC1/HC15. Record dựng live từ `MedicalCenterPatInfo` (srz=zyh) + `MedicalCenterDiaglist`. |
| 90b | `POST api/DRGGrouper/DrgGroupByMedRecordList` | BFF `GET /api/qc/nhom-drg?batch=1` + section batch ở `/nhom-drg` | **DONE** | Probe PASS 2026-12-13: 2 dòng (01000 → 0000, 22058878 → HC15), đúng thứ tự. Dòng 22058878 là ví dụ mẫu của vendor trong comment controller — UI ghi rõ, không phải hồ sơ thật. |
| 90c | `POST api/DRGGrouper/DrgGroupByXls` | — (không route) | **DỪNG** | Cần file upload thật — đã DỪNG ở dot-86, không hàm, không route, không trang. |

## 4. MRQC.API — `Newtouch.MRQC.API` (port 5320, đang SHED)

| # | Endpoint | Trạng thái | Ghi chú |
|---|---|---|---|
| A1 | `POST api/Auth/GetToken` (Account + Password md5 → token, verify qua BaseAPI `CheckPwd`) | **BLOCKED** (API shed) | Logic đã port thật trong .NET (không còn stub `GETTOKEN_DISABLED`). Nhưng API 5320 đang dừng nên BFF không gọi qua nó — BFF login gọi `CheckPwd` trực tiếp, cùng đường xác thực. Khi API chạy lại, BFF có thể dùng `GetToken` để lấy token MRQC.API thay vì session BFF-local (quyết P2). |
| A2 | `POST api/Auth/GetTokenbyProxy` (UserId + AppId + OrganizeId, không Password, kiểm tra `xt_accessregistor`) | **BLOCKED** (API shed) + **chưa rõ** | Cần app đã đăng ký trong `xt_accessregistor` — chính là quyết định credential chờ user. Không dùng ở P1. |
| A3 | `POST api/Default/Query` (`[DefaultAuthorize]`, trả toàn bộ `Sys_Config` DB MRQC) | **BLOCKED** (API shed) | Cần token MRQC.API + API chạy lại. Route Next.js `/cai-dat` là SHELL hiển thị trạng thái này. Demo DB có 0 dòng nên `data: []` là đúng khi mở khóa — không phải lỗi. |
| A4 | `GET/POST/PUT/DELETE api/Default[/\{id\}]` (scaffold mẫu) | **HARD-BAN** | Gốc chỉ trả `"value"`/rỗng, không nghiệp vụ; bản port trả `NOT_IMPLEMENTED` tường minh. Không migrate. |

## 5. Tổng kết đếm

| Nhóm | Số lượng | DONE | SHELL | BLOCKED-JWT | BLOCKED-NO-API | BLOCKED-NO-DATA | HARD-BAN |
|---|---:|---:|---:|---:|---:|---:|---:|
| Action Web (controller) | 48 (+1 helper `GetMessageSendData` không phải action; +3 endpoint central #47–#49 dot-83) | 9 (#1, #8, #9, #10, #12, #34, #47, #48, #49) | 14 | 12 | 9 | 2 (#16, #18 — tin nhắn #86b) | 2 (#4, #19) |
| Endpoint DRGGrouper (central 8016, dot-86 #90) | 3 (#90a–#90c) | 2 (#90a, #90b) | 0 | 0 | 0 | 0 | 1 DỪNG (#90c — cần file upload thật) |
| Endpoint MRQC.API | 4 nhóm (A1–A4) | 0 | 1 (`/cai-dat` shell) | 0* | 2 (A1, A3) | 0 | 1 (A4) |
| View `.cshtml` | 30 file (19 root + 11 area) | — | — | — | — | — | — |

\* A2 `GetTokenbyProxy` vừa BLOCKED (API shed) vừa phụ thuộc quyết định credential —
ghi “chưa rõ” trong bảng §4.

**Kết luận phạm vi P1 hạn chế (cập nhật dot-83):** portal làm được thật login + shell điều hướng +
dashboard dữ liệu tham chiếu thật + probe trạng thái kết nối live + **loại/mẫu/cây bệnh án
#86(a) qua WebAPI.Manage 8016 (6 loại, 14 mẫu, cây loại → mẫu con)**. Toàn bộ dữ liệu
nghiệp vụ QC còn lại (danh sách hồ sơ, chấm điểm, tin nhắn, đơn xin, hạng mục, người dùng)
đều chặn ở JWT/AuthCenter hoặc ở API/web .NET đang shed — không có đường nào làm
được thật trong P1 mà không vi phạm blocker (không tự mint JWT, không đoán
credential, không ghi trực tiếp DB từ BFF, không khởi động lại service shed khi
chưa có lệnh). Riêng #86(b) tin nhắn + #86(c) điểm QC: endpoint chạy được nhưng
demo 0 dữ liệu (BLOCKED-NO-DATA) — mở lại khi có dữ liệu demo thật. Mở khóa cần, theo thứ tự: (1) user quyết credential app nội bộ +
chạy lại AuthCenter 8015/8016 → mở BLOCKED-JWT; (2) quyết định chạy lại
MRQC Web 5220 / MRQC.API 5320 (RAM) hoặc thêm endpoint QC vào MRQC.API →
mở BLOCKED-NO-API.

## 6. Thiết kế UI theo §10.1 (nghiên cứu trước khi thiết kế — tự approve)

Nguồn pattern (chỉ học pattern/flow, không copy thiết kế có bản quyền):
Epic “cockpit” + Cerner 3-pane (menu trái — dữ liệu giữa — trao đổi phải) và
nghiên cứu usability EHR PMC 2025 (xem `docs/architecture/research-references.md`).
Áp dụng cho MRQC — module kiểm soát chất lượng hồ sơ bệnh án:

- **Luồng chuẩn:** danh sách hồ sơ chờ QC → xem hồ sơ (cây văn bản) → chấm điểm
  theo hạng mục → ghi thiếu sót → gửi phản hồi cho bác sĩ điều trị → theo dõi
  tin nhắn đã gửi → thống kê (khi có dữ liệu thật).
- **Layout:** sidebar điều hướng theo luồng trên; trang `/ho-so` 3-pane
  (bộ lọc + danh sách | cây văn bản | chi tiết/điểm); alert chặn (BLOCKED-JWT)
  hiển thị cố định, không phải toast dismiss được (chuẩn an toàn lâm sàng).
- **Trạng thái:** mọi trang đủ loading/empty/error/success; bảng rỗng ghi rõ
  *vì sao* rỗng (endpoint nào chặn, mở khóa bằng gì) thay vì “Chưa có dữ liệu”
  chung chung; nút bị chặn vẫn bấm được để thấy lý do chặn (không nút chết,
  không nút giả thành công).
- **Tự approve (vai senior, §10.2):** thiết kế trên đạt chuẩn duyệt — không trang
  trống, không nút giả, responsive (sidebar thu gọn ở mobile), a11y cơ bản
  (label, `role=alert/status`, tương phản ≥ 4.5:1 theo token, touch target 44px).
