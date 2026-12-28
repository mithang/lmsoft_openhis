# Kiểm tra sẵn sàng giới thiệu (demo-ready audit) — Base HOSP, dot-3055

Phạm vi: chỉ portal đầu tiên Base HOSP, phục vụ buổi giới thiệu tối
2026-12-30. Cơ sở V2.2 `e3c060def`, nhánh `dot-3055-demo-ready-audit`.
Quy trình sáu bước: Planning (kiểm tra theo đúng luồng giới thiệu:
đăng nhập → trang chủ → tổ chức → dữ liệu cơ bản → thanh toán →
thông báo; nghiên cứu mẫu admin console HIS/EMR và NHS/GOV.UK về
trạng thái tải/rỗng/lỗi) → Review (senior tự phê duyệt: chỉ sửa
trình bày nhỏ, không đổi nghiệp vụ/đường dẫn/quyền/dữ liệu, không
nút giả, không bịa logo hay tên bệnh viện) → Development (khung chờ
chuyển trang, biểu tượng ở màn đăng nhập, bỏ slug kỹ thuật khỏi chữ
hiển thị, tài liệu này) → Testing (khóa kiểm thử dot-3055, quét
tiếng Việt không dấu mở rộng) → Review (người kiểm tra web đối
chiếu trực tiếp, chụp ảnh máy tính/điện thoại) → Publishing
(commit cục bộ chờ parent kiểm tra, hợp nhất và đẩy; slice không tự
hợp nhất, không tự đẩy, không đăng nhập, không dựng bản nặng tranh
người kiểm tra web).

Tài liệu liên quan đã có, không viết lại: kịch bản mười lăm phút
`docs/kich-ban-demo-gioi-thieu-san-pham.md`, checklist vận hành
`docs/demo-ready-2026-12-30.md`. Tài liệu này là kết quả kiểm tra
độc lập ở cơ sở trên cộng kịch bản rút gọn đúng sáu chặng được giao.

## Kết quả kiểm tra

### Tiếng Việt có dấu

- Quét mở rộng (cụm thuật ngữ bệnh viện/quản trị không dấu như
  `trang chu`, `gioi thieu`, `khoa phong`, `giuong benh`,
  `hang muc`, `phan loai`, `tu dien`, `hoi chan`, `thanh toan`,
  `thong bao`…) trên chuỗi hiển thị và văn bản giao diện trong
  `src/app` + `src/components`: các kết quả còn lại đều là mã định
  danh/mã kiểm thử/đường dẫn (ví dụ `nguoi-dung-search-input`,
  `thong-bao-count`) — không hiển thị cho người dùng, không đổi.
- Chữ Trung Quốc trong chuỗi hiển thị: 0.
- Một lỗi thật tìm thấy và đã sửa: trang Ứng dụng hệ thống hiển thị
  slug kỹ thuật `quan-tri/ung-dung` trong câu lưu ý; nay viết
  “cổng đăng nhập chung đã có mục Quản trị ứng dụng tương đương”.
- Khóa tra cứu bí danh menu trong `src/lib/dynamic-menu.ts` trước
  đợt này ghi trần không dấu, làm khóa kiểm thử tiếng Việt
  dot-3027/dot-3033/dot-3048 đỏ ngay trên cơ sở (khóa tra cứu
  không hiển thị nhưng quét chuỗi không phân biệt được). Nay bí
  danh viết có dấu và suy khóa bằng hàm chuẩn hóa, hành vi hiển
  thị giữ nguyên từng nhãn.
- Lời chào trang chủ đã có dấu qua helper của dot-3043 (“Xin chào
  Quản trị viên”), nhãn nhóm menu không dấu từ dữ liệu gốc đã gắn
  dấu ở dot-3040/dot-3050; tên riêng ngoài từ điển giữ nguyên,
  không đoán dấu — điểm tồn đọng ở dữ liệu gốc, cần người kiểm tra
  web nhìn trực tiếp từng nhãn trong luồng giới thiệu.
- Nhãn vay mượn chuẩn giữ nguyên: Menu, Email, Fax, WeChat; nhãn
  “Url”/“Host” ở trang Ứng dụng hệ thống là nhãn gốc được khóa
  kiểm thử tương đương bảo vệ (dot-1335/dot-2494/dot-2618) nên
  không tự đổi trong đợt này — ghi nhận là điểm chưa đẹp, parent
  quyết nếu muốn đổi kèm cập nhật khóa tương đương.

