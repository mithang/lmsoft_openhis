# Nghiên cứu vòng 93 — web-base-web: quản trị sự cố y khoa và học tập an toàn người bệnh, báo cáo tự nguyện và bắt buộc NC0–NC3, phân tích hệ thống, hành động khắc phục phòng ngừa và báo cáo tổng hợp sáu tháng

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 93 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không tạo báo cáo sự cố thật và không
> thay quyết định của bệnh viện thật về quy chế quản lý chất lượng, Hội đồng chuyên môn hay xử
> lý trách nhiệm của người hành nghề.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, tài khoản, vai trò, phân quyền, danh mục; vòng này đặt sổ quản trị sự cố y khoa tại đây vì nó dùng chung danh mục cơ sở, khoa phòng, người chịu trách nhiệm và phân quyền nhạy cảm, còn việc báo cáo nhanh tại điểm chăm sóc phải mở được từ mọi cổng lâm sàng qua một lối vào chung |
| Nền mã nguồn | `38f3c0799` |
| Nhánh nghiên cứu | `dot-r93-baseweb-research` (worktree `~/workspace/wt-r93-research`) |
| Chủ đề vòng này | Quản trị sự cố y khoa và học tập an toàn người bệnh (patient safety incident governance): tiếp nhận báo cáo tự nguyện và bắt buộc theo cấp nguy cơ NC0–NC3, tình huống suýt xảy ra (near miss), phân loại theo mức tổn thương, nhóm sự cố và nhóm nguyên nhân, phân tích nguyên nhân gốc theo hướng hệ thống, hành động khắc phục và phòng ngừa (CAPA) có chủ, hạn và kiểm chứng hiệu quả, phản hồi cho người báo cáo, bảo vệ người báo cáo, bản tin học tập đã khử định danh và báo cáo tổng hợp sáu tháng gửi cơ quan quản lý |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–92. Đã đối chiếu danh sách chủ đề tiền nhiệm trong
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
vận hành tích hợp liên hệ thống HIS kèm hàng đợi thông điệp lỗi. Các vòng đó trả lời ai được vào
hệ thống, dữ liệu nền đúng chưa, hệ thống hỏng thì khôi phục thế nào. Vòng 93 trả lời câu hỏi
khác: khi một liều thuốc suýt cấp nhầm người bệnh được chặn lại ở phút cuối, bệnh viện ghi nhận
tình huống đó ở đâu, ai phân loại cấp nguy cơ, phân tích tìm nguyên nhân hệ thống trong bao lâu,
hành động phòng ngừa có được kiểm chứng là thật sự ngăn tái diễn hay chỉ đóng việc trên giấy, và
người báo cáo có được phản hồi và bảo vệ để lần sau vẫn dám báo cáo hay không.

Cần phân biệt rõ với các vòng gần nhất, vì đây là chủ đề dễ bị coi là đã làm. Bàn hỗ trợ nội bộ
HIS vòng 71 tiếp nhận yêu cầu và lỗi kỹ thuật của người dùng hệ thống; vòng này tiếp nhận sự
kiện an toàn của người bệnh, nơi đối tượng bị tác động là sức khỏe và tính mạng chứ không phải
một tài khoản hay một máy in. Hộp thư công việc quản trị vòng 77 nhắc việc theo SLA và leo thang
quá hạn nói chung; vòng này dùng cơ chế nhắc việc đó cho một vòng đời nghiệp vụ riêng có phân
loại NC0–NC3, thời hạn pháp lý và yêu cầu khử định danh khi học tập. Ứng phó sự cố an ninh mạng
vòng 79 xử lý tấn công và rò rỉ dữ liệu; một sự cố y khoa có thể không liên quan gì tới công
nghệ thông tin, ví dụ té ngã, nhầm người bệnh hay sót kết quả cận lâm sàng. Vòng đời chính sách
nội bộ vòng 84 quản trị văn bản quy chế và xác nhận đã đọc; vòng này sinh ra bằng chứng thực tế
để sửa các quy chế đó, và một hành động khắc phục chỉ đóng khi quy chế, đào tạo hoặc thiết kế
hệ thống thật sự thay đổi. Giám sát sức khỏe vận hành vòng 85 và vận hành tích hợp vòng 92 đo
hệ thống kỹ thuật; vòng này đo hệ thống chăm sóc, nơi một ca trực thiếu người và một quy trình
giao nhận thuốc yếu là nguyên nhân gốc chứ không phải máy chủ.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — cơ quan nhà nước, tổ chức chuẩn và tài liệu chính thức của hãng: NHS England về
  dịch vụ Learn from Patient Safety Events (LFPSE) và Khung ứng phó sự cố an toàn người bệnh
  (Patient Safety Incident Response Framework, PSIRF) tại england.nhs.uk; InterSystems công bố
  TrakCare có bảng theo dõi giám sát chất lượng lâm sàng (Clinical Quality Monitoring) và khả
  năng báo cáo theo thời gian thực để theo dõi chỉ số kết quả, quản trị rủi ro và sự cố tại
  intersystems.com; Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở
  khám bệnh, chữa bệnh; Luật Khám bệnh, chữa bệnh năm 2023; Thông tư 19/2013/TT-BYT về quản lý
  chất lượng dịch vụ y tế tại bệnh viện. Dùng để khẳng định nghĩa vụ và cấu trúc quản trị, không
  suy diễn màn hình không công bố.
