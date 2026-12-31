# Nghiên cứu vòng 69 — web-base-web: phân cấp danh mục đa cơ sở, kế thừa và ghi đè cục bộ có kiểm soát

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 69 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cấu hình vận hành và không thay đổi dữ liệu danh mục thật của bất kỳ cơ sở nào.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: cơ sở, từ điển, danh mục thuốc, danh mục thu phí, cấu hình toàn cục |
| Nền mã nguồn | `b069a0668` |
| Nhánh nghiên cứu | `dot-r69-baseweb-research` (worktree `~/workspace/wt-r69-research`) |
| Chủ đề vòng này | Phân cấp danh mục đa cơ sở: danh mục chuẩn dùng chung và chuẩn hệ thống ở cấp trung ương, cơ sở kế thừa theo tham chiếu, chỉ ghi đè cục bộ trên trường được phép kèm lý do, người duyệt và hạn rà soát; báo cáo sai lệch giữa các cơ sở |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–68. Đã đọc tiêu đề toàn bộ tài liệu nghiên cứu tiền nhiệm
trong thư mục `docs`: vòng 54 và 58 quản trị, danh mục, phân quyền nói chung; vòng 60 bố cục,
mật độ bảng, tìm kiếm, kiểm toán; vòng 61 nhập và xuất Excel an toàn; vòng 62 rà soát quyền
định kỳ và tách nhiệm vụ; vòng 63 sao lưu và khôi phục cấu hình; vòng 64 bảng ánh xạ mã địa
phương sang mã chuẩn dùng chung; vòng 65 phê duyệt hai người và thông báo thay đổi nhạy cảm;
vòng 67 hiệu năng danh mục lớn và tìm kiếm không dấu; vòng 68 quản lý khóa API và thông tin
xác thực tích hợp. Vòng 64 trả lời câu hỏi mã nội bộ tương đương mã chuẩn nào; vòng 69 trả lời
câu hỏi khác hẳn: khi nhiều cơ sở cùng dùng một danh mục, giá trị nào là chuẩn chung không ai
được sửa, giá trị nào cơ sở được khác đi, khác vì lý do gì, ai duyệt, bao lâu phải rà soát lại
và làm sao nhìn thấy toàn bộ sai lệch giữa các cơ sở trên một màn hình. Đó là khoảng trống của
vòng 69.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — tài liệu chính thức của nhà cung cấp, tổ chức tiêu chuẩn hoặc cơ quan nhà nước:
  Oracle Health, InterSystems TrakCare, NHS England, VNPT, Bảo hiểm xã hội Việt Nam và văn bản
  pháp luật Việt Nam. Dùng để khẳng định cấu trúc phân cấp, định nghĩa cơ sở và nghĩa vụ pháp lý.
- **Hạng B** — tài liệu của đơn vị triển khai, tư vấn đang vận hành Epic, MEDITECH hoặc hướng
  dẫn tích hợp của đối tác. Dùng cho cách vận hành thực tế khi chia sẻ danh mục giữa các cơ sở,
  không dùng để khẳng định cam kết của nhà cung cấp gốc.
- **Hạng C** — bài phân tích, so sánh của bên thứ ba, gồm TrakCare, Viettel, FPT qua nguồn thứ
  cấp khi trang chính thức không công bố chi tiết phân cấp danh mục. Chỉ dùng làm gợi ý kiểm
  chứng, không kết luận thay cho kiểm tra trên hệ thống của mình.

Giới hạn trung thực: Epic và MEDITECH không công bố đầy đủ màn hình quản trị danh mục dùng
chung giữa các cơ sở của khách hàng, nên tài liệu này không bịa ảnh chụp hay số liệu của họ;
phần Epic và MEDITECH dựa trên nguồn hạng B của đơn vị triển khai thật và ghi rõ hạng. Các
ngưỡng 180 ngày hạn ghi đè, 14 ngày rà soát, 80 phần trăm cơ sở ghi đè giống nhau ở mục 7 là
ngân sách nội bộ đề xuất cho OpenHIS, phải đo lại khi thực thi. Pháp luật Việt Nam không quy
định cơ chế kế thừa hay ghi đè danh mục; phần pháp lý ở mục 4 chỉ khóa các nghĩa vụ mà thiết
kế phải tôn trọng, ví dụ danh mục dùng chung phải chuẩn hóa và giá phải có văn bản căn cứ.

