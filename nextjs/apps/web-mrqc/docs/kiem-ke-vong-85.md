# Kiểm kê web-mrqc — vòng review 85/100

- **Nền mã nguồn:** `07ae14b1f` (đã merge đủ vòng 84: S1–S6 và nghiên cứu
  vòng 84 về kiểm soát chất lượng hồ sơ hồi sức sơ sinh), nhánh
  `dot-mrqc-r85-s6`, lát S6 tài liệu/kiểm kê.
- **Phạm vi lát này:** chỉ tạo `docs/kiem-ke-vong-85.md` và guard test mới
  `tests/unit/mrqc-r85-s6-docs-guard.test.ts`. Không sửa mã sản phẩm,
  không chạm `src/**`, không chạm `globals.css`, không chạm tài liệu
  nghiên cứu vòng 85, không merge, không push, không chạm HO71, không
  đăng nhập, không build, không seed dữ liệu và không kiểm tra live trong
  lát này.
- **Phân biệt bắt buộc:** **48** là số **mục** của ma trận đối chiếu gốc .NET;
  **47** là **mẫu số hiệu dụng** sau khi loại trừ 1 mục chết tại gốc (mục 9
  DCWriter); **85/100** là số **vòng review**. Ba con số 48, 47 và 85 khác
  khái niệm, không được đọc gộp: ma trận mục không phải vòng review, và
  vòng review không phải số mục.
- **Chốt vòng 85: giữ nguyên 47/47 mục hiệu dụng PASS**, không có mục nào
  chuyển trạng thái so với vòng 84. Cả 48 dòng trạng thái (47 PASS + 1
  LOẠI TRỪ) khớp từng mục với `docs/kiem-ke-vong-84.md` tại nền, guard vòng
  85 kiểm chứng điều này bằng cách so sánh từng action giữa hai tài liệu
  (so sánh thật hai tài liệu khác nhau, không so một tài liệu với chính nó).
  Mục 9 DCWriter là LOẠI TRỪ, loại trừ không phải PASS, không tính vào tử
  số lẫn mẫu số hiệu dụng. Lát S6 không tự nâng PASS và không tự tạo bằng
  chứng live; nguồn chốt 47/47 vẫn là chốt parent ở vòng 25 trên bằng chứng
  web-checker vòng 24 cho mục 5 toàn văn hồ sơ, giữ nguyên qua các vòng sau.
- **Nợ live vòng 82, vòng 83 và vòng 84 CHƯA trả tại nền, đang trả đầu
  vòng 85:** tại nền `07ae14b1f` chưa có bằng chứng live cho các lát vòng
  82, vòng 83 và vòng 84 đã merge vào nền. Web-check đầu vòng 85 đang
  chạy song song với lát S6 này để trả nợ live vòng 82–84; parent đối
  chiếu kết quả web-check đầu vòng 85 khi merge và chốt trả nợ. Lát S6
  vòng 85 ghi trung thực cả ba khoản nợ live vòng 82/83/84 chưa trả tại
  nền, không ghi PASS live chưa có bằng chứng, không tự nhận nợ live vòng
  82, vòng 83 hay vòng 84 đã đóng và không suy từ guard unit. Bằng chứng
  live hiện hành gần nhất vẫn là web-check vòng 82 PASS trọn theo bàn giao parent giao lát S6 vòng
  83 (hồi quy các lát vòng 81, residual 55), trước đó web-check vòng 79
  PASS 46/46 trả nợ vòng 75–78, web-check vòng 80 PASS 46/46 trọn và
  web-check vòng 81 PASS trọn 46/46 như ghi ở residual 49–55; lát S6 không
  bịa chi tiết lượt chạy nào ngoài bàn giao và báo cáo đã có.
- **Các lát vòng 84 đã merge vào nền, chờ hồi quy live đầu vòng 85:** S1
  validateSsoToken tự chặn token đã thu hồi trước khi gia hạn TTL Redis; S2
  HangMucClient trim payload lưu hạng mục qua nameLabel; S3 nút sắp xếp và
  ô số dòng người dùng nghe được lý do đang tải; S4 đóng token Pulumi trần
  fail-closed trong guard/strip/schema; S5 gạch chân hover cho nút đang
  chọn (viên lọc, tab, Chọn hồ sơ); S6 kiểm kê vòng 84; nghiên cứu vòng 84
  về kiểm soát chất lượng hồ sơ hồi sức sơ sinh. Các lát này mới có bằng
  chứng mức mã nguồn và guard unit tại nền (residual 58), cùng nợ live
  vòng 82 (residual 56) và vòng 83 (residual 57) chưa trả tại nền.
- **Nợ live các lát vòng 73–74 thuộc phạm vi web-check vòng 74–75:** tại
  nền `07ae14b1f` không có tài liệu kết quả web-check vòng 74 hay vòng 75
  trong `docs/` và bàn giao lát S6 vòng 85 không ghi chốt trả các khoản
  đó, nên lát này không bịa chi tiết lượt chạy và không tự chốt thay
  parent, cũng không suy đóng hai khoản này từ web-check vòng 79–82 hay
  từ web-check đầu vòng 85 đang chạy; hai khoản này ghi ở residual 47–48 để
  parent đối chiếu, không đổi trạng thái mục nào (ma trận đã ở 47/47 từ
  trước).
- **Console Hồ sơ QC đã đóng live ở vòng 73:** tồn đọng console mờ ở màn Hồ
  sơ QC (residual 36) — nguồn đã truy vết là `TypeError: Error in input
  stream` khi bấm nhóm Hồ sơ QC do hover prefetch RSC rồi bấm hủy stream
  đang bay — đã được sửa ở mức mã nguồn qua S2 vòng 69–72, đã xác minh
  đóng live ở web-check vòng 73 theo bàn giao parent giao lát S6 vòng 74,
  và hồi quy lại PASS trong web-check vòng 79, vòng 80, vòng 81 và vòng 82
  PASS trọn theo bàn giao parent. Web-check đầu vòng 85 đang chạy song
  song vẫn phải hồi quy thường trực console sạch khi điều hướng menu
  chính/liên kết nội dung (residual 36); lát S6 không ghi trước kết quả
  đầu vòng 85.
- **Route sso-adopt và chuẩn hóa danh tính vòng 68–83:** chuỗi cải tiến mục
  48 `Login/UALogin` các vòng 33–67 đã được trả nợ hồi quy live ở web-check
  vòng 68 theo chốt parent; S1 vòng 68–73 chuẩn hóa trường danh tính tại cửa
  nạp phiên và cửa đăng nhập trực tiếp, phần nợ live vòng 68–72 đã trả ở
  web-check vòng 73 theo bàn giao parent, phần vòng 73 thuộc phạm vi
  web-check vòng 74 (residual 47). S1 vòng 74 gắn `Cache-Control: no-store`
  cho mọi response `/api/auth` thuộc phạm vi web-check vòng 75 (residual
  48); S1 vòng 75–78 nợ live đã trả ở web-check vòng 79, S1 vòng 79 nằm
  trong nền web-check vòng 80 PASS trọn, S1 vòng 80 hồi quy live trong
  web-check vòng 81 PASS trọn 46/46 (residual 54), S1 vòng 81 hồi quy live
  trong web-check vòng 82 PASS trọn theo bàn giao parent (residual 55).
  S1 vòng 82 bền vững hóa mốc đăng xuất qua Redis, adopt không hồi sinh
  phiên đã đăng xuất và S1 vòng 83 mốc đăng xuất ghi Redis lỗi vào hàng
  chờ ghi lại khi Redis hồi phục đều chưa có bằng chứng live tại nền, chờ
  web-check đầu vòng 85 đang chạy song song (residual 56–57), cùng S1
  vòng 84 validateSsoToken tự chặn token đã thu hồi trước khi gia hạn TTL
  Redis (residual 58). Phiên BFF liên
  cổng chưa hủy chéo vẫn là tồn đọng thiết kế (residual 19), không tự nhận
  đã xử lý.