- **Hạng B** — nhà cung cấp vận hành thật và đối tác triển khai công bố chính thức: ứng dụng
  quản lý sự cố của Performance Health Partners trên Oracle Marketplace, chạy dạng SMART on FHIR
  trong Oracle Health PowerChart, tự điền dữ liệu người bệnh vào biểu mẫu sự cố và kích hoạt
  cảnh báo, giao việc khắc phục; các nền tảng quản trị an toàn chuyên dụng như RLDatix (Datix)
  được các tổ chức NHS dùng làm hệ thống quản trị rủi ro cục bộ tương thích LFPSE, kết nối với
  Epic, Oracle Health và MEDITECH. Dùng cho cách hệ thống thật tổ chức biểu mẫu, phân loại và
  hành động khắc phục.
- **Hạng C** — phân tích thứ cấp, bài tổng hợp thương mại và trang tư vấn: bài tổng hợp so sánh
  HIS Việt Nam về VNPT HIS, Viettel HIS và FPT.eHospital; phân tích quy trình báo cáo sự cố y
  khoa tự nguyện và bắt buộc; phân tích Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15. Chỉ dùng làm
  gợi ý kiểm chứng; mọi con số, mốc thời gian và điều khoản chỉ thấy ở hạng C đều ghi rõ là chưa
  xác minh văn bản gốc, không bịa thành khẳng định.

Giới hạn trung thực xuyên suốt: Epic, Oracle Health và MEDITECH không công bố công khai màn hình
quản trị sự cố y khoa dành cho bệnh viện tự vận hành trong các nguồn tra cứu được ở vòng này;
bằng chứng về các hệ đó đến từ đối tác và nền tảng quản trị an toàn chuyên dụng hạng B và C,
bằng chứng TrakCare đến từ công bố của InterSystems về giám sát chất lượng lâm sàng và báo cáo
rủi ro, sự cố chứ không phải tài liệu phân hệ sự cố y khoa riêng, và các nguồn công khai tra cứu
được về VNPT HIS, Viettel HIS, FPT.eHospital mô tả quản lý khám chữa bệnh, liên thông và báo cáo
tổng hợp chứ không mô tả phân hệ báo cáo sự cố y khoa NC0–NC3, nên không suy diễn rằng các sản
phẩm đó không có tính năng này trong bản triển khai thật. Nghiên cứu này không khẳng định
OpenHIS hiện đang có sổ sự cố y khoa nào đang chạy thật.

## 2. Hệ thống quốc tế thật: báo cáo để học, không phải để xếp hạng và trừng phạt

### 2.1 NHS LFPSE: một sổ quốc gia, hệ thống cục bộ tương thích, near miss là dữ liệu quý

NHS England vận hành LFPSE là hệ thống quốc gia ghi nhận và phân tích sự kiện an toàn người
bệnh, thay thế National Reporting and Learning System đã ngừng ngày 30/06/2024; các tổ chức ghi
nhận qua hệ thống quản trị rủi ro cục bộ tương thích LFPSE (ví dụ Datix) với trao đổi hai chiều
tự động, đơn vị không có hệ thống cục bộ dùng biểu mẫu trực tuyến, và người bệnh, gia đình cũng
ghi nhận được sự kiện. Mức tổn thương thể chất và tâm lý được phân loại riêng từ không tổn
thương tới tử vong, và báo cáo ẩn danh được hỗ trợ trong một số tình huống để bảo vệ an toàn tâm
lý của người báo cáo. Bài học áp dụng: biểu mẫu phải ngắn tại điểm báo cáo, phân loại chi tiết
để bộ phận quản lý chất lượng bổ sung sau; tình huống suýt xảy ra và cả thực hành tốt đều là sự
kiện đáng ghi, vì chúng cho thấy hàng rào phòng thủ nào đã chặn được nguy hại trước khi người
bệnh bị tổn thương.

