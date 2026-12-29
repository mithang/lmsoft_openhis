# Residual pilot và kế hoạch đóng khi production — web-base-hosp (dot-3111)

Tài liệu này khóa sổ pilot của portal đầu tiên `web-base-hosp` tại
cơ sở V2.2 `4f1ae90da`, giải thích ba residual còn lại — vòng 11
PASS* vì bảng nhà cung cấp `xt_mldz` vắng, Sett.API đang tắt theo
lệnh tập trung một portal, và thông báo thời gian thực chưa chứng
minh live trên bản hiện hành — đồng thời lập kế hoạch đóng từng
residual khi lên production. Nguồn sự thật của sổ là
`docs/pilot100-tracker.md`; khung nói thẳng khi giới thiệu vẫn theo
`docs/demo-gonogo-dot3106.md`. Slice dot-3111 chỉ thêm tài liệu này
và khóa test của nó: không sửa mã nghiệp vụ, không đăng nhập,
không gửi dữ liệu ghi, không dựng bản mới, không bật thêm dịch vụ,
bảy API của các portal khác giữ tắt, và không chuyển sang portal
tiếp theo khi người dùng chưa đồng ý.

## Khóa sổ pilot 99+1+0, không tuyên bố quá

Sổ pilot một trăm vòng tại cơ sở hiện hành là **99+1+0 = 100**:
99 vòng PASS sạch, 1 vòng PASS* và 0 vòng FAIL, 0 vòng chưa chạy
live. Vòng PASS* duy nhất là vòng 11. PASS* nghĩa là phần chính của
vòng đã đạt trực tiếp nhưng còn một residual có tên rõ chưa đóng;
PASS* không phải PASS sạch và không được nâng khống thành PASS
sạch bằng test targeted, bằng bản dựng thành công hay bằng suy
luận từ vòng khác.

Câu được phép nói: "Portal đầu tiên web-base-hosp đã qua một trăm
vòng pilot demo trực tiếp: chín mươi chín vòng PASS sạch, một vòng
PASS* còn tồn đọng bảng nhà cung cấp `xt_mldz`, không còn vòng
FAIL trong sổ. Chúng tôi chưa tuyên bố đạt tuyệt đối."

Các tuyên bố sau bị cấm cho tới khi residual tương ứng đóng bằng
bằng chứng trực tiếp ở mục kế hoạch dưới đây:

- Không nói pilot đạt tuyệt đối hay đạt trọn một trăm vòng dữ liệu
  thật, vì vòng 11 còn PASS*.
- Không nói danh mục bảo hiểm y tế đã có dữ liệu thật, vì lưới đối
  chiếu còn rỗng có kiểm soát khi bảng nhà cung cấp vắng.
- Không nói dữ liệu nội trú thật đã nối, vì Sett.API còn tắt và
  đường nội trú đang degrade có kiểm soát.
- Không hứa thông báo đẩy thời gian thực đã chứng minh live trên
  bản hiện hành, vì lượt kiểm không ghi chưa gửi thông báo thật.
- Không trình bày dòng ZZFAKE, lưới rỗng kèm ghi chú hay degrade
  nội trú là dữ liệu thật của bệnh viện.

Ma trận rà soát 461/461 mục là số mục, không phải số vòng; số
pilot 99+1+0 là số vòng pilot. Hai con số nói tách bạch, không
gộp làm một và không dùng con số này để chứng minh con số kia.

## Residual 1 — Vòng 11 PASS* vì bảng nhà cung cấp `xt_mldz` vắng

Vòng 11 kiểm màn `/to-chuc/to-hop`: tab mặc định đạt trực tiếp với
dữ liệu thật mười một dòng trên máy tính và điện thoại, nhưng lượt
kiểm lại action `Combination_GetMldzxxList` với `type=101` từng trả
502 vì bảng nhà cung cấp `xt_mldz` vắng trong cơ sở dữ liệu trình
diễn (residual A021). Sau đó dot-3075 đã sửa đường lỗi: HOSP.API
bắt đúng lỗi bảng vắng thành Fail mang mã phụ
`VENDOR_TABLE_MISSING` nêu tên bảng, và lớp BFF trong
`src/lib/combination-vendor-missing.ts` chỉ map đúng bốn action đọc
đối mã kèm đúng bảng của action thành lưới rỗng kèm ghi chú tiếng
Việt có dấu; lỗi khác giữ nguyên 502, không nuốt lỗi. Các vòng 37,
38 và 91 đã kiểm lại trực tiếp đạt theo đường rỗng kèm ghi chú đó.

