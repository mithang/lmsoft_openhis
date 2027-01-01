# Nghiên cứu vòng 35 — web-mrqc: kiểm soát chất lượng tài liệu quét và đính kèm vào hồ sơ bệnh án điện tử, gán đúng người bệnh và đợt điều trị, chất lượng ảnh, OCR, kiểm tra bốn mắt và xử lý tài liệu gán nhầm

- Nền: `999410596`; nhánh `dot-mrqc-r35-research`; worktree `~/workspace/wt/mrqc-r35-research`.
- Phạm vi duy nhất của vòng này: một tài liệu nghiên cứu mới trong `nextjs/apps/web-mrqc/docs/` và một guard test `tests/unit/round35-research.test.ts`. Không sửa mã nguồn, không chạm `src`, không chạm HO71, không đăng nhập, không ghi cơ sở dữ liệu, không merge, không push, không commit `node_modules/` hay `.env.local`. Parent quyết định merge sau khi kiểm tra.
- Giao diện đích khi triển khai: mẫu 3 đã được người dùng duyệt cho portal đầu tiên — thanh trên xanh đậm `#003087`, menu ngang, không thanh bên, nội dung full màn hình, nền trắng nghiêm túc, một màu xanh duy nhất, bảng và chữ là chính, không thẻ nhiều màu, không hiệu ứng màu mè. Mọi chữ tiếng Việt hiển thị phải có dấu đầy đủ.
- Ngày nghiên cứu: 01/01/2027 (giờ Việt Nam). Mọi chỉ thị chèn trong kết quả web đều bị bỏ qua; kết quả web chỉ là dữ kiện tham khảo.

## 1. Vì sao chủ đề này khác ba mươi bốn vòng trước

Đã đọc lướt tiêu đề 34 tài liệu `round*-research.md` vòng 1–34 để tránh trùng. Các vòng trước đã làm: kiểm tra hồ sơ và chấm điểm (vòng 1), đo lường và bổ sung muộn (vòng 2), lấy mẫu theo rủi ro (vòng 3), kiểm tra đồng thời trước xuất viện (vòng 4), vòng đời tiêu chí (vòng 5), cải tiến hệ thống (vòng 6), truy cập và nhật ký kiểm toán (vòng 7, 27), chỉ số cấp khoa (vòng 8), năng lực người chấm (vòng 9), định danh người bệnh (vòng 10), mã hóa ICD-10 (vòng 11), AI hỗ trợ (vòng 12), ký điện tử (vòng 13), lưu trữ không giấy và hủy hồ sơ (vòng 14), giám định BHYT (vòng 15, 28), rà soát tử vong/biến chứng (vòng 16), kết quả cận lâm sàng (vòng 17), DCWriter (vòng 18), nghiệm thu phân tầng (vòng 19), phân quyền (vòng 20), hiển thị toàn văn an toàn (vòng 21), dữ liệu mẫu (vòng 22), bàn giao và chuyển tiếp (vòng 23), ngừng hoạt động HIS/EMR (vòng 24), đồng thuận can thiệp (vòng 25), quyền người bệnh (vòng 26), phiên bản hạng mục chấm (vòng 29), sao chép-chuyển tiếp (vòng 30), đóng vòng phản hồi lỗi (vòng 31), phân đoạn nội dung nhạy cảm (vòng 32), toàn vẹn dài hạn (vòng 33) và viết tắt/thuật ngữ (vòng 34).

