# Nghiên cứu vòng 71 — web-base-web: hỗ trợ người dùng và bàn hỗ trợ nội bộ HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 71 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không tạo phiếu thật, không gửi dữ liệu người bệnh ra ngoài bệnh viện.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: cơ sở, từ điển, danh mục thuốc, danh mục thu phí, cấu hình toàn cục, quản trị người dùng |
| Nền mã nguồn | `01b95e5d2` |
| Nhánh nghiên cứu | `dot-r71-baseweb-research` (worktree `~/workspace/wt-r71-research`) |
| Chủ đề vòng này | Hỗ trợ người dùng và bàn hỗ trợ nội bộ HIS: báo sự cố ngay trong ngữ cảnh màn hình, phân loại theo tác động lâm sàng, cam kết thời gian phản hồi và xử lý, leo thang theo tầng, truyền thông sự cố lớn và kho tri thức tự phục vụ |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–70. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm
Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel, rà soát
quyền và tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn, phê duyệt hai người
(maker-checker), trùng bản ghi, hiệu năng và tìm không dấu, khóa API, phân cấp đa cơ sở,
mật khẩu và xác thực đa yếu tố. Các vòng đó trả lời hệ thống đúng và an toàn ra sao; vòng 71
trả lời câu hỏi vận hành còn trống: khi người dùng kẹt giữa ca trực thì báo cho ai, trong bao
lâu phải có người nhận, mức nào được đánh thức đội trực, và làm sao để lỗi lặp lại thành tri
thức thay vì thành cuộc gọi lặp lại. Đó là khoảng trống của vòng 71.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — tài liệu chính thức của cơ quan nhà nước, nhà cung cấp hoặc văn bản pháp luật:
  NHS England, Oracle, MEDITECH, InterSystems TrakCare, VNPT, FPT và pháp luật Việt Nam.
  Dùng để khẳng định mô hình cam kết dịch vụ và nghĩa vụ pháp lý.
- **Hạng B** — đơn vị đang vận hành hỗ trợ Epic, Oracle Health và MEDITECH cho bệnh viện thật,
  cùng văn bản mua sắm bảo trì của bệnh viện Việt Nam. Dùng cho cách vận hành thực tế, không
  dùng để khẳng định cam kết của nhà cung cấp gốc.
- **Hạng C** — phân tích và so sánh thứ cấp, gồm Viettel qua nguồn thứ cấp khi trang chính
  thức không công bố mô hình bàn hỗ trợ. Chỉ dùng làm gợi ý kiểm chứng.

Giới hạn trung thực: một truy vấn tìm kiếm riêng về Epic bị giới hạn tốc độ trong vòng này,
nên phần Epic chỉ dựa trên đơn vị hỗ trợ hạng B đang vận hành tầng một và tầng hai cho Epic
và MEDITECH, không khẳng định tính năng nội bộ của Epic. VNPT, Viettel và FPT không công bố
bảng cam kết thời gian xử lý phiếu hỗ trợ trong tài liệu tìm được; tài liệu này không bịa con
số của họ, chỉ ghi nhận mô hình bảo trì và triển khai đã có bằng chứng. Mọi ngưỡng phút và
giờ ở mục 5 và mục 7 là ngân sách nội bộ đề xuất cho OpenHIS, phải đo lại với nhân lực trực
thật của từng bệnh viện trước khi cam kết.

## 2. Hiện trạng cổng và khoảng trống thật

Đối chiếu mã nguồn tại nền `01b95e5d2`: cổng có màn hình cơ sở, từ điển, danh mục thuốc,
danh mục thu phí, cấu hình toàn cục, ứng dụng và quản trị người dùng, nhưng tìm trong `src`
không thấy phiếu hỗ trợ, bàn hỗ trợ, cam kết thời gian xử lý hay kho tri thức. Hệ quả thật:

1. **Người dùng kẹt không có đường báo ngay trong hệ thống.** Khi bảng báo lỗi tải dữ liệu
   hoặc biểu mẫu chặn lưu, màn hình chỉ hiện thông báo; người dùng phải tự tìm số điện thoại
   phòng công nghệ thông tin, chụp ảnh màn hình gửi qua kênh ngoài và mô tả lại từ đầu. Ngữ
   cảnh quý nhất — màn hình nào, cơ sở nào, vai trò nào, mã lỗi nào, lúc mấy giờ — bị mất
   hoặc phải gõ lại, và ảnh chụp gửi qua kênh ngoài dễ lộ dữ liệu người bệnh.
