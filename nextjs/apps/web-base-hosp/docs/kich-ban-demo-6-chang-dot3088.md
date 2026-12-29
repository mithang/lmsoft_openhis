# Kịch bản giới thiệu sáu chặng trong mười phút — cổng quản trị nền tảng bệnh viện (dot-3088)

Kịch bản này chỉ dành cho portal đầu tiên `web-base-hosp`, trình diễn
trên máy tính 1440×900 và kiểm tra khung điện thoại 390×844. Sáu chặng
giữ nguyên mười sáu tuyến và mười sáu slug ảnh đã khóa ở dot-3080,
bổ sung điểm nhấn bán hàng và đường lui khi lỗi riêng cho từng chặng.

## Nguyên tắc nói và an toàn dữ liệu

- Nói đúng những gì màn hình đang cho thấy; màn nào còn giới hạn thì
  nói thẳng giới hạn ngay tại màn đó, không che lỗi thật bằng dữ liệu
  mẫu, không hứa tính năng ngoài phạm vi portal đầu tiên.
- Mọi dòng dữ liệu giả mang dấu **ZZFAKE** nhìn thấy được; người giới
  thiệu nói rõ ngay khi dòng đó xuất hiện: đây là dữ liệu giả để trình
  diễn và kiểm thử, dữ liệu thật của bệnh viện chỉ nhập khi triển khai
  thật, toàn bộ ZZFAKE dọn sạch đếm về không trước go-live. Không bệnh
  nhân giả, không số liệu tài chính giả, không tên bệnh viện thật bịa
  ra.
- Không bấm lưu trên biểu mẫu dữ liệu thật, không gửi thông báo thật,
  không đặt lại mật khẩu của người khác. Minh họa sửa dữ liệu chỉ trên
  dòng ZZFAKE và hoàn lại ngay trong buổi giới thiệu.
- Đăng nhập đúng một lần sát giờ giới thiệu tại `http://127.0.0.1:3533`
  (đúng địa chỉ số vì cookie gắn theo máy chủ); sai một lần là dừng và
  điều tra, tuyệt đối không thử lại liên tục vì tài khoản trình diễn
  sẽ bị khóa. Phiên trượt ba mươi phút nên thao tác liên tục trong
  buổi giới thiệu mười phút.

## Sáu chặng

### Chặng 1 — Đăng nhập và trang chủ (0:00–1:30)

- **Trang:** `/login` rồi `/`, ghé `/gioi-thieu` nêu phạm vi. Ảnh dự
  phòng: `01-dang-nhap`, `02-tong-quan`, `03-gioi-thieu` (mỗi slug hai
  bản máy tính và điện thoại).
- **Thao tác máy tính (1440×900):** đăng nhập một lần, chỉ vào lời
  chào có dấu, thẻ trạng thái kết nối dữ liệu, điều hướng bên trái
  theo quyền và nhóm menu “NHÀ THUỐC - THUỐC - BẢO TRÌ” có dấu đầy đủ.
  Lời thoại: “Đây là cổng quản trị nền tảng của bệnh viện — nơi quản
  trị tổ chức, con người, quyền truy cập và danh mục dùng chung cho
  toàn hệ thống.”
- **Thao tác điện thoại (390×844):** thu hẹp khung hình, mở điều hướng
  thu gọn, chạm một mục menu rồi quay về trang chủ; nút chạm tối thiểu
  khoảng bốn mươi bốn điểm ảnh, không tràn ngang, biểu tượng và
  favicon hiện đúng.
- **Dữ liệu ZZFAKE/thật:** ZZFAKE chưa xuất hiện ở chặng này; nói trước
  quy ước ZZFAKE để người xem nhận diện ở các chặng sau. Trạng thái
  kết nối trên trang chủ là trạng thái thật của môi trường trình diễn,
  nói đúng như màn hình cho thấy.
- **Điểm nhấn bán hàng:** một cổng quản trị thật sau đăng nhập tập
  trung, menu theo đúng quyền được cấp, toàn bộ tiếng Việt có dấu —
  không phải trang mẫu tĩnh.
- **Đường lui khi lỗi:** đăng nhập sai một lần là dừng, không thử lại;
  chuyển sang ảnh dự phòng `01-dang-nhap` và `02-tong-quan`, nói rõ đó
  là ảnh chụp trước, trình diễn tiếp bằng bộ ảnh và hẹn chạy trực tiếp
  lại sau khi điều tra. Trang chủ trắng hoặc lỗi: tải lại đúng một
  lần, vẫn lỗi thì dùng ảnh `02-tong-quan` hai kích thước.

### Chặng 2 — Tổ chức, con người và phân quyền (1:30–3:30)

- **Trang:** `/to-chuc`, `/to-chuc/khoa-phong`, `/to-chuc/nhan-vien`,
  `/to-chuc/nguoi-dung`, `/to-chuc/vai-tro`, `/to-chuc/phan-quyen`,
  `/to-chuc/menu`. Ảnh dự phòng: `04-to-chuc`, `05-khoa-phong`,
  `06-nhan-vien`, `07-nguoi-dung`, `08-vai-tro`, `09-phan-quyen`,
  `10-menu`.