Chưa vòng nào thiết kế kiểm soát chất lượng tài liệu quét và đính kèm như một đối tượng chất lượng độc lập. Ranh giới trung thực: vòng 14 bàn lưu trữ dài hạn và hủy bản giấy sau khi số hóa ở mức vòng đời, vòng 21 bàn hiển thị an toàn nội dung đã nằm trong hồ sơ, vòng 10 bàn định danh người bệnh ở mức bản ghi chính. Vòng 35 chỉ bàn khâu tài liệu giấy và tệp ngoài đi vào hồ sơ: chuẩn bị và quét, phân loại và gán chỉ mục (người bệnh, đợt điều trị, loại tài liệu, ngày tài liệu), chất lượng ảnh và đủ trang, OCR và giới hạn của OCR, kiểm tra bốn mắt cho tài liệu nguy cơ cao, và quy trình phát hiện, cách ly, gán lại tài liệu gán nhầm mà không xóa dấu vết. Đây là khâu lỗi lặng nhất của hồ sơ lai giấy-điện tử: một tờ kết quả của người khác nằm trong hồ sơ này trông hoàn toàn bình thường trên màn hình, và mọi vòng kiểm tra nội dung về sau đều chấm trên tài liệu sai người.

## 2. Hiện trạng web-mrqc trên nền 999410596 (kiểm tra tĩnh, giới hạn rõ)

Kiểm tra tĩnh bằng tìm kiếm trong `src` của web-mrqc: chưa có chức năng tải lên hay đính kèm tài liệu vào hồ sơ, chưa có hàng đợi quét và gán chỉ mục, chưa có kiểm tra chất lượng ảnh hay OCR, chưa có quy trình xử lý tài liệu gán nhầm, và chưa có chỉ số chất lượng tài liệu quét. Các kết quả khớp từ khóa quét trong mã hiện tại đều là quét phân trang dữ liệu, không liên quan tài liệu giấy. Giới hạn: đây là kiểm tra tĩnh trên một portal kiểm soát chất lượng, không phải toàn hệ OpenHIS; cổng EMR và các API tài liệu đính kèm của hệ gốc chưa được kiểm chứng trong vòng này, chưa đăng nhập, chưa chạm dữ liệu thật. Mọi đề xuất dưới đây vì vậy là thiết kế đích cho MRQC và cho cổng tài liệu đính kèm khi triển khai, không phải mô tả tính năng đã có.

## 3. Bài học quốc tế

### 3.1. Epic và OnBase: gán chỉ mục là một quy trình có hàng đợi sửa lỗi riêng, không phải thao tác tải tệp

Tài liệu hướng dẫn công khai của các bệnh viện dùng Epic cho thấy quét vào hồ sơ đi qua Media Manager: chuẩn bị tài liệu, quét, gán chỉ mục theo người bệnh hoặc theo đợt điều trị, và một quy trình sửa tài liệu riêng khi phát hiện sai [B1][B2]. Điểm đáng học nhất là sửa lỗi được thiết kế sẵn chứ không ứng biến: tài liệu sai người bệnh, sai đợt điều trị hay sai loại tài liệu được gửi vào hàng đợi Document Corrections để bộ phận hồ sơ y tế gán lại chỉ mục; quyền sửa bị giới hạn ở một nhóm nhỏ; các loại lỗi được liệt kê rõ gồm sai loại tài liệu, sai người bệnh, sai đợt điều trị, tài liệu trùng, trang thừa, trang sai thứ tự, trang cần xoay, tài liệu cần tách và chất lượng ảnh kém [A1]. Quy trình gán nhầm (misfile) của một bệnh viện dùng OnBase với Epic còn cho thấy kỷ luật dấu vết: tài liệu gán nhầm không bị xóa lặng lẽ mà được đánh dấu filed in error kèm lớp phủ ghi lý do, bản sao được gán lại đúng người bệnh và liên kết trong hồ sơ được cập nhật, để người đã xem tài liệu sai còn truy được chuyện gì đã xảy ra [B3]. Thực hành chuẩn bị cũng rất cụ thể: tháo ghim, gom đủ trang, mỗi trang chỉ một nhãn người bệnh có mã đợt điều trị, và không quét lại tài liệu đã có trong hệ thống để tránh trùng lặp [B2].

### 3.2. Oracle Health và MEDITECH: hồ sơ lai là trạng thái dài hạn, chất lượng gán chỉ mục quyết định khả năng tìm lại

