# Nghiên cứu vòng 68 — web-base-web: quản lý khóa API và thông tin xác thực tích hợp

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 68 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cấu hình vận hành, không tạo, không xoay, không thu hồi bất kỳ khóa thật nào và
> không ghi giá trị bí mật vào tài liệu, nhật ký hay kiểm thử.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: người dùng, cơ sở, ứng dụng, từ điển, cấu hình toàn cục, danh mục thuốc, danh mục thu phí, chẩn đoán |
| Nền mã nguồn | `53bac94a5` |
| Nhánh nghiên cứu | `dot-r68-baseweb-research` (worktree `~/workspace/wt-r68-research`) |
| Chủ đề vòng này | Vòng đời thông tin xác thực tích hợp: đăng ký ứng dụng, phạm vi quyền, chủ sở hữu, môi trường, hạn dùng, xoay khóa hai khóa song song, thu hồi khẩn cấp, lần dùng cuối và cảnh báo hết hạn |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–67. Các vòng trước đã làm: điều hướng nhanh bằng tổ hợp
phím Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, vòng đời tài khoản và danh mục, nhập và xuất
Excel, rà soát quyền và tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn, phê duyệt hai người
(maker-checker), hiệu năng và tìm không dấu, bản ghi trùng. Vòng 65 có thông báo thay đổi nhạy
cảm và vòng 62 có rà soát quyền người dùng, nhưng chưa vòng nào khóa câu hỏi riêng của danh
tính máy: một ứng dụng tích hợp được cấp khóa gì, phạm vi nào, ai chịu trách nhiệm, hết hạn khi
nào, xoay thế nào không đứt liên thông, thu hồi trong bao lâu và bằng chứng nào chứng minh khóa
cũ đã chết. Đó là khoảng trống của vòng 68.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — tài liệu chính thức của nhà cung cấp, tổ chức tiêu chuẩn hoặc cơ quan nhà nước:
  Epic, Oracle Health, MEDITECH, InterSystems TrakCare, NHS England, HL7 SMART, OWASP và văn
  bản pháp luật Việt Nam. Dùng để khẳng định năng lực, hợp đồng xác thực và nghĩa vụ pháp lý.
- **Hạng B** — tài liệu của đơn vị triển khai, bệnh viện, cơ quan địa phương đang vận hành hoặc
  hướng dẫn tích hợp của đối tác. Dùng cho cách vận hành thực tế, không dùng để khẳng định cam
  kết của nhà cung cấp gốc.
- **Hạng C** — bài phân tích, so sánh của bên thứ ba, gồm VNPT, Viettel, FPT qua nguồn thứ cấp
  khi trang chính thức không công bố chi tiết quản trị khóa. Chỉ dùng làm gợi ý kiểm chứng,
  không kết luận thay cho kiểm tra trên hệ thống của mình.

Giới hạn trung thực: không nhà cung cấp nào trong số trên công bố đầy đủ màn hình quản trị khóa
nội bộ của bệnh viện khách hàng, nên tài liệu này không bịa ảnh chụp hay số liệu của họ. Các
ngưỡng 90 ngày, 7 ngày chồng lấp, 60 giây thu hồi ở mục 7 là ngân sách nội bộ đề xuất cho
OpenHIS, phải đo lại khi thực thi. Pháp luật Việt Nam cũng không quy định chu kỳ xoay khóa API
cụ thể; phần pháp lý ở mục 4 chỉ khóa các nghĩa vụ mà thiết kế phải tôn trọng.

## 2. Hiện trạng cổng và khoảng trống thật

Đối chiếu mã nguồn tại nền `53bac94a5` cho thấy cổng đã quản trị ứng dụng ở mức danh mục, nhưng
chưa quản trị vòng đời khóa:

1. **Trang ứng dụng hệ thống chỉ liệt kê và sửa thông tin mô tả.** Tuyến `/ung-dung` liệt kê ứng
   dụng đang hoạt động với mã ứng dụng, tên, loại cấp quyền, tên miền và máy chủ; phần quản trị
   bên dưới sửa các trường tên ứng dụng, địa chỉ máy chủ và trạng thái qua thao tác gốc. Không
   có trường chủ sở hữu chịu trách nhiệm, môi trường thử nghiệm hay vận hành thật, phạm vi
   quyền theo tài nguyên, ngày hết hạn, lần dùng cuối, ngày xoay gần nhất hay trạng thái khóa.
