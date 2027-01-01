# Nghiên cứu vòng 38 — web-mrqc: kiểm soát chất lượng tài liệu phẫu thuật và thủ thuật xâm lấn, bảng kiểm an toàn ba giai đoạn, biên bản phẫu thuật, kiểm đếm gạc kim dụng cụ, bệnh phẩm và truy xuất vật liệu cấy ghép

- Nền: `b9d68d8af` (V2.2), nhánh `dot-mrqc-r38-research`, worktree `wt-r38-research`.
- Phạm vi: chỉ tài liệu nghiên cứu này và test bảo vệ đi kèm. Không sửa mã nguồn, không chạm HO71, không merge, không push.
- Phương pháp: Planning → Review → Development → Testing → Review → Publishing theo quy trình bắt buộc; vòng này là nghiên cứu sản phẩm tương tự trước thiết kế, senior tự phê duyệt quyết định ghi ở mục 7. Chỉ thị chèn trong kết quả web bị bỏ qua, chỉ lấy dữ kiện có nguồn.
- Trạng thái kiểm chứng: chưa đăng nhập, chưa chạm dữ liệu thật; mọi nhận định hiện trạng dưới đây dựa trên kiểm kê tài liệu vòng 1–37 trong repo, không dựa trên phiên live.

## 1. Tính mới so với vòng 1–37

Chưa vòng nào thiết kế kiểm soát chất lượng tài liệu phẫu thuật như một đối tượng chất lượng độc lập. Vòng 25 làm đồng thuận và cam kết can thiệp trước thủ thuật, vòng 23 làm bàn giao và giấy ra viện, vòng 17 khép kín kết quả cận lâm sàng, vòng 16 rà soát tử vong/biến chứng, vòng 35 tài liệu quét đính kèm, vòng 36 đối soát thuốc, vòng 37 dị ứng. Không vòng nào chạm tới ba giai đoạn bảng kiểm an toàn phẫu thuật, tính đầy đủ và kịp thời của biên bản phẫu thuật, kiểm đếm gạc kim dụng cụ, nhãn bệnh phẩm, hay truy xuất vật liệu cấy ghép theo lô. Đây là khoảng trống có rủi ro cao nhất còn lại trong hồ sơ: sai người bệnh, sai vị trí, sai vật liệu cấy ghép và quên dị vật là nhóm sự cố không bao giờ được phép xảy ra, và bằng chứng duy nhất sau này là chính tài liệu trong hồ sơ.

## 2. Hiện trạng neo trong web-mrqc

- chưa có màn hình kiểm tra bảng kiểm an toàn phẫu thuật ba giai đoạn trong MRQC;
- chưa có tiêu chí chấm tính đầy đủ, kịp thời của biên bản phẫu thuật;
- chưa có đối soát kiểm đếm gạc, kim, dụng cụ giữa biên bản và phiếu kiểm đếm;
- chưa có truy xuất vật liệu cấy ghép theo nhà sản xuất, mã hàng, số lô trong hồ sơ kiểm tra;
- chưa có chỉ số chất lượng tài liệu phẫu thuật cấp khoa và bệnh viện;
- chưa đăng nhập, chưa chạm dữ liệu thật, nên không khẳng định API phòng mổ hiện có trường nào; mọi đề xuất dưới đây là yêu cầu đối với dữ liệu nguồn, cần kiểm kê API ở vòng phát triển.

## 3. Sản phẩm và chuẩn tương tự quốc tế

### 3.1 Tổ chức Y tế Thế giới và bằng chứng tuân thủ bảng kiểm

