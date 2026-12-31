# Nghiên cứu vòng 94 — web-base-web: quản trị định danh người bệnh và hợp nhất hồ sơ trùng, chỉ mục người bệnh chính, hàng đợi nghi trùng, hợp nhất và tách hồ sơ có kiểm soát, mã đã thay thế còn tra cứu được

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 94 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không hợp nhất hay tách hồ sơ người bệnh
> thật nào và không thay quyết định của bệnh viện thật về quy chế quản lý hồ sơ bệnh án, tiếp đón
> hay thanh toán bảo hiểm y tế.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, tài khoản, vai trò, phân quyền, danh mục; vòng này đặt quản trị định danh người bệnh tại đây vì chỉ mục người bệnh chính là dữ liệu nền dùng chung cho mọi cổng lâm sàng, còn cảnh báo nghi trùng tại điểm tiếp đón phải hiện ngay trong cổng tiếp đón qua một lối vào chung |
| Nền mã nguồn | `af8878aa0` |
| Nhánh nghiên cứu | `dot-r94-baseweb-research` (worktree `~/workspace/wt-r94-research`) |
| Chủ đề vòng này | Quản trị định danh người bệnh và hợp nhất hồ sơ trùng (Master Patient Index, MPI): một người bệnh một mã hồ sơ chính, phát hiện nghi trùng ngay khi tiếp đón và rà soát định kỳ toàn bộ chỉ mục, hàng đợi nghi trùng có điểm khớp giải thích được, đối chiếu hai hồ sơ cạnh nhau, hợp nhất có phê duyệt hai người, tách hồ sơ khi hợp nhất nhầm, mã đã bị hợp nhất không xóa mà chuyển hướng sang mã còn hiệu lực, và chỉ số tỷ lệ trùng, tỷ lệ nhầm người đo được |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–93. Đã đối chiếu danh sách chủ đề tiền nhiệm trong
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
đời trang thiết bị y tế và tài sản, sao lưu khôi phục toàn hệ thống và diễn tập RPO/RTO, quản trị
vận hành tích hợp liên hệ thống HIS kèm hàng đợi thông điệp lỗi, quản trị sự cố y khoa và học tập an toàn người bệnh. Các vòng đó trả lời ai được vào hệ thống, danh mục nền đúng chưa, hệ thống
hỏng thì khôi phục thế nào, sự cố y khoa học tập ra sao. Vòng 94 trả lời câu hỏi khác và đứng
trước tất cả: người bệnh đang đứng ở quầy tiếp đón này có phải là người đã có hồ sơ ba năm trước
không, nếu hệ thống tạo thêm một mã nữa thì tiền sử dị ứng, thuốc đang dùng và kết quả xét nghiệm
cũ sẽ nằm ở mã nào, và khi phát hiện hai mã của cùng một người — hoặc nguy hiểm hơn, một mã đang
gánh dữ liệu của hai người khác nhau — ai được phép hợp nhất hay tách, dựa trên bằng chứng gì, và
làm sao khôi phục được nếu quyết định đó sai.

Cần phân biệt rõ với các vòng gần nhất, vì đây là chủ đề dễ bị coi là đã làm. Chất lượng dữ liệu
danh mục nền vòng 82 đo điểm sẵn sàng liên thông của danh mục và dữ liệu nền nói chung; vòng này
quản trị một thực thể duy nhất là danh tính người bệnh, nơi một quyết định khớp sai không chỉ làm
sai báo cáo mà đưa dị ứng và y lệnh của người này vào hồ sơ của người khác. Ánh xạ mã chuẩn vòng
64 nối mã địa phương sang mã dùng chung của danh mục; vòng này nối nhiều mã hồ sơ cục bộ về một
người thật, kèm quyền hợp nhất và tách là thao tác nghiệp vụ có hậu quả lâm sàng và tài chính.
Phân cấp danh mục đa cơ sở vòng 69 quản trị kế thừa cấu hình giữa các cơ sở; vòng này quản trị
cùng một người bệnh khám ở nhiều cơ sở trong chuỗi. Quản trị vận hành tích hợp vòng 92 xử lý
thông điệp lỗi và phát lại chống trùng giữa các hệ thống; vòng này là nơi sinh ra sự kiện hợp
nhất mà các hệ thống con như xét nghiệm, chẩn đoán hình ảnh và dược phải nhận được để đổi mã
theo, nếu không kết quả cũ sẽ treo dưới mã đã bị hợp nhất. Quản trị sự cố y khoa vòng 93 tiếp
nhận và học tập từ sự cố đã xảy ra; một hồ sơ nhầm người là một nguồn sinh sự cố y khoa, và vòng
này là hàng rào phòng ngừa đứng trước, còn khi nhầm người đã gây hậu quả thì hồ sơ sự cố thuộc
vòng 93. Phê duyệt hai người vòng 65 là cơ chế chung cho thay đổi nhạy cảm; vòng này áp cơ chế đó
vào một quyết định cụ thể là hợp nhất và tách hồ sơ người bệnh.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — cơ quan nhà nước, tổ chức chuẩn và tài liệu chính thức của hãng: NHS England về
  Dịch vụ nhân khẩu học cá nhân (Personal Demographics Service, PDS) và số NHS tại
  england.nhs.uk, cùng hướng dẫn sự cố chất lượng dữ liệu về số NHS trùng và hồ sơ nhầm người tại
  digital.nhs.uk; InterSystems công bố HealthShare Patient Index là chỉ mục người bệnh chính cấp
  doanh nghiệp với động cơ khớp xác định và xác suất, hồ sơ hợp thành và kiểm toán liên kết tại
  intersystems.com; tài liệu Oracle về hợp nhất dữ liệu người bệnh trùng, đối chiếu cạnh nhau và
  tách hồ sơ tại docs.oracle.com; Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện
  tử; Luật Căn cước năm 2023; Luật Khám bệnh, chữa bệnh năm 2023. Dùng để khẳng định nghĩa vụ và
  cấu trúc quản trị, không suy diễn màn hình không công bố.
