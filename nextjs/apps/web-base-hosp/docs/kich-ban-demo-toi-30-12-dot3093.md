# Tập dượt giới thiệu tối 30/12/2026 — cổng quản trị nền tảng bệnh viện (dot-3093)

Tài liệu này là bản tập dượt trên giấy cho buổi giới thiệu tối
30/12/2026, chỉ dành cho portal đầu tiên `web-base-hosp`; bản gốc
trên nền V2.2 `83ea59d50`, đã kiểm chứng lại ở dot-3097 trên nền
V2.2 `b91e525f7` (mười sáu tuyến đối chiếu trang thật, sổ ZZFAKE
đối chiếu dot-3036 và dot-3095).
Nội dung kế thừa kịch bản sáu chặng đã khóa ở
dot-3080 và dot-3088 cùng tài liệu sẵn sàng giới thiệu: giữ nguyên
mười sáu tuyến, mười sáu slug ảnh dự phòng, thứ tự trình diễn và
quy ước ZZFAKE; bổ sung mốc phút từng chặng, lời thoại đọc nguyên
văn, phương án dự phòng khi màn lỗi, khi thiếu bộ nhớ, khi phiên
hết hạn, danh sách kiểm tra GO/NO-GO trước giờ giới thiệu và câu
trả lời cho phần hỏi đáp giới thiệu sản phẩm.

Trạng thái trung thực phải nói đúng, không nâng khống: bảng rà soát đạt 461/461 mục; sổ pilot đạt 96 vòng PASS, 1 vòng PASS* còn
tồn đọng phía nhà cung cấp và 3 vòng FAIL là vòng 61, vòng 91 và
vòng 100. Ba vòng FAIL chưa được tính là đạt, lý do ghi rõ ở mục
tồn đọng cuối tài liệu và phải trả lời thẳng khi được hỏi. Đây là
portal đầu tiên xem được và giới thiệu được; chưa phải nghiệm thu
vận hành thật tại bệnh viện.

## Nguyên tắc nói và an toàn dữ liệu

- Nói đúng những gì màn hình đang cho thấy; màn nào còn giới hạn
  thì nói thẳng giới hạn ngay tại màn đó, không che lỗi thật bằng
  dữ liệu mẫu, không hứa tính năng ngoài phạm vi portal đầu tiên.
- Mọi dòng dữ liệu giả mang dấu **ZZFAKE** nhìn thấy được; người
  giới thiệu nói rõ ngay khi dòng đó xuất hiện: đây là dữ liệu mẫu
  giả để trình diễn và kiểm thử, dữ liệu thật của bệnh viện chỉ
  nhập khi triển khai thật, toàn bộ ZZFAKE dọn sạch đếm về không
  trước go-live. Không bệnh nhân giả, không số liệu tài chính giả,
  không tên bệnh viện thật bịa ra.
- Không bấm lưu trên biểu mẫu dữ liệu thật, không gửi thông báo
  thật, không đặt lại mật khẩu của người khác. Minh họa sửa dữ liệu
  chỉ trên dòng ZZFAKE và hoàn lại ngay trong buổi giới thiệu.
- Đăng nhập đúng một lần sát giờ giới thiệu tại
  `http://127.0.0.1:3533` (đúng địa chỉ số vì cookie gắn theo máy
  chủ); sai một lần là dừng và điều tra, tuyệt đối không thử lại
  liên tục vì tài khoản trình diễn sẽ bị khóa. Phiên trượt ba mươi
  phút nên thao tác liên tục trong buổi giới thiệu mười phút.

## Mốc phút sáu chặng

