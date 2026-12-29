# Checklist GO/NO-GO demo tối 30/12 và sổ ZZFAKE — web-base-hosp (dot-3095)

Phạm vi: chỉ portal đầu tiên `web-base-hosp`, buổi giới thiệu tối
2026-12-30, kịch bản sáu chặng mười phút của
`docs/kich-ban-demo-6-chang-dot3088.md`. Cơ sở V2.2 `83ea59d50`:
ma trận 461/461 mục, pilot ghi 96+1+3 theo chốt của parent tại cơ sở
này (tài liệu này không tự đếm lại pilot). Tài liệu này là cổng quyết
định trước giờ demo và sổ theo dõi dữ liệu giả ZZFAKE; nó không phải
bằng chứng đã sẵn sàng, và slice dot-3095 không đăng nhập, không gửi
POST, không ghi cơ sở dữ liệu, không chạy seed hay cleanup thật.

Nguyên tắc không đổi: **dữ liệu giả mang dấu ZZFAKE nhìn thấy được và
phải được nói rõ là dữ liệu giả để trình diễn và kiểm thử; không
trình bày dữ liệu giả như dữ liệu thật; dữ liệu thật của bệnh viện chỉ
nhập khi triển khai thật; toàn bộ ZZFAKE phải dọn sạch, đếm về không
trước go-live** (trừ nhật ký kiểm toán `Sys_Log`, giữ dấu để truy
vết). Không bệnh nhân giả, không số liệu tài chính giả, không tên bệnh
viện thật bịa ra.

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** rà tài liệu và script seed hiện có —
   `docs/demo-data-flow-dot3036.md` (seed vai trò demo mặc định chạy
   khô), `docs/fake-seed-zzfake139.md`, `docs/fake-seed-zzfake153.md`,
   kịch bản sáu chặng dot-3088, checklist dot-3031, kiểm tra sẵn sàng
   dot-3055 và toàn bộ `scripts/fake-seed/` — trước khi viết cổng
   GO/NO-GO, không đoán trạng thái dữ liệu.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt ba mức
   quyết định tách bạch: GO trình diễn trực tiếp, GO chỉ bằng bộ ảnh
   dự phòng (nói rõ là ảnh chụp trước), và NO-GO hoãn buổi giới thiệu.
   Senior bác phương án che lỗi bằng dữ liệu mẫu, đăng nhập thử lại
   nhiều lần, và chạy cleanup ngay trước giờ demo.
3. **Development (phát triển):** chỉ thêm tài liệu này và khóa test
   `tests/unit/dot3095-demo-gonogo-zzfake.test.ts`; không sửa nghiệp
   vụ, không sửa script seed, không chạm portal khác.
4. **Testing (kiểm thử):** khóa test kiểm tra tài liệu đủ mục, mọi
   tuyến demo tồn tại thật trong `src/app`, mọi script được nhắc tới
   tồn tại thật, và tài liệu không khẳng định dữ liệu giả là thật.
