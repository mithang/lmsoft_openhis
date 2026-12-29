# Rà soát tập dượt demo tối 30/12/2026 trên cơ sở hiện hành (dot-3226)

Tài liệu này rà lại họ tài liệu kịch bản `kich-ban-demo*` trên cơ
sở V2.2 `4b37c4faf`, chỉ dành cho portal đầu tiên `web-base-hosp`,
sau khi các chốt dot-3219, dot-3220, dot-3222, dot-3223, dot-3224,
dot-3225 và bản chốt đếm final21 của parent đã vào cơ sở. Slice
này làm trên worktree thưa `wt-3226` chỉ gồm
`nextjs/apps/web-base-hosp` và nhánh riêng
`dot-3226-demo-rehearsal-verify`. Kết luận rà soát: kịch bản đọc
trong buổi giới thiệu vẫn là bản tập dượt dot-3101 gồm sáu chặng,
mười phút, mười sáu tuyến thật và mười sáu slug ảnh dự phòng; lời
thoại tiếng Việt có dấu giữ nguyên; sổ ZZFAKE từng chặng khớp sổ
dot-3095, dot-3104, lớp khóa chỉ đọc dot-3110, cổng preflight
dot-3152, bản bịt chín dạng phá hoại cộng dồn dot-3200 và bản bịt
thêm chín dạng phá hoại dot-3225; số trung thực giữ nguyên bảng rà
soát 461/461 mục và sổ pilot 99+1+0. Điểm thiếu sót nói thẳng: đầu
bản dot-3101 còn trỏ chốt sát giờ dot-3174, bản rà lại bốn
residual dot-3173 và rà soát ZZFAKE dot-3176 như bằng chứng gần
nhất, trong khi chốt mới nhất đã là dot-3223, dot-3222 và
dot-3225; phạm vi slice này chỉ được thêm tài liệu rà soát này và
khóa kiểm thử của nó nên không sửa đầu bản dot-3101, người giới
thiệu cầm kèm tài liệu này làm con trỏ gom mới nhất và parent cập
nhật đầu bản dot-3101 ở slice được phép sau. Buổi giới thiệu tối
30/12/2026 chưa phải nghiệm thu vận hành thật tại bệnh viện, chưa
phải go-live.

Quy trình sáu bước của slice này: Planning là đối chiếu họ kịch
bản với chốt GO/NO-GO dot-3223, bản rà lại residual dot-3222, bản
bịt khe hở ZZFAKE dot-3225, quét dấu dot-3220 và thay đổi mã
nguồn từ cơ sở dot-3224 tới cơ sở hiện hành; Review là senior tự
phê duyệt giữ nguyên mười sáu tuyến, sáu chặng, lời thoại và quy
ước ZZFAKE, chỉ cập nhật con trỏ chốt cũ thành chốt mới trong tài
liệu này và bác mọi câu nâng khống; Development là thêm tài liệu
rà soát này và một khóa kiểm thử; Testing là chạy khóa kiểm thử
đích danh cùng các khóa kịch bản liên quan, không dựng bản mới,
không đăng nhập, không gửi dữ liệu ghi; Review lại là đối chiếu
từng tuyến với trang thật, tiêu đề trang và nhãn điều hướng thật,
rà lời thoại có dấu từng chặng, ZZFAKE từng chặng và residual;
Publishing là commit trên nhánh riêng chờ parent, không hợp nhất,
không đẩy lên, không qua portal khác, không đụng `HO71`, bảy API
của các portal khác giữ tắt.

## Bản nào đọc tối 30/12, chốt nào đã bị thay thế

- **Bản đọc chính thức:** `docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md`
  với điều phối từng phút từ 0:00 tới 10:00, lời thoại đọc nguyên
  văn từng chặng, ZZFAKE phải nói rõ từng chặng, đường lui khi
  lỗi và hỏi đáp residual. Chốt sát giờ đi kèm nay là
  `docs/demo-gonogo-screenshots-dot3223.md` gồm kiểm kê bộ ảnh dự
  phòng final20 32/32, bằng chứng web-check final20 PASS trọn
  vòng tại cơ sở `3a0bfb8f5`, thư mục ảnh final21 demo16 lúc kiểm
  kê dot-3223 còn trống 0 PNG và chưa có báo cáo trọn vòng
  final21 trong kho, cùng điều kiện GO có điều kiện kèm dự phòng
  khởi động lại, bộ nhớ, hạn mức đĩa; bản chốt residual đi kèm là
  `docs/pilot-residual-production-dot3222.md`; rà soát ZZFAKE đi
  kèm là `docs/zzfake-verify-readonly-dot3225.md` ghi chín dạng
  phá hoại còn qua preflight dot-3200 đã bịt, phần tồn đọng còn
  lại và checklist dọn về không.
