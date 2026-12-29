# Checklist GO/NO-GO demo tối 30/12/2026 — web-base-hosp (dot-3106)

Tài liệu này là checklist quyết định sát giờ cho buổi giới thiệu tối
2026-12-30 của portal đầu tiên `web-base-hosp`, trên cơ sở V2.2
`599ccbdcf`. Nó cập nhật số pilot mới nhất vào khung chốt của
`docs/demo-gonogo-final-dot3099.md`; kịch bản sáu chặng vẫn theo
`docs/kich-ban-demo-toi-30-12-dot3093.md`, sổ dữ liệu mẫu ZZFAKE và
lệnh kiểm tra chỉ đọc vẫn theo `docs/demo-gonogo-zzfake-dot3095.md`.
Slice dot-3106 chỉ thêm tài liệu này và khóa test của nó: không dựng
bản mới, không đăng nhập, không gửi dữ liệu ghi, không sửa nghiệp
vụ, không chuyển sang portal khác.

## Kết luận: GO có điều kiện, kèm giới hạn nói thẳng

**GO trình diễn trực tiếp sáu chặng** chỉ khi mọi điều kiện bắt buộc
sát giờ demo ở dưới đều đạt bằng bằng chứng trực tiếp trên cơ sở
hiện hành. Đây là GO cho buổi giới thiệu portal đầu tiên, không phải
GO vận hành thật tại bệnh viện.

Đồng thời là **NO-GO cho các tuyên bố sau**, bất kể buổi demo chạy
tốt đến đâu:

- NO-GO tuyên bố pilot đạt tuyệt đối: sổ còn một vòng PASS* như mục
  trạng thái thật, không nói tròn thành đạt hết.
- NO-GO tuyên bố dùng thật ngay: chưa có dữ liệu bệnh viện thật,
  chưa đào tạo và nghiệm thu với nhân viên thật, dữ liệu mẫu ZZFAKE
  chưa dọn về không trước go-live.
- NO-GO trình diễn màn phụ thuộc Sett.API hoặc danh mục nhà cung cấp
  như dữ liệu thật: hai tồn đọng này ghi rõ ở mục residual, ngoài
  sáu chặng.
- NO-GO hứa thông báo đẩy thời gian thực đã chứng minh live trên bản
  demo hiện hành: chặng thông báo chỉ đọc danh sách, không gửi thật.

Nếu một điều kiện bắt buộc không đạt, quyết định hạ xuống **GO chỉ
bằng bộ ảnh dự phòng** (nói rõ là ảnh chụp trước) khi bộ ảnh đủ mười
sáu slug hai kích thước; thiếu cả đường trực tiếp lẫn bộ ảnh thì
**NO-GO hoãn buổi giới thiệu**. Không che lỗi bằng dữ liệu mẫu,
không đăng nhập thử lại nhiều lần, không chạy cleanup hay seed sát
giờ demo, không bật thêm dịch vụ ngoài phạm vi chỉ để làm đẹp con
số khi chưa kiểm tra lại trực tiếp.

## Trạng thái thật tại cơ sở 599ccbdcf

- **Ma trận rà soát: 461/461 mục** (461 PASS, 0 PARTIAL, 77 mục
  SIGNED-OFF đã được người dùng ký bỏ). 461/461 là số mục, không
  phải số vòng; vòng rà soát cuối trước khi xóa Web MVC là vòng
  174. Hai con số này phải nói tách bạch, không gộp làm một.
- **Pilot demo một trăm vòng: 99+1+0 = 100**, tức 99 vòng PASS
  sạch, 1 vòng PASS* và 0 vòng FAIL. Số này thay thế số cũ 97+1+2
  tại cơ sở trước. Vòng PASS* còn tồn đọng bảng nhà cung cấp vắng
  trong cơ sở dữ liệu trình diễn; PASS* không phải PASS sạch và
  không được nâng khống.