5. **Review (rà soát lại):** đối chiếu sổ ZZFAKE từng chặng với kịch
   bản dot-3088 và bảng mười sáu màn của dot-3036; tồn đọng ghi thẳng
   ở mục cuối, không giấu.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3095-demo-gonogo-zzfake`, chờ parent kiểm tra, hợp nhất và
   đẩy; slice không tự hợp nhất, không tự đẩy, không chuyển portal.

## Sổ ZZFAKE theo sáu chặng demo

Đếm hiện trạng lấy từ lần rà `SELECT` chỉ đọc ngày 2026-12-29 ghi
trong `docs/demo-data-flow-dot3036.md`; trước giờ demo parent hoặc
người kiểm tra web chạy lại verify chỉ đọc ở mục lệnh bên dưới để xác
nhận đúng những dòng sẽ xuất hiện, vì số đếm có thể đã đổi sau các
vòng pilot.

### Chặng 1 — Đăng nhập và trang chủ (`/login`, `/`, `/gioi-thieu`)

- ZZFAKE xuất hiện: không có. Ảnh dự phòng: `01-dang-nhap`,
  `02-tong-quan`, `03-gioi-thieu`.
- Cách nói: nói trước quy ước ZZFAKE ngay ở chặng này để người xem
  nhận diện ở các chặng sau: “Dòng nào ghi ZZFAKE là dữ liệu giả có
  đánh dấu để trình diễn; dữ liệu thật của bệnh viện chỉ nhập khi
  triển khai thật, và toàn bộ ZZFAKE sẽ dọn sạch, đếm về không trước
  khi dùng thật.”
- Trạng thái kết nối trên trang chủ là trạng thái thật của môi trường
  trình diễn, nói đúng như màn hình cho thấy.

### Chặng 2 — Tổ chức, con người và phân quyền

Trang: `/to-chuc`, `/to-chuc/khoa-phong`, `/to-chuc/nhan-vien`,
`/to-chuc/nguoi-dung`, `/to-chuc/vai-tro`, `/to-chuc/phan-quyen`,
`/to-chuc/menu`. Ảnh dự phòng: `04-to-chuc`, `05-khoa-phong`,
`06-nhan-vien`, `07-nguoi-dung`, `08-vai-tro`, `09-phan-quyen`,
`10-menu`.

| Dòng ZZFAKE sẽ thấy | Ở màn | Họ và script dọn | Cách nói rõ |
|---|---|---|---|
| Tổ chức `ZZFAKE137`, `ZZFAKE_TOP` | `/to-chuc` | Họ 137, chưa có script cleanup trong repo (xem tồn đọng) | “Hai tổ chức ghi ZZFAKE là tổ chức giả để kiểm thử, không phải cơ sở y tế thật.” |
| Một khoa/phòng mã `ZZFAKE` | `/to-chuc/khoa-phong` | Chưa rõ họ, phải truy vết trước go-live | “Khoa/phòng mã ZZFAKE là dòng giả; khoa/phòng thật của bệnh viện nhập khi triển khai.” |
| Năm nhân viên ZZFAKE, gồm chuyên gia hội chẩn `ZZFAKE169A/B`, `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` | `/to-chuc/nhan-vien` | Họ 169/142/146 | “Nhân viên ghi ZZFAKE là hồ sơ giả có đánh dấu, không phải hồ sơ nhân sự thật.” |
| Tài khoản `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` đang khóa | `/to-chuc/nguoi-dung` | Họ 142/146, cấp quyền họ 149 | “Tài khoản giả đang khóa, chỉ để kiểm thử quyền và menu, không dùng đăng nhập trình diễn.” |
| Vai trò `ZZFAKE_MENU_A/B`, và `ZZFAKE3036_DEMO` nếu seed dot-3036 đã chạy thật | `/to-chuc/vai-tro`, `/to-chuc/phan-quyen` | Họ 146 và họ 3036 | “Vai trò ZZFAKE là vai trò giả; minh họa sửa chỉ trên dòng giả này rồi hoàn lại ngay.” |
| Không có ZZFAKE ở menu | `/to-chuc/menu` | — | “Menu là cấu trúc thật của môi trường trình diễn, hiển thị theo quyền được cấp.” |

Phần còn lại trên các màn này là dữ liệu mẫu của môi trường trình
diễn, không trình bày như dữ liệu thật của bệnh viện. Tên dòng giả
trong cơ sở dữ liệu có thể không có dấu tiếng Việt do cột mã hóa cũ
(xem tồn đọng); người giới thiệu nói tiếng Việt có dấu và chỉ rõ đó
là dòng giả.

### Chặng 3 — Dữ liệu cơ bản dùng chung (`/du-lieu-co-ban/thuoc`, `/du-lieu-co-ban/chan-doan`)

- ZZFAKE xuất hiện: không có trong danh mục thuốc và chẩn đoán theo
  lần rà dot-3036; nếu verify trước demo thấy dòng ZZFAKE bất ngờ ở
  hai màn này thì nói rõ là dòng giả ngay khi nó xuất hiện, không lướt
  qua. Ảnh dự phòng: `11-thuoc`, `12-chan-doan`.
- Cách nói: “Danh mục thuốc và chẩn đoán là dữ liệu mẫu của môi
  trường trình diễn để tra cứu thử bằng tiếng Việt có dấu và không
  dấu; danh mục thật của bệnh viện nạp và kiểm chứng khi triển
  khai.” Đồng bộ bảo hiểm y tế ra ngoài đang chặn có chủ đích vì an
  toàn, nói thẳng, không trình diễn gọi dịch vụ ngoài.

### Chặng 4 — Thanh toán (`/thanh-toan/hang-muc-phi`, `/thanh-toan/giuong-benh`)

- ZZFAKE xuất hiện: dòng phí giả họ `ZZFAKE137` nếu xuất hiện phải
  nói rõ là dữ liệu giả kiểm thử. Ảnh dự phòng: `13-hang-muc-phi`,
  `14-giuong-benh`.
- Cách nói: “Số liệu trên màn là dữ liệu mẫu, không phải bảng giá
  thật của bệnh viện; không con số nào ở đây là doanh thu hay bảng
  giá thật. Bảng giá thật và sơ đồ giường thật nạp trong giai đoạn
  triển khai.” Chỉ đọc và tìm kiếm, không sửa giá, không lưu thay đổi.

### Chặng 5 — Thông báo và hội chẩn (`/thong-bao`, `/he-thong/tu-van`)

- ZZFAKE xuất hiện: chuyên gia hội chẩn giả `ZZFAKE169A/B` ở khoa
  KS01 (họ 169, `cleanup-zzfake169-consult.sql`) và dòng tư vấn giả
  `ZZFAKE139` cố ý không gắn nhân viên thật (họ 139,
  `cleanup-zzfake139.sql`). Ảnh dự phòng: `15-thong-bao`,
  `16-hoi-chan`.
- Cách nói: “Chuyên gia ghi ZZFAKE169 là chuyên gia giả để kiểm thử
  hội chẩn; thông báo trên màn là dữ liệu mẫu của môi trường trình
  diễn.” Chỉ đọc danh sách, không gửi thông báo thật, không lưu hội
  chẩn giả thành hồ sơ thật.

### Chặng 6 — Kết và khung điện thoại (`/`)

- ZZFAKE xuất hiện: không có dòng mới; nhắc lại toàn bộ dòng ZZFAKE
  đã thấy là dữ liệu giả có đánh dấu, có kế hoạch dọn sạch đếm về
  không trước go-live, dữ liệu thật chỉ nhập khi triển khai tại bệnh
  viện. Ảnh dự phòng: `02-tong-quan` bản điện thoại.
- Nói thẳng giới hạn: đây là portal đầu tiên, các portal nghiệp vụ
  còn lại chuyển đổi sau khi portal này được chấp nhận; dùng thật cần
  dữ liệu bệnh viện thật, đào tạo và nghiệm thu với nhân viên thật.

### Họ ZZFAKE ngoài luồng sáu chặng nhưng vẫn trong sổ

Các họ sau không trình diễn trong sáu chặng nhưng vẫn phải đếm về
không trước go-live; người giới thiệu không mở các màn này trong buổi
demo, và nếu người xem hỏi thì trả lời đúng là dữ liệu giả kiểm thử:

| Họ | Nội dung giả | Script seed / verify / cleanup |
|---|---|---|
| ZZFAKE139 | Bảng nhà cung cấp giả (`xt_accessregistor`, `xt_sffl`, `sys_kmglzb/mx`, `Sys_StaffConsult`, `xt_accesscenter`), cột `zt` và dòng giả ở `Dzcf_CFYP_output` phía Sett | `seed-zzfake139.sql`, `verify-zzfake139.sql`, `cleanup-zzfake139.sql` |
| ZZFAKE142 | Tài khoản `ZZFAKE_ROOT` kiểm thử quyền gốc, đang khóa | `seed-zzfake142-root.sql`, `verify-zzfake142-root.sql`, `cleanup-zzfake142-root.sql` |
| ZZFAKE146 | Hai tài khoản/vai trò `ZZFAKE_MENU_A/B` kiểm thử menu theo quyền | `seed-zzfake146-menu.sql`, `verify-zzfake146-menu.sql`, `cleanup-zzfake146-menu.sql` |
| ZZFAKE149 | Cấp quyền đảo ngược cho `ZZFAKE_ROOT` | `seed-zzfake149-isroot-grant.sql`, `verify-zzfake149-isroot-grant.sql`, `cleanup-zzfake149-isroot-grant.sql` |
| ZZFAKE153 | Bổ sung đăng ký truy cập và đơn thuốc điện tử, sửa miền giá trị dòng giả họ 139 | `seed-zzfake153.sql`, `verify-zzfake153.sql`, `cleanup-zzfake153.sql` |
| ZZFAKE169 | Hai chuyên gia hội chẩn giả `ZZFAKE169A/B` | `seed-zzfake169-consult.sql`, `verify-zzfake169-consult.sql`, `cleanup-zzfake169-consult.sql` |
| ZZFAKE3036 | Một vai trò demo `ZZFAKE3036_DEMO`, seed mặc định chạy khô, chỉ tồn tại nếu parent đã chạy thật | `seed-demo-zzfake3036.sql`, `verify-demo-zzfake3036.sql`, `cleanup-demo-zzfake3036.sql` |
| Must-change | Cờ bắt đổi mật khẩu trên tài khoản giả | `verify-zzfake-must-change.sql`, `cleanup-zzfake-must-change.sql` |
| ZZFAKE137 và `ZZFAKE_TOP` | Tổ chức/khoa và danh mục phí giả vòng 137 | Chưa có script trong repo, xem tồn đọng |

## Lệnh verify và cleanup về không trước go-live (chỉ ghi, không chạy trong slice này)

Mọi lệnh dưới đây chỉ được ghi ra để parent hoặc người vận hành chạy
ở thời điểm thích hợp. Slice dot-3095 không chạy bất kỳ lệnh nào
trong mục này: không seed thật, không cleanup thật, không ghi cơ sở
dữ liệu. Chạy từ thư mục `nextjs/apps/web-base-hosp`, qua
`~/workspace/rs2-sql.sh` (không in bí mật ra nhật ký hay báo cáo).

### Verify chỉ đọc trước demo và sau cleanup

Các script verify chỉ chứa `SELECT`, an toàn để parent hoặc người
kiểm tra web chạy trước giờ demo nhằm biết chính xác dòng ZZFAKE nào
sẽ xuất hiện, và chạy lại sau cleanup để chứng minh đếm về không:

```bash
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/verify-demo-zzfake3036.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/verify-zzfake139.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/verify-zzfake142-root.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/verify-zzfake146-menu.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/verify-zzfake149-isroot-grant.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/verify-zzfake153.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/verify-zzfake169-consult.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/verify-zzfake-must-change.sql
```

`verify-demo-zzfake3036.sql` có phần kiểm tra về không cho các bảng
chính của mười sáu màn; mỗi họ còn lại phải qua verify riêng của họ
đó. Chỉ go-live khi mọi đếm ZZFAKE về không, trừ `Sys_Log`, và kết
quả được ghi lại. Còn dòng ZZFAKE không rõ họ thì dừng go-live và điều
tra, không xóa tay không truy vết.

### Cleanup từng họ, chỉ parent chạy sau demo và trước go-live

Điều kiện trước khi chạy cleanup thật: đã có bản sao lưu cơ sở dữ
liệu demo, tắt các cờ môi trường demo, khóa lại tài khoản giả, đọc
đầu mỗi script để xác nhận phạm vi, chạy từng họ một rồi verify họ đó
ngay. Riêng họ 3036 mặc định chạy khô (`@DryRun = 1` chỉ đếm kế
hoạch); chỉ đổi thành `0` một cách tường minh khi parent quyết định
xóa thật. Các script cleanup họ cũ không có cờ chạy khô: chúng chỉ
xóa dòng mang dấu của đúng họ đó và báo giữ lại dòng trùng mã khác
dấu, nhưng vẫn là lệnh ghi, tuyệt đối không chạy sát giờ demo.

Thứ tự an toàn theo phụ thuộc (cấp quyền trước tài khoản, họ 153
trước họ 139 vì họ 153 sửa miền giá trị trên dòng họ 139):

```bash
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/cleanup-zzfake-must-change.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/cleanup-demo-zzfake3036.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/cleanup-zzfake169-consult.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/cleanup-zzfake149-isroot-grant.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/cleanup-zzfake146-menu.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/cleanup-zzfake142-root.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/cleanup-zzfake153.sql
~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i scripts/fake-seed/cleanup-zzfake139.sql
```

Sau mỗi lệnh cleanup chạy lại verify của đúng họ đó; cuối cùng chạy
lại toàn bộ verify ở trên và ghi kết quả đếm về không. Họ 137 và
`ZZFAKE_TOP` chưa có lệnh cleanup trong repo: go-live bị chặn cho tới
khi parent truy được nhật ký seed vòng 137 hoặc viết script cleanup
có khóa test cho họ này. Không tự bịa lệnh xóa cho họ chưa rõ phạm
vi.

Seed cũng chỉ ghi lệnh, không chạy trong slice này: seed họ 3036 mặc
định chạy khô và chỉ parent mới đổi `@DryRun` thành `0` nếu muốn vai
trò `ZZFAKE3036_DEMO` xuất hiện ở chặng 2; không seed thêm dữ liệu
nghiệp vụ giả cho các màn đã có dữ liệu mẫu đủ dày.

## Checklist GO trước giờ demo

Mỗi mục chỉ đánh dấu xong khi có bằng chứng thật của parent hoặc
người kiểm tra web; tài liệu này không tự đánh dấu mục nào.

- [ ] Cổng lõi còn sống: cơ sở dữ liệu 1433, bộ nhớ đệm 6379, máy chủ
  tệp tĩnh 41142, API nền 7001, đăng nhập tập trung 5208, API của
  Base HOSP 5333 và portal Next.js 3533 tại `http://127.0.0.1:3533`
  (đúng địa chỉ số vì cookie gắn theo máy chủ; không dùng tên máy cục
  bộ khác). Các portal và dịch vụ không cần thiết đã tắt theo lệnh
  một portal để dành bộ nhớ.