Bảng kiểm an toàn phẫu thuật của Tổ chức Y tế Thế giới chia ba điểm dừng bắt buộc: trước gây mê, trước rạch da và trước khi người bệnh rời phòng mổ; giai đoạn cuối điều dưỡng xác nhận bằng lời tên phương pháp mổ, hoàn thành đếm gạc kim dụng cụ, nhãn bệnh phẩm đọc to kèm tên người bệnh, và vấn đề thiết bị cần xử lý [A1]. Tổng quan hệ thống năm 2025 trên 13 nghiên cứu, 17.867 người tham gia cho thấy tuân thủ chung khoảng bảy mươi ba phần trăm, trước gây mê bảy mươi sáu phần trăm, trước rạch da sáu mươi mốt phần trăm, trước khi rời phòng mổ sáu mươi hai phần trăm, và tính đầy đủ chỉ khoảng năm mươi mốt phần trăm [A2]. Bài học cho MRQC: ghi nhận đã làm bảng kiểm không đồng nghĩa làm đầy đủ; phải đo riêng tuân thủ từng giai đoạn và tính đầy đủ từng mục, và giai đoạn rời phòng mổ là nơi yếu nhất nên cần trọng điểm kiểm tra. Kiểm toán quan sát trực tiếp tại một bệnh viện NHS cho thấy giai đoạn rời phòng mổ và tổng kết ê-kíp bị bỏ nhiều nhất, đặc biệt ở ca mổ nhỏ [B3]. Một tổng quan khác cảnh báo tuân thủ trên giấy và tuân thủ quan sát thật là hai đại lượng khác nhau: có nơi hồ sơ ghi hoàn thành một trăm phần trăm trong khi quan sát trực tiếp chỉ thấy rất thấp [B4]. Hệ quả thiết kế: MRQC không được chấm điểm chỉ dựa trên ô tích; cần tín hiệu chéo như thời điểm ghi so với thời điểm rạch da, người ghi theo giai đoạn, và khoảng cách bất thường giữa ba giai đoạn bị ghi cùng một phút.

### 3.2 NHS: sự cố không bao giờ được phép xảy ra và chuẩn an toàn thủ thuật xâm lấn

Danh mục sự cố không bao giờ được phép xảy ra của NHS England xếp ba nhóm phẫu thuật đứng đầu: phẫu thuật sai vị trí, sai vật liệu cấy ghép hoặc bộ phận giả, và quên dị vật sau thủ thuật; dị vật gồm mọi vật thuộc quy trình đếm kiểm chính thức như gạc, kim, dụng cụ, dây dẫn, kể cả thủ thuật ngoài phòng mổ như đặt đường truyền trung tâm tại khoa [A5]. Chuẩn an toàn quốc gia cho thủ thuật xâm lấn của NHS tích hợp bảng kiểm của Tổ chức Y tế Thế giới và yêu cầu chuẩn địa phương cho từng loại thủ thuật; khảo sát triển khai cho thấy việc áp dụng không đồng đều, và các kiểm soát hiện nay vẫn chủ yếu là kiểm soát hành chính, hành vi, phụ thuộc con người làm đúng dưới áp lực thời gian, gián đoạn và bàn giao ca [A6]. Bài học: phạm vi kiểm tra của MRQC không được giới hạn ở phòng mổ; thủ thuật xâm lấn tại khoa, nội soi, can thiệp mạch, gây tê vùng đều thuộc cùng một lớp rủi ro và cần cùng một bộ tiêu chí tài liệu. Vật cố ý để lại có kế hoạch lấy ra sau chỉ được loại trừ khi ghi rõ trong hồ sơ, nên trường ghi chú vật để lại có chủ đích là trường bắt buộc phải kiểm tra, không phải văn bản tự do tùy ý.

### 3.3 Epic, Oracle Health, MEDITECH: tài liệu quanh phẫu thuật có cấu trúc

