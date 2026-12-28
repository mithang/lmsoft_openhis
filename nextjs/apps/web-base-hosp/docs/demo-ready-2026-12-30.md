# Demo-ready 2026-12-30 — Portal đầu tiên Base HOSP (dot-3031)

Mục tiêu: ngày 2026-12-30 có **một portal đầu tiên xem được và giới thiệu
được sản phẩm** — Base HOSP (quản trị bệnh viện) trên Next.js. Không chuyển
sang portal tiếp theo trong đợt demo này; mọi thời gian còn lại dồn cho việc
làm portal này trình diễn trơn tru, trung thực và có bằng chứng.

Base V2.2 `3345d69db`, nhánh `dot-3031-basehosp-demo-ready`. Tài liệu này là
checklist vận hành buổi demo, không phải bằng chứng đã đạt: từng mục chỉ
được đánh dấu xong khi có bằng chứng thật (ảnh chụp sau đăng nhập, kết quả
kiểm tra trực tiếp, hoặc báo cáo của người kiểm tra web).

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** chốt đúng một flow giới thiệu theo luồng
   quản trị thật của portal: đăng nhập → tổng quan → tổ chức → khoa/phòng →
   nhân viên → vai trò/phân quyền → danh mục dùng chung → thanh toán →
   thông báo/hội chẩn. Nghiên cứu cách các hệ quản trị bệnh viện trình diễn:
   mở đầu bằng giá trị vận hành, đi theo dữ liệu thật, kết bằng giới hạn và
   bước tiếp theo — không mở đầu bằng danh sách công nghệ.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt kịch bản mười
   phút và danh sách mười sáu màn hình chụp ở dưới; nguyên tắc đã chốt:
   không nút giả, không số liệu bịa, dữ liệu giả phải ghi rõ ZZFAKE, không
   hứa tính năng ngoài phạm vi Base HOSP.
3. **Development (phát triển):** chỉ bổ sung tài liệu này, khung script chụp
   ảnh demo an toàn `scripts/demo-screenshots.mjs` và khóa test; không sửa
   logic nghiệp vụ trong đợt demo-ready.
4. **Testing (kiểm thử):** khóa test `dot3031` kiểm tra tài liệu đủ mục,
   script mặc định chạy khô (không mạng, không đăng nhập), đăng nhập tối đa
   một lần và không thử lại; pilot gstack chạy trên đúng flow demo.
5. **Review (rà soát lại):** người kiểm tra web mở trực tiếp portal thật,
   đối chiếu từng màn trong kịch bản, chụp ảnh máy tính và điện thoại sau
   đăng nhập, ghi rõ mục nào chưa đạt.
6. **Publishing (phát hành):** commit cục bộ chờ parent kiểm tra, hợp nhất
   và đẩy; người làm slice không tự hợp nhất, không tự đẩy.

## Checklist sẵn sàng demo

### Hạ tầng và phiên đăng nhập

- [ ] Dịch vụ lõi còn sống trước buổi demo: cơ sở dữ liệu, bộ nhớ đệm, API
  nền, đăng nhập tập trung, API của Base HOSP và portal Next.js ở
  `http://127.0.0.1:3533` (dùng đúng địa chỉ số, không dùng tên máy cục bộ
  khác vì cookie gắn theo máy chủ).
- [ ] Mở trang đăng nhập, đăng nhập **một lần** bằng tài khoản demo, vào
  được trang tổng quan; sai một lần là dừng và điều tra, tuyệt đối không thử
  lại liên tục vì tài khoản demo sẽ bị khóa.
- [ ] Phiên không hết hạn giữa buổi: phiên trượt ba mươi phút, vì vậy đăng
  nhập sát giờ demo và thao tác liên tục; chuẩn bị sẵn phương án đăng nhập
  lại một lần nếu phiên hết.
- [ ] Kiểm tra bộ nhớ và dung lượng đĩa còn đủ; đóng các portal, dịch vụ
  không cần thiết để dành tài nguyên cho đúng portal demo.
- [ ] Có sẵn bộ ảnh chụp dự phòng của mười sáu màn hình để trình chiếu khi
  mạng hoặc máy chủ trục trặc; nói rõ đó là ảnh chụp trước, không giả vờ là
  hệ thống đang chạy trực tiếp.

### Giao diện và trải nghiệm (chuẩn senior)