2. **Ủy quyền cơ sở là toàn bộ hoặc không có gì ở thao tác hàng loạt.** Trang `/ung-dung/co-so`
   và `/co-so/ung-dung` có cấp quyền mọi cơ sở và thu quyền mọi cơ sở, bên cạnh tích từng cơ sở.
   Đây là ủy quyền theo cơ sở, chưa phải phạm vi quyền mịn theo dữ liệu và thao tác, ví dụ chỉ
   đọc danh mục thuốc của một cơ sở hoặc chỉ gửi hồ sơ giám định bảo hiểm y tế.
3. **Bí mật dịch vụ nằm ở cấu hình máy chủ, ngoài tầm nhìn của quản trị viên.** Tài liệu
   `docs/identity-sig-registry.md` ghi chữ ký danh tính `identitySig` và `bffSig` dùng bí mật
   qua biến môi trường phía máy chủ, token dịch vụ chỉ giữ trong bộ nhớ máy chủ và không trả về
   trình duyệt — đúng nguyên tắc. Nhưng quản trị viên trên cổng không thấy được khóa nào đang
   sống, khóa nào sắp hết hạn, khóa nào không còn được dùng, và không có nút thu hồi khẩn cấp
   kèm bằng chứng khóa cũ bị từ chối.
4. **Chưa có sổ đăng ký tích hợp thống nhất.** Mỗi liên thông mới — bảo hiểm xã hội, cổng dữ
   liệu y tế, dược quốc gia, hóa đơn điện tử, thanh toán, xét nghiệm, chẩn đoán hình ảnh — có
   nguy cơ tự sinh một khóa, một tài khoản dịch vụ, một cách lưu bí mật riêng. Khi nhân sự nghỉ
   việc hoặc nhà cung cấp đổi đầu mối, bệnh viện không trả lời được câu hỏi đơn giản: khóa này
   của ai, dùng để làm gì, tắt đi thì hệ thống nào ngừng chạy.

Khoảng trống cốt lõi: chưa có sổ đăng ký ứng dụng tích hợp kèm vòng đời khóa đo được. Vòng 68
đề xuất bổ sung đúng lớp quản trị đó, không thay đổi cơ chế xác thực đang chạy trong vòng này.

## 3. Đối chiếu sản phẩm thật tương tự

