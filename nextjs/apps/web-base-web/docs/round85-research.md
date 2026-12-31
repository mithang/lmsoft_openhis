# Nghiên cứu vòng 85 — web-base-web: giám sát sức khỏe vận hành và cảnh báo sớm cho quản trị HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 85 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không gửi lại hàng đợi tích hợp, không
> tắt cảnh báo thật và không thay quyết định của bệnh viện thật về ngưỡng vận hành, người trực
> hay mức cam kết dịch vụ với nhà cung cấp.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền, danh mục thuốc, danh mục thu phí |
| Nền mã nguồn | `905ab8600` |
| Nhánh nghiên cứu | `dot-r85-baseweb-research` (worktree `~/workspace/wt-r85-research`) |
| Chủ đề vòng này | Giám sát sức khỏe vận hành và cảnh báo sớm: sổ đăng ký dịch vụ và phụ thuộc của HIS, kiểm tra sống định kỳ, độ trễ và tỉ lệ lỗi, hàng đợi tích hợp HL7/FHIR và liên thông bảo hiểm y tế, dung lượng đĩa và cơ sở dữ liệu, cảnh báo theo ngưỡng có chống nhiễu, tiếp nhận và leo thang tới người trực, báo cáo độ sẵn sàng theo tháng |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–84. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm Ctrl+K,
quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel an toàn, chứng nhận
quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị, ánh xạ mã chuẩn
(ConceptMap), phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn và tìm
không dấu, khóa API và thông tin xác thực tích hợp, phân cấp danh mục đa cơ sở, mật khẩu và xác
thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp lý, truy cập khẩn cấp phá
kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực, đào tạo
và giấy phép hành nghề, hộp thư công việc quản trị kèm SLA, kiểm soát truy cập theo ca trực và
bàn giao ca điện tử, ứng phó sự cố an ninh mạng, quản lý nhà cung cấp và bên thứ ba, sổ đăng ký
hoạt động xử lý dữ liệu và hồ sơ đánh giá tác động bảo vệ dữ liệu cá nhân, chất lượng dữ liệu
danh mục nền và điểm sẵn sàng liên thông BHYT, Bộ Y tế, vòng đời chứng thư số và chữ ký số của
nhân viên y tế, vòng đời chính sách, quy chế, quy trình nội bộ và xác nhận đã đọc. Các vòng đó
trả lời ai được vào hệ thống, dữ liệu nền đúng chưa, khi có sự cố thì ứng phó ra sao. Vòng 85 trả
lời câu hỏi đứng trước sự cố: hệ thống còn khỏe không, dịch vụ nào đang suy giảm, hàng đợi nào
đang ùn mà chưa ai biết, và bao lâu sau khi hỏng thì người trực thật sự nhận được cảnh báo.

Cần phân biệt rõ với các vòng gần nhất. Sao lưu và khôi phục vòng 63 quản trị bản sao cấu hình;
vòng này giám sát trạng thái đang chạy, trong đó kết quả sao lưu gần nhất chỉ là một tín hiệu sức
khỏe, không thiết kế lại sao lưu. Hiệu năng danh mục vòng 67 tối ưu truy vấn và tìm không dấu;
vòng này đo độ trễ, tỉ lệ lỗi và độ sẵn sàng ở mức dịch vụ để phát hiện suy giảm, không sửa truy
vấn. Bàn hỗ trợ vòng 71 nhận yêu cầu từ người dùng; vòng này phát hiện hỏng trước khi người dùng
gọi, và cảnh báo chưa xử lý mới trở thành phiếu việc ở bàn hỗ trợ. Quản lý thay đổi và bảo trì
vòng 74 lên lịch ngừng có kế hoạch; vòng này phải biết cửa sổ bảo trì đó để không báo động giả,
nhưng không lên lịch thay vòng 74. Hộp thư công việc vòng 77 là kênh nhắc việc và leo thang dùng
chung; vòng này định nghĩa loại việc cảnh báo vận hành đưa vào hộp thư đó. Ứng phó sự cố an ninh
mạng vòng 79 xử lý tấn công và khôi phục sau xâm nhập; vòng này giám sát vận hành thường ngày gồm
cả tín hiệu bất thường, nhưng không điều tra xâm nhập và không thay quy trình ứng phó. Chất lượng
dữ liệu vòng 82 đo dữ liệu danh mục sẵn sàng liên thông chưa; vòng này đo kênh liên thông còn
chạy và hàng đợi còn thoát không, là hai lớp khác nhau. Khóa API vòng 68 quản trị thông tin xác
thực tích hợp; vòng này chỉ hiển thị kênh tích hợp còn sống hay đã chết, không hiển thị khóa.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật, cơ quan nhà nước và tài liệu chính thức của tổ chức vận hành
  thật: Thông tư 54/2017/TT-BYT ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám
  bệnh, chữa bệnh, Luật An toàn thông tin mạng năm 2015, Nghị định 85/2016/NĐ-CP về bảo đảm an
  toàn hệ thống thông tin theo cấp độ, Thông tư 12/2022/TT-BTTTT hướng dẫn nghị định đó, tiêu
  chuẩn hạ tầng và sổ tay dịch vụ số của NHS England, tài liệu kỹ thuật chính thức của
  InterSystems về giám sát hoạt động tích hợp. Dùng để khẳng định nghĩa vụ giám sát và cách một
  hệ thống thật định nghĩa ngưỡng, cảnh báo, độ sẵn sàng.