### 2.2 NHS PSIRF: ứng phó tương xứng, phân tích hệ thống, không săn một nguyên nhân duy nhất

PSIRF thay khung sự cố nghiêm trọng cũ, bỏ ngưỡng phân loại sự cố nghiêm trọng và chuyển sang
ứng phó tương xứng: nguồn lực học tập cân bằng với nguồn lực cải tiến, chọn phương pháp đáp ứng
theo tiềm năng học tập như họp nhóm nhanh sau sự kiện, rà soát đa chuyên khoa theo chủ đề, hay
điều tra sự cố an toàn người bệnh đầy đủ cho rủi ro đáng kể. PSIRF nhấn mạnh phân tích theo hệ
thống — thiết bị, công nghệ, môi trường, tổ chức và văn hóa cùng tạo điều kiện cho hành động của
nhân viên — thay cho việc tìm một nguyên nhân gốc tuyến tính duy nhất, đồng thời yêu cầu gắn kết
nhân ái với người bệnh, gia đình và nhân viên bị ảnh hưởng. Áp dụng cho OpenHIS: không phải mọi
sự cố NC1 đều cần điều tra đầy đủ và không phải sự cố nào tổn thương nhẹ cũng vô hại về hệ
thống; sổ sự cố phải ghi phương pháp đáp ứng đã chọn, lý do chọn và người chịu trách nhiệm học
tập, tách bạch khỏi kết luận sai sót chuyên môn của Hội đồng chuyên môn.

### 2.3 Epic, Oracle Health và MEDITECH qua đối tác: phân hệ an toàn chuyên dụng nối vào hồ sơ điện tử

Theo các nguồn hạng B và C, bệnh viện dùng Epic, Oracle Health (Cerner) hay MEDITECH thường vận
hành báo cáo sự cố trên nền tảng quản trị an toàn chuyên dụng như RLDatix/Datix hoặc ứng dụng
SMART on FHIR trong PowerChart, thay vì biểu mẫu tự chế trong hồ sơ điện tử: biểu mẫu tự điền
dữ liệu người bệnh và bối cảnh từ hồ sơ để giảm nhập lại, cảnh báo tự động tới đúng nhóm, giao
hành động khắc phục kèm hạn, và phân tích nguyên nhân, xu hướng tại một nơi kiểm soát quyền
riêng. Mẫu rút ra: giá trị nằm ở vòng khép kín từ báo cáo tới hành động khắc phục đã kiểm chứng
hiệu quả, không nằm ở biểu mẫu; và quyền xem chi tiết sự cố phải hẹp hơn quyền xem hồ sơ bệnh án
thông thường, vì hồ sơ sự cố chứa nhận định, lời khai và dữ liệu của cả nhân viên liên quan.

### 2.4 TrakCare qua InterSystems: giám sát chất lượng lâm sàng gắn với dữ liệu chăm sóc thật

InterSystems công bố TrakCare có bảng theo dõi giám sát chất lượng lâm sàng hỗ trợ kiểm toán lâm
sàng, rà soát thiếu sót hồ sơ và an toàn người bệnh, cùng khả năng báo cáo theo thời gian thực
để theo dõi chỉ số kết quả, quản trị rủi ro và sự cố và tuân thủ pháp lý. Đây là giới hạn hạng A
cho công bố của hãng, không phải khẳng định về biểu mẫu sự cố của TrakCare. Mẫu rút ra cho
OpenHIS: sổ sự cố không nên là đảo dữ liệu nhập tay tách rời; nó phải liên kết được tới lượt
khám, khoa phòng, ca trực và chỉ định liên quan bằng mã tham chiếu, đồng thời tổng hợp được theo
mẫu số hoạt động như số lượt điều trị nội trú để tỷ lệ sự cố có ý nghĩa so sánh theo thời gian.

## 3. Hệ thống Việt Nam thật: HIS mạnh về nghiệp vụ và liên thông, sổ sự cố y khoa chưa thấy công bố

