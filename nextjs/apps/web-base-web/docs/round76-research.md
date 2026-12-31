# Nghiên cứu vòng 76 — web-base-web: đào tạo, năng lực và giấy phép hành nghề của người dùng HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 76 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khóa hay mở quyền của bất kỳ tài khoản thật nào và không tự
> công nhận giấy phép hành nghề, giờ cập nhật kiến thức y khoa liên tục hay kết quả đào tạo
> của bất kỳ cá nhân nào.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền |
| Nền mã nguồn | `7d97421b2` |
| Nhánh nghiên cứu | `dot-r76-baseweb-research` (worktree `~/workspace/wt-r76-research`) |
| Chủ đề vòng này | Đào tạo, năng lực và chứng chỉ của người dùng HIS làm cổng điều kiện cấp quyền: giấy phép hành nghề và phạm vi hành nghề, đào tạo sử dụng HIS theo vai trò kèm đánh giá thành thạo, cập nhật kiến thức y khoa liên tục; cảnh báo trước khi hết hạn và hạ quyền có kiểm soát khi điều kiện không còn thỏa |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–75. Đã đối chiếu danh sách chủ đề tiền nhiệm: quản trị hệ
thống và phân quyền nói chung, tìm kiếm Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, nhập và xuất Excel, rà soát và chứng nhận quyền định kỳ kèm tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn, phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn và tìm không
dấu, khóa API, phân cấp danh mục đa cơ sở, mật khẩu và xác thực đa yếu tố, hỗ trợ người dùng
và bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp lý, truy cập khẩn cấp phá kính, quản
lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực. Các vòng đó trả
lời ai được cấp quyền gì, quyền có xung đột không, khi nào phải rà soát lại. Vòng 76 trả lời
câu hỏi còn trống đứng trước việc cấp quyền: người nhận quyền có đủ điều kiện hành nghề và đủ
năng lực dùng hệ thống cho vai trò đó hay không, điều kiện ấy hết hạn khi nào, và hệ thống
phải làm gì trước, trong và sau ngày hết hạn để vừa an toàn người bệnh vừa không làm tê liệt
ca trực.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật và tài liệu chính thức của cơ quan nhà nước, nhà cung cấp:
  Luật Khám bệnh, chữa bệnh, Nghị định và Thông tư hướng dẫn, NHS, Oracle Health, MEDITECH,
  InterSystems, VNPT, Viettel, FPT. Dùng để khẳng định nghĩa vụ pháp lý và mô hình đào tạo
  theo vai trò mà nhà cung cấp công bố.
- **Hạng B** — tài liệu vận hành của bệnh viện đang chạy Epic, TrakCare và hệ thống nhân sự
  NHS. Dùng cho cách vận hành thật: đào tạo trước khi cấp tài khoản, ngưỡng đạt bài đánh giá,
  tỷ lệ nhân viên được đào tạo trước ngày vận hành chính thức, lịch nhắc hết hạn.
- **Hạng C** — phân tích thứ cấp về đào tạo hồ sơ bệnh án điện tử. Chỉ dùng làm gợi ý kiểm
  chứng, không thay tài liệu gốc.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công
khai mô hình dữ liệu nội bộ nối hồ sơ đào tạo với việc tự động cấp hay thu hồi quyền, ngưỡng
đạt chung cho mọi bệnh viện, hay quy tắc hạ quyền khi chứng chỉ hết hạn; các chi tiết đó nằm
trong chính sách của từng bệnh viện triển khai. Tài liệu này không bịa tên màn hình, tên
trường hay ngưỡng số của các hãng; ngưỡng nào lấy từ một bệnh viện cụ thể thì ghi rõ là của
bệnh viện đó. VNPT, Viettel và FPT cũng không công bố chi tiết phân hệ quản lý giấy phép hành
nghề hay giờ đào tạo liên tục trong HIS của họ; chỉ khẳng định được những gì trang chính thức
nêu về phạm vi sản phẩm và bước đào tạo nhân lực khi triển khai.

## 2. Hiện trạng thật của cổng web-base-web

Kiểm tra mã nguồn trên nền `7d97421b2` cho thấy cổng quản lý người dùng mới dừng ở tài khoản
và trạng thái khóa:

- Danh sách người dùng (`quan-tri/nguoi-dung`) lọc theo từ khóa và khoa, sắp xếp, phân trang,
  hiện trạng thái đã khóa hay không khóa và liên kết xem chi tiết từng tài khoản. Đây là quản
  trị tài khoản, chưa phải quản trị điều kiện hành nghề.
