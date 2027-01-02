# Kiểm kê web-mrqc — vòng review 73/100

- **Nền mã nguồn:** `0dee7ba0d` (đã merge đủ vòng 72: S1–S6 và nghiên cứu
  vòng 72 về kiểm soát chất lượng hồ sơ té ngã trong bệnh viện, đánh giá
  nguy cơ toàn diện, biện pháp phòng ngừa cá thể hóa, thuốc làm tăng nguy
  cơ ngã, sự kiện ngã và chấn thương, rà soát sau ngã và bàn giao khi ra
  viện), nhánh `dot-mrqc-r73-s6`, lát S6 tài liệu/kiểm kê.
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-73.md` và guard test mới
  `tests/unit/mrqc-r73-s6-docs-guard.test.ts`. Không sửa mã sản phẩm, không
  chạm `src/**`, không merge, không push, không chạm HO71, không đăng nhập,
  không build, không seed dữ liệu và không kiểm tra live trong lát này.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **47** là **mẫu số hiệu dụng** sau khi loại trừ 1 mục chết tại gốc (mục 9
  DCWriter); **73/100** là số **vòng review**. Ba con số 48, 47 và 73 khác
  khái niệm, không được đọc gộp: ma trận mục không phải vòng review, và
  vòng review không phải số mục.
- **Chốt vòng 73: giữ nguyên 47/47 mục hiệu dụng PASS**, không có mục nào
  chuyển trạng thái so với vòng 72. Cả 48 dòng trạng thái (47 PASS + 1
  LOẠI TRỪ) khớp từng mục với `docs/kiem-ke-vong-72.md` tại nền, guard vòng
  73 kiểm chứng điều này bằng cách so sánh từng action giữa hai tài liệu
  (so sánh thật hai tài liệu khác nhau, không so một tài liệu với chính nó).
  Mục 9 DCWriter là LOẠI TRỪ, loại trừ không phải PASS, không tính vào tử
  số lẫn mẫu số hiệu dụng. Lát S6 không tự nâng PASS và không tự tạo bằng
  chứng live; nguồn chốt 47/47 vẫn là chốt parent ở vòng 25 trên bằng chứng
  web-checker vòng 24 cho mục 5 toàn văn hồ sơ, giữ nguyên qua các vòng sau.
- **Nợ live vòng 72 BLOCKED-RAM 0/46, chuyển vòng 73, không tự nhận đã
  đóng:** web-check vòng 72 bị BLOCKED-RAM 0/46 theo bàn giao parent
  (không kiểm được màn nào trong 46 màn dự kiến), nên nợ hồi quy live của
  các lát vòng 72 và toàn bộ nợ vòng 68–71 chưa trả đều chuyển sang
  web-check vòng 73. Lát S6 vòng 73 không đăng nhập, không kiểm tra live
  nên không tự nhận
  nợ live vòng 72 đã đóng và không đổi trạng thái mục nào vì nó; parent
  chốt đóng sau web-check vòng 73.
- **Console Hồ sơ QC đã sửa ở vòng 69, bổ sung chốt chống điều hướng chồng
  ở S2 vòng 72, chờ web-check vòng 73 xác minh live, chưa tự nhận đóng:**
  tồn đọng console mờ ở màn Hồ sơ QC (residual 36) đã được truy vết tới lỗi
  `TypeError: Error in input stream` trên console trình duyệt khi bấm nhóm
  Hồ sơ QC: liên kết menu chính `next/link` tắt tải trước theo viewport vẫn
  tải trước RSC khi rê chuột/chạm mục, trang đích `force-dynamic` nên hover
  bắn fetch thật, bấm ngay sau đó hủy stream đang bay. S2 vòng 69 đã sửa ở
  mức mã nguồn bằng liên kết điều hướng chính tự điều hướng client khi bấm
  thường (giữ `href` thật cho mở tab mới/sao chép địa chỉ, phím bổ
  trợ/chuột giữa để trình duyệt xử lý), hết hover prefetch RSC gây lỗi
  console đó; S2 vòng 70 mở rộng cùng cách sửa cho liên kết nội dung bằng
  `ContentLink` dùng `router.push`, bỏ `next/link` hover-prefetch ở các
  liên kết nội dung; S2 vòng 72 thêm chốt chống điều hướng chồng
  NavLink/ContentLink hết cắt stream RSC gây `Error in input stream`. Ghi
  trung thực giới hạn bằng chứng: tại nền `0dee7ba0d` các sửa này mới có
  bằng chứng mức mã nguồn và guard unit, sửa console S2 vòng 72 chưa xác
  minh live vì web-check vòng 72 BLOCKED-RAM 0/46 và không có tài liệu kết
  quả web-check vòng 71 trong `docs/`; web-checker vòng 73 phải xác minh
  live trên máy tính và điện thoại (rê chuột/chạm rồi bấm nhóm Hồ sơ QC,
  các mục menu chính và liên kết nội dung, bấm chồng/điều hướng chồng không
  cắt stream RSC, console sạch, điều hướng đúng, mở tab mới vẫn được), chụp
  bằng chứng và báo riêng kết quả. Lát S6 vòng 73 không tự nhận tồn đọng
  console này đã đóng; parent chốt đóng sau web-check vòng 73.
- **Nợ live các lát vòng 72, chờ web-check vòng 73:** các lát vòng 72 đã
  merge vào nền (S1 chuẩn hóa trường danh tính vô hướng tại cửa nạp phiên
  fail-closed; S2 chốt chống điều hướng chồng NavLink/ContentLink hết cắt
  stream RSC `Error in input stream`; S3 StaffByDuty nút bị khóa
  `aria-describedby` lý do đang tải; S4 chặn BLesk/sask Tezos trần
  fail-closed trong secret-guard/strip; S5 ô nhập/select/textarea có viền
  active khi chạm trên máy chỉ chạm trong globals.css; S6 kiểm kê vòng 72;
  nghiên cứu vòng 72 về té ngã trong bệnh viện) mới có bằng chứng mức mã
  nguồn và guard unit tại nền, chưa có bằng chứng live vì web-check vòng 72
  BLOCKED-RAM 0/46. Web-checker vòng 73 phải hồi quy live các thay đổi này
  trên máy tính và điện thoại cùng các màn hồi quy thường trực
  (residual 5, 6, 12, 13, 36, 44, 45, 46); lát S6 vòng 73
  không tự nhận nợ live vòng 72 đã đóng.
- **Nợ live cũ và giới hạn bằng chứng:** nợ hồi quy live tích lũy tới hết
  vòng 67 đã được web-check vòng 68 trả theo chốt parent giao lát S6 vòng
  69 (không có tài liệu kết quả web-check vòng 68 trong `docs/` tại nền
  vòng 69, không bịa chi tiết lượt chạy). Các lát vòng 68 thuộc phạm vi hồi
  quy của web-check vòng 69, các lát vòng 69 thuộc phạm vi hồi quy của
  web-check vòng 70 cùng xác minh console Hồ sơ QC, các lát vòng 70 thuộc
  phạm vi hồi quy của web-check vòng 71 và các lát vòng 71 thuộc phạm vi
  hồi quy của web-check vòng 72; tại nền `0dee7ba0d` không có tài liệu kết
  quả web-check vòng 69, vòng 70 hay vòng 71 trong `docs/` và web-check
  vòng 72 BLOCKED-RAM 0/46, nên lát S6 vòng 73 không tự nhận nợ live vòng
  68, vòng 69, vòng 70 và vòng 71 đã đóng theo từng lát, và web-check vòng
  73 hồi quy lại các màn thường trực cùng các lát vòng 71 và vòng 72. Việc
  trả nợ cũ không tự nâng trạng thái mục nào vì ma trận đã ở 47/47 từ
  trước.
- **Route sso-adopt và chuẩn hóa danh sách mã vòng 68–72:** chuỗi cải tiến
  mục 48 `Login/UALogin` các vòng 33–67 (đối chiếu danh tính SSO, cookie
  BFF chết còn SSO sống nhận lại phiên giữ deep link an toàn, điều hướng
  client RSC, đăng xuất xóa cookie SSO và hủy token phía máy chủ, cache
  token khóa theo host/tài khoản, trần phiên liên kết, đăng xuất hủy mọi
  phiên cùng người trong cổng, khóa client Redis/BaseAPI theo cấu hình hiện
  tại, wrapper token tự hủy cache xin lại đúng 1 lần, guard operator/tổ
  chức, menu và qc routes fail-closed tổ chức, enrich `BuildLoginStatusOpr`
  đối chiếu tổ chức phiên và lệch cơ sở anh em fail-closed) đã được trả nợ
  hồi quy live ở web-check vòng 68 theo chốt parent. S1 vòng 68 chuẩn hóa
  `roleIdList` trước enrich/menu/sso-admin, S1 vòng 69 chuẩn hóa
  `roleCodeList`/`yfbmCodeList` tại cửa nạp phiên, S1 vòng 70 chuẩn hóa
  fail-closed mã người thao tác đường ghi QC, S1 vòng 71 cho `userCode`
  trắng/bẩn lùi về `rygh` sạch ở các route ghi QC và S1 vòng 72 chuẩn hóa
  trường danh tính vô hướng tại cửa nạp phiên fail-closed; bằng chứng tại
  nền là test mức mã nguồn, chờ hồi quy live vòng 73. Phiên BFF liên cổng
  chưa hủy chéo vẫn là tồn đọng thiết kế (residual 19), không tự nhận đã
  xử lý.
- **Tài liệu đối chiếu:** `docs/kiem-ke-vong-72.md` (ma trận vòng 72 tại
  nền: 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ trên mẫu số hiệu dụng
  47, khớp từng mục vòng 71), `docs/kiem-ke-vong-22.md` (quy trình seed
  ZZFAKE/restore/zero-ZZFAKE đầy đủ) và `docs/round72-research.md` (kiểm
  soát chất lượng hồ sơ té ngã trong bệnh viện: đánh giá nguy cơ toàn diện,
  biện pháp phòng ngừa cá thể hóa, thuốc làm tăng nguy cơ ngã, sự kiện ngã
  và chấn thương, rà soát sau ngã và bàn giao khi ra viện).
- **Fixture Slack vòng 39 và S4 các vòng sau:** fixture URL webhook Slack
  trong test S4 vòng 39 là giá trị giả lập ghép từ biến để qua push
  protection của GitHub, không phải bí mật thật, không ghi giá trị nào vào
  tài liệu này. Chuỗi chặn secret trần trong secret-guard/strip đã mở rộng
  qua các vòng 40–71, S4 vòng 72 chặn BLesk/sask Tezos trần fail-closed;
  việc này không đổi trạng thái mục nào trong ma trận (chi tiết residual 14).

## Đối chiếu vòng 72 sang vòng 73: không chuyển trạng thái

Không mục nào chuyển trạng thái: **47 PASS**; PARTIAL 0; MISSING 0;
LOẠI TRỪ 1. Tổng ma trận gốc 48, mẫu số hiệu dụng 47, tiến độ **47/47**,
giữ nguyên như vòng 72. Các lát vòng 72 đã merge vào nền (S1 chuẩn hóa
trường danh tính vô hướng tại cửa nạp phiên fail-closed; S2 chốt chống điều
hướng chồng NavLink/ContentLink hết cắt stream RSC `Error in input
stream`; S3 StaffByDuty nút bị khóa `aria-describedby` lý do đang tải; S4
chặn BLesk/sask Tezos trần fail-closed; S5 ô nhập/select/textarea có viền
active khi chạm trên máy chỉ chạm; S6 kiểm kê vòng 72; nghiên cứu vòng 72
về té ngã trong bệnh viện) không làm thay đổi trạng thái mục nào trong ma
trận; chúng là cải tiến trong các mục đã PASS và cần hồi quy live vòng 73
vì web-check vòng 72 BLOCKED-RAM 0/46. Console Hồ sơ QC đã sửa vòng 69 và
bổ sung ở S2 vòng 72 chờ web-check vòng 73 xác minh live, chưa tự nhận
đóng.

| Mục | Vòng 72 (tài liệu tại nền) | Vòng 73 | Căn cứ |
|---|---|---|---|
| 5 `MedicalCenter/PreView` (toàn văn hồ sơ) | PASS | PASS | Giữ nguyên PASS theo chốt parent vòng 25 trên bằng chứng web-checker vòng 24; giới hạn bằng chứng ZZFAKE ghi ở residual 4 |
| 9 `MedicalCenter/MoreHandleDCWriterServicePage` (DCWriter) | LOẠI TRỪ | LOẠI TRỪ | Action gốc chết tại gốc, phê duyệt parent từ vòng 19; năng lực DCWriter vẫn BLOCKED ngoài mẫu số, không ghi PASS |
| 29 `SysUser/Index` (`/nguoi-dung`) | PASS | PASS | Không đổi; màn `/nguoi-dung limit=100` vẫn là màn hồi quy live thường trực (residual 5) |
| 32 `SysUser/Selector` (`/nguoi-dung/chon`) | PASS | PASS | Không đổi; hồi quy live thường trực máy tính + điện thoại (residual 6) |
| 35 `SysUser/UpdateUserRole` | PASS | PASS | PASS theo chốt parent vòng 21, giữ nguyên; hồi quy ghi chỉ trên tài khoản ZZFAKE |
| 45 `Home/SwithOrg` | PASS | PASS | PASS theo chốt parent vòng 20, giữ nguyên; giới hạn một cơ sở của tài khoản demo ghi ở residual 8 |
| 48 `Login/UALogin` (`GET /api/auth/sso-adopt`) | PASS | PASS | Không đổi trạng thái; nợ hồi quy live cũ đã trả vòng 68, S1 vòng 72 chuẩn hóa trường danh tính vô hướng tại cửa nạp phiên fail-closed chờ hồi quy live vòng 73, phiên BFF liên cổng chưa hủy chéo (residual 19) |

Mục 9 DCWriter giữ nguyên **LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê
duyệt parent từ vòng 19 (action gốc chết tại gốc, căn cứ
`docs/round18-research.md`, tiền lệ 56 route chết tại gốc của web-base-hosp
được người dùng ký duyệt loại bỏ ngày 25/12/2026), **không ghi PASS**,
không hồi sinh ActiveX/Internet Explorer, không mô phỏng lại giao thức
DCWriter. Loại trừ không phải PASS: mục này không tính vào tử số lẫn mẫu
số hiệu dụng 47. Nhu cầu đọc toàn văn thuộc mục 5; soạn thảo văn bản bệnh
án thuộc cổng EMR.

## Đếm thật tại nền `0dee7ba0d` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 26 |
| API | `find src/app/api -name route.ts \| wc -l` | 39 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 658 |
| Tài liệu | `ls docs/ \| wc -l` | 145 |

Guard của lát này là tệp unit thứ 659 và tài liệu này là tệp `docs/` thứ 146
sau khi thêm (guard/tài liệu mới làm tăng số đếm sau khi thêm); số tại nền
vẫn ghi như trên để đối chiếu được. So với nền vòng 72 (26 trang, 39 API,
651 unit, 143 tài liệu): số trang và API không đổi, thêm 7 unit và 2 tài
liệu từ các lát vòng 72 (S1 chuẩn hóa trường danh tính vô hướng tại cửa nạp
phiên fail-closed, S2 chốt chống điều hướng chồng NavLink/ContentLink, S3
StaffByDuty nút bị khóa `aria-describedby` lý do đang tải, S4 chặn
BLesk/sask Tezos trần, S5 ô nhập/select/textarea có viền active khi chạm
trên máy chỉ chạm, S6 kiểm kê vòng 72, nghiên cứu vòng 72 về té ngã trong
bệnh viện). Đếm mã không phải bằng chứng live: web-check vòng 72
BLOCKED-RAM 0/46 nên các lát vòng 72 chờ web-check vòng 73 và console Hồ sơ
QC đã sửa vòng 69, bổ sung ở S2 vòng 72, chờ web-check vòng 73 xác minh
live, chưa tự nhận đóng.

## Quy trình sáu bước của vòng 73 (lát S6)

1. **Planning (lập kế hoạch):** rà ma trận vòng 72 tại nền `0dee7ba0d`, đếm
   thật trang/API/unit/docs bằng lệnh đếm ghi ở trên, xác định lát S6 chỉ
   tạo tài liệu vòng 73 và guard, không chạm mã sản phẩm, không đăng
   nhập/build/seed, không chạm HO71.
2. **Review (rà soát kế hoạch):** đối chiếu chỉ đạo giữ nguyên 47/47 với
   tài liệu vòng 72 tại nền (đã là 47/47), kết luận vòng 73 không chuyển
   trạng thái mục nào, cả 48 dòng khớp từng mục vòng 72; ghi rõ web-check
   vòng 72 BLOCKED-RAM 0/46 chuyển toàn bộ nợ live sang vòng 73, console Hồ
   sơ QC đã sửa ở S2 vòng 69, mở rộng cho liên kết nội dung ở S2 vòng 70 và
   bổ sung chốt chống điều hướng chồng ở S2 vòng 72 (hết cắt stream RSC gây
   `Error in input stream`) chưa xác minh live, không tự nhận đóng, nợ live
   các lát vòng 72 chờ web-check vòng 73, giới hạn bằng chứng nợ vòng
   68–71 (không có tài liệu kết quả web-check vòng 69, vòng 70 hay vòng 71
   trong `docs/` tại nền và web-check vòng 72 BLOCKED-RAM 0/46), mục 9 giữ
   LOẠI TRỪ với năng lực DCWriter BLOCKED, screen-reader BLOCKED, nhãn menu
   DB không dấu, phiên BFF liên cổng chưa hủy chéo và các residual khác đầy
   đủ.
3. **Development (thực hiện):** viết tài liệu vòng 73 này với bảng 48 mục
   đầy đủ đánh số tuần tự chép trạng thái từng mục từ vòng 72, số đếm thật
   tại nền kèm lệnh đếm, residual trung thực, và guard test
   `mrqc-r73-s6-docs-guard` khóa tổng 47 PASS + 0 PARTIAL + 0 MISSING + 1
   LOẠI TRỪ, mẫu số hiệu dụng 47, mục 9 LOẠI TRỪ không PASS và từng mục
   khớp vòng 72 không ngoại lệ (guard so hai tài liệu khác nhau).
4. **Testing (kiểm thử):** chạy guard vòng 73 kèm guard vòng 72 bằng
   vitest, ghi kết quả thật vào báo cáo lát; shim thư viện dùng chung nếu
   cần cho vitest chạy được và gỡ shim trước commit, không commit
   `node_modules/` hay `.env.local` hay symlink.
5. **Review (rà soát lại):** tự kiểm tra tổng trạng thái bằng 48 (47 PASS +
   0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ), mẫu số hiệu dụng 47 tách bạch với
   48 mục gốc và vòng 73/100, số thứ tự tuần tự 1–48, số đếm khớp cây mã
   tại nền, tiếng Việt có dấu đầy đủ, không chữ Hán, tồn đọng chuyển vòng
   sau đầy đủ và không ghi giá trị bí mật nào vào tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent
   kiểm tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review
   thật, ma trận hiệu dụng đạt 100% và parent xác minh — dù ma trận đã
   47/47, mới ở vòng 73/100 nên chưa tới điều kiện đó.

## Ma trận 48 mục tại vòng 73 (mẫu số hiệu dụng 47, giữ nguyên 47/47)

Định nghĩa trạng thái giữ nguyên các vòng trước: PASS là có tương đương
Next.js nối dữ liệu thật và đã có bằng chứng tương ứng (mức mã nguồn cho
các mục cũ, live vòng 19 cho 7 mục, chốt parent cho mục 45 với giới hạn
ghi rõ, cho mục 35 ở vòng 21 và cho mục 5 ở vòng 25 trên bằng chứng
web-checker vòng 24); PARTIAL là tương đương một phần, chưa đủ bằng chứng
live cho phần còn lại; MISSING là chưa có tương đương đã xác minh; LOẠI
TRỪ là action gốc chết tại gốc, được parent phê duyệt loại khỏi ma trận
hiệu dụng, không tính PASS và không tính vào mẫu số hiệu dụng. Bảng dưới
đây giữ nguyên từng dòng trạng thái và ghi chú căn cứ của vòng 72 để đối
chiếu được; vòng 73 không thêm bằng chứng live mới trong lát S6. Web-check
vòng 72 BLOCKED-RAM 0/46 nên các lát vòng 72 chờ web-check vòng 73 và
console Hồ sơ QC đã sửa vòng 69, bổ sung ở S2 vòng 72, chờ web-check vòng
73 xác minh live, chưa tự nhận đóng.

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

## Tổng kết ma trận vòng 73

| Trạng thái | Số mục | Tỉ lệ trên mẫu số hiệu dụng 47 |
|---|---:|---:|
| PASS | 47 | 100% |
| PARTIAL | 0 | 0% |
| MISSING | 0 | 0% |
| **Tổng hiệu dụng** | **47** | **100%** |
| LOẠI TRỪ (mục 9 DCWriter, ngoài mẫu số hiệu dụng, không ghi PASS) | 1 | — |
| Tổng ma trận gốc | 48 | — |

- Đây là **vòng review 73/100**; 48 là số mục gốc, 47 là mẫu số hiệu dụng
  và 73 là số vòng review hiện tại — ba con số khác nhau, khác khái niệm,
  tách bạch cả ba. Tiến độ vòng 73 giữ nguyên **47/47** mục hiệu dụng,
  khớp từng mục với vòng 72, không mục nào chuyển trạng thái.
- 47/47 không có nghĩa mọi năng lực đã xong: mục 9 DCWriter vẫn LOẠI TRỪ
  với năng lực gốc BLOCKED, screen-reader thật vẫn BLOCKED, nhãn menu DB
  không dấu vẫn còn, web-check vòng 72 BLOCKED-RAM 0/46 chuyển nợ live sang
  vòng 73, console Hồ sơ QC đã sửa vòng 69 và bổ sung ở S2 vòng 72 chờ
  web-check vòng 73 xác minh live chưa tự nhận đóng và sổ thiếu sót nghiên
  cứu vòng 1–72 chưa có mã đầy đủ (xem residual).
- Chưa đạt điều kiện xóa Web MVC (chưa đủ cổng xóa Web MVC): ma trận hiệu
  dụng đã 100% nhưng mới ở vòng 73/100, cần đủ 100 vòng review thật và
  parent xác minh.
- Thao tác ghi khi kiểm tra live phải ghi có kiểm soát, đảo ngược được,
  chỉ trên dữ liệu ZZFAKE theo chốt hiện hành, hoặc kiểm tra bằng dữ liệu
  không hợp lệ trước khi lưu; đăng nhập live tối đa một lần với đúng mật
  khẩu đã xác minh (mật khẩu trích runtime, băm MD5 bằng `md5sum`, không
  ghi giá trị vào tài liệu), sai một lần là dừng điều tra.

## Tồn đọng chuyển vòng sau (residual)

1. **DCWriter BLOCKED:** mục 9 `MoreHandleDCWriterServicePage` LOẠI TRỪ
   khỏi mẫu số hiệu dụng và không ghi PASS; năng lực soạn thảo
   DCSoft.Writer/ActiveX/Internet Explorer đã hết vòng đời nên vẫn BLOCKED,
   không hồi sinh ActiveX/Internet Explorer, không mô phỏng giao thức
   DCWriter. Năng lực còn thiếu thật phía sau nó — hiển thị toàn văn chỉ
   đọc đạt chuẩn ký/khóa (phần thuộc mục 5) và soạn thảo web theo mục/trường
   ở cổng EMR — là việc code các vòng sau, không tính vào mẫu số 47 của
   web-mrqc trừ phần toàn văn thuộc mục 5.

2. **Screen-reader BLOCKED:** kiểm tra bằng trình đọc màn hình thật vẫn
   BLOCKED: môi trường máy ảo không có NVDA/VoiceOver/Orca, mới có bằng
   chứng mức mã nguồn và guard; không nhận là đã kiểm tra screen-reader thật.

3. **Nhãn menu DB gốc không dấu:** nhãn menu DB không dấu lấy từ cơ sở dữ
   liệu gốc còn không dấu ở phía dữ liệu nguồn, nên menu hiển thị có thể
   chưa có dấu đầy đủ dù giao diện tĩnh đã có dấu. Cần sửa ở dữ liệu
   nguồn/seed của môi trường đích (kèm kiểm tra mã hóa cột trước production)
   rồi hồi quy live menu sau đăng nhập; là nợ chất lượng tiếng Việt phải
   đóng trước nghiệm thu production, không đổi trạng thái mục 36.

4. **Giới hạn bằng chứng mục 5 toàn văn hồ sơ:** PASS mục 5 dựa trên chốt
   parent vòng 25 xác nhận bằng chứng web-checker vòng 24 bằng dữ liệu
   ZZFAKE qua EMR.API 5335; bằng chứng đó chỉ chứng minh đường đọc/hiển
   thị/quyền xem, không chứng minh chất lượng dữ liệu hồ sơ thật của bệnh
   viện. Các vòng sau vẫn hồi quy toàn văn theo quy trình seed
   ZZFAKE/restore/zero-ZZFAKE ở `docs/kiem-ke-vong-22.md`, gồm ca âm tính
   khi EMR.API 5335 tắt/lỗi phải báo lỗi tiếng Việt rõ ràng. Seed ZZFAKE là
   dữ liệu giả lập có đánh dấu rõ, đảo ngược được, chỉ dùng trên môi trường
   demo/staging, tuyệt đối không seed ZZFAKE lên production.

5. **Hai màn hồi quy thường trực:** `/nguoi-dung limit=100` và `/nhat-ky`
   (20 dòng) — hai màn từng BFF 502 ở vòng 21 do secret-guard chặn oan
   GUID/mã định danh lành tính, đã sửa từ vòng 22 S4. Mỗi vòng web-check
   vẫn báo riêng từng màn; còn 502/sai dữ liệu thì phân biệt thượng nguồn
   tắt/shed với hồi quy mã thật.

6. **Selector (mục 32/34) hồi quy live thường trực:** web-checker mỗi vòng
   hồi quy live màn chọn người dùng `/nguoi-dung/chon` máy tính + điện
   thoại, cây tổ chức thật và nút xác nhận lựa chọn; S3 vòng 69 a11y
   UserSelectorClient (vùng sống luôn mounted, cứu focus, Label-in-Name khi
   bận, lý do khóa), S2 vòng 70 liên kết nội dung `ContentLink` và S2 vòng
   71 năm component con còn sót gạch trần thành fallback tiếng Việt có dấu
   trên màn này chờ hồi quy live vòng 73 cùng màn này (web-check vòng 72 BLOCKED-RAM 0/46 nên chưa kiểm được màn này).

7. Mục 35 `UpdateUserRole` đã PASS theo chốt parent vòng 21; các vòng sau
   chỉ hồi quy ghi vai trò có kiểm soát trên tài khoản ZZFAKE, không ghi
   lên tài khoản thật, không mở lại PARTIAL trừ khi parent chốt khác.

8. Mục 45 `SwithOrg` đã PASS theo chốt parent từ vòng 20; giới hạn còn lại
   ghi trung thực: tài khoản demo hiện chỉ có một cơ sở nên chưa chứng minh
   chuyển/khôi phục giữa hai cơ sở thật trên live. Không mở lại PARTIAL trừ
   khi parent chốt khác.

9. Secret phiên cho môi trường staging đã được cấp với độ dài ≥32 ký tự
   (đủ ngưỡng fail-closed); giá trị bí mật không ghi vào tài liệu này.
   Production vẫn phải cấp secret thật riêng trước khi triển khai, không
   dùng chung secret staging.

10. Kiểm tra zero-ZZFAKE trước production là cổng chặn go-live độc lập với
    ma trận 47 mục: còn dòng/tệp ZZFAKE nào (gồm seed toàn văn và cơ sở con
    ZZFAKE137 trên demo) trong môi trường đích thì không go-live, phải
    restore/xóa có ghi vết và kiểm tra lại kết quả 0. Nói ngắn gọn: ZZFAKE
    phải về zero trước production.

11. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–72 (sổ thiếu sót duy nhất,
    hàng đợi kiểm tra, chấm điểm theo phiên bản tiêu chí, chỉ số quá hạn,
    phân tầng rủi ro/lấy mẫu, ba cổng kiểm tra, vòng đời tiêu chí/kháng
    nghị, cải tiến hệ thống, chống tái phạm, quản trị truy cập và nhật ký
    kiểm toán hồ sơ, hiệu chuẩn liên người chấm, toàn vẹn định danh người
    bệnh, đối soát liên thông hồ sơ, chất lượng mã hóa ICD-10 và sẵn sàng
    DRG, ký xác nhận điện tử/chữ ký số, không giấy/lưu trữ dài hạn, sẵn sàng
    giám định BHYT, rà soát tử vong/biến chứng, quản trị khép kín kết quả
    cận lâm sàng, hiển thị toàn văn chỉ đọc/soạn thảo web thay DCWriter ở
    cổng EMR, làm sạch HTML toàn văn, CSP hai nhịp, dấu vết bản in/bản sao
    toàn văn, hồ sơ truyền máu truy vết đơn vị máu theo lô, hồ sơ dinh
    dưỡng lâm sàng và hội chứng nuôi ăn lại, và các chủ đề chuyên sâu từng
    vòng tới nghiên cứu vòng 70 về dự phòng huyết khối tĩnh mạch mắc phải
    trong bệnh viện, nghiên cứu vòng 71 về tổn thương do áp lực mắc phải
    trong bệnh viện và nghiên cứu vòng 72 về té ngã trong bệnh viện, đánh
    giá nguy cơ toàn diện, biện pháp phòng ngừa cá thể hóa, thuốc làm tăng
    nguy cơ ngã, sự kiện ngã và chấn thương, rà soát sau ngã và bàn giao
    khi ra viện) chưa có mã đầy đủ; là hướng phát triển các vòng sau, không tính vào mẫu số hiệu
    dụng 47.

12. **Nợ live cũ và nợ mới chờ vòng 73:** nợ hồi quy live tích lũy tới hết
    vòng 67 đã trả ở web-check vòng 68 theo chốt parent giao lát S6 vòng 69;
    không có tài liệu kết quả web-check vòng 68 trong `docs/` nên không ghi
    chi tiết lượt chạy tại đây. Các lát vòng 68 thuộc phạm vi hồi quy của
    web-check vòng 69, các lát vòng 69 thuộc phạm vi hồi quy của web-check
    vòng 70, các lát vòng 70 thuộc phạm vi hồi quy của web-check vòng 71 và
    các lát vòng 71 thuộc phạm vi hồi quy của web-check vòng 72; tại nền
    `0dee7ba0d` không có tài liệu kết quả web-check vòng 69, vòng 70 hay
    vòng 71 trong `docs/`, và web-check vòng 72 bị BLOCKED-RAM 0/46 (không
    kiểm được màn nào trong 46 màn dự kiến) theo bàn giao parent, nên lát
    S6 vòng 73 không tự nhận nợ vòng 68, vòng 69, vòng 70 và vòng 71 đã
    đóng theo từng lát. Còn chờ web-check vòng 73: các lát vòng 72
    (residual 46), các lát vòng 71 (residual 45), xác minh live console Hồ
    sơ QC đã sửa vòng 69 và bổ sung chốt chống điều hướng chồng ở S2 vòng
    72 (residual 36), hai màn thường trực (residual 5), Selector
    (residual 6), route sso-adopt với chuẩn hóa trường danh tính vô hướng
    (residual 13), Shell mẫu 3, phiên đăng nhập không hết hạn sớm, giao
    diện máy tính/điện thoại, số thao tác ghi và ảnh chụp sau đăng nhập.
    Lát S6 không tự nâng trạng thái mục nào và không tự nhận nợ live vòng
    72 đã đóng.

13. **Route sso-adopt, cookie BFF chết và deep link:** chuỗi cải tiến vòng
    33–67 đã trả nợ hồi quy live ở web-check vòng 68 theo chốt parent. S1
    vòng 68 chuẩn hóa `roleIdList` trước enrich/menu/sso-admin, S1 vòng 69
    chuẩn hóa `roleCodeList`/`yfbmCodeList` tại cửa nạp phiên, S1 vòng 70
    chuẩn hóa fail-closed mã người thao tác đường ghi QC và S1 vòng 71
    `userCode` trắng/bẩn lùi về `rygh` sạch ở các route ghi QC và S1 vòng
    72 chuẩn hóa trường danh tính vô hướng tại cửa nạp phiên fail-closed
    chờ hồi quy live vòng 73 (web-check vòng 72 BLOCKED-RAM 0/46): menu đúng vai trò của chính mình kể cả khi danh sách mã thô
    chứa phần tử trắng/bẩn, mã kẹp đệm được chuẩn hóa, mảng toàn bẩn thành
    rỗng fail-closed, sso-admin không nhận danh sách thô, mã người thao tác
    đường ghi QC bẩn bị chặn fail-closed không ghi với mã giả, `userCode`
    trắng/bẩn lùi về `rygh` sạch không ghi với mã người thao tác bẩn, phiên không
    hết hạn sớm, không lộ mã truy cập trong URL/log/tài liệu; parent chốt
    kết quả, không suy từ guard thư viện hay test mức mã nguồn.

14. **Fixture Slack vòng 39 đã đổi để qua push protection:** fixture giả
    ghép từ biến, không phải bí mật thật bị lộ, không ghi giá trị fixture
    vào tài liệu này, không đổi trạng thái mục nào. Chuỗi S4 chặn secret
    trần trong secret-guard/strip qua các vòng 40–69 giữ nguyên, S4 vòng
    70 chặn seed XRPL trần (family/Ed25519/secret numbers XLS-12) và S4
    vòng 71 chặn khóa bí mật Tezos trần fail-closed; các vòng sau giữ fixture
    dạng ghép biến, không dán URL webhook nguyên văn vào mã kiểm thử.

15. **Nợ live vòng 44 do build fail TS17001, đã sửa ở S7 và đã trả ở
    web-check vòng 68** theo chốt parent (build xanh và màn chọn người dùng
    thuộc phạm vi trả nợ cũ); không còn là khoản chờ riêng.

16. **Nợ live vòng 45 đã trả ở web-check vòng 68** theo chốt parent.

17. **Nợ live vòng 46 đã trả ở web-check vòng 68** theo chốt parent.

18. **Nợ live vòng 47 đã trả ở web-check vòng 68** theo chốt parent.

19. **Phiên BFF liên cổng chưa hủy chéo:** trần phiên liên kết, thu hồi
    token SSO và đăng xuất hủy mọi phiên cùng người mới áp trong cổng
    web-mrqc này; phiên BFF ở cổng khác dùng cùng token SSO chưa bị hủy
    chéo khi thu hồi token hay đăng xuất tại cổng này, và ngược lại. Đây là
    tồn đọng thiết kế liên cổng, chưa có bằng chứng live liên cổng, không
    tự nhận đã xử lý và không đổi trạng thái mục 48 trong ma trận.

20. **Nợ live vòng 48 đã trả ở web-check vòng 68** theo chốt parent.

21. **Nợ live vòng 49 đã trả ở web-check vòng 68** theo chốt parent.

22. **Nợ live vòng 50 đã trả ở web-check vòng 68** theo chốt parent.

23. **Nợ live vòng 51 đã trả ở web-check vòng 68** theo chốt parent.

24. **Nợ live vòng 52 đã trả ở web-check vòng 68** theo chốt parent.

25. **Selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53** ở mức mã
    nguồn và phần hồi quy live thuộc nợ cũ đã trả ở web-check vòng 68 theo
    chốt parent; không khôi phục `aria-haspopup` sai mẫu chỉ để selector khớp.

26. **Wrapper token vòng 53 đã nối caller ở S1 vòng 54** và phần hồi quy
    live thuộc nợ cũ đã trả ở web-check vòng 68 theo chốt parent.

27. **Nợ live vòng 54 đã trả ở web-check vòng 68** theo chốt parent.

28. **Nợ live vòng 55 đã trả ở web-check vòng 68** theo chốt parent.

29. **Nợ live vòng 56 đã trả ở web-check vòng 68** theo chốt parent.

30. **Nợ live vòng 57 đã trả ở web-check vòng 68** theo chốt parent, gồm
    xác nhận menu sau S1 vòng 57 và khoa phê duyệt dot1402 thuộc phạm vi
    trả nợ cũ.

31. **Nợ live vòng 58 đã trả ở web-check vòng 68** theo chốt parent;
    web-checker vòng 58 từng BLOCKED-RAM 0/46 và vòng 59 từng chờ RAM bị
    đóng trước khi trả nợ, các khoản đó nay thuộc nợ cũ đã trả.

32. **Nợ live vòng 59 đã trả ở web-check vòng 68** theo chốt parent.

33. **Nợ live vòng 60 đã trả ở web-check vòng 68** theo chốt parent.

34. **Nợ live vòng 61 đã trả ở web-check vòng 68** theo chốt parent, gồm
    rebuild xác nhận sau sửa cú pháp DonXinClient ở S7 vòng 61; live vòng
    61 từng PARTIAL 46/46 sau sửa cục bộ nay thuộc nợ cũ đã trả.

35. **Nợ live vòng 62 đã trả ở web-check vòng 68** theo chốt parent.

36. **Console Hồ sơ QC đã sửa vòng 69, bổ sung chốt chống điều hướng chồng
    ở S2 vòng 72, chờ web-check vòng 73 xác minh live, chưa tự nhận đóng:**
    nguồn đã truy vết là `TypeError: Error in input stream` trên console
    trình duyệt khi bấm nhóm Hồ sơ QC do menu chính hover prefetch RSC rồi
    bấm hủy stream đang bay; S2 vòng 69 đã sửa ở mức mã nguồn (liên kết
    điều hướng chính tự điều hướng client khi bấm thường, giữ `href` thật,
    phím bổ trợ/chuột giữa để trình duyệt xử lý, hết hover prefetch RSC),
    S2 vòng 70 mở rộng cho liên kết nội dung bằng `ContentLink` dùng
    `router.push`, bỏ `next/link` hover-prefetch, và S2 vòng 72 thêm chốt
    chống điều hướng chồng NavLink/ContentLink hết cắt stream RSC gây
    `Error in input stream`. Tại nền `0dee7ba0d` không có tài liệu kết quả
    web-check vòng 71 trong `docs/` và web-check vòng 72 bị BLOCKED-RAM
    0/46, nên sửa console S2 vòng 72 chưa xác minh live và chưa có bằng
    chứng live ghi trong tài liệu. Web-checker vòng 73 phải xác minh live
    trên máy tính và điện thoại: rê chuột/chạm rồi bấm nhóm Hồ sơ QC, các
    mục menu chính và liên kết nội dung, bấm chồng/điều hướng chồng không
    cắt stream RSC, console sạch không còn `Error in input stream`, điều
    hướng đúng, mở tab mới/sao chép địa chỉ vẫn được, chụp bằng chứng và
    báo riêng kết quả. Lát S6 vòng 73 không đăng nhập, không kiểm tra live
    nên không tự nhận tồn đọng này đã đóng và không đổi trạng thái mục nào
    vì nó; parent chốt đóng sau web-check vòng 73. Tồn đọng này đi cùng
    screen-reader BLOCKED, nhãn menu DB không dấu, ZZFAKE phải về zero
    trước production và phiên BFF liên cổng chưa hủy chéo.

37. **Live vòng 63 từng PARTIAL do build fail type `hexSeedMaterial`,
    parent đã sửa ở `51a830738`; rebuild xác nhận và hồi quy live thuộc nợ
    cũ đã trả ở web-check vòng 68** theo chốt parent.

38. **Nợ live vòng 64 đã trả ở web-check vòng 68** theo chốt parent.

39. **Nợ live vòng 65 đã trả ở web-check vòng 68** theo chốt parent.

40. **Nợ live vòng 66 đã trả ở web-check vòng 68** theo chốt parent.

41. **Nợ live vòng 67 đã trả ở web-check vòng 68** theo chốt parent.

42. **Nợ live vòng 68, thuộc phạm vi web-check vòng 69, chưa tự nhận
    đóng theo từng lát:** các lát vòng 68 (S1 chuẩn hóa `roleIdList` trước
    enrich/menu/sso-admin; S2 ô mã động ManageBrowse/TinNhan tắt tự sửa
    mobile, nhãn người dùng/khoa hết đệm; S3 a11y ChamDiem/HangMuc status
    đang tải, cứu focus khi tải lại, placeholder Label-in-Name; S4 chặn
    mnemonic TON 24 từ trần fail-closed trong secret-guard/strip; S5
    `summary` có nền hover xám mẫu 3 ở chế độ thường trong globals.css; S6
    kiểm kê vòng 68; nghiên cứu vòng 68 về hồ sơ truyền máu, truy vết theo
    lô và bàn giao) thuộc phạm vi hồi quy của web-check vòng 69 cùng truy vết
    console Hồ sơ QC. Tại nền `0dee7ba0d` không có tài liệu kết quả
    web-check vòng 69, vòng 70 hay vòng 71 trong `docs/`, nên lát S6 vòng 73
    không tự bịa kết quả từng lát và không tự nhận nợ này đã đóng; web-check vòng 73
    hồi quy lại các màn thường trực (residual 5, 6) và Shell mẫu 3, parent
    chốt.

43. **Nợ live vòng 69, thuộc phạm vi web-check vòng 70, chưa tự nhận đóng
    theo từng lát:** các lát vòng 69 (S1 chuẩn hóa
    `roleCodeList`/`yfbmCodeList` tại cửa nạp phiên; S2 menu chính hết hover
    prefetch RSC gây `Error in input stream`, sửa console Hồ sơ QC; S3 a11y
    UsersClient/UserSelectorClient — vùng sống luôn mounted, cứu focus,
    Label-in-Name khi bận, lý do khóa; S4 chặn mnemonic đánh số trần
    fail-closed trong secret-guard/strip; S5 nhãn ô kiểm có viền hover/focus
    mẫu 3 ở chế độ thường trong globals.css; S6 kiểm kê vòng 69; nghiên cứu
    vòng 69 về hồ sơ dinh dưỡng lâm sàng, sàng lọc và chẩn đoán suy dinh
    dưỡng, hội chứng nuôi ăn lại và bàn giao khi ra viện) thuộc phạm vi hồi
    quy của web-check vòng 70 cùng xác minh console Hồ sơ QC. Tại nền
    `0dee7ba0d` không có tài liệu kết quả web-check vòng 70 hay vòng 71 trong
    `docs/`, nên lát S6 vòng 73 không tự bịa kết quả từng lát và không tự nhận
    nợ này đã đóng; web-check vòng 73 hồi quy lại các màn thường trực (residual 5,
    6), Selector, Shell mẫu 3 và console Hồ sơ QC (residual 36), parent
    chốt. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo (residual 19),
    screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về zero
    trước production.

44. **Nợ live vòng 70, thuộc phạm vi web-check vòng 71, chưa tự nhận đóng
    theo từng lát, chờ hồi quy web-check vòng 73:** các lát vòng 70 đã merge
    vào nền vòng 71 (S1 chuẩn hóa fail-closed mã người thao tác đường
    ghi QC; S2 liên kết nội dung bỏ `next/link` hover-prefetch, dùng
    `ContentLink` `router.push` như NavLink vòng 69; S3 a11y vùng status
    tiến trình và `aria-describedby` lý do khóa cho
    LoginForm/LogoutButton/OrgSwitchList; S4 chặn seed XRPL trần
    (family/Ed25519/secret numbers XLS-12) fail-closed trong
    secret-guard/strip; S5 nhãn chọn đơn `cursor-pointer` có viền
    hover/focus như năm nhãn ô kiểm còn lại trong globals.css; S6 kiểm kê
    vòng 70; nghiên cứu vòng 70 về dự phòng huyết khối tĩnh mạch mắc phải
    trong bệnh viện, đánh giá nguy cơ huyết khối và chảy máu, liều bị bỏ và
    kết cục) mới có bằng chứng mức mã nguồn và guard unit tại nền.
    Web-checker vòng 73 phải hồi quy lại: mã người thao tác đường ghi QC
    bẩn bị chặn fail-closed không ghi với mã giả, liên kết nội dung
    `ContentLink` không còn hover prefetch và console Hồ sơ QC sạch
    (residual 36), a11y LoginForm/LogoutButton/OrgSwitchList vùng status
    tiến trình và `aria-describedby` lý do khóa, nhãn chọn đơn viền
    hover/focus mẫu 3, hai màn thường trực `/nguoi-dung limit=100` và
    `/nhat-ky`, Selector `/nguoi-dung/chon`, Shell mẫu 3 và phiên không hết
    hạn sớm, rồi báo riêng kết quả; parent chốt, không suy từ guard unit
    hay test mức mã nguồn. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo
    (residual 19), screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE
    phải về zero trước production.

45. **Nợ live vòng 71, chờ web-check vòng 73 (web-check vòng 72 BLOCKED-RAM
    0/46 nên chưa trả được):** các lát vòng 71 đã merge
    vào nền `0dee7ba0d` (S1 `userCode` trắng/bẩn lùi về `rygh` sạch ở các
    route ghi QC; S2 năm component con còn sót gạch trần thành fallback
    tiếng Việt có dấu; S3 a11y lý do khóa nút ManageBrowse/SsoAdminGrids
    bằng `aria-describedby` vùng status/số trang và câu đang tải lần đầu;
    S4 chặn khóa bí mật Tezos trần fail-closed trong secret-guard/strip; S5
    ô nhập/select/textarea có viền hover xanh mẫu 3 trong globals.css; S6
    kiểm kê vòng 71; nghiên cứu vòng 71 về tổn thương do áp lực mắc phải
    trong bệnh viện, kiểm tra da khi nhập viện, đánh giá nguy cơ, xoay trở
    và bề mặt giảm áp, tổn thương do thiết bị y tế, phân giai đoạn và kết
    cục) mới có bằng chứng mức mã nguồn và guard unit tại nền.
    Web-checker vòng 73 phải hồi quy live: `userCode` trắng/bẩn lùi về
    `rygh` sạch ở các route ghi QC không ghi với mã người thao tác bẩn, năm
    component con hiển thị fallback tiếng Việt có dấu thay gạch trần, a11y
    lý do khóa nút ManageBrowse/SsoAdminGrids, ô nhập/select/textarea viền
    hover xanh mẫu 3, console Hồ sơ QC sạch (residual 36), hai màn thường
    trực `/nguoi-dung limit=100` và `/nhat-ky`, Selector `/nguoi-dung/chon`,
    Shell mẫu 3 và phiên không hết hạn sớm, rồi báo riêng kết quả; parent
    chốt, không suy từ guard unit hay test mức mã nguồn. Kèm tồn đọng phiên
    BFF liên cổng chưa hủy chéo (residual 19), screen-reader BLOCKED, nhãn
    menu DB không dấu và ZZFAKE phải về zero trước production.

46. **Nợ live vòng 72, chờ web-check vòng 73:** web-check vòng 72 bị
    BLOCKED-RAM 0/46 theo bàn giao parent (không kiểm được màn nào trong
    46 màn dự kiến), nên toàn bộ nợ hồi quy live chuyển sang vòng 73, lát
    S6 vòng 73 không tự nhận nợ live vòng 72 đã đóng. Các lát vòng 72 đã
    merge vào nền `0dee7ba0d` (S1 chuẩn hóa trường danh tính vô hướng tại
    cửa nạp phiên fail-closed; S2 chốt chống điều hướng chồng
    NavLink/ContentLink hết cắt stream RSC `Error in input stream`, sửa
    console Hồ sơ QC chưa xác minh live; S3 StaffByDuty nút bị khóa
    `aria-describedby` lý do đang tải; S4 chặn BLesk/sask Tezos trần
    fail-closed trong secret-guard/strip; S5 ô nhập/select/textarea có
    viền active khi chạm trên máy chỉ chạm trong globals.css; S6 kiểm kê
    vòng 72; nghiên cứu vòng 72 về té ngã trong bệnh viện, đánh giá nguy
    cơ toàn diện, biện pháp phòng ngừa cá thể hóa, thuốc làm tăng nguy cơ
    ngã, sự kiện ngã và chấn thương, rà soát sau ngã và bàn giao khi ra
    viện) mới có bằng chứng mức mã nguồn và guard unit tại nền.
    Web-checker vòng 73 phải hồi quy live: trường danh tính vô hướng bẩn
    bị chuẩn hóa/chặn fail-closed tại cửa nạp phiên không nhận phiên sai,
    điều hướng chồng NavLink/ContentLink không cắt stream RSC và console
    Hồ sơ QC sạch (residual 36), StaffByDuty nút bị khóa có
    `aria-describedby` lý do đang tải, ô nhập/select/textarea viền active
    khi chạm trên máy chỉ chạm, hai màn thường trực `/nguoi-dung limit=100`
    và `/nhat-ky`, Selector `/nguoi-dung/chon`, Shell mẫu 3 và phiên không
    hết hạn sớm, cùng toàn bộ nợ vòng 68–71 chưa trả (residual 42, 43, 44,
    45), rồi báo riêng kết quả; parent chốt, không suy từ guard unit hay
    test mức mã nguồn. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo
    (residual 19), screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE
    phải về zero trước production.
