# Nghiên cứu vòng 89 — web-base-web: quản trị hệ thống trí tuệ nhân tạo trong HIS, sổ đăng ký, phân loại rủi ro, phê duyệt và giám sát sau triển khai

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 89 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không bật bất kỳ tính năng trí tuệ
> nhân tạo thật nào, không gửi dữ liệu người bệnh tới mô hình bên ngoài và không thay quyết
> định của bệnh viện thật về việc hệ thống AI nào được phép chạm vào quyết định lâm sàng.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền, danh mục; vòng này đặt sổ đăng ký và quản trị vòng đời hệ thống AI tại đây, còn nhãn nội dung AI và điểm bác sĩ duyệt phải phủ mọi cổng nghiệp vụ khi triển khai thật |
| Nền mã nguồn | `83cf8c774` |
| Nhánh nghiên cứu | `dot-r89-baseweb-research` (worktree `~/workspace/wt-r89-research`) |
| Chủ đề vòng này | Quản trị hệ thống trí tuệ nhân tạo (AI governance) trong HIS: sổ đăng ký hệ thống AI (AI registry), tự phân loại rủi ro cao/trung bình/thấp, hồ sơ kỹ thuật và thẻ mô hình, kiểm chứng tại chỗ trên dữ liệu và quy trình của chính bệnh viện (local validation), phê duyệt đưa vào sử dụng theo mức rủi ro, nhãn minh bạch nội dung do AI tạo, giám sát sau triển khai gồm trôi lệch hiệu năng (drift) và tỷ lệ bác sĩ sửa hoặc hủy gợi ý, sổ sự cố AI, nút tắt khẩn cấp theo từng hệ thống |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–88. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm
Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel an toàn,
chứng nhận quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị,
ánh xạ mã chuẩn (ConceptMap), phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng
danh mục lớn và tìm không dấu, khóa API và thông tin xác thực tích hợp, phân cấp danh mục đa
cơ sở, mật khẩu và xác thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp
lý, truy cập khẩn cấp phá kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo
thời gian hiệu lực, đào tạo và giấy phép hành nghề, hộp thư công việc quản trị kèm SLA, kiểm
soát truy cập theo ca trực và bàn giao ca điện tử, ứng phó sự cố an ninh mạng, quản lý nhà
cung cấp và bên thứ ba, sổ đăng ký hoạt động xử lý dữ liệu và hồ sơ đánh giá tác động bảo vệ
dữ liệu cá nhân, chất lượng dữ liệu danh mục nền và điểm sẵn sàng liên thông BHYT, Bộ Y tế,
vòng đời chứng thư số và chữ ký số của nhân viên y tế, vòng đời chính sách, quy chế, quy trình
nội bộ và xác nhận đã đọc, giám sát sức khỏe vận hành và cảnh báo sớm, quản trị bật/tắt tính
năng theo cơ sở và triển khai từng đợt, môi trường đào tạo và thử nghiệm HIS với dữ liệu giả
lập an toàn, vận hành liên tục khi HIS gián đoạn kèm chế độ chỉ đọc và nhập bù đối soát.
Các vòng đó trả lời ai được vào hệ thống, dữ liệu nền đúng chưa, nhà cung cấp nào chạm dữ liệu,
tính năng mở cho cơ sở nào trước và hệ thống sập thì làm gì. Vòng 89 trả lời câu hỏi khác:
khi một tính năng AI xuất hiện trong HIS — do nhà cung cấp bật theo bản cập nhật, do khoa phòng
tự mua công cụ ghi chép bằng giọng nói, hay do bệnh viện tự tích hợp mô hình — thì ai biết nó
tồn tại, nó thuộc mức rủi ro nào, ai đã kiểm chứng nó trên người bệnh của chính bệnh viện này,
bác sĩ có biết nội dung nào do AI tạo không, và khi nó bắt đầu sai lệch thì ai phát hiện, ai
tắt được nó trong bao lâu.

