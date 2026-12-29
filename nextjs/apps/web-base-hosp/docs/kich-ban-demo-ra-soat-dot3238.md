# Rà soát tập dượt demo tối 30/12/2026 trên cơ sở hiện hành (dot-3238)

Tài liệu này rà lại họ tài liệu kịch bản `kich-ban-demo*` trên cơ
sở V2.2 `9b8077b78`, chỉ dành cho portal đầu tiên `web-base-hosp`,
sau khi các chốt dot-3226, dot-3237, dot-3233, dot-3232,
dot-3236, dot-3231 và bản chốt đếm final22 của parent đã vào cơ
sở. Slice này làm trên worktree thưa `wt-3238` chỉ gồm
`nextjs/apps/web-base-hosp` và nhánh riêng
`dot-3238-demo-rehearsal-verify`. Kết luận rà soát: kịch bản đọc
trong buổi giới thiệu vẫn là bản tập dượt dot-3101 gồm sáu chặng,
mười phút, mười sáu tuyến thật và mười sáu slug ảnh dự phòng; lời
thoại tiếng Việt có dấu giữ nguyên; sổ ZZFAKE từng chặng khớp sổ
dot-3095, dot-3104, lớp khóa chỉ đọc dot-3110, cổng preflight
dot-3152, bản bịt chín dạng phá hoại dot-3225 và bản bịt thêm mười
chín dạng phá hoại dot-3232; số trung thực giữ nguyên bảng rà soát
461/461 mục và sổ pilot 99+1+0. Bằng chứng trực tiếp trọn vòng gần
nhất nay là final22 PASS trọn vòng tại cơ sở `4b37c4faf`, thay
final21 làm bằng chứng gần nhất và thay bộ ảnh dự phòng. Điểm
thiếu sót nói thẳng: đầu bản dot-3101 còn trỏ chốt sát giờ
dot-3174, bản rà lại bốn residual dot-3173 và rà soát ZZFAKE
dot-3176 như bằng chứng gần nhất, trong khi chốt mới nhất đã là
dot-3231, dot-3236 và dot-3232; phạm vi slice này chỉ được thêm
tài liệu rà soát này và khóa kiểm thử của nó nên không sửa đầu bản
dot-3101, người giới thiệu cầm kèm tài liệu này làm con trỏ gom
mới nhất và parent cập nhật đầu bản dot-3101 ở slice được phép
sau. Buổi giới thiệu tối 30/12/2026 chưa phải nghiệm thu vận hành
thật tại bệnh viện, chưa phải go-live.

Quy trình sáu bước của slice này: Planning là đối chiếu họ kịch
bản với chốt GO/NO-GO dot-3231, bản rà lại residual dot-3236, bản
bịt khe hở ZZFAKE dot-3232, quét dấu dot-3233, báo cáo web-check
final22 ngoài kho và thay đổi mã nguồn từ cơ sở dot-3226 tới cơ sở
hiện hành; Review là senior tự phê duyệt giữ nguyên mười sáu
tuyến, sáu chặng, lời thoại và quy ước ZZFAKE, chỉ cập nhật con
trỏ chốt cũ thành chốt mới trong tài liệu này và bác mọi câu nâng
khống; Development là thêm tài liệu rà soát này và một khóa kiểm
thử; Testing là chạy khóa kiểm thử đích danh cùng các khóa kịch
bản liên quan, không dựng bản mới, không đăng nhập, không gửi dữ
liệu ghi; Review lại là đối chiếu từng tuyến với trang thật, tiêu
đề trang và nhãn điều hướng thật, rà lời thoại có dấu từng chặng,
ZZFAKE từng chặng và residual; Publishing là commit trên nhánh
riêng chờ parent, không hợp nhất, không đẩy lên, không qua portal
khác, không đụng `HO71`, bảy API của các portal khác và Sett giữ
tắt.

## Bản nào đọc tối 30/12, chốt nào đã bị thay thế

