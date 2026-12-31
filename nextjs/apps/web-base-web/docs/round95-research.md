# Nghiên cứu vòng 95 — web-base-web: quản trị danh mục thuốc và vật tư y tế nền tảng, từ hoạt chất đến mặt hàng kê đơn được, phê duyệt thêm và loại khỏi danh mục bệnh viện, cảnh báo trùng hoạt chất và tên nhìn giống nhau, mã dùng chung và điều kiện thanh toán bảo hiểm y tế

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 95 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không thêm hay loại mặt hàng thuốc, vật
> tư thật nào và không thay quyết định của hội đồng thuốc và điều trị của bệnh viện thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, tài khoản, vai trò, phân quyền, danh mục; vòng này đặt quản trị danh mục thuốc và vật tư y tế tại đây vì đây là dữ liệu nền dùng chung cho kê đơn, kho dược, thanh toán và liên thông bảo hiểm y tế ở mọi cổng lâm sàng |
| Nền mã nguồn | `4c8761959` |
| Nhánh nghiên cứu | `dot-r95-baseweb-research` (worktree `~/workspace/wt-r95-research`) |
| Chủ đề vòng này | Quản trị danh mục thuốc và vật tư y tế nền tảng: phân tầng hoạt chất — thuốc kê đơn được — mặt hàng đóng gói cấp phát, đề xuất thêm, thay thế và loại khỏi danh mục bệnh viện có phê duyệt, phát hiện trùng hoạt chất cùng hàm lượng và dạng bào chế, cảnh báo tên nhìn giống nhau nghe giống nhau, theo dõi hạn số đăng ký lưu hành, gắn mã dùng chung của Bộ Y tế và điều kiện, tỷ lệ thanh toán bảo hiểm y tế theo thời gian hiệu lực, và chỉ số chất lượng danh mục đo được |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–94. Đã đối chiếu danh sách chủ đề tiền nhiệm trong
`docs/round*-research.md`: quản trị hệ thống và phân quyền, nhập và xuất Excel an toàn, chứng
nhận quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị, ánh xạ mã chuẩn,
phê duyệt hai người (maker-checker), hiệu năng danh mục lớn và tìm không dấu, khóa API, phân cấp
danh mục đa cơ sở, mật khẩu và xác thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm
phong pháp lý, truy cập khẩn cấp phá kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực, đào tạo và giấy phép hành nghề, hộp thư công việc quản trị kèm SLA,
kiểm soát truy cập theo ca trực và bàn giao ca điện tử, ứng phó sự cố an ninh mạng, quản lý nhà
cung cấp và bên thứ ba, sổ đăng ký hoạt động xử lý dữ liệu cá nhân, chất lượng dữ liệu danh mục
nền và điểm sẵn sàng liên thông BHYT, vòng đời chứng thư số và chữ ký số, vòng đời chính sách
nội bộ và xác nhận đã đọc, giám sát sức khỏe vận hành, bật/tắt tính năng theo cơ sở, môi trường
đào tạo giả lập, vận hành liên tục khi HIS gián đoạn, quản trị hệ thống trí tuệ nhân tạo, vòng đời trang thiết bị y tế và tài sản, sao lưu khôi phục toàn hệ thống và diễn tập RPO/RTO, quản trị
vận hành tích hợp liên hệ thống HIS kèm hàng đợi thông điệp lỗi, quản trị sự cố y khoa và học
tập an toàn người bệnh, quản trị định danh người bệnh và hợp nhất hồ sơ trùng. Các vòng đó trả
lời ai được vào hệ thống, danh mục nền đúng chưa, hệ thống hỏng thì khôi phục thế nào. Vòng 95
trả lời câu hỏi khác: một mặt hàng thuốc hay vật tư phải qua cổng kiểm soát nào mới được xuất
hiện trên màn hình kê đơn của mọi bác sĩ, ai quyết định nó thuộc danh mục bệnh viện, và khi số
đăng ký hết hạn, hoạt chất bị loại khỏi danh mục thanh toán hay nhà sản xuất đổi quy cách đóng
gói thì hệ thống phát hiện bằng cách nào trước khi đơn thuốc và hồ sơ thanh toán sai hàng loạt.

