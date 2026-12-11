# SHOTS REPORT — Base Web (dot-5)

- Portal: `apps/web-base-web` — staging `http://127.0.0.1:3538` (dev), AppId `BASE.BASE`
- Ngày chụp: 2026-12-11 (ICT, sau reboot VM ~17:19). Ảnh: **23 route × 2 viewport = 46 ảnh** (`desktop/` 23 + `mobile/` 23), manifest `manifest.json` (route/viewport/file/overflowX).
- Login: POST trực tiếp BFF `/api/auth/login` tài khoản demo `000000`, 200 `ok:true, userId b245a633-1976-4dae-9153-58afed9d2b70`; **không test sai mật khẩu**. Session tái dùng cho mọi trang trong cùng browser context.
- Tràn ngang sau fix: **0px ở cả 46 ảnh**.

## Tràn trước/sau fix

| Route | Viewport | Trước | Sau | Nguyên nhân / sửa |
|---|---|---:|---:|---|
| `/co-so/ung-dung` | mobile 390x844 | 31px | 0px | Chuỗi endpoint dài không ngắt được trong `<dd>` của `BlockedPanel` (`Organize/GetAuthOrganizeList?appid → ISysApplicationDmnService…`, right=421). Sửa visual-only `src/components/BlockedPanel.tsx`: thêm `min-w-0 break-words` cho cả 2 `<dd>` (endpoint + unlock). Không dùng `overflow-x-hidden`. |

44 ảnh còn lại đo 0px ngay lần đầu; 1 ảnh trên chụp lại sau fix, verify 0px cả 2 viewport.

## Nhận xét render (xem trực tiếp ảnh)

- `/login` (desktop + mobile): sạch — form tên/mật khẩu, nút Đăng nhập, ghi chú SSO + BLOCKED-JWT. Đẹp.
- `/` dashboard: đẹp — sidebar menu tĩnh 3 nhóm, panel BLOCKED-JWT 5/5 endpoint, panel BLOCKED-NO-API biểu đồ lượt khám, 3 thẻ nhóm danh mục. Desktop sidebar có 2 mục tên dài ngắt 2 dòng (Ứng dụng của cơ sở, Dạng bào chế thuốc) — bình thường, không tràn.
- `/tu-dien` và các trang shell danh mục: đẹp — panel chặn ghi rõ endpoint gốc + cách mở khóa, bảng trạng thái 1 dòng, form đúng trường gốc. Tất cả 21 trang shell đều ở trạng thái BLOCKED-NO-API (đúng inventory).
- `/gioi-thieu`: trang tĩnh, render tốt.
- Mobile: nav xếp dọc phía trên, nội dung bên dưới; ảnh viewport chỉ thấy phần nav đầu trang — đúng bản chất viewport screenshot (không full-page).
- Lưu ý nhỏ (không chặn, có sẵn từ trước — không sửa trong vòng này): nút tròn "N" fixed góc dưới-trái che một phần chữ mục nav "Dân tộc hệ thống · SysNation" ở cả desktop + mobile.

## Ghi chú vận hành (để vòng sau khỏi lặp lại)

- VM reboot giữa vòng (~17:18 ICT) làm mất dev server + `/tmp` (script chụp, log) và `pnpm` global. Đã: chạy `~/workspace/recovery.sh` (1433/6379/7001/5208/7002/41142 lên), cài lại `pnpm@9.15.4` (`npm install -g pnpm@9.15.4`), viết lại script vào `~/workspace/shot/dot5/` (tồn tại sau reboot).
- Next dev có hành vi đã chứng minh bằng log: recompile 1 route reset module `session.ts` (Map trong nhớ) → session vừa login mất → GET sau đó 307 về `/login`. Cách làm đã đúng: primer login (compile handler) → warm-up hết route (compile hết page) → lặp login+verify tới khi dashboard hiện (round 2) → chụp ngay. BFF `ApiClient` timeout 15s nên POST login đôi khi 502 thoáng qua khi BaseAPI chậm — retry cùng credential đúng, không phải sai mật khẩu.
- Unit test chạy lại sau fix: `pnpm --filter @his-next/web-base-web test` → **8/8 pass** (`tests/unit/blocked.test.ts`).
- Không chạy lại E2E (không test sai mật khẩu).
