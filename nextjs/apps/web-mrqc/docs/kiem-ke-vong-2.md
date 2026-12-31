# Kiểm kê web-mrqc — vòng review 2/100

- **Nền mã nguồn:** `0d922ece4` (đã merge đủ vòng 1: S1–S6 và nghiên cứu),
  nhánh `dot-mrqc-r2-s6`, lát S6 tài liệu.
- **Phạm vi lát này:** chỉ tài liệu trong `nextjs/apps/web-mrqc/docs/**` và một
  guard test mới `round2-s6`. Không sửa mã sản phẩm, không merge, không push.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **2/100** là số **vòng review**. Hai con số này không liên quan nhau, không
  được đọc gộp. PASS ở đây là **PASS mức mã nguồn** (có trang/API Next.js nối
  nguồn dữ liệu thật trong mã), chưa phải PASS live của vòng 2 — kiểm tra live
  thuộc lát web-checker riêng, báo riêng, không suy diễn từ tài liệu này.
- **Tài liệu vòng trước:** `docs/kiem-ke-vong-1.md` (kiểm kê gốc đầy đủ: 15 tệp
  `.cs`, 30 tệp `.cshtml`, 9 controller, 48 action) và `docs/round1-research.md`
  (nghiên cứu sổ thiếu sót khép kín, mẫu 3). Tài liệu này cập nhật trạng thái
  tại vòng 2, không viết lại phần kiểm kê gốc.

## Quy trình sáu bước của vòng 2

1. **Planning (lập kế hoạch):** rà lại ma trận 48 mục của vòng 1 tại nền mới,
   xác định lát S6 chỉ cập nhật tài liệu và guard, không chạm mã sản phẩm.
2. **Review (rà soát kế hoạch):** đối chiếu từng thay đổi đã merge của vòng 1
   (S1 ký HMAC cookie phiên; S2 mẫu 3 một xanh `#003087` trong `src/app`;
   S3 tiếp cận bàn phím/vùng chạm 44px; S4 kết quả ghi typed fail-closed;
   S5 nền CSS mẫu 3; S6 kiểm kê; nghiên cứu sổ thiếu sót) xem có mục nào đổi
   trạng thái không. Kết luận: không lát nào thêm trang/API mới đóng được mục
   PARTIAL/MISSING/BLOCKED nào, nên trạng thái 48 mục giữ nguyên — ghi rõ là
   giữ nguyên có kiểm chứng, không sao chép mù.
3. **Development (thực hiện):** viết tài liệu vòng 2 này với bảng 48 mục đầy
   đủ và guard test `round2-s6` khóa số liệu, đồng thời khóa trạng thái từng
   mục khớp tài liệu vòng 1 để mọi thay đổi trạng thái sau này phải có bằng
   chứng vòng mới.
4. **Testing (kiểm thử):** chạy guard `round2-s6` cùng guard vòng 1 bằng
   vitest.
5. **Review (rà soát lại):** tự kiểm tra tổng bốn nhóm trạng thái bằng 48,
   mỗi action gốc đúng một dòng, số mục tách bạch với số vòng, tiếng Việt có
   dấu, không chữ Hán, tồn đọng chuyển vòng sau đầy đủ.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent kiểm
   tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review thật, ma
   trận đạt 100% và parent xác minh — vòng 2/100 chưa tới điều kiện đó.

## Thay đổi từ vòng 1 sang vòng 2

| Lát vòng 1 | Nội dung đã merge | Ảnh hưởng lên ma trận |
|---|---|---|
| S1 | Ký HMAC cookie phiên, production thiếu secret mạnh thì fail-closed | Củng cố mục 47–48 (đăng nhập/SSO), không đổi trạng thái |
| S2 | Mẫu 3 một xanh `#003087` trong `src/app`, bỏ teal/amber, lỗi/404 full màn hình | Củng cố mục 39–42 về giao diện, không đổi trạng thái |
| S3 | Tiếp cận: nút chọn cấu hình bằng bàn phím, `aria-pressed` lọc, vùng chạm 44px, focus mẫu 3 | Củng cố các trang danh sách/biểu mẫu, không đổi trạng thái |
| S4 | Kết quả ghi typed fail-closed theo spec gốc | Củng cố các mục ghi 3, 16, 20, 26, 27, không đổi trạng thái |
| S5 | Nền CSS mẫu 3, forced-colors/contrast/print/reduced-motion/iOS-zoom | Củng cố giao diện toàn cổng, không đổi trạng thái |
| S6 | Kiểm kê vòng 1, ma trận 48 mục | Là nền đối chiếu của tài liệu này |
| Nghiên cứu | Sổ thiếu sót khép kín, chấm điểm minh bạch, đề xuất P0/P1/P2 | Định hướng vòng sau, chưa có mã nên không đổi trạng thái |

Kiểm chứng tại nền `0d922ece4`: `src/lib/blocked.ts` vẫn còn mục
`mrqc-full-preview` (BLOCKED-NO-API) nên mục 5 vẫn PARTIAL; chưa có route
chọn người dùng theo cây tổ chức, chưa có thao tác gán/đổi vai trò, chưa có
API enum/`itemDetails` đầy đủ, chưa có chuyển cơ sở — các mục 30–35, 38,
43–45 giữ nguyên trạng thái vòng 1.