Cần phân biệt rõ với các vòng gần nhất, vì đây là chủ đề dễ bị coi là đã làm. Ánh xạ mã chuẩn
vòng 64 nối mã địa phương sang mã dùng chung của danh mục nói chung; vòng này quản trị chính
thực thể thuốc và vật tư mà mã đó gắn vào, gồm hoạt chất, hàm lượng, dạng bào chế, đơn vị chuyển
đổi và điều kiện thanh toán, nơi một dòng danh mục sai sẽ nhân lên mọi đơn thuốc và mọi hồ sơ
thanh toán bảo hiểm y tế. Phiên bản danh mục theo thời gian hiệu lực vòng 75 là cơ chế chung;
vòng này áp cơ chế đó vào thay đổi có căn cứ pháp lý cụ thể như thông tư danh mục thuốc bảo
hiểm y tế mới có hiệu lực. Chất lượng dữ liệu danh mục nền vòng 82 đo điểm sẵn sàng liên thông
tổng thể; vòng này định nghĩa kiểm tra chuyên ngành dược: trùng hoạt chất, tên nhìn giống nhau
nghe giống nhau, thiếu hệ số chuyển đổi đơn vị, số đăng ký hết hạn. Vòng đời trang thiết bị y tế
vòng 90 quản trị từng thiết bị cụ thể có số sê-ri, bảo trì và kiểm định; vòng này quản trị mặt
hàng vật tư tiêu hao và cấy ghép ở tầng danh mục, không quản trị từng chiếc thiết bị. Nhập và
xuất Excel an toàn vòng 61 là đường nạp dữ liệu; vòng này là cổng phê duyệt mà dữ liệu nạp vào
phải đi qua trước khi kê đơn được.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — cơ quan nhà nước, tổ chức chuẩn và tài liệu chính thức của hãng: NHS Business
  Services Authority về từ điển thuốc và thiết bị dm+d, InterSystems về TrakCare Medication
  Management và TrakCare Pharmacy, văn bản Bộ Y tế về bộ mã danh mục dùng chung và các thông tư
  danh mục thuốc, vật tư y tế thuộc phạm vi thanh toán bảo hiểm y tế.
- **Hạng B** — tài liệu bệnh viện triển khai, hiệp hội chuyên ngành và trang sản phẩm chính thức
  của hãng Việt Nam: VNPT HIS, VNPT Home & Clinic về quản lý dược vật tư và danh mục thuốc,
  tài liệu đào tạo dược sĩ tin học về cấu trúc danh mục thuốc trong Epic Willow và Oracle Health
  PharmNet qua nguồn thứ cấp có nêu rõ giới hạn.
- **Hạng C** — bài tổng hợp, so sánh sản phẩm và blog chuyên ngành: chỉ dùng để gợi ý câu hỏi
  kiểm chứng, không dùng làm căn cứ khẳng định tính năng của Epic, Oracle Health, MEDITECH,
  Viettel HIS hay FPT.eHospital khi hãng không công bố công khai chi tiết quản trị danh mục.

Giới hạn trung thực: Epic, Oracle Health và MEDITECH không công bố công khai toàn bộ màn hình
quản trị danh mục thuốc nội bộ; phần mô tả các hệ này dựa trên tài liệu đào tạo và nguồn thứ cấp
được ghi rõ, không suy diễn thành khẳng định về mọi phiên bản triển khai. VNPT, Viettel và FPT
công bố phân hệ quản lý dược, vật tư ở mức giới thiệu sản phẩm; chi tiết quy trình phê duyệt thêm
thuốc vào danh mục bệnh viện trong từng sản phẩm chưa xác minh văn bản gốc nên không bịa thành khẳng định. Các ngưỡng thời gian và tỷ lệ trong tài liệu này là quyết định tự chọn của senior
cho OpenHIS, không phải quy định pháp luật, trừ khi ghi rõ căn cứ văn bản.

## 2. Hệ thống quốc tế thật: danh mục thuốc là cấu trúc phân tầng, không phải một bảng phẳng

### 2.1 NHS dm+d: năm tầng từ hoạt chất đến gói sản phẩm thật, cập nhật hằng tuần

