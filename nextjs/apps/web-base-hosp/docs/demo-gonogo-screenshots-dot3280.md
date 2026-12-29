# Checklist GO/NO-GO và kiểm kê ảnh demo final27 — web-base-hosp (dot-3280)

Tài liệu này chốt quyết định cho buổi giới thiệu tối 2026-12-30 của
portal đầu tiên `web-base-hosp`, trên cơ sở V2.2 `cedfe23c8`, thay
thế chốt `docs/demo-gonogo-screenshots-dot3271.md`. Bằng chứng trực
tiếp mới nhất là lượt web-check final27 trên cơ sở `cbbfe90d7`:
PASS toàn bộ, bộ ảnh dự phòng chính thức là bộ final27 kiểm kê lại
thật trên đĩa ngày 2026-12-29. Kịch bản sáu chặng theo
`docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md`, bản rà soát tập
dượt `docs/kich-ban-demo-ra-soat-dot3266.md`, sổ pilot theo
`docs/pilot100-tracker.md`, kiểm tra chỉ đọc ZZFAKE theo
`docs/zzfake-verify-readonly-dot3251.md`, residual pilot theo
`docs/pilot-residual-production-dot3270.md`. Người giới thiệu cầm
bản chốt này, không cầm nhầm chốt dot-3271 hay dot-3264 đã bị thay
thế. Slice dot-3280 chỉ thêm tài liệu này và khóa test của nó:
không dựng bản mới, không đăng nhập, không gửi dữ liệu ghi, không
sửa nghiệp vụ, không chuyển sang portal khác, bảy API portal khác
và Sett.API giữ tắt, HO71 không đụng, không tự hợp nhất hay đẩy.

## Kết luận: GO có điều kiện, kèm giới hạn nói thẳng

**GO trình diễn trực tiếp sáu chặng** chỉ khi mọi điều kiện bắt
buộc sát giờ demo ở dưới đều đạt bằng bằng chứng trực tiếp trên
bản sẽ trình diễn tối 30/12. Đây là GO cho buổi giới thiệu portal
đầu tiên, không phải GO vận hành thật tại bệnh viện. Final27 đã
chứng minh trọn vòng trên `cbbfe90d7` gồm idle mười hai phút, nhưng
cơ sở `cedfe23c8` chưa có lượt web-check trực tiếp trọn vòng trên
chính cơ sở đó, nên sát giờ vẫn phải dựng lại và kiểm tra trực tiếp
trên bản sẽ trình diễn, không suy ra đạt chỉ từ final27.

Đồng thời là **NO-GO cho các tuyên bố sau**, bất kể buổi demo chạy
tốt đến đâu:

- NO-GO tuyên bố pilot đạt tuyệt đối: sổ còn một vòng PASS* ở
  vòng 11, không nói tròn thành đạt hết.
- NO-GO tuyên bố dùng thật ngay: chưa có dữ liệu bệnh viện thật,
  chưa đào tạo và nghiệm thu với nhân viên thật, dữ liệu mẫu
  ZZFAKE chưa dọn về không trước go-live.
- NO-GO trình diễn màn phụ thuộc Sett.API hoặc danh mục nhà cung
  cấp như dữ liệu thật: hai tồn đọng này ghi rõ ở mục residual,
  ngoài sáu chặng.
- NO-GO hứa thông báo đẩy thời gian thực đã chứng minh live trên
  bản demo hiện hành: chặng thông báo chỉ đọc danh sách, không
  gửi thật.
- NO-GO tuyên bố bản của cơ sở `cedfe23c8` đã được kiểm tra trực
  tiếp trọn vòng hay bộ ảnh final27 là ảnh của chính cơ sở
  `cedfe23c8`: final27 tại cơ sở `cbbfe90d7`, BUILD_ID
  `YI8HjfCGOipL2pBzUxQLE`, PASS toàn bộ gồm idle mười hai phút,
  nhưng phần chênh từ `cbbfe90d7` tới cơ sở này chưa có lượt
  web-check trực tiếp trọn vòng nào đóng.

Nếu một điều kiện bắt buộc không đạt, quyết định hạ xuống **GO chỉ
bằng bộ ảnh dự phòng 32/32** (nói rõ là ảnh chụp trước, đúng slug,
đúng thứ tự sáu chặng) khi bộ ảnh mở được ngoại tuyến; thiếu cả
đường trực tiếp lẫn bộ ảnh thì **NO-GO hoãn buổi giới thiệu**.
Không che lỗi bằng dữ liệu mẫu, không đăng nhập thử lại nhiều
lần, không chạy cleanup hay seed sát giờ demo, không bật thêm dịch
vụ ngoài phạm vi chỉ để làm đẹp con số khi chưa kiểm tra lại trực
tiếp.

