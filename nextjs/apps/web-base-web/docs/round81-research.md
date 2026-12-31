# Nghiên cứu vòng 81 — web-base-web: sổ đăng ký hoạt động xử lý dữ liệu và hồ sơ đánh giá tác động bảo vệ dữ liệu cá nhân trong HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 81 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không tự nộp hồ sơ tới cơ quan nhà nước, không tự kết luận bệnh viện
> được miễn trừ và không thay quyết định pháp lý của lãnh đạo bệnh viện về một hoạt động xử lý thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền |
| Nền mã nguồn | `dff318a81` |
| Nhánh nghiên cứu | `dot-r81-baseweb-research` (worktree `~/workspace/wt-r81-research`) |
| Chủ đề vòng này | Sổ đăng ký hoạt động xử lý dữ liệu cá nhân (RoPA) và hồ sơ đánh giá tác động xử lý dữ liệu cá nhân (DPIA) cho HIS: kiểm kê từng mục đích xử lý, căn cứ pháp lý, nhóm chủ thể và loại dữ liệu, dòng dữ liệu, bên tham gia, thời hạn lưu, biện pháp bảo vệ, rủi ro còn lại, lịch nghĩa vụ 60 ngày, cập nhật 06 tháng và 10 ngày, bằng chứng đã nộp và phiên bản hồ sơ |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–80. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm Ctrl+K,
quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel, chứng nhận quyền kèm
tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn (ConceptMap), phê duyệt hai người (maker-checker),
trùng bản ghi, hiệu năng và tìm không dấu, khóa API, phân cấp danh mục đa cơ sở,
mật khẩu và xác thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lưu trữ và hủy hồ sơ kèm niêm phong pháp lý,
truy cập khẩn cấp phá kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời
gian hiệu lực, đào tạo và chứng chỉ hành nghề, hộp thư công việc quản trị kèm SLA, kiểm soát truy
cập theo ca trực và bàn giao ca điện tử, ứng phó sự cố an ninh mạng và khôi phục vận hành HIS,
quản lý nhà cung cấp và bên thứ ba chạm dữ liệu HIS. Các vòng đó trả lời ai được vào hệ thống,
dữ liệu nền đúng ra sao, giữ hồ sơ bao lâu và tổ chức ngoài nào đang chạm dữ liệu. Vòng 81 trả lời
câu hỏi đứng trước tất cả các câu đó: bệnh viện đang xử lý dữ liệu cá nhân cho những mục đích nào,
mỗi mục đích dựa trên căn cứ pháp lý nào, rủi ro đối với người bệnh và nhân viên đã được đánh giá
ra sao, biện pháp giảm thiểu nào đã chọn, và hồ sơ chứng minh việc đánh giá đó đang ở phiên bản nào,
đã nộp chưa, khi nào phải cập nhật.

Cần phân biệt rõ với các vòng gần nhất. Quản lý nhà cung cấp vòng 80 đăng ký chủ thể ngoài và hợp
đồng của họ; vòng này đăng ký hoạt động xử lý, một hoạt động có thể dùng nhiều nhà cung cấp và một
nhà cung cấp có thể phục vụ nhiều hoạt động, hai sổ liên kết bằng khóa tham chiếu chứ không gộp
làm một. Nhật ký kiểm toán ghi sự kiện đã xảy ra trên từng bản ghi; sổ đăng ký hoạt động xử lý ghi
ý định và thiết kế xử lý trước khi dữ liệu chảy, là bản đồ để biết nhật ký nào cần tồn tại. Lưu trữ
và hủy hồ sơ vòng 72 quyết định giữ từng loại hồ sơ bao lâu; vòng này chỉ tham chiếu thời hạn đó
như một trường của hoạt động xử lý, không quyết định lại. Ứng phó sự cố vòng 79 xử lý khi vi phạm
đã xảy ra; hồ sơ đánh giá tác động là bằng chứng bệnh viện đã nhận diện rủi ro từ trước, và sau sự
cố phải được rà soát lại. Quản lý thay đổi vòng 74 duyệt một thay đổi kỹ thuật cụ thể; vòng này đặt
cổng sàng lọc để thay đổi nào tạo mục đích xử lý mới, thêm loại dữ liệu nhạy cảm, thêm bên nhận dữ
liệu hoặc đưa dữ liệu ra nước ngoài thì phải mở đánh giá tác động trước khi vận hành chính thức.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật và tài liệu chính thức của cơ quan nhà nước, nhà cung cấp:
  Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, Nghị định số 356/2025/NĐ-CP, NHS England,
  InterSystems, Oracle, VNPT, Viettel Solutions, FPT IS. Dùng để khẳng định nghĩa vụ pháp lý
  và phạm vi sản phẩm công bố.
- **Hạng B** — mẫu và sổ công khai của tổ chức y tế thật, hướng dẫn thực hành quản trị thông tin:
  mẫu đánh giá tác động của các tổ chức NHS, sổ đánh giá tác động công khai của NHS trust,
  bộ công cụ tự đánh giá an toàn dữ liệu DSPT. Dùng cho cách vận hành thật: sàng lọc, mô tả
  dòng dữ liệu, chấm rủi ro, ký duyệt, rà soát định kỳ.
- **Hạng C** — phân tích pháp lý thứ cấp về thời hạn, mẫu biểu, mức xử phạt và chuyển tiếp.
  Chỉ dùng làm gợi ý kiểm chứng với văn bản gốc trước khi áp dụng cho bệnh viện thật, không
  thay văn bản gốc.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công khai
sổ đăng ký hoạt động xử lý, mẫu hồ sơ đánh giá tác động hay điểm rủi ro của từng bệnh viện khách
hàng; các hồ sơ đó thuộc quản trị thông tin và pháp chế của bệnh viện, nhà cung cấp chỉ công bố
biện pháp bảo vệ của nền tảng. Tài liệu này không bịa tên màn hình, tên trường hay ngưỡng số của
các hãng; ngưỡng nào do senior tự quyết cho OpenHIS thì ghi rõ là quyết định tự chọn. Tương tự,
VNPT, Viettel và FPT công bố năng lực bảo mật của HIS và bệnh án điện tử nhưng không công bố một
mô-đun sổ đăng ký hoạt động xử lý hay hồ sơ đánh giá tác động theo mẫu của Bộ Công an; không suy
diễn rằng sản phẩm của họ đã có sẵn chức năng này.

