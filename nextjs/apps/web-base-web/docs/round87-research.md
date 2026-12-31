# Nghiên cứu vòng 87 — web-base-web: môi trường đào tạo và thử nghiệm HIS với dữ liệu giả lập an toàn

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 87 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không tạo môi trường đào tạo thật,
> không sao chép dữ liệu thật và không thay quyết định của bệnh viện thật về chương trình đào tạo,
> lịch lớp học hay tiêu chí đạt của từng vai trò.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền, danh mục thuốc, danh mục thu phí; vòng này đặt màn hình quản trị môi trường đào tạo tại đây, còn môi trường đào tạo thật phải phủ mọi cổng nghiệp vụ |
| Nền mã nguồn | `faf0c6cae` |
| Nhánh nghiên cứu | `dot-r87-baseweb-research` (worktree `~/workspace/wt-r87-research`) |
| Chủ đề vòng này | Môi trường đào tạo/thử nghiệm HIS tách khỏi môi trường vận hành thật (production): dữ liệu người bệnh giả lập an toàn, tài khoản đào tạo theo vai trò, kịch bản đào tạo theo vai trò, làm mới và đặt lại dữ liệu (reset) về trạng thái chuẩn, đồng bộ cấu hình với bản đang vận hành, chặn tích hợp ra ngoài và đo kết quả đào tạo |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–86. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm Ctrl+K,
quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel an toàn, chứng nhận
quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị, ánh xạ mã chuẩn
(ConceptMap), phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn và tìm
không dấu, khóa API và thông tin xác thực tích hợp, phân cấp danh mục đa cơ sở, mật khẩu và xác
thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp lý, truy cập khẩn cấp
phá kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực, đào tạo
và giấy phép hành nghề, hộp thư công việc quản trị kèm SLA, kiểm soát truy cập theo ca trực và
bàn giao ca điện tử, ứng phó sự cố an ninh mạng, quản lý nhà cung cấp và bên thứ ba, sổ đăng ký
hoạt động xử lý dữ liệu và hồ sơ đánh giá tác động bảo vệ dữ liệu cá nhân, chất lượng dữ liệu
danh mục nền và điểm sẵn sàng liên thông BHYT, Bộ Y tế, vòng đời chứng thư số và chữ ký số của
nhân viên y tế, vòng đời chính sách, quy chế, quy trình nội bộ và xác nhận đã đọc,
giám sát sức khỏe vận hành và cảnh báo sớm, quản trị bật/tắt tính năng theo cơ sở và triển khai từng đợt.
Các vòng đó trả lời dữ liệu nền đúng chưa, ai được vào hệ thống, hệ thống còn khỏe không,
tính năng mở cho cơ sở nào trước. Vòng 87 trả lời câu hỏi khác: nhân viên mới, nhân viên chuyển
khoa và cả đội triển khai tập thao tác ở đâu, trên dữ liệu của ai, sai thì sửa thế nào, và làm sao
bảo đảm một buổi đào tạo không bao giờ chạm hồ sơ người bệnh thật, không gửi dữ liệu ra bảo hiểm
y tế, không in nhầm phiếu và không để lại bản ghi rác trong hệ thống đang vận hành.

Cần phân biệt rõ với các vòng gần nhất. Đào tạo và giấy phép hành nghề vòng 76 quản trị hồ sơ
năng lực của con người: ai đã học gì, chứng chỉ nào còn hạn, ai đủ điều kiện được cấp quyền.
Vòng này quản trị nơi học và dữ liệu để học: môi trường, người bệnh giả lập, kịch bản và lịch
làm mới dữ liệu; kết quả học trong môi trường đào tạo là đầu vào cho hồ sơ năng lực vòng 76,
không thay thế hồ sơ đó. Sao lưu và khôi phục cấu hình vòng 63 khôi phục hệ thống thật sau sự
cố; vòng này đặt lại dữ liệu đào tạo về trạng thái chuẩn theo lịch, là thao tác thường xuyên và
được phép mất dữ liệu tập luyện. Bật/tắt tính năng theo cơ sở vòng 86 quyết định tính năng nào
đang mở cho cơ sở nào trên môi trường thật; môi trường đào tạo phải mở đủ tính năng sắp đào tạo
kể cả khi tính năng chưa mở trên môi trường thật, nếu không học viên học một hệ thống khác hệ
thống sẽ dùng. Quản lý thay đổi vòng 74 lên lịch ngừng hệ thống thật; làm mới môi trường đào
tạo không được làm ngừng hệ thống thật và ngược lại bảo trì hệ thống thật không xóa dữ liệu
đào tạo giữa lớp học. Sổ đăng ký xử lý dữ liệu và đánh giá tác động vòng 81 ghi hoạt động xử lý
dữ liệu cá nhân; vòng này dùng kết luận của vòng 81 để khẳng định dữ liệu giả lập thật sự không
phải dữ liệu cá nhân thì không phát sinh hoạt động xử lý mới, còn dữ liệu suy ra từ hồ sơ thật
thì vẫn là xử lý dữ liệu cá nhân dù đã che tên.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật, cơ quan nhà nước và tài liệu chính thức của tổ chức vận hành
  thật: Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP hướng dẫn thi
  hành, Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, Thông tư
  54/2017/TT-BYT ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh, chữa
  bệnh, hướng dẫn của NHS England về dữ liệu giả lập trong môi trường thật và về đào tạo khi
  chuyển hệ thống lâm sàng, tài liệu chính thức của MEDITECH về đào tạo theo vai trò. Dùng để
  khẳng định nghĩa vụ pháp lý và cách một hệ thống y tế thật tách đào tạo khỏi dữ liệu thật.
