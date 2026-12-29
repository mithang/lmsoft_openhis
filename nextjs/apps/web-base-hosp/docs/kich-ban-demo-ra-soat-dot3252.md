# Rà soát tập dượt demo tối 30/12/2026 trên cơ sở hiện hành (dot-3252)

Tài liệu này rà lại họ tài liệu kịch bản `kich-ban-demo*` trên cơ
sở V2.2 `4d64fcd42`, chỉ dành cho portal đầu tiên `web-base-hosp`,
sau khi các chốt dot-3245, dot-3246, dot-3247, dot-3249,
dot-3250, dot-3251 và bản chốt đếm final24 của parent đã vào cơ
sở. Slice này làm trên worktree riêng `wt-3252` cùng nhánh riêng
`dot-3252-demo-rehearsal-verify`, không đụng worktree khác và
không đụng `HO71`. Kết luận rà soát: kịch bản đọc trong buổi giới
thiệu vẫn là bản tập dượt dot-3101 gồm sáu chặng, mười phút, mười
sáu tuyến thật và mười sáu slug ảnh dự phòng; lời thoại tiếng Việt
có dấu giữ nguyên; sổ ZZFAKE từng chặng khớp sổ dot-3095,
dot-3104, lớp khóa chỉ đọc dot-3110, cổng preflight dot-3152, bản
bịt chín dạng phá hoại dot-3225, bản bịt mười chín dạng phá hoại
dot-3232, bản bịt thêm hai mươi bốn dạng phá hoại dot-3244 và bản
bịt thêm bốn mươi bảy dạng phá hoại dot-3251; số trung thực giữ
nguyên bảng rà soát 461/461 mục và sổ pilot 99+1+0. Bằng chứng
trực tiếp gần nhất vẫn là final23 tại cơ sở `9b8077b78` đạt mọi
mục kiểm được trừ phiên rảnh mười hai phút bị máy ảo khởi động lại
cắt ở khoảng sáu tới bảy phút, nên final23 không phải vòng trọn
vẹn và final22 vẫn là vòng trọn vẹn gần nhất gồm cả phiên rảnh.
Bản chốt đếm final24 tại cơ sở này chỉ cập nhật số đếm kiểm thử,
không phải báo cáo web-check final24 và không đóng phiên rảnh.
Điểm thiếu sót nói thẳng: đầu bản dot-3101 còn trỏ chốt sát giờ
dot-3174, bản rà lại bốn residual dot-3173 và rà soát ZZFAKE
dot-3176 như bằng chứng gần nhất, trong khi chốt mới nhất đã là
dot-3250, dot-3249 và dot-3251; phạm vi slice này chỉ được thêm
tài liệu rà soát này và khóa kiểm thử của nó nên không sửa đầu bản
dot-3101, người giới thiệu cầm kèm tài liệu này làm con trỏ gom
mới nhất và parent cập nhật đầu bản dot-3101 ở slice được phép
sau. Buổi giới thiệu tối 30/12/2026 chưa phải nghiệm thu vận hành
thật tại bệnh viện, chưa phải go-live.

Quy trình sáu bước của slice này: Planning là đối chiếu họ kịch
bản với chốt GO/NO-GO dot-3250, bản rà lại residual dot-3249, bản
bịt khe hở ZZFAKE dot-3251, quét dấu dot-3247, báo cáo web-check
final23 ngoài kho và thay đổi mã nguồn từ cơ sở `7f3379bbf` tới cơ
sở hiện hành; Review là senior tự phê duyệt giữ nguyên mười sáu
tuyến, sáu chặng, lời thoại và quy ước ZZFAKE, chỉ cập nhật con
trỏ chốt cũ thành chốt mới trong tài liệu này và bác mọi câu nâng
khống, kể cả nâng final23 thành vòng trọn vẹn khi phiên rảnh chưa
đóng và nâng bản chốt đếm final24 thành bằng chứng trực tiếp;
Development là thêm tài liệu rà soát này và một khóa kiểm thử;
Testing là chạy khóa kiểm thử đích danh cùng các khóa kịch bản
liên quan, không dựng bản mới, không đăng nhập, không gửi dữ liệu
ghi; Review lại là đối chiếu từng tuyến với trang thật, tiêu đề
trang và nhãn điều hướng thật, rà lời thoại có dấu từng chặng,
ZZFAKE từng chặng và residual; Publishing là commit trên nhánh
riêng chờ parent, không hợp nhất, không đẩy lên, không qua portal
khác, không đụng `HO71`, bảy API của các portal khác và Sett giữ
tắt.

