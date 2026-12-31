# Vòng 52 slice S1 — cập nhật kiểm thử cũ fail-soft/stale web-base-web

Nền V2.2 `7c029c263`, nhánh `dot-r52-baseweb-s1`, worktree
`~/workspace/wt-r52-s1`. Chỉ sửa `tests/**` và tài liệu này, không
sửa mã nguồn, không tự hợp nhất, không tự đẩy mã, không xóa Web
MVC, không đụng cây HO71.

## Quy trình sáu bước

1. Planning: chạy toàn bộ kiểm thử đơn vị trên nền để đo thực tế
   thay vì đoán: 433 tệp, 3240 kiểm thử, 20 kiểm thử đỏ thuộc 18
   tệp. Phân loại từng lỗi đỏ thành kiểm thử stale theo mã hiện
   hành đã hợp nhất, hay khuyết điểm mã nguồn thật thuộc slice
   khác. Senior tự duyệt phạm vi chỉ kiểm thử và tài liệu.
2. Review kế hoạch: không xóa kiểm thử để che lỗi; lỗi màu xanh lá
   `#047857` ngoài bảng màu mẫu 3 là khuyết điểm mã nguồn thật
   nên giữ nguyên khóa đỏ cho slice giao diện/CSS xử lý, không
   thêm vào danh sách cho phép.
3. Development: cập nhật các tệp liệt kê dưới đây.
4. Testing: chạy kiểm thử đích danh từng tệp đã sửa và kiểm thử
   khóa tồn kho mới; kết quả ghi trong báo cáo bàn giao.
5. Review kết quả: đối chiếu từng khẳng định mới với mã hiện
   hành đã hợp nhất ở các vòng 46–51.
6. Publishing: parent kiểm chứng, hợp nhất và đẩy mã; worker chỉ
   commit trên nhánh riêng.

## Tệp đã sửa và lý do

- `round13-s4-du-lieu`: tiêu đề còn ghi đếm dạng viên trong khi
  mẫu 3 đếm bằng chữ thường; khóa đúng 33 tệp phạm vi và kiểm tra
  từng tệp thay vì chỉ chuỗi nối toàn phạm vi.
- `round19-s2-a11y2`: siết sàn outline từ tối thiểu 3 thành đúng
  3 ô lọc người dùng; ghi rõ đoạn lịch sử vòng 19 đã bị mẫu 3
  thay thế.
- `dot1444`, `dot1485`, `dot2052`: khẳng định fail-soft cũ về cây
  lựa chọn đã bị vòng 51 S1 thay bằng fail-closed; chu trình và
  node mồ côi vẫn không mất node, payload lệch dạng, trùng mã
  khác nội dung, mã/tên/giá trị sai kiểu đều ném lỗi rõ, cây rỗng
  thật vẫn trả mảng rỗng.
- `round19-s4-diacritics2`: danh sách cho phép CJK thiếu 8 tệp
  kiểm thử vòng 47–51; đã đối chiếu từng dòng, chỉ khoảng ký tự
  trong biểu thức cấm hoặc mẫu tự chứng minh bộ quét.
- `round50-s5-diacritics`: số tệp thư viện 57 thành 58 vì
  `tree-node-schema.ts` thêm ở vòng 50 S4; vẫn khóa đúng số.
- `dot517`: khóa bảo mật tìm chuỗi đọc thân yêu cầu cũ; vòng 47
  S4 đã chuyển sang `readJsonBody` có trần byte, khóa theo đường
  hiện hành và cấm quay lại đường cũ trong `baseBffPost`.
- `dot523`: mô phỏng yêu cầu thiếu tiêu đề và luồng thân theo
  hợp đồng đọc thân mới; giữ nguyên khẳng định 401 trước khi đọc
  thân và 400 khi thân hỏng/không phải đối tượng.
- `dot3403`, `round20-s3-premium`: vòng 51 S3 chuyển
  `role="alert"` vào thẻ đoạn chỉ bọc câu chữ lỗi, nút thử lại
  nằm ngoài vùng live; khóa theo mẫu hiện hành và cấm mẫu cũ.
- `round37-s5-pages`: vòng 46 S1 thay chuyển hướng đăng nhập cứng
  bằng `redirectToLoginOrSsoAdopt()`; khóa theo guard hiện hành.
- `dot3354`: thêm âm tiết đúng chính tả không dấu trong "phong bì"
  và "phi văn bản" vào danh sách cho phép có lý do; nâng sàn tệp
  đơn vị từ 181 stale lên 433 đúng nền.
- `base-dot147`, `blocked`: siết sàn đếm cũ thành số đúng hiện
  tại (79 hành động đọc, 46 hành động ghi, 3 tích hợp còn chặn).
- `round52-s1-stale-inventory` mới: khóa tồn kho nền 7c029c263
  và cấm các khóa cũ quay lại dạng fail-soft/stale.

## Còn đỏ có chủ ý, thuộc slice khác

Toàn bộ kiểm thử nền còn nhóm đỏ vì màu xanh lá `#047857` trong
CSS và thành phần ngoài bảng màu mẫu 3 một xanh `#003087`
(`dot3422`, `round13-s1`, `round35-s2`, `round35-s4` ba kiểm
thử, `round43-s4`, `round45-s5`, `round46-s5`). Đây là khuyết
điểm trình bày thật hoặc quyết định màu trạng thái thành công
cần slice giao diện/CSS và parent chốt; slice kiểm thử này
không nới khóa để che. Ma trận vẫn 112/112 mục, vòng review
52/100 đang thực hiện, cổng xóa Web MVC chưa mở.
