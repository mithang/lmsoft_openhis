# Chốt GO/NO-GO demo tối 30/12/2026 — web-base-hosp (dot-3099)

Tài liệu này chốt cổng quyết định cuối cho buổi giới thiệu tối
2026-12-30 của portal đầu tiên `web-base-hosp`, trên cơ sở V2.2
`b91e525f7`. Nó thay thế số pilot cũ trong
`docs/demo-gonogo-zzfake-dot3095.md` và
`docs/kich-ban-demo-toi-30-12-dot3093.md` (hai tài liệu đó ghi số tại
cơ sở `83ea59d50`); sổ ZZFAKE, lệnh verify chỉ đọc và lệnh cleanup
trước go-live vẫn theo dot-3095, kịch bản sáu chặng vẫn theo
dot-3093. Slice dot-3099 chỉ thêm tài liệu này và khóa test của nó:
không đăng nhập, không gửi POST, không ghi cơ sở dữ liệu, không dựng
bản mới, không sửa nghiệp vụ, không chuyển portal.

## Kết luận của senior: GO có điều kiện, kèm giới hạn nói thẳng

**GO trình diễn trực tiếp sáu chặng** nếu mọi mục chặn trong
checklist trước giờ demo ở dưới đều đạt bằng bằng chứng trực tiếp
sát giờ. Đây là GO cho buổi giới thiệu portal đầu tiên, không phải
GO vận hành thật tại bệnh viện.

Đồng thời là **NO-GO cho bốn tuyên bố sau**, bất kể buổi demo chạy
tốt đến đâu:

- NO-GO tuyên bố pilot đạt tuyệt đối: sổ pilot còn vòng FAIL và
  vòng PASS* như mục trạng thái thật, không nói tròn thành đạt hết.
- NO-GO tuyên bố dùng thật ngay: chưa có dữ liệu bệnh viện thật,
  chưa đào tạo và nghiệm thu với nhân viên thật, dữ liệu giả ZZFAKE
  chưa dọn về không.
- NO-GO trình diễn đường nội trú phụ thuộc Sett.API và lưới danh mục
  bảo hiểm y tế của nhà cung cấp như dữ liệu thật: hai tồn đọng này
  ghi rõ ở mục residual, ngoài sáu chặng.
- NO-GO hứa thông báo đẩy thời gian thực đã được chứng minh lại
  trong lượt kiểm cuối: chặng thông báo chỉ đọc danh sách, không
  gửi thật.

Nếu một mục chặn không đạt, quyết định hạ xuống **GO chỉ bằng bộ
ảnh dự phòng** (nói rõ là ảnh chụp trước) khi bộ ảnh đủ mười sáu
slug hai kích thước; thiếu cả đường trực tiếp lẫn bộ ảnh thì
**NO-GO hoãn buổi giới thiệu**. Không che lỗi bằng dữ liệu mẫu,
không đăng nhập thử lại nhiều lần, không chạy cleanup hay seed sát
giờ demo, không bật thêm dịch vụ ngoài phạm vi chỉ để làm đẹp con
số khi chưa kiểm tra lại trực tiếp.

## Trạng thái thật tại cơ sở b91e525f7

- **Ma trận rà soát: 461/461 mục** (461 PASS, 0 PARTIAL, 77 mục
  SIGNED-OFF đã được người dùng ký bỏ). 461/461 là số mục, không
  phải số vòng; vòng rà soát cuối trước khi xóa Web MVC là vòng
  174. Hai con số này phải nói tách bạch, không gộp làm một.