- Số pilot 99+1+0 không tự chứng minh Sett.API đang chạy, không tự
  chứng minh thông báo thời gian thực live, và không thay cho kiểm
  tra trực tiếp sát giờ demo trên bản đang chạy. Tài liệu này không
  tự đánh dấu điều kiện nào đã đạt.

Câu nói trung thực khi được hỏi về pilot, đọc đúng nguyên văn ý:
“Portal đầu tiên đã qua một trăm vòng pilot demo trực tiếp: chín
mươi chín vòng PASS sạch, một vòng PASS* còn tồn đọng bảng nhà cung
cấp, không còn vòng FAIL trong sổ. Chúng tôi chưa tuyên bố đạt
tuyệt đối; vòng PASS* chỉ đóng khi có dữ liệu nhà cung cấp thật và
kiểm tra lại trực tiếp đạt toàn bộ.”

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** đối chiếu cơ sở `599ccbdcf` với sổ
   pilot 99+1+0, tài liệu chốt dot-3099, kịch bản dot-3093 và sổ
   ZZFAKE dot-3095; không đoán trạng thái từ số vòng.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt GO có
   điều kiện cho sáu chặng, NO-GO cho bốn tuyên bố ở trên, và năm
   residual phải nói thẳng; bác phương án giấu tên tổ chức mẫu, hứa
   thời gian thực chưa chứng minh live, trình bày dữ liệu mẫu là dữ
   liệu thật, hoặc bật Sett.API sát giờ mà chưa kiểm tra lại trực
   tiếp.
3. **Development (phát triển):** chỉ thêm checklist này và khóa test
   `tests/unit/dot3106-demo-gonogo-checklist.test.ts`; không chạm sổ
   pilot, kịch bản, mã nghiệp vụ hay portal khác.
4. **Testing (kiểm thử):** khóa test targeted kiểm tra số đếm
   461/461 mục và 99+1+0, đủ điều kiện bắt buộc sát giờ, đủ năm
   residual, đủ phương án dự phòng khi máy ảo khởi động lại hoặc bộ
   nhớ thấp, tài liệu tham chiếu tồn tại thật, không khẳng định
   sai, không ký tự Trung Quốc trong tài liệu, tiếng Việt có dấu.
5. **Review (rà soát lại):** đối chiếu từng residual với bằng chứng
   trực tiếp gần nhất; mục nào chưa có bằng chứng mới thì ghi chưa
   chứng minh, không suy ra đạt từ bản dựng hay test targeted.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3106-demo-gonogo-checklist`, chờ parent kiểm tra, hợp nhất
   và đẩy; slice không tự hợp nhất, không tự đẩy, không chuyển sang
   portal tiếp theo khi người dùng chưa đồng ý.

## Điều kiện bắt buộc sát giờ demo (mục chặn)

Mỗi mục chỉ đánh dấu xong khi có bằng chứng thật sát giờ của parent
hoặc người kiểm tra web trên cơ sở hiện hành. Thiếu một mục chặn là
không GO trực tiếp.

- [ ] **Cổng lõi còn sống:** cơ sở dữ liệu 1433, bộ nhớ đệm 6379,
  máy chủ tệp tĩnh 41142, API nền 7001, đăng nhập tập trung 5208,
  API của Base HOSP 5333 và portal Next.js 3533 tại
  `http://127.0.0.1:3533` (đúng địa chỉ số vì cookie gắn theo máy
  chủ). Portal và dịch vụ ngoài phạm vi giữ tắt để dành bộ nhớ cho
  đúng portal đầu tiên.
- [ ] **Cổng bộ nhớ khi dựng lại (rebuild gate RAM):** bản đang chạy
  là bản đã kiểm chứng trực tiếp trên cơ sở hiện hành; nếu phải
  dựng lại thì bộ nhớ khả dụng tối thiểu 1400 MB với heap 1536, một
  bản dựng tại một thời điểm, không hạ cổng, không ép dựng dưới
  cổng, không tạo bộ nhớ ảo khi chưa có quyết định của người dùng.
  Đĩa còn đủ cho buổi demo và cho bộ ảnh dự phòng.
