# Plan build dot-79 — Dashboard vận hành #77 (mở rộng #11 sang góc nhìn quản trị)

- Portal: **Sett** (`apps/web-sett/`) — dashboard #11 đã ở Sett (`/dashboard-van-hanh`).
- Worktree: `~/workspace/openhis-next-wt-dot79/`, branch `dot-79`, base master `21e3863`
  (không có remote trong clone này — `git remote -v` rỗng, `git fetch` lỗi quyền;
  base local 21e3863 = merge dot-77 đúng như brief).
- Staging: cổng **3528** (dải 3522–3530; lúc probe 3522–3530 đều trống, 3521/3520 là staging chính).
- Không push GitHub, không merge, không sửa `Shell.tsx`/`middleware.ts`/plan
  (nav do parent thêm lúc merge, theo mẫu dot-78 §10.6).

## 1. Probe-gate — PASS toàn bộ (2026-12-13 ~07:55 ICT, 0 login)

Bằng chứng: `apps/web-sett/tmp-dot79-probe/probe.py`, `probe2.py`,
`probe-results.json`, `probe-results-2.json`, `probe-results-3.json`,
`probe-rows.json`, `probe-departments.json`.

| Nguồn | Kết quả |
|---|---|
| Sett `OutPatientRegistrationQuery` (tokenless) | code 10000, **1 ca**: mzh 2410120860003, A Binh, Khoa Noi (KS01), ghsj 2024-10-12 17:08:11, mjzbz 1 / mjzbzValue "普通门诊" thô, queno 3 |
| Sett `InHosPatientQuery` (tokenless) | code 10000, **1 BN**: zyh 01000, Khu 1 Khoa Noi, giường 01, ryrq 2024-10-16, cyrq 2024-10-24, zyts 8, zybz "3"; đối chứng `zyh=01000` cùng 1 dòng |
| BaseAPI `GetMediUsageList` (AllowAnonymous) | bus 10000, **43 dòng** |
| BaseAPI `GetDrugFormulationUsageList` (AllowAnonymous) | bus 10000, **36 dòng** |
| BaseAPI `GetsysDepartList` | không token → 401 (đúng kỳ vọng); **app-token AuthCenter `GetAppToken His.NextJS → HIS.BaseAPI` → bus 10000, 18 khoa zt=1** (KS01 Khoa Noi, KS03 Khoa Ngoai, KS07 YHCT, KS09 Nội trú tổng hợp, KS04 Phụ sản, KS17 Điều dưỡng, KS18 Xét nghiệm, KS20 X-quang, KS19 Siêu âm…, KS21 Kho thuốc, KS22 Thu phí, KS90 Tài vụ, KS91 Thông tin, KS92 BHYT…). LƯU Ý probe: envelope AuthCenter dùng key PascalCase (`BusData.Data.Token` — chữ `Token` hoa); probe.py bản đầu tra key thường nên báo `token_obtained:false` sai — đã sửa, token lấy được thật |
| Sett `InHosBillUnpaid` zyh=01000 | code 10000, **0 dòng** → KPI tiền/công nợ LOẠI (xác nhận) |
| Sett `OrderQuery` VisitNo=2410120860003 | code 40004 "Không tìm thấy đơn hàng" → **0 đơn** (xác nhận) |
| Sett `OutpatRegRecord` kh=10000 | code 10000, **4 dòng**, ghf 0 + zlf 50 = **tổng phí 50 ₫**; các mzh 2410221740001, 2410221410001, 2410150920001, 2410120860003. LƯU Ý: 4 lần/50đ này gắn với **thẻ demo kh=10000**, phải ghi rõ trên UI là lịch sử của thẻ demo, không phải doanh thu hôm nay |

## 2. Thiết kế (theo RESEARCH-FEATURES-8 §#77 + trang #11 hiện có)

Mở rộng **cùng trang** `/dashboard-van-hanh` (giữ nguyên phần #11 `OpsDashboard`,
không sửa logic hiện có): thêm section quản trị phía dưới (component mới,
vd `AdminOpsDashboard.tsx`), 3 lớp:

1. **Hàng KPI tổng** — mỗi KPI đều có "so với cái gì":
   - Ca chờ khám: 1 — so với 1 BN nội trú trong dữ liệu (chờ : nội trú = 1:1).
   - BN nội trú: 1 (0 đang nằm / 1 đã ra viện theo cyrq — theo quy ước #11 hiện có:
     `OpsDashboard.tsx` đếm đã xuất viện = `cyrq` khác rỗng; ghi chú `zybz=3`
     chưa xác minh ý nghĩa, không suy diễn thêm).
   - Lần khám ngoại trú lịch sử (thẻ demo kh=10000): 4 lần, tổng phí 50 ₫ —
     ghi rõ "tổng phí LỊCH SỬ của thẻ demo, không phải doanh thu hôm nay".
   - Thuốc: 43 cách dùng / 36 dạng bào chế (so sánh 2 số với nhau).
   - Khoa: 18 khoa zt=1 (từ GetsysDepartList thật).
   - KHÔNG hiện KPI tiền nào khác, không doanh thu ngày, không công nợ,
     không dự báo census, không % lấp đầy, không thời gian chờ trung bình.
2. **Widget theo khoa** — mỗi khoa đúng 4 số: BN chờ khám / BN nội trú /
   BN đã ra viện / % lấp đầy. **% lấp đầy LOẠI** (không tổng số giường —
   xem #71/dot-78), ghi rõ trong widget. Join dữ liệu:
   - Chờ khám theo khoa: trực tiếp từ registration `ksmc`.
   - Nội trú/đã ra viện theo khoa: join `InHosPatientQuery.bqmc` → khu
     (`GetsysPatiAreaList`, bqCode/bqmc) → khoa (`GetsysWardDeptRelation`,
     deptCode→bqCode — dot-78 đã probe 4 dòng) → tên khoa (`GetsysDepartList`).
     Join lệch/thiếu thì widget khoa đó ghi rõ "chưa gán được khu" — không bịa.
   - Chỉ hiện widget cho khoa có ≥1 số khác 0, cộng 1 dòng tóm tắt "12 khoa còn
     lại: 0 ca chờ, 0 nội trú, 0 ra viện (0 dòng dữ liệu thật)" — demo 18 khoa
     nhưng dữ liệu chỉ chạm KS01 (+ khu→khoa qua quan hệ).
3. **Việc cần chú ý**:
   - BN chờ lâu nhất: 1 ca A Binh, ghsj 2024-10-12 — ghi rõ "dữ liệu demo từ
     2024, chờ ~2 năm trên giấy tờ vì demo không có ca mới".
   - Thuốc sắp hết hạn: **CHƯA CÓ DỮ LIỆU** (#82 chưa làm) — panel ghi rõ,
     không bịa, không hiện danh sách giả.
   - Ghi rõ trên toàn trang: "Số liệu demo ít (1 ca chờ + 1 BN nội trú + 0 đơn
     hàng) nên dashboard demo gần như toàn số 0/1 — giá trị chỉ hiện ở bệnh
     viện thật". KPI 0 ghi rõ là "0 dòng dữ liệu thật", không để bị hiểu là lỗi.

## 3. BFF mới (chỉ trong web-sett; tái dùng BFF đã wire, không viết lại)

Tái dùng nguyên: `/api/sett/registration`, `/api/sett/in-hos-patients`,
`/api/sett/reg-record?kh=10000`, `/api/drug-usage`, `/api/drug-formulations`.

Mới (theo mẫu `ward-bed.ts` của dot-78 trong `~/workspace/openhis-next-wt-dot78/apps/web-base-hosp/src/lib/` —
đọc kỹ file đó trước khi viết; app-token AuthCenter `GetAppToken`, cache
in-memory theo `exp`, xin lại trước 60s; envelope `{AppId:"His.NextJS",
Timestamp ISO8601, OrganizeId}` + Bearer):
- `src/lib/admin-ops.ts` (mới): `getDepartList` (GetsysDepartList),
  `getPatiAreas` (GetsysPatiAreaList), `getWardDeptRelations`
  (GetsysWardDeptRelation); `src/lib/env.ts`: thêm `authCenterUrl()`
  (throw nếu thiếu env, không default lén — web-sett hiện chưa có).
- BFF mới (session 401, upstream 502, rỗng → `found:false` / `[]` + note):
  `GET /api/danh-muc/khoa`, `GET /api/danh-muc/khu-benh`,
  `GET /api/danh-muc/khu-theo-khoa`.
- `src/lib/admin-ops-dashboard.ts` (mới, hàm thuần dễ unit test): join
  khu→khoa, đếm theo khoa, KPI + "so với", BN chờ lâu nhất (max ghsj cũ nhất).
- `src/components/AdminOpsDashboard.tsx` (mới) + sửa tối thiểu
  `src/app/dashboard-van-hanh/page.tsx` (thêm section + mô tả, giữ nguyên
  phần #11). Thêm mục vào `src/lib/blocked.ts` nếu cần (ghi giường/% lấp đầy/
  thuốc hết hạn chờ quyết — theo mẫu dot-78 `ward-bed-write`).
- `ROUTE-INVENTORY.md` (web-sett): cập nhật số liệu route `/dashboard-van-hanh`
  (DONE thêm #77) + § endpoint mới.
- KHÔNG chạm `Shell.tsx`, `middleware.ts`, plan, openhis-core, HO71, LOOP-1000.

## 4. Verify theo DOD

- lint + typecheck + unit test (vitest, thêm test cho hàm thuần join/đếm/KPI)
  + `next build` pass.
- Staging cổng 3528 (kiểm tra cổng trống trước khi dùng; xem `run-staging.sh`
  mẫu dot-78 trong wt-dot78; dừng staging sau vòng, không để chạy rác).
- E2E Playwright **Firefox** (máy chỉ có Firefox — xem bài học dot-78 §3.1:
  global-setup dùng `firefox`, không `chromium`; test BFF phải `goto()` trang
  trước khi `page.evaluate(fetch)` vì `about:blank` làm fetch tương đối lỗi;
  middleware Sett REWRITE hay redirect — kiểm tra thực tế, đừng giả định URL).
- Ảnh desktop 1440×900 + mobile 390×844, đo tràn ngang `scrollWidth−clientWidth`
  = 0px, **xem trực tiếp ít nhất 1 ảnh mỗi loại**.
- BFF có cookie trả đúng số probe (1 ca chờ / 1 BN / 18 khoa / 43+36 thuốc /
  4 lần 50đ); không cookie → 401.

## 5. Luật login cứng (bài học dot-77/78)

- Tối đa **1 login đúng** cho cả vòng; tái dùng storageState cho E2E cuối + chụp ảnh.
- Trước mỗi login: đọc script, xác nhận gửi `password=$MD5` tính bằng md5sum —
  KHÔNG BAO GIỜ gửi chuỗi hiển thị/redacted. Khi trích `UserPwdPlaintext` từ
  sqlcmd PHẢI lọc dòng `(N rows affected)` + trim, kiểm tra giá trị (độ dài,
  không chứa khoảng trắng/dòng lạ) trước khi gửi. 1 lần login sai → DỪNG ngay,
  điều tra, không retry; tài khoản khóa → DỪNG, báo coordinator, không tự UPDATE.
- sqlcmd: `~/workspace/mssql-tools/opt/mssql-tools18/bin/sqlcmd`,
  `LD_LIBRARY_PATH=~/workspace/mssql-tools/usr/lib/x86_64-linux-gnu`,
  `ODBCSYSINI=~/workspace`; `Sys_User.Account` là mã đăng nhập 000000;
  DB `NewtouchHIS_Base`. File mật khẩu tạm xóa sau vòng.
- Kiểm tra `Locked=0` trước và sau vòng (read-only `Sys_UserLogOn`).

## 6. Môi trường

- SQL 1433 đang LISTEN (đã kiểm tra lúc probe). Nếu chết: chạy
  `~/workspace/recovery.sh` rồi mới probe — không probe mù.
- RAM eo hẹp (~928 MB free lúc mở vòng): tối đa 1 agent build tại một thời điểm
  trong vòng này; không chạy nhiều `next build`/staging cùng lúc.
- 8015/8016 AuthCenter, 7001 BaseAPI, 7002 Sett.API, 5333 HOSP.API đang LISTEN.