- [ ] Bộ nhớ và đĩa còn đủ cho buổi demo; nếu cần dựng lại bản
  Next.js thì cổng bộ nhớ dựng lại vẫn là khả dụng tối thiểu 1400 MB
  với heap 1536, một bản dựng tại một thời điểm — không hạ cổng, không
  ép dựng dưới cổng. Không cần dựng lại thì dùng bản đã kiểm chứng.
- [ ] Đăng nhập đúng một lần sát giờ demo bằng tài khoản trình diễn,
  vào được trang chủ; phiên trượt ba mươi phút nên thao tác liên tục
  trong mười phút kịch bản. Sai một lần là dừng và điều tra, tuyệt
  đối không thử lại liên tục.
- [ ] Verify chỉ đọc ZZFAKE đã chạy và khớp sổ sáu chặng ở trên;
  người giới thiệu thuộc câu nói rõ dữ liệu mẫu từng chặng.
- [ ] Bộ ảnh dự phòng đủ mười sáu slug (`01-dang-nhap` đến
  `16-hoi-chan`), mỗi slug hai bản máy tính 1440×900 và điện thoại
  390×844, kèm kê khai; ảnh bị đá về trang đăng nhập tính là chưa
  đạt. Mở thử bộ ảnh trước giờ demo để chắc chắn đọc được ngoại
  tuyến.