- **Hạng B** — bệnh viện và nhà cung cấp vận hành thật công bố chính thức: tài liệu đào tạo quản
  trị toàn vẹn dữ liệu của một bệnh viện dùng Epic, mô tả hàng đợi hồ sơ nghi trùng, đánh dấu chờ
  hợp nhất và đánh dấu đã biết là hai người khác nhau tại legacy-one.lluh.org; nghiên cứu tình
  huống chỉ mục người bệnh chính cấp doanh nghiệp cho chuyển đổi sang Cerner của đối tác
  NextGate; FPT IS công bố FPT.eHospital và FPT.EMR quản lý thông tin người bệnh, đồng bộ dữ liệu
  nhân khẩu học tại fpt-is.com; VNPT công bố lộ trình hồ sơ bệnh án điện tử và VNPT EMR kết nối số
  định danh cá nhân tại vnpt.vn. Dùng cho cách hệ thống thật tổ chức hàng đợi, đối chiếu và hợp
  nhất.
- **Hạng C** — phân tích thứ cấp, bài tổng hợp thương mại và trang tư vấn: tổng hợp so sánh phần
  mềm khớp người bệnh nhắc tới MEDITECH Expanse; bài giới thiệu Viettel Digital Hospital; bài
  phân tích gộp tách hồ sơ người bệnh trùng và trùng thẻ BHYT tại myhospital.vn; phân tích chuẩn
  tỷ lệ hồ sơ trùng của AHIMA qua trang thứ cấp; phân tích Luật Bảo vệ dữ liệu cá nhân
  91/2025/QH15. Chỉ dùng làm gợi ý kiểm chứng; mọi con số, mốc thời gian và điều khoản chỉ thấy
  ở hạng C đều ghi rõ là chưa xác minh văn bản gốc, không bịa thành khẳng định.

Giới hạn trung thực xuyên suốt: Epic và MEDITECH không công bố công khai tài liệu quản trị chỉ
mục người bệnh chính trong các nguồn tra cứu được ở vòng này, bằng chứng Epic đến từ tài liệu đào
tạo của bệnh viện triển khai hạng B và bằng chứng MEDITECH chỉ ở hạng C, nên không suy diễn màn
hình của hai hãng đó. Tài liệu Oracle hạng A tra cứu được là của sản phẩm quản lý tiêm chủng,
không phải tài liệu lõi hồ sơ điện tử Oracle Health, nên chỉ dùng cho mẫu đối chiếu và tách hồ sơ
chung. HealthShare Patient Index là sản phẩm anh em cùng nhà InterSystems với TrakCare, không
phải chính phân hệ tiếp đón của TrakCare, nên không khẳng định TrakCare tự nó có đủ các chức
năng đó. Các nguồn công khai tra cứu được về VNPT HIS, Viettel HIS và FPT.eHospital mô tả quản lý
thông tin người bệnh, hồ sơ bệnh án điện tử và liên thông chứ không mô tả hàng đợi nghi trùng,
hợp nhất phê duyệt hai người hay tách hồ sơ, nên không suy diễn rằng các sản phẩm đó không có
tính năng này trong bản triển khai thật. Nghiên cứu này không khẳng định OpenHIS hiện đang có
chỉ mục người bệnh chính nào đang chạy thật.

## 2. Hệ thống quốc tế thật: trùng hồ sơ là lỗi thường, nhầm người là lỗi nguy hiểm

### 2.1 NHS PDS: một số định danh quốc gia, mã bị hợp nhất không biến mất mà bị thay thế

NHS England vận hành PDS là cơ sở dữ liệu nhân khẩu học quốc gia gắn với số NHS duy nhất cho mỗi
người bệnh. Hai loại lỗi được phân biệt rạch ròi: trùng số là một người có từ hai số NHS trở lên,
còn nhầm người (confusion) là một số NHS đang bị hai người trở lên cùng dùng, được coi là sự cố
chất lượng dữ liệu nghiêm trọng và rủi ro an toàn người bệnh. Khi xác nhận trùng, hồ sơ được hợp
nhất, giữ lại một số, số còn lại bị thay thế (superseded) chứ không xóa: PDS giữ liên kết hệ
thống giữa hai số, tra cứu bằng số đã bị thay thế vẫn trả về hồ sơ của số còn hiệu lực, và hệ
thống tiêu thụ dữ liệu phải tự cập nhật sang số mới nhất. Việc cấp số và xử lý trường hợp phức
tạp thuộc Văn phòng quốc gia của PDS, không để từng cơ sở tự quyết. Bài học áp dụng: mã hồ sơ đã
bị hợp nhất phải tra cứu được mãi mãi và tự chuyển hướng sang mã chính, vì vòng tay, phiếu xét
nghiệm, hóa đơn và hồ sơ giấy cũ vẫn mang mã đó; và nhầm người phải là hàng đợi ưu tiên cao nhất,
tách khỏi hàng đợi trùng thông thường.