Từ điển thuốc và thiết bị của NHS (Dictionary of Medicines and Devices, dm+d) là chuẩn được công
nhận SCCI0052 để định danh duy nhất thông tin thuốc và thiết bị y tế dùng trong chăm sóc người
bệnh giữa các hệ thống công nghệ thông tin lâm sàng, do NHS Business Services Authority biên
soạn và duy trì cùng NHS England, làm mới hằng tuần, chứa thông tin sản phẩm của hơn 700 nhà
cung cấp và nhà bán buôn, gồm mức hoàn trả theo biểu giá thuốc, tình trạng sẵn có, giá, mã
SNOMED CT, mã British National Formulary và mã vạch thương mại toàn cầu GTIN. Mô hình dm+d có
năm thành phần ở các mức chi tiết khác nhau: thực thể điều trị ảo (hoạt chất), sản phẩm thuốc ảo
(hoạt chất kèm hàm lượng và dạng bào chế, là mức kê đơn theo tên chung), sản phẩm thuốc thật
(của một nhà sản xuất cụ thể), và hai mức gói tương ứng ảo và thật. Ủy ban nội dung chịu trách
nhiệm về nội dung, chính sách biên tập và phê duyệt thay đổi lớn. Bài học cho OpenHIS không phải
sao chép dm+d, mà là nguyên tắc phân tầng: bác sĩ kê đơn ở tầng hoạt chất và hàm lượng, khoa
dược cấp phát ở tầng sản phẩm thật và gói đóng, thanh toán ở tầng mã dùng chung; gộp ba tầng vào
một dòng phẳng khiến thay nhà sản xuất là phải sửa cả y lệnh mẫu và lịch sử kê đơn.

### 2.2 Epic Willow và Oracle Health PharmNet: mặt hàng kê đơn được tách khỏi mặt hàng cấp phát

Qua tài liệu đào tạo dược sĩ tin học và nguồn thứ cấp, Epic Willow tách hồ sơ thuốc kê đơn được
khỏi mặt hàng thực tế cấp phát: danh mục thuốc của bệnh viện (formulary) là danh sách mặt hàng
được phép kê, danh sách thuốc của khoa dược trung tâm quyết định mã sản phẩm đóng gói nào được
cấp phát từ kho nào, và một thuốc ngoài danh mục sẽ bị đánh dấu để dược sĩ xử lý thay vì lặng lẽ
cấp phát. Cấu trúc một mặt hàng phải được xây dựng đầy đủ: hoạt chất và hàm lượng, đơn vị liều
khoa học, đường dùng mặc định, nồng độ chuẩn cho truyền tĩnh mạch, hướng dẫn dùng và quy tắc hỗ
trợ quyết định lâm sàng đi kèm. Oracle Health PharmNet theo cùng nguyên tắc: danh mục thuốc dùng
chung toàn hệ thống bệnh viện, ghi lý do khi ghi đè ngoài danh mục và kiểm toán quyết định cấp
phát. Điểm chung đáng học: thêm một thuốc vào danh mục là một công việc xây dựng có kiểm tra
chéo của dược sĩ tin học, không phải thêm một dòng vào bảng giá; và thuốc ngoài danh mục là trạng
thái nhìn thấy được, có quy trình, không phải lỗi nhập liệu.

### 2.3 MEDITECH Expanse Pharmacy và TrakCare: tuân thủ danh mục đo được, kê theo tên chung và tên thương mại

MEDITECH Expanse Pharmacy tích hợp quy trình danh mục thuốc với đặt y lệnh, thẩm định của dược
sĩ và cấp phát trong cùng hồ sơ điện tử, giữ trạng thái nhất quán từ y lệnh đến cấp phát.
InterSystems TrakCare Medication Management công bố quản trị danh mục thuốc, thúc đẩy tuân thủ
danh mục, kiểm soát và theo dõi thuốc phân loại đặc biệt, kê đơn theo tên thương mại và tên chung
ở nhiều mức chi tiết, đặt theo danh sách ưa thích, bộ y lệnh và sơ đồ phân loại; TrakCare
Pharmacy hỗ trợ thẩm định đơn, hàng đợi đơn ưu tiên, cấp phát đúng ý định lâm sàng và quản trị
danh mục, còn TrakCare Pharmacy Stock quản lý tồn kho mặt hàng cho một hay nhiều kho dược. Bài
học: tuân thủ danh mục là chỉ số đo được (tỷ lệ y lệnh ngoài danh mục, thời gian xử lý đề xuất
ngoài danh mục), và kê theo tên chung là mặc định an toàn, tên thương mại là thuộc tính của sản
phẩm thật chứ không phải khóa chính của danh mục.

### 2.4 Tên nhìn giống nhau nghe giống nhau và trùng hoạt chất: kiểm tra lúc thêm vào danh mục