- **Tài liệu đối chiếu:** `docs/kiem-ke-vong-84.md` (ma trận vòng 84 tại
  nền: 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ trên mẫu số hiệu dụng
  47, khớp từng mục vòng 83; đính chính nợ live ở cuối
  `docs/kiem-ke-vong-80.md` giữ nguyên), `docs/kiem-ke-vong-22.md` (quy
  trình seed ZZFAKE/restore/zero-ZZFAKE đầy đủ) và
  `docs/round84-research.md` (kiểm soát chất lượng hồ sơ hồi sức sơ sinh).
- **Fixture Slack vòng 39 và S4 các vòng sau:** fixture URL webhook Slack
  trong test S4 vòng 39 là giá trị giả lập ghép từ biến để qua push
  protection của GitHub, không phải bí mật thật, không ghi giá trị nào vào
  tài liệu này. Chuỗi chặn secret trần trong secret-guard/strip đã mở rộng
  qua các vòng 40–83, S4 vòng 84 đóng token Pulumi trần fail-closed trong
  guard/strip/schema; việc này không đổi trạng thái mục
  nào trong ma trận (chi tiết residual 14).

## Đối chiếu vòng 84 sang vòng 85: không chuyển trạng thái

Không mục nào chuyển trạng thái: **47 PASS**; PARTIAL 0; MISSING 0;
LOẠI TRỪ 1. Tổng ma trận gốc 48, mẫu số hiệu dụng 47, tiến độ **47/47**,
giữ nguyên như vòng 84, cả 48 dòng khớp từng mục với
`docs/kiem-ke-vong-84.md`. Các lát vòng 84 đã merge vào nền (S1
validateSsoToken tự chặn token đã thu hồi trước khi gia hạn TTL Redis; S2
HangMucClient trim payload lưu hạng mục qua nameLabel; S3 nút sắp xếp và ô
số dòng người dùng nghe được lý do đang tải; S4 đóng token Pulumi trần
fail-closed trong guard/strip/schema; S5 gạch chân hover cho nút đang
chọn; S6 kiểm kê vòng 84; nghiên cứu vòng 84 về kiểm soát chất lượng hồ
sơ hồi sức sơ sinh) không làm thay đổi trạng thái mục nào trong ma trận;
chúng là cải tiến trong các mục đã PASS và cần hồi quy live đầu vòng 85
(residual 58). Nợ live vòng 82 và vòng 83 cũng chưa trả tại nền (residual
56–57): web-check đầu vòng 85 đang chạy song song phải hồi quy cả các lát
vòng 82, vòng 83 lẫn vòng 84 cùng các màn thường trực, parent đối chiếu
khi merge; lát S6 không ghi PASS live chưa có bằng chứng và không tự nhận
nợ live vòng 82/83/84 đã đóng.

| Mục | Vòng 84 (tài liệu tại nền) | Vòng 85 | Căn cứ |
|---|---|---|---|
| 5 `MedicalCenter/PreView` (toàn văn hồ sơ) | PASS | PASS | Giữ nguyên PASS theo chốt parent vòng 25 trên bằng chứng web-checker vòng 24; giới hạn bằng chứng ZZFAKE ghi ở residual 4 |
| 9 `MedicalCenter/MoreHandleDCWriterServicePage` (DCWriter) | LOẠI TRỪ | LOẠI TRỪ | Action gốc chết tại gốc, phê duyệt parent từ vòng 19; năng lực DCWriter vẫn BLOCKED ngoài mẫu số, không ghi PASS |
| 29 `SysUser/Index` (`/nguoi-dung`) | PASS | PASS | Không đổi; màn `/nguoi-dung limit=100` vẫn là màn hồi quy live thường trực (residual 5), web-check vòng 79, vòng 80, vòng 81 và vòng 82 đều PASS màn này, web-check đầu vòng 85 đang chạy song song chưa có kết quả tại nền |
| 32 `SysUser/Selector` (`/nguoi-dung/chon`) | PASS | PASS | Không đổi; hồi quy live thường trực máy tính + điện thoại (residual 6) |
| 35 `SysUser/UpdateUserRole` | PASS | PASS | PASS theo chốt parent vòng 21, giữ nguyên; hồi quy ghi chỉ trên tài khoản ZZFAKE |
| 45 `Home/SwithOrg` | PASS | PASS | PASS theo chốt parent vòng 20, giữ nguyên; giới hạn một cơ sở của tài khoản demo ghi ở residual 8 |
| 48 `Login/UALogin` (`GET /api/auth/sso-adopt`) | PASS | PASS | Không đổi trạng thái; S1 vòng 82 bền vững hóa mốc đăng xuất qua Redis, S1 vòng 83 mốc đăng xuất ghi Redis lỗi vào hàng chờ ghi lại khi Redis hồi phục và S1 vòng 84 validateSsoToken tự chặn token đã thu hồi trước khi gia hạn TTL Redis đều chưa có bằng chứng live tại nền, chờ web-check đầu vòng 85 đang chạy song song, phiên BFF liên cổng chưa hủy chéo (residual 19) |

Mục 9 DCWriter giữ nguyên **LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê
duyệt parent từ vòng 19 (action gốc chết tại gốc, căn cứ
`docs/round18-research.md`, tiền lệ 56 route chết tại gốc của web-base-hosp
được người dùng ký duyệt loại bỏ ngày 25/12/2026), **không ghi PASS**,
không hồi sinh ActiveX/Internet Explorer, không mô phỏng lại giao thức
DCWriter. Loại trừ không phải PASS: mục này không tính vào tử số lẫn mẫu
số hiệu dụng 47. Nhu cầu đọc toàn văn thuộc mục 5; soạn thảo văn bản bệnh
án thuộc cổng EMR.

## Đếm thật tại nền `07ae14b1f` (trước lát này)

Đếm trực tiếp trên cây mã tại nền bằng lệnh đếm thật, không lấy số từ tài
liệu cũ (chạy trong thư mục `nextjs/apps/web-mrqc`):

| Loại | Lệnh đếm | Số lượng |
|---|---|---:|
| Trang | `find src/app -name page.tsx \| wc -l` | 26 |
| API | `find src/app/api -name route.ts \| wc -l` | 39 |
| Unit test | `ls tests/unit/*.test.ts tests/unit/*.test.tsx \| wc -l` | 742 |
| Tài liệu | `ls docs/ \| wc -l` | 169 |