- Tìm trong toàn bộ `src` không có trường hay màn hình nào về giấy phép hành nghề, phạm vi
  hành nghề, chứng chỉ chuyên môn, đào tạo sử dụng hệ thống, đánh giá thành thạo hay giờ cập
  nhật kiến thức y khoa liên tục. Chức vụ (`du-lieu-co-ban/chuc-vu`) là danh mục chức danh,
  không gắn điều kiện năng lực cho từng người giữ chức vụ.
- Hệ quả thực tế: một tài khoản được cấp vai trò bác sĩ, điều dưỡng hay dược sĩ mà không có
  điểm kiểm tra nào trong cổng chứng minh người đó có giấy phép còn hiệu lực, phạm vi hành
  nghề khớp khoa được phân công, hay đã được đào tạo dùng đúng phân hệ sẽ thao tác. Khi giấy
  phép hết hạn, cổng không biết để cảnh báo; việc phát hiện phụ thuộc trí nhớ của phòng tổ
  chức cán bộ và bảng tính ngoài hệ thống.
- Cũng không có báo cáo nào trả lời được câu hỏi thanh tra, kiểm định chất lượng bệnh viện
  hay giám định thường hỏi: bao nhiêu người đang có quyền ghi hồ sơ bệnh án mà giấy phép sắp
  hết hạn trong 90 ngày, khoa nào còn người chưa hoàn thành đào tạo phân hệ, ai đã quá hạn cập
  nhật kiến thức liên tục so với mốc gia hạn giấy phép.

Nói ngắn gọn: cổng chưa có hồ sơ năng lực người dùng, chưa có cổng điều kiện trước khi cấp
quyền lâm sàng và chưa có cảnh báo hết hạn giấy phép hay đào tạo. Đây là khoảng trống nghiệp
vụ thật của quản trị người dùng, không phải thiếu sót trình bày.

## 3. Đối chiếu quốc tế

### 3.1. Epic tại các bệnh viện triển khai — chưa đạt đào tạo thì chưa có tài khoản

Tài liệu vận hành của nhiều bệnh viện dùng Epic cho thấy một nguyên tắc lặp lại nhất quán:
đào tạo theo vai trò và đạt bài đánh giá thành thạo là điều kiện tiên quyết để được cấp thông
tin đăng nhập, không phải việc làm sau. Providence yêu cầu học trực tuyến trước, học lớp trực
tiếp, thực hành trong phòng lab và thi thành thạo thực hành; đạt mới được cấp tên đăng nhập
và mật khẩu, không đạt thì học lại toàn bộ lộ trình của chuyên khoa. Emory Healthcare quy định
mọi người dùng phải hoàn thành đào tạo và đạt các bài đánh giá, hoặc thi vượt với điểm tối
thiểu 80%, trước khi được cấp quyền truy cập hệ thống; quyền truy cập được cấp trong khoảng
một tới hai ngày làm việc sau khi đạt. Albany Med yêu cầu nhân viên đạt bài đánh giá thành
thạo người dùng cuối mới nhận được thông tin xác thực Epic, và một người có thể phải hoàn
thành nhiều lộ trình đào tạo nếu giữ nhiều vai trò. Hartford HealthCare ghi thẳng trong thông
báo vận hành: không đào tạo thì không được cấp quyền truy cập hồ sơ bệnh án điện tử.

Bài học rút ra: quyền truy cập hệ thống lâm sàng là kết quả của việc chứng minh năng lực, theo
đúng vai trò sẽ thao tác, và kết quả đánh giá được lưu lại làm bằng chứng. Kinh nghiệm dùng hệ
thống ở nơi khác chỉ rút ngắn lộ trình qua thi vượt có điểm sàn, không miễn trừ việc chứng
minh thành thạo trên cấu hình của bệnh viện hiện tại.

### 3.2. Oracle Health và MEDITECH — lộ trình theo vai trò, theo dõi hoàn thành, mốc 30/60/90 ngày