Hiện trạng thật của web-base-web tại nền `dff318a81`, kiểm bằng tìm kiếm trong `src`: chưa có sổ
đăng ký hoạt động xử lý dữ liệu, chưa có hồ sơ đánh giá tác động, chưa có sàng lọc mục đích xử lý
mới, chưa có lịch nghĩa vụ 60 ngày, 06 tháng và 10 ngày, chưa có sổ rủi ro còn lại gắn với từng
hoạt động xử lý. Cổng hiện quản trị cơ sở, khoa phòng, tài khoản, vai trò và phân quyền, tức là
đang quản trị một phần biện pháp bảo vệ mà chưa có bản đồ mục đích xử lý để chứng minh biện pháp
đó bảo vệ cái gì. Đây là khoảng trống quản trị, không phải lỗi vận hành của màn hình hiện có.

## 2. Đối chiếu sản phẩm tương tự thật

### 2.1 NHS và mô hình quản trị thông tin của Anh: nơi sổ đăng ký và đánh giá tác động hiện rõ nhất

NHS là đối chiếu công khai tốt nhất vì nghĩa vụ được luật hóa và mẫu biểu được công bố. Tổ chức
NHS phải chứng minh tuân thủ bảo vệ dữ liệu, không chỉ tuyên bố: đánh giá tác động mô tả bản
chất, phạm vi, bối cảnh và mục đích xử lý; đánh giá tính cần thiết, tính tương xứng và biện pháp
tuân thủ; nhận diện và đánh giá rủi ro đối với cá nhân; xác định biện pháp bổ sung để giảm thiểu
rủi ro. Hồ sơ đã hoàn thành trở thành một phần của sổ đăng ký hoạt động xử lý của tổ chức. Mẫu
của NHS bắt đầu bằng câu hỏi sàng lọc trước khi mở hồ sơ đầy đủ, yêu cầu liệt kê tổ chức có quyền
truy cập, bên xử lý, nhóm chủ thể dữ liệu, căn cứ pháp lý, dòng dữ liệu, thời hạn lưu và biện
pháp kỹ thuật, tổ chức. Một số NHS trust công bố sổ đánh giá tác động gồm mã tham chiếu và tên dự
án như một phần của minh bạch quản trị, trong khi nội dung chi tiết chỉ cung cấp qua quy trình
tiếp cận thông tin. Bài học cho OpenHIS: sổ đăng ký là đối tượng quản trị hạng nhất có mã, chủ sở
hữu, trạng thái và ngày rà soát, không phải thư mục tài liệu rời; sàng lọc là cổng vào rẻ tiền để
không mở hồ sơ đầy đủ cho thay đổi không chạm dữ liệu cá nhân; và công khai nội bộ danh mục hồ sơ
khác với công khai nội dung rủi ro chi tiết.

Bộ công cụ DSPT của NHS England là tự đánh giá trực tuyến bắt buộc đối với tổ chức có quyền truy
cập dữ liệu và hệ thống người bệnh NHS, đo hiệu quả theo mười tiêu chuẩn an toàn dữ liệu của
National Data Guardian và công bố kết quả. Bài học không phải sao chép DSPT vào Việt Nam, mà là
cơ chế: tự đánh giá có cấu trúc, có bằng chứng, lặp lại hằng năm, trạng thái nhìn thấy được bởi
bên mua và cơ quan quản lý. Với OpenHIS, sổ đăng ký và hồ sơ đánh giá tác động cần trạng thái tự
kiểm tra tương tự: đủ trường bắt buộc chưa, bằng chứng còn hạn chưa, rà soát quá hạn chưa, thay
vì chỉ lưu tệp đính kèm.

Theo khung GDPR của Anh và châu Âu, sổ đăng ký hoạt động xử lý và đánh giá tác động là hai nghĩa
vụ riêng nhưng liên kết: sổ đăng ký là kiểm kê thường trực, đánh giá tác động là phân tích rủi ro
trước khi xử lý có khả năng gây rủi ro cao, đặc biệt xử lý dữ liệu sức khỏe quy mô lớn. Đánh giá
phải làm đủ sớm để còn thay đổi được thiết kế, có ý kiến của nhân sự bảo vệ dữ liệu, và phải rà
soát lại khi rủi ro thay đổi. Điểm này khớp trực tiếp với HIS: gần như mọi hoạt động cốt lõi đều
chạm dữ liệu sức khỏe, nên câu hỏi thực tế không phải có cần đánh giá hay không, mà là gộp hoạt
động theo mục đích nào cho vừa đủ chi tiết để quản trị, không vụn tới mức không ai duy trì nổi.

### 2.2 Epic, Oracle Health, MEDITECH, TrakCare: nền tảng cung cấp biện pháp, bệnh viện sở hữu hồ sơ