| Hệ thống | Bằng chứng công khai | Bài học rút ra cho web-base-web |
| --- | --- | --- |
| Epic | Tài liệu chính thức: mã ứng dụng (client ID) định danh duy nhất ứng dụng, gắn với hồ sơ ứng dụng; lời gọi ngoài phạm vi API đã đăng ký, thiếu mã hoặc mã không hợp lệ sẽ thất bại; OAuth 2.0 là cách xác thực được khuyến nghị; giao diện FHIR hỗ trợ SMART on FHIR gồm dịch vụ nền (backend services) | Đăng ký trước, cấp phạm vi trước, rồi mới cho gọi; mã ứng dụng không phải bí mật nhưng là neo để kiểm toán, giới hạn phạm vi và thu hồi. Mọi lời gọi không gắn được với một ứng dụng đã đăng ký đều phải bị từ chối |
| Oracle Health (Millennium) | Tài liệu chính thức: ứng dụng phải đăng ký trước khi dùng tài nguyên được bảo vệ, được cấp mã ứng dụng; ứng dụng hệ thống dạng bảo mật được cấp bí mật khách hàng quản lý qua tài khoản hệ thống tự sinh; hỗ trợ SMART Application Launch và SMART Backend Services | Phân biệt rõ ứng dụng có người dùng và ứng dụng hệ thống không người; bí mật thuộc về tài khoản hệ thống có chủ, không thuộc về một cá nhân dùng chung. Đăng ký là cổng kiểm soát, không phải thủ tục giấy tờ |
| MEDITECH Expanse | Trang chính thức Greenfield Workspace: môi trường thử nghiệm tách khỏi dữ liệu bệnh viện thật, đăng ký mới được cấp thông tin xác thực OAuth 2.0, mã ứng dụng và bí mật chỉ dùng cho thử nghiệm, không nối tới môi trường khách hàng; nguồn thứ cấp mô tả việc cấp mã qua kênh an toàn và mỗi bệnh viện phê duyệt riêng khi lên vận hành thật | Môi trường thử nghiệm và vận hành thật phải có khóa riêng, không dùng chung; lên vận hành thật là một lần phê duyệt riêng của bệnh viện, không tự động từ bản thử nghiệm |
| InterSystems TrakCare | Trang chính thức: TrakCare hỗ trợ HL7 FHIR và SMART on FHIR, dữ liệu truy cập qua API; tài liệu FHIR Server Security mô tả máy chủ tài nguyên OAuth 2.0 từ chối yêu cầu thiếu token hợp lệ, cấu hình ứng dụng OAuth và quản lý thông tin xác thực theo không gian tên, gồm khóa API cho dịch vụ Bulk FHIR | Khóa phải gắn với một phạm vi vận hành cụ thể và kiểm chứng ở mọi tầng, không chỉ ở cổng vào; thông tin xác thực là đối tượng quản trị có tên, có nơi lưu, sửa được và thu hồi được |
| NHS England | Tài liệu nhà phát triển chính thức: đăng ký ứng dụng trên nền tảng API, chọn API được phép dùng, nhận khóa API và bí mật, khai báo địa chỉ gọi lại; môi trường hộp cát, tích hợp và vận hành thật tách riêng; mẫu xác thực nhân viên y tế qua CIS2 tách khỏi ủy quyền gọi API | Ba thói quen đáng học: chọn API theo danh sách cho phép thay vì cấp toàn quyền, tách môi trường ngay từ lúc đăng ký, và tách xác thực người dùng khỏi ủy quyền của ứng dụng |
| HL7 SMART Backend Services | Chuẩn cho hệ thống gọi hệ thống không có người dùng: ứng dụng đăng ký khóa công khai dạng bộ khóa JWK, ký JWT xác thực hết hạn trong vòng 5 phút bằng thuật toán RS384 hoặc ES384, đổi lấy token truy cập ngắn hạn với phạm vi `system/` hẹp | Đích dài hạn là khóa bất đối xứng: bí mật không bao giờ rời máy chủ của ứng dụng tích hợp, máy chủ OpenHIS chỉ giữ khóa công khai. Token ngắn hạn làm cho việc thu hồi có hiệu lực nhanh trong thực tế |
| OWASP | Hướng dẫn quản lý bí mật: bí mật chỉ tồn tại trong thời gian cần thiết, có cách xoay tự động, chỉ người cần mới thấy, thu hồi được kèm ghi nhật ký lần dùng khóa đã thu hồi, không bao giờ ghi bí mật vào nhật ký; xoay hai khóa song song gồm cấp khóa mới, chuyển người dùng trong thời gian chồng lấp có giới hạn, rồi thu hồi khóa cũ | Đây là hợp đồng vòng đời tối thiểu: hạn dùng, xoay không đứt dịch vụ, thu hồi ngay khi nghi lộ, và bằng chứng trong nhật ký mà không lộ giá trị bí mật |
| VNPT, Viettel, FPT | VNPT HIS công bố liên thông chia sẻ cơ sở dữ liệu và bệnh án điện tử theo chuẩn HL7; FPT.eHospital 2.0+ công bố kết nối bảo hiểm y tế, cơ sở dữ liệu dược quốc gia, thanh toán điện tử và nền tảng xác thực C06; Viettel HIS được mô tả là kiến trúc web, vi dịch vụ, đám mây lai, tuân thủ HL7 FHIR và có trục tích hợp liên thông | Đối thủ trong nước cạnh tranh bằng độ phủ liên thông: bảo hiểm xã hội, dược quốc gia, thanh toán, định danh. Mỗi liên thông là một khóa và một đầu mối chịu trách nhiệm; sổ đăng ký khóa rõ ràng là điều kiện để bán và vận hành các liên thông đó an toàn, đồng thời không được suy diễn tính năng quản trị khóa của họ từ bài giới thiệu |

Điểm chung của các hệ thống trưởng thành: không có khóa ẩn danh, không có khóa toàn quyền,
không có khóa dùng chung giữa thử nghiệm và vận hành thật, và không có khóa không người chịu
trách nhiệm. Khóa luôn đi kèm bốn thứ: ứng dụng đã đăng ký, phạm vi quyền hẹp, môi trường rõ
ràng và đường thu hồi đã được thử.

## 4. Pháp lý và quy định Việt Nam liên quan