- **Thao tác máy tính (1440×900):** đi từ cơ sở y tế xuống khoa/phòng,
  nhân viên gắn khoa/phòng, rồi vai trò quyết định ai được thấy và làm
  gì. Tìm kiếm một khoa/phòng theo tên có dấu và không dấu; chỉ đọc
  phân quyền và menu, không lưu thay đổi trên dữ liệu thật.
- **Thao tác điện thoại (390×844):** mở màn khoa/phòng, gõ tìm kiếm,
  cuộn bảng dữ liệu; ô tìm kiếm và nút chính không bị che, tiêu đề
  trang khớp nội dung, không tràn ngang.
- **Dữ liệu ZZFAKE/thật:** phải nói rõ ngay khi thấy: tổ chức
  `ZZFAKE137` và `ZZFAKE_TOP`; một khoa/phòng mã `ZZFAKE`; năm nhân
  viên ZZFAKE gồm chuyên gia hội chẩn `ZZFAKE169A/B`; tài khoản
  `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` đang khóa chỉ để kiểm thử quyền và
  menu; vai trò `ZZFAKE_MENU_A/B` và `ZZFAKE3036_DEMO` nếu đã seed.
  Phần còn lại là dữ liệu mẫu của môi trường trình diễn, không trình
  bày như dữ liệu thật của bệnh viện.
- **Điểm nhấn bán hàng:** nền tổ chức dùng chung một nơi — cơ sở,
  khoa/phòng, nhân viên, tài khoản, vai trò, menu khớp nhau; kiểm soát
  truy cập minh bạch, tài khoản thiếu quyền chỉ thấy phần được cấp và
  ghi ngoài quyền bị chặn phía máy chủ.
- **Đường lui khi lỗi:** một màn trong bảy màn lỗi hoặc trắng: tải lại
  đúng một lần; vẫn lỗi thì nói rõ lỗi, mở ảnh dự phòng của đúng màn
  đó (theo slug ở trên) và đi tiếp sang màn kế, ghi lỗi vào danh sách
  xử lý sau buổi giới thiệu. Tìm kiếm không ra kết quả: xóa từ khóa,
  cho thấy danh sách đầy đủ rồi mới kết luận, không giải thích bịa.

### Chặng 3 — Dữ liệu cơ bản dùng chung (3:30–5:30)

- **Trang:** `/du-lieu-co-ban/thuoc`, `/du-lieu-co-ban/chan-doan`. Ảnh
  dự phòng: `11-thuoc`, `12-chan-doan`.
- **Thao tác máy tính (1440×900):** tra cứu thuốc và chẩn đoán bằng
  tiếng Việt có dấu và không dấu, cho thấy danh mục chuẩn hóa một nơi
  cho toàn viện. Nói thẳng đồng bộ bảo hiểm y tế ra ngoài đang chặn có
  chủ đích vì an toàn, không trình diễn gọi dịch vụ ngoài.
- **Thao tác điện thoại (390×844):** gõ một từ khóa tra cứu ở mỗi màn,
  xem kết quả; ô tra cứu dùng được, kết quả không tràn ngang, trạng
  thái không tìm thấy có lời giải thích tiếng Việt dễ hiểu.
- **Dữ liệu ZZFAKE/thật:** danh mục thuốc và chẩn đoán là dữ liệu mẫu
  của môi trường trình diễn; dòng nào mang dấu ZZFAKE thì nói rõ là
  dòng giả, không trình bày như danh mục thật của bệnh viện.
- **Điểm nhấn bán hàng:** danh mục lâm sàng chuẩn hóa tập trung, tra
  cứu nhanh bằng tiếng Việt có dấu lẫn không dấu, các phân hệ nghiệp
  vụ dùng chung một nguồn thay vì mỗi nơi nhập một kiểu.
- **Đường lui khi lỗi:** tra cứu lỗi hoặc màn trắng: tải lại đúng một
  lần; vẫn lỗi thì chuyển ảnh dự phòng `11-thuoc` hoặc `12-chan-doan`
  tương ứng, nói rõ sự cố và tiếp tục chặng bốn. Câu hỏi về đồng bộ
  bảo hiểm y tế: trả lời đúng giới hạn đã nêu, ghi nhận nhu cầu, không
  hứa thời điểm mở khi chưa có phê duyệt riêng.

### Chặng 4 — Thanh toán: hạng mục phí và giường bệnh (5:30–7:30)

- **Trang:** `/thanh-toan/hang-muc-phi`, `/thanh-toan/giuong-benh`.
  Ảnh dự phòng: `13-hang-muc-phi`, `14-giuong-benh`.
- **Thao tác máy tính (1440×900):** cho thấy hạng mục phí kèm đơn giá
  và giường bệnh theo khu, phòng — quản trị nền nối thẳng vận hành thu
  phí và nội trú. Chỉ đọc và tìm kiếm; không sửa giá thật, không lưu
  thay đổi trong buổi giới thiệu.
- **Thao tác điện thoại (390×844):** mở cả hai màn, cuộn bảng; đơn giá
  và trạng thái giường đọc được, bảng không che nút chính, không tràn
  ngang.