Oracle Health công bố dịch vụ đào tạo theo vai trò, nhiều hình thức, kèm hướng dẫn ngay trong
ứng dụng, theo dõi tiến độ và đánh giá mức sẵn sàng trước, trong và sau ngày vận hành chính
thức. MEDITECH với chương trình Training on Demand xây chương trình học theo vai trò và quy
trình công việc, có mốc kiểm tra cá nhân hóa tại 30, 60 và 90 ngày, và nền tảng học trực tuyến
đối tác ghi nhận hoàn thành khóa học cùng điểm đánh giá để bảo đảm người dùng đã đạt và còn
giữ kiến thức. Cả hai đều coi đào tạo là quá trình liên tục sau vận hành, không kết thúc ở
ngày khai trương hệ thống, và đều tách đào tạo người dùng cuối khỏi chứng chỉ chuyên gia triển
khai của nhà cung cấp.

Bài học rút ra: hồ sơ năng lực cần ghi theo từng vai trò và phân hệ, có ngày hoàn thành, kết
quả đánh giá và mốc đào tạo lại khi quy trình hoặc phiên bản thay đổi lớn; một cờ đã đào tạo
chung chung cho cả hệ thống là không đủ để cấp quyền cho mọi phân hệ.

### 3.3. TrakCare tại NHS — đào tạo đại trà trước vận hành, đo bằng tỷ lệ bao phủ

InterSystems và North Tees and Hartlepool NHS Foundation Trust công bố khi mở rộng TrakCare
cho quy trình nhập viện điều dưỡng, đội ngũ số của bệnh viện đã đào tạo 674 điều dưỡng và trợ
lý chăm sóc, tương đương 80% lực lượng liên quan, trước ngày vận hành, gồm cả điều dưỡng
thuê ngoài và một phần nhân viên công tác xã hội. Đợt mở rộng cho hồi sức tích cực đào tạo 300
nhân viên, bao phủ 90% nhân lực của đơn vị, gồm hành chính, bác sĩ, điều dưỡng và chuyên viên
y tế liên quan. Con số được công bố theo tỷ lệ bao phủ của từng đơn vị, không công bố danh
sách cá nhân chưa đạt.

Bài học rút ra: chỉ số quản trị đúng là tỷ lệ bao phủ đào tạo theo khoa và vai trò trước mỗi
đợt thay đổi, kèm danh sách còn thiếu để trưởng khoa xử lý; báo cáo toàn viện một con số trung
bình sẽ che mất khoa chưa sẵn sàng.

### 3.4. NHS — hồ sơ nhân sự điện tử, đào tạo bắt buộc và nhắc hết hạn theo tầng

NHS tại Anh vận hành hồ sơ nhân sự điện tử (Electronic Staff Record) làm nơi ghi đào tạo bắt
buộc, ngày hết hạn và trạng thái tuân thủ của nhân viên; khung kỹ năng cốt lõi quy định chu kỳ
đào tạo lại khác nhau theo chủ đề, ví dụ một năm cho hồi sức cơ bản và quản trị thông tin, ba
năm cho nhiều chủ đề khác. Tài liệu vận hành của một quỹ bệnh viện NHS cho thấy cơ chế nhắc
theo tầng: nhân viên nhận thông báo 90 ngày trước khi mô-đun hết hạn rồi nhắc lại mỗi 30
ngày, quản lý trực tiếp nhận thông báo 45 ngày trước hạn rồi mỗi 30 ngày cho tới khi hoàn
thành; trang đội nhóm của quản lý hiện ngày hết hạn, lịch học, đào tạo bắt buộc và kiểm tra
năng lực của cấp dưới.

Bài học rút ra: nhắc hết hạn phải đi theo tầng trách nhiệm — người lao động trước, quản lý
trực tiếp sau — với mốc đủ sớm để xếp lịch học trong giờ làm, và trạng thái tuân thủ phải xem
được theo đội nhóm chứ không chỉ từng cá nhân tự tra.

## 4. Đối chiếu Việt Nam: VNPT, Viettel, FPT

Trang chính thức của VNPT giới thiệu VNPT HIS bao phủ tiếp đón, khám chữa bệnh, viện phí, dược,
thống kê báo cáo và liên thông BHYT, tuân thủ Thông tư 54/2017/TT-BYT; quy trình triển khai
công bố gồm bước thống nhất kế hoạch đào tạo, đào tạo nhân lực bệnh viện rồi triển khai thử
nghiệm trước khi vận hành chính thức. Viettel công bố hệ sinh thái bệnh viện thông minh gồm
HIS, LIS, PACS, EMR và các hệ thống quản lý khác trong đó có quản lý đào tạo và chỉ đạo tuyến
như một thành phần của hệ sinh thái. FPT công bố hệ sinh thái FPT.eHospital gồm HIS, LIS, RIS,
PACS, EMR, kiểm soát tài chính và điều hành, quản trị, đồng thời nhấn mạnh triển khai hiệu quả
cần nhân lực có kỹ năng bên cạnh hạ tầng dữ liệu và an ninh mạng.

