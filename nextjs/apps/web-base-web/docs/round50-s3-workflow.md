# Vòng 50 — slice S3 accessibility web-base-web

- Nền: `6c9583fc8` trên `V2.2`, branch
  `dot-r50-baseweb-s3-a11y`, worktree riêng `~/workspace/wt-r50-s3`.
- Phạm vi duy nhất: a11y (aria-label/focus/contrast/đích chạm
  ≥44px) trong `src/app/**` (không Shell, không `globals.css`),
  guard `tests/unit/round50-s3-a11y.test.ts` và tài liệu này.
  Không merge/push, không build, không đụng HO71.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.

## 1. Planning

Rà toàn bộ 52 tệp `.tsx` trong `src/app`: phần tử tương tác
(nút/liên kết/ô nhập/ô chọn/summary), `focus-visible`,
`aria-label`, màu chữ/nền, đích chạm. Kết quả: nhãn và đích
chạm ≥44px đã đạt, chữ mẫu 3 đạt AA; còn đúng một họ lỗi thật
là residual vòng 42 S4 đã ghi rõ — trang chủ `src/app/page.tsx`
còn 13 chỗ liên kết/nút chỉ có `focus-visible:outline-none`
kèm ring (bóng hộp): truy cập nhanh, thẻ chỉ số, liên kết cảnh
báo kết nối, liên kết nhóm danh mục, nút tìm kiếm/xóa từ khóa
và liên kết phân trang cách dùng thuốc. Ở chế độ forced-colors
(Windows High Contrast) bóng bị hệ thống bỏ và `outline-none`
của Tailwind (độ đặc hiệu 0,2,0) thắng quy tắc
`html body :focus-visible` outline Highlight trong
`globals.css` (0,1,2), nên tiêu điểm biến mất hoàn toàn khi đi
bàn phím trên trang chủ.

## 2. Review kế hoạch

Senior tự duyệt: chỉ đổi trình bày tiêu điểm, không đổi
API/nghiệp vụ/`data-testid`/điều hướng/nhãn. Giữ nguyên ring
cũ, thêm outline đặc 2px `#003087` lệch ngoài 2px đúng mẫu
vòng 40/42 đã áp cho components và các màn `src/app` khác.
Khung đích bỏ qua đăng nhập (`tabIndex -1`, `outline-none`
trơn) là chủ đích cũ, không phải control, không đụng. Khóa cũ
`tests/unit/dot3390-baseweb-ocean-shell-home.test.ts` dòng 78
còn khóa nguyên chuỗi `outline-none` của thẻ chỉ số — ngoài
phạm vi slice này, parent cập nhật khóa đó khi hợp nhất như
residual vòng 42 đã ghi (chuỗi mới:
`hover:border-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2`).

## 3. Development

`src/app/page.tsx`: thay cả 13 chỗ
`focus-visible:outline-none focus-visible:ring-2` bằng
`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2`,
kèm chú thích ngắn tại thanh truy cập nhanh. Không tệp mã nào
khác bị sửa.

## 4. Testing

- Guard mới đỏ trước khi sửa (2 fail / 3 pass), xanh sau:
  `round50-s3-a11y` 5/5 — quét toàn `src/app` không còn
  `focus/focus-visible:outline-none` chỉ kèm ring, đúng 13
  control trang chủ khai outline mới và giữ `min-h-[44px]`,
  nhãn phân trang/tìm kiếm giữ nguyên, tương phản outline
  `#003087` trên trắng và `#F0F4F5` vượt ngưỡng phi văn bản
  3:1, chữ trắng trên `#003087` và chữ phụ đạt AA, 0 CJK.
- Chạy kèm `round42-s4-a11y`, `round45-s3-a11y`,
  `round49-s3-a11y`: tổng 4 tệp, 32/32 pass.
- Chạy kèm các guard trang chủ liên quan
  (`round35-s2`, `round36-s4`, `round43-s1`, `round49-s2`,
  `round19-s2`): pass; riêng `dot3390` fail đúng 1 assertion
  khóa chuỗi cũ nêu ở mục 2, chờ parent cập nhật khi hợp nhất.
- Không build, không đăng nhập thật, không POST thật trong
  slice này.

## 5. Review kết quả

Đếm lại bằng chính guard: `src/app` còn 0 chỗ
`focus-visible:outline-none`; trang chủ có đúng 13 chuỗi
outline mới. Residual trung thực: chưa kiểm bằng trình đọc
màn hình thật hay forced-colors thật (không có trong VM) và
chưa kiểm live — web-checker live của vòng cần Tab qua trang
chủ (truy cập nhanh → thẻ chỉ số → nhóm danh mục → tìm kiếm →
phân trang) xác nhận viền tiêu điểm rõ trên desktop và mobile.

## 6. Publishing

Worker chỉ commit trên branch `dot-r50-baseweb-s3-a11y`;
parent verify, cập nhật khóa `dot3390`, merge/push và xóa
branch sau hợp nhất. Ma trận mục và số vòng review báo cáo
tách bạch như thường lệ, slice này không tự nâng mục nào.
