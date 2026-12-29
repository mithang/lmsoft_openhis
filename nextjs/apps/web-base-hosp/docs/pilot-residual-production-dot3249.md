# Residual pilot và kế hoạch đóng production — bản rà lại tại cơ sở final23 counts (dot-3249)

Tài liệu này rà lại bốn residual của portal đầu tiên
`web-base-hosp` tại cơ sở V2.2 `7f3379bbf` (bản chốt đếm
final23 của parent, ma trận 461/461 mục, pilot 99 PASS +
1 PASS\* vòng 11 vendor + 0 FAIL), sau khi các slice dot-3238,
dot-3239, dot-3240, dot-3242, dot-3243 và dot-3244 đã hợp nhất
vào V2.2. Nó kế thừa bản rà bốn residual
`docs/pilot-residual-production-dot3242.md` ở cơ sở cũ
`9b8077b78` và kiểm tra xem phần việc mới hợp nhất có đóng được
residual nào hay không. Kết luận rà lại: **chưa residual nào
đóng**; sổ pilot vẫn khóa ở **99 PASS + 1 PASS\* + 0 FAIL** và
bốn residual giữ nguyên bản chất, dù bằng chứng trực tiếp trọn
vòng gần nhất nay đã rõ hơn là final22 PASS tại cơ sở
`4b37c4faf`. Nguồn sự thật của sổ vẫn là
`docs/pilot100-tracker.md`; khung nói thẳng khi giới thiệu theo
checklist GO có điều kiện mới nhất
`docs/demo-gonogo-screenshots-dot3243.md`. Slice dot-3249 chỉ
thêm tài liệu này và khóa test của nó: không sửa mã nghiệp vụ,
không đăng nhập, không gửi dữ liệu ghi, không dựng bản mới,
không bật thêm dịch vụ, bảy API của các portal khác và
Sett.API giữ tắt, HO71 không đụng, không tự hợp nhất, không tự
đẩy, và không chuyển sang portal tiếp theo khi người dùng chưa
đồng ý.

## Delta từ cơ sở 9b8077b78 tới 7f3379bbf, và vì sao chưa residual nào đóng

Sáu phần hợp nhất trong khoảng này (dot-3238, dot-3239,
dot-3240, dot-3242, dot-3243, dot-3244) kèm bản chốt đếm
final23 của parent đều là tài liệu, khóa test, kế hoạch kinh
doanh, sửa dấu trong chú thích mã, bịt khe cổng dọn ZZFAKE
hoặc chốt đếm; không phần nào mang bằng chứng trực tiếp mới
đóng bốn residual. Sổ `docs/pilot100-tracker.md` không đổi
trong delta, và các tệp mã của residual
`src/lib/combination-vendor-missing.ts`,
`src/lib/sett-unavailable.ts` cùng
`src/app/api/noi-tru/benh-nhan/route.ts` cũng không đổi trong
delta (kiểm bằng diff trống tại cơ sở này). Các tệp mã có đổi
trong delta chỉ ở chú thích thiếu dấu của dot-3240 trên 32 tệp
(271 dòng thêm và 271 dòng xóa), gồm cả
`src/lib/notice-realtime.ts` và `src/lib/orgs.ts`, không đổi
chuỗi hiển thị, định danh hay logic; kiểm tra ghép cặp từng
dòng sau khi bỏ dấu cho 271/271 dòng trùng nhau, và `public`
không đổi trong delta:

- Dot-3238 rà soát tập dượt demo sáu chặng trên bản đọc chính
  thức dot-3101 tại cơ sở `9b8077b78`, là con trỏ gom kèm
  GO/NO-GO dot-3231 và bốn residual dot-3236 chưa đóng: là tài
  liệu và khóa test, không mang DDL nhà cung cấp, dữ liệu nội
  trú thật, lượt gửi thời gian thực hay tên tổ chức thật.