Guard của lát này là tệp unit thứ 743 và tài liệu này là tệp `docs/` thứ 170
sau khi thêm; số tại nền vẫn ghi như trên để đối chiếu được. So với nền
vòng 84 (26 trang, 39 API, 735 unit, 167 tài liệu): số trang và API không
đổi, thêm 7 unit và 2 tài liệu từ các lát vòng 84 (S1 validateSsoToken tự
chặn token đã thu hồi trước khi gia hạn TTL Redis, S2 HangMucClient trim
payload lưu hạng mục qua nameLabel, S3 nút sắp xếp và ô số dòng người dùng
nghe được lý do đang tải, S4 đóng token Pulumi trần fail-closed, S5 gạch
chân hover cho nút đang chọn, S6 kiểm kê vòng 84, nghiên cứu vòng 84 về
kiểm soát chất lượng hồ sơ hồi sức sơ sinh). Đếm mã không phải bằng chứng
live: bằng chứng live hiện hành gần nhất là web-check vòng 82 PASS trọn
theo bàn giao parent (residual 55); nợ live vòng 82, vòng 83 và vòng 84
chưa trả tại nền, đang trả đầu vòng 85 (residual 56–58), parent đối chiếu
khi merge, lát S6 không ghi PASS live chưa có bằng chứng.

## Quy trình sáu bước của vòng 85 (lát S6)

1. **Planning (lập kế hoạch):** rà ma trận vòng 84 tại nền `07ae14b1f`, đếm
   thật trang/API/unit/docs bằng lệnh đếm ghi ở trên, đối chiếu trạng thái
   live-check theo bàn giao parent (nợ live vòng 82/83/84 chưa trả tại nền
   và đang trả đầu vòng 85, parent đối chiếu khi merge), xác định lát S6
   chỉ tạo tài liệu vòng 85 và guard, không chạm mã sản phẩm,
   không đăng nhập/build/seed, không chạm HO71.
2. **Review (rà soát kế hoạch):** đối chiếu chỉ đạo giữ nguyên 47/47 với
   tài liệu vòng 84 tại nền (đã là 47/47), kết luận vòng 85 không chuyển
   trạng thái mục nào, cả 48 dòng khớp từng mục vòng 84; ghi đúng nợ live
   theo bằng chứng: bằng chứng live gần nhất là web-check vòng 82 PASS
   trọn theo bàn giao parent, nợ live vòng 82, vòng 83 và vòng 84 chưa trả
   tại nền và không ghi PASS live chưa có bằng chứng cho web-check đầu
   vòng 85 đang
   chạy song song; nợ vòng 73–74 thuộc phạm vi web-check vòng 74–75 chưa
   có tài liệu kết quả trong `docs/` tại nền nên không bịa chi tiết và
   không tự chốt thay parent; mục 9 giữ LOẠI TRỪ với năng lực DCWriter
   BLOCKED, screen-reader BLOCKED, nhãn menu DB không dấu, phiên BFF liên
   cổng chưa hủy chéo, zero-ZZFAKE trước production và các residual khác
   đầy đủ.
3. **Development (thực hiện):** viết tài liệu vòng 85 này với bảng 48 mục
   đầy đủ đánh số tuần tự chép trạng thái từng mục từ vòng 84, số đếm thật
   tại nền kèm lệnh đếm, residual trung thực, và guard test
   `mrqc-r85-s6-docs-guard` khóa tổng 47 PASS + 0 PARTIAL + 0 MISSING + 1
   LOẠI TRỪ, mẫu số hiệu dụng 47, mục 9 LOẠI TRỪ không PASS, từng mục khớp
   vòng 84 không ngoại lệ (guard so hai tài liệu khác nhau) và trạng thái
   nợ live vòng 82/83/84 chưa trả tại nền và đang trả đầu vòng 85, không
   tự nhận PASS.
4. **Testing (kiểm thử):** chạy guard vòng 85 kèm guard vòng 84 bằng
   vitest, ghi kết quả thật vào báo cáo lát; symlink `node_modules` từ cây
   chính nếu cần cho vitest chạy được và gỡ symlink trước commit, không
   commit `node_modules/` hay `.env.local` hay symlink.
5. **Review (rà soát lại):** tự kiểm tra tổng trạng thái bằng 48 (47 PASS +
   0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ), mẫu số hiệu dụng 47 tách bạch với
   48 mục gốc và vòng 85/100, số thứ tự tuần tự 1–48, số đếm khớp cây mã
   tại nền, tiếng Việt có dấu đầy đủ, không chữ Hán, tồn đọng chuyển vòng
   sau đầy đủ và không ghi giá trị bí mật nào vào tài liệu.
6. **Publishing (công bố):** một commit duy nhất trên nhánh lát; parent
   kiểm tra rồi mới merge/push. Xóa Web MVC chỉ khi đủ 100 vòng review
   thật, ma trận hiệu dụng đạt 100% và parent xác minh — ma trận hiệu dụng
   đã 100% nhưng mới ở vòng 85/100 nên chưa đạt điều kiện xóa Web MVC.

## Ma trận 48 mục tại vòng 85 (mẫu số hiệu dụng 47, giữ nguyên 47/47)

Định nghĩa trạng thái giữ nguyên các vòng trước: PASS là có tương đương
Next.js nối dữ liệu thật và đã có bằng chứng tương ứng (mức mã nguồn cho
các mục cũ, live vòng 19 cho 7 mục, chốt parent cho mục 45 với giới hạn
ghi rõ, cho mục 35 ở vòng 21 và cho mục 5 ở vòng 25 trên bằng chứng
web-checker vòng 24); PARTIAL là tương đương một phần, chưa đủ bằng chứng
live cho phần còn lại; MISSING là chưa có tương đương đã xác minh; LOẠI
TRỪ là action gốc chết tại gốc, được parent phê duyệt loại khỏi ma trận
hiệu dụng, không tính PASS và không tính vào mẫu số hiệu dụng. Bảng dưới
đây giữ nguyên từng dòng trạng thái và ghi chú căn cứ của vòng 84 để đối
chiếu được; vòng 85 không thêm bằng chứng live mới trong lát S6, bằng
chứng live hiện hành gần nhất là web-check vòng 82 PASS trọn theo bàn
giao parent (residual 49–55). Nợ live vòng 82, vòng 83 và vòng 84 chưa
trả tại nền (residual 56–58) và đang trả đầu vòng 85, parent đối chiếu
khi merge, lát S6 không ghi PASS live chưa có bằng chứng.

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

## Tổng kết ma trận vòng 85

| Trạng thái | Số mục | Tỉ lệ trên mẫu số hiệu dụng 47 |
|---|---:|---:|
| PASS | 47 | 100% |
| PARTIAL | 0 | 0% |
| MISSING | 0 | 0% |
| **Tổng hiệu dụng** | **47** | **100%** |
| LOẠI TRỪ (mục 9 DCWriter, ngoài mẫu số hiệu dụng, không ghi PASS) | 1 | — |
| Tổng ma trận gốc | 48 | — |

- Đây là **vòng review 85/100**; 48 là số mục gốc, 47 là mẫu số hiệu dụng
  và 85 là số vòng review hiện tại — ba con số khác nhau, khác khái niệm,
  tách bạch cả ba. Tiến độ vòng 85 giữ nguyên **47/47** mục hiệu dụng,
  khớp từng mục với vòng 84, không mục nào chuyển trạng thái.
