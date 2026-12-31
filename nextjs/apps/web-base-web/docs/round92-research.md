# Nghiên cứu vòng 92 — web-base-web: quản trị vận hành tích hợp liên hệ thống HIS, sổ đăng ký giao diện HL7/FHIR, hàng đợi thông điệp lỗi và phát lại chống trùng

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 92 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không gửi hay phát lại thông điệp thật
> và không thay quyết định của bệnh viện thật về chuẩn tích hợp, nhà cung cấp LIS/PACS hay
> hợp đồng giao diện với từng hệ thống đối tác.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, tài khoản, vai trò, phân quyền, danh mục; vòng này đặt sổ quản trị tích hợp tại đây vì nó dùng chung danh mục cơ sở, ứng dụng, mã danh mục và người chịu trách nhiệm, còn việc truyền thông điệp thật thuộc máy tích hợp và đội vận hành |
| Nền mã nguồn | `c4d35d064` |
| Nhánh nghiên cứu | `dot-r92-baseweb-research` (worktree `~/workspace/wt-r92-research`) |
| Chủ đề vòng này | Quản trị vận hành tích hợp liên hệ thống HIS (integration operations governance): sổ đăng ký giao diện HL7 v2/FHIR/XML theo hệ thống nguồn, hệ thống đích, chiều và loại thông điệp; giám sát độ sâu và tuổi hàng đợi, im lặng bất thường và tỷ lệ xác nhận lỗi; phân loại lỗi tạm thời và lỗi nội dung; hàng đợi thông điệp lỗi chờ xử lý (dead-letter queue); phát lại an toàn chống trùng bằng khóa chống trùng lặp (idempotency); đối soát số lượng gửi, nhận xác nhận, lỗi và đang chờ; che dữ liệu cá nhân khi xem nội dung thông điệp thô |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–91. Đã đối chiếu danh sách chủ đề tiền nhiệm trong
`docs/round*-research.md`: quản trị hệ thống và phân quyền, nhập và xuất Excel an toàn, chứng
nhận quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị, ánh xạ mã chuẩn,
phê duyệt hai người (maker-checker), hiệu năng danh mục lớn và tìm không dấu, khóa API, phân cấp
danh mục đa cơ sở, mật khẩu và xác thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm
phong pháp lý, truy cập khẩn cấp phá kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh
mục theo thời gian hiệu lực, đào tạo và giấy phép hành nghề, hộp thư công việc quản trị kèm SLA,
kiểm soát truy cập theo ca trực và bàn giao ca điện tử, ứng phó sự cố an ninh mạng, quản lý nhà
cung cấp và bên thứ ba, sổ đăng ký hoạt động xử lý dữ liệu cá nhân, chất lượng dữ liệu danh mục
nền và điểm sẵn sàng liên thông BHYT, vòng đời chứng thư số và chữ ký số, vòng đời chính sách
nội bộ và xác nhận đã đọc, giám sát sức khỏe vận hành, bật/tắt tính năng theo cơ sở, môi trường
đào tạo giả lập, vận hành liên tục khi HIS gián đoạn, quản trị hệ thống trí tuệ nhân tạo, vòng
đời trang thiết bị y tế và tài sản, sao lưu khôi phục toàn hệ thống và diễn tập RPO/RTO. Các
vòng đó trả lời ai được vào hệ thống, dữ liệu nền đúng chưa, hệ thống sập thì khôi phục thế nào.
Vòng 92 trả lời câu hỏi khác: khi HIS gửi chỉ định sang LIS lúc 07:10 và kết quả xét nghiệm
không bao giờ quay lại hồ sơ, ai nhìn thấy thông điệp đang kẹt ở đâu, nó lỗi tạm thời hay lỗi
nội dung, phát lại có tạo chỉ định trùng hay kết quả trùng không, và cuối ngày số thông điệp
gửi đi có khớp số đã được xác nhận hay không.