Các nguồn hạng C tra cứu được mô tả VNPT HIS, Viettel HIS (Viettel Digital Hospital) và
FPT.eHospital mạnh về quản lý khám chữa bệnh nội và ngoại trú, dược, vật tư, viện phí, LIS,
PACS, EMR, liên thông bảo hiểm xã hội và Bộ Y tế, báo cáo tổng hợp cho lãnh đạo. Trong các nguồn
đó không thấy mô tả phân hệ báo cáo sự cố y khoa theo Thông tư 43/2018/TT-BYT với phân loại
NC0–NC3, phân tích nguyên nhân gốc trong 60 ngày, hành động khắc phục phòng ngừa và báo cáo
tổng hợp sáu tháng như một chức năng quản trị công bố; điều này chỉ là giới hạn của nguồn công
khai, không phải khẳng định sản phẩm thật không có. Điểm chung của thị trường trong nước: năng
lực nghiệp vụ và liên thông được công bố rõ, còn lớp quản trị học tập an toàn phía bệnh viện —
tiếp nhận tự nguyện và bắt buộc, bảo vệ người báo cáo, phân tích hệ thống, kiểm chứng hiệu quả
khắc phục, bản tin học tập khử định danh — không thấy công bố như một phân hệ quản trị trong
HIS. Đó chính là khoảng trống vòng 93 thiết kế, và nó dùng lại danh mục cơ sở, khoa phòng, tài
khoản và phân quyền mà web-base-web đã quản trị.

## 4. Pháp lý Việt Nam liên quan và quyết định tự chọn đo được

Các nghĩa vụ pháp lý chạm trực tiếp chủ đề này, với mức xác minh ghi rõ từng mục:

- **Thông tư 43/2018/TT-BYT** ngày 26/12/2018 hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở
  khám bệnh, chữa bệnh. Điều 1 hướng dẫn báo cáo, phân tích, phản hồi và xử lý sự cố y khoa,
  khuyến cáo, cảnh báo và khắc phục để phòng ngừa; thông tư không áp dụng cho phòng ngừa sự cố
  trong tiêm chủng, tác dụng không mong muốn của thuốc (ADR) và biến cố bất lợi của thử nghiệm
  lâm sàng, nên sổ sự cố phải chuyển các nhóm đó sang đúng đầu mối chuyên môn thay vì nuốt vào
  một biểu mẫu chung. Điều 2 định nghĩa sự cố y khoa, tình huống có nguy cơ gây ra sự cố (near
  miss) và nguyên nhân gốc. Điều 3 đặt nguyên tắc nhận diện, báo cáo, phân tích tìm nguyên nhân,
  khuyến cáo phòng ngừa, tránh tái diễn, nâng cao chất lượng và an toàn người bệnh, không nhằm
  mục đích khác. Điều 4 yêu cầu nhận diện và phân loại theo Phụ lục I. Điều 5 phân biệt báo cáo
  tự nguyện cho Mục 1 đến Mục 6 của Phụ lục I và báo cáo bắt buộc cho Mục 7 đến Mục 9 cùng sự cố
  nghiêm trọng; sự cố gây tổn thương nặng NC3 báo cáo bằng văn bản hỏa tốc hoặc báo cáo điện tử,
  riêng sự cố nghiêm trọng phải báo cáo trước bằng điện thoại trong thời hạn 01 giờ kể từ khi
  phát hiện. Điều 6 yêu cầu tổng hợp báo cáo sự cố y khoa gửi cơ quan quản lý định kỳ 6 tháng
  một lần, gồm số lượng báo cáo bắt buộc và tự nguyện, tần suất từng loại sự cố, kết quả phân
  tích nguyên nhân gốc, giải pháp và khuyến cáo phòng ngừa đã đề xuất và triển khai. Theo phân
  tích hạng C chưa xác minh toàn văn, bộ phận quản lý sự cố phải báo ngay người đứng đầu cơ sở
  khi nhận sự cố NC2 và NC3, và nhóm chuyên gia đề xuất giải pháp trong 60 ngày kể từ khi nhận
  báo cáo; hai mốc này phải đối chiếu văn bản gốc trước khi triển khai thật.
- **Luật Khám bệnh, chữa bệnh năm 2023**, hiệu lực từ 01/01/2024: người hành nghề được pháp luật
  bảo vệ khi đã thực hiện đúng quy định mà vẫn xảy ra sự cố y khoa; Điều 100 và Điều 101 quy định
  xác định sai sót chuyên môn kỹ thuật và Hội đồng chuyên môn khi có tranh chấp về tai biến y
  khoa, Điều 102 quy định bồi thường. Hệ quả thiết kế: sổ học tập an toàn không được tự kết luận
  sai sót chuyên môn hay trách nhiệm bồi thường; nó ghi sự kiện, phân tích hệ thống và hành động
  phòng ngừa, còn kết luận chuyên môn thuộc Hội đồng chuyên môn và quy trình pháp lý riêng.
- **Thông tư 19/2013/TT-BYT** về quản lý chất lượng dịch vụ y tế tại bệnh viện đặt trách nhiệm tổ
  chức quản lý chất lượng và sự tham gia của nhân viên y tế vào cải tiến chất lượng. Sổ sự cố là
  một đầu vào của hệ thống quản lý chất lượng đó, không phải hệ thống kỷ luật song song.