2. **Không có phân loại theo tác động lâm sàng.** Một lỗi chặn tiếp nhận cấp cứu và một câu
   hỏi cách lọc danh mục đang đi cùng một đường miệng. Không có mức nghiêm trọng tường minh
   thì đội hỗ trợ không biết việc nào phải bỏ mọi việc khác, việc nào chờ giờ hành chính.
3. **Không có đồng hồ cam kết và leo thang.** Chưa có thời gian xác nhận đã nhận, thời gian
   có cách làm tạm, thời gian xử lý xong, cũng chưa có quy tắc quá hạn thì leo thang lên ai.
   Sự cố lớn không có trang trạng thái chung, nên mỗi khoa gọi hỏi riêng và đội xử lý phải
   trả lời thay vì sửa.
4. **Tri thức xử lý không tích lũy.** Cùng một câu hỏi về danh mục, giá thu phí hay quyền
   người dùng có thể lặp lại mỗi ca trực vì câu trả lời nằm trong cuộc gọi cũ, không thành
   bài hướng dẫn tìm được và không thành số liệu để sửa gốc rễ.

Khoảng trống cốt lõi: cổng quản trị chưa có vòng khép kín từ báo sự cố tới tri thức. Vòng 71
đề xuất bàn hỗ trợ nội bộ gắn trong cổng, không sửa mã nguồn trong vòng này.

## 3. Đối chiếu sản phẩm thật tương tự

