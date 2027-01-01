# Kiểm kê web-mrqc — vòng review 19/100

- **Nền mã nguồn:** `283bb1b24` (đã merge đủ vòng 18: S1–S6 và nghiên cứu),
  nhánh `dot-mrqc-r19-s6`, lát S6 tài liệu.
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-19.md` và guard test mới
  `tests/unit/mrqc-r19-s6-docs-guard.test.ts`. Không sửa mã sản phẩm, không
  chạm `src/**`, không merge, không push, không chạm HO71.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **19/100** là số **vòng review**; **47** là **mẫu số hiệu dụng** sau khi
  loại trừ 1 mục chết tại gốc (mục 9 DCWriter, xem dưới). Ba con số này
  không liên quan nhau, không được đọc gộp. PASS ở đây là **PASS mức mã
  nguồn**, chưa phải PASS live của vòng 19 — kiểm tra live thuộc lát
  web-checker riêng, báo riêng, không suy diễn từ tài liệu này.
- **Tài liệu vòng trước:** `docs/kiem-ke-vong-1.md` đến
  `docs/kiem-ke-vong-17.md` (kiểm kê vòng 1–17; vòng 18 không có file kiểm
  kê riêng, chỉ có `docs/doi-chieu-muc-30-43-vong-18.md` và
  `docs/round18-research.md`), `docs/round1-research.md` đến
  `docs/round18-research.md` (nghiên cứu). Tài liệu này cập nhật trạng thái
  tại vòng 19, không viết lại phần kiểm kê gốc.

## Hai quyết định trạng thái của vòng 19

1. **Mục 9 DCWriter: LOẠI TRỪ khỏi ma trận hiệu dụng, không ghi PASS.**
   Theo phê duyệt parent tại vòng 19, trên căn cứ nghiên cứu vòng 18
   (`docs/round18-research.md` mục 6): `MoreHandleDCWriterServicePage` ở gốc
   chỉ là stub trả lỗi tường minh, không có chức năng để sao chép;
   DCSoft.Writer dựa trên ActiveX/Internet Explorer đã hết vòng đời ở cả
   máy chủ và trình duyệt. Đây là route chết tại gốc, áp tiền lệ 56 route
   chết của web-base-hosp đã được người dùng ký duyệt loại bỏ ngày
   25/12/2026. Mẫu số hiệu dụng giảm 48 → **47**. Loại trừ không phải hoàn
   thành chức năng: nhu cầu đọc toàn văn văn bản bệnh án vẫn thuộc mục 5
   (đang PARTIAL, chờ live), soạn thảo văn bản bệnh án thuộc cổng EMR,
   không đặt vào cổng kiểm soát chất lượng và không mô phỏng lại giao thức
   DCWriter.
2. **10 mục PARTIAL/MISSING giữ nguyên trạng thái, chờ bằng chứng live
   vòng 19, không tự nâng PASS.** Vòng 18 đã code cả 10 mục ở mức mã nguồn
   (S1 mục 32, 34; S2 mục 31, 35; S3 mục 44, 45; S4 mục 38; S5 mục 5; S6
   mục 30, 43), nhưng lát S6 vòng 19 không có bằng chứng live nên trạng
   thái giữ đúng như vòng 17/18: 6 PARTIAL (mục 5, 30, 31, 38, 43, 44) và
   4 MISSING (mục 32, 34, 35, 45). Chỉ web-checker vòng 19 chạy web thật
   mới được đề xuất nâng trạng thái ở vòng sau, kèm bằng chứng từng mục.

## Đếm thật tại nền `283bb1b24` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 26 |
| API | `find src/app/api -name route.ts \| wc -l` | 39 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 275 |
| Tài liệu | `ls docs/ \| wc -l` | 36 |

Guard của lát này là tệp unit thứ 276 và tài liệu này là tệp `docs/` thứ 37
sau khi thêm; số tại nền vẫn ghi như trên để đối chiếu được. So với nền vòng
17 (24 trang, 35 API, 261 unit, 32 tài liệu), vòng 17–18 thêm 2 trang
(`/nguoi-dung/chon`, `/thong-tin-ca-nhan`), 4 API (vai trò người dùng,
chuyển cơ sở, clients-data, toàn văn hồ sơ) cùng guard và tài liệu đi kèm —
đó là mã của 10 mục chờ live ở trên, không phải bằng chứng live.

## Quy trình sáu bước của vòng 19

1. **Planning (lập kế hoạch):** rà lại ma trận 48 mục vòng 17 tại nền mới,
   đếm thật trang/API/unit/docs bằng lệnh đếm ghi ở trên, xác định lát S6
   chỉ tạo tài liệu vòng 19 và guard, không chạm mã sản phẩm.
2. **Review (rà soát kế hoạch):** đối chiếu từng lát vòng 18 đã merge (S1
   cây chọn người dùng mục 32, 34; S2 gán/đổi vai trò mục 31, 35; S3 chuyển
   cơ sở mục 44, 45; S4 `itemDetails` mục 38; S5 toàn văn hồ sơ mục 5; S6
   thông tin cá nhân mục 30 và chỉ số QC thật mục 43; nghiên cứu đóng mục 9
   DCWriter) với cây mã tại nền: các trang/API mới có thật (đếm ở trên),
   `src/lib/blocked.ts` chỉ còn mục `dcsoft`. Kết luận: mã vòng 18 có thật
   nhưng chưa có bằng chứng live vòng 19 trong lát này, nên 10 mục giữ
   trạng thái PARTIAL/MISSING; riêng mục 9 đổi BLOCKED → LOẠI TRỪ theo phê
   duyệt parent, mẫu số hiệu dụng 47, không ghi PASS.
3. **Development (thực hiện):** viết tài liệu vòng 19 này với bảng 48 mục
   đầy đủ đánh số tuần tự, số đếm thật tại nền kèm lệnh đếm, residual trung
   thực và guard test `mrqc-r19-s6-docs-guard` khóa tổng trạng thái, mẫu số
   hiệu dụng 47, mục 9 LOẠI TRỪ không PASS và 10 mục chờ live khớp trạng
   thái vòng 17.
4. **Testing (kiểm thử):** chạy guard vòng 19 cùng guard vòng 17 bằng
   vitest, ghi kết quả thật vào báo cáo lát.
5. **Review (rà soát lại):** tự kiểm tra tổng trạng thái bằng 48 (37 PASS +
   6 PARTIAL + 4 MISSING + 1 LOẠI TRỪ), mẫu số hiệu dụng 47 tách bạch với
   48 mục gốc và vòng 19/100, số thứ tự tuần tự 1–48, số đếm khớp cây mã
   tại nền, tiếng Việt có dấu đầy đủ, không chữ Hán, tồn đọng chuyển vòng
   sau đầy đủ và không ghi giá trị bí mật nào vào tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent kiểm
   tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review thật, ma
   trận hiệu dụng đạt 100% và parent xác minh — vòng 19/100, còn 10 mục chờ
   live, chưa tới điều kiện đó.

## Thay đổi từ vòng 17/18 sang vòng 19

| Lát vòng 18 | Nội dung đã merge | Ảnh hưởng lên ma trận tại vòng 19 |
|---|---|---|
| S1 | Cây chọn người dùng `SysUser/Selector` + `GetSysUserSelectorTree` (mục 32, 34), trang `/nguoi-dung/chon` | Có mã, giữ MISSING chờ bằng chứng live vòng 19 |
| S2 | Gán/đổi vai trò người dùng (mục 35 `UpdateUserRole` + phần ghi mục 31 `Roles`), `POST /api/nguoi-dung/[account]/vai-tro` | Có mã, giữ PARTIAL/MISSING chờ live ghi có kiểm soát |
| S3 | Chuyển cơ sở thật `UserOrgChoose`/`SwithOrg` (mục 44, 45), `POST /api/auth/switch-org` | Có mã, giữ PARTIAL/MISSING chờ live |
| S4 | `itemDetails` ClientsData qua `GetItemDetailsList` (mục 38), `GET /api/qc/clients-data` | Có mã, giữ PARTIAL chờ live |
| S5 | Xem toàn văn hồ sơ `MedicalCenter/PreView` qua EMR.API `GetRecordContent` (mục 5), `GET /api/qc/toan-van-ho-so` | Có mã, giữ PARTIAL chờ live toàn văn thật |
| S6 | Thông tin cá nhân mục 30 (`/thong-tin-ca-nhan`) + chỉ số QC thật mục 43 `Home/Default` | Có mã, giữ PARTIAL chờ live |
| Nghiên cứu | Đóng mục 9 DCWriter bằng loại trừ endpoint chết tại gốc | Parent phê duyệt tại vòng 19: mục 9 LOẠI TRỪ, mẫu số hiệu dụng 47, không ghi PASS |

## Ma trận 48 mục tại vòng 19 (mẫu số hiệu dụng 47)

Định nghĩa trạng thái giữ nguyên vòng 1, thêm LOẠI TRỪ: PASS là có tương
đương Next.js nối dữ liệu thật ở mức mã nguồn; PARTIAL là tương đương một
phần hoặc đã có mã vòng 18 nhưng chưa có bằng chứng live; MISSING là chưa
có tương đương đã xác minh live; LOẠI TRỪ là action gốc chết tại gốc, được
parent phê duyệt loại khỏi ma trận hiệu dụng, không tính PASS và không tính
vào mẫu số hiệu dụng.

| 1 | `Apply/Index` | `/don-xin` | PASS | Trang danh sách đơn xin bệnh án |
| 2 | `Apply/GetBlApplyList` | `GET /api/qc/don-xin` | PASS | Lọc trạng thái/khoảng ngày như gốc |
| 3 | `Apply/ApprovalApply` | `POST /api/qc/don-xin/phe-duyet` | PASS | Phê duyệt rồi cập nhật trạng thái, đúng luồng gốc; là thao tác ghi, vòng live phải kiểm tra ghi có kiểm soát, không ghi bừa |
| 4 | `MedicalCenter/Index` | `/ho-so` | PASS | Trang trung tâm kiểm soát chất lượng |
| 5 | `MedicalCenter/PreView` | `/ho-so/xem-truoc`, `GET /api/qc/toan-van-ho-so` | PARTIAL | Vòng 18 S5 đã nối đọc toàn văn qua EMR.API `GetRecordContent` ở mức mã nguồn (gỡ `mrqc-full-preview` khỏi `src/lib/blocked.ts`); **giữ PARTIAL chờ bằng chứng live vòng 19** (toàn văn thật, làm sạch nội dung, quyền xem, máy tính/điện thoại), không tự nâng PASS |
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
| 30 | `SysUser/PersonalInfo` | `/thong-tin-ca-nhan`, `/nguoi-dung/[account]` | PARTIAL | Vòng 18 S6 đã thêm trang thông tin cá nhân của chính tài khoản đăng nhập, dữ liệu thật ở mức mã nguồn (`docs/doi-chieu-muc-30-43-vong-18.md`); **giữ PARTIAL chờ bằng chứng live vòng 19**, không tự nâng PASS |
| 31 | `SysUser/Roles` | Phần vai trò trong `/nguoi-dung/[account]`, `GET/POST /api/nguoi-dung/[account]/vai-tro` | PARTIAL | Vòng 18 S2 đã thêm phần ghi gán/đổi vai trò ở mức mã nguồn; **giữ PARTIAL chờ bằng chứng live vòng 19** (ghi có kiểm soát, đảo ngược được), không tự nâng PASS |
| 32 | `SysUser/Selector` | `/nguoi-dung/chon` | MISSING | Vòng 18 S1 đã thêm giao diện chọn người dùng theo cây tổ chức ở mức mã nguồn; **giữ MISSING chờ bằng chứng live vòng 19** (cây thật, chọn đúng người), không tự nâng PASS |
| 33 | `SysUser/GetPagintionGridJson` | `GET /api/nguoi-dung` | PASS | Bảng người dùng phân trang (tên gốc `Pagintion` giữ nguyên văn) |
| 34 | `SysUser/GetSysUserSelectorTree` | Cây chọn người dùng qua `POST /api/sso-admin` (`src/lib/user-selector.ts`) | MISSING | Vòng 18 S1 đã nối cây chọn người dùng ở mức mã nguồn; **giữ MISSING chờ bằng chứng live vòng 19**, không tự nâng PASS |
| 35 | `SysUser/UpdateUserRole` | `POST /api/nguoi-dung/[account]/vai-tro` | MISSING | Vòng 18 S2 đã thêm thao tác ghi gán/đổi vai trò ở mức mã nguồn; **giữ MISSING chờ bằng chứng live vòng 19** (ghi có kiểm soát, đảo ngược được, đối chiếu vai trò sau ghi), không tự nâng PASS |
| 36 | `ClientsData/GetModuleDataJson` | `GET /api/menu` | PASS | Menu theo ứng dụng/quyền |
| 37 | `ClientsData/GetClientsDataJson` | — (tương đương) | PASS | Gốc trả đối tượng rỗng, không có dữ liệu đồng bộ; không cần route |
| 38 | `ClientsData/GetAsyncClientsDataJson` | `GET /api/qc/clients-data`, nhãn trạng thái trong `/don-xin` | PARTIAL | Vòng 18 S4 đã nối `itemDetails` qua `GetItemDetailsList` ở mức mã nguồn; **giữ PARTIAL chờ bằng chứng live vòng 19** (dữ liệu thật khớp gốc), không tự nâng PASS |
| 39 | `Error/HttpError` | `src/app/error.tsx` | PASS | Trang lỗi thân thiện, không lộ chi tiết kỹ thuật |
| 40 | `Error/NotFound` | `src/app/not-found.tsx` | PASS | Trang không tìm thấy |
| 41 | `Error/Forbidden` | Dùng chung giao diện lỗi | PASS | Chưa có trang 403 riêng; dùng chung giao diện lỗi |
| 42 | `Home/Index` | `/` | PASS | Khung trang chủ/tổng quan |
| 43 | `Home/Default` | `/`, khối chỉ số kiểm soát chất lượng dữ liệu thật | PARTIAL | Vòng 18 S6 đã đối chiếu từng khối trang trình diễn gốc và thay bằng chỉ số QC dữ liệu thật ở mức mã nguồn, không chép chỉ số cứng/ngẫu nhiên (`docs/doi-chieu-muc-30-43-vong-18.md`); **giữ PARTIAL chờ bằng chứng live vòng 19** (số khớp hệ thống gốc khi tải), không tự nâng PASS |
| 44 | `Home/UserOrgChoose` | `/chon-co-so` | PARTIAL | Vòng 18 S3 đã thêm danh sách cơ sở và chuyển cơ sở thật ở mức mã nguồn; **giữ PARTIAL chờ bằng chứng live vòng 19** (nhiều cơ sở, phiên sau chuyển), không tự nâng PASS |
| 45 | `Home/SwithOrg` | `POST /api/auth/switch-org` | MISSING | Vòng 18 S3 đã thêm thao tác chuyển cơ sở phía Next.js ở mức mã nguồn (tên gốc `SwithOrg` giữ nguyên văn); **giữ MISSING chờ bằng chứng live vòng 19**, không tự nâng PASS |
| 46 | `Home/MessageBox` | `/thong-bao` | PASS | Hộp tin nhắn |
| 47 | `Login/Index` | `/login`, `POST /api/auth/login` | PASS | Đăng nhập qua hệ thống gốc, phiên có trần tuyệt đối 12 giờ và fail-closed mốc hỏng (vòng 2 S1); kiểm tra live chỉ dùng đúng mật khẩu đã xác minh, tối đa một lần đăng nhập, sai một lần là dừng điều tra |
| 48 | `Login/UALogin` | `GET /api/auth/sso-adopt` | PASS | Nhận phiên đăng nhập một lần từ cổng SSO; không ghi mã truy cập vào tài liệu |

## Tổng kết ma trận vòng 19

| Trạng thái | Số mục | Tỉ lệ trên mẫu số hiệu dụng 47 |
|---|---:|---:|
| PASS (mức mã nguồn) | 37 | 78,7% |
| PARTIAL (chờ bằng chứng live vòng 19) | 6 | 12,8% |
| MISSING (chờ bằng chứng live vòng 19) | 4 | 8,5% |
| **Tổng hiệu dụng** | **47** | **100%** |
| LOẠI TRỪ (mục 9 DCWriter, ngoài mẫu số hiệu dụng, không ghi PASS) | 1 | — |
| Tổng ma trận gốc | 48 | — |

- Đây là **vòng review 19/100**; 48 là số mục gốc, 47 là mẫu số hiệu dụng,
  19 là số vòng — tách bạch cả ba.
- Tiến độ thật tại vòng 19 là 37/47 mục hiệu dụng PASS mức mã nguồn; 10 mục
  còn lại đã có mã vòng 18 nhưng chưa có bằng chứng live nên chưa tính
  xong. Không thổi phồng bằng cách nâng PASS từ mã nguồn hay tính loại trừ
  thành hoàn thành.
- Chưa đạt điều kiện xóa Web MVC: còn 6 PARTIAL + 4 MISSING chờ live và mới
  ở vòng 19/100.
- PASS mức mã nguồn không thay thế kiểm tra live. Thao tác ghi (phê duyệt
  đơn xin, gửi tin, lưu điểm, lưu/xóa hạng mục, gán/đổi vai trò, chuyển cơ
  sở) khi kiểm tra live phải ghi có kiểm soát, đảo ngược được, hoặc kiểm
  tra bằng dữ liệu không hợp lệ trước khi lưu; đăng nhập live tối đa một
  lần với đúng mật khẩu đã xác minh, sai một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)

1. **Bằng chứng live vòng 19 cho 10 mục** (việc của web-checker, điều kiện
   để xét nâng trạng thái ở vòng sau): mục 5 toàn văn hồ sơ thật, làm sạch
   nội dung và quyền xem; mục 30 hồ sơ/vai trò/cơ sở của chính tài khoản;
   mục 31, 35 gán/đổi vai trò ghi có kiểm soát, đảo ngược được, đối chiếu
   sau ghi; mục 32, 34 cây chọn người dùng thật, chọn đúng người; mục 38
   `itemDetails` khớp dữ liệu gốc; mục 43 chỉ số QC khớp hệ thống gốc khi
   tải; mục 44, 45 chuyển cơ sở khi có nhiều cơ sở và phiên sau chuyển.
   Kèm ảnh chụp máy tính + điện thoại sau đăng nhập, phiên không hết hạn
   sớm và số thao tác ghi của lượt kiểm tra.
2. Mục 9 DCWriter đã LOẠI TRỪ khỏi mẫu số hiệu dụng theo phê duyệt parent;
   không hồi sinh ActiveX/IE, không mô phỏng giao thức DCWriter. Năng lực
   còn thiếu thật phía sau nó — hiển thị toàn văn chỉ đọc đạt chuẩn ký/khóa
   và soạn thảo web theo mục/trường ở cổng EMR — là việc code các vòng sau
   theo nghiên cứu vòng 18 (P0/P1), không tính vào mẫu số 47 của web-mrqc
   trừ phần toàn văn thuộc mục 5.
3. Tràn ngang trên điện thoại ở trang chấm điểm (`/ho-so/cham-diem`): đã sửa
   ở mức mã nguồn tại lát S2 vòng 9, vẫn chờ web-checker xác minh trên web
   thật tại nền này mới coi là xong.
4. Kiểm tra bằng trình đọc màn hình thật (screen-reader) vẫn BLOCKED: môi
   trường máy ảo không có NVDA/VoiceOver/Orca, mới có bằng chứng mức mã
   nguồn và guard; không nhận là đã kiểm tra screen-reader thật.
5. Shell mẫu 3 (thanh trên xanh đậm, menu ngang, nội dung full màn hình)
   vẫn chờ live-check vòng 19 trên web thật cùng các trang mới vòng 18
   (`/nguoi-dung/chon`, `/thong-tin-ca-nhan`, `/chon-co-so`).
6. Secret phiên cho môi trường staging đã được cấp với độ dài **≥32 ký tự**
   (đủ ngưỡng fail-closed); giá trị bí mật không ghi vào tài liệu này.
   Production vẫn phải cấp secret thật riêng trước khi triển khai, không
   dùng chung secret staging.
7. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–18 (sổ thiếu sót duy nhất,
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
   cổng EMR) chưa có mã đầy đủ; là hướng phát triển các vòng sau, không tính
   vào mẫu số hiệu dụng 47.
8. Chưa kiểm tra live trong lát này; lát web-checker vòng 19 phải báo riêng
   kết quả live gồm 10 mục chờ bằng chứng ở residual 1, Shell mẫu 3, phiên
   đăng nhập không hết hạn sớm, giao diện máy tính/điện thoại, tràn ngang
   trang chấm điểm, số thao tác ghi và ảnh chụp sau đăng nhập.