- **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15**, hiệu lực từ 01/01/2026: theo phân tích thứ cấp
  hạng C chưa xác minh văn bản gốc, tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm. Hệ quả trực
  tiếp: bản tin học tập và báo cáo tổng hợp phải khử định danh người bệnh và nhân viên; xem chi
  tiết sự cố là quyền riêng, có vết kiểm toán.

Pháp luật Việt Nam quy định rõ khung báo cáo, phân loại và tổng hợp sáu tháng, nhưng không quy
định một thời hạn xác nhận đã nhận báo cáo tự nguyện, một tỷ lệ near miss mục tiêu hay một hạn
kiểm chứng hiệu quả hành động khắc phục cụ thể trong các nguồn tra cứu được ở vòng này. Mọi con
số ngoài các mốc pháp lý đã nêu dưới đây là quyết định tự chọn của senior để đo được khi triển
khai, không phải quy định pháp luật, và bệnh viện thật phải phê duyệt lại theo quy chế quản lý
chất lượng của mình trước khi cam kết.

Quyết định tự chọn đo được:

1. **Biểu mẫu báo cáo ngắn, phân loại bổ sung sau.** Người báo cáo chỉ điền tối thiểu địa điểm,
   thời điểm, mô tả sự việc, người bệnh liên quan nếu có và hậu quả tức thời; mục tiêu hoàn thành
   biểu mẫu tự nguyện trong tối đa 5 phút. Bộ phận quản lý chất lượng bổ sung phân loại NC0–NC3,
   nhóm sự cố và nhóm nguyên nhân; báo cáo thiếu phân loại quá 3 ngày làm việc phải hiện cảnh
   báo đầy đủ câu trên màn hình tổng quan.
2. **Tách ba đường báo cáo và không trộn lẫn.** Báo cáo tự nguyện NC0–NC2, báo cáo bắt buộc NC3
   và sự cố nghiêm trọng, và chuyển đầu mối cho ADR, tiêm chủng, thử nghiệm lâm sàng theo phạm
   vi loại trừ của Điều 1 Thông tư 43/2018/TT-BYT. Sự cố nghiêm trọng vẫn báo cáo trước bằng
   điện thoại trong 01 giờ; hệ thống chỉ ghi lại thời điểm cuộc gọi, không thay thế cuộc gọi.
3. **Phản hồi người báo cáo là nghĩa vụ vận hành.** Xác nhận đã nhận trong tối đa 1 ngày làm việc
   cho 100% báo cáo có danh tính người báo cáo; khi đóng sự cố, phản hồi kết quả học tập và hành
   động phòng ngừa cho người báo cáo, trừ báo cáo ẩn danh. Không phản hồi thì không đóng được
   sự cố trong hệ thống.
4. **Phân tích tương xứng, ghi rõ phương pháp.** NC0 và NC1 lặp lại theo chủ đề được rà soát đa
   chuyên khoa theo lô; NC2 và NC3 có phân tích nguyên nhân gốc theo hướng hệ thống, hoàn thành
   đề xuất giải pháp trong 60 ngày theo mốc pháp lý đã nêu ở mức chưa xác minh toàn văn. Mỗi hồ
   sơ ghi phương pháp đáp ứng đã chọn và lý do, đúng tinh thần PSIRF.
5. **Hành động khắc phục phòng ngừa chỉ đóng khi kiểm chứng hiệu quả.** Mỗi hành động có chủ,
   hạn, bằng chứng hoàn thành và cách kiểm chứng hiệu quả sau tối đa 90 ngày; hành động quá hạn
   leo thang lên hộp thư công việc quản trị vòng 77. Mục tiêu tối thiểu 90% hành động hoàn thành
   đúng hạn và 100% hành động NC3 được kiểm chứng hiệu quả trước khi đóng.
6. **Không xếp hạng khoa phòng theo số báo cáo thô.** Báo cáo nhiều có thể nghĩa là văn hóa báo
   cáo tốt. Chỉ số theo dõi là tỷ lệ sự cố trên 1.000 lượt điều trị nội trú, tỷ lệ near miss
   trong tổng số báo cáo, thời gian phân loại và tỷ lệ hành động khắc phục đúng hạn; không công
   bố bảng xếp hạng khoa theo số sự cố và không gắn chỉ tiêu giảm số báo cáo cho khoa phòng.
7. **Khử định danh khi học tập, hẹp quyền khi xem chi tiết.** Bản tin học tập và báo cáo tổng hợp
   sáu tháng không chứa tên người bệnh, mã hồ sơ hay tên nhân viên; xem chi tiết sự cố, xuất dữ
   liệu và sửa phân loại là ba quyền riêng biệt, mỗi lần dùng ghi vết kiểm toán.

