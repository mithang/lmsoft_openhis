# Nghiên cứu vòng 88 — web-base-web: vận hành liên tục khi HIS gián đoạn, chế độ chỉ đọc và nhập bù đối soát

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 88 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không tạo chế độ chỉ đọc thật,
> không in biểu mẫu giấy thật và không thay quyết định của bệnh viện thật về thời điểm tuyên bố
> gián đoạn, thứ tự ưu tiên khoa phòng hay tiêu chí đóng sự kiện gián đoạn.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền, danh mục; vòng này đặt màn hình quản trị sẵn sàng gián đoạn tại đây, còn chế độ chỉ đọc và nhập bù phải phủ mọi cổng nghiệp vụ khi triển khai thật |
| Nền mã nguồn | `d5e22d68d` |
| Nhánh nghiên cứu | `dot-r88-baseweb-research` (worktree `~/workspace/wt-r88-research`) |
| Chủ đề vòng này | Vận hành liên tục khi HIS gián đoạn (downtime continuity): tuyên bố và đóng sự kiện gián đoạn, chế độ chỉ đọc dự phòng (read-only viewer) với mốc dữ liệu rõ ràng, biểu mẫu giấy dự phòng theo khoa, sổ ghi nhận thủ công trong lúc gián đoạn, nhập bù (back-entry) và đối soát sau khôi phục, diễn tập sẵn sàng gián đoạn định kỳ |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–87. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm
Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel an toàn,
chứng nhận quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị,
ánh xạ mã chuẩn (ConceptMap), phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn
và tìm không dấu, khóa API và thông tin xác thực tích hợp, phân cấp danh mục đa cơ sở, mật khẩu
và xác thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp lý, truy cập khẩn
cấp phá kính, quản lý thay đổi và thông báo bảo trì,
phiên bản danh mục theo thời gian hiệu lực, đào tạo và giấy phép hành nghề, hộp thư công việc
quản trị kèm SLA, kiểm soát truy cập theo ca trực và bàn giao ca điện tử, ứng phó sự cố an
ninh mạng, quản lý nhà cung cấp và bên thứ ba, sổ đăng ký hoạt động xử lý dữ liệu và hồ sơ
đánh giá tác động bảo vệ dữ liệu cá nhân, chất lượng dữ liệu danh mục nền và
điểm sẵn sàng liên thông BHYT, Bộ Y tế, vòng đời chứng thư số và chữ ký số của nhân viên y tế,
vòng đời chính sách, quy chế, quy trình nội bộ và xác nhận đã đọc,
giám sát sức khỏe vận hành và cảnh báo sớm, quản trị
bật/tắt tính năng theo cơ sở và triển khai từng đợt,
môi trường đào tạo và thử nghiệm HIS với dữ liệu giả lập an toàn.
Các vòng đó trả lời dữ liệu nền đúng chưa, ai được vào hệ thống, hệ thống còn khỏe không,
tính năng mở cho cơ sở nào trước và nhân viên tập thao tác ở đâu. Vòng 88 trả lời câu hỏi
khác: khi hệ thống chính không dùng được giữa ca trực, khoa phòng nhìn dữ liệu người bệnh ở
đâu, ghi nhận phát sinh bằng gì, và sau khi hệ thống trở lại thì ai nhập bù, đối soát thế nào
để không mất, không trùng và không ghi sai thời điểm sự kiện lâm sàng.

Cần phân biệt rõ với các vòng gần nhất. Quản lý thay đổi và thông báo bảo trì vòng 74 lên lịch
ngừng hệ thống có kế hoạch và thông báo trước; vòng này xử lý cả gián đoạn không kế hoạch và
quản trị trạng thái vận hành trong lúc gián đoạn, kể cả khi không có lịch báo trước. Ứng phó
sự cố an ninh mạng vòng 79 quản trị sự cố bảo mật, cô lập và khôi phục vận hành sau tấn công;
vòng này không điều tra nguyên nhân, không thay quy trình an ninh, mà bảo đảm chăm sóc tiếp
tục được trong mọi nguyên nhân gián đoạn, gồm mất mạng, mất điện, lỗi máy chủ và bảo trì kéo
dài. Sao lưu và khôi phục cấu hình vòng 63 khôi phục cấu hình quản trị về bản sao; vòng này
không khôi phục hệ thống, mà quản trị dữ liệu phát sinh trong lúc hệ thống vắng mặt và việc
hợp nhất dữ liệu đó trở lại hồ sơ chính. Giám sát sức khỏe vận hành vòng 85 phát hiện sớm hệ
thống sắp hỏng; vòng này bắt đầu khi phát hiện đã thành sự thật và khoa phòng phải đổi cách
làm việc. Truy cập khẩn cấp phá kính vòng 73 mở quyền xem hồ sơ trong tình huống khẩn cấp
lâm sàng trên hệ thống đang chạy; chế độ chỉ đọc dự phòng vòng này là một bản sao dữ liệu
tách khỏi hệ thống chính, dùng khi hệ thống chính không trả lời, và phải ghi rõ mốc thời gian
dữ liệu để không ai tưởng đó là dữ liệu hiện tại. Môi trường đào tạo vòng 87 dùng dữ liệu giả
lập để tập luyện; diễn tập gián đoạn vòng này tập quy trình chuyển đổi và nhập bù, dùng dữ
liệu giả lập của vòng 87 chứ không chạm hồ sơ thật.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật, cơ quan nhà nước và tài liệu chính thức của tổ chức vận hành
  thật: Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, Thông tư
  54/2017/TT-BYT ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh, chữa
  bệnh, tài liệu chính thức của Oracle Health về 724Access, tài liệu chính thức của MEDITECH
  về High Availability SnapShot, tài liệu của InterSystems về TrakCare Managed Service và
  mirroring, kế hoạch liên tục nghiệp vụ của các NHS Trust tại Vương quốc Anh. Dùng để khẳng
  định nghĩa vụ pháp lý và cách một hệ thống y tế thật duy trì chăm sóc khi hệ thống chính
  gián đoạn.
