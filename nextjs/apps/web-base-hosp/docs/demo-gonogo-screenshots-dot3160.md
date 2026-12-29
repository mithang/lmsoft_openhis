# Checklist GO/NO-GO và kiểm kê ảnh dự phòng demo tối 30/12/2026 — web-base-hosp (dot-3160)

Tài liệu này là bản chốt lại trên cơ sở V2.2 `caed3b9df` cho buổi
giới thiệu tối 2026-12-30 của portal đầu tiên `web-base-hosp`,
thay thế chốt `docs/demo-gonogo-screenshots-dot3154.md` (cơ sở cũ
`d9570ea55`) bằng bằng chứng web-check final11 và kiểm kê lại thật
bộ ảnh dự phòng 32/32 trên đĩa ngày 2026-12-29. Kịch bản sáu chặng
theo `docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md` và bản rà
soát `docs/kich-ban-demo-ra-soat-dot3149.md`, sổ pilot theo
`docs/pilot100-tracker.md`, kiểm tra chỉ đọc ZZFAKE theo
`docs/zzfake-verify-readonly-dot3152.md`, residual pilot theo
`docs/pilot-residual-production-dot3153.md`. Người giới thiệu cầm
bản chốt mới nhất này kèm kịch bản, không cầm nhầm chốt dot-3154,
residual dot-3145 hay bản rà soát dot-3141 đã bị thay thế. Slice
dot-3160 chỉ thêm tài liệu này và khóa test của nó: không dựng bản
mới, không đăng nhập, không gửi dữ liệu ghi, không sửa nghiệp vụ,
không chuyển sang portal khác, bảy API portal khác và Sett.API
giữ tắt.

## Kết luận: GO có điều kiện, kèm giới hạn nói thẳng

**GO trình diễn trực tiếp sáu chặng** chỉ khi mọi điều kiện bắt
buộc sát giờ demo ở dưới đều đạt bằng bằng chứng trực tiếp trên
bản sẽ trình diễn. Đây là GO cho buổi giới thiệu portal đầu tiên,
không phải GO vận hành thật tại bệnh viện.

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
- NO-GO tuyên bố bản của cơ sở `caed3b9df` đã được kiểm tra trực
  tiếp: bằng chứng trực tiếp gần nhất là final11 tại `d9570ea55`,
  chưa có lượt trực tiếp trên chính cơ sở này.

Nếu một điều kiện bắt buộc không đạt, quyết định hạ xuống **GO chỉ
bằng bộ ảnh dự phòng 32/32** (nói rõ là ảnh chụp trước, đúng slug,
đúng thứ tự sáu chặng) khi bộ ảnh mở được ngoại tuyến; thiếu cả
đường trực tiếp lẫn bộ ảnh thì **NO-GO hoãn buổi giới thiệu**.
Không che lỗi bằng dữ liệu mẫu, không đăng nhập thử lại nhiều
lần, không chạy cleanup hay seed sát giờ demo, không bật thêm dịch
vụ ngoài phạm vi chỉ để làm đẹp con số khi chưa kiểm tra lại trực
tiếp.

## Trạng thái thật tại cơ sở caed3b9df

- **Ma trận rà soát: 461/461 mục** (461 PASS, 0 PARTIAL, 77 mục
  SIGNED-OFF đã được người dùng ký bỏ). 461/461 là số mục, không
  phải số vòng; vòng rà soát cuối trước khi xóa Web MVC là vòng
  174. Hai con số này phải nói tách bạch, không gộp làm một.
- **Pilot demo một trăm vòng: 99+1+0 = 100**, tức 99 vòng PASS
  sạch, 1 vòng PASS* ở vòng 11 còn tồn đọng bảng nhà cung cấp
  `xt_mldz` vắng trong cơ sở dữ liệu trình diễn, và 0 vòng FAIL.
  PASS* không phải PASS sạch và không được nâng khống; chưa đạt
  100/100 sạch.