Epic, Oracle Health và MEDITECH vận hành chủ yếu dưới khung HIPAA của Hoa Kỳ, nơi nghĩa vụ tương
đương là phân tích rủi ro an toàn thông tin và quản trị quyền riêng tư của tổ chức y tế, không
phải mẫu hồ sơ đánh giá tác động nộp cơ quan nhà nước như Việt Nam hay châu Âu. Tài liệu công khai
về các nền tảng này cho thấy cùng một phân công trách nhiệm: nhà cung cấp cung cấp kiểm soát truy
cập theo vai trò, nhật ký kiểm toán, xác thực, mã hóa khi truyền và khi lưu, giám sát truy cập
bất thường; tổ chức y tế chịu trách nhiệm chính sách, đào tạo, phân tích rủi ro doanh nghiệp, kế
hoạch khắc phục có thời hạn và thỏa thuận với bên xử lý dữ liệu. Oracle công bố tích hợp quản trị
truy cập cho Oracle Health EHR với khả năng nhìn thấy ai có quyền vào đâu, cấp và thu hồi tự động,
kiểm toán tuân thủ và chứng nhận quyền định kỳ, phân tích rủi ro. InterSystems công bố tuyên bố
bảo vệ dữ liệu cho TrakCare và các nền tảng liên quan: khách hàng là bên kiểm soát, InterSystems
là bên xử lý theo Điều 28 GDPR khi xử lý thay khách hàng, cam kết nguyên tắc hợp pháp, công bằng,
tối thiểu hóa, toàn vẹn và bảo mật; dịch vụ quản trị TrakCare công bố mã hóa khi lưu và khi truyền,
đặc quyền tối thiểu, xác thực đa yếu tố, tách môi trường sản xuất và kiểm thử, quét lỗ hổng, kiểm
thử xâm nhập, quản lý vá lỗi và chứng nhận ISO 27001, ISO 27017, ISO 27018 tại một số khu vực
triển khai. Bài học rút ra không phải thêm một màn hình sao chép hãng, mà là ranh giới sản phẩm:
OpenHIS phải cung cấp trường, trạng thái, bằng chứng và nhắc hạn để bệnh viện lập hồ sơ của chính
mình; phần mềm không tự tuyên bố bệnh viện đã tuân thủ, và biện pháp kỹ thuật của nền tảng chỉ là
một mục bằng chứng trong hồ sơ, không thay phần mô tả mục đích, căn cứ pháp lý và rủi ro đối với
chủ thể dữ liệu.

### 2.3 VNPT, Viettel, FPT tại Việt Nam: mạnh về bảo mật nền tảng, chưa công bố sổ mục đích xử lý

VNPT EMR được công bố đáp ứng Luật Khám bệnh, chữa bệnh, Thông tư 46/2018/TT-BYT về hồ sơ bệnh án
điện tử và Thông tư 54/2017/TT-BYT về tiêu chí ứng dụng công nghệ thông tin, đồng bộ HIS, LIS,
RIS/PACS, ghi nhật ký toàn bộ thao tác, kiểm soát quyền truy cập, chống tấn công và sao lưu phục
hồi; tài liệu của VNPT cũng nêu Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Thông tư
13/2025/TT-BYT về hồ sơ bệnh án điện tử. Viettel công bố EMR và Viettel HIS liên thông HIS, LIS,
PACS, đáp ứng chuẩn HL7, DICOM, ISO 27001 về an toàn thông tin, lưu trữ bệnh án an toàn và bảo mật.
FPT IS công bố FPT.eHospital gồm HIS, LIS, RIS-PACS, EMR, đạt mức cao theo tiêu chí Bộ Y tế, hệ
thống chất lượng ISO 9001 và ISO/IEC 27001, nhấn mạnh an toàn dữ liệu y tế và quyền riêng tư của
người bệnh. Cả ba đều nói ngôn ngữ biện pháp bảo vệ của nền tảng; không nguồn công khai nào trong
phạm vi nghiên cứu này mô tả sổ đăng ký hoạt động xử lý theo mục đích, hồ sơ đánh giá tác động
theo Mẫu số 10, lịch cập nhật 06 tháng và 10 ngày, hay trạng thái nộp cơ quan chuyên trách. Đây
chính là khoảng trống thương mại hóa của OpenHIS: bệnh viện Việt Nam từ năm 2026 phải tự lập và
duy trì hồ sơ đó bất kể mua HIS của hãng nào, nên cổng quản trị nào giúp họ kiểm kê mục đích, tính
hạn và giữ bằng chứng sẽ giảm việc thủ công thật, thay vì thêm một biểu đồ trang trí.

### 2.4 Pattern bị loại bỏ

Các pattern sau bị loại bỏ, ghi rõ để vòng phát triển không làm lại:

- **Hồ sơ đánh giá tác động dạng một tệp văn bản duy nhất không có trường cấu trúc** bị loại bỏ:
  không tính được hạn, không lọc được hoạt động quá hạn rà soát, không biết mục đích nào chưa có
  căn cứ pháp lý.
- **Một hồ sơ khổng lồ cho toàn bộ bệnh viện** bị loại bỏ: mọi thay đổi nhỏ đều sửa cùng một tài
  liệu, không ai chịu trách nhiệm từng mục đích, rủi ro của đặt lịch khám trộn với rủi ro của
  nghiên cứu khoa học và camera an ninh.
- **Chia vụn theo từng màn hình hoặc từng bảng dữ liệu** bị loại bỏ: sổ đăng ký phình tới hàng
  trăm dòng trùng lặp, không duy trì nổi, trái nguyên tắc gộp theo mục đích xử lý.
- **Điểm rủi ro tự động kết luận đạt hoặc không đạt** bị loại bỏ: phần mềm chấm điểm hỗ trợ quyết
  định, nhưng chấp nhận rủi ro còn lại là quyết định của lãnh đạo bệnh viện, phải có người ký,
  ngày ký và lý do.
- **Bản đồ nhiệt rủi ro chỉ dựa vào màu** bị loại bỏ: vi phạm nguyên tắc không dựa riêng vào màu,
  người khiếm thị màu không đọc được mức rủi ro, in đen trắng mất thông tin.
- **Tự động nộp hồ sơ hoặc tự gửi thông báo tới cơ quan nhà nước từ cổng quản trị** bị loại bỏ:
  cổng chỉ chuẩn bị bản thảo, danh mục kiểm tra và ghi bằng chứng đã nộp; việc nộp là hành vi pháp
  lý của người có thẩm quyền của bệnh viện.
- **Sao chép nguyên mẫu GDPR hoặc DSPT vào Việt Nam** bị loại bỏ: dùng cấu trúc quản trị của họ
  nhưng trường, mẫu biểu, thời hạn và cơ quan tiếp nhận phải theo pháp luật Việt Nam hiện hành.