## 2. Hiện trạng cổng và khoảng trống thật

Đối chiếu mã nguồn tại nền `b069a0668` cho thấy cổng đã có cây cơ sở và các danh mục nền, nhưng
chưa có khái niệm kế thừa hay ghi đè theo cơ sở:

1. **Cây cơ sở đã có, nhưng chỉ là cây tổ chức.** Tuyến `/co-so` liệt kê cơ sở cấp cao nhất,
   `/co-so/chi-tiet` sửa từng cơ sở với trường cơ sở cha, phân loại cơ sở, mã cơ sở, mã quốc
   gia và mã phân vùng hành chính bảo hiểm y tế. Cây này trả lời cơ sở nào thuộc cơ sở nào,
   chưa trả lời danh mục của cơ sở con lấy giá trị từ đâu.
2. **Danh mục thuốc và danh mục thu phí là danh sách phẳng dùng chung một bản.** Tuyến
   `/danh-muc-thuoc` và `/danh-muc-thu-phi` quản trị một danh mục duy nhất cho toàn hệ thống.
   Khi cơ sở thứ hai có giá áp dụng khác, tên hiển thị khác hoặc không triển khai một kỹ thuật,
   lựa chọn hiện tại chỉ có sửa bản chung làm ảnh hưởng mọi cơ sở, hoặc nhân bản dòng danh mục
   thành mã mới làm vỡ tính duy nhất của mã chuẩn.
3. **Chưa phân loại trường khóa và trường được ghi đè.** Không có khai báo trường nào thuộc
   chuẩn dùng chung không được sửa ở cấp cơ sở, ví dụ mã chuẩn, tên chuẩn, phân loại kỹ thuật;
   trường nào cơ sở được khác, ví dụ giá theo văn bản áp giá của địa phương, trạng thái áp
   dụng, thứ tự hiển thị, khoa áp dụng. Thiếu phân loại này, mọi ghi đè đều là sửa trực tiếp
   không dấu vết.
4. **Chưa có báo cáo sai lệch giữa các cơ sở.** Quản trị trung ương không nhìn được cơ sở nào
   đang khác chuẩn ở dòng nào, khác từ khi nào, ai duyệt và khi nào hết hạn rà soát. Khi chuẩn
   trung ương thay đổi, không có hàng đợi buộc các cơ sở đang ghi đè phải xác nhận lại, nên sai
   lệch tích lũy âm thầm cho tới khi hồ sơ giám định bảo hiểm y tế bị từ chối.

Khoảng trống cốt lõi: chưa có lớp phân cấp danh mục đo được giữa chuẩn chung và nhu cầu thật
của từng cơ sở. Vòng 69 đề xuất bổ sung đúng lớp đó, không nhân bản danh mục theo cơ sở và
không sửa mã nguồn trong vòng này.

## 3. Đối chiếu sản phẩm thật tương tự