- **Hạng B** — nhà cung cấp HIS trong nước và tổ chức triển khai thật: VNPT với VNPT HIS, Viettel
  Solutions với Viettel HIS và trục tích hợp HL7/FHIR, FPT IS với FPT eHospital, đơn vị vận hành
  giám sát cho môi trường MEDITECH và HealthShare. Dùng cho cách vận hành thật: bảng điều hành
  tập trung, cảnh báo hàng đợi, tương quan cảnh báo ứng dụng với hạ tầng.
- **Hạng C** — phân tích thứ cấp, trang giới thiệu công cụ giám sát bên thứ ba, tình huống minh
  họa của nhà cung cấp dịch vụ tích hợp. Chỉ dùng làm gợi ý kiểm chứng, không thay văn bản gốc;
  mọi con số chỉ thấy ở hạng C đều ghi rõ là số của bên bán hàng, chưa xác minh văn bản gốc
  trong tài liệu này.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công khai
màn hình giám sát vận hành nội bộ, ngưỡng cảnh báo hay độ sẵn sàng thực tế của từng bệnh viện
khách hàng; tài liệu này không bịa tên màn hình, tên trường hay ngưỡng số của các hãng. Ngưỡng
nào do senior tự quyết cho OpenHIS thì ghi rõ là quyết định tự chọn. Tương tự, VNPT HIS, Viettel
HIS và FPT eHospital công bố phân hệ khám chữa bệnh, dược, viện phí, bệnh án điện tử, liên thông
và quản trị hệ thống, nhưng không nguồn công khai nào trong phạm vi nghiên cứu này mô tả một bảng
giám sát sức khỏe vận hành kèm ngưỡng cảnh báo, hàng đợi tích hợp và báo cáo độ sẵn sàng của ba
hãng; không suy diễn rằng sản phẩm của họ đã có sẵn chức năng này, và cũng không suy diễn ngược
rằng họ chắc chắn không có, vì giám sát có thể nằm ở lớp hạ tầng hoặc trung tâm điều hành riêng
ngoài HIS, như trung tâm điều hành y tế mà Viettel công bố ở cấp hệ sinh thái.

Hiện trạng thật của web-base-web tại nền `905ab8600`, kiểm bằng tìm kiếm trong `src`: cổng chỉ
có một điểm kiểm tra sống hằng số tại `/api/health` trả về trạng thái tốt kèm tên ứng dụng và
cổng, không đọc cơ sở dữ liệu, không kiểm tra dịch vụ phụ thuộc. Chưa có sổ đăng ký dịch vụ và
phụ thuộc, chưa có bảng tổng quan vận hành, chưa có giám sát hàng đợi tích hợp, chưa có cảnh báo
theo ngưỡng, chưa có báo cáo độ sẵn sàng. Đây là khoảng trống quản trị vận hành, không phải lỗi
của màn hình hiện có: người quản trị hiện chỉ biết hệ thống hỏng khi người dùng báo hoặc khi tự
mở từng cổng kiểm tra bằng tay.

## 2. Đối chiếu sản phẩm tương tự thật

### 2.1 NHS: giám sát là tiêu chuẩn vận hành, không phải tiện ích thêm

NHS England công bố tiêu chuẩn bảo trì, giám sát và quản lý vận hành cho hạ tầng lưu trữ: không
có giám sát hiệu quả thì sự cố chỉ lộ ra khi đã gây gián đoạn dịch vụ; giám sát chủ động giúp phát
hiện sớm lỗi, suy giảm hiệu năng và giới hạn dung lượng. Tiêu chuẩn yêu cầu định nghĩa chỉ số và
ngưỡng cần giám sát gồm sức khỏe hạ tầng, dung lượng và hiệu năng; cấu hình cảnh báo cho các điều
kiện có thể ảnh hưởng độ sẵn sàng; rà soát kết quả giám sát kèm phân tích xu hướng và hành động
phù hợp; ngưỡng cảnh báo phải tương xứng mức trọng yếu của hệ thống. Sổ tay dịch vụ số của NHS
đặt điểm tiêu chuẩn riêng về vận hành dịch vụ tin cậy: tối đa hóa thời gian hoạt động và tốc độ
phản hồi, có giám sát phù hợp kèm kế hoạch ứng phó tương xứng với tác động lên người dùng, và
giám sát cả kết quả đối với người dùng chứ không chỉ lỗi kỹ thuật. Ba bài học cho OpenHIS: một,
mỗi dịch vụ phải có chỉ số và ngưỡng định nghĩa trước, không có dịch vụ nào nằm ngoài giám sát
mà không ghi lý do; hai, cảnh báo phải gắn với tác động lên khám chữa bệnh, dịch vụ trọng yếu có
ngưỡng chặt hơn dịch vụ hành chính; ba, số liệu giám sát phải được rà soát theo xu hướng, cảnh
báo lặp lại là việc phải sửa gốc chứ không phải tắt cho yên. Khác biệt cần ghi rõ: đây là tiêu
chuẩn của NHS England cho hệ thống của họ, không phải luật Việt Nam; OpenHIS mượn cơ chế, còn
ngưỡng cụ thể là quyết định tự chọn ở mục 3.

### 2.2 TrakCare và HealthShare: giám sát hàng đợi tích hợp là năng lực lõi của lớp tích hợp