### Biểu tượng và nhận diện

- Favicon/biểu tượng/manifest đã đủ từ dot-3039 và được mở cho
  khách chưa đăng nhập ở dot-3050 (`/icon.svg`,
  `/manifest.webmanifest`, `/favicon.ico`); tiêu đề, mô tả, ngôn
  ngữ `vi`, màu chủ đạo trong `src/app/layout.tsx` đầy đủ tiếng
  Việt có dấu, không bịa tên bệnh viện hay tên miền.
- Thiếu sót tìm thấy và đã sửa: màn đăng nhập — màn đầu tiên người
  xem thấy — chỉ có chữ, không có biểu tượng. Nay hiển thị biểu
  tượng chung Viet HIS cạnh tiêu đề (văn bản thay thế rỗng vì tên
  hệ thống đã có trong tiêu đề).
- Tồn đọng: thanh bên trong Shell vẫn chỉ có chữ “Viet HIS — Base
  HOSP”, chưa có biểu tượng; Shell là vùng parent quản lý nên
  slice này không tự sửa, parent thêm biểu tượng khi hợp nhất nếu
  đồng ý.

### Trạng thái tải/rỗng/lỗi và đáp ứng màn hình

- Thiếu sót lớn nhất: 0 tệp `loading.tsx` cho 69 trang, phần lớn
  là trang máy chủ tải dữ liệu thật, nên chuyển màn trong buổi
  giới thiệu không có phản hồi — người xem không biết hệ thống
  đang tải hay đã treo. Đã thêm khung chờ gốc
  `src/app/loading.tsx` đúng hình thanh bên + nội dung chính và
  khung chờ riêng `src/app/login/loading.tsx` đúng hình thẻ đăng
  nhập: nhãn “Đang tải trang…” tiếng Việt có dấu, `role="status"`,
  khung xương trang trí ẩn khỏi trình đọc màn hình, tôn trọng giảm
  chuyển động, lưới đáp ứng điện thoại/máy tính, không dữ liệu giả,
  không nút giả.
- Trạng thái rỗng/lỗi trong lưới dữ liệu đã có primitive chung
  `src/components/DataStates.tsx` (dot-3035: phân biệt rỗng thật,
  không tìm thấy do lọc, lỗi tải kèm bước tiếp theo); trang lỗi
  500/403/404 tiếng Việt có dấu, nút hành động tối thiểu 44 điểm
  ảnh. Mức phủ primitive còn mỏng (dùng trực tiếp ở ít tệp, phần
  lớn lưới đi qua thành phần dùng chung) — cần người kiểm tra web
  xác nhận trực tiếp từng màn trong luồng, không suy đạt từ mã.
- Cả 69 trang đều có tiêu đề riêng; vùng bấm tối thiểu 44 điểm ảnh
  và chống tràn ngang đã có lớp bảo vệ chung trong `globals.css`.
  Chưa kiểm chứng trực tiếp ở đợt này (không đăng nhập theo phân
  công): tràn ngang, che nút chính và phiên đăng nhập trên điện
  thoại 390×844 và máy tính 1440×900 vẫn là việc của người kiểm
  tra web.

## Kịch bản giới thiệu rút gọn theo sáu chặng

Nguyên tắc nói: mở đầu bằng giá trị vận hành, đi trên dữ liệu thật
của môi trường trình diễn, dòng giả mang dấu `ZZFAKE` phải nói rõ
là dữ liệu giả, màn nào còn giới hạn thì nói thẳng tại màn đó,
không bấm lưu trên dữ liệu thật, không gửi thông báo thật.