- Dot-3243 chốt GO có điều kiện kèm kiểm kê ảnh final22 32/32
  cho buổi giới thiệu tối 30/12. Bằng chứng trực tiếp trọn
  vòng gần nhất nay là final22 PASS tại cơ sở `4b37c4faf` với
  BUILD_ID `PcrNIT7CuFQorkSDjJh1k`: cổng bộ nhớ đạt 1487 MB
  ngay mẫu đầu chờ 0 giây, một lần đăng nhập, demo sáu chặng
  6/6, vòng 61 đạt 8/8 và vòng 100 đạt 68/68, 36 họ máy tính
  36/36 và điện thoại 36/36, demo16 đủ 32/32 ảnh, validation
  đạt, idle mười hai phút thao tác tiếp được, đếm 22 bảng
  không đổi. Bộ ảnh final22 tổng 4021400 byte, 30/32 ảnh trùng
  final21, khác ảnh thuốc máy tính và ảnh chẩn đoán máy tính,
  chênh lệch âm 52749 byte so với final21. Final21 PASS trọn
  vòng tại cơ sở `54ca40746` với BUILD_ID
  `5arsetB9j0iaFmzgxWBa1`, cổng bộ nhớ 1872 MB, nay là lịch
  sử đã bị final22 thay thế làm bộ dự phòng; bộ ảnh final21
  tổng 4074149 byte, 29/32 ảnh trùng final20. Final20 PASS
  trọn vòng tại cơ sở `3a0bfb8f5` với BUILD_ID
  `3usXdO3f9QQV0CiFXnCfl` cũng là lịch sử. Final18 tại cơ sở
  `bebe193d9` là PARTIAL: máy ảo khởi động lại cắt giữa demo16
  mới 19/32 ảnh, BUILD_ID `oawM0Df42r2l8hejb_Ch7`, cổng bộ nhớ
  đạt 2762 MB, một lần đăng nhập, demo sáu chặng 6/6, vòng 61
  đạt 8/8 và vòng 100 đạt 68/68, đếm dòng không đổi, nhưng 36
  họ hai kích thước, demo16 đủ 32/32, validation và idle mười
  hai phút chưa chứng minh trong final18. Thư mục ảnh final23
  lúc dot-3238 và dot-3243 kiểm kê còn trống 0 PNG trong
  demo16 và chưa có báo cáo final23 trọn vòng trong kho. Bản
  chốt final23 của parent tại `7f3379bbf` chỉ cập nhật khóa
  đếm thành 932 tệp test đơn vị và 6163 khai báo test, không
  phải bằng chứng final23 PASS trọn vòng và không phải bằng
  chứng trực tiếp trên chính cơ sở `7f3379bbf`; parent phải
  đối chiếu báo cáo final23 khi lượt đó xong, và kể cả final22
  PASS trọn vòng tại `4b37c4faf` cũng không tự chứng minh phần
  chênh chú thích dot-3233 và dot-3240 tới `7f3379bbf`. Màn tổ
  chức còn ký tự Trung Quốc trong dữ liệu hiển thị, final22
  ghi nhận còn 12 ký tự tổng trên mỗi kích thước ở 36 họ, nên
  final15, final16, final17, final18 PARTIAL, final19 PASS
  trọn vòng, final20 PASS trọn vòng, final21 PASS trọn vòng,
  final22 PASS trọn vòng và bản chốt đếm final23 đều không
  đóng residual nào. Lịch sử final11 PASS gồm idle mười hai
  phút tại cơ sở `d9570ea55`, final12 dở dang 21/32 do máy ảo
  khởi động lại, final13 và final14 dừng ở cổng bộ nhớ vẫn giữ
  nguyên ý nghĩa cũ và không thay cho final22.
- Dot-3244 bịt khe hở cổng dọn ZZFAKE dạng OFFSET, TOP biểu
  thức, hằng số hàm, bitwise, subquery hằng, triệt tiêu COUNT,
  collation, SET ANSI_DEFAULTS và DATEFORMAT, đồng thời khóa
  cấu trúc alias `must_be_0` từng verify: cổng preflight chặt
  hơn nhưng delta này không có lượt dọn thật nào, và bịt khe
  cổng dọn không đóng residual nào.
- Dot-3240 sửa dấu lớp đang, nói, đổi, của, chưa trong 270
  chú thích trên 32 tệp kèm 99 đối tác cụm và khóa tài sản
  PNG-ICO-SVG-manifest: siết chặt ranh giới residual 4 ở phía
  chuỗi và chú thích, nhưng tên tổ chức trong dữ liệu mẫu vẫn
  còn ký tự Trung Quốc, nên residual 4 chưa đóng. Sửa chú
  thích trong tệp thời gian thực cũng không chứng minh đường
  đẩy đã chạy trực tiếp và không bổ sung xác thực hub.
- Dot-3242 chốt lại bốn residual và kế hoạch đóng ở cơ sở cũ
  `9b8077b78`; dot-3239 lập kế hoạch kinh doanh giai đoạn mười
  bảy về quản trị rủi ro, tuân thủ, kiểm toán, đạo đức và minh
  bạch. Cả hai là tài liệu và khóa test, không phải bằng chứng
  trực tiếp đóng residual.
- Không phần nào trong delta mang DDL nhà cung cấp thật, bật
  Sett.API, gửi thông báo thời gian thực thật hay nạp tên tổ
  chức thật.