Thực hành an toàn thuốc quốc tế coi cặp tên thuốc nhìn giống nhau nghe giống nhau (look-alike
sound-alike) và trùng hoạt chất trong cùng đơn là rủi ro phải chặn ở tầng danh mục trước khi tới
tầng kê đơn: khi thêm mặt hàng mới, hệ thống đối chiếu tên chung, tên thương mại và cách viết tắt
với toàn bộ danh mục hiện hành, cảnh báo cặp dễ nhầm và yêu cầu biện pháp phân biệt như viết hoa
phần khác biệt của tên, tách vị trí lưu trữ và ghi chú cảnh báo hiện tại màn hình kê đơn. Tương
tự, hai mặt hàng cùng hoạt chất, cùng hàm lượng, cùng dạng bào chế nhưng khác nhà sản xuất phải
được nhận diện là cùng một thuốc kê đơn được với nhiều sản phẩm thật, tránh bác sĩ thấy hai dòng
trùng nhau và chọn nhầm dòng đã hết hàng hoặc hết hạn số đăng ký.

## 3. Hệ thống Việt Nam thật: phân hệ dược vật tư đã có, quản trị danh mục chưa thấy công bố chi tiết

VNPT HIS công bố đầy đủ tính năng nghiệp vụ gồm quản lý dược vật tư, công tác dược và quản lý
cấp thuốc trong bệnh viện, xây dựng trên quy định của Bộ Y tế và Bảo hiểm xã hội Việt Nam, hỗ
trợ liên thông thanh toán bảo hiểm y tế; sản phẩm VNPT Home & Clinic cho phòng khám công bố nhập
kho theo số lô, hạn dùng, đơn giá và thuế giá trị gia tăng, cấp phát theo đơn trừ tồn tự động,
quản trị danh mục dịch vụ, danh mục thuốc và giá, cùng liên thông đơn thuốc quốc gia. Điều này
xác nhận mặt bằng thị trường Việt Nam: danh mục thuốc gắn với kho theo lô và hạn dùng, giá và
liên thông đơn thuốc là kỳ vọng tối thiểu, không phải tính năng cao cấp.

Viettel HIS và FPT.eHospital đều có phân hệ dược và vật tư trong các giới thiệu sản phẩm công
khai, nhưng chi tiết quy trình phê duyệt thêm, loại thuốc khỏi danh mục bệnh viện, kiểm tra trùng
hoạt chất hay cảnh báo tên nhìn giống nhau trong từng sản phẩm không công bố công khai ở mức đủ
để khẳng định; tài liệu này ghi nhận giới hạn đó, không suy diễn và chưa xác minh văn bản gốc của
từng hãng. Khoảng trống thị trường nằm ở quản trị: phần lớn hệ thống mạnh ở nhập, xuất, tồn và
cấp phát, trong khi cổng kiểm soát trước khi một mặt hàng được kê đơn, rà soát định kỳ danh mục
bệnh viện và đo tuân thủ danh mục ít được công bố như một quy trình có chủ sở hữu rõ ràng.

## 4. Pháp lý Việt Nam liên quan và quyết định tự chọn đo được

- **Luật Dược số 105/2016/QH13 ngày 06/04/2016** là căn cứ gốc về đăng ký lưu hành thuốc: một mặt
  hàng thuốc trong danh mục phải gắn với giấy đăng ký lưu hành còn hiệu lực, số đăng ký là thuộc
  tính pháp lý của sản phẩm thật, hết hạn hoặc bị thu hồi thì mặt hàng không còn được kê và cấp
  phát như bình thường.
- **Thông tư 19/2018/TT-BYT ngày 30/08/2018, hiệu lực từ 15/10/2018** ban hành danh mục thuốc
  thiết yếu: thuốc hóa dược và sinh phẩm ghi theo tên chung quốc tế của hoạt chất hoặc hỗn hợp
  hoạt chất, không ghi tên riêng của thuốc. Đây là căn cứ pháp lý Việt Nam cho nguyên tắc kê theo
  tên chung ở tầng danh mục bệnh viện.