## Ma trận 48 mục tại vòng 2

Định nghĩa trạng thái giữ nguyên vòng 1: PASS là có tương đương Next.js nối
dữ liệu thật ở mức mã nguồn; PARTIAL là tương đương một phần; MISSING là chưa
có tương đương; BLOCKED là bản gốc cũng không chạy được/không có đường dữ
liệu.

| 1 | `Apply/Index` | `/don-xin` | PASS | Trang danh sách đơn xin bệnh án |
| 2 | `Apply/GetBlApplyList` | `GET /api/qc/don-xin` | PASS | Lọc trạng thái/khoảng ngày như gốc |
| 3 | `Apply/ApprovalApply` | `POST /api/qc/don-xin/phe-duyet` | PASS | Phê duyệt rồi cập nhật trạng thái, đúng luồng gốc; là thao tác ghi, vòng live phải kiểm tra ghi có kiểm soát, không ghi bừa |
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
| 21 | `SysItem/Index` | `/hang-muc` | PASS | Trang bảo trì hạng mục |
| 22 | `SysItem/Form` | Biểu mẫu trong `/hang-muc` | PASS | Biểu mẫu thêm/sửa hạng mục nằm trong cùng trang, không tách trang riêng như gốc |
| 23 | `SysItem/GetQcBllxMbTree` | `GET /api/qc/cay-loai-mau-benh-an`, `GET /api/qc/cay-loai-mau` | PASS | Cây loại/mẫu bệnh án |
| 24 | `SysItem/GetZkxmList` | `GET /api/qc/hang-muc` | PASS | Danh sách hạng mục theo mẫu |
| 25 | `SysItem/GetItemMXData` | `GET /api/qc/hang-muc` (theo mã) | PASS | Chi tiết hạng mục |
| 26 | `SysItem/SubmitForm` | `POST /api/qc/hang-muc` | PASS | Lưu hạng mục; thao tác ghi |
| 27 | `SysItem/ZkDetailDel` | `DELETE /api/qc/hang-muc` | PASS | Xóa hạng mục; thao tác ghi |
| 28 | `Common/GetStaffListByDutyCode` | `GET /api/qc/nhan-vien` | PASS | Nhân viên theo chức vụ/từ khóa |
| 29 | `SysUser/Index` | `/nguoi-dung` | PASS | Danh sách người dùng thật, chỉ đọc |
| 30 | `SysUser/PersonalInfo` | `/nguoi-dung/[account]` | PARTIAL | Xem hồ sơ người dùng và vai trò đang giữ, chỉ đọc; chưa có trang thông tin cá nhân riêng của chính tài khoản đăng nhập |
| 31 | `SysUser/Roles` | Phần vai trò trong `/nguoi-dung/[account]` | PARTIAL | Chỉ xem vai trò đang giữ; chưa gán/đổi vai trò được |
| 32 | `SysUser/Selector` | — | MISSING | Chưa có giao diện chọn người dùng theo cây tổ chức |
| 33 | `SysUser/GetPagintionGridJson` | `GET /api/nguoi-dung` | PASS | Bảng người dùng phân trang (tên gốc `Pagintion` giữ nguyên văn) |
| 34 | `SysUser/GetSysUserSelectorTree` | — | MISSING | Chưa có API cây chọn người dùng phía Next.js |
| 35 | `SysUser/UpdateUserRole` | — | MISSING | Chưa có thao tác ghi gán/đổi vai trò; trang chi tiết ghi rõ chờ quyết mở khóa ghi. Đây là mục thiếu thật, không tính là chặn bên ngoài |
| 36 | `ClientsData/GetModuleDataJson` | `GET /api/menu` | PASS | Menu theo ứng dụng/quyền |
| 37 | `ClientsData/GetClientsDataJson` | — (tương đương) | PASS | Gốc trả đối tượng rỗng, không có dữ liệu đồng bộ; không cần route |
| 38 | `ClientsData/GetAsyncClientsDataJson` | Nhãn trạng thái trong `/don-xin` | PARTIAL | Mới có nhãn trạng thái đơn xin viết cứng một phần; chưa có API trả `itemDetails` và đủ hai enum `ApplyTypeEnum`/`ApplyStatusEnum` như gốc |
| 39 | `Error/HttpError` | `src/app/error.tsx` | PASS | Trang lỗi thân thiện, không lộ chi tiết kỹ thuật |
| 40 | `Error/NotFound` | `src/app/not-found.tsx` | PASS | Trang không tìm thấy |
| 41 | `Error/Forbidden` | Dùng chung giao diện lỗi | PASS | Chưa có trang 403 riêng; dùng chung giao diện lỗi |
| 42 | `Home/Index` | `/` | PASS | Khung trang chủ/tổng quan |
| 43 | `Home/Default` | `/` (phần tổng quan) | PARTIAL | Gốc là trang trình diễn với chỉ số cứng của nhà cung cấp, không có dữ liệu máy chủ; phía Next.js thay bằng tổng quan dữ liệu thật và cố ý không sao chép chỉ số trình diễn. Tính PARTIAL, không tính PASS, để không che việc chưa đối chiếu từng khối của trang gốc |
| 44 | `Home/UserOrgChoose` | `/chon-co-so` | PARTIAL | Hiển thị cơ sở hiện tại từ dữ liệu thật; chưa hỗ trợ chuyển sang cơ sở khác khi hệ thống trả nhiều cơ sở |
| 45 | `Home/SwithOrg` | — | MISSING | Chưa có thao tác chuyển cơ sở phía Next.js (tên gốc `SwithOrg` giữ nguyên văn). Gốc cũng hạn chế, nhưng phía Next.js vẫn thiếu thật |
| 46 | `Home/MessageBox` | `/thong-bao` | PASS | Hộp tin nhắn |
| 47 | `Login/Index` | `/login`, `POST /api/auth/login` | PASS | Đăng nhập qua hệ thống gốc; kiểm tra live chỉ dùng đúng mật khẩu đã xác minh, tối đa một lần đăng nhập, sai một lần là dừng điều tra |
| 48 | `Login/UALogin` | `GET /api/auth/sso-adopt` | PASS | Nhận phiên đăng nhập một lần từ cổng SSO; không ghi mã truy cập vào tài liệu |