- **Pilot demo một trăm vòng: 97+1+2 = 100**, tức 97 vòng PASS
  sạch, 1 vòng PASS* và 2 vòng FAIL. Số này thay thế số cũ 96+1+3
  tại cơ sở trước, vì vòng 91 đã được kiểm tra lại trực tiếp đạt
  36/36 checks trong lượt web-checker demo cuối 2 (bản dựng
  `bYWEwBqWt50JjyM_5Bgw6` tại `83ea59d50`): bảy lưới Combination
  đều trả 200 rỗng có kiểm soát khi bảng nhà cung cấp vắng, ghi âm
  tính ZZFAKE đều bị chặn đúng. Các hợp nhất sau lượt đó tới cơ sở
  `b91e525f7` là tài liệu, khóa test và số đếm kiểm kê; lượt
  web-checker cuối trên cơ sở mới và kiểm tra sát giờ demo vẫn là
  bằng chứng quyết định GO, tài liệu này không tự thay thế chúng.
- **Vòng PASS* là vòng 11** (`/to-chuc/to-hop`): tab mặc định có dữ
  liệu thật, nhưng lưới `Combination_GetMldzxxList` loại 101 còn
  phụ thuộc bảng nhà cung cấp `xt_mldz` vắng trong cơ sở dữ liệu
  trình diễn. PASS* không phải PASS sạch và không được nâng khống.
- **Hai vòng FAIL là vòng 61 và vòng 100**, mỗi vòng còn đúng một
  check không đạt: đường BFF `/api/noi-tru/benh-nhan` trả 502 vì
  Sett.API cổng 7002 đang tắt theo lệnh tập trung một portal.
  Trang, đọc thật và ghi âm tính ZZFAKE của hai vòng đều đạt, đếm
  dòng không đổi. Đây là giới hạn cấu hình một portal, ghi FAIL
  trung thực; chỉ đổi kết luận khi Sett.API chạy lại và kiểm tra
  lại trực tiếp đúng kịch bản gốc của hai vòng đều đạt toàn bộ.
- Bằng chứng trực tiếp gần nhất của lượt web-checker demo cuối 2:
  dựng lại đạt với cổng bộ nhớ không hạ, ba mươi sáu họ chức năng
  đạt ở cả máy tính và điện thoại, sáu chặng demo đạt, bộ ảnh dự
  phòng mười sáu màn nhân hai kích thước đạt, phiên rảnh mười hai
  phút không bị đá về đăng nhập, đúng một lần đăng nhập, không POST
  ghi nào từ giao diện được gửi đi, đếm hai mươi hai bảng trước và
  sau không đổi. Bằng chứng này ủng hộ GO sáu chặng nhưng không
  xóa các residual ở mục dưới.

Câu nói trung thực khi được hỏi về pilot, đọc đúng nguyên văn ý:
“Portal đầu tiên đã qua một trăm vòng pilot demo trực tiếp: chín
mươi bảy vòng PASS sạch, một vòng PASS* còn tồn đọng bảng nhà cung
cấp, hai vòng còn FAIL vì dịch vụ thu phí của portal thanh toán
đang tắt theo lệnh tập trung một portal. Chúng tôi chưa tuyên bố
đạt tuyệt đối; hai vòng FAIL chỉ đóng khi dịch vụ đó chạy lại và
kiểm tra lại trực tiếp đạt toàn bộ.”

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** đối chiếu cơ sở `b91e525f7` với sổ
   pilot, tài liệu GO/NO-GO và sổ ZZFAKE dot-3095, kịch bản tập
   dượt dot-3093, audit dấu và ký tự dot-3094, bằng chứng
   web-checker demo cuối 2; không đoán trạng thái từ số vòng.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt GO
   có điều kiện cho sáu chặng, NO-GO cho bốn tuyên bố ở trên, và
   năm residual phải nói thẳng; bác phương án giấu banner menu,
   giấu tên tổ chức mẫu, hứa thời gian thực chưa chứng minh lại,
   trình bày lưới rỗng nhà cung cấp là dữ liệu thật, hoặc bật
   Sett.API sát giờ mà chưa kiểm tra lại hai vòng FAIL.
3. **Development (phát triển):** chỉ thêm tài liệu chốt này và khóa
   test `tests/unit/dot3099-demo-gonogo-final.test.ts`; không chạm
   sổ pilot, kịch bản, mã nghiệp vụ hay portal khác.
