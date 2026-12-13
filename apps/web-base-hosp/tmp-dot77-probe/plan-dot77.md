# Plan dot-77 — Trang nhà cung cấp thuốc chỉ-đọc (#70, portal Base HOSP)

- **Branch:** `dot-77`, worktree `~/workspace/openhis-next-wt-dot77/`, checkout từ master `cde4fd0` (đã xác minh `git rev-parse HEAD`).
- **Staging:** `next start` cổng **3526** (3524 dot-74, 3525 dot-76 đang chạy — không động; 3522/3523/3526–3530 đã kiểm tra trống lúc 07:05 ICT).
- **HOSP.API 5333:** đã khởi lại lần 1 bằng launcher chuẩn `~/workspace/openhis-core/run-base-api.sh`
  (Release DLL, proxy UNSET, `DOTNET_SYSTEM_NET_DISABLEIPV6=true`, SA từ `~/.sqlserver.env`),
  LISTEN 127.0.0.1:5333 lúc 07:06 ICT. 5333 có trong `shed-apps.txt` — chỉ chạy launcher trực tiếp,
  không xóa khỏi shed list, không chạy `recovery.sh`. Không động 7001/5331/5334/5337.
- **Route đã xác nhận:** `ROUTE-INVENTORY.md` §3 — `MedicineSupplier` → `/du-lieu-co-ban/nha-cung-cap-thuoc`
  (portal Base HOSP 5233, HOSP.API 5333). Không đổi app.

## Probe-gate — PASS (2026-12-13 ~07:07 ICT)

`apps/web-base-hosp/tmp-dot77-probe/probe.py` + `probe-results.json` + `probe-rows.json` (11 probe):
- A1 app-token AuthCenter (`base.api`) → FAIL như dự kiến (`base.api` không có trong `Sys_Auth_App`).
- B1 `Auth/GetToken` bằng `svc-nextjs` → **10000, token GUID lấy được** (TokenType `base.api`).
- B2 `MedicineSupplier/Query` không keyword → **10000, 3 dòng** (khớp DB `xt_ypgys`: 3526/00000030,
  3527/00000032, 3528/00000033 — đều zt=1, OrganizeId demo). B2b bỏ `OrganizeId` → vẫn 3 dòng
  (identity điền TopOrganizeId). B3 keyword py `skyy` → 1 dòng; B4 gysCode `00000032` → 1 dòng;
  B5 gysmc `新致` → 2 dòng; B6 keyword không có → 10000 + 0 dòng.
- B7 không token → 40004 `TOKEN_IS_REQUIRED`; B8 thiếu Timestamp → 40004 `TIMESTAMP_IS_REQUIRED`;
  B9 sai TokenType → 40004 `TOKEN_TYPE_NOT_MATCH`.
- DB đối chiếu: `xt_ypgys` 3 dòng, tên NCC là giá trị gốc tiếng Trung (chưa dịch) — hiển thị nguyên văn + gắn nhãn.
- **Kết luận: probe PASS → BUILD.** Không có endpoint nào trả thuốc theo NCC → trang chi tiết chỉ hiện
  thông tin NCC + ghi rõ "chưa có dữ liệu thuốc theo NCC". `MedicineStorageIOMode/Query` chỉ trả
  phương thức nhập/xuất — không dùng cho mục này.

## Build (chỉ file vòng mình trong `apps/web-base-hosp/`)

1. `src/lib/hosp-api.ts` (mới, theo mẫu `cis-api.ts` dot-76): `HOSP_TOKEN_TYPE='base.api'`,
   `SupplierSchema` (gysId coerce string — raw int; gysCode/gysmc/py string), `getHospToken()`
   (cache in-memory, TTL trượt 20 phút, xin lại trước 60s), `getSuppliers(keyword, organizeId)`,
   `paginateSuppliers(rows, page, pageSize)` (phân trang BFF-side — API không có tham số phân trang).
2. `src/lib/env.ts`: thêm `hospApiUrl()`, `svcNextjsAccount()`, `svcNextjsPassword()` (lỗi rõ nếu thiếu).
3. `src/app/api/hosp/suppliers/route.ts` (mới): `GET /api/hosp/suppliers?keyword=&page=&pageSize=`
   (session 401, zod 400, upstream 502; trả `{ok, found, data, total, page, pageSize, totalPages}`).
