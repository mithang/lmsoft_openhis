# Dữ liệu và luồng demo Base HOSP — dot-3036 (kịch bản mười phút, mười sáu màn)

Base V2.2 `65cc2fe64`, nhánh `dot-3036-basehosp-demo-data`. Tài liệu này
bổ sung tầng dữ liệu cho checklist `docs/demo-ready-2026-12-30.md`
(dot-3031): rà dữ liệu ZZFAKE hiện hữu cho đúng mười sáu màn demo, chốt
seed tối thiểu còn thiếu, và khóa đường dọn sạch về không trước go-live.
Nguyên tắc không đổi: **dữ liệu giả phải nhìn thấy dấu ZZFAKE và được nói
rõ là giả; không trình bày dữ liệu giả như dữ liệu thật; dữ liệu bệnh
viện thật chỉ nhập khi triển khai thật.**

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** nghiên cứu cách các hệ quản trị bệnh viện
   trình diễn (đi theo luồng vận hành thật, mở đầu bằng giá trị, kết bằng
   giới hạn) và rà dữ liệu thật của môi trường demo bằng `SELECT` chỉ đọc
   ngày 2026-12-29 trước khi quyết định seed thêm hay không. Kết quả rà:
   danh mục dùng chung đã đủ dày để trình diễn (thuốc `xt_yp` 308 dòng,
   chẩn đoán `xt_zd` 37.781 dòng, hạng mục phí `xt_sfxm` 5.854 dòng,
   giường bệnh `xt_cw` 20 dòng, phòng hội chẩn `xt_zs` 29 dòng) và
   ZZFAKE hiện hữu đã phủ tổ chức, khoa/phòng, nhân viên, người dùng,
   vai trò và hội chẩn. Vì vậy **không seed thêm dữ liệu nghiệp vụ giả**
   cho các màn đã có dữ liệu — thêm dòng giả chỉ làm loãng buổi giới
   thiệu và tăng rủi ro hiểu nhầm.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt đúng một
   seed bổ sung tối thiểu: một vai trò demo `ZZFAKE3036_DEMO` không cấp
   quyền, không gắn người dùng, để màn Vai trò và Phân quyền có một dòng
   giả rõ ràng mà người giới thiệu được phép mở, sửa minh họa và hoàn lại
   mà không chạm vai trò thật. Senior bác các phương án: tạo bệnh nhân
   giả, tạo số liệu tài chính giả, tạo tên bệnh viện giả, và seed trùng
   các họ ZZFAKE cũ (139/142/146/149/153/169) — các họ đó giữ nguyên
   script dọn riêng của chúng.
3. **Development (phát triển):** ba script trong `scripts/fake-seed/` —
   `seed-demo-zzfake3036.sql`, `verify-demo-zzfake3036.sql`,
   `cleanup-demo-zzfake3036.sql` — cùng tài liệu này và khóa test
   `tests/unit/dot3036-basehosp-demo-data.test.ts`. Seed và cleanup mặc
   định **chạy khô (dry-run)**: chỉ `SELECT` đếm và in kế hoạch, không ghi
   cơ sở dữ liệu; chỉ khi người vận hành đổi `@DryRun` thành `0` một cách
   tường minh mới ghi, trong một giao dịch, và chạy lại là không nhân đôi
   (idempotent).
4. **Testing (kiểm thử):** khóa test dot3036 kiểm tra tài liệu đủ mười sáu
   màn, script mặc định chạy khô, dấu ZZFAKE3036 rõ ràng, cleanup chỉ xóa
   đúng dòng của seed này, verify chỉ đọc. Slice này không ghi cơ sở dữ
   liệu, không đăng nhập; bằng chứng hiện trạng lấy từ `SELECT` đếm chỉ
   đọc ngày 2026-12-29 ghi ở bảng dưới.