- **Thông tư 13/2025/TT-BYT** về hồ sơ bệnh án điện tử yêu cầu cơ sở khám bệnh, chữa bệnh ban
  hành quy chế lập, cập nhật, quản lý, lưu trữ, sử dụng và an toàn thông tin đối với hồ sơ bệnh
  án điện tử, có hạ tầng tối thiểu gồm thiết bị và giải pháp bảo mật, và sẵn sàng phục hồi, truy
  xuất hồ sơ khi cần cho điều trị, kiểm tra, thanh tra, nghiên cứu và quản lý y tế. Một khóa
  tích hợp bị lộ hoặc không thu hồi được là vi phạm trực tiếp quy chế an toàn thông tin đó; sổ
  đăng ký khóa là bằng chứng quản trị mà đoàn kiểm tra có thể yêu cầu xem.
- **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân xác định tình trạng sức khỏe và đời tư
  ghi trong hồ sơ bệnh án là dữ liệu cá nhân nhạy cảm, yêu cầu biện pháp bảo vệ ngay từ khi bắt
  đầu và trong suốt quá trình xử lý, gồm biện pháp quản lý và biện pháp kỹ thuật, chỉ định bộ
  phận và nhân sự phụ trách bảo vệ dữ liệu cá nhân nhạy cảm. Ứng dụng tích hợp chạm dữ liệu
  người bệnh phải có chủ sở hữu, mục đích xử lý và phạm vi tối thiểu ghi rõ trước khi cấp khóa.
- **Luật An toàn thông tin mạng 2015 và Nghị định 85/2016/NĐ-CP** về bảo đảm an toàn hệ thống
  thông tin theo cấp độ: hệ thống phục vụ người dân, doanh nghiệp xử lý thông tin riêng, thông
  tin cá nhân của từ 10.000 người dùng trở lên thuộc cấp độ 3. Bệnh viện triển khai đặt lịch
  khám trực tuyến và liên thông dữ liệu sức khỏe quy mô lớn phải xác định cấp độ và đáp ứng yêu
  cầu quản lý, kỹ thuật tương ứng; quản trị khóa, phân quyền tối thiểu và nhật ký là một phần
  của yêu cầu đó, không phải tính năng trang trí.
- **Luật Khám bệnh, chữa bệnh 2023** và các quy định liên thông bảo hiểm y tế, dược quốc gia:
  dữ liệu gửi đi phải đúng, đủ và truy vết được tới cơ sở gửi. Khóa tích hợp là danh tính của
  bên gửi trong các giao dịch đó; khóa dùng chung giữa nhiều hệ thống làm mất khả năng truy
  vết và quy trách nhiệm khi dữ liệu sai.

Kết luận pháp lý tự quyết, ghi lại để không hỏi lại: không văn bản nào bắt buộc chu kỳ xoay
khóa 90 ngày hay thuật toán cụ thể, vì vậy đội ngũ được tự chọn ngưỡng nội bộ, miễn là mỗi khóa
có chủ sở hữu, mục đích, phạm vi tối thiểu, hạn dùng, đường thu hồi, nhật ký không chứa bí mật
và dữ liệu người bệnh chỉ được chạm trong phạm vi đã đăng ký. Các ngưỡng ở mục 7 là quyết định
nội bộ có thể siết chặt hơn theo cấp độ an toàn thông tin của từng bệnh viện, không nới lỏng
dưới mức tối thiểu đã phê duyệt.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Sổ đăng ký ứng dụng tích hợp là trang quản trị, không phải bảng cấu hình

Thêm mục quản trị tích hợp trong menu ngang hiện có, nội dung toàn màn hình, bảng trắng, một
màu xanh `#003087` cho thanh trên, tiêu đề và nút chính; trạng thái không dựa riêng vào màu mà
luôn có chữ: Đang hoạt động, Sắp hết hạn, Đã hết hạn, Đã thu hồi, Chưa từng dùng. Mỗi dòng là
một khóa của một ứng dụng trong một môi trường, gồm: tên ứng dụng, mã ứng dụng, môi trường
(Thử nghiệm hoặc Vận hành thật), chủ sở hữu chịu trách nhiệm, đầu mối kỹ thuật, mục đích tích
hợp, phạm vi quyền, cơ sở được phép, ngày cấp, ngày hết hạn, lần dùng cuối, ngày xoay gần nhất
và trạng thái. Giá trị bí mật không bao giờ xuất hiện trong bảng, trong tìm kiếm, trong xuất
Excel hay trong nhật ký; chỉ hiện bốn ký tự cuối của mã khóa công khai để đối chiếu khi trao đổi.