Cả ba nhà cung cấp đều đặt đào tạo nhân lực trong quy trình triển khai, nhưng không hãng nào
công bố chi tiết việc nối hồ sơ giấy phép hành nghề, giờ cập nhật kiến thức liên tục hay kết
quả đánh giá thành thạo vào điều kiện cấp, hạ quyền tài khoản trong HIS. Vì vậy không khẳng
định họ đã có hay chưa có tính năng này; điều khẳng định được là nghĩa vụ pháp lý về giấy phép
và đào tạo liên tục tại Việt Nam là chung cho mọi bệnh viện, bất kể dùng HIS của hãng nào, và
cổng quản trị người dùng là nơi tự nhiên để kiểm soát nghĩa vụ đó trước khi cấp quyền.

## 5. Pháp lý Việt Nam và quyết định tự chọn

- **Luật Khám bệnh, chữa bệnh số 15/2023/QH15**: mỗi người hành nghề chỉ được cấp một giấy
  phép hành nghề có giá trị toàn quốc, thời hạn 05 năm (Điều 27). Người hành nghề có nghĩa vụ
  cập nhật kiến thức y khoa liên tục (Điều 22). Gia hạn giấy phép yêu cầu đáp ứng cập nhật
  kiến thức liên tục, đủ sức khỏe hành nghề, làm thủ tục ít nhất 60 ngày trước ngày hết hạn
  trừ trường hợp Chính phủ quy định khác, và không thuộc trường hợp bị cấm hành nghề
  (Điều 32); nếu cơ quan có thẩm quyền đã nhận đủ hồ sơ mà đến ngày hết hạn chưa trả lời,
  giấy phép tiếp tục có hiệu lực theo quy định của Luật.
- **Nghị định 96/2023/NĐ-CP** quy định chi tiết một số điều của Luật Khám bệnh, chữa bệnh, gồm
  hồ sơ, thủ tục cấp mới, cấp lại, gia hạn, điều chỉnh giấy phép hành nghề và lộ trình chuyển
  đổi chứng chỉ hành nghề cấp theo luật cũ. Hệ thống phải phân biệt giấy phép theo cơ chế mới
  với chứng chỉ cũ còn trong lộ trình chuyển đổi, không tự suy ra ngày hết hạn khi văn bản gốc
  chưa ghi.
- **Thông tư 32/2023/TT-BYT** quy định chi tiết cập nhật kiến thức y khoa liên tục: tối thiểu
  120 giờ tín chỉ trong 05 năm liên tục, một giờ tín chỉ của khóa đào tạo ngắn hạn tương đương
  một tiết học, các hình thức khác quy đổi theo phụ lục của Thông tư; đồng thời quy định phạm
  vi hành nghề phải phù hợp văn bằng, chứng chỉ chuyên môn và năng lực theo chuyên khoa đăng
  ký hành nghề.
- **Thông tư 54/2017/TT-BYT** ban hành bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám
  bệnh, chữa bệnh; nhóm phần mềm quản lý điều hành trong phụ lục có tiêu chí quản lý nhân lực
  và quản lý đào tạo, cho thấy quản lý đào tạo là một phần của năng lực công nghệ thông tin
  bệnh viện được đánh giá mức, không phải tiện ích phụ.
- **Thông tư 13/2025/TT-BYT** về hồ sơ bệnh án điện tử và **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15**: người ghi, ký hồ sơ điện tử phải là người có thẩm quyền chuyên môn tương
  ứng; hồ sơ năng lực của nhân viên là dữ liệu cá nhân, trong đó tình trạng sức khỏe đủ điều
  kiện hành nghề là thông tin nhạy cảm — hệ thống chỉ lưu trạng thái đủ điều kiện hay chưa và
  ngày xác nhận, không lưu bệnh án, chẩn đoán hay kết quả khám sức khỏe chi tiết của nhân
  viên.