- 47/47 không có nghĩa mọi năng lực đã xong: mục 9 DCWriter vẫn LOẠI TRỪ
  với năng lực gốc BLOCKED, screen-reader thật vẫn BLOCKED, nhãn menu DB
  không dấu vẫn còn, nợ live vòng 82, vòng 83 và vòng 84 chưa trả tại nền
  và đang trả đầu vòng 85 (parent đối chiếu khi merge, lát S6 không ghi
  PASS live chưa có bằng chứng) và sổ thiếu sót nghiên cứu vòng 1–84
  chưa có mã đầy đủ (xem residual). Bằng chứng live gần nhất là web-check
  vòng 82 PASS trọn theo bàn giao parent, trước đó nợ live vòng 75–78 đã
  trả ở web-check vòng 79 PASS 46/46, web-check vòng 80 PASS 46/46 trọn
  và web-check vòng 81 PASS trọn 46/46.
- Chưa đạt điều kiện xóa Web MVC (chưa đủ cổng xóa Web MVC): ma trận hiệu
  dụng đã 100% nhưng mới ở vòng 85/100, cần đủ 100 vòng review thật và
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
   thoại, cây tổ chức thật và nút xác nhận lựa chọn; nợ hồi quy của màn này
   tới hết vòng 72 đã trả ở web-check vòng 73 theo bàn giao parent; các
   vòng sau vẫn hồi quy thường trực, gần nhất web-check vòng 79, vòng 80
   và vòng 81 đều PASS 46/46 (residual 49–54), web-check vòng 82 PASS trọn
   theo bàn giao parent (residual 55); nợ live vòng 82/83/84 chưa trả tại
   nền nên web-check đầu vòng 85 đang chạy song song phải hồi quy thường
   trực màn này cùng các lát vòng 82, vòng 83 và vòng 84 (residual 56–58),
   lát S6 không ghi
   trước kết quả.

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

11. Sổ thiếu sót khép kín theo nghiên cứu vòng 1–84 (sổ thiếu sót duy nhất,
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
    khi ra viện, và nghiên cứu vòng 73 về nhiễm khuẩn huyết và sốc nhiễm
    khuẩn tại hồi sức tích cực, nhận diện sớm và giờ không, gói giờ đầu,
    kiểm soát ổ nhiễm khuẩn, hỗ trợ cơ quan và kết cục, và nghiên cứu vòng
    74 về mê sảng trong bệnh viện, sàng lọc theo bối cảnh, tìm nguyên nhân
    thúc đẩy, phòng ngừa đa thành phần không dùng thuốc, thuốc chống loạn
    thần và cố định có kiểm soát, bàn giao và kết cục nhận thức, và nghiên
    cứu vòng 75 về quản lý kháng sinh trong bệnh viện, chỉ định và cấy trước
    kháng sinh, duyệt kháng sinh hạn chế, rà soát 48–72 giờ, giảm bậc và
    chuyển tiêm sang uống, dị ứng, liều theo chức năng thận, tổng thời gian
    điều trị và bàn giao, và nghiên cứu vòng 76 về kiểm soát chất lượng hồ
    sơ xạ trị ung thư, chỉ định và phân giai đoạn, mô phỏng và kế hoạch
    liều, kiểm tra độc lập, phân liều thực tế, độc tính, theo dõi và kết
    cục, bàn giao, và nghiên cứu vòng 77 về kiểm soát chất lượng hồ sơ
    bỏng, cơ chế và sơ cứu, diện tích và độ sâu, bỏng hô hấp và hồi sức
    dịch, vết bỏng và nhiễm khuẩn, cắt hoại tử và ghép da, đau và dinh
    dưỡng và phục hồi chức năng, sẹo và kết cục dài hạn, và nghiên cứu vòng
    78 về kiểm soát chất lượng hồ sơ đa chấn thương, cơ chế và kích hoạt
    ê-kíp chấn thương, khảo sát ban đầu và cầm máu, hình ảnh và kiểm soát
    chảy máu, khảo sát thứ cấp và thứ ba chống bỏ sót tổn thương, phẫu thuật
    kiểm soát tổn thương và hồi sức, mã hóa AIS và ISS, phục hồi chức năng
    và kết cục dài hạn, và nghiên cứu vòng 79 về kiểm soát chất lượng hồ sơ
    hỗ trợ sinh sản và thụ tinh trong ống nghiệm, định danh và chứng kiến
    hai người tại mọi điểm tới hạn, chuỗi hành trình giao tử và phôi, trữ
    đông và số phận phôi, chuyển một phôi và thai đa, kết cục sinh sống,
    và nghiên cứu vòng 80 về kiểm soát chất lượng hồ sơ giải phẫu bệnh và
    tế bào học, định danh bệnh phẩm từ phiếu chỉ định tới khối nến và lam
    kính, báo cáo cấu trúc, báo cáo sửa đổi và lưu trữ truy vết được, và
    nghiên cứu vòng 81 về kiểm soát chất lượng hồ sơ nhãn khoa phẫu thuật
    đục thủy tinh thể và kính nội nhãn, đúng người đúng mắt đúng kính,
    sinh trắc học và công thức tính công suất, biến chứng bao sau và viêm
    nội nhãn, thị lực kết cục hiệu chỉnh độ phức tạp, và nghiên cứu vòng 82
    về kiểm soát chất lượng hồ sơ điều trị bệnh lao và lao kháng thuốc,
    chẩn đoán vi khuẩn học và kháng sinh đồ, phác đồ theo phân loại kháng
    thuốc, tuân thủ điều trị có giám sát, theo dõi âm hóa và độc tính
    thuốc, người tiếp xúc và dự phòng, kết cục điều trị theo định nghĩa
    chuẩn, và nghiên cứu vòng 83 về kiểm soát chất lượng hồ sơ thay khớp
    háng và khớp gối toàn phần, chỉ định và tối ưu trước mổ, đúng người
    đúng bên đúng cấu phần, truy xuất implant theo số sê-ri và lô, nhiễm
    khuẩn quanh khớp giả, kết cục người bệnh tự báo cáo và thay lại khớp
    suốt đời, và nghiên cứu vòng 84 về kiểm soát chất lượng hồ sơ hồi sức
    sơ sinh)
    chưa có mã
    đầy đủ;
    là hướng phát triển các vòng sau, không tính vào mẫu số hiệu
    dụng 47.

12. **Nợ live vòng 75–78 đã trả ở web-check vòng 79, web-check vòng 80,
    vòng 81 và vòng 82 PASS trọn, nợ vòng 82/83/84 chưa trả tại nền đang
    trả đầu vòng 85:** nợ hồi quy live tích lũy tới hết vòng 67 đã trả ở
    web-check vòng 68 theo chốt parent; nợ các lát vòng 68–72 (web-check
    vòng 72 từng BLOCKED-RAM 0/46) đã trả ở web-check vòng 73 theo bàn giao
    parent giao lát S6 vòng 74 (residual 42–46). Nợ các lát vòng 73–74
    thuộc phạm vi web-check vòng 74–75, tại nền `07ae14b1f` vẫn không có
    tài liệu kết quả web-check vòng 74 hay vòng 75 trong `docs/` nên lát
    này không tự chốt thay parent (residual 47–48). Nợ live vòng 75–78 đã
    trả đủ ở web-check vòng 79 PASS 46/46 theo
    `verify-mrqc-r79-webcheck/REPORT.md`, web-check vòng 80 PASS 46/46 trọn
    theo `verify-mrqc-r80-webcheck/REPORT.md`, web-check vòng 81 PASS trọn
    46/46 và web-check vòng 82 PASS trọn theo bàn giao parent (chi tiết
    residual 49–55). Tại nền `07ae14b1f` nợ live vòng 82, vòng 83 và vòng
    84 đều chưa trả: chưa có bằng chứng live cho các lát vòng 82, vòng 83
    lẫn vòng 84, web-check đầu vòng 85 đang chạy song song phải hồi quy cả
    ba vòng lát này (residual 56–58) cùng hai màn thường trực (residual 5),
    Selector (residual 6), console Hồ sơ QC hồi quy thường trực sau khi đã
    đóng live vòng 73 (residual 36), Shell mẫu 3, phiên đăng nhập không hết
    hạn sớm, giao diện máy tính/điện thoại, số thao tác ghi và ảnh chụp sau
    đăng nhập. Parent đối chiếu kết quả web-check đầu vòng 85 khi merge;
    lát S6
    không tự nâng trạng thái mục nào, không ghi PASS live chưa có bằng
    chứng và không suy từ guard unit.