| Mốc phút | Chặng | Tuyến trình diễn | Slug ảnh dự phòng |
|---|---|---|---|
| 0:00–1:30 | Chặng 1 — Đăng nhập và trang chủ | `/login`, `/`, `/gioi-thieu` | `01-dang-nhap`, `02-tong-quan`, `03-gioi-thieu` |
| 1:30–3:30 | Chặng 2 — Tổ chức, con người và phân quyền | `/to-chuc`, `/to-chuc/khoa-phong`, `/to-chuc/nhan-vien`, `/to-chuc/nguoi-dung`, `/to-chuc/vai-tro`, `/to-chuc/phan-quyen`, `/to-chuc/menu` | `04-to-chuc`, `05-khoa-phong`, `06-nhan-vien`, `07-nguoi-dung`, `08-vai-tro`, `09-phan-quyen`, `10-menu` |
| 3:30–5:30 | Chặng 3 — Dữ liệu cơ bản dùng chung | `/du-lieu-co-ban/thuoc`, `/du-lieu-co-ban/chan-doan` | `11-thuoc`, `12-chan-doan` |
| 5:30–7:30 | Chặng 4 — Thanh toán: hạng mục phí và giường bệnh | `/thanh-toan/hang-muc-phi`, `/thanh-toan/giuong-benh` | `13-hang-muc-phi`, `14-giuong-benh` |
| 7:30–9:00 | Chặng 5 — Thông báo và hội chẩn | `/thong-bao`, `/he-thong/tu-van` | `15-thong-bao`, `16-hoi-chan` |
| 9:00–10:00 | Chặng 6 — Kết, khung điện thoại và bước tiếp theo | `/` | `02-tong-quan` |

Mỗi slug có hai bản máy tính 1440×900 và điện thoại 390×844, tổng
cộng ba mươi hai ảnh dự phòng. Chạy quá mốc của một chặng thì rút
ngắn lời thoại chặng kế tiếp, không cắt phần nói rõ ZZFAKE và
không cắt phần nêu giới hạn thật.

## Lời thoại và thao tác từng chặng

### Chặng 1 — Đăng nhập và trang chủ (0:00–1:30)

- **Trang:** `/login` rồi `/`, ghé `/gioi-thieu` nêu phạm vi. Ảnh dự
  phòng: `01-dang-nhap`, `02-tong-quan`, `03-gioi-thieu`.
- **Lời thoại:** “Đây là cổng quản trị nền tảng của bệnh viện — nơi
  quản trị tổ chức, con người, quyền truy cập và danh mục dùng
  chung cho toàn hệ thống. Tối nay tôi giới thiệu portal đầu tiên
  đã hoàn thiện để xem và đánh giá; các portal nghiệp vụ còn lại
  chuyển đổi tiếp sau khi portal này được chấp nhận. Trong buổi
  giới thiệu, dòng nào mang dấu ZZFAKE là dữ liệu mẫu giả có đánh
  dấu, tôi sẽ nói rõ ngay khi dòng đó xuất hiện.”
- **Thao tác:** đăng nhập một lần, chỉ vào lời chào có dấu, thẻ
  trạng thái kết nối dữ liệu, điều hướng bên trái theo quyền và
  nhóm menu nhà thuốc, thuốc, bảo trì có dấu đầy đủ; thu hẹp khung
  hình điện thoại 390×844, mở điều hướng thu gọn rồi quay về trang
  chủ, không tràn ngang.
- **Dữ liệu ZZFAKE/thật:** ZZFAKE chưa xuất hiện ở chặng này; nói
  trước quy ước ZZFAKE để người xem nhận diện ở các chặng sau.
  Trạng thái kết nối trên trang chủ là trạng thái thật của môi
  trường trình diễn, nói đúng như màn hình cho thấy.
- **Đường lui khi lỗi:** đăng nhập sai một lần là dừng, không thử
  lại; chuyển sang ảnh dự phòng `01-dang-nhap` và `02-tong-quan`,
  nói rõ đó là ảnh chụp trước, trình diễn tiếp bằng bộ ảnh và hẹn
  chạy trực tiếp lại sau khi điều tra. Trang chủ trắng hoặc lỗi:
  tải lại đúng một lần, vẫn lỗi thì dùng ảnh `02-tong-quan` hai
  kích thước.

### Chặng 2 — Tổ chức, con người và phân quyền (1:30–3:30)

- **Trang:** `/to-chuc`, `/to-chuc/khoa-phong`, `/to-chuc/nhan-vien`,
  `/to-chuc/nguoi-dung`, `/to-chuc/vai-tro`, `/to-chuc/phan-quyen`,
  `/to-chuc/menu`. Ảnh dự phòng: `04-to-chuc`, `05-khoa-phong`,
  `06-nhan-vien`, `07-nguoi-dung`, `08-vai-tro`, `09-phan-quyen`,
  `10-menu`.
- **Lời thoại:** “Nền của toàn hệ thống nằm ở đây: cơ sở y tế,
  khoa/phòng, nhân viên gắn với khoa/phòng, tài khoản người dùng,
  vai trò quyết định ai được thấy và làm gì, phân quyền và menu
  khớp với vai trò. Các phân hệ nghiệp vụ dùng chung một cấu trúc
  tổ chức này thay vì mỗi nơi khai báo một kiểu.”