| Hệ thống | Bằng chứng công khai | Bài học rút ra cho web-base-web |
| --- | --- | --- |
| NHS England (hạng A) | Dịch vụ số của NHS công bố mức cam kết dịch vụ theo hạng: giờ hỗ trợ, độ sẵn sàng tối thiểu từ 98 đến 99,9 phần trăm, thời gian xử lý sự cố theo ưu tiên một đến năm; ưu tiên một ở hạng cao nhất là hai giờ, hỗ trợ hai mươi bốn giờ mỗi ngày, ba trăm sáu mươi lăm ngày mỗi năm | Cam kết phải công khai theo mức ưu tiên và giờ hỗ trợ, không hứa chung chung. Bệnh viện nhỏ chọn hạng vừa sức nhưng phải ghi rõ, thay vì ngầm hiểu hỗ trợ mọi lúc |
| Bàn hỗ trợ NHS qua đơn vị vận hành (hạng A cho tổ chức NHS, số liệu tự công bố) | Một điểm liên lạc duy nhất cho nhiều tổ chức, phân loại và ưu tiên ngay khi tiếp nhận, giải quyết ngay lần đầu khoảng 65 phần trăm, cổng ghi phiếu trực tuyến, theo dõi phiếu và báo cáo chỉ số | Điểm liên lạc duy nhất cộng phân loại tại cửa vào là nền; tỷ lệ giải quyết lần đầu là chỉ số phải đo, không phải khẩu hiệu |
| Oracle (hạng A) | Định nghĩa mức nghiêm trọng yêu cầu dịch vụ từ một đến bốn: mức một là mất dịch vụ hoàn toàn, công việc trọng yếu không thể tiếp tục, dữ liệu hỏng hoặc chức năng trọng yếu không dùng được; mức hai mất dịch vụ nghiêm trọng không có cách làm tạm chấp nhận được; mức ba bất tiện nhỏ; mức bốn hỏi thông tin, không ảnh hưởng vận hành. Mức một được hỗ trợ hai mươi bốn giờ khi khách hàng cùng tham gia xử lý | Thang bốn mức neo vào tác động vận hành và có hay không có cách làm tạm, không neo vào cảm xúc người báo. Mức cao nhất kéo theo nghĩa vụ hai phía: đội hỗ trợ trực và khoa báo sự cố cử người phối hợp |
| MEDITECH (hạng A) và đơn vị hỗ trợ MEDITECH (hạng B) | MEDITECH công bố đầu mối quản lý ngoài giờ và leo thang quanh đồng hồ; đơn vị hỗ trợ tầng một cộng cho MEDITECH ghi nhận hỗ trợ hai mươi bốn giờ, cổng tự tạo phiếu, đặt lại mật khẩu, hỗ trợ điều hướng quy trình, báo cáo để phòng ngừa sự cố, mục tiêu giải quyết ngay lần gọi từ 80 phần trăm | Ngoài giờ phải có tên người trực và đường leo thang thật, không chỉ hộp thư. Phần lớn phiếu là điều hướng và quyền truy cập, nên kho tri thức và hướng dẫn từng bước giảm tải thật |
| Epic qua đơn vị hỗ trợ (hạng B, truy vấn trực tiếp bị giới hạn tốc độ) | Đơn vị hỗ trợ tầng một và tầng hai cho Epic và MEDITECH vận hành trung tâm hỗ trợ: đặt lại mật khẩu, tiếp nhận yêu cầu, quản lý hàng đợi phiếu, khảo sát hài lòng, quy trình phục hồi dịch vụ; tầng hai xử lý sự cố hỏng và yêu cầu nâng cao bằng chuyên viên chứng nhận | Ba tầng rõ việc: tầng một tiếp nhận và giải quyết việc thường, tầng hai chuyên viên ứng dụng, tầng ba nhà cung cấp. Khảo sát hài lòng và phục hồi dịch vụ là một phần của quy trình, không phải việc phụ |
| TrakCare, InterSystems (hạng A) | Điều khoản sản phẩm định nghĩa cơ sở và cấp phép theo từng cơ sở, mô hình đa cơ sở cân bằng quy tắc tập trung với vận hành riêng từng nơi | Hàng đợi hỗ trợ lọc theo cơ sở và phân quyền theo cơ sở như vòng phân cấp đa cơ sở: cơ sở này không xem phiếu và ảnh chụp của cơ sở khác |
| VNPT HIS, Viettel HIS, FPT eHospital (Việt Nam) | VNPT và FPT công bố hệ thống theo quy định Bộ Y tế và Bảo hiểm xã hội, triển khai nhiều bệnh viện; bằng chứng hạng B từ bệnh viện Việt Nam cho thấy bảo trì phần mềm quản lý bệnh viện được mua theo gói dịch vụ có danh mục chức năng và yêu cầu đáp ứng văn bản ngành; Viettel qua nguồn thứ cấp mạnh về triển khai đồng bộ | Thị trường Việt Nam mua bảo trì theo gói, nhưng cam kết thời gian theo mức sự cố hiếm khi công khai. OpenHIS khác biệt bằng bảng cam kết đo được ngay trong cổng, dùng làm bằng chứng khi nghiệm thu gói bảo trì |

Điểm chung rút ra: hệ thống lớn không để hỗ trợ chạy bằng điện thoại và trí nhớ. Tất cả đều
có một điểm liên lạc, thang mức nghiêm trọng theo tác động, đồng hồ cam kết, leo thang theo
tầng và báo cáo xu hướng để sửa gốc rễ.

## 4. Pháp lý và quy định Việt Nam liên quan

- **Thông tư 13/2025/TT-BYT** hướng dẫn triển khai hồ sơ bệnh án điện tử, hiệu lực từ ngày
  21 tháng 7 năm 2025: cơ sở khám bệnh, chữa bệnh phải có giải pháp bảo mật, lưu trữ dự
  phòng, sẵn sàng phục hồi và truy xuất, tuân thủ pháp luật an toàn thông tin mạng, an ninh
  mạng và bảo vệ dữ liệu cá nhân. Hệ quả thiết kế: phiếu hỗ trợ là một phần của sẵn sàng
  phục hồi — sự cố chặn hồ sơ bệnh án điện tử phải có mức ưu tiên cao nhất, đường leo thang
  và ghi vết thời gian, không xử lý miệng không dấu vết.
- **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân, hiệu lực từ ngày 1 tháng 7 năm
  2023: dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm, biện pháp quản lý và kỹ thuật áp dụng
  suốt quá trình xử lý. Hệ quả: phiếu hỗ trợ mặc định không chứa dữ liệu người bệnh; ảnh
  chụp màn hình phải cảnh báo che thông tin, đính kèm bị giới hạn quyền xem theo cơ sở và
  vai trò, và việc gửi phiếu ra nhà cung cấp phải qua phê duyệt, không tự động đính kèm hồ sơ.