### 5.2. Cấp khóa: hiện một lần, lưu dạng băm, phạm vi hẹp mặc định

- Khóa mới chỉ hiện đúng một lần ngay sau khi cấp, kèm cảnh báo tiếng Việt có dấu và nút sao
  chép; đóng hộp thoại là không xem lại được, muốn dùng tiếp phải xoay khóa mới.
- Phía máy chủ chỉ lưu bản băm của bí mật đối xứng, không lưu bản rõ; khóa bất đối xứng chỉ lưu
  khóa công khai và mã định danh khóa `kid`.
- Phạm vi quyền chọn theo danh sách cho phép gồm tài nguyên, thao tác đọc hay ghi và cơ sở;
  mặc định không chọn gì, không có lựa chọn toàn quyền. Phạm vi ghi dữ liệu người bệnh và phạm
  vi gửi hồ sơ giám định phải qua phê duyệt hai người đã thiết kế ở vòng 65.
- Bắt buộc khai chủ sở hữu, đầu mối kỹ thuật, mục đích, môi trường và ngày hết hạn trước khi
  cấp; thiếu một trường là không cấp được, thông báo lỗi chỉ rõ trường thiếu.
- Khóa thử nghiệm không gọi được dữ liệu vận hành thật và ngược lại, kiểm chứng ở máy chủ chứ
  không chỉ ẩn trên giao diện.

### 5.3. Xoay khóa hai khóa song song, thu hồi khẩn cấp có bằng chứng

Xoay khóa theo mẫu OWASP: cấp khóa mới song song với khóa cũ, thời gian chồng lấp có giới hạn
ghi rõ trên màn hình, theo dõi lần dùng cuối của khóa cũ, khi khóa cũ không còn lượt gọi thành
công trong cửa sổ quan sát thì thu hồi khóa cũ và ghi nhật ký. Thu hồi khẩn cấp khi nghi lộ là
một thao tác riêng, yêu cầu nhập lý do, có hiệu lực ngay với token mới và token đang sống hết
hạn trong thời gian ngắn đã định; sau thu hồi, hệ thống tự chạy một lời gọi kiểm chứng bằng
khóa cũ trong môi trường kiểm thử và ghi kết quả bị từ chối vào nhật ký kiểm toán. Mọi lần dùng
khóa đã thu hồi đều bị ghi nhật ký và cảnh báo cho chủ sở hữu, nhưng không ghi giá trị bí mật.

### 5.4. Cảnh báo và rà soát định kỳ gắn với chủ sở hữu

Cảnh báo hết hạn gửi cho chủ sở hữu và đầu mối kỹ thuật trước hạn theo các mốc cố định; khóa
không dùng trong thời gian dài bị đánh dấu Chưa từng dùng hoặc Không còn dùng để rà soát, không
tự xóa. Báo cáo rà soát hằng quý liệt kê khóa quá hạn xoay, khóa không chủ sở hữu, khóa phạm vi
ghi, khóa thử nghiệm còn sống và khóa không dùng, xuất được để ký xác nhận. Việc này dùng lại
khung rà soát quyền của vòng 62 nhưng áp cho danh tính máy, không trùng với rà soát tài khoản
người dùng.

### 5.5. Lộ trình xác thực: khóa đối xứng có hạn trước, khóa bất đối xứng sau

Giai đoạn đầu chuẩn hóa khóa đối xứng có hạn dùng, lưu dạng băm và xoay hai khóa song song cho
các liên thông hiện hữu, vì thay đổi ít nhất và đo được ngay. Đích dài hạn cho tích hợp hệ
thống với hệ thống là SMART Backend Services: ứng dụng tự giữ khóa riêng, OpenHIS đăng ký khóa
công khai qua địa chỉ bộ khóa JWK, JWT xác thực hết hạn trong vòng 5 phút, token truy cập ngắn
hạn và phạm vi `system/` hẹp. Không ép mọi liên thông cũ chuyển đổi cùng lúc; mỗi ứng dụng ghi
rõ loại xác thực trong sổ đăng ký để quản trị viên thấy rủi ro còn lại.