## 3. Pháp lý Việt Nam và quyết định tự chọn

### 3.1 Khung pháp luật áp dụng

Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 có hiệu lực từ ngày 01/01/2026, Nghị định số
356/2025/NĐ-CP quy định chi tiết một số điều và biện pháp thi hành Luật, cùng hiệu lực; Nghị định
13/2023/NĐ-CP hết hiệu lực từ ngày 01/01/2026 và hồ sơ đã được cơ quan chuyên trách tiếp nhận trước
thời điểm đó được tiếp tục sử dụng theo quy định chuyển tiếp, nhưng cập nhật sau đó phải theo pháp
luật mới. Đây là thay đổi nền quan trọng cho mọi tài liệu cũ còn viện dẫn Nghị định 13/2023/NĐ-CP
như căn cứ hiện hành: cổng quản trị phải ghi phiên bản căn cứ pháp lý của từng hồ sơ, không sửa
ngược lịch sử.

Theo Điều 21 Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, bên kiểm soát dữ liệu cá nhân và bên
kiểm soát và xử lý dữ liệu cá nhân thuộc diện bắt buộc phải lập, lưu trữ và gửi hồ sơ đánh giá tác
động xử lý dữ liệu cá nhân; thời hạn gửi là 60 ngày kể từ ngày đầu tiên xử lý dữ liệu cá nhân,
gửi 01 bản chính tới cơ quan chuyên trách bảo vệ dữ liệu cá nhân thuộc Bộ Công an. Thành phần hồ
sơ theo Điều 19 Nghị định số 356/2025/NĐ-CP gồm thông báo gửi hồ sơ theo Mẫu số 02a đối với tổ
chức, báo cáo đánh giá tác động theo Mẫu số 10, hợp đồng hoặc thỏa thuận xử lý dữ liệu giữa các
bên liên quan, cùng chính sách, quy trình, biểu mẫu bảo vệ dữ liệu cá nhân. Cập nhật hồ sơ theo
Điều 22 Luật và Điều 20 Nghị định số 356/2025/NĐ-CP theo hai nhịp: định kỳ 06 tháng khi phát sinh
mục đích xử lý mới hoặc phát sinh, thay đổi các bên tham gia xử lý; và trong 10 ngày đối với các
thay đổi thuộc diện luật định như tổ chức lại, chấm dứt hoạt động, thay đổi thông tin tổ chức cung
cấp dịch vụ bảo vệ dữ liệu cá nhân, phát sinh hoặc thay đổi ngành nghề, dịch vụ liên quan đến hoạt
động xử lý đã đăng ký, dùng thông báo cập nhật theo Mẫu số 03a. Phân tích thứ cấp hạng C cho biết
từ ngày 15/11/2026 thủ tục tiếp nhận, thẩm định được điều chỉnh bởi Nghị định số 392/2026/NĐ-CP
với thời hạn trả kết quả 11 ngày làm việc và khả năng chuyển hồ sơ cho Công an cấp tỉnh, và từ
ngày 19/8/2026 Nghị định số 330/2026/NĐ-CP quy định xử phạt hành chính trong lĩnh vực an ninh mạng
và bảo vệ dữ liệu cá nhân, trong đó chậm nộp hồ sơ đánh giá tác động bị xử phạt; các con số xử phạt
cụ thể phải kiểm chứng văn bản gốc trước khi đưa vào tài liệu đào tạo hay hợp đồng, cổng quản trị
chỉ cần hiển thị nghĩa vụ và hạn, không hiển thị mức phạt như một lời đe dọa.

Dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm: khoản 1 Điều 4 Nghị định số 356/2025/NĐ-CP liệt kê
tình trạng sức khỏe và thông tin trong hồ sơ bệnh án thuộc nhóm nhạy cảm, cùng dữ liệu sinh trắc
học, di truyền, đời sống riêng tư và hình ảnh thẻ căn cước. Khoản 2 Điều 4 yêu cầu tổ chức xử lý
dữ liệu nhạy cảm thiết lập quy định phân quyền, giới hạn truy cập, quy trình xử lý và biện pháp
bảo mật. Điều 26 Luật Bảo vệ dữ liệu cá nhân quy định riêng lĩnh vực sức khỏe: thu thập, xử lý dữ
liệu sức khỏe cần sự đồng ý của chủ thể dữ liệu trừ trường hợp luật cho phép không cần đồng ý, và
không cung cấp dữ liệu cho tổ chức cung cấp dịch vụ chăm sóc sức khỏe hoặc bảo hiểm khác trừ khi
chủ thể dữ liệu yêu cầu bằng văn bản hoặc thuộc trường hợp luật định. Hệ quả thiết kế: mỗi hoạt
động xử lý trong sổ đăng ký bắt buộc có trường căn cứ xử lý và trường đồng ý, không được để trống
với lý do mặc nhiên; hoạt động chia sẻ dữ liệu ra ngoài bệnh viện phải ghi rõ yêu cầu bằng văn bản
của người bệnh hoặc căn cứ luật định cụ thể.

Các văn bản ngành y tế liên quan gồm Luật Khám bệnh, chữa bệnh số 15/2023/QH15 về bí mật thông tin
người bệnh và hồ sơ bệnh án, Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử với
yêu cầu bảo mật, xác thực, mã hóa và nhật ký truy vết trong vòng đời hồ sơ, Thông tư 54/2017/TT-BYT
về bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh, chữa bệnh. Luật An ninh mạng số
116/2025/QH15 và khung bảo đảm an toàn hệ thống thông tin theo cấp độ là lớp nghĩa vụ song song về
an toàn hệ thống, không thay nghĩa vụ hồ sơ đánh giá tác động về dữ liệu cá nhân. Chuyển dữ liệu cá
nhân xuyên biên giới là hồ sơ riêng, không gộp vào hồ sơ đánh giá tác động xử lý thông thường; sổ
đăng ký chỉ đánh dấu hoạt động có yếu tố xuyên biên giới và liên kết sang hồ sơ riêng đó.

