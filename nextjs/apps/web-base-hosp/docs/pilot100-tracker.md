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

## 6. Bảng tiến độ 100 vòng

### Trạng thái hiện hành tại base V2.2 `7e9dc3e6d` (dot-3063)

- Vòng 1–25: LIVE PASS (24 sạch + vòng 11 PASS* residual vendor
  `xt_mldz` vắng, A021). Bằng chứng ngoài repo:
  `hidden_files/verify-pilot-live-1-25-report.md`.
- Vòng 26–50: LIVE PASS* (21 PASS sạch, 144/151 checks; residual
  vòng 26/32 BFF 502 cho lỗi nghiệp vụ upstream, vòng 37/38 lưới
  BHYT 502 do bảng vendor vắng; vòng 41 đã sửa + retest live PASS).
  Bằng chứng: `hidden_files/verify-pilot-live-26-50-report.md`.
- Vòng 51–75: TARGETED PASS 25/25 (352 test), CHỜ LIVE BÙ — chưa
  tính live PASS. Bằng chứng:
  `hidden_files/verify-demo-slice6-pilot51-75.md`.
- Vòng 76–94, 96, 97, 99, 100: CHƯA CHẠY.
- Vòng 95, 98: ĐÃ RETEST targeted PASS (dot-3054, 226/226), CHỜ
  LIVE BÙ sau rebuild.
- Tổng: 50/100 live PASS kèm residual ghi rõ, 25 chờ live bù,
  2 retest chờ live bù, 23 chưa chạy. Chưa đạt 100/100 pilot live.
- Ma trận review-100: 460/461 mục, vòng 174, chỉ X-34 PARTIAL;
  pilot không tự promote mục nào.
- Kiểm kê tại base: 69 trang, 41 tuyến BFF, 271 action
  (170 đọc + 101 ghi, 53 controller), 61 href menu, 794 unit file /
  5176 decl trước test khóa dot-3063.

Bảng chi tiết dưới đây là lịch sử attempt RAM-gate 2026-12-29
03:13 ICT (vòng 1–20 BLOCKED), đã bị thay thế bởi trạng thái hiện
hành ở trên; không còn là trạng thái hiện hành.

Cột bằng chứng: ảnh desktop/di động và JSON lưu ngoài repo theo vòng
(`hidden_files/pilot100/round-NNN/`), bảng này chỉ ghi đường dẫn và
tóm tắt, không chứa mật khẩu/token/storageState.