- **Thao tác:** đi từ cơ sở y tế xuống khoa/phòng, nhân viên, người
  dùng, vai trò, phân quyền, menu; tìm kiếm một khoa/phòng theo tên
  có dấu và không dấu; chỉ đọc phân quyền và menu, không lưu thay
  đổi trên dữ liệu thật. Khung điện thoại: mở màn khoa/phòng, gõ
  tìm kiếm, cuộn bảng dữ liệu, không tràn ngang.
- **Dữ liệu ZZFAKE/thật:** phải nói rõ ngay khi thấy: tổ chức
  `ZZFAKE137` và `ZZFAKE_TOP`; một khoa/phòng mã `ZZFAKE`; năm nhân
  viên ZZFAKE gồm chuyên gia hội chẩn `ZZFAKE169A/B`, `ZZFAKE_ROOT`
  và `ZZFAKE_MENU_A/B`; tài khoản `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B`
  đang khóa chỉ để kiểm thử quyền và menu; vai trò `ZZFAKE_MENU_A/B`
  và `ZZFAKE3036_DEMO` nếu đã seed, vai trò giả không có quyền cấp
  sẵn ở màn phân quyền; màn menu không có dòng ZZFAKE. Phần còn lại
  là dữ liệu mẫu của môi trường trình diễn, không trình bày như dữ
  liệu thật của bệnh viện. Nói thẳng hai tồn đọng hiển thị ngay tại
  chặng này: tên tổ chức demo ở màn tổ chức còn sáu ký tự Trung Quốc
  (dữ liệu mẫu chờ tên bệnh viện thật, không đọc như tên bệnh viện
  thật, không tuyên bố toàn bộ chữ hiển thị đã hết ký tự Trung
  Quốc) và tên một số dòng giả có thể không có dấu do cột mã hóa cũ
  (người giới thiệu nói tiếng Việt có dấu, không tuyên bố tên dòng
  giả đạt chuẩn hiển thị có dấu).
- **Đường lui khi lỗi:** một màn trong bảy màn lỗi hoặc trắng: tải
  lại đúng một lần; vẫn lỗi thì nói rõ lỗi, mở ảnh dự phòng của
  đúng màn đó theo slug ở trên và đi tiếp sang màn kế, ghi lỗi vào
  danh sách xử lý sau buổi giới thiệu. Tìm kiếm không ra kết quả:
  xóa từ khóa, cho thấy danh sách đầy đủ rồi mới kết luận, không
  giải thích bịa.

### Chặng 3 — Dữ liệu cơ bản dùng chung (3:30–5:30)

- **Trang:** `/du-lieu-co-ban/thuoc`, `/du-lieu-co-ban/chan-doan`.
  Ảnh dự phòng: `11-thuoc`, `12-chan-doan`.
- **Lời thoại:** “Danh mục lâm sàng được chuẩn hóa một nơi cho toàn
  viện: thuốc và chẩn đoán tra cứu bằng tiếng Việt có dấu lẫn
  không dấu. Đồng bộ bảo hiểm y tế ra ngoài đang chặn có chủ đích
  vì an toàn, tối nay không trình diễn gọi dịch vụ ngoài và không
  hứa thời điểm mở khi chưa có phê duyệt riêng.”
- **Thao tác:** tra cứu thuốc và chẩn đoán bằng tiếng Việt có dấu
  và không dấu; khung điện thoại gõ một từ khóa ở mỗi màn, trạng
  thái không tìm thấy có lời giải thích tiếng Việt dễ hiểu, kết
  quả không tràn ngang.
- **Dữ liệu ZZFAKE/thật:** chặng này không có dòng ZZFAKE theo lần
  rà dot-3036 (thuốc không dòng ZZFAKE, chẩn đoán không dòng ZZFAKE); danh mục
  thuốc và chẩn đoán là dữ liệu mẫu của môi trường trình diễn, không
  trình bày như danh mục thật của bệnh viện. Nếu kiểm tra trước buổi
  giới thiệu thấy dòng ZZFAKE bất ngờ ở hai màn này thì phải nói rõ
  ngay là dòng giả, không lướt qua.