- **Thông tư 20/2022/TT-BYT ngày 31/12/2022, hiệu lực từ 01/03/2023** ban hành danh mục và tỷ lệ,
  điều kiện thanh toán đối với thuốc hóa dược, sinh phẩm, thuốc phóng xạ và chất đánh dấu thuộc
  phạm vi được hưởng của người tham gia bảo hiểm y tế, thay thế Thông tư 30/2018/TT-BYT, gồm
  1.037 hoạt chất và phối hợp hoạt chất xếp trong 27 nhóm lớn theo tác dụng điều trị ATC; được
  sửa đổi, bổ sung bởi Thông tư 37/2024/TT-BYT ngày 16/11/2024 về nguyên tắc, tiêu chí xây dựng,
  cập nhật danh mục và hướng dẫn thanh toán, hiệu lực từ 01/01/2025. Hệ quả thiết kế: điều kiện
  và tỷ lệ thanh toán gắn ở tầng hoạt chất kèm đường dùng và hạng bệnh viện, có thời gian hiệu
  lực, không phải một cờ bảo hiểm y tế đúng sai gắn cứng vào mặt hàng.
- **Thông tư 04/2017/TT-BYT ngày 14/04/2017, hiệu lực từ 01/06/2017** ban hành danh mục và tỷ lệ,
  điều kiện thanh toán đối với vật tư y tế thuộc phạm vi được hưởng của người tham gia bảo hiểm y
  tế, gồm vật tư tiêu hao, vật liệu thay thế, vật liệu cấy ghép, vật tư thay thế nhân tạo và dụng
  cụ chuyên môn; được sửa đổi, bổ sung bởi Thông tư 24/2025/TT-BYT ngày 30/06/2025, hiệu lực từ 01/09/2025. Vật tư đã tính chi phí vào giá dịch vụ kỹ thuật thì quỹ bảo hiểm y tế không thanh
  toán riêng, nên danh mục vật tư phải ghi rõ thuộc tính đã gồm trong giá dịch vụ hay thanh toán
  riêng.
- **Quyết định 7603/QĐ-BYT ngày 25/12/2018** ban hành bộ mã danh mục dùng chung áp dụng trong
  quản lý khám bệnh, chữa bệnh và thanh toán bảo hiểm y tế, phiên bản số 6, gồm 11 danh mục,
  trong đó có danh mục mã thuốc tân dược, danh mục mã thuốc và vị thuốc y học cổ truyền, danh
  mục mã vật tư y tế và danh mục mã máu, chế phẩm máu; bộ mã là dữ liệu đầu vào trong phần mềm
  để cơ sở khám bệnh, chữa bệnh và cơ quan bảo hiểm xã hội liên thông trên phạm vi toàn quốc.
  Mọi mặt hàng thuốc, vật tư thanh toán bảo hiểm y tế phải mang mã dùng chung tương ứng, thiếu
  mã là hồ sơ thanh toán bị trả lại.
- **Thông tư 52/2017/TT-BYT** quy định đơn thuốc và kê đơn thuốc hóa dược, sinh phẩm trong điều
  trị ngoại trú, là căn cứ cho yêu cầu tên thuốc, hàm lượng, số lượng và hướng dẫn dùng trên đơn
  phải lấy từ danh mục chuẩn, không gõ tự do.

Quyết định tự chọn của senior, đo được và không phải quy định pháp luật: đề xuất thêm mặt hàng
mới vào danh mục bệnh viện được thẩm định tối đa 5 ngày làm việc, đề xuất khẩn cấp vì thiếu
thuốc thay thế tối đa 1 ngày làm việc; cảnh báo số đăng ký lưu hành sắp hết hạn trước 90 ngày và
30 ngày, mặt hàng hết hạn tự chuyển trạng thái không kê đơn được vào ngày hết hạn; rà soát toàn
bộ danh mục bệnh viện mỗi 6 tháng để loại mặt hàng không còn dùng, hết hạn hoặc bị loại khỏi
danh mục thanh toán; mặt hàng không phát sinh kê đơn hay cấp phát trong 12 tháng liên tục bị đưa
vào hàng đợi xem xét loại khỏi danh mục. Các ngưỡng này ghi rõ là quyết định tự chọn để bệnh viện
thật điều chỉnh theo quy chế hội đồng thuốc và điều trị của mình.

## 5. Hiện trạng thật của web-base-web đối với chủ đề này