- **Bằng chứng trực tiếp gần nhất là final11 tại `d9570ea55`, kết
  luận PASS toàn bộ, gồm idle mười hai phút:** cổng bộ nhớ đạt
  1491 MB ngay mẫu đầu (cổng 1400 MB không hạ), dựng heap 1536
  thành công BUILD_ID `euCEjn1i5MnoSQOs-AOWm` thay BUILD_ID
  `MlU32JFndKpromRaAzQ2b` của final10, staging 3533 khỏe, đúng
  một lần đăng nhập demo thành công và tài khoản không bị khóa
  trước lẫn sau, 36 họ máy tính 36/36 và điện thoại 36/36, demo
  sáu chặng 6/6 với 22 màn, demo16 32/32, retest vòng 61 đạt 8/8
  và vòng 100 đạt 68/68, validation invalid-before-save đạt, POST
  ghi của giao diện gửi đi bằng 0 (khóa liên động chặn 11 POST
  `/api/thong-bao` tự động của giao diện), write âm tính ZZFAKE
  đều bị từ chối và 0 write thành công, đếm 22 bảng trước bằng
  sau. Idle mười hai phút đạt: phiên không bị đá về đăng nhập,
  sau idle thao tác tiếp được ngay, đủ hai ảnh after-idle, tổng
  18,08 phút tính từ lúc đăng nhập. Residual cũ còn ghi màn tổ
  chức còn sáu ký tự Trung Quốc trong dữ liệu hiển thị. Sau
  final11 staging 3533 đã dừng có kiểm soát theo đúng tiến trình
  đã xác minh, bảy API portal khác và Sett.API vẫn tắt, nên sát
  giờ demo phải khởi động lại và kiểm tra lại, không suy ra đạt
  từ lượt final11. Kiểm tra cổng lúc kiểm kê dot-3160 khớp trạng
  thái đó: tám cổng lõi 1433, 6379, 41142, 7001, 5208, 8015,
  8016, 5333 đang mở, còn 3533, bảy API portal khác và Sett.API
  7002 đang đóng.
- **Chưa có bằng chứng trực tiếp trên chính cơ sở `caed3b9df`:**
  từ `d9570ea55` tới cơ sở này đã hợp nhất dot-3149, dot-3150,
  dot-3151, dot-3152, dot-3153, dot-3154 và commit đếm kiểm thử
  final11 của parent (866 tệp test đơn vị, 5662 khai báo test);
  sổ pilot không đổi trong khoảng này. Khác biệt mã nguồn nói
  thẳng: 37 tệp trong `src` đổi với 366 dòng thêm và 362 dòng xóa
  ở dot-3151, gần như toàn bộ là sửa dấu tiếng Việt trong chú
  thích, nhưng `src/app/layout.tsx` thêm một dòng mã chạy thật
  `colorScheme: 'light'` trong viewport; thư mục `public` không
  đổi trong khoảng này. Dòng colorScheme là phần chạy thật ở đầu
  trang, không phải chú thích, nên tài liệu này không tự đánh dấu
  điều kiện nào đã đạt trên `caed3b9df`: bản sẽ trình diễn phải
  được dựng lại qua cổng bộ nhớ và kiểm tra trực tiếp sát giờ,
  hoặc nếu parent quyết định trình diễn trên BUILD_ID
  `euCEjn1i5MnoSQOs-AOWm` của `d9570ea55` thì phải nói đúng cơ sở
  đó, không nói là bản của `caed3b9df`.
- **Bộ nhớ, đĩa và reboot lúc kiểm kê dot-3160 (2026-12-29):**
  máy ảo đã lên khoảng một giờ hai mươi bảy phút, RAM available
  đo được trong slice dao động 1142 MB tới 2220 MB, tức có mẫu
  dưới cổng dựng lại 1400 MB và có mẫu trên cổng, nhưng slice
  này bị cấm dựng lại nên không có bản dựng `caed3b9df` nào được
  tạo hay kiểm chứng ở đây; dao động hai phía của cổng trong vài
  phút là bằng chứng thật rằng không thể hứa trước cửa sổ dựng
  lại, cổng vẫn phải đo lại sát giờ và không hạ cổng. Đĩa hệ
  thống còn khoảng 43 GB trống nhưng quota workspace từng chạm
  giới hạn khi tạo worktree đầy đủ ở dot-3118, và worktree đầy đủ
  của slice này tạo thành công chỉ là bằng chứng ghi yếu, không
  thay kiểm tra quota bằng ghi thử sát giờ. Đây là bằng chứng thật
  rằng dự phòng reboot/RAM thấp và kiểm tra quota sát giờ là mục
  chặn, không phải thủ tục hình thức: nhìn dung lượng đĩa trống
  không đủ kết luận còn quota.