- **Hạng B** — bệnh viện, chương trình triển khai và nhà cung cấp vận hành thật: chính sách
  gián đoạn Epic tại BJC HealthCare, hướng dẫn 724 Access Viewer tại Milton Keynes University
  Hospital NHS Foundation Trust, quy trình liên tục nghiệp vụ Sunrise EPR tại Gloucestershire
  Hospitals NHS Foundation Trust, hạ tầng số bệnh viện của VNPT, sao lưu đám mây y tế của
  Viettel IDC, hệ sinh thái FPT eHospital tại Bệnh viện Quân y 105. Dùng cho cách vận hành
  thật: cây quyết định một máy hay toàn viện, phong bì thông tin đăng nhập dự phòng, in danh
  sách người bệnh, biểu mẫu giấy theo khoa và nhập bù sau khôi phục.
- **Hạng C** — phân tích thứ cấp và nhà cung cấp giải pháp liên tục độc lập như Spare Tire,
  dbtech, RLDatix IPeople và bài viết kỹ thuật về sao lưu bệnh án điện tử tại Việt Nam. Chỉ
  dùng làm gợi ý kiểm chứng cho giới hạn của chế độ chỉ đọc, nhu cầu ghi nhận trong lúc gián
  đoạn và đồng bộ trở lại; mọi con số chỉ thấy ở hạng C đều ghi rõ là số thực hành tham
  khảo, chưa xác minh văn bản gốc của hãng HIS trong tài liệu này.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công
khai toàn bộ thiết kế chế độ gián đoạn nội bộ, chu kỳ làm mới bản sao chỉ đọc hay quy trình
nhập bù của từng bệnh viện khách hàng; bằng chứng công khai đến từ tài liệu sản phẩm của hãng
và quy trình của bệnh viện khách hàng. Tài liệu này không bịa tên màn hình, tên trường hay
ngưỡng số của các hãng. Tương tự, VNPT công bố hạ tầng số bệnh viện có sao lưu, dự phòng và
phục hồi dữ liệu, Viettel IDC công bố sao lưu đám mây cho HIS, LIS, RIS/PACS và FPT công bố
hệ sinh thái FPT eHospital, nhưng không nguồn công khai nào trong phạm vi nghiên cứu này mô
tả một chế độ chỉ đọc dự phòng kèm biểu mẫu giấy và nhập bù đối soát của VNPT HIS, Viettel
HIS hay FPT eHospital; không suy diễn rằng sản phẩm của họ đã có sẵn chức năng này, và cũng
không suy diễn ngược rằng họ chắc chắn không có, vì phương án gián đoạn có thể nằm ở lớp
triển khai và quy chế nội bộ của từng bệnh viện ngoài phần mềm HIS mà khách hàng nhìn thấy.
Về pháp lý, trạng thái hiệu lực hiện hành của Nghị định 85/2016/NĐ-CP sau các luật an ninh
mạng mới chưa xác minh văn bản gốc trong vòng này, nên tài liệu chỉ dùng nghị định đó làm
khung tham chiếu lịch sử về dự phòng, ứng cứu sự cố, khôi phục sau thảm họa và ghi rõ giới
hạn này, không khẳng định đó là căn cứ pháp lý duy nhất còn hiệu lực.

Hiện trạng thật của web-base-web tại nền `d5e22d68d`, kiểm bằng tìm kiếm trong `src` với các
từ khóa gián đoạn, chế độ chỉ đọc dự phòng, nhập bù, diễn tập và biểu mẫu giấy: chưa có màn
hình quản trị sẵn sàng gián đoạn, chưa có sổ sự kiện gián đoạn và tuyên bố chuyển chế độ,
chưa có danh mục biểu mẫu giấy dự phòng theo khoa, chưa có hàng đợi nhập bù và đối soát sau
khôi phục, chưa có lịch diễn tập gián đoạn và điểm sẵn sàng theo khoa. Cổng hiện quản trị cơ
sở, khoa phòng, tài khoản, vai trò và danh mục trên một hệ thống duy nhất; nếu hệ thống chính
gián đoạn hôm nay, khoa phòng không có bản sao chỉ đọc có mốc dữ liệu, không có bộ biểu mẫu
giấy được quản trị phiên bản và không có sổ đối soát để chứng minh mọi phát sinh thủ công đã
được nhập bù đủ. Đây là khoảng trống quản trị, không phải lỗi của một màn hình cụ thể.

## 2. Đối chiếu sản phẩm tương tự thật

### 2.1 Oracle Health 724Access và NHS: xem chỉ đọc ngay khi gián đoạn, phong bì dự phòng, in danh sách

Oracle Health mô tả 724Access Downtime Viewer cho phép xem một tập con rộng dữ liệu lâm sàng
trong Oracle Health Foundation EHR khi mạng không khả dụng tại cơ sở nội trú, gồm nhân khẩu
học người bệnh và kết quả xét nghiệm, dùng được ngay khi gián đoạn có kế hoạch hay bất ngờ;
724Access Ambulatory Viewer giữ quyền xem chỉ đọc lịch hẹn và tài liệu lâm sàng ngoại trú;
724Access Disaster Recovery nhân bản dữ liệu người bệnh, mã nguồn và cấu hình sang trung tâm
dữ liệu thứ hai để tiếp tục vận hành khi thảm họa. Ba lớp này tách bạch ba câu hỏi khác nhau:
xem được gì ngay, xem được gì ở ngoại trú và chuyển hẳn sang trung tâm dự phòng khi nào.
OpenHIS học cách tách lớp đó, không học cách gọi tên sản phẩm.