Cần phân biệt rõ với các vòng gần nhất, vì đây là chủ đề dễ bị coi là đã làm. Khóa API vòng 68
quản trị thông tin xác thực của bên gọi giao diện lập trình; vòng này quản trị chính dòng thông
điệp nghiệp vụ chạy qua các giao diện đó sau khi đã xác thực. Ánh xạ mã chuẩn vòng 64 thiết kế
bảng ánh xạ mã địa phương sang mã chuẩn; vòng này xử lý hậu quả vận hành khi một mã chưa có
ánh xạ làm thông điệp bị từ chối lúc nửa đêm. Giám sát sức khỏe vận hành vòng 85 cảnh báo dịch
vụ sống hay chết; một giao diện có thể im lặng hoàn toàn trong khi mọi dịch vụ vẫn xanh, vì hệ
thống nguồn ngừng gửi mà không báo lỗi ở đâu cả — vòng này cảnh báo theo sự im lặng và tuổi
hàng đợi của từng giao diện. Chất lượng dữ liệu danh mục nền vòng 82 đo dữ liệu tĩnh sẵn sàng
liên thông; vòng này đo dữ liệu đang chảy có tới nơi hay không. Vận hành liên tục vòng 88 giữ
khám chữa bệnh chạy khi HIS gián đoạn; vòng này ngăn một giao diện kẹt âm thầm biến thành gián
đoạn lâm sàng. Quản lý nhà cung cấp vòng 80 quản trị quan hệ và hợp đồng với bên thứ ba; vòng
này quản trị bằng chứng vận hành hằng ngày với từng hệ thống của các nhà cung cấp đó.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — cơ quan nhà nước, tổ chức chuẩn và tài liệu chính thức của hãng: NHS England
  Digital về công nghệ giao diện lập trình, FHIR R4 và FHIR UK Core tại digital.nhs.uk; tài
  liệu InterSystems Health Connect về xem, quản lý và gửi lại thông điệp, thông điệp bị treo
  (suspended) tại docs.intersystems.com; hệ mã phản hồi thông điệp FHIR của HL7 International
  tại hl7.org với ba mã ok, transient-error và fatal-error; Nghị định 47/2020/NĐ-CP về quản
  lý, kết nối và chia sẻ dữ liệu số của cơ quan nhà nước qua trang cơ quan nhà nước; Thông tư
  13/2025/TT-BYT về hồ sơ bệnh án điện tử. Dùng để khẳng định nghĩa vụ và cấu trúc quản trị,
  không suy diễn màn hình không công bố.
- **Hạng B** — nhà cung cấp vận hành thật và đối tác triển khai công bố chính thức: VNPT
  RIS/PACS kết nối HIS, LIS, EMR qua DICOM và HL7 tại vnptit.vn; Viettel Solutions công bố trục
  tích hợp liên thông các hệ thống theo chuẩn kết nối HL7, HL7 FHIR trong hệ sinh thái bệnh
  viện thông minh tại solutions.viettel.vn; FPT công bố hệ sinh thái FPT.eHospital gồm HIS và
  EMR đặt nền tảng kết nối dữ liệu y tế liên thông theo định hướng Bộ Y tế tại fpt.com; các đơn
  vị tích hợp chuyên nghiệp mô tả Epic Bridges, Oracle Health OpenEngine và MEDITECH HL7 qua
  máy tích hợp trung gian. Dùng cho cách hệ thống thật tổ chức giao diện và hàng đợi lỗi.
- **Hạng C** — phân tích thứ cấp, bài tổng hợp thương mại và trang tư vấn: bài tổng hợp giám
  sát tích hợp, hàng đợi thông điệp lỗi và phát lại chống trùng; phân tích Luật Bảo vệ dữ liệu
  cá nhân 91/2025/QH15; trang HL7 Việt Nam về VN Core FHIR dạng bản dự thảo cộng đồng. Chỉ dùng
  làm gợi ý kiểm chứng; mọi con số, mốc thời gian và điều khoản chỉ thấy ở hạng C đều ghi rõ là
  chưa xác minh văn bản gốc, không bịa thành khẳng định.

Giới hạn trung thực xuyên suốt: Epic, Oracle Health và MEDITECH không công bố công khai màn
hình quản trị hàng đợi lỗi dành cho bệnh viện tự vận hành trong các nguồn tra cứu được ở vòng
này; bằng chứng về Epic Bridges, OpenEngine và giao diện MEDITECH đến từ đối tác tích hợp hạng
B và C, bằng chứng TrakCare đến từ tài liệu nền tảng InterSystems Health Connect hạng A chứ
không phải tài liệu riêng của TrakCare, và VN Core FHIR là bản dự thảo của cộng đồng HL7 Việt
Nam, chưa phải chuẩn bắt buộc do Bộ Y tế ban hành trong các nguồn tra cứu được. Nghiên cứu này
không khẳng định OpenHIS hiện đang có giao diện HL7 hay FHIR nào đang chạy thật; nó thiết kế
lớp quản trị còn thiếu để bệnh viện nhìn thấy và chứng minh dòng thông điệp của mình.

## 2. Hệ thống quốc tế thật: giao diện im lặng là sự cố không ai báo

### 2.1 NHS: chuẩn quốc gia có hồ sơ ràng buộc, xác nhận là một phần của hợp đồng

NHS England công bố FHIR R4 là phiên bản dùng cho mọi giao diện lập trình mới, đồng thời ràng
buộc FHIR gốc bằng FHIR UK Core — bộ hồ sơ áp cho toàn NHS — và hướng dẫn triển khai riêng của
NHS England phủ thêm các hồ sơ mở rộng. Trong đặc tả bệnh học FHIR của NHS England, luồng kết
quả đi qua phần mềm trung gian biến đổi, giao diện lập trình kiểm tra lỗi trước khi lưu, thông
báo sự kiện tới hệ thống nhận, và hệ thống nhận công bố xác nhận đã nhận kèm chi tiết giao
dịch để phía gửi đối chiếu. Bài học áp dụng: chuẩn mở không tự nó bảo đảm liên thông; phải có
hồ sơ ràng buộc theo quốc gia hoặc theo bệnh viện, kiểm tra lỗi trước khi ghi, và xác nhận hai
chiều để phía gửi biết thông điệp đã được xử lý chứ không chỉ đã được truyền.