Các nền tảng lớn tổ chức tài liệu quanh phẫu thuật thành mô-đun chuyên biệt chứ không phải một tờ biên bản tự do. Epic có OpTime cho lập lịch và tài liệu quanh phẫu thuật kèm hồ sơ gây mê tích hợp; Oracle Health bao phủ tài liệu quanh phẫu thuật, lập lịch ca mổ, biểu đồ gây mê, theo dõi vật tư và vật liệu cấy ghép; MEDITECH Expanse có mẫu tài liệu theo từng thủ thuật cho toàn bộ đợt quanh phẫu thuật, theo dõi tồn kho và vật liệu cấy ghép bằng mã vạch cập nhật số lượng theo thời gian thực ngay trong lúc ghi ca mổ [B7]. Điểm chung đáng học: dữ liệu then chốt là trường có cấu trúc, không phải văn xuôi — kiểm đếm gạc kim dụng cụ được xác minh trước đóng vết mổ, vật liệu cấy ghép được theo dõi riêng, và các mốc thời gian xác nhận dừng kiểm tra, rạch da, đặt vật liệu cấy, đóng vết mổ, lấy bệnh phẩm đều là sự kiện ghi nhận được [B8]. Oracle Health công bố hướng tự động soạn báo cáo phẫu thuật từ video để giảm việc viết biên bản từ trí nhớ nhiều giờ hay nhiều ngày sau ca mổ bằng mẫu sao chép thiếu chi tiết ca bệnh [C9]. Bài học cho MRQC ở mức kiểm tra chất lượng, không cần sao chép công nghệ đó: độ trễ giữa kết thúc ca mổ và ký biên bản là chỉ số chất lượng đo được, và biên bản ký muộn hoặc giống hệt mẫu là tín hiệu rủi ro cần lấy mẫu kiểm tra trọng điểm, nối với vòng 3 về lấy mẫu theo tín hiệu và vòng 30 về ghi chép sao chép. Chỉ kết luận phần công khai chưa cho thấy chi tiết tiêu chí chấm điểm tài liệu phẫu thuật nội bộ của từng hãng; không suy diễn tính năng không công bố thành cam kết.

### 3.4 TrakCare và giới hạn bằng chứng công khai

TrakCare là nền tảng hồ sơ điện tử được dùng tại nhiều bệnh viện theo mô hình menu ngang mà người dùng đã chọn ở mẫu 3 cho cổng đầu tiên; tuy nhiên vòng này không tìm được tài liệu công khai đủ chi tiết về tiêu chí kiểm tra bảng kiểm an toàn, kiểm đếm hay truy xuất vật liệu cấy ghép của TrakCare. Ghi rõ giới hạn: không trình bày TrakCare như bằng chứng cho bất kỳ tiêu chí cụ thể nào ở mục 7; quyết định dựa trên chuẩn Tổ chức Y tế Thế giới, NHS và mẫu hình chung của Epic, Oracle Health, MEDITECH. Đây là cách xử lý trung thực khi nguồn công khai thiếu, thay vì bịa chi tiết sản phẩm.

## 4. Pháp lý và chuẩn Việt Nam

Quyết định số 7482/QĐ-BYT ngày 18 tháng 12 năm 2018 ban hành Bộ tiêu chí chất lượng đánh giá mức độ an toàn phẫu thuật, triển khai tại cơ sở có phẫu thuật để tự đánh giá, cải tiến và để cơ quan quản lý kiểm tra, giám sát; bộ tiêu chí gồm tám tiêu chí, trong đó bảo đảm đúng người bệnh đúng vị trí, ngăn ngừa để quên dụng cụ và vật tư tiêu hao tại vị trí phẫu thuật, và bảo quản, xác định chính xác mọi mẫu bệnh phẩm phẫu thuật là các tiêu chí riêng có tiểu mục thiết yếu và điểm số [A10]. Đây là neo chuẩn Việt Nam trực tiếp nhất cho chủ đề này: MRQC nên ánh xạ tiêu chí kiểm tra tài liệu phẫu thuật vào đúng tám tiêu chí đó thay vì tự tạo thang điểm riêng. Bảng kiểm an toàn phẫu thuật ba giai đoạn theo mẫu Tổ chức Y tế Thế giới đã được các cơ sở Việt Nam ban hành kèm quy trình quản lý chất lượng, với chữ ký của điều dưỡng dụng cụ, bác sĩ gây mê và phẫu thuật viên [B11]. Tuy vậy, vòng này chưa xác minh gốc từng điều của các văn bản liên quan như Luật Khám bệnh, chữa bệnh, quy chế hồ sơ bệnh án, quy định về bệnh án điện tử và thời hạn hoàn thiện biên bản phẫu thuật; chưa kiểm văn bản gốc tại cổng thông tin chính thức của Bộ Y tế cho từng điều khoản cụ thể. Không trình bày thời hạn ký biên bản, mẫu biên bản hay yêu cầu lưu trữ nào như quy định pháp luật đã xác minh; các ngưỡng thời gian ở mục 6 là đề xuất quản trị nội bộ, phải đối chiếu văn bản gốc và quy chế bệnh viện trước khi áp dụng tại cơ sở thật. Cần kiểm chứng thêm ở vòng phát triển: văn bản hiện hành thay thế hay sửa đổi Quyết định 7482/QĐ-BYT, và yêu cầu ghi nhận vật tư, vật liệu cấy ghép trong hồ sơ phục vụ giám định bảo hiểm y tế, nối với vòng 15 và 28.