- [ ] Sáu chặng đã tập dượt trọn vẹn ít nhất một lần gồm đường lui
  khi một màn lỗi: tải lại đúng một lần, vẫn lỗi thì nói rõ lỗi,
  chuyển ảnh dự phòng của đúng màn và đi tiếp.
- [ ] Chữ hiển thị trong luồng demo tiếng Việt có dấu đầy đủ; tồn
  đọng tên tổ chức demo còn ký tự Trung Quốc đã biết trước và có câu
  nói trung thực (xem tồn đọng), không đọc tên đó như tên bệnh viện
  thật.
- [ ] Không mở màn ngoài sáu chặng trong buổi demo, đặc biệt màn phụ
  thuộc Sett.API đang tắt và màn bảng nhà cung cấp giả; câu hỏi ngoài
  phạm vi ghi nhận và trả lời theo lộ trình, không hứa tính năng chưa
  có.

## Điều kiện NO-GO và đường lui

| Điều kiện | Quyết định | Đường lui trung thực |
|---|---|---|
| Bất kỳ cổng lõi nào tắt (1433, 6379, 41142, 7001, 5208, 5333, 3533) và không khôi phục được trước giờ demo | NO-GO trình diễn trực tiếp | GO chỉ bằng bộ ảnh dự phòng nếu đủ mười sáu slug hai kích thước, nói rõ đó là ảnh chụp trước và hẹn chạy trực tiếp lại; thiếu cả ảnh thì NO-GO, hoãn buổi giới thiệu |
| Đăng nhập sai một lần, hoặc tài khoản trình diễn bị khóa | NO-GO trình diễn trực tiếp, dừng ngay, không thử lại | Chuyển bộ ảnh dự phòng, nói rõ sự cố đăng nhập; chỉ điều tra và mở khóa theo quy trình của parent sau buổi, không tự cập nhật cơ sở dữ liệu để mở khóa |
| Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB mà bản hiện tại chưa kiểm chứng, hoặc đĩa đầy | NO-GO dựng lại và NO-GO trực tiếp trên bản chưa kiểm chứng | Dùng bản đã kiểm chứng nếu còn chạy, hoặc bộ ảnh dự phòng; không hạ cổng bộ nhớ, không tạo bộ nhớ ảo khi chưa có quyết định của người dùng |
| Bộ ảnh dự phòng thiếu slug, thiếu bản điện thoại, hoặc ảnh là trang đăng nhập đội lốt màn chức năng | NO-GO nếu đồng thời không trình diễn trực tiếp được trọn sáu chặng | Bổ sung ảnh bằng một lần đăng nhập của người kiểm tra web trước giờ demo; không đủ thì hoãn, không trình diễn chay không đường lui |
| Verify ZZFAKE cho thấy dòng giả ngoài sổ, hoặc dòng giả không còn dấu nhìn thấy được | NO-GO cho tới khi sổ được cập nhật và người giới thiệu thuộc câu nói rõ | Cập nhật sổ trong tài liệu này kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Một màn trong sáu chặng trắng hoặc lỗi lặp lại sau một lần tải lại | Không NO-GO toàn buổi nếu các chặng còn lại và ảnh dự phòng đủ | Nói rõ lỗi tại màn đó, mở ảnh dự phòng đúng slug, đi tiếp và ghi lỗi xử lý sau buổi giới thiệu |
| Phiên hết hạn giữa buổi | Không đăng nhập lại vội | Kết bằng ảnh `02-tong-quan`, nói rõ phiên đã hết hạn, hẹn trình diễn trực tiếp lại sau khi điều tra |

