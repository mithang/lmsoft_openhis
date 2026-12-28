# Kịch bản demo sáu chặng và checklist sẵn sàng — Base HOSP (dot-3067)

Chuẩn bị cho buổi giới thiệu portal đầu tiên Base HOSP tối 2026-12-30,
cơ sở V2.2 `2d92e0555`, nhánh `dot-3067-basehosp-demo-prep`. Tài liệu này
gộp kịch bản mười lăm phút (`docs/kich-ban-demo-gioi-thieu-san-pham.md`),
checklist vận hành (`docs/demo-ready-2026-12-30.md`), kiểm tra sẵn sàng
(`docs/demo-ready-audit-dot3055.md`) và dữ liệu trình diễn
(`docs/demo-data-flow-dot3036.md`) thành một bản chạy buổi demo duy nhất:
sáu chặng, mỗi chặng ghi rõ thao tác máy tính, kiểm tra điện thoại, ảnh
dự phòng tương ứng và dòng dữ liệu giả ZZFAKE sẽ xuất hiện.

Quy trình sáu bước: Planning (một portal đầu tiên, đi theo luồng quản trị
thật đăng nhập → trang chủ → tổ chức → dữ liệu cơ bản → thanh toán →
thông báo/hội chẩn; mẫu trình diễn HIS/EMR mở đầu bằng giá trị vận hành,
kết bằng giới hạn và bước tiếp theo) → Review (senior tự phê duyệt: mười
phút, sáu chặng, không nút giả, không số liệu bịa, dữ liệu giả ghi rõ
ZZFAKE, không hứa tính năng ngoài phạm vi Base HOSP, không qua portal
tiếp theo) → Development (chỉ tài liệu này và khóa kiểm thử dot-3067,
không đổi nghiệp vụ) → Testing (khóa kiểm thử đối chiếu sáu chặng, mười
sáu màn ảnh, mục ZZFAKE và checklist; slice này không chạy trực tiếp,
không đăng nhập, không dựng bản) → Review (người kiểm tra web chạy lại
sáu chặng trên bản dựng hiện tại, chụp ảnh máy tính và điện thoại, kiểm
tra phiên để yên) → Publishing (commit cục bộ chờ parent kiểm tra, hợp
nhất và đẩy; slice không tự hợp nhất, không tự đẩy).

## Nguyên tắc nói và an toàn dữ liệu

- Nói đúng những gì màn hình đang cho thấy; màn nào còn giới hạn thì nói
  thẳng giới hạn ngay tại màn đó, không che lỗi thật bằng dữ liệu mẫu.
- Mọi dòng dữ liệu giả mang dấu **ZZFAKE** nhìn thấy được và người giới
  thiệu nói rõ ngay khi dòng đó xuất hiện: đây là dữ liệu giả để trình
  diễn và kiểm thử, dữ liệu thật của bệnh viện chỉ nhập khi triển khai
  thật, toàn bộ ZZFAKE dọn sạch đếm về không trước go-live.
- Không bấm lưu trên biểu mẫu dữ liệu thật, không gửi thông báo thật,
  không đặt lại mật khẩu của người khác. Minh họa sửa dữ liệu chỉ trên
  dòng ZZFAKE (vai trò `ZZFAKE3036_DEMO` nếu đã seed) và hoàn lại ngay.
- Đăng nhập đúng một lần sát giờ giới thiệu; sai một lần là dừng và điều
  tra, tuyệt đối không thử lại liên tục vì tài khoản trình diễn sẽ bị
  khóa. Phiên trượt ba mươi phút nên thao tác liên tục trong buổi demo.

## Kịch bản sáu chặng (mười phút)

Mỗi chặng dùng cùng một thứ tự: thao tác trên máy tính 1440×900, thu hẹp
khung điện thoại 390×844 kiểm tra nhanh điều hướng thu gọn và tràn ngang,
ảnh dự phòng lấy từ bộ mười sáu màn × hai kích thước của
`scripts/demo-screenshots.mjs` (slug ghi ở từng chặng).

### Chặng 1 — Đăng nhập và trang chủ (0:00–1:30)

- Màn hình: `/login` rồi `/`, ghé `/gioi-thieu` nêu phạm vi.
- Máy tính: đăng nhập một lần, chỉ vào lời chào có dấu, thẻ trạng thái
  kết nối dữ liệu, điều hướng bên trái theo quyền và nhóm menu
  “NHÀ THUỐC - THUỐC - BẢO TRÌ” đã có dấu đầy đủ (dot-3050). Lời thoại:
  “Đây là cổng quản trị nền tảng của bệnh viện — nơi quản trị tổ chức,
  con người, quyền truy cập và danh mục dùng chung cho toàn hệ thống.”