| Hệ thống | Bằng chứng công khai | Bài học rút ra cho web-base-web |
| --- | --- | --- |
| Epic (qua đơn vị triển khai, hạng B) | Mô hình Epic Connect cho cơ sở liên kết dùng chung một bản Epic của hệ thống chủ: nhiều tệp chủ dùng chung về lâm sàng và tài chính, trong đó danh mục giá dịch vụ là tệp dùng chung quan trọng nhất; cơ sở liên kết hoặc chấp nhận cùng bảng giá, hoặc phải chỉnh sửa nặng, và phải thỏa thuận mức dịch vụ bảo trì cho các lần thêm, sửa sau này. Chuẩn cấu hình dùng chung theo chuyên khoa được khuyến nghị xây trước khi mở rộng | Chia sẻ danh mục là quyết định quản trị trước khi là quyết định kỹ thuật: phải chốt trước trường nào dùng chung bắt buộc, trường nào cơ sở được khác, ai được sửa và cam kết thời gian xử lý yêu cầu sửa. Giá là trường nhạy cảm nhất, không để ghi đè tự do |
| Oracle Health (Millennium) | Tài liệu chính thức: cơ sở là cấp cao nhất của cây phân cấp vị trí người bệnh, phân cấp giảm dần cơ sở, tòa nhà, đơn vị điều dưỡng, phòng, giường; mỗi cơ sở đồng thời là một tổ chức. Miền đa khách thuê dùng hạ tầng chung ở cấp miền cha nhưng mỗi khách hàng có mã khách thuê riêng để tách dữ liệu và giao dịch | Phân cấp phải là cấu trúc dữ liệu tường minh, không suy ra từ tên gọi. Dùng chung hạ tầng và chuẩn, nhưng tách bạch phạm vi dữ liệu theo từng cơ sở bằng mã định danh riêng, đúng mô hình kế thừa có ranh giới |
| MEDITECH Expanse (qua đơn vị triển khai, hạng B) | Từ điển trong Expanse dùng chung giữa nội trú, ngoại trú và các phòng khám dùng cùng bản phần mềm; người hành nghề có thẻ riêng theo từng cơ sở để đặt thiết lập khác nhau giữa các cơ sở, ví dụ thuộc biên chế ở cơ sở này nhưng không ở cơ sở kia, và chỉ truy cập cơ sở được phép | Một bản ghi chuẩn, nhiều thiết lập theo cơ sở gắn kèm, thay vì nhân bản bản ghi. Ghi đè nằm ở lớp thiết lập theo cơ sở, bản ghi gốc giữ nguyên để báo cáo toàn hệ thống vẫn thống nhất |
| TrakCare (InterSystems) | Điều khoản sản phẩm chính thức định nghĩa cơ sở là bệnh viện cùng các cơ sở nội trú vệ tinh và phòng khám ngoại trú liên quan, cấp phép theo từng cơ sở; tổng hợp thứ cấp hạng C ghi nhận mô hình đa cơ sở cân bằng quy tắc tập trung với nhu cầu vận hành riêng của từng nơi, giảm khác biệt giữa các điểm | Định nghĩa rõ đơn vị cơ sở trước khi phân cấp danh mục, vì mọi ghi đè đều neo vào đơn vị đó. Chuẩn tập trung là mặc định, khác biệt cục bộ là ngoại lệ phải khai báo, không phải mặc định |
| NHS England (Organisation Data Service) | Mã tổ chức và mã địa điểm tổ chức do Dịch vụ dữ liệu tổ chức cấp và quản lý tập trung, cấu trúc mã chứa loại tổ chức, định danh tổ chức và định danh địa điểm hoặc phân khu; chỉ mã đã thông báo và được cấp mới được dùng | Mã định danh cơ sở và địa điểm phải do một đầu mối cấp, có cấu trúc phân cấp đọc được, cơ sở không tự chế mã. Đây là neo để mọi ghi đè, báo cáo sai lệch và liên thông quy về đúng một cơ sở |
| VNPT HIS, Viettel HIS, FPT eHospital (Việt Nam) | VNPT công bố giải pháp xây dựng theo quy định Bộ Y tế và Bảo hiểm xã hội, triển khai nhiều tuyến, nhiều chi nhánh, hướng tới mức cao nhất của Thông tư 54/2017/TT-BYT. Nguồn thứ cấp ghi Viettel HIS mạnh về triển khai đồng bộ đa điểm cho bệnh viện lớn và chuỗi, FPT eHospital chuẩn hóa nghiệp vụ theo tiêu chuẩn Bộ Y tế, liên thông bảo hiểm xã hội | Thị trường Việt Nam đã bán khả năng đa chi nhánh và chuẩn hóa theo Bộ Y tế như năng lực cốt lõi. OpenHIS muốn cạnh tranh phải chứng minh được bằng màn hình và báo cáo: chuẩn chung ở đâu, cơ sở nào đang khác, khác có căn cứ gì |