### 2.2 Epic qua bệnh viện triển khai: hàng đợi nghi trùng theo trọng số, đánh dấu đã biết là hai người

Theo tài liệu đào tạo hạng B của bệnh viện dùng Epic, khi tạo hồ sơ người bệnh mới hệ thống tự
kiểm tra các hồ sơ tương tự và hiện cửa sổ chọn người bệnh để nhân viên tiếp đón chọn hồ sơ cũ
thay vì tạo mới. Người dùng phát hiện nghi trùng có thể đánh dấu cặp hồ sơ chờ hợp nhất, cặp đó
vào báo cáo sự kiện định danh và hàng đợi hồ sơ đã đánh dấu; hệ thống cũng tự sinh hàng đợi nghi
trùng nhóm theo trọng số điểm khớp. Chuyên viên toàn vẹn dữ liệu rà soát từng cặp, quyết định hợp
nhất hoặc đánh dấu đã biết là hai người khác nhau (known not duplicate) để cặp đó không bị đề
xuất lại vô hạn. Mẫu rút ra: phòng ngừa tại quầy tiếp đón rẻ hơn dọn dẹp về sau, nhưng vẫn cần
một hàng đợi chuyên trách có người chịu trách nhiệm; và quyết định "hai người khác nhau" cũng là
một quyết định quản trị phải ghi lại, nếu không hệ thống sẽ hỏi lại cùng một cặp song sinh mỗi
tháng.

### 2.3 Oracle và InterSystems: đối chiếu cạnh nhau, chọn giá trị sống sót, tách được, kiểm toán đủ

Tài liệu Oracle hạng A mô tả trang hồ sơ nghi trùng: xem hai hồ sơ cạnh nhau, chọn từng trường
đúng khi hai bên lệch nhau như ngày sinh, xem trước quan hệ, lịch hẹn và thủ thuật sẽ chuyển sang
hồ sơ đích, xác nhận hợp nhất, hoặc chọn "hai người bệnh khác nhau" để hệ thống thôi coi là
trùng; lịch sử hợp nhất cho phép tách hồ sơ (unmerge) khi hợp nhất nhầm. InterSystems công bố
HealthShare Patient Index khớp bằng logic xác định và xác suất trên dữ liệu đã chuẩn hóa, tự tạo
hồ sơ nhân khẩu học hợp thành cho mỗi người, dùng quy tắc nguồn tin cậy nhất cấu hình được khi
các nguồn lệch nhau, hiện toàn bộ hồ sơ nguồn trên một màn hình để kiểm chứng thủ công, và kiểm
toán mọi cập nhật cùng mọi quyết định liên kết hay hủy liên kết. Mẫu rút ra: hợp nhất không phải
một nút bấm mà là một quyết định có xem trước hậu quả, chọn giá trị sống sót theo trường, ghi
lịch sử và đảo ngược được; điểm khớp phải kèm lý do khớp theo từng trường để người rà soát tin
được quyết định của mình.

### 2.4 Chuẩn tỷ lệ trùng qua nguồn thứ cấp: mục tiêu một phần trăm, trần nhầm người đặt trước

Theo phân tích hạng C chưa xác minh văn bản gốc của AHIMA, tỷ lệ hồ sơ trùng khoảng một phần
trăm được coi là chuẩn đạt được với quản trị dữ liệu tốt, trong khi nhiều bệnh viện chưa tối ưu
nằm ở mức cao hơn nhiều; cùng nguồn cảnh báo cách nhanh nhất hạ tỷ lệ trùng là hợp nhất tự động
mạnh tay hơn, và mỗi lần hợp nhất sai là một hồ sơ nhầm người chứa dị ứng, thuốc và kết quả của
người khác. Bài học áp dụng: đặt trần nhầm người bằng không chấp nhận trước, rồi tỷ lệ trùng là
kết quả đạt được trong trần đó; không bao giờ đặt chỉ tiêu giảm tỷ lệ trùng cho nhân viên tiếp
đón theo cách khuyến khích hợp nhất bừa. Con số một phần trăm ở đây chỉ là gợi ý hạng C để senior
tự chọn mục tiêu đo được, không phải chuẩn pháp lý.

## 3. Hệ thống Việt Nam thật: định danh đã có số định danh cá nhân, quản trị trùng chưa thấy công bố