Tại Milton Keynes University Hospital NHS Foundation Trust, hướng dẫn eCARE 724AV bắt đầu
bằng cây quyết định: sự cố ở một máy hay mọi máy; một máy thì gọi công nghệ thông tin, toàn
viện thì liên hệ quản lý hiện trường và công nghệ thông tin, chờ chỉ đạo phá kính rồi mở phong
bì thông tin đăng nhập dự phòng, đăng nhập máy 724, in danh sách người bệnh và in thêm thông
tin lâm sàng theo từng trường hợp. Tài liệu nhấn mạnh máy dự phòng phải bật thường trực,
không tắt; dữ liệu vừa nhập gần nhất có thể chưa hiện; hệ thống chỉ xem, không thêm dữ liệu;
mọi tờ in có ghi chú tay phải lưu để quét và đưa vào hồ sơ người bệnh như bản ghi vĩnh viễn;
sau gián đoạn phải báo công nghệ thông tin cấp phong bì thông tin đăng nhập mới theo chính
sách quản trị thông tin. Năm chi tiết này là bài học vận hành thật: phân biệt sự cố cục bộ với
toàn viện trước khi tuyên bố, thông tin đăng nhập dự phòng niêm phong và đổi sau mỗi lần dùng,
mốc dữ liệu có thể trễ phải nói rõ, giấy ghi chú là một phần hồ sơ chứ không phải giấy nháp,
và đóng sự kiện gồm cả việc thu hồi bí mật đã mở.

### 2.2 Epic BCA và MEDITECH SnapShot: bản sao tách khỏi hệ thống chính, quen thuộc như hệ thống chính

Chính sách gián đoạn Epic tại BJC HealthCare phân biệt gián đoạn có lịch và không có lịch,
định nghĩa Business Continuity Access (BCA) là phương thức truy cập khẩn cấp cho phép in hàng
loạt báo cáo then chốt khi máy chủ gián đoạn; máy trạm BCA độc lập dùng khi mất mạng, đặt tại
máy trạm gián đoạn chỉ định, nhận diện bằng bàn phím đỏ, nhãn đỏ và ống hướng dẫn đỏ; BCA Web
dùng khi cả máy chủ chính, máy chủ bóng và kết nối trung tâm dữ liệu đều mất; Shadow Read Only
là bản chỉ đọc khi môi trường chính không khả dụng nhưng mạng còn. Biểu mẫu gián đoạn là biểu
mẫu nhân viên lâm sàng dùng thu thập dữ liệu trong lúc gián đoạn. Bài học rút ra không phải
màu đỏ, mà là điểm truy cập dự phòng phải tìm thấy trong vài giây giữa ca đêm, có hướng dẫn
tại chỗ không phụ thuộc mạng, và có nhiều lớp dự phòng theo mức độ mất kết nối tăng dần.

MEDITECH High Availability SnapShot là bản sao lưu trên đám mây cho khách hàng Expanse truy
cập dữ liệu người bệnh then chốt bằng trình duyệt ngay khi gián đoạn bất ngờ, gồm nhân khẩu
học, dị ứng, vấn đề, chẩn đoán, thuốc, y lệnh, kết quả, sinh hiệu và tiền sử. Tài liệu công
khai của hãng không nêu chu kỳ làm mới bản sao và không khẳng định nhân viên có ghi nhận được
trong bản sao hay không; nguồn hạng C đặt đúng hai câu hỏi đó cho mọi nhà cung cấp. OpenHIS
phải trả lời hai câu hỏi này bằng số đo của chính mình trước khi hứa với bệnh viện: bản sao
chỉ đọc trễ tối đa bao nhiêu phút và trong lúc gián đoạn nhân viên ghi nhận phát sinh ở đâu.
Một bản sao chỉ đọc không kèm nơi ghi nhận sẽ đẩy mọi phát sinh ra giấy rời, và giấy rời
không có sổ đối soát là nơi hồ sơ bị mất sau khôi phục.

### 2.3 TrakCare: nhân bản, chuyển đổi dự phòng và diễn tập kế hoạch thảm họa hằng năm

InterSystems mô tả TrakCare Managed Service có giám sát liên tục, sao lưu tự động, kiểm tra
sức khỏe và khắc phục, cùng khả năng mirroring và failover tích hợp để dịch vụ tiếp tục không
gián đoạn khi hỏng hóc hay bảo trì; hạ tầng dự phòng và giám sát giữ khối lượng công việc then
chốt trực tuyến. Tài liệu kỹ thuật InterSystems IRIS mô tả nhân bản đồng bộ cho phép chuyển
đổi dự phòng tự động không mất dữ liệu trong nhiều kịch bản gián đoạn có kế hoạch và không kế
hoạch, nhân bản bất đồng bộ cho khôi phục thảm họa xa. Bảng câu hỏi CAIQ cho TrakCare as a
Service ghi các mục thực hành: sao lưu định kỳ và kiểm chứng khôi phục, lập và phê duyệt kế
hoạch ứng phó thảm họa, cập nhật ít nhất hằng năm hoặc khi thay đổi lớn, diễn tập kế hoạch
hằng năm hoặc khi thay đổi lớn. Bài học cho OpenHIS là hai tầng phải tách bạch: tầng hạ tầng
giảm xác suất và thời lượng gián đoạn, tầng quy trình khoa phòng bảo đảm chăm sóc khi tầng hạ
tầng vẫn thua; diễn tập là một phần của kế hoạch chứ không phải hoạt động tùy chọn khi rảnh.

### 2.4 NHS liên tục nghiệp vụ theo khoa: chỉ huy rõ ràng, biểu mẫu giấy đúng khoa, nhập bù có kỷ luật