- **Chốt đã bị thay thế:** `docs/demo-gonogo-screenshots-dot3216.md`,
  `docs/pilot-residual-production-dot3214.md`,
  `docs/zzfake-verify-readonly-dot3200.md` và tài liệu rà soát
  trước `docs/kich-ban-demo-ra-soat-dot3224.md` trên cơ sở
  `54ca40746` vẫn đúng về mười sáu tuyến, nhãn điều hướng và quy
  ước ZZFAKE, nhưng đã có bản chốt mới hơn ở dot-3223, dot-3222
  và dot-3225; không cầm bản chốt cũ đi tập dượt khi bản mới đã
  vào cơ sở. Các tài liệu rà soát trước nữa giữ lại làm lịch sử
  đối chiếu. Ba bản chốt mới dot-3223, dot-3222 và dot-3225 viết
  trên cơ sở cũ `54ca40746` nên còn trỏ lẫn nhau bằng số cũ, và
  dot-3222 còn gọi final19 là bằng chứng trọn vòng gần nhất trong
  khi dot-3223 đã ghi final20 PASS trọn vòng; tài liệu rà soát
  này là con trỏ gom mới nhất, người giới thiệu cầm kèm tài liệu
  này.
- **Đầu bản đọc chính thức còn trỏ chốt cũ, nói thẳng:** đầu bản
  dot-3101 còn ghi cập nhật rà soát dot-3177 với chốt GO/NO-GO
  dot-3174, bốn residual dot-3173 và khe hở ZZFAKE dot-3176. Nội
  dung sáu chặng, lời thoại và ZZFAKE từng chặng trong bản đó
  không đổi và vẫn đọc được, nhưng con trỏ chốt ở đầu bản đã cũ
  nhiều vòng; người giới thiệu không đọc con trỏ cũ đó thành bằng
  chứng gần nhất, mà cầm kèm tài liệu dot-3226 này cùng chốt
  dot-3223, dot-3222 và dot-3225.
- **Thay đổi mã nguồn từ `54ca40746` tới `4b37c4faf` nói thẳng:**
  phần giao diện của mười sáu màn không đổi tuyến, tiêu đề trang
  hay nhãn điều hướng; thay đổi chạm mã nguồn chạy duy nhất là
  dot-3220 sửa dấu tiếng Việt trong chú thích mã nguồn, hai trăm
  sáu mươi hai chú thích trên ba mươi chín tệp, 242 dòng thêm và
  242 dòng xóa trong thư mục mã nguồn, thư mục tài nguyên tĩnh
  không đổi, không đổi hành vi chạy của mười sáu màn và không đổi
  chữ hiển thị trên màn hình. Thay đổi còn lại là tài liệu, khóa
  kiểm thử, kế hoạch kinh doanh dot-3219, cổng điều phối dọn sạch
  ZZFAKE dot-3225 ngoài mã nguồn chạy của portal và bản chốt đếm
  final21 của parent chỉ chạm bảng đếm kiểm thử, ghi 920 tệp kiểm
  thử đơn vị và 6076 khai báo kiểm thử tại cơ sở này; chốt đếm
  không phải bằng chứng trực tiếp. Bộ ảnh dự phòng chụp ở bản
  dựng cũ vì vậy vẫn khớp nội dung mười sáu màn; ảnh dự phòng
  không thay cho kiểm tra trực tiếp sát giờ trên bản sẽ trình
  diễn, và slice này chưa có bằng chứng trực tiếp trên chính cơ
  sở `4b37c4faf` vì không đăng nhập, không dựng bản mới theo đúng
  phạm vi slice.
