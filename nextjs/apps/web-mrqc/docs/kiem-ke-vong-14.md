# Kiểm kê web-mrqc — vòng review 14/100

- **Nền mã nguồn:** `bfe630cc7` (đã merge đủ vòng 13: S1–S6 và nghiên cứu),
  nhánh `dot-mrqc-r14-s6`, lát S6 tài liệu.
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-14.md` và guard test mới
  `tests/unit/mrqc-r14-s6-docs-guard.test.ts`. Không sửa mã sản phẩm, không
  chạm file nghiên cứu vòng 14 hay `src/**`, không merge, không push,
  không chạm HO71.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **14/100** là số **vòng review**. Hai con số này không liên quan nhau, không
  được đọc gộp. PASS ở đây là **PASS mức mã nguồn** (có trang/API Next.js nối
  nguồn dữ liệu thật trong mã), chưa phải PASS live của vòng 14 — kiểm tra live
  thuộc lát web-checker riêng, báo riêng, không suy diễn từ tài liệu này.
- **Tài liệu vòng trước:** `docs/kiem-ke-vong-1.md` (kiểm kê gốc đầy đủ),
  `docs/kiem-ke-vong-2.md` đến `docs/kiem-ke-vong-13.md` (ma trận vòng 2–13),
  `docs/round1-research.md` đến `docs/round13-research.md` (nghiên cứu). Tài
  liệu này cập nhật trạng thái tại vòng 14, không viết lại phần kiểm kê gốc.

## Đếm thật tại nền `bfe630cc7` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 24 |
| API | `find src/app/api -name route.ts \| wc -l` | 35 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 240 |
| Tài liệu | `ls docs/ \| wc -l` | 26 |

Guard của lát này là tệp unit thứ 241 và tài liệu này là tệp `docs/` thứ 27
sau khi thêm; số tại nền vẫn ghi như trên để đối chiếu được. Số trang và API
không đổi so với nền vòng 13 (24 trang, 35 API) — vòng 13 không thêm trang/API
mới, nên không có mục thiếu nào được đóng bằng chức năng mới. Unit tăng
233 → 240 và tài liệu tăng 24 → 26 do các lát vòng 13 thêm guard và tài liệu
kiểm kê/nghiên cứu vòng 13.

## Quy trình sáu bước của vòng 14

1. **Planning (lập kế hoạch):** rà lại ma trận 48 mục của vòng 13 tại nền mới,
   đếm thật trang/API/unit/docs bằng lệnh đếm ghi ở trên, xác định lát S6 chỉ
   tạo tài liệu vòng 14 và guard, không chạm mã sản phẩm và không chạm file
   nghiên cứu vòng 14.
2. **Review (rà soát kế hoạch):** đối chiếu từng thay đổi đã merge của vòng 13
   (S1 chuẩn hóa account/userName đường user-token hai đầu; S2 nhãn mã trạng
   thái Blzt/Yzzt và nhãn ngôn ngữ en thành Tiếng Anh; S3 tiếp cận:
   `aria-disabled` cho nút mở/thu gọn cây, phê duyệt, đăng xuất giữ focus;
   S4 chặn khóa fold/mã hóa, chuỗi UTF-16/QP/base32/rot13, container
   function/subclass/byte còn sót; S5 viền focus 4px không bị cắt ở menu cuộn
   dọc màn thấp và độ tương phản; S6 kiểm kê vòng 13; nghiên cứu ký xác nhận
   điện tử, chữ ký số, đồng ký và giá trị pháp lý hồ sơ bệnh án điện tử) xem
   có mục nào đổi trạng thái không. Kiểm chứng từng nhóm tại nền:
   `src/lib/blocked.ts` vẫn còn `mrqc-full-preview` với loại `BLOCKED-NO-API`
   nên mục 5 vẫn PARTIAL (toàn văn hồ sơ BLOCKED-NO-API) và mục `dcsoft`
   (DCSoft.Writer) vẫn còn nên mục 9 vẫn BLOCKED;
   `src/lib/clients-data.ts` vẫn ghi rõ `itemDetails` cần `SysItemExtendVO`
   qua API chưa có nên mục 38 vẫn PARTIAL; trang người dùng và chi tiết người
   dùng vẫn ghi rõ tạo/sửa người dùng, gán/đổi vai trò chờ quyết mở khóa ghi,
   chưa có giao diện/API chọn người dùng theo cây tổ chức (Selector và cây
   người dùng vẫn MISSING, mục 32, 34, 35 giữ nguyên); trang chọn cơ sở vẫn
   ghi rõ chưa hỗ trợ chuyển sang cơ sở khác nên mục 44 PARTIAL và mục 45
   chuyển cơ sở vẫn MISSING. Kết luận: trạng thái 48 mục giữ nguyên có kiểm
   chứng từng nhóm, không sao chép mù, không tự nâng và không thổi phồng.
3. **Development (thực hiện):** viết tài liệu vòng 14 này với bảng 48 mục đầy
   đủ đánh số tuần tự, số đếm thật tại nền kèm lệnh đếm, residual trung thực
   (gồm tràn ngang trên điện thoại ở trang chấm điểm đã sửa ở mức mã nguồn tại
   S2 vòng 9 nhưng chưa có bằng chứng live tại nền này) và guard test
   `mrqc-r14-s6-docs-guard` khóa số liệu cùng trạng thái từng mục khớp vòng 13,
   để mọi thay đổi trạng thái sau này phải có bằng chứng vòng mới.
4. **Testing (kiểm thử):** chạy guard vòng 14 cùng guard vòng 13 bằng vitest,
   ghi kết quả thật vào báo cáo lát.
5. **Review (rà soát lại):** tự kiểm tra tổng bốn nhóm trạng thái bằng 48,
   mỗi action gốc đúng một dòng và số thứ tự tuần tự 1–48, số mục tách bạch
   với số vòng, số đếm khớp cây mã tại nền, tiếng Việt có dấu đầy đủ, không
   chữ Hán, tồn đọng chuyển vòng sau đầy đủ và không ghi giá trị bí mật nào
   vào tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent kiểm
   tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review thật, ma
   trận đạt 100% và parent xác minh — vòng 14/100 chưa tới điều kiện đó.

## Thay đổi từ vòng 13 sang vòng 14

| Lát vòng 13 | Nội dung đã merge | Ảnh hưởng lên ma trận |
|---|---|---|
| S1 | Chuẩn hóa account/userName đường user-token hai đầu | Củng cố mục 47–48 (đăng nhập/SSO), không đổi trạng thái |
| S2 | Nhãn mã trạng thái Blzt/Yzzt, nhãn ngôn ngữ en thành Tiếng Anh | Củng cố hiển thị, không đổi trạng thái; chưa có bằng chứng live tại nền này, chờ web-checker vòng 14 xác minh |
| S3 | Tiếp cận: `aria-disabled` cho nút mở/thu gọn cây, phê duyệt, đăng xuất giữ focus | Củng cố giao diện toàn cổng, không đổi trạng thái |
| S4 | Chặn khóa fold/mã hóa, chuỗi UTF-16/QP/base32/rot13, container function/subclass/byte còn sót | Củng cố lớp dữ liệu typed, không đổi trạng thái |
| S5 | Viền focus 4px không bị cắt ở menu cuộn dọc màn thấp, độ tương phản | Củng cố giao diện mẫu 3, không đổi trạng thái |
| S6 | Kiểm kê vòng 13, ma trận 48 mục | Là nền đối chiếu của tài liệu này |
| Nghiên cứu | Ký xác nhận điện tử, chữ ký số, đồng ký và giá trị pháp lý hồ sơ bệnh án điện tử | Định hướng vòng sau, chưa có mã nên không đổi trạng thái |

## Ma trận 48 mục tại vòng 14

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
| 38 | `ClientsData/GetAsyncClientsDataJson` | Nhãn trạng thái trong `/don-xin` | PARTIAL | Enum typed `ApplyTypeEnum`/`ApplyStatusEnum` trong `src/lib/clients-data.ts` (vòng 2 S4), vòng 3 S2 đã nối vào giao diện đơn xin; vẫn chưa có API trả `itemDetails` (cần `SysItemExtendVO` qua `GetItemDetailsList`) nên giữ PARTIAL |
| 39 | `Error/HttpError` | `src/app/error.tsx` | PASS | Trang lỗi thân thiện, không lộ chi tiết kỹ thuật |
| 40 | `Error/NotFound` | `src/app/not-found.tsx` | PASS | Trang không tìm thấy |
| 41 | `Error/Forbidden` | Dùng chung giao diện lỗi | PASS | Chưa có trang 403 riêng; dùng chung giao diện lỗi |
| 42 | `Home/Index` | `/` | PASS | Khung trang chủ/tổng quan |
| 43 | `Home/Default` | `/` (phần tổng quan) | PARTIAL | Gốc là trang trình diễn với chỉ số cứng của nhà cung cấp, không có dữ liệu máy chủ; phía Next.js thay bằng tổng quan dữ liệu thật và cố ý không sao chép chỉ số trình diễn. Tính PARTIAL, không tính PASS, để không che việc chưa đối chiếu từng khối của trang gốc |
| 44 | `Home/UserOrgChoose` | `/chon-co-so` | PARTIAL | Hiển thị cơ sở hiện tại từ dữ liệu thật; chưa hỗ trợ chuyển sang cơ sở khác khi hệ thống trả nhiều cơ sở |
| 45 | `Home/SwithOrg` | — | MISSING | Chưa có thao tác chuyển cơ sở phía Next.js (tên gốc `SwithOrg` giữ nguyên văn). Gốc cũng hạn chế, nhưng phía Next.js vẫn thiếu thật |
| 46 | `Home/MessageBox` | `/thong-bao` | PASS | Hộp tin nhắn |
| 47 | `Login/Index` | `/login`, `POST /api/auth/login` | PASS | Đăng nhập qua hệ thống gốc, phiên có trần tuyệt đối 12 giờ và fail-closed mốc hỏng (vòng 2 S1); kiểm tra live chỉ dùng đúng mật khẩu đã xác minh, tối đa một lần đăng nhập, sai một lần là dừng điều tra |
| 48 | `Login/UALogin` | `GET /api/auth/sso-adopt` | PASS | Nhận phiên đăng nhập một lần từ cổng SSO; không ghi mã truy cập vào tài liệu |

## Tổng kết ma trận vòng 14

| Trạng thái | Số mục | Tỉ lệ trên 48 mục |
|---|---:|---:|
| PASS (mức mã nguồn) | 37 | 77,1% |
| PARTIAL | 6 | 12,5% |
| MISSING | 4 | 8,3% |
| BLOCKED | 1 | 2,1% |
| **Tổng** | **48** | **100%** |

- Đây là **vòng review 14/100**; 48 là số mục, 14 là số vòng — tách bạch.
- Trạng thái không đổi so với vòng 13 vì các lát vòng 13 củng cố chất lượng
  (chuẩn hóa account/userName user-token, nhãn mã trạng thái, giữ focus khi
  thao tác, chặn khóa fold/mã hóa và chuỗi mã hóa còn sót, viền focus 4px)
  chứ chưa đóng mục thiếu nào và không thêm trang/API mới (vẫn 24 trang,
  35 API). Không thổi phồng tiến độ bằng cách đổi trạng thái khi chưa có
  chức năng mới đóng mục.
- Chưa đạt điều kiện xóa Web MVC: còn 6 PARTIAL + 4 MISSING + 1 BLOCKED và
  mới ở vòng 14/100.
- PASS mức mã nguồn không thay thế kiểm tra live. Thao tác ghi (phê duyệt đơn
  xin, gửi tin, lưu điểm, lưu/xóa hạng mục) khi kiểm tra live phải ghi có
  kiểm soát, đảo ngược được, hoặc kiểm tra bằng dữ liệu không hợp lệ trước
  khi lưu; đăng nhập live tối đa một lần với đúng mật khẩu đã xác minh, sai
  một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)

1. Tràn ngang trên điện thoại ở trang chấm điểm (`/ho-so/cham-diem`) phát
   hiện ở kiểm tra live vòng 8: đã sửa ở mức mã nguồn tại lát S2 vòng 9
   (hết tràn 53px theo guard), nhưng chưa có bằng chứng live đã hết tràn tại
   nền `bfe630cc7` nên vẫn ghi tồn đọng, không coi là xong cho tới khi
   web-checker vòng 14 xác minh trên web thật.
2. `MedicalCenter/PreView` (mục 5): toàn văn hồ sơ chưa có đường đọc
   (BLOCKED-NO-API, `mrqc-full-preview` trong `src/lib/blocked.ts`) — cần
   đường đọc toàn văn rồi mới nối xem trước đầy đủ.
3. `MedicalCenter/MoreHandleDCWriterServicePage` (mục 9): BLOCKED theo giới
   hạn nhà cung cấp DCSoft.Writer (Windows/Internet Explorer cũ); cần quyết
   định ghi nhận loại trừ khi xét xóa Web MVC, không tự coi là xong.
4. `SysUser/Selector` + `SysUser/GetSysUserSelectorTree` (mục 32, 34): chưa
   có chọn người dùng theo cây tổ chức phía Next.js (MISSING).
5. `SysUser/UpdateUserRole` (mục 35, MISSING) và phần ghi của
   `PersonalInfo`/`Roles` (mục 30, 31): gán/đổi vai trò chờ quyết mở khóa
   ghi, chưa tự làm.
6. `ClientsData/GetAsyncClientsDataJson` (mục 38): enum typed đã nối vào
   giao diện đơn xin nhưng vẫn thiếu API trả `itemDetails`; giao diện ghi rõ
   chưa có nguồn, không bịa dữ liệu, chưa tính là xong.
7. `Home/Default` (mục 43): chưa đối chiếu từng khối trang trình diễn gốc;
   chỉ số cứng của nhà cung cấp cố ý không sao chép.
8. `Home/UserOrgChoose` + `Home/SwithOrg` (mục 44 PARTIAL, 45 MISSING):
   chưa chuyển cơ sở được khi hệ thống trả nhiều cơ sở; trang chọn cơ sở ghi
   rõ chưa hỗ trợ chuyển đổi.
9. Kiểm tra bằng trình đọc màn hình thật (screen-reader) vẫn BLOCKED: môi
   trường máy ảo không có NVDA/VoiceOver/Orca, mới có bằng chứng mức mã
   nguồn (landmark, tên truy cập, vùng sống, focus-visible, trả focus) và
   guard; không nhận là đã kiểm tra screen-reader thật.
10. Shell mẫu 3 mới có bằng chứng mức mã nguồn và guard; **chờ live-check
    vòng 14** trên web thật (máy tính/điện thoại, menu ngang, nội dung full
    màn hình, phiên không hết hạn sớm, ảnh chụp sau đăng nhập, hết tràn
    ngang trang chấm điểm, tổng quan, người dùng và nhóm DRG) mới kết luận
    được — tài liệu này không nhận thay kết quả live.
11. Secret phiên cho môi trường staging đã được cấp với độ dài **≥32 ký tự**
    (đủ ngưỡng fail-closed); giá trị bí mật không ghi vào tài liệu này.
    Production vẫn phải cấp secret thật riêng trước khi triển khai, không
    dùng chung secret staging.
12. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–13 (sổ thiếu sót duy nhất,
    hàng đợi kiểm tra, chấm điểm theo phiên bản tiêu chí, chỉ số quá hạn,
    phân tầng rủi ro/lấy mẫu, ba cổng kiểm tra đồng thời/trước xuất viện/
    trước thanh toán, vòng đời tiêu chí/kháng nghị kết quả chấm, cải tiến hệ
    thống, chống tái phạm, quản trị truy cập và nhật ký kiểm toán hồ sơ,
    quản trị chỉ số chất lượng cấp khoa và bệnh viện, đào tạo/chứng nhận năng
    lực người kiểm tra, hiệu chuẩn liên người chấm, toàn vẹn định danh
    người bệnh, đối soát liên thông hồ sơ, chất lượng mã hóa ICD-10 và sẵn
    sàng DRG, quản trị trí tuệ nhân tạo hỗ trợ kiểm tra hồ sơ, ký xác nhận
    điện tử/chữ ký số/đồng ký và giá trị pháp lý hồ sơ bệnh án điện tử) chưa
    có mã; là hướng phát triển các vòng sau, không tính vào mẫu số 48.
13. `ROUTE-INVENTORY.md` ở thư mục gốc ứng dụng vẫn lỗi thời (2026-12-11);
    sửa/xóa bản cũ nằm ngoài phạm vi lát S6.
14. Chưa kiểm tra live trong lát này; lát web-checker vòng 14 phải báo riêng
    kết quả live gồm Shell mẫu 3, phiên đăng nhập không hết hạn sớm, giao
    diện máy tính/điện thoại, tràn ngang trang chấm điểm, số thao tác ghi và
    ảnh chụp sau đăng nhập.