Tài liệu chính thức của InterSystems về giám sát khối lượng hoạt động trong IRIS và HealthShare
mô tả một kho thống kê tập trung cho lưu lượng thông điệp, bảng điều hành hiển thị tốc độ thông
điệp hiện tại và thời gian phản hồi của từng kênh tích hợp theo nhiều khoảng thời gian, dùng để
giám sát sức khỏe hệ thống khi thời gian xử lý hoặc kích thước hàng đợi tăng, và để chẩn đoán sự
cố hiện tại hoặc trong quá khứ. Tài liệu cũng cảnh báo thẳng việc thu thập thống kê trên hệ thống
lớn có thể ảnh hưởng CPU, dung lượng nhật ký và cơ sở dữ liệu, nên chỉ bật khi cần và phải đo tác
động. Cộng đồng nhà phát triển InterSystems ghi nhận thực tế vận hành quanh TrakCare: kênh ADT từ
hệ thống quản lý người bệnh TrakCare tới các hệ thống hạ nguồn có cảnh báo số lượng hàng đợi gửi
thư điện tử khi hàng đợi dồn ứ, và cơ chế cảnh báo có quản lý có chống trùng trong cửa sổ thời
gian. Đơn vị vận hành cho HealthShare mô tả cảnh báo thời gian thực theo ngưỡng cấu hình được cho
hàng đợi thông điệp lớn, lỗi kênh HL7, IHE và FHIR, mất kết nối bộ chuyển đổi, production bị
dừng, đăng nhập thất bại, cảnh báo dung lượng đĩa và đột biến CPU, gom về một bảng điều hành tập
trung. Bài học cho OpenHIS: hàng đợi tích hợp phải được giám sát theo tuổi của thông điệp già
nhất và tốc độ thoát, không chỉ đếm số lượng; cảnh báo phải chống trùng và chống nhiễu; và bản
thân việc giám sát phải nhẹ, không được làm chậm hệ thống đang phục vụ khám chữa bệnh.

### 2.3 Epic, Oracle Health, MEDITECH: giám sát thường là lớp quanh HIS lõi

Không nguồn công khai nào trong phạm vi nghiên cứu này cho thấy Epic, Oracle Health hay MEDITECH
công bố màn hình giám sát vận hành kèm ngưỡng cảnh báo ngay trong HIS lõi cho khách hàng tự xem.
Thay vào đó, thị trường quanh ba hãng này là lớp giám sát chuyên biệt: công cụ giám sát cơ sở dữ
liệu SQL Server cho môi trường Epic hiển thị tải và sức khỏe máy chủ cơ sở dữ liệu, cảnh báo theo
điều kiện tư vấn và dự báo dung lượng lưu trữ; đơn vị vận hành cho MEDITECH tương quan cảnh báo
ứng dụng MEDITECH với số liệu hạ tầng thời gian thực để biết chuyện gì đang xảy ra, vì sao và xử
lý ở đâu trước khi ảnh hưởng độ sẵn sàng; bệnh viện dùng MEDITECH triển khai thêm ứng dụng dự
phòng thời gian ngừng với bảng giám sát trạng thái báo cáo, độ trễ dữ liệu và cảnh báo tự động.
Một tình huống minh họa hạng C về Oracle Health mô tả kênh kết quả xét nghiệm ngừng lặng lẽ nhiều
giờ, chỉ phát hiện khi điều dưỡng gọi điện, và kênh viện phí suy giảm âm thầm làm thất thoát
doanh thu; con số trong tình huống là số của bên bán hàng, chưa xác minh văn bản gốc, nhưng mẫu
hỏng thì thật và phổ biến: kênh tích hợp chết lặng nguy hiểm hơn kênh chết ồn ào, vì không ai
biết dữ liệu đã ngừng chảy. Kết luận trung thực: OpenHIS đặt bảng giám sát trong web-base-web vì
cổng này đã giữ cơ cấu tổ chức, tài khoản và vai trò để phân quyền xem và tiếp nhận cảnh báo; đây
là quyết định kiến trúc của OpenHIS, không phải sao chép màn hình đã công bố của hãng nào.

### 2.4 VNPT HIS, Viettel HIS, FPT eHospital: liên thông có, bảng giám sát chưa thấy công bố

VNPT công bố VNPT HIS trên nền điện toán đám mây với trung tâm dữ liệu tiêu chuẩn Tier 3, liên
thông chia sẻ cơ sở dữ liệu giữa các bệnh viện và chia sẻ bệnh án điện tử theo chuẩn HL7; giải
pháp giám sát bệnh viện iHos của VNPT giám sát người bệnh và an ninh, không phải giám sát sức
khỏe dịch vụ HIS. Viettel Solutions công bố hệ sinh thái bệnh viện thông minh gồm HIS, LIS, PACS,
EMR và trục tích hợp liên thông các hệ thống theo chuẩn HL7, FHIR, kèm trung tâm điều hành y tế
Viettel HOC ở cấp hệ sinh thái liên thông từ trạm y tế tới bệnh viện. FPT IS công bố FPT
eHospital gồm HIS, LIS, RIS-PACS, EMR, quản trị hệ thống, liên kết hệ thống bảo hiểm, ngân hàng,
bệnh viện khác, Sở Y tế và Bộ Y tế. Cả ba đều có lớp liên thông và hạ tầng để giám sát, nhưng
không nguồn công khai nào trong phạm vi nghiên cứu này mô tả sổ đăng ký dịch vụ, ngưỡng cảnh báo
hàng đợi, tiếp nhận cảnh báo theo người trực hay báo cáo độ sẵn sàng theo tháng trong sản phẩm
HIS của họ. Khoảng trống đó là cơ hội phân biệt của OpenHIS khi bệnh viện hỏi hệ thống có tự biết
mình đang hỏng không, với điều kiện không suy diễn ngược rằng đối thủ đã có sẵn, và khi trình
diễn phải nói rõ đây là năng lực quản trị vận hành bổ sung.