Cần phân biệt rõ với các vòng gần nhất. Quản lý nhà cung cấp và bên thứ ba vòng 80 quản trị
hợp đồng, quyền truy cập và trách nhiệm của đơn vị bên ngoài; vòng này quản trị chính hệ thống
AI như một đối tượng vòng đời độc lập, kể cả AI do bệnh viện tự xây hoặc tính năng AI nằm sẵn
trong HIS không qua hợp đồng riêng. Sổ đăng ký hoạt động xử lý dữ liệu vòng 81 ghi hoạt động
xử lý dữ liệu cá nhân và đánh giá tác động; vòng này dùng hồ sơ đó làm một đầu vào, nhưng bổ
sung phân loại rủi ro AI, kiểm chứng hiệu năng lâm sàng tại chỗ, giám sát trôi lệch và sự cố
do đầu ra AI gây ra — những thứ hồ sơ dữ liệu cá nhân không trả lời. Ứng phó sự cố an ninh mạng
vòng 79 xử lý tấn công và xâm nhập; sự cố AI vòng này là đầu ra sai, thiên lệch hoặc bịa đặt
gây hại dù hệ thống không bị tấn công chút nào. Bật/tắt tính năng theo cơ sở vòng 86 là cơ chế
triển khai; vòng này là điều kiện tiên quyết trước khi một tính năng AI được phép nằm trong
danh sách bật/tắt đó. Môi trường giả lập vòng 87 là nơi kiểm chứng tại chỗ diễn ra an toàn;
vòng này quyết định tiêu chí đạt để rời môi trường giả lập. Phê duyệt hai người vòng 65 là mẫu
kiểm soát chung; vòng này xác định nội dung hồ sơ AI phải trình và ai có thẩm quyền chuyên môn
ký, không chỉ đếm số người duyệt.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật, cơ quan nhà nước và tài liệu chính thức của tổ chức vận hành
  thật: Luật Trí tuệ nhân tạo số 134/2025/QH15, tài liệu chính thức của Oracle Health về
  Clinical AI Agent và chương trình an ninh OHAI, tài liệu chính thức của MEDITECH về ambient
  listening trong Expanse, hướng dẫn của NHS England về công nghệ ghi chép bằng giọng nói có
  AI và sổ đăng ký nhà cung cấp AVT, Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử. Dùng để
  khẳng định nghĩa vụ pháp lý và cách hệ thống y tế thật buộc bác sĩ duyệt đầu ra AI.
- **Hạng B** — bệnh viện, chương trình triển khai và nhà cung cấp vận hành thật: thư khuyến
  nghị chính sách AI của Epic và Oracle Health gửi Bộ Y tế và Dịch vụ Nhân sinh Hoa Kỳ tháng
  2/2026 qua Becker's Hospital Review, tài liệu quản trị rủi ro can thiệp dự đoán của Epic,
  khung triển khai và quản trị AI tại một NHS Trust, năng lực AI công bố của FPT eHospital,
  lộ trình AI của Viettel Digital Hospital, nền tảng tích hợp AI của VNPT HIS. Dùng cho cách
  vận hành thật: kiểm chứng tại chỗ, sổ kiểm kê mô hình của chính bệnh viện, nhãn nội dung.
- **Hạng C** — phân tích thứ cấp và bản trình diễn cộng đồng: phân tích chiến lược AI của các
  nhà cung cấp EPR cho NHS, bài viết về quy định HTI-5 của Hoa Kỳ, bản trình diễn tác nhân AI
  trên InterSystems IRIS của cộng đồng, bài tổng hợp luật AI Việt Nam của đơn vị tư vấn. Chỉ
  dùng làm gợi ý kiểm chứng; mọi con số và mốc thời gian chỉ thấy ở hạng B hoặc C đều ghi rõ
  là chưa xác minh văn bản gốc trong tài liệu này, không bịa thành khẳng định.

Giới hạn trung thực xuyên suốt: nhiều nhà cung cấp không công bố màn hình quản trị vòng đời AI
dành cho bệnh viện tự vận hành; khi đó tài liệu ghi rõ không công bố thay vì suy diễn tính năng
từ tài liệu tiếp thị. Nghiên cứu này không khẳng định OpenHIS hiện có bất kỳ hệ thống AI nào
đang chạy, và không đề xuất bật AI lâm sàng trước khi có sổ đăng ký.

## 2. Đối chiếu sản phẩm tương tự

### Epic

Epic cho biết phần mềm của hãng có hơn 175 trường hợp sử dụng AI tạo sinh đã phát hành hoặc
đang phát triển, đồng thời khuyến nghị chính sách "kiểm chứng tại chỗ" (local validation):
tổ chức y tế tự đánh giá hiệu năng AI bằng dữ liệu và quy trình của chính mình trước và sau
triển khai. Epic cũng công bố tài liệu quản lý rủi ro can thiệp dự đoán (Predictive DSI —
Intervention Risk Management Practices, tháng 3/2025) mô tả quy trình của hãng và công cụ
cung cấp cho khách hàng. Điểm đáng học nhất không nằm ở số tính năng mà ở sự dịch chuyển
trách nhiệm: quy định HTI-5 của Hoa Kỳ, theo nguồn hạng C chưa xác minh văn bản gốc, bỏ yêu
cầu bắt buộc thẻ mô hình (model card) và quản lý rủi ro can thiệp trong chứng nhận EHR từ
28/12/2026, khiến bệnh viện phải tự giữ sổ kiểm kê mô hình, tự kiểm chứng tại chỗ, tự ký cấu
hình, tự giám sát với chủ sở hữu có tên và ngưỡng tạm dừng, và ghi nghĩa vụ của nhà cung cấp
vào hợp đồng. Bài học cho OpenHIS: đừng chờ nhà cung cấp AI tự minh bạch; sổ đăng ký phải là
tài sản của bệnh viện, và mỗi hệ thống AI được bật phải coi như một đối tượng quản trị riêng,
không phải một bản cập nhật phần mềm thông thường.

