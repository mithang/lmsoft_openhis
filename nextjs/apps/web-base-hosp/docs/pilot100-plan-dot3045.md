# Kế hoạch pilot demo 100 vòng — web-base-hosp (dot-3045, slice 3)

> Kiểm kê thật và ma trận phân bổ 100 vòng cho lệnh người dùng
> 2026-12-29: chạy 100 lần gstack giả lập pilot demo, kiểm thử tất cả
> chức năng/controller/action, gặp lỗi sửa rồi kiểm thử lại. Slice này
> **không đăng nhập thật, không POST, không chạy vòng nào** — chỉ lập
> kiểm kê, ma trận, harness và kế hoạch để web-checker chạy thật.
> Sổ theo dõi kết quả từng vòng vẫn là `docs/pilot100-tracker.md`.

## 1. Quy trình 6 bước và phê duyệt của senior

1. **Planning:** đếm bề mặt thật từ mã (không dùng số truyền miệng),
   đối chiếu chéo Next.js ↔ API .NET, xác định mẫu số pilot.
2. **Review:** senior rà soát thiết kế phân bổ: phủ kín trước vòng 91,
   hồi quy chạm lại toàn bộ ở vòng 91–100, persona theo họ nghiệp vụ,
   ghi chỉ trên dòng ZZFAKE đảo ngược được, khách P6 fail-closed.
   **Senior tự phê duyệt thiết kế này** (quy trình bắt buộc
   2026-12-24); thay đổi mẫu số phải qua kiểm kê lại bằng script,
   không sửa số bằng tay.
3. **Development:** `buildPilotMatrix`/`coverageReport` trong
   `scripts/pilot100-lib.mjs`, chế độ `--matrix` trong
   `scripts/pilot100-round.mjs` (kèm sửa lỗi `--inventory` im lặng
   không in JSON khi thiếu `--json`).
4. **Testing:** khóa `tests/unit/dot3045-basehosp-pilot100-matrix.test.ts`
   đếm lại từ mã thật, kiểm phủ kín/không trùng, an toàn harness.
5. **Review:** chạy `--matrix`/`--inventory`/dry-run thật, đọc báo cáo
   phủ; lệch kiểm kê hoặc thiếu phủ là exit 1, không tuyên bố đạt.
6. **Publishing:** commit trên nhánh slice, parent kiểm chứng rồi mới
   merge/push; slice không tự merge/push, không build nặng.

## 2. Số đếm thật tại base V2.2 `e190c5002`

Đếm bằng `node scripts/pilot100-round.mjs --inventory` (quét mã thật)
và đối chiếu chéo mã API:

| Hạng mục | Số thật | Nguồn |
|---|---:|---|
| Trang Next.js (`page.tsx`) | **69** | `src/app/**/page.tsx`; 61 href menu đã biết đều có trang thật |
| Tuyến BFF (`route.ts`) | **41** | `src/app/**/route.ts` |
| Action allowlist qua `/api/base` | **271** = 170 đọc + 101 ghi, giao nhau 0 | khóa `BASE_READ_ACTIONS`/`BASE_WRITE_ACTIONS` trong `src/lib/base-actions.ts` |
| Controller gốc của allowlist | **53** | tiền tố `<Controller>_<ActionGốc>` của 271 action |
| Tệp controller HOSP.API | 18 tệp, **10 lớp controller** | `Newtouch.HIS.Base.HOSP.API/Controllers/`; `BaseController` là lớp partial 9 tệp |
| Phương thức action `BaseController` | **282** | đếm phương thức public dạng `<Controller>_<Action>` |
| Allowlist có mặt trong API | **271/271** | đối chiếu chéo hai tập; 0 action thiếu phía API |
| Phương thức API ngoài allowlist | **11** | xem mục 3 — không gọi qua `/api/base` |

Lưu ý định nghĩa: **53 là controller gốc của allowlist**, không phải
số lớp controller API (10). Cả 271 action chạy qua
`POST {HOSP_API_URL}/api/Base/<Controller>_<ActionGốc>` trên
HOSP.API 5333. Ma trận gốc verify386 (538 mục = 502 action + 36 xuyên
suốt, mẫu số hiệu lực 461) là mẫu số review-100 riêng; pilot ánh xạ
kịch bản về mục A/X để truy lỗi, không tự nâng/hạ cấp mục nào.

## 3. Mười một phương thức API ngoài allowlist

`Combination_SaveYpYb`, `Combination_SaveYpcl`, `Combination_SaveYpxm`,
`CommonLibrary_SyncYbyp`, `GzybBaseInfo_SaveCodeConstrast`,
`Home_GetVisitNum`, `Registor_GetAccessKey`, `SysChargeItem_YibaoUploadApi`,
`SysMedicineAuthorityRelation_SubmitForm`, `SysMedicine_YibaoUploadApi`,
`User_SubmitRevisePassword`.

Nhóm này **không** thuộc 271 action pilot qua `/api/base`: một số có
đường riêng đã kiểm chứng (vd `Home_GetVisitNum` qua `/api/visit-num`,
đổi mật khẩu của chính mình qua `/api/doi-mat-khau`), số còn lại bị
chặn tường minh (gọi BHYT ra ngoài, lộ khóa truy cập). Pilot chỉ kiểm
chứng bị chặn/đường riêng đúng thiết kế, tuyệt đối không gọi thật ra
ngoài và không tự thêm vào allowlist.