Kế hoạch liên tục nghiệp vụ Maxims tại Royal Cornwall Hospitals NHS Trust coi hồ sơ người
bệnh điện tử là hệ thống then chốt của tổ chức, yêu cầu ban điều hành họp sớm nhất có thể sau
gián đoạn hệ thống then chốt, ưu tiên thứ tự cam kết và mỗi khoa có kế hoạch liên tục nghiệp
vụ cấp địa phương liên kết với chính sách chung. Quy trình Sunrise EPR tại Gloucestershire
Hospitals NHS Foundation Trust ghi rõ từng khoa: số máy tính liên tục nghiệp vụ, vị trí máy,
nơi giữ phong bì tài khoản dự phòng, bìa hồ sơ giấy từng người bệnh, kho biểu mẫu giấy gồm
biểu đồ theo dõi, biểu đồ dịch, biểu đồ ăn, kế hoạch chăm sóc và biểu đồ thuốc vàng cho người
bệnh mới nhập trong lúc gián đoạn, cùng biểu mẫu bệnh học và chẩn đoán hình ảnh giấy. Quy
trình nhấn mạnh in toàn bộ tài liệu khoa và biểu đồ thuốc chỉ bắt đầu khi được chỉ huy cấp cao
phê duyệt, cân nhắc giờ phát thuốc; biểu đồ thuốc có thể in trước cho thuốc khi cần; một khi
đã in và dùng thì phải tiếp tục dùng cho đến khi hệ thống khôi phục hoàn toàn và nhập bù dữ
liệu lùi ngày vào hệ thống trực tuyến xong. Ba kỷ luật này đáng học nguyên vẹn: một đầu mối
chỉ huy tuyên bố chuyển chế độ, bộ biểu mẫu giấy được kê khai theo từng khoa chứ không phải
một chồng giấy chung, và không quay lại hệ thống điện tử nửa chừng khi nhập bù chưa xong vì
hai nguồn sự thật cùng lúc là nguồn gốc của y lệnh trùng và thuốc trùng.

### 2.5 VNPT, Viettel, FPT và thực hành Việt Nam: hạ tầng dự phòng có, quy trình gián đoạn chưa công bố

VNPT mô tả hạ tầng số bệnh viện gồm mạng, máy chủ, lưu trữ, trung tâm dữ liệu hoặc đám mây,
thiết bị đầu cuối và giải pháp an toàn thông tin; máy chủ và lưu trữ có thể đặt tại trung tâm
dữ liệu tại chỗ hoặc đám mây, tích hợp sao lưu, dự phòng và phục hồi dữ liệu khi sự cố; lớp
bảo vệ đa tầng gồm tường lửa, chống mã độc, kiểm soát quyền truy cập, mã hóa và sao lưu.
Viettel IDC mô tả sao lưu đám mây cho cơ sở y tế: khôi phục tức thì theo tệp, thư mục hoặc
toàn hệ thống, lịch sao lưu theo giờ, ngày, tuần, tháng, năm, sao lưu không thể sửa đổi chống
mã độc tống tiền, và với bệnh viện lớn nên kết hợp sao lưu đám mây với khôi phục thảm họa dạng
dịch vụ cho HIS, PACS, LIS. FPT công bố hệ sinh thái FPT eHospital triển khai HIS và EMR tại
Bệnh viện Quân y 105, số hóa mọi khoa phòng. Nguồn hạng C tại Việt Nam nhắc nguyên tắc sao
lưu 3-2-1 và kiểm thử khôi phục định kỳ cho bệnh án điện tử. Điểm chung của các nguồn Việt
Nam công khai là nhấn mạnh hạ tầng và sao lưu; điểm chưa thấy công khai là quy trình khoa
phòng trong lúc gián đoạn: ai tuyên bố, xem chỉ đọc ở đâu, biểu mẫu giấy nào, nhập bù và đối
soát ra sao, diễn tập bao lâu một lần. Đó chính là khoảng trống OpenHIS có thể tạo khác biệt
thương mại tại Việt Nam bằng quản trị sẵn sàng gián đoạn đo được, thay vì chỉ hứa sao lưu.

### 2.6 Pattern bị loại bỏ

Các pattern sau bị loại bỏ, ghi rõ để vòng triển khai không quay lại:

- **Chỉ sao lưu rồi coi như đã có phương án gián đoạn** bị loại bỏ: sao lưu trả lời khôi phục
  hệ thống sau sự cố, không trả lời khoa phòng xem dị ứng, thuốc đang dùng và y lệnh ở đâu
  trong bốn giờ hệ thống vắng mặt.
- **Bản sao chỉ đọc không ghi mốc dữ liệu** bị loại bỏ: nhân viên phải thấy dữ liệu tính đến
  thời điểm nào, trễ bao nhiêu phút, nếu không sẽ ra quyết định trên dữ liệu tưởng là hiện
  tại nhưng đã cũ.
- **Một tài khoản dự phòng dùng chung không niêm phong, không đổi sau khi dùng** bị loại bỏ:
  thông tin đăng nhập dự phòng phải niêm phong, mở có ghi nhận và cấp mới sau mỗi sự kiện,
  kèm ghi tên người dùng thật cho kiểm toán như hướng dẫn NHS.
- **Biểu mẫu giấy tự in tự chế theo từng khoa** bị loại bỏ: biểu mẫu phải có mã, phiên bản,
  khoa áp dụng và số lượng tồn tối thiểu được quản trị, nếu không nhập bù sẽ thiếu trường và
  không đối soát được.
- **Quay lại hệ thống điện tử ngay khi máy chủ trả lời, bỏ qua nhập bù** bị loại bỏ: chỉ đóng
  sự kiện khi hàng đợi nhập bù về 0 hoặc mọi mục còn lại có lý do và người chịu trách nhiệm,
  nếu không hồ sơ điện tử và giấy sẽ lệch nhau vĩnh viễn.
- **Nhập bù ghi thời điểm nhập thay cho thời điểm sự kiện** bị loại bỏ: hồ sơ phải giữ cả
  thời điểm sự kiện lâm sàng trên giấy và thời điểm nhập bù, kèm người ghi gốc và người nhập,
  nếu không dòng thời gian điều trị bị bóp méo.
- **Diễn tập bằng cách tắt hệ thống thật giữa giờ khám** bị loại bỏ: diễn tập dùng kịch bản,
  dữ liệu giả lập và cửa sổ đã phê duyệt; tắt thật không báo trước gây hại cho người bệnh và
  không đo được điều cần đo.
- **Tuyên bố gián đoạn bằng tin nhắn rời, không sổ sự kiện** bị loại bỏ: mọi tuyên bố, chuyển
  chế độ và đóng sự kiện phải vào sổ có thời gian, người quyết định và phạm vi khoa phòng,
  nếu không sau sự cố không ai chứng minh được điều gì đã xảy ra.

## 3. Pháp lý Việt Nam và quyết định tự chọn