Câu nói trung thực khi được hỏi về pilot, đọc đúng nguyên văn ý:
“Portal đầu tiên đã qua một trăm vòng pilot demo trực tiếp: chín
mươi chín vòng PASS sạch, một vòng PASS* còn tồn đọng bảng nhà
cung cấp, không còn vòng FAIL trong sổ. Chúng tôi chưa tuyên bố
đạt tuyệt đối; vòng PASS* chỉ đóng khi có dữ liệu nhà cung cấp
thật và kiểm tra lại trực tiếp đạt toàn bộ.”

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** đối chiếu cơ sở `caed3b9df` với sổ
   pilot 99+1+0, checklist dot-3154, kịch bản dot-3101 và bản rà
   soát dot-3149, kiểm tra ZZFAKE dot-3152, residual dot-3153,
   báo cáo web-check final11 và bộ ảnh trên đĩa; không đoán trạng
   thái từ số vòng.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt GO
   có điều kiện cho sáu chặng, NO-GO cho năm tuyên bố ở trên, sáu
   residual phải nói thẳng kèm câu mẫu, và đường lui bằng bộ ảnh
   32/32 đã kiểm kê lại; bác phương án giấu tên tổ chức mẫu, hứa
   thời gian thực chưa chứng minh live, trình bày dữ liệu mẫu là
   dữ liệu thật, nói bộ ảnh là ảnh của bản hiện hành, nói bản
   `caed3b9df` đã kiểm tra trực tiếp, hoặc bật Sett.API sát giờ
   mà chưa kiểm tra lại trực tiếp.
3. **Development (phát triển):** chỉ thêm checklist này và khóa
   test `tests/unit/dot3160-demo-gonogo-screenshots.test.ts`;
   không chạm sổ pilot, kịch bản, mã nghiệp vụ hay portal khác.
4. **Testing (kiểm thử):** kiểm kê ảnh bằng đọc tiêu đề PNG, kích
   thước, dung lượng và băm SHA-256 từng tệp, không đăng nhập,
   không gửi dữ liệu ghi; khóa test targeted kiểm tra số đếm
   461/461 mục và 99+1+0, đủ mười sáu slug hai kích thước, đủ
   điều kiện bắt buộc sát giờ, đủ sáu residual kèm câu mẫu, đủ
   phương án dự phòng khi máy ảo khởi động lại hoặc bộ nhớ thấp,
   tài liệu tham chiếu tồn tại thật, không khẳng định sai, không
   ký tự Trung Quốc trong tài liệu, tiếng Việt có dấu.