## Tổng kết ma trận vòng 2

| Trạng thái | Số mục | Tỉ lệ trên 48 mục |
|---|---:|---:|
| PASS (mức mã nguồn) | 37 | 77,1% |
| PARTIAL | 6 | 12,5% |
| MISSING | 4 | 8,3% |
| BLOCKED | 1 | 2,1% |
| **Tổng** | **48** | **100%** |

- Đây là **vòng review 2/100**; 48 là số mục, 2 là số vòng — tách bạch.
- Trạng thái không đổi so với vòng 1 vì các lát vòng 1 củng cố chất lượng
  (phiên, mẫu 3, tiếp cận, typed, CSS) chứ chưa đóng mục thiếu nào. Không
  thổi phồng tiến độ bằng cách đổi trạng thái khi chưa có chức năng mới.
- Chưa đạt điều kiện xóa Web MVC: còn 6 PARTIAL + 4 MISSING + 1 BLOCKED và
  mới ở vòng 2/100.
- PASS mức mã nguồn không thay thế kiểm tra live. Thao tác ghi (phê duyệt đơn
  xin, gửi tin, lưu điểm, lưu/xóa hạng mục) khi kiểm tra live phải ghi có
  kiểm soát, đảo ngược được, hoặc kiểm tra bằng dữ liệu không hợp lệ trước
  khi lưu; đăng nhập live tối đa một lần với đúng mật khẩu đã xác minh, sai
  một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)

1. `MedicalCenter/PreView` (mục 5): toàn văn hồ sơ chưa có đường đọc
   (BLOCKED-NO-API, `mrqc-full-preview`) — cần đường đọc toàn văn rồi mới nối
   xem trước đầy đủ.
2. `MedicalCenter/MoreHandleDCWriterServicePage` (mục 9): BLOCKED theo giới
   hạn nhà cung cấp DCSoft.Writer (Windows/Internet Explorer cũ); cần quyết
   định ghi nhận loại trừ khi xét xóa Web MVC, không tự coi là xong.
3. `SysUser/Selector` + `SysUser/GetSysUserSelectorTree` (mục 32, 34): chưa
   có chọn người dùng theo cây tổ chức phía Next.js.
4. `SysUser/UpdateUserRole` (mục 35) và phần ghi của `PersonalInfo`/`Roles`
   (mục 30, 31): chờ quyết mở khóa ghi, chưa tự làm.
5. `ClientsData/GetAsyncClientsDataJson` (mục 38): thiếu API trả
   `itemDetails` và đủ hai enum `ApplyTypeEnum`/`ApplyStatusEnum`.
6. `Home/Default` (mục 43): chưa đối chiếu từng khối trang trình diễn gốc;
   chỉ số cứng của nhà cung cấp cố ý không sao chép.
7. `Home/UserOrgChoose` + `Home/SwithOrg` (mục 44, 45): chưa chuyển cơ sở
   được khi hệ thống trả nhiều cơ sở.
8. Sổ thiếu sót khép kín theo nghiên cứu vòng 1 (P0: sổ thiếu sót duy nhất,
   hàng đợi kiểm tra, chấm điểm theo phiên bản tiêu chí, chỉ số quá hạn) chưa
   có mã; là hướng phát triển các vòng sau, không tính vào mẫu số 48.
9. `ROUTE-INVENTORY.md` ở thư mục gốc ứng dụng vẫn lỗi thời (2026-12-11);
   sửa/xóa bản cũ nằm ngoài phạm vi lát S6 (chỉ thêm/sửa `docs/**` và guard).
10. Chưa kiểm tra live trong lát này; lát web-checker vòng 2 phải báo riêng
    kết quả live gồm phiên đăng nhập không hết hạn sớm, giao diện máy tính/
    điện thoại, số thao tác ghi và ảnh chụp sau đăng nhập.