## 6. Mẫu áp dụng và loại bỏ

### 6.1. Áp dụng

- Đăng ký trước khi cấp khóa, chọn phạm vi theo danh sách cho phép như NHS England và Epic.
- Tài khoản hệ thống có chủ sở hữu cho ứng dụng không người như Oracle Health.
- Tách khóa thử nghiệm và vận hành thật, phê duyệt riêng khi lên vận hành thật như MEDITECH.
- Kiểm chứng token ở mọi tầng và thông tin xác thực là đối tượng quản trị như InterSystems.
- Xoay hai khóa song song, thu hồi kèm nhật ký, không ghi bí mật vào nhật ký như OWASP.
- Khóa bất đối xứng, JWT 5 phút, token ngắn hạn, phạm vi hẹp như HL7 SMART Backend Services.
- Giao diện mẫu 3: trắng trong, một xanh `#003087`, menu ngang, không thanh bên, toàn màn
  hình, tiếng Việt có dấu đầy đủ, trạng thái có chữ không dựa riêng vào màu.

### 6.2. Loại bỏ

- Khóa toàn quyền, khóa không hạn dùng, khóa dùng chung nhiều hệ thống hoặc nhiều môi trường.
- Hiện lại bí mật sau khi cấp, gửi bí mật qua thư điện tử thường, ghi bí mật vào tài liệu,
  bảng tính, nhật ký hay mã nguồn.
- Tự động xóa khóa không dùng mà không qua rà soát của chủ sở hữu.
- Ép chuyển đổi toàn bộ liên thông sang khóa bất đối xứng trong một đợt, gây đứt liên thông
  bảo hiểm y tế và dược quốc gia đang vận hành.
- Thêm màu cảnh báo sặc sỡ, thẻ nhiều màu hay thanh bên mới; mẫu 3 giữ nguyên, cảnh báo bằng
  chữ và vị trí trong bảng.

## 7. Đề xuất P0–P2 đo được

### P0 — sổ đăng ký và khóa an toàn tối thiểu

- 100 phần trăm ứng dụng tích hợp đang hoạt động có một dòng trong sổ đăng ký với đủ chủ sở
  hữu, đầu mối kỹ thuật, mục đích, môi trường, phạm vi quyền, cơ sở được phép và ngày hết hạn;
  báo cáo kiểm kê cho kết quả 0 dòng thiếu trường bắt buộc.
- 0 khóa toàn quyền và 0 khóa không hạn dùng trong sổ đăng ký; hạn dùng tối đa 90 ngày cho khóa
  đối xứng vận hành thật, khóa thử nghiệm tối đa 30 ngày.
- Bí mật chỉ hiện một lần khi cấp; kiểm thử tự động chứng minh bí mật không xuất hiện trong
  danh sách, tìm kiếm, xuất Excel, nhật ký và thông báo lỗi, với 0 lần xuất hiện.
- Phía máy chủ chỉ lưu bản băm của bí mật đối xứng; kiểm tra cơ sở dữ liệu kiểm thử cho thấy
  không có cột nào chứa bản rõ của khóa vừa cấp.
- Thu hồi khẩn cấp có hiệu lực với token mới trong tối đa 60 giây; lời gọi kiểm chứng bằng
  khóa đã thu hồi bị từ chối và được ghi nhật ký trong 100 phần trăm ca kiểm thử.
- Khóa thử nghiệm gọi dữ liệu vận hành thật bị từ chối trong 100 phần trăm ca kiểm thử, và
  ngược lại.

### P1 — xoay khóa không đứt liên thông và cảnh báo chủ động

- Xoay khóa hai khóa song song với thời gian chồng lấp tối đa 7 ngày; trong cửa sổ chồng lấp,
  cả hai khóa gọi thành công, sau khi thu hồi khóa cũ, khóa cũ bị từ chối và khóa mới vẫn gọi
  thành công, đạt 100 phần trăm ca kiểm thử trên môi trường thử nghiệm.
- Cảnh báo hết hạn gửi đúng chủ sở hữu và đầu mối kỹ thuật trước hạn 30 ngày, 14 ngày và 7
  ngày; kiểm thử bằng đồng hồ giả lập cho kết quả đủ 3 mốc, không gửi trùng trong cùng một mốc.
