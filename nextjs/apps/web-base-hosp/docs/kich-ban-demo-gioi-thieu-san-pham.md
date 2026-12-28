# Kịch bản giới thiệu sản phẩm — cổng quản trị bệnh viện Base HOSP

> Tài liệu trình diễn cho buổi giới thiệu đầu tiên (dot-3048, pilot
> batch C vòng 51–75). Quy trình sáu bước: Planning (đi theo luồng
> quản trị thật, mở đầu bằng giá trị vận hành, kết bằng giới hạn và
> bước tiếp theo — mẫu trình diễn của các hệ quản trị bệnh viện và
> hồ sơ bệnh án điện tử) → Review (senior tự phê duyệt: không nút
> giả, không số liệu bịa, dữ liệu giả ghi rõ dấu hiệu nhận biết,
> không hứa tính năng ngoài phạm vi cổng này) → Development (chỉ
> bổ sung tài liệu và khóa kiểm thử, không đổi nghiệp vụ) →
> Testing (kiểm thử targeted họ hệ thống, từ điển, thông báo và
> phần chung; quét tiếng Việt có dấu) → Review (đối chiếu từng màn
> trong kịch bản với trang thật) → Publishing (commit cục bộ chờ
> parent kiểm tra, hợp nhất và đẩy; người làm slice không tự hợp
> nhất, không tự đẩy).
>
> Nguyên tắc xuyên suốt buổi giới thiệu: nói đúng những gì màn
> hình đang cho thấy, màn nào còn giới hạn thì nói rõ giới hạn
> ngay tại màn đó, dữ liệu giả phục vụ trình diễn luôn mang dấu
> `ZZFAKE` và được giới thiệu là dữ liệu giả, dữ liệu thật chỉ
> nhập khi triển khai thật tại bệnh viện.

## 1. Thông điệp mở đầu (một phút)

Lời thoại gợi ý: “Đây là cổng quản trị nền tảng của bệnh viện —
nơi quản trị tổ chức, con người, quyền truy cập và các danh mục
dùng chung cho toàn hệ thống. Mọi phân hệ nghiệp vụ khác đều dựa
trên nền này, nên khi nền đúng và rõ ràng, việc mở rộng các phân
hệ còn lại sẽ nhanh và ít rủi ro hơn. Trong mười lăm phút tới,
chúng tôi đi đúng luồng một quản trị viên làm việc hằng ngày, trên
dữ liệu thật của môi trường trình diễn, và sẽ nói rõ cả phần đã
hoàn thiện lẫn phần còn giới hạn.”

Ba ý cần người xem nhớ sau buổi giới thiệu:

- Một nền quản trị dùng chung: cơ sở y tế, khoa/phòng, nhân viên,
  vai trò và phân quyền được quản trị tập trung một nơi.
- Danh mục chuẩn hóa: từ điển, thuốc, chẩn đoán, hạng mục phí và
  giường bệnh dùng chung, tra cứu được bằng tiếng Việt có dấu.
- Kiểm soát và phối hợp: cấu hình hệ thống, đăng ký truy cập,
  thông báo và hội chẩn giúp vận hành có kiểm soát, không phụ
  thuộc thao tác thủ công rời rạc.

## 2. Kịch bản mười lăm phút theo luồng thật

