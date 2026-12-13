# SHOTS-REPORT — web-mrms, vòng dot-5 (chụp bổ sung)

- **Ngày:** 2026-12-11 (chụp sau reboot VM ~17:17 UTC; server production `next start` port 3532)
- **Route đã code:** 43 (đếm từ `src/app/**/page.tsx`, khớp ROUTE-INVENTORY.md) —
  `/login`, `/`, `/chon-co-so`, `/cai-dat`, `/trang-dau-benh-an` (+ 9 trang con:
  xem-truoc, chinh-sua, thong-tin-benh-nhan, chan-doan, phau-thuat, sua-phau-thuat,
  thong-tin-noi-tru, thong-tin-phi, tra-cuu-xuat-vien), `/nhan-ho-so` (+ xem-truoc,
  xem-truoc-v2), `/danh-muc/*` (khoa, phi, chi-tiet-phi, lien-ket-phi, bao-cao-benh-vien),
  `/bao-cao/*` (tu-vong, benh-tat, noi-tru + 5 trang con, dang-ky-phau-thuat, phau-thuat,
  lich-su-benh-nhan, bao-cao + 2 trang con, khoa), `/he-thong/*` (tham-so, nhat-ky,
  module, vai-tro, chon-nhan-vien, nguoi-dung)
- **Ảnh:** 86 (43 desktop 1440x900 + 43 mobile 390x844), xem `manifest.json`
  (mỗi ảnh có `route` / `viewport` / `file` / `overflowX` / `status` / `finalUrl`).
- **Login:** 1 lần duy nhất bằng tài khoản demo đúng (form `/login` → BFF CheckPwd
  AppId `MR`, 200 `userCode 000000`); 1 phiên Playwright dùng cho mọi trang.
  Không test sai mật khẩu.
- **Tràn ngang (scrollWidth − clientWidth): 0px ở tất cả 43 route × 2 viewport** (sau 3 fix dưới).

## Fix tràn / render (visual-only, không động logic/BFF/route)

### F1 — Dashboard `/` tràn mobile 31px (trước fix)
- **Đo:** mobile 390x844 `/` overflowX=31 (desktop 0).
- **Nguyên nhân (probe phần tử):** grid 3 thẻ số liệu `src/app/page.tsx:116`
  `grid-cols-2` ở mobile — mỗi cột ~171px nhưng thẻ 2 "Dạng bào chế ↔ cách dùng"
  có min-content 201px do token `api/system/GetDrugFormulationUsageList` trong
  subtitle không ngắt được → grid bung 31px. Cùng nguyên nhân với fix P1 MRQC và
  fix dot-5 SSO.
- **Fix:** `grid-cols-2` → `grid-cols-1` ở mobile, giữ `lg:grid-cols-3` desktop.
  Không dùng `overflow-x-hidden` che lỗi.
- **Verify:** probe lại `/` 390px = 0px; chụp lại `/` desktop+mobile, manifest ghi 0px.

### F2 — `/trang-dau-benh-an/thong-tin-phi` tràn mobile 18px (trước fix)
- **Đo:** mobile 390x844 overflowX=18 (desktop 0).
- **Nguyên nhân (probe phần tử):** `dd` trong `src/components/BlockedPanel.tsx`
  hiển thị endpoint `MainRecordDmnService.GetMainRecordZyFeeDetail` — token dài
  không ngắt được, flex item không co dưới min-content (343px) → bung 18px.
- **Fix:** thêm `min-w-0 break-words` cho cả 2 `dd` (endpoint + unlock) trong
  `BlockedPanel` — chỉ đổi cách ngắt dòng, không đổi chữ/nội dung. Component này
  dùng chung cho mọi trang shell nên fix ngừa tràn tương tự ở các trang khác.
- **Verify:** probe lại trang này 390px = 0px, 1440px = 0px; chụp lại desktop+mobile.

### F3 — Nav mobile cắt nhãn (cùng lỗi đã fix ở P1 MRQC và dot-5 SSO)
- **Thấy trên ảnh mobile trước fix:** nav `overflow-x-auto` cắt "Trang đầu bệnh án ·
  Lưu trữ hồ sơ" rồi "Tra …" (phải cuộn ngang mới thấy hết). Document overflow vẫn
  0px (nav tự cuộn) nhưng nhãn bị cắt.