- **Hạng B** — bệnh viện, chương trình triển khai và nhà cung cấp HIS vận hành thật: chương
  trình Epic Playground tại các trường và bệnh viện đại học ở Hoa Kỳ, miền đào tạo TRAIN của
  Oracle Health (Cerner) tại các tổ chức y tế Canada và Hoa Kỳ, hệ thống kiểm thử MEDITECH
  Expanse và kiểm thử tích hợp theo kịch bản, đào tạo TrakCare tại North Tees and Hartlepool
  NHS Foundation Trust, quy trình triển khai mười bước của VNPT HIS, hệ sinh thái Viettel HIS
  và FPT eHospital. Dùng cho cách vận hành thật: đặt lại dữ liệu hằng đêm, cấp người bệnh đào
  tạo riêng cho từng học viên, kịch bản theo vai trò và độ phủ đào tạo trước ngày mở hệ thống.
- **Hạng C** — phân tích thứ cấp, tài liệu thực hành miền đào tạo của cộng đồng kỹ thuật và bài
  báo khoa học về dữ liệu giả lập như Synthea. Chỉ dùng làm gợi ý kiểm chứng cho nhịp làm mới,
  cách tổ chức kịch bản và cách sinh dữ liệu; mọi con số chỉ thấy ở hạng C đều ghi rõ là số
  thực hành tham khảo, chưa xác minh văn bản gốc của hãng HIS trong tài liệu này.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công khai
toàn bộ thiết kế miền đào tạo nội bộ, bộ kịch bản chuẩn hay lịch đặt lại dữ liệu của từng bệnh
viện khách hàng; bằng chứng công khai đến từ bệnh viện khách hàng và chương trình triển khai
mô tả cách họ dùng các hệ thống đó. Tài liệu này không bịa tên màn hình, tên trường hay ngưỡng
số của các hãng. Tương tự, VNPT HIS công bố quy trình triển khai mười bước có đào tạo nhân lực
bệnh viện và triển khai thử nghiệm trước khi triển khai chính thức, nhưng không nguồn công khai
nào trong phạm vi nghiên cứu này mô tả một môi trường đào tạo riêng kèm dữ liệu giả lập và đặt
lại dữ liệu của VNPT, Viettel hay FPT; không suy diễn rằng sản phẩm của họ đã có sẵn chức năng
này, và cũng không suy diễn ngược rằng họ chắc chắn không có, vì môi trường đào tạo có thể nằm
ở lớp triển khai riêng ngoài phần mềm HIS mà khách hàng nhìn thấy.

Hiện trạng thật của web-base-web tại nền `faf0c6cae`, kiểm bằng tìm kiếm trong `src` với các từ
khóa môi trường đào tạo, dữ liệu giả lập, người bệnh giả, kịch bản đào tạo và đặt lại dữ liệu:
chưa có màn hình quản trị môi trường đào tạo, chưa có sổ kịch bản đào tạo theo vai trò,
chưa có cơ chế cấp tài khoản và người bệnh đào tạo cho lớp học, chưa có lịch làm mới và đặt lại dữ liệu
đào tạo, chưa có dải cảnh báo phân biệt môi trường đào tạo với môi trường thật. Cổng hiện có
quản trị cơ sở, khoa phòng, tài khoản, vai trò và danh mục trên một môi trường duy nhất; muốn
đào tạo hôm nay chỉ có hai lựa chọn đều xấu là tập ngay trên dữ liệu đang vận hành hoặc dựng một
bản sao thủ công không ai quản trị, không đặt lại được và không biết còn giống bản thật hay
không. Đây là khoảng trống quản trị, không phải lỗi của một màn hình cụ thể.

## 2. Đối chiếu sản phẩm tương tự thật

### 2.1 NHS: không bao giờ đào tạo trên hồ sơ thật, dữ liệu giả lập phải nhận diện được

NHS England quy định rõ trong hướng dẫn dữ liệu giả lập: hồ sơ người bệnh thật tuyệt đối không
được dùng cho đào tạo, kiểm thử triển khai hay xử lý sự cố; khi có thể, kiểm thử và đào tạo
không diễn ra trên môi trường thật, vì NHS England cung cấp môi trường kiểm thử và đào tạo chứa
dữ liệu giả lập, dựng giống môi trường thật để bảo vệ an toàn người bệnh. Khi bất khả kháng phải
dùng dữ liệu giả lập trong môi trường thật, bản ghi giả lập phải nhận diện được ngay: số NHS bắt
đầu bằng 999 thuộc dải không bao giờ cấp cho người thật, họ bắt đầu bằng XXTESTPATIENT, địa chỉ
trỏ về đơn vị quản lý dữ liệu kiểm thử để thư gửi nhầm không tới người thật, người bệnh giả lập
đăng ký tại phòng khám giả lập, phải gỡ khỏi hệ thống đích khi kiểm thử xong, và tài khoản
người dùng kiểm thử bị cấm trong môi trường thật. Hướng dẫn đào tạo khi chuyển hệ thống lâm
sàng của NHS England yêu cầu nhà cung cấp có môi trường đào tạo dùng cơ sở dữ liệu người bệnh
giả, mô phỏng sát môi trường thật nhất có thể, không dùng để kiểm tra dữ liệu và không chứa dữ
liệu người bệnh thật; đào tạo lập kế hoạch ít nhất 6 tuần trước ngày mở hệ thống, gồm đào tạo
giảng viên, người dùng chủ chốt (super user) và người dùng cuối, và học viên cần thời gian tự
thực hành. Bài học cho OpenHIS gồm ba điểm: tách môi trường là nguyên tắc, không phải tiện ích;
dữ liệu giả lập phải tự khai là giả lập bằng mã và tên nhận diện được; và đào tạo là một hạng
mục sẵn sàng có lịch, có độ phủ đo được trước ngày mở, không phải buổi giới thiệu tùy hứng.

### 2.2 Epic Playground và Oracle Health TRAIN: bản sao giống thật, sai không hại ai, đặt lại hằng đêm