- **Bản đọc chính thức:** `docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md`
  với điều phối từng phút từ 0:00 tới 10:00, lời thoại đọc nguyên
  văn từng chặng, ZZFAKE phải nói rõ từng chặng, đường lui khi
  lỗi và hỏi đáp residual. Chốt sát giờ đi kèm nay là
  `docs/demo-gonogo-screenshots-dot3231.md` gồm kiểm kê bộ ảnh dự
  phòng final21 32/32, bằng chứng web-check final21 PASS trọn
  vòng tại cơ sở `54ca40746`, thư mục ảnh final22 demo16 lúc kiểm
  kê dot-3231 còn trống 0 PNG và chưa có báo cáo trọn vòng
  final22, cùng điều kiện GO có điều kiện kèm dự phòng khởi động
  lại, bộ nhớ, hạn mức đĩa; bản chốt residual đi kèm là
  `docs/pilot-residual-production-dot3236.md`; rà soát ZZFAKE đi
  kèm là `docs/zzfake-verify-readonly-dot3232.md` ghi mười chín
  dạng phá hoại còn qua preflight dot-3225 đã bịt, phần tồn đọng
  còn lại và checklist dọn về không. Ba chốt này viết trên cơ sở
  cũ `4b37c4faf` nên còn trỏ lẫn nhau bằng số cũ: dot-3231 còn
  gọi bản rà soát dot-3224, residual dot-3222 và ZZFAKE dot-3225
  là mới nhất, dot-3236 còn gọi final20 là bằng chứng trọn vòng
  gần nhất và thư mục final21 còn trống lúc kiểm kê dot-3223,
  trong khi final21 và final22 đều đã PASS trọn vòng sau đó; tài
  liệu rà soát này là con trỏ gom mới nhất, người giới thiệu cầm
  kèm tài liệu này.
- **Chốt đã bị thay thế:** `docs/demo-gonogo-screenshots-dot3223.md`,
  `docs/pilot-residual-production-dot3222.md`,
  `docs/zzfake-verify-readonly-dot3225.md` và tài liệu rà soát
  trước `docs/kich-ban-demo-ra-soat-dot3226.md` trên cơ sở
  `4b37c4faf` vẫn đúng về mười sáu tuyến, nhãn điều hướng và quy
  ước ZZFAKE, nhưng đã có bản chốt mới hơn ở dot-3231, dot-3236
  và dot-3232; không cầm bản chốt cũ đi tập dượt khi bản mới đã
  vào cơ sở. Các tài liệu rà soát trước nữa giữ lại làm lịch sử
  đối chiếu.
- **Đầu bản đọc chính thức còn trỏ chốt cũ, nói thẳng:** đầu bản
  dot-3101 còn ghi cập nhật rà soát dot-3177 với chốt GO/NO-GO
  dot-3174, bốn residual dot-3173 và khe hở ZZFAKE dot-3176. Nội
  dung sáu chặng, lời thoại và ZZFAKE từng chặng trong bản đó
  không đổi và vẫn đọc được, nhưng con trỏ chốt ở đầu bản đã cũ
  nhiều vòng; người giới thiệu không đọc con trỏ cũ đó thành bằng
  chứng gần nhất, mà cầm kèm tài liệu dot-3238 này cùng chốt
  dot-3231, dot-3236 và dot-3232.
- **Thay đổi mã nguồn từ `4b37c4faf` tới `9b8077b78` nói thẳng:**
  phần giao diện của mười sáu màn không đổi tuyến, tiêu đề trang
  hay nhãn điều hướng; thay đổi chạm mã nguồn chạy duy nhất là
  dot-3233 sửa dấu tiếng Việt trong chú thích mã nguồn, hai trăm
  ba mươi chín chú thích trên ba mươi mốt tệp, 224 dòng thêm và
  224 dòng xóa trong thư mục mã nguồn, thư mục tài nguyên tĩnh
  không đổi, không đổi hành vi chạy của mười sáu màn và không đổi
  chữ hiển thị trên màn hình. Thay đổi còn lại là tài liệu, khóa
  kiểm thử, kế hoạch kinh doanh dot-3237, cổng điều phối dọn sạch
  ZZFAKE dot-3232 ngoài mã nguồn chạy của portal và bản chốt đếm
  final22 của parent chỉ chạm bảng đếm kiểm thử, ghi 926 tệp kiểm
  thử đơn vị và 6119 khai báo kiểm thử tại cơ sở này; chốt đếm
  không phải bằng chứng trực tiếp. Bộ ảnh dự phòng chụp ở bản
  dựng cũ vì vậy vẫn khớp nội dung mười sáu màn; ảnh dự phòng
  không thay cho kiểm tra trực tiếp sát giờ trên bản sẽ trình
  diễn, và slice này chưa có bằng chứng trực tiếp trên chính cơ
  sở `9b8077b78` vì không đăng nhập, không dựng bản mới theo đúng
  phạm vi slice.