- Cổng preflight ZZFAKE nay gồm dot-3133, dot-3138, dot-3152,
  dot-3158, dot-3176, dot-3180, dot-3193, dot-3200, dot-3225,
  dot-3232 và dot-3244, với tồn đọng synonym, view, hàm ngoài
  sổ, số đếm viết cứng, nội dung `RS2_SQL`, `PATH` chứa công
  cụ giả và đổi tệp giữa preflight với lệnh gọi vẫn chặn chạy
  `--execute` trên bản mã chưa được parent rà diff; delta này
  không có lượt dọn thật nào.
- Slice dot-3249 không sửa ma trận đếm để tránh xung đột với
  các slice song song; parent cập nhật khóa đếm ở bản chốt
  cuối sau khi hợp nhất.

Vì không có bằng chứng trực tiếp mới nào trong delta trên,
không residual nào được nâng trạng thái. Test targeted đạt, tài
liệu đầy đủ hơn, chú thích đủ dấu hơn, cổng dọn ZZFAKE chặt hơn,
ảnh final22 đủ 32/32, final22 PASS trọn vòng tại cơ sở cũ hay
final18 PARTIAL phần đã chạy đều không thay cho bằng chứng đóng
ghi ở từng residual.

## Khóa sổ 99+1+0 và giới hạn tuyên bố

Sổ pilot một trăm vòng là **99+1+0 = 100**: 99 vòng PASS sạch,
1 vòng PASS* (vòng 11) và 0 vòng FAIL, 0 vòng chưa chạy live.
PASS* nghĩa là phần chính của vòng đã đạt trực tiếp nhưng còn
một residual có tên rõ chưa đóng; PASS* không phải PASS sạch và
không được nâng khống bằng test targeted, bằng bản dựng thành
công hay bằng suy luận từ vòng khác. Ma trận rà soát 461/461
mục là số mục, không phải số vòng; hai con số nói tách bạch,
không gộp làm một và không dùng con số này chứng minh con số
kia.

Câu được phép nói: "Portal đầu tiên web-base-hosp đã qua một
trăm vòng pilot demo trực tiếp: chín mươi chín vòng PASS sạch,
một vòng PASS* còn tồn đọng bảng nhà cung cấp `xt_mldz`, không
còn vòng FAIL trong sổ. Chúng tôi chưa tuyên bố đạt tuyệt đối
và chưa tuyên bố sẵn sàng vận hành thật tại bệnh viện."

Bốn residual dưới đây chặn bốn tuyên bố tương ứng, không chặn
buổi giới thiệu sáu chặng nếu nói thẳng từng residual theo
checklist GO có điều kiện dot-3243:

- Không nói pilot đạt tuyệt đối, vì vòng 11 còn PASS* (residual
  DDL nhà cung cấp).
- Không nói danh mục bảo hiểm y tế đã có dữ liệu thật, vì lưới
  đối chiếu còn rỗng có kiểm soát khi bảng nhà cung cấp vắng.
- Không nói dữ liệu nội trú thật đã nối, vì Sett.API còn tắt
  theo lệnh tập trung một portal.
- Không hứa thông báo đẩy thời gian thực đã chứng minh live
  trên bản hiện hành, vì lượt kiểm không ghi chưa gửi thông báo
  thật và hub gốc chưa có xác thực.
- Không tuyên bố toàn bộ chữ hiển thị đã hết ký tự Trung Quốc,
  vì tên tổ chức mẫu trong dữ liệu trình diễn còn ký tự Trung
  Quốc chờ tên bệnh viện thật, dù chuỗi giao diện trong `src`
  và `public` đã sạch theo quét dot-3134 và chú thích mã, siêu dữ liệu đã đủ
  dấu hơn sau dot-3137, dot-3143, dot-3151, dot-3157, dot-3163, dot-3171, dot-3179, dot-3185, dot-3192, dot-3199, dot-3205, dot-3212, dot-3220, dot-3233 và dot-3240.
- Không trình bày dòng ZZFAKE, lưới rỗng kèm ghi chú, degrade
  nội trú hay tên tổ chức mẫu là dữ liệu thật của bệnh viện.

## Residual 1 — DDL và danh mục nhà cung cấp chưa có thật (vendor DDL)

Vòng 11 kiểm màn `/to-chuc/to-hop`: tab mặc định đạt trực tiếp
với dữ liệu thật mười một dòng trên máy tính và điện thoại,
nhưng action `Combination_GetMldzxxList` với `type=101` từng
trả 502 vì bảng nhà cung cấp `xt_mldz` vắng trong cơ sở dữ liệu
trình diễn (residual A021). Dot-3075 đã sửa đường lỗi: HOSP.API
bắt đúng lỗi bảng vắng thành Fail mang mã phụ
`VENDOR_TABLE_MISSING` nêu tên bảng, và lớp BFF trong
`src/lib/combination-vendor-missing.ts` chỉ map đúng bốn action
đọc đối mã kèm đúng bảng của action thành lưới rỗng kèm ghi chú
tiếng Việt có dấu; lỗi khác giữ nguyên 502, không nuốt lỗi.
Các vòng 37, 38 và 91 đã kiểm lại trực tiếp đạt theo đường rỗng
kèm ghi chú đó.