- **Luật An ninh mạng 2018 và Luật An toàn thông tin mạng 2015**: hệ thống thông tin của cơ
  sở y tế phải phòng chống truy cập trái phép, ghi nhật ký và ứng cứu sự cố. Hệ quả: phiếu
  nghi ngờ xâm nhập, tài khoản bị chiếm hoặc dữ liệu bị sửa bất thường phải vào luồng sự cố
  an ninh riêng, ưu tiên cao nhất, không xếp hàng cùng câu hỏi hướng dẫn sử dụng.
- **Thông tư 54/2017/TT-BYT** về bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám
  bệnh, chữa bệnh có nhóm tiêu chí quản trị hệ thống ngay từ mức đầu tiên. Hệ quả: báo cáo
  phiếu theo mức, thời gian xử lý và tỷ lệ đạt cam kết là bằng chứng quản trị đo được cho
  tiêu chí, thay cho khẳng định miệng khi đánh giá.

Kết luận pháp lý tự quyết định và ghi tại đây: pháp luật Việt Nam không ấn định thời gian
xử lý phiếu hỗ trợ, nhưng nghĩa vụ sẵn sàng phục hồi hồ sơ bệnh án điện tử, bảo vệ dữ liệu
cá nhân nhạy cảm và ứng cứu sự cố buộc OpenHIS phải có luồng hỗ trợ ghi vết, phân mức và
bảo vệ dữ liệu trong phiếu; các ngưỡng thời gian là quyết định vận hành của bệnh viện, ghi
tại mục 5, không chờ hỏi lại.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Báo sự cố ngay trong ngữ cảnh, không lộ dữ liệu người bệnh

1. **Nút báo sự cố trên mọi màn hình** mở biểu mẫu ngắn: loại việc gồm sự cố, yêu cầu hỗ trợ,
   câu hỏi hướng dẫn và đề xuất cải tiến; mô tả việc đang làm, kết quả mong đợi, mức ảnh
   hưởng tới khám chữa bệnh. Hệ thống tự gắn ngữ cảnh kỹ thuật: màn hình, cơ sở, vai trò,
   phiên bản, mã lỗi và thời điểm — không tự gắn hồ sơ người bệnh, không tự chụp màn hình.
2. **Cảnh báo dữ liệu nhạy cảm trước khi gửi**: nhắc không nhập tên, mã hồ sơ hay ảnh chụp
   có thông tin người bệnh; nếu buộc phải đính kèm, người gửi xác nhận đã che thông tin,
   tệp qua kiểm tra định dạng và dung lượng, chỉ đội hỗ trợ được phân công mới xem được.
3. **Gợi ý tự phục vụ trước khi tạo phiếu**: khi người dùng gõ tiêu đề, hiện tối đa ba bài
   hướng dẫn khớp nhất từ kho tri thức; người dùng vẫn tạo phiếu được ngay, gợi ý không chặn
   đường báo sự cố, nhất là khi đang cấp cứu.

### 5.2. Thang mức nghiêm trọng theo tác động lâm sàng

| Mức | Định nghĩa neo tác động | Xác nhận đã nhận | Cách làm tạm hoặc xử lý |
| --- | --- | --- | --- |
| Mức 1 — dừng khám chữa bệnh | Không tiếp nhận, không mở hồ sơ, không kê đơn hoặc không thanh toán được trên diện rộng; nghi ngờ xâm nhập hoặc hỏng dữ liệu | 15 phút, mọi giờ | Cách làm tạm trong 1 giờ, cập nhật mỗi 30 phút tới khi khôi phục |
| Mức 2 — suy giảm nghiêm trọng | Một khoa hoặc một chức năng trọng yếu không dùng được, không có cách làm tạm chấp nhận được | 30 phút trong giờ trực | Cách làm tạm trong 4 giờ |
| Mức 3 — bất tiện nhỏ | Có cách làm tạm, một người hoặc một màn hình bị ảnh hưởng | 4 giờ làm việc | Xử lý trong 2 ngày làm việc |
| Mức 4 — hỏi và đề xuất | Câu hỏi hướng dẫn, đề xuất cải tiến, không ảnh hưởng vận hành | 1 ngày làm việc | Trả lời hoặc đưa vào kế hoạch trong 5 ngày làm việc |