### 2.5 Pattern bị loại bỏ

Các pattern sau bị loại bỏ, ghi rõ để vòng sau không đề xuất lại:

- **Chỉ một đèn xanh đỏ tổng cho toàn hệ thống** bị loại bỏ: đèn tổng che mất dịch vụ nào hỏng,
  khoa nào bị ảnh hưởng; trạng thái phải tách theo dịch vụ và phụ thuộc, kèm chữ, không dựa
  riêng vào màu.
- **Kiểm tra sống chỉ hỏi tiến trình còn chạy** bị loại bỏ: tiến trình sống mà cơ sở dữ liệu
  chết, hàng đợi ùn hoặc liên thông bảo hiểm ngừng thì khám chữa bệnh vẫn tắc; kiểm tra phải
  chạm tới phụ thuộc trọng yếu và đo độ trễ thật.
- **Cảnh báo mọi lần lỗi đơn lẻ** bị loại bỏ: báo động giả làm người trực tắt cảnh báo; phải có
  ngưỡng bền vững theo thời gian, chống trùng, chống nhiễu khi trạng thái dao động.
- **Tắt cảnh báo vô hạn hoặc tắt không ghi lý do** bị loại bỏ: im lặng cảnh báo phải có hạn, có
  lý do, có người chịu trách nhiệm và tự hết hạn, như đã chốt với gia hạn ở các vòng trước.
- **Tự động khởi động lại dịch vụ hoặc gửi lại hàng đợi khi có cảnh báo** bị loại bỏ ở giai đoạn
  đầu: hành động khắc phục tự động trên hệ thống đang khám chữa bệnh có thể nhân đôi dữ liệu
  viện phí, kết quả xét nghiệm; hệ thống chỉ phát hiện, cảnh báo và ghi bằng chứng, người trực
  quyết định khắc phục.
- **Đưa dữ liệu người bệnh vào nội dung cảnh báo, thư điện tử và tin nhắn** bị loại bỏ: cảnh báo
  chỉ chứa tên dịch vụ, chỉ số, ngưỡng và thời điểm; muốn xem chi tiết phải đăng nhập và qua
  phân quyền.
- **Bảng xếp hạng khoa hoặc cá nhân theo số cảnh báo để thi đua** bị loại bỏ: biến vận hành an
  toàn thành thi đua hình thức; chỉ hiển thị hàng đợi việc phải làm kèm người phụ trách và hạn.
- **Giám sát nặng làm chậm hệ thống chính** bị loại bỏ: đúng cảnh báo của InterSystems, thu thập
  số liệu phải có ngân sách tài nguyên, lấy mẫu và tổng hợp, không quét toàn bộ cơ sở dữ liệu
  mỗi phút.
- **Trí tuệ nhân tạo tự đóng cảnh báo, tự kết luận nguyên nhân gốc** bị loại bỏ: hệ thống gợi ý
  tương quan thời gian giữa các cảnh báo, nhưng kết luận nguyên nhân và đóng cảnh báo là việc
  của người trực.
- **Chặn khám chữa bệnh khi bảng giám sát mất dữ liệu** bị loại bỏ: mất số liệu giám sát là
  trạng thái Chưa có dữ liệu phải hiển thị rõ, không được biến thành rào cản chăm sóc người
  bệnh và không được hiển thị thành Bình thường.

## 3. Pháp lý Việt Nam và quyết định tự chọn

### 3.1 Khung pháp luật liên quan

- **Thông tư 54/2017/TT-BYT** ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám
  bệnh, chữa bệnh gồm 08 nhóm tiêu chí: hạ tầng, phần mềm quản lý điều hành, HIS, RIS-PACS, LIS,
  phi chức năng, bảo mật và an toàn thông tin, EMR. Trong nhóm phi chức năng có tiêu chí về cơ
  chế giám sát và cập nhật phần mềm, yêu cầu cung cấp công cụ vận hành, giám sát và cảnh báo hệ
  thống, cùng các tiêu chí kết nối, liên thông với hệ thống giám định bảo hiểm y tế và giữa HIS,
  LIS, PACS, EMR. Đây là căn cứ trực tiếp nhất cho vòng này: giám sát và cảnh báo là tiêu chí
  ứng dụng công nghệ thông tin của Bộ Y tế, không phải tính năng trang trí. Cần ghi rõ phần tiêu
  chí EMR của thông tư này đã được thay thế bởi quy định bệnh án điện tử mới hơn theo thông tin
  hạng B của VNPT, nội dung đó chưa xác minh văn bản gốc trong tài liệu này; vòng này không dựa
  vào phần EMR đó.