Vòng 11 vẫn giữ PASS* vì vòng 11 chưa được kiểm lại trực tiếp
riêng cho `type=101` sau sửa dot-3075, và kể cả khi đường rỗng
kèm ghi chú đạt thì đó vẫn không phải dữ liệu bảo hiểm y tế
thật. Phạm vi DDL còn thiếu gồm `xt_mldz` và các view danh mục
liên quan `vw_gb_ypxx`, `vw_gb_clxx`, `vw_gb_sfxm` cùng các
bảng nguồn của chúng. Không tự dựng bảng nhà cung cấp theo
schema suy từ thực thể và không nạp dòng ZZFAKE vào bảng nhà
cung cấp tự dựng, vì dữ liệu giả trong bảng thật sẽ trình như
danh mục thật; schema các bảng giả họ ZZFAKE đã có cũng không
phải DDL thật của nhà cung cấp. Delta dot-3238 tới dot-3244
không mang DDL thật hay lượt kiểm trực tiếp mới cho vòng 11,
nên residual này chưa đóng.

## Residual 2 — Sett.API đang tắt theo lệnh tập trung một portal

Sett.API cổng 7002 đang tắt theo lệnh tập trung một portal để
dành bộ nhớ cho portal đầu tiên; bảy API của các portal khác
5320, 5331, 5332, 5334, 5335, 5336, 5337 cũng giữ tắt. Đường
đối chiếu nội trú `/api/noi-tru/benh-nhan` phụ thuộc Sett.API:
khi Sett.API không tới được, dot-3090 cho BFF trả degrade trung
thực 200 rỗng kèm cờ `degraded`, ghi chú tiếng Việt có dấu và
tổng số để trống chưa xác định, không bịa bệnh nhân; lỗi thật
từ upstream vẫn trả 502. Nhờ degrade đó, vòng 61 kiểm lại trực
tiếp đạt 8/8 và vòng 100 đạt 68/68 trong cấu hình một portal,
kể cả trong final22 PASS trọn vòng tại cơ sở `4b37c4faf`.

Hai vòng đó PASS trong cấu hình Sett.API tắt không có nghĩa dữ
liệu nội trú thật đã nối. Số pilot 99+1+0 không tự chứng minh
Sett.API đang chạy, và delta dot-3238 tới dot-3244 không bật
Sett.API hay kiểm lại nội trú với dữ liệu thật. Không bật
Sett.API sát giờ giới thiệu chỉ để làm đẹp buổi demo: muốn
trình diễn phần nội trú phải bật dịch vụ theo quyết định của
parent, kiểm lại trực tiếp đúng kịch bản và đếm dòng không đổi,
rồi mới cập nhật tuyên bố.

## Residual 3 — Thông báo thời gian thực chưa chứng minh live

Mã client thời gian thực đã có trong
`src/lib/notice-realtime.ts`: giao thức SignalR Core, negotiate
đi qua BFF `/api/thong-bao` lấy danh tính từ phiên, WebSocket
nối thẳng hub của HOSP.API. Trang thông báo render đạt và danh
sách thông báo đọc được. Tuy nhiên các lượt pilot là lượt kiểm
không ghi: bộ chặn ghi đã chặn các POST negotiate, không thông
báo thật nào được gửi trong lượt kiểm cuối, final19 khóa liên
động chặn 12 POST `/api/thong-bao` tự động và POST ghi gửi đi
bằng 0, final22 cũng là lượt kiểm không ghi, nên đường đẩy thời
gian thực chưa chứng minh live trên bản demo hiện hành. Bằng
chứng cũ không thay cho chứng minh trên bản hiện hành, và delta
dot-3238 tới dot-3244 không bổ sung lượt gửi thật nào; sửa dấu
chú thích trong tệp này ở dot-3192, dot-3199, dot-3205, dot-3212, dot-3220, dot-3233 và dot-3240 không đổi logic và không
thay cho lượt gửi thật.

Ngoài ra hub gốc chưa có xác thực: ai biết địa chỉ hub cũng tự
khai người dùng và tổ chức được khi nối thẳng, BFF chỉ bảo đảm
đường chính thức lấy danh tính từ phiên. Đây là residual bảo
mật phải đóng ở phía backend trước production, không che bằng
giao diện. Khi giới thiệu chỉ trình diễn đọc thông báo và hội
chẩn, không gửi thông báo thật tới người dùng thật và không hứa
tin đẩy tức thì.