4. **Testing (kiểm thử):** khóa test targeted kiểm tra số đếm
   461/461 mục và 97+1+2, mười sáu tuyến demo tồn tại thật, tài
   liệu tham chiếu tồn tại thật, đủ năm residual, đủ điều kiện
   NO-GO và đường lui, không khẳng định sai, không ký tự Trung
   Quốc trong tài liệu, tiếng Việt có dấu.
5. **Review (rà soát lại):** đối chiếu từng residual với bằng chứng
   trực tiếp gần nhất; mục nào chưa có bằng chứng mới thì ghi chưa
   chứng minh, không suy ra đạt từ bản dựng hay test targeted.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3099-demo-gonogo-final`, chờ parent kiểm tra, hợp nhất và
   đẩy; slice không tự hợp nhất, không tự đẩy, không chuyển sang
   portal tiếp theo khi người dùng chưa đồng ý.

## Checklist GO trước giờ demo (mục chặn)

Mỗi mục chỉ đánh dấu xong khi có bằng chứng thật sát giờ của parent
hoặc người kiểm tra web; tài liệu này không tự đánh dấu mục nào.
Thiếu một mục chặn là không GO trực tiếp.

- [ ] Cổng lõi còn sống: cơ sở dữ liệu 1433, bộ nhớ đệm 6379, máy
  chủ tệp tĩnh 41142, API nền 7001, đăng nhập tập trung 5208, API
  của Base HOSP 5333 và portal Next.js 3533 tại
  `http://127.0.0.1:3533` (đúng địa chỉ số vì cookie gắn theo máy
  chủ). Portal và dịch vụ ngoài phạm vi giữ tắt để dành bộ nhớ cho
  đúng portal đầu tiên; Sett.API 7002 giữ tắt theo lệnh một portal
  trừ khi parent quyết định riêng kèm kiểm tra lại vòng 61 và 100.
- [ ] Bản đang chạy là bản đã kiểm chứng trực tiếp trên cơ sở hiện
  hành; nếu phải dựng lại thì cổng bộ nhớ dựng lại vẫn là khả dụng
  tối thiểu 1400 MB với heap 1536, một bản dựng tại một thời điểm,
  không hạ cổng, không ép dựng dưới cổng, không tạo bộ nhớ ảo khi
  chưa có quyết định của người dùng. Đĩa còn đủ cho buổi demo.
- [ ] Đăng nhập đúng một lần sát giờ demo bằng tài khoản trình
  diễn, vào được trang chủ, tài khoản chưa bị khóa; phiên trượt ba
  mươi phút nên thao tác liên tục trong mười phút kịch bản. Sai
  một lần là dừng và điều tra, tuyệt đối không thử lại liên tục.
- [ ] Sáu chặng mở được trọn vẹn ở máy tính 1440×900 và điện thoại
  390×844: không màn trắng, không tràn ngang, không lỗi console
  chặn thao tác, không bị đá về đăng nhập. Mười sáu tuyến gồm
  `/login`, `/`, `/gioi-thieu`, `/to-chuc`, `/to-chuc/khoa-phong`,
  `/to-chuc/nhan-vien`, `/to-chuc/nguoi-dung`, `/to-chuc/vai-tro`,
  `/to-chuc/phan-quyen`, `/to-chuc/menu`, `/du-lieu-co-ban/thuoc`,
  `/du-lieu-co-ban/chan-doan`, `/thanh-toan/hang-muc-phi`,
  `/thanh-toan/giuong-benh`, `/thong-bao`, `/he-thong/tu-van`.
- [ ] Bộ ảnh dự phòng đủ mười sáu slug `01-dang-nhap` đến
  `16-hoi-chan`, mỗi slug hai bản máy tính và điện thoại, mở thử
  ngoại tuyến được; ảnh bị đá về trang đăng nhập đội lốt màn chức
  năng tính là chưa đạt.
