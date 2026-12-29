# Theo dõi pilot demo 100 vòng — web-base-hosp (gstack)

> Lệnh người dùng 2026-12-29 01:29 ICT: sau nghiên cứu ứng dụng tương
> tự, senior duyệt UI/UX và tiếng Việt có dấu đầy đủ, chạy 100 lần
> gstack giả lập pilot demo thật, kiểm thử tất cả chức năng /
> controller / action, gặp lỗi thì sửa rồi kiểm thử lại, ghi tiến độ
> từng vòng, không đếm hình thức. Tài liệu này là sổ theo dõi chính
> thức của 100 vòng. Bản nâng cấp UX đã merge ở base này; vòng có phiên bắt đầu khi
> parent/web-checker dựng staging và xuất storageState.

## 1. Phạm vi kiểm kê (đếm từ mã tại base V2.2 `65cc2fe64` (dot-3034))

- Trang Next.js: 69 `page.tsx` — dữ liệu cơ bản 22, thanh toán 14,
  tổ chức 13, hệ thống 5, sản phẩm 3, phục hồi 3, từ điển 2, đơn lẻ 7
  (trang chủ, đăng nhập, chọn cơ sở, đổi mật khẩu, thông báo, giới
  thiệu, cấm truy cập). Menu động qua `/api/menu`, 61 href đã biết có
  trang thật.
- Tuyến BFF: 41 `route.ts` (xác thực/phiên, `/api/base`, danh mục
  chuyên biệt, tổ chức/người dùng, thuốc/vật tư, thông báo, nội trú,
  in biểu mẫu/BHYT XML mẫu, từ điển, sức khỏe hệ thống).
- Action gốc qua allowlist BFF: 271 action (170 đọc + 101 ghi, 53
  controller) theo hợp đồng `<Controller>_<ActionGốc>`; ngoài
  allowlist chung còn đặt lại mật khẩu người khác (cổng admin riêng),
  đổi mật khẩu của chính mình, gửi thông báo, và nhóm bị chặn tường
  minh (gọi BHYT ra ngoài, lộ khóa truy cập, action chết ở gốc) — chỉ
  kiểm chứng bị chặn, tuyệt đối không gọi thật ra ngoài.
- Ma trận gốc 538 mục (502 action + 36 xuyên suốt), mẫu số hiệu lực
  461 sau ký bỏ 77 mục. Pilot ánh xạ kịch bản về mục A/X để truy lỗi,
  không tự nâng hay hạ cấp mục nào của ma trận.

## 2. Vai trò kịch bản

| Mã | Vai trò | Việc điển hình |
|---|---|---|
| P1 | Quản trị bệnh viện | Tổ chức, khoa/phòng, nhân viên, người dùng, vai trò, phân quyền, menu, ứng dụng, cấu hình |
| P2 | Nhân viên danh mục/dược | Thuốc, vật tư, nhà cung cấp, khoa dược, cửa sổ phát thuốc |
| P3 | Nhân viên thanh toán/BHYT | Hạng mục phí, phân loại phí, giường/phòng/khu, BHYT, ủy quyền thuốc |
| P4 | Nhân viên phục hồi chức năng | Hạng mục, phân loại, đối chiếu phục hồi |
| P5 | Người dùng thường thiếu quyền ghi | Chỉ đọc phần được cấp; mọi ghi phải bị chặn đúng thiết kế |
| P6 | Khách chưa đăng nhập | Liên kết sâu phải về đăng nhập/SSO, không lộ dữ liệu |

Chỉ P1 có tài khoản demo đã kiểm chứng. P2–P5 dùng tài khoản ZZFAKE
đảo ngược được; thiếu seed thì vòng ghi BLOCKED kèm lý do, không thay
bằng admin rồi tuyên bố đã kiểm thử phân quyền.

## 3. Phân bổ 100 vòng

- Vòng 1–10: phiên và khung (đăng nhập SSO/UALogin, chọn cơ sở, menu
  theo vai trò, trang chủ, thông báo, đổi mật khẩu, chờ qua mốc hết
  hạn rồi thao tác lại, đăng xuất, liên kết sâu, chuyển hướng cũ).
- Vòng 11–35: tổ chức và phân quyền, CRUD ZZFAKE, chặn ghi với P5.
- Vòng 36–60: dữ liệu cơ bản và dược, tìm/lọc/sắp xếp/phân trang,
  chi tiết động, CRUD ZZFAKE từng họ danh mục.
- Vòng 61–80: thanh toán/BHYT, phục hồi, sản phẩm, từ điển, in mẫu
  chỉ đọc.
- Vòng 81–90: hệ thống (báo cáo, cấu hình, đăng ký truy cập, thư
  viện chung, tư vấn/hội chẩn ZZFAKE), thông báo ZZFAKE.
- Vòng 91–100: hồi quy chéo, lặp lại ca lỗi đã sửa, di động toàn họ
  chính, khả năng tiếp cận 44px/hộp thoại, console sạch, đối chiếu
  menu 61 href + 69 trang, kiểm chứng không còn ZZFAKE sau dọn.