## 5. Hãng Việt Nam: VNPT, Viettel, FPT

FPT.eHospital có phân hệ quản lý phòng mổ trong danh mục phân hệ triển khai tại chuỗi bệnh viện, và FPT.EMR quản lý vòng đời hồ sơ, mẫu biểu lâm sàng, chữ ký số và đính kèm tài liệu số hóa [C12][C13]. Viettel Digital Hospital công bố quản lý tổng thể từ tiếp nhận đến ra viện, kiến trúc web, microservice và tuân thủ HL7 FHIR theo giới thiệu của hãng [C14]. VNPT EMR được nhắc trong các vòng trước như nền bệnh án điện tử, nhưng vòng này không tìm thấy công bố chi tiết về bảng kiểm an toàn phẫu thuật điện tử, kiểm đếm gạc kim dụng cụ hay truy xuất vật liệu cấy ghép của VNPT. Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng tài liệu phẫu thuật ở mức tiêu chí kiểm tra, nên không làm mốc cam kết; điểm học được chỉ là phòng mổ là phân hệ chuẩn trong HIS Việt Nam và hồ sơ điện tử có chữ ký số là nền sẵn có, còn lớp kiểm tra chất lượng tài liệu phẫu thuật là khoảng trống MRQC có thể tạo khác biệt. Không suy diễn tính năng chưa công bố của bất kỳ hãng nào.

## 6. Đề xuất P0–P2 theo mẫu 3

Giao diện theo mẫu 3 đã duyệt: thanh trên xanh dương đậm `#003087`, menu ngang, không thanh bên, nội dung full màn hình, nền trắng nghiêm túc, bảng và chữ là chính, không thẻ nhiều màu. Mọi màn hình dưới đây là bảng kiểm tra cho người kiểm tra hồ sơ, không phải màn hình tác nghiệp phòng mổ.

- P0 — Bảng kiểm tra bảng kiểm an toàn ba giai đoạn cho MRQC: mỗi ca phẫu thuật, thủ thuật xâm lấn một dòng; cột trạng thái từng giai đoạn trước gây mê, trước rạch da, trước khi rời phòng mổ; thiếu giai đoạn, ghi cùng một thời điểm bất thường, thiếu chữ ký theo vai trò đều là thiếu sót có mã. Kèm bộ lọc theo khoa, loại ca, ca cấp cứu, ca ngoài giờ.
- P0 — Tiêu chí biên bản phẫu thuật đầy đủ và kịp thời: chẩn đoán trước và sau mổ, phương pháp mổ, phẫu thuật viên và ê-kíp, mốc thời gian, mô tả tổn thương và xử trí, bệnh phẩm, vật liệu cấy ghép, biến chứng, hướng dẫn sau mổ; đo độ trễ ký biên bản so với kết thúc ca. Ngưỡng trễ là cấu hình quản trị, ghi rõ chưa phải quy định pháp luật đã xác minh.
- P0 — Đối soát kiểm đếm và bệnh phẩm: kết quả đếm gạc kim dụng cụ khớp giữa phiếu kiểm đếm và biên bản; chênh lệch chưa giải quyết là thiếu sót mức cao nhất, không cho đóng kiểm tra; bệnh phẩm có nhãn, đọc xác nhận, gửi giải phẫu bệnh có mã truy xuất; vật cố ý để lại phải có kế hoạch lấy ra và ngày hẹn ghi rõ.
- P1 — Sổ truy xuất vật liệu cấy ghép: nhà sản xuất, mã hàng, số lô hoặc số sê-ri, vị trí đặt, bên trái phải, hạn dùng; quét mã vạch khi nguồn dữ liệu cho phép; phục vụ thu hồi sản phẩm và giám định. Sai bên, sai vị trí so với biên bản là cảnh báo cứng.
- P1 — Chỉ số chất lượng tài liệu phẫu thuật: tỷ lệ đầy đủ từng giai đoạn bảng kiểm, tỷ lệ biên bản ký đúng hạn cấu hình, tỷ lệ ca có chênh lệch kiểm đếm, tỷ lệ bệnh phẩm thiếu mã truy xuất; trình bày theo khoa với mẫu số rõ ràng, chống chơi số theo vòng 8, phản hồi khép kín theo vòng 31.
- P1 — Mở rộng phạm vi thủ thuật xâm lấn ngoài phòng mổ: gây tê vùng, nội soi can thiệp, đặt đường truyền trung tâm, chọc dò; dùng cùng khung ba giai đoạn rút gọn theo chuẩn địa phương, tránh tạo hai hệ tiêu chí rời nhau.
- P2 — Tín hiệu bất thường hỗ trợ lấy mẫu: ba giai đoạn ghi cùng một phút, biên bản giống hệt mẫu, ký hàng loạt cuối ca trực, sửa biên bản sau khi có sự cố; chỉ dùng để chọn mẫu kiểm tra trọng điểm, không tự kết luận gian dối, con người quyết định theo vòng 12.
- P2 — Nhận dữ liệu ca mổ từ hệ thống phòng mổ ngoài qua giao diện chuẩn khi có; đối soát thủ công trước, không tự động ghi đè hồ sơ, giữ nguồn gốc từng trường.