5. **Review (rà soát lại):** đối chiếu từng residual với bằng
   chứng trực tiếp gần nhất; mục nào chưa có bằng chứng mới thì
   ghi chưa chứng minh, không suy ra đạt từ bản dựng hay test
   targeted.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3160-demo-gonogo`, chờ parent kiểm tra, hợp nhất và đẩy;
   slice không tự hợp nhất, không tự đẩy, không chuyển sang
   portal tiếp theo khi người dùng chưa đồng ý.

## Kiểm kê bộ ảnh dự phòng 32/32 hiện có

Bộ ảnh hiện có nằm ngoài kho mã, tại
`~/workspace/goals/openhis-next-js-portals-and-expo-mobile-app/hidden_files/verify-demo-final11-shots/demo16/`,
chụp trong lượt web-check final11 tại cơ sở `d9570ea55`, BUILD_ID
`euCEjn1i5MnoSQOs-AOWm`, sau một lần đăng nhập thật; lượt đó ghi
nhận mười sáu màn nhân hai kích thước đạt 32/32, không màn trắng,
không bị đá về đăng nhập, không tràn ngang. Slice này kiểm kê lại
trên đĩa ngày 2026-12-29: đủ **32/32 tệp**, mười sáu slug, mỗi
slug một bản máy tính 1440×900 và một bản điện thoại 390×844,
tổng dung lượng 4021400 byte. So với bộ final10 trong bảng
dot-3154, 31/32 tệp trùng nguyên dung lượng và băm; chỉ ảnh máy
tính của slug `04-to-chuc` đổi từ 143623 byte sang 143714 byte,
nên không tệp nào mất hay hỏng nhưng cũng không được trộn hai
bộ. Thư mục cha `verify-demo-final11-shots/` còn 31 PNG ngoài
demo16, gồm đủ hai ảnh after-idle
`after-idle-home-desktop.png` 252797 byte băm `f663709ee663` và
`after-idle-home-mobile.png` 114243 byte băm `9b1c208d367a`; 31
ảnh đó không thay bộ dự phòng 32/32. Cột băm là mười hai ký tự
đầu của SHA-256 từng tệp để đối chiếu bản sao ngoại tuyến. Ảnh
không đưa vào kho mã; parent giữ bộ ảnh và sao lưu ngoại tuyến
trước giờ demo theo mục chặn ở dưới.

| Slug | Tuyến | Máy tính 1440×900 (byte, băm) | Điện thoại 390×844 (byte, băm) |
|---|---|---:|---:|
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

Giới hạn của bộ ảnh phải nói thẳng: đây là ảnh chụp trước tại cơ
sở `d9570ea55`, không phải ảnh của chính cơ sở `caed3b9df`; thay
đổi từ đó gồm một dòng colorScheme ở đầu trang nên mười sáu màn
vẫn đại diện đúng nội dung, nhưng khi trình chiếu bằng ảnh phải
nói rõ là ảnh chụp trước, không giả vờ hệ thống đang chạy trực
tiếp. Nếu sát giờ demo có cửa sổ bộ nhớ đạt cổng và người kiểm
tra web chụp lại bộ mới trên bản hiện hành thì thay toàn bộ bộ
ảnh và kiểm kê lại băm; không trộn ảnh cũ và ảnh mới trong cùng
một buổi.

## Điều kiện bắt buộc sát giờ demo (mục chặn)

Mỗi mục chỉ đánh dấu xong khi có bằng chứng thật sát giờ của
parent hoặc người kiểm tra web trên bản sẽ trình diễn. Thiếu một
mục chặn là không GO trực tiếp.

- [ ] **Cổng lõi còn sống:** cơ sở dữ liệu 1433, bộ nhớ đệm 6379,
  máy chủ tệp tĩnh 41142, API nền 7001, đăng nhập tập trung 5208,
  hai dịch vụ lõi 8015 và 8016, API của Base HOSP 5333 và portal
  Next.js 3533 tại `http://127.0.0.1:3533` (đúng địa chỉ số vì
  cookie gắn theo máy chủ). Bảy API portal khác 5320, 5331, 5332,
  5334, 5335, 5336, 5337 và Sett.API 7002 giữ tắt để dành bộ nhớ
  cho đúng portal đầu tiên. Sau final11 staging 3533 đã dừng có
  kiểm soát và sau reboot staging 3533 không tự lên lại như
  final8 đã chứng minh, nên phải kiểm tra và khởi động lại có
  kiểm soát, không suy ra đạt từ tám cổng lõi hay từ lượt final11.
- [ ] **Cổng bộ nhớ khi dựng lại (rebuild gate RAM):** bản đang
  chạy là bản đã kiểm chứng trực tiếp; nếu phải dựng lại trên
  `caed3b9df` thì bộ nhớ khả dụng tối thiểu 1400 MB với heap
  1536, một bản dựng tại một thời điểm, không hạ cổng, không ép
  dựng dưới cổng, không tạo bộ nhớ ảo khi chưa có quyết định của
  người dùng. Lúc kiểm kê dot-3160 RAM available dao động 1142 MB
  tới 2220 MB, có mẫu dưới cổng và có mẫu trên cổng nhưng slice
  không dựng lại, nên sát giờ vẫn phải đo lại cổng và dựng kiểm
  chứng bản `caed3b9df`, hoặc trình diễn trên BUILD_ID final11 đã
  kiểm chứng và nói đúng cơ sở `d9570ea55`. Đĩa và quota workspace còn đủ cho buổi demo, cho bản dựng
  và cho bộ ảnh dự phòng; kiểm tra bằng ghi thử thật, không chỉ
  nhìn dung lượng trống, vì quota đã chạm lúc tạo worktree đầy
  đủ ngày 2026-12-29.