## 4. Ma trận phân bổ 100 vòng

Sinh xác định bằng `node scripts/pilot100-round.mjs --matrix`
(JSON máy đọc, không đăng nhập/mạng/ghi; exit 1 nếu lệch kiểm kê
hoặc thiếu phủ). Nguyên tắc:

- **Vòng 1–90 phủ chính:** mỗi trang, tuyến BFF và action thuộc đúng
  một vòng; 53 controller đều xuất hiện. Trang/action/tuyến được chia
  lát liên tục cân bằng trong họ nghiệp vụ của chúng, nên các action
  cùng controller nằm gần nhau trong cùng ca làm việc.
- **Vòng 91–100 hồi quy chéo:** chạm lại toàn bộ 69 trang + 271
  action theo lát cắt thứ 10, kèm ca lỗi đã sửa thuộc lát; vòng 100
  quét cuối khách P6 mọi trang/BFF, đối chiếu menu 61 href, kiểm
  chứng không còn ZZFAKE và console sạch.
- **Persona:** P1 quản trị (phiên/tổ chức/hệ thống), P2 danh mục/dược,
  P3 thanh toán/BHYT, P4 phục hồi (vòng có action `Rehab*`), P5 thiếu
  quyền ghi ở vòng chia hết cho 5 (ghi phải bị chặn), P6 khách ở vòng
  1, 9, 96, 100. Chỉ P1 có tài khoản demo đã kiểm chứng; P2–P5 thiếu
  seed ZZFAKE thì vòng ghi BLOCKED kèm lý do, không thay bằng admin.
- **Chế độ vòng:** `guest` (chỉ GET), `read+negative`,
  `read+zzfake-write+negative` (ghi chỉ ZZFAKE đảo ngược, đếm dòng
  trước/sau, dọn và kiểm chứng), `regression`, `guest+final-sweep`.
  Probe âm tính phải thật sự không hợp lệ trước khi bấm lưu, kể cả
  trường hộp kiểm; không đệm khoảng trắng quanh mã thật.
- Kịch bản phân biệt vòng 1–20 (dot-3034) được giữ và trang phân bổ
  căn theo kịch bản; kịch bản có thể chạy thêm trang họ khác, phủ
  chính của trang đó vẫn nằm ở họ của nó.

| Vòng | Họ | Trang | Tuyến BFF | Controller | Action đọc/ghi |
|---:|---|---:|---:|---:|---:|
| 1–10 | Phiên và khung | 7 | 13 | 0 | 0/0 |
| 11–35 | Tổ chức và phân quyền | 13 | 4 | 11 | 40/38 |
| 36–60 | Dữ liệu cơ bản và dược | 22 | 17 | 18 | 62/24 |
| 61–80 | Thanh toán/BHYT, phục hồi, sản phẩm, từ điển | 22 | 5 | 19 | 54/29 |
| 81–90 | Hệ thống và thông báo | 5 | 2 | 5 | 14/10 |
| 91–100 | Hồi quy chéo và bền phiên | 69 (chạm lại) | 41 ở vòng 100 | 53 (chạm lại) | 170/101 (chạm lại) |
| **Tổng phủ chính 1–90** | | **69/69** | **41/41** | **53/53** | **271/271** |

Chi tiết từng vòng (trang, tuyến, action đọc/ghi, controller,
persona, chế độ) lấy từ `--matrix`; dry-run một vòng kèm phân bổ của
vòng đó: `node scripts/pilot100-round.mjs --round N --json`.

## 5. Cách chạy vòng thật (web-checker, ngoài slice này)

1. Dựng staging khi RAM available ≥1400MB: rebuild heap1536 dưới
   flock, một build tại một thời điểm; không hạ gate/heap.
2. Vòng khách P6 (1, 9, 96, 100): `--run-guest`, chỉ GET, 0 POST.
3. Vòng có phiên: đăng nhập đúng **một lần** theo giao thức (mật khẩu
   tính md5 bằng `md5sum` lúc chạy, không ghi vào tệp/báo cáo), xuất
   storageState, harness tái dùng qua `--run --storage-state <tệp>`;
   harness không chứa mật khẩu và chặn fail-closed mọi ghi không mang
   dấu ZZFAKE (POST đọc thuộc allowlist được đi).
4. Mỗi vòng chụp desktop 1440×900 + mobile 390×844, thu console, đo
   tràn ngang/control dưới 44px, ghi `result.json` và dòng tracker.
5. PASS/FAIL/BLOCKED theo mục 5 của `docs/pilot100-tracker.md`; vòng
   FAIL sửa gốc rồi kiểm thử lại đúng kịch bản mới tính hoàn thành;
   BLOCKED không đếm vào 100.

## 6. Giới hạn thật của slice này

- Chưa chạy vòng pilot nào: 0 lần đăng nhập, 0 POST, 0 dòng ZZFAKE.
  Ma trận là kế hoạch phủ kín đã kiểm chứng bằng script/test, không
  phải bằng chứng live; không tuyên bố vòng nào PASS.
- Vòng 1–20 trong tracker đang BLOCKED vì RAM gate (dot-3034); chạy
  lại nguyên trạng khi đủ RAM, không đếm hình thức.
- Persona P2–P5 chưa có seed tài khoản ZZFAKE đã kiểm chứng; thiếu
  seed thì BLOCKED, không mượn admin để tuyên bố đã kiểm phân quyền.