Quyết định tự chọn của senior, ghi tại đây để người dùng đọc trong tài liệu thay vì hỏi lại.
Thứ nhất, tách ba lớp điều kiện không trộn lẫn: giấy phép hành nghề và phạm vi hành nghề là
điều kiện pháp lý; đào tạo sử dụng HIS theo vai trò kèm đánh giá thành thạo là điều kiện năng
lực hệ thống; 120 giờ cập nhật kiến thức liên tục trong 05 năm là điều kiện để gia hạn giấy
phép, không phải điều kiện đăng nhập hằng ngày. Thứ hai, thiếu giờ cập nhật kiến thức liên tục
chỉ kích hoạt cảnh báo và kế hoạch bổ sung, không tự khóa tài khoản, vì nghĩa vụ này gắn với
mốc gia hạn chứ không làm giấy phép đang còn hiệu lực mất hiệu lực giữa chừng. Thứ ba, khi giấy
phép hết hạn thật và không có bằng chứng đã nộp hồ sơ gia hạn đúng hạn, hệ thống hạ quyền ghi
lâm sàng, kê đơn và ký hồ sơ xuống chỉ đọc, vẫn giữ đăng nhập để xem lịch, xem yêu cầu đào tạo
và nộp minh chứng; tình huống cấp cứu dùng cơ chế truy cập khẩn cấp phá kính vòng 73 kèm rà
soát sau truy cập, không mở ngoại lệ thường trực. Thứ tư, đào tạo HIS theo vai trò có chu kỳ
đào tạo lại 24 tháng hoặc khi phân hệ thay đổi lớn, điểm đạt bài đánh giá thành thạo tối thiểu
80% theo tiền lệ vận hành đã nêu; quá hạn đào tạo được ân hạn 30 ngày có cảnh báo, sau ân hạn
chỉ hạ quyền của phân hệ tương ứng, không khóa toàn bộ tài khoản.

## 6. Thiết kế đề xuất cho web-base-web

### 6.1. Mô hình dữ liệu

Mỗi người dùng có một hồ sơ năng lực gắn với tài khoản, gồm ba nhóm bản ghi có lịch sử, không
ghi đè mất dấu. Nhóm giấy phép: số giấy phép, chức danh chuyên môn, phạm vi hành nghề, cơ quan
cấp, ngày cấp, ngày hết hạn, trạng thái (đang hiệu lực, sắp hết hạn, đã nộp hồ sơ gia hạn, đã
hết hạn, bị đình chỉ, bị thu hồi), minh chứng đã kiểm chứng và người kiểm chứng; chứng chỉ cũ
trong lộ trình chuyển đổi ghi rõ loại văn bản để không suy diễn ngày hết hạn. Nhóm đào tạo HIS:
phân hệ và vai trò đào tạo, lộ trình yêu cầu, ngày hoàn thành, điểm đánh giá thành thạo, người
đánh giá, ngày hết hạn đào tạo lại. Nhóm cập nhật kiến thức liên tục: từng hoạt động, hình
thức theo Thông tư 32/2023/TT-BYT, giờ tín chỉ quy đổi, minh chứng, trạng thái đã kiểm chứng;
tổng giờ chỉ tính trên bản ghi đã kiểm chứng trong cửa sổ 05 năm liên tục gắn với chu kỳ giấy
phép. Mọi thay đổi trạng thái đều lưu vết người thực hiện, thời điểm và lý do, nối với nhật ký
kiểm toán vòng 60 và phê duyệt hai người vòng 65 cho thao tác công nhận minh chứng nhạy cảm.

### 6.2. Luồng nghiệp vụ

1. **Cổng điều kiện cấp quyền:** khi cấp vai trò lâm sàng, hệ thống kiểm tra giấy phép còn
   hiệu lực, phạm vi hành nghề khớp khoa và chức danh, đào tạo phân hệ tương ứng đã đạt điểm
   sàn; thiếu điều kiện nào thì chặn cấp quyền ghi và liệt kê rõ điều kiện thiếu, cho phép cấp
   quyền chỉ đọc để học việc có giám sát nếu trưởng khoa phê duyệt.
2. **Thi vượt có điểm sàn:** người đã dùng hệ thống tương tự ở nơi khác được thi vượt bài đánh
   giá thành thạo trên cấu hình hiện tại; đạt tối thiểu 80% thì rút ngắn lộ trình, không đạt
   thì học toàn bộ lộ trình của vai trò, đúng tiền lệ vận hành Epic đã nêu.
3. **Cảnh báo theo tầng:** giấy phép và đào tạo sắp hết hạn nhắc người dùng tại 90, 60 và 30
   ngày, nhắc trưởng khoa và phòng tổ chức cán bộ tại 45 và 30 ngày; riêng mốc gia hạn giấy
   phép phải cảnh báo trước hạn nộp hồ sơ theo luật, không đợi tới ngày hết hạn.