## Residual 4 — Tên tổ chức mẫu còn ký tự Trung Quốc và banner ba mục menu

Chuỗi giao diện của portal đã sạch ký tự Trung Quốc, và quét
dot-3134 đã kiểm chứng văn xuôi tài liệu, chuỗi hiển thị và
chú thích mã với kết quả ký tự Trung Quốc bằng không trên
`src` và `public`, phần trích nguyên văn trong tài liệu chỉ
là từ khóa dữ liệu gốc ở `ROUTE-INVENTORY.md`; dot-3137, dot-3143, dot-3151, dot-3157, dot-3163, dot-3171, dot-3179, dot-3185, dot-3192, dot-3199, dot-3205, dot-3212, dot-3220, dot-3233 và dot-3240 sửa
thêm dấu trong chú thích mã, siêu dữ liệu và khóa tài sản. Nhưng tên tổ chức
trong dữ liệu mẫu còn ký tự Trung Quốc trên màn tổ chức,
final22 ghi nhận còn 12 ký tự tổng trên mỗi kích thước ở 36 họ,
và
trang chủ còn banner ba mục menu chưa hiển thị được vì thiếu
nhóm cha hoặc trang tương ứng. Đây là dữ liệu mẫu của môi
trường trình diễn chờ tên bệnh viện thật: không phải tên bệnh
viện thật, không bịa tên thay thế, không bấm ẩn để che banner,
và không sửa chuỗi giao diện để giấu dữ liệu mẫu. Câu nói:
"Tên tổ chức trên màn là dữ liệu mẫu của môi trường trình diễn;
tên và thông tin thật của bệnh viện nhập khi triển khai, và ba
mục menu chưa hiển thị được sẽ khớp lại khi nạp cấu trúc thật."

Residual này không chặn buổi giới thiệu sáu chặng nếu nói
thẳng; nó chặn tuyên bố hiển thị đã sạch tuyệt đối và chặn
go-live với dữ liệu mẫu. Quét sạch trong `src` và `public`
không đóng residual này, vì phần còn lại nằm trong dữ liệu. Tên
bệnh viện thật, địa chỉ và cấu trúc tổ chức thật là dữ liệu của
bệnh viện triển khai, không tự quyết thay người dùng và không
lấy tên mẫu dịch máy làm tên thật.

## Kế hoạch đóng production trung thực

Nguyên tắc chung: mỗi residual chỉ đóng khi đủ bằng chứng trực
tiếp ghi ở tiêu chí của nó; sửa mã, test targeted hay bản dựng
thành công đơn thuần không đóng residual nào, và không lấy bằng
chứng của residual này bù cho residual kia. Thứ tự phụ thuộc
thật: chứng minh thời gian thực và thay tên tổ chức làm được
sớm khi có dữ liệu thật, còn DDL nhà cung cấp và bật Sett.API
là việc của môi trường production đa portal. Đóng đủ bốn
residual vẫn chưa tự nó là go-live: dữ liệu bệnh viện thật,
dọn ZZFAKE đếm về không trước go-live theo cổng preflight
dot-3133, dot-3138, dot-3152, dot-3158, dot-3176, dot-3180, dot-3193, dot-3200, dot-3225, dot-3232 và dot-3244, đào tạo và nghiệm thu với nhân viên thật
vẫn là các cổng riêng ngoài tài liệu này.

### Đóng residual 1 — DDL và danh mục nhà cung cấp thật

1. Nhận DDL chính thức của nhà cung cấp cho `xt_mldz` và các
   view danh mục liên quan, kèm nguồn danh mục bảo hiểm y tế
   thật và quy tắc cập nhật định kỳ; không suy schema từ thực
   thể, không dùng schema bảng giả họ ZZFAKE thay DDL thật.
2. Sao lưu cơ sở dữ liệu, áp DDL lên môi trường staging trước,
   nạp danh mục thật, đối chiếu số dòng và vài mã mẫu với nguồn
   của nhà cung cấp; lệch schema thì dừng và mở lại mục tương
   ứng, không sửa dữ liệu cho khớp bằng tay.