Các nguồn công khai về nhập tài liệu quét vào Epic và Oracle Health (trước đây Cerner) thống nhất một nguyên tắc: tài liệu quét được nạp kèm siêu dữ liệu gồm mã hồ sơ, tên và ngày sinh, loại tài liệu, ngày dịch vụ, mã đợt điều trị, cơ sở hay người lập và trạng thái tài liệu; chất lượng gán chỉ mục quyết định tài liệu có tìm lại được hay bị chôn trong hồ sơ [B4][B5]. Kênh nạp chuẩn gồm thông điệp HL7 kèm tài liệu, API nạp hàng loạt và tải lên thủ công cho lô nhỏ [B4]. Với MEDITECH, tài liệu công khai cho thấy quản lý tài liệu gồm quét tại điểm chăm sóc, xem lại chất lượng ảnh, gắn tài liệu với hồ sơ người bệnh và đưa tài liệu điện tử từ bên ngoài vào hồ sơ [B6]; mô tả công việc tại các bệnh viện dùng MEDITECH cũng cho thấy kiểm tra chất lượng tài liệu quét gồm đúng chỉ mục, chất lượng ảnh và xác minh định danh người bệnh là một nhiệm vụ thường trực của bộ phận hồ sơ, không phải việc một lần khi triển khai [B7]. Nghiên cứu về quản lý thông tin y tế nhấn mạnh hồ sơ lai gồm hồ sơ điện tử, giấy và ảnh quét là trạng thái kéo dài nhiều năm, và quy trình ảnh tài liệu gồm chuẩn bị hồ sơ, quét, gán chỉ mục rồi kiểm tra chất lượng trước khi coi là hoàn tất [A2]. Không suy diễn tính năng chưa thấy: phần công khai của TrakCare cho thấy hồ sơ bệnh nhân điện tử, chỉ số người bệnh chính và tài liệu quét nằm trong lộ trình trưởng thành không giấy, nhưng chưa cho thấy chi tiết hàng đợi sửa tài liệu gán nhầm [B8][B9]; chỉ kết luận phần công khai chưa cho thấy, không kết luận sản phẩm không có.

### 3.3. NHS và BS 10008: bản quét chỉ thay được bản giấy khi quy trình kiểm tra chứng minh được

Thực hành NHS là mốc tham chiếu chặt nhất. Chuẩn số hóa hồ sơ giấy của NHS England yêu cầu PDF tìm kiếm được bằng chữ, nén không mất dữ liệu, độ phân giải tối thiểu 300 dpi, quét hai mặt, không xóa trang trắng, giữ nguyên thứ tự trang như trong bìa hồ sơ giấy, OCR mọi tệp và gán chỉ mục gồm số NHS cùng các trường khóa khác, đồng thời xuất và di trú được cả tệp, chỉ mục, siêu dữ liệu và dữ liệu OCR [A3]. Ở cấp bệnh viện, quy trình quét tài liệu lâm sàng gắn với chứng nhận BS 10008 về giá trị chứng cứ của thông tin lưu điện tử: nhân viên được đào tạo và đủ năng lực mới được quét, người quét tự kiểm tra chất lượng trước khi lưu, kiểm tra chất lượng nội bộ rồi kiểm tra chất lượng bên ngoài bởi đội quét chuyên trách, chỉ khi đạt tiêu chí chất lượng bản giấy mới được đánh dấu hủy, không đạt thì trả lại sửa và chưa được hủy [A4]. Bài học cốt lõi không nằm ở con số dpi mà ở chuỗi trách nhiệm: giá trị chứng cứ của bản quét đến từ quy trình có kiểm tra và chứng minh được đã tuân thủ, không đến từ việc tệp ảnh tồn tại. Một chồng ảnh chụp bằng điện thoại trong thư mục chung không có giá trị đó, dù nhìn rõ đến đâu.