13. **Route sso-adopt, cookie BFF chết và deep link:** chuỗi cải tiến vòng
    33–67 đã trả nợ hồi quy live ở web-check vòng 68 theo chốt parent; S1
    vòng 68–72 chuẩn hóa `roleIdList`, `roleCodeList`/`yfbmCodeList`, mã
    người thao tác đường ghi QC, `userCode` lùi về `rygh` sạch và trường
    danh tính vô hướng tại cửa nạp phiên, nợ live của các lát này đã trả ở
    web-check vòng 73 theo bàn giao parent; S1 vòng 73 chuẩn hóa trường danh
    tính vô hướng tại cửa đăng nhập trực tiếp thuộc phạm vi web-check vòng
    74 (residual 47). S1 vòng 74 gắn `Cache-Control: no-store` cho mọi
    response `/api/auth` thuộc phạm vi web-check vòng 75 (residual 48); S1
    vòng 75 gắn `Cache-Control: no-store` ở tầng trang RSC/HTML sau đăng
    nhập trong middleware, S1 vòng 76 helper response người dùng trong
    lib luôn `Cache-Control: no-store` (usersOk/usersError/
    usersUnauthorized), S1 vòng 77 chuẩn hóa tên đăng nhập trước CheckPwd
    với bẩn giữa chuỗi trả 400 fail-closed, S1 vòng 78 đăng xuất trực tiếp quét phiên anh em cùng người như
    đường token SSO và S1 vòng 79 đăng nhập trực tiếp đổi người thu hồi
    token SSO người trước, cùng người giữ nguyên đã có bằng chứng live ở
    web-check vòng 79 (nợ vòng 75–78), web-check vòng 80 PASS trọn trên
    nền đã merge đủ vòng 79, web-check vòng 81 PASS trọn 46/46 và web-check
    web-check vòng 82 PASS trọn theo bàn giao parent (residual 49–55); S1
    vòng 82 bền vững hóa mốc đăng xuất qua Redis, adopt không hồi sinh phiên
    đã đăng xuất, S1 vòng 83 mốc đăng xuất ghi Redis lỗi vào hàng chờ ghi
    lại khi Redis hồi phục và S1 vòng 84 validateSsoToken tự chặn token đã
    thu hồi trước khi gia hạn TTL Redis đều chưa có bằng chứng live tại
    nền, chờ web-check đầu vòng 85 đang chạy song song (residual 56–58):
    trang/response sau đăng nhập không được cache ở trình duyệt/proxy trung
    gian, trường danh tính bẩn vẫn bị chuẩn hóa/chặn fail-closed, không
    nhận phiên sai, menu đúng vai trò của chính mình, phiên không hết hạn
    sớm, không lộ mã truy cập trong URL/log/tài liệu; parent đối chiếu
    kết quả web-check đầu vòng 85 khi merge, không suy từ guard thư viện
    hay test mức
    mã nguồn.

14. **Fixture Slack vòng 39 đã đổi để qua push protection:** fixture giả
    ghép từ biến, không phải bí mật thật bị lộ, không ghi giá trị fixture
    vào tài liệu này, không đổi trạng thái mục nào. Chuỗi S4 chặn secret
    trần trong secret-guard/strip qua các vòng 40–69 giữ nguyên, S4 vòng
    70 chặn seed XRPL trần (family/Ed25519/secret numbers XLS-12), S4 vòng
    71 chặn khóa bí mật Tezos trần, S4 vòng 72 chặn BLesk/sask Tezos trần,
    S4 vòng 73 chặn _sask/mdsk/mdesk/seesk Tezos trần, S4 vòng 74 chặn
    khóa SLH-DSA SLsk/SLesk trần, S4 vòng 75 chặn khóa bí mật BLS48-581
    B8sk/B8esk Tezos trần, S4 vòng 76 chặn passphrase ngữ cảnh khóa chặt
    label/KDF, S4 vòng 77 chặn passphrase vật liệu trần extraWord/KDF đơn
    độc/văn xuôi, S4 vòng 78 chặn khóa riêng Move-chain trần
    (Sui suiprivkey/Aptos AIP-80) và S4 vòng 79 chặn khóa bí mật NEAR trần
    (ed25519/secp256k1 base58), S4 vòng 80 chặn khóa Tailscale trần
    (auth/api/client), S4 vòng 81 chặn khóa Airtable trần (PAT/legacy) và
    S4 vòng 82 chặn token dịch vụ 1Password trần (ops_) fail-closed và
    S4b vòng 83 đóng token Doppler trần đủ họ loại fail-closed và S4 vòng
    84 đóng token Pulumi trần fail-closed trong guard/strip/schema; các
    vòng sau giữ fixture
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

36. **Console Hồ sơ QC đã đóng live ở vòng 73:** nguồn đã truy vết là
    `TypeError: Error in input stream` trên console trình duyệt khi bấm nhóm
    Hồ sơ QC do menu chính hover prefetch RSC rồi bấm hủy stream đang bay;
    S2 vòng 69 đã sửa ở mức mã nguồn (liên kết điều hướng chính tự điều
    hướng client khi bấm thường, giữ `href` thật, phím bổ trợ/chuột giữa để
    trình duyệt xử lý, hết hover prefetch RSC), S2 vòng 70 mở rộng cho liên
    kết nội dung bằng `ContentLink` dùng `router.push`, bỏ `next/link`
    hover-prefetch, và S2 vòng 72 thêm chốt chống điều hướng chồng
    NavLink/ContentLink hết cắt stream RSC gây `Error in input stream`.
    Web-check vòng 73 đã xác minh live và đóng tồn đọng này theo bàn giao
    parent giao lát S6 vòng 74 (không có tài liệu kết quả web-check vòng 73
    trong `docs/` tại nền nên không bịa chi tiết lượt chạy). Các vòng sau
    vẫn hồi quy thường trực: rê chuột/chạm rồi bấm nhóm Hồ sơ QC, các mục
    menu chính và liên kết nội dung, bấm chồng/điều hướng chồng không cắt
    stream RSC, console sạch, điều hướng đúng, mở tab mới/sao chép địa chỉ
    vẫn được. Tồn đọng liên quan còn lại: screen-reader BLOCKED, nhãn menu
    DB không dấu, ZZFAKE phải về zero trước production và phiên BFF liên
    cổng chưa hủy chéo.

37. **Live vòng 63 từng PARTIAL do build fail type `hexSeedMaterial`,
    parent đã sửa ở `51a830738`; rebuild xác nhận và hồi quy live thuộc nợ
    cũ đã trả ở web-check vòng 68** theo chốt parent.

38. **Nợ live vòng 64 đã trả ở web-check vòng 68** theo chốt parent.