- **Đường lui khi lỗi:** tra cứu lỗi hoặc màn trắng: tải lại đúng
  một lần; vẫn lỗi thì chuyển ảnh dự phòng `11-thuoc` hoặc
  `12-chan-doan` tương ứng, nói rõ sự cố và tiếp tục chặng bốn.

### Chặng 4 — Thanh toán: hạng mục phí và giường bệnh (5:30–7:30)

- **Trang:** `/thanh-toan/hang-muc-phi`, `/thanh-toan/giuong-benh`.
  Ảnh dự phòng: `13-hang-muc-phi`, `14-giuong-benh`.
- **Lời thoại:** “Quản trị nền nối thẳng vận hành: hạng mục phí kèm
  đơn giá và giường bệnh theo khu, phòng. Cấu trúc này sẵn sàng
  cho phân hệ thu phí và nội trú dùng lại khi triển khai thật,
  giảm nhập liệu lặp giữa các phân hệ. Số liệu trên màn là dữ liệu
  mẫu, không phải bảng giá thật của bệnh viện.”
- **Thao tác:** chỉ đọc và tìm kiếm; không sửa giá thật, không lưu
  thay đổi trong buổi giới thiệu. Khung điện thoại mở cả hai màn,
  cuộn bảng; đơn giá và trạng thái giường đọc được, không tràn
  ngang.
- **Dữ liệu ZZFAKE/thật:** chặng này không có dòng ZZFAKE theo lần
  rà dot-3036 (hạng mục phí không dòng ZZFAKE, giường bệnh không dòng ZZFAKE
  và ít dòng vì là dữ liệu mẫu); nếu kiểm tra trước buổi giới thiệu thấy
  dòng phí giả họ `ZZFAKE137` bất ngờ xuất hiện thì phải nói rõ là
  dữ liệu mẫu giả kiểm thử. Không trình bày bất kỳ con số nào như
  doanh thu hay bảng giá thật.
- **Đường lui khi lỗi:** màn phí hoặc giường bệnh lỗi: tải lại
  đúng một lần; vẫn lỗi thì dùng ảnh dự phòng `13-hang-muc-phi`
  hoặc `14-giuong-benh`, nói rõ đó là ảnh chụp trước. Người xem
  hỏi giá thật của bệnh viện: trả lời đây là dữ liệu mẫu, bảng giá
  thật nạp và kiểm chứng trong giai đoạn triển khai.

### Chặng 5 — Thông báo và hội chẩn (7:30–9:00)

- **Trang:** `/thong-bao`, `/he-thong/tu-van`. Ảnh dự phòng:
  `15-thong-bao`, `16-hoi-chan`.
- **Lời thoại:** “Kênh phối hợp nội bộ nằm ngay trong cổng quản
  trị: thông báo hệ thống và hội chẩn chuyên môn với trạng thái rõ
  ràng. Tối nay chỉ đọc danh sách và mở xem, không gửi thông báo
  thật tới người dùng thật, không lưu hội chẩn giả thành hồ sơ
  thật.”
- **Thao tác:** chỉ đọc danh sách và trạng thái thông báo; mở hội
  chẩn xem phòng và chuyên gia, chỉ mở xem. Khung điện thoại mở cả
  hai màn từ điều hướng thu gọn, không tràn ngang.
- **Dữ liệu ZZFAKE/thật:** màn thông báo không có dòng ZZFAKE và
  không gửi thông báo giả trong buổi giới thiệu; thông báo trên màn
  là dữ liệu mẫu của môi trường trình diễn. Ở màn hội chẩn phải nói
  rõ: chuyên gia hội chẩn giả `ZZFAKE169A/B` ở khoa `KS01` và dòng
  tư vấn giả `ZZFAKE139` cố ý không gắn nhân viên thật.
- **Đường lui khi lỗi:** màn thông báo hoặc hội chẩn lỗi: tải lại
  đúng một lần; vẫn lỗi thì chuyển ảnh dự phòng `15-thong-bao`
  hoặc `16-hoi-chan` và nói rõ sự cố. Tuyệt đối không bấm gửi thử
  để kiểm tra khi màn hình bất thường; ghi lỗi xử lý sau buổi giới
  thiệu.

### Chặng 6 — Kết, khung điện thoại và bước tiếp theo (9:00–10:00)

- **Trang:** quay về `/`, thu hẹp khung hình điện thoại 390×844.
  Ảnh dự phòng: `02-tong-quan` bản điện thoại.