- Điện thoại: điều hướng thu gọn, nút chạm tối thiểu khoảng bốn mươi bốn
  điểm ảnh, không tràn ngang, biểu tượng và favicon hiện đúng.
- Ảnh dự phòng: `01-dang-nhap`, `02-tong-quan`, `03-gioi-thieu` (mỗi
  slug hai bản máy tính và điện thoại).
- ZZFAKE: chưa xuất hiện ở chặng này; nói trước quy ước ZZFAKE để người
  xem nhận diện ở các chặng sau.
- Kỳ vọng: vào được trang thật sau đăng nhập, tiếng Việt có dấu đầy đủ,
  trạng thái kết nối nói thật, không màn trắng.

### Chặng 2 — Tổ chức, con người và phân quyền (1:30–3:30)

- Màn hình: `/to-chuc`, `/to-chuc/khoa-phong`, `/to-chuc/nhan-vien`,
  `/to-chuc/nguoi-dung`, `/to-chuc/vai-tro`, `/to-chuc/phan-quyen`,
  `/to-chuc/menu`.
- Máy tính: đi từ cơ sở y tế xuống khoa/phòng, nhân viên gắn khoa/phòng,
  rồi vai trò quyết định ai được thấy và làm gì. Tìm kiếm một khoa/phòng
  theo tên có dấu và không dấu; chỉ đọc phân quyền và menu, không lưu
  thay đổi trên dữ liệu thật.
- Điện thoại: bảng dữ liệu cuộn gọn, ô tìm kiếm và nút chính không bị che,
  tiêu đề trang khớp nội dung.
- Ảnh dự phòng: `04-to-chuc`, `05-khoa-phong`, `06-nhan-vien`,
  `07-nguoi-dung`, `08-vai-tro`, `09-phan-quyen`, `10-menu`.
- ZZFAKE sẽ thấy và phải nói rõ: tổ chức `ZZFAKE137` và `ZZFAKE_TOP`;
  một khoa/phòng mã `ZZFAKE`; năm nhân viên ZZFAKE gồm chuyên gia hội
  chẩn `ZZFAKE169A/B`; tài khoản `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` đang
  khóa chỉ để kiểm thử quyền và menu; vai trò `ZZFAKE_MENU_A/B` và
  `ZZFAKE3036_DEMO` nếu đã seed.
- Kỳ vọng: cấu trúc tổ chức rõ ràng, quan hệ nhân viên — khoa/phòng —
  tài khoản — vai trò khớp nhau, kiểm soát truy cập minh bạch.

### Chặng 3 — Dữ liệu cơ bản dùng chung (3:30–5:30)

- Màn hình: `/du-lieu-co-ban/thuoc`, `/du-lieu-co-ban/chan-doan`.
- Máy tính: tra cứu thuốc và chẩn đoán bằng tiếng Việt có dấu và không
  dấu, cho thấy danh mục chuẩn hóa một nơi cho toàn viện. Nói thẳng đồng
  bộ bảo hiểm y tế ra ngoài đang chặn có chủ đích vì an toàn, không trình
  diễn gọi dịch vụ ngoài.
- Điện thoại: ô tra cứu dùng được, kết quả không tràn ngang, trạng thái
  không tìm thấy có lời giải thích tiếng Việt dễ hiểu.
- Ảnh dự phòng: `11-thuoc`, `12-chan-doan`.
- ZZFAKE: danh mục thuốc và chẩn đoán là dữ liệu mẫu của môi trường
  trình diễn; dòng nào mang dấu ZZFAKE thì nói rõ là dòng giả, không
  trình bày như danh mục thật của bệnh viện.
- Kỳ vọng: danh mục thật của môi trường demo, tra cứu nhanh, không chữ
  Trung Quốc hiển thị, giới hạn nói thẳng.

### Chặng 4 — Thanh toán: hạng mục phí và giường bệnh (5:30–7:30)

- Màn hình: `/thanh-toan/hang-muc-phi`, `/thanh-toan/giuong-benh`.
- Máy tính: cho thấy hạng mục phí kèm đơn giá và giường bệnh theo khu,
  phòng — quản trị nền nối thẳng vận hành thu phí và nội trú. Không sửa
  giá thật, không lưu thay đổi trong buổi giới thiệu.
- Điện thoại: đơn giá và trạng thái giường đọc được, bảng không che nút
  chính, không tràn ngang.
- Ảnh dự phòng: `13-hang-muc-phi`, `14-giuong-benh`.
- ZZFAKE: dòng phí giả họ ZZFAKE137 nếu xuất hiện phải nói rõ là dữ liệu
  giả kiểm thử; số liệu trên màn là dữ liệu mẫu, không phải bảng giá thật
  của bệnh viện.