3. Dọn các dòng ZZFAKE liên quan tới danh mục đối chiếu theo sổ
   cleanup qua cổng preflight dot-3133, dot-3138, dot-3152, dot-3158, dot-3176, dot-3180, dot-3193, dot-3200, dot-3225, dot-3232 và dot-3244: chạy khô
   mặc định, preflight toàn bộ trước lệnh gọi cơ sở dữ liệu đầu
   tiên, quét verify chỉ đọc không phân biệt hoa thường, từ
   chối gán lại `@DryRun` kể cả dạng ghép và dạng chú thích, bịt
   khe `SELECT INTO`, `FETCH INTO`, `OUTPUT`, kỷ luật đếm ba
   lớp cho lệnh `EXEC`, chuẩn hóa dấu chấm phẩy trong chuỗi,
   chặn lệnh quản trị, hàm tập dòng và lệnh `USE`, kiểm kê tệp
   fake-seed lạ kể cả tệp ẩn và thư mục con, từ chối gán compound
   `@DryRun`, chuẩn hóa mã hóa UTF-16/BOM trước khi quét và chặn
   lệnh không chỉ đọc theo dot-3152, hình dạng cổng chạy khô đúng một khối `IF @DryRun = 1` có `RETURN` không lệnh ghi hay rẽ nhánh nuốt cổng, kỷ luật `GO` không đếm và không giữa tệp, chặn chỉ thị sqlcmd, biến script, tên ba và bốn phần sang cơ sở dữ liệu khác, sequence, giao dịch, con trỏ, gợi ý khóa, `SET` lạ và liên kết tệp trỏ ra ngoài sổ theo dot-3158, sáu họ khe hở `ELSE` lồng cổng khô, chỉ thị sqlcmd, SQL động, ký tự CR/FF, `SET` lạ, symlink và hardlink theo dot-3176 đã được dot-3180 bịt, chín dạng `ELSE` trước cổng, `RETURN` và `EXIT` thoát sớm, nối chuỗi và `REPLACE` dựng SQL động, byte VT, `RS2_SQL` tên trần qua symlink thư mục và hardlink đã được dot-3193 bịt, chín dạng `TRY/CATCH` nuốt lỗi, `WHILE` bọc phần đếm, `CAST` hex, `REVERSE` và hàm biến đổi chuỗi dựng SQL động, byte C0 và DEL, symlink thư mục con, FIFO, thư mục tên `.sql`, `SET LOCK_TIMEOUT` và `SET DEADLOCK_PRIORITY` đã được dot-3200 bịt, nối biến, SET đổi ngữ nghĩa, giao dịch lệch, điều kiện hằng số sai, DECOMPRESS và RS2_SQL không phải tệp thường (FIFO) đã được dot-3225 bịt, mười chín dạng điều kiện hằng số dạng khác, TOP 0, nối qua hàm hoặc ngoặc biến, JSON/XML và giao dịch phân tán đã được dot-3232 bịt, OFFSET, TOP biểu thức, hằng số hàm, bitwise, subquery hằng, triệt tiêu COUNT, collation, SET ANSI_DEFAULTS và DATEFORMAT cùng khóa cấu trúc alias `must_be_0` đã được dot-3244 bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, nội dung `RS2_SQL`, `PATH` chứa công cụ giả và đổi tệp giữa preflight với lệnh gọi phải được parent rà diff và giảm thiểu thủ công trước khi chạy `--execute`, rồi mới chạy thật có chủ đích và kiểm đếm về
   không cho họ giả đó trước khi kiểm lại.
4. Kiểm lại trực tiếp vòng 11 riêng cho `type=101` cùng các
   vòng 37, 38 và 91 trên bản production candidate: lưới trả
   200 với dữ liệu thật, tổng số khớp nguồn, ghi chú bảng vắng
   không còn xuất hiện, ảnh máy tính và điện thoại đạt, đếm
   dòng trước và sau không đổi ngoài dữ liệu danh mục đã nạp có
   chủ đích.
5. Chỉ khi parent chấp nhận bằng chứng trên mới đổi vòng 11 từ
   PASS* thành PASS trong `docs/pilot100-tracker.md`, cập nhật
   khóa test của sổ và tuyên bố pilot thành một trăm vòng PASS
   sạch. Trước thời điểm đó sổ giữ nguyên 99+1+0.
6. Đường lui: nếu DDL thật làm lưới lỗi, quay về trạng thái
   rỗng kèm ghi chú `VENDOR_TABLE_MISSING` và giữ PASS*, không
   trình bày lưới rỗng là dữ liệu thật trong lúc chờ sửa.

### Đóng residual 2 — Bật Sett.API và nối dữ liệu nội trú thật

1. Parent và người dùng quyết định thời điểm chạy đa portal và
   cấp đủ bộ nhớ; không bật Sett.API trong lúc còn lệnh tập
   trung một portal và không bật sát giờ giới thiệu.
2. Bật Sett.API cổng 7002 theo đúng tiến trình đã xác minh,
   kiểm tra sức khỏe dịch vụ và đường token trước khi mở màn
   nội trú; bảy API portal khác chỉ bật theo cùng quyết định đa
   portal đó.
