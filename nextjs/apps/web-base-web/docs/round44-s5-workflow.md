# Vòng 44 — S5 CSS mẫu 3 web-base-web

- Nền: `46e4dcb29` trên `V2.2`, branch
  `dot-r44-baseweb-s5-css`, worktree duy nhất
  `~/workspace/wt-r44-s5-css`.
- Phạm vi duy nhất của slice S5:
  `src/app/globals.css`,
  `tests/unit/round44-s5-css.test.ts` và tài liệu này.
  Không sửa component, logic, API hay dữ liệu; không đăng
  nhập, không dựng bản dựng, không tự hợp nhất (merge),
  không tự đẩy mã (push), không đụng cây HO71.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.
- Hai con số báo cáo tách bạch: ma trận mục giữ nguyên
  **112/112 mục** PASS live (slice này không tự nâng mục
  nào); vòng review là **44/100**, không thay thế số mục.
  Cổng xóa Web MVC chưa mở (chưa đủ 100 vòng review thật và
  parent chưa kiểm chứng để phê duyệt).

## 1. Planning (kế hoạch)

Review CSS mẫu 3 trong `globals.css` theo các trục được
giao: thanh trên xanh đậm `#003087`, menu ngang, không thanh
bên, nội dung trải hết màn hình, trắng trong nghiêm túc, một
màu xanh, không chuyển màu; tiêu điểm bàn phím của điều
khiển biểu mẫu rõ; chiều cao tối thiểu của ô nhập, ô chọn,
vùng chữ và nút; bảng trắng đầu xám nhạt; trạng thái lỗi và
trạng thái tắt đạt tương phản AA; điện thoại 390px không
tràn ngang, bảng rộng cuộn trong khung chứa; giảm chuyển
động; ngoặc nhọn cân bằng và chú thích đóng đúng. Chỉ sửa
khiếm khuyết thật chứng minh được, sửa tối thiểu ở lớp cuối
tệp, kèm test khóa đọc CSS.

## 2. Review (rà soát, senior tự duyệt)

Đã đúng, giữ nguyên và khóa bằng test:

- Thanh trên `.his-topbar` nền `#003087` phẳng, menu ngang
  `.his-menubar` trắng, nội dung `.his-main` trải hết màn
  hình (`max-width: none`), toàn tệp không hàm chuyển màu
  nào, một xanh duy nhất cho thương hiệu, nút chính, liên
  kết và tiêu điểm.
- Tiêu điểm bàn phím: viền 3px `#003087` trên nền sáng,
  vàng `#ffdd00` trên thanh đậm (8,80:1), đều trên ngưỡng
  3:1 của thành phần giao diện.
- Bảng nền trắng, đầu bảng xám nhạt `#e8edee`, chữ
  `#212b32` đạt 12,21:1, liên kết đầu bảng `#003087` đạt
  AA trên xám nhạt.
- Ô nhập tắt: chữ phụ `#4c6272` trên nền `#f0f4f5` đạt
  5,75:1. Nút tắt qua lớp tiện ích mờ 0,7 đạt khoảng
  5,17:1. Chữ lỗi đỏ đậm đạt 6,47:1 trên trắng.
- Khung cắt tràn ngang, khung cuộn bảng họ CRUD và
  `.his-table-wrap` đã có cuộn ngang trong khung chứa.
- Ngoặc nhọn và chú thích toàn tệp cân bằng trước khi sửa.

Bốn khiếm khuyết thật ở lớp nền:

1. Chỉ nút và ô nhập họ `his-` có chiều cao tối thiểu
   44px; điều khiển thường của component không được bảo
   đảm ở lớp nền.
2. Nút họ `his-` khi tắt mờ 0,55 toàn phần nên chữ chỉ còn
   khoảng 3,43:1 trên nền trang, dưới AA chữ thường 4,5:1.
3. Ô `aria-invalid` chưa có viền lỗi ở lớp nền, phụ thuộc
   hoàn toàn vào lớp tiện ích viền đỏ của component.