## 5. Hiện trạng thật của web-base-web đối với chủ đề này

Đọc mã nguồn tại nền `38f3c0799`: cổng có các trang cơ sở, ứng dụng, từ điển, cấu hình toàn cục,
danh mục thuốc, danh mục thu phí và quản trị người dùng, nhưng chưa có màn hình tiếp nhận báo cáo
sự cố y khoa, chưa có danh mục phân loại NC0–NC3 kèm nhóm sự cố và nhóm nguyên nhân, chưa có hồ
sơ phân tích nguyên nhân gốc, chưa có hành động khắc phục phòng ngừa kèm kiểm chứng hiệu quả,
chưa có phản hồi cho người báo cáo và chưa có báo cáo tổng hợp sáu tháng theo Thông tư
43/2018/TT-BYT. Tìm trong `src` không thấy trang sự cố y khoa, near miss hay nguyên nhân gốc;
các nhắc tới an toàn người bệnh hiện có nằm trong tài liệu nghiên cứu các vòng trước, không phải
chức năng đang chạy. Vì vậy vòng 93 thiết kế lớp quản trị còn thiếu, không giả định đã có, và
không khẳng định gì về quy trình giấy hay hệ thống riêng mà bệnh viện đích đang dùng.

## 6. Thiết kế đề xuất theo mẫu 3: bốn màn hình, bảng và chữ trước

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, một màu xanh duy nhất, bảng và chữ
trước, trạng thái ghi bằng chữ đầy đủ chứ không dựa riêng vào màu, tiếng Việt có dấu đầy đủ.
Bốn màn hình đề xuất, đều là bảng toàn màn hình có bộ lọc theo cơ sở, khoa phòng, cấp nguy cơ và
trạng thái:

1. **Tổng quan an toàn người bệnh.** Một dòng cho mỗi nhóm chỉ số: báo cáo tự nguyện và bắt buộc
   trong kỳ, tỷ lệ near miss, sự cố NC2 và NC3 đang mở, hồ sơ chưa phân loại quá 3 ngày làm
   việc, phân tích sắp tới hạn 60 ngày, hành động khắc phục quá hạn và tỷ lệ sự cố trên 1.000
   lượt điều trị nội trú. Dòng cảnh báo đầy đủ câu, ví dụ: "Sự cố NC3 tại khoa Hồi sức — đã báo
   cáo điện tử, chưa ghi thời điểm báo cáo điện thoại trong 01 giờ".
2. **Tiếp nhận và phân loại sự cố.** Mỗi dòng một báo cáo: mã sự cố, thời điểm xảy ra, thời điểm
   báo cáo, khoa phòng, mô tả ngắn đã che định danh người bệnh, hình thức tự nguyện hay bắt
   buộc, cấp nguy cơ NC0–NC3 ghi bằng chữ đầy đủ, nhóm sự cố, người phụ trách phân loại và hạn
   phân loại. Báo cáo ADR, tiêm chủng và thử nghiệm lâm sàng hiện trạng thái "Đã chuyển đầu mối
   chuyên môn" thay vì nằm chờ trong sổ này.
3. **Phân tích và hành động khắc phục phòng ngừa.** Hồ sơ mỗi sự cố NC2 và NC3: diễn biến, yếu
   tố hệ thống liên quan, nguyên nhân gốc, phương pháp đáp ứng đã chọn, từng hành động khắc phục
   kèm chủ, hạn, bằng chứng và kết quả kiểm chứng hiệu quả sau tối đa 90 ngày. Sự cố chỉ đóng
   khi mọi hành động NC3 đã kiểm chứng và người báo cáo đã được phản hồi.
4. **Học tập và báo cáo tổng hợp sáu tháng.** Bản tin học tập đã khử định danh theo chủ đề lặp
   lại, khuyến cáo phòng ngừa đã ban hành và trạng thái triển khai; bên dưới là bảng tổng hợp sáu
   tháng đúng nội dung Điều 6 Thông tư 43/2018/TT-BYT: số báo cáo bắt buộc và tự nguyện, tần
   suất từng loại sự cố, kết quả phân tích nguyên nhân gốc, giải pháp và khuyến cáo đã triển
   khai, sẵn sàng xuất để gửi cơ quan quản lý.

## 7. Mẫu thiết kế không hợp bị loại bỏ