## Trạng thái thật tại cơ sở cedfe23c8

- **Ma trận rà soát: 461/461 mục** (461 PASS, 0 PARTIAL, 77 mục
  SIGNED-OFF đã được người dùng ký bỏ). 461/461 là số mục, không
  phải số vòng; vòng rà soát cuối trước khi xóa Web MVC là vòng
  174. Hai con số này phải nói tách bạch, không gộp làm một.
- **Pilot demo một trăm vòng: 99+1+0 = 100**, tức 99 vòng PASS
  sạch, 1 vòng PASS* ở vòng 11 còn tồn đọng bảng nhà cung cấp
  `xt_mldz` vắng trong cơ sở dữ liệu trình diễn, và 0 vòng FAIL.
  PASS* không phải PASS sạch và không được nâng khống; chưa đạt
  100/100 sạch.
- **Bằng chứng trực tiếp gần nhất là final27 tại `cbbfe90d7`,
  PASS toàn bộ gồm idle:** cổng bộ nhớ đạt ngay mẫu đầu với bộ
  nhớ khả dụng 1803 MB (cổng 1400 MB không hạ, chờ 0 giây), dựng
  heap 1536 thành công BUILD_ID `YI8HjfCGOipL2pBzUxQLE` thay
  BUILD_ID `0z8WhG_9qTzqbUoqbLTUz` của final26, staging 3533 khỏe
  (`/api/health` trả đúng ứng dụng và cổng), đúng một lần đăng
  nhập demo thành công lần đầu lúc 18:31:13 ICT ngày 2026-12-29,
  tài khoản không bị khóa trước lẫn sau, 36 họ máy tính 36/36 và
  điện thoại 36/36 (tràn ngang tối đa 0, lỗi console 0, ảnh vỡ 0,
  HTTP 200 cả 72 lượt), demo sáu chặng 6/6 với 22 màn, demo16
  32/32, retest vòng 61 đạt 8/8 và vòng 100 đạt 68/68, validation
  invalid-before-save đạt với aborted_delta bằng 0, POST ghi của
  giao diện gửi đi bằng 0 (khóa liên động chặn 10 POST
  `/api/thong-bao` tự động của giao diện), 14 POST âm tính ZZFAKE
  đều bị từ chối và 0 write thành công, đếm 22 bảng trước bằng
  sau (13, 11, 161, 10, 214, 219, 93, 5854, 1925, 12, 4, 19, 3,
  5, 20, 4, 5, 18, 48, 4, 27, 58). Idle mười hai phút chạy trọn
  từ 18:36:57 tới 18:48:57 ICT, sau idle phiên còn 200, trang chủ
  hai kích thước 200, không bị đá phiên; từ đăng nhập tới sau
  idle là 17,73 phút. Trang `/to-chuc` còn 6 ký tự Trung Quốc
  trên cả hai kích thước do tên tổ chức dữ liệu mẫu, các trang
  còn lại 0 ký tự; residual tên tổ chức chưa đóng. Staging 3533
  đã dừng theo đúng PID sau lượt kiểm, bộ nhớ khả dụng lúc đóng
  vòng 1419 MB.
- **Lịch sử trước final27 nói thẳng, không dùng thay final27:**
  final26 tại `ca78b5a3d` BUILD_ID `0z8WhG_9qTzqbUoqbLTUz` PASS
  toàn bộ gồm idle mười hai phút, nay đã bị final27 thay thế làm
  bằng chứng gần nhất và bộ ảnh chính thức; final24 trên cơ sở
  `7f3379bbf` GATE_FAIL bộ nhớ, đỉnh 1280 MB dưới cổng 1400 MB
  không hạ, thư mục ảnh final24 demo16 trống 0 PNG; final18 là
  PARTIAL vì máy ảo khởi động lại cắt giữa demo16 ở 19/32 ảnh.
  Bộ dở dang 19/32 của final18 và thư mục ảnh final24 trống
  không phải bộ dự phòng, không trộn ảnh cũ và ảnh mới trong
  cùng một buổi.