Người báo chọn mức ảnh hưởng bằng ngôn ngữ nghiệp vụ, đội hỗ trợ xác nhận hoặc điều chỉnh
mức kèm lý do ghi trong phiếu; hạ mức một chiều không lý do bị cấm. Đồng hồ cam kết dừng khi
chờ người báo bổ sung thông tin và hiện rõ trạng thái chờ, tránh gian lận chỉ số.

### 5.3. Hàng đợi, leo thang và truyền thông sự cố lớn

- **Một hàng đợi duy nhất** lọc theo cơ sở, mức, trạng thái và người phụ trách; phiếu chưa có
  người nhận quá nửa thời gian xác nhận tự cảnh báo trưởng ca, quá hạn cam kết tự leo thang
  lên tầng trên và ghi nhật ký kiểm toán.
- **Ba tầng rõ việc**: tầng một tiếp nhận, phân loại, hướng dẫn và việc thường; tầng hai
  chuyên viên ứng dụng và quản trị dữ liệu nền; tầng ba nhà cung cấp hoặc đội phát triển.
  Chuyển tầng giữ nguyên một mã phiếu và toàn bộ lịch sử, người báo không phải kể lại.
- **Sự cố lớn có trang trạng thái chung** trong cổng: phạm vi ảnh hưởng, cách làm tạm chính
  thức, thời điểm cập nhật tiếp theo; các phiếu trùng nguyên nhân được gắn vào sự cố lớn
  thay vì xử lý rời, giảm cuộc gọi hỏi trùng cho đội đang sửa.
- **Đóng phiếu hai phía**: đội hỗ trợ ghi nguyên nhân, cách xử lý và bài hướng dẫn liên quan;
  người báo xác nhận đã dùng được hoặc mở lại trong 5 ngày làm việc; khảo sát hài lòng một
  câu hỏi, không bắt buộc.

### 5.4. Bố cục màn hình mẫu 3 và kho tri thức

Giữ nguyên mẫu 3: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội
dung toàn màn hình, nền trắng trong, một màu xanh duy nhất, bảng và chữ là chính, không thẻ
nhiều màu, không chuyển sắc. Bốn màn hình đề xuất:

- **Phiếu của tôi**: bảng toàn màn hình gồm mã phiếu, mức có nhãn chữ, trạng thái, người phụ
  trách, hạn cam kết còn lại; tạo phiếu mới và bổ sung thông tin ngay trong bảng chi tiết.
- **Hàng đợi hỗ trợ**: bảng cho đội trực, sắp xếp mặc định theo mức và hạn còn lại, lọc chỉ
  sắp quá hạn, nhận phiếu và chuyển tầng bằng thao tác rõ ràng có xác nhận.
- **Báo cáo cam kết dịch vụ**: theo tháng, cơ sở và mức: số phiếu, tỷ lệ xác nhận đúng hạn,
  tỷ lệ xử lý đúng hạn, tỷ lệ giải quyết lần đầu, chủ đề lặp nhiều nhất; xuất báo cáo cho
  ban giám đốc và nghiệm thu gói bảo trì.
- **Kho tri thức**: bài hướng dẫn tiếng Việt có dấu theo màn hình và nghiệp vụ, tìm được cả
  khi gõ không dấu, mỗi bài ghi phiên bản áp dụng và ngày rà soát; phiếu đóng có thể sinh
  bản nháp bài hướng dẫn để tầng hai duyệt trước khi công bố.

Mọi chữ hiển thị tiếng Việt có dấu đầy đủ; nhãn mức và trạng thái không dựa riêng vào màu,
luôn có chữ; vùng chạm tối thiểu 44 điểm ảnh; dùng được bằng bàn phím và trình đọc màn hình.

### 5.5. Phân quyền và kiểm soát