39. **Nợ live vòng 65 đã trả ở web-check vòng 68** theo chốt parent.

40. **Nợ live vòng 66 đã trả ở web-check vòng 68** theo chốt parent.

41. **Nợ live vòng 67 đã trả ở web-check vòng 68** theo chốt parent.

42. **Nợ live vòng 68 đã trả ở web-check vòng 73** theo bàn giao parent
    (các lát vòng 68 từng thuộc phạm vi web-check vòng 69, sau đó chuyển
    dần tới web-check vòng 73 do web-check vòng 72 BLOCKED-RAM 0/46); không
    còn là khoản chờ riêng, các màn thường trực vẫn hồi quy mỗi vòng
    (residual 5, 6).

43. **Nợ live vòng 69 đã trả ở web-check vòng 73** theo bàn giao parent,
    gồm xác minh live sửa console Hồ sơ QC của S2 vòng 69 (residual 36 đã
    đóng live vòng 73). Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo
    (residual 19), screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE
    phải về zero trước production.

44. **Nợ live vòng 70 đã trả ở web-check vòng 73** theo bàn giao parent,
    gồm liên kết nội dung `ContentLink` không còn hover prefetch và console
    Hồ sơ QC sạch (residual 36). Kèm tồn đọng phiên BFF liên cổng chưa hủy
    chéo (residual 19), screen-reader BLOCKED, nhãn menu DB không dấu và
    ZZFAKE phải về zero trước production.

45. **Nợ live vòng 71 đã trả ở web-check vòng 73** theo bàn giao parent
    (web-check vòng 72 BLOCKED-RAM 0/46 nên khoản này chuyển sang vòng 73
    mới trả được). Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo (residual
    19), screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về
    zero trước production.

46. **Nợ live vòng 72 đã trả ở web-check vòng 73:** web-check vòng 72 từng
    bị BLOCKED-RAM 0/46 (không kiểm được màn nào trong 46 màn dự kiến) nên
    toàn bộ nợ hồi quy live chuyển sang vòng 73 và đã được trả ở web-check
    vòng 73 theo bàn giao parent, gồm chốt chống điều hướng chồng S2 vòng
    72 và console Hồ sơ QC đã đóng live (residual 36). Không còn là khoản
    chờ riêng; tại nền không có tài liệu kết quả web-check vòng 73 trong
    `docs/` nên không bịa chi tiết lượt chạy.

47. **Nợ live vòng 73, thuộc phạm vi web-check vòng 74:** các lát vòng 73
    (S1 chuẩn hóa trường danh tính vô hướng tại cửa đăng nhập trực tiếp; S2
    gạch trần còn sót thành fallback tiếng Việt có dấu; S3 a11y
    PatientSearch `aria-describedby` lý do khóa nút Tìm/Thử lại; S4 chặn
    _sask/mdsk/mdesk/seesk Tezos trần fail-closed; S5 nút/liên kết khung
    viền 2px ở prefers-contrast; S6 kiểm kê vòng 73; nghiên cứu vòng 73 về
    nhiễm khuẩn huyết tại hồi sức tích cực) thuộc phạm vi hồi quy live của
    web-check vòng 74. Tại nền `07ae14b1f` không có tài liệu kết quả
    web-check vòng 74 trong `docs/` và bàn giao lát S6 vòng 85 không ghi
    chốt trả nợ này, nên lát S6 không bịa chi tiết lượt chạy, không tự nhận
    nợ live vòng 73 đã đóng và không tự chốt thay parent; parent đối chiếu
    kết quả web-check vòng 74 rồi chốt. Kèm tồn đọng phiên BFF liên cổng
    chưa hủy chéo (residual 19), screen-reader BLOCKED, nhãn menu DB không
    dấu và ZZFAKE phải về zero trước production.

48. **Nợ live vòng 74, thuộc phạm vi web-check vòng 75:** các lát vòng 74
    (S1 mọi response `/api/auth` đều `Cache-Control: no-store`; S2 thông
    điệp máy chủ/khởi tạo/điền sẵn gạch trần thành fallback tiếng Việt có
    dấu ở ChamDiem/HangMuc/TinNhan/BllxTree; S3 a11y DonXin hai nút Thử lại
    bị khóa nghe được lý do qua `aria-describedby` vùng status; S4 chặn
    khóa SLH-DSA SLsk/SLesk trần fail-closed trong secret-guard/strip; S5
    tab chưa chọn có vòng ring 2px ở prefers-contrast như nút có khung
    trong globals.css; S6 kiểm kê vòng 74; nghiên cứu vòng 74 về mê sảng
    trong bệnh viện) thuộc phạm vi hồi quy live của web-check vòng 75. Tại
    nền `07ae14b1f` không có tài liệu kết quả web-check vòng 75 trong
    `docs/` và bàn giao lát S6 vòng 85 không ghi chốt trả nợ này, nên lát
    S6 không bịa chi tiết lượt chạy, không tự nhận nợ live vòng 74 đã đóng
    và không tự chốt thay parent; parent đối chiếu kết quả web-check vòng
    75 rồi chốt. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo (residual
    19), screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về
    zero trước production.

49. **Nợ live vòng 75 đã trả ở web-check vòng 79:** các lát vòng 75 (S1
    `Cache-Control: no-store` ở tầng trang RSC/HTML sau đăng nhập trong
    middleware; S2 thông điệp máy chủ gạch trần còn lại thành fallback
    tiếng Việt có dấu ở
    DonXin/Drg/Login/ManageBrowse/OrgSwitch/Patient/SsoAdmin/Staff/ToanVan;
    S3 a11y SysConfig ba nút khóa nghe được lý do khóa qua
    `aria-describedby`; S4 chặn khóa bí mật BLS48-581 B8sk/B8esk Tezos trần
    fail-closed trong secret-guard/strip; S5 nút lọc viện chưa chọn có nền
    hover xám mẫu 3 như tab chưa chọn trong globals.css; S6 kiểm kê vòng
    75; nghiên cứu vòng 75 về quản lý kháng sinh trong bệnh viện) thuộc
    khoản nợ live vòng 75–78 mà báo cáo
    `verify-mrqc-r79-webcheck/REPORT.md` kết luận đã trả đủ ở web-check
    vòng 79 PASS 46/46 trên nền `cc6176471` (23 màn × máy tính/điện thoại,
    header no-store cả 6 điểm kiểm tra PASS, console Hồ sơ QC PASS,
    limit=100 + nhật ký PASS, form invalid-trước-Save PASS với POST ghi 0,
    idle 60 giây PASS, đăng xuất sạch), và hồi quy lại PASS trong web-check
    vòng 80. Dòng ghi nợ vòng 75 chưa trả trong tài liệu vòng 80 là sai, đã
    đính chính. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo (residual
    19), screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về
    zero trước production.