Các bệnh viện và trường đại học dùng Epic mô tả Epic Playground là môi trường đào tạo dùng dữ
liệu người bệnh hư cấu để học viên thực hành đúng quy trình sẽ dùng khi đi làm, kể cả tạo người
bệnh mới và mô phỏng liên ngành. Đại học Arkansas xây một bản sao Epic dùng dữ liệu giả lập thay
cho dữ liệu thật, vận hành giống hệt hệ thống hiện tại kể cả cảnh báo dị ứng và tương tác thuốc,
để học viên và nghiên cứu viên được cấp quyền như bác sĩ điều trị, ra y lệnh, viết ghi chú, mắc
lỗi và học từ lỗi mà không đặt ai vào nguy hiểm; lý do nêu thẳng là cấp quyền cao cho người chưa
đủ điều kiện trên môi trường thật là công thức gây lỗi. Đào tạo Epic tại các bệnh viện khách
hàng gắn với vai trò: học phần trực tuyến, lớp học theo công việc hằng ngày, sân tập chứa dữ
liệu hư cấu để luyện lại, và đánh giá đạt mới được cấp quyền hệ thống thật. Với Oracle Health
(Cerner Millennium), thực hành miền đào tạo TRAIN tách khỏi miền xây dựng, miền kiểm chứng và
miền vận hành thật; các tổ chức y tế công bố miền TRAIN là bản sao của hệ thống thật chỉ dùng
cho đào tạo và được làm mới hằng đêm để đón lớp mới, người bệnh mô phỏng được đặt lại trong cửa
sổ bảo trì đêm, tiến trình tập luyện sau giờ làm mới sẽ mất nên học viên được cảnh báo trước.
Ứng dụng cấp phát người bệnh đào tạo của một tổ chức dùng Cerner cấp riêng tên đăng nhập, mật
khẩu và người bệnh đào tạo cho từng học viên, đặt lại mỗi 24 giờ và giới hạn số bộ thông tin
đăng nhập mỗi ngày để học viên không giẫm lên dữ liệu của nhau. Bài học cho OpenHIS: môi trường
đào tạo phải giống thật về cấu hình và quyền theo vai trò, khác thật tuyệt đối về dữ liệu và
tích hợp ra ngoài; đặt lại dữ liệu là lịch vận hành có cửa sổ giờ cố định và cảnh báo mất tiến
trình; mỗi học viên một bộ tài khoản và người bệnh riêng là cơ chế chống va chạm dữ liệu trong
lớp, không phải xa xỉ.

### 2.3 MEDITECH Expanse và TrakCare: hệ thống kiểm thử, kịch bản đầu-cuối và độ phủ đào tạo

MEDITECH công bố đào tạo Expanse theo vai trò qua đối tác học trực tuyến: khóa học tương tác
riêng cho bác sĩ, điều dưỡng và nhân viên, bảng theo dõi hoàn thành, đánh giá và chứng nhận,
hỗ trợ nhập môn và đào tạo đúng lúc cần. Các bệnh viện khách hàng cấp quyền truy cập hệ thống
kiểm thử Expanse kèm tài liệu đào tạo cho từng nhóm nhân viên. Chương trình Expanse nhiều tổ
chức ở tây bắc Ontario chạy kiểm thử tích hợp vòng ba trong môi trường kiểm thử của từng tổ
chức đối tác, thực thi lại các kịch bản đầu-cuối đã phê duyệt bao phủ quy trình lâm sàng, giao
diện tích hợp, quyền theo vai trò, báo cáo, in và quét, thiết bị; trước đó các buổi giới thiệu
lưu động cho hơn 1.100 lượt nhân viên tự khám phá môi trường kiểm thử theo thực đơn kịch bản
như điều hướng hồ sơ, dùng thuốc, ra y lệnh và xếp lịch hẹn. Chương trình ba bệnh viện Norfolk
và Waveney công bố khoảng 18.000 nhân viên cần đào tạo, học trực tuyến mở trước, đào tạo lớp
học tập trung vào vai trò và quy trình, người dùng chủ chốt hỗ trợ trong và sau ngày mở. Với
TrakCare, North Tees and Hartlepool NHS Foundation Trust đào tạo 674 điều dưỡng và hộ lý, đạt
80% lực lượng lao động liên quan trước ngày mở chức năng nhập viện điều dưỡng, và đào tạo khoảng
90% nhân viên hồi sức tích cực trước ngày mở phân hệ hồi sức, gồm cả nhân viên hành chính, bác
sĩ, điều dưỡng và chuyên viên liên ngành. Kết luận trung thực: MEDITECH và TrakCare chứng minh
đào tạo theo vai trò, kịch bản đầu-cuối trên hệ thống kiểm thử và độ phủ đào tạo đo bằng phần
trăm lực lượng lao động là thực hành thật; thiết kế chi tiết miền đào tạo và lịch đặt lại dữ
liệu của hai hãng không công khai trong phạm vi nghiên cứu này.

### 2.4 Sinh dữ liệu giả lập: kịch bản trước, dữ liệu theo kịch bản, không sao chép hồ sơ thật

Thực hành miền đào tạo hạng C thống nhất sáu khối xây dựng: nhịp làm mới gắn với đợt đào tạo,
nâng cấp và thay đổi cấu hình lớn; chiến lược người bệnh đào tạo thiết kế quanh chương trình học
chứ không ngược lại, mỗi khóa xác định người bệnh cần có, tiền sử đi kèm gồm lượt khám, y lệnh,
kết quả, tài liệu và số bản sao để học viên không va chạm, cộng thêm bản dự phòng; kịch bản theo
vai trò như điều dưỡng cấp cứu, điều dưỡng khoa, bác sĩ, nhân viên tiếp nhận, đội phẫu thuật,
dược; quy ước đặt tên nhận diện được để người bệnh đào tạo không bao giờ bị nhầm với người thật;
tài khoản đào tạo phản chiếu đúng vị trí và quyền trên môi trường thật; và một chủ sở hữu miền
đào tạo phê duyệt làm mới, kiểm chứng cấu hình sau làm mới và ký xác nhận sẵn sàng trước khi lớp
học tiếp tục. Lỗi phải tránh được nêu thẳng: làm mới mà không dành thời gian nạp lại người bệnh
đào tạo, và sao chép người bệnh thật vào đào tạo khiến dữ liệu sức khỏe thật nằm trong môi
trường bảo mật thấp hơn. Về công cụ sinh dữ liệu, Synthea của MITRE là phần mềm nguồn mở giấy
phép Apache 2.0 mô phỏng vòng đời người bệnh giả lập và xuất hồ sơ theo HL7 FHIR, C-CDA, CSV,
tái lập được bằng hạt giống (seed) cố định; bài báo gốc trên tạp chí tin học y tế Hoa Kỳ khẳng
định hồ sơ giả lập dùng cho công nghiệp, đổi mới, nghiên cứu và giáo dục mà không vướng ràng
buộc pháp lý, riêng tư hay sở hữu trí tuệ. Giới hạn phải ghi rõ: Synthea mô hình hóa nhân khẩu
và bệnh tật Hoa Kỳ, tên người, mã bảo hiểm và danh mục thuốc không phải Việt Nam; OpenHIS học
cơ chế sinh dữ liệu tái lập bằng hạt giống và xuất chuẩn, còn nội dung người bệnh giả lập phải
viết theo quy trình, danh mục và bảo hiểm y tế Việt Nam.