Quyết định GO cuối cùng thuộc parent sau khi đối chiếu bằng chứng
trực tiếp của người kiểm tra web; không tuyên bố sẵn sàng dựa trên số
vòng rà soát, ma trận 461/461 mục hay bản dựng thành công đơn thuần.

## Tồn đọng trung thực: nhà cung cấp, Sett, tên tổ chức

- **Bảng nhà cung cấp giả:** schema các bảng `xt_accessregistor`,
  `xt_sffl`, `sys_kmglzb/mx`, `Sys_StaffConsult`, `xt_accesscenter`
  và cột `zt` của `Dzcf_CFYP_output` là suy từ thực thể và dịch vụ
  gốc, không phải DDL thật của nhà cung cấp. Khi DDL thật về phải
  cleanup họ 139 và 153 rồi kiểm tra trực tiếp lại; lệch schema thì
  mở lại mục tương ứng. Các màn này ngoài sáu chặng, không trình diễn
  và không hứa như đã nối dữ liệu nhà cung cấp thật.
- **Sett.API đang tắt** theo lệnh một portal: màn đối chiếu hạng mục
  phục hồi gọi `/api/noi-tru/benh-nhan` sẽ lỗi 502. Màn này ngoài sáu
  chặng; không mở trong buổi demo, và nếu người xem hỏi về nội trú
  thì nói rõ phân hệ đó thuộc portal nghiệp vụ sau, chưa trình diễn
  hôm nay. Dòng giả họ 139 phía Sett (`Dzcf_CFYP_output`) vẫn nằm
  trong sổ cleanup trước go-live dù Sett.API đang tắt.