3. Kiểm lại trực tiếp vòng 61 và vòng 100 trong cấu hình
   Sett.API đang chạy: `/api/noi-tru/benh-nhan` trả dữ liệu nội
   trú thật với cờ `degraded` tắt, tổng số là số thật khớp đối
   chiếu với phân hệ thu phí, không còn ghi chú degrade; đếm
   dòng trước và sau không đổi, ảnh máy tính và điện thoại đạt.
4. Chỉ sau bằng chứng đó mới được nói dữ liệu nội trú thật đã
   nối và trình diễn màn đối chiếu nội trú như dữ liệu thật. Sổ
   pilot không đổi số vì hai vòng này đã PASS, nhưng ghi chú cấu
   hình của vòng 61 và 100 trong sổ phải cập nhật từ degrade
   sang dữ liệu thật kèm bằng chứng lượt kiểm mới.
5. Đường lui: Sett.API lỗi lại thì BFF tự degrade trung thực
   như hiện nay và tuyên bố quay về giới hạn một portal, không
   giữ câu hứa dữ liệu thật khi dịch vụ đã tắt.

### Đóng residual 3 — Chứng minh thời gian thực và xác thực hub

1. Backend bổ sung xác thực cho hub thông báo để kết nối thẳng
   không tự khai được người dùng và tổ chức; kiểm thử âm tính
   với danh tính giả phải bị từ chối trước khi vận hành thật.
2. Chứng minh trực tiếp riêng trên bản hiện hành: đăng nhập
   đúng một lần theo giao thức an toàn, mở trang thông báo, gửi
   một thông báo mang dấu ZZFAKE tới chính tài khoản trình
   diễn, xác nhận tin đẩy tới trình duyệt qua đường thời gian
   thực mà không cần tải lại trang, ghi thời gian nhận và ảnh
   hai kích thước.
3. Đếm dòng trước và sau, dọn thông báo ZZFAKE đã tạo theo sổ
   cleanup qua cổng preflight dot-3133, dot-3138, dot-3152, dot-3158, dot-3176, dot-3180, dot-3193, dot-3200, dot-3225, dot-3232 và dot-3244, xác nhận
   không thông báo nào gửi tới người dùng thật.
4. Chỉ khi cả xác thực hub và chứng minh trực tiếp đều đạt mới
   được hứa thông báo đẩy thời gian thực; thiếu một trong hai
   thì giữ nguyên giới hạn chỉ đọc danh sách khi giới thiệu.

### Đóng residual 4 — Tên tổ chức thật và khớp lại ba mục menu

1. Bệnh viện triển khai cung cấp tên tổ chức thật, địa chỉ và
   cấu trúc tổ chức thật bằng văn bản; không dịch máy tên mẫu,
   không bịa tên thay thế và không dùng dòng ZZFAKE làm tên
   thật.
2. Sao lưu dữ liệu tổ chức hiện tại, nạp dữ liệu thật lên môi
   trường staging trước, đối chiếu từng dòng tổ chức với nguồn
   của bệnh viện; dòng mẫu còn ký tự Trung Quốc phải được thay
   hoặc loại bỏ có kiểm soát, không để sót trên màn hiển thị.
3. Khớp lại ba mục menu trong banner trang chủ với nhóm cha và
   trang tương ứng theo cấu trúc thật; mục nào thật sự không
   thuộc phạm vi triển khai thì ghi quyết định loại bỏ rõ ràng,
   không bấm ẩn để che banner.
4. Kiểm lại trực tiếp màn tổ chức và trang chủ trên máy tính và
   điện thoại: tên tổ chức hiển thị là tên thật có dấu đầy đủ,
   quét ký tự Trung Quốc trên chữ hiển thị bằng không, banner
   ba mục menu không còn xuất hiện hoặc đã có quyết định loại
   bỏ ghi trong sổ, đếm dòng trước và sau khớp phần nạp dữ liệu
   có chủ đích.
5. Chỉ khi bằng chứng trên đạt mới được tuyên bố toàn bộ chữ
   hiển thị đã hết ký tự Trung Quốc; trước đó giữ nguyên câu
   nói dữ liệu mẫu. Đường lui: dữ liệu thật chưa khớp thì quay
   về hiển thị mẫu kèm câu nói thẳng, không trình bày tên mẫu
   là tên bệnh viện thật.

## Tiêu chí hoàn thành đo được