### 2.5 VNPT HIS, Viettel HIS, FPT eHospital: đào tạo và thử nghiệm trước, chính thức sau

VNPT công bố quy trình triển khai VNPT HIS mười bước: khảo sát và tập hợp dữ liệu bệnh viện,
thống nhất tính năng và quy trình, thống nhất kế hoạch hạ tầng, đào tạo và thử nghiệm, lắp đặt
hạ tầng và thiết lập hệ thống, đào tạo nhân lực bệnh viện, triển khai thử nghiệm, đánh giá thử
nghiệm và điều chỉnh theo yêu cầu bổ sung, rồi mới lập kế hoạch và triển khai chính thức. Đây là
bằng chứng công khai rõ nhất trong nước rằng đào tạo và thử nghiệm là bước có tên, có thứ tự
trước vận hành chính thức, không phải việc làm sau khi mở hệ thống. Viettel Solutions công bố
hệ sinh thái bệnh viện thông minh gồm HIS, LIS, PACS, EMR, trục tích hợp HL7 FHIR và đào tạo,
chỉ đạo tuyến; FPT IS công bố FPT eHospital gồm HIS, LIS, RIS, PACS, EMR, kiểm soát tài chính,
tích hợp và quản trị tại hàng trăm bệnh viện, kèm đào tạo đội ngũ và chuẩn hóa quy trình lâm
sàng khi triển khai bệnh án điện tử. Cả ba hãng đều đào tạo và thử nghiệm theo từng cơ sở trong
thực tế thương mại, nhưng như đã ghi ở giới hạn trung thực, không nguồn công khai nào mô tả môi
trường đào tạo riêng, dữ liệu giả lập hay lịch đặt lại dữ liệu của họ. OpenHIS học thứ tự đào
tạo, thử nghiệm, đánh giá, chính thức của VNPT và nhịp triển khai theo cơ sở của Viettel, FPT,
đồng thời tự bổ sung lớp môi trường đào tạo quản trị được để bước đào tạo không phụ thuộc vào
lòng tốt của từng đội triển khai.

### 2.6 Pattern bị loại bỏ

- **Đào tạo ngay trên môi trường thật bằng hồ sơ thật** bị loại bỏ: sai thao tác thành sai hồ
  sơ, và học viên xem dữ liệu sức khỏe thật ngoài mục đích khám chữa bệnh.
- **Sao chép cơ sở dữ liệu thật rồi che tên** bị loại bỏ: che tên không đủ ẩn danh khi bệnh hiếm,
  khoa nhỏ và ngày khám cụ thể vẫn nhận diện được người, đồng thời đưa dữ liệu nhạy cảm vào môi
  trường bảo mật thấp hơn.
- **Một tài khoản đào tạo dùng chung cho cả lớp** bị loại bỏ: không truy vết được ai làm gì,
  học viên giẫm dữ liệu của nhau và không đo được kết quả từng người.
- **Một người bệnh giả lập cho cả lớp cùng sửa** bị loại bỏ: người đến sau thấy hồ sơ đã bị
  người trước sửa, kịch bản hỏng giữa buổi học.
- **Môi trường đào tạo nối tích hợp thật** bị loại bỏ: gửi bảo hiểm y tế, nhắn tin, đơn thuốc
  điện tử, kết quả xét nghiệm và thanh toán từ dữ liệu giả lập là sự cố thật.
- **Không dải cảnh báo, giao diện giống hệt môi trường thật không dấu hiệu phân biệt** bị loại
  bỏ: nhầm môi trường là rủi ro an toàn người bệnh, không phải lỗi trình bày.
- **Cấu hình đào tạo lệch bản thật nhiều tháng** bị loại bỏ: học viên học quy trình đã bị thay
  thế, ngày mở hệ thống thành ngày học lại từ đầu.
- **Đặt lại dữ liệu không lịch, không cảnh báo, không kiểm chứng sau đặt lại** bị loại bỏ: lớp
  học mất dữ liệu giữa buổi và không ai biết trạng thái chuẩn còn nguyên hay không.
- **Đánh giá đào tạo bằng điểm danh** bị loại bỏ: có mặt không chứng minh thao tác đúng; phải
  chấm kịch bản đầu-cuối theo vai trò.

## 3. Pháp lý Việt Nam và quyết định tự chọn