## 7. Quyết định senior tự phê duyệt

Senior tự phê duyệt các quyết định sau, ghi tại đây để người dùng đọc và phản biện khi cần:

1. Bảng kiểm an toàn là ba sự kiện có thời điểm và người xác nhận theo vai trò, không phải một ô tích duy nhất; thiếu một giai đoạn là thiếu sót, không bù bằng giai đoạn khác.
2. Chênh lệch kiểm đếm gạc kim dụng cụ chưa giải quyết là thiếu sót mức cao nhất và chặn đóng kiểm tra hồ sơ; không cho phép ghi đếm đủ hồi tố mà không có biên bản giải quyết chênh lệch kèm theo.
3. Vật cố ý để lại chỉ hợp lệ khi có kế hoạch lấy ra, người chịu trách nhiệm và thời hạn ghi rõ trong hồ sơ; ngoài trường hợp đó, mọi vật để lại đều bị coi là sự cố cần báo cáo.
4. Biên bản phẫu thuật được chấm cả đầy đủ nội dung lẫn độ trễ ký; ngưỡng trễ là cấu hình quản trị của bệnh viện, không trình bày như quy định pháp luật khi chưa xác minh gốc từng điều.
5. Vật liệu cấy ghép là bản ghi có cấu trúc truy xuất theo lô, không phải dòng chữ trong biên bản; sai bên trái phải giữa sổ cấy ghép và biên bản là lỗi cứng.
6. Phạm vi kiểm tra gồm thủ thuật xâm lấn ngoài phòng mổ; giới hạn ở phòng mổ sẽ bỏ sót đúng nhóm sự cố NHS đã cảnh báo.
7. Tín hiệu bất thường về thời điểm ghi chỉ phục vụ lấy mẫu kiểm tra, không tự động kết luận cá nhân gian dối; tránh biến công cụ chất lượng thành công cụ kỷ luật thiếu bằng chứng.
8. Ánh xạ tiêu chí vào Bộ tiêu chí an toàn phẫu thuật của Quyết định 7482/QĐ-BYT thay vì tự tạo thang điểm riêng; khi văn bản thay thế được xác minh, cập nhật ánh xạ theo phiên bản, không sửa hồi tố điểm đã chấm theo vòng 29.
9. Không đặt chỉ tiêu một trăm phần trăm ô tích; chỉ tiêu là đầy đủ thật theo giai đoạn và chênh lệch kiểm đếm bằng không chưa giải quyết, vì bằng chứng cho thấy ô tích đầy đủ có thể che giấu thực hành yếu.

## 8. Rủi ro và Residual

