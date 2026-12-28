# X-33 — Matrix static assets wwwroot (web-base-hosp, review76, dot-2526)

Base kiểm kê: V2.2 `0d3217c8f`. Nguồn gốc:
`Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/wwwroot` — đúng **37 file**
(1 CSS login + 19 ảnh `Content/img` + 12 JS `Content/js` + 2 CSS redesign
+ 3 JS `js/`). Cột "Ref gốc" = grep tên file trong
`Newtouch.HIS.Base.HOSP.Web` ngoài `wwwroot` (view/layout) và trong CSS
của chính wwwroot, tại base trên.

Phía Next (`nextjs/apps/web-base-hosp`): `public/` chỉ có biểu tượng
chung Viet HIS (`icon.svg` + `manifest.webmanifest` dot-3039,
`favicon.ico` dot-3050 sinh từ cùng biểu tượng); branding còn lại là
chữ ("Viet HIS — Base HOSP" ở Shell, "Viet HIS — Quản trị bệnh viện
(Base HOSP)" ở LoginForm). Không copy logo/seal/QR của vendor sang Next
và **không bịa** logo bệnh viện thật — logo/ảnh nền thật chờ bệnh
viện/user cung cấp (residual cuối tài liệu).

Phân loại: **A** = có tương đương Next (không cần copy file) ·
**B** = không còn dùng ngay ở gốc (0 ref, hoặc file rỗng/trùng) ·
**C** = chỉ dùng ở trang About demo của vendor · **D** = ActiveX BHYT
ngoài (Windows-only, không port). Tổng: A 17 + B 15 + C 3 + D 2 = 37 file.

| # | File (tương đối trong wwwroot) | Byte | Ref gốc | Loại | Tương đương Next / lý do không dùng |
|---|---|---:|---|---|---|
| 1 | `Content/css/login.css` | 5115 | Views/Login/Index.cshtml | A | `src/components/LoginForm.tsx` + `src/app/globals.css` + Tailwind; không copy CSS jQuery-era |
| 2 | `Content/img/002.png` | 3416 | 0 | B | Không view/CSS nào tham chiếu ở gốc |
| 3 | `Content/img/LOGO_login.png` | 1915 | 0 | B | Logo login cũ không còn ref; Next dùng chữ, không bịa logo |
| 4 | `Content/img/NewTouch.png` | 5082 | Views/Login/Index.cshtml | A | Logo vendor trên trang login gốc → thay bằng chữ "Viet HIS — Quản trị bệnh viện (Base HOSP)"; không copy logo vendor |
| 5 | `Content/img/ajax-loader.gif` | 5793 | Views/Home/Index.cshtml | A | `LoadingState` của `@his-next/ui-web` (CSS spinner), không cần GIF |
| 6 | `Content/img/alipay.jpg` | 2229 | Views/Home/About.cshtml | C | QR Alipay của vendor trên trang About demo; `src/app/gioi-thieu` là text giới thiệu, không copy QR thanh toán vendor |
| 7 | `Content/img/bj-01.jpg` | 95583 | login.css (nền login) | A | Login Next không dùng ảnh nền; ảnh nền thật chờ user/bệnh viện chọn (residual) |
| 8 | `Content/img/button_pm_close.png` | 166 | Views/Home/About.cshtml | C | Nút đóng popup trang About demo vendor; Next không có popup đó |
| 9 | `Content/img/cy-reward-title-bg.jpg` | 3504 | 0 | B | Ảnh nền thưởng không còn ref ở gốc |
| 10 | `Content/img/loading.gif` | 8069 | 0 | B | Không ref; khái niệm loading đã có `LoadingState` (mục 5) |
| 11 | `Content/img/login-icon.png` | 7548 | 0 | B | Icon login cũ không còn ref |
| 12 | `Content/img/login-submit.png` | 2635 | 0 | B | Ảnh nút submit login cũ không còn ref; Next dùng button text |
| 13 | `Content/img/login_failed.png` | 14839 | 0 | B | Ảnh lỗi login cũ không còn ref; Next báo lỗi bằng text |
| 14 | `Content/img/logo.png` | 3907 | 0 | B | Logo cũ không còn ref; không copy, không bịa logo |
| 15 | `Content/img/logo1.png` | 4467 | Views/Home/Index.cshtml (+ redesign-portal.css) | A | Logo header gốc → chữ "Viet HIS — Base HOSP" trong Shell; logo thật chờ bệnh viện (residual) |
| 16 | `Content/img/man.png` | 1122 | login.css (icon user) | A | Label text của LoginForm thay icon ảnh |
| 17 | `Content/img/radio1.jpg` | 1449 | 0 | B | Ảnh radio cũ không còn ref; Next dùng input radio native |
| 18 | `Content/img/radio2.jpg` | 1411 | 0 | B | Như radio1.jpg |
| 19 | `Content/img/wechat.jpg` | 2599 | Views/Home/About.cshtml | C | QR WeChat của vendor trên About demo; không copy sang gioi-thieu |
| 20 | `Content/img/yaoshi.png` | 1059 | login.css (icon mật khẩu) | A | Label text của LoginForm thay icon ảnh |
| 21 | `Content/js/StockTicker.js` | 1784 | 0 | B | Mẫu demo SignalR (stock ticker), không ref, không nghiệp vụ HIS |
| 22 | `Content/js/catalogl.js` | 38332 | 0 | B | colModel jqGrid danh mục BHYT không còn ref ở gốc; trang danh mục Next là React + `src/lib/catalog.ts` |
| 23 | `Content/js/framework-clientdata.js` | 735 | Views/Home/Index.cshtml | A | `src/lib/clients-data.ts` + BFF clientsdata (dot-2516) |
| 24 | `Content/js/guianyibao.common.js` | 4656 | Views/Shared/_YibaoCommonView.cshtml | D | Wrapper ActiveX BHYT (`guianyibaoAX`, đổi mật khẩu/nhận dạng thẻ) — Windows-only, thuộc nhóm BHYT ngoài đang BLOCKED, không port sang web |
| 25 | `Content/js/guianyibaoBase.common.js` | 316 | Views/Shared/_YibaoCommonView.cshtml | D | Như guianyibao.common.js |
| 26 | `Content/js/index.js` | 0 | Views/Home/Index.cshtml | B | File rỗng 0 byte dù có ref — no-op ở gốc, không cần tương đương |
| 27 | `Content/js/indextab.js` | 14759 | Views/Home/Index.cshtml | A | Điều hướng/tab của Shell Next (React), không cần JS tab jQuery |
| 28 | `Content/js/jquery-1.6.4.min.js` | 91669 | 0 | B | jQuery cổ không ref trực tiếp; Next là React, không nạp jQuery |
| 29 | `Content/js/jquery.signalR-2.4.3.js` | 136772 | Views/Home/Notice.cshtml | A | `src/lib/notice-realtime.ts` — client SignalR Core thuần protocol (hub hiện tại là ASP.NET Core, client SignalR 2 không nói được) |
| 30 | `Content/js/jquery.signalR-2.4.3.min.js` | 40843 | 0 | B | Bản min trùng mục 29, không ref |
| 31 | `Content/js/medicine.js` | 1737 | SysCommonMedicineAdd / SysCommonStuffAdd / SysMedicineAdd.cshtml | A | Form thuốc/dược phẩm React trong Next (logic nằm ở component/lib tương ứng) |
| 32 | `Content/js/newtouch-clientdata.js` | 1866 | Views/Home/Index.cshtml | A | `src/lib/clients-data.ts` + BFF clientsdata (dot-2516) |
| 33 | `css/redesign-portal.css` | 54614 | Views/Home/Index.cshtml | A | `src/app/globals.css` + Tailwind + `@his-next/ui-web`; không copy CSS redesign của Web MVC |
| 34 | `css/redesign-tokens.css` | 14498 | Home/Default, Home/Index, _Form, _Index, _LayoutIndex.cshtml | A | Package `@his-next/design-tokens` + globals.css |
| 35 | `js/base-vi.js` | 2044 | _Form, _Index, _LayoutIndex.cshtml | A | Chuỗi tiếng Việt nằm trong component/lib Next (+ `@his-next/i18n`) |
| 36 | `js/jqgrid/grid.locale-vi.js` | 4696 | _Form, _Index, _LayoutIndex.cshtml | A | Nhãn bảng tiếng Việt của component bảng `@his-next/ui-web`, không dùng jqGrid |
| 37 | `js/redesign-grid.js` | 12130 | _Form, _Index, _LayoutIndex.cshtml | A | Component bảng React của `@his-next/ui-web` thay JS grid jQuery |

## Tham chiếu chết ngay ở gốc (không phải file trong 37)

- `login.css` trỏ `../img/icon.png`, `../img/btn-type2.png` và `w1.jpg` —
  cả ba file đều không tồn tại trong wwwroot gốc (ảnh vỡ sẵn ở Web MVC).
- `css/redesign-portal.css` còn `url(/img/logo-03.png)` trong block
  comment/ghi chú sửa (chính comment ghi sau sửa phải là `none`); file
  `logo-03.png` không có trong wwwroot này.
- Next không kế thừa các tham chiếu chết trên: lock test quét `src/`
  khẳng định 0 asset tĩnh vỡ (favicon residual đã đóng dot-3050, xem dưới).

## Residual (không tự quyết, không bịa)

1. **favicon.ico** (đóng dot-3050): trước đây matcher loại trừ
   `/favicon.ico` nhưng app chưa có file nên 404 cả khách lẫn đã
   đăng nhập. Nay `public/favicon.ico` sinh từ biểu tượng chung
   Viet HIS (`public/icon.svg`, dot-3039 — dấu thập y tế trên nền
   xanh ngọc, không phải logo bệnh viện cụ thể, không dùng logo
   vendor NewTouch/logo1/LOGO_login); khi bệnh viện có bộ nhận
   diện thật thì thay cả icon.svg + favicon.ico cùng lúc.
2. **Logo/ảnh nền login thật** (mục 4, 7, 15): hiện thay bằng chữ;
   khi có bộ nhận diện thật của bệnh viện thì bổ sung asset vào
   `public/assets/` và cập nhật matrix.
3. **ActiveX BHYT** (mục 24–25): thuộc nhóm quyết định BHYT ngoài
   đang chờ user/vendor; matrix này chỉ ghi nhận, không port.
4. Asset gốc không bị xóa trong slice này; chỉ xóa cùng Web MVC khi
   qua cổng 100 vòng review 100% và parent verify.

Lock: `tests/unit/dot2526-basehosp-static-assets-review76.test.ts`
(wwwroot đúng 37 file khớp danh sách; matrix chứa đủ 37 đường dẫn;
không asset vendor nào bị copy sang `public/`/`src/app`; mọi asset
tĩnh Next tham chiếu đều tồn tại, gồm `/favicon.ico` dot-3050).