Người dùng chỉ xem phiếu của mình; trưởng khoa xem phiếu của khoa; đội hỗ trợ xem theo cơ sở
được phân công; quản trị toàn hệ thống xem báo cáo tổng hợp, không mặc định xem đính kèm.
Mọi đổi mức, chuyển tầng, leo thang, đóng và mở lại ghi nhật ký kiểm toán. Phiếu chứa đính
kèm nhạy cảm có thời hạn lưu trữ và xóa theo lịch, báo cáo chỉ giữ số liệu tổng hợp.

## 6. Mẫu áp dụng và loại bỏ

### 6.1. Áp dụng

- Cam kết dịch vụ công khai theo mức ưu tiên và giờ hỗ trợ như NHS England: bệnh viện chọn
  mức vừa sức nhưng ghi rõ và đo được.
- Thang mức nghiêm trọng bốn mức neo tác động và cách làm tạm như Oracle: mức một dành cho
  dừng vận hành trọng yếu và hỏng dữ liệu, không dùng cho việc thường.
- Một điểm liên lạc, phân loại tại cửa vào và đo tỷ lệ giải quyết lần đầu như bàn hỗ trợ NHS.
- Đầu mối ngoài giờ có tên người trực và leo thang quanh đồng hồ như MEDITECH; ba tầng hỗ
  trợ và khảo sát hài lòng như đơn vị vận hành Epic và MEDITECH.
- Hàng đợi và đính kèm phân quyền theo cơ sở như mô hình đa cơ sở của TrakCare; báo cáo cam
  kết làm bằng chứng nghiệm thu bảo trì như thực tế mua sắm tại Việt Nam.

### 6.2. Loại bỏ

- Báo sự cố qua kênh nhắn tin cá nhân và ảnh chụp màn hình không che dữ liệu: lộ dữ liệu cá
  nhân nhạy cảm, mất ngữ cảnh, không đo được.
- Mọi phiếu đều ghi khẩn cấp: lạm phát mức một làm đội trực tê liệt và mức thật bị chôn.
- Đóng phiếu một phía khi đội hỗ trợ thấy xong: người báo chưa dùng được vẫn bị tính đã xử lý.
- Đồng hồ cam kết chạy cả khi chờ người báo bổ sung, hoặc dừng vô hạn không hiện trạng thái:
  cả hai đều làm sai chỉ số.
- Tự động đính kèm hồ sơ người bệnh hoặc ảnh chụp toàn màn hình vào phiếu: tiện cho kỹ thuật
  nhưng vi phạm nguyên tắc tối thiểu dữ liệu.
- Đánh dấu mức và trạng thái chỉ bằng màu: phải có nhãn chữ, không dựa riêng vào màu.

## 7. Đề xuất P0–P2 đo được

### P0 — đường báo sự cố an toàn và thang mức dùng được ngay

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P0-1 | Nút báo sự cố trong ngữ cảnh trên mọi màn hình quản trị, tự gắn màn hình, cơ sở, vai trò, phiên bản, mã lỗi, không tự gắn dữ liệu người bệnh | Tạo phiếu mẫu từ 5 màn hình: 100 phần trăm phiếu đủ ngữ cảnh kỹ thuật, 0 phiếu chứa mã hồ sơ hoặc tên người bệnh tự động |
| P0-2 | Thang mức một đến bốn theo tác động lâm sàng, người báo chọn bằng ngôn ngữ nghiệp vụ, đội hỗ trợ đổi mức phải ghi lý do | Kịch bản mẫu 12 tình huống: phân mức đúng ít nhất 11 trên 12, 0 lần hạ mức không lý do lọt qua |
| P0-3 | Cảnh báo dữ liệu nhạy cảm và xác nhận đã che thông tin trước khi đính kèm, đính kèm chỉ đội được phân công xem được | Thử đính kèm chưa xác nhận bị chặn; tài khoản ngoài cơ sở mở đính kèm bị chặn 100 phần trăm |
| P0-4 | Màn hình phiếu của tôi và hàng đợi hỗ trợ theo mẫu 3 | Kiểm tra trực tiếp trên web thật ở máy tính và di động: đọc được mức và trạng thái không cần màu, không tràn ngang, vùng chạm tối thiểu 44 điểm ảnh |