- **Bảng xếp hạng khoa phòng theo số sự cố** bị loại bỏ: xếp hạng theo số báo cáo thô trừng phạt
  đúng khoa báo cáo trung thực nhất và dạy nhân viên giấu sự cố; chỉ số phải là tỷ lệ theo mẫu
  số hoạt động và chất lượng đáp ứng, đúng bài học văn hóa báo cáo của NHS.
- **Biểu mẫu báo cáo dài bắt điền đủ phân loại** bị loại bỏ: người trực tiếp chứng kiến sự việc
  không phải chuyên gia phân loại; biểu mẫu dài làm giảm báo cáo tự nguyện và near miss, là dữ
  liệu học tập quý nhất.
- **Dùng sổ sự cố để kết luận sai sót chuyên môn và kỷ luật** bị loại bỏ: Điều 3 Thông tư
  43/2018/TT-BYT đặt mục đích phòng ngừa và không nhằm mục đích khác, còn kết luận sai sót thuộc
  Hội đồng chuyên môn theo Luật Khám bệnh, chữa bệnh năm 2023; trộn hai việc sẽ giết văn hóa báo
  cáo.
- **Đóng hành động khắc phục khi mới ban hành văn bản** bị loại bỏ: ban hành quy chế không chứng
  minh nguy cơ đã giảm; hành động chỉ đóng sau kiểm chứng hiệu quả, ví dụ quan sát tuân thủ hoặc
  không tái diễn cùng nguyên nhân trong thời gian theo dõi.
- **Hiện tên người bệnh và nhân viên trong bản tin học tập** bị loại bỏ: học tập cần bài học hệ
  thống, không cần danh tính; khử định danh là điều kiện tiên quyết của bản tin và báo cáo tổng
  hợp.
- **Bảng điều khiển an toàn nhiều màu biểu đồ trang trí** bị loại bỏ: trái mẫu 3 trắng trong,
  một xanh, bảng và chữ trước; hồ sơ NC3 chưa ghi báo cáo điện thoại và hành động quá hạn quan
  trọng hơn biểu đồ xu hướng.

## 8. Đề xuất P0–P2 đo được

### P0 — tiếp nhận, phân loại NC0–NC3 và phản hồi người báo cáo

- Biểu mẫu báo cáo tự nguyện tối đa 5 phút với trường tối thiểu; 100% báo cáo NC3 trong dữ liệu
  kiểm thử được đánh dấu báo cáo bắt buộc và có trường ghi thời điểm báo cáo điện thoại trong
  01 giờ đối với sự cố nghiêm trọng.
- Phân loại NC0–NC3, nhóm sự cố và nhóm nguyên nhân do bộ phận quản lý chất lượng bổ sung; hồ sơ
  chưa phân loại quá 3 ngày làm việc phải hiện cảnh báo, số hồ sơ quá hạn không cảnh báo phải
  bằng 0 trong dữ liệu kiểm thử.
- Xác nhận đã nhận trong tối đa 1 ngày làm việc cho 100% báo cáo có danh tính; sự cố không đóng
  được nếu chưa phản hồi người báo cáo, kiểm thử bằng dữ liệu giả lập thiếu phản hồi.
- Báo cáo ADR, tiêm chủng và thử nghiệm lâm sàng được chuyển đầu mối chuyên môn và không tính vào
  tổng hợp sự cố y khoa, đúng phạm vi loại trừ của Điều 1 Thông tư 43/2018/TT-BYT.

### P1 — phân tích hệ thống, CAPA kiểm chứng hiệu quả và tổng hợp sáu tháng

- Hồ sơ NC2 và NC3 có phân tích nguyên nhân gốc theo hướng hệ thống và đề xuất giải pháp trong
  60 ngày; hệ thống cảnh báo trước hạn 7 ngày, mục tiêu tối thiểu 95% hồ sơ đúng hạn mỗi kỳ.
- Mỗi hành động khắc phục phòng ngừa có chủ, hạn, bằng chứng và kiểm chứng hiệu quả sau tối đa
  90 ngày; tối thiểu 90% hành động đúng hạn, 100% hành động NC3 kiểm chứng hiệu quả trước đóng,
  quá hạn leo thang lên hộp thư công việc quản trị vòng 77.
- Báo cáo tổng hợp sáu tháng xuất đúng bốn nội dung Điều 6 Thông tư 43/2018/TT-BYT và đã khử
  định danh; kiểm thử bằng dữ liệu giả lập một kỳ và đối chiếu tổng số tự nguyện, bắt buộc khớp
  sổ chi tiết, chênh lệch phải bằng 0.