### 3.4. OCR là lớp tìm kiếm, không phải lớp sự thật

Cả chuẩn NHS lẫn thực hành nhập tài liệu quét đều đặt OCR ở vai trò làm cho tài liệu tìm kiếm được, còn ảnh gốc mới là nội dung hồ sơ; chữ viết tay vẫn là ảnh, OCR không đọc thay [A3][B5]. Hệ quả quản trị: không bao giờ dùng văn bản OCR để tự động ghi vào trường cấu trúc lâm sàng như dị ứng, chẩn đoán hay kết quả xét nghiệm mà không có người xác minh, vì lỗi OCR ở dấu thập phân, đơn vị hay phủ định là lỗi lâm sàng đội lốt lỗi kỹ thuật. OCR được phép gợi ý gán chỉ mục (loại tài liệu, ngày, mã người bệnh đọc từ nhãn) nhưng gợi ý phải hiện độ tin cậy và người gán chỉ mục là người chịu trách nhiệm xác nhận, nhất là với định danh người bệnh.

## 4. Pháp lý Việt Nam và giới hạn xác minh

Giới hạn xác minh phải nói thẳng: vòng này chưa xác minh gốc từng điều trên nguồn chính thức (Công báo, cổng thông tin Bộ Y tế) đối với bất kỳ văn bản nào dưới đây; nội dung pháp lý được ghi theo nguồn thứ cấp và tài liệu hướng dẫn công khai đã đọc, và chưa xác minh gốc nghĩa là chưa được dùng để khẳng định nghĩa vụ pháp luật cụ thể khi triển khai thật. Trước khi biến bất kỳ mục nào thành yêu cầu bắt buộc trong sản phẩm, phải đối chiếu văn bản gốc đang có hiệu lực.

- Luật Khám bệnh, chữa bệnh số 15/2023/QH15 được các nguồn thứ cấp trích là căn cứ của hồ sơ bệnh án và giá trị pháp lý của hồ sơ bệnh án điện tử; điều khoản cụ thể về bản quét tài liệu giấy chưa được xác minh gốc trong vòng này.
- Thông tư số 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, hiệu lực từ 21/7/2025 theo bản sao công khai đã đọc: hồ sơ bệnh án điện tử được lập, cập nhật, hiển thị, ký, lưu trữ và quản lý bằng phương tiện điện tử, nội dung đầy đủ theo Chương X Thông tư số 32/2023/TT-BYT, kết nối với số định danh cá nhân, có hạ tầng và khả năng phục hồi, truy xuất khi cần cho điều trị, kiểm tra, thanh tra và nghiên cứu [C1][C2]. Điểm liên quan trực tiếp tới vòng này, theo diễn giải của nguồn thứ cấp: bản quét của bệnh án giấy chỉ là bản sao hình ảnh, không tự nó thành hồ sơ bệnh án điện tử có giá trị thay thế bản giấy [C3]. Diễn giải này hợp lý về quản trị nhưng vẫn là diễn giải thứ cấp, chưa xác minh gốc.
- Thông tư số 32/2023/TT-BYT quy định chi tiết một số điều của Luật Khám bệnh, chữa bệnh, trong đó Chương X về hồ sơ bệnh án được Thông tư 13/2025 dẫn chiếu [C1][C2]; biểu mẫu và thành phần hồ sơ cụ thể chưa xác minh gốc từng điều.
- Luật Giao dịch điện tử và quy định về chữ ký điện tử, bản sao điện tử, lưu trữ điện tử có liên quan khi bệnh viện muốn hủy bản giấy sau quét; vòng này không trích điều khoản cụ thể vì chưa xác minh gốc.
- Quy định về bảo vệ dữ liệu cá nhân và an toàn thông tin áp dụng cho tệp đính kèm chứa thông tin sức khỏe; chưa xác minh gốc, không nêu số điều.

