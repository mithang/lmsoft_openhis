# Kiểm kê web-mrqc — vòng review 1/100

- **Nền mã nguồn:** `e0b119410` (nhánh `dot-mrqc-r1-s6`, lát S6 tài liệu/kiểm kê).
- **Phạm vi lát này:** chỉ tài liệu trong `nextjs/apps/web-mrqc/docs/**` và một
  guard test mới. Không sửa mã sản phẩm, không merge, không push.
- **Cách kiểm kê:** đếm trực tiếp trên cây mã nguồn tại nền trên — tệp `.cs`,
  `.cshtml` của `Newtouch.MRQC.Web`, action public của từng controller
  (kể cả action ghi đè `Index`/`Form` kế thừa từ lớp cơ sở), rồi đối chiếu
  từng action với trang/API Next.js hiện có trong `src/app`.
- **Phân biệt bắt buộc:** số **mục** trong ma trận (48 mục) khác số **vòng
  review** (đây là vòng 1/100). PASS ở đây là **PASS mức mã nguồn** (có
  trang/API Next.js nối tới nguồn dữ liệu thật tương ứng trong mã), chưa phải
  PASS live của vòng này — kiểm tra live thuộc lát web-checker riêng và phải
  báo riêng. Không suy diễn PASS live từ tài liệu này.

## Quy trình sáu bước của vòng 1

1. **Planning (lập kế hoạch):** kiểm kê toàn bộ controller/action/view gốc,
   lập ma trận trung thực, không đếm hình thức.
2. **Review (rà soát kế hoạch):** đối chiếu bản kiểm kê cũ
   `ROUTE-INVENTORY.md` (lập 2026-12-11, đã lỗi thời: nhiều mục ghi
   BLOCKED-JWT/BLOCKED-NO-API nay đã có đường dữ liệu thật) và không sao chép
   trạng thái cũ.
3. **Development (thực hiện):** viết ma trận dưới đây + guard test khóa số
   liệu kiểm kê.
4. **Testing (kiểm thử):** chạy guard test mới bằng vitest.
5. **Review (rà soát lại):** tự kiểm tra tổng số mục khớp bốn nhóm trạng
   thái, mọi action gốc đều có đúng một dòng, tiếng Việt có dấu.
6. **Publishing (công bố):** một commit trên nhánh lát; parent kiểm tra rồi
   mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review thật, ma trận đạt
   100% và parent xác minh — chưa tới điều kiện đó.

## Số liệu gốc đếm thật

| Hạng mục | Số lượng | Chi tiết |
|---|---:|---|
| Tệp `.cs` trong `Newtouch.MRQC.Web` | 15 | 9 controller + 3 helper + 2 model + `Program.cs` |
| Controller | 9 | 4 ở gốc (`ClientsData`, `Error`, `Home`, `Login`) + 5 theo area (`Apply`, `MedicalCenter`, `SysItem`, `Common`, `SysUser`) |
| Tệp `.cshtml` | 30 | 15 view trang + 15 view một phần/bố cục/cấu hình view |
| Action public (mục của ma trận) | 48 | Không tính `OprBeforeSave` (hàm móc vòng đời, không phải action) |

### 30 view gốc, phân loại

- **15 view trang:** `Apply/Index`, `MedicalCenter/Index`,
  `MedicalCenter/MessageQuery`, `MedicalCenter/PreView`,
  `MedicalCenter/QcMessageManage`, `MedicalCenter/ScoreFrom`,
  `SysItem/Form`, `SysItem/Index`, `SystemManage/Views/Shared/SysManageNotice`
  (trang thông báo dùng chung cho bốn action `SysUser` vì gốc không có view
  riêng), `Home/Default`, `Home/Index`, `Home/MessageBox`,
  `Home/UserOrgChoose`, `Login/Index`, `Shared/Error`.