Các nguồn hạng B và C tra cứu được cho thấy thị trường trong nước đã đi xa ở lớp định danh: VNPT
EMR và FPT.EMR triển khai hồ sơ bệnh án điện tử kết nối số định danh cá nhân, đồng bộ dữ liệu
nhân khẩu học người bệnh, ký số và liên thông bảo hiểm xã hội, Bộ Y tế; Viettel Digital Hospital
quản lý toàn bộ quy trình từ tiếp đón tới ra viện trên nền tảng web và vi dịch vụ. Bài phân tích
hạng C về gộp tách hồ sơ người bệnh trùng mô tả đúng thực tế vận hành Việt Nam: trùng mã sinh ra
ở khâu tiếp đón do nhập tay sai họ tên hoặc năm sinh, không đối chiếu căn cước trước khi tạo hồ
sơ, mã tạm cấp cứu và trẻ nhỏ quên gộp lại, đổi số điện thoại, đăng ký hộ bằng số điện thoại
người thân, và hậu quả lộ ra ở thu ngân khi tạm ứng nằm dưới mã này còn y lệnh nằm dưới mã kia,
hoặc cổng giám định BHYT trả cảnh báo trùng định danh. Trong các nguồn đó không thấy mô tả hàng
đợi nghi trùng có điểm khớp giải thích được, hợp nhất phê duyệt hai người, mã đã thay thế chuyển
hướng, tách hồ sơ có kiểm chứng công nợ và BHYT như một chức năng quản trị công bố; điều này chỉ
là giới hạn của nguồn công khai, không phải khẳng định sản phẩm thật không có. Điểm chung của
thị trường trong nước: lớp định danh bằng căn cước và liên thông được công bố rõ, còn lớp quản
trị vòng đời danh tính phía bệnh viện — phòng ngừa trùng tại tiếp đón, hàng đợi rà soát, hợp nhất
và tách có kiểm soát, chỉ số tỷ lệ trùng và nhầm người — không thấy công bố như một phân hệ quản
trị trong HIS. Đó chính là khoảng trống vòng 94 thiết kế, và nó dùng lại danh mục cơ sở, khoa
phòng, tài khoản và phân quyền mà web-base-web đã quản trị.

## 4. Pháp lý Việt Nam liên quan và quyết định tự chọn đo được

Các nghĩa vụ pháp lý chạm trực tiếp chủ đề này, với mức xác minh ghi rõ từng mục:

- **Thông tư 13/2025/TT-BYT** ngày 06/06/2025 hướng dẫn triển khai hồ sơ bệnh án điện tử, hiệu lực từ 21/07/2025: Điều 1 yêu cầu kết nối thông tin hồ sơ bệnh án điện tử với số định danh cá nhân của công dân Việt Nam và người nước ngoài đã được cấp tài khoản định danh điện tử theo
  pháp luật về căn cước; bệnh viện triển khai hồ sơ bệnh án điện tử chậm nhất 30/09/2025, cơ sở
  khác có điều trị nội trú, ban ngày và ngoại trú hoàn thành chậm nhất 31/12/2026. Hệ quả thiết
  kế: số định danh cá nhân là khóa nối hồ sơ bệnh án điện tử, nên hai mã hồ sơ mang cùng một số
  định danh cá nhân là nghi trùng phải xử lý, và một mã hồ sơ mang số định danh của người khác là
  nhầm người phải tách.
- **Hướng dẫn triển khai của Cục Khoa học công nghệ và Đào tạo** về hồ sơ bệnh án điện tử, tra cứu
  được ở dạng văn bản trình ký chưa xác minh bản chính thức đã ban hành: dùng số định danh cá
  nhân làm mã định danh trong suốt quá trình khám bệnh, chữa bệnh; người bệnh chưa có số định
  danh cá nhân hoặc tài khoản định danh điện tử thì cơ sở tạo mã định danh cho người bệnh, bảo
  đảm tính duy nhất gắn với người bệnh và quản lý, kết nối, chia sẻ được khi cần. Mốc này phải
  đối chiếu văn bản chính thức trước khi triển khai thật.
- **Luật Căn cước năm 2023** số 26/2023/QH15, hiệu lực từ 01/07/2024: Điều 12 quy định số định
  danh cá nhân là dãy mười hai chữ số do Cơ sở dữ liệu quốc gia về dân cư xác lập cho mỗi công
  dân Việt Nam, thống nhất quản lý toàn quốc và không lặp lại ở người khác. Đây là căn cứ để coi
  số định danh cá nhân là khóa khớp xác định mạnh nhất, đồng thời là dữ liệu phải che một phần
  trên màn hình hàng đợi và chỉ hiện đầy đủ cho vai trò được cấp quyền riêng.
- **Quyết định 2153/QĐ-BYT** ban hành quy chế xác lập, sử dụng và quản lý mã định danh y tế, theo
  nguồn Bảo hiểm xã hội Việt Nam hạng B: mỗi người dân chỉ một mã định danh y tế duy nhất và tồn tại suốt đời, mã gồm mười ký tự là mã số bảo hiểm xã hội, cơ sở y tế có trách nhiệm quản lý mã
  định danh y tế của người bệnh bảo đảm riêng tư, an toàn và bảo mật. Quan hệ chuyển tiếp giữa
  mã định danh y tế, mã số bảo hiểm xã hội và số định danh cá nhân đang thay đổi theo Đề án 06,
  nên hệ thống phải lưu cả ba loại mã kèm loại mã và nguồn cấp, không ghi đè lẫn nhau.