- [ ] **Ba mươi sáu họ chức năng đạt trực tiếp:** người kiểm tra web
  mở đủ 36 họ chức năng ở cả máy tính 1440×900 và điện thoại
  390×844 trên bản đang chạy: không màn trắng, không tràn ngang,
  không lỗi chặn thao tác, không bị đá về đăng nhập, tài nguyên và
  biểu tượng tải đủ. Sáu chặng demo nằm trong lượt kiểm này và phải
  mở trọn vẹn theo đúng thứ tự kịch bản.
- [ ] **Phiên rảnh (idle) đạt:** sau đăng nhập, để phiên rảnh ít
  nhất mười hai phút không bị đá về đăng nhập, rồi thao tác tiếp
  được ngay; phiên trượt ba mươi phút nên trong mười phút kịch bản
  phải thao tác liên tục, không để màn hình đứng quá lâu giữa các
  chặng.
- [ ] **Đăng nhập an toàn đúng một lần:** đăng nhập đúng một lần sát
  giờ demo bằng tài khoản trình diễn qua `http://127.0.0.1:5208`,
  vào được trang chủ, tài khoản chưa bị khóa. Sai một lần là dừng
  và điều tra, tuyệt đối không thử lại liên tục, không tự cập nhật
  cơ sở dữ liệu để mở khóa; khóa tài khoản là NO-GO trực tiếp và
  chuyển sang bộ ảnh dự phòng.
- [ ] **Bộ ảnh dự phòng đủ và mở được ngoại tuyến:** đủ mười sáu
  slug `01-dang-nhap` đến `16-hoi-chan`, mỗi slug hai bản máy tính
  và điện thoại, mở thử ngoại tuyến được trước giờ demo; ảnh bị đá
  về trang đăng nhập đội lốt màn chức năng tính là chưa đạt. Bộ ảnh
  là đường lui bắt buộc kể cả khi đường trực tiếp đang tốt.
- [ ] **Dữ liệu mẫu khớp sổ:** kiểm tra chỉ đọc ZZFAKE theo dot-3095
  đã chạy và khớp sổ sáu chặng; người giới thiệu thuộc câu nói rõ
  dữ liệu mẫu từng chặng. Không seed thêm, không cleanup sát giờ
  demo.
- [ ] **Năm residual đã đọc lại:** người giới thiệu thuộc câu nói
  thẳng của từng residual ở mục dưới; không mở màn ngoài sáu chặng,
  đặc biệt màn phụ thuộc Sett.API, màn tổ hợp và màn bảng nhà cung
  cấp giả.
- [ ] **Tập dượt trọn mười phút ít nhất một lần,** gồm đường lui khi
  một màn lỗi: tải lại đúng một lần, vẫn lỗi thì nói rõ lỗi, chuyển
  ảnh dự phòng đúng slug và đi tiếp.

## Năm residual phải nói thẳng khi giới thiệu

### Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc (CJK)

Chuỗi giao diện của portal đã sạch ký tự Trung Quốc, nhưng tên tổ
chức trong dữ liệu mẫu còn ký tự Trung Quốc trên màn tổ chức. Đây
là dữ liệu mẫu của môi trường trình diễn chờ tên bệnh viện thật,
không phải tên bệnh viện thật và không bịa tên thay thế. Câu nói:
“Tên tổ chức trên màn là dữ liệu mẫu của môi trường trình diễn; tên
và thông tin thật của bệnh viện nhập khi triển khai.” Không tuyên
bố toàn bộ chữ hiển thị đã hết ký tự Trung Quốc cho tới khi dòng dữ
liệu này được thay bằng dữ liệu thật. Residual này không chặn GO
sáu chặng nếu nói thẳng; nó chặn tuyên bố hiển thị đã sạch tuyệt
đối và chặn go-live với dữ liệu mẫu.

### Residual 2 — DDL và danh mục nhà cung cấp chưa có thật (vendor DDL)

