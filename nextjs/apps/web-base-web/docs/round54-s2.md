# Vòng 54 S2 — trang chủ/hero/brand web-base-web

- Nền: `2aba93792` trên `V2.2`, branch `dot-r54-baseweb-s2`,
  worktree riêng `~/workspace/wt-r54-s2`.
- Phạm vi duy nhất: `src/app` + components phần trang chủ/hero/
  brand, không `Shell.tsx`, không `globals.css`. Không hợp nhất
  (merge), không đẩy mã (push), không đụng cây HO71, không
  commit symlink hay `.env.local`. Mọi chữ hiển thị tiếng Việt
  có dấu đầy đủ.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing (commit branch
  để parent kiểm chứng; parent mới merge/push).

## 1. Planning (kế hoạch)

Rà ba trục trên trang chủ (`src/app/page.tsx`), trang giới
thiệu/brand (`src/app/gioi-thieu/page.tsx`), khung thương hiệu
(`src/app/layout.tsx`, `src/app/manifest.ts`, `src/app/icon.svg`)
và component trang chủ `VisitNumChart`/`Mau3Alert`:

1. Tràn chữ: chuỗi dài không khoảng trắng (tên người dùng),
   huy hiệu/thẻ trên màn hình hẹp và khi phóng to, chữ dính
   nhau do JSX cắt khoảng trắng.
2. Tương phản: tính tỉ lệ WCAG của mọi màu chữ hero/brand trên
   nền trắng/xám nhạt, một xanh biển đậm `#003087` duy nhất.
3. Full màn hình: không `mx-auto`, không giới hạn cột nội dung
   `max-w-sm…7xl`, nội dung trải hết chiều ngang.

## 2. Review (rà soát trước khi sửa)

- **Lỗi thật — chữ dính ở hero trang chủ:** biểu thức lời chào
  kết thúc `...cổng quản trị dữ liệu cơ sở.` rồi xuống dòng mới
  tới câu `Danh mục điều hướng gồm...`. JSX cắt khoảng trắng
  chứa xuống dòng giữa biểu thức và chữ, nên trình duyệt hiện
  dính `cơ sở.Danh mục` (thiếu khoảng trắng giữa hai câu).
- **Nguy cơ tràn/clip:** đoạn lời chào và tên người dùng
  (`<strong>`) không có `break-words` trong header
  `overflow-hidden` — tên dài không khoảng trắng bị tràn và bị
  cắt; huy hiệu trạng thái kết nối `inline-flex` thiếu
  `max-w-full`; ghi chú thẻ chỉ số thiếu `break-words`.
- **Trang giới thiệu:** huy hiệu đầu trang và ba huy hiệu điểm
  chính thiếu `break-words` (hai trong ba thiếu cả `max-w-full`),
  thẻ nội dung thiếu `min-w-0`, tiêu đề/nội dung thẻ và ghi chú
  cuối trang (con flex) thiếu `break-words`/`min-w-0`.
- **Tương phản (đo trên nền trắng):** `#003087` 11,85:1;
  `#1F2A33` 14,61:1; `#42525E` 8,08:1; `#5A6B76` 5,53:1 (trên
  xám nhạt `#F0F4F5` là 4,99:1); đỏ lỗi `#B91C1C` 6,47:1;
  trắng trên `#003087` 11,85:1 — mọi chữ thường đạt AA ≥ 4,5:1.
  Viền điều khiển `#768692` đạt 3,75:1 ≥ 3:1 phi chữ. Viền thẻ
  trang trí `#D0D7DE` (1,45:1) không mang thông tin nên không
  thuộc diện tương phản bắt buộc; trạng thái luôn có chữ kèm
  chấm màu, không chỉ dựa vào màu.
- **Full màn hình:** header trang chủ/giới thiệu `w-full
  max-w-none`, thân trang `w-full bg-white`, không `mx-auto`,
  không giới hạn cột — đúng mẫu 3, không sửa.
- **Thương hiệu đồng bộ:** `themeColor`/`theme_color`/`icon.svg`
  cùng xanh `#003087` + trắng `#FFFFFF`, không chuyển màu,
  không thẻ nhiều màu — không sửa.

## 3. Development (sửa lỗi thật nhỏ)

- `src/app/page.tsx`: thêm khoảng trắng tường minh `{' '}` sau
  biểu thức lời chào (hết dính `cơ sở.Danh mục`);
  `break-words` cho đoạn lời chào, tên người dùng, dòng thương
  hiệu và ghi chú thẻ chỉ số; huy hiệu trạng thái thêm
  `max-w-full break-words`.
- `src/app/gioi-thieu/page.tsx`: huy hiệu đầu trang + ba huy
  hiệu điểm chính thêm `max-w-full break-words`; thẻ nội dung
  thêm `min-w-0`, tiêu đề/nội dung thẻ thêm `break-words`; ghi
  chú cuối trang thêm `min-w-0 break-words`.
- Không đổi dữ liệu, logic, route, nhãn truy cập, màu sắc hay
  chữ hiển thị nào khác.

## 4. Testing (kiểm thử)

- Guard mới `tests/unit/round54-s2-home-hero-brand.test.ts`
  (4 kiểm thử): khoảng trắng tường minh sau lời chào và cấm
  mẫu dính chữ cũ; `break-words`/`min-w-0`/`max-w-full` ở hero
  và trang giới thiệu; full màn hình (không `mx-auto`, không
  giới hạn cột, không chuyển màu); tương phản AA tính trực
  tiếp từ mã màu và đồng bộ thương hiệu `#003087`/trắng giữa
  layout, manifest và biểu tượng.
- Kết quả chạy thật trong worktree (vitest): guard vòng 54
  **4/4 PASS**; chạy kèm các guard liên quan trang chủ/bảng màu
  (`round43-s1-home`, `round50-s2-ui`,
  `round53-s3-mau3-palette`) tổng **23/23 PASS**, 4 tệp.
- Chưa chạy build nặng và chưa kiểm trực tiếp trên trình duyệt
  trong slice này (RAM máy hạn chế, việc kiểm live thuộc
  web-checker/parent); không tự nâng PASS live từ kiểm thử
  tĩnh này.

## 5. Review (rà soát lại sau sửa)

- Diff chỉ chạm hai tệp trong phạm vi (`src/app/page.tsx`,
  `src/app/gioi-thieu/page.tsx`) + guard + tài liệu này; không
  `Shell.tsx`, không `globals.css`, không symlink, không
  `.env.local`.
- Ma trận mục và số vòng báo cáo tách bạch: slice này không tự
  thay đổi số mục của ma trận, chỉ là một slice của vòng review
  54 hướng tới 100 vòng; parent kiểm chứng trước khi chốt.

## 6. Publishing (xuất bản)

Commit trên branch `dot-r54-baseweb-s2` và báo hash cho parent.
Không merge, không push — parent kiểm chứng, hợp nhất và đẩy
mã theo quy trình chung.