### 3.2 Quyết định tự chọn của senior trong phạm vi được giao

Các quyết định sau là quyết định tự chọn, ghi rõ để lãnh đạo bệnh viện thật rà soát khi triển khai,
không trình bày như quy định của pháp luật:

1. **Đơn vị đăng ký là mục đích xử lý, không phải màn hình.** Danh mục khởi tạo đề xuất gồm khám
   chữa bệnh ngoại trú, điều trị nội trú, cấp cứu, xét nghiệm và chẩn đoán hình ảnh, dược và cấp
   phát thuốc, thanh toán và bảo hiểm y tế, đặt lịch và chăm sóc khách hàng, quản lý nhân sự và
   chấm công, camera an ninh, nghiên cứu khoa học và đào tạo, báo cáo cơ quan quản lý, vận hành
   công nghệ thông tin và hỗ trợ kỹ thuật. Bệnh viện được thêm, tách hoặc gộp mục đích nhưng mỗi
   thay đổi tạo phiên bản sổ đăng ký mới, không sửa đè.
2. **Mọi hoạt động chạm dữ liệu sức khỏe mặc định thuộc diện phải có hồ sơ đánh giá tác động.**
   Cổng không tự áp miễn trừ doanh nghiệp nhỏ, khởi nghiệp hay siêu nhỏ cho bệnh viện; nếu lãnh
   đạo bệnh viện xác định một hoạt động được miễn, phải ghi căn cứ, người quyết định và ngày rà
   soát lại, hiển thị trạng thái Miễn theo quyết định có căn cứ thay vì biến mất khỏi sổ.
3. **Chấm rủi ro theo ma trận khả năng nhân tác động, mỗi trục 5 mức, kèm mô tả chữ.** Mức rủi ro
   còn lại từ cao trở lên không được chuyển trạng thái Đang vận hành nếu chưa có chấp nhận rủi ro
   bằng văn bản của lãnh đạo bệnh viện hoặc biện pháp giảm thiểu có chủ sở hữu và hạn hoàn thành.
4. **Lịch nghĩa vụ tính từ sự kiện, không tính từ ngày tạo bản ghi.** Ngày đầu tiên xử lý, ngày
   phát sinh mục đích mới, ngày thay đổi bên tham gia và ngày thay đổi thuộc diện 10 ngày là bốn
   loại sự kiện riêng; sửa ngày sự kiện phải ghi lý do và giữ lịch sử, vì sửa ngày là sửa hạn pháp
   lý.
5. **Cổng chuẩn bị bản thảo theo Mẫu số 10 và danh mục kiểm tra Mẫu số 02a, Mẫu số 03a, nhưng
   không bao giờ tự nộp hồ sơ** và không tự gửi thông báo tới cơ quan nhà nước; người dùng ghi lại
   ngày nộp, nơi nộp, mã tiếp nhận và kết quả thẩm định như bằng chứng.
6. **Rà soát định kỳ tối thiểu 12 tháng cho mọi hoạt động đang vận hành**, kể cả khi không phát
   sinh thay đổi thuộc diện cập nhật 06 tháng hay 10 ngày, vì biện pháp bảo vệ và bên tham gia
   thay đổi theo thời gian; đây là chuẩn quản trị tự chọn lấy cảm hứng từ DSPT hằng năm, không
   phải thời hạn luật định.

## 4. Thiết kế áp mẫu 3: trắng trong, một xanh, toàn màn hình

### 4.1 Bố cục và nguyên tắc giao diện

Giữ nguyên mẫu 3: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung
toàn màn hình, nền trắng trong và nghiêm túc, bảng và chữ trước, không thẻ nhiều màu, không dải
màu trang trí, không biểu đồ tròn cho trạng thái pháp lý. Một mục menu ngang mới trong nhóm quản
trị: Bảo vệ dữ liệu. Bên trong là bốn thẻ tab chữ trên nền trắng, đường kẻ dưới màu `#003087` cho
tab đang chọn: Sổ đăng ký hoạt động xử lý, Hồ sơ đánh giá tác động, Rủi ro và biện pháp giảm thiểu,
Lịch nghĩa vụ và bằng chứng. Trạng thái hiển thị bằng chữ đầy đủ kèm ký hiệu hình học đơn sắc,
không dựa riêng vào màu: Đang vận hành, Bản thảo, Chờ ký duyệt, Quá hạn cập nhật, Miễn theo quyết
định có căn cứ, Đã chấm dứt. Mọi nhãn, thông báo và tài liệu xuất ra dùng tiếng Việt có dấu đầy đủ;
mã hoạt động, mã hồ sơ và tên trường kỹ thuật giữ nguyên dạng mã. Bảng chiếm toàn bộ chiều rộng
màn hình, cột cố định cho mã và trạng thái, cuộn ngang có kiểm soát trên màn hình hẹp thay vì bóp
chữ, hàng cao vừa đủ cho người dùng lớn tuổi, tiêu điểm bàn phím nhìn thấy rõ, mọi thao tác chính
đi được bằng bàn phím và có tên truy cập cho trình đọc màn hình.

### 4.2 Bốn màn hình và trường dữ liệu

**Sổ đăng ký hoạt động xử lý.** Bảng toàn màn hình các cột: mã hoạt động, mục đích xử lý, chủ sở
hữu nghiệp vụ, nhóm chủ thể dữ liệu, loại dữ liệu và dấu nhạy cảm, căn cứ xử lý, bên nhận dữ liệu,
thời hạn lưu tham chiếu, trạng thái, ngày rà soát gần nhất, hạn cập nhật tiếp theo. Bộ lọc theo
trạng thái, dấu nhạy cảm, chủ sở hữu và quá hạn. Mở một hoạt động hiện trang chi tiết một cột chữ
trên nền trắng gồm mô tả dòng dữ liệu dạng danh sách bước có đánh số: thu thập ở đâu, lưu ở hệ
thống nào, ai truy cập theo vai trò nào, chia sẻ cho ai, lưu bao lâu, hủy hoặc ẩn danh ra sao.
Trường bắt buộc không được để trống khi chuyển sang Đang vận hành: mục đích, chủ sở hữu, nhóm chủ
thể, loại dữ liệu, căn cứ xử lý, bên tham gia, thời hạn lưu, biện pháp bảo vệ chính, ngày đầu tiên
xử lý.