### 3.1 Khung pháp luật liên quan

Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, có hiệu lực từ ngày
21/7/2025, đặt yêu cầu công nghệ thông tin tối thiểu tại Điều 2 khoản 1 gồm máy trạm, hạ tầng
kết nối mạng, máy chủ, giải pháp hoặc thiết bị lưu trữ dữ liệu bao gồm cả lưu trữ dự phòng,
thiết bị và giải pháp bảo mật thông tin; Điều 2 khoản 4 yêu cầu sẵn sàng phục hồi thông tin,
dữ liệu và khả năng truy xuất trên hồ sơ bệnh án điện tử khi cần thiết để tham khảo, đối
chiếu, khai thác, sử dụng trong điều trị, kiểm tra, thanh tra, nghiên cứu khoa học và quản lý
y tế. Lộ trình tại Điều 4: bệnh viện triển khai hồ sơ bệnh án điện tử chậm nhất ngày
30/9/2025, cơ sở khác có điều trị nội trú, ban ngày và ngoại trú hoàn thành chậm nhất ngày
31/12/2026. Hai yêu cầu này là căn cứ trực tiếp cho vòng 88: lưu trữ dự phòng phải tách khỏi
hệ thống vận hành chính để còn truy xuất khi hệ thống chính gián đoạn, và khả năng phục hồi
phải sẵn sàng chứ không phải hứa hẹn; thông tư không ấn định chu kỳ làm mới bản sao chỉ đọc,
thời gian tuyên bố gián đoạn hay hạn nhập bù, nên các ngưỡng đó là quyết định tự chọn của
senior ở mục 3.2, không phải quy định pháp luật.

Thông tư 54/2017/TT-BYT ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh,
chữa bệnh gồm 08 nhóm tiêu chí: hạ tầng, phần mềm quản lý điều hành, HIS, RIS-PACS, LIS, phi
chức năng, bảo mật và an toàn thông tin, EMR; từ ngày 21/7/2025 mục EMR của thông tư này hết
hiệu lực và hồ sơ bệnh án điện tử thực hiện theo Thông tư 13/2025/TT-BYT, theo nguồn VNPT hạng
B. Nhóm phi chức năng cùng nhóm bảo mật và an toàn thông tin là nơi tiêu chí sẵn sàng gián
đoạn thuộc về khi bệnh viện tự đánh giá mức ứng dụng công nghệ thông tin; vòng này không tự
chấm mức cho bệnh viện nào và không thay quyết định xác định mức của người đứng đầu cơ sở.

Nghị định 85/2016/NĐ-CP về bảo đảm an toàn hệ thống thông tin theo cấp độ, Điều 19 khoản 2
yêu cầu phương án bảo đảm an toàn thông tin gồm nội dung dự phòng, ứng cứu sự cố, khôi phục
sau thảm họa, theo nguồn hạng C trong phạm vi nghiên cứu này và chưa xác minh văn bản gốc.
Tài liệu dùng nội dung đó làm khung tham chiếu cho thấy dự phòng và khôi phục là một phần của
hồ sơ an toàn thông tin chứ không phải tiện ích tùy chọn; trạng thái hiệu lực hiện hành của
nghị định sau các luật an ninh mạng mới phải được bộ phận pháp chế của bệnh viện xác nhận
trước khi trích dẫn trong hồ sơ chính thức, và vòng này không tự quyết thay pháp chế.

Luật Khám bệnh, chữa bệnh năm 2023 là căn cứ của Thông tư 13/2025/TT-BYT và định nghĩa hồ sơ
bệnh án điện tử tại khoản 17 Điều 2; hồ sơ lập trên giấy trong lúc gián đoạn vẫn là một phần
của hồ sơ bệnh án và phải được hợp nhất, lưu trữ và truy xuất được như phần điện tử, theo
đúng kỷ luật NHS về tờ in ghi chú phải quét vào hồ sơ. Dữ liệu trong bản sao chỉ đọc dự phòng
là dữ liệu cá nhân nhạy cảm về sức khỏe, nên quyền xem trong lúc gián đoạn vẫn theo vai trò,
có ghi nhận người xem thật và không nới lỏng chỉ vì đang sự cố; chi tiết xử lý dữ liệu cá
nhân đã thuộc vòng 81 và không lặp lại tại đây.

### 3.2 Quyết định tự chọn của senior, ghi rõ không phải quy định pháp luật

Các ngưỡng sau là quyết định tự chọn của senior cho OpenHIS, không phải quy định pháp luật,
đặt ra để vòng triển khai có số đo kiểm chứng và bệnh viện thật có thể siết chặt hơn trong quy
chế nội bộ:

1. **Tuyên bố gián đoạn tối đa 15 phút**: từ khi xác nhận sự cố toàn viện hoặc mất một hệ
   thống then chốt, đầu mối chỉ huy tuyên bố chuyển chế độ trong tối đa 15 phút; sự cố một
   máy không tuyên bố toàn viện mà xử lý cục bộ theo cây quyết định NHS.
2. **Bản sao chỉ đọc trễ tối đa 15 phút**: mốc dữ liệu của chế độ chỉ đọc trễ tối đa 15 phút
   so với hệ thống chính lúc gián đoạn và phải hiển thị mốc đó trên mọi màn hình, mọi tờ in;
   trễ quá 15 phút thì dải cảnh báo đổi trạng thái và ghi vào sổ sự kiện.
3. **Phạm vi dữ liệu chỉ đọc tối thiểu**: nhân khẩu học, dị ứng, chẩn đoán, thuốc đang dùng,
   y lệnh còn hiệu lực, kết quả cận lâm sàng gần nhất, lịch hẹn và danh sách người bệnh theo
   khoa phải xem được; thiếu một nhóm thì sự kiện không được coi là đã chuyển chế độ thành
   công.
4. **Biểu mẫu giấy tồn tối thiểu 72 giờ**: mỗi khoa giữ biểu mẫu giấy dự phòng đủ tối thiểu
   72 giờ vận hành theo lưu lượng trung bình của khoa, kiểm kê tối thiểu mỗi tháng một lần
   và bổ sung trong tối đa 5 ngày làm việc khi dưới ngưỡng.