- **Lời thoại:** “Tóm lại ba ý chính: một nền quản trị dùng chung,
  danh mục chuẩn hóa một nơi, kiểm soát quyền và phối hợp nội bộ
  rõ ràng. Giới hạn nói thẳng: đây là portal đầu tiên, các portal
  nghiệp vụ còn lại chuyển đổi sau khi portal này được chấp nhận;
  dùng thật cần dữ liệu bệnh viện thật, đào tạo và nghiệm thu với
  nhân viên thật. Sổ pilot hiện đạt 96 vòng PASS, 1 vòng PASS*
  còn tồn đọng phía nhà cung cấp và 3 vòng FAIL là vòng 61, vòng
  91, vòng 100 — chưa đạt 100/100 và chúng tôi không che con số
  này. Mời anh chị đặt câu hỏi.”
- **Thao tác:** nhắc lại ba ý chính trên khung máy tính, chuyển
  khung điện thoại cho thấy điều hướng thu gọn, nội dung chính lên
  trước, không tràn ngang; mời người xem tự chạm thử một mục menu
  nếu điều kiện cho phép.
- **Dữ liệu ZZFAKE/thật:** chặng này không có dòng ZZFAKE mới; nhắc
  lại toàn bộ dòng ZZFAKE đã thấy là dữ liệu mẫu giả có đánh dấu, có kế hoạch dọn sạch đếm về không
  trước go-live, dữ liệu thật chỉ nhập khi triển khai tại bệnh
  viện.
- **Đường lui khi lỗi:** phiên hết hạn ở chặng kết: tải lại đúng
  một lần để xác nhận, không đăng nhập lại vội; kết bằng ảnh dự
  phòng `02-tong-quan` bản điện thoại, nói rõ phiên đã hết hạn và
  hẹn trình diễn trực tiếp lại sau khi điều tra. Câu hỏi ngoài
  phạm vi portal này: ghi nhận, nêu rõ thuộc portal nghiệp vụ nào
  trong lộ trình, không hứa tính năng chưa có.

## Phương án dự phòng chung khi sự cố

- **Một màn lỗi hoặc trắng:** tải lại đúng một lần; vẫn lỗi thì nói
  rõ lỗi, mở ảnh dự phòng đúng slug của màn đó, nói rõ đó là ảnh
  chụp trước, đi tiếp chặng kế và ghi lỗi vào danh sách xử lý sau
  buổi giới thiệu. Không bấm thử lặp lại, không giải thích bịa
  nguyên nhân khi chưa điều tra.
- **Thiếu bộ nhớ hoặc máy chậm:** trước buổi giới thiệu đóng mọi
  portal và dịch vụ không cần thiết, giữ đúng portal đầu tiên cùng
  tám cổng lõi; trong buổi giới thiệu không mở thêm portal khác,
  không chạy dựng lại bản mới, không khởi động lại dịch vụ giữa
  chừng. Máy treo hẳn: chuyển toàn bộ sang bộ ảnh dự phòng ba mươi
  hai ảnh theo đúng thứ tự chặng, nói rõ sự cố hạ tầng và hẹn chạy
  trực tiếp lại.
- **Phiên hết hạn hoặc bị đá về đăng nhập:** phiên trượt ba mươi
  phút nên đăng nhập sát giờ và thao tác liên tục. Bị đá về đăng
  nhập giữa buổi: dừng thao tác, đăng nhập lại đúng một lần; sai
  một lần là dừng hẳn phần chạy trực tiếp, chuyển sang ảnh dự
  phòng, tuyệt đối không thử lại liên tục vì tài khoản sẽ bị khóa.
- **Mạng hoặc máy chủ trục trặc toàn phần:** trình chiếu bộ ảnh dự
  phòng theo mốc phút, giữ nguyên lời thoại và phần nói rõ ZZFAKE,
  kết bằng phần hỏi đáp; không giả vờ ảnh chụp là hệ thống đang
  chạy trực tiếp.

## Danh sách kiểm tra GO/NO-GO trước buổi giới thiệu

Chỉ tuyên bố GO khi mọi mục dưới đây đạt; thiếu một mục chặn là
NO-GO phần chạy trực tiếp, chuyển sang trình chiếu ảnh dự phòng và
nói rõ lý do.

