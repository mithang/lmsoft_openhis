# Kế hoạch kinh doanh và tính năng còn thiếu để bán được — cổng quản trị bệnh viện (dot-3102)

> Tài liệu lập kế hoạch (planning) cho cổng `web-base-hosp`: nghiên cứu các hệ
> thống thông tin bệnh viện và hồ sơ bệnh án điện tử tương tự, chỉ ra tính
> năng còn thiếu để bán được, thứ tự ưu tiên, tiêu chí hoàn thành đo được và
> rủi ro pháp lý tại Việt Nam. Đây là tài liệu kế hoạch, không phải cam kết
> bán hàng, không phải bằng chứng đã triển khai thêm tính năng nào.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-hosp` — quản trị bệnh viện: tổ chức, khoa/phòng, nhân viên, vai trò/quyền, danh mục dùng chung, thanh toán, phục hồi, hệ thống |
| Nền mã nguồn | Nhánh chính `V2.2` tại `599ccbdcf` |
| Nhánh lập kế hoạch | `dot-3102-business-planning` |
| Ngày lập | 29/12/2026 |
| Tài liệu nền trong kho mã | `docs/ux-redesign-senior-approve.md`, `docs/decisions-vn-group34.md`, `docs/demo-gonogo-final-dot3099.md`, `docs/demo-ready-2026-12-30.md` |
| Ngôn ngữ | Tiếng Việt có dấu đầy đủ |
| Giới hạn trung thực | Không bịa số liệu thị trường: tài liệu này không nêu thị phần, doanh thu, số bệnh viện khách hàng hay giá bán của bất kỳ hãng nào, vì không có nguồn kiểm chứng được trong kho mã. Mọi nhận định về hãng tương tự chỉ ở mức mẫu tính năng công khai đã ghi trong `docs/ux-redesign-senior-approve.md` mục 3 |

## 1. Quy trình sáu bước và phê duyệt của senior

Kế hoạch này tuân thủ quy trình bắt buộc cho mọi nhiệm vụ:

1. **Planning (lập kế hoạch):** đối chiếu hiện trạng thật của cổng (mục 3),
   nghiên cứu hệ thống tương tự (mục 2), rồi mới xếp ưu tiên (mục 5).
2. **Review (rà soát, senior tự phê duyệt):** senior rà soát tính trung thực
   của khoảng cách tính năng, tính đo được của tiêu chí ở mục 6 và rủi ro
   pháp lý ở mục 7, rồi tự phê duyệt ở mục 9.
3. **Development (phát triển):** vòng này chỉ soạn tài liệu kế hoạch và khóa
   kiểm thử cấu trúc; không sửa mã sản phẩm, không thêm nút giả, không hứa
   tính năng chưa có.
4. **Testing (kiểm thử):** kiểm thử đơn vị
   `tests/unit/dot3102-planning-kinh-doanh.test.ts` khóa
   cấu trúc tài liệu, tên hệ thống tương tự, căn cứ pháp lý, tiêu chí đo được,
   tiếng Việt có dấu và điều cấm bịa số liệu thị trường.
5. **Review (rà soát lại):** đối chiếu lại từng khẳng định với tài liệu nền;
   khẳng định nào chưa có bằng chứng trực tiếp thì ghi rõ là kế hoạch hoặc
   tồn đọng, không ghi là đã đạt.
6. **Publishing (phát hành):** chỉ ghi nhận (commit) trên nhánh riêng chờ
   parent rà soát và hợp nhất; không tự hợp nhất, không tự đẩy, không chuyển
   sang cổng tiếp theo khi người dùng chưa đồng ý.

## 2. Nghiên cứu hệ thống tương tự

Nguồn nghiên cứu là kiến thức phổ quát về mẫu tính năng đã công bố và hồ sơ
nghiên cứu sẵn có `docs/ux-redesign-senior-approve.md` mục 3. Không sao chép
giao diện hay tài liệu có bản quyền của hãng nào; chỉ rút ra mẫu tính năng
mà bệnh viện Việt Nam thường yêu cầu khi mua hệ thống.

### 2.1. Hệ thống tại Việt Nam

| Hệ thống | Điểm mạnh công khai (định tính) | Bài học cho cổng quản trị | Khoảng cách của ta |
| --- | --- | --- | --- |
| VNPT HIS | Tích hợp nghiệp vụ từ tiếp nhận đến xuất viện, quy trình theo quy định của cơ quan quản lý khám chữa bệnh, nhiều mô hình cơ sở, thanh toán viện phí trực tuyến | Quản trị phải hiện rõ trạng thái đồng bộ, phê duyệt và cấu hình theo từng mô hình cơ sở | Chưa có thanh toán trực tuyến thật, chưa có gói cấu hình theo mô hình cơ sở để triển khai nhanh |
| Viettel HIS | Quản lý chặt dữ liệu người bệnh và bảo hiểm y tế, khoa/phòng, dược, vật tư, viện phí, phù hợp nhiều quy mô bệnh viện | Danh mục dược, vật tư, hạng mục phí phải có hiệu lực theo thời gian, lịch sử thay đổi giá và kiểm soát quyền sửa | Danh mục đã có nghiệp vụ thật nhưng chưa có dữ liệu chuẩn thật của bệnh viện, chưa có quy trình phê duyệt thay đổi giá khép kín |
| FPT eHospital | Lấy người bệnh làm trung tâm, hàng đợi thông minh, đăng ký khám qua ứng dụng và ki-ốt, thanh toán trực tuyến, chữ ký số, bệnh án điện tử, bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý | Cổng quản trị phải là nơi cấu hình và giám sát các kênh người bệnh đó, không chỉ là nơi sửa danh mục | Chưa có kênh người bệnh, hàng đợi, ki-ốt, chữ ký số thật; đây là phần phải xây hoặc tích hợp, không được trình diễn như đã có |

Lưu ý tên gọi: eHospital là sản phẩm của FPT, vì vậy tài liệu này gộp
“FPT” và “eHospital” thành một dòng để tránh đếm trùng đối thủ.

### 2.2. Hệ thống quốc tế và mã nguồn mở

| Hệ thống | Mẫu đáng học | Áp dụng vào kế hoạch |
| --- | --- | --- |
| Epic | Không gian làm việc theo vai trò, bảng tóm tắt đối tượng, cảnh báo có màu kèm chữ, danh sách công việc cá nhân | Bàn làm việc quản trị theo vai trò, khối “việc cần xử lý” thay cho trang tổng quan chỉ để xem |
| Oracle Health (Cerner) | Bố cục ba vùng, xem và ghi trên cùng một màn hình, cấu hình sâu | Chi tiết mở cạnh danh sách, không mất bộ lọc và vị trí cuộn; cấu hình theo cơ sở phải có giao diện quản trị, không sửa tay trong cơ sở dữ liệu |
| Bahmni và OpenMRS | Hệ thống thiết kế có kỷ luật, tìm kiếm toàn cục, màn hình chia đôi giảm mất ngữ cảnh, in một lần bấm | Tìm kiếm toàn cục không dấu, thành phần dùng chung thống nhất, in và xuất dữ liệu một lần bấm từ đúng ngữ cảnh |

### 2.3. Kết luận nghiên cứu

Bệnh viện không mua “một cổng quản trị danh mục”; bệnh viện mua quy trình
khép kín từ tiếp nhận, khám, cận lâm sàng, dược, viện phí, bảo hiểm y tế đến
báo cáo và lưu trữ hồ sơ. Cổng `web-base-hosp` là lớp quản trị nền của quy
trình đó. Vì vậy kế hoạch bán hàng phải nói rõ hai tầng: tầng đã có thể trình
diễn là quản trị nền, và tầng còn thiếu để ký hợp đồng trọn gói là tích hợp
nghiệp vụ, dữ liệu thật, pháp lý và vận hành ở các mục 4 đến 7. Trình diễn
một cổng quản trị như thể đã là hệ thống bệnh viện trọn gói là tuyên bố sai
và bị cấm trong kế hoạch này.

## 3. Hiện trạng thật: phần đã bán được về mặt trình diễn và phần chưa

### 3.1. Phần đã có bằng chứng

- Cổng có 69 trang và 41 tuyến trung gian (BFF) theo đếm tệp tại nền
  `599ccbdcf`, phủ tổ chức, khoa/phòng, nhân viên, người dùng, vai trò, phân
  quyền, menu, danh mục dùng chung, thuốc, chẩn đoán, hạng mục phí, giường
  bệnh, thông báo, tư vấn và trang giới thiệu sản phẩm.
- Ma trận rà soát đạt 461/461 mục (461 PASS, 0 PARTIAL, 77 mục đã được người
  dùng ký duyệt loại bỏ), vòng rà soát cuối trước khi xóa lớp Web MVC là vòng
  174. Con số 461/461 là số mục, không phải số vòng.
- Pilot trình diễn một trăm vòng ghi 97+1+2 = 100: 97 vòng PASS sạch, 1 vòng
  PASS có ghi chú và 2 vòng FAIL còn tồn đọng đã nêu thẳng trong
  `docs/demo-gonogo-final-dot3099.md`.
- Kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp, không phải
  GO vận hành thật tại bệnh viện.
- Giao diện tiếng Việt có dấu, menu theo vai trò, phiên đăng nhập trượt ba
  mươi phút, cổng kiểm tra quyền cho hành động nhạy cảm và nguyên tắc chỉ
  hiện số liệu thật đã có trong tài liệu nền.

### 3.2. Tồn đọng chặn việc bán và triển khai thật

1. Tên tổ chức mẫu còn ký tự Trung Quốc trên màn tổ chức; chưa có tên, địa
   chỉ và dữ liệu thật của bệnh viện khách hàng, và không được bịa tên thay
   thế.
2. Dữ liệu trình diễn là dữ liệu giả đánh dấu ZZFAKE; trước khi vận hành thật
   phải dọn sạch và kiểm tra số dòng ZZFAKE bằng 0.
3. Một số bảng và danh mục của nhà cung cấp gốc chưa có định nghĩa dữ liệu
   thật; phần đang chạy bằng dữ liệu giả chỉ chứng minh luồng, không chứng
   minh dữ liệu bảo hiểm y tế thật.
4. Đường nội trú phụ thuộc dịch vụ thanh toán đang tắt theo lệnh tập trung
   một cổng, nên chưa trình diễn trọn vẹn luồng nội trú.
5. Thông báo thời gian thực chưa được chứng minh lại ở lượt kiểm tra cuối;
   không hứa tin đẩy tức thì cho khách hàng.
6. Chưa có gói cài đặt, nhập dữ liệu ban đầu, đào tạo, hỗ trợ và cam kết mức
   dịch vụ cho một bệnh viện thật; đây là phần sản phẩm thương mại còn thiếu,
   không phải lỗi giao diện.

## 4. Tính năng còn thiếu để bán được

### 4.1. Nhóm P0 — bắt buộc trước hợp đồng triển khai đầu tiên

| Mã | Tính năng còn thiếu | Vì sao bệnh viện đòi | Ghi chú trung thực |
| --- | --- | --- | --- |
| P0-1 | Gói cài đặt và nâng cấp tại cơ sở: cài từ máy trắng, cấu hình cơ sở, sao lưu trước nâng cấp, quay lui khi lỗi | Bệnh viện cần biết ai cài, cài bao lâu, lỗi thì khôi phục thế nào | Hiện mới có cách chạy nội bộ phục vụ phát triển và trình diễn |
| P0-2 | Nhập dữ liệu ban đầu và chuyển đổi dữ liệu: tổ chức, khoa/phòng, nhân viên, danh mục thuốc, dịch vụ kỹ thuật, hạng mục phí từ tệp bảng tính và từ hệ thống cũ, có báo cáo dòng lỗi | Không bệnh viện nào nhập tay lại toàn bộ danh mục | Cần mẫu tệp nhập, kiểm tra trùng mã, nhật ký nhập và khả năng nhập lại an toàn |
| P0-3 | Danh mục chuẩn Việt Nam có hiệu lực theo thời gian: chẩn đoán, thuốc, dịch vụ kỹ thuật, giá và mức hưởng bảo hiểm y tế theo văn bản hiện hành | Sai danh mục là sai thanh toán và bị xuất toán bảo hiểm y tế | Chỉ nạp từ nguồn chính thức do bệnh viện hoặc cơ quan quản lý cung cấp, không tự chế danh mục |
| P0-4 | Xuất dữ liệu giám định bảo hiểm y tế dạng XML theo quy định hiện hành, ký số của tổ chức, kiểm tra trước khi gửi và tra cứu kết quả giám định | Đây là điều kiện để quỹ bảo hiểm y tế thanh toán | Chứng thư số thật thuộc về cơ sở khám chữa bệnh; bản trình diễn chỉ được dùng chứng thư giả đánh dấu rõ |
| P0-5 | Chữ ký số và xác nhận điện tử cho hồ sơ bệnh án điện tử, lưu trữ và truy xuất hồ sơ theo thời hạn quy định | Hồ sơ điện tử phải có giá trị pháp lý như hồ sơ giấy | Cần tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép, không tự chế chữ ký |
| P0-6 | Hóa đơn điện tử và thanh toán: kết nối nhà cung cấp hóa đơn điện tử, thanh toán chuyển khoản hoặc mã QR, đối soát cuối ngày | Viện phí là dòng tiền thật, sai lệch là sự cố tài chính | Tích hợp đối tác được cấp phép; không tự phát hành hóa đơn ngoài quy định thuế |
| P0-7 | Sao lưu, phục hồi và giám sát vận hành: lịch sao lưu tự động, diễn tập phục hồi, cảnh báo khi dịch vụ hoặc kết nối lỗi, nhật ký kiểm toán truy cập và sửa dữ liệu | Bệnh viện vận hành liên tục, mất dữ liệu hồ sơ là rủi ro pháp lý | Phải diễn tập phục hồi thật, không chỉ có nút sao lưu |
| P0-8 | Bảo mật vận hành thật: tài khoản quản trị của bệnh viện, chính sách mật khẩu, khóa tài khoản, phân quyền theo vai trò thật, rà soát quyền định kỳ, bí mật cấu hình qua kho bí mật | Dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm | Tài khoản trình diễn phải bị vô hiệu hóa hoặc đổi mật khẩu khi bàn giao, theo quyết định của bệnh viện |
| P0-9 | Tài liệu và đào tạo: hướng dẫn theo vai trò, tài liệu quản trị hệ thống, kịch bản đào tạo, bài kiểm tra sau đào tạo, quy trình hỗ trợ và cam kết mức dịch vụ | Nhân viên bệnh viện thay ca liên tục, không thể phụ thuộc người bán ngồi cạnh | Trợ giúp trong ứng dụng theo vai trò thuộc nhóm này, không phải trang trí |
| P0-10 | Kiểm thử chấp nhận của người dùng (UAT) với nhân viên thật trên dữ liệu thật của bệnh viện, biên bản nghiệm thu theo từng luồng | Chỉ bệnh viện mới xác nhận được quy trình có đúng thực tế của họ hay không | Không thay UAT bằng pilot nội bộ; pilot nội bộ chỉ chứng minh phần mềm chạy |

### 4.2. Nhóm P1 — cần để cạnh tranh khi bệnh viện so sánh nhà cung cấp

| Mã | Tính năng | Giá trị cạnh tranh |
| --- | --- | --- |
| P1-1 | Đăng ký khám trực tuyến, ki-ốt lấy số và hàng đợi thông minh có màn hình gọi số | Giảm ùn tắc tiếp nhận, là điểm trình diễn dễ thấy nhất với lãnh đạo bệnh viện |
| P1-2 | Ứng dụng cho người bệnh: lịch hẹn, kết quả, đơn thuốc, hóa đơn, nhắc tái khám | Trải nghiệm người bệnh là tiêu chí so sánh trực tiếp với FPT eHospital và VNPT HIS |
| P1-3 | Tích hợp xét nghiệm, chẩn đoán hình ảnh và lưu trữ ảnh y tế theo chuẩn trao đổi dữ liệu y tế | Không tích hợp cận lâm sàng thì bác sĩ phải nhập tay kết quả, quy trình không khép kín |
| P1-4 | Quản lý dược và vật tư sâu: tồn kho theo lô và hạn dùng, cảnh báo hết hạn, dự trù, kiểm kê, liên thông dữ liệu dược theo quy định | Dược là chi phí lớn và là điểm kiểm soát của bảo hiểm y tế |
| P1-5 | Báo cáo quản trị và bảng điều hành cho lãnh đạo: lượt khám, công suất giường, doanh thu, xuất toán, thời gian chờ, xuất dữ liệu có kiểm soát quyền | Nhà quản lý mua hệ thống để ra quyết định, không chỉ để nhập liệu |
| P1-6 | Đa cơ sở và chuỗi phòng khám: cấu hình riêng từng cơ sở, báo cáo hợp nhất, chuyển tuyến nội bộ | Mở rộng thị trường từ một bệnh viện sang chuỗi cơ sở |
| P1-7 | Giao diện lập trình ứng dụng mở (API) có tài liệu, khóa truy cập và nhật ký, cho đối tác tích hợp | Bệnh viện lớn luôn có hệ thống vệ tinh cần nối vào |
| P1-8 | Thông báo thời gian thực được chứng minh lại và đo được: thông báo trong ứng dụng, tin nhắn hoặc thư điện tử theo sự kiện nghiệp vụ | Chỉ bán khi đã chứng minh trực tiếp; hiện còn là tồn đọng ở mục 3.2 |

### 4.3. Nhóm P2 — mở rộng sau khi đã có khách hàng vận hành thật

| Mã | Tính năng | Điều kiện tiên quyết |
| --- | --- | --- |
| P2-1 | Khám chữa bệnh từ xa và hội chẩn trực tuyến | Quy trình pháp lý và thanh toán cho khám từ xa rõ ràng tại cơ sở |
| P2-2 | Cảnh báo hỗ trợ quyết định: tương tác thuốc, dị ứng, trùng xét nghiệm | Dữ liệu dược chuẩn và hội đồng chuyên môn của bệnh viện phê duyệt nội dung cảnh báo |
| P2-3 | Liên thông hồ sơ sức khỏe điện tử và định danh người bệnh qua nền tảng định danh quốc gia theo quy định | Cơ chế kết nối chính thức và thỏa thuận chia sẻ dữ liệu với cơ quan quản lý |
| P2-4 | Phân tích dữ liệu nâng cao và dự báo nhu cầu giường, thuốc, nhân lực | Dữ liệu vận hành thật đủ dài và đủ sạch; không dự báo trên dữ liệu giả |
| P2-5 | Thanh toán theo nhóm chẩn đoán và phân tích chi phí theo ca bệnh | Danh mục và quy tắc thanh toán chính thức được cơ quan quản lý ban hành áp dụng tại cơ sở |

## 5. Ưu tiên và lộ trình theo giai đoạn

Thứ tự dưới đây là thứ tự phụ thuộc kỹ thuật và pháp lý, không phải cam kết
ngày tháng. Không hứa ngày bàn giao cho khách hàng khi chưa có dữ liệu thật,
chứng thư số thật và lịch UAT của bệnh viện.

### Giai đoạn 0 — Từ trình diễn đến sẵn sàng thí điểm

- Hoàn thành các tồn đọng trình diễn ở mục 3.2 trong phạm vi cổng quản trị:
  tiếng Việt có dấu, giao diện theo hồ sơ thiết kế đã phê duyệt, kịch bản
  trình diễn nói thẳng giới hạn.
- Chuẩn bị bộ hồ sơ bán hàng trung thực: danh sách tính năng đã có bằng
  chứng, danh sách tính năng thuộc P0/P1/P2, điều kiện tiên quyết phía bệnh
  viện và mẫu biên bản UAT.
- Điều kiện thoát giai đoạn: trình diễn trực tiếp đạt theo chốt GO có điều
  kiện và không tuyên bố nào vượt quá bằng chứng.

### Giai đoạn 1 — Thí điểm một cơ sở và vận hành thật đầu tiên

- Triển khai toàn bộ nhóm P0 tại một cơ sở thí điểm: cài đặt, nhập dữ liệu
  thật, danh mục chuẩn, bảo hiểm y tế, chữ ký số, hóa đơn, sao lưu phục hồi,
  đào tạo và UAT.
- Vận hành song song có kiểm soát với quy trình hiện tại của bệnh viện trong
  thời gian hai bên thỏa thuận, đối soát số liệu hằng ngày.
- Điều kiện thoát giai đoạn: biên bản UAT đạt, dữ liệu giả ZZFAKE bằng 0,
  diễn tập phục hồi đạt, và bệnh viện ký nghiệm thu vận hành thật.

### Giai đoạn 2 — Cạnh tranh và mở rộng

- Bổ sung nhóm P1 theo nhu cầu thật của cơ sở thí điểm trước, sau đó mới nhân
  bản sang cơ sở thứ hai; mỗi tính năng P1 phải có bệnh viện dùng thật làm
  bằng chứng, không xây theo suy đoán.
- Điều kiện thoát giai đoạn: cơ sở thứ hai triển khai bằng gói cài đặt và
  tài liệu chuẩn, không cần sửa mã riêng cho từng khách hàng.

### Giai đoạn 3 — Sản phẩm trưởng thành

- Xét nhóm P2 theo quy định pháp lý và dữ liệu vận hành thật; tính năng nào
  chưa có căn cứ pháp lý hoặc dữ liệu thật thì giữ ở mức nghiên cứu.
- Điều kiện thoát giai đoạn: mỗi tính năng P2 có căn cứ pháp lý, chủ sở hữu
  nghiệp vụ tại bệnh viện và tiêu chí đo được ở mục 6.

## 6. Tiêu chí hoàn thành đo được (DOD)

Các ngưỡng dưới đây là mục tiêu nội bộ để nghiệm thu, không phải số liệu thị
trường. Ngưỡng nào chưa đo được trên dữ liệu thật thì ghi “chưa đo”, không
ghi đạt.

| Hạng mục | Cách đo | Ngưỡng đạt |
| --- | --- | --- |
| Cài đặt từ máy trắng | Cài theo tài liệu trên máy sạch, bấm giờ từ bắt đầu đến đăng nhập được | Hoàn thành trong một buổi làm việc, không sửa mã nguồn tại chỗ, có nhật ký cài đặt |
| Nhập dữ liệu ban đầu | Nhập tệp mẫu của bệnh viện, đối chiếu số dòng vào, số dòng lỗi, số dòng trùng | 100% dòng lỗi có lý do và vị trí dòng; nhập lại cùng tệp không tạo bản ghi trùng |
| Danh mục chuẩn | Đối chiếu mã và hiệu lực với văn bản nguồn do bệnh viện cung cấp | 0 mã không rõ nguồn; mọi thay đổi giá có người phê duyệt và lịch sử |
| Bảo hiểm y tế | Xuất XML mẫu, kiểm tra bằng công cụ kiểm tra của cơ quan bảo hiểm xã hội, ký số tổ chức | Tệp mẫu qua kiểm tra cấu trúc; lỗi giám định tra cứu được tới từng hồ sơ |
| Chữ ký số hồ sơ | Ký, kiểm tra chữ ký, truy xuất hồ sơ đã ký sau phục hồi sao lưu | Chữ ký kiểm tra được, hồ sơ không sửa được sau ký mà không để lại dấu vết |
| Hóa đơn và đối soát | Phát hành hóa đơn thử trên môi trường của nhà cung cấp, đối soát cuối ngày | Số hóa đơn, số tiền và trạng thái khớp 100% với báo cáo viện phí mẫu |
| Sao lưu và phục hồi | Diễn tập phục hồi vào máy riêng, đăng nhập và mở hồ sơ mẫu | Phục hồi thành công theo tài liệu, thời gian phục hồi được ghi lại, dữ liệu mất tối đa theo cam kết đã thỏa thuận |
| Bảo mật và phân quyền | Thử tài khoản từng vai trò, thử hành động ngoài quyền, xem nhật ký kiểm toán | Hành động ngoài quyền bị chặn 100% trong bộ ca thử; nhật ký ghi đủ người, thời gian, đối tượng |
| Hiệu năng trang trọng điểm | Đo thời gian tải danh sách nhân viên, thuốc, hạng mục phí trên dữ liệu thật của cơ sở | Thời gian đo được ghi trước và sau tối ưu; không tuyên bố nhanh khi chưa đo |
| Đào tạo | Nhân viên bệnh viện tự hoàn thành các luồng chính không cần người bán thao tác hộ | Mỗi vai trò đạt bài kiểm tra thực hành sau đào tạo, kết quả lưu vào hồ sơ nghiệm thu |
| UAT | Chạy kịch bản UAT ký trước với nhân viên thật, ghi lỗi theo mức độ | Không còn lỗi mức chặn; lỗi còn lại có kế hoạch xử lý được hai bên ký |
| Dữ liệu giả | Truy vấn đếm dấu ZZFAKE trên toàn bộ cơ sở dữ liệu vận hành | Số dòng ZZFAKE bằng 0 trước ngày vận hành thật |
| Tiếng Việt | Rà soát nhãn, thông báo, tài liệu hiển thị và kiểm thử khóa dấu | 100% nội dung hiển thị có dấu đầy đủ, trừ tên riêng và mã kỹ thuật có giải thích |
| Hỗ trợ vận hành | Ghi nhận yêu cầu hỗ trợ, thời gian phản hồi và thời gian xử lý theo cam kết | Báo cáo hằng tháng đối chiếu cam kết mức dịch vụ đã ký, không tự đánh giá miệng |

## 7. Rủi ro pháp lý tại Việt Nam

Căn cứ dưới đây lấy từ `docs/decisions-vn-group34.md` đã nghiên cứu và tự
quyết theo ủy quyền; khi triển khai thật phải rà soát lại văn bản còn hiệu
lực tại thời điểm ký hợp đồng, vì văn bản y tế và dữ liệu thay đổi nhanh.

| Lĩnh vực | Căn cứ đã ghi trong kho mã | Rủi ro nếu làm sai | Biện pháp trong kế hoạch |
| --- | --- | --- | --- |
| Hồ sơ bệnh án và bệnh án điện tử | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69; Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử; Thông tư 32/2023/TT-BYT về biểu mẫu | Hồ sơ điện tử không có giá trị pháp lý, biểu mẫu sai mẫu quy định | Ký và xác nhận điện tử đúng quy định, biểu mẫu in đúng mã mẫu, không sửa hồ sơ làm sai lệch nội dung |
| Lưu trữ hồ sơ | Thông tư 33/2025/TT-BYT về thời hạn lưu trữ theo loại hồ sơ | Xóa hoặc mất hồ sơ trước hạn, không truy xuất được khi thanh tra | Chính sách lưu trữ theo loại hồ sơ, sao lưu và diễn tập phục hồi thuộc P0-7 |
| Bảo vệ dữ liệu cá nhân | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP; dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm | Lộ dữ liệu người bệnh, dùng dữ liệu sai mục đích, phân quyền quá rộng | Quyền tối thiểu, đúng mục đích, nhật ký kiểm toán, rà soát quyền định kỳ, thỏa thuận xử lý dữ liệu với bệnh viện |
| Bảo hiểm y tế | Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP, định dạng XML theo Quyết định 130/QĐ-BYT và các văn bản sửa đổi | Dữ liệu chi phí không được quỹ thanh toán, bị xuất toán hàng loạt | XML đúng định dạng, ký số tổ chức, kiểm tra trước khi gửi thuộc P0-4 |
| Giao dịch điện tử và chữ ký số | Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 | Chữ ký không được công nhận, tranh chấp về người ký và thời điểm ký | Chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép thuộc P0-5 |
| An toàn thông tin và an ninh mạng | Luật An toàn thông tin mạng 86/2015/QH13 về phân cấp độ hệ thống; Luật An ninh mạng 24/2018/QH14 và Nghị định 53/2022/NĐ-CP | Hệ thống bệnh viện bị đánh giá không đạt cấp độ, sự cố an ninh làm gián đoạn khám chữa bệnh | Thiết kế theo cấp độ phù hợp dữ liệu nhạy cảm, đánh giá chính thức khi triển khai thật, kế hoạch ứng phó sự cố |
| Hóa đơn điện tử và thuế | Quy định hóa đơn điện tử hiện hành của cơ quan thuế tại thời điểm triển khai | Hóa đơn không hợp lệ, sai lệch doanh thu viện phí | Kết nối nhà cung cấp hóa đơn điện tử được cấp phép thuộc P0-6, rà soát văn bản thuế khi ký hợp đồng |
| Mua sắm công và đấu thầu | Luật Đấu thầu 22/2023/QH15 khi khách hàng là cơ sở công lập | Hồ sơ chào hàng không đáp ứng yêu cầu kỹ thuật, thương hiệu và xuất xứ bị chất vấn | Hồ sơ kỹ thuật trung thực theo mục 3, không khai tính năng P1/P2 như đã có, chuẩn bị chứng cứ bản quyền phần mềm |
| Bản quyền mã nguồn và thư viện | Rà soát giấy phép của mã nguồn gốc, thư viện bên thứ ba và tài nguyên giao diện trước khi bán | Bán sản phẩm khi chưa rõ quyền phân phối, bị yêu cầu gỡ bỏ thành phần | Kiểm kê giấy phép, gỡ hoặc thay thành phần không rõ quyền, giữ hồ sơ nguồn gốc mã nguồn; việc này là điều kiện tiên quyết thương mại, không phải việc làm sau |
| Dữ liệu giả trình diễn | Quyết định ZZFAKE trong `docs/decisions-vn-group34.md` mục 7 | Dữ liệu giả lọt vào vận hành thật, báo cáo sai cho cơ quan quản lý | Đánh dấu ZZFAKE, kịch bản dọn sạch và kiểm tra số dòng bằng 0 thuộc tiêu chí ở mục 6 |

## 8. Mô hình kinh doanh gợi ý và điều kiện tiên quyết

Phần này chỉ nêu cấu trúc thương mại định tính, không nêu giá, không nêu quy
mô thị trường và không dự báo doanh thu.

1. **Bán theo dự án triển khai tại cơ sở:** phí bản quyền hoặc phí sử dụng,
   phí triển khai và đào tạo, phí bảo trì và hỗ trợ hằng năm. Phù hợp bệnh
   viện muốn dữ liệu nằm trong hạ tầng của mình.
2. **Thuê bao kèm vận hành:** nhà cung cấp vận hành hạ tầng và sao lưu, bệnh
   viện trả phí định kỳ. Chỉ áp dụng khi thỏa thuận xử lý dữ liệu cá nhân,
   vị trí lưu trữ và quyền truy cập được ký rõ theo mục 7.
3. **Thí điểm có giới hạn:** một khoa hoặc một luồng nghiệp vụ, tiêu chí UAT
   ký trước, điều kiện mở rộng và điều kiện dừng ghi trong hợp đồng. Không
   thí điểm miệng trên dữ liệu thật.
4. **Điều kiện tiên quyết trước khi chào hàng:** pháp nhân ký hợp đồng, hồ sơ
   bản quyền phần mềm, đội hỗ trợ có cam kết mức dịch vụ, mẫu hợp đồng có
   điều khoản dữ liệu, bảo mật, sao lưu, nghiệm thu và chấm dứt kèm bàn giao
   dữ liệu cho bệnh viện.
5. **Điều cấm khi chào hàng:** không khai thị phần hay khách hàng không có
   thật, không trình diễn dữ liệu giả như dữ liệu thật, không hứa tính năng
   P1/P2 trong phạm vi hợp đồng P0, không cam kết ngày vận hành khi bệnh viện
   chưa cung cấp dữ liệu, chứng thư số và nhân sự UAT.

## 9. Phê duyệt của senior và việc tiếp theo

Tôi, với vai trò senior rà soát kế hoạch, **tự phê duyệt** bản kế hoạch này
làm cơ sở xếp ưu tiên kinh doanh cho cổng quản trị bệnh viện:

- Phê duyệt cách phân nhóm P0, P1, P2 ở mục 4 và thứ tự giai đoạn ở mục 5;
  nhóm P0 là điều kiện để ký hợp đồng triển khai đầu tiên, không được cắt bỏ
  để chào giá thấp.
- Phê duyệt tiêu chí đo được ở mục 6 làm mẫu nghiệm thu; ngưỡng nào chưa đo
  trên dữ liệu thật thì ghi chưa đo.
- Phê duyệt danh mục rủi ro pháp lý ở mục 7 và yêu cầu rà soát lại văn bản
  còn hiệu lực tại thời điểm ký hợp đồng.
- Không phê duyệt việc bịa số liệu thị trường, sao chép giao diện hãng khác,
  trình diễn dữ liệu giả như dữ liệu thật, hoặc tuyên bố một cổng quản trị là
  hệ thống bệnh viện trọn gói.

Việc tiếp theo thuộc parent và người dùng quyết định: chọn cơ sở thí điểm,
xác nhận phạm vi hợp đồng đầu tiên và đồng ý thời điểm chuyển sang cổng tiếp
theo. Trong lúc chờ quyết định đó, công việc an toàn là hoàn thiện hồ sơ
trình diễn trung thực và chuẩn bị mẫu tài liệu P0 trong phạm vi cổng quản
trị, không tự ý mở rộng sang cổng khác.

Ký phê duyệt: **Senior — rà soát kế hoạch kinh doanh** · Ngày 29/12/2026 ·
Trạng thái: **ĐÃ PHÊ DUYỆT, dùng để xếp ưu tiên, chưa phải cam kết bán hàng**.