4. **Hạ quyền có kiểm soát:** hết hạn giấy phép mà không có bằng chứng nộp gia hạn đúng hạn
   thì tự hạ quyền ghi lâm sàng xuống chỉ đọc và thông báo cho trưởng khoa trong ngày; khôi
   phục quyền khi giấy phép mới hoặc văn bản xác nhận tiếp tục hiệu lực được kiểm chứng, có
   lưu vết đầy đủ.
5. **Báo cáo bao phủ theo khoa:** tỷ lệ nhân viên đạt đào tạo theo khoa và vai trò, danh sách
   sắp hết hạn giấy phép trong 90 ngày, người thiếu giờ cập nhật kiến thức liên tục so với mốc
   gia hạn; báo cáo chỉ hiện số liệu quản trị, không hiện dữ liệu sức khỏe chi tiết của nhân
   viên.
6. **Kiểm chứng minh chứng:** minh chứng giấy phép và giờ đào tạo do phòng tổ chức cán bộ hoặc
   phòng đào tạo kiểm chứng, người nộp không tự công nhận cho chính mình; bản ghi chưa kiểm
   chứng không tính vào điều kiện cấp quyền hay tổng giờ.

### 6.3. Giao diện mẫu 3 và pattern bị loại bỏ

Giữ nguyên mẫu 3: thanh trên xanh `#003087`, menu ngang, không thanh bên, nội dung toàn màn
hình, nền trắng trong, một xanh duy nhất cho tiêu đề, liên kết và nút chính. Bảng hồ sơ năng
lực là bảng dày toàn chiều rộng với cột họ tên, khoa, chức danh, số giấy phép, ngày hết hạn,
trạng thái ghi bằng chữ đầy đủ (Đang hiệu lực, Sắp hết hạn, Đã nộp hồ sơ gia hạn, Đã hết hạn,
Chưa đạt đào tạo), không dựa riêng vào màu để phân biệt trạng thái. Mọi nhãn, cảnh báo và báo
cáo dùng tiếng Việt có dấu đầy đủ. Trên màn hình hẹp, bảng cuộn ngang trong khung của nó,
trang không tràn ngang.

Pattern nghiên cứu được nhưng bị loại bỏ vì không hợp HIS Việt Nam hoặc không hợp mẫu 3: huy
hiệu trò chơi hóa và bảng xếp hạng cá nhân nhiều màu, vì biến nghĩa vụ pháp lý thành thi đua
hình thức và phá tính trắng trong nghiêm túc; xây hệ thống quản lý học tập đầy đủ ngay trong
cổng quản trị, vì cổng này chỉ cần ghi nhận kết quả và điều kiện, nội dung học thuộc nền tảng
đào tạo riêng; tự khai giờ đào tạo không kiểm chứng được tính vào tổng giờ, vì không đứng vững
khi thanh tra; khóa toàn bộ tài khoản ngay khi thiếu giờ cập nhật kiến thức liên tục, vì sai
bản chất pháp lý và gây tê liệt ca trực; dùng chứng chỉ đào tạo của nhà cung cấp phần mềm thay
giấy phép hành nghề, vì hai văn bản khác thẩm quyền; chấm năng lực bằng trí tuệ nhân tạo không
có người đánh giá chịu trách nhiệm, vì quyết định hạ quyền cần người và văn bản chịu trách
nhiệm rõ ràng.

## 7. Đề xuất ưu tiên đo được

### P0 — chặn cấp quyền khi chưa đủ điều kiện hành nghề và năng lực

- Hồ sơ năng lực ba lớp cho mọi tài khoản có vai trò lâm sàng: giấy phép và phạm vi hành nghề,
  đào tạo HIS theo vai trò, giờ cập nhật kiến thức liên tục đã kiểm chứng. Đo bằng: 100% tài
  khoản vai trò lâm sàng đang hoạt động có hồ sơ năng lực đầy đủ trong 30 ngày kể từ khi triển
  khai; 0 tài khoản được cấp quyền ghi lâm sàng khi giấy phép hết hạn hoặc phạm vi hành nghề
  không khớp, kiểm chứng bằng kiểm thử tự động trên mọi đường cấp quyền.