**Hồ sơ đánh giá tác động.** Mỗi hồ sơ gắn một hoặc nhiều hoạt động cùng mục đích, có mã hồ sơ,
phiên bản, trạng thái sàng lọc, người lập, nhân sự bảo vệ dữ liệu cho ý kiến, người ký duyệt, ngày
ký, ngày nộp, nơi nộp, mã tiếp nhận, kết quả thẩm định. Nội dung theo cấu trúc Mẫu số 10: mô tả
xử lý, tính cần thiết và tương xứng, rủi ro đối với chủ thể dữ liệu, biện pháp giảm thiểu, rủi ro
còn lại, ý kiến nhân sự bảo vệ dữ liệu, quyết định chấp nhận hoặc yêu cầu bổ sung. Xuất bản thảo
in được trên giấy A4 trắng, chữ đen, một màu xanh cho tiêu đề mục, kèm danh mục kiểm tra thành
phần hồ sơ: thông báo Mẫu số 02a, báo cáo Mẫu số 10, hợp đồng hoặc thỏa thuận xử lý dữ liệu, chính
sách và quy trình bảo vệ dữ liệu, bằng chứng ký duyệt.

**Rủi ro và biện pháp giảm thiểu.** Bảng rủi ro toàn màn hình: mã rủi ro, hoạt động liên quan, mô
tả rủi ro đối với chủ thể dữ liệu, khả năng, tác động, mức rủi ro ban đầu bằng chữ, biện pháp giảm
thiểu, chủ sở hữu biện pháp, hạn hoàn thành, mức rủi ro còn lại bằng chữ, trạng thái chấp nhận.
Ma trận khả năng nhân tác động hiển thị dạng bảng số và chữ trên nền trắng, ô được chọn viền xanh
`#003087` đậm, không tô màu nóng lạnh. Rủi ro quá hạn biện pháp tự chuyển trạng thái Quá hạn và
xuất hiện trong hộp thư công việc quản trị đã nghiên cứu ở vòng trước, không tạo thêm hệ thống nhắc
việc song song.

**Lịch nghĩa vụ và bằng chứng.** Dòng thời gian dạng bảng: loại sự kiện, ngày sự kiện, hạn pháp lý
tính được, ngày hoàn thành, bằng chứng, người ghi nhận. Bốn loại hạn hiển thị riêng: nộp lần đầu
60 ngày kể từ ngày đầu tiên xử lý, cập nhật định kỳ 06 tháng khi phát sinh mục đích mới hoặc thay
đổi bên tham gia, cập nhật trong 10 ngày cho thay đổi thuộc diện luật định, rà soát quản trị 12
tháng theo quyết định tự chọn. Nhắc trước 30 ngày, 7 ngày và vào ngày hạn; quá hạn hiển thị số ngày
quá hạn bằng chữ và số, không chỉ đổi màu. Bằng chứng gồm tệp đã nộp, biên nhận, văn bản kết quả
thẩm định, quyết định miễn trừ nếu có, mỗi bằng chứng có ngày, người tải lên và mã băm để phát
hiện thay đổi sau khi nộp.

### 4.3 Luồng nghiệp vụ và cổng kiểm soát

Luồng chuẩn: đề xuất mục đích xử lý mới hoặc thay đổi lớn, sàng lọc bằng bộ câu hỏi ngắn, nếu chạm
dữ liệu cá nhân thì tạo hoặc cập nhật hoạt động trong sổ đăng ký, lập hoặc sửa hồ sơ đánh giá tác
động, nhân sự bảo vệ dữ liệu cho ý kiến, lãnh đạo ký duyệt hoặc chấp nhận rủi ro còn lại, vận hành
chính thức, ghi bằng chứng nộp hồ sơ trong hạn 60 ngày, theo dõi lịch cập nhật 06 tháng và 10
ngày, rà soát 12 tháng. Cổng kiểm soát cứng: hoạt động chưa có căn cứ xử lý, chưa có chủ sở hữu
hoặc còn rủi ro cao chưa được chấp nhận thì không chuyển sang Đang vận hành; thay đổi bên tham gia
xử lý trong sổ nhà cung cấp vòng 80 tự tạo sự kiện cập nhật tương ứng tại đây; sự cố vi phạm dữ
liệu vòng 79 tự tạo yêu cầu rà soát hồ sơ của hoạt động liên quan; thay đổi kỹ thuật vòng 74 khai
báo mục đích mới phải qua sàng lọc trước khi đóng thay đổi. Mọi chuyển trạng thái ghi nhật ký kiểm
toán: ai, khi nào, từ trạng thái nào sang trạng thái nào, lý do. Phân quyền: người lập không tự ký
duyệt hồ sơ của mình, nhân sự bảo vệ dữ liệu cho ý kiến độc lập với chủ sở hữu nghiệp vụ, chỉ lãnh
đạo bệnh viện hoặc người được ủy quyền ghi chấp nhận rủi ro còn lại và quyết định miễn trừ.

## 5. Đề xuất P0–P2 đo được

### P0 — Sổ đăng ký và lịch nghĩa vụ dùng được ngay

- Danh mục khởi tạo 12 mục đích xử lý cốt lõi nêu tại quyết định tự chọn, mỗi mục đích có chủ sở
  hữu mẫu và trường bắt buộc; tiêu chí đạt: 100% hoạt động Đang vận hành có đủ 9 trường bắt buộc,
  kiểm bằng truy vấn đếm trường trống bằng 0.