- **Fix (theo đúng mẫu P1 MRQC / SSO dot-5):** `src/components/Shell.tsx` nav mobile
  `flex gap-1 overflow-x-auto … lg:overflow-visible` → `flex flex-wrap gap-1 …`
  (giữ nguyên nhãn, desktop `lg:flex-col` không đổi).
- **Verify:** chụp lại toàn bộ 43 ảnh mobile — nav xếp nhiều hàng, mọi nhãn hiện đủ
  (xem `mobile/01-dashboard.png`), tràn vẫn 0px mọi trang. Đánh đổi: nav mobile
  chiếm nhiều chiều cao (cùng đánh đổi đã chấp nhận ở MRQC/SSO).

## Nhận xét render từng trang (đã xem trực tiếp ảnh)
- `/login` (desktop+mobile): form đăng nhập sạch, ghi rõ AppId `MR` + BLOCKED-JWT.
- `/` dashboard: ĐẸP — 3 thẻ số liệu thật (43 cách dùng / 36 dạng bào chế / 13 đông y),
  alert BLOCKED-JWT 4/4 endpoint, danh sách mô-đun hồ sơ kèm badge BLOCKED-NO-API.
  Sau fix mobile xếp dọc full-width.
- `/trang-dau-benh-an`: ĐẸP — form lọc thật đúng tên field gốc
  (`ksrq`/`jsrq`/`bazt`/`keyword`/`sfzh`/`cykb`), alert BLOCKED-NO-API ghi rõ nguồn
  (`MainRecordDmnService.PatMainList`), empty state ghi rõ vì sao rỗng, nút "Xuất bảng
  trang đầu bệnh án (CSV)" gọi BFF 451 HARD-BAN (không ghi file).
- `/trang-dau-benh-an/thong-tin-phi`: sau fix F2, alert chặn hiển thị đủ, token dài
  ngắt dòng đúng, không tràn.
- `/chon-co-so`, `/cai-dat`, `/nhan-ho-so` (+ xem-truoc, xem-truoc-v2),
  `/trang-dau-benh-an/*` (9 trang con), `/danh-muc/*` (5), `/bao-cao/*` (15),
  `/he-thong/*` (6): cùng mẫu shell (alert chặn thật BLOCKED-NO-API / BLOCKED-JWT /
  HARD-BAN + form đúng trường gốc + nút bấm trả chặn thật, không nút giả); đã kiểm tra
  tràn 0px + HTTP 200 ở cả 2 viewport cho mọi trang, đã xem trực tiếp 4 ảnh đại diện
  (dashboard desktop/mobile, trang-đầu desktop, thông-tin-phí mobile).
- **Trang nào vỡ còn tồn:** không — mọi trang đo 0px, không trang nào vỡ layout.

## Ghi chú vận hành (để vòng sau khỏi lặp lại)
- Chạy bằng `next start` (production), KHÔNG dùng `next dev` để chụp trang đã login
  (lý do như shots-report SSO dot-5: session BFF in-memory không giữ được qua các
  route dưới `next dev`; `next start` giữ được — verify bằng curl: login 200 rồi GET
  `/`, `/trang-dau-benh-an`, `/nhan-ho-so`, `/danh-muc/khoa`, `/bao-cao/tu-vong`,
  `/he-thong/nguoi-dung` đều 200). `.next` của MRMS đã có BUILD_ID từ đợt 2 nên
  dùng luôn, không cần build lại (không file src nào mới hơn BUILD_ID).
- **Blocker còn tồn (không phải lỗi vòng chụp):** BLOCKED-JWT (người dùng/vai trò/
  module hệ thống cần JWT BaseAPI + AuthCenter — chờ user quyết credential app nội bộ)
  và BLOCKED-NO-API (toàn bộ dữ liệu hồ sơ: trang đầu, ký nhận, danh mục, báo cáo —
  DB MRMS nội bộ, MRMS Web 5232 đang shed, MRMS.API 5332 không có endpoint). Các trang
  đó chụp đúng trạng thái chặn. HARD-BAN xuất CSV (`MedicalRecordExportQuery` ghi file
  xuống đĩa máy chủ) và DCSoft Writer không gọi/không giả vờ có.
