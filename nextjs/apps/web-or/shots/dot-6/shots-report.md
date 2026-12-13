# SHOTS REPORT — OR (dot-6)

- Portal: `apps/web-or` — production `next start` `http://127.0.0.1:3531` (build mới từ code đã sửa nav), AppId `OR`
- Ngày chụp: 2026-12-11 (ICT). Ảnh: **18 route × 2 viewport = 36 ảnh** (`desktop/` 18 + `mobile/` 18), manifest `manifest.json` (route/viewport/file/overflowX).
- Login: POST trực tiếp BFF `/api/auth/login` tài khoản demo `000000`, 200 `ok:true` ngay lần đầu; **không test sai mật khẩu**. Session tái dùng cho mọi trang qua `storage_state` (mobile context không login lại). Lưu ý: lần chạy script đầu crash do lỗi API Playwright (`new_page(viewport=...)`) SAU khi login thành công, browser đóng làm mất session nên phải login lại 1 lần nữa bằng đúng credential — tổng 2 POST login, cả 2 đều 200, 0 lần sai mật khẩu.
- Tràn ngang document: **0px ở cả 36 ảnh** (maxOverflowX = 0).

## Thay đổi trong đợt (visual-only)

| File | Đổi |
|---|---|
| `src/components/Shell.tsx:44` | Nav mobile: `flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-col lg:overflow-visible lg:pb-0` → `flex flex-wrap gap-1 px-2 pb-2 lg:flex-col lg:pb-0` — đồng bộ mẫu MRQC (`Shell.tsx:36`), SSO, MRMS. Không dùng `overflow-x-hidden`. Chỉ đổi class CSS, không động logic/BFF/API/route. |

## Xác nhận bằng mắt (mobile `/` — `mobile/01-tong-quan.png`)

- Nav mobile giờ wrap thành nhiều hàng, mọi nhãn hiện đầy đủ không cắt ở mép (trước đây là hàng cuộn ngang, nhãn cắt cho tới khi cuộn). Desktop không đổi (sidebar dọc).
- Ghi chú nhỏ có sẵn từ trước (không sửa trong vòng này): nút tròn "N" fixed góc dưới-trái che một phần chữ ở vài ảnh; chữ "đăng nhập" ở dashboard mobile vẫn bị cắt nhẹ ở mép phải trong ảnh chụp (dòng "Xin chào 000000..." — nội dung, không phải nav).

## Vận hành

- Chờ 180s đầu giờ trước khi build (tránh tranh chấp `pnpm install` ở root của agent mobile). Dừng dev server cũ của web-or trên 3531 (PID 10434, từ đợt dot-5) rồi build production + `next start` (không dùng `next dev`).
- Unit test chạy lại sau fix: `pnpm --filter @his-next/web-or test` → **5/5 pass** (`tests/unit/blocked.test.ts`).
- Không chạy lại E2E (không test sai mật khẩu). Không gọi `GetNewFieldUniqueValue`, không gọi endpoint xuất CSV, không bấm nút "Xuất".