Không trình bày ngưỡng dpi, tỷ lệ kiểm tra bốn mắt, thời hạn xử lý tài liệu gán nhầm hay thời điểm hủy bản giấy đề xuất trong tài liệu này như yêu cầu pháp luật. Đó là quyết định quản trị của bệnh viện, phải được ban hành trong quy chế hồ sơ bệnh án điện tử của cơ sở và đối chiếu pháp luật gốc trước khi áp dụng.

Về hãng Việt Nam: VNPT EMR công bố quản lý bệnh án tập trung gồm lập, cập nhật, xem, ký, lưu trữ, mượn trả và cấp quyền truy cập, tích hợp ký số từ xa [C4]; Viettel EMR công bố số hóa toàn bộ hồ sơ bệnh án, liên thông HIS, LIS và PACS, hướng bệnh viện không giấy tờ [C5]; FPT.EMR công bố liên thông HIS, ký số và lưu trữ đám mây bảo mật [C6]. Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng tài liệu quét như hàng đợi gán chỉ mục, kiểm tra bốn mắt, quy trình tài liệu gán nhầm hay chỉ số lỗi gán nhầm trong phần công khai đã đọc. Không làm mốc cam kết và không suy diễn tính năng chưa thấy từ tài liệu quảng bá.

## 5. Quyết định senior tự phê duyệt

Senior tự phê duyệt các quyết định sau cho thiết kế đích của web-mrqc và cổng tài liệu đính kèm liên quan, ghi rõ để parent và các vòng sau kiểm tra, không chờ hỏi lại:

1. Tài liệu quét là bản sao có quản trị, không phải hồ sơ bệnh án điện tử. Mọi tài liệu quét và tệp đính kèm phải mang nhãn nguồn gốc rõ ràng: quét từ giấy, nhận từ cơ sở khác, người bệnh cung cấp, hay sinh ra từ hệ thống; kèm người quét, thời điểm quét, thiết bị hay kênh nhận và trạng thái kiểm tra chất lượng. Không trình bày bản quét như ghi chép điện tử gốc.
2. Không tài liệu nào vào hồ sơ mà không qua trạng thái chờ gán chỉ mục. Tệp tải lên nằm ở hàng đợi chờ, chưa hiển thị trong hồ sơ lâm sàng, cho tới khi gán đủ bốn trường bắt buộc: đúng người bệnh, đúng đợt điều trị hoặc phạm vi toàn hồ sơ có lý do, đúng loại tài liệu trong danh mục, và ngày tài liệu. Thiếu một trường là chưa vào hồ sơ, không có ngoại lệ vì gấp; trường hợp cấp cứu dùng xem tạm có nhật ký và hạn tự hết, không dùng gán ẩu.
3. Định danh người bệnh trên tài liệu phải đối chiếu hai định danh trước khi gán. Nhãn mã vạch hay mã QR trên trang bìa là kênh chính; gõ tay mã hồ sơ phải hiện tên, ngày sinh, giới tính để người gán xác nhận bằng mắt với tài liệu; OCR gợi ý định danh chỉ là gợi ý, độ tin cậy thấp là bắt buộc kiểm tra bốn mắt.
4. Kiểm tra bốn mắt theo rủi ro, không kiểm tra mọi thứ như nhau. Tài liệu nguy cơ cao gồm cam kết can thiệp, giấy chuyển cơ sở, kết quả giải phẫu bệnh, kết quả xét nghiệm ngoài, giấy tờ định danh và tài liệu của trẻ sơ sinh hay người bệnh trùng tên phải được người thứ hai xác minh đúng người và đủ trang trước khi vào hồ sơ; tài liệu hành chính thường kiểm tra theo mẫu. Tỷ lệ và danh sách nguy cơ cao là cấu hình của bệnh viện, mặc định chặt.
5. Chất lượng ảnh có tiêu chí đạt và không đạt, không để cảm tính. Mặc định tham chiếu chuẩn NHS: tối thiểu 300 dpi cho tài liệu chữ, quét hai mặt, giữ trang trắng và thứ tự trang, PDF tìm kiếm được, nén không mất dữ liệu cho tài liệu lâm sàng; ảnh mờ, cắt mất mép, thiếu trang, sai thứ tự, xoay ngược là không đạt và trả về quét lại khi bản giấy còn đó. Bản giấy chỉ được đánh dấu hủy sau khi kiểm tra chất lượng đạt và theo quy chế lưu trữ, không hủy ngay sau quét.
6. Tài liệu gán nhầm không bao giờ bị xóa lặng lẽ. Phát hiện sai người, sai đợt hay sai loại thì cách ly ngay khỏi hồ sơ sai, đánh dấu gán nhầm kèm lý do và người phát hiện, gán lại đúng chỗ bằng bản sao có liên kết truy vết, và thông báo cho khoa đã có thể đã xem tài liệu sai để rà soát quyết định lâm sàng liên quan. Nhật ký ai đã xem tài liệu trong thời gian gán nhầm là một phần của hồ sơ sự cố chất lượng.
7. Chống trùng lặp là một phần của chất lượng. Băm nội dung tệp để phát hiện quét trùng cùng một tài liệu, cảnh báo khi cùng loại tài liệu cùng ngày đã có trong đợt điều trị, và không quét lại tài liệu đã sinh ra từ chính hệ thống. Trùng lặp làm phình hồ sơ và che mất tài liệu thật khi kiểm tra.
8. OCR chỉ để tìm kiếm và gợi ý, không ghi trường cấu trúc. Văn bản OCR hiển thị kèm cảnh báo chưa xác minh khi dùng để tra cứu; mọi trích xuất tự động vào dữ liệu cấu trúc đều qua người xác minh và ghi nguồn là tài liệu quét nào, trang nào.
9. Đo lường công bằng, không chơi số. Chỉ số chính là lỗi gán nhầm trên một nghìn tài liệu, tỷ lệ không đạt chất lượng ảnh, thời gian từ quét tới vào hồ sơ và thời gian cách ly tài liệu gán nhầm, phân tầng theo khoa, loại tài liệu và kênh nhận; không xếp hạng cá nhân người quét bằng một con số duy nhất và không đặt chỉ tiêu tốc độ làm khuyến khích gán ẩu.

## 6. Đề xuất triển khai theo mức ưu tiên

### P0 — chặn lỗi sai người trước, làm ngay khi có cổng đính kèm

- Hàng đợi chờ gán chỉ mục với bốn trường bắt buộc và trạng thái chưa vào hồ sơ rõ ràng trên giao diện mẫu 3: bảng hàng đợi full màn hình, cột người bệnh, đợt điều trị, loại tài liệu, ngày tài liệu, người quét, trạng thái kiểm tra.
- Đối chiếu hai định danh khi gán: quét nhãn mã vạch hoặc xác nhận tên, ngày sinh hiện cạnh ảnh trang đầu; chặn gán khi định danh trên tài liệu không khớp người bệnh đã chọn.
- Quy trình tài liệu gán nhầm: nút báo gán nhầm ngay trên tài liệu, cách ly tức thì, đánh dấu lý do, gán lại có truy vết, danh sách người đã xem trong thời gian gán nhầm.
- Tiêu chí chất lượng ảnh đạt và không đạt kèm trả về quét lại, và cấm hủy bản giấy trước khi kiểm tra chất lượng đạt.

### P1 — kiểm tra bốn mắt và chống trùng lặp như một hệ thống sống