Điểm chung rút ra: không hệ thống lớn nào nhân bản toàn bộ danh mục cho từng cơ sở rồi để mỗi
nơi tự sửa. Tất cả đều giữ một chuẩn chung, cho phép khác biệt cục bộ có ranh giới, và coi việc
quản trị khác biệt đó là quy trình có chủ sở hữu, không phải thao tác sửa dòng tùy tiện.

## 4. Pháp lý và quy định Việt Nam liên quan

- **Thông tư 54/2017/TT-BYT** ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám
  bệnh, chữa bệnh; nhóm tiêu chí hệ thống thông tin bệnh viện có tiêu chí quản trị hệ thống và
  tiêu chí quản lý danh mục dùng chung ngay ở mức đầu tiên. Bảo hiểm xã hội Việt Nam hướng dẫn
  phần mềm quản lý bệnh viện phải chuẩn hóa toàn bộ danh mục dùng chung đang sử dụng theo danh
  mục dùng chung do Bộ Y tế và cơ quan có thẩm quyền ban hành. Hệ quả thiết kế: trường thuộc
  danh mục dùng chung là trường khóa ở cấp cơ sở, ghi đè không được làm lệch mã và tên chuẩn.
- **Thông tư 13/2025/TT-BYT** hướng dẫn triển khai hồ sơ bệnh án điện tử, hiệu lực từ ngày
  21 tháng 7 năm 2025, thay thế phần tiêu chí bệnh án điện tử của Thông tư 54. Hồ sơ bệnh án
  điện tử phải đầy đủ thông tin theo quy định chuyên môn và lưu trữ có dự phòng. Hệ quả: khi
  cơ sở ghi đè tên hiển thị hay trạng thái áp dụng, dữ liệu đã ghi vào hồ sơ bệnh án điện tử
  vẫn phải truy được về mã chuẩn và giá trị tại thời điểm khám chữa bệnh, không bị ghi đè ngược.
- **Luật Khám bệnh, chữa bệnh 2023** phân cơ sở thành ba cấp chuyên môn kỹ thuật và gắn hoạt
  động với giấy phép hoạt động, phạm vi hoạt động chuyên môn được phê duyệt. Hệ quả: một kỹ
  thuật chỉ được bật áp dụng tại cơ sở khi nằm trong phạm vi chuyên môn của chính cơ sở đó;
  ghi đè trạng thái áp dụng phải kiểm tra điều kiện này, không bật theo chuẩn trung ương một
  cách máy móc cho mọi cơ sở.
- **Giá dịch vụ khám bệnh, chữa bệnh** phải có văn bản làm căn cứ áp giá và mốc hiệu lực; cơ sở
  thuộc Bộ áp giá theo quyết định của Bộ Y tế, cơ sở địa phương theo nghị quyết của Hội đồng
  nhân dân cấp tỉnh. Hệ quả: giá là trường ghi đè theo cơ sở hợp lệ nhất, nhưng mỗi giá trị ghi
  đè bắt buộc kèm số hiệu văn bản và ngày hiệu lực, không nhập giá trần không căn cứ.
- **Danh mục thuốc bảo hiểm y tế** theo Thông tư 37/2024/TT-BYT được dùng thống nhất không phân
  biệt hạng bệnh viện, phù hợp phạm vi hoạt động chuyên môn và hướng dẫn chẩn đoán, điều trị.
  Hệ quả: phân cấp danh mục không được dùng để tạo lại rào cản hạng bệnh viện đã bỏ; khác biệt
  giữa cơ sở chỉ còn ở phạm vi chuyên môn thật và điều kiện thanh toán, phải ghi rõ lý do.

Kết luận pháp lý tự quyết định và ghi tại đây: thiết kế phân cấp danh mục được phép và cần
thiết, với điều kiện trường chuẩn dùng chung bị khóa, ghi đè giá có văn bản căn cứ, ghi đè
trạng thái áp dụng tôn trọng phạm vi chuyên môn của từng cơ sở, và mọi ghi đè truy vết được
tới người duyệt cùng thời điểm hiệu lực.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Ba tầng giá trị và quy tắc phân giải

1. **Tầng chuẩn dùng chung**: mã chuẩn, tên chuẩn, phân loại, đơn vị tính theo danh mục Bộ Y tế
   và bảo hiểm xã hội. Chỉ quản trị trung ương sửa, cơ sở chỉ đọc. Đây là trường khóa.