### 2.2 Chuẩn FHIR của HL7: phân biệt lỗi tạm thời và lỗi nội dung ngay trong mã phản hồi

Hệ mã phản hồi thông điệp FHIR của HL7 International chỉ có ba mã nhưng tách bạch quyết định
vận hành quan trọng nhất: ok là đã chấp nhận và xử lý không lỗi; transient-error là lỗi nội bộ
bất ngờ, thường do cơ sở dữ liệu không sẵn sàng, hãy chờ và thử lại; fatal-error là thông điệp
bị từ chối vì nội dung có vấn đề, gửi lại nguyên trạng là vô ích và phản hồi phải mô tả vấn đề.
Áp dụng cho OpenHIS: mọi lỗi giao diện phải được phân loại vào đúng hai nhóm này ngay khi ghi
nhận. Lỗi tạm thời được thử lại tự động có giới hạn; lỗi nội dung đi thẳng vào hàng đợi chờ xử
lý của con người và không bao giờ tự thử lại nguyên trạng, vì thử lại một mã xét nghiệm chưa ánh
xạ một nghìn lần chỉ làm ngập hàng đợi và che mất lỗi thật.

### 2.3 Epic qua đối tác tích hợp: Bridges là lớp thông điệp của bệnh viện, máy tích hợp là lớp còn lại

Theo các đơn vị tích hợp hạng B và C, Epic Bridges là hạ tầng thông điệp cốt lõi nơi các giao
diện HL7 v2 vào và ra Epic được thiết lập, ánh xạ vào dữ liệu của Epic và được giám sát; đội
phân tích Bridges của bệnh viện vận hành lớp phía Epic, còn máy tích hợp riêng của bệnh viện
xử lý định tuyến, biến đổi, hàng đợi và cảnh báo phía ngoài. Xác nhận HL7 v2 mang mã AA chấp
nhận, AE lỗi ứng dụng hoặc AR từ chối trong đoạn MSA, và Epic công bố cả giao diện xác nhận
bất đồng bộ hai chiều. Mẫu rút ra: trách nhiệm hai phía của một giao diện phải ghi rõ trong sổ
đăng ký — ai giữ hàng đợi, ai được phát lại, ai sửa ánh xạ — vì sự cố giao diện thường nằm đúng
ranh giới trách nhiệm đó và chậm xử lý vì hai đội cùng chờ nhau.

### 2.4 Oracle Health qua đối tác tích hợp: mỗi giao diện là một sản phẩm có chủ, im lặng phải báo động

Các nguồn hạng B và C mô tả OpenEngine là máy giao diện gốc của Millennium định tuyến thông
điệp HL7 v2 vào và ra, mỗi giao diện HL7 được cấp phép và xây dựng riêng theo hợp đồng giao
diện của từng bệnh viện, mã địa phương của từng cơ sở khác nhau nên bảng ánh xạ phải có chủ và
được rà soát khi bệnh viện thêm mã mới, mã chưa ánh xạ phải vào hàng đợi lỗi chứ không được
truyền qua dạng trống. Bài học vận hành được các đơn vị giám sát tích hợp nhấn mạnh: đếm lỗi
thôi chưa đủ, vì giao diện nguy hiểm nhất là giao diện ngừng gửi mà không sinh lỗi nào; phải
cảnh báo theo sự im lặng so với lưu lượng thường lệ của chính giao diện đó, độ sâu và tuổi của
thông điệp cũ nhất trong hàng đợi, và tỷ lệ xác nhận lỗi AE, AR tăng bất thường.

### 2.5 MEDITECH qua đối tác tích hợp: HL7 v2 cho sự kiện thời gian thực, FHIR cho truy vấn, đối soát phát hiện trôi lệch

Theo các nguồn hạng B và C, MEDITECH Expanse hỗ trợ cả HL7 v2 cho các luồng sự kiện khối lượng
lớn như nhập viện, chỉ định, kết quả, lịch hẹn, văn bản và chi phí, lẫn FHIR R4 cho truy vấn và
ứng dụng; mỗi giao diện được cấp phép theo từng bệnh viện và lưu lượng thường đi qua máy tích
hợp trung gian để biến đổi, giám sát và phát lại tại một nơi kiểm tra được thay vì nối điểm tới
điểm. Một mẫu đáng học là đối soát định kỳ giữa hai đường dữ liệu để phát hiện sự kiện không
bao giờ tới nơi, vì xác nhận từng thông điệp không phát hiện được thông điệp chưa từng được
gửi. Áp dụng cho OpenHIS: sổ giao diện phải ghi rõ đường nào là đường sự kiện chính thức cho
từng nghiệp vụ, và đối soát số lượng cuối ngày là lớp kiểm chứng thứ hai độc lập với xác nhận.

### 2.6 TrakCare qua nền tảng InterSystems Health Connect: thông điệp treo là trạng thái quản trị được