### P1 — đồng hồ cam kết, leo thang và sự cố lớn

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P1-1 | Đồng hồ xác nhận và xử lý theo mức, dừng khi chờ người báo, hiện hạn còn lại trong hàng đợi | Phiếu mẫu từng mức: cảnh báo ở nửa hạn và leo thang khi quá hạn đúng 100 phần trăm, chênh lệch đồng hồ 0 phút so với nhật ký |
| P1-2 | Ba tầng hỗ trợ trên một mã phiếu, chuyển tầng giữ lịch sử, người báo không kể lại | Chuyển phiếu mẫu qua ba tầng: lịch sử đủ, số lần người báo phải nhập lại thông tin bằng 0 |
| P1-3 | Trang trạng thái sự cố lớn và gắn phiếu trùng nguyên nhân | Diễn tập sự cố lớn: trang trạng thái cập nhật trong 15 phút từ khi tuyên bố, phiếu trùng gắn đúng, không phiếu nào xử lý rời |
| P1-4 | Đóng phiếu hai phía, mở lại trong 5 ngày làm việc, khảo sát hài lòng một câu hỏi | Phiếu chưa người báo xác nhận không tính đã đóng trong báo cáo; mở lại giữ nguyên mã và lịch sử |

### P2 — tri thức và cải tiến gốc rễ

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P2-1 | Kho tri thức tìm không dấu, gợi ý tối đa ba bài khi tạo phiếu, bài ghi phiên bản và ngày rà soát | Bộ câu hỏi mẫu 30 câu: gợi ý đúng bài trong ba kết quả đầu ít nhất 80 phần trăm, 0 bài quá hạn rà soát chưa gắn cờ |
| P2-2 | Báo cáo cam kết dịch vụ theo tháng, cơ sở và mức, gồm tỷ lệ giải quyết lần đầu và chủ đề lặp | Số liệu khớp truy vấn gốc, chênh lệch 0 dòng; báo cáo tháng xuất được cho ban giám đốc |
| P2-3 | Rà soát vấn đề lặp hằng tháng: chủ đề phiếu nhiều nhất thành việc sửa gốc rễ hoặc bài hướng dẫn | Mỗi tháng ít nhất một chủ đề lặp có quyết định xử lý ghi rõ; tỷ lệ phiếu lặp cùng chủ đề giảm sau hai quý |

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- Vòng 71 không sửa mã nguồn, không tạo phiếu thật, không cam kết thay bệnh viện bất kỳ thời
  gian xử lý nào; ngưỡng ở mục 5.2 chờ bệnh viện đối chiếu nhân lực trực thật.
- Cam kết mức một mười lăm phút chỉ thật khi có người trực có tên và đường đánh thức ngoài
  giờ; công bố cam kết không có người trực là hứa suông, tệ hơn cam kết thấp mà giữ được.
- Bàn hỗ trợ không thay thế quy trình sự cố y khoa và an toàn người bệnh: sự cố ảnh hưởng
  người bệnh đi song song luồng báo cáo sự cố y khoa của bệnh viện, phiếu hỗ trợ chỉ lo khôi
  phục hệ thống và ghi vết kỹ thuật.
- Không suy diễn năng lực nội bộ của Epic, VNPT, Viettel và FPT ngoài bằng chứng đã phân
  hạng; khi thực thi phải kiểm chứng trên hệ thống của mình bằng phiếu mẫu đánh dấu rõ ràng,
  dữ liệu thật chỉ nhập khi vận hành thật.

## 9. Phê duyệt cấu trúc của senior

Senior tự duyệt cấu trúc vòng 71 và ghi rõ tại đây theo quy trình đã chốt, không chờ hỏi lại:
chủ đề hỗ trợ người dùng và bàn hỗ trợ nội bộ HIS được phê duyệt làm hướng thiết kế cho
web-base-web; thang mức nghiêm trọng bốn mức ở mục 5.2 và đồng hồ cam kết ở mục 5.3 là bản
chốt để vòng thực thi bám theo, thay đổi phải ghi quyết định mới. Mẫu 3 giữ nguyên không
đổi: một xanh `#003087`, menu ngang, không thanh bên, toàn màn hình, trắng trong và nghiêm
túc. Thứ tự thực thi P0 trước P1 trước P2; không công bố cam kết thời gian trước khi P0-2
đạt đo lường và bệnh viện xác nhận người trực mức một, vì cam kết không người trực phá niềm
tin nhanh hơn không cam kết. Phê duyệt này là phê duyệt cấu trúc và hướng đi, không phải
tuyên bố tính năng đã xong; tính năng chỉ được coi là xong khi vòng thực thi kiểm tra trực
tiếp trên web thật bằng phiếu mẫu và báo cáo cam kết khớp dữ liệu gốc.