## Bản nào đọc tối 30/12, chốt nào đã bị thay thế

- **Bản đọc chính thức:** `docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md`
  với điều phối từng phút từ 0:00 tới 10:00, lời thoại đọc nguyên
  văn từng chặng, ZZFAKE phải nói rõ từng chặng, đường lui khi
  lỗi và hỏi đáp residual. Chốt sát giờ đi kèm nay là
  `docs/demo-gonogo-screenshots-dot3250.md` gồm kiểm kê bộ ảnh dự
  phòng final23 32/32 thay toàn bộ bộ final22, bằng chứng
  web-check final23 đạt mọi mục trừ phiên rảnh tại cơ sở
  `9b8077b78`, thư mục ảnh final24 demo16 lúc kiểm kê dot-3250
  còn trống 0 PNG và chưa có báo cáo trọn vòng final24, cùng điều
  kiện GO có điều kiện kèm dự phòng khởi động lại, bộ nhớ, hạn
  mức đĩa; bản chốt residual đi kèm là
  `docs/pilot-residual-production-dot3249.md`; rà soát ZZFAKE đi
  kèm là `docs/zzfake-verify-readonly-dot3251.md` ghi bốn mươi
  bảy dạng phá hoại còn qua preflight dot-3244 đã bịt, phần tồn
  đọng còn lại và checklist dọn về không. Ba chốt này viết trên cơ
  sở cũ `7f3379bbf` nên còn trỏ lẫn nhau bằng số cũ: dot-3250 còn
  gọi bản rà soát dot-3238, residual dot-3242 và ZZFAKE dot-3244
  là mới nhất, dot-3249 còn gọi chốt GO/NO-GO dot-3243 là mới
  nhất, dot-3251 còn đứng sau dot-3244; tài liệu rà soát này là
  con trỏ gom mới nhất, người giới thiệu cầm kèm tài liệu này.
- **Chốt đã bị thay thế:** `docs/demo-gonogo-screenshots-dot3243.md`,
  `docs/pilot-residual-production-dot3242.md`,
  `docs/zzfake-verify-readonly-dot3244.md` và tài liệu rà soát
  trước `docs/kich-ban-demo-ra-soat-dot3245.md` trên cơ sở
  `7f3379bbf` vẫn đúng về mười sáu tuyến, nhãn điều hướng và quy
  ước ZZFAKE, nhưng đã có bản chốt mới hơn ở dot-3250, dot-3249
  và dot-3251; không cầm bản chốt cũ đi tập dượt khi bản mới đã
  vào cơ sở. Các tài liệu rà soát trước nữa giữ lại làm lịch sử
  đối chiếu.
- **Đầu bản đọc chính thức còn trỏ chốt cũ, nói thẳng:** đầu bản
  dot-3101 còn ghi cập nhật rà soát dot-3177 với chốt GO/NO-GO
  dot-3174, bốn residual dot-3173 và khe hở ZZFAKE dot-3176. Nội
  dung sáu chặng, lời thoại và ZZFAKE từng chặng trong bản đó
  không đổi và vẫn đọc được, nhưng con trỏ chốt ở đầu bản đã cũ
  nhiều vòng; người giới thiệu không đọc con trỏ cũ đó thành bằng
  chứng gần nhất, mà cầm kèm tài liệu dot-3252 này cùng chốt
  dot-3250, dot-3249 và dot-3251.
- **Thay đổi mã nguồn từ `7f3379bbf` tới `4d64fcd42` nói thẳng:**
  phần giao diện của mười sáu màn không đổi tuyến, tiêu đề trang
  hay nhãn điều hướng; thay đổi chạm mã nguồn chạy duy nhất là
  dot-3247 sửa dấu tiếng Việt trong chú thích mã nguồn, ba trăm
  mười bảy lượt chú thích trên ba mươi hai tệp, 276 dòng thêm và
  276 dòng xóa trong thư mục mã nguồn, ghép cặp từng dòng sau khi
  bỏ dấu trùng 276/276, thư mục tài nguyên tĩnh không đổi, không
  đổi hành vi chạy của mười sáu màn và không đổi chữ hiển thị
  trên màn hình. Thay đổi còn lại là tài liệu, khóa kiểm thử, kế
  hoạch kinh doanh dot-3246, cổng điều phối dọn sạch ZZFAKE
  dot-3251 ngoài mã nguồn chạy của portal và bản chốt đếm final24
  của parent chỉ chạm bảng đếm kiểm thử, ghi 938 tệp kiểm thử đơn
  vị và 6208 khai báo kiểm thử tại cơ sở này trước slice dot-3252;
  chốt đếm không phải bằng chứng trực tiếp. Bộ ảnh dự phòng chụp
  ở bản dựng cũ vì vậy vẫn khớp nội dung mười sáu màn; ảnh dự
  phòng không thay cho kiểm tra trực tiếp sát giờ trên bản sẽ
  trình diễn, và slice này chưa có bằng chứng trực tiếp trên
  chính cơ sở `4d64fcd42` vì không đăng nhập, không dựng bản mới
  theo đúng phạm vi slice.
