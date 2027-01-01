# Kiểm kê web-mrqc — vòng review 22/100

- **Nền mã nguồn:** `5c118b244` (đã merge đủ vòng 21: S1–S6 và nghiên cứu),
  nhánh `dot-mrqc-r22-s6`, lát S6 tài liệu.
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-22.md` và guard test mới
  `tests/unit/mrqc-r22-s6-docs-guard.test.ts`. Không sửa mã sản phẩm, không
  chạm `src/**`, không merge, không push, không chạm HO71, không đăng nhập,
  không build, không seed dữ liệu và không kiểm tra live trong lát này.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **47** là **mẫu số hiệu dụng** sau khi loại trừ 1 mục chết tại gốc (mục 9
  DCWriter) — khi parent nói ngắn gọn "ma trận 47 mục" là nói mẫu số hiệu
  dụng này; **22/100** là số **vòng review**. Ba con số này không liên quan
  nhau, không được đọc gộp.
- **Chốt parent vòng 22: 46/47 mục hiệu dụng PASS, còn đúng 1 PARTIAL** là
  mục 5 toàn văn hồ sơ (`MedicalCenter/PreView`), **chờ seed ZZFAKE tệp HTML
  toàn văn để chứng minh live trong vòng 22 này**. Tài liệu này **không tự
  nâng PASS** cho mục 5: mục 5 chỉ xét nâng khi web-checker báo đủ bằng
  chứng live theo quy trình seed ZZFAKE ở dưới và parent xác minh. Seed
  ZZFAKE là dữ liệu giả lập có đánh dấu rõ, đảo ngược được, chỉ dùng trên
  môi trường demo/staging theo chốt người dùng ngày 26/12/2026; production
  chỉ dùng dữ liệu thật và phải qua kiểm tra zero-ZZFAKE trước khi go-live.
- **Tài liệu đối chiếu:** `docs/kiem-ke-vong-21.md` (ma trận vòng 21: 46 PASS
  + 1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ trên mẫu số hiệu dụng 47) và
  `docs/round21-research.md`. Tài liệu này giữ nguyên ma trận vòng 21, chỉ
  cập nhật ghi chú mục 5/31/35, ghi quy trình seed ZZFAKE và residual vòng
  22, không viết lại phần kiểm kê gốc.

## Chuyển trạng thái từ vòng 21 sang vòng 22

Không mục nào chuyển trạng thái ở đầu vòng 22. Cả 48/48 dòng ma trận giữ
nguyên trạng thái như vòng 21; guard vòng 22 kiểm chứng từng mục khớp vòng
21. Kết quả giữ nguyên: **46 PASS**; PARTIAL còn 1 (mục 5); MISSING 0;
LOẠI TRỪ 1. Tổng ma trận gốc 48, mẫu số hiệu dụng 47, tiến độ **46/47**.

| Mục | Vòng 21 | Vòng 22 | Căn cứ |
|---|---|---|---|
| 5 `MedicalCenter/PreView` (toàn văn hồ sơ) | PARTIAL | **PARTIAL** | Mã toàn văn đã siết ở vòng 20 S1 và vòng 21 S1–S3 (chuẩn hóa identity/tham số, lỗi GetToken không lộ giao diện, chống tràn mobile, a11y), nhưng chưa có bằng chứng live BFF toàn văn được gọi và hiển thị toàn văn qua EMR.API 5335 — giữ PARTIAL duy nhất, chờ seed ZZFAKE chứng minh live vòng này theo quy trình ở dưới, không tự nâng PASS |
| 35 `SysUser/UpdateUserRole` | PASS | PASS | PASS theo chốt parent vòng 21, giữ nguyên; hồi quy ghi chỉ trên tài khoản ZZFAKE |
| 31 `SysUser/Roles` | PASS | PASS | Trạng thái không đổi; phần ghi đi kèm mục 35 đã đóng cùng mục 35 từ vòng 21 |

Mục 9 `MedicalCenter/MoreHandleDCWriterServicePage` (DCWriter) giữ nguyên
**LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê duyệt parent từ vòng 19 (action
gốc chết tại gốc, căn cứ `docs/round18-research.md`, tiền lệ 56 route chết
tại gốc của web-base-hosp được người dùng ký duyệt loại bỏ ngày 25/12/2026),
**không ghi PASS**, không hồi sinh ActiveX/Internet Explorer, không mô phỏng
lại giao thức DCWriter. Nhu cầu đọc toàn văn thuộc mục 5; soạn thảo văn bản
bệnh án thuộc cổng EMR.

## Đếm thật tại nền `5c118b244` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 26 |
| API | `find src/app/api -name route.ts \| wc -l` | 39 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 296 |
| Tài liệu | `ls docs/ \| wc -l` | 43 |

Guard của lát này là tệp unit thứ 297 và tài liệu này là tệp `docs/` thứ 44
sau khi thêm; số tại nền vẫn ghi như trên để đối chiếu được. So với nền vòng
21 (26 trang, 39 API, 289 unit, 41 tài liệu): số trang và API không đổi,
thêm 7 unit và 2 tài liệu từ các lát vòng 21 (S1 toàn văn, S2 chống tràn
mobile, S3 a11y, S4 bí mật, S5 CSS, S6 kiểm kê vòng 21, nghiên cứu vòng 21).
Đếm mã không phải bằng chứng live.

## Quy trình sáu bước của vòng 22 (lát S6)

1. **Planning (lập kế hoạch):** rà ma trận vòng 21 tại nền `5c118b244`, đếm
   thật trang/API/unit/docs bằng lệnh đếm ghi ở trên, xác định lát S6 chỉ
   tạo tài liệu vòng 22 và guard, không chạm mã sản phẩm, không đăng
   nhập/build/seed, không chạm HO71.
2. **Review (rà soát kế hoạch):** kiểm tra không mục nào đổi trạng thái ở
   đầu vòng 22, mục 5 giữ PARTIAL chờ seed ZZFAKE chứng minh live vòng này,
   mục 9 giữ LOẠI TRỪ, residual phải gồm 2 hồi quy BFF 502 vòng 21; kết
   luận mục 5 không tự nâng PASS từ mã nguồn hay từ quy trình seed trên giấy.
3. **Development (thực hiện):** viết tài liệu vòng 22 này với bảng 48 mục đầy
   đủ đánh số tuần tự giữ nguyên vòng 21 (chỉ cập nhật ghi chú mục 5/31/35),
   số đếm thật tại nền kèm lệnh đếm, quy trình seed ZZFAKE tệp HTML toàn văn
   kèm restore và kiểm tra zero-ZZFAKE trước production, residual trung thực
   gồm 2 hồi quy BFF 502 vòng 21, và guard test
   `mrqc-r22-s6-docs-guard` khóa tổng 46 PASS + 1 PARTIAL + 0 MISSING + 1
   LOẠI TRỪ, mẫu số hiệu dụng 47, đúng 1 PARTIAL là mục 5, mục 9 LOẠI TRỪ
   không PASS và từng mục khớp vòng 21.
4. **Testing (kiểm thử):** chạy guard vòng 22 cùng guard vòng 21 bằng
   vitest, ghi kết quả thật vào báo cáo lát; shim thư viện dùng chung nếu
   cần cho vitest chạy được và gỡ shim trước commit, không commit
   `node_modules/` hay `.env.local`.
5. **Review (rà soát lại):** tự kiểm tra tổng trạng thái bằng 48 (46 PASS +
   1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ), mẫu số hiệu dụng 47 tách bạch với 48
   mục gốc và vòng 22/100, số thứ tự tuần tự 1–48, số đếm khớp cây mã tại
   nền, tiếng Việt có dấu đầy đủ, không chữ Hán, quy trình seed/restore/
   zero-ZZFAKE đủ bước đảo ngược, tồn đọng chuyển vòng sau đầy đủ và không
   ghi giá trị bí mật nào vào tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent kiểm
   tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review thật, ma
   trận hiệu dụng đạt 100% và parent xác minh — vòng 22/100, còn 1 PARTIAL
   chờ seed ZZFAKE chứng minh live, chưa tới điều kiện đó.

## Quy trình seed ZZFAKE tệp HTML toàn văn, restore và zero-ZZFAKE

Mục đích: tạo một văn bản hồ sơ giả lập có đánh dấu ZZFAKE rõ ràng để
web-checker chứng minh live mục 5 trong vòng 22 (BFF
`GET /api/qc/toan-van-ho-so` gọi EMR.API `GetRecordContent` cổng 5335 và
hiển thị toàn văn), thay vì phụ thuộc vào việc hồ sơ demo thật có sẵn tệp
HTML hay không. Đây là quy trình cho parent/web-checker thực thi có kiểm
soát; lát S6 này chỉ ghi quy trình, không tự seed, không tự kiểm tra live,
không tự nâng PASS.

Căn cứ đường đọc thật trong mã tại nền: BFF bắt buộc phiên, lấy identity và
tổ chức từ phiên, gọi EMR.API `POST api/Emr/GetRecordContent` với
`blid`/`bllx`/`zyh`; EMR.API kiểm tra quan hệ hồ sơ theo tổ chức và số nhập
viện (`RequireRelation`), lấy `bllx` từ quan hệ nếu request để trống, rồi
đọc tệp HTML tại thư mục lưu trữ của văn bản (`blxtml`, phải nằm trong
`EmrFileRoot`) với tên tệp `SafeFileName(blxtmc_yj) + ".html"`. Vì vậy seed
phải khớp cả ba lớp: quan hệ hồ sơ, bản ghi văn bản và tệp HTML trên đĩa —
thiếu một lớp thì live vẫn lỗi và không được tính là đã chứng minh.

### Nguyên tắc an toàn (không thương lượng)

- Chỉ seed trên môi trường demo/staging, **tuyệt đối không seed ZZFAKE lên
  production**; trước khi seed phải xác nhận môi trường đích không phải
  production và ghi lại căn cứ xác nhận đó trong báo cáo lượt chạy.
- Mọi dòng dữ liệu và tệp seed đều mang dấu **ZZFAKE** trong mã định danh,
  tên tệp và nội dung hiển thị, kèm dòng chữ "ZZFAKE — DỮ LIỆU GIẢ LẬP KIỂM
  THỬ, KHÔNG PHẢI HỒ SƠ BỆNH ÁN" ngay đầu toàn văn; không dùng tên, số nhập
  viện hay thông tin của người bệnh thật, không trình bày dữ liệu giả như
  dữ liệu thật.
- Ưu tiên tạo dòng quan hệ/bản ghi ZZFAKE mới và tệp HTML ZZFAKE mới, không
  ghi đè tệp hay bản ghi của hồ sơ thật. Nếu buộc phải mượn một quan hệ demo
  có sẵn, phải sao lưu nguyên trạng trường liên quan và tệp gốc (kèm mã băm
  kiểm tra) trước khi sửa, và restore đúng nguyên trạng sau lượt chạy.
- Seed bằng script/quy trình được parent phê duyệt và người quản trị dữ liệu
  demo thực thi, chạy trong giao dịch (transaction) khi ghi cơ sở dữ liệu,
  kiểm tra trùng dấu ZZFAKE trước khi ghi để chạy lại không tạo trùng;
  không sửa tay từng dòng không ghi vết. Mọi mã định danh ZZFAKE đã tạo,
  đường dẫn tệp đã tạo và số lượng trước/sau phải ghi vào nhật ký lượt chạy
  để restore đối chiếu; không ghi mật khẩu hay giá trị bí mật vào nhật ký.
- Đường dẫn tệp seed phải nằm trong `EmrFileRoot` đúng như EMR.API kiểm tra
  containment; tên tệp dùng đúng `SafeFileName(blxtmc_yj) + ".html"` với
  `blxtmc_yj` mang dấu ZZFAKE. Nếu đường dẫn tính ra nằm ngoài gốc lưu trữ
  hoặc trùng tệp có sẵn không phải ZZFAKE thì dừng, không seed.

### Bước 1 — Chuẩn bị và chụp trạng thái trước seed

1. Ghi lại trạng thái dịch vụ trước lượt chạy (EMR.API 5335 đang bật hay
   tắt, danh sách shed hiện hành) và counts hệ thống liên quan; chỉ bật tạm
   EMR.API 5335 trong lượt kiểm tra như vòng 19, tắt và khôi phục danh sách
   shed sau vòng, không để chạy thường trực ngoài chốt của parent.
2. Xác định tổ chức của phiên kiểm tra (tổ chức lấy từ phiên, không khai tay
   ở client) để dòng quan hệ ZZFAKE thuộc đúng tổ chức đó; quan hệ khác tổ
   chức sẽ bị EMR.API chặn đúng thiết kế và không chứng minh được gì.
3. Kiểm tra trước seed: đếm dòng/tệp mang dấu ZZFAKE hiện có trong phạm vi
   liên quan (kể cả cơ sở con ZZFAKE137 đã biết trên demo) và ghi số nền;
   kiểm tra mã định danh ZZFAKE dự định dùng chưa tồn tại.
4. Sao lưu mọi thứ sắp chạm tới (nếu mượn quan hệ demo có sẵn) kèm mã băm;
   nếu tạo mới hoàn toàn, ghi rõ "không ghi đè dữ liệu có sẵn".

### Bước 2 — Seed dữ liệu ZZFAKE và tệp HTML toàn văn

1. Tạo dòng quan hệ hồ sơ ZZFAKE thuộc tổ chức của phiên, với số nhập viện
   `zyh` và mã văn bản `blid` đều mang dấu ZZFAKE, loại bệnh án `bllx` hợp lệ
   để cây văn bản và `GetRecordContent` cùng nhận diện được.
2. Tạo bản ghi văn bản ZZFAKE khớp `blid`/`bllx` trên, với `blxtml` trỏ vào
   thư mục trong `EmrFileRoot` và `blxtmc_yj` mang dấu ZZFAKE; tên hiển thị
   của văn bản (`blmc`) cũng mang dấu ZZFAKE để meta trả về tự khai là giả.
3. Ghi tệp HTML toàn văn ZZFAKE tại đúng đường dẫn EMR.API sẽ đọc
   (`blxtml` + `SafeFileName(blxtmc_yj) + ".html"`), nội dung tiếng Việt có
   dấu đầy đủ gồm: dòng cảnh báo dữ liệu giả lập ở đầu, một mã nhận diện duy
   nhất của lượt chạy dạng `ZZFAKE-MRQC-R22` kèm hậu tố lượt chạy để tìm lại
   và kiểm tra zero-ZZFAKE, tiêu đề, đoạn văn và bảng trình bày như văn bản
   bệnh án thật, không chứa thông tin người bệnh thật, không tài nguyên
   ngoài (không ảnh/liên kết/font từ máy chủ ngoài), không script.
4. Đối chiếu sau seed: counts tăng đúng số dòng/tệp ZZFAKE đã ghi trong nhật
   ký, tệp đọc lại được và mã băm khớp bản đã ghi, không dòng/tệp nào ngoài
   danh sách ZZFAKE bị thay đổi.

### Bước 3 — Chứng minh live mục 5 bằng dữ liệu ZZFAKE

1. Đăng nhập đúng một lần bằng mật khẩu đã xác minh (mật khẩu trích runtime,
   băm MD5 bằng `md5sum`, không ghi giá trị vào báo cáo), sai một lần là
   dừng điều tra, không thử lại.
2. Mở hồ sơ ZZFAKE trong cây bệnh án, bấm nút "Xem" của dòng văn bản (không
   bấm dòng bảng như lỗi driver vòng 19) rồi link "Xem toàn văn hồ sơ";
   chứng minh BFF `GET /api/qc/toan-van-ho-so` thật sự được gọi, trả 200 và
   hiển thị toàn văn ZZFAKE đã seed (thấy dòng cảnh báo dữ liệu giả lập và
   mã nhận diện lượt chạy, không rỗng, không dữ liệu thật) đã làm sạch nội
   dung, meta khớp `blmc`/`zyh`/`bllx` ZZFAKE, đúng tổ chức của phiên.
3. Kiểm tra quyền xem: thiếu phiên bị chặn 401, mã văn bản ZZFAKE với số
   nhập viện/tổ chức không khớp không đọc được; không lộ đường dẫn file trên
   đĩa hay meta thừa trong phản hồi/giao diện.
4. Hiển thị máy tính + điện thoại (Shell mẫu 3, tràn ngang 0, lỗi console
   0), ảnh chụp sau đăng nhập; counts hệ thống không đổi ngoài phần seed đã
   ghi nhật ký, 0 POST ghi qua giao diện trong lượt chứng minh (seed là ghi
   dữ liệu có kiểm soát riêng, không tính là thao tác ghi của cổng).
5. Ca âm tính: khi EMR.API 5335 tắt/lỗi, giao diện báo lỗi tiếng Việt rõ
   ràng, không hiện toàn văn rỗng giả như thành công.
6. Tiêu chí nâng: đủ mọi bằng chứng trên trong cùng một lượt live thì
   parent xét mục 5 PARTIAL → PASS ở vòng kế tiếp; thiếu bất kỳ bằng chứng
   nào thì giữ PARTIAL và ghi rõ phần thiếu, không nâng từng phần. Bằng
   chứng bằng dữ liệu ZZFAKE chỉ chứng minh đường đọc/hiển thị/quyền xem,
   không chứng minh chất lượng dữ liệu hồ sơ thật của bệnh viện.

### Bước 4 — Restore ngay sau lượt chứng minh

1. Restore là bắt buộc ngay sau lượt chạy, kể cả khi chứng minh live thất
   bại giữa chừng: xóa tệp HTML ZZFAKE đã tạo, xóa hoặc vô hiệu hóa đúng các
   dòng quan hệ/bản ghi ZZFAKE đã tạo theo thứ tự ngược lúc seed, hoặc khôi
   phục nguyên trạng trường/tệp đã sao lưu nếu đã mượn quan hệ demo có sẵn
   (đối chiếu mã băm sau khôi phục khớp bản sao lưu).
2. Tắt EMR.API 5335 nếu đã bật tạm và khôi phục danh sách shed về trạng thái
   trước lượt chạy; ghi lại trạng thái dịch vụ sau restore.
3. Kiểm tra sau restore: counts trở về số nền trước seed, tìm dấu ZZFAKE của
   lượt chạy (`ZZFAKE-MRQC-R22` và hậu tố lượt chạy) trong cơ sở dữ liệu demo
   và thư mục lưu trữ tệp cho kết quả 0, mở lại đường toàn văn của mã ZZFAKE
   đã restore phải báo không tìm thấy/lỗi rõ chứ không còn hiển thị toàn văn.
4. Nếu restore không hoàn tất được, dừng và báo parent ngay kèm danh sách
   dòng/tệp ZZFAKE còn sót; không để dữ liệu giả nằm lại không ghi vết và
   không tuyên bố lượt chạy hoàn tất.

### Bước 5 — Kiểm tra zero-ZZFAKE trước production

1. Trước khi go-live production, chạy kiểm tra **zero-ZZFAKE**: đếm mọi dòng
   dữ liệu và tệp chứa dấu ZZFAKE trong cơ sở dữ liệu và thư mục lưu trữ tệp
   của môi trường đích, gồm cả dấu vết seed toàn văn vòng 22 và các dấu
   ZZFAKE cũ đã biết trên demo như cơ sở con ZZFAKE137; kết quả phải bằng 0.
2. Kiểm tra zero-ZZFAKE là cổng chặn go-live: còn bất kỳ dòng/tệp ZZFAKE nào
   thì không go-live, phải restore/xóa có ghi vết rồi kiểm tra lại từ đầu;
   không xóa lặng không nhật ký.
3. Bằng chứng kiểm tra zero-ZZFAKE (lệnh/truy vấn đã chạy, phạm vi đã quét,
   kết quả 0, thời điểm, người chạy) phải đính kèm hồ sơ nghiệm thu
   production; chạy lại kiểm tra này sau restore của mỗi lượt seed và một
   lần cuối ngay trước cắt chuyển production, vì dữ liệu demo có thể bị sao
   chép sang môi trường đích trong quá trình chuẩn bị.
4. Production chỉ nạp dữ liệu thật của bệnh viện; quy trình seed ZZFAKE
   không bao giờ chạy trên production, kể cả để "kiểm tra nhanh".

## Ma trận 48 mục tại vòng 22 (mẫu số hiệu dụng 47, chốt parent 46/47)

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
| 5 | `MedicalCenter/PreView` | `/ho-so/xem-truoc`, `GET /api/qc/toan-van-ho-so` | PARTIAL | Vòng 18 S5 nối đọc toàn văn qua EMR.API `GetRecordContent`, vòng 20 S1 siết làm sạch toàn văn, vòng 21 S1 chuẩn hóa identity/tham số và lỗi GetToken không lộ giao diện, vòng 21 S2/S3 chống tràn mobile và a11y toàn văn; nhưng tại nền vòng 22 vẫn **chưa có bằng chứng live BFF `GET /api/qc/toan-van-ho-so` được gọi và hiển thị toàn văn qua EMR.API cổng 5335** — **giữ PARTIAL, là PARTIAL duy nhất còn lại, chờ seed ZZFAKE tệp HTML toàn văn chứng minh live trong vòng 22 này** theo quy trình seed ZZFAKE ở dưới, **không tự nâng PASS** trước bằng chứng live đó và parent xác minh |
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

## Tổng kết ma trận vòng 22

| Trạng thái | Số mục | Tỉ lệ trên mẫu số hiệu dụng 47 |
|---|---:|---:|
| PASS | 46 | 97,9% |
| PARTIAL (mục 5 toàn văn hồ sơ; chờ seed ZZFAKE chứng minh live vòng 22) | 1 | 2,1% |
| MISSING | 0 | 0% |
| **Tổng hiệu dụng** | **47** | **100%** |
| LOẠI TRỪ (mục 9 DCWriter, ngoài mẫu số hiệu dụng, không ghi PASS) | 1 | — |
| Tổng ma trận gốc | 48 | — |

- Đây là **vòng review 22/100**; 48 là số mục gốc, 47 là mẫu số hiệu dụng,
  22 là số vòng — tách bạch cả ba. Tiến độ theo chốt parent là **46/47**.
- PARTIAL duy nhất còn lại là mục 5: chưa có bằng chứng live BFF toàn văn
  được gọi và hiển thị toàn văn qua EMR.API 5335. Vòng 22 đóng bằng seed
  ZZFAKE tệp HTML toàn văn chứng minh live theo quy trình ở trên, kèm
  restore và kiểm tra zero-ZZFAKE; không tự nâng PASS trong tài liệu này,
  chỉ xét nâng sau khi web-checker báo đủ bằng chứng và parent xác minh.
- Chưa đạt điều kiện xóa Web MVC: còn 1 PARTIAL chờ chứng minh live và mới
  ở vòng 22/100.
- Thao tác ghi khi kiểm tra live phải ghi có kiểm soát, đảo ngược được, chỉ
  trên dữ liệu ZZFAKE theo chốt hiện hành, hoặc kiểm tra bằng dữ liệu không
  hợp lệ trước khi lưu; đăng nhập live tối đa một lần với đúng mật khẩu đã
  xác minh (mật khẩu trích runtime, băm MD5 bằng `md5sum`, không ghi giá trị
  vào tài liệu), sai một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)

1. **Đóng mục 5 toàn văn hồ sơ bằng seed ZZFAKE chứng minh live trong vòng
   22** (việc của parent/web-checker, điều kiện duy nhất để xét nâng PASS
   mục 5, qua đó ma trận hiệu dụng đạt 47/47): thực thi đúng quy trình seed
   ZZFAKE tệp HTML toàn văn ở trên — chụp trạng thái trước seed, seed quan
   hệ/bản ghi/tệp HTML ZZFAKE khớp `blid`/`bllx`/`zyh`/`blxtml`/`blxtmc_yj`
   trong `EmrFileRoot`, bật tạm EMR.API 5335, đăng nhập một lần, bấm nút
   "Xem" rồi link "Xem toàn văn hồ sơ", chứng minh BFF
   `GET /api/qc/toan-van-ho-so` trả 200 và hiển thị toàn văn ZZFAKE đã làm
   sạch trên máy tính + điện thoại, kiểm tra quyền xem và ca âm tính khi
   EMR.API tắt, rồi restore ngay và kiểm tra dấu ZZFAKE của lượt chạy còn 0.
   Thiếu bất kỳ bằng chứng nào thì giữ PARTIAL, không nâng từng phần.
2. **2 hồi quy BFF 502 vòng 21 chưa đóng:** vòng 21 ghi nhận 2 hồi quy BFF
   trả 502 khi kiểm tra live; chi tiết endpoint/thời điểm thuộc báo cáo
   live vòng 21 của web-checker/parent và không nằm trong nền mã
   `5c118b244` này, nên tài liệu này không bịa endpoint hay nguyên nhân.
   Vòng 22 phải tái kiểm tra đúng 2 trường hợp đó, phân biệt rõ lỗi do dịch
   vụ thượng nguồn đang tắt/shed với hồi quy mã thật từ các lát vòng 21
   (S1 toàn văn, S4 bí mật), ghi endpoint, mã trạng thái, thời điểm và trạng
   thái thượng nguồn cho từng trường hợp; nếu là hồi quy mã thì lát code
   vòng 22 sửa và web-checker kiểm tra lại live trước khi tuyên bố đã hết.
   Chừng nào 2 hồi quy này chưa có kết quả tái kiểm tra, không tuyên bố BFF
   đã sạch hồi quy 502; nếu tái kiểm tra cho thấy một mục đang PASS bị ảnh
   hưởng chức năng thật, parent phải chốt lại trạng thái mục đó thay vì giữ
   nguyên 46/47 theo thói quen.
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
   code các vòng sau theo nghiên cứu vòng 18–21, không tính vào mẫu số 47
   của web-mrqc trừ phần toàn văn thuộc mục 5.
6. Kiểm tra bằng trình đọc màn hình thật (screen-reader) vẫn BLOCKED: môi
   trường máy ảo không có NVDA/VoiceOver/Orca, mới có bằng chứng mức mã
   nguồn và guard; không nhận là đã kiểm tra screen-reader thật.
7. Secret phiên cho môi trường staging đã được cấp với độ dài **≥32 ký tự**
   (đủ ngưỡng fail-closed); giá trị bí mật không ghi vào tài liệu này.
   Production vẫn phải cấp secret thật riêng trước khi triển khai, không
   dùng chung secret staging.
8. Kiểm tra zero-ZZFAKE trước production là cổng chặn go-live độc lập với
   ma trận 47 mục: còn dòng/tệp ZZFAKE nào (gồm seed toàn văn vòng 22 và cơ
   sở con ZZFAKE137 trên demo) trong môi trường đích thì không go-live, phải
   restore/xóa có ghi vết, kiểm tra lại kết quả 0 và đính kèm bằng chứng vào
   hồ sơ nghiệm thu như bước 5 của quy trình seed ở trên.
9. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–21 (sổ thiếu sót duy nhất,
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
   nghiệm thu bốn tầng, kiểm thử ghi dữ liệu giả lập, và theo nghiên cứu vòng
   21: làm sạch HTML toàn văn bằng trình phân tích cú pháp theo danh sách cho
   phép thay regex denylist, CSP hai nhịp báo cáo trước/thực thi sau kèm
   `no-store`/`no-referrer`/`nosniff` cho phản hồi toàn văn, chặn tài nguyên
   ngoài trong toàn văn, dấu vết bản in/bản sao toàn văn) chưa có mã đầy đủ;
   là hướng phát triển các vòng sau, không tính vào mẫu số hiệu dụng 47.
10. Chưa kiểm tra live trong lát S6 này; web-checker vòng 22 phải báo riêng
    kết quả live gồm mục 5 theo residual 1 (seed ZZFAKE + EMR.API 5335 +
    restore), tái kiểm tra 2 hồi quy BFF 502 vòng 21 theo residual 2, Shell
    mẫu 3, phiên đăng nhập không hết hạn sớm, giao diện máy tính/điện thoại,
    số thao tác ghi và ảnh chụp sau đăng nhập.