- [ ] **Ba mươi sáu họ chức năng đạt trực tiếp:** người kiểm tra
  web mở đủ 36 họ chức năng ở cả máy tính 1440×900 và điện thoại
  390×844 trên bản đang chạy: không màn trắng, không tràn ngang,
  không lỗi chặn thao tác, không bị đá về đăng nhập, tài nguyên
  và biểu tượng tải đủ. Sáu chặng demo nằm trong lượt kiểm này và
  phải mở trọn vẹn theo đúng thứ tự kịch bản.
- [ ] **Phiên rảnh (idle) đạt trên bản sẽ trình diễn:** final11 đã
  chứng minh idle mười hai phút tại `d9570ea55`, nhưng bản sẽ
  trình diễn sát giờ vẫn phải để phiên rảnh ít nhất mười hai
  phút không bị đá về đăng nhập, rồi thao tác tiếp được ngay;
  phiên trượt ba mươi phút nên trong mười phút kịch bản phải
  thao tác liên tục, không để màn hình đứng quá lâu giữa các
  chặng. Không dùng idle final11 để bỏ qua kiểm tra sát giờ khi
  bản chạy, máy ảo hay phiên đã thay đổi.
- [ ] **Đăng nhập an toàn đúng một lần:** đăng nhập đúng một lần
  sát giờ demo bằng tài khoản trình diễn qua
  `http://127.0.0.1:5208`, vào được trang chủ, tài khoản chưa bị
  khóa. Sai một lần là dừng và điều tra, tuyệt đối không thử lại
  liên tục, không tự cập nhật cơ sở dữ liệu để mở khóa; khóa tài
  khoản là NO-GO trực tiếp và chuyển sang bộ ảnh dự phòng.
- [ ] **Bộ ảnh dự phòng 32/32 mở được ngoại tuyến:** sao lưu bộ
  ảnh đã kiểm kê ở trên ra ít nhất hai nơi độc lập với máy ảo
  (máy trình chiếu và một bản rời), mở thử ngoại tuyến đủ mười
  sáu slug hai kích thước trước giờ demo, đối chiếu dung lượng
  hoặc băm khi nghi ngờ bản sao hỏng; ảnh bị đá về trang đăng
  nhập đội lốt màn chức năng tính là chưa đạt. Bộ ảnh là đường
  lui bắt buộc kể cả khi đường trực tiếp đang tốt.
- [ ] **Dữ liệu mẫu khớp sổ:** kiểm tra chỉ đọc ZZFAKE theo
  dot-3152 đã chạy và khớp sổ sáu chặng; người giới thiệu thuộc
  câu nói rõ dữ liệu mẫu từng chặng. Không seed thêm, không
  cleanup sát giờ demo.
- [ ] **Sáu residual đã đọc lại:** người giới thiệu thuộc câu mẫu
  nói thẳng của từng residual ở mục dưới; không mở màn ngoài sáu
  chặng, đặc biệt màn phụ thuộc Sett.API, màn tổ hợp và màn bảng
  nhà cung cấp giả.
- [ ] **Tập dượt trọn mười phút ít nhất một lần,** gồm đường lui
  khi một màn lỗi: tải lại đúng một lần, vẫn lỗi thì nói rõ lỗi,
  chuyển ảnh dự phòng đúng slug và đi tiếp.

