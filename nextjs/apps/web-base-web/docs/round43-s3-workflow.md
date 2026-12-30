# Vòng 43 — CSS trang chủ web-base-web (slice 3)

- Nền: `a3111ee05` trên `V2.2`, branch
  `dot-r43-baseweb-s3-css`, worktree riêng
  `../lmsoft_openhis-wt-r43-s3`. Worktree checkout toàn bộ cây
  mã bị lỗi hết hạn mức đĩa (disk quota) ở các ảnh chụp của
  cổng khác, nên worktree được tạo dạng sparse chỉ gồm
  `nextjs/apps/web-base-web` và `nextjs/packages`; branch và nền
  không đổi.
- Phạm vi duy nhất của slice 3: `src/app/globals.css`, guard
  `tests/unit/round43-s3-css.test.ts` và tài liệu này
  `docs/round43-s3-workflow.md`. Không sửa component, không đổi
  tên class đang dùng, không đăng nhập, không dựng bản dựng,
  không tự hợp nhất (merge), không tự đẩy mã (push), không xóa
  Web MVC và không đụng cây HO71.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.
- Tách bạch hai con số: ma trận **112/112 mục** PASS live là số
  mục chức năng; vòng review **43/100** là số vòng. Slice này
  không tự nâng mục nào và không tự tính vòng.

## 1. Planning (kế hoạch)

Tiêu chí rà soát CSS trang chủ theo mẫu 3 đã chốt (tham chiếu
hệ thống bệnh viện thật NHS/TrakCare, người dùng đã chọn):
trắng chủ đạo, một xanh biển duy nhất `#003087`, không chuyển
màu (gradient), không thẻ nhiều màu, không bóng nặng, không bo
góc lớn, bảng trắng đầu xám nhạt, nội dung trải hết màn hình
không gom giữa, tương phản AA, ngoặc CSS cân bằng và chú thích
không đóng sớm. Màu trạng thái thành công/cảnh báo/nguy hiểm
giữ nguyên vì luôn kèm chữ, không phải màu thương hiệu.

## 2. Review (rà soát kế hoạch)

Senior tự phê duyệt, ghi tại đây để parent đọc lại:

1. Chỉ sửa ở lớp mẫu 3 cuối tệp `globals.css` (lớp thắng khi
   hiển thị) và một chú thích cũ đã sai lệch, không đổi tên
   class, không thêm màu hex mới vào lớp cuối.
2. Hai lỗi thật nhỏ được xác nhận trên cây mã tại nền:
   - Bảng trang chủ dùng AppTable của gói ui-web với
     `text-slate-700` ở đầu bảng, `text-slate-800` ở ô,
     `border-slate-100` ở viền dòng và `hover:bg-slate-50` khi
     di chuột; lớp cuối trước đây chỉ nhuộm slate-500/600/900,
     `border-slate-200` và hover slate-100 nên bốn utility kia
     giữ xám xanh slate riêng, lệch bộ trắng/xám mẫu 3.
   - Dải giới thiệu `.his-home-hero` nay nền trắng ở lớp cuối,
     nhưng chấm trạng thái trong dải vẫn xanh lá/vàng rất nhạt
     vốn dành cho nền xanh đậm, chỉ khoảng 1,52:1 và 1,44:1
     trên trắng nên gần như không thấy.
3. Phần còn lại đã đúng tiêu chí tại nền và không sửa: không
   hàm chuyển màu nào trong tệp, ngoặc 419 cặp cân bằng, chú
   thích mở/đóng bằng nhau, bảng trắng đầu `#e8edee` chữ
   `#212b32`, vùng chứa `width: 100%` với `max-width: none`,
   bo góc lớp cuối tối đa 4px, bóng thẻ bị bỏ.

## 3. Development (thực hiện)

- `src/app/globals.css`:
  - Lớp cuối nhuộm thêm `hover:bg-slate-50` về nền di chuột
    `#f0f4f5`, `border-slate-100` về viền `#d8dde0`, và
    `text-slate-700`/`text-slate-800` về chữ `#212b32` cùng
    `text-slate-900`. Selector `aside .text-slate-800` có độ
    ưu tiên cao hơn nên chữ sáng trên thanh bên nền đậm và
    ngoại lệ nút phiên nền trắng giữ nguyên.
  - Chấm trạng thái trong dải giới thiệu trắng trả về token
    trạng thái sẵn có `--his-success` (trên trắng 5,48:1) và
    `--his-warning` (trên trắng 7,09:1), khai cảnh báo sau để
    thắng khi chấm mang cả hai class; chấm trong thanh
    bên/thanh trên nền xanh đậm giữ màu sáng như cũ.
  - Chú thích cũ ghi slate-700/800 giữ nguyên được cập nhật
    theo quyết định vòng này để tài liệu trong mã không mâu
    thuẫn với khai báo thật.
- `tests/unit/round43-s3-css.test.ts`: guard khóa ngoặc/chú
  thích toàn vẹn, không chuyển màu, đúng bộ hex lớp cuối,
  bốn utility slate của bảng trang chủ, chấm trạng thái dải
  trắng kèm tương phản tính trực tiếp, trải hết màn hình, bo
  góc nhỏ, không bóng nặng và tương phản AA.
- Toàn bộ nội dung mới viết tiếng Việt đầy đủ dấu; tên class,
  mã màu và tên tệp giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy targeted guard mới bằng vitest trong worktree slice 3,
  dùng `node_modules` sẵn có của cây chính qua symlink không
  commit nếu cần; không đăng nhập, không dựng bản dựng, không
  kiểm tra trực tiếp trong slice này. Kết quả số kiểm thử đạt
  ghi trong báo cáo của slice cho parent, không ghi trước kết
  quả chưa chạy vào tài liệu.
- Đọc lại diff để bảo đảm chỉ ba tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không ký tự CJK và không khoảng
  trắng thừa cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Thay đổi chỉ gồm hai nhóm khai báo nhỏ ở lớp cuối và chú
  thích kèm theo; không thêm màu thương hiệu, không đổi bố
  cục, kích thước hay tên class nên không gây tràn ngang và
  không ảnh hưởng logic, dữ liệu hay giao diện lập trình.
- Residual giữ nguyên, không bị che: cổng xóa Web MVC chưa mở
  vì mới vòng 43/100 và parent chưa kiểm chứng để phê duyệt;
  cột `Name` varchar GBK chờ quyết định migration `nvarchar`
  cho production; tên cơ sở demo còn ký tự CJK chờ tên bệnh
  viện thật; kiểm tra trực tiếp, ảnh chụp desktop/mobile và
  phiên đăng nhập của vòng 43 là việc của web-checker/parent,
  slice này chưa kiểm nên không ghi thành PASS.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r43-baseweb-s3-css` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp
  nhất theo quy trình chung.
- Rủi ro hợp nhất thấp: một tệp CSS dùng chung có thể xung đột
  nếu slice song song cùng sửa `globals.css`; guard mới và tài
  liệu mới chỉ xung đột nếu trùng tên tệp.