- Lần dùng cuối cập nhật sau mỗi lượt gọi thành công với độ trễ tối đa 5 phút; khóa không dùng
  trong 45 ngày được đánh dấu Không còn dùng trong báo cáo rà soát.
- Báo cáo rà soát hằng quý xuất được danh sách khóa quá hạn xoay, khóa phạm vi ghi, khóa không
  dùng và khóa thử nghiệm còn sống; mỗi dòng có chủ sở hữu để ký xác nhận.
- Phạm vi ghi dữ liệu người bệnh chỉ cấp được sau phê duyệt hai người; kiểm thử chứng minh
  người đề nghị không tự phê duyệt được cho chính mình.

### P2 — khóa bất đối xứng và giám sát nâng cao

- Ít nhất một tích hợp hệ thống với hệ thống chạy SMART Backend Services: JWT xác thực hết hạn
  trong vòng 5 phút, thuật toán RS384 hoặc ES384, token truy cập tối đa 300 giây, phạm vi
  `system/` hẹp, khóa công khai đăng ký qua địa chỉ bộ khóa JWK và xoay được bằng cách thêm
  khóa mới trước khi dùng.
- Giới hạn tần suất gọi theo từng khóa và cảnh báo khi lượt gọi tăng bất thường so với đường
  cơ sở 7 ngày; ngưỡng cảnh báo ghi trong cấu hình và kiểm thử bằng lưu lượng giả lập.
- Danh sách địa chỉ mạng được phép theo từng khóa cho liên thông vận hành thật; lời gọi ngoài
  danh sách bị từ chối và ghi nhật ký, đạt 100 phần trăm ca kiểm thử.
- Bảng điều hành tích hợp trên mẫu 3 toàn màn hình cho thấy số khóa sắp hết hạn, khóa không
  dùng, lượt gọi thất bại do xác thực trong 24 giờ; số liệu đối chiếu khớp nhật ký kiểm toán
  trong ca kiểm thử nghiệm thu.

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- Sổ đăng ký chỉ có giá trị nếu kiểm kê ban đầu đầy đủ; khóa ẩn ngoài sổ vẫn là rủi ro cho tới
  khi rà soát cấu hình máy chủ và nhật ký gọi API đối chiếu xong. P0 vì vậy bắt đầu bằng kiểm
  kê, không bắt đầu bằng màn hình đẹp.
- Thu hồi nhanh xung đột với token đang sống dài hạn; ngưỡng 60 giây chỉ đạt được nếu token
  truy cập ngắn hạn hoặc có danh sách thu hồi kiểm chứng ở máy chủ. Đây là quyết định kỹ thuật
  phải khóa khi thực thi P0, không hứa bằng giao diện.
- Xoay khóa cần phối hợp đầu mối kỹ thuật của bên tích hợp; thời gian chồng lấp 7 ngày là ngân
  sách nội bộ, liên thông với cơ quan nhà nước có thể cần lịch phối hợp riêng nhưng không được
  biến thành khóa không hạn.
- Vòng 68 không sửa mã nguồn, không tạo hay thu hồi khóa thật, không đổi bí mật đang chạy,
  không chạm cấu hình máy chủ và không kết luận thay cho kiểm thử thu hồi trên môi trường thật.

## 9. Phê duyệt cấu trúc của senior

Senior tự duyệt cấu trúc sau, ghi lại để các vòng thực thi không phải hỏi lại: mọi khóa tích
hợp đều thuộc về một ứng dụng đã đăng ký, một môi trường, một chủ sở hữu và một phạm vi quyền
hẹp; bí mật hiện một lần, lưu dạng băm, không bao giờ vào nhật ký; hạn dùng tối đa 90 ngày cho
khóa đối xứng vận hành thật; xoay hai khóa song song chồng lấp tối đa 7 ngày; thu hồi khẩn cấp
có hiệu lực trong tối đa 60 giây kèm bằng chứng khóa cũ bị từ chối; đích dài hạn là khóa bất
đối xứng theo SMART Backend Services. Giao diện giữ nguyên mẫu 3 toàn màn hình, trắng trong,
một màu xanh `#003087`, menu ngang, không thanh bên, tiếng Việt có dấu đầy đủ. Thứ tự thực thi
là P0 rồi P1 rồi P2, mỗi mức chỉ coi là xong khi số đo tương ứng đạt, không tuyên bố hoàn thành
bằng cảm nhận an toàn.