- [ ] Mười sáu màn trong kịch bản mở được, không màn nào trắng, vỡ bố cục,
  tràn ngang hoặc che mất nút chính ở cả máy tính (1440×900) và điện thoại
  (390×844).
- [ ] Mọi nút bấm và ô chọn đủ lớn để chạm (tối thiểu khoảng bốn mươi bốn
  điểm ảnh), tiêu đề trang khớp nội dung, điều hướng bên trái cho thấy đang
  ở mục nào.
- [ ] Trạng thái tải, rỗng và lỗi đều có lời giải thích tiếng Việt dễ hiểu;
  lỗi thật phải hiện là lỗi thật, không che bằng dữ liệu mẫu.
- [ ] Không trình diễn nút chưa nối thật; màn nào còn giới hạn thì nói rõ
  giới hạn ngay trên màn đó và chuyển sang màn tiếp theo trong kịch bản.
- [ ] Phóng to trình duyệt sẵn ở mức đọc được từ xa; tắt thông báo cá nhân,
  đóng các thẻ không liên quan trước khi chia sẻ màn hình.

### Tiếng Việt có dấu

- [ ] Toàn bộ chữ hiển thị trong flow demo có dấu đầy đủ: tiêu đề, nhãn,
  nút, thông báo, lỗi và trạng thái rỗng.
- [ ] Không còn chữ Trung Quốc hiển thị trong mười sáu màn demo; thuật ngữ
  bệnh viện dùng đúng tiếng Việt (khoa/phòng, nhân viên, vai trò, phân
  quyền, danh mục, hạng mục phí, giường bệnh, hội chẩn).
- [ ] Tên mã, mã định danh và địa chỉ trang giữ nguyên dạng kỹ thuật; phần
  giải thích cho người xem luôn có dấu.

### Pilot gstack trên flow demo

- [ ] Chạy pilot gstack theo vòng kiểm tra → sửa → kiểm tra lại trên đúng
  mười sáu màn và đúng thứ tự kịch bản mười phút, cả máy tính và điện thoại.
- [ ] Mỗi lỗi giao diện tìm thấy ghi lại màn hình, mức độ và ảnh bằng chứng;
  lỗi chặn flow demo phải sửa và kiểm tra lại trước giờ demo, lỗi nhỏ ghi
  vào danh sách tồn đọng có chủ sở hữu rõ ràng.
- [ ] Pilot chỉ chạm giao diện và trải nghiệm trình diễn; không sửa logic
  nghiệp vụ, quyền, dữ liệu hoặc đường gọi API trong lúc pilot.
- [ ] Kết quả pilot ghi số màn đạt trên tổng số màn, không ghi chung chung
  là đã kiểm tra xong.

### Dữ liệu demo ZZFAKE rõ ràng

- [ ] Mọi dữ liệu giả dùng trong demo mang dấu **ZZFAKE** nhìn thấy được và
  người giới thiệu nói rõ: đây là dữ liệu giả để trình diễn, dữ liệu thật
  chỉ nhập khi lên môi trường thật.
- [ ] Không tạo bệnh nhân giả, số liệu tài chính giả hoặc tên bệnh viện thật
  bịa ra; màn nào ít dữ liệu thì giải thích đó là dữ liệu mẫu của môi
  trường demo.
- [ ] Trước buổi demo, đếm và liệt kê các dòng ZZFAKE sẽ xuất hiện trong
  flow; sau demo giữ nguyên để kiểm tra lại, và bắt buộc dọn sạch, đếm về
  không trước khi go-live thật.
- [ ] Không bấm lưu trên biểu mẫu dữ liệu thật trong buổi demo; nếu cần
  minh họa sửa dữ liệu, chỉ sửa trên dòng ZZFAKE và hoàn lại ngay.

## Kịch bản giới thiệu mười phút theo flow thật