Mỗi họ chức năng có ít nhất một vòng đọc/tìm kiếm, một vòng ghi
ZZFAKE đảo ngược, một vòng âm tính fail-closed. Action nào trong 271
chưa được chạm tới sau vòng 90 phải liệt kê tường minh và bổ sung ở
vòng 91–100.

## 4. An toàn đăng nhập và ghi dữ liệu

- Tối đa một lần đăng nhập đúng cho mỗi vòng; mật khẩu tính md5 bằng
  `md5sum` lúc chạy, không ghi vào tệp/báo cáo. Harness không chứa
  mật khẩu: người kiểm tra đăng nhập theo giao thức rồi xuất
  storageState, harness tái dùng. Đăng nhập sai một lần là dừng vòng
  và điều tra, không thử lại; tài khoản bị khóa thì dừng và báo
  parent, không tự mở khóa.
- POST ghi chỉ trên dòng ZZFAKE đảo ngược được. Probe âm tính phải
  thật sự không hợp lệ trước khi bấm lưu, kể cả trường hộp kiểm;
  không đệm khoảng trắng quanh mã thật. Ghi ngoài ZZFAKE là FAIL vòng,
  công bố ngay và dọn đúng dòng đã tạo.
- Đếm dòng trước/sau mỗi vòng, dọn ZZFAKE của vòng và kiểm chứng;
  dòng còn sót ghi vào sổ ZZFAKE kèm script dọn. Cổng go-live: không
  còn dòng ZZFAKE nào.
- Chụp màn hình desktop 1440×900 và di động 390×844 (giả lập khung
  nhìn, không tuyên bố kiểm thử ứng dụng native), một Firefox headless
  tại một thời điểm.

## 5. Tiêu chí PASS / FAIL / BLOCKED và quy tắc đếm

PASS khi đồng thời: mọi bước đạt kết quả nghiệp vụ mong đợi (đọc nội
dung phản hồi, không chỉ mã trạng thái; HTTP 200 kèm thân lỗi là
FAIL), console không lỗi thuộc họ đang kiểm, desktop và di động đều
dùng được với control từ 44px, POST chỉ ZZFAKE và đã đảo ngược/dọn
khớp đếm dòng, phiên không hết hạn sai thiết kế, tiếng Việt có dấu và
không lộ mã trường thô.

FAIL khi sai nghiệp vụ, lỗi 500/thân lỗi, console lỗi thuộc họ kiểm,
ghi ngoài ZZFAKE, lộ dữ liệu/quyền, vỡ di động, hoặc phải đăng nhập
lần hai. Vòng FAIL phải sửa gốc rồi kiểm thử lại đúng kịch bản và ca
kề cận; chỉ khi kiểm thử lại PASS mới tính vòng hoàn thành. Lỗi thoáng
qua do ứng dụng bị khởi động lại giữa chừng được thử lại sạch tối đa
hai lần; chạy xanh nhờ đường tắt (kết quả rỗng, chưa gửi biểu mẫu,
chạm cổng kiểm tra thay vì đường chính) không phải PASS.

BLOCKED khi thiếu seed/vai trò/dữ liệu ngoài quyền tự quyết: ghi rõ
thiếu gì và ai quyết; BLOCKED không đếm vào 100 vòng PASS và phải
liệt kê trong tổng kết cuối.

Điểm sức khỏe gstack theo hạng mục đã kiểm tại vòng 10/50/100 trên
cùng phạm vi; hợp đồng chức năng báo pass/fail/blocked/not-run.

## 5b. Harness chạy vòng (dot-3034)

- `scripts/pilot100-lib.mjs`: quét kiểm kê thật từ mã (69 trang, 41
  tuyến BFF, 170 action đọc + 101 action ghi của 53 controller, 61
  href menu), registry persona/họ vòng, phân loại probe khách P6,
  cổng ghi fail-closed chỉ ZZFAKE.
- `scripts/pilot100-round.mjs` bốn chế độ: dry-run mặc định (không
  đăng nhập, không mạng, đối chiếu kiểm kê với mẫu số); `--inventory`
  xuất toàn bộ trang/tuyến/action/controller dạng JSON; `--run-guest`
  vòng thật P6 chỉ GET mọi trang + tuyến BFF (không POST); `--run
  --storage-state <tệp>` vòng thật có phiên bằng Playwright Firefox,
  chặn mọi ghi không mang dấu ZZFAKE, chụp desktop+mobile, thu
  console, ghi `result.json` vào thư mục bằng chứng. Exit 0 PASS,
  1 FAIL/lệch kiểm kê, 2 tham số/môi trường (portal chưa chạy, thiếu
  storageState/Playwright) kèm kết luận BLOCKED trong JSON.
- Khóa `tests/unit/dot3034-basehosp-pilot100-harness.test.ts` đếm lại
  bề mặt từ mã thật và khóa an toàn harness/tracker.
- Vòng cần đăng nhập do web-checker chạy: đăng nhập đúng một lần theo
  giao thức (md5 bằng `md5sum`), xuất storageState, rồi gọi `--run`;
  harness không bao giờ tự đăng nhập hay giữ mật khẩu.

## 6. Sổ pilot 100 vòng — trạng thái thật tại base V2.2 `73200339b` (live 51–75 + demo, BUILD_ID `j9MzHe9lfcJAkhlvSAz1i`)