- **Luật An toàn thông tin mạng năm 2015**: Điều 21 phân loại cấp độ an toàn hệ thống thông tin,
  Điều 22 quy định nhiệm vụ bảo vệ hệ thống thông tin, Điều 23 quy định biện pháp bảo vệ, Điều
  24 quy định giám sát an toàn hệ thống thông tin. Giám sát vận hành trong vòng này là một phần
  của nhiệm vụ bảo vệ và giám sát đó ở lớp ứng dụng HIS, bổ sung cho giám sát an ninh mạng chứ
  không thay thế.
- **Nghị định 85/2016/NĐ-CP** về bảo đảm an toàn hệ thống thông tin theo cấp độ: Điều 4 đặt
  nguyên tắc bảo đảm an toàn thường xuyên, liên tục từ thiết kế, xây dựng, vận hành đến khi hủy
  bỏ; nghị định quy định tiêu chí, thẩm quyền, trình tự xác định cấp độ và trách nhiệm bảo đảm
  an toàn theo từng cấp độ. **Thông tư 12/2022/TT-BTTTT** hướng dẫn chi tiết nghị định này, gồm
  yêu cầu bảo đảm an toàn theo cấp độ, kiểm tra, đánh giá và chế độ báo cáo, trong đó nhật ký
  hệ thống là một yêu cầu kỹ thuật. Bảng giám sát phải xuất được bằng chứng vận hành phục vụ
  kiểm tra, đánh giá theo cấp độ mà cơ sở đã xác định, nhưng không tự xác định cấp độ thay cơ
  sở.
- **Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân**: số liệu giám sát chỉ gồm chỉ số kỹ thuật
  của dịch vụ, không chứa dữ liệu người bệnh; nhật ký lỗi hiển thị trên bảng giám sát phải che
  thông tin định danh, và quyền xem chi tiết lỗi phân theo vai trò quản trị. Sổ này dùng lại
  nguyên tắc tối thiểu hóa đã chốt ở vòng 81.
- **Luật Khám bệnh, chữa bệnh năm 2023**: khoản 2 Điều 60 buộc cơ sở thực hiện quy định về chuyên
  môn kỹ thuật và chịu trách nhiệm về kết quả khám bệnh, chữa bệnh; hệ thống thông tin ngừng
  hoạt động không được phát hiện kịp thời là rủi ro trực tiếp cho nghĩa vụ này, và báo cáo độ sẵn
  sàng là bằng chứng tổ chức để quản lý rủi ro đó, không phải nghĩa vụ phần mềm độc lập do luật
  đặt ra.

### 3.2 Quyết định tự chọn của senior, ghi rõ không phải quy định pháp luật

Pháp luật Việt Nam yêu cầu cơ chế giám sát, cảnh báo và bảo đảm an toàn liên tục, nhưng không
quy định chu kỳ kiểm tra sống, ngưỡng hàng đợi hay độ sẵn sàng tối thiểu của HIS. Các ngưỡng sau
là quyết định tự chọn của senior cho OpenHIS, cơ sở thật được cấu hình lại:

- **Phân loại dịch vụ**: mỗi dịch vụ đăng ký thuộc một trong ba mức trọng yếu, Trọng yếu gồm
  đăng nhập, tiếp nhận, khám bệnh, viện phí, dược, liên thông bảo hiểm y tế; Quan trọng gồm xét
  nghiệm, chẩn đoán hình ảnh, bệnh án điện tử; Thường gồm báo cáo, đào tạo, văn phòng. Dịch vụ
  không có người phụ trách thì không đăng ký được.
- **Chu kỳ kiểm tra sống**: 60 giây cho dịch vụ Trọng yếu, 5 phút cho dịch vụ Quan trọng và
  Thường; kiểm tra gồm điểm cuối sức khỏe, một truy vấn đọc nhẹ tới cơ sở dữ liệu và độ trễ phản
  hồi, không ghi dữ liệu, không dùng tài khoản người bệnh thật.
- **Ngưỡng cảnh báo mất kết nối**: 3 lần kiểm tra liên tiếp thất bại mới phát cảnh báo, tức tối
  đa 3 phút với dịch vụ Trọng yếu; một lần thành công sau đó không tự đóng cảnh báo mà chuyển
  sang chờ người trực xác nhận khôi phục.
- **Ngưỡng hàng đợi tích hợp**: tuổi thông điệp già nhất trên 15 phút là cảnh báo vàng, trên 60
  phút là cảnh báo đỏ; tỉ lệ thông điệp lỗi trên 2% trong 10 phút với tối thiểu 100 thông điệp
  là cảnh báo đỏ; kênh không có thông điệp nào trong giờ hành chính quá 2 giờ là cảnh báo chết
  lặng, trừ kênh đã khai báo lịch chạy theo đợt.
- **Ngưỡng tài nguyên**: dung lượng đĩa còn dưới 20% là cảnh báo vàng, dưới 10% là cảnh báo đỏ,
  kèm dự báo ngày đầy đĩa theo tốc độ tăng 7 ngày; kết nối cơ sở dữ liệu trên 80% giới hạn là
  cảnh báo vàng; độ trễ phản hồi p95 trên 2 giây trong 10 phút là cảnh báo vàng, trên 5 giây là
  cảnh báo đỏ.
- **Tiếp nhận và leo thang**: cảnh báo đỏ phải được người trực tiếp nhận trong 15 phút, quá hạn
  leo thang tới trưởng phòng công nghệ thông tin, quá hạn thêm 30 phút leo thang tới lãnh đạo
  phụ trách; cảnh báo vàng tiếp nhận trong 4 giờ làm việc. Im lặng cảnh báo tối đa 4 giờ, phải
  ghi lý do, hết hạn tự phát lại nếu điều kiện còn tồn tại.