Tài liệu chính thức hạng A của InterSystems Health Connect, nền tảng tích hợp cùng họ với
TrakCare, mô tả trình xem thông điệp liệt kê thông điệp đã gửi và đang chờ, đánh dấu thông
điệp lỗi, thông điệp bị treo và thông điệp bị loại sau thời gian chờ; thông điệp bị hệ thống
ngoài từ chối được đặt vào hàng đợi riêng để quản trị viên chẩn đoán, sửa nguyên nhân rồi gửi
lại tới đích gốc hoặc đích mới; quyền xem, gửi lại, sửa rồi gửi lại và loại bỏ thông điệp là
các quyền riêng biệt, và việc xem nội dung hay gửi lại thông điệp đều sinh sự kiện kiểm toán.
Đây là giới hạn hạng A cho nền tảng, không phải khẳng định về màn hình của TrakCare. Mẫu rút ra
cho OpenHIS: hàng đợi lỗi không phải nhật ký kỹ thuật để đọc khi rảnh, mà là một trạng thái
nghiệp vụ có chủ, có quyền riêng cho từng hành động và có vết kiểm toán cho cả việc xem nội
dung thông điệp chứa dữ liệu người bệnh.

## 3. Hệ thống Việt Nam thật: trục tích hợp được công bố, sổ vận hành giao diện thì chưa

VNPT công bố VNPT RIS/PACS kết nối thiết bị chẩn đoán hình ảnh, HIS, LIS và EMR qua chuẩn DICOM
và HL7, đồng bộ luồng từ nhận chỉ định tới trả kết quả. Viettel Solutions công bố trong hệ sinh
thái bệnh viện thông minh một trục tích hợp liên thông các hệ thống theo chuẩn kết nối HL7,
HL7 FHIR nối HIS, LIS, PACS, EMR và các hệ thống quản trị khác. FPT công bố FPT.eHospital gồm
HIS và EMR đặt nền tảng kết nối dữ liệu y tế liên thông theo định hướng chung của Bộ Y tế,
nhưng nguồn công khai tra cứu được ở vòng này không mô tả cơ chế hàng đợi lỗi hay phát lại của
FPT.eHospital, nên không suy diễn. Cộng đồng HL7 Việt Nam công bố VN Core FHIR dạng dự thảo hồ
sơ FHIR R4 cho Việt Nam chạy song song chuẩn XML đầu ra BHYT hiện hành, kèm lộ trình kiểm kê hệ
thống nguồn, chủ dữ liệu, giao diện và thỏa thuận mức dịch vụ trước khi thí điểm; đây là tài
liệu cộng đồng hạng C, chưa phải văn bản bắt buộc. Điểm chung của thị trường trong nước: nhà
cung cấp công bố năng lực kết nối chuẩn ở tầng kiến trúc, còn lớp quản trị phía bệnh viện — sổ
đăng ký từng giao diện kèm chủ trách nhiệm hai phía, cảnh báo im lặng, hàng đợi lỗi phân loại,
phát lại chống trùng có phê duyệt, đối soát số lượng hằng ngày — không thấy công bố như một
phân hệ quản trị trong HIS. Đó chính là khoảng trống vòng 92 thiết kế, và nó không cạnh tranh
với máy tích hợp của nhà cung cấp nào: sổ quản trị ghi nhận bằng chứng vận hành từ bất kỳ máy
tích hợp nào bệnh viện đang dùng.

## 4. Pháp lý Việt Nam liên quan và quyết định tự chọn đo được

Các nghĩa vụ pháp lý chạm trực tiếp chủ đề này, với mức xác minh ghi rõ từng mục:

- **Thông tư 13/2025/TT-BYT** hướng dẫn triển khai hồ sơ bệnh án điện tử, ban hành 06/06/2025,
  hiệu lực từ 21/07/2025. Điều 1 yêu cầu việc lập và cập nhật hồ sơ bệnh án điện tử tuân thủ
  pháp luật về dữ liệu, công nghệ thông tin, giao dịch điện tử, an ninh mạng, bảo vệ dữ liệu cá
  nhân, lưu trữ dữ liệu và quy định về quản lý, kết nối, chia sẻ dữ liệu điện tử của cơ quan
  nhà nước, đồng thời kết nối thông tin hồ sơ với số định danh cá nhân. Điều 2 khoản 3 yêu cầu
  đáp ứng tiêu chuẩn kỹ thuật về ứng dụng công nghệ thông tin trong cơ quan nhà nước theo pháp
  luật về công nghệ thông tin. Hệ quả cho vòng này: một kết quả xét nghiệm kẹt trong hàng đợi
  không chỉ là sự cố kỹ thuật mà là hồ sơ bệnh án điện tử thiếu thông tin, nên hàng đợi lỗi phải
  có chủ và hạn xử lý như một việc lâm sàng.