Mốc thời gian tối 30/12 để quyết định không bị dồn vào phút cuối:
trước giờ demo hai giờ kiểm cổng lõi, bộ nhớ, quota bằng ghi thử
thật và mở thử bộ ảnh ngoại tuyến; trước một giờ người kiểm tra
web hoàn tất 36 họ hai kích thước, phiên rảnh và đăng nhập đúng
một lần, parent chốt GO trực tiếp hay GO chỉ bằng ảnh; trước
mười lăm phút đóng băng thay đổi, không dựng lại, không seed,
không cleanup, không bật thêm dịch vụ, chỉ giữ phiên và bộ ảnh
dự phòng sẵn sàng. Quá mốc một giờ mà mục chặn chưa đạt thì hạ
mức GO ngay theo đường lui, không chờ phép màu bộ nhớ hay reboot
tự khỏi.

## Sáu residual phải nói thẳng khi giới thiệu

### Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc và banner ba mục menu

Chuỗi giao diện của portal đã sạch ký tự Trung Quốc, nhưng tên tổ
chức trong dữ liệu mẫu còn ký tự Trung Quốc trên màn tổ chức (lượt
final11 ghi sáu ký tự trong dữ liệu hiển thị), và trang chủ còn
banner ba mục menu chưa hiển thị được vì thiếu nhóm cha hoặc
trang tương ứng. Đây là dữ liệu mẫu của môi trường trình diễn chờ
tên bệnh viện thật, không phải tên bệnh viện thật và không bịa tên
thay thế; không bấm ẩn để che banner. Câu mẫu: “Tên tổ chức trên
màn là dữ liệu mẫu của môi trường trình diễn; tên và thông tin
thật của bệnh viện nhập khi triển khai, và ba mục menu chưa hiển
thị được sẽ khớp lại khi nạp cấu trúc thật.” Không tuyên bố toàn
bộ chữ hiển thị đã hết ký tự Trung Quốc cho tới khi dòng dữ liệu
này được thay bằng dữ liệu thật. Residual này không chặn GO sáu
chặng nếu nói thẳng; nó chặn tuyên bố hiển thị đã sạch tuyệt đối
và chặn go-live với dữ liệu mẫu.

### Residual 2 — DDL và danh mục nhà cung cấp chưa có thật (vendor DDL)

Một số bảng và danh mục của nhà cung cấp vắng trong cơ sở dữ liệu
trình diễn, gồm bảng `xt_mldz` của vòng pilot PASS* vòng 11; lưới
liên quan trả rỗng có kiểm soát kèm ghi chú tiếng Việt, và rỗng
có kiểm soát không phải dữ liệu bảo hiểm y tế thật. Schema các
bảng giả họ ZZFAKE là suy từ thực thể và dịch vụ gốc, không phải
DDL thật của nhà cung cấp. Câu mẫu: “Phần danh mục nhà cung cấp
đang chờ DDL và dữ liệu thật; màn hình nói rõ khi chưa có dữ liệu
thay vì bịa số.” Khi DDL và danh mục thật về phải cleanup họ giả
liên quan rồi kiểm tra trực tiếp lại; lệch schema thì mở lại mục
tương ứng. Không mở màn tổ hợp hay màn bảng nhà cung cấp trong
buổi demo, không hứa đã nối dữ liệu nhà cung cấp thật. Residual
này chặn tuyên bố danh mục đã có dữ liệu thật và chặn go-live
phần liên quan, không chặn GO sáu chặng.

### Residual 3 — Sett.API và bảy API portal khác đang tắt theo lệnh một portal

Sett.API cổng 7002 và bảy API portal khác 5320, 5331, 5332, 5334,
5335, 5336, 5337 đang tắt theo lệnh tập trung một portal để dành
bộ nhớ cho portal đầu tiên, nên các màn phụ thuộc Sett.API, như
đối chiếu nội trú, không trình diễn trực tiếp trong buổi này; màn
nội trú trong portal chỉ suy giảm có kiểm soát, không phải dữ
liệu nội trú thật. Số pilot 99+1+0 không đổi sự thật cấu hình đó
và không được dùng để hứa đã nối Sett thật. Câu mẫu nếu người xem
hỏi về nội trú: “Phân hệ nội trú và thu phí thuộc portal nghiệp
vụ tiếp theo trong lộ trình từng portal một; tối nay chỉ giới
thiệu portal quản trị nền đầu tiên, và dịch vụ thu phí đang tắt
theo lệnh tập trung một portal.” Không bật Sett.API sát giờ chỉ
để làm đẹp buổi demo: muốn trình diễn phần đó phải bật dịch vụ
theo quyết định của parent, kiểm tra lại trực tiếp đúng kịch bản,
đếm dòng không đổi, rồi mới cập nhật tuyên bố. Residual này chặn
trình diễn nội trú phụ thuộc Sett, không chặn GO sáu chặng.