- **Quyết định 06/QĐ-TTg** ngày 06/01/2022 phê duyệt Đề án 06: từng bước thay giấy tờ cá nhân
  bằng căn cước công dân và ứng dụng định danh điện tử quốc gia, trong đó có thẻ BHYT; theo Bảo
  hiểm xã hội Việt Nam, cơ sở khám chữa bệnh BHYT đã triển khai khám chữa bệnh bằng căn cước công
  dân và tra cứu thẻ BHYT bằng số định danh cá nhân. Hệ quả thiết kế: quầy tiếp đón quét căn cước
  là điểm phòng ngừa trùng chính, không phải nhập tay họ tên.
- **Luật Khám bệnh, chữa bệnh năm 2023**, hiệu lực từ 01/01/2024: hồ sơ bệnh án là tập hợp dữ
  liệu của người bệnh trong quá trình khám bệnh, chữa bệnh tại cơ sở. Hợp nhất hay tách hồ sơ
  không được làm mất, sửa nội dung chuyên môn đã ký trong hồ sơ bệnh án; nó chỉ đổi mã hồ sơ mà
  lượt khám thuộc về, kèm vết kiểm toán đầy đủ.
- **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15**, hiệu lực từ 01/01/2026: theo phân tích thứ cấp
  hạng C chưa xác minh văn bản gốc, tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm. Hệ quả trực
  tiếp: hàng đợi nghi trùng hiện thông tin nhân khẩu học của hai người cạnh nhau là màn hình nhạy
  cảm bậc nhất của cổng, phải là quyền riêng, che số định danh, và mọi lần xem, hợp nhất, tách
  đều ghi vết kiểm toán.

Pháp luật Việt Nam quy định rõ khóa định danh và nghĩa vụ kết nối hồ sơ bệnh án điện tử với số
định danh cá nhân, nhưng không quy định một tỷ lệ hồ sơ trùng mục tiêu, một thời hạn xử lý hàng
đợi nghi trùng hay một quy trình hợp nhất, tách hồ sơ cụ thể trong các nguồn tra cứu được ở vòng
này. Mọi con số ngoài các mốc pháp lý đã nêu dưới đây là quyết định tự chọn của senior để đo được
khi triển khai, không phải quy định pháp luật, và bệnh viện thật phải phê duyệt lại theo quy chế
quản lý hồ sơ bệnh án của mình trước khi cam kết.

Quyết định tự chọn đo được:

1. **Khóa khớp xác định trước, điểm khớp giải thích được sau.** Cùng số định danh cá nhân hoặc
   cùng mã số bảo hiểm xã hội đã xác thực là nghi trùng chắc chắn phải vào hàng đợi; họ tên, ngày
   sinh, giới tính, địa chỉ và số điện thoại chỉ tạo điểm khớp kèm lý do theo từng trường, không
   bao giờ tự động hợp nhất chỉ dựa trên họ tên và ngày sinh. Số điện thoại không bao giờ là khóa
   duy nhất, vì người thân đăng ký hộ dùng chung số.
2. **Hợp nhất là quyết định hai người khi đã có hậu quả.** Cặp hồ sơ mà cả hai đều đã có lượt
   khám, y lệnh, kết quả cận lâm sàng, tạm ứng, công nợ hoặc hồ sơ BHYT đã gửi cổng giám định
   phải qua phê duyệt hai người theo cơ chế vòng 65; người đề xuất không tự phê duyệt. Cặp hồ sơ
   rỗng chưa có lượt khám được xử lý một người nhưng vẫn ghi vết đầy đủ.
3. **Mã bị hợp nhất không xóa, chuyển hướng vĩnh viễn.** Mã đã bị hợp nhất chuyển trạng thái đã
   thay thế, tra cứu bằng mã cũ, in lại phiếu cũ hay quét vòng tay cũ đều về mã chính kèm thông
   báo đầy đủ câu; mã đã thay thế không bao giờ cấp lại cho người khác, đúng mẫu số NHS bị thay thế của PDS.
4. **Tách hồ sơ là chức năng bắt buộc, không phải sửa tay trong cơ sở dữ liệu.** Mọi hợp nhất đều
   tách lại được về trạng thái trước hợp nhất theo từng lượt khám; nghi nhầm người vào hàng đợi
   ưu tiên cao nhất, xử lý trong tối đa 1 ngày làm việc, và trong lúc chờ tách hồ sơ đó hiện cảnh
   báo đầy đủ câu ở mọi cổng lâm sàng.
5. **Mã tạm có hạn rà soát.** Hồ sơ cấp cứu chưa rõ danh tính, trẻ sơ sinh chưa có số định danh
   cá nhân và người nước ngoài chưa có tài khoản định danh điện tử được cấp mã tạm gắn hạn rà
   soát tối đa 72 giờ; quá hạn chưa gắn được danh tính thật phải hiện cảnh báo trên màn hình tổng
   quan, không để mã tạm sống lặng lẽ thành hồ sơ thứ hai.
6. **Chuẩn hóa tên tiếng Việt khi so khớp, giữ nguyên khi hiển thị.** So khớp bỏ dấu, không phân
   biệt hoa thường, chấp nhận đảo thứ tự họ và tên, thiếu tên đệm, ngày sinh chỉ có năm; hiển thị
   luôn giữ họ tên có dấu đầy đủ như giấy tờ. Song sinh cùng ngày sinh, cùng địa chỉ, cùng số
   điện thoại người thân phải hiện cảnh báo riêng và không bao giờ được đề xuất hợp nhất tự động.