Sổ này lập từ bằng chứng thật ngoài repo (thư mục goal
`hidden_files/`): `verify-pilot-live-1-25/results.json` +
`retest-results.json` + report, `verify-pilot-live-26-50/results.json`
(run2) + report, `verify-pilot-live-51-75/results.json` + `demo-results.json` + report (live 24 PASS / 1 FAIL),
`verify-pilot-live-76-100/results.json` + `report-webchecker.md`.
Không vòng nào được nâng khống: targeted/preflight không tính live
PASS, vòng FAIL đã sửa mã nhưng chưa retest live vẫn ghi FAIL.

### Tổng đếm thật (khóa bằng test dot3071)

- **90/100 vòng live PASS** sạch + **1 vòng PASS\*** residual vendor
  (vòng 11) + **9 vòng FAIL** (26, 32, 37, 38, 61, 84, 91, 95, 100) +
  **0 vòng CHƯA CHẠY LIVE**. Cộng đủ 100 vòng, **chưa đạt 100/100
  pilot live**.
- Vòng 1–25: 24 PASS (vòng 21 đạt ở retest) + vòng 11 PASS\*
  residual `xt_mldz`; 58 kiểm tra trang desktop/mobile + 29 API,
  1 lần đăng nhập/lượt, đếm dòng 8 bảng không đổi
  `13,11,161,10,19,20,5854,5`, Locked=0 trước/sau, 0 POST ghi dữ
  liệu (7 validator payload rỗng → 400 fail-closed).
- Vòng 26–50: 21 PASS / 4 FAIL, 144/151 checks, BUILD_ID
  `7-ghknlab5TOFyPWiEoAZ`, 1 lần đăng nhập, đếm dòng không đổi,
  0 dòng ZZFAKE tạo mới. Vòng 41 FAIL ở run1, sửa D1 dot-3052 rồi
  retest live PASS ở run2.
- Vòng 51–75: **24 PASS / 1 FAIL, 149/150 checks**, BUILD_ID
  `j9MzHe9lfcJAkhlvSAz1i`, 1 lần đăng nhập, retest khách (guest
  307/next, cắt access_token, header giả, HEAD, POST không 307,
  BFF 401, asset exempt) 17/17 PASS trước login, đếm dòng 11 bảng
  không đổi `13,11,308,87,43,71,262,1,58,5854,5`, Locked=0,
  interlock chặn 0 POST giao diện, ghi âm tính ZZFAKE 32/32 bị
  chặn 400. Vòng 61 FAIL chỉ vì BFF `/api/noi-tru/benh-nhan` 502
  Sett.API tắt theo lệnh một portal. Demo 6 chặng desktop+mobile
  6/6 PASS + idle 12 phút PASS trên cùng BUILD_ID (1 lần đăng
  nhập riêng, đếm dòng không đổi); residual: `/to-chuc` còn 6 ký
  tự CJK (tên tổ chức demo), interlock chặn 4 POST poll
  `/api/thong-bao` trong demo (0 ghi gửi đi).
- Vòng 76–100: 21 PASS / 4 FAIL, 449/460 checks, BUILD_ID
  `PSAnqUSulXSNZc7qm4dEZ`, 1 lần đăng nhập, khách vòng 100 PASS
  (69 trang khách 307, BFF khách 401), đếm dòng 12 bảng không đổi
  `13,11,308,87,43,71,262,1,58,5854,5,664`, Locked=0, interlock
  chặn 1 POST giao diện, 0 ghi dữ liệu.
- **Vòng 84, 91, 95, 100: FAIL, CHỜ RETEST live.** Lỗi gốc đã sửa
  ở dot-3069 và đã merge vào V2.2 (merge `59f371faa`): BFF map lỗi
  nghiệp vụ 40004 không `sub_code` → 400 (giữ 502 cho lỗi hệ
  thống/xác thực có `sub_code`), `AccessAuthRepo` null-guard hết
  NRE khóa không tồn tại, `AuthCancelAllOrganize` kiểm tồn tại hết
  Success giả. Retest live chưa chạy: cần parent deploy HOSP.API
  (backend) + rebuild Next.js (BFF) rồi chạy lại đúng 4 vòng.
  Kỳ vọng nói thẳng: vòng 84/95 hết NRE; vòng 91 còn 4 lưới
  `Combination_*` 502 do bảng/view vendor vắng; vòng 100 còn BFF
  `/api/noi-tru/benh-nhan` 502 vì Sett.API đang tắt theo lệnh một
  portal. Vòng 26/32 (sửa tiếp ở dot-3074) và 37/38 (sửa ở
  dot-3075, lưới BHYT vendor vắng hết 502 đỏ) cũng đã merge vào
  V2.2 và chưa retest live, vẫn FAIL.
- Ma trận review-100 giữ nguyên: 460/461 mục, vòng 174, chỉ
  X-34 PARTIAL; pilot không tự promote mục nào. Kiểm kê tại base:
  69 trang, 41 tuyến BFF, 271 action (170 đọc + 101 ghi, 53
  controller), 61 href menu.
- Lịch sử attempt cổng RAM 2026-12-29 03:13 ICT (vòng 1–20
  BLOCKED, GATE_FAIL) đã bị thay thế bởi các lượt live trên; chi
  tiết giữ ở mục 8, không còn là trạng thái hiện hành.

