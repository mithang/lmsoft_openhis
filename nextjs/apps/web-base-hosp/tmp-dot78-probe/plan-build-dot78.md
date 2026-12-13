# plan-build-dot78 — SysWardBed `/thanh-toan/giuong-benh` (Base HOSP) — BUILD vòng 1

Probe-gate PASS (xem `plan-dot78.md`, `probe-results.json`, `probe-rows.json`).
Branch `dot-78`, worktree `~/workspace/openhis-next-wt-dot78/`. Chỉ chạm `apps/web-base-hosp/`.
KHÔNG push, KHÔNG merge. Staging cổng **3527**.

## DOD checklist (§10.5)

- [ ] 1. `src/lib/env.ts`: thêm `authCenterUrl()`, `settApiUrl()` (throw nếu thiếu, đúng mẫu app — không default lén)
- [ ] 2. `src/lib/ward-bed.ts` (mới): app-token AuthCenter GetAppToken `His.NextJS → HIS.BaseAPI`, cache in-memory theo `exp`, xin lại trước 60s; `getPatiAreas`, `getWardDeptRelations` (BaseAPI 7001, envelope `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId}` + Bearer); `getInHosPatients` (Sett.API 7002 tokenless, 40004 → lỗi SettApiError để BFF chuyển thành []); schemas zod lỏng theo mẫu probe; hàm thuần `countPatientsByArea` / `patientsInArea` / `bedCellsForArea` (join BN→khu theo `bqmc`, vì InHosPatientQuery không trả `bqCode`)
- [ ] 3. BFF routes mới: `GET /api/danh-muc/khu-benh`, `GET /api/danh-muc/khu-theo-khoa`, `GET /api/noi-tru/benh-nhan` — session 401, upstream 502, rỗng → `found:false`
- [ ] 4. Trang `/thanh-toan/giuong-benh` thật (thay shell): dropdown khu (3 khu + Tất cả) → widget mỗi khu (tên + "đang có BN" đếm từ InHosPatientQuery + "Tổng số giường: chưa có dữ liệu (không có endpoint đọc)") → lưới ô giường ĐANG CÓ BN (số giường + tên BN + "Đang có BN") → bấm ô mở panel tóm tắt inline từ dữ liệu đã có (KHÔNG link chết; trang tóm tắt #7 `/tom-tat-nam-vien?zyh=` thuộc portal Sett, khác cổng staging — không link chéo) → bảng quan hệ khoa–khu 4 dòng + chú thích bug vendor (không lọc DeptId) → tab "Chờ xếp giường" empty thật (không endpoint yêu cầu giường, #72) → panel chặn chuyển/đặt/khóa giường (chờ quyết #1 + `Ward/UpdateBedOccupy`) → chú thích mâu thuẫn demo (Sett.API 1 BN giường 01 vs `xt_cw.sfzy=1` = 0; BN có `cyrq` 2024-10-24 + `zybz=3` chưa xác minh — không suy diễn). Loading/empty/error đầy đủ. 5 trạng thái chuẩn ghi rõ: chỉ "Đang có BN" có dữ liệu; Trống/Đã gán/Đang dọn/Khóa–Bảo trì không hiện (không dữ liệu, không tạo ô giả)
- [ ] 5. Unit vitest (fixture từ `probe-rows.json` thật) + E2E Playwright Firefox (bảng khu 3 khu; chọn khu 00000012 → 1 ô giường zyh 01000; tab chờ xếp empty; BFF không cookie 401 / có cookie 200 khớp probe; panel tóm tắt đúng BN)
- [ ] 6. `ROUTE-INVENTORY.md`: DONE 9→11, SHELL 199→197, NO-API 286→285; SysWardBed D 0→2, S 3→1, N 5→4 (Index + GetGridJson DONE; Form/Details SHELL; GetFormJson/GetWardBindSelect/SubmitForm/DeleteForm NO-API, ghi chờ #1); §2 ghi 3 endpoint → DONE dot-78 + ghi rõ trạng thái giường thật vẫn chưa có endpoint
- [ ] 7. `src/lib/blocked.ts`: thêm mục `ward-bed-write` (ghi giường chờ #1 + UpdateBedOccupy) + header ghi ngoại lệ đọc đã mở dot-78
- [ ] 8. Verify: lint 0 lỗi; typecheck PASS; unit PASS; `next build` PASS; staging 3527 `/login` 200, BFF có cookie 200 khớp probe / không cookie 401; E2E pass; ảnh §10.5 desktop 1440x900 + mobile 390x844, tràn ngang 0px cả 2, XEM TRỰC TIẾP ít nhất 1 ảnh desktop
- [ ] 9. Commit local branch `dot-78` (KHÔNG push/merge), cây sạch

## Login — LUẬT CỨNG
- Tối đa 2 lần ĐÚNG / 0 lần SAI. Kiểm tra `Locked=0` trước mỗi lần; trích `UserPwdPlaintext` (Sys_UserLogOn, 000000, NewtouchHIS_Base) qua sqlcmd PHẢI `grep -v 'rows affected'` + trim, KIỂM TRA độ dài/giá trị trước khi gửi; BFF tự MD5; sai 1 lần DỪNG ngay, không retry, không tự UPDATE DB. CẤM test sai mật khẩu.
- Ưu tiên tái dùng session E2E (storageState `/tmp/dot78-storage.json`) cho BFF-verify + chụp ảnh.
- Không lộ secret/token/password trong code/log/commit/file probe.

## Việc còn tồn (không tự quyết)
- Quyết #1 (mở khóa ghi): chuyển/đặt/khóa giường (`Ward/UpdateBedOccupy`), thêm/sửa/xóa giường.
- Endpoint đọc trạng thái giường/tổng số giường (`xt_cw`): chưa có — cần vendor thêm hoặc quyết riêng.
- #72: endpoint yêu cầu giường (tab "Chờ xếp giường" hiện empty thật).