- **Bằng chứng trực tiếp gần nhất nay là final23, kết luận đạt mọi
  mục trừ phiên rảnh:** theo báo cáo web-check final23 ngoài kho
  mã và chốt dot-3250, lượt final23 tại cơ sở `9b8077b78`,
  BUILD_ID `UlOEatx3vx4ZC37AnAG1b`, đạt cổng bộ nhớ 1626 MB sau
  45 giây chờ, đúng một lần đăng nhập thành công, demo sáu chặng
  6/6, retest vòng 61 đạt 8/8 và vòng 100 đạt 68/68, 36 họ hai
  kích thước đạt 72/72 với ký tự Trung Quốc đo được bằng không,
  demo16 32/32, validation đạt, số đếm hai mươi hai bảng không
  đổi và không có yêu cầu ghi nào từ giao diện được gửi thật.
  Phiên rảnh mười hai phút không hoàn thành vì máy ảo khởi động
  lại cắt giữa chừng ở khoảng sáu tới bảy phút, không tính đạt
  và không chứng minh được phiên sau mười hai phút trong vòng
  final23; cần vòng final24 chạy lại phiên rảnh để đóng mục này.
  Báo cáo final23 chưa vào kho mã tại cơ sở này, parent vẫn phải
  đối chiếu báo cáo gốc ngoài kho trước giờ giới thiệu và không
  đọc tài liệu này thay báo cáo gốc. Bộ ảnh dự phòng chính thức
  nay là bộ final23 32/32, tổng dung lượng demo16 4048416 byte
  theo kiểm kê đĩa của dot-3250, 31/32 ảnh trùng bộ final22 trước
  đó và chỉ khác ảnh máy tính `11-thuoc`, chênh ròng dương 27016
  byte; bộ final22 32/32 tổng dung lượng 4021400 byte đã bị bộ
  final23 thay thế làm bộ dự phòng nhưng vẫn là bộ gắn với vòng
  trọn vẹn gần nhất gồm cả phiên rảnh mười hai phút tại
  `4b37c4faf`, BUILD_ID `PcrNIT7CuFQorkSDjJh1k`, cổng bộ nhớ
  1487 MB ngay mẫu đầu. Parent chọn một bộ duy nhất trước giờ
  giới thiệu, không trộn hai bộ và không tuyên bố final23 là
  vòng trọn vẹn. Lượt final21 tại `54ca40746` PASS trọn vòng với
  BUILD_ID `5arsetB9j0iaFmzgxWBa1` và cổng bộ nhớ 1872 MB sau 30
  giây chờ, bộ ảnh final21 32/32 tổng dung lượng 4074149 byte,
  nay là lịch sử. Lượt final18 tại `bebe193d9` đạt cổng bộ nhớ
  2762 MB sau 60 giây chờ, dựng thành công BUILD_ID
  `oawM0Df42r2l8hejb_Ch7`, demo sáu chặng đạt và retest đạt,
  nhưng kết luận PARTIAL vì máy ảo khởi động lại cắt giữa demo16
  ở 19/32 ảnh. Thư mục ảnh final24 demo16 lúc kiểm kê dot-3250
  còn trống 0 PNG và chưa có báo cáo final24 trọn vòng trong kho,
  bản chốt đếm final24 chỉ là số đếm kiểm thử, nên không suy ra
  bản của cơ sở hiện hành đã dựng và kiểm chứng được, cũng không
  suy ra phiên rảnh đã đóng. Người giới thiệu không tuyên bố cơ
  sở `4d64fcd42` đã được kiểm tra trực tiếp; sát giờ vẫn phải đối
  chiếu báo cáo web-check mới nhất của người kiểm tra web riêng,
  dựng lại nếu cần, đăng nhập đúng một lần và kiểm tra lại trên
  bản sẽ trình diễn theo đúng chốt dot-3250.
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
lại 32/32 trên đĩa ở dot-3250 với bộ final23 chính thức. Ảnh nằm
ngoài kho mã nên parent vẫn phải sao lưu ngoại tuyến và mở thử
trước giờ giới thiệu; thiếu bộ ảnh mở được thì đường lui bằng ảnh
coi như chưa đạt, và quyết định hạ xuống GO chỉ bằng bộ ảnh dự
phòng hoặc NO-GO hoãn buổi giới thiệu theo đúng chốt dot-3250. Địa
chỉ trình diễn giữ nguyên `http://127.0.0.1:3533` đúng địa chỉ số
vì cookie gắn theo máy chủ, đăng nhập đúng một lần sát giờ, sai
một lần là dừng và điều tra, không thử lại liên tục.