- [ ] Verify chỉ đọc ZZFAKE theo dot-3095 đã chạy và khớp sổ sáu
  chặng; người giới thiệu thuộc câu nói rõ dữ liệu mẫu từng chặng.
  Không seed thêm, không cleanup sát giờ demo.
- [ ] Năm residual ở mục dưới đã đọc lại và người giới thiệu thuộc
  câu nói thẳng của từng residual; không mở màn ngoài sáu chặng,
  đặc biệt màn đối chiếu nội trú phụ thuộc Sett.API, màn tổ hợp và
  màn bảng nhà cung cấp giả.
- [ ] Tập dượt trọn mười phút ít nhất một lần gồm đường lui khi một
  màn lỗi: tải lại đúng một lần, vẫn lỗi thì nói rõ lỗi, chuyển ảnh
  dự phòng đúng slug và đi tiếp.

## Năm residual phải nói thẳng

### Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc

Chuỗi giao diện của portal đã sạch ký tự Trung Quốc theo audit
dot-3094, nhưng tên tổ chức trong dữ liệu mẫu còn sáu ký tự Trung
Quốc trên màn `/to-chuc` (mười hai ký tự mỗi khung hình khi đếm cả
hai họ màn tổ chức trong lượt kiểm ba mươi sáu họ). Đây là dữ liệu
mẫu của môi trường trình diễn chờ tên bệnh viện thật, không phải
tên bệnh viện thật và không bịa tên thay thế. Câu nói: “Tên tổ
chức trên màn là dữ liệu mẫu của môi trường trình diễn; tên và
thông tin thật của bệnh viện nhập khi triển khai.” Không tuyên bố
toàn bộ chữ hiển thị đã hết ký tự Trung Quốc cho tới khi dòng dữ
liệu này được thay bằng dữ liệu thật. Residual này không chặn GO
sáu chặng nếu nói thẳng; nó chặn tuyên bố hiển thị đã sạch tuyệt
đối và chặn go-live với dữ liệu mẫu.

### Residual 2 — Banner ba mục menu chưa hiển thị được

Trang chủ hiện banner “Có 3 mục menu chưa hiển thị được.” kèm nút
Chi tiết và Ẩn ở cả máy tính và điện thoại. Nghĩa thật theo mã
menu động: ba mục đã được cấp quyền nhưng chưa hiển thị được vì
thiếu nhóm cha hoặc chưa có trang Next tương ứng; các mục còn lại
vẫn theo đúng quyền. Đây là cảnh báo cấu hình menu trung thực,
không phải lỗi trắng màn và không phải thiếu quyền. Câu nói nếu
người xem hỏi: “Ba mục menu đã cấp quyền nhưng chưa hiển thị được
vì cấu hình nhóm cha hoặc trang tương ứng chưa khớp; hệ thống nói
rõ thay vì giấu, các mục còn lại vẫn theo đúng quyền, và cấu hình
menu sẽ được rà lại khi nạp cấu trúc thật của bệnh viện.” Không
bấm Ẩn trước buổi demo để che banner, vì Ẩn chỉ ẩn trong phiên và
phiên mới hiện lại nếu cấu hình chưa sửa; không sửa cấu hình menu
sát giờ demo. GO vẫn đạt nếu banner đúng ba mục và mọi menu của sáu
chặng đủ; nếu số mục tăng, menu chặng demo thiếu, hoặc banner đổi
thành thông báo lỗi tải, thì dừng GO trực tiếp để điều tra.

### Residual 3 — Thông báo thời gian thực chưa chứng minh lại ở lượt cuối