- Tính hạn tự động cho 60 ngày, 06 tháng, 10 ngày và rà soát 12 tháng từ ngày sự kiện; tiêu chí
  đạt: 100% trường hợp kiểm thử biên ngày tháng cho kết quả đúng, gồm năm nhuận, cuối tháng và
  sự kiện sửa ngày có ghi lý do.
- Sàng lọc mục đích mới với bộ câu hỏi chạm dữ liệu cá nhân, dữ liệu nhạy cảm, bên nhận mới,
  xuyên biên giới, công nghệ mới; tiêu chí đạt: tối thiểu 95% thay đổi khai báo mục đích mới trong
  kiểm thử nghiệp vụ được định tuyến đúng sang tạo hoạt động hoặc ghi lý do không cần hồ sơ.
- Xuất bản thảo báo cáo theo cấu trúc Mẫu số 10 và danh mục kiểm tra Mẫu số 02a, Mẫu số 03a;
  tiêu chí đạt: 100% mục của danh mục kiểm tra có trạng thái có hoặc chưa có, không mục nào trống
  khi xuất bản thảo chính thức.
- Guard kiểm chuỗi trong kiểm thử đơn vị cho tài liệu nghiên cứu và nhãn giao diện tiếng Việt có
  dấu; tiêu chí đạt: kiểm thử vòng 81 xanh, không ký tự CJK trong tài liệu.

### P1 — Rủi ro, liên kết vòng trước và nhắc hạn

- Bảng rủi ro và biện pháp giảm thiểu với ma trận khả năng nhân tác động 5 mức, mức rủi ro bằng
  chữ, chủ sở hữu và hạn biện pháp; tiêu chí đạt: 100% rủi ro còn lại mức cao có chấp nhận bằng
  văn bản hoặc biện pháp còn hạn, số rủi ro cao không chủ sở hữu bằng 0.
- Liên kết sự kiện: thay đổi bên tham gia từ sổ nhà cung cấp vòng 80, sự cố từ vòng 79, thay đổi
  mục đích từ vòng 74 tự tạo việc rà soát tại đây; tiêu chí đạt: tối thiểu 98% sự kiện liên kết
  trong kiểm thử tích hợp tạo đúng một việc, không trùng lặp khi gửi lại cùng sự kiện.
- Nhắc hạn 30 ngày, 7 ngày và ngày hạn vào hộp thư công việc quản trị; tiêu chí đạt: tối thiểu 95%
  hạn sắp tới trong dữ liệu kiểm thử sinh đúng nhắc việc, 0 nhắc việc cho hoạt động Đã chấm dứt.
- Phiên bản hồ sơ và so sánh thay đổi giữa hai phiên bản theo trường; tiêu chí đạt: 100% lần sửa
  hồ sơ đã ký tạo phiên bản mới, bản đã nộp không sửa đè được, mã băm bằng chứng khớp khi tải lại.
- Báo cáo trạng thái tuân thủ một trang: hoạt động đang vận hành, hồ sơ quá hạn, rủi ro cao chưa
  chấp nhận, bằng chứng thiếu; tiêu chí đạt: số liệu báo cáo khớp truy vấn gốc trong kiểm thử đối
  chiếu, sai lệch bằng 0.

### P2 — Tự động hóa kiểm kê và cải tiến liên tục

- Gợi ý hoạt động xử lý từ kiểm kê giao diện lập trình, khóa API vòng 68 và kết nối tích hợp,
  người dùng xác nhận từng gợi ý, không tự tạo hoạt động Đang vận hành; tiêu chí đạt: tối thiểu
  90% gợi ý trong bộ dữ liệu mẫu được người kiểm chứng đánh giá đúng mục đích, 0 gợi ý tự chuyển
  trạng thái không qua xác nhận.
- Sơ đồ dòng dữ liệu dạng danh sách và bảng liên kết hệ thống, bên nhận, thời hạn lưu, xuất in
  được đen trắng; tiêu chí đạt: tối thiểu 90% hoạt động Đang vận hành có ít nhất một dòng dữ liệu
  mô tả đủ thu thập, lưu trữ, chia sẻ và hủy hoặc ẩn danh.
- Chỉ số quản trị theo quý: tỉ lệ hồ sơ đúng hạn, thời gian trung bình từ sàng lọc tới ký duyệt,
  số rủi ro quá hạn biện pháp, tỉ lệ hoạt động rà soát đúng 12 tháng; tiêu chí đạt: tối thiểu 30%
  giảm số hồ sơ quá hạn sau hai quý vận hành so với quý đầu, đo trên cùng định nghĩa chỉ số.
- Thư viện mẫu rủi ro và biện pháp cho hoạt động y tế thường gặp, có nguồn và ngày rà soát mẫu;
  tiêu chí đạt: tối thiểu 95% mẫu trong thư viện có chủ sở hữu và ngày rà soát trong 12 tháng,
  mẫu quá hạn rà soát bị đánh dấu chữ rõ ràng.
- Đối chiếu định kỳ sổ đăng ký với nhật ký kiểm toán và phân quyền thực tế để phát hiện hoạt động
  xử lý chưa đăng ký hoặc vai trò truy cập không khớp mô tả; tiêu chí đạt: báo cáo đối chiếu chạy
  được trên dữ liệu mẫu, mọi chênh lệch có trạng thái xử lý, không tự sửa phân quyền.

## 6. Nguồn tham khảo phân hạng

### Hạng A — pháp luật và tài liệu chính thức

- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, hiệu lực 01/01/2026; Điều 21 hồ sơ đánh giá tác
  động, Điều 22 cập nhật hồ sơ, Điều 26 lĩnh vực sức khỏe, Điều 39 chuyển tiếp.
- Nghị định số 356/2025/NĐ-CP; Điều 4 dữ liệu cá nhân nhạy cảm, Điều 19 thành phần hồ sơ và Mẫu
  số 02a, Mẫu số 10, Điều 20 cập nhật hồ sơ và Mẫu số 03a, Điều 42 hiệu lực và bãi bỏ Nghị định
  13/2023/NĐ-CP.