5. **Phong bì thông tin đăng nhập dự phòng đổi sau mỗi lần mở**: mở phong bì phải ghi người
   mở, thời gian và sự kiện liên quan; cấp phong bì mới trong tối đa 1 ngày làm việc sau khi
   đóng sự kiện, phong bì cũ phải bằng 0 giá trị sử dụng.
6. **Nhập bù xong tối đa 24 giờ sau khôi phục**: mọi phát sinh thủ công được nhập bù trong
   tối đa 24 giờ kể từ khi hệ thống chính khôi phục, ưu tiên thuốc, y lệnh và kết quả trước
   ghi chú hành chính; mục quá hạn phải leo thang cho trưởng khoa và đầu mối chỉ huy.
7. **Đối soát hai người cho thuốc và y lệnh**: nhập bù thuốc và y lệnh cần người thứ hai đối
   chiếu với biểu mẫu giấy gốc trước khi đóng mục; sai lệch chưa giải quyết phải bằng 0 khi
   đóng sự kiện.
8. **Giữ cả hai mốc thời gian**: mỗi bản ghi nhập bù giữ thời điểm sự kiện trên giấy và thời
   điểm nhập bù, người ghi gốc và người nhập; thiếu một trong bốn trường này thì không đóng
   mục được.
9. **Diễn tập tối thiểu 2 lần mỗi năm**: mỗi cơ sở diễn tập gián đoạn tối thiểu 2 lần mỗi năm,
   trong đó tối thiểu 1 lần ngoài giờ hành chính, dùng dữ liệu giả lập; khoa chưa diễn tập
   trong 12 tháng bị đánh dấu chưa sẵn sàng trên bảng tổng quan.
10. **Đóng sự kiện chỉ khi hàng đợi nhập bù bằng 0**: hoặc mọi mục còn lại có lý do, người
    chịu trách nhiệm và hạn xử lý được đầu mối chỉ huy phê duyệt; đóng sự kiện kèm báo cáo
    thời lượng gián đoạn, số biểu mẫu giấy đã dùng, số mục nhập bù và số sai lệch.
11. **Điểm sẵn sàng theo khoa công bố hằng tháng**: tỷ lệ khoa đạt đủ máy dự phòng, biểu mẫu
    giấy, phong bì còn niêm phong và diễn tập còn hạn phải đạt tối thiểu 90% trước khi coi
    cơ sở sẵn sàng; dưới 90% thì kế hoạch khắc phục có hạn tối đa 30 ngày.
12. **Giữ sổ sự kiện tối thiểu 13 tháng**: sổ sự kiện gián đoạn, biên bản diễn tập và báo cáo
    đối soát giữ tối thiểu 13 tháng để so sánh cùng kỳ và phục vụ kiểm tra, thanh tra; thời
    hạn lưu trữ hồ sơ bệnh án gốc theo quy định lưu trữ hiện hành, không rút ngắn theo sổ này.

## 4. Thiết kế áp mẫu 3

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, bảng và chữ trước, không dựa
riêng vào màu để truyền trạng thái, tiếng Việt có dấu đầy đủ trên mọi nhãn, thông báo và báo
cáo. Chế độ chỉ đọc dự phòng dùng cùng mẫu 3 để nhân viên không phải học một giao diện lạ
giữa sự cố, nhưng có dải cảnh báo chữ rõ ràng ở đầu nội dung ghi "Chế độ chỉ đọc dự phòng —
dữ liệu tính đến [thời gian], không ghi nhận tại đây" kèm thời gian trễ tính bằng phút; dải
cảnh báo là chữ và viền, không chỉ là màu nền, để in đen trắng vẫn đọc được và người khiếm
thị màu vẫn phân biệt được.

Bốn màn hình quản trị tại web-base-web, mỗi màn hình là bảng toàn màn hình có tìm kiếm, lọc
theo cơ sở và khoa, xuất danh sách kiểm kê:

1. **Tổng quan sẵn sàng gián đoạn** — điểm sẵn sàng theo cơ sở và khoa, trạng thái máy dự
   phòng, tồn biểu mẫu giấy so với ngưỡng 72 giờ, phong bì còn niêm phong hay đã mở, diễn tập
   gần nhất và khoa quá hạn diễn tập; trạng thái gồm Sẵn sàng, Thiếu biểu mẫu, Phong bì đã
   mở, Quá hạn diễn tập, Đang gián đoạn.
2. **Sự kiện gián đoạn** — sổ tuyên bố, chuyển chế độ, khôi phục và đóng sự kiện với người
   quyết định, phạm vi khoa, mốc dữ liệu chỉ đọc, thời lượng và báo cáo đóng sự kiện; trạng
   thái gồm Đang đánh giá, Đã tuyên bố, Đang chỉ đọc dự phòng, Đang nhập bù, Đã đóng.
3. **Biểu mẫu giấy và nhập bù** — danh mục biểu mẫu theo khoa kèm mã, phiên bản, tồn kho và
   hàng đợi nhập bù từng mục với thời điểm sự kiện, người ghi gốc, người nhập, người đối
   chiếu và sai lệch; trạng thái gồm Chờ nhập bù, Đang đối chiếu, Sai lệch, Đã đóng.
4. **Diễn tập và khắc phục** — lịch diễn tập, kịch bản, kết quả đo thời gian tuyên bố, thời
   gian mở chế độ chỉ đọc, thời gian nhập bù mẫu và việc khắc phục có hạn; trạng thái gồm
   Đã lên lịch, Đang diễn tập, Chờ khắc phục, Đã đạt.

Luồng chính giữ đúng kỷ luật đã học: xác nhận một máy hay toàn viện, đầu mối chỉ huy tuyên
bố, khoa mở phong bì và in danh sách người bệnh, ghi nhận phát sinh trên biểu mẫu giấy có mã,
hệ thống khôi phục thì nhập bù theo thứ tự ưu tiên và đối chiếu hai người cho thuốc, y lệnh,
chỉ đóng sự kiện khi hàng đợi nhập bù bằng 0 và phong bì mới đã cấp. Mọi thao tác quản trị
đều ghi nhật ký kiểm toán theo vòng 60; quyền tuyên bố và đóng sự kiện chỉ cấp cho vai trò
chỉ huy sự kiện, không cấp đại trà.

