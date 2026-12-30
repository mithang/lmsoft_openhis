# Vòng 39 S5 web-base-web — accessibility + tiếng Việt có dấu

Nền V2.2 `2ba303b0a`, nhánh `dot-r39-baseweb-s5-a11y`, worktree
`~/workspace/wt-r39-baseweb-s5`. Không merge/push, không đụng
HO71, không sửa `globals.css` (slice khác phụ trách) — mọi sửa
ở component/trang trong `nextjs/apps/web-base-web`.

## 1. Planning

Rà toàn bộ `src` (159 tệp ts/tsx) theo WCAG 2.2 AA: đích chạm
<44px, thiếu label/aria, tương phản thấp, chuỗi hiển thị thiếu
dấu hoặc CJK. Kết quả phần đã đúng: 0 ký tự CJK, 0 chuỗi hiển
thị thiếu dấu (quét từ điển tiếng Việt không dấu trên chuỗi
hiển thị), mọi `input/select/textarea` có label bọc/htmlFor
hoặc aria-label, mọi nút/liên kết/summary ≥44px (hộp kiểm
20px nằm trong label ≥44px), màu chữ chính/phụ/placeholder đều
đạt AA trên nền trắng, thứ tự tiêu đề không nhảy cấp, không
`div/span` bấm được, không tabIndex dương.

Điểm thật còn lại và quyết định senior tự duyệt:

1. Trạng thái `aria-disabled` làm mờ `opacity-50/60` ở 14 điểm
   (nút phân trang biên, nút đang bận, hộp kiểm khóa): chữ
   `#003087` hoặc trắng trên nền `#003087` pha trên nền trắng
   chỉ còn 2,92:1 (50%) / 3,82:1 (60%), dưới AA 4,5:1 cho chữ
   thường. Nút vẫn nhận tiêu điểm và đọc được bằng trình đọc
   màn hình nhưng người thị lực kém không đọc được chữ. Nâng
   lên `opacity-70` = 5,08:1 đạt AA, vẫn phân biệt trạng thái
   khóa nhờ cursor-not-allowed và chữ trạng thái ("Đang…",
   nhãn biên). Một lớp `disabled:opacity-60` chết trên ô đổi
   mật khẩu cũng đồng bộ 70.
2. Chữ 11px ở 6 điểm: huy hiệu "Đang xem", "Cổng quản trị",
   số mục trong menu (Shell), huy hiệu trang chủ, nhãn trục
   biểu đồ số người khám (fontSize 11). Nâng tối thiểu 12px
   (`text-xs` / fontSize 12).
3. Breadcrumb mục đang xem dùng `truncate`: tên trang dài bị
   cắt trên điện thoại, thuộc tính title không thay được chữ
   nhìn thấy. Bỏ truncate, cho xuống dòng `break-words`.
4. Nhấn Escape đóng danh mục điều hướng khi tiêu điểm đang ở
   liên kết trong danh mục: phần tử bị ẩn nên tiêu điểm rơi về
   body. Trả tiêu điểm về `summary` của chính danh mục vừa
   đóng; tiêu điểm ngoài danh mục không bị cướp; bấm ra ngoài
   giữ nguyên hành vi cũ.
5. Liên kết "Mở trang đăng nhập chung" mở thẻ mới
   (`target="_blank"`) không báo trước trong tên truy cập.
   Thêm chữ sr-only "(mở trong thẻ mới)".
6. Hai khung lỗi (`FormulationUsageLink`, `UserDetailClient`)
   mang `aria-label` trên div generic — tên bị cấm theo ARIA
   nên trình đọc màn hình bỏ qua khi khung nhận tiêu điểm.
   Thêm `role="group"` để nhãn có hiệu lực.
7. Ô số/chỉ-chữ-số/thập phân của lưới CRUD dùng chung
   (`BaseCrudClient`) chưa khai `inputMode`, điện thoại mở bàn
   phím chữ. Khai `numeric` cho digitsOnly, `decimal` cho
   decimalOnly/type number.

Không đổi API, nghiệp vụ, data-testid, điều kiện khóa hay
đích chạm; mọi chữ mới đều tiếng Việt có dấu.

## 2. Review kế hoạch

Phạm vi 12 tệp mã + 1 test guard mới + cập nhật tương đương 5
khóa cũ khóa chuỗi `opacity-50/60`/`text-[11px]`/Escape
(round19-s3b, round25-s4b, round28-s4, round29-s3,
round36-s2) — chỉ đổi chuỗi kỳ vọng theo mức/hành vi mới,
không nới điều kiện chặn nào. Kèm sửa regex CJK viết bằng ký
tự CJK thật trong test vòng 38 S5 (đỏ sẵn trên nền vì khóa
round19-s4 quét CJK toàn ứng dụng) sang escape `\u3400-\u9fff`
tương đương, và test mới cũng dùng escape để không tự kích
hoạt khóa đó. Không đụng `globals.css`.

## 3. Development

Như mục 1: 26 điểm sửa (14 opacity, 6 cỡ chữ, 1 breadcrumb,
1 Escape trả tiêu điểm, 1 cảnh báo thẻ mới, 2 role group,
1 inputMode phủ mọi trường số của lưới CRUD).

## 4. Testing

Test guard `tests/unit/round39-s5-a11y.test.ts` viết trước:
đỏ 7/10 trước khi sửa (3 đạt sẵn: căn cứ tương phản, 0 CJK,
0 thiếu dấu), xanh sau khi sửa cùng 4 khóa cũ đã cập nhật.
Không build, không đăng nhập, không POST thật trong slice;
kiểm live thuộc web-checker của vòng.

## 5. Review kết quả

Test guard quét lại toàn `src`: không còn
`aria-disabled:opacity-50/60`, `text-[11px]`, `fontSize="11"`,
div generic mang aria-label, ký tự CJK hay cụm thiếu dấu
thường gặp; đếm đủ 13 `aria-disabled:opacity-70` + 1
`disabled:opacity-70`. Residual trung thực: chưa kiểm bằng
trình đọc màn hình thật (NVDA/VoiceOver/Orca không có trong
VM) và chưa kiểm live. Web-checker cần xác nhận bằng bàn phím
thật: Escape trong danh mục trả tiêu điểm về summary, nút
phân trang biên đọc rõ chữ ở mức mờ 70, breadcrumb tên dài
xuống dòng không tràn ngang trên điện thoại, liên kết đăng
nhập chung nghe được "(mở trong thẻ mới)".

## 6. Publishing

Worker chỉ commit trên nhánh `dot-r39-baseweb-s5-a11y`;
parent verify, merge, push và xóa nhánh.