### Bảng từng vòng 1–100

| Vòng | Route / họ kiểm | Checks | Kết luận | Ghi chú thật / bằng chứng |
|---:|---|---:|---|---|
| 1 | `/to-chuc/khoa-phong` | 2 trang d/m | PASS | `Department_GetTreeGridJson` 200 |
| 2 | `/to-chuc/nhan-vien` | 2 trang d/m | PASS | `Staff_GetGridJson` 200 |
| 3 | `/to-chuc/nguoi-dung` | 2 trang d/m | PASS | `User_GetGridJson` 200 |
| 4 | `/to-chuc/vai-tro` | 2 trang d/m | PASS | `Role_GetGridJson` 200 |
| 5 | `/to-chuc/phan-quyen` | 2 trang d/m | PASS | `Role_GetGridJson` 200 |
| 6 | `/to-chuc/menu` | 2 trang d/m | PASS | `Module_GetTreeGridJson` 200 |
| 7 | `/to-chuc/nut-chuc-nang` | 2 trang d/m | PASS | `ModuleButton_GetGridJson` 200 |
| 8 | `/to-chuc/ung-dung` | 2 trang d/m | PASS | `Application_GetGridJson` 200 |
| 9 | `/to-chuc/chuc-vu` | 2 trang d/m | PASS | `Duty_GetGridJson` 200 |
| 10 | `/to-chuc/du-an` | 2 trang d/m | PASS | `Project_TreeViewdata` 200 |
| 11 | `/to-chuc/to-hop` | 2 trang d/m | PASS* | retest `Combination_GetMldzxxList` type=101 → 502 bảng vendor `xt_mldz` vắng (residual A021); tab mặc định dữ liệu thật 11 dòng |
| 12 | `/du-lieu-co-ban/dan-toc` + `/du-lieu-co-ban/quoc-tich` | 4 trang d/m | PASS | `SysNation_GetGridJson` 200, `SysNationality_GetGridJson` 200 |
| 13 | `/du-lieu-co-ban/chan-doan` | 2 trang d/m | PASS | `SysDiagnosis_GetGridJson` 200 |
| 14 | `/du-lieu-co-ban/danh-muc-thuoc` | 2 trang d/m | PASS | `SysMedicine_GetGridJson` 200 |
| 15 | `/du-lieu-co-ban/thuoc` | 2 trang d/m | PASS | `SysMedicine_GetGridJson` 200 |
| 16 | `/du-lieu-co-ban/vat-tu` | 2 trang d/m | PASS | `SysChargeItem_GetGridJson` 200 |
| 17 | `/du-lieu-co-ban/danh-muc-thu-phi` | 2 trang d/m | PASS | `SysChargeItem_GetGridJson` 200 |
| 18 | `/du-lieu-co-ban/nha-cung-cap-thuoc` | 2 trang d/m | PASS | `MedicineSupplier_GetGridJson` 200 |
| 19 | `/du-lieu-co-ban/dang-bao-che` + `/du-lieu-co-ban/don-vi-thuoc` | 4 trang d/m | PASS | `SysMedicineFormulation_GetGridJson` 200, `SysMedicineUnit_GetGridJson` 200 |
| 20 | `/du-lieu-co-ban/cach-dung-thuoc` | 2 trang d/m | PASS | `SysMedicineUsage_GetGridJson` 200 |
| 21 | `/du-lieu-co-ban/loai-khang-sinh` + `/du-lieu-co-ban/phan-loai-thuoc` | 4 trang d/m | PASS | retest `AntibioticType_SelectGridList` typelevel=1 → 200, 3 dòng (lượt đầu thiếu tham số 400) |
| 22 | `/du-lieu-co-ban/cua-so-phat-thuoc` + `/du-lieu-co-ban/khoa-duoc` | 4 trang d/m | PASS | `PharmacyDepartment_GetGridJson` 200, `PharmacyWindow_GetWindowsInformation` 200 |
| 23 | `/du-lieu-co-ban/chung-hau-dong-y` | 2 trang d/m | PASS | `SysTCMSyndrome_GetGridJson` 200 |
| 24 | `/du-lieu-co-ban/don-thuoc-dien-tu` | 2 trang d/m | PASS | `SysMedicineElectronicPrescription_GetGridJson` 200 |
| 25 | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | 2 trang d/m | PASS | `SysMedicineStorageIOMode_GetGridJson` 200 |
| 26 | `/to-chuc/vai-tro` | 4/5 | FAIL | `Role_DeleteForm` ZZFAKE → 502 “Không tìm thấy vai trò cần xóa” (chặn đúng, đếm dòng không đổi; cùng lớp lỗi nghiệp vụ 40004 đã sửa ở dot-3069, tiếp tục sửa ở dot-3074 trả 404 không tìm thấy vai trò, đã merge V2.2; CHỜ RETEST live) |
| 27 | `/to-chuc/phan-quyen` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 28 | `/to-chuc/nhan-vien` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 29 | `/to-chuc/nhan-vien` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 30 | `/to-chuc/nhan-vien` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 31 | `/to-chuc/nhan-vien` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 32 | `/to-chuc/nguoi-dung` | 3/5 | FAIL | `User_DisabledAccount`/`User_EnabledAccount` ZZFAKE → 502 “Không tìm thấy tài khoản.” (chặn đúng; cùng lớp 40004 đã sửa ở dot-3069, tiếp tục sửa ở dot-3074 trả 404 không tìm thấy tài khoản, đã merge V2.2; CHỜ RETEST live) |
| 33 | `/to-chuc/nguoi-dung` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 34 | `/to-chuc/nguoi-dung` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 35 | `/to-chuc/nguoi-dung` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 36 | `/du-lieu-co-ban/cach-dung-thuoc` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 37 | `/du-lieu-co-ban/chan-doan` | 6/7 | FAIL | `Combination_GetMldzxxList` → 502 bảng vendor `xt_mldz` vắng ở DB demo; trang vẫn đạt; đã sửa ở dot-3075 (HOSP.API nhận diện bảng vendor vắng, BFF trả lưới rỗng kèm ghi chú tiếng Việt có dấu, không bịa DDL/seed vendor), đã merge V2.2; CHỜ RETEST live |
| 38 | `/du-lieu-co-ban/chung-hau-dong-y` | 4/7 | FAIL | 3 lưới BHYT `Combination_GetYbclxxList`/`GetYbxmxxList`/`GetYpypxxList` → 502 bảng/view vendor vắng; lưới hệ thống đạt; đã sửa ở dot-3075 (lưới BHYT rỗng kèm ghi chú, lỗi DB khác giữ 502), đã merge V2.2; CHỜ RETEST live |
| 39 | `/du-lieu-co-ban/cua-so-phat-thuoc` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 40 | `/du-lieu-co-ban/dan-toc` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 41 | `/du-lieu-co-ban/dang-bao-che` | 7/7 | PASS | đạt sau sửa D1 dot-3052 (`MedicineSupplier_GetFormJson` khóa không phải số: 502 → 400 fail-closed), retest live run2 |
| 42 | `/du-lieu-co-ban/danh-muc-thu-phi` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 43 | `/du-lieu-co-ban/danh-muc-thu-phi/ZZFAKE-PILOT3052-KHONG-TON-TAI` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 44 | `/du-lieu-co-ban/danh-muc-thuoc` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 45 | `/du-lieu-co-ban/danh-muc-thuoc/ZZFAKE-PILOT3052-KHONG-TON-TAI` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 46 | `/du-lieu-co-ban/don-thuoc-dien-tu` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 47 | `/du-lieu-co-ban/don-vi-thuoc` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 48 | `/du-lieu-co-ban/khoa-duoc` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 49 | `/du-lieu-co-ban/khoa-duoc/danh-sach-mo` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 50 | `/du-lieu-co-ban/loai-khang-sinh` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 51 | `/du-lieu-co-ban/nha-cung-cap-thuoc` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 52 | `/du-lieu-co-ban/nha-cung-cap-thuoc/ZZFAKE-PILOT3057-KHONG-TON-TAI` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 53 | `/du-lieu-co-ban/phan-loai-thuoc` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 54 | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 55 | `/du-lieu-co-ban/quoc-tich` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 56 | `/du-lieu-co-ban/thuoc` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 57 | `/du-lieu-co-ban/vat-tu` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 58 | `/du-lieu-co-ban/dan-toc` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 59 | `/du-lieu-co-ban/quoc-tich` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 60 | `/du-lieu-co-ban/chung-hau-dong-y` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 61 | `/phuc-hoi/doi-chieu-hang-muc` | 7/8 | FAIL | BFF `/api/noi-tru/benh-nhan` → 502 Sett.API tắt theo lệnh một portal (giới hạn còn lại); trang + 3 đọc + 2 ghi âm tính đạt, đếm dòng không đổi |
| 62 | `/phuc-hoi/phan-loai-phi` | 8/8 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 63 | `/san-pham/loai-san-pham` | 8/8 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 64 | `/san-pham/phuong-thuc-nhap-xuat` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 65 | `/thanh-toan/co-so-bao-hiem-y-te` | 7/7 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 66 | `/thanh-toan/danh-muc-phan-loai-phi` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 67 | `/thanh-toan/du-lieu-bao-hiem-y-te` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 68 | `/thanh-toan/giuong-benh` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 69 | `/thanh-toan/hang-muc-phi` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 70 | `/thanh-toan/khu-phong` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 71 | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 72 | `/thanh-toan/phan-loai-phi` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 73 | `/thanh-toan/phan-loai-phi-benh-an` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 74 | `/thanh-toan/phong-benh` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 75 | `/thanh-toan/quan-he-phan-loai-phi` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 76 | `/thanh-toan/quan-he-uy-quyen-thuoc` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 77 | `/thanh-toan/tan-suat-y-lenh` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 78 | `/thanh-toan/uy-quyen-thuoc` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 79 | `/tu-dien` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 80 | `/tu-dien/loai-tu-dien` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 81 | `/he-thong/bao-cao` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 82 | `/he-thong/cau-hinh-toan-cuc` | 6/6 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 83 | `/he-thong/dang-ky-truy-cap` | 5/5 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 84 | `/he-thong/thu-vien-chung` | 4/5 | FAIL | `Registor_GetRegistorForm` khóa ZZFAKE không tồn tại → 502 NRE `AccessAuthRepo`; đã sửa null-guard dot-3069 (đã merge), CHỜ RETEST live sau deploy HOSP.API + rebuild |
| 85 | `/he-thong/tu-van` | 4/4 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 86 | `/he-thong/bao-cao` | 4/4 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 87 | `/he-thong/bao-cao` | 4/4 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 88 | `/he-thong/bao-cao` | 4/4 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 89 | `/he-thong/bao-cao` | 4/4 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 90 | `/he-thong/cau-hinh-toan-cuc` | 4/4 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 91 | hồi quy 7 trang: `/`, `/chon-co-so`, `/doi-mat-khau`, … | 30/36 | FAIL | 4 `Combination_GetMldzxxList`/`GetYbclxxList`/`GetYbxmxxList`/`GetYpypxxList` → 502 bảng/view vendor vắng (giới hạn vendor, kỳ vọng còn sau retest) + `Application_AuthAllOrganize` 502 lớp 40004 + `AuthCancelAllOrganize` 200 Success giả; hai ca sau đã sửa dot-3069, CHỜ RETEST live |
| 92 | hồi quy 7 trang: `/du-lieu-co-ban/dan-toc`, `/du-lieu-co-ban/dang-bao-che`, `/du-lieu-co-ban/danh-muc-thu-phi`, … | 35/35 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 93 | hồi quy 7 trang: `/du-lieu-co-ban/don-vi-thuoc`, `/du-lieu-co-ban/khoa-duoc`, `/du-lieu-co-ban/khoa-duoc/danh-sach-mo`, … | 35/35 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 94 | hồi quy 7 trang: `/du-lieu-co-ban/phuong-thuc-nhap-xuat`, `/du-lieu-co-ban/quoc-tich`, `/du-lieu-co-ban/thuoc`, … | 35/35 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 95 | hồi quy 6 trang: `/he-thong/cau-hinh-toan-cuc`, `/he-thong/dang-ky-truy-cap`, `/he-thong/thu-vien-chung`, … | 33/34 | FAIL | `Registor_GetRegistorForm` khóa ZZFAKE không tồn tại → 502 NRE như vòng 84; đã sửa dot-3069, CHỜ RETEST live (retest targeted dot-3054 trước đó không thay live) |
| 96 | hồi quy 7 trang: `/phuc-hoi/phan-loai-phi`, `/san-pham/don-vi-san-pham`, `/san-pham/loai-san-pham`, … | 35/35 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 97 | hồi quy 7 trang: `/thanh-toan/giuong-benh`, `/thanh-toan/hang-muc-phi`, `/thanh-toan/khu-phong`, … | 35/35 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 98 | hồi quy 7 trang: `/thanh-toan/quan-he-phan-loai-phi`, `/thanh-toan/quan-he-uy-quyen-thuoc`, `/thanh-toan/tan-suat-y-lenh`, … | 35/35 | PASS | live PASS lượt này (thay trạng thái retest targeted dot-3054 trước đó) |
| 99 | hồi quy 7 trang: `/to-chuc/du-an`, `/to-chuc/khoa-phong`, `/to-chuc/menu`, … | 35/35 | PASS | trang desktop+mobile 200, tràn ngang 0, console 0, CJK 0; đọc/ghi âm tính ZZFAKE đúng kỳ vọng |
| 100 | hồi quy 6 trang: `/to-chuc/phan-quyen`, `/to-chuc/to-hop`, `/to-chuc/ung-dung`, … | 66/69 | FAIL | `User_DisabledAccount`/`User_EnabledAccount` → 502 lớp 40004 (đã sửa dot-3069) + BFF `/api/noi-tru/benh-nhan` 502 vì Sett.API tắt theo lệnh một portal (giới hạn còn lại); CHỜ RETEST live |