Đã có thật: màn hình danh mục thuốc tại `/danh-muc-thuoc` đọc và ghi dữ liệu thật qua thao tác
`SysMedicine_GetGridJson`, `SysMedicine_GetFormJson` và `SysMedicine_SubmitForm` của hệ thống
gốc, với các trường mã thuốc, tên thuốc, tên thương mại, dạng bào chế, quy cách, nhà sản xuất,
đơn vị đóng gói, đơn vị liều và hệ số chuyển đổi liều, đơn vị nội trú và ngoại trú kèm số lượng
lẻ, đơn vị nhỏ nhất và hệ số chuyển đổi kho, giá bán lẻ, giá bán buôn, giá trần bảo hiểm y tế,
cờ bảo hiểm y tế, tính chất và tỷ lệ tự trả, số đăng ký, liều dùng, tần suất và cách dùng mặc
định, mã bảo hiểm y tế quốc gia và mã bảo hiểm y tế tỉnh, quy cách bảo hiểm y tế, cờ thuốc cơ
bản, cờ thuốc đặc biệt, hình thức đấu thầu, trạng thái đồng bộ bảo hiểm y tế và trạng thái hiệu
lực. Đây là nền dữ liệu mặt hàng khá đầy đủ ở tầng sản phẩm thật.

Chưa có, ghi trung thực: chưa có màn hình tổng quan quản trị danh mục thuốc và vật tư; chưa có hàng đợi đề xuất thêm, thay thế, loại mặt hàng khỏi danh mục bệnh viện kèm phê duyệt; chưa có kiểm tra trùng hoạt chất cùng hàm lượng và dạng bào chế khi thêm mặt hàng; chưa có cảnh báo tên
nhìn giống nhau nghe giống nhau; chưa có theo dõi hạn số đăng ký lưu hành và tự khóa kê đơn khi
hết hạn; chưa có tầng hoạt chất tách khỏi sản phẩm thật, tên thuốc hiện là trường văn bản của mặt
hàng; chưa có mã ATC có cấu trúc để đối chiếu danh mục thanh toán theo nhóm điều trị; chưa có màn hình danh mục vật tư y tế riêng trong cổng này tương đương danh mục thuốc; chưa có chỉ số
tuân thủ danh mục, tỷ lệ mặt hàng thiếu mã dùng chung hay rà soát định kỳ sáu tháng. Thêm một
mặt hàng hiện là thao tác ghi trực tiếp của người có quyền, chưa qua cổng thẩm định dược.

## 6. Thiết kế đề xuất theo mẫu 3: bốn màn hình, bảng và chữ trước

Giữ nguyên mẫu 3: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội
dung toàn màn hình, nền trắng trong và nghiêm túc, bảng và chữ là chính, không dựa riêng vào màu
để truyền trạng thái, tiếng Việt có dấu đầy đủ. Bốn màn hình đề xuất:

1. **Tổng quan danh mục thuốc và vật tư** — số mặt hàng đang kê đơn được theo nhóm thuốc và vật
   tư, số đề xuất đang chờ thẩm định kèm hạn xử lý hôm nay, số mặt hàng số đăng ký hết hạn trong
   90 ngày, số mặt hàng thiếu mã dùng chung, số cặp tên nhìn giống nhau chưa có biện pháp phân
   biệt, tỷ lệ y lệnh ngoài danh mục trong tháng. Mọi con số bấm được để mở danh sách tương ứng.
2. **Hàng đợi đề xuất và phê duyệt danh mục** — đề xuất thêm, thay thế, loại mặt hàng với lý do
   lâm sàng, thuốc thay thế hiện có, dự kiến số lượng và chi phí, kết quả kiểm tra tự động trùng
   hoạt chất, tên nhìn giống nhau, mã dùng chung và điều kiện thanh toán; người đề xuất, người
   thẩm định dược và người phê duyệt tách nhau, quyết định kèm căn cứ và ngày hiệu lực.
3. **Hồ sơ một mặt hàng** — ba tầng hiển thị rõ: hoạt chất và mã ATC, thuốc kê đơn được gồm tên
   chung, hàm lượng, dạng bào chế, đường dùng và liều mặc định, sản phẩm thật gồm tên thương
   mại, nhà sản xuất, số đăng ký và hạn hiệu lực, quy cách đóng gói và hệ số chuyển đổi đơn vị,
   mã dùng chung, điều kiện và tỷ lệ thanh toán bảo hiểm y tế theo thời gian hiệu lực, cảnh báo
   tên nhìn giống nhau và lịch sử thay đổi.