### Oracle Health

Oracle Health Clinical AI Agent là trợ lý giọng nói và màn hình tạo bản nháp ghi chép lâm sàng
và đề xuất bước tiếp theo để bác sĩ xem và phê duyệt ngay tại điểm chăm sóc; hãng công bố giảm
gần 30% thời gian ghi chép mỗi ngày tại hơn 30 chuyên khoa. Chart Review Agent trả lời câu hỏi
về hồ sơ kèm liên kết tới nguồn dữ liệu mà câu trả lời dựa vào, và tài liệu chính thức của
hãng gắn yêu cầu an ninh với chương trình Oracle Health and AI (OHAI) Security Program. Hai
mẫu đáng áp dụng: đầu ra AI luôn ở trạng thái bản nháp chờ người hành nghề duyệt, không ghi
thẳng vào bệnh án; và câu trả lời AI phải truy vết được về nguồn trong hồ sơ để bác sĩ kiểm
chứng thay vì tin mù. Oracle Health không công bố trong tài liệu đã đọc một sổ đăng ký vòng đời
AI cho bệnh viện tự phân loại rủi ro và giám sát trôi lệch; phần đó bệnh viện phải tự dựng.

### MEDITECH

MEDITECH Expanse tích hợp ambient listening đóng vai trò thư ký số: ứng dụng ghi âm cuộc khám,
soạn bản nháp ghi chép, ghi chép do AI tạo chảy vào Expanse để bác sĩ xem và phê duyệt; hãng
hợp tác với Google Cloud cho tìm kiếm và tóm tắt hồ sơ (Expanse Navigator) và với các đối tác
ghi chép như Microsoft, Suki, Commure qua FHIR API. Mẫu đáng học là kiến trúc đối tác: AI của
bên thứ ba đi vào EHR qua giao diện chuẩn, và điểm kiểm soát của bệnh viện nằm ở khâu duyệt
bản nháp. Nhưng chính kiến trúc đối tác làm sổ đăng ký càng cần thiết: mỗi đối tác AI là một
hệ thống riêng phải có hồ sơ, mức rủi ro, phạm vi dữ liệu được chạm và nút tắt riêng, không
thể gộp chung dưới tên "tính năng của EHR". MEDITECH không công bố màn hình quản trị rủi ro AI
cho bệnh viện trong các nguồn đã đọc.

### InterSystems TrakCare

Trong các nguồn công khai đã đọc, InterSystems không công bố sổ đăng ký hệ thống AI hay khung
phân loại rủi ro AI dành cho bệnh viện dùng TrakCare; những gì tìm thấy là bản trình diễn tác
nhân AI trên nền IRIS for Health và FHIR của cộng đồng, thuộc hạng C, cho thấy khả năng kỹ
thuật tạo tác nhân lâm sàng ghi ngược tài nguyên FHIR kèm lý giải và bằng chứng. Không bịa
thêm: tài liệu này không khẳng định TrakCare có hay không có quản trị AI trong bản thương mại
kín. Bài học rút ra là cảnh báo: nền tảng càng dễ tạo tác nhân AI ghi vào hồ sơ, bệnh viện
càng cần sổ đăng ký và phê duyệt trước khi bất kỳ tác nhân nào được ghi dữ liệu thật, vì rào
cản kỹ thuật gần như bằng không.

### NHS (Vương quốc Anh)

