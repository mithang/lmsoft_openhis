# Vòng 43 S1 — Trang chủ web-base-web theo mẫu 3

Nền: V2.2 `a3111ee05`, branch `dot-r43-baseweb-s1-home`, worktree
`~/workspace/lmsoft_openhis-wt-r43-s1`. Chỉ sửa 3 file được giao:
`src/app/page.tsx`, `tests/unit/round43-s1-home.test.ts`,
`docs/round43-s1-workflow.md`. Không đụng Shell.tsx/globals.css/HO71,
không merge/push (parent xử lý).

## 1. Planning

Rà 13 chỗ hiển thị của trang chủ so với mẫu 3 user đã chọn (thanh
trên xanh đậm + menu ngang ở Shell ngoài slice; nội dung full màn
hình không gom giữa; trắng trong nghiêm túc; một xanh `#003087`,
đỏ chỉ cho lỗi; tiếng Việt có dấu; dữ liệu thật, không nút giả):

1. Hero: eyebrow, tiêu đề, lời chào, đoạn giới thiệu.
2. Pill trạng thái kết nối 5 nguồn.
3. Lối tắt truy cập nhanh 4 mục.
4. Thẻ chỉ số 4 mục (tổ chức, khoa, người dùng, ứng dụng).
5. Banner lỗi khi có nguồn chưa kết nối.
6. Biểu đồ số lượng người khám 12 tháng.
7. Nhóm danh mục quản trị (4 nhóm, 32 mục).
8. Bảng trạng thái kết nối 5 nguồn.
9. Giới thiệu dữ liệu tham chiếu + số dạng bào chế.
10. Cảnh báo chưa tải được dạng bào chế.
11. Cảnh báo chưa tải được cách dùng thuốc.
12. Ô tìm kiếm + bảng cách dùng thuốc.
13. Phân trang cách dùng thuốc.

## 2. Review (senior tự approve)

Trang chủ đã đúng mẫu 3 từ vòng 35–37: `w-full max-w-none`, không
`mx-auto`/max-w gom giữa, không gradient/bóng, palette trắng/xám +
một xanh, tiêu đề mục vạch nhấn trái, trạng thái kèm chấm + chữ
(không chỉ màu), số liệu thật và lỗi ghi "Chưa kết nối" thay vì 0
giả. Không thiết kế lại; chỉ sửa lỗi thật nhỏ tìm thấy khi rà:

1. **Tìm kiếm không gấp dấu**: lọc cách dùng thuốc chỉ
   `toLowerCase()`, gõ "uong" không khớp "Uống" trong khi API
   drug-usage đã gấp dấu. Sửa: `foldSearchText` từ
   `@his-next/i18n` (đã có sẵn, web-cis/web-pds đang dùng) gấp cả
   từ khóa lẫn dòng dữ liệu; chữ hiển thị giữ nguyên dấu.
2. **Số thô ở bảng trạng thái**: cột chi tiết hiện `1234 người
   dùng` trong khi thẻ chỉ số hiện `1.234`. Sửa: cả 5 chi tiết qua
   `formatNumber`. Kèm theo, trường `unlock` (hướng dẫn xử lý khi
   lỗi) khai từ trước mà không hiển thị ở đâu, trong khi banner
   hứa "xem chi tiết bên dưới" — nay ghép hướng dẫn vào cột chi
   tiết khi nguồn lỗi.
3. **Hover vô hình**: mục danh mục `hover:bg-white` trên thẻ
   trắng nên di chuột không thấy phản hồi. Sửa:
   `hover:bg-[#F0F4F5]` như nút phụ khác trên trang.
4. **"Chưa kết nối" tô xanh**: giá trị thẻ chỉ số khi mất kết nối
   dùng cùng xanh `#003087` như số thật. Sửa: đỏ `text-red-700`
   khớp nhãn trạng thái và chấm đỏ bên dưới.