- Ba quyền riêng xem chi tiết sự cố, sửa phân loại, xuất dữ liệu; tài khoản chỉ có quyền xem tổng
  quan bị chặn xem chi tiết trong 100% trường hợp kiểm thử, mọi lần xem chi tiết ghi vết kiểm
  toán.

### P2 — học tập theo chủ đề và liên kết dữ liệu chăm sóc

- Rà soát đa chuyên khoa theo chủ đề cho NC0 và NC1 lặp lại, ví dụ té ngã và sót kết quả cận lâm
  sàng; mục tiêu mỗi quý tối thiểu một bản tin học tập khử định danh cho chủ đề lặp lại nhiều
  nhất kèm khuyến cáo và chủ triển khai.
- Liên kết sự cố tới lượt khám, khoa phòng và ca trực bằng mã tham chiếu để tính tỷ lệ trên 1.000
  lượt điều trị nội trú; mục tiêu tối thiểu 90% sự cố NC2 và NC3 có liên kết lượt khám sau khi
  nối dữ liệu, nhập tay chỉ còn cho sự cố ngoài hồ sơ.
- Theo dõi tỷ lệ near miss và thời gian phân loại theo quý để đánh giá văn hóa báo cáo; không đặt
  chỉ tiêu giảm số báo cáo, chỉ đặt mục tiêu tăng tỷ lệ near miss trong tổng số báo cáo.
- Rà soát danh mục nhóm sự cố, nhóm nguyên nhân, thời hạn phản hồi và kiểm chứng hiệu quả mỗi
  12 tháng, ghi quyết định giữ hay điều chỉnh kèm căn cứ dữ liệu thật của bệnh viện.

## 9. Phê duyệt cấu trúc của senior, residual và nguồn

**Phê duyệt cấu trúc của senior:** Senior tự phê duyệt cấu trúc bốn màn hình, phân loại NC0–NC3,
phân tích tương xứng theo hướng hệ thống, hành động khắc phục phòng ngừa kiểm chứng hiệu quả,
phản hồi người báo cáo và khử định danh khi học tập ghi trong tài liệu này làm hướng thiết kế cho
vòng triển khai sau, với điều kiện các thời hạn ngoài mốc pháp lý đã nêu là quyết định tự chọn
phải được bệnh viện thật phê duyệt lại theo quy chế quản lý chất lượng trước khi cam kết vận
hành. Senior không phê duyệt bất kỳ khẳng định nào rằng OpenHIS hiện đã có sổ sự cố y khoa đang
chạy, vì vòng này không kiểm tra hạ tầng thật và không tạo báo cáo sự cố thật.

Residual trung thực còn lại: chưa có màn hình, API hay bảng dữ liệu nào cho sổ sự cố y khoa trong
cổng; chưa biết bệnh viện đích đang tiếp nhận báo cáo bằng giấy, biểu mẫu điện tử hay hệ thống
riêng nào, bộ phận quản lý chất lượng có bao nhiêu nhân lực chuyên trách, và mẫu số lượt điều
trị nội trú lấy từ phân hệ nào; bằng chứng Epic, Oracle Health và MEDITECH ở đây là hạng B và C
qua đối tác và nền tảng quản trị an toàn chuyên dụng, chưa xác minh tài liệu gốc của hãng; bằng
chứng TrakCare là công bố giám sát chất lượng lâm sàng của InterSystems, không phải tài liệu
phân hệ sự cố; các mốc báo ngay người đứng đầu cơ sở với NC2, NC3 và đề xuất giải pháp trong
60 ngày trích ở đây ở mức phân tích hạng C chưa xác minh toàn văn Thông tư 43/2018/TT-BYT, phải
đối chiếu văn bản gốc trước khi triển khai thật; các điều khoản Luật Bảo vệ dữ liệu cá nhân
91/2025/QH15 trích ở đây cũng chưa xác minh văn bản gốc.

Nguồn chính đã tra cứu trong vòng này, theo hạng: NHS England về LFPSE và PSIRF tại
england.nhs.uk; InterSystems về TrakCare và giám sát chất lượng lâm sàng tại intersystems.com;
Thông tư 43/2018/TT-BYT, Luật Khám bệnh, chữa bệnh năm 2023 và Thông tư 19/2013/TT-BYT; ứng dụng
quản lý sự cố của Performance Health Partners trên marketplace.oracle.com chạy trong Oracle
Health PowerChart; phân tích RLDatix, Datix và kết nối Epic, Oracle Health, MEDITECH ở hạng B và
C; bài tổng hợp so sánh VNPT HIS, Viettel HIS và FPT.eHospital, phân tích quy trình báo cáo sự cố
y khoa và Luật 91/2025/QH15 ở hạng C qua trang tổng hợp thứ cấp.