- **Bằng chứng trực tiếp trọn vòng gần nhất nay là final20, kết
  luận PASS trọn vòng:** theo chốt dot-3223, lượt final20 tại cơ
  sở `3a0bfb8f5`, BUILD_ID `3usXdO3f9QQV0CiFXnCfl`, đạt cổng bộ
  nhớ 1550 MB ngay mẫu đầu, đúng một lần đăng nhập thành công,
  demo sáu chặng 6/6, retest vòng 61 đạt 8/8 và vòng 100 đạt
  68/68, 36 họ hai kích thước, demo16 32/32, validation đạt,
  phiên rảnh mười hai phút và số đếm hai mươi hai bảng không đổi.
  Bộ ảnh dự phòng chính thức nay là bộ final20 32/32, tổng dung
  lượng 4052388 byte, 30/32 ảnh trùng bộ final19 trước đó và chỉ
  khác ảnh máy tính `04-to-chuc` cùng ảnh máy tính `11-thuoc`.
  Lượt final19 tại `12b78d09e` PASS trọn vòng với BUILD_ID
  `gKVpRvoFxOjFOE3rVjrF3` và cổng bộ nhớ 1679 MB nay là lịch sử
  đã bị final20 thay thế làm bộ dự phòng, không trộn hai bộ.
  Lượt final18 tại `bebe193d9` đạt cổng bộ nhớ 2762 MB sau 60
  giây chờ, dựng thành công BUILD_ID `oawM0Df42r2l8hejb_Ch7`,
  demo sáu chặng đạt và retest đạt, nhưng kết luận PARTIAL vì máy
  ảo khởi động lại cắt giữa demo16 ở 19/32 ảnh, phần 36 họ,
  validation và phiên rảnh chưa chứng minh trong final18. Thư mục
  ảnh final21 demo16 lúc kiểm kê dot-3223 còn trống 0 PNG và chưa
  có báo cáo trọn vòng final21 trong kho tại cơ sở này, nên không
  suy ra bản của cơ sở hiện hành đã dựng và kiểm chứng được.
  Người giới thiệu không tuyên bố cơ sở `4b37c4faf` đã được kiểm
  tra trực tiếp; sát giờ vẫn phải đối chiếu báo cáo web-check mới
  nhất của người kiểm tra web riêng, dựng lại nếu cần, đăng nhập
  đúng một lần và kiểm tra lại trên bản sẽ trình diễn theo đúng
  chốt dot-3223.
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
lại 32/32 trên đĩa ở dot-3223 với bộ final20. Ảnh nằm ngoài kho
mã nên parent vẫn phải sao lưu ngoại tuyến và mở thử trước giờ
giới thiệu; thiếu bộ ảnh mở được thì đường lui bằng ảnh coi như
chưa đạt, và quyết định hạ xuống GO chỉ bằng bộ ảnh dự phòng
hoặc NO-GO hoãn buổi giới thiệu theo đúng chốt dot-3223. Địa chỉ
trình diễn giữ nguyên `http://127.0.0.1:3533` đúng địa chỉ số vì
cookie gắn theo máy chủ, đăng nhập đúng một lần sát giờ, sai một
lần là dừng và điều tra, không thử lại liên tục.

## Lời thoại có dấu và ZZFAKE từng chặng sau rà soát

- Sáu chặng giữ nguyên mốc phút và lời thoại đọc nguyên văn trong
  kịch bản dot-3101; mỗi chặng đủ lời thoại tiếng Việt có dấu,
  dòng ZZFAKE phải nói rõ và đường lui khi lỗi. Khóa kiểm thử
  dot-3226 trích riêng phần lời thoại trong dấu ngoặc kép của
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
- Cổng dọn sạch dot-3225 không đổi lời thoại nhưng đã bịt chín
  dạng phá hoại còn qua preflight dot-3200 gồm nối biến ở cleanup
  bằng `@biến +`, `+ @biến` và `+=`, họ `SET` đổi ngữ nghĩa như
  `IMPLICIT_TRANSACTIONS` và `ANSI_NULLS`, giao dịch lệch
  `BEGIN` không `COMMIT`, điều kiện hằng số sai, `DECOMPRESS()`
  và họ giải mã còn lại, cùng `RS2_SQL` là FIFO không phải tệp
  thường; kiểm tra ZZFAKE chỉ đọc được phép chạy trước buổi giới
  thiệu để đối chiếu số đếm thật với sổ chín họ, còn dọn sạch
  chạy khô mặc định và không chạy thật sát giờ giới thiệu. Phần
  tồn đọng còn lại gồm synonym, view hoặc hàm ngoài sổ, số đếm
  viết cứng `SELECT 0`, nối chuỗi qua kết quả hàm, nội dung
  `RS2_SQL`, `PATH` chứa công cụ giả và đổi tệp giữa preflight và
  lệnh gọi; phần tồn đọng này chặn chạy thật trên bản mã chưa
  được parent rà diff, không chặn demo khi tệp trong sổ đúng
  nguyên bản đã rà soát. Người giới thiệu không tự chạy lệnh dọn
  dữ liệu trong buổi giới thiệu, không seed mới sát giờ.

## Residual phải nói thẳng theo bản rà lại bốn residual dot-3222

- Chưa residual nào đóng ở bản rà lại dot-3222; bốn residual giữ
  nguyên bản chất và sổ pilot vẫn khóa ở 99+1+0, kể cả khi bằng
  chứng trọn vòng gần nhất nay đã là final20 theo dot-3223.
- Tên tổ chức mẫu còn sáu ký tự Trung Quốc chờ tên bệnh viện
  thật; không tuyên bố toàn bộ chữ hiển thị đã hết ký tự Trung
  Quốc, và tên một số dòng giả có thể không có dấu do cột mã hóa
  cũ.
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