### Residual 4 — Thông báo thời gian thực chưa chứng minh live

Trang thông báo render đạt và danh sách thông báo đọc được, nhưng
đường đẩy thời gian thực chưa chứng minh live trên bản demo hiện
hành trong lượt kiểm cuối, vì kiểm tra không ghi không gửi thông
báo thật, và hub thông báo gốc chưa có xác thực theo residual
dot-3153 nên không mở đường gửi thật trong buổi giới thiệu. Bằng
chứng cũ không thay cho chứng minh trên bản hiện hành. Câu mẫu:
“Tối nay tôi trình diễn đọc thông báo và hội chẩn; không gửi
thông báo thật tới người dùng thật trong buổi giới thiệu.” Chặng
thông báo chỉ đọc danh sách và trạng thái, không gửi thông báo
thật, không hứa tin đẩy tức thì. Muốn tuyên bố thời gian thực đạt
thì parent hoặc người kiểm tra web phải chứng minh trực tiếp
riêng trước giờ demo trên bản hiện hành; chưa có chứng minh đó
thì bỏ tuyên bố, không vì thế mà hoãn toàn buổi nếu các mục chặn
còn lại đạt.

### Residual 5 — ZZFAKE là dữ liệu mẫu có đánh dấu, chưa phải dữ liệu thật

Toàn bộ dòng ZZFAKE là dữ liệu giả có đánh dấu rõ, nhập để trình
diễn và kiểm tra; dữ liệu thật chỉ nhập khi lên production. Trước
go-live phải dọn sạch ZZFAKE đếm về không, trừ nhật ký kiểm toán,
và kiểm tra lại trực tiếp sau cleanup. Câu mẫu: “Dữ liệu trên màn
là dữ liệu mẫu có đánh dấu ZZFAKE để giới thiệu luồng; triển khai
thật sẽ nạp dữ liệu của bệnh viện và dọn sạch dữ liệu mẫu trước
khi vận hành.” Không trình bày dòng ZZFAKE là bệnh nhân, nhân
viên hay bảng giá thật; không cleanup sát giờ demo vì cleanup đổi
trạng thái đã kiểm chứng. Residual này chặn go-live và chặn
tuyên bố dữ liệu thật, không chặn demo nếu nói rõ là dữ liệu mẫu.

### Residual 6 — Pilot còn PASS* vòng 11 và chưa nghiệm thu với nhân viên thật

Sổ pilot 99+1+0 chưa phải 100/100 sạch, và portal chưa qua đào
tạo, nghiệm thu với nhân viên thật tại bệnh viện. Câu mẫu: “Đây
là portal đầu tiên để xem và đánh giá; dùng thật cần dữ liệu bệnh
viện thật, đào tạo và nghiệm thu với nhân viên thật, và vòng
PASS* chỉ đóng khi dữ liệu nhà cung cấp thật về rồi kiểm tra lại
trực tiếp đạt.” Residual này chặn tuyên bố sẵn sàng vận hành và
chặn chuyển sang portal tiếp theo khi người dùng chưa đồng ý,
không chặn buổi giới thiệu sáu chặng.

## Phương án dự phòng khi máy ảo khởi động lại hoặc bộ nhớ thấp