- **15 view một phần/bố cục/cấu hình:** `Home/_IndexContentWrapper`,
  `Home/_IndexHeadBehind`, `Home/_IndexHeaderNav`, `Home/_IndexNavCol`,
  `Shared/_BottomButtonsView`, `Shared/_BrowseAdaptiveSupport`,
  `Shared/_Form`, `Shared/_FrontReference`, `Shared/_Index`,
  `Shared/_LayoutIndex`, `Shared/_OrganizeIdDDLToolbarSearchView`,
  `Areas/_ViewImports`, `Areas/SystemManage/_ViewStart`, `Views/_ViewImports`,
  `Views/_ViewStart`. Nhóm này là hạ tầng giao diện .NET, không phải mục
  chức năng riêng; phía Next.js tương ứng là `Shell`/layout/component dùng
  chung, không đếm vào mẫu số 48.

### Sáu tệp `.cs` không phải controller

`Helpers/DateTimeModelBinder.cs`, `Helpers/DecimalModelBinder.cs`,
`Helpers/DecimalParseHelper.cs` (ràng buộc dữ liệu ngày/số thập phân phía
.NET), `Models/BottomButtonViewModel.cs`, `Models/SysOrganizeV.cs`,
`Program.cs`. Không phải mục chức năng; ghi nhận để đủ 15 tệp.

## Định nghĩa trạng thái

| Trạng thái | Nghĩa |
|---|---|
| PASS | Có trang/API Next.js tương đương, nối nguồn dữ liệu thật trong mã (PASS mức mã nguồn, chưa phải PASS live vòng 1) |
| PARTIAL | Có tương đương một phần; phần thiếu ghi rõ ở cột ghi chú |
| MISSING | Chưa có tương đương phía Next.js |
| BLOCKED | Bản gốc cũng không chạy được/không có đường dữ liệu; ghi rõ điều kiện mở khóa |

## Ma trận 48 mục

### ApplyController — đơn xin bệnh án (3 mục)

| # | Action gốc | Tương đương Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 1 | `Apply/Index` | `/don-xin` | PASS | Trang danh sách đơn xin bệnh án |
| 2 | `Apply/GetBlApplyList` | `GET /api/qc/don-xin` | PASS | Lọc trạng thái/khoảng ngày như gốc |
| 3 | `Apply/ApprovalApply` | `POST /api/qc/don-xin/phe-duyet` | PASS | Phê duyệt rồi cập nhật trạng thái, đúng luồng gốc; là thao tác ghi, vòng live phải kiểm tra ghi có kiểm soát, không ghi bừa |

### MedicalCenterController — trung tâm kiểm soát chất lượng (17 mục)