Vòng 11 vẫn giữ PASS* vì hai lý do nói thẳng: vòng 11 chưa được
kiểm lại trực tiếp riêng cho `type=101` sau sửa dot-3075, và kể cả
khi đường rỗng kèm ghi chú đạt thì đó vẫn không phải dữ liệu bảo
hiểm y tế thật. Residual gốc là DDL và danh mục nhà cung cấp chưa
có thật cho production, gồm `xt_mldz` và các view danh mục liên
quan `vw_gb_ypxx`, `vw_gb_clxx`, `vw_gb_sfxm`. Không tự dựng bảng
nhà cung cấp theo schema suy từ thực thể và không nạp dòng ZZFAKE
vào bảng nhà cung cấp tự dựng, vì dữ liệu giả trong bảng thật sẽ
trình như danh mục thật.

## Residual 2 — Sett.API đang tắt theo lệnh tập trung một portal

Sett.API cổng 7002 đang tắt theo lệnh tập trung một portal để dành
bộ nhớ cho portal đầu tiên; bảy API của các portal khác cũng giữ
tắt trong giai đoạn này. Đường đối chiếu nội trú
`/api/noi-tru/benh-nhan` phụ thuộc Sett.API: khi Sett.API không tới
được, dot-3090 cho BFF trả degrade trung thực 200 rỗng kèm cờ
`degraded`, ghi chú tiếng Việt có dấu và tổng số để trống chưa xác
định, không bịa bệnh nhân; lỗi thật từ upstream vẫn trả 502. Nhờ
degrade đó, vòng 61 kiểm lại trực tiếp đạt 8/8 và vòng 100 đạt
68/68 trong cấu hình một portal.

Hai vòng đó PASS trong cấu hình Sett.API tắt không có nghĩa dữ
liệu nội trú thật đã nối. Số pilot 99+1+0 không tự chứng minh
Sett.API đang chạy và không được dùng để hứa đã nối Sett thật.
Không bật Sett.API sát giờ giới thiệu chỉ để làm đẹp buổi demo:
muốn trình diễn phần nội trú phải bật dịch vụ theo quyết định của
parent, kiểm lại trực tiếp đúng kịch bản và đếm dòng không đổi,
rồi mới cập nhật tuyên bố.

## Residual 3 — Thông báo thời gian thực chưa chứng minh live

Mã client thời gian thực đã có trong `src/lib/notice-realtime.ts`:
giao thức SignalR Core, negotiate đi qua BFF `/api/thong-bao` lấy
danh tính từ phiên, WebSocket nối thẳng hub của HOSP.API. Trang
thông báo render đạt và danh sách thông báo đọc được. Tuy nhiên
các lượt pilot là lượt kiểm không ghi: bộ chặn ghi đã chặn các POST
negotiate, không thông báo thật nào được gửi trong lượt kiểm cuối,
nên đường đẩy thời gian thực chưa chứng minh live trên bản demo
hiện hành. Bằng chứng cũ không thay cho chứng minh trên bản hiện
hành.

Ngoài ra hub gốc chưa có xác thực: ai biết địa chỉ hub cũng tự khai
người dùng và tổ chức được khi nối thẳng, BFF chỉ bảo đảm đường
chính thức lấy danh tính từ phiên. Đây là residual bảo mật phải
đóng ở phía backend trước production, không che bằng giao diện.
Khi giới thiệu chỉ trình diễn đọc thông báo và hội chẩn, không gửi
thông báo thật tới người dùng thật và không hứa tin đẩy tức thì.

## Kế hoạch đóng khi production