- **Bằng chứng trực tiếp trọn vòng gần nhất nay là final22, kết
  luận PASS trọn vòng:** theo báo cáo web-check final22 ngoài kho
  mã, lượt final22 tại cơ sở `4b37c4faf`, BUILD_ID
  `PcrNIT7CuFQorkSDjJh1k`, đạt cổng bộ nhớ 1487 MB ngay mẫu đầu,
  đúng một lần đăng nhập thành công, demo sáu chặng 6/6, retest
  vòng 61 đạt 8/8 và vòng 100 đạt 68/68, 36 họ hai kích thước,
  demo16 32/32, validation đạt, phiên rảnh mười hai phút và số
  đếm hai mươi hai bảng không đổi. Báo cáo final22 chưa vào kho
  mã tại cơ sở này, parent vẫn phải đối chiếu báo cáo gốc ngoài
  kho trước giờ giới thiệu và không đọc tài liệu này thay báo cáo
  gốc. Bộ ảnh dự phòng chính thức nay là bộ final22 32/32, tổng
  dung lượng demo16 4021400 byte theo kiểm kê đĩa của slice này,
  30/32 ảnh trùng bộ final21 trước đó và chỉ khác ảnh máy tính
  `11-thuoc` cùng ảnh máy tính `12-chan-doan`. Lượt final21 tại
  `54ca40746` PASS trọn vòng với BUILD_ID `5arsetB9j0iaFmzgxWBa1`
  và cổng bộ nhớ 1872 MB sau 30 giây chờ, bộ ảnh final21 32/32
  tổng dung lượng 4074149 byte, 29/32 ảnh trùng bộ final20, nay
  là lịch sử đã bị final22 thay thế làm bộ dự phòng, không trộn
  hai bộ. Lượt final20 tại `3a0bfb8f5` PASS trọn vòng với
  BUILD_ID `3usXdO3f9QQV0CiFXnCfl` và cổng bộ nhớ 1550 MB cũng là
  lịch sử. Lượt final18 tại `bebe193d9` đạt cổng bộ nhớ 2762 MB
  sau 60 giây chờ, dựng thành công BUILD_ID
  `oawM0Df42r2l8hejb_Ch7`, demo sáu chặng đạt và retest đạt,
  nhưng kết luận PARTIAL vì máy ảo khởi động lại cắt giữa demo16
  ở 19/32 ảnh, phần 36 họ, validation và phiên rảnh chưa chứng
  minh trong final18. Thư mục ảnh final23 demo16 lúc kiểm kê
  slice này còn trống 0 PNG và chưa có báo cáo trọn vòng final23
  ngoài kho, nên không suy ra bản của cơ sở hiện hành đã dựng và
  kiểm chứng được. Người giới thiệu không tuyên bố cơ sở
  `9b8077b78` đã được kiểm tra trực tiếp; sát giờ vẫn phải đối
  chiếu báo cáo web-check mới nhất của người kiểm tra web riêng,
  dựng lại nếu cần, đăng nhập đúng một lần và kiểm tra lại trên
  bản sẽ trình diễn theo đúng chốt dot-3231.
- **Bản đã bị thay thế về con số:** `docs/kich-ban-demo-toi-30-12-dot3093.md`
  còn ghi sổ pilot cũ 96 vòng PASS, 1 vòng PASS* và 3 vòng FAIL.
  Số đó đã cũ: sổ hiện hành là 99 vòng PASS, 1 vòng PASS* ở vòng
  11 và 0 vòng FAIL, viết gọn 99+1+0, chưa đạt 100/100 sạch vì
  vòng PASS* không phải vòng PASS sạch. Không đọc số cũ của
  dot-3093 trong buổi giới thiệu.
- **Bản giới thiệu dài:** `docs/kich-ban-demo-gioi-thieu-san-pham.md`
  đi qua hai mươi mốt tuyến trong khung mười ba phút, gồm các màn
  hệ thống ngoài mười sáu màn đã khóa cho tối 30/12; đó không
  phải kịch bản mười phút tối 30/12, không tự mở thêm màn ngoài
  kịch bản khi chưa kiểm tra trực tiếp và chưa có quyết định của
  parent. Hai bản tiền thân `docs/kich-ban-demo-6-chang-dot3067.md`
  và `docs/kich-ban-demo-6-chang-dot3088.md` cùng mười sáu tuyến
  nhưng không còn là bản đọc chính thức.

## Mười sáu tuyến, sáu chặng và ảnh dự phòng khớp trang thật

Mỗi tuyến dưới đây có trang thật trong mã nguồn hiện tại, tiêu đề
trang tiếng Việt có dấu và nhãn điều hướng khớp lời thoại của
chặng tương ứng. Tuyến đăng nhập đứng ngoài điều hướng sau đăng
nhập nên không có nhãn menu; mười lăm tuyến còn lại đều có nhãn
điều hướng chuẩn có dấu. Trang chủ có tiêu đề trang là “Trang
tổng quan” còn nhãn điều hướng là “Trang chủ”, lời thoại chặng
một và chặng sáu gọi cả hai cách đều khớp màn hình.