- **Tên tổ chức demo còn ký tự Trung Quốc:** vòng pilot ghi nhận màn
  `/to-chuc` còn sáu ký tự Trung Quốc ở tên tổ chức demo. Đây là dữ
  liệu mẫu của môi trường trình diễn chờ tên bệnh viện thật, không
  phải tên bệnh viện thật và không bịa tên thay thế. Cách nói: “Tên
  tổ chức trên màn là dữ liệu mẫu của môi trường trình diễn; tên và
  thông tin thật của bệnh viện nhập khi triển khai.” Không tuyên bố
  toàn bộ chữ hiển thị đã hết ký tự Trung Quốc cho tới khi dòng dữ
  liệu này được thay bằng dữ liệu thật.
- **Họ ZZFAKE137 và `ZZFAKE_TOP` chưa có script cleanup trong repo:**
  tài liệu họ 139 chỉ nhắc nhật ký seed vòng 137 ngoài repo. Đây là
  chặn go-live, không chặn buổi demo nếu người giới thiệu nói rõ hai
  dòng này là tổ chức giả; parent phải truy nhật ký hoặc viết cleanup
  có khóa test trước khi đếm về không được tuyên bố.
- **Khoa/phòng mã `ZZFAKE` chưa rõ họ:** phải truy vết nguồn seed
  trước go-live; còn dòng không rõ họ thì dừng go-live theo quy tắc ở
  mục lệnh.
- **Tên dòng giả không dấu do cột mã hóa cũ:** một số tên vai
  trò/nhân viên giả trong cơ sở dữ liệu không có dấu tiếng Việt; không
  tuyên bố các tên đó đạt chuẩn hiển thị có dấu, và không ghi dấu vào
  cột sẽ làm hỏng chữ.
- **Kiểm tra trình đọc màn hình thật chưa làm được** trong máy ảo hiện
  tại; không tuyên bố đạt đầy đủ khả năng tiếp cận.
- **Chưa nghiệm thu với nhân viên bệnh viện thật và chưa có dữ liệu
  bệnh viện thật:** buổi tối 30/12 là giới thiệu sản phẩm của portal
  đầu tiên, chưa phải nghiệm thu vận hành, và không chuyển sang
  portal tiếp theo cho tới khi người dùng đồng ý.