## 5. Đề xuất P0–P2 đo được

### P0 — tuyên bố, chỉ đọc có mốc dữ liệu và nhập bù đối soát, làm trước

- Sổ sự kiện gián đoạn với tuyên bố trong tối đa 15 phút, ghi người quyết định và phạm vi;
  100% sự kiện có đủ bốn mốc tuyên bố, chuyển chế độ, khôi phục, đóng.
- Chế độ chỉ đọc dự phòng tách khỏi hệ thống chính, trễ tối đa 15 phút, hiển thị mốc dữ liệu
  trên 100% màn hình và tờ in, phủ đủ tám nhóm dữ liệu tối thiểu ở quyết định 3.
- Danh mục biểu mẫu giấy theo khoa có mã và phiên bản, tồn tối thiểu 72 giờ, kiểm kê hằng
  tháng; tỷ lệ khoa dưới ngưỡng phải dưới 10% và có hạn bổ sung tối đa 5 ngày làm việc.
- Hàng đợi nhập bù giữ cả hai mốc thời gian, người ghi gốc và người nhập; nhập bù xong tối
  đa 24 giờ sau khôi phục, sai lệch thuốc và y lệnh chưa giải quyết bằng 0 khi đóng sự kiện.
- Phong bì thông tin đăng nhập dự phòng niêm phong, mở có ghi nhận, cấp mới tối đa 1 ngày
  làm việc sau đóng sự kiện; tài khoản dự phòng dùng chung không ghi tên người dùng thật
  phải bằng 0.

### P1 — điểm sẵn sàng, diễn tập và báo cáo, làm sau khi P0 ổn định

- Điểm sẵn sàng theo khoa công bố hằng tháng, mục tiêu tối thiểu 90% khoa đạt đủ bốn điều
  kiện máy dự phòng, biểu mẫu giấy, phong bì niêm phong, diễn tập còn hạn.
- Diễn tập tối thiểu 2 lần mỗi năm mỗi cơ sở, tối thiểu 1 lần ngoài giờ hành chính, đo thời
  gian tuyên bố, mở chỉ đọc và nhập bù mẫu; 100% diễn tập có biên bản và việc khắc phục.
- Báo cáo đóng sự kiện tự sinh gồm thời lượng gián đoạn, số biểu mẫu giấy, số mục nhập bù,
  số sai lệch và thời gian nhập bù thực tế so với ngưỡng 24 giờ.
- Cảnh báo tự động khi tồn biểu mẫu dưới ngưỡng 72 giờ, phong bì quá hạn kiểm tra hoặc khoa
  sắp quá 12 tháng chưa diễn tập, gửi tới hộp thư công việc quản trị vòng 77.

### P2 — nâng cao sau khi P0 và P1 ổn định

- Ghi nhận số hóa trong lúc gián đoạn trên thiết bị độc lập, đồng bộ trở lại có đối soát tự
  động, chỉ triển khai khi nhập bù thủ công đã đạt sai lệch bằng 0 qua tối thiểu 2 diễn tập
  liên tiếp và có đánh giá tác động bảo vệ dữ liệu cá nhân theo vòng 81.
- Nhân bản đồng bộ và chuyển đổi dự phòng tự động kiểu mirroring cho hệ thống then chốt, đo
  thời gian chuyển đổi và mất dữ liệu thực tế trong diễn tập, không hứa số chưa đo.
- So sánh điểm sẵn sàng giữa các cơ sở và xu hướng 13 tháng để ưu tiên đầu tư hạ tầng dự
  phòng theo rủi ro thật thay vì chia đều.

## 6. Rủi ro, giới hạn và phê duyệt của senior

Rủi ro lớn nhất là bản sao chỉ đọc tạo cảm giác an toàn giả: dữ liệu trễ, thiếu nhóm dữ liệu
hoặc máy dự phòng hỏng mà không ai biết cho đến khi sự cố thật. Giảm thiểu bằng mốc dữ liệu
hiển thị bắt buộc, kiểm tra máy dự phòng trong diễn tập và điểm sẵn sàng hằng tháng. Rủi ro
thứ hai là nhập bù thành việc phụ bị bỏ quên sau khi hệ thống trở lại, khiến hồ sơ điện tử
thiếu thuốc và y lệnh đã thực hiện trên giấy; giảm thiểu bằng ngưỡng 24 giờ, leo thang quá
hạn và cấm đóng sự kiện khi hàng đợi chưa bằng 0. Rủi ro thứ ba là biểu mẫu giấy chứa dữ liệu
sức khỏe bị thất lạc hoặc chụp ảnh gửi ra ngoài; giảm thiểu bằng mã biểu mẫu, sổ cấp phát,
thu hồi đủ số đã cấp và quét vào hồ sơ sau nhập bù. Rủi ro thứ tư là diễn tập hình thức, chỉ
ký biên bản mà không đo thời gian; giảm thiểu bằng bốn số đo bắt buộc trong mỗi diễn tập và
công bố điểm sẵn sàng theo khoa.

Giới hạn của vòng này: chỉ là nghiên cứu và thiết kế cấu trúc, chưa có chế độ chỉ đọc thật,
chưa đo độ trễ nhân bản thật của OpenHIS, chưa kiểm chứng biểu mẫu giấy của bệnh viện thật
nào và chưa xác minh văn bản gốc của Nghị định 85/2016/NĐ-CP về trạng thái hiệu lực hiện
hành. Mọi ngưỡng số trong mục 3.2 là quyết định tự chọn cần bệnh viện thật phê duyệt trong
quy chế nội bộ trước khi áp dụng; không ngưỡng nào được trình bày như quy định pháp luật.