4. `src/components/SupplierSearch.tsx` (mới): bảng NCC (Tên / Mã / Mã vần / Trạng thái) + tìm kiếm
   + phân trang BFF-side + link sang chi tiết; đủ trạng thái loading/empty/error; ghi rõ API chỉ trả
   4 field (không có liên hệ/địa chỉ) + tên gốc chưa dịch.
5. `src/app/du-lieu-co-ban/nha-cung-cap-thuoc/page.tsx` (thay shell MasterDataPage): trang bảng thật.
6. `src/app/du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]/page.tsx` + `src/components/SupplierDetail.tsx`
   (mới): chi tiết 1 NCC (tra bằng keyword=gysCode qua cùng BFF route) + panel "chưa có dữ liệu thuốc
   theo NCC" + ghi thêm/sửa NCC và đặt hàng (chờ quyết #1), không nút giả.
7. `src/lib/blocked.ts`: ghi `MedicineSupplier/Query` đã mở bằng token GUID svc-nextjs (dot-77);
   sửa unlock `hosp-api-notice` (GetToken kiểm tra credential thật qua CheckPwd, KHÔNG qua
   `Authorized()`/`xt_accessregistor` — chỉ `GetTokenbyProxy` mới dùng `Authorized()`).
8. `ROUTE-INVENTORY.md`: §2 `MedicineSupplier/Query` → DONE-via-BFF + sửa dòng `Auth/GetToken`
   (cùng lỗi tài liệu như CIS dot-76) + ghi 5333 đã chạy lại; §3 cập nhật route.
9. `tests/unit/dot-77-hosp-api.test.ts` + `tests/fixtures/dot-77/supplier-fixtures.ts`
   (dòng thật từ probe). `tests/e2e/dot-77-supplier.spec.ts` + `tests/e2e/dot-77.global-setup.ts`
   (login đúng 1 lần, tái dùng storage `/tmp/dot77-storage.json`).
10. `shots/dot77/` + `manifest.json` (desktop 1440x900 + mobile 390x844 × 2 trang).

## DOD checklist (§10.5)

## DOD checklist (§10.5) — DONE 2026-12-13 ~07:30 ICT

- [x] Probe-gate PASS (B2 3 dòng thật khớp DB)
- [x] lint 0 lỗi, 2 warning no-console ở dot-77.global-setup.ts (đúng mẫu dot-76, chấp nhận được)
- [x] typecheck PASS
- [x] unit PASS (19/19: 10 blocked cũ + 9 dot-77 mới)
- [x] `next build` production PASS (3 route mới: `/api/hosp/suppliers`, `/du-lieu-co-ban/nha-cung-cap-thuoc`, `.../[gysCode]`)
- [x] Staging 3526: `/login` 200; BFF không cookie 401, có cookie 200 khớp probe (3 dòng)
- [x] E2E Playwright Firefox PASS 7/7 (lần 1: 5/7 — 401-test sai do context kế thừa storageState + flaky click do VM yếu; đã sửa, chạy lại full 7/7)
- [x] Ảnh §10.5: desktop + mobile × 2 trang, tràn ngang 0px cả 4; đã xem trực tiếp 2 desktop + 2 mobile (mobile phải cuộn tới h1 vì Shell nav dọc chiếm hết viewport đầu — ghi trong shots.cjs; bảng mobile cuộn ngang trong khung overflow-x-auto, đúng pattern PDS dot-3)
- [x] Login: 1 lần SAI (lỗi script: mật khẩu dính dòng "(1 rows affected)" — đã dừng, điều tra, sửa cách trích bằng sed trim; công thức hash server MD5(DES(md5, secretkey)) nên md5(plaintext) ≠ UserPassword là đúng thiết kế) + 1 lần ĐÚNG ở global-setup E2E (tái dùng storage cho chụp ảnh, không login thêm). Locked=0, LogOnCount=3856 không đổi trước/sau vòng.
- [x] Không secret/token trong code/log/commit (grep trước commit)
- [x] Commit local branch `dot-77` (KHÔNG push, KHÔNG merge); báo cáo `hidden_files/dot-77-report.md`

## Nhu cầu nav cho parent (lúc merge — KHÔNG tự sửa Shell.tsx)

- Trang bảng đã ở route sẵn có `/du-lieu-co-ban/nha-cung-cap-thuoc` (đã có trong menu shell nếu có);
  trang chi tiết là route con `[gysCode]` — không cần thêm mục menu mới.
