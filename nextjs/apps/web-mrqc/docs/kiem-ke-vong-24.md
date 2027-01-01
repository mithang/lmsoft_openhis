# Kiểm kê web-mrqc — vòng review 24/100

- **Nền mã nguồn:** `b64a0d0c2` (đã merge đủ vòng 23: S1–S6 và nghiên cứu),
  nhánh `dot-mrqc-r24-s6b`, lát S6 tài liệu (bản thay thế).
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-24.md` và guard test mới
  `tests/unit/mrqc-r24-s6-docs-guard.test.ts`. Không sửa mã sản phẩm, không
  chạm `src/**`, không merge, không push, không chạm HO71, không đăng nhập,
  không build, không seed dữ liệu và không kiểm tra live trong lát này.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **47** là **mẫu số hiệu dụng** sau khi loại trừ 1 mục chết tại gốc (mục 9
  DCWriter) — khi parent nói ngắn gọn "ma trận 47 mục" là nói mẫu số hiệu
  dụng này; **24/100** là số **vòng review**. Ba con số này không liên quan
  nhau, không được đọc gộp.
- **Chốt tại nền vòng 24: giữ 46/47 mục hiệu dụng PASS, còn đúng 1 PARTIAL**
  là mục 5 toàn văn hồ sơ (`MedicalCenter/PreView`). Tài liệu này **không tự
  nâng PASS** cho mục 5 và không ghi 47/47: mục 5 **chỉ** được nâng lên
  47/47 khi web-checker vòng 24 chứng minh toàn văn ZZFAKE hiện thật trên
  máy tính + điện thoại (tiêu chí ở dưới) **và** parent xác nhận bằng chứng
  đó. Chưa có bằng chứng live đó tại nền `b64a0d0c2` nên giữ 46/47.
- **Tài liệu đối chiếu:** `docs/kiem-ke-vong-23.md` (ma trận vòng 23: 46 PASS
  + 1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ trên mẫu số hiệu dụng 47),
  `docs/kiem-ke-vong-22.md` (quy trình seed ZZFAKE/restore/zero-ZZFAKE đầy
  đủ) và `docs/round23-research.md`. Tài liệu này giữ nguyên ma trận vòng
  23, chỉ cập nhật ghi chú mục 5, tiêu chí nâng 47/47 và hai màn hồi quy
  sau fix S4 vòng 22–23, không viết lại phần kiểm kê gốc.

## Chuyển trạng thái từ vòng 23 sang vòng 24

Không mục nào chuyển trạng thái ở đầu vòng 24. Cả 48/48 dòng ma trận giữ
nguyên trạng thái như vòng 23; guard vòng 24 kiểm chứng từng mục khớp vòng
23. Kết quả giữ nguyên: **46 PASS**; PARTIAL còn 1 (mục 5); MISSING 0;
LOẠI TRỪ 1. Tổng ma trận gốc 48, mẫu số hiệu dụng 47, tiến độ **46/47**.

| Mục | Vòng 23 | Vòng 24 | Căn cứ |
|---|---|---|---|
| 5 `MedicalCenter/PreView` (toàn văn hồ sơ) | PARTIAL | **PARTIAL** | Vòng 22 S2 đã thêm nhãn dữ liệu mẫu ZZFAKE ở màn toàn văn, nhưng tại nền vòng 24 vẫn chưa có bằng chứng live toàn văn ZZFAKE hiện thật máy tính + điện thoại — giữ PARTIAL duy nhất, chỉ nâng 47/47 theo tiêu chí ở dưới, không tự nâng trong docs này |
| 29 `SysUser/Index` (`/nguoi-dung`) | PASS | PASS | Trạng thái không đổi; màn `/nguoi-dung limit=100` là màn hồi quy bắt buộc vòng 24 sau fix S4 vòng 22–23 (xem residual) |
| 35 `SysUser/UpdateUserRole` | PASS | PASS | PASS theo chốt parent vòng 21, giữ nguyên; hồi quy ghi chỉ trên tài khoản ZZFAKE |
| 31 `SysUser/Roles` | PASS | PASS | Trạng thái không đổi; phần ghi đi kèm mục 35 đã đóng cùng mục 35 từ vòng 21 |

Mục 9 `MedicalCenter/MoreHandleDCWriterServicePage` (DCWriter) giữ nguyên
**LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê duyệt parent từ vòng 19 (action
gốc chết tại gốc, căn cứ `docs/round18-research.md`, tiền lệ 56 route chết
tại gốc của web-base-hosp được người dùng ký duyệt loại bỏ ngày 25/12/2026),
**không ghi PASS**, không hồi sinh ActiveX/Internet Explorer, không mô phỏng
lại giao thức DCWriter. Nhu cầu đọc toàn văn thuộc mục 5; soạn thảo văn bản
bệnh án thuộc cổng EMR.

## Đếm thật tại nền `b64a0d0c2` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 26 |
| API | `find src/app/api -name route.ts \| wc -l` | 39 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 310 |
| Tài liệu | `ls docs/ \| wc -l` | 47 |

Guard của lát này là tệp unit thứ 311 và tài liệu này là tệp `docs/` thứ 48
sau khi thêm; số tại nền vẫn ghi như trên để đối chiếu được. So với nền vòng
23 (26 trang, 39 API, 303 unit, 45 tài liệu): số trang và API không đổi,
thêm 7 unit và 2 tài liệu từ các lát vòng 23 (S1 snapshot phiên loại trường
bí mật, S2 giao diện chọn người dùng, S3 a11y gán vai trò, S4 secret-guard
typed không chặn oan JWT GetAppToken, S5 CSS in/forced-colors, S6 kiểm kê
vòng 23, nghiên cứu vòng 23). Đếm mã không phải bằng chứng live.

## Quy trình sáu bước của vòng 24 (lát S6)

1. **Planning (lập kế hoạch):** rà ma trận vòng 23 tại nền `b64a0d0c2`, đếm
   thật trang/API/unit/docs bằng lệnh đếm ghi ở trên, xác định lát S6 chỉ
   tạo tài liệu vòng 24 và guard, không chạm mã sản phẩm, không đăng
   nhập/build/seed, không chạm HO71.
2. **Review (rà soát kế hoạch):** kiểm tra không mục nào đổi trạng thái ở
   đầu vòng 24, mục 5 giữ PARTIAL (chỉ nâng 47/47 khi web-checker vòng 24
   chứng minh toàn văn ZZFAKE hiện thật máy tính + điện thoại và parent xác
   nhận), mục 9 giữ LOẠI TRỪ, residual phải gồm hai màn hồi quy
   `/nguoi-dung limit=100` và `/nhat-ky` sau fix S4 vòng 22–23; kết luận mục 5
   không tự nâng PASS từ mã nguồn hay từ nhãn ZZFAKE vòng 22 S2.
3. **Development (thực hiện):** viết tài liệu vòng 24 này với bảng 48 mục đầy
   đủ đánh số tuần tự giữ nguyên vòng 23 (chỉ cập nhật ghi chú mục 5), số
   đếm thật tại nền kèm lệnh đếm, tiêu chí nâng mục 5 lên 47/47, hai màn hồi
   quy sau fix S4 vòng 22–23, residual trung thực, và guard test
   `mrqc-r24-s6-docs-guard` khóa tổng 46 PASS + 1 PARTIAL + 0 MISSING + 1
   LOẠI TRỪ, mẫu số hiệu dụng 47, đúng 1 PARTIAL là mục 5, mục 9 LOẠI TRỪ
   không PASS và từng mục khớp vòng 23.
4. **Testing (kiểm thử):** chạy guard vòng 24 cùng guard vòng 23 bằng
   vitest, ghi kết quả thật vào báo cáo lát; shim thư viện dùng chung nếu
   cần cho vitest chạy được và gỡ shim trước commit, không commit
   `node_modules/` hay `.env.local`.
5. **Review (rà soát lại):** tự kiểm tra tổng trạng thái bằng 48 (46 PASS +
   1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ), mẫu số hiệu dụng 47 tách bạch với 48
   mục gốc và vòng 24/100, số thứ tự tuần tự 1–48, số đếm khớp cây mã tại
   nền, tiếng Việt có dấu đầy đủ, không chữ Hán, tiêu chí nâng 47/47 đủ hai
   điều kiện (web-checker chứng minh + parent xác nhận), hai màn hồi quy ghi
   đúng, tồn đọng chuyển vòng sau đầy đủ và không ghi giá trị bí mật nào vào
   tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent kiểm
   tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review thật, ma
   trận hiệu dụng đạt 100% và parent xác minh — vòng 24/100, còn 1 PARTIAL
   chờ chứng minh live toàn văn ZZFAKE, chưa tới điều kiện đó.

## Tiêu chí nâng mục 5 lên 47/47 (chỉ khi đủ cả hai điều kiện)

Mục 5 toàn văn hồ sơ giữ PARTIAL tại nền vòng 24, ma trận giữ **46/47**.
Chỉ nâng mục 5 PARTIAL → PASS (ma trận hiệu dụng đạt **47/47**) khi đủ
**cả hai** điều kiện sau, không nâng từng phần, không nâng trong docs này:

1. **Web-checker vòng 24 chứng minh live toàn văn ZZFAKE hiện thật:** thực
   thi quy trình seed ZZFAKE tệp HTML toàn văn, restore và kiểm tra
   zero-ZZFAKE đã ghi đầy đủ ở `docs/kiem-ke-vong-22.md` (seed quan hệ/bản
   ghi/tệp HTML ZZFAKE khớp `blid`/`bllx`/`zyh`/`blxtml`/`blxtmc_yj` trong
   `EmrFileRoot`, bật tạm EMR.API 5335, đăng nhập đúng một lần bằng mật khẩu
   đã xác minh — mật khẩu trích runtime, băm MD5 bằng `md5sum`, không ghi
   giá trị vào báo cáo — sai một lần là dừng điều tra), bấm nút "Xem" rồi
   link "Xem toàn văn hồ sơ", chứng minh BFF `GET /api/qc/toan-van-ho-so`
   thật sự được gọi, trả 200 và hiển thị toàn văn ZZFAKE đã seed (thấy dòng
   cảnh báo dữ liệu giả lập, mã nhận diện lượt chạy và nhãn dữ liệu mẫu
   ZZFAKE vòng 22 S2, không rỗng, không dữ liệu thật) đã làm sạch nội dung,
   meta khớp ZZFAKE, đúng tổ chức của phiên; hiển thị đúng trên **cả máy
   tính và điện thoại** (Shell mẫu 3, tràn ngang 0, lỗi console 0), ảnh chụp
   sau đăng nhập cả hai kích thước; kiểm tra quyền xem (thiếu phiên bị chặn
   401, tổ chức/số nhập viện không khớp không đọc được, không lộ đường dẫn
   file trên đĩa); ca âm tính khi EMR.API 5335 tắt/lỗi thì giao diện báo lỗi
   tiếng Việt rõ ràng, không hiện toàn văn rỗng giả như thành công; counts
   hệ thống không đổi ngoài phần seed đã ghi nhật ký, 0 POST ghi qua giao
   diện trong lượt chứng minh; restore ngay sau lượt chạy và kiểm tra dấu
   ZZFAKE của lượt chạy còn 0, tắt EMR.API 5335 nếu đã bật tạm và khôi phục
   danh sách shed.
2. **Parent xác nhận** bằng chứng live trên (ảnh chụp máy tính + điện thoại,
   BFF 200, quyền xem, ca âm tính, restore/zero-ZZFAKE của lượt chạy) và
   chốt nâng PASS; lát S6/docs không tự nâng thay parent.

Thiếu bất kỳ bằng chứng nào trong hai điều kiện trên thì giữ PARTIAL và ghi
rõ phần thiếu. Bằng chứng bằng dữ liệu ZZFAKE chỉ chứng minh đường
đọc/hiển thị/quyền xem, không chứng minh chất lượng dữ liệu hồ sơ thật của
bệnh viện. Seed ZZFAKE là dữ liệu giả lập có đánh dấu rõ, đảo ngược được,
chỉ dùng trên môi trường demo/staging theo chốt người dùng ngày 26/12/2026,
tuyệt đối không seed ZZFAKE lên production; production chỉ dùng dữ liệu
thật và phải qua kiểm tra zero-ZZFAKE trước khi go-live (cổng chặn go-live,
gồm cả cơ sở con ZZFAKE137 đã biết trên demo).

## Hai màn hồi quy bắt buộc vòng 24 sau fix S4 vòng 22–23

Vòng 22 S4 (`59c752e34`) đã sửa hồi quy vòng 21: secret-guard báo "field bí
mật" oan trên GUID/mã định danh lành tính khiến BFF trả 502 ở hai màn
`/nguoi-dung limit=100` và `/nhat-ky` (20 dòng), trong khi `limit=5` vẫn
200; vòng 23 S4 tiếp tục siết typed secret-guard (không chặn oan JWT
GetAppToken, tên credential exact). Các fix đã có guard unit
`mrqc-r22-s4-typed-secret` và `mrqc-r23-s4-typed-secret` tại nền, nhưng đó
là bằng chứng mức mã nguồn, chưa phải bằng chứng live vòng 24. Web-checker
vòng 24 phải tái kiểm tra live đúng hai màn này và báo riêng từng màn:

1. **`/nguoi-dung` với `limit=100`:** tải danh sách người dùng thật ở giới
   hạn 100 dòng (không chỉ `limit=5`), BFF `GET /api/nguoi-dung` trả 200,
   bảng hiện đủ dòng thật, không 502, không hiện 0/rỗng thay lỗi; kiểm tra
   cả máy tính + điện thoại, tràn ngang 0, lỗi console 0.
2. **`/nhat-ky`:** tải nhật ký 20 dòng như lượt lỗi vòng 21, BFF trả 200,
   nhật ký hiện dữ liệu thật, không 502, không hiện rỗng thay lỗi; kiểm tra
   cả máy tính + điện thoại, tràn ngang 0, lỗi console 0.

Nếu một trong hai màn còn 502 hoặc hiện sai dữ liệu, ghi rõ endpoint, mã
trạng thái, thời điểm và trạng thái dịch vụ thượng nguồn, phân biệt lỗi do
dịch vụ thượng nguồn đang tắt/shed với hồi quy mã thật; nếu là hồi quy mã
thì lát code vòng 24 sửa và web-checker kiểm tra lại live, và parent phải
chốt lại trạng thái mục liên quan thay vì giữ nguyên 46/47 theo thói quen.
Chừng nào hai màn này chưa có kết quả tái kiểm tra live vòng 24, không
tuyên bố đã hết hồi quy BFF 502 vòng 21 trên live.

## Ma trận 48 mục tại vòng 24 (mẫu số hiệu dụng 47, giữ 46/47 tại nền)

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
| 5 | `MedicalCenter/PreView` | `/ho-so/xem-truoc`, `GET /api/qc/toan-van-ho-so` | PARTIAL | Vòng 18 S5 nối đọc toàn văn qua EMR.API `GetRecordContent`, vòng 20 S1 siết làm sạch toàn văn, vòng 21 S1 chuẩn hóa identity/tham số và lỗi GetToken không lộ giao diện, vòng 21 S2/S3 chống tràn mobile và a11y toàn văn; nhưng tại nền vòng 24 vẫn **chưa có bằng chứng live BFF `GET /api/qc/toan-van-ho-so` được gọi và hiển thị toàn văn qua EMR.API cổng 5335** — **giữ PARTIAL, là PARTIAL duy nhất còn lại, chờ seed ZZFAKE tệp HTML toàn văn chứng minh live trong vòng 24 này** theo quy trình seed ZZFAKE ở `docs/kiem-ke-vong-22.md`, **không tự nâng PASS** trước bằng chứng live đó và parent xác nhận |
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

## Tổng kết ma trận vòng 24

| Trạng thái | Số mục | Tỉ lệ trên mẫu số hiệu dụng 47 |
|---|---:|---:|
| PASS | 46 | 97,9% |
| PARTIAL (mục 5 toàn văn hồ sơ; chờ web-checker vòng 24 chứng minh toàn văn ZZFAKE hiện thật máy tính + điện thoại và parent xác nhận) | 1 | 2,1% |
| MISSING | 0 | 0% |
| **Tổng hiệu dụng** | **47** | **100%** |
| LOẠI TRỪ (mục 9 DCWriter, ngoài mẫu số hiệu dụng, không ghi PASS) | 1 | — |
| Tổng ma trận gốc | 48 | — |

- Đây là **vòng review 24/100**; 48 là số mục gốc, 47 là mẫu số hiệu dụng,
  24 là số vòng — tách bạch cả ba. Tiến độ tại nền giữ **46/47**.
- PARTIAL duy nhất còn lại là mục 5: chưa có bằng chứng live toàn văn ZZFAKE
  hiện thật máy tính + điện thoại qua EMR.API 5335. Chỉ nâng 47/47 khi đủ
  hai điều kiện ở mục tiêu chí nâng ở trên; không tự nâng PASS trong tài
  liệu này.
- Chưa đạt điều kiện xóa Web MVC: còn 1 PARTIAL chờ chứng minh live và mới
  ở vòng 24/100.
- Thao tác ghi khi kiểm tra live phải ghi có kiểm soát, đảo ngược được, chỉ
  trên dữ liệu ZZFAKE theo chốt hiện hành, hoặc kiểm tra bằng dữ liệu không
  hợp lệ trước khi lưu; đăng nhập live tối đa một lần với đúng mật khẩu đã
  xác minh (mật khẩu trích runtime, băm MD5 bằng `md5sum`, không ghi giá trị
  vào tài liệu), sai một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)

1. **Đóng mục 5 toàn văn hồ sơ bằng chứng minh live toàn văn ZZFAKE trong
   vòng 24** (việc của web-checker + parent xác nhận, điều kiện duy nhất để
   xét nâng PASS mục 5 lên 47/47): theo đúng tiêu chí nâng ở trên và quy
   trình seed/restore/zero-ZZFAKE ở `docs/kiem-ke-vong-22.md`. Thiếu bất kỳ
   bằng chứng nào thì giữ PARTIAL, không nâng từng phần.
2. **Hai màn hồi quy sau fix S4 vòng 22–23 phải tái kiểm tra live vòng 24:**
   `/nguoi-dung limit=100` và `/nhat-ky` (20 dòng) — hai màn từng BFF 502 ở
   vòng 21 do secret-guard chặn oan GUID/mã định danh lành tính, đã sửa ở
   vòng 22 S4 và siết thêm vòng 23 S4 với guard unit tại nền nhưng chưa có
   bằng chứng live vòng 24.
   Báo riêng từng màn như mục hai màn hồi quy ở trên; còn 502/sai dữ liệu
   thì phân biệt thượng nguồn tắt/shed với hồi quy mã thật, lát code sửa và
   kiểm tra lại live, parent chốt lại trạng thái mục liên quan nếu chức
   năng thật bị ảnh hưởng. Chưa tái kiểm tra thì không tuyên bố đã hết hồi
   quy BFF 502 vòng 21 trên live.
3. Mục 35 `UpdateUserRole` đã PASS theo chốt parent vòng 21 và không còn
   PARTIAL; các vòng sau chỉ hồi quy ghi vai trò có kiểm soát trên tài khoản
   ZZFAKE, không ghi lên tài khoản thật, không mở lại PARTIAL trừ khi parent
   chốt khác.
4. Mục 45 `SwithOrg` đã PASS theo chốt parent từ vòng 20; giới hạn còn lại
   ghi trung thực: tài khoản demo hiện chỉ có một cơ sở nên chưa chứng minh
   chuyển/khôi phục giữa hai cơ sở thật trên live. Nếu sau này có liên kết
   nhân viên ZZFAKE ở cơ sở thứ hai, web-checker nên bổ sung bằng chứng
   chuyển thật ở một vòng sau, nhưng không mở lại PARTIAL trừ khi parent
   chốt khác.
5. Mục 9 DCWriter đã LOẠI TRỪ khỏi mẫu số hiệu dụng; không hồi sinh
   ActiveX/Internet Explorer, không mô phỏng giao thức DCWriter. Năng lực
   còn thiếu thật phía sau nó — hiển thị toàn văn chỉ đọc đạt chuẩn ký/khóa
   (phần thuộc mục 5) và soạn thảo web theo mục/trường ở cổng EMR — là việc
   code các vòng sau theo nghiên cứu vòng 18–23, không tính vào mẫu số 47
   của web-mrqc trừ phần toàn văn thuộc mục 5.
6. Kiểm tra bằng trình đọc màn hình thật (screen-reader) vẫn BLOCKED: môi
   trường máy ảo không có NVDA/VoiceOver/Orca, mới có bằng chứng mức mã
   nguồn và guard; không nhận là đã kiểm tra screen-reader thật.
7. Secret phiên cho môi trường staging đã được cấp với độ dài **≥32 ký tự**
   (đủ ngưỡng fail-closed); giá trị bí mật không ghi vào tài liệu này.
   Production vẫn phải cấp secret thật riêng trước khi triển khai, không
   dùng chung secret staging.
8. Kiểm tra zero-ZZFAKE trước production là cổng chặn go-live độc lập với
   ma trận 47 mục: còn dòng/tệp ZZFAKE nào (gồm seed toàn văn và cơ sở con
   ZZFAKE137 trên demo) trong môi trường đích thì không go-live, phải
   restore/xóa có ghi vết, kiểm tra lại kết quả 0 và đính kèm bằng chứng vào
   hồ sơ nghiệm thu như quy trình ở `docs/kiem-ke-vong-22.md`.
9. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–23 (sổ thiếu sót duy nhất,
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
   quả cận lâm sàng, phân quyền vai trò và xem toàn văn có kiểm soát, hiển
   thị toàn văn chỉ đọc/soạn thảo web thay DCWriter ở cổng EMR, bằng chứng
   nghiệm thu bốn tầng, kiểm thử ghi dữ liệu giả lập, làm sạch HTML toàn văn
   bằng trình phân tích cú pháp theo danh sách cho phép thay regex denylist,
   CSP hai nhịp báo cáo trước/thực thi sau kèm `no-store`/`no-referrer`/
   `nosniff` cho phản hồi toàn văn, chặn tài nguyên ngoài trong toàn văn,
   dấu vết bản in/bản sao toàn văn, quản trị dữ liệu mẫu/demo theo
   nghiên cứu vòng 22, và kiểm soát chất lượng tài liệu bàn giao/chuyển
   tiếp chăm sóc theo nghiên cứu vòng 23)
   chưa có mã đầy đủ; là hướng phát triển các vòng sau, không tính vào mẫu
   số hiệu dụng 47.
10. Chưa kiểm tra live trong lát S6 này; web-checker vòng 24 phải báo riêng
    kết quả live gồm mục 5 theo residual 1 (toàn văn ZZFAKE máy tính + điện
    thoại + EMR.API 5335 + restore, chờ parent xác nhận mới xét 47/47), hai
    màn hồi quy `/nguoi-dung limit=100` và `/nhat-ky` theo residual 2, Shell
    mẫu 3, phiên đăng nhập không hết hạn sớm, giao diện máy tính/điện thoại,
    số thao tác ghi và ảnh chụp sau đăng nhập.