## Lời thoại có dấu và ZZFAKE từng chặng sau rà soát

- Sáu chặng giữ nguyên mốc phút và lời thoại đọc nguyên văn trong
  kịch bản dot-3101; mỗi chặng đủ lời thoại tiếng Việt có dấu,
  dòng ZZFAKE phải nói rõ và đường lui khi lỗi. Khóa kiểm thử
  dot-3252 trích riêng phần lời thoại trong dấu ngoặc kép của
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
- Cổng dọn sạch dot-3251 không đổi lời thoại nhưng đã bịt thêm
  bốn mươi bảy dạng phá hoại còn qua preflight dot-3244 gồm định
  dạng tập dòng `TABLESAMPLE` và `SYSTEM_TIME`, `PIVOT`, `FOR
  JSON`, `EXCEPT`, `UNION` không `ALL`, `GROUP BY` và `HAVING`,
  `DISTINCT`, `APPLY`, `OPTION`, gợi ý bảng `READPAST` và `NOWAIT`
  ngoài `NOLOCK` hợp lệ, tự đối chiếu cùng một cột hoặc biến, giá
  trị hằng số dựng sẵn, nguồn rỗng, gán compound, hàm môi trường,
  danh sách trắng `SET`, lệnh quản trị cleanup ngoài sổ và UTF-8
  hỏng kể cả seed; kiểm tra ZZFAKE chỉ đọc được phép chạy trước
  buổi giới thiệu để đối chiếu số đếm thật với sổ chín họ, còn
  dọn sạch chạy khô mặc định và không chạy thật sát giờ giới
  thiệu. Phần tồn đọng còn lại gồm synonym, view hoặc hàm ngoài
  sổ, số đếm viết cứng có `FROM`, đổi mã hoặc mẫu `ZZFAKE` tại
  chỗ, điều kiện qua `OBJECT_ID` và `COL_LENGTH` giả mạo, nội
  dung `RS2_SQL`, `PATH` chứa công cụ giả và đổi tệp giữa
  preflight và lệnh gọi; phần tồn đọng này chặn chạy thật trên
  bản mã chưa được parent rà diff, không chặn demo khi tệp trong
  sổ đúng nguyên bản đã rà soát. Người giới thiệu không tự chạy
  lệnh dọn dữ liệu trong buổi giới thiệu, không seed mới sát giờ.

## Residual phải nói thẳng theo bản rà lại bốn residual dot-3249

- Chưa residual nào đóng ở bản rà lại dot-3249; bốn residual giữ
  nguyên bản chất và sổ pilot vẫn khóa ở 99+1+0, kể cả khi bằng
  chứng trực tiếp gần nhất nay đã là final23 đạt mọi mục trừ phiên
  rảnh theo báo cáo ngoài kho. Các chốt dot-3250, dot-3251,
  dot-3247 và dot-3246 vào cơ sở sau dot-3249 cũng không đóng
  residual nào, và phiên rảnh bị cắt ở final23 là mục kiểm chứng
  chưa đóng chờ final24, không phải residual đã đóng.
- Tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật;
  final22 ghi nhận còn mười hai ký tự Trung Quốc tổng trên mỗi
  kích thước ở 36 họ, còn final23 đo ký tự Trung Quốc bằng không
  ở 36 họ hai kích thước, hai số đo khác nhau theo vòng kiểm nên
  không tuyên bố toàn bộ chữ hiển thị đã hết ký tự Trung Quốc, và
  tên một số dòng giả có thể không có dấu do cột mã hóa cũ.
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
