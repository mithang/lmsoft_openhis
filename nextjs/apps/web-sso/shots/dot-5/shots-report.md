# SHOTS-REPORT — web-sso, vòng dot-5 (chụp bổ sung)

- **Ngày:** 2026-12-11 (chụp sau reboot VM ~17:17 UTC; server production `next start` port 3520)
- **Route đã code:** 13 (đếm từ `src/app/**/page.tsx`, khớp ROUTE-INVENTORY.md) — `/login`, `/`,
  `/dashboard` (redirect về `/`), `/privacy`, `/workspace`, `/sso-index`,
  `/quan-tri/menu`, `/quan-tri/thong-bao`, `/quan-tri/vai-tro`, `/quan-tri/nguoi-dung`,
  `/quan-tri/nguoi-dung/chon`, `/quan-tri/nguoi-dung/vai-tro`, `/quan-tri/ung-dung`
- **Ảnh:** 26 (13 desktop 1440x900 + 13 mobile 390x844), xem `manifest.json`
  (mỗi ảnh có `route` / `viewport` / `file` / `overflowX` / `status` / `finalUrl`).
- **Login:** 1 lần duy nhất bằng tài khoản demo đúng (form `/login` → BFF CheckPwd
  AppId `His.SSO`, 200 `userCode 000000`); 1 phiên Playwright dùng cho mọi trang.
  Không test sai mật khẩu.
- **Tràn ngang (scrollWidth − clientWidth): 0px ở tất cả 13 route × 2 viewport** (sau 2 fix dưới).

## Fix tràn / render (visual-only, không động logic/BFF/route)

### F1 — Dashboard `/` tràn mobile 31px (trước fix)
- **Đo:** mobile 390x844 `/` overflowX=31 (desktop 0). `/dashboard` cùng số vì redirect về `/`.
- **Nguyên nhân (probe phần tử):** grid 3 thẻ số liệu `src/app/page.tsx:147`
  `grid-cols-2` ở mobile — mỗi cột ~171px nhưng thẻ 2 "Dạng bào chế ↔ cách dùng"
  có min-content 201px do token `api/system/GetDrugFormulationUsageList` trong
  subtitle không ngắt được → grid bung 31px. Cùng nguyên nhân với fix P1 MRQC.
- **Fix:** `grid-cols-2` → `grid-cols-1` ở mobile, giữ `lg:grid-cols-3` desktop.
  Không dùng `overflow-x-hidden` che lỗi.
- **Verify:** probe lại `/` 390px = 0px, 1440px = 0px; chụp lại `/` + `/dashboard`
  desktop+mobile, manifest ghi 0px.

### F2 — Nav mobile cắt nhãn (cùng lỗi đã fix ở P1 MRQC)
- **Thấy trên ảnh mobile trước fix:** nav `overflow-x-auto` cắt "Bàn làm việc ·
  Phím tắt + thống kê" thành "Bàn làm việc · Phím tắt + …" (phải cuộn ngang mới thấy).
  Document overflow vẫn 0px (nav tự cuộn) nhưng nhãn bị cắt — cùng lỗi P1 MRQC.
- **Fix (theo đúng mẫu P1 MRQC):** `src/components/Shell.tsx` nav mobile
  `flex gap-1 overflow-x-auto … lg:overflow-visible` → `flex flex-wrap gap-1 …`
  (giữ nguyên nhãn, desktop `lg:flex-col` không đổi).
- **Verify:** chụp lại toàn bộ 13 ảnh mobile — nav xếp nhiều hàng, mọi nhãn hiện đủ
  (xem `mobile/01-cong-ung-dung.png`), tràn vẫn 0px mọi trang.

## Nhận xét render từng trang (đã xem trực tiếp ảnh)
- `/login` (desktop+mobile): ĐẸP — form rõ, đủ ghi chú phiên 30 phút + link SSO .NET + lý do BLOCKED-JWT.
- `/` cổng ứng dụng: ĐẸP — launcher 11 portal (trạng thái sống probe live từng cổng),
  alert BLOCKED-JWT cố định ghi rõ nguyên nhân + đường mở khóa, 3 thẻ số liệu thật
  (cách dùng thuốc / dạng bào chế / thuốc đông y) xếp dọc ở mobile sau fix.