### 3.1 Khung pháp luật liên quan

Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 được Quốc hội thông qua ngày 26/6/2025, có hiệu lực
từ ngày 01/01/2026, cùng Nghị định 356/2025/NĐ-CP quy định chi tiết thi hành; Nghị định
13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân hết hiệu lực từ ngày 01/01/2026 nên các vòng nghiên cứu
trước dẫn Nghị định 13/2023 cần được đọc theo văn bản thay thế này. Tình trạng sức khỏe thuộc
dữ liệu cá nhân nhạy cảm. Điều 26 của Luật quy định riêng cho lĩnh vực sức khỏe: phải có sự
đồng ý của chủ thể dữ liệu trong quá trình thu thập, xử lý thông tin sức khỏe trừ trường hợp
khoản 1 Điều 19, áp dụng đầy đủ quy định bảo vệ dữ liệu cá nhân và pháp luật liên quan, và cơ
quan, tổ chức, cá nhân hoạt động trong lĩnh vực sức khỏe không cung cấp dữ liệu cá nhân cho bên
thứ ba là tổ chức cung cấp dịch vụ chăm sóc sức khỏe hoặc bảo hiểm sức khỏe, bảo hiểm nhân thọ
trừ khi có yêu cầu bằng văn bản của chủ thể dữ liệu hoặc thuộc trường hợp khoản 1 Điều 19. Hệ
quả trực tiếp cho vòng này: dùng hồ sơ người bệnh thật để đào tạo là xử lý thông tin sức khỏe
ngoài mục đích khám chữa bệnh và ngoài sự đồng ý đã cho; dữ liệu giả lập thật sự không gắn với
một con người cụ thể thì không phải dữ liệu cá nhân, nhưng dữ liệu suy ra từ hồ sơ thật dù đã
che tên vẫn có thể là dữ liệu cá nhân nhạy cảm và vẫn chịu Điều 26. Thông tư 13/2025/TT-BYT ngày
06/6/2025 hướng dẫn triển khai hồ sơ bệnh án điện tử, có hiệu lực từ ngày 21/7/2025, đặt nguyên
tắc hồ sơ bệnh án điện tử được lập, cập nhật, hiển thị, ký, lưu trữ, quản lý, sử dụng và khai
thác bằng phương tiện điện tử, bảo đảm đầy đủ thông tin theo Thông tư 32/2023/TT-BYT, tuân thủ
pháp luật về khám bệnh, chữa bệnh, dữ liệu, công nghệ thông tin, giao dịch điện tử, an toàn
thông tin mạng, an ninh mạng và bảo vệ dữ liệu cá nhân, yêu cầu hạ tầng công nghệ thông tin tối
thiểu và sẵn sàng phục hồi, truy xuất thông tin khi cần; lộ trình bệnh viện triển khai hồ sơ
bệnh án điện tử chậm nhất ngày 30/9/2025, cơ sở khám chữa bệnh khác có điều trị nội trú, ban
ngày và ngoại trú chậm nhất ngày 31/12/2026. Hệ quả: môi trường đào tạo phải dạy đúng thao tác
lập, ký và lưu trữ hồ sơ bệnh án điện tử như môi trường thật, nhưng chữ ký và hồ sơ trong đào
tạo không có giá trị pháp lý và phải nhận diện được là giả lập để không lẫn vào hồ sơ thật.
Thông tư 54/2017/TT-BYT với Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh, chữa
bệnh đặt đào tạo và sẵn sàng nhân lực trong bức tranh mức ứng dụng công nghệ thông tin của cơ
sở. Không văn bản nào trong các văn bản trên quy định lịch đặt lại dữ liệu đào tạo, số người
bệnh giả lập cho một lớp hay điểm đạt kịch bản; các con số ở mục 3.2 là quyết định tự chọn của
senior cho OpenHIS, ghi rõ không phải quy định pháp luật.

### 3.2 Quyết định tự chọn của senior, ghi rõ không phải quy định pháp luật

- Ba môi trường tách hẳn: vận hành thật, kiểm chứng và đào tạo. Môi trường đào tạo có cơ sở dữ
  liệu riêng, tài khoản riêng, địa chỉ truy cập riêng và không dùng chung phiên đăng nhập với
  môi trường thật; đăng nhập môi trường thật không mở được môi trường đào tạo và ngược lại.
- Dải cảnh báo cố định trên mọi màn hình môi trường đào tạo ghi bằng chữ: Môi trường đào tạo —
  dữ liệu giả lập, không dùng cho khám chữa bệnh. Bản in từ môi trường đào tạo đóng dấu chữ
  tương tự trên mọi trang; thiếu dải cảnh báo là lỗi chặn phát hành.
- Dữ liệu người bệnh trong đào tạo là giả lập 100%: họ tên bắt đầu bằng tiền tố nhận diện
  ZZFAKE kèm số thứ tự, mã người bệnh thuộc dải dành riêng không bao giờ cấp cho người thật, số
  định danh, số thẻ bảo hiểm y tế và số điện thoại là số giả thuộc dải dành riêng. Số bản ghi
  người bệnh không mang tiền tố giả lập trong môi trường đào tạo phải bằng 0, kiểm bằng truy
  vấn tự động sau mỗi lần đặt lại dữ liệu.
- Cấm sao chép hồ sơ thật vào đào tạo dưới mọi hình thức, kể cả đã che tên, trừ khi có đánh giá
  tác động bảo vệ dữ liệu cá nhân theo vòng 81 và phê duyệt của người chịu trách nhiệm bảo vệ
  dữ liệu; mặc định của hệ thống là chặn, không phải cho phép rồi nhắc.
- Danh mục tham chiếu không chứa dữ liệu cá nhân được đồng bộ từ môi trường thật gồm danh mục
  thuốc, danh mục thu phí, mã bệnh ICD, khoa phòng và chức vụ; nhân viên trong đào tạo là nhân
  vật giả lập, không dùng họ tên nhân viên thật kèm số định danh thật.
- Mọi tích hợp ra ngoài bị chặn hoặc mô phỏng trong môi trường đào tạo: liên thông bảo hiểm y
  tế, cổng dữ liệu Bộ Y tế, đơn thuốc điện tử, tin nhắn và thư điện tử tới người bệnh, thanh
  toán, thiết bị xét nghiệm và chẩn đoán hình ảnh thật. Số cuộc gọi tích hợp thật phát sinh từ
  môi trường đào tạo phải bằng 0, kiểm bằng nhật ký cổng tích hợp mỗi tuần.