| Phút | Chặng và màn hình | Lời thoại gợi ý và thao tác | Người xem cần thấy |
|---|---|---|---|
| 0:00–1:30 | Đăng nhập `/login` → trang chủ `/` | “Đây là cổng quản trị nền tảng của bệnh viện.” Đăng nhập đúng một lần; chỉ vào lời chào, thẻ trạng thái kết nối dữ liệu và luồng quản trị trên trang chủ. | Vào được trang thật sau đăng nhập, tiếng Việt có dấu, trạng thái kết nối nói thật. |
| 1:30–3:30 | Tổ chức `/to-chuc`, `/to-chuc/khoa-phong`, `/to-chuc/nhan-vien`, `/to-chuc/vai-tro` | “Mọi phân hệ dùng chung một cấu trúc tổ chức.” Đi từ cơ sở xuống khoa/phòng, nhân viên, rồi vai trò quyết định ai thấy gì. Tìm kiếm một khoa theo tên có dấu. | Cấu trúc tổ chức rõ, nhân viên gắn khoa/phòng, menu theo quyền. |
| 3:30–5:30 | Dữ liệu cơ bản `/du-lieu-co-ban/thuoc`, `/du-lieu-co-ban/chan-doan` | “Danh mục chuẩn hóa một nơi cho toàn viện.” Tra cứu thuốc/chẩn đoán bằng tiếng Việt có dấu và không dấu; nói rõ đồng bộ bảo hiểm y tế ra ngoài đang chặn có chủ đích. | Danh mục thật, tra cứu nhanh, giới hạn nói thẳng. |
| 5:30–7:30 | Thanh toán `/thanh-toan/hang-muc-phi`, `/thanh-toan/giuong-benh` | “Quản trị nền nối thẳng vận hành thu phí và nội trú.” Cho thấy hạng mục phí kèm đơn giá, giường bệnh theo khu/phòng; không sửa giá thật. | Cấu trúc phí và giường bệnh rõ ràng, sẵn sàng cho phân hệ nghiệp vụ. |
| 7:30–9:00 | Thông báo `/thong-bao` | “Kênh phối hợp nội bộ tập trung.” Chỉ đọc danh sách và trạng thái, không gửi thông báo thật tới người dùng thật. | Trạng thái thông báo rõ, không gây phiền người dùng thật. |
| 9:00–10:00 | Kết tại `/` và khung điện thoại | Thu hẹp khung hình cho thấy điều hướng thu gọn; kết bằng giới hạn hiện tại, bước tiếp theo và mời đặt câu hỏi. | Dùng được trên màn hình nhỏ; người xem biết rõ đã có gì, chưa có gì. |

Phương án dự phòng: một màn lỗi thì nói rõ lỗi, chuyển ảnh chụp dự
phòng của đúng màn đó và tiếp tục; không bấm thử lại nhiều lần,
không đăng nhập lại liên tục (sai một lần là dừng để tránh khóa tài
khoản trình diễn), phiên trượt ba mươi phút nên đăng nhập sát giờ.

## Danh sách còn thiếu trước buổi giới thiệu

- [ ] Người kiểm tra web đăng nhập một lần, đi hết sáu chặng trên
  máy tính và điện thoại: không màn trắng, không tràn ngang, khung
  chờ chuyển trang mới hiện đúng, biểu tượng đăng nhập/favicon
  hiện đúng, phiên không hết giữa chừng.
- [ ] Bộ ảnh chụp dự phòng sau đăng nhập cho các màn trong kịch
  bản (hai kích thước), kèm kê khai; ảnh bị đá về đăng nhập tính
  là chưa đạt.
- [ ] Pilot gstack trên đúng luồng giới thiệu ghi số màn đạt trên
  tổng số; lỗi chặn luồng sửa và kiểm tra lại trước giờ giới thiệu.
- [ ] Liệt kê các dòng `ZZFAKE` sẽ xuất hiện trong luồng và câu
  giới thiệu dữ liệu giả; dọn sạch, đếm về không trước triển khai
  thật.
- [ ] Kiểm tra dịch vụ lõi, bộ nhớ và đĩa; đóng dịch vụ không cần
  thiết, chỉ giữ portal giới thiệu và dịch vụ lõi.
- [ ] Parent quyết: thêm biểu tượng vào thanh bên Shell; đổi nhãn
  “Url”/“Host” kèm cập nhật khóa tương đương hay giữ nguyên gốc.
- [ ] Tập dượt trọn kịch bản mười phút ít nhất một lần gồm phương
  án dự phòng; chuẩn bị câu trả lời trung thực về dữ liệu mẫu,
  phạm vi một portal và điều kiện dùng thật (dữ liệu bệnh viện
  thật, đào tạo, nghiệm thu với nhân viên thật).

Chưa đủ các mục trên thì báo thẳng là chưa sẵn sàng giới thiệu,
không tuyên bố sẵn sàng dựa trên số vòng rà soát hay bản dựng.