### Chi tiết vòng 51–75 (dot-3082, áp lại khung dot-3081 theo live thật)

Khung dot-3081 lập lúc chưa có kết quả live nên ghi cả 25 vòng
chưa chạy live; khi merge vào V2.2 `d740adf00` sổ chính đã có live thật
nên khung đó lỗi thời và bị abort. Mục này giữ nguyên phần chi tiết
từng vòng của khung (đọc/ghi âm tính/BFF) nhưng chép kết luận và
checks thật từ `verify-pilot-live-51-75/results.json`
(`status=DONE`, BUILD_ID `j9MzHe9lfcJAkhlvSAz1i`,
`login_attempts=1`, Locked=0 trước/sau, đếm dòng 11 bảng không đổi
`counts_unchanged=true`, interlock chặn 0 POST giao diện, negotiate
0): **24 PASS / 1 FAIL (vòng 61)**, toàn sổ **90 PASS + 1 PASS\* +
9 FAIL + 0 vòng chưa chạy = 100**, vẫn **chưa đạt 100/100** pilot
live. Số vòng và kết luận trong bảng chi tiết in đậm để không đếm
trùng với bảng sổ chính 100 vòng ở trên.

Tổng **149/150 checks thật trên khung 150 = 50 trang + 61 đọc + 32 ghi âm tính + 7 BFF**
(2 trang desktop/mobile mỗi vòng + action đọc + probe ghi âm tính
ZZFAKE + BFF nếu có); check duy nhất không đạt là BFF vòng 61.
Lệch mẫu số ở retest sau này phải giải thích thay đổi driver, không
tự sửa mẫu số cho khớp.