- Cổng điều kiện cấp quyền và hạ quyền chỉ đọc khi giấy phép hết hạn không có bằng chứng gia
  hạn đúng hạn. Đo bằng: 100% trường hợp hết hạn được hạ quyền ghi trong một ngày làm việc;
  0 trường hợp bị khóa toàn bộ đăng nhập vì thiếu giờ cập nhật kiến thức liên tục.

### P1 — cảnh báo sớm và bao phủ đào tạo theo khoa

- Cảnh báo theo tầng tại 90, 60, 30 ngày cho người dùng và 45, 30 ngày cho trưởng khoa. Đo
  bằng: 100% giấy phép sắp hết hạn có cảnh báo trước hạn nộp hồ sơ gia hạn theo luật; tỷ lệ
  giấy phép hết hạn bất ngờ không có cảnh báo trước bằng 0 trong mỗi quý.
- Báo cáo bao phủ đào tạo theo khoa và vai trò trước mỗi đợt thay đổi phân hệ. Đo bằng: tối thiểu 90% nhân lực của đơn vị đạt đào tạo phân hệ trước ngày vận hành chính thức của đợt
  thay đổi, theo tiền lệ bao phủ đã công bố tại NHS; khoa dưới ngưỡng có danh sách người còn
  thiếu và kế hoạch bổ sung trong năm ngày làm việc.
- Tổng giờ cập nhật kiến thức liên tục chỉ tính bản ghi đã kiểm chứng. Đo bằng: 100% người
  hành nghề xem được tổng giờ trong cửa sổ 05 năm và số giờ còn thiếu so với mốc 120 giờ;
  chênh lệch giữa tổng giờ hệ thống và hồ sơ giấy khi kiểm tra mẫu dưới 2%.

### P2 — mở rộng và tối ưu

- Đồng bộ minh chứng từ nền tảng đào tạo trực tuyến và hệ thống nhân sự khi bệnh viện có kênh
  dữ liệu chính thức; trước đó nhập theo quy trình nhập Excel an toàn vòng 61 có kiểm chứng.
- Mốc đào tạo lại 30, 60, 90 ngày cho người dùng mới theo tiền lệ MEDITECH, đo bằng tỷ lệ
  hoàn thành đúng mốc và số yêu cầu hỗ trợ lặp lại tại bàn hỗ trợ vòng 71.
- Dự báo nhu cầu đào tạo theo khoa dựa trên lịch hết hạn 12 tháng tới, chỉ đọc, không chứa dữ
  liệu sức khỏe chi tiết của nhân viên.

## 8. Nguồn trích dẫn

Hạng A:

- Luật Khám bệnh, chữa bệnh số 15/2023/QH15, Điều 22, Điều 27 và Điều 32 về cập nhật kiến thức
  liên tục, thời hạn 05 năm và gia hạn giấy phép hành nghề:
  https://www.dieutri.vn/luatkhambenh/quy-dinh-ve-giay-phep-hanh-nghe-kham-chua-benh
- Thông tư 32/2023/TT-BYT, cập nhật kiến thức y khoa liên tục tối thiểu 120 giờ tín chỉ trong
  05 năm và phạm vi hành nghề, qua cổng thông tin cơ quan nhà nước:
  https://binhphuoc.gov.vn/vi/news/tin-tuc-su-kien-421/quy-dinh-chi-tiet-mot-so-dieu-cua-luat-kham-benh-chua-benh-35206.html
- Thông tư 54/2017/TT-BYT, bộ tiêu chí ứng dụng công nghệ thông tin, tiêu chí quản lý nhân lực
  và quản lý đào tạo trong phụ lục:
  https://vnras.com/thong-tu-54-2017-tt-byt-ban-hanh-bo-tieu-chi-ung-dung-cong-nghe-thong-tin/
- Oracle Health, đào tạo theo vai trò, theo dõi tiến độ và đánh giá sẵn sàng:
  https://www.oracle.com/pe/health/services/
- MEDITECH, chương trình đào tạo theo vai trò và quy trình, mốc 30, 60, 90 ngày, ghi nhận
  hoàn thành và điểm đánh giá:
  https://blog.meditech.com/building-ehr-user-confidence-with-robust-training-resources?hs_amp=true
- InterSystems, đào tạo 674 nhân viên đạt 80% bao phủ trước vận hành TrakCare tại North Tees
  and Hartlepool NHS Foundation Trust:
  https://www.intersystems.com/uk/news/north-tees-nhs-improves-efficiency-of-nurse-admissions-process-with-intersystems-trakcare/