- Luật Khám bệnh, chữa bệnh số 15/2023/QH15; Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử;
  Thông tư 54/2017/TT-BYT về tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh, chữa bệnh;
  Luật An ninh mạng số 116/2025/QH15.
- NHS England Digital, Data Security and Protection Toolkit:
  https://digital.nhs.uk/cyber-and-data-security/cyber-security-services/data-security-and-protection-toolkit
- InterSystems, tuyên bố bảo vệ dữ liệu cho TrakCare và nền tảng liên quan:
  https://origin.prod.intersystems.psdops.com/https:/cdn.intersystems.psdops.com/9f/27/f0daa663445bbb5f0a7f26758826/intersystems-gdpr-statement.pdf
- InterSystems TrakCare Managed Service, biện pháp bảo mật và chứng nhận công bố:
  https://prod.intersystems.psdops.com/resources/trakcare-managed-service-datasheet/
- Oracle, quản trị truy cập cho Oracle Health EHR:
  https://blogs.oracle.com/cloud-infrastructure/oracle-health-ehr-access-governance
- VNPT, an toàn thông tin y tế và khung pháp lý liên quan:
  https://vnpt.vn/doanh-nghiep/tu-van/an-toan-thong-tin-y-te.html
- FPT IS, giải pháp y tế và FPT.eHospital: https://fpt-is.com/en/medical-healthcare/

### Hạng B — mẫu và sổ công khai của tổ chức y tế thật

- Mẫu đánh giá tác động của NHS Nottingham và Nottinghamshire ICB, cấu trúc mô tả xử lý, rủi ro,
  biện pháp giảm thiểu và quan hệ với sổ đăng ký hoạt động xử lý:
  https://notts.icb.nhs.uk/wp-content/uploads/sites/2/2026/07/B.-IG-PRG-004-Data-Protection-Impact-Assessment-TEMPLATE-2.8.pdf
- Mẫu đánh giá tác động của NHS Walton Centre, câu hỏi sàng lọc và căn cứ pháp lý:
  http://www.thewaltoncentre.nhs.uk/download.cfm?doc=docm93jijm4n6703.pdf&ver=14652
- Sổ đánh giá tác động công khai và ánh xạ dòng dữ liệu của NHS RDaSH:
  https://www.rdash.nhs.uk/about-us/governance/information-governance/general-data-protection-regulation-gdpr-compliance/
- Hồ sơ đánh giá tác động của chính bộ công cụ DSPT, ví dụ hồ sơ có chủ sở hữu tài sản thông tin,
  phiên bản và ký duyệt: https://www.dsptoolkit.nhs.uk/News/Attachment/334
- Viettel Solutions, EMR và HIS liên thông, chuẩn HL7, DICOM, ISO 27001:
  https://solutions.viettel.vn/vi/search?page=14

### Hạng C — phân tích thứ cấp, chỉ dùng gợi ý kiểm chứng

- Phân tích thời hạn 60 ngày, cập nhật 06 tháng và 10 ngày, chuyển tiếp từ Nghị định 13/2023/NĐ-CP:
  https://tlklawfirm.vn/lap-nop-ho-so-danh-gia-tac-dong-xu-ly-du-lieu-ca-nhan-1
- Phân tích thành phần hồ sơ Mẫu số 10, Mẫu số 02a và nơi nộp cơ quan chuyên trách:
  https://luat7s.com/ho-so-danh-gia-tac-dong-xu-ly-du-lieu-ca-nhan-gom-nhung-gi
- Phân tích dữ liệu sức khỏe là dữ liệu nhạy cảm và Điều 26 lĩnh vực sức khỏe:
  https://openmedos.com/blog/du-lieu-suc-khoe-du-lieu-nhay-cam
- Phân tích thứ cấp về kiểm soát bảo vệ dữ liệu của Epic và phân công trách nhiệm HIPAA:
  https://www.decisionmakershub.com/2026/08/how-does-epic-protect-data.html
- Phân tích thứ cấp về đánh giá rủi ro an toàn cho bệnh viện dùng MEDITECH:
  https://learn.intraprisehealth.com/hubfs/Marketing%20Assets%20for%20Sales/Brochures%20-%20HIPAA%20One/Becoming%20OCR-compliant%20Security%20Risk%20Assessment%20-%20MEDITECH%20-%20Intraprise%20Health.pdf

## 7. Phê duyệt cấu trúc của senior

Senior tự phê duyệt cấu trúc nghiên cứu vòng 81 theo các điểm sau: chủ đề sổ đăng ký hoạt động xử
lý dữ liệu và hồ sơ đánh giá tác động bảo vệ dữ liệu cá nhân chưa trùng vòng 54–80; đối chiếu đủ
Epic, Oracle Health, MEDITECH, TrakCare, NHS, VNPT, Viettel, FPT với giới hạn trung thực không bịa
chức năng chưa công bố; pháp lý Việt Nam lấy Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị
định số 356/2025/NĐ-CP làm trục, ghi rõ chuyển tiếp từ Nghị định 13/2023/NĐ-CP; quyết định tự chọn
được tách khỏi nghĩa vụ luật định; thiết kế giữ mẫu 3 thanh trên `#003087`, menu ngang, không
thanh bên, toàn màn hình, trắng trong, một xanh, bảng và chữ trước, không dựa riêng vào màu, tiếng
Việt có dấu đầy đủ; đề xuất P0, P1, P2 có chỉ số đo được và cổng kiểm soát không tự nộp hồ sơ,
không tự kết luận miễn trừ, không tự chấp nhận rủi ro thay lãnh đạo bệnh viện. Vòng này chỉ nghiên
cứu và phê duyệt cấu trúc; phát triển chức năng, tạo dữ liệu thật của bệnh viện và nộp hồ sơ thật
thuộc các vòng sau dưới điều phối của controller và quyết định của lãnh đạo bệnh viện.