7. **Chỉ số đặt trần nhầm người trước tỷ lệ trùng.** Mục tiêu tự chọn tỷ lệ hồ sơ trùng tối đa
   một phần trăm tổng số hồ sơ đang hoạt động sau đợt rà soát đầu tiên, gợi ý từ chuẩn hạng C đã
   nêu; số hồ sơ nhầm người phát hiện được phải bằng không chấp nhận, mỗi trường hợp là một sự cố
   chuyển sang sổ sự cố y khoa vòng 93. Hàng đợi nghi trùng thường xử lý trong tối đa 5 ngày làm
   việc, mục tiêu tối thiểu 95% đúng hạn mỗi kỳ.

## 5. Hiện trạng thật của web-base-web đối với chủ đề này

Đọc mã nguồn tại nền `af8878aa0`: cổng có các trang cơ sở, ứng dụng, từ điển, cấu hình toàn cục,
danh mục thuốc, danh mục thu phí và quản trị người dùng, nhưng chưa có màn hình tổng quan định
danh người bệnh, chưa có hàng đợi nghi trùng, chưa có đối chiếu hai hồ sơ cạnh nhau, chưa có hợp
nhất phê duyệt hai người, chưa có tách hồ sơ, chưa có mã đã thay thế chuyển hướng và chưa có chỉ
số tỷ lệ trùng hay nhầm người. Tìm trong `src` không thấy trang hợp nhất hồ sơ, nghi trùng hay
chỉ mục người bệnh chính; các nhắc tới định danh người bệnh hiện có nằm trong tài liệu nghiên
cứu các vòng trước, không phải chức năng đang chạy. Vì vậy vòng 94 thiết kế lớp quản trị còn
thiếu, không giả định đã có, và không khẳng định gì về quy trình giấy, bảng tính rà soát hay hệ
thống riêng mà bệnh viện đích đang dùng để dọn hồ sơ trùng.

## 6. Thiết kế đề xuất theo mẫu 3: bốn màn hình, bảng và chữ trước

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, một màu xanh duy nhất, bảng và chữ
trước, trạng thái ghi bằng chữ đầy đủ chứ không dựa riêng vào màu, tiếng Việt có dấu đầy đủ.
Bốn màn hình đề xuất, đều là bảng toàn màn hình có bộ lọc theo cơ sở, trạng thái xử lý và mức
chắc chắn của nghi trùng:

1. **Tổng quan định danh người bệnh.** Một dòng cho mỗi nhóm chỉ số: tổng số hồ sơ đang hoạt
   động, tỷ lệ hồ sơ trùng ước tính, cặp nghi trùng đang chờ theo mức chắc chắn, nghi nhầm người
   đang mở, mã tạm quá hạn rà soát 72 giờ, cặp đã đánh dấu hai người khác nhau, hợp nhất và tách
   hồ sơ trong kỳ. Dòng cảnh báo đầy đủ câu, ví dụ: "Một mã hồ sơ đang chứa lượt khám của hai số
   định danh cá nhân khác nhau — đang chờ tách hồ sơ, hạn xử lý hôm nay".
2. **Hàng đợi nghi trùng.** Mỗi dòng một cặp hồ sơ: hai mã hồ sơ, họ tên có dấu đã che một phần
   số định danh cá nhân, ngày sinh, lý do nghi trùng ghi đầy đủ câu theo từng trường khớp và
   lệch, nguồn phát hiện là tiếp đón, rà soát định kỳ hay cổng giám định BHYT, người được giao xử
   lý và hạn xử lý. Cặp song sinh hiện cảnh báo riêng; cặp đã quyết định hai người khác nhau
   không xuất hiện lại trừ khi có bằng chứng định danh mới.
3. **Đối chiếu và hợp nhất, tách hồ sơ.** Hai hồ sơ cạnh nhau theo từng trường nhân khẩu học,
   từng loại mã định danh kèm nguồn cấp, số lượt khám, y lệnh, kết quả cận lâm sàng, tạm ứng,
   công nợ và trạng thái hồ sơ BHYT của mỗi bên; chọn mã chính, chọn giá trị sống sót cho trường
   lệch nhau, xem trước toàn bộ hậu quả chuyển đổi rồi mới gửi phê duyệt hai người khi cả hai bên
   đều đã có hậu quả nghiệp vụ. Tách hồ sơ dùng cùng màn hình theo chiều ngược lại, chọn từng
   lượt khám trả về hồ sơ gốc.
4. **Lịch sử hợp nhất và mã đã thay thế.** Mỗi dòng một quyết định: cặp mã, người đề xuất, người
   phê duyệt, bằng chứng định danh đã đối chiếu, thời điểm, trạng thái mã đã thay thế và kết quả
   thông báo cho các hệ thống con xét nghiệm, chẩn đoán hình ảnh, dược. Tra cứu bất kỳ mã cũ nào
   cũng về màn hình này rồi chuyển hướng sang mã chính.