- [ ] Tám cổng lõi còn sống và kiểm tra trực tiếp trước giờ giới
  thiệu: cơ sở dữ liệu `1433`, bộ nhớ đệm `6379`, máy chủ tệp tĩnh
  `41142`, API nền `7001`, đăng nhập tập trung `5208`, hai dịch vụ
  lõi `8015` và `8016`, API của portal đầu tiên `5333`; kèm cổng
  portal trình diễn `3533` mở được trang đăng nhập.
- [ ] Các portal và dịch vụ ngoài phạm vi giữ tắt để dành bộ nhớ
  cho đúng portal đầu tiên; bộ nhớ trống và dung lượng đĩa còn đủ,
  không chạy dựng bản mới sát giờ giới thiệu.
- [ ] Đăng nhập kiểm tra đúng một lần sát giờ giới thiệu tại
  `http://127.0.0.1:3533` vào được trang tổng quan; sai một lần là
  dừng và điều tra, không thử lại. Tài khoản trình diễn chưa bị
  khóa, phiên trượt ba mươi phút còn đủ cho mười phút trình diễn.
- [ ] Mười sáu màn trong kịch bản mở được, không màn trắng, không
  tràn ngang ở máy tính 1440×900 và điện thoại 390×844; chữ hiển
  thị tiếng Việt có dấu đầy đủ, trừ hai tồn đọng đã biết và đã có
  câu nói thẳng: tên tổ chức demo ở màn tổ chức còn sáu ký tự Trung
  Quốc và tên một số dòng giả không có dấu do cột mã hóa cũ. Ngoài
  hai điểm đã biết này, không còn chữ Trung Quốc hiển thị; không
  tuyên bố đã hết ký tự Trung Quốc hay tên dòng giả đạt chuẩn có
  dấu.
- [ ] Bộ ảnh dự phòng đủ ba mươi hai ảnh, mười sáu slug nhân hai
  kích thước, mở thử từng slug, ảnh nào là trang đăng nhập đội lốt
  màn chức năng thì chụp lại hoặc ghi rõ chưa đạt.
- [ ] Sổ pilot trung thực đã đọc lại: 96 vòng PASS, 1 vòng PASS*
  còn tồn đọng phía nhà cung cấp, 3 vòng FAIL là vòng 61, vòng 91
  và vòng 100; bảng rà soát 461/461 mục. Không tuyên bố đạt
  100/100 pilot, không nâng vòng FAIL thành đạt khi chưa kiểm tra
  lại trực tiếp.
- [ ] Danh sách dòng ZZFAKE sẽ xuất hiện đã liệt kê theo từng
  chặng, lời thoại nói rõ dữ liệu mẫu đã tập dượt; không bệnh nhân
  giả, không số liệu tài chính giả, không tên bệnh viện thật bịa
  ra.
- [ ] Người giới thiệu tập dượt trọn mười phút ít nhất một lần
  gồm cả đường lui khi một màn lỗi, khi thiếu bộ nhớ và khi phiên
  hết hạn; phóng to trình duyệt sẵn, tắt thông báo cá nhân, đóng
  thẻ không liên quan trước khi chia sẻ màn hình.

## Hỏi đáp giới thiệu sản phẩm

- **“Dữ liệu này là thật hay giả?”** — Dữ liệu nền là dữ liệu của
  môi trường trình diễn; dòng nào ghi ZZFAKE là dữ liệu mẫu giả có
  đánh dấu, dữ liệu bệnh viện thật chỉ nhập khi triển khai thật và
  toàn bộ ZZFAKE dọn sạch đếm về không trước go-live.
- **“Đã dùng thật cho bệnh viện được chưa?”** — Portal đầu tiên đã
  xem và giới thiệu được, bảng rà soát đạt 461/461 mục; dùng
  thật còn cần dữ liệu bệnh viện thật, đào tạo, nghiệm thu với
  nhân viên thật và xử lý các tồn đọng liệt kê ở mục cuối.
- **“Pilot đạt bao nhiêu?”** — Trung thực: 96 vòng PASS, 1 vòng
  PASS* còn tồn đọng phía nhà cung cấp, 3 vòng FAIL là vòng 61,
  vòng 91 và vòng 100, chưa đạt 100/100. Vòng FAIL chỉ tính đạt
  khi sửa gốc và kiểm tra lại trực tiếp đạt.