Một số bảng và danh mục của nhà cung cấp vắng trong cơ sở dữ liệu
trình diễn; lưới liên quan trả rỗng có kiểm soát kèm ghi chú tiếng
Việt, và rỗng có kiểm soát không phải dữ liệu bảo hiểm y tế thật.
Schema các bảng giả họ ZZFAKE là suy từ thực thể và dịch vụ gốc,
không phải DDL thật của nhà cung cấp. Câu nói: “Phần danh mục nhà
cung cấp đang chờ DDL và dữ liệu thật; màn hình nói rõ khi chưa có
dữ liệu thay vì bịa số.” Khi DDL và danh mục thật về phải cleanup
họ giả liên quan rồi kiểm tra trực tiếp lại; lệch schema thì mở lại
mục tương ứng. Không mở màn tổ hợp hay màn bảng nhà cung cấp trong
buổi demo, không hứa đã nối dữ liệu nhà cung cấp thật. Residual này
chặn tuyên bố danh mục đã có dữ liệu thật và chặn go-live phần liên
quan, không chặn GO sáu chặng.

### Residual 3 — Sett.API đang tắt theo lệnh tập trung một portal

Sett.API cổng 7002 đang tắt theo lệnh tập trung một portal để dành
bộ nhớ cho portal đầu tiên, nên các màn phụ thuộc Sett.API, như đối
chiếu nội trú, không trình diễn trực tiếp trong buổi này. Số pilot
99+1+0 không đổi sự thật cấu hình đó và không được dùng để hứa đã
nối Sett thật. Câu nói nếu người xem hỏi về nội trú: “Phân hệ nội
trú và thu phí thuộc portal nghiệp vụ tiếp theo trong lộ trình từng
portal một; tối nay chỉ giới thiệu portal quản trị nền đầu tiên, và
dịch vụ thu phí đang tắt theo lệnh tập trung một portal.” Không bật
Sett.API sát giờ chỉ để làm đẹp buổi demo: muốn trình diễn phần đó
phải bật dịch vụ theo quyết định của parent, kiểm tra lại trực tiếp
đúng kịch bản, đếm dòng không đổi, rồi mới cập nhật tuyên bố.
Residual này chặn trình diễn nội trú phụ thuộc Sett, không chặn GO
sáu chặng.

### Residual 4 — Thông báo thời gian thực chưa chứng minh live

Trang thông báo render đạt và danh sách thông báo đọc được, nhưng
đường đẩy thời gian thực chưa chứng minh live trên bản demo hiện
hành trong lượt kiểm cuối, vì kiểm tra không ghi không gửi thông
báo thật. Bằng chứng cũ không thay cho chứng minh trên bản hiện
hành. Câu nói: “Tối nay tôi trình diễn đọc thông báo và hội chẩn;
không gửi thông báo thật tới người dùng thật trong buổi giới
thiệu.” Chặng thông báo chỉ đọc danh sách và trạng thái, không gửi
thông báo thật, không hứa tin đẩy tức thì. Muốn tuyên bố thời gian
thực đạt thì parent hoặc người kiểm tra web phải chứng minh trực
tiếp riêng trước giờ demo trên bản hiện hành; chưa có chứng minh đó
thì bỏ tuyên bố, không vì thế mà hoãn toàn buổi nếu các mục chặn
còn lại đạt.

### Residual 5 — ZZFAKE là dữ liệu mẫu có đánh dấu, chưa phải dữ liệu thật

Toàn bộ dòng ZZFAKE là dữ liệu giả có đánh dấu rõ, nhập để trình
diễn và kiểm tra; dữ liệu thật chỉ nhập khi lên production. Trước
go-live phải dọn sạch ZZFAKE đếm về không, trừ nhật ký kiểm toán,
và kiểm tra lại trực tiếp sau cleanup. Câu nói: “Dữ liệu trên màn
là dữ liệu mẫu có đánh dấu ZZFAKE để giới thiệu luồng; triển khai
thật sẽ nạp dữ liệu của bệnh viện và dọn sạch dữ liệu mẫu trước khi
vận hành.” Không trình bày dòng ZZFAKE là bệnh nhân, nhân viên hay
bảng giá thật; không cleanup sát giờ demo vì cleanup đổi trạng thái
đã kiểm chứng. Residual này chặn go-live và chặn tuyên bố dữ liệu
thật, không chặn demo nếu nói rõ là dữ liệu mẫu.