2. **Tầng chuẩn hệ thống**: giá trị mặc định của hệ thống bệnh viện cho các trường vận hành,
   ví dụ tên hiển thị ngắn, thứ tự, nhóm hiển thị. Cơ sở kế thừa mặc định.
3. **Tầng ghi đè cơ sở**: chỉ các trường trong danh sách cho phép, gồm giá kèm văn bản căn cứ,
   trạng thái áp dụng, tên hiển thị cục bộ, thứ tự hiển thị và khoa áp dụng. Mỗi ghi đè là một
   bản ghi riêng neo vào dòng danh mục và mã cơ sở, chứa giá trị, lý do, người đề xuất, người
   duyệt, ngày hiệu lực và hạn rà soát; không sửa trực tiếp lên dòng chuẩn.

Quy tắc phân giải hiển thị: giá trị hiệu dụng bằng ghi đè cơ sở nếu còn hiệu lực, ngược lại
bằng chuẩn hệ thống, ngược lại bằng chuẩn dùng chung. Màn hình luôn ghi rõ nguồn của từng giá
trị bằng chữ Kế thừa hoặc Ghi đè kèm tên cơ sở, không dựa riêng vào màu. Khi chuẩn trung ương
thay đổi, cơ sở đang kế thừa nhận giá trị mới ngay; cơ sở đang ghi đè trường đó vào hàng đợi
rà soát, giữ nguyên giá trị cũ cho tới khi xác nhận, không âm thầm ghi đè và không âm thầm
bỏ qua thay đổi chuẩn.

### 5.2. Bố cục màn hình mẫu 3

Giữ nguyên mẫu 3: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội
dung toàn màn hình, nền trắng trong, một màu xanh duy nhất, bảng và chữ là chính, không thẻ
nhiều màu, không chuyển sắc. Ba màn hình đề xuất:

- **Danh mục theo cơ sở**: chọn cơ sở ở đầu trang, bảng toàn màn hình mỗi dòng một mục danh
  mục, cột mã chuẩn, tên chuẩn, giá trị hiệu dụng, nguồn giá trị, trạng thái áp dụng, hạn rà
  soát ghi đè. Lọc nhanh ba trạng thái: tất cả, chỉ ghi đè, chỉ kế thừa. Dòng ghi đè có nhãn
  chữ và nút xem lý do, không chỉ đổi màu nền.
- **So sánh đa cơ sở**: chọn một dòng danh mục, bảng ma trận cơ sở theo hàng, trường theo cột,
  ô khác chuẩn ghi rõ giá trị và chênh lệch; xuất được báo cáo sai lệch. Màn hình này trả lời
  câu hỏi quản trị trung ương hỏi nhiều nhất: cùng một dịch vụ, các cơ sở đang khác nhau ở đâu.
- **Hàng đợi rà soát ghi đè**: ghi đè sắp hết hạn, ghi đè bị chuẩn mới chạm tới, ghi đè thiếu
  văn bản căn cứ giá; mỗi mục có hạn xử lý, người chịu trách nhiệm và nút xác nhận giữ, sửa
  hoặc gỡ ghi đè về kế thừa. Gỡ ghi đè là thao tác mềm, giữ lịch sử, không xóa dấu vết.

Mọi chữ hiển thị tiếng Việt có dấu đầy đủ; tên trường kỹ thuật chỉ xuất hiện trong tài liệu
kỹ thuật, không hiện trên giao diện người dùng. Bảng dùng được bằng bàn phím, nhãn trạng thái
đọc được bằng trình đọc màn hình, vùng chạm tối thiểu 44 điểm ảnh trên thiết bị di động, bảng
ma trận cuộn ngang có cột mã chuẩn cố định.

### 5.3. Phân quyền và kiểm soát

