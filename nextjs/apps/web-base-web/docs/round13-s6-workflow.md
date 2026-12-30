# Vòng 13, slice 6 — bảng và biểu mẫu dùng chung, kiểm tra đỏ còn lại

- Nhánh: `r13-baseweb-s6-crud-testdo`, cây làm việc `wt-r13-s6`,
  nền `fcb9e9ebb` của `V2.2`.
- Phạm vi cứng: năm thành phần dùng chung trong
  `nextjs/apps/web-base-web/src/components/` gồm
  `BaseCrudClient.tsx`, `ServerPagedBrowse.tsx`,
  `DetailGroups.tsx`, `OceanConfirmDialog.tsx`,
  `LogoutButton.tsx`, cộng kiểm tra riêng của slice và tài liệu
  này. Không hợp nhất, không đẩy mã, không dựng bản đầy đủ,
  không đụng cây HO71.
- Quy trình bắt buộc: Planning → Review → Development →
  Testing → Review → Publishing.

## 1. Planning (lập kế hoạch)

- Nghiên cứu mẫu quản trị của hệ thống thông tin bệnh viện và
  hồ sơ bệnh án điện tử: một màu nhấn xanh biển, trắng sạch,
  nghiêm túc; bảng có vùng phân trang rõ nghĩa, số đếm định
  dạng theo tiếng Việt, biểu mẫu dài giữ thanh lưu luôn nhìn
  thấy, hộp thoại xác nhận cuộn được khi nội dung dài, nút xếp
  dọc trên điện thoại, trạng thái rỗng nói rõ thay khoảng
  trống lặng, chữ dài tự ngắt không tràn ngang ở bề rộng hẹp.
- Hiện trạng đo được trên nền: năm thành phần đã dùng token
  xanh biển từ các vòng trước, đích chạm tối thiểu 44px, tiếng
  Việt hiển thị đủ dấu. Khoảng trống thật còn lại:
  1. Phân trang của bảng dùng chung chưa phải vùng điều hướng
     có nhãn, số đếm chưa định dạng tiếng Việt, chưa thông báo
     cho trình đọc màn hình khi đổi trang.
  2. Biểu mẫu dài phải cuộn xuống cuối mới thấy nút lưu; ô tìm
     kiếm chưa khai kiểu tìm kiếm và gợi ý phím nhập.
  3. Nhóm chi tiết không dòng hiện khoảng trống; giá trị trắng
     hiện trống; nhãn bị ép chữ hoa làm dấu tiếng Việt khó
     đọc; hai nhóm hoặc hai nhãn trùng tên gây xung đột khóa hiển thị.
  4. Hộp thoại xác nhận chưa cuộn khi nội dung dài trên màn
     hình thấp, chưa có hướng dẫn phím Esc, nút chưa xếp dọc
     toàn bề rộng trên điện thoại.
  5. Liên kết về trang chủ đăng nhập chung chưa nói rõ giữ
     phiên, thông báo lỗi dài có thể tràn.
- Kiểm tra đỏ trên nền: chạy toàn bộ kiểm tra đơn vị trước khi
  sửa cho 1328 đạt, 9 đỏ, tổng 1337, thuộc 4 tệp. Chi tiết ở
  phần kiểm thử; cả 9 đều ngoài phạm vi slice này.
- Dung lượng đĩa lúc bắt đầu còn khoảng 52 GB trống, mức dùng
  66 phần trăm, chưa cần dọn cây làm việc. Slice này không xóa
  cây của slice khác; việc dọn cây đã hợp nhất và sạch để
  parent quyết khi hạn mức thật sự cần, chỉ dùng cách gỡ an
  toàn, giữ cây bẩn và cây HO71.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt: giữ nguyên bảng màu xanh biển và
  trắng sạch, đỏ chỉ cho lỗi và thao tác phá hủy. Không đổi
  đường dẫn, giao diện lập trình, dữ liệu, khóa biểu mẫu, mã
  kiểm thử hiện có hay logic ghi. Mọi thay đổi chỉ ở trình
  bày, ngữ nghĩa truy cập và định dạng số hiển thị.
- Quyết định tự quyết: số đếm dùng định dạng `vi-VN`; thanh
  lưu của biểu mẫu dính ở đáy vùng cuộn kèm nền trắng mờ; nút
  hủy của hộp thoại vẫn nhận tiêu điểm trước và đứng trước
  nút xác nhận trên điện thoại để tránh bấm nhầm thao tác phá
  hủy; nhãn chi tiết bỏ ép chữ hoa.

## 3. Development (phát triển)

- `BaseCrudClient.tsx`: phân trang thành vùng điều hướng có
  nhãn tiếng Việt, số đếm định dạng tiếng Việt và thông báo
  trực tiếp; thanh lưu dính đáy biểu mẫu dài; vạch xanh biển
  ở đầu biểu mẫu và bảng chọn liên hệ; ô từ khóa khai kiểu
  tìm kiếm; nhãn lựa chọn trống đổi thành dạng gạch ngang
  trang trọng, vẫn đủ dấu; tiêu đề, mô tả, lỗi và ô bảng tự
  ngắt chữ dài.