**Phê duyệt cấu trúc của senior:** Senior tự phê duyệt chủ đề vận hành liên tục khi HIS gián
đoạn cho vòng 88 vì chủ đề chưa trùng vòng 54–87, phân biệt rõ với bảo trì có kế hoạch vòng
74, ứng phó sự cố an ninh mạng vòng 79, sao lưu cấu hình vòng 63 và giám sát sức khỏe vòng
85; cấu trúc bốn màn hình áp mẫu 3, pattern bị loại bỏ và đề xuất P0–P2 đo được ở trên được
phê duyệt để đưa vào hàng đợi triển khai sau các vòng đang chạy, với điều kiện vòng triển
khai phải đo độ trễ bản sao chỉ đọc thật và diễn tập nhập bù bằng dữ liệu giả lập trước khi
bất kỳ bệnh viện nào dựa vào tính năng này trong sự cố thật.

## 7. Nguồn tham khảo phân hạng

### Hạng A — pháp luật, cơ quan nhà nước, tài liệu chính thức của hãng và NHS Trust

- Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, Điều 2 khoản 1 và
  khoản 4, Điều 4 lộ trình: https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf
- Thông tư 54/2017/TT-BYT, Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh, chữa
  bệnh, 08 nhóm tiêu chí: https://syt.hue.gov.vn/van-ban-quy-pham-phap-luat/bo-tieu-chi-ung-dung-cong-nghe-thong-tin-tai-cac-co-so-kham-benh-chua-benh.html
- Oracle Health, Security và 724Access Downtime Viewer, Ambulatory Viewer, Disaster Recovery:
  https://www.oracle.com/health/security/
- MEDITECH, High Availability SnapShot cho Expanse:
  https://home.meditech.com/en/d/mktcontent/otherfiles/highavailabilitysnapshot.pdf
- InterSystems, TrakCare Managed Service, mirroring và failover:
  https://prod.intersystems.psdops.com/resources/trakcare-managed-service-datasheet/
- InterSystems IRIS, Data Resiliency and Mirroring:
  https://docs.intersystems.com/iris20252/csp/docbook/pdfs/pdfs/AFL_dataresil.pdf
- Royal Cornwall Hospitals NHS Trust, Maxims Business Continuity Plan:
  https://doclibrary-rcht.cornwall.nhs.uk/DocumentsLibrary/RoyalCornwallHospitalsTrust/HealthInformatics/InfrastructureTechnicalSecurity/MaximsBusinessContinuityPlan.pdf
- Gloucestershire Hospitals NHS Foundation Trust, Sunrise EPR Business Continuity Plan:
  https://www.gloshospitals.nhs.uk/media/documents/EPR_Business_Continuity_Plan_v5.0_Nov_2022.pdf

### Hạng B — bệnh viện và nhà cung cấp vận hành thật

- BJC HealthCare, Epic Downtime Policy and Procedures, BCA, BCA PC, BCA Web, Shadow Read Only:
  https://www.epic1.org/Portals/0/Academic/E1E News Articles/E1E Update Newsletter articles/BJC Epic1 Downtime Policy and Procedures_Soarian.pdf
- Milton Keynes University Hospital NHS Foundation Trust, eCARE 724AV Downtime Continuity:
  http://digital.mkuh.nhs.uk/wp-content/uploads/2018/05/eCARE-724-STEP-BY-STEP-GUIDE-V1-JO.pdf
- Dartford and Gravesham NHS Trust, Radiology Business Continuity Plan, gián đoạn có kế hoạch
  và không kế hoạch: https://www.dgt.nhs.uk/application/files/1617/3996/6708/Business_Continuity_Plan_.pdf
- VNPT, hạ tầng số bệnh viện, sao lưu, dự phòng và phục hồi dữ liệu:
  https://vnpt.vn/doanh-nghiep/tu-van/ha-tang-so-benh-vien.html
- VNPT, 8 nhóm tiêu chí bệnh viện thông minh và Thông tư 13/2025/TT-BYT thay mục EMR của Thông
  tư 54/2017/TT-BYT: https://vnpt.vn/doanh-nghiep/tu-van/tieu-chi-benh-vien-thong-minh.html
- Viettel IDC, sao lưu dữ liệu y tế định kỳ và khôi phục khi sự cố:
  https://viettelidc.com.vn/tin-tuc/giai-phap-backup-du-lieu-y-te-dinh-ky-dam-bao-khoi-phuc-khi-co-su-co-4433
- FPT, hệ sinh thái FPT eHospital tại Bệnh viện Quân y 105:
  https://fpt.com/en/news/fpt-accompanies-military-hospital-105-in-accelerating-digital-transformation-with-the-fptehospital-ecosystem

### Hạng C — phân tích thứ cấp và nhà cung cấp giải pháp liên tục độc lập

- Spare Tire, EHR Downtime FAQ, giới hạn của chế độ chỉ đọc Epic BCA, Oracle Health 724Access
  và MEDITECH HA SnapShot: https://sparetire.io/faq/
- Spare Tire, MEDITECH Downtime Solutions, câu hỏi chu kỳ làm mới và ghi nhận trong lúc gián
  đoạn: https://sparetire.io/meditech-downtime-solutions/
- RLDatix IPeople, Downtime Resilience cho MEDITECH và MEDITECH Expanse:
  https://www.rldatix.com/en-uki/solution/downtime-resilience/
- dbtech, tích hợp HL7 với Epic, Cerner và MEDITECH cho hệ thống dự phòng gián đoạn:
  https://dbtech.com/how-dbtech-integrates-with-any-ehr-to-provide-a-reliable-backup-system/
- MyHospital, sao lưu dữ liệu bệnh án điện tử, nguyên tắc 3-2-1 và kiểm thử khôi phục:
  https://myhospital.vn/tin-tuc/sao-luu-du-lieu-benh-an-dien-tu/
- DZO, sao lưu và khôi phục cho doanh nghiệp Việt Nam, Nghị định 85/2016/NĐ-CP Điều 19 khoản 2
  về dự phòng, ứng cứu sự cố, khôi phục sau thảm họa, chưa xác minh văn bản gốc:
  https://dzo.software/en/sao-luu-phuc-hoi-du-lieu-nakivo-backup-replication-doanh-nghiep-viet
