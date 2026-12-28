# A11y/assets web-base-hosp — dot-3039

Base V2.2 `65cc2fe64`, nhánh `dot-3039-basehosp-a11y-assets`, worktree
riêng `wt-3039` (worktree `wt-3038` bị chặn giữ nguyên, không đụng).
Phạm vi duy nhất: `src/app/layout.tsx`, `public/` assets,
`tests/unit/dot3039*`, `docs/a11y*`. Không sửa `Shell.tsx`,
`globals.css`; không merge/push — parent duyệt và hợp nhất.

## Quy trình 6 bước

1. **Planning** — Defect đã rà: portal chưa có favicon/icon/manifest
   (trình duyệt xin `/favicon.ico` nhận 404, residual đã ghi ở
   `docs/static-assets-matrix.md`); metadata trong `layout.tsx` thiếu
   `applicationName`, `openGraph` tiếng Việt `vi_VN` và `themeColor`.
   Mục tiêu: tab trình duyệt/thiết bị di động nhận diện được cổng,
   nội dung tiếng Việt có dấu đầy đủ, không bịa logo hay tên bệnh viện
   cụ thể (tên bệnh viện thật vẫn chờ người dùng quyết).
2. **Review (senior tự approve)** — Biểu tượng SVG chung Viet HIS:
   dấu thập y tế trắng trên nền xanh ngọc `#0f766e` (màu viền focus
   toàn portal hiện có), bo góc, nội dung nằm trong vùng an toàn
   maskable. Trắng trên `#0f766e` tương phản 5,47:1 (đạt WCAG AA cho
   chữ thường); nền manifest `#f8fafc` trùng `bg-slate-50` của thân
   trang. Manifest `display: standalone`, `lang: vi-VN`. OpenGraph
   không khai `url` vì chưa có tên miền production được duyệt —
   không bịa địa chỉ. `robots: noindex` giữ nguyên (cổng nội bộ).
3. **Development** — Thêm `public/icon.svg` (có `title`/`desc` tiếng
   Việt có dấu, tự chứa, không script/tham chiếu ngoài),
   `public/manifest.webmanifest` (tên/mô tả tiếng Việt có dấu), khai
   `applicationName`/`manifest`/`icons`/`openGraph` trong metadata và
   `themeColor` trong viewport của `layout.tsx` (Next 15 đặt
   `themeColor` ở viewport). Viewport vẫn không khóa zoom
   (WCAG 1.4.4), `lang="vi"` giữ nguyên.
4. **Testing** — Khóa bằng
   `tests/unit/dot3039-basehosp-a11y-assets.test.ts`: FAIL-on-base
   (thiếu manifest/icon/metadata), targeted vitest + eslint sau sửa.
5. **Review** — Đối chiếu nhất quán ba nơi (layout/manifest/icon):
   cùng tên ứng dụng, cùng màu `#0f766e`, cùng đường dẫn `/icon.svg`,
   tiếng Việt có dấu; không tên bệnh viện/tên miền bịa.
6. **Publishing** — Commit local trên nhánh slice cho parent; không
   merge/push. Kiểm tra trực tiếp trên web thật (tab/favicon/manifest
   sau đăng nhập, desktop + di động) thuộc web-checker của parent sau
   khi hợp nhất và dựng lại — slice này không đăng nhập, không dựng
   bản build dùng chung.