| Tình huống | Quyết định | Đường lui trung thực |
|---|---|---|
| Máy ảo khởi động lại (VM reboot) trước giờ demo | Chờ khôi phục xong rồi kiểm tra lại toàn bộ mục chặn, không suy ra đạt từ trạng thái trước reboot | Kiểm tra cổng lõi 1433, 6379, 41142, 7001, 5208, 8015, 8016, 5333, 3533; staging 3533 không tự lên lại sau reboot như final8 và đã dừng sau final11, phải khởi động lại có kiểm soát; đăng nhập đúng một lần; kiểm lại 36 họ, phiên rảnh và sáu chặng. Chưa khôi phục đủ trước giờ demo thì GO chỉ bằng bộ ảnh dự phòng 32/32, thiếu cả ảnh thì NO-GO hoãn |
| Máy ảo khởi động lại giữa buổi demo | Dừng trình diễn trực tiếp ngay, nói rõ sự cố | Chuyển bộ ảnh dự phòng đúng slug đang nói dở và đi tiếp; không đăng nhập lại vội, không hứa khôi phục trong vài phút khi chưa có bằng chứng |
| Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB | NO-GO dựng lại; không hạ cổng, không ép dựng, không tạo bộ nhớ ảo | Nếu bản đã kiểm chứng còn chạy và đạt đủ mục chặn thì trình diễn trên bản đó; nếu bản hiện tại chưa kiểm chứng thì GO chỉ bằng bộ ảnh dự phòng 32/32 hoặc NO-GO hoãn. Lượt final4 đã dừng đúng luật này với đỉnh 613 MB; lượt final11 đạt cổng 1491 MB ngay mẫu đầu; lúc kiểm kê dot-3160 RAM available dao động 1142 MB tới 2220 MB, có mẫu dưới cổng và có mẫu trên cổng nhưng slice bị cấm dựng lại, nên chưa có bản dựng `caed3b9df` được kiểm chứng |
| Bộ nhớ thấp làm portal chậm hoặc lỗi lặp lại sau một lần tải lại | NO-GO trực tiếp cho phần bị ảnh hưởng | Nói rõ lỗi tại màn đó, mở ảnh dự phòng đúng slug; lỗi lan nhiều chặng thì chuyển toàn bộ sang bộ ảnh. Chỉ parent quyết định tắt dịch vụ ngoài phạm vi theo đúng tiến trình đã xác minh, không tắt bừa cổng lõi |
| Đĩa đầy, quota workspace chạm giới hạn hoặc bộ ảnh dự phòng không mở được | NO-GO trình diễn chay không đường lui | Khôi phục bộ ảnh từ bản sao ngoại tuyến và đối chiếu băm trong bảng kiểm kê; parent dọn worktree đã hợp nhất theo quy trình an toàn để lấy lại quota trước giờ demo, không xóa bừa, không đụng worktree đang khóa hay HO71; kiểm tra quota bằng ghi thử thật vì đĩa còn khoảng 43 GB trống vẫn từng chạm quota workspace. Không còn bản sao đạt thì bổ sung bằng một lần đăng nhập của người kiểm tra web trước giờ demo khi còn đủ bộ nhớ và đĩa, không đủ thì hoãn |
| Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa | NO-GO trực tiếp, dừng ngay, không thử lại | Chuyển bộ ảnh dự phòng 32/32, nói rõ sự cố đăng nhập; điều tra và mở khóa theo quy trình của parent sau buổi, không tự cập nhật cơ sở dữ liệu để mở khóa |
| Phiên hết hạn giữa buổi | Không đăng nhập lại vội | Kết bằng ảnh `02-tong-quan`, nói rõ phiên đã hết hạn, hẹn trình diễn trực tiếp lại sau khi điều tra |
| Người xem yêu cầu mở nội trú, tổ hợp bảo hiểm y tế hoặc gửi thông báo thật | NO-GO cho yêu cầu đó, buổi demo vẫn tiếp tục trong sáu chặng | Trả lời theo residual Sett.API, nhà cung cấp và thời gian thực ở trên; ghi nhận câu hỏi theo lộ trình, không hứa tính năng chưa chứng minh |

Quyết định GO cuối cùng thuộc parent sau khi đối chiếu bằng chứng
trực tiếp sát giờ của người kiểm tra web trên bản sẽ trình diễn.
Không tuyên bố sẵn sàng dựa trên ma trận 461/461 mục, số pilot
99+1+0, bộ ảnh 32/32, bản dựng thành công hay test targeted đơn
thuần; và không chuyển sang portal tiếp theo cho tới khi người
dùng đồng ý.