5. **Review (rà soát lại):** đối chiếu từng màn với nguồn dữ liệu và dòng
   ZZFAKE sẽ xuất hiện; màn nào ít dữ liệu hoặc phụ thuộc bảng nhà cung
   cấp thì ghi thẳng giới hạn và câu nói trung thực, không che bằng dữ
   liệu mẫu. Người kiểm tra web xác nhận trực tiếp trên portal thật trước
   buổi demo (ngoài phạm vi slice dữ liệu này).
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3036-basehosp-demo-data`, chờ parent kiểm tra, hợp nhất và đẩy;
   người làm slice không tự hợp nhất, không tự đẩy.

## Hiện trạng dữ liệu đã rà (SELECT chỉ đọc, 2026-12-29)

Đếm trên cơ sở dữ liệu demo `NewtouchHIS_Base`, tổ chức demo mã `DY`.
Cột ZZFAKE đếm dòng có mã/tên chứa dấu ZZFAKE theo từng bảng.

| Bảng | Tổng số dòng | Dòng ZZFAKE | Ghi chú cho demo |
|---|---:|---:|---|
| `Sys_Organize` | 4 | 2 (`ZZFAKE137`, `ZZFAKE_TOP`) | Màn Tổ chức sẽ thấy dòng giả, phải nói rõ |
| `Sys_Department` | 19 | 1 (mã `ZZFAKE`) | Màn Khoa/Phòng sẽ thấy dòng giả |
| `Sys_Staff` | 11 | 5 | `ZZFAKE169A/B`, `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` |
| `Sys_User` | 13 | 3 | `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` (khóa, không dùng đăng nhập demo) |
| `Sys_Role` | 161 | 2 | `ZZFAKE_MENU_A/B`; seed này thêm `ZZFAKE3036_DEMO` khi chạy thật |
| `Sys_Module` | 58 | 0 | Menu là cấu trúc thật của môi trường demo |
| `xt_yp` (thuốc) | 308 | 0 | Danh mục thuốc trình diễn bằng dữ liệu mẫu demo |
| `xt_zd` (chẩn đoán) | 37.781 | 0 | Danh mục chẩn đoán dày, tra cứu tốt |
| `xt_sfxm` (hạng mục phí) | 5.854 | 0 | Không nói đây là bảng giá của bệnh viện thật |
| `xt_cw` (giường bệnh) | 20 | 0 | Ít dòng: nói rõ là dữ liệu mẫu môi trường demo |
| `xt_zs` (phòng hội chẩn) | 29 | 0 | Chuyên gia giả ở `Sys_Staff` ZZFAKE169A/B khoa KS01 |
| `Sys_StaffConsult` | 1 | 1 | Dòng giả ZZFAKE139, cố ý không gắn nhân viên thật |

Lưu ý trung thực: tên vai trò/nhân viên giả trong cơ sở dữ liệu hiện
không có dấu (cột `varchar` mã hóa cũ làm hỏng dấu tiếng Việt, đã thấy
dòng thật bị hỏng dấu trong cùng bảng). Người giới thiệu nói tiếng Việt
có dấu và chỉ rõ đó là dòng giả; không tuyên bố tên dòng giả đạt chuẩn
hiển thị tiếng Việt có dấu — đây là tồn đọng mã hóa cột, không sửa bằng
cách ghi dấu vào cột sẽ bị hỏng.

## Mười sáu màn: nguồn dữ liệu, ZZFAKE xuất hiện, câu nói trung thực

| # | Phút | Màn hình | Nguồn dữ liệu | ZZFAKE sẽ thấy | Người giới thiệu nói rõ |
|---|---|---|---|---|---|
| 1 | 0:00–1:00 | `/login` | Tài khoản demo thật của môi trường demo | Không | Đăng nhập một lần; sai là dừng, không thử lại |
| 2 | 0:00–1:00 | `/` | Tổng quan từ dữ liệu nền demo | Không trực tiếp | Đây là cổng quản trị thật, không phải trang mẫu tĩnh |
| 3 | 1:00–2:00 | `/gioi-thieu` | Nội dung giới thiệu tĩnh, không số liệu bịa | Không | Phạm vi portal đầu tiên; chưa hứa portal còn lại |
| 4 | 2:00–3:30 | `/to-chuc` | `Sys_Organize` (4 dòng) | `ZZFAKE137`, `ZZFAKE_TOP` | Hai dòng ZZFAKE là tổ chức giả để kiểm thử, sẽ dọn trước go-live |
| 5 | 2:00–3:30 | `/to-chuc/khoa-phong` | `Sys_Department` (19 dòng) | 1 khoa mã `ZZFAKE` | Khoa thật của bệnh viện sẽ nhập khi triển khai thật |
| 6 | 3:30–5:00 | `/to-chuc/nhan-vien` | `Sys_Staff` (11 dòng) | 5 nhân viên ZZFAKE, gồm chuyên gia hội chẩn ZZFAKE169A/B | Nhân viên giả có dấu rõ; không phải hồ sơ nhân sự thật |
| 7 | 3:30–5:00 | `/to-chuc/nguoi-dung` | `Sys_User` (13 dòng) | `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` | Tài khoản giả đang khóa, chỉ để kiểm thử quyền/menu |
| 8 | 5:00–6:30 | `/to-chuc/vai-tro` | `Sys_Role` (161 dòng) | `ZZFAKE_MENU_A/B`, thêm `ZZFAKE3036_DEMO` nếu đã chạy seed thật | Chỉ sửa minh họa trên dòng ZZFAKE3036_DEMO rồi hoàn lại |
| 9 | 5:00–6:30 | `/to-chuc/phan-quyen` | `Sys_RoleAuthorize` theo vai trò chọn | Vai trò demo không có quyền cấp sẵn | Quyền rỗng của vai trò giả là trung thực, không cấp quyền thật để diễn |
| 10 | 5:00–6:30 | `/to-chuc/menu` | `Sys_Module` (58 dòng) | Không | Menu theo quyền; người dùng chỉ thấy mục được cấp |
| 11 | 6:30–8:00 | `/du-lieu-co-ban/thuoc` | `xt_yp` (308 dòng) | Không | Danh mục mẫu của môi trường demo, tra cứu tiếng Việt |
| 12 | 6:30–8:00 | `/du-lieu-co-ban/chan-doan` | `xt_zd` (37.781 dòng) | Không | Danh mục chẩn đoán dùng chung toàn viện |
| 13 | 8:00–9:00 | `/thanh-toan/hang-muc-phi` | `xt_sfxm` (5.854 dòng) | Không | Cấu trúc hạng mục phí; giá thật theo bệnh viện khi triển khai |
| 14 | 8:00–9:00 | `/thanh-toan/giuong-benh` | `xt_cw` (20 dòng) | Không | Ít giường vì dữ liệu mẫu; sơ đồ giường thật nhập sau |
| 15 | 9:00–10:00 | `/thong-bao` | Nhóm thông báo và hộp tin thật của môi trường demo | Không gửi thông báo giả trong demo | Không bấm gửi tới người thật; hộp tin rỗng thì nói rỗng |
| 16 | 9:00–10:00 | `/he-thong/tu-van` | `xt_zs` (29 phòng), chuyên gia ZZFAKE169A/B | Chuyên gia giả ở khoa KS01 | Không lưu hội chẩn giả thành hồ sơ thật; chỉ mở xem |

Quy tắc thao tác trong buổi demo: không bấm lưu trên biểu mẫu dữ liệu
thật; minh họa sửa chỉ trên dòng `ZZFAKE3036_DEMO` (vai trò) và hoàn lại
ngay; một màn lỗi thì nói rõ lỗi, chuyển ảnh chụp dự phòng của đúng màn
đó, không bấm thử lại và không đăng nhập lại liên tục.

## Seed, verify, cleanup của slice này

- **Seed** `seed-demo-zzfake3036.sql`: mặc định `@DryRun = 1` chỉ đếm và
  in kế hoạch. Khi parent quyết định chạy thật (`@DryRun = 0`), script
  kiểm tra đúng tổ chức demo `DY` và cấu trúc `Sys_Role`, chống chiếm mã
  trùng dòng không phải của seed, rồi chèn đúng một vai trò
  `ZZFAKE3036_DEMO` (mã định danh cố định họ `30360000-…`, người tạo
  `ZZFAKE3036`, thứ tự hiển thị cuối danh sách) trong một giao dịch.
  Chạy lại không nhân đôi và không sửa dòng đã có. Không tạo người dùng,
  không mật khẩu, không cấp quyền, không gắn nhân viên.
- **Verify** `verify-demo-zzfake3036.sql`: chỉ đọc (`SELECT`), đếm tổng và
  ZZFAKE cho các bảng của mười sáu màn, liệt kê dòng ZZFAKE sẽ xuất hiện,
  và in phần kiểm tra về không cho go-live. Chạy trước demo để biết
  chính xác người xem sẽ thấy dòng giả nào; chạy sau cleanup để chứng
  minh phần của slice này đã về không.
- **Cleanup** `cleanup-demo-zzfake3036.sql`: mặc định chạy khô; khi chạy
  thật chỉ xóa đúng vai trò `ZZFAKE3036_DEMO` cùng các dòng cấp quyền/gán
  người dùng gắn đúng vai trò đó nếu buổi demo đã tạo ra, theo thứ tự
  quyền → gán → vai trò, một giao dịch, chạy lại là không làm gì thêm.
  Không chạm dòng ZZFAKE của họ khác và không chạm dữ liệu thật.

## Dọn sạch toàn bộ ZZFAKE về không trước go-live

Vai trò demo của slice này chỉ là một phần. Trước go-live thật phải chạy
cleanup của từng họ và verify đếm về không (trừ nhật ký kiểm toán
`Sys_Log`, nơi dấu ZZFAKE được giữ để truy vết):

| Họ ZZFAKE | Script dọn hiện có | Phạm vi |
|---|---|---|
| ZZFAKE137 | Theo nhật ký seed vòng 137 | Tổ chức/khoa và danh mục phí giả vòng 137 |
| ZZFAKE139 | `cleanup-zzfake139.sql` | Bảng nhà cung cấp giả và dòng danh mục giả |
| ZZFAKE142 (`ZZFAKE_ROOT`) | `cleanup-zzfake142-root.sql` | Tài khoản quản trị gốc giả (tắt cờ môi trường demo trước) |
| ZZFAKE146 (`ZZFAKE_MENU_A/B`) | `cleanup-zzfake146-menu.sql` | Hai tài khoản/vai trò kiểm thử menu |
| ZZFAKE149 | `cleanup-zzfake149-isroot-grant.sql` | Cấp quyền đảo ngược cho `ZZFAKE_ROOT` |
| ZZFAKE153 | `cleanup-zzfake153.sql` | Phần bổ sung đăng ký truy cập/đơn thuốc điện tử |
| ZZFAKE169 | `cleanup-zzfake169-consult.sql` | Hai chuyên gia hội chẩn giả và phòng giả nếu đã tạo |
| ZZFAKE3036 | `cleanup-demo-zzfake3036.sql` | Vai trò demo của slice này |
| Must-change | `cleanup-zzfake-must-change.sql` | Cờ bắt đổi mật khẩu trên tài khoản giả |

Thứ tự an toàn: tắt các cờ môi trường demo, khóa lại tài khoản giả, chạy
cleanup từng họ, rồi chạy `verify-demo-zzfake3036.sql` và verify riêng
của từng họ; chỉ go-live khi mọi đếm ZZFAKE về không và kết quả được ghi
lại. Nếu còn dòng ZZFAKE không rõ họ, dừng go-live và điều tra, không xóa
tay không truy vết.

## Tiêu chí đạt của slice dữ liệu demo

1. Bảng mười sáu màn khớp kịch bản mười phút của dot-3031, mỗi màn có
   nguồn dữ liệu, ZZFAKE dự kiến và câu nói trung thực.
2. Hiện trạng đếm ZZFAKE có bằng chứng `SELECT` chỉ đọc, không ghi cơ sở
   dữ liệu trong slice, không đăng nhập tự ý.
3. Seed idempotent, dấu ZZFAKE3036 rõ, mặc định chạy khô; cleanup đưa
   phần của slice về không và không chạm họ khác; verify chỉ đọc.
4. Không bệnh nhân giả, không số liệu tài chính giả, không tên bệnh viện
   giả; dữ liệu giả không bao giờ được trình bày như dữ liệu thật.
5. Khóa test dot3036 đạt; commit cục bộ chờ parent, không tự hợp nhất,
   không tự đẩy, không chuyển sang portal tiếp theo.