- **Độ sẵn sàng mục tiêu**: tối thiểu 99,5% mỗi tháng cho dịch vụ Trọng yếu ngoài cửa sổ bảo trì
  có kế hoạch, tối thiểu 99% cho dịch vụ Quan trọng; cửa sổ bảo trì lấy từ vòng 74, không tự
  khai báo hồi tố để làm đẹp số liệu.
- **Lưu trữ số liệu**: số liệu thô giữ 90 ngày, số liệu tổng hợp theo giờ giữ 13 tháng để so
  sánh cùng kỳ; cảnh báo và lịch sử tiếp nhận giữ theo lịch lưu trữ vòng 72.
- **Chống nhiễu**: cảnh báo cùng dịch vụ, cùng điều kiện trong 30 phút gộp thành một; trạng thái
  dao động quá 5 lần trong 1 giờ chuyển thành cảnh báo dao động riêng thay vì phát từng lần.

## 4. Thiết kế áp mẫu 3

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, bảng và chữ trước, một màu xanh duy
nhất cho hành động chính, không thẻ nhiều màu, không biểu đồ trang trí, trạng thái không dựa
riêng vào màu mà luôn kèm chữ, tiếng Việt có dấu đầy đủ trên mọi nhãn, thông báo và báo cáo.

Bốn màn hình đề xuất, đều là bảng toàn màn hình có tìm kiếm không dấu, lọc theo mức trọng yếu,
trạng thái và người phụ trách:

- **Tổng quan vận hành**: số dịch vụ theo từng trạng thái, cảnh báo đỏ chưa tiếp nhận kèm thời
  gian chờ, hàng đợi tích hợp già nhất, đĩa sắp đầy nhất, độ sẵn sàng tháng hiện tại của dịch vụ
  Trọng yếu. Mọi con số bấm được để mở danh sách tương ứng, không hiển thị số không truy được
  tới danh sách.
- **Dịch vụ và phụ thuộc**: mỗi dòng một dịch vụ với mức trọng yếu, người phụ trách, trạng thái,
  lần kiểm tra gần nhất, độ trễ p95, tỉ lệ lỗi, phụ thuộc trực tiếp và dịch vụ bị ảnh hưởng khi
  dịch vụ này hỏng. Mở một dịch vụ thấy lịch sử trạng thái 90 ngày, các cảnh báo liên quan và
  cửa sổ bảo trì sắp tới từ vòng 74.
- **Hàng đợi tích hợp**: mỗi dòng một kênh HL7, FHIR hoặc liên thông bảo hiểm y tế với chiều gửi
  nhận, số thông điệp chờ, tuổi thông điệp già nhất, tốc độ thoát, tỉ lệ lỗi, lần thông điệp
  cuối cùng và trạng thái chết lặng. Chi tiết lỗi chỉ hiển thị mã lỗi và thời điểm, không hiển
  thị nội dung thông điệp chứa dữ liệu người bệnh.
- **Cảnh báo và ngưỡng**: hàng đợi cảnh báo theo trạng thái tiếp nhận, cấu hình ngưỡng theo dịch
  vụ và mức trọng yếu, lịch sử im lặng cảnh báo kèm lý do, báo cáo độ sẵn sàng theo tháng xuất
  phục vụ kiểm tra ứng dụng công nghệ thông tin và an toàn hệ thống thông tin theo cấp độ.

Trạng thái dịch vụ dùng đúng năm nhãn chữ: Bình thường, Suy giảm, Mất kết nối, Bảo trì có kế
hoạch, Chưa có dữ liệu. Trạng thái cảnh báo dùng năm nhãn: Mới, Đã tiếp nhận, Đang xử lý, Đã im
lặng có hạn, Đã đóng. Trường bắt buộc của một dịch vụ đăng ký: tên dịch vụ duy nhất, mức trọng
yếu, người phụ trách, điểm cuối kiểm tra hoặc nguồn số liệu, chu kỳ kiểm tra, ngưỡng cảnh báo,
phụ thuộc trực tiếp; thiếu một trường thì không kích hoạt giám sát được. Điểm kiểm tra sống công
khai chỉ trả trạng thái tối thiểu như hiện tại, chi tiết số liệu chỉ sau đăng nhập và phân quyền
quản trị, không lộ phiên bản, địa chỉ nội bộ hay thông tin cơ sở dữ liệu ra ngoài.

## 5. Đề xuất P0–P2 đo được

### P0 — sổ đăng ký dịch vụ và cảnh báo mất kết nối, làm trước

- Sổ đăng ký dịch vụ và phụ thuộc với mức trọng yếu, người phụ trách, chu kỳ kiểm tra 60 giây và
  5 phút theo mục 3; tiêu chí đạt: 100% cổng và API đang chạy của OpenHIS có dòng đăng ký, số
  dịch vụ Trọng yếu không có người phụ trách bằng 0.
- Kiểm tra sống chạm phụ thuộc trọng yếu và đo độ trễ, trạng thái năm nhãn ở mục 4; tiêu chí
  đạt: tắt thử một dịch vụ phụ thuộc trong môi trường kiểm thử thì trạng thái chuyển Mất kết nối
  và cảnh báo phát trong tối đa 3 phút, khôi phục thì cảnh báo chờ xác nhận chứ không tự đóng.