- **Nghị định 47/2020/NĐ-CP** quy định quản lý, kết nối và chia sẻ dữ liệu số của cơ quan nhà
  nước. Theo trang phổ biến pháp luật của cơ quan nhà nước, Điều 5 đặt nguyên tắc dữ liệu chia
  sẻ phải bảo đảm tính cập nhật và chính xác, Điều 7 yêu cầu chỉ định cán bộ đầu mối phụ trách
  kết nối và chia sẻ dữ liệu, công khai thông tin đầu mối và chịu trách nhiệm tiếp nhận, phối
  hợp xử lý các vấn đề kết nối. Phạm vi nghị định là cơ quan nhà nước; bệnh viện công lập áp
  dụng trực tiếp, bệnh viện tư nhân áp dụng như mẫu quản trị tự chọn. Sổ đăng ký giao diện của
  vòng này chính là nơi ghi đầu mối hai phía cho từng kết nối theo tinh thần Điều 7.
- **Chuẩn dữ liệu đầu ra BHYT** theo Quyết định 130/QĐ-BYT ngày 18/01/2023, sửa đổi bởi Quyết
  định 4750/QĐ-BYT ngày 29/12/2023 và Quyết định 3176/QĐ-BYT ngày 29/10/2024: dữ liệu gửi cơ
  quan bảo hiểm xã hội theo bảng check-in và các bảng XML đánh số. Quyết định 3176/QĐ-BYT yêu
  cầu phía tiếp nhận thông báo, cảnh báo lỗi tự động và trích xuất tổng hợp lỗi hồ sơ để cơ sở
  khám chữa bệnh kịp thời hoàn chỉnh. Đây là giao diện XML theo lô chứ không phải HL7 thời gian
  thực, nhưng cùng một nguyên tắc quản trị: mỗi đợt gửi phải đối soát được số hồ sơ gửi, số
  được tiếp nhận, số lỗi và nguyên nhân lỗi, không để hồ sơ treo không ai biết.
- **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15**, hiệu lực từ 01/01/2026: theo phân tích thứ cấp
  hạng C chưa xác minh văn bản gốc, tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm. Hệ quả trực
  tiếp cho vòng này: nội dung thông điệp thô chứa dữ liệu sức khỏe của người bệnh cụ thể, nên
  màn hình hàng đợi lỗi mặc định chỉ hiện siêu dữ liệu và mã lỗi đã che định danh; xem nội dung
  thô là quyền riêng, có lý do, có vết kiểm toán, đúng mẫu quyền tách bạch của InterSystems.

Pháp luật Việt Nam hiện không quy định một ngưỡng im lặng, một số lần thử lại hay một thời hạn
xử lý hàng đợi lỗi cụ thể cho giao diện HIS trong các nguồn tra cứu được ở vòng này. Mọi con số
dưới đây là quyết định tự chọn của senior để đo được khi triển khai, không phải quy định pháp
luật, và bệnh viện thật phải phê duyệt lại theo lưu lượng, hợp đồng và nhân lực trực của mình
trước khi cam kết.

Quyết định tự chọn đo được:

1. **Sổ đăng ký giao diện là điều kiện tiên quyết.** Mỗi giao diện một dòng: hệ thống nguồn, hệ
   thống đích, chiều, chuẩn và phiên bản (HL7 v2, FHIR R4, XML BHYT, DICOM), loại thông điệp
   hoặc tài nguyên, chủ trách nhiệm phía bệnh viện, đầu mối phía đối tác, thỏa thuận xác nhận
   (AA, AE, AR hoặc mã phản hồi FHIR), khóa chống trùng lặp, ngưỡng im lặng, hạn xử lý lỗi.
   Giao diện chưa có chủ hai phía không được bật trạng thái đang vận hành.
2. **Cảnh báo theo im lặng và tuổi hàng đợi, không chỉ theo lỗi.** Giao diện sự kiện lâm sàng
   như chỉ định và kết quả: im lặng quá 15 phút trong giờ khám là cảnh báo; thông điệp cũ nhất
   trong hàng đợi quá 10 phút là cảnh báo, quá 60 phút là sự cố cần leo thang. Ngưỡng đặt theo
   lưu lượng thường lệ của từng giao diện và rà soát mỗi quý, vì một giao diện gửi mười thông
   điệp mỗi ngày không thể dùng ngưỡng của giao diện gửi mười nghìn thông điệp.
3. **Phân loại lỗi hai nhóm, xử lý khác hẳn nhau.** Lỗi tạm thời (mất kết nối, hệ đích bận, cơ
   sở dữ liệu đích không sẵn sàng) thử lại tự động tối đa 5 lần với khoảng chờ tăng dần, hết
   lượt thì vào hàng đợi chờ xử lý. Lỗi nội dung (mã chưa ánh xạ, thiếu trường bắt buộc, người
   bệnh không khớp, thông điệp sai cấu trúc) vào hàng đợi chờ xử lý ngay, không tự thử lại
   nguyên trạng. Mã chưa ánh xạ không bao giờ được truyền qua dạng trống hay mã mặc định.