- VNPT, trang sản phẩm y tế số và VNPT HIS tuân thủ Thông tư 54/2017/TT-BYT:
  https://vnptit.vn/en/products/health
- Viettel, hệ sinh thái bệnh viện thông minh gồm HIS, LIS, PACS, EMR và quản lý đào tạo:
  https://solutions.viettel.vn/en/thong-nhat-hospital-cooperates-with-viettel-group-to-deploy-the-smart-hospital-solution-ecosystem
- FPT, hệ sinh thái FPT.eHospital và yêu cầu nhân lực có kỹ năng khi triển khai:
  https://fpt-is.com/fpt-san-sang-cung-bo-y-te-dua-cong-nghe-so-tao-nen-dot-pha-cho-y-te-toan-trinh-thong-minh/

Hạng B:

- Emory Healthcare, đào tạo Epic và điểm tối thiểu 80% trước khi cấp quyền truy cập:
  http://med.emory.edu/departments/pediatrics/divisions/critical-care/resident-education/epic.html
- Emory Healthcare, chính sách đào tạo và thi vượt Epic trước khi cấp quyền hệ thống:
  https://ocr.emory.edu/_includes/documents/accessing-epic-training_06.2023.pdf
- Providence, lộ trình đào tạo Epic và thi thành thạo thực hành trước khi cấp đăng nhập:
  https://www.providence.org/-/media/Project/psjh/providence/wa/files/prmce/epic-training-faqs-for-providers.pdf?la=en&hash=76D1C7061F4A1774EDC28A9734187A0D
- Albany Med, đạt bài đánh giá thành thạo người dùng cuối mới nhận thông tin xác thực Epic:
  https://www.albanymed.org/news/albany-medical-center-training-among-last-steps-to-initial-epic-launch/
- Quỹ bệnh viện NHS, nhắc đào tạo bắt buộc theo tầng 90, 45 và 30 ngày qua hồ sơ nhân sự điện
  tử: https://peopleplace.mft.nhs.uk/media/fcfkog4x/manager-notifications-1.pdf
- VNPT, quy trình triển khai VNPT HIS gồm đào tạo nhân lực bệnh viện trước triển khai thử
  nghiệm: https://banhangvnpt.vn/ho-tro/vnpt-his-giai-phap-quan-ly-tong-the-benh-vien-2746

Hạng C:

- Tổng quan yêu cầu đào tạo hồ sơ bệnh án điện tử và đánh giá năng lực, chỉ dùng gợi ý kiểm
  chứng: https://staffdna.com/how-to-meet-emr-training-requirements-before-your-first-shift/
- Phân tích gia hạn giấy phép hành nghề và cập nhật kiến thức liên tục, chỉ dùng đối chiếu,
  không thay văn bản gốc:
  https://tlklawfirm.vn/cap-nhat-kien-thuc-y-khoa-lien-tuc-gia-han-giay-phep-hanh-nghe-ha-noi

## 9. Phê duyệt cấu trúc của senior

Senior tự phê duyệt (senior tự phê duyệt) cấu trúc nghiên cứu và thiết kế vòng 76 như sau: chủ
đề đào tạo, năng lực và giấy phép hành nghề của người dùng HIS là khoảng trống thật của cổng,
chưa trùng vòng 54–75, và là điều kiện đứng trước việc cấp quyền lâm sàng chứ không phải báo
cáo làm sau. Thiết kế giữ mẫu 3 trắng trong, một xanh `#003087`, menu ngang, không thanh bên,
toàn màn hình; trạng thái ghi bằng chữ, không huy hiệu trò chơi hóa, không bảng xếp hạng cá
nhân. Ba lớp điều kiện phải tách bạch: giấy phép và phạm vi hành nghề, đào tạo HIS theo vai
trò, giờ cập nhật kiến thức liên tục; thiếu giờ cập nhật kiến thức không khóa tài khoản, hết
hạn giấy phép thật mới hạ quyền ghi xuống chỉ đọc kèm phá kính khi cấp cứu. Thứ tự triển khai
bắt buộc P0 trước P1 trước P2; không triển khai cảnh báo khi hồ sơ năng lực chưa có dữ liệu đã
kiểm chứng. Quyết định này là phê duyệt cấu trúc của senior trong phạm vi nghiên cứu; việc
triển khai thật thuộc các vòng phát triển sau và phải qua kiểm tra trực tiếp trên web thật
trước khi báo cáo hoàn thành.