- `ServerPagedBrowse.tsx`: vùng tìm kiếm có nhãn; trường tìm
  kiếm khai tên, tắt tự điền và gợi ý phím tìm; thẻ đếm kết
  quả và thẻ phân trang dùng nền xanh biển nhạt, số định dạng
  tiếng Việt; liên kết xem chi tiết có viền tiêu điểm rõ.
- `DetailGroups.tsx`: đầu nhóm có vạch xanh biển, số mục
  thông tin; nhóm rỗng và giá trị trắng hiện tường minh; nhãn
  không còn ép chữ hoa; khóa hiển thị kèm chỉ số chống trùng.
- `OceanConfirmDialog.tsx`: hộp thoại giới hạn chiều cao theo
  màn hình và cuộn được, vạch trên xanh biển hoặc đỏ theo mức
  nguy hiểm, nội dung giữ xuống dòng và tự ngắt, thêm hướng
  dẫn phím Esc vào mô tả truy cập, nút toàn bề rộng xếp dọc
  trên điện thoại.
- `LogoutButton.tsx`: nhãn truy cập của liên kết về trang chủ
  đăng nhập chung nói rõ giữ phiên; nút không xuống dòng;
  lỗi dài tự ngắt trong khung.

## 4. Testing (kiểm thử)

- Trước khi sửa, toàn bộ kiểm tra đơn vị: 1328 đạt, 9 đỏ,
  tổng 1337. Danh sách đỏ còn lại, nguyên nhân và phạm vi:
  1. `dot3403-baseweb-ocean-f3.test.ts`, 6 đỏ: hai thành phần
     ứng dụng hệ thống và ủy quyền cơ sở mất phần giao diện
     của đợt F3 khi hợp nhất các vòng trước, gồm nút xóa từ
     khóa, phân biệt rỗng thật với rỗng do lọc, vùng bảng nhận
     tiêu điểm, lớp ô nhập dùng chung và nhãn tải lại. Hai
     thành phần đó ngoài phạm vi slice này; cần slice riêng
     khôi phục, không nới khẳng định để che lỗi thật.
  2. `dot3398-baseweb-viet-dau-a11y.test.ts`, 1 đỏ: khẳng định
     cũ chờ vòng tiêu điểm trong suốt ở thành phần tra cứu
     chẩn đoán, trong khi vòng 12 đã chủ động bỏ vòng trong
     suốt vì tương phản dưới ngưỡng và thay bằng vòng đặc.
     Thành phần đó ngoài phạm vi; cần cập nhật khẳng định
     theo chuẩn vòng đặc hoặc slice chạm thành phần đó.
  3. `dot3354-baseweb-docs-guard.test.ts`, 1 đỏ: bộ quét dấu
     bắt hai âm tiết viết đúng không dấu trong tài liệu vòng
     12 là âm tiết đầu của cụm `co` giãn và âm tiết sau của cụm
     thói `quen`. Tài liệu đó và bộ quét ngoài phạm vi; cần
     slice tài liệu thêm ngoại lệ có lý do như các ngoại lệ
     hiện hữu, không sửa chính tả đúng thành sai.
  4. `dot3389-baseweb-livecheck112-plan.test.ts`, 1 đỏ: khẳng
     định chờ một cụm nguyên văn trong tài liệu kế hoạch kiểm
     tra trực tiếp, tài liệu đã viết lại cùng ý bằng câu
     khác ở vòng 12. Tài liệu đó ngoài phạm vi; cần slice tài
     liệu đối chiếu ý rồi cập nhật khẳng định hoặc câu chữ.
- Kiểm tra riêng mới khóa các tiêu chí của slice này: targeted
  10 tệp liên quan đạt 73 trên 73, gồm kiểm tra riêng 7 mục.
  Kiểm tra kiểu đạt, không lỗi.
- Chạy lại toàn bộ sau khi sửa: 1335 đạt, 9 đỏ, tổng 1344.
  Bảy kiểm tra mới đều đạt, chín đỏ còn lại đúng danh sách
  trước khi sửa, không phát sinh đỏ mới trong phạm vi slice.
- Không dựng bản đầy đủ theo chỉ đạo slice; parent chạy cổng
  bộ nhớ dùng chung khi hợp nhất. Chưa có ảnh chụp mới của
  slice này nên không tuyên bố đã kiểm chứng trực tiếp trên
  web thật.

## 5. Review (rà soát sau kiểm thử)

- Đối chiếu diff đúng năm thành phần, kiểm tra riêng và tài
  liệu này; quét dấu xung đột hợp nhất, màu lạc bảng xanh
  biển, ký tự CJK và chuỗi tiếng Việt hiển thị thiếu dấu
  trong phạm vi đã sửa.
- Chín kiểm tra đỏ nêu trên giữ nguyên trạng thái đỏ vì ngoài
  phạm vi, đã ghi nguyên nhân để parent giao slice đúng
  phạm vi, không xóa hay bỏ qua kiểm tra nào.

## 6. Publishing (phát hành)

- Chỉ commit trên nhánh slice kèm báo cáo mã băm, tệp đã sửa,
  kết quả kiểm thử và danh sách đỏ còn lại cho parent. Parent
  kiểm chứng, hợp nhất và đẩy mã; worker không tự hợp nhất,
  không tự đẩy mã, không xóa lớp web cũ.