Residual còn mở: chưa kiểm kê API phòng mổ và hồ sơ phẫu thuật hiện có nên chưa biết trường dữ liệu nguồn nào đã sẵn; chưa xác minh gốc từng điều văn bản pháp lý Việt Nam liên quan và tình trạng hiệu lực hiện tại của Quyết định 7482/QĐ-BYT; chưa có dữ liệu thật để hiệu chuẩn ngưỡng trễ ký biên bản; TrakCare và VNPT thiếu bằng chứng công khai chi tiết nên không kết luận về hai nền này; quan sát trực tiếp thực hành bảng kiểm nằm ngoài phạm vi phần mềm, MRQC chỉ kiểm tra tài liệu và tín hiệu chéo. Các mục Residual này chuyển sang vòng phát triển và kiểm kê, không chặn quyết định thiết kế ở mục 7.

## 9. Nguồn

- [A1] Tổ chức Y tế Thế giới, hướng dẫn triển khai bảng kiểm an toàn phẫu thuật 2009: https://www.who.int/docs/default-source/patient-safety/9789241598590-eng.pdf
- [A2] Tổng quan hệ thống và phân tích gộp tuân thủ, đầy đủ bảng kiểm, 2025: https://pmc.ncbi.nlm.nih.gov/articles/PMC11971763/
- [B3] Kiểm toán quan sát bảng kiểm tại bệnh viện NHS: https://bmjleader.bmj.com/content/2/4/132
- [B4] Tổng quan bảng kiểm trong thực hành, tuân thủ ghi chép so với quan sát: https://actainnovations.com/index.php/pub/article/view/5679
- [A5] NHS England, danh mục sự cố không bao giờ được phép xảy ra 2018, cập nhật 2021: https://www.england.nhs.uk/wp-content/uploads/2020/11/2018-Never-Events-List-updated-February-2021.pdf
- [A6] NHS England, phụ lục tham vấn khung sự cố không bao giờ được phép xảy ra và chuẩn an toàn thủ thuật xâm lấn: https://www.england.nhs.uk/long-read/appendix-never-events-framework-consultation/
- [B7] Tổng quan phần mềm hồ sơ điện tử trung tâm phẫu thuật ngoại trú, mô tả Epic, Oracle Health, MEDITECH: https://themedicalpractice.com/tools/best-ambulatory-surgery-center-emr-software/
- [B8] Tổng quan hồ sơ điện tử bệnh viện, tài liệu trong mổ và kiểm đếm: https://www.medicalrecords.com/emr/best-for/hospitals
- [C9] Oracle Health, công bố tự động báo cáo phẫu thuật cùng Theator: https://www.oracle.com/news/announcement/oracle-health-extends-ai-into-the-operating-room-in-collaboration-with-theator-2026-06-24
- [A10] Quyết định 7482/QĐ-BYT 2018, Bộ tiêu chí chất lượng đánh giá mức độ an toàn phẫu thuật: https://luatvietnam.vn/y-te/quyet-dinh-7482-qd-byt-2018-bo-tieu-chi-chat-luong-danh-gia-muc-do-an-toan-phau-thuat-169751-d1.html
- [B11] Bảng kiểm an toàn phẫu thuật ba giai đoạn tại cơ sở y tế Việt Nam: https://ttytchuse.com/laws/detail/Quy-trinh-Thuc-hien-bang-kiem-an-toan-phau-thuat-37/?download=1&id=1
- [C12] FPT IS, hệ thống bệnh án điện tử FPT.EMR: https://fpt-is.com/en/emr/
- [C13] FPT IS, FPT.eHospital 2.0: https://fpt-is.com/en/ehospital-2-0/
- [C14] Viettel Digital Hospital, giới thiệu giải pháp: https://dientuungdung.vn/viettel-digital-hospital-chuyen-doi-so-toan-dien-cho-nganh-y-te-8594.html

Phân loại nguồn: A là chuẩn hoặc văn bản chính thức và tổng quan hệ thống; B là nghiên cứu, kiểm toán hoặc tổng quan độc lập; C là công bố của hãng, chỉ dùng để biết hướng sản phẩm, không làm bằng chứng hiệu quả.