50. **Nợ live vòng 76 đã trả ở web-check vòng 79:** các lát vòng 76 (S1
    helper response người dùng trong lib luôn `Cache-Control: no-store` —
    usersOk/usersError/usersUnauthorized; S2 SysConfig thông điệp/mã gạch
    trần và ô ngày định dạng trần qua nameLabel thành fallback tiếng Việt
    có dấu; S3 a11y ChamDiem bốn nút khóa có `aria-describedby` lý do khóa;
    S4 chặn passphrase ngữ cảnh khóa chặt label/KDF fail-closed trong
    secret-guard/strip; S5 nút dữ liệu gạch chân dày gạch chân 2px khi
    hover trong globals.css; S6 kiểm kê vòng 76; nghiên cứu vòng 76 về
    kiểm soát chất lượng hồ sơ xạ trị ung thư) thuộc khoản nợ live vòng
    75–78 đã trả đủ ở web-check vòng 79 PASS 46/46 theo
    `verify-mrqc-r79-webcheck/REPORT.md`, hồi quy lại PASS ở web-check vòng
    80 PASS 46/46 trọn. Dòng ghi nợ vòng 76 chưa trả trong tài liệu vòng 80
    là sai, đã đính chính. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo
    (residual 19), screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE
    phải về zero trước production.

51. **Nợ live vòng 77 đã trả ở web-check vòng 79:** các lát vòng 77 (S1
    chuẩn hóa tên đăng nhập trước CheckPwd, bẩn giữa chuỗi trả 400
    fail-closed không chạm thượng nguồn và mật khẩu nguyên văn; S2 mã gạch
    trần không còn thành mã chọn/gửi ở component A–H
    ChamDiem/DonXin/DrgGroupForm/HangMuc/HangMucTypes; S3 a11y TinNhan bốn
    nút khóa có `aria-describedby` lý do khóa; S4 chặn passphrase vật liệu
    trần extraWord/KDF đơn độc/văn xuôi fail-closed trong
    secret-guard/strip; S5 nút thử lại/xóa viền đỏ có nền hover header-grey
    mẫu 3, máy chỉ chạm trả nền gốc trong globals.css; S6 kiểm kê vòng 77;
    nghiên cứu vòng 77 về kiểm soát chất lượng hồ sơ bỏng) thuộc khoản nợ
    live vòng 75–78 đã trả đủ ở web-check vòng 79 PASS 46/46 theo
    `verify-mrqc-r79-webcheck/REPORT.md`, hồi quy lại PASS ở web-check vòng
    80. Dòng ghi nợ vòng 77 chưa trả trong tài liệu vòng 80 là sai, đã đính
    chính. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo (residual 19),
    screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về zero
    trước production.

52. **Nợ live vòng 78 đã trả ở web-check vòng 79:** các lát vòng 78 (S1
    đăng xuất trực tiếp quét phiên anh em cùng người như đường token SSO;
    S2 giá trị bắt buộc gạch trần gõ trực tiếp không còn qua kiểm trim ở
    TinNhan/HangMuc; S3 tải danh sách khoa có trạng thái bận và vùng status
    luôn mounted cho a11y; S4 chặn khóa riêng Move-chain trần
    (Sui suiprivkey/Aptos AIP-80) fail-closed trong secret-guard/strip; S5
    nút/liên kết phụ viền slate-300 có nền hover xám mẫu 3 trong
    globals.css; S6 kiểm kê vòng 78; nghiên cứu vòng 78 về kiểm soát chất
    lượng hồ sơ đa chấn thương) thuộc khoản nợ live vòng 75–78 đã trả đủ ở
    web-check vòng 79 PASS 46/46 theo `verify-mrqc-r79-webcheck/REPORT.md`
    (báo cáo ghi rõ cả bốn vòng 75–78 trước đó BLOCKED-RAM 0/46 và vòng 79
    là lượt live trả nợ), hồi quy lại PASS ở web-check vòng 80. Dòng ghi nợ
    vòng 78 chưa trả trong tài liệu vòng 80 là sai, đã đính chính. Kèm tồn
    đọng phiên BFF liên cổng chưa hủy chéo (residual 19), screen-reader
    BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về zero trước production.

53. **Các lát vòng 79 nằm trong nền web-check vòng 80 PASS trọn:** các lát
    vòng 79 (S1 đăng nhập trực tiếp đổi người thu hồi token SSO người
    trước, cùng người giữ nguyên; S2 mã/giá trị/tên đăng nhập gạch trần
    không còn qua kiểm trim ở SysConfig/Login; S3 a11y HangMuc năm nút khóa
    có `aria-describedby` lý do khóa; S4 chặn khóa bí mật NEAR trần
    (ed25519/secp256k1 base58) fail-closed trong secret-guard/strip; S5 nút
    chính xanh có gạch chân hover 2px mẫu 3 trong globals.css; S6 kiểm kê
    vòng 79; nghiên cứu vòng 79 về kiểm soát chất lượng hồ sơ hỗ trợ sinh
    sản và thụ tinh trong ống nghiệm) đã merge vào nền `cfe136c6f` của
    web-check vòng 80, và báo cáo `verify-mrqc-r80-webcheck/REPORT.md` ghi
    web-check vòng 80 PASS 46/46 trọn trên nền đó (23 màn × máy tính/điện
    thoại, menu bấm thật PASS, console Hồ sơ QC PASS, header no-store PASS,
    limit=100 + nhật ký PASS, form invalid-trước-Save PASS với POST ghi 0,
    counts DB không đổi, idle 60 giây PASS, đăng xuất sạch, đăng nhập đúng
    1 lần). Lát S6 ghi đúng theo báo cáo, không tự khẳng định thêm ngoài
    bằng chứng: các lát vòng 79 đã có bằng chứng live trọn trên nền chứa
    chúng, việc chốt đóng nợ vòng 79 thuộc parent. Thư mục
    `verify-mrqc-r79-webcheck` có tồn tại; dòng ghi thư mục này không tồn
    tại trong tài liệu vòng 80 là sai, đã đính chính ở cuối tài liệu đó.
    Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo (residual 19),
    screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về zero
    trước production.

54. **Nợ live vòng 80 đã trả ở web-check vòng 81 PASS trọn 46/46:** các
    lát vòng 80 (S1 đăng xuất chặn token SSO đã biết của cùng người, adopt
    không hồi sinh phiên; S2 mã gạch trần không còn thành đích liên kết ở
    PatientSearch/ManageBrowse; S3 a11y DrgGroupForm hai nút khóa có
    `aria-describedby` lý do khóa; S4 chặn khóa Tailscale trần
    (auth/api/client) fail-closed trong secret-guard/strip; S5 nền hover
    nút phụ viền D0D7DE mẫu 3 trong globals.css; S6 kiểm kê vòng 80 kèm
    đính chính vòng 81; nghiên cứu vòng 80 về kiểm soát chất lượng hồ sơ
    giải phẫu bệnh và tế bào học, định danh bệnh phẩm từ phiếu chỉ định
    tới khối nến và lam kính, báo cáo cấu trúc, báo cáo sửa đổi và lưu trữ
    truy vết được) đã được hồi quy live trong web-check vòng 81 PASS trọn
    46/46 theo bàn giao parent giao lát S6 vòng 82. Lát S6 ghi đúng theo
    bàn giao, không bịa chi tiết lượt chạy vòng 81 khi bàn giao không ghi
    (nền, BUILD_ID, số ảnh, counts DB); việc chốt đóng nợ vòng 80 thuộc
    parent. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo (residual 19),
    screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về zero
    trước production.