## 7. Mẫu thiết kế không hợp bị loại bỏ

- **Tự động hợp nhất theo điểm số không người duyệt** bị loại bỏ: hạ tỷ lệ trùng nhanh nhất
  nhưng sinh hồ sơ nhầm người, là lỗi nguy hiểm nhất của chủ đề này; điểm số chỉ xếp thứ tự hàng
  đợi cho người rà soát, không tự quyết định danh tính của một con người.
- **Xóa hẳn mã hồ sơ trùng sau hợp nhất** bị loại bỏ: vòng tay, phiếu xét nghiệm, hóa đơn và hồ
  sơ giấy cũ vẫn mang mã đó; mã phải sống ở trạng thái đã thay thế và chuyển hướng vĩnh viễn,
  đúng mẫu PDS, không bao giờ cấp lại cho người khác.
- **Dùng số điện thoại làm khóa duy nhất của người bệnh** bị loại bỏ: cha mẹ đăng ký cho con,
  vợ chồng dùng chung số, số điện thoại đổi chủ; số điện thoại chỉ là một trường điểm khớp yếu.
- **Hợp nhất một cú nhấp không xem hậu quả** bị loại bỏ: tạm ứng, công nợ, hồ sơ BHYT đã gửi
  cổng giám định và kết quả cận lâm sàng treo dưới mã cũ là hậu quả thật; màn hình đối chiếu phải
  hiện đủ trước khi phê duyệt, và hệ thống con phải nhận sự kiện đổi mã.
- **Chỉ hiện điểm khớp phần trăm không lý do** bị loại bỏ: người rà soát không thể chịu trách
  nhiệm về một con số không giải thích được; từng trường khớp và lệch phải ghi đầy đủ câu, đặc
  biệt trường lệch như ngày sinh khác nhau hay giới tính khác nhau.
- **Bảng xếp hạng quầy tiếp đón theo số hồ sơ trùng tạo ra** bị loại bỏ: xếp hạng trừng phạt sẽ
  dạy nhân viên hợp nhất bừa cho đẹp số; chỉ số nguồn tạo trùng chỉ dùng để đào tạo và sửa quy
  trình quét căn cước, không gắn kỷ luật.

## 8. Đề xuất P0–P2 đo được

### P0 — chặn trùng tại tiếp đón, hàng đợi nghi trùng và hợp nhất có kiểm soát

- Quét căn cước hoặc nhập số định danh cá nhân tại tiếp đón phải tra chỉ mục trước khi tạo mã
  mới; tạo mã thứ hai mang cùng số định danh cá nhân đã xác thực bị chặn và chuyển thành cặp nghi
  trùng, đúng trong 100% trường hợp kiểm thử.
- Hàng đợi nghi trùng hiện lý do khớp và lệch theo từng trường ghi đầy đủ câu, số định danh cá
  nhân che một phần; cặp đã quyết định hai người khác nhau không đề xuất lại, số cặp đề xuất lại
  sai phải bằng 0 trong dữ liệu kiểm thử.
- Hợp nhất cặp hồ sơ cả hai đều đã có lượt khám hoặc công nợ phải qua phê duyệt hai người, người
  đề xuất không tự phê duyệt được trong 100% trường hợp kiểm thử; mã bị hợp nhất chuyển trạng
  thái đã thay thế và tra cứu mã cũ chuyển hướng sang mã chính trong 100% trường hợp kiểm thử.
- Tách hồ sơ khôi phục đúng từng lượt khám về hồ sơ gốc và ghi vết đầy đủ; nghi nhầm người xử lý
  trong tối đa 1 ngày làm việc, hồ sơ chờ tách hiện cảnh báo đầy đủ câu ở mọi cổng lâm sàng.

### P1 — chuẩn hóa tên tiếng Việt, mã tạm có hạn và chỉ số tỷ lệ trùng

- So khớp tên tiếng Việt bỏ dấu, đảo thứ tự họ tên, thiếu tên đệm và ngày sinh chỉ có năm đưa
  đúng cặp nghi trùng vào hàng đợi trong tối thiểu 95% trường hợp kiểm thử có chủ đích; cặp song
  sinh không bao giờ được đề xuất hợp nhất tự động.
- Mã tạm cấp cứu, trẻ sơ sinh và người nước ngoài chưa có định danh gắn hạn rà soát tối đa 72
  giờ; mã tạm quá hạn chưa gắn danh tính thật hiện cảnh báo, số mã quá hạn không cảnh báo phải
  bằng 0 trong dữ liệu kiểm thử.
- Hàng đợi nghi trùng thường xử lý trong tối đa 5 ngày làm việc, mục tiêu tối thiểu 95% đúng hạn
  mỗi kỳ; tỷ lệ hồ sơ trùng sau đợt rà soát đầu tiên tối đa một phần trăm tổng số hồ sơ đang
  hoạt động, số hồ sơ nhầm người phải bằng 0 chấp nhận và mỗi trường hợp chuyển sổ sự cố vòng 93.
- Ba quyền riêng xem hàng đợi nghi trùng, đề xuất hợp nhất, phê duyệt hợp nhất và tách hồ sơ;
  tài khoản chỉ có quyền tiếp đón bị chặn phê duyệt trong 100% trường hợp kiểm thử, mọi lần xem
  số định danh đầy đủ ghi vết kiểm toán.