Quản trị trung ương sửa tầng chuẩn và duyệt ghi đè giá; quản trị cơ sở chỉ đề xuất và sửa ghi
đè của cơ sở mình, không thấy nút sửa của cơ sở khác; người xem báo cáo chỉ đọc. Ghi đè giá và
ghi đè trạng thái áp dụng kỹ thuật ngoài phạm vi chuyên môn bị chặn cứng ở máy chủ, không chỉ
ẩn nút. Mọi thao tác tạo, duyệt, gỡ ghi đè ghi nhật ký kiểm toán gồm người thực hiện, cơ sở,
giá trị trước, giá trị sau, lý do và thời điểm.

## 6. Mẫu áp dụng và loại bỏ

### 6.1. Áp dụng

- Một bản ghi chuẩn, thiết lập theo cơ sở gắn kèm như MEDITECH: không nhân bản dòng danh mục.
- Chuẩn cấu hình dùng chung xây trước, khác biệt cục bộ khai báo sau như Epic Connect: trường
  khóa và trường ghi đè chốt thành danh sách tường minh trước khi mở tính năng cho cơ sở.
- Mã cơ sở do một đầu mối cấp, có cấu trúc phân cấp như Organisation Data Service của NHS:
  mọi ghi đè và báo cáo neo vào mã cơ sở duy nhất, cơ sở không tự chế mã.
- Cây phân cấp tường minh như Oracle Health: cơ sở là cấp neo cao nhất, khoa và phòng thuộc
  cơ sở, ghi đè ở cấp cơ sở tự áp cho các khoa thuộc cơ sở đó trừ khi khoa khai báo riêng.
- Báo cáo sai lệch và hàng đợi rà soát là màn hình hạng nhất, không phải báo cáo phụ xuất tay.

### 6.2. Loại bỏ

- Nhân bản toàn bộ danh mục cho từng cơ sở rồi để mỗi nơi tự sửa: sai lệch không đo được, mã
  chuẩn mất tính duy nhất, đúng lỗi các hệ thống lớn đều tránh.
- Ghi đè tự do mọi trường kể cả mã và tên chuẩn: phá chuẩn hóa danh mục dùng chung theo Thông
  tư 54/2017/TT-BYT và làm hồ sơ giám định bảo hiểm y tế bị từ chối.
- Ghi đè giá không văn bản căn cứ: giá phải neo số hiệu văn bản và ngày hiệu lực, không nhập
  theo bảng giá của cơ sở khác.
- Đồng bộ hai chiều tự động giữa các cơ sở: thay đổi ở một cơ sở không bao giờ tự lan sang cơ
  sở khác; muốn thành chuẩn chung phải qua duyệt trung ương.
- Đánh dấu ghi đè chỉ bằng màu: vi phạm nguyên tắc không dựa riêng vào màu, phải có nhãn chữ.

## 7. Đề xuất P0–P2 đo được

### P0 — nền phân cấp an toàn, làm trước mọi mở rộng đa cơ sở

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P0-1 | Khai báo danh sách trường khóa và trường được ghi đè cho danh mục thuốc, danh mục thu phí, từ điển; máy chủ chặn ghi đè trường khóa | Kiểm tra tự động phủ 100 phần trăm trường của ba danh mục; thử ghi đè từng trường khóa đều bị từ chối, 0 trường hợp lọt |
| P0-2 | Bản ghi ghi đè neo dòng danh mục và mã cơ sở, bắt buộc lý do, người duyệt, ngày hiệu lực, hạn rà soát; giá bắt buộc số hiệu văn bản căn cứ | Tạo ghi đè thiếu từng trường bắt buộc đều bị chặn; 100 phần trăm ghi đè đang hiệu lực có đủ lý do và người duyệt |
| P0-3 | Màn hình danh mục theo cơ sở hiển thị giá trị hiệu dụng kèm nhãn nguồn Kế thừa hoặc Ghi đè, lọc được chỉ ghi đè | Kiểm tra trực tiếp trên web thật ở máy tính và di động: chọn cơ sở, lọc chỉ ghi đè, số dòng khớp báo cáo sai lệch; nhãn đọc được không cần màu |
| P0-4 | Báo cáo sai lệch toàn hệ thống: mọi ghi đè đang hiệu lực theo cơ sở, trường, tuổi ghi đè | Báo cáo xuất trong 60 giây với dữ liệu mẫu 10 cơ sở; tổng số ghi đè khớp truy vấn gốc, chênh lệch 0 dòng |