Trang `/thong-bao` render đạt ở cả hai khung hình và danh sách
thông báo đọc được. Tuy nhiên trong lượt web-checker demo cuối 2,
cổng chặn ghi đã chặn mười một POST negotiate `/api/thong-bao` để
giữ kiểm tra không ghi, nên đường đẩy thời gian thực chưa được
chứng minh lại trong lượt đó. Bằng chứng cũ vòng rà soát 151 từng
đạt negotiate hai phiên và bắt tay WebSocket thật, nhưng bằng
chứng cũ không thay cho chứng minh trên bản demo hiện hành. Vì vậy
chặng năm chỉ đọc danh sách và trạng thái, không gửi thông báo
thật, không hứa tin đẩy tức thì. Câu nói: “Tối nay tôi trình diễn
đọc thông báo và hội chẩn; không gửi thông báo thật tới người dùng
thật trong buổi giới thiệu.” Muốn tuyên bố thời gian thực đạt thì
parent hoặc người kiểm tra web phải chứng minh trực tiếp riêng
trước giờ demo trên bản hiện hành; chưa có chứng minh đó thì bỏ
tuyên bố, không vì thế mà hoãn toàn buổi nếu các mục chặn còn lại
đạt.

### Residual 4 — DDL và danh mục nhà cung cấp chưa có thật

Vòng 91 nay đạt vì bảy lưới Combination trả rỗng có kiểm soát kèm
ghi chú tiếng Việt khi bảng và khung nhìn nhà cung cấp vắng; rỗng
có kiểm soát không phải dữ liệu bảo hiểm y tế thật. Vòng 11 còn
PASS* vì bảng `xt_mldz` vắng. Schema các bảng giả họ ZZFAKE139 và
ZZFAKE153 (`xt_accessregistor`, `xt_sffl`, `sys_kmglzb/mx`,
`Sys_StaffConsult`, `xt_accesscenter`, cột `zt` của
`Dzcf_CFYP_output`) là suy từ thực thể và dịch vụ gốc, không phải
DDL thật của nhà cung cấp. Khi DDL và danh mục thật về phải cleanup
họ giả liên quan rồi kiểm tra trực tiếp lại; lệch schema thì mở lại
mục tương ứng. Không mở màn tổ hợp hay màn bảng nhà cung cấp trong
buổi demo, không hứa đã nối dữ liệu nhà cung cấp thật, đồng bộ bảo
hiểm y tế ra ngoài vẫn chặn có chủ đích chờ phê duyệt riêng.
Residual này chặn tuyên bố danh mục bảo hiểm y tế đã có dữ liệu
thật và chặn go-live phần liên quan, không chặn GO sáu chặng.

### Residual 5 — Sett.API đang tắt, vòng 61 và 100 còn FAIL

Sett.API cổng 7002 đang tắt theo lệnh tập trung một portal để dành
bộ nhớ, nên `/api/noi-tru/benh-nhan` trả 502 và vòng 61 cùng vòng
100 còn FAIL đúng một check mỗi vòng. Màn đối chiếu hạng mục phục
hồi gọi đường này nằm ngoài sáu chặng; không mở trong buổi demo.
Câu nói nếu người xem hỏi về nội trú: “Phân hệ nội trú và thu phí
thuộc portal nghiệp vụ tiếp theo trong lộ trình từng portal một;
tối nay chỉ giới thiệu portal quản trị nền đầu tiên, và hai vòng
pilot vướng dịch vụ đó đang tắt vẫn ghi FAIL trong sổ.” Không bật
Sett.API sát giờ chỉ để đổi màu con số: muốn đóng hai vòng phải
bật dịch vụ theo quyết định của parent, kiểm tra lại trực tiếp
đúng kịch bản gốc, đếm dòng không đổi, rồi mới cập nhật sổ.
Residual này chặn tuyên bố pilot đạt tuyệt đối và chặn trình diễn
nội trú, không chặn GO sáu chặng.

### Tồn đọng khác giữ nguyên từ dot-3095