## 10. Nguồn tham khảo

### Hạng A — chính thức

- Epic, giao diện FHIR và SMART on FHIR gồm dịch vụ nền: https://open.epic.com/Interface/FHIR
- Oracle Health, khung ủy quyền, đăng ký ứng dụng và tài khoản hệ thống:
  https://docs.oracle.com/en/industries/health/millennium-platform-apis/authorization-framework
- MEDITECH, Greenfield Workspace: https://ehr.meditech.com/ehr-solutions/greenfield-workspace
- MEDITECH, cách làm việc trong Greenfield Workspace và cấp thông tin xác thực OAuth 2.0:
  https://ehr.meditech.com/ehr-solutions/how-to-work-in-the-greenfield-workspace
- InterSystems TrakCare, FHIR và SMART on FHIR: https://www.intersystems.com/products/trakcare/
- InterSystems, bảo mật máy chủ FHIR, OAuth 2.0 và quản lý thông tin xác thực:
  https://docs.intersystems.com/services/csp/docbook/DocBook.UI.Page.cls?KEY=HXFHIRADM_server_auth
- NHS England, đăng ký ứng dụng, khóa API, chọn API và tách môi trường:
  https://digital.nhs.uk/developer/guides-and-documentation/security-and-authorisation/user-restricted-restful-apis-cis2-separate-authentication-and-authorisation
- NHS England, môi trường thử nghiệm API:
  https://digital.nhs.uk/developer/guides-and-documentation/testing
- HL7, SMART Backend Services, đăng ký khóa công khai và JWT xác thực:
  https://hl7.org/fhir/us/bulkdata/2019May/authorization/index.html
- OWASP, quản lý bí mật, xoay hai khóa song song, thu hồi và không ghi bí mật vào nhật ký:
  https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
- Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân:
  https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Nghi-dinh-13-2023-ND-CP-bao-ve-du-lieu-ca-nhan-465185.aspx
- Nghị định 85/2016/NĐ-CP về bảo đảm an toàn hệ thống thông tin theo cấp độ:
  https://thuvienphapluat.vn/van-ban/cong-nghe-thong-tin/decree-85-2016-nd-cp-on-the-security-of-information-systems-by-classification-318857.aspx
- VNPT, lộ trình triển khai hồ sơ bệnh án điện tử theo Thông tư 13/2025/TT-BYT:
  https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
- FPT IS, FPT.eHospital 2.0+ và các kết nối liên thông:
  https://fpt-is.com/en/fpt-is-proposes-digital-tech-solutions-for-the-private-healthcare-sector/

### Hạng B — vận hành và hướng dẫn tích hợp thực tế

- Bảo hiểm xã hội Việt Nam, giới thiệu Nghị định 13/2023/NĐ-CP và biện pháp bảo vệ dữ liệu cá
  nhân: https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-y-te.aspx?CateID=0&ItemID=20467&OtItem=date
- Sở Y tế Hà Tĩnh, liên thông giám định bảo hiểm y tế với VNPT và Viettel tại cơ sở khám chữa
  bệnh: https://soyte.hatinh.gov.vn/tin-tuc-su-kien/tin-trong-nganh/day-nhanh-tien-do-ung-dung-cong-nghe-thong-tin-trong-trien-k.html
- VNPT Hà Nội, VNPT-HIS, liên thông chia sẻ cơ sở dữ liệu và bệnh án điện tử theo HL7:
  https://hanoi.vnpt.vn/portal/web/tintuc_chitiet.asp?news_id=6578

### Hạng C — phân tích thứ cấp, chỉ để gợi ý kiểm chứng

- Hướng dẫn tích hợp Epic FHIR, dịch vụ nền và khóa riêng: https://www.mindbowser.com/epic-fhir-api-guide/
- Hướng dẫn đăng ký MEDITECH Greenfield qua nguồn thứ cấp: https://medblocks.com/docs/patient-access/meditech
- Giới thiệu Viettel Digital Hospital qua tạp chí ngành:
  https://dientuungdung.vn/viettel-digital-hospital-chuyen-doi-so-toan-dien-cho-nganh-y-te-8594.html
- Phân tích SMART Backend Services, JWT 5 phút và token 300 giây:
  https://beevr.ai/blog/smart-on-fhir-backend-services