- Đặt lại dữ liệu về trạng thái chuẩn hằng đêm trong cửa sổ giờ cố định ngoài giờ lớp học, cộng
  đặt lại theo yêu cầu giữa hai lớp trong tối đa 30 phút. Học viên được cảnh báo bằng chữ trên
  màn hình trước cửa sổ đặt lại tối thiểu 60 phút rằng tiến trình tập luyện sẽ bị xóa.
- Sau mỗi lần đặt lại, kiểm chứng tự động gồm đếm bản ghi theo bảng chuẩn, kiểm tra tiền tố giả
  lập, đăng nhập thử một tài khoản mỗi vai trò và mở thử một kịch bản mẫu; đặt lại chỉ được ghi
  là thành công khi kiểm chứng đạt 100%, thất bại thì môi trường giữ trạng thái đóng với lớp
  học và báo quản trị.
- Mỗi học viên một tài khoản đào tạo riêng phản chiếu đúng vai trò sẽ dùng trên môi trường thật,
  hết hạn tối đa 7 ngày sau khi lớp kết thúc; mỗi học viên được cấp bộ người bệnh giả lập riêng
  theo kịch bản cộng tối thiểu 20% bản dự phòng cho cả lớp để không va chạm dữ liệu.
- Kịch bản đào tạo theo tám vai trò: tiếp nhận, bác sĩ, điều dưỡng, dược, xét nghiệm, chẩn đoán
  hình ảnh, viện phí và bảo hiểm y tế, quản trị hệ thống. Mỗi kịch bản ghi mục tiêu, các bước,
  kết quả đúng kỳ vọng, lỗi thường gặp và tiêu chí đạt; điểm đạt tối thiểu 80% bước đúng và
  không mắc lỗi an toàn người bệnh nào trong kịch bản.
- Độ phủ đào tạo trước ngày mở hệ thống hoặc mở tính năng lớn: tối thiểu 90% nhân viên thuộc
  vai trò bị ảnh hưởng hoàn thành kịch bản đạt, 100% người dùng chủ chốt đạt trước lớp đại trà
  tối thiểu 5 ngày làm việc, và kế hoạch đào tạo lập tối thiểu 6 tuần trước ngày mở theo thực
  hành NHS.
- Đồng bộ cấu hình từ môi trường thật sang đào tạo tối thiểu mỗi tuần và trong tối đa 5 ngày làm
  việc sau mỗi bản phát hành lớn; màn hình quản trị hiển thị phiên bản hai môi trường cạnh nhau
  và số ngày lệch cấu hình, lệch quá 7 ngày thì báo cáo quản trị.
- Nhật ký môi trường đào tạo gồm ai mở lớp, ai cấp tài khoản, ai đặt lại dữ liệu, kết quả kiểm
  chứng và kết quả kịch bản của từng học viên, lưu tối thiểu 13 tháng; nhật ký không chứa dữ
  liệu người bệnh thật vì môi trường không có dữ liệu thật.
- Chủ sở hữu môi trường đào tạo là một vai trò có tên trong hệ thống, phê duyệt lịch đặt lại,
  bộ kịch bản và lần đồng bộ cấu hình; không có chủ sở hữu thì không mở lớp.

## 4. Thiết kế áp mẫu 3