4. **Rà soát định kỳ và mã dùng chung** — danh sách mặt hàng không phát sinh kê đơn trong 12
   tháng, hết hạn số đăng ký, bị loại khỏi danh mục thanh toán theo thông tư mới, thiếu hoặc sai
   mã dùng chung, trùng hoạt chất; mỗi dòng có hành động đề xuất loại, thay thế hoặc bổ sung mã,
   và kết quả rà soát sáu tháng được lưu thành biên bản có người ký.

## 7. Mẫu thiết kế không hợp bị loại bỏ

Các mẫu sau bị loại bỏ, ghi rõ để không lặp lại khi triển khai:

- **Thêm thuốc trực tiếp vào danh mục không phê duyệt** — một người có quyền ghi là mặt hàng kê
  đơn được ngay trên toàn viện, bỏ qua thẩm định dược và hội đồng thuốc và điều trị.
- **Xóa hẳn mặt hàng đã từng kê đơn** — lịch sử y lệnh, cấp phát và thanh toán mất điểm tham
  chiếu; mặt hàng hết dùng phải chuyển trạng thái và giữ tra cứu được theo thời gian hiệu lực.
- **Dùng tên thương mại làm khóa chính của danh mục** — đổi nhà cung cấp là đổi khóa, kê đơn theo
  tên riêng trái nguyên tắc danh mục thuốc thiết yếu và gây trùng hoạt chất không nhận diện được.
- **Một trường đơn vị duy nhất không hệ số chuyển đổi** — hộp, vỉ, viên và đơn vị liều trộn lẫn
  khiến số lượng kê, cấp phát và thanh toán lệch nhau theo hệ số đóng gói.
- **Chỉ hiện giá không hiện điều kiện thanh toán bảo hiểm y tế** — bác sĩ và người bệnh không
  biết tỷ lệ, điều kiện và hạng bệnh viện áp dụng, hồ sơ thanh toán bị xuất toán sau khi đã dùng.
- **Cảnh báo tên nhìn giống nhau chỉ bằng màu** — không đọc được với người khiếm thị màu và mất
  tác dụng khi in đen trắng; phải kèm chữ, viết hoa phần khác biệt và ghi chú phân biệt.

## 8. Đề xuất P0–P2 đo được

### P0 — cổng phê duyệt danh mục, kiểm tra trùng hoạt chất và khóa mặt hàng hết hạn

- Hàng đợi đề xuất thêm, thay thế, loại mặt hàng với tách người đề xuất, thẩm định và phê duyệt;
  kiểm thử: 100% trường hợp kiểm thử thêm mặt hàng trực tiếp không qua hàng đợi bị chặn, số mặt
  hàng kê đơn được mà không có quyết định phê duyệt phải bằng 0.
- Kiểm tra tự động khi đề xuất: trùng hoạt chất cùng hàm lượng và dạng bào chế, thiếu mã dùng
  chung đối với mặt hàng thanh toán bảo hiểm y tế, thiếu hệ số chuyển đổi đơn vị; kiểm thử: tối
  thiểu 95% cặp trùng trong bộ dữ liệu kiểm thử được phát hiện trước khi phê duyệt, mặt hàng
  thiếu mã dùng chung được phê duyệt kê đơn bảo hiểm y tế phải bằng 0.
- Theo dõi hạn số đăng ký lưu hành, cảnh báo trước 90 ngày và 30 ngày, tự khóa kê đơn vào ngày
  hết hạn; kiểm thử: số y lệnh mới trên mặt hàng đã hết hạn số đăng ký phải bằng 0, bằng 0 chấp nhận đối với ghi đè không có quyết định phê duyệt khẩn cấp ghi rõ lý do.

### P1 — tầng hoạt chất, cảnh báo tên nhìn giống nhau và điều kiện thanh toán theo hiệu lực

- Tách tầng hoạt chất và mã ATC khỏi sản phẩm thật, kê đơn mặc định theo tên chung; chỉ số: tỷ
  lệ mặt hàng đang kê đơn được có gắn hoạt chất và mã ATC tối thiểu 95% trong quý đầu, tiến tới
  100% với mặt hàng mới thêm.
- Cảnh báo cặp tên nhìn giống nhau nghe giống nhau kèm biện pháp phân biệt bắt buộc trước khi
  phê duyệt; chỉ số: số cặp cảnh báo chưa có biện pháp phân biệt quá 30 ngày tối đa một phần trăm tổng số mặt hàng, và giảm dần theo rà soát sáu tháng.