### P2 — liên thông sự kiện đổi mã và rà soát định kỳ toàn chỉ mục

- Sự kiện hợp nhất và tách hồ sơ phát tới xét nghiệm, chẩn đoán hình ảnh, dược và thanh toán
  theo thông điệp hợp nhất hồ sơ người bệnh HL7 ADT A40 hoặc liên kết Patient của FHIR; hệ thống
  con chưa xác nhận đổi mã hiện trong hàng đợi vận hành tích hợp vòng 92, chênh lệch số kết quả
  treo dưới mã đã thay thế phải bằng 0 sau khi xác nhận đủ.
- Rà soát định kỳ toàn bộ chỉ mục mỗi quý bằng khớp xác định trước, điểm khớp sau; mục tiêu mỗi
  quý giảm tồn đọng cặp nghi trùng mức chắc chắn cao về 0 và báo cáo nguồn tạo trùng theo quầy,
  ca trực để đào tạo, không xếp hạng trừng phạt.
- Đối chiếu ba loại mã số định danh cá nhân, mã định danh y tế và mã số bảo hiểm xã hội kèm
  nguồn cấp cho tối thiểu 90% hồ sơ đang hoạt động sau khi nối dữ liệu, hồ sơ thiếu cả ba loại mã
  vào hàng đợi bổ sung định danh tại lần khám kế tiếp.
- Rà soát quy tắc khớp, ngưỡng điểm, thời hạn hàng đợi và hạn mã tạm mỗi 12 tháng, ghi quyết
  định giữ hay điều chỉnh kèm căn cứ tỷ lệ trùng và nhầm người thật của bệnh viện.

## 9. Phê duyệt cấu trúc của senior, residual và nguồn

**Phê duyệt cấu trúc của senior:** Senior tự phê duyệt cấu trúc bốn màn hình, khóa khớp xác định
trước điểm khớp giải thích được, hợp nhất phê duyệt hai người khi đã có hậu quả nghiệp vụ, mã đã
thay thế chuyển hướng vĩnh viễn, tách hồ sơ bắt buộc và trần nhầm người bằng không chấp nhận ghi
trong tài liệu này làm hướng thiết kế cho vòng triển khai sau, với điều kiện các thời hạn và tỷ
lệ ngoài mốc pháp lý đã nêu là quyết định tự chọn phải được bệnh viện thật phê duyệt lại theo quy
chế quản lý hồ sơ bệnh án trước khi cam kết vận hành. Senior không phê duyệt bất kỳ khẳng định
nào rằng OpenHIS hiện đã có chỉ mục người bệnh chính đang chạy, vì vòng này không kiểm tra hạ
tầng thật và không hợp nhất hay tách hồ sơ người bệnh thật nào.

Residual trung thực còn lại: chưa có màn hình, API hay bảng dữ liệu nào cho chỉ mục người bệnh
chính trong cổng; chưa biết bệnh viện đích hiện có bao nhiêu mã hồ sơ, tỷ lệ trùng thật là bao
nhiêu, đang dọn trùng bằng quy trình giấy hay hệ thống riêng nào, và các hệ thống con xét
nghiệm, chẩn đoán hình ảnh, dược nhận sự kiện đổi mã bằng cơ chế gì; bằng chứng Epic ở đây là
hạng B qua tài liệu đào tạo của bệnh viện triển khai, bằng chứng MEDITECH chỉ ở hạng C, chưa xác
minh tài liệu gốc của hãng; tài liệu Oracle hạng A là của sản phẩm quản lý tiêm chủng chứ không
phải lõi hồ sơ điện tử Oracle Health; bằng chứng InterSystems là HealthShare Patient Index, sản
phẩm anh em của TrakCare chứ không phải chính TrakCare; hướng dẫn của Cục Khoa học công nghệ và
Đào tạo trích ở đây ở dạng văn bản trình ký chưa xác minh bản chính thức, chuẩn tỷ lệ trùng một
phần trăm của AHIMA và các điều khoản Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 trích ở đây cũng
chưa xác minh văn bản gốc.

Nguồn chính đã tra cứu trong vòng này, theo hạng: NHS England về PDS tại england.nhs.uk và sự cố
chất lượng dữ liệu số NHS trùng, hồ sơ nhầm người tại digital.nhs.uk; InterSystems về HealthShare
Patient Index tại intersystems.com; Oracle về hợp nhất dữ liệu người bệnh trùng tại
docs.oracle.com; Thông tư 13/2025/TT-BYT, Luật Căn cước năm 2023, Luật Khám bệnh, chữa bệnh năm
2023 và Quyết định 06/QĐ-TTg về Đề án 06; tài liệu đào tạo toàn vẹn dữ liệu Epic tại
legacy-one.lluh.org, FPT IS tại fpt-is.com và VNPT tại vnpt.vn ở hạng B; tổng hợp MEDITECH
Expanse, giới thiệu Viettel Digital Hospital, phân tích gộp tách hồ sơ trùng tại myhospital.vn,
chuẩn tỷ lệ trùng AHIMA và Luật 91/2025/QH15 ở hạng C qua trang tổng hợp thứ cấp.