- Kỳ vọng: cấu trúc phí và giường bệnh rõ ràng, sẵn sàng cho các phân hệ
  nghiệp vụ dùng lại khi triển khai thật.

### Chặng 5 — Thông báo và hội chẩn (7:30–9:00)

- Màn hình: `/thong-bao`, `/he-thong/tu-van`.
- Máy tính: chỉ đọc danh sách và trạng thái thông báo, không gửi thông
  báo thật tới người dùng thật. Mở hội chẩn xem phòng và chuyên gia, chỉ
  mở xem, không lưu hội chẩn giả thành hồ sơ thật.
- Điện thoại: danh sách thông báo và trạng thái rõ ràng, điều hướng thu
  gọn vẫn tới được hai màn này.
- Ảnh dự phòng: `15-thong-bao`, `16-hoi-chan`.
- ZZFAKE sẽ thấy và phải nói rõ: chuyên gia hội chẩn giả `ZZFAKE169A/B`
  ở khoa KS01 và dòng tư vấn giả ZZFAKE139 cố ý không gắn nhân viên thật.
- Kỳ vọng: kênh phối hợp nội bộ tập trung, trạng thái rõ, không gây
  phiền người dùng thật.

### Chặng 6 — Kết, khung điện thoại và bước tiếp theo (9:00–10:00)

- Màn hình: quay về `/`, thu hẹp khung hình điện thoại 390×844.
- Máy tính: nhắc lại ba ý chính — một nền quản trị dùng
  chung, danh mục chuẩn hóa, kiểm soát và phối hợp — rồi nói thẳng giới
  hạn: đây là portal đầu tiên, các portal nghiệp vụ còn lại chuyển đổi
  sau khi portal này được chấp nhận; dùng thật cần dữ liệu bệnh viện
  thật, đào tạo và nghiệm thu với nhân viên thật.
- Điện thoại: khung 390×844 cho thấy điều hướng thu gọn, nội dung chính
  lên trước, không tràn ngang.
- Ảnh dự phòng: `02-tong-quan` bản điện thoại; nếu phải dùng ảnh chụp
  trước ở bất kỳ chặng nào thì nói rõ đó là ảnh chụp trước, không giả vờ
  hệ thống đang chạy trực tiếp.
- ZZFAKE: nhắc lại toàn bộ dòng ZZFAKE đã thấy là dữ liệu giả có đánh
  dấu, có kế hoạch dọn sạch đếm về không trước go-live, dữ liệu thật chỉ
  nhập khi triển khai tại bệnh viện.
- Kỳ vọng: người xem biết rõ đã có gì, chưa có gì, lộ trình tiếp theo và
  được mời đặt câu hỏi.

## Phiên để yên (idle) và ảnh dự phòng

- Kiểm tra phiên để yên dùng chính phiên trình diễn, không đăng nhập
  thêm: trước giờ giới thiệu, đăng nhập một lần rồi để yên ít nhất mười
  hai phút, sau đó mở lại trang chủ ở cả máy tính và điện thoại, xác nhận
  vẫn vào được, không bị đá về trang đăng nhập, tràn ngang bằng không.
  Bằng chứng vòng trước: để yên mười hai phút đạt ở cơ sở `7e9dc3e6d`;
  bản dựng hiện tại `2d92e0555` đã hợp nhất thêm sửa lỗi sau đó nên người
  kiểm tra web phải chạy lại trên bản dựng sẽ trình diễn, không suy đạt
  từ bằng chứng cũ.
- Bộ ảnh dự phòng: mười sáu màn × hai kích thước = ba mươi hai ảnh kèm
  bản kê khai (địa chỉ, mã trạng thái, tiêu đề, tràn ngang, tên tệp) bằng
  `scripts/demo-screenshots.mjs`, ưu tiên tái dùng phiên đã xuất sẵn để
  không tốn lượt đăng nhập; ảnh bị đá về trang đăng nhập tính là chưa
  đạt. Bằng chứng vòng trước chụp đủ ba mươi hai trên ba mươi hai ở cơ sở
  `7e9dc3e6d`; chụp lại trên bản dựng hiện tại trước buổi giới thiệu.
- Tài sản công khai cho khách chưa đăng nhập phải hiện đúng sau khi dựng
  lại: biểu tượng, manifest và favicon trả về đúng định dạng, trang quản
  trị của khách vẫn về trang đăng nhập, giao diện lập trình phía trình
  duyệt của khách vẫn bị chặn (kiểm tra tồn đọng của dot-3050).

## Phương án dự phòng khi có sự cố

- Một màn lỗi hoặc trắng: chờ một nhịp, tải lại đúng một lần; vẫn lỗi thì
  nói rõ lỗi, chuyển sang ảnh dự phòng của đúng màn đó và tiếp tục kịch
  bản, ghi lỗi vào danh sách xử lý sau demo.