- **Chưa có bằng chứng trực tiếp trọn vòng trên chính cơ sở
  `cedfe23c8` lúc kiểm kê.** Phần chênh từ `cbbfe90d7` tới cơ sở
  này trong `src` chỉ là sửa dấu tiếng Việt trong chú thích
  (25 tệp, 112 dòng đổi, toàn bộ dòng đổi đều nằm trong chú
  thích, thư mục `public` không đổi), cộng các tài liệu và khóa
  test của dot-3266 tới dot-3271 và bản chốt đếm final27 của
  parent; chưa lượt web-check nào dựng và kiểm trọn vòng trên
  chính cơ sở này. Vì vậy điều kiện sát giờ ở dưới là bắt buộc,
  không được bỏ qua bằng lập luận chênh lệch nhỏ hay chỉ là chú
  thích.

## Kiểm kê ảnh dự phòng final27: đủ 32/32

Thư mục ngoài kho `verify-demo-final27-shots/demo16/` chứa đủ
**32/32 tệp**, mười sáu slug nhân hai kích thước (máy tính
1440×900 và điện thoại 390×844), tổng dung lượng 4021400 byte.
Bảng dưới đây ghi dung lượng byte và băm SHA-256 mười hai ký tự
đầu của từng tệp, kiểm kê thật trên đĩa ngày 2026-12-29; khóa
test chỉ khóa nội dung tài liệu này trong kho, không phụ thuộc
đường dẫn ngoài kho.

| Slug | Tuyến | Máy tính: byte, băm | Điện thoại: byte, băm |
| --- | --- | --- | --- |
| `01-dang-nhap` | `/login` | 93033, `f9dbe1ef5843` | 69544, `d6131008f94b` |
| `02-tong-quan` | `/` | 254074, `3967d5051b04` | 114243, `9b1c208d367a` |
| `03-gioi-thieu` | `/gioi-thieu` | 249873, `71ce99556804` | 118521, `ab3ca0966b88` |
| `04-to-chuc` | `/to-chuc` | 143714, `dbba90cd494c` | 68614, `6722e6546b81` |
| `05-khoa-phong` | `/to-chuc/khoa-phong` | 208658, `8b82416e10dd` | 70020, `21340180e28d` |
| `06-nhan-vien` | `/to-chuc/nhan-vien` | 208438, `a2f6c5e5112d` | 81112, `e92d6867fb05` |
| `07-nguoi-dung` | `/to-chuc/nguoi-dung` | 228463, `20e8a1d2e17a` | 75852, `bfd4f8b2101f` |
| `08-vai-tro` | `/to-chuc/vai-tro` | 140945, `478359470d18` | 55214, `23405d4fd1a0` |
| `09-phan-quyen` | `/to-chuc/phan-quyen` | 95981, `2da9b7d1021e` | 56560, `ba8106c7050d` |
| `10-menu` | `/to-chuc/menu` | 138702, `1ef162ea1555` | 57419, `de0ec72e902e` |
| `11-thuoc` | `/du-lieu-co-ban/thuoc` | 171570, `b8992d5160ce` | 72916, `87696b86713a` |
| `12-chan-doan` | `/du-lieu-co-ban/chan-doan` | 175521, `17954650c49f` | 81868, `de3fd23ccae9` |
| `13-hang-muc-phi` | `/thanh-toan/hang-muc-phi` | 151925, `187c385ed2d7` | 70249, `f055c343f829` |
| `14-giuong-benh` | `/thanh-toan/giuong-benh` | 227825, `64ce1df9c6f5` | 81793, `f0a579722079` |
| `15-thong-bao` | `/thong-bao` | 189505, `b62c64bb1b4e` | 65760, `f7ac5b841aad` |
| `16-hoi-chan` | `/he-thong/tu-van` | 144801, `7ec961b29e3f` | 58687, `3564bc46c56b` |

Ngoài demo16 còn 31 PNG (trang chủ, demo sáu chặng, retest vòng
61 và vòng 100, validation, sau idle), tổng 63 PNG trong thư mục
final27. So với bộ final26, 30/32 tệp trùng băm; chỉ hai ảnh màn
thuốc `11-thuoc` khác ở cả hai kích thước (máy tính 171570 byte
so với 198586 byte, điện thoại 72916 byte so với 73807 byte),
tổng bộ final27 nhỏ hơn final26 27907 byte. Bộ chính thức là
final27 theo cơ sở và BUILD_ID, không trộn hai bộ. Bộ ảnh
final27 không phải ảnh của chính cơ sở `cedfe23c8`; khi dùng
đường dự phòng phải nói rõ đây là ảnh chụp trước trên bản
final27 tại `cbbfe90d7`.

## Điều kiện bắt buộc sát giờ demo tối 30/12