55. **Nợ live vòng 81 đã trả ở web-check vòng 82 PASS trọn:** các lát
    vòng 81 (S1 đăng xuất chặn token SSO chưa từng validate ở cổng này theo
    LoginTime, adopt không hồi sinh phiên; S2 ô từ khóa tên/mã tắt tự sửa
    trên điện thoại, mã cơ sở trim khi gửi/so khớp; S3 a11y TinNhanClient
    nút lọc tin có `aria-describedby` lý do đang tải; S4 chặn khóa Airtable
    trần (PAT/legacy) fail-closed trong secret-guard/strip; S5b nền hover
    xám cho nút Chọn hồ sơ viền xanh PatientSearch mẫu 3 trong globals.css;
    S6 kiểm kê vòng 81; nghiên cứu vòng 81 về kiểm soát chất lượng hồ sơ
    nhãn khoa phẫu thuật đục thủy tinh thể và kính nội nhãn, đúng người
    đúng mắt đúng kính, sinh trắc học và công thức tính công suất, biến
    chứng bao sau và viêm nội nhãn, thị lực kết cục hiệu chỉnh độ phức tạp)
    đã được hồi quy live trong web-check vòng 82 PASS trọn theo bàn giao
    parent giao lát S6 vòng 83. Lát S6 ghi đúng theo bàn giao, không bịa
    chi tiết lượt chạy vòng 82 khi bàn giao không ghi (nền, BUILD_ID, số
    ảnh, counts DB); việc chốt đóng nợ vòng 81 thuộc parent. Kèm tồn đọng
    phiên BFF liên cổng chưa hủy chéo (residual 19), screen-reader BLOCKED,
    nhãn menu DB không dấu và ZZFAKE phải về zero trước production.

56. **Nợ live vòng 82 chưa trả tại nền, đang trả đầu vòng 85:** các lát
    vòng 82 (S1 bền vững hóa mốc đăng xuất qua Redis, adopt không hồi sinh
    phiên đã đăng xuất; S2 ô từ khóa/srz tắt tự sửa trên điện thoại, mã
    người nhận trim khi so/gửi; S3 a11y nút lọc đơn xin có
    `aria-describedby` lý do đang tải; S4 chặn token dịch vụ 1Password trần
    (ops_) fail-closed trong secret-guard/strip; S5 liên kết gạch chân phụ
    dày gạch chân khi rê chuột mẫu 3 trong globals.css; S6 kiểm kê vòng 82;
    nghiên cứu vòng 82 về kiểm soát chất lượng hồ sơ điều trị bệnh lao và
    lao kháng thuốc) thuộc khoản chờ web-check vòng 83 theo tài liệu vòng
    83, nhưng tại nền `07ae14b1f` chưa có bằng chứng live cho các lát này
    nên nợ live vòng 82 chưa trả tại nền. Web-check đầu vòng 85 đang chạy
    song song phải hồi quy live trên máy tính và điện thoại các lát vòng 82
    này cùng các lát vòng 83 (residual 57) và vòng 84 (residual 58) và các
    màn thường trực; parent đối
    chiếu khi merge, lát S6 không ghi PASS live chưa có bằng chứng, không
    tự nhận nợ live vòng 82 đã đóng và không suy từ guard unit hay test mức
    mã nguồn. Kèm tồn đọng phiên BFF liên cổng chưa hủy chéo (residual 19),
    screen-reader BLOCKED, nhãn menu DB không dấu và ZZFAKE phải về zero
    trước production.

57. **Nợ live vòng 83 chưa trả tại nền, đang trả đầu vòng 85:** các lát
    vòng 83 đã merge vào nền (S1 mốc đăng
    xuất ghi Redis lỗi vào hàng chờ ghi lại khi Redis hồi phục; S2
    TinNhanClient trim zyys/fknr và trường chữ tự do khi gửi tin QC; S3 nút
    chọn dòng cấu hình có `aria-describedby` lý do đang tải/lưu; S4b đóng
    token Doppler trần đủ họ loại fail-closed trong guard/strip/schema; S5
    hover cho mục menu Shell đang chọn; S6 kiểm kê vòng 83; nghiên cứu vòng
    83 về kiểm soát chất lượng hồ sơ thay khớp háng và khớp gối toàn phần,
    chỉ định và tối ưu trước mổ, đúng người đúng bên đúng cấu phần, truy
    xuất implant theo số sê-ri và lô, nhiễm khuẩn quanh khớp giả, kết cục
    người bệnh tự báo cáo và thay lại khớp suốt đời) mới có bằng chứng mức
    mã nguồn và guard unit tại nền. Web-check đầu vòng 85 đang chạy song
    song với lát S6 này phải hồi quy live trên máy tính và điện thoại: mốc đăng
    xuất ghi Redis lỗi vào hàng chờ ghi lại khi Redis hồi phục và adopt
    không hồi sinh phiên đã đăng xuất, TinNhanClient trim zyys/fknr và
    trường chữ tự do khi gửi tin QC, nút chọn dòng cấu hình có
    `aria-describedby` lý do đang tải/lưu, hover cho mục menu Shell đang
    chọn, các lát vòng 82 còn nợ (residual 56) và vòng 84 (residual 58),
    console Hồ sơ QC sạch
    (residual 36), hai màn thường trực `/nguoi-dung limit=100` và
    `/nhat-ky`, Selector `/nguoi-dung/chon`, Shell mẫu 3 và phiên không hết
    hạn sớm, rồi báo riêng kết quả; parent đối chiếu kết quả web-check đầu
    vòng 85 khi merge và chốt trả nợ vòng 82/83/84, lát S6 không ghi PASS live
    chưa có bằng chứng, không tự nhận nợ live vòng 83 đã đóng và không suy từ
    guard unit hay test mức mã nguồn. Kèm tồn đọng phiên BFF liên cổng chưa
    hủy chéo (residual 19), screen-reader BLOCKED, nhãn menu DB không dấu
    và ZZFAKE phải về zero trước production.

58. **Nợ live vòng 84 chưa trả tại nền, đang trả đầu vòng 85:** các lát
    vòng 84 đã merge vào nền `07ae14b1f` (S1 validateSsoToken tự chặn token
    đã thu hồi trước khi gia hạn TTL Redis; S2 HangMucClient trim payload
    lưu hạng mục qua nameLabel; S3 nút sắp xếp và ô số dòng người dùng nghe
    được lý do đang tải; S4 đóng token Pulumi trần fail-closed trong
    guard/strip/schema; S5 gạch chân hover cho nút đang chọn (viên lọc,
    tab, Chọn hồ sơ); S6 kiểm kê vòng 84; nghiên cứu vòng 84 về kiểm soát
    chất lượng hồ sơ hồi sức sơ sinh) mới có bằng chứng mức mã nguồn và
    guard unit tại nền. Web-check đầu vòng 85 đang chạy song song với lát
    S6 này phải hồi quy live trên máy tính và điện thoại các lát vòng 84
    này cùng nợ vòng 82 (residual 56) và vòng 83 (residual 57), console Hồ
    sơ QC sạch (residual 36), hai màn thường trực `/nguoi-dung limit=100`
    và `/nhat-ky`, Selector `/nguoi-dung/chon`, Shell mẫu 3 và phiên không
    hết hạn sớm, rồi báo riêng kết quả; parent đối chiếu kết quả web-check
    đầu vòng 85 khi merge và chốt trả nợ vòng 82/83/84, lát S6 không ghi
    PASS live chưa có bằng chứng, không tự nhận nợ live vòng 84 đã đóng và
    không suy từ guard unit hay test mức mã nguồn. Kèm tồn đọng phiên BFF
    liên cổng chưa hủy chéo (residual 19), screen-reader BLOCKED, nhãn menu
    DB không dấu và ZZFAKE phải về zero trước production.