| # | Action gốc | Tương đương Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 4 | `MedicalCenter/Index` | `/ho-so` | PASS | Trang trung tâm kiểm soát chất lượng |
| 5 | `MedicalCenter/PreView` | `/ho-so/xem-truoc` | PARTIAL | Xem được cây văn bản bệnh án thật; **toàn văn hồ sơ chưa có đường đọc** (BLOCKED-NO-API trong `src/lib/blocked.ts`, mục `mrqc-full-preview`) |
| 6 | `MedicalCenter/MessageQuery` | `/tin-nhan`, `/thong-bao` | PASS | Tra cứu tin đã gửi |
| 7 | `MedicalCenter/ScoreFrom` | `/ho-so/cham-diem` | PASS | Biểu mẫu chấm điểm (tên gốc `ScoreFrom` giữ nguyên văn) |
| 8 | `MedicalCenter/QcMessageManage` | `/tin-nhan`, `/thong-bao-chua-doc` | PASS | Tin chờ xử lý/chưa đọc |
| 9 | `MedicalCenter/MoreHandleDCWriterServicePage` | — | BLOCKED | Trình soạn thảo DCSoft.Writer chỉ chạy Windows/Internet Explorer cũ; bản gốc cũng trả lỗi tường minh. Không mở được, không giả vờ có trình soạn thảo |
| 10 | `MedicalCenter/GetPatList` | `GET /api/qc/patients`, `GET /api/qc/benh-nhan-trung-tam` | PASS | Danh sách hồ sơ/bệnh nhân trung tâm |
| 11 | `MedicalCenter/GetMedicalCenterDiag` | `GET /api/qc/chan-doan` | PASS | Chẩn đoán theo số nhập viện |
| 12 | `MedicalCenter/GetMedicalCenterBlTree` | `GET /api/qc/cay-benh-an` | PASS | Cây văn bản bệnh án |
| 13 | `MedicalCenter/GetDoctorsAdviceRecord` | `GET /api/qc/y-lenh` | PASS | Y lệnh theo số nhập viện/loại y lệnh |
| 14 | `MedicalCenter/GetInspectionExaminationRecore` | `GET /api/qc/can-lam-sang` | PASS | Cận lâm sàng xét nghiệm/kiểm tra (tên gốc `Recore` giữ nguyên văn) |
| 15 | `MedicalCenter/GetTyzkxm` | `GET /api/qc/cham-diem` (phần hạng mục) | PASS | Hạng mục kiểm soát theo loại bệnh án |
| 16 | `MedicalCenter/SendMsg` | `POST /api/qc/tin-nhan/gui` | PASS | Gửi tin kiểm soát chất lượng; thao tác ghi, kiểm tra live phải có kiểm soát |
| 17 | `MedicalCenter/MessageSendQuery` | `GET /api/qc/thong-bao/da-gui` | PASS | Tin đã gửi theo trạng thái/khoảng ngày |
| 18 | `MedicalCenter/GetDclMsgJson` | `GET /api/qc/thong-bao/cho-xu-ly`, `GET /api/qc/thong-bao/chua-doc` | PASS | Tin chờ xử lý/chưa đọc |
| 19 | `MedicalCenter/Getybbxbldata` | `GET /api/qc/cham-diem` (phần dữ liệu chấm) | PASS | Dữ liệu chấm điểm theo loại bệnh án/số nhập viện |
| 20 | `MedicalCenter/SaveScoreDate` | `POST /api/qc/cham-diem` | PASS | Lưu điểm; thao tác ghi, kiểm tra live phải có kiểm soát |

### SysItemController — bảo trì hạng mục kiểm soát chất lượng (7 mục)

| # | Action gốc | Tương đương Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 21 | `SysItem/Index` | `/hang-muc` | PASS | Trang bảo trì hạng mục |
| 22 | `SysItem/Form` | Biểu mẫu trong `/hang-muc` | PASS | Biểu mẫu thêm/sửa hạng mục nằm trong cùng trang, không tách trang riêng như gốc |
| 23 | `SysItem/GetQcBllxMbTree` | `GET /api/qc/cay-loai-mau-benh-an`, `GET /api/qc/cay-loai-mau` | PASS | Cây loại/mẫu bệnh án |
| 24 | `SysItem/GetZkxmList` | `GET /api/qc/hang-muc` | PASS | Danh sách hạng mục theo mẫu |
| 25 | `SysItem/GetItemMXData` | `GET /api/qc/hang-muc` (theo mã) | PASS | Chi tiết hạng mục |
| 26 | `SysItem/SubmitForm` | `POST /api/qc/hang-muc` | PASS | Lưu hạng mục; thao tác ghi |
| 27 | `SysItem/ZkDetailDel` | `DELETE /api/qc/hang-muc` | PASS | Xóa hạng mục; thao tác ghi |

### CommonController — dùng chung (1 mục)

| # | Action gốc | Tương đương Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 28 | `Common/GetStaffListByDutyCode` | `GET /api/qc/nhan-vien` | PASS | Nhân viên theo chức vụ/từ khóa |

### SysUserController — người dùng hệ thống (7 mục)

Gốc không có view riêng cho bốn action trang; cả bốn đều trả trang thông báo
`SysManageNotice`. Phía Next.js đã vượt gốc ở phần đọc, nhưng phần ghi vai trò
chưa có.