### P1 — vận hành ghi đè không tích lũy sai lệch

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P1-1 | Hạn rà soát ghi đè tối đa 180 ngày, nhắc trước 30 ngày, quá hạn tự vào hàng đợi và gắn cờ trên báo cáo | Ghi đè mẫu đặt hạn quá khứ xuất hiện trong hàng đợi trong cùng ngày; 0 ghi đè quá hạn không có cờ |
| P1-2 | Chuẩn trung ương thay đổi chạm trường đang ghi đè thì cơ sở vào hàng đợi rà soát, hạn xác nhận 14 ngày, giữ giá trị cũ tới khi xác nhận | Đổi chuẩn mẫu: cơ sở kế thừa nhận giá trị mới ngay, cơ sở ghi đè giữ giá trị cũ và có mục hàng đợi; xác nhận xong mới đổi |
| P1-3 | Màn hình so sánh đa cơ sở dạng ma trận cho một dòng danh mục, cột mã chuẩn cố định khi cuộn ngang | Chọn dòng có ghi đè ở ít nhất 3 cơ sở mẫu: ma trận hiện đúng giá trị từng cơ sở, không tràn ngang trang ở di động |
| P1-4 | Chặn bật trạng thái áp dụng kỹ thuật ngoài phạm vi chuyên môn của cơ sở | Thử bật kỹ thuật ngoài phạm vi mẫu bị từ chối kèm thông báo tiếng Việt có dấu; kỹ thuật trong phạm vi bật bình thường |

### P2 — chuẩn hóa dần và giảm ghi đè không cần thiết

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P2-1 | Gợi ý nâng ghi đè thành chuẩn hệ thống khi từ 80 phần trăm cơ sở ghi đè cùng một giá trị | Dữ liệu mẫu đạt ngưỡng sinh gợi ý kèm danh sách cơ sở; dưới ngưỡng không sinh gợi ý |
| P2-2 | Bảng điều khiển tỷ lệ ghi đè theo cơ sở và theo danh mục, xu hướng theo tháng | Số liệu khớp báo cáo sai lệch cùng thời điểm; cơ sở ghi đè nhiều nhất hiện đúng thứ hạng |
| P2-3 | Rà soát định kỳ hằng quý: ghi đè không còn lý do được gỡ về kế thừa, giữ lịch sử | Báo cáo quý liệt kê ghi đè đã gỡ và còn lại; 100 phần trăm lần gỡ có người thực hiện và lý do trong nhật ký |

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- Vòng 69 không sửa mã nguồn, không tạo bản ghi ghi đè thật, không đổi giá hay trạng thái áp
  dụng của bất kỳ cơ sở nào; mọi ngưỡng số là đề xuất chờ vòng thực thi đo lại.
- Nếu bệnh viện chỉ có một cơ sở trong thời gian dài, lớp phân cấp vẫn có giá trị như hàng rào
  trường khóa, nhưng P1 và P2 chỉ nên mở khi có cơ sở thứ hai thật để tránh phức tạp thừa.
- Ghi đè tên hiển thị cục bộ không được dùng để che tên chuẩn trong hồ sơ bệnh án điện tử và
  hồ sơ giám định bảo hiểm y tế; hai nơi đó luôn dùng tên chuẩn của danh mục dùng chung.
- Không suy diễn năng lực nội bộ của Epic, MEDITECH, TrakCare ngoài bằng chứng công khai đã
  phân hạng; khi thực thi phải kiểm chứng lại trên hệ thống của mình bằng dữ liệu mẫu có đánh
  dấu rõ ràng, dữ liệu thật chỉ nhập khi vận hành thật.

## 9. Phê duyệt cấu trúc của senior