4. **Phát lại chống trùng và đúng thứ tự.** Khóa chống trùng lặp gồm hệ thống nguồn, mã điều
   khiển thông điệp (MSH-10 với HL7 v2) và loại thông điệp; phát lại một thông điệp đã được
   xác nhận chấp nhận phải là thao tác không tạo bản ghi mới ở hệ đích trong 100% trường hợp
   kiểm thử. Thông điệp cùng một người bệnh và cùng một chỉ định phát lại theo đúng thứ tự gốc;
   sửa nội dung trước khi phát lại là quyền riêng, giữ nguyên bản gốc và ghi rõ trường đã sửa.
5. **Đối soát số lượng hằng ngày, chênh lệch phải bằng không chưa giải thích.** Mỗi giao diện,
   mỗi ngày: số gửi bằng số xác nhận chấp nhận cộng số lỗi cộng số đang chờ; chênh lệch chưa
   giải thích phải bằng 0 trước khi đóng sổ ngày, chênh lệch có giải thích ghi rõ nguyên nhân
   và người xác nhận. Giao diện XML BHYT đối soát theo đợt gửi với cùng nguyên tắc.
6. **Che dữ liệu mặc định, xem thô có vết.** Màn hình hàng đợi chỉ hiện mã giao diện, loại
   thông điệp, thời điểm, mã lỗi, nhóm lỗi và định danh người bệnh đã che một phần; xem nội
   dung thô, sửa rồi phát lại và loại bỏ thông điệp là ba quyền riêng biệt, mỗi lần dùng ghi
   người thực hiện, lý do và thời điểm vào nhật ký kiểm toán.
7. **Giữ nội dung thông điệp có thời hạn.** Siêu dữ liệu và kết quả đối soát giữ dài hạn phục
   vụ kiểm toán; nội dung thô chứa dữ liệu người bệnh giữ tối đa 90 ngày trong kho thông điệp
   rồi hủy có ghi vết, trừ thông điệp đang chờ xử lý hoặc đang tranh chấp đối soát.

## 5. Hiện trạng thật của web-base-web đối với chủ đề này

Đọc mã nguồn tại nền `c4d35d064`: cổng có các trang cơ sở, ứng dụng, từ điển, cấu hình toàn cục,
danh mục thuốc, danh mục thu phí và quản trị người dùng, nhưng chưa có màn hình sổ đăng ký giao
diện tích hợp, chưa có danh mục giao diện kèm chủ trách nhiệm hai phía và ngưỡng im lặng, chưa
có hàng đợi thông điệp lỗi phân loại lỗi tạm thời và lỗi nội dung, chưa có chức năng phát lại
chống trùng kèm khóa chống trùng lặp, chưa có đối soát số lượng gửi và xác nhận hằng ngày, và
chưa có cảnh báo khi một giao diện im lặng bất thường. Tìm trong `src` không thấy trang giao
diện tích hợp hay hàng đợi thông điệp; các nhắc tới HL7 và FHIR hiện có nằm trong tài liệu
nghiên cứu các vòng trước, không phải chức năng đang chạy. Vì vậy vòng 92 thiết kế lớp quản trị
còn thiếu, không giả định đã có, và không khẳng định gì về máy tích hợp thật đang chạy phía sau
cổng demo.

## 6. Thiết kế đề xuất theo mẫu 3: bốn màn hình, bảng và chữ trước

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, một màu xanh duy nhất, bảng và chữ
trước, trạng thái ghi bằng chữ đầy đủ chứ không dựa riêng vào màu, tiếng Việt có dấu đầy đủ.
Bốn màn hình đề xuất, đều là bảng toàn màn hình có bộ lọc theo cơ sở, hệ thống đối tác và trạng
thái:

1. **Tổng quan giao diện tích hợp.** Một dòng cho mỗi giao diện: nguồn, đích, chuẩn, loại thông
   điệp, thông điệp gần nhất cách đây bao lâu, độ sâu hàng đợi, tuổi thông điệp cũ nhất, tỷ lệ
   xác nhận lỗi trong 24 giờ, trạng thái ghi bằng chữ: "Đang chảy", "Im lặng bất thường",
   "Hàng đợi tồn đọng", "Lỗi nội dung chờ xử lý", "Chưa có chủ trách nhiệm". Dòng cảnh báo đầy
   đủ câu, ví dụ: "Giao diện kết quả xét nghiệm LIS về HIS — im lặng 42 phút trong giờ khám,
   vượt ngưỡng 15 phút".
2. **Hàng đợi thông điệp lỗi.** Mỗi dòng một thông điệp đang chờ: giao diện, loại thông điệp,
   thời điểm gốc, nhóm lỗi tạm thời hay nội dung, mã lỗi và mô tả lỗi bằng tiếng Việt, số lần
   đã thử lại, định danh người bệnh đã che, người được giao xử lý và hạn xử lý. Hành động theo
   quyền: phát lại nguyên trạng, sửa rồi phát lại, loại bỏ có lý do; thông điệp lỗi nội dung
   không hiện nút thử lại tự động.