| Vòng | Ngày/giờ ICT | BUILD_ID/commit | Persona | Kịch bản | Route/action | Login | POST ZZFAKE | Ảnh desktop/mobile | Console | Lỗi + mức | Sửa/retest | Kết luận |
|---:|---|---|---|---|---|---:|---|---|---|---|---|---|
| 1 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P6 | Khách chưa đăng nhập: mọi trang/BFF bảo vệ phải chặn | 69 trang + 41 BFF | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 2 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Đăng nhập SSO một lần, nhận phiên, trang chủ/menu | / + /api/auth/session + /api/menu | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 3 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Chọn cơ sở | /chon-co-so | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 4 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Menu theo vai trò desktop/di động | / + /to-chuc | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 5 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Trang chủ tổng quan | / | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 6 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Thông báo + biểu mẫu không hợp lệ | /thong-bao | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 7 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Đổi mật khẩu không hợp lệ trước khi lưu | /doi-mat-khau | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 8 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Phiên trượt sau thao tác lại | / + /thong-bao | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 9 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P6 | Liên kết sâu/chuyển hướng cũ | 69 trang + 41 BFF | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 10 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Giới thiệu/cấm truy cập/404/nút đăng xuất | /gioi-thieu + /forbidden | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 11 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Tổ chức: tìm/chi tiết/form không hợp lệ | /to-chuc | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 12 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Khoa/phòng: tìm/chi tiết/form không hợp lệ | /to-chuc/khoa-phong | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 13 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Nhân viên: tìm/chi tiết/form không hợp lệ | /to-chuc/nhan-vien | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 14 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Người dùng: tìm/chi tiết/form không hợp lệ | /to-chuc/nguoi-dung | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 15 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Vai trò ZZFAKE tạo/sửa/xóa | /to-chuc/vai-tro | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 16 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Phân quyền: cây quyền, không lưu thật | /to-chuc/phan-quyen | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 17 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Menu hệ thống: tìm/chi tiết | /to-chuc/menu | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 18 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Ứng dụng: danh sách/ủy quyền cơ sở | /to-chuc/ung-dung | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 19 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Chức vụ ZZFAKE + tổ hợp | /to-chuc/chuc-vu + /to-chuc/to-hop | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 20 | 2026-12-29 03:13–03:28 ICT | chưa rebuild (GATE_FAIL) | P1 | Dự án/nút chức năng; P5 tách BLOCKED | /to-chuc/du-an + /to-chuc/nut-chuc-nang | 0 | 0 | chưa chụp | chưa chạy | RAM gate | chạy lại khi RAM ≥1400MB | BLOCKED |
| 21 | | | | | | | | | | | | CHƯA CHẠY |
| 22 | | | | | | | | | | | | CHƯA CHẠY |
| 23 | | | | | | | | | | | | CHƯA CHẠY |
| 24 | | | | | | | | | | | | CHƯA CHẠY |
| 25 | | | | | | | | | | | | CHƯA CHẠY |
| 26 | | | | | | | | | | | | CHƯA CHẠY |
| 27 | | | | | | | | | | | | CHƯA CHẠY |
| 28 | | | | | | | | | | | | CHƯA CHẠY |
| 29 | | | | | | | | | | | | CHƯA CHẠY |
| 30 | | | | | | | | | | | | CHƯA CHẠY |
| 31 | | | | | | | | | | | | CHƯA CHẠY |
| 32 | | | | | | | | | | | | CHƯA CHẠY |
| 33 | | | | | | | | | | | | CHƯA CHẠY |
| 34 | | | | | | | | | | | | CHƯA CHẠY |
| 35 | | | | | | | | | | | | CHƯA CHẠY |
| 36 | | | | | | | | | | | | CHƯA CHẠY |
| 37 | | | | | | | | | | | | CHƯA CHẠY |
| 38 | | | | | | | | | | | | CHƯA CHẠY |
| 39 | | | | | | | | | | | | CHƯA CHẠY |
| 40 | | | | | | | | | | | | CHƯA CHẠY |
| 41 | | | | | | | | | | | | CHƯA CHẠY |
| 42 | | | | | | | | | | | | CHƯA CHẠY |
| 43 | | | | | | | | | | | | CHƯA CHẠY |
| 44 | | | | | | | | | | | | CHƯA CHẠY |
| 45 | | | | | | | | | | | | CHƯA CHẠY |
| 46 | | | | | | | | | | | | CHƯA CHẠY |
| 47 | | | | | | | | | | | | CHƯA CHẠY |
| 48 | | | | | | | | | | | | CHƯA CHẠY |
| 49 | | | | | | | | | | | | CHƯA CHẠY |
| 50 | | | | | | | | | | | | CHƯA CHẠY |
| 51 | | | | | | | | | | | | CHƯA CHẠY |
| 52 | | | | | | | | | | | | CHƯA CHẠY |
| 53 | | | | | | | | | | | | CHƯA CHẠY |
| 54 | | | | | | | | | | | | CHƯA CHẠY |
| 55 | | | | | | | | | | | | CHƯA CHẠY |
| 56 | | | | | | | | | | | | CHƯA CHẠY |
| 57 | | | | | | | | | | | | CHƯA CHẠY |
| 58 | | | | | | | | | | | | CHƯA CHẠY |
| 59 | | | | | | | | | | | | CHƯA CHẠY |
| 60 | | | | | | | | | | | | CHƯA CHẠY |
| 61 | | | | | | | | | | | | CHƯA CHẠY |
| 62 | | | | | | | | | | | | CHƯA CHẠY |
| 63 | | | | | | | | | | | | CHƯA CHẠY |
| 64 | | | | | | | | | | | | CHƯA CHẠY |
| 65 | | | | | | | | | | | | CHƯA CHẠY |
| 66 | | | | | | | | | | | | CHƯA CHẠY |
| 67 | | | | | | | | | | | | CHƯA CHẠY |
| 68 | | | | | | | | | | | | CHƯA CHẠY |
| 69 | | | | | | | | | | | | CHƯA CHẠY |
| 70 | | | | | | | | | | | | CHƯA CHẠY |
| 71 | | | | | | | | | | | | CHƯA CHẠY |
| 72 | | | | | | | | | | | | CHƯA CHẠY |
| 73 | | | | | | | | | | | | CHƯA CHẠY |
| 74 | | | | | | | | | | | | CHƯA CHẠY |
| 75 | | | | | | | | | | | | CHƯA CHẠY |
| 76 | | | | | | | | | | | | CHƯA CHẠY |
| 77 | | | | | | | | | | | | CHƯA CHẠY |
| 78 | | | | | | | | | | | | CHƯA CHẠY |
| 79 | | | | | | | | | | | | CHƯA CHẠY |
| 80 | | | | | | | | | | | | CHƯA CHẠY |
| 81 | | | | | | | | | | | | CHƯA CHẠY |
| 82 | | | | | | | | | | | | CHƯA CHẠY |
| 83 | | | | | | | | | | | | CHƯA CHẠY |
| 84 | | | | | | | | | | | | CHƯA CHẠY |
| 85 | | | | | | | | | | | | CHƯA CHẠY |
| 86 | | | | | | | | | | | | CHƯA CHẠY |
| 87 | | | | | | | | | | | | CHƯA CHẠY |
| 88 | | | | | | | | | | | | CHƯA CHẠY |
| 89 | | | | | | | | | | | | CHƯA CHẠY |
| 90 | | | | | | | | | | | | CHƯA CHẠY |
| 91 | | | | | | | | | | | | CHƯA CHẠY |
| 92 | | | | | | | | | | | | CHƯA CHẠY |
| 93 | | | | | | | | | | | | CHƯA CHẠY |
| 94 | | | | | | | | | | | | CHƯA CHẠY |
| 95 | | | | | | | | | | | | CHƯA CHẠY |
| 96 | | | | | | | | | | | | CHƯA CHẠY |
| 97 | | | | | | | | | | | | CHƯA CHẠY |
| 98 | | | | | | | | | | | | CHƯA CHẠY |
| 99 | | | | | | | | | | | | CHƯA CHẠY |
| 100 | | | | | | | | | | | | CHƯA CHẠY |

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
  chặn, ghi ZZFAKE được đi). Chưa verified live vì rebuild BLOCKED
  RAM dưới đây; trạng thái best-effort chờ vòng thật.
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
  100 vòng chưa chạy. Web-checker dựng staging xong chạy lại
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
  đụng. Kết quả thật: vòng 1-20 đều BLOCKED (bảng trên), 0 PASS,
  0 FAIL, 20 BLOCKED, không đếm vào 100; 0 lần đăng nhập, 0 POST,
  0 dòng ZZFAKE. Kịch bản phân biệt từng vòng 1-20 đã ghi vào
  registry `ROUND_SCENARIOS` trong `scripts/pilot100-lib.mjs` và
  harness đo thêm tràn ngang/control dưới 44px/chụp mọi trang hai
  viewport. Chạy lại nguyên vòng 1-20 khi RAM available ≥1400MB:
  rebuild heap1536 flock, staging 3533, khách P6 vòng 1/9 trước,
  rồi đúng một lần đăng nhập SSO và tái dùng storageState.
  Bằng chứng: `hidden_files/pilot100/build.log` (goal workspace).
