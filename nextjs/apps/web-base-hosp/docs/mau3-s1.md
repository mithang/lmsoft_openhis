# Mẫu 3 — Slice S1 web-base-hosp (khung dùng chung)

Ngày: 30/12/2026. Nền: `be1366ad2`, nhánh `dot-mau3-basehosp-s1`.
User đã chọn **mẫu 3** trong 5 mẫu (nghiên cứu + ảnh mẫu ở
`hidden_files/mau-giao-dien-5/`: thanh trên xanh đậm, menu ngang,
học NHS + TrakCare). Slice S1 chỉ sửa khung dùng chung; các trang
con thuộc slice khác.

## Quy trình

Planning → Review → Development → Testing → Review → Publishing
(quy trình bắt buộc của dự án). Senior tự duyệt thiết kế dưới đây
trước khi code, dựa trên nghiên cứu hệ thật đã có: NHS (xanh +
trắng chủ đạo, nền xám nhạt `#F0F4F5`, chữ `#212B32`, viền
`#D8DDE0`, không gradient/bóng mềm), Epic/Oracle Health/TrakCare
(vùng làm việc trắng trải hết chiều ngang, màu chỉ ở điều hướng/
nút/link/trạng thái), HIS Việt Nam (xanh dương là màu chính duy
nhất trên nền trắng/xám, bảng dày, thanh công cụ rõ).

## Quyết định senior (tự duyệt)

1. **Một xanh đậm duy nhất `#003087`** (xanh NHS đậm) cho thanh
   trên, nút chính, link, menu đang chọn, gạch chân menu, focus.
   Hover nút chính dùng sắc đậm hơn cùng họ `#00215c`. Vàng
   `#FFDD00` chỉ làm vòng focus bàn phím (chuẩn GOV.UK/NHS, tương
   phản cao, không phải màu trang trí). Hổ phách/đỏ đậm chỉ còn ở
   chữ cảnh báo/nguy hiểm vì là tín hiệu an toàn.
2. **Không sidebar.** Thanh trên phẳng chứa thương hiệu "Viet HIS
   — Base HOSP", phụ đề "Hệ thống quản trị bệnh viện", liên kết
   Trang chủ/Thông báo, mã người dùng thật của phiên và Đăng xuất.
   Ngay dưới là menu ngang trắng dính khi cuộn: mục cấp một trải
   ngang (xuống hàng khi chật, không tràn ngang), nhóm thả xuống
   khi hover/focus-within, mục đang chọn chữ xanh đậm + gạch chân
   3px, nhóm chứa mục đang chọn cũng gạch chân. Panel thả xuống ẩn
   bằng `clip-path` + `opacity` (không `display:none`) nên liên
   kết con vẫn nằm trong thứ tự Tab và cây trợ năng; bàn phím tới
   là panel mở.
3. **Full màn hình.** Bỏ `max-w-[1440px] mx-auto` ở Shell và
   `max-w-xl mx-auto` ở thanh đáy điện thoại; nội dung trải hết
   chiều ngang, đệm ngang 16px điện thoại / 24px máy tính. Bảng
   dùng chung `width: 100%`.
4. **Trắng chủ đạo, phẳng.** Nền trang xám nhạt `#F0F4F5`, thẻ/
   bảng/biểu mẫu trắng viền `#D8DDE0` góc 4px, không bóng mềm,
   không gradient, không chip sặc sỡ. Đầu bảng xám rất nhạt
   `#EDF2F3` chữ đen gạch dưới xanh đậm như ảnh mẫu. Badge trạng
   thái và chip mã về trắng/viền xám/chữ đen (chấm xanh đậm; tắt
   thì chấm xám), nguyên văn chữ trạng thái giữ nguyên.
5. **Điện thoại:** menu ngang thu gọn thành nút "Menu điều hướng"
   mở danh sách dọc nhãn đầy đủ (giữ cơ chế disclosure, Escape,
   tự đóng khi đổi trang đã có), thanh đáy 4 mục trắng phẳng, mục
   đang mở chữ xanh + gạch trên 3px. Không tràn ngang.
6. **Giữ nguyên nghiệp vụ:** route, dữ liệu menu theo quyền và
   fallback tối thiểu, `data-testid`, aria-label/aria-current/
   aria-expanded, skip-link, breadcrumb, đăng xuất, vùng bấm
   ≥44px, tiếng Việt có dấu. Chỉ bỏ landmark `aside` sidebar
   (thừa khi menu đã ngang) và trang trí của các đợt trước.

## Phạm vi file

- `src/components/Shell.tsx` — thanh trên + menu ngang + main
  full-width, bỏ sidebar.
- `src/components/DynamicMenuNav.tsx` — trình bày ngang/thả xuống,
  bỏ chip biểu tượng/badge màu (số mục con vẫn đọc cho screen
  reader); logic menu/phiên/banner không đổi.
- `src/components/MobileBottomNav.tsx` — trắng phẳng, full-width.
- `src/components/PremiumDataTable.tsx` — ghi chú mẫu 3 (badge/
  chip trung tính qua globals).
- `src/components/BaseCrudClient.tsx` — nút/ô nhập/bảng/panel
  phẳng mẫu 3, bảng full-width; logic CRUD không đổi.
- `src/app/globals.css` — lớp mẫu 3 cuối file ghi đè token và
  selector dùng chung (đầu bảng, nút, thẻ, badge, chip, phân
  trang, hero/đăng nhập dùng chung).
- `src/app/layout.tsx` — `themeColor` `#003087`.
- `tests/unit/mau3-s1-shell-menu.test.ts` — khóa mẫu 3.
- `docs/mau3-s1.md` — tài liệu này.

## Residual / việc của slice khác và parent

- Trang con còn class Tailwind gradient/màu/bo tròn riêng (hero
  trang chủ, thẻ KPI, form từng trang…) thuộc các slice mẫu 3
  khác; lớp globals chỉ ghi đè selector dùng chung.
- Test khóa cũ khẳng định sidebar/aside/palette ocean (ví dụ
  `dot2893…x21-shell`, `dot3028…ux-research`) sẽ đỏ sau mẫu 3 và
  cần parent/slice tài liệu cập nhật theo quyết định mới — slice
  này không được sửa test ngoài `mau3-s1-*`.
- Chưa chụp màn hình live/đăng nhập kiểm chứng thị giác trong
  slice này; web-checker của parent kiểm sau khi merge các slice.
- Manifest/icon PWA vẫn màu cũ (slice assets), parent đồng bộ.