- `/dashboard`: redirect về `/` đúng hành vi .NET — ảnh trùng cổng ứng dụng.
- `/privacy`: trang tĩnh "Cổng công việc" đúng bản chất view .NET, không lỗi.
- `/workspace`: SHELL BLOCKED-NO-API render đúng — alert ghi rõ nguồn dữ liệu gốc
  (`Home/GetShortcutMenuList` + `SaveShortcutMenu`, domain service SSO Web 5208)
  + đường mở khóa; form ghim menu / chọn vai trò hiện đủ.
- `/sso-index`: shell cổng SSO thứ hai, dẫn về cổng chính, không lỗi.
- `/quan-tri/menu`: ĐẸP — alert BLOCKED-JWT + bảng probe live endpoint
  (`GetMenuList`/`GetMenuListbyAppId`, lỗi thật `Xác thực token thất bại`) +
  form thêm/sửa menu đúng trường gốc (`menuName`/`menuUrl`/`menuAppId`) + form đồng bộ.
- `/quan-tri/thong-bao`: SHELL BLOCKED-NO-API render đúng — alert + form "đánh dấu đã đọc".
- `/quan-tri/vai-tro`, `/quan-tri/nguoi-dung`, `/quan-tri/nguoi-dung/chon`,
  `/quan-tri/nguoi-dung/vai-tro`, `/quan-tri/ung-dung`: cùng mẫu shell (alert chặn thật
  + form đúng trường gốc); đã kiểm tra tràn 0px + HTTP 200 ở cả 2 viewport, chưa xem
  trực tiếp từng ảnh (không phát hiện vỡ qua đo tràn/status).
- **Trang nào vỡ còn tồn:** không — mọi trang đo 0px, không trang nào vỡ layout.

## Ghi chú vận hành (để vòng sau khỏi lặp lại)
- **BẮT BUỘC chạy bằng `next start` (production), KHÔNG dùng `next dev` để chụp trang
  đã login:** session BFF in-memory (Map module-level) KHÔNG giữ được qua các route
  dưới `next dev` — đã chứng minh: cùng 1 cookie → `/` 200, `/quan-tri/menu` lúc 200
  lúc 307, `/workspace` + `/privacy` 307 (requireOperator redirect vì getSession
  trả null sau mỗi lần route compile lại). `next start` dùng chung 1 module graph
  nên session giữ được (verify bằng curl: login 200 rồi GET `/`, `/quan-tri/menu`,
  `/workspace`, `/privacy` đều 200). `.next` của SSO lúc đầu chỉ là cache dev
  (không có BUILD_ID) nên phải `pnpm build` 1 lần trước khi `start`.
- **SQL Server đã restart lúc ~16:16 UTC** (recovery complete 16:16:31) ngay giữa vòng:
  login BFF trả 502 "Không kết nối được cơ sở dữ liệu" trong lúc SQL đang recovery;
  sau khi SQL ONLINE trở lại (30/30 DB) login 200 bình thường. Lỗi 502 do DB — không
  tính là sai mật khẩu, không chạm ngưỡng khóa tài khoản.
- **VM reboot ~17:17 UTC** (uptime reset 2:00 → 0:00) giữa vòng: `/tmp` bị xóa sạch
  (phải viết lại script chụp + routes JSON + file mật khẩu); server prod 3520 +
  core services đã khởi động lại sau reboot (watchdog khôi phục 1433/6379/7001/5208);
  ảnh dot-5 trong `~/workspace` còn nguyên. Vòng chụp chạy tiếp phần chưa xong,
  không làm lại từ đầu.
- **Firefox dưới VM quá tải:** launch lạnh có thể treo nhiều phút (wa 65–86%,
  driver kẹt D-state `folio_wait_bit_common`). Bài học: `dom.ipc.processCount=1`
  (1 content process — học từ script chụp của agent Base Web) + `wait_until=commit`
  + timeout 300s; chờ load hạ sau reboot rồi chạy.
- **Blocker còn tồn (không phải lỗi vòng chụp):** BLOCKED-JWT (menu/vai trò/người dùng/
  ứng dụng đã đăng ký cần JWT BaseAPI + AuthCenter — chờ user quyết credential app
  nội bộ) và BLOCKED-NO-API (bàn làm việc/vai trò/người dùng/thông báo/menu cần
  endpoint cho dữ liệu domain SSO Web 5208). Các trang đó chụp đúng trạng thái chặn.