Bốn màn hình quản trị tại web-base-web, tất cả theo mẫu 3: thanh trên xanh nước biển đậm
`#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc,
một màu xanh duy nhất, bảng và chữ trước, không thẻ nhiều màu, không chuyển sắc, trạng thái ghi
bằng chữ tiếng Việt có dấu đầy đủ và không dựa riêng vào màu để phân biệt. Dải cảnh báo môi
trường đào tạo là dòng chữ đậm cố định dưới thanh trên, không dùng màu nền sặc sỡ.

- **Tổng quan môi trường đào tạo**: trạng thái môi trường gồm Đang mở lớp, Đang đặt lại dữ liệu,
  Đóng chờ kiểm chứng, Lệch cấu hình; phiên bản môi trường đào tạo cạnh phiên bản môi trường
  thật, số ngày lệch cấu hình, lần đặt lại gần nhất và kết quả kiểm chứng, lần đặt lại kế tiếp,
  chủ sở hữu môi trường. Bốn con số an toàn hiển thị bằng chữ và số: bản ghi không mang tiền tố
  giả lập, cuộc gọi tích hợp thật, tài khoản đào tạo quá hạn, kịch bản chưa có người chịu trách
  nhiệm; cả bốn phải bằng 0.
- **Kịch bản đào tạo theo vai trò**: bảng toàn màn hình mỗi hàng một kịch bản gồm mã, tên tiếng
  Việt có dấu, vai trò, thời lượng dự kiến, số bước, điểm đạt tối thiểu, người chịu trách nhiệm
  và trạng thái Đang dùng, Đang sửa, Ngừng dùng. Lọc theo vai trò và trạng thái; mở chi tiết xem
  mục tiêu, các bước, kết quả đúng kỳ vọng, lỗi thường gặp và bộ người bệnh giả lập đi kèm.
- **Lớp học và học viên**: bảng các lớp gồm tên lớp, vai trò đào tạo, giảng viên, ngày học, số
  học viên, số tài khoản đã cấp, số bộ người bệnh giả lập đã cấp kèm dự phòng và tỉ lệ đạt kịch
  bản. Cấp tài khoản hàng loạt theo danh sách lớp, thu hồi và hết hạn tự động sau lớp; mỗi học
  viên một dòng kết quả gồm kịch bản đã làm, điểm, lỗi an toàn nếu có và kết luận Đạt hoặc Chưa
  đạt ghi bằng chữ.
- **Đặt lại dữ liệu và nhật ký**: lịch đặt lại hằng đêm và đặt lại theo yêu cầu, mỗi lần đặt lại
  một hàng gồm người yêu cầu, thời điểm bắt đầu và kết thúc, thời lượng, kết quả kiểm chứng
  từng hạng mục và kết luận Thành công hoặc Thất bại. Nút đặt lại ngay yêu cầu xác nhận hai
  bước và ghi lý do; nhật ký tra cứu theo người thao tác, lớp học và khoảng thời gian.

Quyền truy cập: chỉ vai trò quản trị hệ thống xem được bốn màn hình; mở lớp và cấp tài khoản cần
quyền quản trị đào tạo; đặt lại dữ liệu cần quyền vận hành môi trường đào tạo riêng, tách khỏi
quyền giảng dạy để giảng viên không tự xóa dữ liệu của lớp khác. Học viên chỉ đăng nhập môi
trường đào tạo bằng tài khoản được cấp, không thấy màn hình quản trị này. Mọi thao tác ghi đều
qua kiểm tra phía máy chủ và ghi nhật ký; giao diện không tự quyết định trạng thái môi trường.

## 5. Đề xuất P0–P2 đo được

### P0 — tách môi trường, dữ liệu giả lập và đặt lại an toàn, làm trước

- Môi trường đào tạo tách hẳn môi trường thật về cơ sở dữ liệu, tài khoản và địa chỉ truy cập,
  có dải cảnh báo chữ cố định trên mọi màn hình và dấu chữ trên bản in; kiểm tra trực tiếp 100%
  màn hình mẫu desktop và mobile đều thấy dải cảnh báo.
- Dữ liệu người bệnh giả lập 100% với tiền tố ZZFAKE và mã thuộc dải dành riêng; truy vấn đếm
  bản ghi người bệnh không mang tiền tố giả lập bằng 0 sau mỗi lần đặt lại, và chặn sao chép hồ
  sơ thật ở tầng hệ thống chứ không chỉ bằng quy định giấy.
- Tích hợp ra ngoài bị chặn hoặc mô phỏng toàn bộ; số cuộc gọi tích hợp thật từ môi trường đào
  tạo bằng 0 trong nhật ký cổng tích hợp kiểm mỗi tuần.
- Đặt lại dữ liệu hằng đêm và theo yêu cầu tối đa 30 phút, kèm kiểm chứng tự động đạt 100% mới
  mở lại cho lớp học; tỉ lệ lần đặt lại thành công có kiểm chứng đạt 100% trong báo cáo tháng.
- Mỗi học viên một tài khoản riêng theo vai trò và bộ người bệnh giả lập riêng cộng tối thiểu
  20% dự phòng; tài khoản hết hạn tối đa 7 ngày sau lớp, số tài khoản quá hạn còn đăng nhập
  được bằng 0.

### P1 — kịch bản theo vai trò, độ phủ và đồng bộ cấu hình

- Bộ kịch bản tám vai trò đầy đủ mục tiêu, bước, kết quả kỳ vọng, lỗi thường gặp và tiêu chí
  đạt; 100% kịch bản đang dùng có người chịu trách nhiệm và bộ người bệnh giả lập đi kèm.
- Chấm kịch bản đầu-cuối với điểm đạt tối thiểu 80% bước đúng và không lỗi an toàn người bệnh;
  kết quả từng học viên ghi vào hồ sơ năng lực vòng 76, tỉ lệ học viên có kết quả ghi nhận đạt
  100%.
- Độ phủ trước ngày mở: tối thiểu 90% nhân viên vai trò bị ảnh hưởng đạt kịch bản, 100% người
  dùng chủ chốt đạt trước tối thiểu 5 ngày làm việc, kế hoạch lập tối thiểu 6 tuần trước ngày
  mở; báo cáo độ phủ theo khoa phòng và vai trò.
- Đồng bộ cấu hình tối thiểu mỗi tuần và trong tối đa 5 ngày làm việc sau bản phát hành lớn; số
  ngày lệch cấu hình hiển thị công khai trong màn hình quản trị, lệch quá 7 ngày có báo cáo
  quản trị và tỉ lệ tuần lệch quá 7 ngày dưới 10%.

### P2 — nâng cao sau khi P0 và P1 ổn định

- Sinh bộ người bệnh giả lập tái lập bằng hạt giống cố định theo cơ chế Synthea nhưng nội dung
  Việt Nam hóa: tên, bảo hiểm y tế, danh mục thuốc và quy trình khám chữa bệnh trong nước; cùng
  một hạt giống sinh cùng một bộ dữ liệu để lớp học và kiểm thử dùng chung một chuẩn.
- Hai miền đào tạo song song để một miền đặt lại dữ liệu trong khi miền còn lại vẫn mở lớp, theo
  thực hành hai miền TRAIN luân phiên bảo trì; mục tiêu không lớp học nào bị hủy vì đặt lại dữ
  liệu trong một quý.
- Báo cáo quý hiệu quả đào tạo: tỉ lệ đạt lần đầu theo vai trò, lỗi thường gặp nhiều nhất, thời
  gian đặt lại trung vị và số phiếu bàn hỗ trợ vòng 71 trong 30 ngày đầu sau mở hệ thống phân
  theo nhóm đã đạt và chưa đạt kịch bản, để sửa kịch bản thay vì trách học viên.

## 6. Rủi ro, giới hạn và phê duyệt của senior

Rủi ro lớn nhất là môi trường đào tạo giống thật đến mức bị nhầm với thật, hoặc ngược lại lệch
thật đến mức học xong không dùng được; dải cảnh báo, mã giả lập nhận diện được và đồng bộ cấu
hình hằng tuần là ba chốt giữ hai rủi ro này, thiếu một chốt là không mở lớp. Rủi ro thứ hai là
dữ liệu giả lập quá sạch và quá ít, học viên không gặp ca khó, hồ sơ dài, dị ứng thuốc, trùng
tên và bảo hiểm y tế hết hạn như đời thật; bộ kịch bản phải chủ động chứa ca biên và lỗi thường
gặp, không chỉ ca thuận. Rủi ro thứ ba là đặt lại dữ liệu xóa mất bằng chứng học tập; kết quả
kịch bản và nhật ký lớp học phải nằm ngoài phạm vi đặt lại, chỉ dữ liệu tập luyện bị xóa. Giới
hạn: vòng này không quyết định nội dung chuyên môn của từng kịch bản lâm sàng, giảng viên là ai
hay lịch lớp của bệnh viện thật; đó là quyết định của ban chuyên môn và phòng đào tạo. Con số
30 phút, 60 phút, 7 ngày, 20%, 80%, 90%, 6 tuần và 13 tháng là quyết định tự chọn của senior dựa
trên thực hành hạng A, B, C và nhịp vận hành bệnh viện, cần hiệu chỉnh sau hai đợt đào tạo thật
đầu tiên.

Phê duyệt cấu trúc của senior: Senior tự phê duyệt cấu trúc bốn màn hình quản trị, nguyên tắc ba
môi trường tách hẳn, dữ liệu giả lập 100% nhận diện được, chặn tích hợp ra ngoài, đặt lại dữ
liệu hằng đêm có kiểm chứng, kịch bản tám vai trò với điểm đạt đo được và độ phủ đào tạo trước
ngày mở trong tài liệu này để đưa vào hàng đợi phát triển theo thứ tự P0, P1, P2. Phê duyệt này
không thay quyết định của bệnh viện thật về nội dung kịch bản lâm sàng, giảng viên và lịch lớp.

## 7. Nguồn tham khảo phân hạng

Hạng A:

- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, Điều 26 về thông tin sức khỏe, và Nghị định
  356/2025/NĐ-CP; Nghị định 13/2023/NĐ-CP hết hiệu lực từ ngày 01/01/2026:
  https://thuvienphapluat.vn/chinh-sach-phap-luat-moi/vn/ho-tro-phap-luat/chinh-sach-moi/89540/bao-ve-du-lieu-ca-nhan-doi-voi-thong-tin-suc-khoe-va-trong-hoat-dong-kinh-doanh-bao-hiem
- Thông tư 13/2025/TT-BYT ngày 06/6/2025 hướng dẫn triển khai hồ sơ bệnh án điện tử:
  https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf
- NHS England, hướng dẫn dữ liệu giả lập trong môi trường thật của dịch vụ chuyển tuyến điện tử:
  https://digital.nhs.uk/services/e-referral-service/document-library/synthetic-data-in-live-environments
- NHS England, hướng dẫn đào tạo khi chuyển hệ thống lâm sàng, môi trường đào tạo dùng cơ sở dữ
  liệu người bệnh giả và kế hoạch tối thiểu 6 tuần trước ngày mở:
  https://digital.nhs.uk/services/digital-services-for-integrated-care/clinical-system-migration-guide/migration-and-implementation/training
- MEDITECH, đào tạo Expanse theo vai trò cùng MedPower, theo dõi hoàn thành, đánh giá và chứng
  nhận: https://ehr.meditech.com/news/meditech-and-medpower-announce-online-training-partnership

Hạng B:

- Đại học Arkansas, bản sao Epic dùng dữ liệu giả lập giống hệt hệ thống thật cho đào tạo và
  nghiên cứu: https://medicine.uams.edu/dbmi/dept-news/electronic-medical-records-training-resource-developed-for-students-researchers/
- Epic Playground với dữ liệu người bệnh hư cấu trong đào tạo điều dưỡng và mô phỏng liên ngành:
  https://nursing.uth.edu/news/story/epic-education
- Miền đào tạo TRAIN của Oracle Health (Cerner) tại PHSA, làm mới hằng đêm và đặt lại người bệnh
  mô phỏng: https://cerneropstraining.phsa.ca/train-domain
- Ứng dụng cấp phát người bệnh đào tạo Cerner, cấp riêng tài khoản và người bệnh cho từng học
  viên, đặt lại mỗi 24 giờ:
  https://wiki.cerner.com/display/public/VIHACD/Using+the+Training+Patient+Allocator+App
- Chương trình MEDITECH Expanse tây bắc Ontario, kiểm thử tích hợp theo kịch bản đầu-cuối trong
  môi trường kiểm thử và buổi giới thiệu lưu động:
  https://bridgenw.ca/category/training-testing-go-live-readiness/
- North Tees and Hartlepool NHS Foundation Trust, đào tạo TrakCare đạt 80% điều dưỡng và hộ lý
  trước ngày mở: https://www.intersystems.com/uk/news/north-tees-nhs-improves-efficiency-of-nurse-admissions-process-with-intersystems-trakcare/
- VNPT HIS và quy trình triển khai mười bước có đào tạo nhân lực bệnh viện, triển khai thử
  nghiệm rồi mới chính thức: https://banhangvnpt.vn/ho-tro/vnpt-his-giai-phap-quan-ly-tong-the-benh-vien-2746
- Viettel Solutions, hệ sinh thái bệnh viện thông minh gồm HIS, LIS, PACS, EMR và đào tạo:
  https://solutions.viettel.vn/en/thong-nhat-hospital-cooperates-with-viettel-group-to-deploy-the-smart-hospital-solution-ecosystem
- FPT IS, hệ sinh thái FPT eHospital gồm HIS, LIS, RIS, PACS, EMR và quản trị:
  https://fpt-is.com/en/fpt-ready-to-partner-with-ministry-of-health-to-drive-breakthroughs-in-smart-end-to-end-healthcare/

Hạng C:

- Thực hành chiến lược miền đào tạo EHR: nhịp làm mới, người bệnh theo chương trình học, kịch
  bản theo vai trò, quy ước đặt tên, tài khoản đào tạo và chủ sở hữu miền:
  https://www.smartdatasimulator.com/training-domain-strategy.html
- Synthea, phần mềm nguồn mở sinh người bệnh giả lập xuất HL7 FHIR, C-CDA, CSV, tái lập bằng
  hạt giống: https://academic.oup.com/jamia/article/25/3/230/4098271
- Chương trình EPR Norfolk và Waveney, khoảng 18.000 nhân viên đào tạo theo vai trò và quy
  trình: https://www.nwepr.co.uk/2026/10/06/our-electronic-patient-record-a-programme-update/