## 10. Nguồn tham khảo

### Hạng A — chính thức

- NHS England, mức cam kết dịch vụ, độ sẵn sàng và thời gian xử lý theo ưu tiên: https://digital.nhs.uk/services/reference-guide
- Bàn hỗ trợ NHS, một điểm liên lạc, phân loại và giải quyết lần đầu: http://www.this.nhs.uk/our-services/it-operational-support-services/service-desk
- Oracle, định nghĩa mức nghiêm trọng yêu cầu dịch vụ một đến bốn: https://docs.oracle.com/cd/F88234_01/docs.90/IDIH%20Release%20Notes/severity-definitions.html
- Oracle, trạng thái và mức nghiêm trọng yêu cầu dịch vụ: https://docs.oracle.com/cd/E74665_01/MOSCS/srhome.htm
- MEDITECH, đầu mối quản lý ngoài giờ và leo thang: https://home.meditech.com/en/d/customerservicearticles/otherfiles/meditechoffhoursmanagement.pdf
- InterSystems TrakCare, điều khoản sản phẩm và định nghĩa cơ sở: https://www.intersystems.com/Product-Terms-TrakCare-Facility-User
- VNPT, VNPT HIS theo quy định Bộ Y tế và Bảo hiểm xã hội, nhiều tuyến: https://vnpt.vn/tu-van/vnpt-his-%E2%80%9Cbenh-vien-thong-minh%E2%80%9D-thoi-4-0.html
- FPT, hệ sinh thái y tế số và FPT.eHospital tại nhiều bệnh viện: https://fpt-is.com/en/medical-healthcare/
- Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, toàn văn: https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf

### Hạng B — đơn vị vận hành hỗ trợ và văn bản bệnh viện Việt Nam

- Tegria, hỗ trợ ứng dụng Epic và MEDITECH tầng một tới tầng ba: https://www.tegria.com/resources/thought-leadership/epic-and-meditech-application-support-services/
- Med Tech Solutions, bàn hỗ trợ tầng một cộng cho MEDITECH, cổng tự tạo phiếu: https://medtechsolutions.com/service-desk/meditech-help-desk/
- Med Tech Solutions, bàn hỗ trợ hồ sơ sức khỏe điện tử và giải quyết lần đầu: https://medtechsolutions.com/service-desk/
- Bệnh viện Đa khoa khu vực Cai Lậy, yêu cầu báo giá bảo trì FPT.eHospital: https://bvdkkvcailay.vn/Media/files/06_1%201821%20VV%20YEU%20CAU%20BAO%20GIA%20BAO%20TRI%20PHAN%20MEM%20QUAN%20LY%20BENH%20VIEN%20FPT_EHOSPITAL%20-%20LAN%202_signed.pdf
- Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân, toàn văn đăng lại: https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Nghi-dinh-13-2023-ND-CP-bao-ve-du-lieu-ca-nhan-465185.aspx

### Hạng C — phân tích và so sánh thứ cấp

- So sánh bàn hỗ trợ, bàn dịch vụ và hỗ trợ hồ sơ sức khỏe điện tử theo cam kết thời gian: https://staffingly.com/insights/blog/helpdesk-vs-service-desk-vs-ehr-support-sla/
- So sánh dịch vụ hỗ trợ hồ sơ sức khỏe điện tử gồm Epic và MEDITECH: https://statpit.com/service/ehr-support/
- VNPT, Viettel và FPT trong ứng dụng công nghệ thông tin y tế tại Việt Nam: https://www.tinnhanhchungkhoan.vn/vnpt-viettel-va-fpt-nhay-vao-cuoc-dua-moi-post111084.html
- So sánh phần mềm quản lý bệnh viện tại Việt Nam gồm Viettel HIS, FPT eHospital, VNPT HIS: https://medicrm.vn/tin-tuc/phan-mem-quan-ly-benh-vien-his/
