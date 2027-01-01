# Kiểm kê web-mrqc — vòng review 21/100

- **Nền mã nguồn:** `6e568df35` (đã merge đủ vòng 20: S1–S6 và nghiên cứu),
  nhánh `dot-mrqc-r21-s6`, lát S6 tài liệu.
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-21.md` và guard test mới
  `tests/unit/mrqc-r21-s6-docs-guard.test.ts`. Không sửa mã sản phẩm, không
  chạm `src/**`, không merge, không push, không chạm HO71, không đăng nhập,
  không build.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **47** là **mẫu số hiệu dụng** sau khi loại trừ 1 mục chết tại gốc (mục 9
  DCWriter); **21/100** là số **vòng review**. Ba con số này không liên quan
  nhau, không được đọc gộp.
- **Chốt parent vòng 21: 46/47 mục hiệu dụng PASS, còn đúng 1 PARTIAL** là
  mục 5 toàn văn hồ sơ (`MedicalCenter/PreView`). Mục 35
  `SysUser/UpdateUserRole` chuyển PARTIAL → PASS theo chốt parent (phần ghi của mục 31
  `SysUser/Roles` đi kèm mục 35 nay đóng cùng mục 35). Tài liệu
  này **không tự nâng PASS** cho mục 5: mục 5 chỉ xét nâng khi có đủ bằng
  chứng live EMR.API cổng **5335** theo kế hoạch ở residual 1.
- **Tài liệu đối chiếu:** `docs/kiem-ke-vong-20.md` (ma trận vòng 20: 45 PASS
  + 2 PARTIAL + 0 MISSING + 1 LOẠI TRỪ trên mẫu số hiệu dụng 47) và
  `docs/round20-research.md`. Tài liệu này giữ nguyên ma trận vòng 20, chỉ
  cập nhật chuyển trạng thái mục 35 và ghi chú mục 5/31, không viết lại phần
  kiểm kê gốc.

## Chuyển trạng thái từ vòng 20 sang vòng 21

| Mục | Vòng 20 | Vòng 21 | Căn cứ |
|---|---|---|---|
| 5 `MedicalCenter/PreView` (toàn văn hồ sơ) | PARTIAL | **PARTIAL** | Mã toàn văn đã siết ở vòng 20 S1 (làm sạch chặn entity/dấu phân cách, lỗi EMR tiếng Việt rõ, hết rỗng giả, guard `mrqc-r20-s1-toan-van`), nhưng chưa có bằng chứng live BFF toàn văn được gọi và hiển thị toàn văn thật qua EMR.API 5335 tại nền này — giữ PARTIAL duy nhất, đóng bằng kế hoạch live ở residual 1 |
| 35 `SysUser/UpdateUserRole` | PARTIAL | PASS | PASS theo chốt parent vòng 21; vòng 20 S2 tuần tự hóa ghi vai trò, chống thành công giả phía client, guard `mrqc-r20-s2-user-role-write-safety`; chi tiết live ghi có kiểm soát thuộc báo cáo web-checker/parent, không bịa số liệu live trong tài liệu này |
| 31 `SysUser/Roles` | PASS | PASS | Trạng thái không đổi; ghi chú cập nhật: phần ghi đi kèm mục 35 nay đã đóng cùng mục 35 |

Ngoài mục 35, **47/48 dòng ma trận giữ nguyên trạng thái như vòng 20**
(kể cả mục 5 PARTIAL và mục 9 LOẠI TRỪ); guard vòng 21 kiểm chứng từng mục
khớp vòng 20 và chỉ cho phép đúng một chuyển trạng thái này. Kết quả:
45 PASS vòng 20 + 1 mục chuyển PASS (35) = **46 PASS**; PARTIAL còn 1
(mục 5); MISSING 0; LOẠI TRỪ 1. Tổng ma trận gốc 48, mẫu số hiệu dụng 47,
tiến độ **46/47**.

Mục 9 `MedicalCenter/MoreHandleDCWriterServicePage` (DCWriter) giữ nguyên
**LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê duyệt parent từ vòng 19 (action
gốc chết tại gốc, căn cứ `docs/round18-research.md`, tiền lệ 56 route chết
tại gốc của web-base-hosp được người dùng ký duyệt loại bỏ ngày 25/12/2026),
**không ghi PASS**, không hồi sinh ActiveX/Internet Explorer, không mô phỏng
lại giao thức DCWriter. Nhu cầu đọc toàn văn thuộc mục 5; soạn thảo văn bản
bệnh án thuộc cổng EMR.

## Đếm thật tại nền `6e568df35` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 26 |
| API | `find src/app/api -name route.ts \| wc -l` | 39 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 289 |
| Tài liệu | `ls docs/ \| wc -l` | 41 |

Guard của lát này là tệp unit thứ 290 và tài liệu này là tệp `docs/` thứ 42
sau khi thêm; số tại nền vẫn ghi như trên để đối chiếu được. So với nền vòng
20 (26 trang, 39 API, 282 unit, 39 tài liệu): số trang và API không đổi,
thêm 7 unit và 2 tài liệu từ các lát vòng 20 (S1 toàn văn, S2 ghi vai trò,
S3 a11y, S4 bí mật, S5 CSS, S6 kiểm kê vòng 20, nghiên cứu vòng 20). Đếm mã
không phải bằng chứng live.

## Quy trình sáu bước của vòng 21 (lát S6)

1. **Planning (lập kế hoạch):** rà ma trận vòng 20 tại nền `6e568df35`, đếm
   thật trang/API/unit/docs bằng lệnh đếm ghi ở trên, xác định lát S6 chỉ
   tạo tài liệu vòng 21 và guard, không chạm mã sản phẩm, không đăng
   nhập/build, không chạm HO71.
2. **Review (rà soát kế hoạch):** kiểm tra chuyển trạng thái duy nhất mục 35
   PARTIAL → PASS theo chốt parent, mục 5 giữ PARTIAL vì chưa có bằng chứng
   live EMR.API 5335, mục 9 giữ LOẠI TRỪ; kết luận không mục nào khác được
   đổi trạng thái và mục 5 không tự nâng PASS từ mã nguồn.
3. **Development (thực hiện):** viết tài liệu vòng 21 này với bảng 48 mục đầy
   đủ đánh số tuần tự giữ nguyên vòng 20 (chỉ cập nhật ghi chú mục 5/31/35),
   bảng chuyển trạng thái, số đếm thật tại nền kèm lệnh đếm, residual trung
   thực, kế hoạch đóng mục 5 bằng bằng chứng live EMR.API 5335 và guard test
   `mrqc-r21-s6-docs-guard` khóa tổng 46 PASS + 1 PARTIAL + 0 MISSING + 1
   LOẠI TRỪ, mẫu số hiệu dụng 47, đúng 1 PARTIAL là mục 5, mục 9 LOẠI TRỪ
   không PASS và từng mục còn lại khớp vòng 20.
4. **Testing (kiểm thử):** chạy guard vòng 21 cùng guard vòng 20 bằng
   vitest, ghi kết quả thật vào báo cáo lát; shim thư viện dùng chung nếu
   cần cho vitest chạy được và gỡ shim trước commit, không commit
   `node_modules/` hay `.env.local`.
5. **Review (rà soát lại):** tự kiểm tra tổng trạng thái bằng 48 (46 PASS +
   1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ), mẫu số hiệu dụng 47 tách bạch với 48
   mục gốc và vòng 21/100, số thứ tự tuần tự 1–48, số đếm khớp cây mã tại
   nền, tiếng Việt có dấu đầy đủ, không chữ Hán, tồn đọng chuyển vòng sau
   đầy đủ và không ghi giá trị bí mật nào vào tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent kiểm
   tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review thật, ma
   trận hiệu dụng đạt 100% và parent xác minh — vòng 21/100, còn 1 PARTIAL
   chờ live EMR.API 5335, chưa tới điều kiện đó.

## Ma trận 48 mục tại vòng 21 (mẫu số hiệu dụng 47, chốt parent 46/47)

Định nghĩa trạng thái giữ nguyên các vòng trước: PASS là có tương đương
Next.js nối dữ liệu thật và đã có bằng chứng tương ứng (mức mã nguồn cho các
mục cũ, live vòng 19 cho 7 mục, chốt parent cho mục 45 với giới hạn ghi rõ
và cho mục 35 ở vòng 21); PARTIAL là tương đương một phần, chưa đủ bằng
chứng live cho phần còn lại; MISSING là chưa có tương đương đã xác minh;
LOẠI TRỪ là action gốc chết tại gốc, được parent phê duyệt loại khỏi ma
trận hiệu dụng, không tính PASS và không tính vào mẫu số hiệu dụng.

| 1 | `Apply/Index` | `/don-xin` | PASS | Trang danh sách đơn xin bệnh án |
| 2 | `Apply/GetBlApplyList` | `GET /api/qc/don-xin` | PASS | Lọc trạng thái/khoảng ngày như gốc |
| 3 | `Apply/ApprovalApply` | `POST /api/qc/don-xin/phe-duyet` | PASS | Phê duyệt rồi cập nhật trạng thái, đúng luồng gốc; là thao tác ghi, vòng live phải kiểm tra ghi có kiểm soát, không ghi bừa |
| 4 | `MedicalCenter/Index` | `/ho-so` | PASS | Trang trung tâm kiểm soát chất lượng |
| 5 | `MedicalCenter/PreView` | `/ho-so/xem-truoc`, `GET /api/qc/toan-van-ho-so` | PARTIAL | Vòng 18 S5 nối đọc toàn văn qua EMR.API `GetRecordContent`, vòng 20 S1 siết làm sạch toàn văn (chặn entity/dấu phân cách), lỗi EMR tiếng Việt rõ, hết rỗng giả; nhưng tại nền vòng 21 vẫn **chưa có bằng chứng live BFF `GET /api/qc/toan-van-ho-so` được gọi và hiển thị toàn văn thật qua EMR.API cổng 5335** — **giữ PARTIAL, là PARTIAL duy nhất còn lại**, đóng bằng kế hoạch bằng chứng live EMR.API 5335 ở residual 1, không tự nâng PASS trước bằng chứng live đó |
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
| 31 | `SysUser/Roles` | Phần vai trò trong `/nguoi-dung/[account]`, `GET/POST /api/nguoi-dung/[account]/vai-tro` | PASS | Live vòng 19 PASS phần đọc/hiển thị vai trò; phần ghi đi kèm mục 35 nay đã đóng cùng mục 35 theo chốt parent vòng 21 (vòng 20 S2 tuần tự hóa ghi vai trò, chống thành công giả phía client) |
| 32 | `SysUser/Selector` | `/nguoi-dung/chon` | PASS | Live vòng 19 PASS: `/nguoi-dung/chon` máy tính + điện thoại, cây tổ chức thật, chọn người dùng và nút xác nhận lựa chọn hiện đúng, tràn ngang 0 |
| 33 | `SysUser/GetPagintionGridJson` | `GET /api/nguoi-dung` | PASS | Bảng người dùng phân trang (tên gốc `Pagintion` giữ nguyên văn) |
| 34 | `SysUser/GetSysUserSelectorTree` | Cây chọn người dùng qua `POST /api/sso-admin` (`src/lib/user-selector.ts`) | PASS | Live vòng 19 PASS: `GetSysUserSelectorTree` qua BFF trả 200, cây 3 node đúng cấu trúc id/parentId/text/value/code/checkstate |
| 35 | `SysUser/UpdateUserRole` | `POST /api/nguoi-dung/[account]/vai-tro` | PASS | **PASS theo chốt parent vòng 21** (vòng 20 còn PARTIAL vì chưa gửi POST ghi nào): vòng 20 S2 đã tuần tự hóa ghi vai trò và chống thành công giả phía client, kèm guard `mrqc-r20-s2-user-role-write-safety`; chi tiết bằng chứng live ghi có kiểm soát thuộc báo cáo web-checker/parent, tài liệu này không tự bịa số liệu live và không ghi lên tài khoản thật |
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

## Tổng kết ma trận vòng 21

| Trạng thái | Số mục | Tỉ lệ trên mẫu số hiệu dụng 47 |
|---|---:|---:|
| PASS | 46 | 97,9% |
| PARTIAL (mục 5 toàn văn hồ sơ; đóng bằng bằng chứng live EMR.API 5335) | 1 | 2,1% |
| MISSING | 0 | 0% |
| **Tổng hiệu dụng** | **47** | **100%** |
| LOẠI TRỪ (mục 9 DCWriter, ngoài mẫu số hiệu dụng, không ghi PASS) | 1 | — |
| Tổng ma trận gốc | 48 | — |

- Đây là **vòng review 21/100**; 48 là số mục gốc, 47 là mẫu số hiệu dụng,
  21 là số vòng — tách bạch cả ba. Tiến độ theo chốt parent là **46/47**.
- PARTIAL duy nhất còn lại là mục 5: chưa có bằng chứng live BFF toàn văn
  được gọi và hiển thị toàn văn thật qua EMR.API 5335. Không tự nâng PASS
  trong tài liệu này; chỉ xét nâng sau khi web-checker báo đủ bằng chứng
  theo residual 1 và parent xác minh.
- Chưa đạt điều kiện xóa Web MVC: còn 1 PARTIAL chờ live và mới ở vòng
  21/100.
- Thao tác ghi khi kiểm tra live phải ghi có kiểm soát, đảo ngược được, chỉ
  trên dữ liệu ZZFAKE theo chốt hiện hành, hoặc kiểm tra bằng dữ liệu không
  hợp lệ trước khi lưu; đăng nhập live tối đa một lần với đúng mật khẩu đã
  xác minh (mật khẩu trích runtime, băm MD5 bằng `md5sum`, không ghi giá trị
  vào tài liệu), sai một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)

1. **Kế hoạch đóng mục 5 toàn văn hồ sơ bằng bằng chứng live EMR.API 5335**
   (việc của web-checker, điều kiện duy nhất để xét nâng PASS mục 5, qua đó
   ma trận hiệu dụng đạt 47/47):
   - Bật tạm EMR.API ở cổng **5335** đúng cấu hình BFF đang trỏ tới, ghi lại
     trạng thái dịch vụ trước/sau; chỉ bật trong lượt kiểm tra, tắt và khôi
     phục danh sách shed sau vòng như vòng 19, không để chạy thường trực
     ngoài chốt của parent.
   - Đăng nhập đúng một lần bằng mật khẩu đã xác minh (băm MD5 bằng
     `md5sum`, không ghi giá trị vào báo cáo), sai một lần là dừng điều tra,
     không thử lại.
   - Mở một hồ sơ thật trong cây bệnh án, bấm nút "Xem" của dòng văn bản
     (không bấm dòng bảng như lỗi driver vòng 19) rồi link "Xem toàn văn hồ
     sơ"; chứng minh BFF `GET /api/qc/toan-van-ho-so` thật sự được gọi, trả
     200 và hiển thị toàn văn thật (không rỗng, không dữ liệu giả) đã làm
     sạch nội dung theo vòng 20 S1, đúng tổ chức của phiên.
   - Kiểm tra quyền xem: thiếu phiên bị chặn 401, mã văn bản ngoài tổ chức
     phiên không đọc được; không lộ đường dẫn file trên đĩa hay meta thừa.
   - Hiển thị máy tính + điện thoại (Shell mẫu 3, tràn ngang 0, lỗi console
     0), ảnh chụp sau đăng nhập; counts hệ thống không đổi, 0 POST ghi
     ngoài ZZFAKE (lượt này kỳ vọng 0 POST ghi).
   - Ca âm tính: khi EMR.API 5335 tắt/lỗi, giao diện báo lỗi tiếng Việt rõ
     ràng, không hiện toàn văn rỗng giả như thành công.
   - Tiêu chí nâng: đủ mọi bằng chứng trên trong cùng một lượt live thì
     parent xét mục 5 PARTIAL → PASS ở vòng kế tiếp; thiếu bất kỳ bằng chứng
     nào thì giữ PARTIAL và ghi rõ phần thiếu, không nâng từng phần.
2. Mục 35 `UpdateUserRole` đã PASS theo chốt parent vòng 21 và không còn
   PARTIAL; các vòng sau chỉ hồi quy ghi vai trò có kiểm soát trên tài khoản ZZFAKE,
   không ghi lên tài khoản thật, không mở lại PARTIAL trừ khi parent
   chốt khác.
3. Mục 45 `SwithOrg` đã PASS theo chốt parent từ vòng 20; giới hạn còn lại
   ghi trung thực: tài khoản demo hiện chỉ có một cơ sở nên chưa chứng minh
   chuyển/khôi phục giữa hai cơ sở thật trên live. Nếu sau này có liên kết
   nhân viên ZZFAKE ở cơ sở thứ hai, web-checker nên bổ sung bằng chứng
   chuyển thật ở một vòng sau, nhưng không mở lại PARTIAL trừ khi parent
   chốt khác.
4. Mục 9 DCWriter đã LOẠI TRỪ khỏi mẫu số hiệu dụng; không hồi sinh
   ActiveX/Internet Explorer, không mô phỏng giao thức DCWriter. Năng lực
   còn thiếu thật phía sau nó — hiển thị toàn văn chỉ đọc đạt chuẩn ký/khóa
   (phần thuộc mục 5) và soạn thảo web theo mục/trường ở cổng EMR — là việc
   code các vòng sau theo nghiên cứu vòng 18–20, không tính vào mẫu số 47
   của web-mrqc trừ phần toàn văn thuộc mục 5.
5. Kiểm tra bằng trình đọc màn hình thật (screen-reader) vẫn BLOCKED: môi
   trường máy ảo không có NVDA/VoiceOver/Orca, mới có bằng chứng mức mã
   nguồn và guard; không nhận là đã kiểm tra screen-reader thật.
6. Secret phiên cho môi trường staging đã được cấp với độ dài **≥32 ký tự**
   (đủ ngưỡng fail-closed); giá trị bí mật không ghi vào tài liệu này.
   Production vẫn phải cấp secret thật riêng trước khi triển khai, không
   dùng chung secret staging.
7. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–20 (sổ thiếu sót duy nhất,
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
   quả cận lâm sàng, phân quyền vai trò và xem toàn văn có kiểm soát theo
   nghiên cứu vòng 20, hiển thị toàn văn chỉ đọc/soạn thảo web thay DCWriter
   ở cổng EMR, bằng chứng nghiệm thu bốn tầng và kiểm thử ghi dữ liệu giả
   lập) chưa có mã đầy đủ; là hướng phát triển các vòng sau, không tính vào
   mẫu số hiệu dụng 47.
8. Chưa kiểm tra live trong lát S6 này; web-checker vòng 21 phải báo riêng
   kết quả live gồm mục 5 theo residual 1 (EMR.API 5335), Shell mẫu 3,
   phiên đăng nhập không hết hạn sớm, giao diện máy tính/điện thoại, số
   thao tác ghi và ảnh chụp sau đăng nhập.