| Phút | Màn hình | Người giới thiệu nói và làm | Kỳ vọng người xem thấy |
|---|---|---|---|
| 0:00–1:00 | `/login` rồi `/` | Đăng nhập một lần, giới thiệu đây là cổng quản trị nền tảng dùng chung của bệnh viện, không phải một trang mẫu tĩnh. | Vào được trang tổng quan thật, có điều hướng theo luồng quản trị. |
| 1:00–2:00 | `/gioi-thieu` | Nêu phạm vi: tổ chức, danh mục dùng chung, thanh toán, phục hồi, sản phẩm, cấu hình và hội chẩn. | Người xem nắm được portal đầu tiên quản trị những gì. |
| 2:00–3:30 | `/to-chuc`, `/to-chuc/khoa-phong` | Đi từ cơ sở y tế xuống khoa/phòng — nền để mọi portal khác dùng chung một cấu trúc tổ chức. | Danh sách tổ chức và khoa/phòng thật, tìm kiếm và phân trang hoạt động. |
| 3:30–5:00 | `/to-chuc/nhan-vien`, `/to-chuc/nguoi-dung` | Nhân viên và tài khoản người dùng gắn với khoa/phòng; chỉ rõ dòng ZZFAKE nếu xuất hiện. | Quan hệ nhân viên — khoa/phòng — tài khoản rõ ràng. |
| 5:00–6:30 | `/to-chuc/vai-tro`, `/to-chuc/phan-quyen`, `/to-chuc/menu` | Vai trò quyết định quyền và menu; đây là chỗ kiểm soát ai được thấy và làm gì. | Cây vai trò, phân quyền và menu khớp nhau. |
| 6:30–8:00 | `/du-lieu-co-ban/thuoc`, `/du-lieu-co-ban/chan-doan` | Danh mục dùng chung cho toàn viện: thuốc và chẩn đoán, tìm kiếm tiếng Việt có dấu và không dấu. | Danh mục thật, tra cứu nhanh, không chữ nước ngoài hiển thị. |
| 8:00–9:00 | `/thanh-toan/hang-muc-phi`, `/thanh-toan/giuong-benh` | Hạng mục phí và giường bệnh nối quản trị nền với vận hành thu phí, nội trú. | Cấu trúc phí và giường bệnh trình bày rõ theo khu/phòng. |
| 9:00–10:00 | `/thong-bao`, `/he-thong/tu-van` | Thông báo và hội chẩn khép vòng phối hợp; kết bằng giới hạn hiện tại và bước tiếp theo, mời đặt câu hỏi. | Người xem biết rõ đã có gì, chưa có gì và lộ trình tiếp theo. |

Phương án dự phòng trong lúc trình diễn: một màn lỗi thì nói rõ lỗi, chuyển
sang ảnh chụp dự phòng của đúng màn đó, tiếp tục kịch bản và ghi lỗi vào
danh sách xử lý sau demo — không bấm thử lại nhiều lần, không đăng nhập lại
liên tục.

Câu hỏi dự kiến và cách trả lời trung thực:

- “Dữ liệu này là thật hay giả?” — Dữ liệu nền là dữ liệu của môi trường
  demo; dòng nào ghi ZZFAKE là dữ liệu giả có đánh dấu, dữ liệu bệnh viện
  thật chỉ nhập khi triển khai thật.
- “Đã dùng thật cho bệnh viện được chưa?” — Portal đầu tiên đã xem và giới
  thiệu được; dùng thật còn cần dữ liệu bệnh viện thật, kiểm thử chấp nhận
  với nhân viên thật và các mục tồn đọng được liệt kê ở phần rủi ro.
- “Các portal còn lại đâu?” — Theo thứ tự đã chốt, làm xong hoàn toàn từng
  portal rồi mới sang portal tiếp theo; hôm nay chỉ giới thiệu portal đầu
  tiên.

## Danh sách màn hình cần chụp sau đăng nhập

Chụp đủ mười sáu màn, mỗi màn hai bản: máy tính 1440×900 và điện thoại
390×844, tổng cộng ba mươi hai ảnh, bằng
`scripts/demo-screenshots.mjs` (mặc định chạy khô để xem kế hoạch; chỉ chạy
thật khi người kiểm tra web không đang dùng phiên đăng nhập, và đăng nhập
tối đa một lần hoặc tái dùng phiên đã xuất sẵn).