Mỗi residual chỉ đóng khi đủ bằng chứng trực tiếp ghi ở cột tiêu
chí; sửa mã, test targeted hay bản dựng thành công đơn thuần không
đóng residual nào. Thứ tự dưới đây là thứ tự phụ thuộc thật: DDL
nhà cung cấp và bật Sett.API là việc của môi trường production đa
portal, chứng minh thời gian thực làm được sớm hơn nhưng vẫn cần
xác thực hub trước khi vận hành thật.

### Đóng residual 1 — DDL và danh mục nhà cung cấp thật

1. Nhận DDL chính thức của nhà cung cấp cho `xt_mldz` và các view
   danh mục liên quan, kèm nguồn danh mục bảo hiểm y tế thật và
   quy tắc cập nhật định kỳ; không suy schema từ thực thể, không
   dùng schema bảng giả họ ZZFAKE thay DDL thật.
2. Sao lưu cơ sở dữ liệu, áp DDL lên môi trường staging trước, nạp
   danh mục thật, đối chiếu số dòng và vài mã mẫu với nguồn của nhà
   cung cấp; lệch schema thì dừng và mở lại mục tương ứng, không
   sửa dữ liệu cho khớp bằng tay.
3. Dọn các dòng ZZFAKE liên quan tới danh mục đối chiếu theo sổ
   cleanup, kiểm đếm về không cho họ giả đó trước khi kiểm lại.
4. Kiểm lại trực tiếp vòng 11 riêng cho `type=101` cùng các vòng
   37, 38 và 91 trên bản production candidate: lưới trả 200 với dữ
   liệu thật, tổng số khớp nguồn, ghi chú bảng vắng không còn xuất
   hiện, ảnh máy tính và điện thoại đạt, đếm dòng trước và sau
   không đổi ngoài dữ liệu danh mục đã nạp có chủ đích.
5. Chỉ khi parent chấp nhận bằng chứng trên mới đổi vòng 11 từ
   PASS* thành PASS trong `docs/pilot100-tracker.md`, cập nhật
   khóa test của sổ và tuyên bố pilot thành một trăm vòng PASS
   sạch. Trước thời điểm đó sổ giữ nguyên 99+1+0.
6. Đường lui: nếu DDL thật làm lưới lỗi, quay về trạng thái rỗng
   kèm ghi chú `VENDOR_TABLE_MISSING` và giữ PASS*, không trình
   bày lưới rỗng là dữ liệu thật trong lúc chờ sửa.

### Đóng residual 2 — Bật Sett.API và nối dữ liệu nội trú thật

1. Parent và người dùng quyết định thời điểm chạy đa portal và
   cấp đủ bộ nhớ; không bật Sett.API trong lúc còn lệnh tập trung
   một portal và không bật sát giờ giới thiệu.
2. Bật Sett.API cổng 7002 theo đúng tiến trình đã xác minh, kiểm
   tra sức khỏe dịch vụ và đường token trước khi mở màn nội trú;
   bảy API portal khác chỉ bật theo cùng quyết định đa portal đó.
3. Kiểm lại trực tiếp vòng 61 và vòng 100 trong cấu hình Sett.API
   đang chạy: `/api/noi-tru/benh-nhan` trả dữ liệu nội trú thật với
   cờ `degraded` tắt, tổng số là số thật khớp đối chiếu với phân hệ
   thu phí, không còn ghi chú degrade; đếm dòng trước và sau không
   đổi, ảnh máy tính và điện thoại đạt.
4. Chỉ sau bằng chứng đó mới được nói dữ liệu nội trú thật đã nối
   và trình diễn màn đối chiếu nội trú như dữ liệu thật. Sổ pilot
   không đổi số vì hai vòng này đã PASS, nhưng ghi chú cấu hình của
   vòng 61 và 100 trong sổ phải cập nhật từ degrade sang dữ liệu
   thật kèm bằng chứng lượt kiểm mới.
5. Đường lui: Sett.API lỗi lại thì BFF tự degrade trung thực như
   hiện nay và tuyên bố quay về giới hạn một portal, không giữ câu
   hứa dữ liệu thật khi dịch vụ đã tắt.

### Đóng residual 3 — Chứng minh thời gian thực và xác thực hub

1. Backend bổ sung xác thực cho hub thông báo để kết nối thẳng
   không tự khai được người dùng và tổ chức; kiểm thử âm tính với
   danh tính giả phải bị từ chối trước khi vận hành thật.