| # | Action gốc | Tương đương Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 29 | `SysUser/Index` | `/nguoi-dung` | PASS | Danh sách người dùng thật, chỉ đọc |
| 30 | `SysUser/PersonalInfo` | `/nguoi-dung/[account]` | PARTIAL | Xem hồ sơ người dùng và vai trò đang giữ, chỉ đọc; chưa có trang thông tin cá nhân riêng của chính tài khoản đăng nhập |
| 31 | `SysUser/Roles` | Phần vai trò trong `/nguoi-dung/[account]` | PARTIAL | Chỉ xem vai trò đang giữ; chưa gán/đổi vai trò được |
| 32 | `SysUser/Selector` | — | MISSING | Chưa có giao diện chọn người dùng theo cây tổ chức |
| 33 | `SysUser/GetPagintionGridJson` | `GET /api/nguoi-dung` | PASS | Bảng người dùng phân trang (tên gốc `Pagintion` giữ nguyên văn) |
| 34 | `SysUser/GetSysUserSelectorTree` | — | MISSING | Chưa có API cây chọn người dùng phía Next.js |
| 35 | `SysUser/UpdateUserRole` | — | MISSING | Chưa có thao tác ghi gán/đổi vai trò; trang chi tiết ghi rõ chờ quyết mở khóa ghi. Đây là mục thiếu thật, không tính là chặn bên ngoài |

### ClientsDataController — dữ liệu đồng bộ cho giao diện (3 mục)

| # | Action gốc | Tương đương Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 36 | `ClientsData/GetModuleDataJson` | `GET /api/menu` | PASS | Menu theo ứng dụng/quyền |
| 37 | `ClientsData/GetClientsDataJson` | — (tương đương) | PASS | Gốc trả đối tượng rỗng, không có dữ liệu đồng bộ; không cần route |
| 38 | `ClientsData/GetAsyncClientsDataJson` | Nhãn trạng thái trong `/don-xin` | PARTIAL | Mới có nhãn trạng thái đơn xin viết cứng một phần; chưa có API trả `itemDetails` và đủ hai enum `ApplyTypeEnum`/`ApplyStatusEnum` như gốc |

### ErrorController — trang lỗi (3 mục)

| # | Action gốc | Tương đương Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 39 | `Error/HttpError` | `src/app/error.tsx` | PASS | Trang lỗi thân thiện, không lộ chi tiết kỹ thuật |
| 40 | `Error/NotFound` | `src/app/not-found.tsx` | PASS | Trang không tìm thấy |
| 41 | `Error/Forbidden` | Dùng chung giao diện lỗi | PASS | Chưa có trang 403 riêng; dùng chung giao diện lỗi |

### HomeController — trang chủ (5 mục)

| # | Action gốc | Tương đương Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 42 | `Home/Index` | `/` | PASS | Khung trang chủ/tổng quan |
| 43 | `Home/Default` | `/` (phần tổng quan) | PARTIAL | Gốc là trang trình diễn với chỉ số cứng của nhà cung cấp, không có dữ liệu máy chủ; phía Next.js thay bằng tổng quan dữ liệu thật và cố ý không sao chép chỉ số trình diễn. Tính PARTIAL, không tính PASS, để không che việc chưa đối chiếu từng khối của trang gốc |
| 44 | `Home/UserOrgChoose` | `/chon-co-so` | PARTIAL | Hiển thị cơ sở hiện tại từ dữ liệu thật; chưa hỗ trợ chuyển sang cơ sở khác khi hệ thống trả nhiều cơ sở |
| 45 | `Home/SwithOrg` | — | MISSING | Chưa có thao tác chuyển cơ sở phía Next.js (tên gốc `SwithOrg` giữ nguyên văn). Gốc cũng hạn chế, nhưng phía Next.js vẫn thiếu thật |
| 46 | `Home/MessageBox` | `/thong-bao` | PASS | Hộp tin nhắn |

### LoginController — đăng nhập (2 mục)

| # | Action gốc | Tương đương Next.js | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 47 | `Login/Index` | `/login`, `POST /api/auth/login` | PASS | Đăng nhập qua hệ thống gốc; kiểm tra live chỉ dùng đúng mật khẩu đã xác minh, tối đa một lần đăng nhập, sai một lần là dừng điều tra |
| 48 | `Login/UALogin` | `GET /api/auth/sso-adopt` | PASS | Nhận phiên đăng nhập một lần từ cổng SSO; không ghi mã truy cập vào tài liệu |

## Tổng kết ma trận vòng 1