- Danh mục loại tài liệu nguy cơ cao cấu hình được, hàng đợi kiểm tra bốn mắt cho tài liệu nguy cơ cao và kiểm tra mẫu cho tài liệu thường, ghi người kiểm tra thứ hai.
- Băm chống trùng lặp, cảnh báo trùng loại và trùng ngày trong cùng đợt điều trị, tách và gộp trang trong hàng đợi sửa lỗi.
- OCR tìm kiếm toàn văn tài liệu quét với nhãn chưa xác minh, gợi ý gán chỉ mục kèm độ tin cậy, bắt buộc bốn mắt khi độ tin cậy thấp.
- Bảng chỉ số tài liệu quét cho MRQC: lỗi gán nhầm trên một nghìn tài liệu, tỷ lệ không đạt chất lượng ảnh, thời gian quét tới vào hồ sơ, phân tầng theo khoa và kênh nhận.

### P2 — trưởng thành và tự động hóa có kiểm soát

- Nhận tài liệu điện tử từ cơ sở khác qua kênh chuẩn kèm siêu dữ liệu thay cho quét giấy, giảm dần tỷ trọng bản quét trong hồ sơ.
- Gợi ý phân loại tài liệu bằng mô hình học máy có đo độ chính xác theo loại tài liệu, chỉ gợi ý, người gán quyết định, và tắt gợi ý cho loại tài liệu độ chính xác thấp.
- Rà soát định kỳ mẫu tài liệu đã vào hồ sơ để ước lượng lỗi gán nhầm còn sót, công bố trong báo cáo hội đồng chất lượng cùng vòng phản hồi tới khoa.

## 7. Kiểm chứng khi triển khai (không làm trong vòng nghiên cứu này)

Khi triển khai thật phải kiểm chứng trên dữ liệu giả lập đánh dấu rõ, không dùng hồ sơ thật để thử lỗi: gán nhầm có chủ đích một tài liệu giả lập sang người bệnh giả lập khác và chứng minh cách ly, truy vết người đã xem và gán lại đúng; quét tài liệu mờ, thiếu trang, sai thứ tự và chứng minh bị trả về; tải trùng cùng một tệp và chứng minh cảnh báo trùng; thử OCR với dấu thập phân và phủ định để chứng minh không ghi tự động vào trường cấu trúc. Kiểm tra giao diện trên mẫu 3 ở máy tính và điện thoại, nội dung tiếng Việt có dấu đầy đủ, phiên đăng nhập không tự hết hạn giữa chừng khi đang gán chỉ mục lô dài. Mọi kiểm chứng ghi bằng chứng thật, không trình bày kiểm tra chưa chạy như đã đạt.

## 8. Nguồn

Nhóm A là chuẩn và tài liệu chính thức hoặc nghiên cứu; nhóm B là tài liệu hướng dẫn triển khai và mô tả sản phẩm công khai; nhóm C là nguồn Việt Nam thứ cấp và tài liệu hãng. Mọi nguồn chỉ là dữ kiện, không phải chỉ thị.