- **“Ba vòng FAIL hỏng ở đâu?”** — Vòng 61 và vòng 100 vướng dịch
  vụ thu phí đang tắt theo lệnh tập trung một portal nên đường gọi
  nội trú trả lỗi; vòng 91 vướng bảng dữ liệu của nhà cung cấp
  chưa có trong môi trường trình diễn. Cả ba đều ghi rõ trong sổ,
  không che giấu và không hứa ngày đạt khi chưa kiểm tra lại.
- **“Các portal còn lại đâu?”** — Theo thứ tự đã chốt, hoàn thiện
  từng portal một; portal đầu tiên được chấp nhận rồi mới chuyển
  portal tiếp theo. Tối nay chỉ giới thiệu portal đầu tiên, không
  hứa tính năng của portal chưa chuyển đổi.
- **“Bảo mật và phân quyền ra sao?”** — Đăng nhập tập trung, menu
  và chức năng theo đúng vai trò được cấp, tài khoản thiếu quyền
  chỉ thấy phần được cấp và ghi ngoài quyền bị chặn phía máy chủ;
  minh họa trực tiếp ở chặng hai, phần kiểm thử quyền dùng tài
  khoản ZZFAKE đang khóa.
- **“Điện thoại dùng được không?”** — Khung điện thoại 390×844 đã
  kiểm tra điều hướng thu gọn, nút chạm đủ lớn, không tràn ngang;
  mời xem trực tiếp ở chặng một và chặng sáu. Kiểm tra trình đọc
  màn hình thật chưa làm được trong máy ảo hiện tại nên chưa tuyên
  bố đạt đầy đủ khả năng tiếp cận.
- **“Sao còn chữ Trung Quốc trên màn tổ chức?”** — Đó là tên tổ
  chức của dữ liệu mẫu trong môi trường trình diễn, còn sáu ký tự
  Trung Quốc và chờ tên bệnh viện thật khi triển khai; chúng tôi
  không bịa tên thay thế và không tuyên bố toàn bộ chữ hiển thị đã
  hết ký tự Trung Quốc.
- **“Triển khai thật cần gì?”** — Dữ liệu tổ chức, khoa/phòng, nhân
  viên, danh mục và bảng giá thật của bệnh viện; đào tạo nhân viên
  thật; nghiệm thu vận hành; dọn sạch ZZFAKE đếm về không; và lộ
  trình chuyển đổi các portal nghiệp vụ còn lại sau khi portal đầu
  tiên được chấp nhận.

## Tồn đọng residual phải nói thẳng

- Residual pilot: vòng 61 FAIL vì dịch vụ thu phí đang tắt theo
  lệnh tập trung một portal; vòng 91 FAIL vì bảng và khung nhìn dữ
  liệu của nhà cung cấp chưa có; vòng 100 FAIL vì đường gọi nội
  trú phụ thuộc dịch vụ thu phí đang tắt; một vòng PASS* còn tồn
  đọng bảng dữ liệu nhà cung cấp vắng. Chưa kiểm tra lại trực tiếp
  đạt thì vẫn ghi FAIL, không nâng khống.
- Residual dữ liệu: toàn bộ dòng ZZFAKE là dữ liệu mẫu giả có đánh
  dấu, phải dọn sạch đếm về không trước go-live; dữ liệu bệnh viện
  thật, tên bệnh viện thật và bảng giá thật chưa nạp.
- Residual hiển thị: tên tổ chức demo ở màn tổ chức còn sáu ký tự
  Trung Quốc chờ tên bệnh viện thật; tên một số dòng giả không có
  dấu do cột mã hóa cũ. Không tuyên bố toàn bộ chữ hiển thị đã hết
  ký tự Trung Quốc, không tuyên bố tên dòng giả đạt chuẩn hiển thị
  tiếng Việt có dấu.
- Residual vận hành: chưa nghiệm thu với nhân viên bệnh viện thật,
  chưa đào tạo vận hành thật, đồng bộ bảo hiểm y tế ra ngoài đang
  chặn có chủ đích chờ phê duyệt riêng, kiểm tra trình đọc màn
  hình thật chưa làm được trong máy ảo hiện tại.
- Residual phạm vi: mới hoàn thiện portal đầu tiên để giới thiệu;
  các portal nghiệp vụ còn lại chỉ chuyển đổi sau khi portal này
  được chấp nhận, không hứa tính năng ngoài phạm vi tối nay.
