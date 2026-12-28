# Nâng cấp UX web-base-hosp — dot-3029 (slice9, hậu X-34)

Senior tự approve (quy trình Planning → Review → Development → Testing →
Review → Publishing). Nhận xét gốc: giao diện hiện tại quá đơn giản, sơ sài.

## Tham chiếu app tương tự

- Admin console HIS/EMR hiện đại (Epic, Oracle Health/Cerner admin):
  banner đầu trang, thẻ KPI trạng thái hệ thống, mục nội dung dạng thẻ,
  sidebar có chỉ dấu mục đang chọn, lưới dữ liệu hover dò dòng.
- NHS/GOV.UK: chữ rõ, tương phản cao, vùng bấm tối thiểu 44px,
  focus bàn phím luôn nhìn thấy, trạng thái lỗi/rỗng nói rõ bằng chữ
  (không chỉ màu).

## Quyết định thiết kế (chỉ trình bày)

1. `globals.css`: lớp dùng chung `his-surface` (thẻ mục), `his-kpi`
   (thẻ KPI), `his-hero` (banner teal trang chủ), `his-nav-active`
   (chỉ dấu sidebar), `his-skeleton` (khung xương khi tải menu);
   bảng hover dòng + đầu bảng dính; chuyển màu hover/focus mượt;
   in ấn bỏ bóng/nền thẻ. Giữ nguyên sàn 44px, focus-visible,
   forced-colors, giảm chuyển động.
2. Trang chủ (`src/app/page.tsx`): header thành hero teal, thêm dải
   5 thẻ KPI suy trực tiếp từ kết quả kiểm tra kết nối thật (`gated`)
   kèm nhãn "Kết nối được / Chưa kết nối được" — không số bịa;
   các mục Menu nhanh / Số lượt khám / Luồng quản trị / Trạng thái
   kết nối / Dữ liệu tham chiếu thành thẻ; liên kết luồng quản trị
   bỏ gạch chân, hover nền teal nhạt, vẫn ≥44px.
3. Sidebar (`DynamicMenuNav`): mục đang chọn có vạch chỉ dấu + đậm,
   hover teal nhạt, skeleton khi đang tải menu theo quyền; giữ
   nguyên href, `aria-current`, fallback tối thiểu khi lỗi/rỗng.
   Không sửa `Shell.tsx` (tránh xung đột slice khác).
4. Biểu đồ lượt khám bọc thẻ, đường dày bo tròn; trang lỗi/404 nằm
   trong thẻ trung tâm, nút chính rõ hơn, vẫn ≥44px.

## Ràng buộc giữ nguyên

- Không đổi nghiệp vụ, API, route, href, testid, chuỗi hiển thị cũ;
  chuỗi mới tiếng Việt có dấu đầy đủ.
- Responsive desktop + mobile: KPI 1 → 2 → 5 cột, hero/thẻ co theo
  bề ngang, bảng vẫn cuộn ngang trong khung có nhãn.
- Kiểm chứng: `tests/unit/dot3029-basehosp-ux-upgrade.test.ts`
  (FAIL trên base, PASS sau sửa) + targeted vitest/eslint/tsc.
  Kiểm tra trực quan live (desktop/mobile, session) do web-checker
  của vòng sau thực hiện sau khi parent merge + rebuild.