- Cảnh báo đỏ tiếp nhận trong 15 phút, leo thang 30 phút, im lặng tối đa 4 giờ có lý do, chống
  trùng 30 phút; tiêu chí đạt: kiểm thử cho thấy im lặng quá 4 giờ hoặc không lý do bị chặn
  100% trường hợp, cảnh báo trùng trong 30 phút gộp thành một trong 100% trường hợp.
- Trạng thái Chưa có dữ liệu hiển thị rõ khi mất số liệu giám sát, không hiển thị thành Bình
  thường; tiêu chí đạt: ngắt nguồn số liệu kiểm thử thì 100% dịch vụ liên quan chuyển Chưa có
  dữ liệu trong tối đa 2 chu kỳ kiểm tra.

### P1 — hàng đợi tích hợp, tài nguyên và báo cáo độ sẵn sàng

- Giám sát hàng đợi HL7, FHIR và liên thông bảo hiểm y tế theo tuổi thông điệp già nhất 15 phút
  và 60 phút, tỉ lệ lỗi trên 2%, chết lặng quá 2 giờ trong giờ hành chính; tiêu chí đạt: kênh
  ùn giả lập phát cảnh báo đúng ngưỡng trong 100% trường hợp kiểm thử, nội dung cảnh báo chứa dữ
  liệu người bệnh bằng 0 khi rà soát mẫu.
- Giám sát dung lượng đĩa 20% và 10% kèm dự báo ngày đầy, kết nối cơ sở dữ liệu 80%, độ trễ p95
  2 giây và 5 giây; tiêu chí đạt: cảnh báo tài nguyên phát trước khi đầy đĩa tối thiểu 7 ngày
  trong kịch bản tăng trưởng giả lập, số liệu giám sát làm tăng tải CPU máy chủ tối đa 2% khi đo
  đối chứng.
- Báo cáo độ sẵn sàng theo tháng, mục tiêu tối thiểu 99,5% dịch vụ Trọng yếu và tối thiểu 99%
  dịch vụ Quan trọng ngoài bảo trì có kế hoạch; tiêu chí đạt: báo cáo xuất trong tối đa 10 giây
  với 13 tháng số liệu tổng hợp, số liệu khớp lịch sử trạng thái 100% khi đối chiếu mẫu, cửa sổ
  bảo trì khai báo hồi tố bị chặn 100% trường hợp.

### P2 — nâng cao sau khi P0 và P1 ổn định

- Tương quan cảnh báo theo phụ thuộc: khi dịch vụ gốc hỏng, cảnh báo của dịch vụ phụ thuộc gộp
  dưới một cảnh báo gốc kèm danh sách bị ảnh hưởng; tiêu chí đạt: giảm tối thiểu 50% số cảnh báo
  phát ra trong kịch bản hỏng một dịch vụ gốc, không mất cảnh báo đỏ nào của dịch vụ Trọng yếu.
- Dự báo dung lượng và xu hướng độ trễ theo tuần, cảnh báo sớm khi xu hướng chạm ngưỡng trong
  30 ngày; tiêu chí đạt: dự báo ngày đầy đĩa sai lệch tối đa 20% khi đối chiếu 3 tháng vận hành
  thử, tỉ lệ cảnh báo dự báo sai tối đa 10%.
- Kiểm tra tổng hợp hành trình người dùng không dùng dữ liệu người bệnh thật, như đăng nhập tài
  khoản kiểm tra và tra cứu danh mục; tiêu chí đạt: hành trình kiểm tra chạy tối thiểu mỗi 5
  phút, tài khoản kiểm tra không có quyền ghi dữ liệu chuyên môn trong 100% kiểm thử phân quyền,
  phát hiện suy giảm trước phiếu bàn hỗ trợ trong tối thiểu 90% sự cố giả lập.

## 6. Rủi ro, giới hạn và phê duyệt của senior

Rủi ro lớn nhất là mệt mỏi cảnh báo: ngưỡng quá nhạy làm người trực bỏ qua cảnh báo thật. Giảm
thiểu bằng ngưỡng bền vững 3 lần kiểm tra, chống trùng 30 phút, cảnh báo dao động riêng và rà
soát hằng tháng các cảnh báo lặp lại nhất để sửa gốc hoặc chỉnh ngưỡng có ghi lý do. Rủi ro thứ
hai là bảng giám sát tạo cảm giác an toàn giả khi số liệu đã cũ; giảm thiểu bằng trạng thái Chưa
có dữ liệu bắt buộc và hiển thị thời điểm số liệu gần nhất trên mọi màn hình. Rủi ro thứ ba là
rò rỉ thông tin qua cảnh báo và điểm kiểm tra công khai; giảm thiểu bằng nội dung cảnh báo chỉ
chứa chỉ số kỹ thuật, điểm công khai tối thiểu và phân quyền xem chi tiết. Rủi ro thứ tư là giám
sát làm chậm hệ thống chính trên máy chủ hạn chế của bệnh viện; giảm thiểu bằng ngân sách tài
nguyên, lấy mẫu, tổng hợp theo giờ và đo đối chứng ở P1. Giới hạn còn lại: vòng này không tự
khắc phục, không thay giám sát an ninh mạng và ứng phó sự cố vòng 79, không thay sao lưu vòng 63,
và mọi ngưỡng đều là quyết định tự chọn cần cơ sở thật xác nhận khi triển khai.