| Phút | Màn hình | Người giới thiệu nói và làm | Kỳ vọng người xem thấy |
|---|---|---|---|
| 0:00–1:00 | `/login` rồi `/` | Đăng nhập một lần, giới thiệu đây là cổng quản trị thật sau đăng nhập tập trung, không phải trang mẫu tĩnh. Chỉ vào điều hướng bên trái theo quyền của tài khoản. | Vào được trang tổng quan, menu hiển thị đúng phần được cấp quyền, tiếng Việt có dấu đầy đủ. |
| 1:00–2:00 | `/gioi-thieu` | Nêu phạm vi quản trị: tổ chức, danh mục dùng chung, thanh toán, phục hồi chức năng, sản phẩm, cấu hình và hội chẩn. | Người xem nắm được cổng đầu tiên quản trị những gì và chưa quản trị những gì. |
| 2:00–4:00 | `/to-chuc`, `/to-chuc/khoa-phong`, `/to-chuc/nhan-vien` | Đi từ cơ sở y tế xuống khoa/phòng rồi tới nhân viên; tìm kiếm một khoa/phòng theo tên có dấu và không dấu. | Cấu trúc tổ chức rõ ràng, nhân viên gắn với khoa/phòng, tìm kiếm và phân trang hoạt động. |
| 4:00–6:00 | `/to-chuc/vai-tro`, `/to-chuc/phan-quyen`, `/to-chuc/menu` | Giải thích vai trò quyết định quyền và menu: ai được thấy gì, ai được làm gì. Không lưu thay đổi trên dữ liệu thật trong buổi giới thiệu. | Cây vai trò, phân quyền và menu khớp nhau, kiểm soát truy cập minh bạch. |
| 6:00–8:00 | `/tu-dien`, `/tu-dien/loai-tu-dien` | Trình diễn từ điển dùng chung: loại từ điển là khung phân loại, mục từ điển là giá trị chuẩn các phân hệ cùng dùng, tránh mỗi nơi nhập một kiểu. | Danh mục chuẩn hóa tập trung, tra cứu nhanh, nhãn hiển thị có dấu. |
| 8:00–10:00 | `/du-lieu-co-ban/thuoc`, `/du-lieu-co-ban/chan-doan`, `/thanh-toan/hang-muc-phi`, `/thanh-toan/giuong-benh` | Cho thấy danh mục lâm sàng và vận hành nối với quản trị nền: thuốc, chẩn đoán, hạng mục phí, giường bệnh theo khu và phòng. | Danh mục thật, cấu trúc phí và giường bệnh trình bày rõ, sẵn sàng cho các phân hệ nghiệp vụ dùng lại. |
| 10:00–12:00 | `/he-thong/cau-hinh-toan-cuc`, `/he-thong/bao-cao`, `/he-thong/thu-vien-chung` | Giới thiệu lớp điều hành hệ thống: tham số cấu hình theo mã, quản lý báo cáo, thư viện dùng chung để đồng bộ danh mục thuốc vào cơ sở hiện tại. Nói rõ cấu hình là ghi nhạy cảm, chỉ quản trị viên mới sửa. | Vận hành có kiểm soát, thay đổi cấu hình tập trung, thư viện dùng chung giảm nhập liệu lặp. |
| 12:00–13:00 | `/he-thong/dang-ky-truy-cap`, `/he-thong/tu-van` | Đăng ký truy cập cho thấy cách cấp quyền tích hợp có thời hạn; nhấn mạnh khóa truy cập là thông tin nhạy cảm nên hệ thống không hiển thị hay sinh khóa giả. Hội chẩn khép vòng phối hợp chuyên môn. | Tích hợp có kiểm soát, an toàn thông tin được đặt lên trước tiện lợi trình diễn. |
| 13:00–14:00 | `/thong-bao` | Thông báo hệ thống là kênh phối hợp nội bộ; chỉ trình diễn đọc danh sách và trạng thái, không gửi thông báo thật tới người dùng thật trong buổi giới thiệu. | Kênh thông báo tập trung, trạng thái rõ ràng, không gây phiền cho người dùng thật. |
| 14:00–15:00 | `/` và khung hình điện thoại | Thu hẹp khung hình về kích thước điện thoại để cho thấy điều hướng thu gọn, nội dung chính lên trước. Kết bằng giới hạn hiện tại, bước tiếp theo và mời đặt câu hỏi. | Giao diện dùng được trên màn hình nhỏ, người xem biết rõ đã có gì, chưa có gì và lộ trình tiếp theo. |

## 3. Bản rút gọn năm phút khi thời gian bị cắt

1. Đăng nhập và trang tổng quan: một cổng quản trị thật, menu
   theo quyền, tiếng Việt có dấu.
2. Tổ chức, khoa/phòng, nhân viên: nền cấu trúc dùng chung.
3. Vai trò, phân quyền, menu: kiểm soát ai được thấy và làm gì.
4. Từ điển và một danh mục tiêu biểu như thuốc hoặc hạng mục phí:
   chuẩn hóa dữ liệu dùng chung.
5. Thông báo và hội chẩn: phối hợp nội bộ, kèm giới hạn hiện tại
   và bước tiếp theo.

## 4. Chuẩn bị trước buổi giới thiệu

- [ ] Dịch vụ lõi còn sống: cơ sở dữ liệu, bộ nhớ đệm, giao diện
  lập trình ứng dụng nền, đăng nhập tập trung, giao diện lập
  trình ứng dụng của cổng này và cổng trình diễn ở địa chỉ số
  `http://127.0.0.1:3533` (dùng đúng địa chỉ số vì cookie gắn
  theo máy chủ).
- [ ] Đăng nhập đúng một lần bằng tài khoản trình diễn sát giờ
  giới thiệu; sai một lần là dừng và điều tra, tuyệt đối không
  thử lại liên tục vì tài khoản sẽ bị khóa. Phiên trượt ba mươi
  phút nên thao tác liên tục trong buổi giới thiệu.
- [ ] Mở sẵn các màn trong kịch bản theo thứ tự, kiểm tra không
  màn nào trắng, vỡ bố cục, tràn ngang hay che mất nút chính ở cả
  máy tính và điện thoại; nút bấm và ô chọn đủ lớn để chạm.
- [ ] Liệt kê trước các dòng dữ liệu giả mang dấu `ZZFAKE` sẽ xuất
  hiện trong luồng trình diễn và chuẩn bị câu giới thiệu rõ ràng
  đó là dữ liệu giả; không tạo bệnh nhân giả, số liệu tài chính
  giả hay tên bệnh viện thật bịa ra.
- [ ] Có sẵn bộ ảnh chụp dự phòng của các màn trong kịch bản;
  nếu phải dùng ảnh chụp trước thì nói rõ đó là ảnh chụp trước,
  không giả vờ hệ thống đang chạy trực tiếp.
- [ ] Phóng to trình duyệt ở mức đọc được từ xa, tắt thông báo cá
  nhân, đóng các thẻ không liên quan trước khi chia sẻ màn hình.