NHS là mẫu quản trị hoàn chỉnh nhất trong nhóm đối chiếu. NHS England ban hành hướng dẫn dùng
sản phẩm ghi chép bằng giọng nói có AI (ambient voice technology, AVT) kèm sổ đăng ký nhà cung
cấp AVT tự chứng nhận; cơ quan quản lý thuốc và sản phẩm y tế MHRA phân biệt công cụ chỉ chép
lời, tóm tắt, soạn thư hoặc gợi ý mã để bác sĩ duyệt thì không phải thiết bị y tế, còn sản
phẩm gợi ý chẩn đoán, hướng điều trị hoặc hành động tự động thì là thiết bị y tế. Dù thuộc
nhóm nào, tổ chức triển khai vẫn phải có cán bộ an toàn lâm sàng có tên (Clinical Safety
Officer), hồ sơ quản lý rủi ro lâm sàng phía triển khai theo DCB0160, đánh giá tác động bảo vệ
dữ liệu (DPIA), kiểm tra đánh giá công nghệ số DTAC còn hiệu lực của nhà cung cấp và kế hoạch
giám sát sau triển khai; nhà cung cấp phải có hồ sơ an toàn DCB0129. Một NHS Trust trong tài
liệu hạng B lập nhóm công tác AI và nhóm quản lý dự án AI họp định kỳ, yêu cầu nhà cung cấp
trình tuyên bố mục đích sử dụng đúng phạm vi cấp phép. Mẫu áp dụng cho OpenHIS: phân loại theo
mục đích sử dụng thật chứ không theo tên gọi tiếp thị, chủ sở hữu an toàn lâm sàng có tên cho
từng hệ thống, và sổ đăng ký là điều kiện trước khi dùng với người bệnh đầu tiên.

### Việt Nam: VNPT HIS, Viettel HIS, FPT eHospital

FPT eHospital công bố nhập liệu giọng nói thành văn bản, hệ hỗ trợ quyết định lâm sàng (CDSS)
hạn chế sai sót y khoa, trợ lý ảo và chatbot hỗ trợ chẩn đoán bất thường, cùng định hướng AI
Agents phân tích dữ liệu lâm sàng và đề xuất phác đồ cá nhân hóa. Viettel Digital Hospital
(VHIS) xây HIS trên Hybrid Cloud, kiến trúc microservice, tuân thủ HL7 FHIR và đặt lộ trình
giai đoạn sau tích hợp AI, dữ liệu lớn, phân tích dữ liệu hướng bệnh viện thông minh. VNPT mô
tả VNPT HIS là nền tảng dữ liệu lõi để các ứng dụng AI hỗ trợ chẩn đoán kết nối khai thác, hệ
sinh thái VNPT HIS, EMR, LIS, RIS/PACS tích hợp được AI, chữ ký số, điện toán đám mây theo
chuẩn HL7, DICOM. Cả ba đều công bố năng lực AI ở tầng tính năng; trong các nguồn đã đọc, cả
ba không công bố màn hình sổ đăng ký hệ thống AI, phân loại rủi ro theo Luật Trí tuệ nhân tạo,
kiểm chứng tại chỗ hay giám sát trôi lệch dành cho bệnh viện tự vận hành. Đây là khoảng trống
thương mại thật tại Việt Nam: bệnh viện Việt Nam sắp phải tuân thủ luật AI trong khi HIS nội
địa chưa đưa quản trị AI thành phân hệ quản trị nhìn thấy được. OpenHIS đặt phân hệ này tại
web-base-web là đi trước đối thủ nội địa ở đúng điểm pháp lý sắp đến hạn.

## 3. Pháp lý Việt Nam và quyết định tự chọn

Luật Trí tuệ nhân tạo số 134/2025/QH15 được Quốc hội thông qua ngày 10/12/2025, có hiệu lực từ
ngày 1/3/2026. Điều 9 phân loại hệ thống AI thành ba mức rủi ro cao, trung bình và thấp; hệ
thống rủi ro cao là hệ thống có thể gây thiệt hại đáng kể đến tính mạng, sức khỏe, quyền và
lợi ích hợp pháp. Điều 10 buộc nhà cung cấp tự phân loại trước khi đưa vào sử dụng và chịu
trách nhiệm về kết quả phân loại. Với rủi ro cao, Điều 13 và Điều 14 yêu cầu đánh giá sự phù
hợp trước khi đưa vào sử dụng, quản lý rủi ro, quản trị dữ liệu, lập và lưu hồ sơ kỹ thuật
cùng nhật ký hoạt động, thiết kế khả năng giám sát và can thiệp của con người, và nghĩa vụ
giải trình. Hệ thống tương tác trực tiếp với con người phải để người sử dụng nhận biết mình
đang tương tác với AI, và nội dung do AI tạo thuộc diện minh bạch, gắn nhãn. Điều 35 cho hệ
thống đã hoạt động trước ngày luật có hiệu lực thời gian chuyển tiếp: lĩnh vực y tế, giáo dục,
tài chính là 18 tháng kể từ ngày luật hiệu lực, tức hoàn thành nghĩa vụ trước ngày 1/9/2027.
Theo nguồn hạng B và C chưa xác minh văn bản gốc, Quyết định 33/2026/QĐ-TTg ban hành danh mục
hệ thống AI rủi ro cao hiệu lực từ ngày 15/8/2026, trong y tế gồm hệ thống hỗ trợ phẫu thuật
và robot phẫu thuật, và Nghị định 142/2026/NĐ-CP hướng dẫn phân loại rủi ro, gắn nhãn nội dung
AI và báo cáo sự cố nghiêm trọng trong 72 giờ hoặc 5 ngày làm việc. Các mốc của quyết định và
nghị định này phải đối chiếu văn bản gốc trước khi ghi vào hồ sơ tuân thủ chính thức; tài liệu
này chỉ dùng chúng để định hướng thiết kế, không thay văn bản gốc.