**Phê duyệt cấu trúc của senior**: Senior tự phê duyệt cấu trúc bốn màn hình Tổng quan vận hành,
Dịch vụ và phụ thuộc, Hàng đợi tích hợp, Cảnh báo và ngưỡng theo mẫu 3, năm trạng thái dịch vụ,
năm trạng thái cảnh báo, chu kỳ kiểm tra 60 giây và 5 phút, ngưỡng hàng đợi 15 phút và 60 phút,
tiếp nhận cảnh báo đỏ trong 15 phút, độ sẵn sàng tối thiểu 99,5% cho dịch vụ Trọng yếu, cùng thứ
tự P0, P1, P2 ở mục 5. Lý do phê duyệt: chủ đề chưa trùng vòng 54–84, bám tiêu chí cơ chế giám
sát và cảnh báo hệ thống của Thông tư 54/2017/TT-BYT, nhiệm vụ giám sát an toàn hệ thống thông
tin tại Điều 24 Luật An toàn thông tin mạng năm 2015 và nguyên tắc bảo đảm an toàn thường xuyên,
liên tục của Nghị định 85/2016/NĐ-CP, học cơ chế ngưỡng và xu hướng của NHS, giám sát hàng đợi
của InterSystems HealthShare, không bịa năng lực của Epic, Oracle Health, MEDITECH, TrakCare,
VNPT HIS, Viettel HIS hay FPT eHospital, và mọi chỉ số đều đo được bằng kiểm thử hoặc báo cáo vận
hành.

## 7. Nguồn tham khảo phân hạng

Hạng A:

- Thông tư 54/2017/TT-BYT ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh,
  chữa bệnh, 08 nhóm tiêu chí và tiêu chí cơ chế giám sát, cảnh báo phần mềm:
  https://diendan.bvkhanhhoi.vn/library/ReadPdf/pdfdata/a6141e57901222deda4baf7a4b732c44.pdf
- Luật An toàn thông tin mạng năm 2015, Điều 21, Điều 22, Điều 23, Điều 24.
- Nghị định 85/2016/NĐ-CP về bảo đảm an toàn hệ thống thông tin theo cấp độ, Điều 4:
  https://vplsdms.vn/upload/post/ND_85_2016_ND_CP.pdf
- Thông tư 12/2022/TT-BTTTT hướng dẫn Nghị định 85/2016/NĐ-CP:
  https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2022/8/37720/41597-1-2022705-70612-2022-tt-btttt.pdf
- NHS England, tiêu chuẩn bảo trì, giám sát và quản lý vận hành hạ tầng:
  https://digital.nhs.uk/services/cloud-centre-of-excellence/infrastructure-centre-of-excellence/standards-policy-and-architecture/infrastructure-hosting-standards-for-the-nhs/maintenance-monitoring-and-operational-management%E2%80%AF
- NHS digital service manual, điểm tiêu chuẩn 14 về vận hành dịch vụ tin cậy:
  https://service-manual.nhs.uk/standards-and-technology/service-standard-points/14-operate-a-reliable-service
- InterSystems, tài liệu giám sát khối lượng hoạt động tích hợp:
  https://docs.intersystems.com/supplychain20241/csp/docbook/DocBook.UI.Page.cls?KEY=EMONITOR_activity

Hạng B:

- VNPT, hệ sinh thái VNPT-HIS, trung tâm dữ liệu Tier 3 và liên thông HL7:
  https://hanoi.vnpt.vn/portal/web/tintuc_chitiet.asp?news_id=6578
- VNPT, 8 nhóm tiêu chí bệnh viện thông minh theo Thông tư 54/2017/TT-BYT, phần EMR chưa xác
  minh văn bản gốc: https://vnpt.vn/doanh-nghiep/tu-van/tieu-chi-benh-vien-thong-minh.html
- Viettel Solutions, hệ sinh thái bệnh viện thông minh và trục tích hợp HL7, FHIR:
  https://solutions.viettel.vn/en/thong-nhat-hospital-cooperates-with-viettel-group-to-deploy-the-smart-hospital-solution-ecosystem
- FPT IS, FPT eHospital 2.0+: https://fpt-is.com/en/ehospital-2-0/
- Đơn vị vận hành giám sát HealthShare, cảnh báo hàng đợi và lỗi kênh tích hợp:
  https://www.j2interactive.com/wp-content/uploads/j2expertiseopsmon.pdf
- Đơn vị vận hành cho MEDITECH, tương quan cảnh báo ứng dụng với hạ tầng:
  https://gocloudwave.com/cloudwave-ehr-insights-for-meditech-data-sheet/

Hạng C:

- Công cụ giám sát cơ sở dữ liệu cho môi trường Epic của bên thứ ba:
  https://www.solarwinds.com/sql-sentry/use-cases/epic
- Tình huống minh họa kênh tích hợp Oracle Health ngừng lặng lẽ, số liệu của bên bán hàng, chưa
  xác minh văn bản gốc: https://multishoring.com/use-cases/the-interface-that-went-dark/
- Cộng đồng nhà phát triển InterSystems, cảnh báo số lượng hàng đợi quanh TrakCare:
  https://community.intersystems.com/post/enhanced-monitor-manager
- Phân tích thứ cấp so sánh HIS Việt Nam, Viettel HIS, VNPT HIS, FPT eHospital:
  https://medicrm.vn/tin-tuc/phan-mem-quan-ly-benh-vien-his/
