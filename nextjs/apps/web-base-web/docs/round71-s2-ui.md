# Vòng 71 S2 — giao diện mẫu 3 web-base-web (TopOrgsClient, Mau3Alert, Mau3States)

Quy trình bắt buộc: Planning → Review → Development → Testing → Review →
Publishing. Slice này chỉ commit trên branch `dot-r71-baseweb-s2-ui` nền
`01b95e5d2`, không merge/push (Publishing thuộc parent), không đụng
HO71, không đụng `Shell.tsx`, không đăng nhập, không ghi dữ liệu.

## Planning

- Phạm vi được giao: đúng ba tệp `src/components/TopOrgsClient.tsx`,
  `src/components/Mau3Alert.tsx`, `src/components/Mau3States.tsx`; test
  mới `tests/unit/round71-s2-ui.test.ts`, tài liệu này; được cập nhật
  test cũ khóa style của đúng ba tệp này.
- Chuẩn mẫu 3 đã chọn: thanh trên xanh đậm `#003087`, menu ngang, không
  thanh bên; trắng nghiêm túc, một xanh, nội dung hết chiều ngang,
  không gradient/nhiều màu/bóng nặng/bo lớn/viền đứt, đỏ chỉ cho lỗi
  thật, tiếng Việt đủ dấu.

## Review (senior tự duyệt, ghi quyết định)

Kết quả rà soát trên nền `01b95e5d2`:

- Lệch thật còn sót, sửa trong vòng này:
  - Trạng thái rỗng trong bảng (`mau3EmptyTableCls`): hộp rỗng của gói
    dùng chung không tự khai màu chữ nên vạch trái `currentColor` mà
    `globals.css` gắn cho mọi `[role='status']` trong `main` hiện xám
    đậm kế thừa thay vì một xanh; còn cụm giữa dọc `min-h-[160px]`,
    đệm `py-8`, chữ slate ở tiêu đề/mô tả, chưa khai trắng/hết ngang.
  - `Mau3Alert` và hộp tải/lỗi `Mau3States` chưa căn trái tường minh,
    khối chữ trong chưa hết chiều ngang — nơi dùng căn giữa sẽ kéo
    theo hộp trạng thái.
- `TopOrgsClient` không tự khai màu/lớp trình bày, không nền xám tĩnh,
  không căn giữa, không viền đứt, không đỏ trang trí; thừa hưởng lưới
  dùng chung trắng hết ngang từ vòng 35/67/69. Quyết định: giữ nguyên,
  chỉ thêm chú thích rà soát vòng 71, không thêm khung riêng để tránh
  hai khung lồng nhau.
- Xám còn lại đúng chỗ mẫu 3: viền `#d8dde0`/`#d0d7de`, viền nút
  `#768692`, di chuột nút thử lại `#f0f4f5`; đỏ chỉ ở hộp lỗi thật và
  tiêu đề lỗi. Căn giữa còn lại chỉ là nhãn trong nút "Thử lại" 44px
  và vòng quay tải cùng hàng chữ, không phải cụm nội dung.

## Development

- `Mau3States.tsx`: lớp `mau3EmptyTableCls` khai trắng hết chiều
  ngang (`!w-full !min-w-0 !max-w-none !bg-white`), màu chữ hộp ngoài
  một xanh `#003087` để vạch trái đúng một xanh, chữ tiêu đề/mô tả tối
  `#212b32` tường minh hết ngang căn trái, bỏ cụm giữa dọc về
  `!min-h-[96px]` cùng hộp tải, đệm `!py-4`, `!shadow-none`; khóa cũ
  vòng 55 (bỏ biểu tượng, căn trái, đệm ngang, mô tả hết ngang) giữ
  nguyên. Hộp tải/lỗi căn trái tường minh, khối chữ hết ngang, nhãn
  tải `flex-1`.
- `Mau3Alert.tsx`: hộp ngoài căn trái tường minh, tiêu đề và khối nội
  dung hết chiều ngang căn trái; vạch một xanh, đỏ chỉ lỗi thật giữ
  nguyên.
- `TopOrgsClient.tsx`: chỉ chú thích rà soát, không đổi cấu hình lưới.
- Không đổi vai trò `alert`/`status`, câu chữ hiển thị, logic nơi
  dùng, API hay dữ liệu.

Test cũ cập nhật vì chính thay đổi này làm stale (ghi rõ, không nới
lỏng khóa):

- `tests/unit/round56-s3-a11y.test.ts`: chuỗi lớp hộp lỗi thêm căn
  trái tường minh.
- `tests/unit/round60-s2-ui.test.ts`: khối chữ trong `Mau3Alert` hết
  ngang căn trái.

## Testing

- Test mới `tests/unit/round71-s2-ui.test.ts` viết trước, chạy đỏ trên
  nền chưa sửa: 3 failed / 2 passed (TopOrgsClient vốn đạt, khóa không
  gradient/đa sắc vốn đạt); sau khi sửa: 5/5 passed.
- Chạy targeted 27 tệp test liên quan ba tệp (gồm test mới): 184
  passed, 4 failed — cả 4 đỏ sẵn trên nền `01b95e5d2` (đối chiếu bằng
  cách chạy cùng ba tệp trên cây chưa sửa: đúng 4 đỏ đó), vòng này
  không thêm test đỏ nào. Đỏ sẵn: `dot-r22-s3-premium` (2),
  `dot3363-baseweb-premium-coso` (1), `round58-s2-ui` (1) — ngoài
  phạm vi ba tệp vòng 71.
- `tsc --noEmit -p tsconfig.json`: thoát 0, không lỗi.

## Review sau sửa

- Rà lại diff: chỉ ba tệp component được giao, test mới, tài liệu này
  và hai test cũ liệt kê ở trên. Không gradient, không màu lạ, không
  đỏ trang trí, không `text-center`/`mx-auto`/viền đứt, không bóng
  nặng, bo nhỏ `rounded-sm`.
- Tiếng Việt hiển thị giữ nguyên câu chữ có dấu; chú thích, test và
  tài liệu mới viết có dấu đầy đủ.

## Publishing

- Một commit duy nhất trên branch `dot-r71-baseweb-s2-ui` cho parent
  kiểm tra, hợp nhất và đẩy; worker không merge/push, không xóa
  branch, không build.

## Residual trung thực

- Chưa kiểm trực tiếp trên trình duyệt trong slice này (không đăng
  nhập theo phân công): web-checker xác nhận máy tính và điện thoại
  sau khi parent hợp nhất, gồm trạng thái rỗng trong bảng vạch một
  xanh không còn cụm giữa, hộp cảnh báo/tải/lỗi căn trái hết ngang.
- Trạng thái rỗng vẫn do `AppTable`/`EmptyState` của gói dùng chung
  vẽ; lớp `mau3EmptyTableCls` chỉ phủ trình bày tại vùng bọc bảng của
  cổng này, không sửa gói dùng chung (ngoài phạm vi).
- Bốn test đỏ sẵn trên nền liệt kê ở mục Testing, ngoài phạm vi vòng
  này, không sửa tại đây.