5. **Lời chào trống/lặp mã**: thiếu tên hiển thị thì hiện
   "Xin chào (mã)" trống tên; tên rơi về mã thì mã lặp hai lần.
   Sửa: chào bằng tên hoặc mã đúng một lần; không có cả hai thì
   bỏ lời chào, giữ câu giới thiệu cổng.
6. **Phân trang**: nhãn "Trang x/y" gắn `aria-current="page"` dù
   không phải liên kết; liên kết trang trước/sau luôn gắn `q=`
   rỗng khi không lọc. Sửa: bỏ `aria-current`, chỉ gắn `q` khi có
   từ khóa.

Không bịa dữ liệu, không thêm nút; mọi liên kết giữ nguyên đích
thật. Logic tải dữ liệu, kẹp trang, HARD-BAN
`Home/GetNewFieldUniqueValue` giữ nguyên.

## 3. Development

Chỉ `src/app/page.tsx` (+35/−15 dòng): import `foldSearchText`,
lọc gấp dấu, `formatNumber` cho 5 chi tiết trạng thái, ghép
`unlock` khi lỗi, hover xám nhạt, màu giá trị thẻ theo trạng thái,
lời chào một lần, URL phân trang không `q` rỗng.

## 4. Testing

Test targeted của slice: `tests/unit/round43-s1-home.test.ts`
(7 test): đủ 13 chỗ hiển thị + full màn hình + không
gradient/bóng/nút giả; palette chỉ xanh/trắng/xám/đỏ lỗi và không
còn `hover:bg-white`; tìm kiếm gấp dấu hai phía; số qua
`formatNumber`, không 0 giả, `unlock` được hiển thị, màu thẻ mất
kết nối đỏ; lời chào không trống/lặp; 32 mục danh mục href duy
nhất + 4 lối tắt; phân trang không `aria-current`/`q` rỗng và vẫn
kẹp trang cuối. Chạy kèm `round36-s4-home.test.ts` để chắc không
hồi quy trang chủ. `tsc --noEmit` toàn app còn 5 lỗi TS2305 có sẵn
trên nền ở `tests/unit/round42-s1-tree-selector-schema.test.ts`
(không thuộc slice này, không lỗi nào ở `page.tsx`/test vòng 43).

## 5. Review sau sửa

- Diff chỉ nằm trong 3 file được giao; không đổi Shell/globals,
  không đổi API/session/DB.
- `foldSearchText` đã export từ `@his-next/i18n` (dist có khai
  báo) và đang được web-cis/web-pds dùng — không thêm phụ thuộc.
- Chuỗi tiếng Việt mới trong comment/test/docs đều có dấu; không
  thêm chuỗi hiển thị mới ngoài câu giới thiệu cổng sẵn có.

## 6. Publishing

Commit local trên `dot-r43-baseweb-s1-home` cho parent verify/
merge/push; worker không merge/push. Live-check trang chủ sau
merge thuộc web-checker/parent (worker không đăng nhập, không
build để tiết kiệm RAM/đĩa).

## Lỗi còn lại / ngoài slice

- Eyebrow "Viet HIS" không dấu là thương hiệu dùng khắp portal
  (login, layout, các trang danh mục) — giữ nguyên, đổi phải đổi
  đồng bộ ngoài slice này.
- Cột "Nguồn dữ liệu" cả 5 dòng đều "Hệ thống gốc" (không lộ tên
  endpoint thật) — trung thực nhưng ít thông tin; giữ nguyên.
- Thẻ chỉ số mất kết nối vẫn lặp "Chưa kết nối" ở giá trị lớn và
  nhãn nhỏ — cố ý giữ để đọc rõ trạng thái, nay cùng màu đỏ.
- Nội bộ biểu đồ (`VisitNumChart`) và Shell/menu ngang thuộc slice
  khác; slice này chỉ xác nhận chỗ hiển thị trên trang chủ.
- Lần tạo worktree đầu tiên lỗi "Disk quota exceeded" khi checkout
  (branch đã tạo, worktree bị dọn); tạo lại worktree từ branch sẵn
  có thành công, cây sạch ở `a3111ee05`. Parent lưu ý quota đĩa
  khi mở nhiều worktree song song.