- **Dữ liệu ZZFAKE/thật:** dòng phí giả họ `ZZFAKE137` nếu xuất hiện
  phải nói rõ là dữ liệu giả kiểm thử; số liệu trên màn là dữ liệu
  mẫu, không phải bảng giá thật của bệnh viện. Không trình bày bất kỳ
  con số nào như doanh thu hay bảng giá thật.
- **Điểm nhấn bán hàng:** cấu trúc phí và giường bệnh rõ ràng ngay từ
  nền quản trị, sẵn sàng cho các phân hệ thu phí và nội trú dùng lại
  khi triển khai thật, giảm nhập liệu lặp giữa các phân hệ.
- **Đường lui khi lỗi:** màn phí hoặc giường bệnh lỗi: tải lại đúng một
  lần; vẫn lỗi thì dùng ảnh dự phòng `13-hang-muc-phi` hoặc
  `14-giuong-benh`, nói rõ đó là ảnh chụp trước. Người xem hỏi giá
  thật của bệnh viện: trả lời đây là dữ liệu mẫu, bảng giá thật nạp và
  kiểm chứng trong giai đoạn triển khai.

### Chặng 5 — Thông báo và hội chẩn (7:30–9:00)

- **Trang:** `/thong-bao`, `/he-thong/tu-van`. Ảnh dự phòng:
  `15-thong-bao`, `16-hoi-chan`.
- **Thao tác máy tính (1440×900):** chỉ đọc danh sách và trạng thái
  thông báo, không gửi thông báo thật tới người dùng thật. Mở hội chẩn
  xem phòng và chuyên gia, chỉ mở xem, không lưu hội chẩn giả thành hồ
  sơ thật.
- **Thao tác điện thoại (390×844):** mở cả hai màn từ điều hướng thu
  gọn; danh sách thông báo và trạng thái rõ ràng, không tràn ngang.
- **Dữ liệu ZZFAKE/thật:** phải nói rõ: chuyên gia hội chẩn giả
  `ZZFAKE169A/B` ở khoa KS01 và dòng tư vấn giả `ZZFAKE139` cố ý không
  gắn nhân viên thật. Thông báo trên màn là dữ liệu mẫu của môi trường
  trình diễn.
- **Điểm nhấn bán hàng:** kênh phối hợp nội bộ tập trung — thông báo hệ
  thống và hội chẩn chuyên môn nằm ngay trong cổng quản trị, trạng
  thái rõ, không phụ thuộc thao tác thủ công rời rạc.
- **Đường lui khi lỗi:** màn thông báo hoặc hội chẩn lỗi: tải lại đúng
  một lần; vẫn lỗi thì chuyển ảnh dự phòng `15-thong-bao` hoặc
  `16-hoi-chan` và nói rõ sự cố. Tuyệt đối không bấm gửi thử để “kiểm
  tra” khi màn hình bất thường; ghi lỗi xử lý sau buổi giới thiệu.

### Chặng 6 — Kết, khung điện thoại và bước tiếp theo (9:00–10:00)

- **Trang:** quay về `/`, thu hẹp khung hình điện thoại 390×844. Ảnh dự
  phòng: `02-tong-quan` bản điện thoại.
- **Thao tác máy tính (1440×900):** nhắc lại ba ý chính — một nền quản
  trị dùng chung, danh mục chuẩn hóa, kiểm soát và phối hợp — rồi nói
  thẳng giới hạn: đây là portal đầu tiên, các portal nghiệp vụ còn lại
  chuyển đổi sau khi portal này được chấp nhận; dùng thật cần dữ liệu
  bệnh viện thật, đào tạo và nghiệm thu với nhân viên thật.
- **Thao tác điện thoại (390×844):** khung điện thoại cho thấy điều
  hướng thu gọn, nội dung chính lên trước, không tràn ngang; mời người
  xem tự chạm thử một mục menu nếu điều kiện cho phép.
- **Dữ liệu ZZFAKE/thật:** nhắc lại toàn bộ dòng ZZFAKE đã thấy là dữ
  liệu giả có đánh dấu, có kế hoạch dọn sạch đếm về không trước
  go-live, dữ liệu thật chỉ nhập khi triển khai tại bệnh viện.
- **Điểm nhấn bán hàng:** hoàn thiện từng portal một, portal này được
  chấp nhận rồi mới chuyển portal tiếp theo — lộ trình rõ, rủi ro
  thấp, bệnh viện nghiệm thu được từng họ chức năng trước khi mở rộng.
- **Đường lui khi lỗi:** phiên hết hạn ở chặng kết: tải lại đúng một
  lần để xác nhận, không đăng nhập lại vội; kết bằng ảnh dự phòng
  `02-tong-quan`
  bản điện thoại, nói rõ phiên đã hết hạn và hẹn trình diễn trực tiếp
  lại sau khi điều tra. Câu hỏi ngoài phạm vi portal này: ghi nhận,
  nêu rõ thuộc portal nghiệp vụ nào trong lộ trình, không hứa tính
  năng chưa có.