- Phiên hết hạn: đăng nhập lại đúng một lần theo quy trình an toàn; sai
  một lần là dừng, chuyển hẳn sang bộ ảnh dự phòng và hẹn trình diễn trực
  tiếp lại sau khi điều tra.
- Dữ liệu hiển thị khác kỳ vọng: nói đúng những gì màn hình cho thấy, ghi
  nhận câu hỏi, cam kết kiểm chứng lại bằng bằng chứng sau buổi giới
  thiệu, không giải thích bịa tại chỗ.
- Câu hỏi ngoài phạm vi portal này: ghi nhận, nêu rõ thuộc portal nghiệp
  vụ nào trong lộ trình, không hứa tính năng chưa có.

## Checklist sẵn sàng demo (GO / chưa GO)

Chỉ tuyên bố sẵn sàng khi mọi mục dưới đây có bằng chứng trên bản dựng sẽ
trình diễn; thiếu một mục là báo thẳng chưa sẵn sàng kèm mục còn thiếu.
Slice dot-3067 chỉ chuẩn bị kịch bản và checklist, không tự đánh dấu đạt
mục nào cần chạy trực tiếp.

### Hạ tầng, phiên và ảnh

- [ ] Dịch vụ lõi còn sống: cơ sở dữ liệu, bộ nhớ đệm, giao diện lập
  trình ứng dụng nền, đăng nhập tập trung, giao diện lập trình ứng dụng
  của Base HOSP và portal ở `http://127.0.0.1:3533` (đúng địa chỉ số vì
  cookie gắn theo máy chủ); đóng dịch vụ không cần thiết, kiểm tra bộ nhớ
  và đĩa còn đủ.
- [ ] Đăng nhập một lần thành công sát giờ giới thiệu, đi hết sáu chặng
  không bị đá về trang đăng nhập, không màn trắng, không tràn ngang ở cả
  máy tính 1440×900 và điện thoại 390×844.
- [ ] Phiên để yên ít nhất mười hai phút trên bản dựng hiện tại đạt ở cả
  hai kích thước, dùng chính phiên trình diễn, không đăng nhập thêm.
- [ ] Ba mươi hai ảnh dự phòng sau đăng nhập kèm bản kê khai đầy đủ trên
  bản dựng hiện tại, không ảnh nào là trang đăng nhập đội lốt màn chức
  năng.
- [ ] Biểu tượng, manifest, favicon của khách chưa đăng nhập hiện đúng;
  nhóm menu “NHÀ THUỐC - THUỐC - BẢO TRÌ” có dấu đầy đủ trên trang chủ.

### Nội dung, tiếng Việt và dữ liệu ZZFAKE

- [ ] Toàn bộ chữ hiển thị trong sáu chặng tiếng Việt có dấu đầy đủ,
  không chữ Trung Quốc hiển thị; mã định danh và địa chỉ trang giữ dạng
  kỹ thuật.
- [ ] Danh sách dòng ZZFAKE sẽ xuất hiện đã liệt kê theo từng chặng ở
  trên và người giới thiệu thuộc câu nói rõ dữ liệu giả; không bệnh nhân
  giả, không số liệu tài chính giả, không tên bệnh viện thật bịa ra.
- [ ] Kế hoạch dọn sạch ZZFAKE đếm về không trước go-live đã sẵn sàng
  theo `docs/demo-data-flow-dot3036.md`; sau demo giữ nguyên để kiểm tra
  lại.

### Pilot, tập dượt và giới hạn

- [ ] Pilot gstack trên đúng sáu chặng ghi số màn đạt trên mười sáu màn ở
  cả máy tính và điện thoại; lỗi chặn luồng đã sửa và kiểm tra lại, lỗi
  còn lại có danh sách tồn đọng rõ chủ sở hữu.
- [ ] Người giới thiệu tập dượt trọn kịch bản mười phút ít nhất một lần,
  gồm phương án dự phòng khi một màn lỗi và khi phiên hết hạn.
- [ ] Giới hạn được nói thẳng trong kịch bản: một portal đầu tiên, dữ
  liệu mẫu, chưa nghiệm thu với nhân viên bệnh viện thật, kiểm tra trình
  đọc màn hình thật chưa làm được trong máy ảo hiện tại.
- [ ] Câu trả lời trung thực đã chuẩn bị cho ba câu hỏi: dữ liệu thật hay
  giả, đã dùng thật cho bệnh viện được chưa, các portal còn lại đâu.

Chưa đủ các mục trên thì kết luận là **chưa sẵn sàng demo**, nêu mục còn
thiếu và việc cần làm tiếp — không tuyên bố sẵn sàng dựa trên kịch bản
này, số vòng rà soát hay bản dựng thành công đơn thuần.