Thiếu một mục chặn là không GO trực tiếp; hạ xuống đường ảnh dự
phòng hoặc hoãn theo ba mức ở trên.

1. **Cổng lõi còn sống:** SQL, Redis, máy chủ tĩnh, BaseAPI, SSO,
   HOSP.API, AuthCenter và Manage đều nghe; portal Next.js 3533
   tại `http://127.0.0.1:3533` khỏe, SSO qua `127.0.0.1` không
   dùng localhost. Bảy API portal khác và Sett.API giữ tắt.
2. **Cổng bộ nhớ khi dựng lại (rebuild gate RAM):** bộ nhớ khả
   dụng tối thiểu 1400 MB với heap 1536, một bản dựng tại một
   thời điểm dưới khóa heavy-gate; không hạ cổng, không ép dựng
   dưới cổng, không tạo bộ nhớ ảo. Final27 đạt cổng 1803 MB ngay
   mẫu đầu tại `cbbfe90d7`; final24 GATE_FAIL đỉnh 1280 MB cho
   thấy cổng này có thể trượt thật, nên phải chừa thời gian chờ
   cổng trước giờ demo.
3. **Dựng lại và web-check trên bản sẽ trình diễn:** dựng bản
   production từ cơ sở sẽ demo, ghi BUILD_ID mới, rồi kiểm trực
   tiếp trọn vòng: ba mươi sáu họ chức năng đạt trực tiếp ở cả
   hai kích thước (36/36 máy tính và 36/36 điện thoại, tràn ngang
   0, lỗi console 0, ảnh vỡ 0), demo sáu chặng 6/6, ảnh demo16
   chụp lại đủ 32/32 nếu cơ sở đã đổi, validation
   invalid-before-save đạt, POST ghi của giao diện gửi đi bằng
   0, đếm 22 bảng trước bằng sau. Không dùng kết quả final27 để
   bỏ qua kiểm tra sát giờ trên bản khác cơ sở.
4. **Phiên rảnh (idle) đạt trên bản sẽ trình diễn:** idle mười
   hai phút trọn vẹn không bị đá phiên trên chính bản sẽ demo;
   final27 đã chứng minh idle tại `cbbfe90d7` từ 18:36:57 tới
   18:48:57 ICT nhưng không thay cho kiểm tra sát giờ.
5. **Đăng nhập an toàn đúng một lần:** kiểm tra mật khẩu tính
   runtime bằng md5sum trước, tài khoản không bị khóa, đúng một
   lần đăng nhập demo; sai một lần là dừng và điều tra, không
   thử lại, không đoán hay đặt lại mật khẩu.
6. **Bộ ảnh dự phòng 32/32 mở được ngoại tuyến:** sao lưu bộ ảnh
   final27 đã kiểm kê ở trên ra ít nhất hai nơi độc lập với máy
   ảo, mở thử từng slug theo thứ tự sáu chặng trước giờ demo;
   nếu đã chụp lại bộ mới ở mục 3 thì dùng bộ mới và kiểm kê lại
   dung lượng, không trộn hai bộ.
7. **Dữ liệu mẫu khớp sổ:** kiểm tra chỉ đọc ZZFAKE theo
   dot-3251 khớp sổ, không chạy cleanup hay seed sát giờ demo,
   không trình bày dòng ZZFAKE như dữ liệu thật.
8. **Sáu residual đã đọc lại:** người giới thiệu đọc lại mục
   residual dưới đây và dùng câu mẫu nói thẳng, không hứa quá
   bằng chứng.
9. **Tập dượt trọn mười phút ít nhất một lần** theo kịch bản sáu
   chặng trên bản sẽ trình diễn hoặc bộ ảnh dự phòng.

Mốc thời gian quyết định: trước giờ demo hai giờ kiểm cổng lõi,
bộ nhớ, quota bằng ghi thử thật; trước một giờ hoàn tất dựng lại
và web-check sát giờ; trước mười lăm phút đóng băng thay đổi,
chỉ còn quyết định GO trực tiếp, GO bằng ảnh dự phòng hay hoãn.
Quyết định GO cuối cùng thuộc parent.

## Sáu residual nói thẳng kèm câu mẫu

- **Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc và banner
  ba mục menu:** còn 6 ký tự Trung Quốc trên màn `/to-chuc` ở cả
  hai kích thước theo final27, do tên tổ chức dữ liệu mẫu chờ
  tên bệnh viện thật; các trang còn lại 0 ký tự. Câu mẫu: "Tên
  tổ chức trên màn là dữ liệu mẫu của môi trường trình diễn, khi
  triển khai thật sẽ thay bằng tên bệnh viện và dữ liệu thật."