| Tuyến | Tiêu đề trang thật | Nhãn điều hướng | Chặng | Ảnh dự phòng |
|---|---|---|---|---|
| `/login` | Đăng nhập | Không có nhãn menu | Chặng 1 | `01-dang-nhap` |
| `/` | Trang tổng quan | Trang chủ | Chặng 1 và Chặng 6 | `02-tong-quan` |
| `/gioi-thieu` | Giới thiệu nền tảng | Giới thiệu nền tảng | Chặng 1 | `03-gioi-thieu` |
| `/to-chuc` | Quản lý tổ chức | Quản lý tổ chức | Chặng 2 | `04-to-chuc` |
| `/to-chuc/khoa-phong` | Khoa / Phòng | Khoa / Phòng | Chặng 2 | `05-khoa-phong` |
| `/to-chuc/nhan-vien` | Nhân viên | Nhân viên | Chặng 2 | `06-nhan-vien` |
| `/to-chuc/nguoi-dung` | Người dùng hệ thống | Người dùng hệ thống | Chặng 2 | `07-nguoi-dung` |
| `/to-chuc/vai-tro` | Vai trò | Vai trò | Chặng 2 | `08-vai-tro` |
| `/to-chuc/phan-quyen` | Phân quyền vai trò | Phân quyền vai trò | Chặng 2 | `09-phan-quyen` |
| `/to-chuc/menu` | Menu chức năng | Menu chức năng | Chặng 2 | `10-menu` |
| `/du-lieu-co-ban/thuoc` | Thuốc (danh mục) | Thuốc (danh mục) | Chặng 3 | `11-thuoc` |
| `/du-lieu-co-ban/chan-doan` | Danh mục chẩn đoán | Danh mục chẩn đoán | Chặng 3 | `12-chan-doan` |
| `/thanh-toan/hang-muc-phi` | Hạng mục phí | Hạng mục phí | Chặng 4 | `13-hang-muc-phi` |
| `/thanh-toan/giuong-benh` | Giường bệnh | Giường bệnh | Chặng 4 | `14-giuong-benh` |
| `/thong-bao` | Thông báo hệ thống | Thông báo hệ thống | Chặng 5 | `15-thong-bao` |
| `/he-thong/tu-van` | Hội chẩn / Tư vấn | Hội chẩn / Tư vấn | Chặng 5 | `16-hoi-chan` |

Mười sáu slug ảnh dự phòng nhân hai kích thước máy tính 1440×900
và điện thoại 390×844 thành ba mươi hai ảnh dự phòng, đã kiểm kê
lại 32/32 trên đĩa ở slice này với bộ final22. Ảnh nằm ngoài kho
mã nên parent vẫn phải sao lưu ngoại tuyến và mở thử trước giờ
giới thiệu; thiếu bộ ảnh mở được thì đường lui bằng ảnh coi như
chưa đạt, và quyết định hạ xuống GO chỉ bằng bộ ảnh dự phòng
hoặc NO-GO hoãn buổi giới thiệu theo đúng chốt dot-3231. Địa chỉ
trình diễn giữ nguyên `http://127.0.0.1:3533` đúng địa chỉ số vì
cookie gắn theo máy chủ, đăng nhập đúng một lần sát giờ, sai một
lần là dừng và điều tra, không thử lại liên tục.

## Lời thoại có dấu và ZZFAKE từng chặng sau rà soát

- Sáu chặng giữ nguyên mốc phút và lời thoại đọc nguyên văn trong
  kịch bản dot-3101; mỗi chặng đủ lời thoại tiếng Việt có dấu,
  dòng ZZFAKE phải nói rõ và đường lui khi lỗi. Khóa kiểm thử
  dot-3238 trích riêng phần lời thoại trong dấu ngoặc kép của
  từng chặng để quét thiếu dấu, thay vì chỉ quét toàn tài liệu.
- ZZFAKE từng chặng giữ nguyên và khớp sổ: chặng một không có
  dòng ZZFAKE và nói trước quy ước; chặng hai nói rõ
  `ZZFAKE137`, `ZZFAKE_TOP`, khoa/phòng mã `ZZFAKE`,
  `ZZFAKE169A/B`, `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` và
  `ZZFAKE3036_DEMO` nếu đã seed, màn menu không có dòng ZZFAKE;
  chặng ba không có dòng ZZFAKE ở thuốc và chẩn đoán; chặng bốn
  không có dòng ZZFAKE ở hạng mục phí và giường bệnh; chặng năm
  thông báo không có dòng ZZFAKE, hội chẩn có `ZZFAKE169A/B` ở
  khoa `KS01` và `ZZFAKE139`; chặng sáu không có dòng ZZFAKE mới
  và nhắc lại kế hoạch dọn sạch đếm về không trước go-live. Dòng
  nào mang dấu ZZFAKE là dữ liệu mẫu giả có đánh dấu, dữ liệu
  thật của bệnh viện chỉ nhập khi triển khai thật.
