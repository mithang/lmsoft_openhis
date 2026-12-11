# SHOTS REPORT — OR (dot-5)

- Portal: `apps/web-or` — staging `http://127.0.0.1:3531` (dev), AppId `OR`
- Ngày chụp: 2026-12-11 (ICT). Ảnh: **18 route × 2 viewport = 36 ảnh** (`desktop/` 18 + `mobile/` 18), manifest `manifest.json` (route/viewport/file/overflowX).
- Login: POST trực tiếp BFF `/api/auth/login` tài khoản demo `000000`, 200 `ok:true, userId b245a633-1976-4dae-9153-58afed9d2b70`; **không test sai mật khẩu**. Session tái dùng cho mọi trang trong cùng browser context.
- Tràn ngang sau fix: **0px ở cả 36 ảnh**.
- Nút "Xuất" CSV (HARD-BAN — ghi file xuống đĩa server): **không gọi, chỉ chụp trạng thái chặn** (trang `/phi-mo` / báo cáo hiện panel BLOCKED-NO-API; không bấm nút xuất).

## Tràn trước/sau fix

| Route | Viewport | Trước | Sau | Nguyên nhân / sửa |
|---|---|---:|---:|---|
| `/` | mobile 390x844 | 31px | 0px | Grid thẻ số liệu `grid-cols-2` ở mobile: subtitle `api/system/GetDrugFormulationUsageList` (token dài không ngắt) có min-content ~201px, vượt track grid ~171px/cột. Sửa visual-only `src/app/page.tsx:119`: `grid-cols-2` → `grid-cols-1` ở mobile (giữ `lg:grid-cols-3` desktop) — cùng cách fix P1 MRQC đã verify. Không dùng `overflow-x-hidden`. |
| `/sap-xep/chi-tiet` | mobile 390x844 | 30px | 0px | Chuỗi endpoint dài không ngắt trong `<dd>` của `BlockedPanel` (`OpArrangementDmnService.GetArrangeObjByApplyI…`, right=420). Sửa `src/components/BlockedPanel.tsx`: thêm `min-w-0 break-words` cho cả 2 `<dd>`. |
| `/ca-mo/dang-ky-sau-mo` | mobile 390x844 | 40px | 0px | Như trên (`OPRegisterDmnService.GetPagintionListForRegis…`, right=430). Cùng fix `BlockedPanel`. |
| `/mau-phi` | mobile 390x844 | 50px | 0px | Như trên (`SysChargeItemDmnService.ChargeTemplate_GetGri…`, right=440). Cùng fix `BlockedPanel`. |

32 ảnh còn lại đo 0px ngay lần đầu; 4 trang trên chụp lại sau fix (cả 2 viewport), verify 0px.

## Nhận xét render (xem trực tiếp ảnh)

- `/login` (desktop + mobile): sạch — form tên/mật khẩu, nút Đăng nhập, link SSO .NET + ghi chú BLOCKED-JWT. Đẹp.
- `/` dashboard: đẹp — sidebar/điều hướng, panel BLOCKED-JWT 4/4 endpoint, 3 thẻ số liệu tham chiếu thật (43 cách dùng / 36 dạng bào chế / 13 thuốc đông y), danh sách mô-đun mổ kèm badge BLOCKED-NO-API. Sau fix, mobile xếp thẻ số liệu dọc full-width.
- Các trang shell mổ (`/lich-mo`, `/sap-xep`, `/ca-mo`, `/gay-me`, `/phong-mo`, `/nhan-vien`, `/cap-bac`, `/phi-mo`, `/bao-cao`, `/mau-phi`, `/nguoi-dung`, `/chon-co-so`): panel chặn ghi rõ endpoint gốc + cách mở khóa, form đúng field gốc — đúng trạng thái BLOCKED-NO-API / BLOCKED-JWT theo inventory.
- Mobile: nav trên cùng là hàng cuộn ngang (overflow-x-auto trong container — không tính vào tràn document, đo 0px); nội dung bên dưới. Ảnh viewport chỉ thấy phần đầu trang — đúng bản chất viewport screenshot.
- Lưu ý nhỏ (không chặn, có sẵn từ trước — không sửa trong vòng này): nút tròn "N" fixed góc dưới-trái che một phần chữ ở vài ảnh (vd. "Chọn cơ sở y tế" ở dashboard mobile).

## Ghi chú vận hành

- Dùng chung cách login/session với Base Web (xem `shots/dot-5/shots-report.md` của Base Web): primer → warm-up → lặp login+verify; BFF timeout 15s nên POST login đôi khi 502 thoáng qua — retry cùng credential đúng.
- Unit test chạy lại sau fix: `pnpm --filter @his-next/web-or test` → **5/5 pass** (`tests/unit/blocked.test.ts`).
- Không chạy lại E2E (không test sai mật khẩu). Không gọi `GetNewFieldUniqueValue`, không gọi endpoint xuất CSV.