- **Residual 2 — DDL và danh mục nhà cung cấp chưa có thật
  (vendor DDL):** một số bảng nhà cung cấp vắng trong cơ sở dữ
  liệu trình diễn, gồm tồn đọng vòng 11 PASS* với bảng `xt_mldz`;
  không nạp dòng mẫu vào bảng nhà cung cấp để che. Câu mẫu:
  "Phần danh mục nhà cung cấp đang chờ DDL và dữ liệu thật, tối
  nay tôi chỉ trình diễn phần đã có dữ liệu kiểm chứng."
- **Residual 3 — Sett.API và bảy API portal khác đang tắt theo
  lệnh một portal:** màn phụ thuộc Sett.API như đối chiếu nội
  trú chưa nối dữ liệu thật, ngoài sáu chặng. Câu mẫu: "Tối nay
  chỉ giới thiệu portal quản trị nền đầu tiên, các portal còn
  lại đang tắt để tập trung hoàn thiện từng portal."
- **Residual 4 — Thông báo thời gian thực chưa chứng minh
  live:** mã client đã có nhưng đường đẩy chưa chứng minh live
  trên bản demo, hub thông báo gốc chưa có xác thực theo
  residual dot-3270. Câu mẫu: "Tối nay tôi trình diễn đọc thông
  báo và hội chẩn, đường đẩy thời gian thực sẽ chứng minh riêng
  trước khi hứa với bệnh viện."
- **Residual 5 — ZZFAKE là dữ liệu mẫu có đánh dấu, chưa phải
  dữ liệu thật:** dòng mẫu ZZFAKE còn trong môi trường trình
  diễn, phải dọn đếm về không trước go-live. Câu mẫu: "Dữ liệu
  trên màn là dữ liệu mẫu có đánh dấu ZZFAKE, dữ liệu thật chỉ
  nạp khi lên production."
- **Residual 6 — Pilot còn PASS* vòng 11 và chưa nghiệm thu với
  nhân viên thật:** pilot 99+1+0 chưa đạt 100/100 sạch, chưa đào
  tạo và nghiệm thu với nhân viên bệnh viện thật. Câu mẫu: "Đây
  là portal đầu tiên để xem và đánh giá, bước tiếp theo là
  nghiệm thu với nhân viên thật trước khi dùng thật."

## Dự phòng sự cố sát giờ

- **Máy ảo khởi động lại (VM reboot) trước giờ demo:** staging
  3533 không tự lên lại sau reboot như các vòng final trước đã
  chứng minh; kiểm cổng lõi, dựng lại qua cổng bộ nhớ và
  web-check sát giờ lại từ đầu, không dùng bằng chứng trước
  reboot cho bản sau reboot. Không đủ thời gian thì hạ xuống GO
  chỉ bằng bộ ảnh dự phòng 32/32.
- **Máy ảo khởi động lại giữa buổi demo:** chuyển ngay sang bộ
  ảnh dự phòng theo đúng slug, nói rõ đang dùng ảnh chụp trước,
  không chờ khởi động lại trong im lặng.
- **Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB:** chờ cổng trong
  ngân sách thời gian đã chừa, không hạ cổng, không ép dựng;
  final24 GATE_FAIL đỉnh 1280 MB và final27 đạt 1803 MB cho thấy
  bộ nhớ dao động thật theo agent song song. Hết ngân sách chờ
  thì dùng bộ ảnh dự phòng.
- **Đĩa đầy, quota workspace chạm giới hạn hoặc bộ ảnh dự phòng
  không mở được:** đĩa còn trống không chứng minh còn quota
  workspace; kiểm quota bằng ghi thử thật trước giờ demo, giữ bộ
  ảnh ở hai nơi độc lập, không đụng worktree đang khóa hay HO71
  để giải phóng chỗ.
- **Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa:**
  dừng ngay, không thử lại, không đoán mật khẩu; hạ xuống bộ ảnh
  dự phòng và báo parent.
- **Phiên hết hạn giữa buổi:** đăng nhập lại đúng một lần theo
  quy tắc an toàn nếu còn ngân sách, nếu không chuyển sang bộ
  ảnh dự phòng; không đăng nhập thử nhiều lần.

Quyết định GO cuối cùng thuộc parent, và không chuyển sang
portal tiếp theo cho tới khi người dùng đồng ý.