- Điều kiện, tỷ lệ thanh toán bảo hiểm y tế và mã dùng chung lưu theo thời gian hiệu lực, áp đúng
  thông tư tại ngày kê đơn; kiểm thử: hồ sơ thanh toán dùng điều kiện của thông tư đã hết hiệu
  lực phải bằng 0 trong bộ kiểm thử chuyển đổi thông tư.

### P2 — danh mục vật tư y tế tương đương, tuân thủ danh mục và liên thông chuẩn

- Màn hình danh mục vật tư y tế dùng chung cổng phê duyệt, ghi rõ vật tư đã gồm trong giá dịch
  vụ kỹ thuật hay thanh toán riêng theo Thông tư 04/2017/TT-BYT và sửa đổi; chỉ số: tỷ lệ mặt
  hàng vật tư thiếu thuộc tính thanh toán riêng hay đã gồm trong giá phải bằng 0.
- Báo cáo tuân thủ danh mục theo khoa: tỷ lệ y lệnh ngoài danh mục, thời gian xử lý đề xuất,
  mặt hàng không phát sinh trong 12 tháng; chỉ số: báo cáo rà soát sáu tháng xuất được trong tối
  đa 5 ngày làm việc sau kỳ rà soát.
- Ánh xạ mặt hàng sang tài nguyên FHIR Medication và MedicationKnowledge cho liên thông đơn thuốc
  và hồ sơ bệnh án điện tử; kiểm thử: 100% trường hợp kiểm thử xuất bản ghi thuốc kèm mã dùng
  chung, hoạt chất, hàm lượng và dạng bào chế không mất trường bắt buộc.

## 9. Phê duyệt cấu trúc của senior, residual và nguồn

**Phê duyệt cấu trúc của senior:** Senior tự phê duyệt cấu trúc bốn màn hình, nguyên tắc phân
tầng hoạt chất — thuốc kê đơn được — sản phẩm thật, cổng phê duyệt thêm và loại mặt hàng, kiểm
tra trùng hoạt chất và tên nhìn giống nhau, khóa kê đơn khi hết hạn số đăng ký, và lộ trình P0–P2
nêu trên cho mẫu 3. Phê duyệt này là phê duyệt cấu trúc nghiên cứu, không phải phê duyệt thêm
bất kỳ mặt hàng thuốc, vật tư thật nào vào danh mục bệnh viện và không thay hội đồng thuốc và
điều trị.

**Residual trung thực còn lại:** chưa triển khai màn hình nào trong bốn màn hình đề xuất; tầng
hoạt chất và mã ATC chưa có trong dữ liệu hiện tại nên P1 cần quyết định mô hình dữ liệu và di
trú danh mục đang chạy; danh mục vật tư y tế riêng chưa có trong cổng này; chi tiết quản trị
danh mục của Viettel HIS và FPT.eHospital chưa xác minh văn bản gốc; ngưỡng 5 ngày làm việc, 90
ngày cảnh báo hạn và rà soát 6 tháng là quyết định tự chọn cần bệnh viện thật xác nhận khi triển
khai; dữ liệu danh mục thuốc thật, giá trúng thầu và danh mục bệnh viện cụ thể thuộc bệnh viện
thật, không suy diễn từ dữ liệu trình diễn.

**Nguồn chính theo hạng:** Hạng A — nhsbsa.nhs.uk về dm+d và chuẩn SCCI0052, gov.wales về áp
dụng dm+d, intersystems.com về TrakCare Medication Management và TrakCare Pharmacy, văn bản Bộ Y
tế: Quyết định 7603/QĐ-BYT, Thông tư 19/2018/TT-BYT, Thông tư 20/2022/TT-BYT, Thông tư
37/2024/TT-BYT, Thông tư 04/2017/TT-BYT, Thông tư 24/2025/TT-BYT, Luật Dược 105/2016/QH13. Hạng B
— vnpt.vn và vnptit.vn về VNPT HIS, VNPT Home & Clinic quản lý dược vật tư và danh mục thuốc,
myhospital.vn về danh mục dùng chung bảo hiểm y tế. Hạng C — tài liệu đào tạo và bài tổng hợp về
Epic Willow, Oracle Health PharmNet, MEDITECH Expanse Pharmacy, chỉ dùng gợi ý kiểm chứng và đã
ghi rõ giới hạn không công bố công khai.