| Vòng | Route | Đọc | Ghi âm tính | BFF | Checks thật | Rủi ro/ghi chú | Kết luận live |
|---:|---|---:|---:|---|---:|---|---|
| **51** | `/du-lieu-co-ban/nha-cung-cap-thuoc` | 2 | 1 | `/api/drug-usage` | 6/6 | — | **PASS** |
| **52** | `/du-lieu-co-ban/nha-cung-cap-thuoc/ZZFAKE-PILOT3057-KHONG-TON-TAI` | 2 | 1 | `/api/hosp/suppliers` | 6/6 | — | **PASS** |
| **53** | `/du-lieu-co-ban/phan-loai-thuoc` | 2 | 1 | — | 5/5 | retest action riêng đã live PASS ở lượt 76–100; vòng 53 live PASS ở lượt này | **PASS** |
| **54** | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | 3 | 0 | — | 5/5 | 2 action vendor-risk đã đạt live | **PASS** |
| **55** | `/du-lieu-co-ban/quoc-tich` | 3 | 0 | — | 5/5 | — | **PASS** |
| **56** | `/du-lieu-co-ban/thuoc` | 3 | 0 | — | 5/5 | 1 action vendor-risk đã đạt live | **PASS** |
| **57** | `/du-lieu-co-ban/vat-tu` | 0 | 3 | — | 5/5 | — | **PASS** |
| **58** | `/du-lieu-co-ban/dan-toc` | 2 | 1 | — | 5/5 | — | **PASS** |
| **59** | `/du-lieu-co-ban/quoc-tich` | 2 | 1 | — | 5/5 | — | **PASS** |
| **60** | `/du-lieu-co-ban/chung-hau-dong-y` | 2 | 1 | — | 5/5 | — | **PASS** |
| **61** | `/phuc-hoi/doi-chieu-hang-muc` | 3 | 2 | `/api/noi-tru/benh-nhan` | 7/8 | BFF `/api/noi-tru/benh-nhan` 502 Sett.API tắt theo lệnh một portal (giới hạn còn lại); CHỜ RETEST khi Sett.API chạy lại | **FAIL** |
| **62** | `/phuc-hoi/phan-loai-phi` | 4 | 1 | `/api/print/bhyt-xml-mau` | 8/8 | 3 action Gzyb vendor-risk đã đạt live | **PASS** |
| **63** | `/san-pham/loai-san-pham` | 3 | 2 | `/api/print/bieu-mau` | 8/8 | — | **PASS** |
| **64** | `/san-pham/phuong-thuc-nhap-xuat` | 2 | 2 | `/api/tu-dien` | 7/7 | — | **PASS** |
| **65** | `/thanh-toan/co-so-bao-hiem-y-te` | 2 | 2 | `/api/visit-num` | 7/7 | — | **PASS** |
| **66** | `/thanh-toan/danh-muc-phan-loai-phi` | 2 | 2 | — | 6/6 | — | **PASS** |
| **67** | `/thanh-toan/du-lieu-bao-hiem-y-te` | 4 | 0 | — | 6/6 | — | **PASS** |
| **68** | `/thanh-toan/giuong-benh` | 2 | 2 | — | 6/6 | — | **PASS** |
| **69** | `/thanh-toan/hang-muc-phi` | 3 | 1 | — | 6/6 | 3 action vendor-risk đã đạt live | **PASS** |
| **70** | `/thanh-toan/khu-phong` | 3 | 1 | — | 6/6 | 1 action vendor-risk đã đạt live | **PASS** |
| **71** | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep` | 3 | 1 | — | 6/6 | — | **PASS** |
| **72** | `/thanh-toan/phan-loai-phi` | 3 | 1 | — | 6/6 | — | **PASS** |
| **73** | `/thanh-toan/phan-loai-phi-benh-an` | 0 | 4 | — | 6/6 | — | **PASS** |
| **74** | `/thanh-toan/phong-benh` | 3 | 1 | — | 6/6 | — | **PASS** |
| **75** | `/thanh-toan/quan-he-phan-loai-phi` | 3 | 1 | — | 6/6 | — | **PASS** |

Điều kiện đổi kết luận các vòng FAIL còn lại (26, 32, 37, 38, 61,
84, 91, 95, 100) — chỉ đổi khi có retest live thật đúng kịch bản
vòng đó, chép nguyên kết luận từ `results.json` của lượt retest
(`status=DONE`, `build_id`, `login_attempts=1`, Locked=0 trước/sau,
đếm dòng không đổi, số POST giao diện bị interlock chặn và
negotiate ghi rõ; ảnh desktop+mobile). Vòng 26/32 đã sửa ở
dot-3074, vòng 37/38 đã sửa ở dot-3075, vòng 84/91/95/100 đã sửa ở
dot-3069 — cả ba đều đã merge vào V2.2 nhưng **sửa mã chưa retest vẫn FAIL**.
Vòng 61/100 còn phụ thuộc Sett.API đang tắt theo lệnh một portal;
502 vendor/Sett vẫn FAIL kèm nhãn nguyên nhân, không hạ chuẩn,
PASS\* chỉ khi residual được parent chấp nhận và ghi rõ như vòng 11.
Mỗi lượt retest cập nhật đồng bộ dòng vòng, tổng đếm toàn sổ (tổng
bốn nhóm luôn bằng 100) và test khóa `dot3071`/`dot3082` trong cùng
commit — test đỏ là tín hiệu bắt buộc rà lại số đếm, không sửa test
cho xanh hình thức.

## 7. Sổ lỗi và sổ ZZFAKE

- Sổ lỗi: mỗi lỗi một dòng (mã, vòng phát hiện, mức Critical/High/
  Medium/Low, hạng mục gstack, bước tái hiện, ảnh trước/sau, commit
  sửa, vòng kiểm thử lại, trạng thái verified/best-effort/reverted/
  deferred kèm lý do).
- P100-01 (tiền kiểm vòng 1-20, Medium, Functional): cổng ghi harness
  chặn cả POST đọc allowlist qua `/api/base` (vd `Duty_GetGridJson`)
  vì thân không chứa ZZFAKE, làm lưới danh mục không tải dữ liệu và
  vòng có phiên FAIL giả. Đã sửa trong `scripts/pilot100-lib.mjs`:
  POST đọc thuộc 170 action allowlist + negotiate `/api/thong-bao`
  được đi, ghi thật vẫn chỉ ZZFAKE; kiểm chứng `node --check`,
  dry-run vòng 15 và ba ca `isAllowedWrite` (đọc PASS, ghi thật bị
  chặn, ghi ZZFAKE được đi). Đã verified live ở các lượt vòng
  1–50 và 76–100 mục 6 (lưới danh mục tải dữ liệu thật, interlock
  chỉ chặn POST ghi ngoài ZZFAKE).
- Sổ ZZFAKE: mỗi dòng giả một dòng (vòng, bảng, mã ZZFAKE, script
  dọn, đã dọn và kiểm chứng hay còn sót). Chưa có dòng nào.
- Tổng kết vòng 10/50/100 và điểm sức khỏe: ghi tại đây khi tới mốc,
  kèm danh sách BLOCKED còn lại và action chưa chạm tới.

## 8. Nhật ký tiền kiểm harness (chưa tính vòng nào)

- 2026-12-29 02:49 ICT, base `65cc2fe64`, dot-3034: dry-run vòng
  1/10/35/60/80/90/100 PASS (exit 0, không đăng nhập/mạng/ghi), kiểm
  kê quét mã thật khớp 69 trang, 41 tuyến BFF, 271 action (170 đọc +
  101 ghi, 53 controller — đính chính số 50 ở thiết kế slice10), 61
  href menu; `--inventory` exit 0; khóa dot3034 vitest 5/5 PASS.
- Cùng thời điểm thử vòng khách P6 thật (`--round 9 --run-guest`, chỉ
  GET, 0 POST): BLOCKED exit 2 vì portal `127.0.0.1:3533` chưa chạy
  (ECONNREFUSED) và một tiến trình `next build` của slice khác đang
  chạy trên main tree nên không tự dựng portal tránh tranh chấp
  `.next`. Lần thử này KHÔNG tính là vòng 9; bảng trên giữ nguyên
  100 vòng chưa chạy tại thời điểm đó (đã thay thế bởi sổ mục 6).
  Web-checker dựng staging xong chạy lại
  `--run-guest` cho vòng khách và `--run --storage-state` cho vòng
  có phiên (đăng nhập đúng một lần theo giao thức).

- 2026-12-29 03:13–03:28 ICT, attempt vòng 1-20 (dot-3034, HEAD
  `614ec06ab`): rebuild web-base-hosp trong worktree dưới flock
  `heavy-gate.lock`, heap1536, poll RAM available tối đa 15 phút
  (61 mẫu/15 giây): peak 1398MB, median 442MB, cuối 239MB, dưới gate
  1400MB nên GATE_FAIL, không hạ gate/heap, không ép build. RAM tiếp
  tục quanh 250–590MB nên không dựng staging 3533/Firefox để tránh
  OOM/SQL; lõi 1433/6379/41142/7001/5208/5333/8015/8016 còn nghe,
  7 API shed (5320/5331/5332/5334–5337) + 7002 vẫn tắt, HO71 không
  đụng. Kết quả thật tại attempt đó: vòng 1-20 đều BLOCKED, 0 PASS,
  0 FAIL, 20 BLOCKED, không đếm vào 100; 0 lần đăng nhập, 0 POST,
  0 dòng ZZFAKE. Kịch bản phân biệt từng vòng 1-20 đã ghi vào
  registry `ROUND_SCENARIOS` trong `scripts/pilot100-lib.mjs` và
  harness đo thêm tràn ngang/control dưới 44px/chụp mọi trang hai
  viewport. Chạy lại nguyên vòng 1-20 khi RAM available ≥1400MB:
  rebuild heap1536 flock, staging 3533, khách P6 vòng 1/9 trước,
  rồi đúng một lần đăng nhập SSO và tái dùng storageState.
  Bằng chứng: `hidden_files/pilot100/build.log` (goal workspace).