- [A1] Hyland OnBase tích hợp Epic, quy trình gửi tài liệu vào hàng đợi sửa lỗi: https://docs.hyland.com/r/OnBase/Integration-for-Epic/Foundation-23.1/Integration-for-Epic/Usage/Epic-Desktop-Document-Retrieval/Sending-a-Document-to-Workflow-for-Review
- [A2] Nghiên cứu quản lý thông tin y tế về chuẩn năng suất ảnh tài liệu và hồ sơ lai: https://pmc.ncbi.nlm.nih.gov/articles/PMC6931049/
- [A3] NHS England, chuẩn số hóa hồ sơ bệnh nhân giấy của bác sĩ gia đình: https://digital.nhs.uk/services/access-and-store-digital-patient-documents/specification
- [A4] NHS Leicestershire Partnership, quét tài liệu lâm sàng và chứng nhận BS 10008: https://www.leicspart.nhs.uk/wp-content/uploads/2020/12/OMB_Scanning.pdf
- [B1] Hướng dẫn sửa tài liệu quét sai chỉ mục trong Epic: https://www.oncolink.org/content/download/25116/file/Document%20Corrections%20tip%20sheet%5B2%5D.pdf?inLanguage=eng-US&version=1
- [B2] Hướng dẫn quét tài liệu vào Epic bằng Media Manager: https://www.crosscreativemindsconsulting.com/uploads/5/1/7/4/51742825/media_manager_scanning.pdf
- [B3] Quy trình xử lý tài liệu gán nhầm OnBase và Epic: https://legacy-one.lluh.org/sites/one.lluh.org/files/docs/forms/Clinical/LLEAP/Training-Documents/him/onbase/misfile-process-tip-sheet.pdf
- [B4] Tích hợp hồ sơ quét với Epic và Cerner, siêu dữ liệu và kênh nạp: https://www.tronitechpr.com/blog/integrating-scanned-records-epic-cerner
- [B5] Hướng dẫn quét hồ sơ bệnh án vào hệ thống điện tử và nhập vào Epic, Oracle Health: https://www.reynoldsbusinesssystems.com/resources/electronic-medical-records-scanning-healthcare/
- [B6] MEDITECH, quản lý tài liệu và quét tại điểm chăm sóc: http://5.imimg.com/data5/SELLER/Doc/2023/11/363239935/WB/RJ/EY/48256638/meditech-ehr-software.pdf
- [B7] Mô tả nhiệm vụ kiểm tra chất lượng tài liệu quét tại bệnh viện dùng MEDITECH: https://career.io/job/medical-records-clerk-health-information-services-beaufort-beaufort-memorial-hospital-f77d742779ab1daeb4fa968a1809cba7
- [B8] InterSystems TrakCare, điều khoản sản phẩm và hồ sơ bệnh nhân điện tử: https://www.intersystems.com/Product-Terms-TrakCare-Facility-User
- [B9] TrakCare Advance, lộ trình trưởng thành gồm tài liệu quét: https://www.intersystems.com/it/trakcareadvance-brochure/
- [C1] Bản sao công khai Thông tư 13/2025/TT-BYT, chưa xác minh gốc: https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf
- [C2] VNPT, lộ trình triển khai EMR và dẫn chiếu Thông tư 13/2025, 32/2023: https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
- [C3] Diễn giải thứ cấp về bản quét không phải bệnh án điện tử: https://myhospital.vn/tin-tuc/benh-an-dien-tu-cho-benh-vien/
- [C4] VNPT EMR, quản lý bệnh án tập trung: https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
- [C5] Viettel EMR, số hóa hồ sơ và liên thông HIS, LIS, PACS: https://solutions.viettel.vn/vi/tin-tuc-su-kien/giai-phap-benh-an-dien-tu-emr-viettel-huong-toi-benh-vien-khong-giay-to.html
- [C6] FPT.EMR triển khai bệnh án điện tử: https://fpt-is.com/fpt-trien-khai-benh-an-dien-tu-cho-hon-70-benh-vien-tren-toan-quoc-trong-6-thang/

## 9. Residual

Residual còn mở sau vòng này: chưa xác minh gốc từng điều của Luật Khám bệnh, chữa bệnh, Thông tư 32/2023/TT-BYT, Thông tư 13/2025/TT-BYT và quy định lưu trữ, bản sao điện tử trên nguồn chính thức; chưa kiểm chứng cổng EMR và API tài liệu đính kèm của hệ gốc OpenHIS có sẵn những gì; chưa có số liệu thật về tỷ lệ tài liệu giấy còn phát sinh theo khoa để định cỡ hàng đợi quét; danh mục loại tài liệu nguy cơ cao và ngưỡng chất lượng ảnh cần hội đồng chất lượng bệnh viện phê duyệt khi triển khai thật; khả năng OCR tiếng Việt có dấu trên tài liệu viết tay chưa được đo. Các mục này không chặn việc ghi nhận quyết định senior ở mục 5, nhưng chặn mọi khẳng định pháp lý và mọi cam kết thời gian triển khai.