3. **Phát lại và đối soát.** Hồ sơ mỗi lần phát lại: thông điệp gốc, khóa chống trùng lặp, ai
   phát lại, lý do, trường đã sửa nếu có, kết quả xác nhận sau phát lại và bằng chứng không tạo
   bản ghi trùng. Bên dưới là bảng đối soát ngày theo giao diện: số gửi, số chấp nhận, số lỗi,
   số đang chờ, chênh lệch và trạng thái đóng sổ ngày.
4. **Sổ đăng ký giao diện và hợp đồng thông điệp.** Mỗi giao diện một hồ sơ: chuẩn và phiên
   bản, loại thông điệp, thỏa thuận xác nhận, khóa chống trùng lặp, ngưỡng im lặng, hạn xử lý
   lỗi, chủ trách nhiệm phía bệnh viện, đầu mối phía đối tác, bảng ánh xạ mã liên quan và ngày
   rà soát gần nhất. Giao diện thiếu chủ hai phía hoặc thiếu khóa chống trùng lặp hiển thị cảnh
   báo đầy đủ câu và không bật được trạng thái đang vận hành.

## 7. Mẫu thiết kế không hợp bị loại bỏ

- **Chỉ hiển thị đèn xanh đỏ theo kết nối mạng** bị loại bỏ: kết nối sống không chứng minh
  thông điệp đang chảy; giao diện im lặng là sự cố nguy hiểm nhất đúng như bài học Oracle
  Health qua đối tác, màn hình phải hiển thị thông điệp gần nhất và tuổi hàng đợi.
- **Tự thử lại mọi lỗi vô hạn** bị loại bỏ: lỗi nội dung gửi lại nguyên trạng là vô ích theo
  chính định nghĩa fatal-error của FHIR; thử lại vô hạn làm ngập hàng đợi, che lỗi thật và có
  thể tạo bản ghi trùng ở hệ đích.
- **Phát lại không khóa chống trùng lặp** bị loại bỏ: một chỉ định phát lại hai lần thành hai
  chỉ định, một kết quả phát lại hai lần thành hai kết quả trong hồ sơ; chống trùng là điều
  kiện tiên quyết của phát lại, không phải tính năng bổ sung.
- **Truyền mã chưa ánh xạ qua dạng trống** bị loại bỏ: kết quả xét nghiệm mất mã là kết quả
  không đọc được trong hồ sơ bệnh án điện tử; mã chưa ánh xạ phải dừng ở hàng đợi lỗi kèm cảnh
  báo cho chủ bảng ánh xạ.
- **Hiện nội dung thông điệp thô cho mọi quản trị viên** bị loại bỏ: thông điệp chứa dữ liệu
  sức khỏe nhạy cảm; xem thô là quyền riêng có lý do và vết kiểm toán, đúng mẫu tách quyền của
  InterSystems và tinh thần Luật Bảo vệ dữ liệu cá nhân.
- **Bảng điều khiển tích hợp nhiều màu biểu đồ trang trí** bị loại bỏ: trái mẫu 3 trắng trong,
  một xanh, bảng và chữ trước; tuổi thông điệp cũ nhất và chênh lệch đối soát quan trọng hơn
  biểu đồ lưu lượng.

## 8. Đề xuất P0–P2 đo được

### P0 — sổ đăng ký giao diện, cảnh báo im lặng và hàng đợi lỗi phân loại

- Sổ đăng ký giao diện với chủ trách nhiệm hai phía, chuẩn, loại thông điệp và khóa chống trùng
  lặp; 100% giao diện đang vận hành có đủ các trường này, số giao diện thiếu chủ phải bằng 0
  trong dữ liệu kiểm thử.
- Cảnh báo im lặng theo ngưỡng từng giao diện, mặc định 15 phút trong giờ khám cho giao diện
  chỉ định và kết quả; kiểm thử bằng dữ liệu giả lập im lặng quá ngưỡng 1 phút và xác nhận cảnh
  báo xuất hiện kèm câu đầy đủ.
- Hàng đợi lỗi phân loại lỗi tạm thời và lỗi nội dung; thông điệp lỗi nội dung không tự thử lại
  nguyên trạng trong 100% trường hợp kiểm thử, lỗi tạm thời thử lại tối đa 5 lần rồi dừng ở
  hàng đợi chờ xử lý.
- Mã chưa ánh xạ dừng ở hàng đợi lỗi và sinh việc cho chủ bảng ánh xạ; số thông điệp truyền qua
  dạng trống phải bằng 0 trong dữ liệu kiểm thử.

### P1 — phát lại chống trùng, đối soát ngày và quyền xem thô

- Phát lại bằng khóa chống trùng lặp gồm hệ nguồn, mã điều khiển thông điệp và loại thông điệp;
  phát lại thông điệp đã chấp nhận không tạo bản ghi mới trong 100% trường hợp kiểm thử, phát
  lại cùng người bệnh và cùng chỉ định giữ đúng thứ tự gốc.