| Trạng thái | Số mục | Tỉ lệ trên 48 mục |
|---|---:|---:|
| PASS (mức mã nguồn) | 37 | 77,1% |
| PARTIAL | 6 | 12,5% |
| MISSING | 4 | 8,3% |
| BLOCKED | 1 | 2,1% |
| **Tổng** | **48** | **100%** |

- Đây là **vòng review 1/100**; con số 48 là số mục, không phải số vòng.
- Chưa đạt điều kiện xóa Web MVC: còn 6 PARTIAL + 4 MISSING + 1 BLOCKED, và
  mới ở vòng 1/100.
- PASS mức mã nguồn không thay thế kiểm tra live. Các thao tác ghi
  (phê duyệt đơn xin, gửi tin, lưu điểm, lưu/xóa hạng mục) khi kiểm tra live
  phải theo nguyên tắc không ghi bừa: chỉ ghi có kiểm soát, đảo ngược được,
  hoặc kiểm tra bằng dữ liệu không hợp lệ trước khi lưu.

## Trang/API Next.js vượt ngoài gốc (không tính vào mẫu số 48)

Các mục sau có thật trong `src/app` nhưng không có action gốc tương ứng trong
`Newtouch.MRQC.Web`, nên không đưa vào ma trận để tránh thổi phồng tỉ lệ:
`/cai-dat` (cấu hình hệ thống), `/nhat-ky` (nhật ký hệ thống), `/nhom-drg`
(nhóm DRG), `/loai-benh-an`, `/mau-benh-an`, `/cay-loai-mau-benh-an` (tách từ
cây loại/mẫu), `/benh-nhan-trung-tam`, `/chan-doan`, `/cay-benh-an`, `/y-lenh`,
`/can-lam-sang` (tách trang từ các action dữ liệu của `MedicalCenter`),
`GET /api/qc/bac-si`, `GET /api/qc/thong-bao/nhom`, `GET /api/drug-usage`,
`GET /api/drug-formulations`, `GET /api/connection-status`,
`GET /api/health`, `POST /api/auth/logout`, `GET /api/auth/session`,
`POST /api/sso-admin`. Các mục này vẫn phải được kiểm tra live ở các vòng
sau, nhưng không làm thay đổi mẫu số đối chiếu gốc.

## Tồn đọng chuyển vòng sau (residual)

1. `MedicalCenter/PreView`: toàn văn hồ sơ chưa có đường đọc
   (BLOCKED-NO-API) — cần bổ sung đường đọc toàn văn rồi mới nối xem trước.
2. `MedicalCenter/MoreHandleDCWriterServicePage`: BLOCKED vĩnh viễn theo
   giới hạn nhà cung cấp; cần quyết định ghi nhận loại trừ khi xét xóa Web
   MVC, không tự coi là xong.
3. `SysUser/Selector` + `SysUser/GetSysUserSelectorTree`: chưa có chọn người
   dùng theo cây tổ chức.
4. `SysUser/UpdateUserRole` và phần ghi của `PersonalInfo`/`Roles`: chờ quyết
   mở khóa ghi, chưa tự làm.
5. `ClientsData/GetAsyncClientsDataJson`: thiếu API enum/`itemDetails` đầy đủ.
6. `Home/Default`: chưa đối chiếu từng khối trang trình diễn gốc; chỉ số cứng
   của nhà cung cấp cố ý không sao chép.
7. `Home/UserOrgChoose` + `Home/SwithOrg`: chưa chuyển cơ sở được khi có
   nhiều cơ sở.
8. `ROUTE-INVENTORY.md` ở thư mục gốc ứng dụng đã lỗi thời (2026-12-11);
   tài liệu này là bản kiểm kê vòng 1 thay thế về trạng thái, nhưng việc sửa/
   xóa bản cũ nằm ngoài phạm vi lát S6 (chỉ được thêm/sửa `docs/**`).
9. Chưa kiểm tra live trong lát này; PASS ở đây là mức mã nguồn. Lát
   web-checker của vòng 1 phải báo kết quả live riêng, gồm phiên đăng nhập
   không hết hạn sớm, giao diện máy tính/điện thoại và số thao tác ghi.
