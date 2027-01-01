# Kiểm kê web-mrqc — vòng review 25/100

- **Nền mã nguồn:** `d4a8d6842` (đã merge đủ vòng 24: S1–S6 và nghiên cứu),
  nhánh `dot-mrqc-r25-s6`, lát S6 tài liệu/kiểm kê.
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-25.md` và guard test mới
  `tests/unit/mrqc-r25-s6-docs-guard.test.ts`. Không sửa mã sản phẩm, không
  chạm `src/**`, không merge, không push, không chạm HO71, không đăng nhập,
  không build, không seed dữ liệu và không kiểm tra live trong lát này.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **47** là **mẫu số hiệu dụng** sau khi loại trừ 1 mục chết tại gốc (mục 9
  DCWriter); **25/100** là số **vòng review**. Ba con số này không liên quan
  nhau, không được đọc gộp.
- **Chốt vòng 25: giữ nguyên 47/47 mục hiệu dụng PASS** theo chỉ đạo/chốt
  của parent giao lát vòng 25. Cần ghi trung thực nguồn của con số này:
  tài liệu vòng 24 tại nền (`docs/kiem-ke-vong-24.md`) ghi 46/47 với mục 5
  toàn văn hồ sơ còn PARTIAL, và ghi rõ chỉ nâng 47/47 khi web-checker
  vòng 24 chứng minh toàn văn ZZFAKE hiện thật trên máy tính + điện thoại
  **và** parent xác nhận. Lát S6 vòng 25 ghi nhận chốt 47/47 của parent
  (tức parent đã xác nhận bằng chứng đó ngoài lát này), **không tự nâng
  PASS** bằng mã nguồn, không tự tạo bằng chứng live và không chép sai rằng
  tài liệu vòng 24 đã ghi 47/47. Chuyển trạng thái duy nhất so với tài
  liệu vòng 24 là mục 5 PARTIAL → PASS; 47 dòng còn lại (46 PASS + 1
  LOẠI TRỪ) khớp từng mục với vòng 24, guard vòng 25 kiểm chứng điều này.
- **Tài liệu đối chiếu:** `docs/kiem-ke-vong-24.md` (ma trận vòng 24 tại
  nền: 46 PASS + 1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ trên mẫu số hiệu dụng
  47, kèm tiêu chí nâng mục 5 và hai màn hồi quy sau fix S4 vòng 22–23),
  `docs/kiem-ke-vong-22.md` (quy trình seed ZZFAKE/restore/zero-ZZFAKE đầy
  đủ) và `docs/round24-research.md` (quản trị hồ sơ khi HIS/EMR ngừng hoạt
  động, giấy tạm, mã tạm, nhập bù và đối soát).

## Chuyển trạng thái từ vòng 24 sang vòng 25

Đúng một mục chuyển trạng thái: mục 5 PARTIAL → PASS theo chốt parent nêu
trên. Mọi mục khác giữ nguyên trạng thái vòng 24. Kết quả vòng 25:
**47 PASS**; PARTIAL 0; MISSING 0; LOẠI TRỪ 1. Tổng ma trận gốc 48, mẫu số
hiệu dụng 47, tiến độ **47/47**.

| Mục | Vòng 24 (tài liệu tại nền) | Vòng 25 | Căn cứ |
|---|---|---|---|
| 5 `MedicalCenter/PreView` (toàn văn hồ sơ) | PARTIAL | **PASS** | Chốt parent giao lát vòng 25 giữ 47/47, trên cơ sở parent xác nhận bằng chứng web-checker vòng 24 theo tiêu chí ở `docs/kiem-ke-vong-24.md` (toàn văn ZZFAKE hiện thật máy tính + điện thoại qua EMR.API 5335, BFF 200, quyền xem, ca âm tính, restore/zero-ZZFAKE của lượt chạy). Lát S6 không đăng nhập/seed nên không tự chứng minh lại; giới hạn bằng chứng ZZFAKE ghi ở residual |
| 9 `MedicalCenter/MoreHandleDCWriterServicePage` (DCWriter) | LOẠI TRỪ | LOẠI TRỪ | Action gốc chết tại gốc, phê duyệt parent từ vòng 19; năng lực DCWriter vẫn BLOCKED ngoài mẫu số, không ghi PASS |
| 29 `SysUser/Index` (`/nguoi-dung`) | PASS | PASS | Không đổi; màn `/nguoi-dung limit=100` vẫn là màn hồi quy live bắt buộc các vòng sau fix S4 vòng 22–23 |
| 35 `SysUser/UpdateUserRole` | PASS | PASS | PASS theo chốt parent vòng 21, giữ nguyên; hồi quy ghi chỉ trên tài khoản ZZFAKE |
| 45 `Home/SwithOrg` | PASS | PASS | PASS theo chốt parent vòng 20, giữ nguyên; giới hạn một cơ sở của tài khoản demo ghi ở residual |

Mục 9 DCWriter giữ nguyên **LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê
duyệt parent từ vòng 19 (action gốc chết tại gốc, căn cứ
`docs/round18-research.md`, tiền lệ 56 route chết tại gốc của web-base-hosp
được người dùng ký duyệt loại bỏ ngày 25/12/2026), **không ghi PASS**,
không hồi sinh ActiveX/Internet Explorer, không mô phỏng lại giao thức
DCWriter. Nhu cầu đọc toàn văn thuộc mục 5; soạn thảo văn bản bệnh án
thuộc cổng EMR.

## Đếm thật tại nền `d4a8d6842` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 26 |
| API | `find src/app/api -name route.ts \| wc -l` | 39 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 317 |
| Tài liệu | `ls docs/ \| wc -l` | 49 |

Guard của lát này là tệp unit thứ 318 và tài liệu này là tệp `docs/` thứ 50
sau khi thêm; số tại nền vẫn ghi như trên để đối chiếu được. So với nền
vòng 24 (26 trang, 39 API, 310 unit, 47 tài liệu): số trang và API không
đổi, thêm 7 unit và 2 tài liệu từ các lát vòng 24 (S1 fail-closed
NODE_ENV production, S2 chống tràn mobile, S3 a11y vùng cuộn bàn phím, S4
typed secret-guard, S5 CSS in/forced-colors, S6 kiểm kê vòng 24, nghiên
cứu vòng 24). Đếm mã không phải bằng chứng live.

## Quy trình sáu bước của vòng 25 (lát S6)

1. **Planning (lập kế hoạch):** rà ma trận vòng 24 tại nền `d4a8d6842`, đếm
   thật trang/API/unit/docs bằng lệnh đếm ghi ở trên, xác định lát S6 chỉ
   tạo tài liệu vòng 25 và guard, không chạm mã sản phẩm, không đăng
   nhập/build/seed, không chạm HO71.
2. **Review (rà soát kế hoạch):** kiểm tra chốt 47/47 của parent đối chiếu
   với tài liệu vòng 24 tại nền (46/47, mục 5 PARTIAL chờ hai điều kiện),
   kết luận ghi trung thực chuyển trạng thái duy nhất mục 5 PARTIAL → PASS
   theo chốt parent, không chép sai vòng 24 đã là 47/47 và không tự nâng
   PASS trong lát S6; mục 9 giữ LOẠI TRỪ với năng lực DCWriter BLOCKED,
   screen-reader BLOCKED và các residual khác phải ghi đầy đủ.
3. **Development (thực hiện):** viết tài liệu vòng 25 này với bảng 48 mục
   đầy đủ đánh số tuần tự, 47 dòng khớp từng mục vòng 24 và mục 5 là
   chuyển trạng thái duy nhất, số đếm thật tại nền kèm lệnh đếm, residual
   trung thực, và guard test `mrqc-r25-s6-docs-guard` khóa tổng 47 PASS +
   0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47, mục 9 LOẠI TRỪ
   không PASS và từng mục khớp vòng 24 trừ mục 5.
4. **Testing (kiểm thử):** chạy guard vòng 25 kèm guard vòng 24 bằng
   vitest, ghi kết quả thật vào báo cáo lát; shim thư viện dùng chung nếu
   cần cho vitest chạy được và gỡ shim trước commit, không commit
   `node_modules/` hay `.env.local`.
5. **Review (rà soát lại):** tự kiểm tra tổng trạng thái bằng 48 (47 PASS +
   0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ), mẫu số hiệu dụng 47 tách bạch với
   48 mục gốc và vòng 25/100, số thứ tự tuần tự 1–48, số đếm khớp cây mã
   tại nền, tiếng Việt có dấu đầy đủ, không chữ Hán, nguồn chốt 47/47 ghi
   trung thực, tồn đọng chuyển vòng sau đầy đủ và không ghi giá trị bí mật
   nào vào tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent
   kiểm tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review
   thật, ma trận hiệu dụng đạt 100% và parent xác minh — dù ma trận đã
   47/47, mới ở vòng 25/100 nên chưa tới điều kiện đó.

## Ma trận 48 mục tại vòng 25 (mẫu số hiệu dụng 47, chốt 47/47)

Định nghĩa trạng thái giữ nguyên các vòng trước: PASS là có tương đương
Next.js nối dữ liệu thật và đã có bằng chứng tương ứng (mức mã nguồn cho
các mục cũ, live vòng 19 cho 7 mục, chốt parent cho mục 45 với giới hạn
ghi rõ, cho mục 35 ở vòng 21 và cho mục 5 ở vòng 25 trên bằng chứng
web-checker vòng 24); PARTIAL là tương đương một phần, chưa đủ bằng chứng
live cho phần còn lại; MISSING là chưa có tương đương đã xác minh; LOẠI
TRỪ là action gốc chết tại gốc, được parent phê duyệt loại khỏi ma trận
hiệu dụng, không tính PASS và không tính vào mẫu số hiệu dụng.

| 1 | `Apply/Index` | `/don-xin` | PASS | Trang danh sách đơn xin bệnh án |
| 2 | `Apply/GetBlApplyList` | `GET /api/qc/don-xin` | PASS | Lọc trạng thái/khoảng ngày như gốc |
| 3 | `Apply/ApprovalApply` | `POST /api/qc/don-xin/phe-duyet` | PASS | Phê duyệt rồi cập nhật trạng thái, đúng luồng gốc; là thao tác ghi, vòng live phải kiểm tra ghi có kiểm soát, không ghi bừa |
| 4 | `MedicalCenter/Index` | `/ho-so` | PASS | Trang trung tâm kiểm soát chất lượng |
| 5 | `MedicalCenter/PreView` | `/ho-so/xem-truoc`, `GET /api/qc/toan-van-ho-so` | PASS | PASS theo chốt parent giao lát vòng 25 (parent xác nhận bằng chứng web-checker vòng 24 theo tiêu chí đã ghi ở `docs/kiem-ke-vong-24.md`; lát S6 vòng 25 không tự tạo bằng chứng live, không đăng nhập/seed). Đây là chuyển trạng thái duy nhất so với tài liệu vòng 24 tại nền (mục 5 PARTIAL → PASS), đưa ma trận hiệu dụng lên **47/47**. Bằng chứng ZZFAKE chỉ chứng minh đường đọc/hiển thị/quyền xem toàn văn qua EMR.API 5335, không chứng minh chất lượng dữ liệu hồ sơ thật của bệnh viện; hồi quy các vòng sau vẫn phải giữ nhãn dữ liệu mẫu ZZFAKE, restore và zero-ZZFAKE của lượt chạy |
| 6 | `MedicalCenter/MessageQuery` | `/tin-nhan`, `/thong-bao` | PASS | Tra cứu tin đã gửi |
| 7 | `MedicalCenter/ScoreFrom` | `/ho-so/cham-diem` | PASS | Biểu mẫu chấm điểm (tên gốc `ScoreFrom` giữ nguyên văn) |
| 8 | `MedicalCenter/QcMessageManage` | `/tin-nhan`, `/thong-bao-chua-doc` | PASS | Tin chờ xử lý/chưa đọc |
| 9 | `MedicalCenter/MoreHandleDCWriterServicePage` | — | LOẠI TRỪ | **LOẠI TRỪ khỏi ma trận hiệu dụng theo phê duyệt parent** tại vòng 19, căn cứ nghiên cứu vòng 18 (`docs/round18-research.md`): action gốc chỉ là stub trả lỗi tường minh, DCSoft.Writer/ActiveX/Internet Explorer đã hết vòng đời, tiền lệ 56 route chết tại gốc của web-base-hosp được người dùng ký duyệt loại bỏ ngày 25/12/2026. **Không ghi PASS**, không giả vờ có trình soạn thảo; nhu cầu đọc toàn văn thuộc mục 5, soạn thảo văn bản bệnh án thuộc cổng EMR Năng lực DCWriter gốc vẫn **BLOCKED** (DCSoft.Writer/ActiveX/Internet Explorer hết vòng đời) — BLOCKED này là tồn đọng năng lực ngoài mẫu số, không đổi trạng thái LOẠI TRỪ và không tính PASS |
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
| 31 | `SysUser/Roles` | Phần vai trò trong `/nguoi-dung/[account]`, `GET/POST /api/nguoi-dung/[account]/vai-tro` | PASS | Live vòng 19 PASS phần đọc/hiển thị vai trò; phần ghi đi kèm mục 35 đã đóng cùng mục 35 theo chốt parent vòng 21, giữ nguyên ở vòng 22 |
| 32 | `SysUser/Selector` | `/nguoi-dung/chon` | PASS | Live vòng 19 PASS: `/nguoi-dung/chon` máy tính + điện thoại, cây tổ chức thật, chọn người dùng và nút xác nhận lựa chọn hiện đúng, tràn ngang 0 |
| 33 | `SysUser/GetPagintionGridJson` | `GET /api/nguoi-dung` | PASS | Bảng người dùng phân trang (tên gốc `Pagintion` giữ nguyên văn) |
| 34 | `SysUser/GetSysUserSelectorTree` | Cây chọn người dùng qua `POST /api/sso-admin` (`src/lib/user-selector.ts`) | PASS | Live vòng 19 PASS: `GetSysUserSelectorTree` qua BFF trả 200, cây 3 node đúng cấu trúc id/parentId/text/value/code/checkstate |
| 35 | `SysUser/UpdateUserRole` | `POST /api/nguoi-dung/[account]/vai-tro` | PASS | PASS theo chốt parent vòng 21 (vòng 20 S2 tuần tự hóa ghi vai trò, chống thành công giả phía client, guard `mrqc-r20-s2-user-role-write-safety`), giữ nguyên ở vòng 22; hồi quy ghi các vòng sau chỉ trên tài khoản ZZFAKE, không ghi lên tài khoản thật |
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

## Tổng kết ma trận vòng 25

| Trạng thái | Số mục | Tỉ lệ trên mẫu số hiệu dụng 47 |
|---|---:|---:|
| PASS | 47 | 100% |
| PARTIAL | 0 | 0% |
| MISSING | 0 | 0% |
| **Tổng hiệu dụng** | **47** | **100%** |
| LOẠI TRỪ (mục 9 DCWriter, ngoài mẫu số hiệu dụng, không ghi PASS) | 1 | — |
| Tổng ma trận gốc | 48 | — |

- Đây là **vòng review 25/100**; 48 là số mục gốc, 47 là mẫu số hiệu dụng,
  25 là số vòng — tách bạch cả ba. Tiến độ chốt vòng 25 là **47/47**.
- 47/47 không có nghĩa mọi năng lực đã xong: mục 9 DCWriter vẫn LOẠI TRỪ
  với năng lực gốc BLOCKED, screen-reader thật vẫn BLOCKED và sổ thiếu sót
  nghiên cứu vòng 1–24 chưa có mã đầy đủ (xem residual).
- Chưa đạt điều kiện xóa Web MVC: ma trận hiệu dụng đã 100% nhưng mới ở
  vòng 25/100, cần đủ 100 vòng review thật và parent xác minh.
- Thao tác ghi khi kiểm tra live phải ghi có kiểm soát, đảo ngược được,
  chỉ trên dữ liệu ZZFAKE theo chốt hiện hành, hoặc kiểm tra bằng dữ liệu
  không hợp lệ trước khi lưu; đăng nhập live tối đa một lần với đúng mật
  khẩu đã xác minh (mật khẩu trích runtime, băm MD5 bằng `md5sum`, không
  ghi giá trị vào tài liệu), sai một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)

1. **DCWriter BLOCKED:** mục 9 `MoreHandleDCWriterServicePage` LOẠI TRỪ
   khỏi mẫu số hiệu dụng và không ghi PASS; năng lực soạn thảo
   DCSoft.Writer/ActiveX/Internet Explorer đã hết vòng đời nên vẫn
   BLOCKED, không hồi sinh ActiveX/Internet Explorer, không mô phỏng giao
   thức DCWriter. Năng lực còn thiếu thật phía sau nó — hiển thị toàn văn
   chỉ đọc đạt chuẩn ký/khóa (phần thuộc mục 5) và soạn thảo web theo
   mục/trường ở cổng EMR — là việc code các vòng sau, không tính vào mẫu
   số 47 của web-mrqc trừ phần toàn văn thuộc mục 5.
2. **Screen-reader BLOCKED:** kiểm tra bằng trình đọc màn hình thật vẫn
   BLOCKED: môi trường máy ảo không có NVDA/VoiceOver/Orca, mới có bằng
   chứng mức mã nguồn và guard; không nhận là đã kiểm tra screen-reader
   thật.
3. **Giới hạn bằng chứng mục 5:** PASS mục 5 dựa trên chốt parent xác nhận
   bằng chứng web-checker vòng 24 bằng dữ liệu ZZFAKE; bằng chứng đó chỉ
   chứng minh đường đọc/hiển thị/quyền xem, không chứng minh chất lượng dữ
   liệu hồ sơ thật của bệnh viện. Các vòng sau vẫn hồi quy toàn văn theo
   quy trình seed ZZFAKE/restore/zero-ZZFAKE ở `docs/kiem-ke-vong-22.md`,
   gồm ca âm tính khi EMR.API 5335 tắt/lỗi phải báo lỗi tiếng Việt rõ
   ràng, không hiện toàn văn rỗng giả như thành công. Seed ZZFAKE là dữ
   liệu giả lập có đánh dấu rõ, đảo ngược được, chỉ dùng trên môi trường
   demo/staging theo chốt người dùng ngày 26/12/2026, tuyệt đối không seed
   ZZFAKE lên production.
4. **Hai màn hồi quy sau fix S4 vòng 22–23 vẫn phải tái kiểm tra live mỗi
   vòng:** `/nguoi-dung limit=100` và `/nhat-ky` (20 dòng) — hai màn từng
   BFF 502 ở vòng 21 do secret-guard chặn oan GUID/mã định danh lành tính,
   đã sửa ở vòng 22 S4 và siết thêm vòng 23–24 S4 với guard unit tại nền.
   Báo riêng từng màn; còn 502/sai dữ liệu thì phân biệt thượng nguồn
   tắt/shed với hồi quy mã thật, lát code sửa và kiểm tra lại live, parent
   chốt lại trạng thái mục liên quan nếu chức năng thật bị ảnh hưởng.
5. Mục 35 `UpdateUserRole` đã PASS theo chốt parent vòng 21; các vòng sau
   chỉ hồi quy ghi vai trò có kiểm soát trên tài khoản ZZFAKE, không ghi
   lên tài khoản thật, không mở lại PARTIAL trừ khi parent chốt khác.
6. Mục 45 `SwithOrg` đã PASS theo chốt parent từ vòng 20; giới hạn còn
   lại ghi trung thực: tài khoản demo hiện chỉ có một cơ sở nên chưa chứng
   minh chuyển/khôi phục giữa hai cơ sở thật trên live. Nếu sau này có liên
   kết nhân viên ZZFAKE ở cơ sở thứ hai, web-checker nên bổ sung bằng
   chứng chuyển thật ở một vòng sau, nhưng không mở lại PARTIAL trừ khi
   parent chốt khác.
7. Secret phiên cho môi trường staging đã được cấp với độ dài **≥32 ký
   tự** (đủ ngưỡng fail-closed); giá trị bí mật không ghi vào tài liệu
   này. Production vẫn phải cấp secret thật riêng trước khi triển khai,
   không dùng chung secret staging.
8. Kiểm tra zero-ZZFAKE trước production là cổng chặn go-live độc lập với
   ma trận 47 mục: còn dòng/tệp ZZFAKE nào (gồm seed toàn văn và cơ sở con
   ZZFAKE137 trên demo) trong môi trường đích thì không go-live, phải
   restore/xóa có ghi vết, kiểm tra lại kết quả 0 và đính kèm bằng chứng
   vào hồ sơ nghiệm thu như quy trình ở `docs/kiem-ke-vong-22.md`.
9. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–24 (sổ thiếu sót duy nhất,
   hàng đợi kiểm tra, chấm điểm theo phiên bản tiêu chí, chỉ số quá hạn,
   phân tầng rủi ro/lấy mẫu, ba cổng kiểm tra đồng thời/trước xuất
   viện/trước thanh toán, vòng đời tiêu chí/kháng nghị kết quả chấm, cải
   tiến hệ thống, chống tái phạm, quản trị truy cập và nhật ký kiểm toán
   hồ sơ, quản trị chỉ số chất lượng cấp khoa và bệnh viện, đào tạo/chứng
   nhận năng lực người kiểm tra, hiệu chuẩn liên người chấm, toàn vẹn định
   danh người bệnh, đối soát liên thông hồ sơ, chất lượng mã hóa ICD-10 và
   sẵn sàng DRG, quản trị trí tuệ nhân tạo hỗ trợ kiểm tra hồ sơ, ký xác
   nhận điện tử/chữ ký số/đồng ký và giá trị pháp lý hồ sơ bệnh án điện
   tử, không giấy/lưu trữ dài hạn/giữ pháp lý và hủy hồ sơ hết thời hạn,
   chất lượng hồ sơ trước gửi giám định BHYT/đối soát/kiểm tra trước gửi,
   rà soát tử vong/biến chứng và vòng học hỏi an toàn người bệnh, quản trị
   khép kín kết quả cận lâm sàng, phân quyền vai trò và xem toàn văn có
   kiểm soát, hiển thị toàn văn chỉ đọc/soạn thảo web thay DCWriter ở cổng
   EMR, bằng chứng nghiệm thu bốn tầng, kiểm thử ghi dữ liệu giả lập, làm
   sạch HTML toàn văn bằng trình phân tích cú pháp theo danh sách cho phép
   thay regex denylist, CSP hai nhịp báo cáo trước/thực thi sau kèm
   `no-store`/`no-referrer`/`nosniff` cho phản hồi toàn văn, chặn tài
   nguyên ngoài trong toàn văn, dấu vết bản in/bản sao toàn văn, quản trị
   dữ liệu mẫu/demo theo nghiên cứu vòng 22, kiểm soát chất lượng tài liệu
   bàn giao/chuyển tiếp chăm sóc theo nghiên cứu vòng 23, và quản trị hồ
   sơ khi HIS/EMR ngừng hoạt động/giấy tạm/mã tạm/nhập bù/đối soát theo
   nghiên cứu vòng 24) chưa có mã đầy đủ; là hướng phát triển các vòng
   sau, không tính vào mẫu số hiệu dụng 47.
10. Chưa kiểm tra live trong lát S6 này; web-checker vòng 25 phải báo
    riêng kết quả live gồm hồi quy mục 5 toàn văn ZZFAKE máy tính + điện
    thoại + EMR.API 5335 + restore, hai màn hồi quy `/nguoi-dung limit=100`
    và `/nhat-ky` theo residual 4, Shell mẫu 3, phiên đăng nhập không hết
    hạn sớm, giao diện máy tính/điện thoại, số thao tác ghi và ảnh chụp
    sau đăng nhập.