Toàn bộ dòng ZZFAKE là dữ liệu giả có đánh dấu, phải dọn sạch đếm
về không trước go-live trừ nhật ký kiểm toán `Sys_Log`; họ
ZZFAKE137, `ZZFAKE_TOP` và khoa/phòng mã `ZZFAKE` chưa có script
cleanup hoặc chưa rõ họ nên chặn go-live, không chặn demo nếu nói
rõ là giả. Tên dòng giả trong cơ sở dữ liệu có thể không dấu do cột
mã hóa cũ. Kiểm tra trình đọc màn hình thật chưa làm được trong máy
ảo hiện tại nên không tuyên bố đạt đầy đủ khả năng tiếp cận. Chưa
nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng
giá thật của bệnh viện.

## Điều kiện NO-GO và đường lui

| Điều kiện | Quyết định | Đường lui trung thực |
|---|---|---|
| Bất kỳ cổng lõi nào tắt (1433, 6379, 41142, 7001, 5208, 5333, 3533) và không khôi phục được trước giờ demo | NO-GO trình diễn trực tiếp | GO chỉ bằng bộ ảnh dự phòng nếu đủ mười sáu slug hai kích thước, nói rõ là ảnh chụp trước và hẹn chạy trực tiếp lại; thiếu cả ảnh thì NO-GO hoãn |
| Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa | NO-GO trực tiếp, dừng ngay, không thử lại | Chuyển bộ ảnh dự phòng, nói rõ sự cố đăng nhập; điều tra và mở khóa theo quy trình của parent sau buổi, không tự cập nhật cơ sở dữ liệu để mở khóa |
| Bộ nhớ dưới cổng dựng lại 1400 MB mà bản hiện tại chưa kiểm chứng, hoặc đĩa đầy | NO-GO dựng lại và NO-GO trực tiếp trên bản chưa kiểm chứng | Dùng bản đã kiểm chứng nếu còn chạy, hoặc bộ ảnh dự phòng; không hạ cổng bộ nhớ |
| Bộ ảnh dự phòng thiếu slug, thiếu bản điện thoại, hoặc ảnh là trang đăng nhập đội lốt màn chức năng | NO-GO nếu đồng thời không chạy trực tiếp trọn sáu chặng được | Bổ sung ảnh bằng một lần đăng nhập của người kiểm tra web trước giờ demo; không đủ thì hoãn, không trình diễn chay không đường lui |
| Banner menu tăng số mục, menu của sáu chặng thiếu, hoặc màn chặng demo trắng và lỗi lặp lại sau một lần tải lại | NO-GO trực tiếp cho phần bị ảnh hưởng; một màn lẻ lỗi thì không hoãn toàn buổi nếu ảnh dự phòng đủ | Nói rõ lỗi tại màn đó, mở ảnh dự phòng đúng slug, đi tiếp và ghi lỗi xử lý sau buổi; lỗi lan nhiều chặng thì chuyển toàn bộ sang bộ ảnh |
| Verify ZZFAKE thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | NO-GO cho tới khi sổ cập nhật và người giới thiệu thuộc câu nói rõ | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem, không cleanup sát giờ |
| Phiên hết hạn giữa buổi | Không đăng nhập lại vội | Kết bằng ảnh `02-tong-quan`, nói rõ phiên đã hết hạn, hẹn trình diễn trực tiếp lại sau khi điều tra |
| Người xem yêu cầu mở nội trú, tổ hợp bảo hiểm y tế hoặc gửi thông báo thật | NO-GO cho yêu cầu đó, buổi demo vẫn tiếp tục trong sáu chặng | Trả lời theo residual Sett, nhà cung cấp và thời gian thực ở trên; ghi nhận câu hỏi theo lộ trình, không hứa tính năng chưa chứng minh |

Quyết định GO cuối cùng thuộc parent sau khi đối chiếu bằng chứng
trực tiếp sát giờ của người kiểm tra web trên cơ sở hiện hành.
Không tuyên bố sẵn sàng dựa trên ma trận 461/461 mục, số pilot
97+1+2, bản dựng thành công hay test targeted đơn thuần; và không
chuyển sang portal tiếp theo cho tới khi người dùng đồng ý.