Khung pháp lý chồng lấn phải tính cùng lúc. Luật Bảo vệ dữ liệu cá nhân và Nghị định
13/2023/NĐ-CP coi dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm, nên việc đưa dữ liệu người
bệnh vào mô hình, kể cả để kiểm chứng hay huấn luyện, phải có căn cứ xử lý và hồ sơ đánh giá
tác động của vòng 81. Luật Khám bệnh, chữa bệnh 2023 đặt trách nhiệm chuyên môn lên người hành
nghề và cơ sở khám chữa bệnh; gợi ý AI không chuyển trách nhiệm đó cho nhà cung cấp phần mềm,
nên điểm bác sĩ duyệt và khả năng bác sĩ bác bỏ gợi ý là yêu cầu thiết kế, không phải trang trí.
Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử đòi hỏi truy vết được người tạo, người sửa và
thời điểm của nội dung trong bệnh án; nội dung do AI soạn rồi bác sĩ duyệt phải ghi được cả hai
sự kiện đó. Thông tư 54/2017/TT-BYT về tiêu chí ứng dụng công nghệ thông tin và bệnh viện
thông minh là bối cảnh để phân hệ quản trị AI trở thành bằng chứng năng lực khi bệnh viện đánh
giá mức ứng dụng công nghệ thông tin.

Các ngưỡng sau đây là quyết định tự chọn của OpenHIS để đo được khi triển khai, không phải quy
định pháp luật, trừ mốc luật đã nêu ở trên: mọi hệ thống AI chạm dữ liệu người bệnh hoặc đầu ra
đi vào hồ sơ, đơn thuốc, chỉ định, thanh toán đều phải có hồ sơ trong sổ đăng ký trước khi
bật, tỷ lệ hệ thống AI đang vận hành không có hồ sơ phải bằng 0. Phân loại rủi ro nội bộ dùng
ba mức cao, trung bình, thấp của Điều 9, cộng thêm cờ "chạm quyết định lâm sàng" để nâng mức
giám sát kể cả khi phân loại pháp lý còn thấp. Hệ thống rủi ro cao và trung bình phải qua phê
duyệt hai vai độc lập: một vai chuyên môn lâm sàng và một vai công nghệ thông tin hoặc an toàn
thông tin, không cùng một người ký cả hai vai. Kiểm chứng tại chỗ là bắt buộc trước khi vận
hành thật đối với hệ thống chạm quyết định lâm sàng: chạy trên dữ liệu giả lập của vòng 87
hoặc dữ liệu đã khử định danh, tối thiểu 100 ca kiểm chứng cho mỗi khoa áp dụng, ghi độ nhạy,
độ đặc hiệu hoặc tỷ lệ sai sót nội dung tùy loại hệ thống, và ngưỡng đạt phải ghi trong hồ sơ
trước khi chạy chứ không chọn sau khi thấy kết quả. Rà soát định kỳ tối thiểu 6 tháng một lần
với rủi ro cao, tối thiểu 12 tháng một lần với rủi ro trung bình, quá hạn rà soát thì hệ thống
tự chuyển trạng thái cảnh báo và không được mở rộng thêm khoa áp dụng. Giám sát sau triển khai
theo dõi tối thiểu ba chỉ số mỗi tháng: tỷ lệ bác sĩ sửa nội dung AI, tỷ lệ bác sĩ hủy hoặc bác
bỏ gợi ý, và số sự cố AI; khi tỷ lệ bác bỏ tăng trên 10 điểm phần trăm so với đường cơ sở của
3 tháng đầu, hệ thống phải vào diện rà soát bất thường trong tối đa 10 ngày làm việc. Sự cố AI
nghiêm trọng, hiểu là đầu ra AI đã tới người bệnh hoặc suýt gây hại, phải báo cáo nội bộ tối đa
24 giờ kể từ khi phát hiện và đóng hồ sơ khắc phục tối đa 10 ngày làm việc, chừa dư địa so với
mốc báo cáo cơ quan quản lý theo nguồn hạng B nêu trên. Nút tắt khẩn cấp theo từng hệ thống
phải thực thi tối đa 15 phút kể từ quyết định tạm dừng, và việc tắt không được làm mất nhật ký
đầu ra đã sinh. Nhãn "Nội dung do AI tạo — cần bác sĩ kiểm tra trước khi ký" phải hiện trên
100% nội dung AI chưa được duyệt. Nhật ký đầu ra AI, gồm phiên bản mô hình, dữ liệu đầu vào
tham chiếu, đầu ra, người duyệt và quyết định duyệt hay bác bỏ, lưu tối thiểu 13 tháng cho mục
đích giám sát vận hành, còn nội dung đã vào bệnh án thì lưu theo thời hạn hồ sơ bệnh án. Phê
duyệt đưa vào sử dụng có thời hạn tối đa 12 tháng, hết hạn mà chưa rà soát lại thì không bật
thêm phạm vi mới.