- Đối soát ngày theo giao diện: số gửi bằng số chấp nhận cộng số lỗi cộng số đang chờ; chênh
  lệch chưa giải thích phải bằng 0 mới đóng được sổ ngày, kiểm thử bằng dữ liệu giả lập chênh
  lệch một thông điệp.
- Ba quyền riêng xem nội dung thô, sửa rồi phát lại, loại bỏ thông điệp; mỗi lần dùng ghi vết
  kiểm toán kèm lý do, tài khoản chỉ có quyền xem hàng đợi bị chặn xem thô trong 100% trường
  hợp kiểm thử.
- Hạn xử lý lỗi nội dung mặc định 4 giờ trong giờ khám, quá hạn leo thang lên hộp thư công việc
  quản trị vòng 77; mục tiêu tối thiểu 95% thông điệp lỗi nội dung được xử lý trong hạn mỗi
  tháng.

### P2 — tự động hóa bằng chứng và chuẩn bị FHIR

- Tự động nạp siêu dữ liệu thông điệp từ máy tích hợp của nhà cung cấp qua giao diện lập trình
  hoặc tệp xuất chuẩn; mục tiêu tối thiểu 90% thông điệp được nạp tự động sau khi nối, nhập
  tay chỉ còn cho đối soát ngoại lệ.
- Báo cáo chất lượng giao diện theo tháng: tỷ lệ xác nhận lỗi, thời gian xử lý lỗi trung vị,
  năm mã lỗi nội dung lặp lại nhiều nhất kèm chủ bảng ánh xạ; mục tiêu giảm một nửa lỗi mã chưa
  ánh xạ sau hai quý.
- Thí điểm một giao diện FHIR R4 song song HL7 v2 cho cùng nghiệp vụ, đối soát hai đường để
  phát hiện sự kiện không tới nơi, ghi rõ đường nào là chính thức trước khi chuyển đổi.
- Rà soát ngưỡng im lặng, thời hạn giữ nội dung thô 90 ngày và khóa chống trùng lặp mỗi
  12 tháng, ghi quyết định giữ hay điều chỉnh kèm căn cứ lưu lượng thật.

## 9. Phê duyệt cấu trúc của senior, residual và nguồn

**Phê duyệt cấu trúc của senior:** Senior tự phê duyệt cấu trúc bốn màn hình, phân loại lỗi hai
nhóm, phát lại chống trùng, đối soát ngày và tách quyền xem nội dung thô ghi trong tài liệu này
làm hướng thiết kế cho vòng triển khai sau, với điều kiện các ngưỡng im lặng, số lần thử lại,
hạn xử lý lỗi và thời hạn giữ nội dung thô là quyết định tự chọn phải được bệnh viện thật phê
duyệt lại trước khi cam kết vận hành. Senior không phê duyệt bất kỳ khẳng định nào rằng OpenHIS
hiện đã có giao diện HL7, FHIR hay máy tích hợp đang chạy, vì vòng này không kiểm tra hạ tầng
thật và không gửi thông điệp thật.

Residual trung thực còn lại: chưa có màn hình, API hay bảng dữ liệu nào cho sổ quản trị tích
hợp trong cổng; chưa biết bệnh viện đích đang nối LIS, PACS, dược và BHYT bằng chuẩn nào, máy
tích hợp của nhà cung cấp nào, khóa chống trùng lặp phía hệ đích có được hỗ trợ hay không; bằng
chứng Epic Bridges, Oracle Health OpenEngine và MEDITECH ở đây là hạng B và C qua đối tác tích
hợp, chưa xác minh tài liệu gốc của hãng; VN Core FHIR là dự thảo cộng đồng, chưa xác minh văn
bản Bộ Y tế nào bắt buộc áp dụng; các điều khoản Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 trích
ở đây chưa xác minh văn bản gốc, phải đối chiếu toàn văn hiện hành trước khi triển khai thật;
đối soát XML BHYT phụ thuộc phân hệ viện phí và cổng tiếp nhận của cơ quan bảo hiểm xã hội,
ngoài phạm vi cổng quản trị này.

Nguồn chính đã tra cứu trong vòng này, theo hạng: NHS England Digital về FHIR R4, FHIR UK Core
và đặc tả bệnh học FHIR tại digital.nhs.uk; tài liệu InterSystems Health Connect về xem, quản lý
và gửi lại thông điệp tại docs.intersystems.com; hệ mã phản hồi thông điệp FHIR của HL7
International tại hl7.org; Nghị định 47/2020/NĐ-CP qua trang cơ quan nhà nước và Thông tư
13/2025/TT-BYT; VNPT RIS/PACS kết nối HL7 tại vnptit.vn; Viettel Solutions trục tích hợp HL7,
HL7 FHIR tại solutions.viettel.vn; FPT.eHospital tại fpt.com; phân tích Epic Bridges, Oracle
Health OpenEngine, MEDITECH HL7, giám sát tích hợp, VN Core FHIR và Luật 91/2025/QH15 ở hạng B
và C qua các đơn vị tích hợp, hl7.org.vn và bài tổng hợp thứ cấp.