| # | Địa chỉ | Tên màn hình |
|---|---|---|
| 1 | `/login` | Đăng nhập |
| 2 | `/` | Trang tổng quan |
| 3 | `/gioi-thieu` | Giới thiệu nền tảng |
| 4 | `/to-chuc` | Quản lý tổ chức |
| 5 | `/to-chuc/khoa-phong` | Khoa / Phòng |
| 6 | `/to-chuc/nhan-vien` | Nhân viên |
| 7 | `/to-chuc/nguoi-dung` | Người dùng |
| 8 | `/to-chuc/vai-tro` | Vai trò |
| 9 | `/to-chuc/phan-quyen` | Phân quyền |
| 10 | `/to-chuc/menu` | Menu chức năng |
| 11 | `/du-lieu-co-ban/thuoc` | Thuốc (danh mục) |
| 12 | `/du-lieu-co-ban/chan-doan` | Chẩn đoán |
| 13 | `/thanh-toan/hang-muc-phi` | Hạng mục phí |
| 14 | `/thanh-toan/giuong-benh` | Giường bệnh |
| 15 | `/thong-bao` | Thông báo |
| 16 | `/he-thong/tu-van` | Hội chẩn |

Mỗi ảnh kèm bản kê khai: địa chỉ, mã trạng thái, tiêu đề trang, độ tràn
ngang và tên tệp; ảnh bị đá về trang đăng nhập tính là chưa đạt, không tính
là đã chụp.

## Rủi ro và điểm chặn

- **Tài khoản demo bị khóa** nếu đăng nhập sai lặp lại: chỉ đăng nhập một
  lần, sai là dừng; script chụp ảnh cũng chỉ gửi đúng một yêu cầu đăng nhập
  và không thử lại.
- **Phiên hết hạn giữa buổi** (phiên trượt ba mươi phút): đăng nhập sát giờ
  demo, giữ thao tác liên tục, có ảnh dự phòng.
- **Máy chủ demo thiếu bộ nhớ hoặc đĩa**: đóng dịch vụ không cần thiết, chỉ
  chạy portal demo và các dịch vụ lõi; kiểm tra trước buổi demo.
- **Dữ liệu mẫu ít hoặc dòng ZZFAKE gây hiểu nhầm**: nói rõ ngay từ đầu,
  không trình bày dữ liệu giả như dữ liệu thật.
- **Một số màn phụ thuộc bảng dữ liệu của nhà cung cấp chưa có**: màn lỗi
  phải hiện lỗi thật và có phương án chuyển màn; không hứa các màn ngoài
  mười sáu màn demo.
- **Chưa kiểm thử với nhân viên bệnh viện thật và chưa có dữ liệu bệnh viện
  thật**: buổi demo là giới thiệu sản phẩm, chưa phải nghiệm thu vận hành.
- **Kiểm tra trình đọc màn hình thật chưa làm được trong máy ảo hiện tại**:
  không tuyên bố đạt đầy đủ khả năng tiếp cận cho tới khi kiểm tra bằng
  công cụ thật.

## Tiêu chí sẵn sàng demo (đạt / chưa đạt)

Chỉ tuyên bố sẵn sàng demo khi **tất cả** các điều sau có bằng chứng:

1. Đăng nhập một lần thành công và đi hết mười sáu màn trong kịch bản mà
   không bị đá về trang đăng nhập, không màn trắng, không tràn ngang ở cả
   hai kích thước màn hình.
2. Ba mươi hai ảnh chụp sau đăng nhập (mười sáu màn × hai kích thước) kèm
   bản kê khai đầy đủ, không ảnh nào là trang đăng nhập đội lốt màn chức
   năng.
3. Pilot gstack ghi rõ số màn đạt trên mười sáu màn; lỗi chặn flow đã sửa
   và kiểm tra lại, lỗi còn lại có danh sách tồn đọng.
4. Chữ hiển thị trong flow demo tiếng Việt có dấu đầy đủ, không chữ Trung
   Quốc hiển thị.
5. Dữ liệu ZZFAKE được liệt kê, nói rõ là giả trong kịch bản và có kế hoạch
   dọn sạch, đếm về không trước go-live thật.
6. Người giới thiệu tập dượt trọn kịch bản mười phút ít nhất một lần, gồm
   cả phương án dự phòng khi một màn lỗi.
7. Danh sách rủi ro ở trên được đọc lại trước buổi demo và không mục nào bị
   che giấu khỏi người xem khi được hỏi.

Chưa đủ một trong bảy điều trên thì báo cáo thẳng là **chưa sẵn sàng**, nêu
điều còn thiếu và việc cần làm tiếp — không tuyên bố sẵn sàng dựa trên số
vòng rà soát hay bản dựng thành công đơn thuần.
