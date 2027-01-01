# Kiểm kê web-mrqc — vòng review 20/100

- **Nền mã nguồn:** `4afece107` (đã merge đủ vòng 19: S1–S6 và nghiên cứu),
  nhánh `dot-mrqc-r20-s6`, lát S6 tài liệu.
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-20.md` và guard test mới
  `tests/unit/mrqc-r20-s6-docs-guard.test.ts`. Không sửa mã sản phẩm, không
  chạm `src/**`, không merge, không push, không chạm HO71, không đăng nhập,
  không build.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **47** là **mẫu số hiệu dụng** sau khi loại trừ 1 mục chết tại gốc (mục 9
  DCWriter); **20/100** là số **vòng review**. Ba con số này không liên quan
  nhau, không được đọc gộp.
- **Chốt parent vòng 20: 45/47 mục hiệu dụng PASS, còn đúng 2 PARTIAL** là
  mục 5 toàn văn hồ sơ (`MedicalCenter/PreView`) và mục 35
  `SysUser/UpdateUserRole` (phần ghi của mục 31 `SysUser/Roles` đi kèm mục
  35). Vòng 20 đóng 2 mục này **bằng bằng chứng live** của web-checker;
  tài liệu này **không tự nâng PASS** cho mục 5 và mục 35 trước bằng chứng
  live đó.
- **Tài liệu đối chiếu:** `docs/kiem-ke-vong-19.md` (ma trận vòng 19: 37 PASS
  + 6 PARTIAL + 4 MISSING + 1 LOẠI TRỪ trên mẫu số hiệu dụng 47) và báo cáo
  web-check live vòng 19 của parent (10 mục chờ live: 7 mục PASS live, 3 mục
  PARTIAL có lý do thật). Tài liệu này cập nhật trạng thái theo bằng chứng
  live vòng 19 và chốt parent vòng 20, không viết lại phần kiểm kê gốc.

## Chuyển trạng thái từ vòng 19 sang vòng 20

10 mục chờ live ở vòng 19 được xử lý như sau, từng mục một, không nâng hàng
loạt:

| Mục | Vòng 19 | Vòng 20 | Căn cứ |
|---|---|---|---|
| 5 `MedicalCenter/PreView` (toàn văn hồ sơ) | PARTIAL | **PARTIAL** | Live vòng 19: EMR.API bật thật, trang xem trước 200, cây văn bản thật hiện đúng; nhưng driver bấm dòng bảng thay vì nút "Xem" nên panel chi tiết/link toàn văn không mở và BFF toàn văn chưa được gọi lần nào. Lỗi driver, không phải bằng chứng lỗi sản phẩm, nhưng cũng chưa phải bằng chứng toàn văn — giữ PARTIAL, vòng 20 đóng bằng live |
| 30 `SysUser/PersonalInfo` | PARTIAL | PASS | Live vòng 19 PASS: hồ sơ chính tài khoản, vai trò, cơ sở, phiên hiện tại bằng dữ liệu thật |
| 31 `SysUser/Roles` | PARTIAL | PASS | Live vòng 19 PASS phần đọc/hiển thị vai trò; phần ghi đi kèm mục 35, còn PARTIAL tại mục 35 |
| 32 `SysUser/Selector` | MISSING | PASS | Live vòng 19 PASS máy tính + điện thoại, cây tổ chức thật, tràn ngang 0 |
| 34 `SysUser/GetSysUserSelectorTree` | MISSING | PASS | Live vòng 19 PASS: BFF trả 200, cây 3 node đúng cấu trúc |
| 35 `SysUser/UpdateUserRole` | MISSING | **PARTIAL** | Live vòng 19 chứng minh giao diện gán vai trò + `GET` vai trò 200, nhưng danh sách vai trò không có vai trò ZZFAKE trong tổ chức phiên nên chưa gửi POST ghi nào theo chốt chỉ ghi ZZFAKE — đường ghi chưa chứng minh live, vòng 20 đóng bằng live ghi có kiểm soát |
| 38 `ClientsData/GetAsyncClientsDataJson` (`itemDetails`) | PARTIAL | PASS | Live vòng 19 PASS: `itemDetails` 72 loại từ điển/388 mục từ máy chủ, nhãn thật |
| 43 `Home/Default` | PARTIAL | PASS | Live vòng 19 PASS: chỉ số QC dữ liệu thật khớp counts hệ thống gốc |
| 44 `Home/UserOrgChoose` | PARTIAL | PASS | Live vòng 19 PASS: hiện cơ sở hiện tại, ghi trung thực chỉ có một cơ sở, không giả nút chuyển |
| 45 `Home/SwithOrg` | MISSING | PASS | **Theo chốt parent vòng 20, SwithOrg không còn nằm trong 2 PARTIAL còn lại.** Endpoint BaseAPI đã deploy thật vòng 19 S1 (probe không token 401, có trong swagger), trang chọn cơ sở live hiện đúng một cơ sở cho tài khoản demo nên không có cơ sở đích để chuyển/khôi phục trong lượt live vòng 19; không tuyên bố đã chứng minh chuyển hai cơ sở thật — giới hạn một cơ sở ghi ở residual |

Mục 9 `MedicalCenter/MoreHandleDCWriterServicePage` (DCWriter) giữ nguyên
**LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê duyệt parent từ vòng 19 (action
gốc chết tại gốc, căn cứ `docs/round18-research.md`, tiền lệ 56 route chết
tại gốc của web-base-hosp được người dùng ký duyệt loại bỏ ngày 25/12/2026),
**không ghi PASS**, không hồi sinh ActiveX/Internet Explorer, không mô phỏng
lại giao thức DCWriter. Nhu cầu đọc toàn văn thuộc mục 5; soạn thảo văn bản
bệnh án thuộc cổng EMR.

Kết quả: 37 PASS vòng 19 + 8 mục chuyển PASS (30, 31, 32, 34, 38, 43, 44,
45) = **45 PASS**; mục 35 chuyển MISSING → PARTIAL; mục 5 giữ PARTIAL;
MISSING còn 0; LOẠI TRỪ 1. Tổng ma trận gốc 48, mẫu số hiệu dụng 47, tiến
độ **45/47**.

## Đếm thật tại nền `4afece107` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 26 |
| API | `find src/app/api -name route.ts \| wc -l` | 39 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 282 |
| Tài liệu | `ls docs/ \| wc -l` | 39 |

Guard của lát này là tệp unit thứ 283 và tài liệu này là tệp `docs/` thứ 40
sau khi thêm; số tại nền vẫn ghi như trên để đối chiếu được. So với nền vòng
19 (26 trang, 39 API, 275 unit, 36 tài liệu): số trang và API không đổi,
thêm 7 unit và 3 tài liệu từ các lát vòng 19 (S1 deploy SwithOrg, S2 token
toàn văn, S3 an toàn ghi vai trò ZZFAKE + cây chọn người dùng fail-closed,
S4 tên cơ sở hiện tại + trạng thái vai trò cũ, S5b CSS mẫu 3 cho màn mới,
S6 kiểm kê vòng 19, nghiên cứu vòng 19). Đếm mã không phải bằng chứng live.

## Quy trình sáu bước của vòng 20 (lát S6)

1. **Planning (lập kế hoạch):** rà ma trận vòng 19 tại nền `4afece107`, đối
   chiếu báo cáo web-check live vòng 19 của parent, đếm thật
   trang/API/unit/docs bằng lệnh đếm ghi ở trên, xác định lát S6 chỉ tạo tài
   liệu vòng 20 và guard, không chạm mã sản phẩm, không đăng nhập/build.
2. **Review (rà soát kế hoạch):** kiểm tra từng chuyển trạng thái có căn cứ
   riêng: 7 mục PASS live vòng 19 (30, 31, 32, 34, 38, 43, 44), mục 45 PASS
   theo chốt parent với giới hạn một cơ sở ghi rõ, mục 5 giữ PARTIAL vì BFF
   toàn văn chưa được gọi, mục 35 lên PARTIAL vì giao diện/`GET` đã live
   nhưng POST ghi chưa gửi. Kết luận: không mục nào được nâng PASS chỉ từ mã
   nguồn; 2 PARTIAL còn lại phải đóng bằng live vòng 20.
3. **Development (thực hiện):** viết tài liệu vòng 20 này với bảng 48 mục đầy
   đủ đánh số tuần tự, bảng chuyển trạng thái 10 mục, số đếm thật tại nền
   kèm lệnh đếm, residual trung thực và guard test
   `mrqc-r20-s6-docs-guard` khóa tổng 45 PASS + 2 PARTIAL + 0 MISSING + 1
   LOẠI TRỪ, mẫu số hiệu dụng 47, đúng 2 PARTIAL là mục 5 và mục 35, mục 9
   LOẠI TRỪ không PASS và mục 45 không còn PARTIAL.
4. **Testing (kiểm thử):** chạy guard vòng 20 cùng guard vòng 19 bằng
   vitest, ghi kết quả thật vào báo cáo lát; shim thư viện dùng chung nếu
   cần cho vitest chạy được và gỡ shim trước commit, không commit
   `node_modules/` hay `.env.local`.
5. **Review (rà soát lại):** tự kiểm tra tổng trạng thái bằng 48 (45 PASS +
   2 PARTIAL + 0 MISSING + 1 LOẠI TRỪ), mẫu số hiệu dụng 47 tách bạch với 48
   mục gốc và vòng 20/100, số thứ tự tuần tự 1–48, số đếm khớp cây mã tại
   nền, tiếng Việt có dấu đầy đủ, không chữ Hán, tồn đọng chuyển vòng sau
   đầy đủ và không ghi giá trị bí mật nào vào tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent kiểm
   tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review thật, ma
   trận hiệu dụng đạt 100% và parent xác minh — vòng 20/100, còn 2 PARTIAL
   chờ live, chưa tới điều kiện đó.

## Ma trận 48 mục tại vòng 20 (mẫu số hiệu dụng 47, chốt parent 45/47)

Định nghĩa trạng thái giữ nguyên các vòng trước: PASS là có tương đương
Next.js nối dữ liệu thật và đã có bằng chứng tương ứng (mức mã nguồn cho 37
mục cũ, live vòng 19 cho 7 mục mới, chốt parent cho mục 45 với giới hạn ghi
rõ); PARTIAL là tương đương một phần, chưa đủ bằng chứng live cho phần còn
lại; MISSING là chưa có tương đương đã xác minh; LOẠI TRỪ là action gốc chết
tại gốc, được parent phê duyệt loại khỏi ma trận hiệu dụng, không tính PASS
và không tính vào mẫu số hiệu dụng.

| 1 | `Apply/Index` | `/don-xin` | PASS | Trang danh sách đơn xin bệnh án |
| 2 | `Apply/GetBlApplyList` | `GET /api/qc/don-xin` | PASS | Lọc trạng thái/khoảng ngày như gốc |
| 3 | `Apply/ApprovalApply` | `POST /api/qc/don-xin/phe-duyet` | PASS | Phê duyệt rồi cập nhật trạng thái, đúng luồng gốc; là thao tác ghi, vòng live phải kiểm tra ghi có kiểm soát, không ghi bừa |
| 4 | `MedicalCenter/Index` | `/ho-so` | PASS | Trang trung tâm kiểm soát chất lượng |
| 5 | `MedicalCenter/PreView` | `/ho-so/xem-truoc`, `GET /api/qc/toan-van-ho-so` | PARTIAL | Vòng 18 S5 nối đọc toàn văn qua EMR.API `GetRecordContent`; live vòng 19 cây văn bản thật hiện đúng nhưng driver bấm dòng bảng thay vì nút "Xem" nên BFF `GET /api/qc/toan-van-ho-so` chưa được gọi lần nào — **giữ PARTIAL, vòng 20 đóng bằng live** (bấm nút "Xem" rồi link "Xem toàn văn hồ sơ", EMR.API bật tạm, toàn văn thật, làm sạch nội dung, quyền xem, máy tính/điện thoại), không tự nâng PASS trước bằng chứng live |
| 6 | `MedicalCenter/MessageQuery` | `/tin-nhan`, `/thong-bao` | PASS | Tra cứu tin đã gửi |
| 7 | `MedicalCenter/ScoreFrom` | `/ho-so/cham-diem` | PASS | Biểu mẫu chấm điểm (tên gốc `ScoreFrom` giữ nguyên văn) |
| 8 | `MedicalCenter/QcMessageManage` | `/tin-nhan`, `/thong-bao-chua-doc` | PASS | Tin chờ xử lý/chưa đọc |
| 9 | `MedicalCenter/MoreHandleDCWriterServicePage` | — | LOẠI TRỪ | **LOẠI TRỪ khỏi ma trận hiệu dụng theo phê duyệt parent** tại vòng 19, căn cứ nghiên cứu vòng 18 (`docs/round18-research.md`): action gốc chỉ là stub trả lỗi tường minh, DCSoft.Writer/ActiveX/Internet Explorer đã hết vòng đời, tiền lệ 56 route chết tại gốc của web-base-hosp được người dùng ký duyệt loại bỏ ngày 25/12/2026. **Không ghi PASS**, không giả vờ có trình soạn thảo; nhu cầu đọc toàn văn thuộc mục 5, soạn thảo văn bản bệnh án thuộc cổng EMR |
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
| 30 | `SysUser/PersonalInfo` | `/thong-tin-ca-nhan`, `/nguoi-dung/[account]` | PASS | Live vòng 19 PASS: `/thong-tin-ca-nhan` hiện hồ sơ chính tài khoản đăng nhập, vai trò đang giữ, cơ sở và phiên hiện tại bằng dữ liệu thật |
| 31 | `SysUser/Roles` | Phần vai trò trong `/nguoi-dung/[account]`, `GET/POST /api/nguoi-dung/[account]/vai-tro` | PASS | Live vòng 19 PASS phần đọc/hiển thị vai trò (chi tiết người dùng qua `GetRoleList` + `GET /api/nguoi-dung/[account]/vai-tro` 200); **phần ghi gán/đổi vai trò đi kèm mục 35**, còn PARTIAL ở mục 35 chờ live ghi vòng 20, không tính PASS riêng cho đường ghi tại mục này |
| 32 | `SysUser/Selector` | `/nguoi-dung/chon` | PASS | Live vòng 19 PASS: `/nguoi-dung/chon` máy tính + điện thoại, cây tổ chức thật, chọn người dùng và nút xác nhận lựa chọn hiện đúng, tràn ngang 0 |
| 33 | `SysUser/GetPagintionGridJson` | `GET /api/nguoi-dung` | PASS | Bảng người dùng phân trang (tên gốc `Pagintion` giữ nguyên văn) |
| 34 | `SysUser/GetSysUserSelectorTree` | Cây chọn người dùng qua `POST /api/sso-admin` (`src/lib/user-selector.ts`) | PASS | Live vòng 19 PASS: `GetSysUserSelectorTree` qua BFF trả 200, cây 3 node đúng cấu trúc id/parentId/text/value/code/checkstate |
| 35 | `SysUser/UpdateUserRole` | `POST /api/nguoi-dung/[account]/vai-tro` | PARTIAL | Live vòng 19 đã chứng minh giao diện gán vai trò và `GET` vai trò 200 (9 vai trò, xác nhận hai bước), nhưng danh sách không có vai trò ZZFAKE trong tổ chức phiên nên **chưa gửi POST ghi nào** — nâng MISSING → PARTIAL, **vòng 20 đóng bằng live ghi có kiểm soát** (chỉ trên tài khoản ZZFAKE, đảo ngược/khôi phục được, đối chiếu vai trò và counts sau ghi), không tự nâng PASS trước bằng chứng live |
| 36 | `ClientsData/GetModuleDataJson` | `GET /api/menu` | PASS | Menu theo ứng dụng/quyền |
| 37 | `ClientsData/GetClientsDataJson` | — (tương đương) | PASS | Gốc trả đối tượng rỗng, không có dữ liệu đồng bộ; không cần route |
| 38 | `ClientsData/GetAsyncClientsDataJson` | `GET /api/qc/clients-data`, nhãn trạng thái trong `/don-xin` | PASS | Live vòng 19 PASS: `GET /api/qc/clients-data` 200, `itemDetails` 72 loại từ điển/388 mục từ máy chủ, nhãn trạng thái thật trên `/don-xin` |
| 39 | `Error/HttpError` | `src/app/error.tsx` | PASS | Trang lỗi thân thiện, không lộ chi tiết kỹ thuật |
| 40 | `Error/NotFound` | `src/app/not-found.tsx` | PASS | Trang không tìm thấy |
| 41 | `Error/Forbidden` | Dùng chung giao diện lỗi | PASS | Chưa có trang 403 riêng; dùng chung giao diện lỗi |
| 42 | `Home/Index` | `/` | PASS | Khung trang chủ/tổng quan |
| 43 | `Home/Default` | `/`, khối chỉ số kiểm soát chất lượng dữ liệu thật | PASS | Live vòng 19 PASS: khối chỉ số kiểm soát chất lượng dữ liệu thật trên `/` khớp counts hệ thống gốc khi tải, ghi rõ nguồn, không hiện 0 thay lỗi |
| 44 | `Home/UserOrgChoose` | `/chon-co-so` | PASS | Live vòng 19 PASS: `/chon-co-so` hiện cơ sở hiện tại của tài khoản và ghi trung thực hệ thống chỉ trả một cơ sở nên không có lựa chọn khác để chuyển đổi, không giả nút chuyển |
| 45 | `Home/SwithOrg` | `POST /api/auth/switch-org` | PASS | **PASS theo chốt parent vòng 20, không còn nằm trong 2 PARTIAL còn lại.** Căn cứ ghi trung thực: endpoint BaseAPI `SwithOrg` đã deploy thật vòng 19 S1 (probe không token 401 đúng thiết kế, có trong swagger), trang chọn cơ sở live vòng 19 hiện đúng một cơ sở cho tài khoản demo nên không có cơ sở đích để bấm chuyển/khôi phục và POST chuyển cơ sở chưa được gửi trong lượt live đó; vòng 19 S4 đã sửa tên cơ sở hiện tại. Không tuyên bố đã chứng minh chuyển hai cơ sở thật trên live — giới hạn một cơ sở của tài khoản demo ghi ở residual |
| 46 | `Home/MessageBox` | `/thong-bao` | PASS | Hộp tin nhắn |
| 47 | `Login/Index` | `/login`, `POST /api/auth/login` | PASS | Đăng nhập qua hệ thống gốc, phiên có trần tuyệt đối 12 giờ và fail-closed mốc hỏng (vòng 2 S1); kiểm tra live chỉ dùng đúng mật khẩu đã xác minh, tối đa một lần đăng nhập, sai một lần là dừng điều tra |
| 48 | `Login/UALogin` | `GET /api/auth/sso-adopt` | PASS | Nhận phiên đăng nhập một lần từ cổng SSO; không ghi mã truy cập vào tài liệu |

## Tổng kết ma trận vòng 20

| Trạng thái | Số mục | Tỉ lệ trên mẫu số hiệu dụng 47 |
|---|---:|---:|
| PASS | 45 | 95,7% |
| PARTIAL (mục 5 toàn văn hồ sơ, mục 35 `UpdateUserRole`; vòng 20 đóng bằng live) | 2 | 4,3% |
| MISSING | 0 | 0% |
| **Tổng hiệu dụng** | **47** | **100%** |
| LOẠI TRỪ (mục 9 DCWriter, ngoài mẫu số hiệu dụng, không ghi PASS) | 1 | — |
| Tổng ma trận gốc | 48 | — |

- Đây là **vòng review 20/100**; 48 là số mục gốc, 47 là mẫu số hiệu dụng,
  20 là số vòng — tách bạch cả ba. Tiến độ theo chốt parent là **45/47**.
- 2 PARTIAL còn lại không tự nâng PASS trong tài liệu này: mục 5 chưa có
  bằng chứng BFF toàn văn được gọi và hiển thị toàn văn thật; mục 35 chưa có
  bằng chứng POST ghi vai trò. Cả hai đóng bằng live vòng 20 của web-checker,
  kèm bằng chứng từng mục, rồi mới xét nâng ở vòng sau.
- Hồi quy live vòng 19 đã xác minh Shell mẫu 3 trên 23 màn máy tính + điện
  thoại (46/46: HTTP 200, tràn ngang 0, lỗi console 0, không thanh bên, menu
  ngang, nội dung full màn hình), gồm trang chấm điểm không tràn ngang;
  counts hệ thống không đổi, 0 POST ghi ngoài ZZFAKE (thực tế không POST ghi
  nào được gửi), đăng nhập đúng một lần. Đây là bằng chứng của vòng 19,
  không thay thế live vòng 20 cho 2 PARTIAL.
- Chưa đạt điều kiện xóa Web MVC: còn 2 PARTIAL chờ live vòng 20 và mới ở
  vòng 20/100.
- Thao tác ghi khi kiểm tra live phải ghi có kiểm soát, đảo ngược được, chỉ
  trên dữ liệu ZZFAKE theo chốt hiện hành, hoặc kiểm tra bằng dữ liệu không
  hợp lệ trước khi lưu; đăng nhập live tối đa một lần với đúng mật khẩu đã
  xác minh (mật khẩu trích runtime, băm MD5 bằng `md5sum`, không ghi giá trị
  vào tài liệu), sai một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)

1. **Live vòng 20 đóng mục 5 toàn văn hồ sơ** (việc của web-checker, điều
   kiện để xét nâng PASS): bật tạm EMR.API, đăng nhập đúng một lần, bấm nút
   "Xem" của một dòng văn bản thật trong cây bệnh án (không bấm dòng bảng)
   rồi link "Xem toàn văn hồ sơ", chứng minh BFF `GET /api/qc/toan-van-ho-so`
   được gọi và trả toàn văn thật đã làm sạch nội dung, đúng quyền xem, hiển
   thị máy tính + điện thoại, ảnh chụp sau đăng nhập; tắt EMR.API và khôi
   phục danh sách shed sau vòng như vòng 19.
2. **Live vòng 20 đóng mục 35 `UpdateUserRole`** (phần ghi mục 31 đi kèm):
   ghi vai trò có kiểm soát chỉ trên tài khoản ZZFAKE theo chốt parent (gán
   một vai trò thường cho tài khoản ZZFAKE rồi gỡ khôi phục, hoặc vai trò
   ZZFAKE đúng tổ chức phiên nếu parent seed), đối chiếu vai trò sau ghi và
   sau khôi phục, counts `Sys_UserRole` trước/giữa/cuối, xác nhận hai bước
   trên giao diện; không ghi lên tài khoản thật. An toàn ghi vai trò ZZFAKE
   đã code vòng 19 S3 ở mức mã nguồn, chờ chứng minh live này.
3. Mục 45 `SwithOrg` đã PASS theo chốt parent và không còn trong 2 PARTIAL;
   giới hạn còn lại ghi trung thực: tài khoản demo hiện chỉ có một cơ sở nên
   chưa chứng minh chuyển/khôi phục giữa hai cơ sở thật trên live. Nếu sau
   này có liên kết nhân viên ZZFAKE ở cơ sở thứ hai, web-checker nên bổ sung
   bằng chứng chuyển thật ở một vòng sau, nhưng không mở lại PARTIAL trừ khi
   parent chốt khác.
4. Mục 9 DCWriter đã LOẠI TRỪ khỏi mẫu số hiệu dụng; không hồi sinh
   ActiveX/Internet Explorer, không mô phỏng giao thức DCWriter. Năng lực
   còn thiếu thật phía sau nó — hiển thị toàn văn chỉ đọc đạt chuẩn ký/khóa
   (phần thuộc mục 5) và soạn thảo web theo mục/trường ở cổng EMR — là việc
   code các vòng sau theo nghiên cứu vòng 18/19, không tính vào mẫu số 47
   của web-mrqc trừ phần toàn văn thuộc mục 5.
5. Kiểm tra bằng trình đọc màn hình thật (screen-reader) vẫn BLOCKED: môi
   trường máy ảo không có NVDA/VoiceOver/Orca, mới có bằng chứng mức mã
   nguồn và guard; không nhận là đã kiểm tra screen-reader thật.
6. Secret phiên cho môi trường staging đã được cấp với độ dài **≥32 ký tự**
   (đủ ngưỡng fail-closed); giá trị bí mật không ghi vào tài liệu này.
   Production vẫn phải cấp secret thật riêng trước khi triển khai, không
   dùng chung secret staging.
7. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–19 (sổ thiếu sót duy nhất,
   hàng đợi kiểm tra, chấm điểm theo phiên bản tiêu chí, chỉ số quá hạn,
   phân tầng rủi ro/lấy mẫu, ba cổng kiểm tra đồng thời/trước xuất viện/
   trước thanh toán, vòng đời tiêu chí/kháng nghị kết quả chấm, cải tiến hệ
   thống, chống tái phạm, quản trị truy cập và nhật ký kiểm toán hồ sơ,
   quản trị chỉ số chất lượng cấp khoa và bệnh viện, đào tạo/chứng nhận năng
   lực người kiểm tra, hiệu chuẩn liên người chấm, toàn vẹn định danh người
   bệnh, đối soát liên thông hồ sơ, chất lượng mã hóa ICD-10 và sẵn sàng
   DRG, quản trị trí tuệ nhân tạo hỗ trợ kiểm tra hồ sơ, ký xác nhận điện
   tử/chữ ký số/đồng ký và giá trị pháp lý hồ sơ bệnh án điện tử, không
   giấy/lưu trữ dài hạn/giữ pháp lý và hủy hồ sơ hết thời hạn, chất lượng hồ
   sơ trước gửi giám định BHYT/đối soát/kiểm tra trước gửi, rà soát tử
   vong/biến chứng và vòng học hỏi an toàn người bệnh, quản trị khép kín kết
   quả cận lâm sàng, hiển thị toàn văn chỉ đọc/soạn thảo web thay DCWriter ở
   cổng EMR, bằng chứng nghiệm thu bốn tầng và kiểm thử ghi dữ liệu giả lập
   theo nghiên cứu vòng 19) chưa có mã đầy đủ; là hướng phát triển các vòng
   sau, không tính vào mẫu số hiệu dụng 47.
8. Chưa kiểm tra live trong lát S6 này; web-checker vòng 20 phải báo riêng
   kết quả live gồm 2 PARTIAL ở residual 1–2, Shell mẫu 3, phiên đăng nhập
   không hết hạn sớm, giao diện máy tính/điện thoại, số thao tác ghi và ảnh
   chụp sau đăng nhập.