Senior tự duyệt cấu trúc vòng 69 và ghi rõ tại đây theo quy trình đã chốt, không chờ hỏi lại:
chủ đề phân cấp danh mục đa cơ sở, kế thừa và ghi đè cục bộ có kiểm soát được phê duyệt làm
hướng thiết kế cho web-base-web; ba tầng giá trị chuẩn dùng chung, chuẩn hệ thống, ghi đè cơ
sở là cấu trúc chính thức đề xuất; danh sách trường khóa và trường ghi đè ở mục 5.1 là bản
chốt để vòng thực thi bám theo, thay đổi phải ghi quyết định mới. Mẫu 3 giữ nguyên không đổi:
một xanh `#003087`, menu ngang, không thanh bên, toàn màn hình, trắng trong và nghiêm túc.
Thứ tự thực thi P0 trước P1 trước P2; không mở ghi đè cho cơ sở thật trước khi P0-1 và P0-2
đạt đo lường, vì ghi đè không hàng rào trường khóa sẽ phá chuẩn danh mục dùng chung. Phê duyệt
này là phê duyệt cấu trúc và hướng đi, không phải tuyên bố tính năng đã xong; tính năng chỉ
được coi là xong khi vòng thực thi kiểm tra trực tiếp trên web thật và báo cáo sai lệch khớp
dữ liệu gốc.

## 10. Nguồn tham khảo

### Hạng A — chính thức

- Oracle Health, phân cấp vị trí và cơ sở trong Millennium: https://docs.oracle.com/en/industries/health/millennium-platform-apis/mfrap/api-location.html
- Oracle Health, miền đa khách thuê và tách dữ liệu theo khách hàng: https://docs.oracle.com/en/industries/health/millennium-platform-apis/multi-tenant-domains/
- InterSystems TrakCare, điều khoản sản phẩm và định nghĩa cơ sở: https://www.intersystems.com/Product-Terms-TrakCare-Facility-User
- NHS England, mã tổ chức do Organisation Data Service quản lý: https://archive.datadictionary.nhs.uk/DD%20Release%20March%202015/data_dictionary/attributes/o/org/organisation_code_de.asp@shownav=1.html
- VNPT, VNPT HIS theo quy định Bộ Y tế và Bảo hiểm xã hội, nhiều tuyến: https://vnpt.vn/tu-van/vnpt-his-%E2%80%9Cbenh-vien-thong-minh%E2%80%9D-thoi-4-0.html
- Bảo hiểm xã hội Việt Nam, chuẩn hóa danh mục dùng chung trong phần mềm bệnh viện: https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=10177

### Hạng B — đơn vị triển khai và văn bản qua nguồn đăng lại

- CereCore, cấp Epic hoặc MEDITECH cho phòng khám liên kết, tệp chủ dùng chung và danh mục giá: https://cerecore.net/resources/provisioning-epic-or-meditech-ambulatory-ehr-to-affiliated-clinics
- CereCore, xây quyền người hành nghề trong MEDITECH Expanse theo từng cơ sở: https://cerecore.net/resources/5-key-steps-to-building-provider-access-in-meditech-expanse
- Thông tư 54/2017/TT-BYT, Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh, chữa bệnh: https://vnras.com/thong-tu-54-2017-tt-byt-ban-hanh-bo-tieu-chi-ung-dung-cong-nghe-thong-tin/
- VNPT, tiêu chí bệnh viện thông minh và Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử: https://vnpt.vn/doanh-nghiep/tu-van/tieu-chi-benh-vien-thong-minh.html

### Hạng C — phân tích và so sánh thứ cấp

- So sánh phần mềm quản lý bệnh viện tại Việt Nam gồm Viettel HIS, FPT eHospital, VNPT HIS: https://medicrm.vn/tin-tuc/phan-mem-quan-ly-benh-vien-his/
- Viettel Digital Hospital, triển khai đồng bộ đa điểm: https://dientuungdung.vn/viettel-digital-hospital-chuyen-doi-so-toan-dien-cho-nganh-y-te-8594.html
- Tổng hợp thứ cấp về TrakCare đa cơ sở và quản trị tập trung: https://gitnux.org/best/health-informatics-software/
- Mã hóa dịch vụ kỹ thuật bảo hiểm y tế, giá kèm văn bản căn cứ và mốc hiệu lực: https://myhospital.vn/tin-tuc/ma-hoa-dich-vu-ky-thuat-bhyt/