| Residual | Bằng chứng đóng | Tuyên bố được mở khóa |
|---|---|---|
| DDL nhà cung cấp `xt_mldz` | DDL chính thức đã áp, danh mục thật đã nạp và đối chiếu nguồn, kiểm lại trực tiếp vòng 11 `type=101` đạt dữ liệu thật, parent chấp nhận | Đổi PASS* thành PASS, sổ thành một trăm vòng PASS sạch |
| Sett.API tắt | Sett.API 7002 chạy theo quyết định đa portal, vòng 61 và 100 kiểm lại đạt dữ liệu nội trú thật, cờ degrade tắt | Nói dữ liệu nội trú thật đã nối, trình diễn màn nội trú |
| Thời gian thực | Hub có xác thực, tin ZZFAKE đẩy tới trình duyệt không cần tải lại, đếm dòng và cleanup khớp sổ | Hứa thông báo đẩy thời gian thực |
| Tên tổ chức CJK | Tên tổ chức thật đã nạp và đối chiếu nguồn bệnh viện, quét ký tự Trung Quốc trên chữ hiển thị bằng không, banner ba mục menu đã khớp hoặc có quyết định loại bỏ | Tuyên bố toàn bộ chữ hiển thị đã hết ký tự Trung Quốc |

Chưa đủ bằng chứng ở hàng nào thì hàng đó giữ nguyên residual
và câu nói giới hạn tương ứng. Cả bốn hàng chưa đóng thì không
tuyên bố sẵn sàng vận hành thật tại bệnh viện, dù ma trận đạt
461/461 mục và sổ pilot là 99+1+0; đóng đủ bốn hàng cũng chưa
thay cho các cổng go-live riêng về dữ liệu thật, dọn ZZFAKE,
đào tạo và nghiệm thu với nhân viên thật.

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** đối chiếu cơ sở `7f3379bbf` với
   sổ `docs/pilot100-tracker.md`, bản rà residual dot-3242,
   checklist GO có điều kiện
   `docs/demo-gonogo-screenshots-dot3243.md`, bịt khe ZZFAKE
   `docs/zzfake-verify-readonly-dot3244.md`, rà soát tập dượt
   dot-3238, kế hoạch kinh doanh dot-3239, sửa dấu và khóa tài
   sản dot-3240, cùng mã degrade hiện hành trong
   `src/lib/combination-vendor-missing.ts`,
   `src/lib/sett-unavailable.ts`, `src/lib/notice-realtime.ts`.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt
   giữ sổ 99+1+0, bốn residual nói thẳng và kế hoạch đóng theo
   bằng chứng trực tiếp; bác phương án nâng PASS\* thành PASS
   sạch nhờ delta tài liệu, tự dựng DDL nhà cung cấp, bật
   Sett.API sát giờ giới thiệu, hứa thời gian thực chưa chứng
   minh live, coi quét sạch `src` và `public` là đã hết ký tự
   Trung Quốc trên màn hiển thị, coi final22 PASS trọn vòng tại
   cơ sở cũ `4b37c4faf`, final21 tại cơ sở cũ, final20 tại cơ
   sở cũ, final19 tại cơ sở cũ, final17 tại cơ sở cũ, final15
   tại cơ sở cũ, final11 tại cơ sở cũ, final12 dở dang 21/32,
   final13, final14, final16 dừng ở cổng bộ nhớ, final18
   PARTIAL 19/32 hay bản chốt đếm final23 tại `7f3379bbf` là
   bằng chứng trực tiếp trọn vòng trên cơ sở `7f3379bbf`, coi
   cổng cleanup ZZFAKE là đã dọn xong, coi khe hở dot-3244 đã
   bịt là an toàn tuyệt đối khi tồn đọng synonym, số đếm viết
   cứng, `RS2_SQL` và `PATH` chưa rà, hay giấu tên tổ chức mẫu
   và banner ba mục menu.
3. **Development (phát triển):** chỉ thêm tài liệu này và khóa
   test `tests/unit/dot3249-pilot-residual-production.test.ts`;
   không chạm sổ pilot, mã nghiệp vụ, ma trận đếm hay portal
   khác.
4. **Testing (kiểm thử):** khóa test targeted đếm lại sổ từ
   `docs/pilot100-tracker.md` đủ một trăm vòng với đúng vòng 11
   là PASS\*, kiểm delta dot-3238 tới dot-3244, bốn residual,
   kế hoạch đóng, tiêu chí đo được, tài liệu tham chiếu tồn tại
   thật, không khẳng định sai, không ký tự Trung Quốc, tiếng
   Việt có dấu; không đăng nhập, không gửi dữ liệu ghi, không
   dựng bản mới.
5. **Review (rà soát lại):** đối chiếu từng residual với bằng
   chứng trực tiếp gần nhất và delta mới hợp nhất; mục nào chưa
   có bằng chứng mới thì ghi chưa đóng, không suy ra đạt từ test
   targeted.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3249-pilot-residual`, chờ parent kiểm tra, hợp nhất và
   đẩy; slice không tự hợp nhất, không tự đẩy, HO71 không đụng,
   và không chuyển sang portal tiếp theo khi người dùng chưa
   đồng ý.