2. Chứng minh trực tiếp riêng trên bản hiện hành: đăng nhập đúng
   một lần theo giao thức an toàn, mở trang thông báo, gửi một
   thông báo mang dấu ZZFAKE tới chính tài khoản trình diễn, xác
   nhận tin đẩy tới trình duyệt qua đường thời gian thực mà không
   cần tải lại trang, ghi thời gian nhận và ảnh hai kích thước.
3. Đếm dòng trước và sau, dọn thông báo ZZFAKE đã tạo theo sổ
   cleanup, xác nhận không thông báo nào gửi tới người dùng thật.
4. Chỉ khi cả xác thực hub và chứng minh trực tiếp đều đạt mới
   được hứa thông báo đẩy thời gian thực; thiếu một trong hai thì
   giữ nguyên giới hạn chỉ đọc danh sách khi giới thiệu.

## Tiêu chí hoàn thành đo được

| Residual | Bằng chứng đóng | Tuyên bố được mở khóa |
|---|---|---|
| Vòng 11 `xt_mldz` | DDL chính thức đã áp, danh mục thật đã nạp và đối chiếu nguồn, kiểm lại trực tiếp vòng 11 `type=101` đạt dữ liệu thật, parent chấp nhận | Đổi PASS* thành PASS, sổ thành một trăm vòng PASS sạch |
| Sett.API tắt | Sett.API 7002 chạy theo quyết định đa portal, vòng 61 và 100 kiểm lại đạt dữ liệu nội trú thật, cờ degrade tắt | Nói dữ liệu nội trú thật đã nối, trình diễn màn nội trú |
| Thời gian thực | Hub có xác thực, tin ZZFAKE đẩy tới trình duyệt không cần tải lại, đếm dòng và cleanup khớp sổ | Hứa thông báo đẩy thời gian thực |

Chưa đủ bằng chứng ở hàng nào thì hàng đó giữ nguyên residual và
câu nói giới hạn tương ứng; không lấy bằng chứng của hàng này bù
cho hàng kia. Cả ba hàng chưa đóng thì không tuyên bố sẵn sàng vận
hành thật tại bệnh viện, dù ma trận đạt 461/461 mục và sổ pilot là
99+1+0.

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** đối chiếu cơ sở `4f1ae90da` với sổ
   `docs/pilot100-tracker.md`, checklist `docs/demo-gonogo-dot3106.md`
   và mã degrade hiện hành trong `src/lib/combination-vendor-missing.ts`,
   `src/lib/sett-unavailable.ts`, `src/lib/notice-realtime.ts`.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt giữ
   sổ 99+1+0, ba residual nói thẳng và kế hoạch đóng theo bằng
   chứng trực tiếp; bác phương án nâng PASS* thành PASS sạch, tự
   dựng DDL nhà cung cấp, bật Sett.API sát giờ giới thiệu hay hứa
   thời gian thực chưa chứng minh live.
3. **Development (phát triển):** chỉ thêm tài liệu này và khóa test
   `tests/unit/dot3111-pilot-residual-production.test.ts`; không
   chạm sổ pilot, mã nghiệp vụ hay portal khác.
4. **Testing (kiểm thử):** khóa test targeted đếm lại sổ từ
   `docs/pilot100-tracker.md` đủ một trăm vòng với đúng vòng 11 là
   PASS*, kiểm ba residual, kế hoạch đóng, tiêu chí đo được, tài
   liệu tham chiếu tồn tại thật, không khẳng định sai, không ký tự
   Trung Quốc, tiếng Việt có dấu; không đăng nhập, không gửi dữ
   liệu ghi, không dựng bản mới.
5. **Review (rà soát lại):** đối chiếu từng residual với bằng chứng
   trực tiếp gần nhất; mục nào chưa có bằng chứng mới thì ghi chưa
   đóng, không suy ra đạt từ test targeted.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3111-pilot-residual-vendor`, chờ parent kiểm tra, hợp nhất
   và đẩy; slice không tự hợp nhất, không tự đẩy, HO71 không đụng,
   và không chuyển sang portal tiếp theo khi người dùng chưa đồng ý.