## Phương án dự phòng khi máy ảo khởi động lại hoặc bộ nhớ thấp

| Tình huống | Quyết định | Đường lui trung thực |
|---|---|---|
| Máy ảo khởi động lại (VM reboot) trước giờ demo | Chờ khôi phục xong rồi kiểm tra lại toàn bộ mục chặn, không suy ra đạt từ trạng thái trước reboot | Kiểm tra cổng lõi 1433, 6379, 41142, 7001, 5208, 5333, 3533; đăng nhập đúng một lần; kiểm lại 36 họ, phiên rảnh và sáu chặng. Chưa khôi phục đủ trước giờ demo thì GO chỉ bằng bộ ảnh dự phòng, thiếu cả ảnh thì NO-GO hoãn |
| Máy ảo khởi động lại giữa buổi demo | Dừng trình diễn trực tiếp ngay, nói rõ sự cố | Chuyển bộ ảnh dự phòng đúng slug đang nói dở và đi tiếp; không đăng nhập lại vội, không hứa khôi phục trong vài phút khi chưa có bằng chứng |
| Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB | NO-GO dựng lại; không hạ cổng, không ép dựng, không tạo bộ nhớ ảo | Nếu bản đã kiểm chứng còn chạy và đạt đủ mục chặn thì trình diễn trên bản đó; nếu bản hiện tại chưa kiểm chứng thì GO chỉ bằng bộ ảnh dự phòng hoặc NO-GO hoãn |
| Bộ nhớ thấp làm portal chậm hoặc lỗi lặp lại sau một lần tải lại | NO-GO trực tiếp cho phần bị ảnh hưởng | Nói rõ lỗi tại màn đó, mở ảnh dự phòng đúng slug; lỗi lan nhiều chặng thì chuyển toàn bộ sang bộ ảnh. Chỉ parent quyết định tắt dịch vụ ngoài phạm vi theo đúng tiến trình đã xác minh, không tắt bừa cổng lõi |
| Đĩa đầy hoặc bộ ảnh dự phòng không mở được | NO-GO trình diễn chay không đường lui | Bổ sung bộ ảnh bằng một lần đăng nhập của người kiểm tra web trước giờ demo khi còn đủ bộ nhớ và đĩa; không đủ thì hoãn |
| Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa | NO-GO trực tiếp, dừng ngay, không thử lại | Chuyển bộ ảnh dự phòng, nói rõ sự cố đăng nhập; điều tra và mở khóa theo quy trình của parent sau buổi, không tự cập nhật cơ sở dữ liệu để mở khóa |
| Phiên hết hạn giữa buổi | Không đăng nhập lại vội | Kết bằng ảnh `02-tong-quan`, nói rõ phiên đã hết hạn, hẹn trình diễn trực tiếp lại sau khi điều tra |
| Người xem yêu cầu mở nội trú, tổ hợp bảo hiểm y tế hoặc gửi thông báo thật | NO-GO cho yêu cầu đó, buổi demo vẫn tiếp tục trong sáu chặng | Trả lời theo residual Sett.API, nhà cung cấp và thời gian thực ở trên; ghi nhận câu hỏi theo lộ trình, không hứa tính năng chưa chứng minh |

Quyết định GO cuối cùng thuộc parent sau khi đối chiếu bằng chứng
trực tiếp sát giờ của người kiểm tra web trên cơ sở hiện hành.
Không tuyên bố sẵn sàng dựa trên ma trận 461/461 mục, số pilot
99+1+0, bản dựng thành công hay test targeted đơn thuần; và không
chuyển sang portal tiếp theo cho tới khi người dùng đồng ý.