- Cổng dọn sạch dot-3232 không đổi lời thoại nhưng đã bịt thêm
  mười chín dạng phá hoại còn qua preflight dot-3225 gồm điều
  kiện hằng số dạng ngoặc, thập phân, dấu âm và số học, họ `NOT`,
  `LIKE`, `IN`, `BETWEEN`, `NULL` và hàm trên hằng số, `TOP 0`,
  nối qua hàm và ngoặc biến, họ `JSON` và `XML`, cùng giao dịch
  phân tán; kiểm tra ZZFAKE chỉ đọc được phép chạy trước buổi
  giới thiệu để đối chiếu số đếm thật với sổ chín họ, còn dọn
  sạch chạy khô mặc định và không chạy thật sát giờ giới thiệu.
  Phần tồn đọng còn lại gồm synonym, view hoặc hàm ngoài sổ, số
  đếm viết cứng `SELECT 0`, điều kiện qua `OBJECT_ID` và
  `COL_LENGTH` giả mạo, nội dung `RS2_SQL`, `PATH` chứa công cụ
  giả và đổi tệp giữa preflight và lệnh gọi; phần tồn đọng này
  chặn chạy thật trên bản mã chưa được parent rà diff, không chặn
  demo khi tệp trong sổ đúng nguyên bản đã rà soát. Người giới
  thiệu không tự chạy lệnh dọn dữ liệu trong buổi giới thiệu,
  không seed mới sát giờ.

## Residual phải nói thẳng theo bản rà lại bốn residual dot-3236

- Chưa residual nào đóng ở bản rà lại dot-3236; bốn residual giữ
  nguyên bản chất và sổ pilot vẫn khóa ở 99+1+0, kể cả khi bằng
  chứng trọn vòng gần nhất nay đã là final22 theo báo cáo ngoài
  kho. Các chốt dot-3231, dot-3232, dot-3233 và dot-3237 vào cơ
  sở sau dot-3236 cũng không đóng residual nào.
- Tên tổ chức mẫu còn sáu ký tự Trung Quốc chờ tên bệnh viện
  thật; final22 ghi nhận còn mười hai ký tự Trung Quốc tổng trên
  mỗi kích thước ở 36 họ, không tuyên bố toàn bộ chữ hiển thị đã
  hết ký tự Trung Quốc, và tên một số dòng giả có thể không có
  dấu do cột mã hóa cũ.
- Banner ba mục menu chưa hiển thị được không bấm ẩn để che; nói
  rõ hệ thống báo thiếu nhóm cha hoặc chưa có trang tương ứng.
- Đường đẩy thông báo thời gian thực chưa chứng minh lại trên bản
  trình diễn hiện hành; chặng năm chỉ đọc danh sách, không gửi
  thông báo thật và không hứa tin đẩy tức thì. Hub thông báo ở
  phía máy chủ chưa có xác thực, ai biết địa chỉ hub cũng tự khai
  người dùng và tổ chức được khi nối thẳng, nên đây là residual
  bảo mật phải đóng ở phía máy chủ trước khi vận hành thật, không
  che bằng giao diện.
- Vòng pilot PASS* ở vòng 11 còn tồn đọng bảng nhà cung cấp
  `xt_mldz` vắng; lưới rỗng kèm ghi chú tiếng Việt không phải dữ
  liệu bảo hiểm y tế thật, đồng bộ bảo hiểm y tế ra ngoài đang
  chặn có chủ đích chờ phê duyệt riêng.
- Dịch vụ thu phí và nội trú của portal nghiệp vụ đang tắt theo
  lệnh tập trung một portal; sổ pilot 99+1+0 không chứng minh dữ
  liệu nội trú thật đã nối, không trình diễn màn phụ thuộc dịch
  vụ đó như dữ liệu thật.
- Toàn bộ ZZFAKE dọn sạch đếm về không trước go-live, trừ nhật ký
  kiểm toán giữ dấu để truy vết; chưa nghiệm thu với nhân viên
  bệnh viện thật, chưa đào tạo vận hành thật, kiểm tra trình đọc
  màn hình thật chưa làm được trong máy ảo hiện tại. Không tuyên
  bố đạt tuyệt đối, không tuyên bố dùng thật ngay.