## 4. Thiết kế áp mẫu 3

Bốn màn hình quản trị đặt trong web-base-web, giữ nguyên mẫu 3: thanh trên xanh nước biển đậm
`#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, trắng trong và nghiêm túc,
bảng và chữ trước, không dựa riêng vào màu để truyền trạng thái, tiếng Việt có dấu đầy đủ.
Mức rủi ro và trạng thái luôn hiện bằng chữ kèm nhãn, màu chỉ là phụ trợ; không biểu đồ trang
trí, không thẻ nhiều màu, không hiệu ứng chuyển động gây chú ý.

Màn hình thứ nhất, Tổng quan quản trị AI: một bảng chỉ số chữ gồm tổng số hệ thống AI theo mức
rủi ro, số hệ thống chưa phân loại, số hệ thống chờ phê duyệt, số hệ thống quá hạn rà soát, số
sự cố AI đang mở và mốc chuyển tiếp pháp lý gần nhất, kèm danh sách việc cần xử lý theo hạn.
Màn hình thứ hai, Sổ đăng ký hệ thống AI: bảng toàn màn hình mỗi dòng một hệ thống với mã, tên,
nhà cung cấp hoặc đơn vị tự xây, mục đích sử dụng, khoa áp dụng, phạm vi dữ liệu được chạm, mức
rủi ro, trạng thái, chủ sở hữu chuyên môn, chủ sở hữu kỹ thuật, phiên bản mô hình đang chạy và
hạn rà soát; lọc theo mức rủi ro, trạng thái, khoa và nhà cung cấp; xuất danh sách phục vụ báo
cáo cơ quan quản lý. Màn hình thứ ba, Hồ sơ phê duyệt và kiểm chứng: một hồ sơ duy nhất cho mỗi
hệ thống gồm tuyên bố mục đích sử dụng, kết quả tự phân loại rủi ro kèm căn cứ, thẻ mô hình,
phạm vi dữ liệu và căn cứ xử lý dữ liệu cá nhân, kết quả kiểm chứng tại chỗ so với ngưỡng đã
ghi trước, kế hoạch giám sát, phương án tắt khẩn cấp và hai chữ ký phê duyệt theo vai; thiếu
mục bắt buộc thì nút phê duyệt khóa kèm lý do bằng chữ. Màn hình thứ tư, Giám sát và sự cố AI:
bảng chỉ số theo tháng của từng hệ thống gồm tỷ lệ sửa, tỷ lệ bác bỏ, số sự cố, độ lệch so với
đường cơ sở, trạng thái rà soát, cùng sổ sự cố AI với mức nghiêm trọng, thời điểm phát hiện,
hành động tạm dừng hay khắc phục và hạn đóng hồ sơ.

Trạng thái vòng đời dùng chữ cố định: Chưa phân loại, Chờ phê duyệt, Đang vận hành, Tạm dừng
khẩn cấp, Hết hạn rà soát, Quá hạn rà soát, Đã ngừng sử dụng. Mức rủi ro hiện là Rủi ro cao,
Rủi ro trung bình, Rủi ro thấp kèm cờ Chạm quyết định lâm sàng khi có. Mọi màn hình nghiệp vụ
ngoài web-base-web khi hiển thị nội dung AI chưa duyệt phải hiện dòng nhãn cố định: Nội dung do
AI tạo — cần bác sĩ kiểm tra trước khi ký. Nút tắt khẩn cấp nằm ngay trên dòng hệ thống trong
sổ đăng ký, yêu cầu ghi lý do và xác nhận hai bước, và ghi nhật ký người tắt, thời điểm tắt.

## 5. Mẫu không hợp bị loại bỏ

Các mẫu sau bị loại bỏ vì trái bằng chứng đối chiếu hoặc pháp lý: Bật AI theo bản cập nhật nhà
cung cấp không hồ sơ, vì biến mỗi bản nâng cấp thành hệ thống AI không ai biết. Tin nhãn "AI hỗ
trợ" của hãng thay phân loại rủi ro, vì MHRA và Luật Trí tuệ nhân tạo đều phân loại theo mục
đích sử dụng thật. Gợi ý AI ghi thẳng vào bệnh án không bác sĩ duyệt, vì trách nhiệm chuyên môn
vẫn thuộc người hành nghề và mọi hãng lớn đều giữ trạng thái bản nháp. Chỉ đánh giá trước triển
khai, không giám sát trôi lệch, vì hiệu năng mô hình suy giảm theo dữ liệu và quy trình thật.
Dùng dữ liệu người bệnh thật huấn luyện không hồ sơ dữ liệu cá nhân, vì dữ liệu sức khỏe là dữ
liệu cá nhân nhạy cảm. Một nút tắt chung toàn viện không theo hệ thống, vì tắt một mô hình lỗi
không được kéo theo các hệ thống đang an toàn và nhật ký phải chỉ rõ hệ thống nào bị tắt. Bảng
điều khiển AI nhiều màu biểu đồ trang trí, vì trái mẫu 3 trắng trong, nghiêm túc và làm loãng
trạng thái cần hành động. Thu thập mọi câu lệnh và đầu ra AI vào một kho không thời hạn, vì trái
nguyên tắc tối thiểu hóa dữ liệu và tạo rủi ro rò rỉ mới.

## 6. Hiện trạng thật của web-base-web

Kiểm tra mã nguồn tại nền `83cf8c774` cho thấy web-base-web chưa có màn hình sổ đăng ký hệ
thống AI, chưa có phân loại rủi ro AI, chưa có hồ sơ phê duyệt và kiểm chứng tại chỗ cho hệ
thống AI, chưa có giám sát trôi lệch hay tỷ lệ bác sĩ bác bỏ gợi ý, chưa có sổ sự cố AI và chưa
có nút tắt khẩn cấp theo từng hệ thống AI. Cổng hiện quản trị cơ sở, khoa phòng, tài khoản, vai
trò, phân quyền và danh mục; không có bằng chứng trong mã nguồn về bất kỳ tính năng AI nào đang
vận hành, và tài liệu này không khẳng định điều ngược lại. Khoảng trống này là cơ hội làm đúng
từ đầu: dựng sổ đăng ký trước khi tính năng AI đầu tiên xuất hiện, thay vì kiểm kê hồi tố khi
đã có nhiều công cụ AI rải rác trong khoa phòng như tình trạng NHS và các hệ thống Hoa Kỳ đang
phải xử lý.

## 7. Đề xuất P0-P2 đo được

### P0 — Sổ đăng ký và cổng chặn trước khi bật

Dựng sổ đăng ký hệ thống AI với trường bắt buộc gồm mục đích sử dụng, mức rủi ro tự phân loại
kèm căn cứ, khoa áp dụng, phạm vi dữ liệu, chủ sở hữu chuyên môn và kỹ thuật, phiên bản mô
hình, hạn rà soát; hệ thống thiếu trường bắt buộc không chuyển được sang Đang vận hành. Kiểm
kê toàn bộ tính năng AI hiện có hoặc sắp có trong HIS, gồm tính năng nằm sẵn trong bản cập nhật
nhà cung cấp và công cụ khoa phòng tự mua, đưa vào sổ với trạng thái Chưa phân loại. Tiêu chí
đạt: 100% hệ thống AI đang vận hành có hồ sơ, số hệ thống Chưa phân loại còn vận hành bằng 0
sau đợt kiểm kê đầu tiên, và mọi hệ thống chạm quyết định lâm sàng có cờ nhận diện riêng.

### P1 — Phê duyệt, kiểm chứng tại chỗ và nhãn minh bạch

Quy trình phê duyệt hai vai cho rủi ro cao và trung bình, hồ sơ kiểm chứng tại chỗ tối thiểu
100 ca mỗi khoa trên dữ liệu giả lập hoặc khử định danh với ngưỡng đạt ghi trước, nhãn nội dung
AI chưa duyệt trên 100% điểm hiển thị, nút tắt khẩn cấp theo hệ thống thực thi tối đa 15 phút
kèm diễn tập tắt thử. Tiêu chí đạt: 100% hệ thống rủi ro cao và trung bình có hai chữ ký độc
lập trước ngày vận hành, 0 hệ thống chạm quyết định lâm sàng vận hành khi chưa đạt ngưỡng kiểm
chứng đã ghi, diễn tập tắt khẩn cấp đạt trong tối đa 15 phút ở mọi lần thử.

### P2 — Giám sát sau triển khai, sự cố và báo cáo tuân thủ

Bảng giám sát tháng với tỷ lệ sửa, tỷ lệ bác bỏ, số sự cố và cảnh báo lệch trên 10 điểm phần
trăm so với đường cơ sở; sổ sự cố AI với báo cáo nội bộ tối đa 24 giờ và đóng khắc phục tối đa
10 ngày làm việc; rà soát định kỳ 6 tháng với rủi ro cao, 12 tháng với rủi ro trung bình; xuất
báo cáo sổ đăng ký phục vụ cơ quan quản lý trước mốc chuyển tiếp ngày 1/9/2027. Tiêu chí đạt:
100% hệ thống Đang vận hành có chỉ số giám sát của tháng gần nhất, số hệ thống Quá hạn rà soát
bằng 0 tại mỗi kỳ báo cáo quý, 100% sự cố nghiêm trọng có hồ sơ đóng đúng hạn, và hồ sơ tuân
thủ luật AI xuất được trong dưới 10% thời gian chuẩn bị thủ công hiện tại đo bằng một lần diễn
tập xuất báo cáo có bấm giờ.

## 8. Nguồn và phê duyệt senior

Nguồn hạng A: Luật Trí tuệ nhân tạo số 134/2025/QH15 (Điều 9, Điều 10, Điều 13, Điều 14,
Điều 35); Thông tư 13/2025/TT-BYT; Thông tư 54/2017/TT-BYT; tài liệu Oracle Health Clinical AI
Agent tại docs.oracle.com/en/industries/health/clinical-ai-agent/ohaca/ và thông cáo
oracle.com/news/announcement/physicians-reduce-documentation-time-with-oracle-health-clinical-ai-agent-2025-03-04/;
tài liệu MEDITECH tại ehr.meditech.com/newsletters/meditech-expanse-features-integrated-ambient-listening-technology-utilizing-artificial;
hướng dẫn NHS England về ambient voice technology và sổ đăng ký AVT qua miaa.nhs.uk.
Nguồn hạng B: beckershospitalreview.com/healthcare-information-technology/ehrs/epic-oracle-submit-ai-policy-recommendations-to-hhs/;
digitalregulations.innovation.nhs.uk/case-studies/setting-up-an-implementation-and-governance-framework-for-artificial-intelligence-ai-pilot-studies-taking-place-in-an-nhs-trust/pdf/;
fpt-is.com/en/ehospital-2-0/ và fpt-is.com/y-te-2/; dientuungdung.vn/viettel-digital-hospital-chuyen-doi-so-toan-dien-cho-nganh-y-te-8594.html;
vnpt.vn/doanh-nghiep/tu-van/his-la-gi.html và vnpt.vn/doanh-nghiep/tu-van/y-te-thong-minh.html.
Nguồn hạng C: futurehealthintelligence.com/wp-content/uploads/2026/08/FHI-AI-strategies-of-NHS-EPR-Suppliers-August-2026-1.pdf;
kriv.ai/health-system-ai-vendor-governance-epic-cerner; thehealthtechsignal.com/article/hti-5-health-it-rule-takes-effect-ends-ehr-ai-model-cards;
community.intersystems.com/post/step-step-guide-build-your-own-clinical-ai-agent-using-iris-fhir-agents;
ictgo.vn/luat-ai-viet-nam-ba-muc-rui-ro-post29836.html; vbpo.com.vn/luat-tri-tue-nhan-tao/;
binhdanhocvuso.danang.gov.vn/thiet-lap-khung-quan-tri-toan-dien-cho-ai/. Các mốc Quyết định
33/2026/QĐ-TTg và Nghị định 142/2026/NĐ-CP lấy từ hạng B và C, chưa xác minh văn bản gốc.

Phê duyệt cấu trúc của senior: Senior tự phê duyệt cấu trúc nghiên cứu vòng 89 gồm chủ đề quản
trị hệ thống AI chưa trùng vòng 54–88, đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare,
NHS, VNPT HIS, Viettel HIS, FPT eHospital, pháp lý Việt Nam với Luật Trí tuệ nhân tạo làm trục
và mốc chuyển tiếp y tế ngày 1/9/2027 làm hạn chót thiết kế, bốn màn hình áp mẫu 3, ngưỡng tự
chọn ghi rõ không phải quy định pháp luật, và lộ trình P0-P2 đo được. Điều kiện trước khi triển
khai thật: đối chiếu văn bản gốc Quyết định 33/2026/QĐ-TTg và Nghị định 142/2026/NĐ-CP, bệnh
viện thật phê duyệt danh mục hệ thống AI được phép chạm quyết định lâm sàng, và kiểm chứng tại
chỗ đạt ngưỡng trên dữ liệu giả lập trước bất kỳ dữ liệu người bệnh thật nào.