## 5. An toàn dữ liệu trong lúc trình diễn

- Không bấm lưu trên biểu mẫu dữ liệu thật. Nếu cần minh họa sửa
  dữ liệu, chỉ sửa trên dòng mang dấu `ZZFAKE` và hoàn lại ngay
  trong buổi giới thiệu.
- Không gửi thông báo thật, không đặt lại mật khẩu của người
  khác, không mở khóa truy cập tích hợp để trình diễn.
- Màn nào ít dữ liệu thì giải thích đó là dữ liệu mẫu của môi
  trường trình diễn; lỗi thật phải hiện là lỗi thật, không che
  bằng dữ liệu mẫu.
- Sau buổi giới thiệu, giữ nguyên các dòng dữ liệu giả để kiểm
  tra lại; trước khi triển khai thật bắt buộc dọn sạch và đếm về
  không.

## 6. Giới hạn cần nói thẳng và bước tiếp theo

- Đây là cổng đầu tiên trong lộ trình chuyển đổi; các cổng nghiệp
  vụ còn lại chuyển đổi sau khi cổng này được chấp nhận, không
  trình diễn như thể toàn hệ đã hoàn thiện.
- Một số tích hợp ra ngoài và thao tác nhạy cảm được chặn có chủ
  đích vì an toàn, ví dụ hiển thị khóa truy cập và gọi dịch vụ bảo
  hiểm y tế ra ngoài; khi triển khai thật sẽ mở theo quyết định
  và phê duyệt riêng của bệnh viện.
- Dữ liệu tổ chức, nhân viên, danh mục và giá trong môi trường
  trình diễn là dữ liệu mẫu; dữ liệu thật của bệnh viện được nhập
  và kiểm chứng trong giai đoạn triển khai, kèm đào tạo và nghiệm
  thu với nhân viên thật.
- Bước tiếp theo đề xuất: bệnh viện xác nhận phạm vi cổng đầu
  tiên, cung cấp dữ liệu nền thật để nạp thử, cử đầu mối nghiệp
  vụ nghiệm thu từng họ chức năng, rồi mới chốt lịch chuyển đổi
  các cổng tiếp theo.

## 7. Câu hỏi thường gặp và cách trả lời ngắn

- Hỏi: “Hệ thống đã dùng thật được chưa?” Đáp: “Cổng quản trị này
  đã nối dữ liệu thật qua giao diện lập trình ứng dụng gốc và
  đang ở giai đoạn trình diễn, nghiệm thu; dùng thật cần dữ liệu
  thật của bệnh viện, đào tạo và nghiệm thu với nhân viên thật,
  chúng tôi không tuyên bố sẵn sàng vận hành khi chưa qua các
  bước đó.”
- Hỏi: “Phân quyền có chặt không?” Đáp: “Menu và quyền đi theo vai
  trò được cấp; tài khoản thiếu quyền chỉ thấy phần được cấp và
  mọi ghi ngoài quyền đều bị chặn phía máy chủ, không chỉ ẩn nút
  trên giao diện.”
- Hỏi: “Dữ liệu trên màn hình có phải dữ liệu thật không?” Đáp:
  “Đây là dữ liệu mẫu của môi trường trình diễn, dòng giả mang dấu
  nhận biết rõ ràng; dữ liệu thật chỉ nhập khi triển khai tại
  bệnh viện.”
- Hỏi: “Có dùng trên điện thoại được không?” Đáp: “Giao diện đáp
  ứng theo kích thước màn hình, điều hướng thu gọn trên điện
  thoại; đây là trình duyệt trên điện thoại, không tuyên bố là
  ứng dụng cài đặt riêng.”
- Hỏi: “Bao lâu thì xong toàn hệ?” Đáp: “Chúng tôi hoàn thiện
  từng cổng một, cổng này được chấp nhận rồi mới chuyển cổng tiếp
  theo; lịch cụ thể chốt sau khi bệnh viện xác nhận phạm vi và dữ
  liệu nền.”

## 8. Xử lý sự cố trong buổi giới thiệu

- Màn hình tải chậm hoặc trắng: chờ một nhịp, tải lại đúng một
  lần; vẫn lỗi thì chuyển sang ảnh chụp dự phòng của màn đó, nói
  rõ sự cố và tiếp tục kịch bản, không bấm thử liên tục.
- Phiên hết hạn: đăng nhập lại đúng một lần theo quy trình an
  toàn; sai một lần là dừng, chuyển sang ảnh chụp dự phòng và hẹn
  trình diễn trực tiếp lại sau khi điều tra.
- Dữ liệu hiển thị khác kỳ vọng: nói đúng những gì màn hình cho
  thấy, ghi nhận câu hỏi và cam kết kiểm chứng lại bằng bằng
  chứng sau buổi giới thiệu, không giải thích bịa tại chỗ.
- Câu hỏi ngoài phạm vi cổng này: ghi nhận, nêu rõ thuộc cổng
  nghiệp vụ nào trong lộ trình và thời điểm trả lời, không hứa
  tính năng chưa có.