4. Giảm chuyển động mới tắt selector họ `his-` và khung,
   chưa tắt lớp tiện ích `transition` của component (72
   lượt dùng trong `src`).

## 3. Development (phát triển)

Thêm một lớp vòng 44 ở cuối `globals.css`, sửa tối thiểu:

1. Điều khiển thường trong `main` (nút, ô nhập trừ ô tích,
   ô chọn tròn, ô ẩn, thanh trượt, ô màu; ô chọn; vùng
   chữ) và nút trên thanh trên cao tối thiểu 44px, không
   vượt khung chứa; ô nhập, ô chọn và vùng chữ có
   `min-width: 0` để co trong khung điện thoại 390px. Bọc
   `:where` để lớp tiện ích chiều cao chủ đích tại chỗ vẫn
   thắng.
2. Nút họ `his-` khi tắt bỏ mờ toàn phần, chuyển sang xám
   mẫu 3: chữ phụ `#4c6272` trên nền `#f0f4f5` đạt 5,75:1,
   nút chính tắt trên nền `#e8edee` đạt 5,39:1, viền điều
   khiển `#768692`, giữ con trỏ cấm.
3. Ô `aria-invalid='true'` nhận viền đỏ đậm qua token sẵn
   có `--his-danger` (6,47:1 trên trắng), không thêm màu
   mới vào lớp cuối để không phá khóa tập màu vòng 43.
4. Bảng rộng cuộn ngang trong `.his-table-wrap` và khung
   `overflow-x-auto` trong `main`, không đẩy trang tràn
   ngang; bề rộng tối thiểu của bảng nằm trong khung cuộn.
5. Giảm chuyển động tắt cả chuyển động và hoạt hình từ lớp
   tiện ích của component, giữ nguyên trạng thái hiển thị
   cuối.

## 4. Testing (kiểm thử)

- Test mới `tests/unit/round44-s5-css.test.ts` (9 test,
  tên tiếng Việt có dấu) viết trước: đỏ 6/9 trên nền chưa
  sửa, xanh 9/9 sau khi sửa. Test khóa ngoặc và chú thích,
  một xanh không chuyển màu, bảng trắng đầu xám nhạt, tiêu
  điểm 3px, chiều cao tối thiểu 44px, viền lỗi, nút tắt
  không mờ dưới AA, khung cuộn bảng và giảm chuyển động,
  kèm đo tương phản trực tiếp trong test.
- Chạy kèm test CSS liên quan để chống hồi quy:
  `round43-s3-css`, `round40-s3b-gray-token`,
  `round35-s1-shell-mau3` cùng test mới đạt 26/26. Lần
  chạy đầu lộ hai va chạm với khóa vòng 43 (màu đỏ mới và
  `max-width` dạng số ở lớp cuối), đã xử lý bằng token
  `--his-danger` sẵn có và `calc(100%)` cùng hiệu lực.
- Không dựng bản dựng, không đăng nhập theo phạm vi slice;
  kiểm chứng trực tiếp trên web thật thuộc web-checker của
  vòng.

## 5. Review (rà soát lại)

- Chỉ ba tệp trong phạm vi thay đổi; không tệp nào khác,
  không `node_modules`, không `.env.local` vào commit.
- Lớp mới đặt cuối tệp, thắng lớp trước cùng độ ưu tiên;
  selector hẹp trong `main`, thanh trên và họ `his-`,
  không đổi tên class, không đụng logic hay dữ liệu.
- Mọi số tương phản ghi trong chú thích và tài liệu đều đo
  lại bằng công thức độ sáng tương đối WCAG, gồm số đã sửa
  5,39:1 cho nút chính tắt.

## 6. Publishing (phát hành)

Một commit duy nhất trên branch `dot-r44-baseweb-s5-css`
gửi parent kiểm chứng, hợp nhất và đẩy mã. Slice không tự
hợp nhất, không tự đẩy mã, không xóa Web MVC.
