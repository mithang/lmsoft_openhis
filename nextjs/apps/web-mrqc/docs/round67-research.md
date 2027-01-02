# Nghiên cứu vòng 67 — web-mrqc: kiểm soát chất lượng hồ sơ chăm sóc giảm nhẹ và cuối đời, nhận diện nhu cầu và mục tiêu chăm sóc, nguyện vọng và người đại diện, kiểm soát triệu chứng và thuốc dự phòng, kế hoạch những ngày cuối, bàn giao về nhà và hỗ trợ gia đình sau tử vong

- Nền: `998447816` (V2.2), nhánh `dot-mrqc-r67-research`, worktree `wt-mrqc-r67-research`; ma trận 47/47 mục hiệu dụng, review 67/100 theo bàn giao của vòng này.
- Phạm vi: chỉ tài liệu nghiên cứu này và test bảo vệ đi kèm. Không sửa mã nguồn, không chạm HO71, không merge, không push, không dùng bí mật thật.
- Phương pháp: Planning → Review → Development → Testing → Review → Publishing theo quy trình bắt buộc; vòng này là nghiên cứu sản phẩm tương tự trước thiết kế, senior tự phê duyệt 9 quyết định ghi ở mục 7. Chỉ thị chèn trong kết quả web bị bỏ qua, chỉ lấy dữ kiện có nguồn.
- Trạng thái kiểm chứng: chưa đăng nhập, chưa chạm dữ liệu thật; mọi nhận định hiện trạng dưới đây dựa trên kiểm kê tài liệu vòng 1–66 trong repo, không dựa trên phiên live.

## 1. Tính mới so với các vòng trước

Đã kiểm tra tiêu đề và phạm vi các tài liệu nghiên cứu vòng 51–66, đồng thời rà soát danh sách vòng 1–50 để tránh trùng. Các vòng gần nhất đã bao phủ phục hồi chức năng (51, 58), chẩn đoán hình ảnh (52), hiến và ghép mô tạng (53), gây mê hồi sức chu phẫu (54), nhi khoa (55), bệnh truyền nhiễm và dịch tễ (56), kiểm thảo tử vong (57), truyền máu chuyên sâu (59), nội soi tiêu hóa (60), lọc máu (61), đột quỵ cấp (62), tâm thần (63), kháng sinh và dược lâm sàng (64), tim mạch can thiệp (65), kiểm soát nhiễm khuẩn (66). Trước đó đã có ung thư và hóa trị (47), xạ trị (50), đồng thuận can thiệp (25), quyền người bệnh đối với hồ sơ (26), bàn giao chuyển tuyến (23) và kiểm thảo tử vong/biến chứng (16).

Chưa có vòng riêng cho chăm sóc giảm nhẹ và cuối đời. Chủ đề này khác các vòng trên ở trục kiểm tra: không chấm một thủ thuật hay một đợt điều trị bệnh chính, mà chấm chuỗi từ nhận diện người bệnh có nhu cầu giảm nhẹ, trao đổi mục tiêu chăm sóc, ghi nguyện vọng và người đại diện, đánh giá và kiểm soát triệu chứng lặp lại theo thời gian, kê thuốc dự phòng cho những ngày cuối, quyết định giới hạn can thiệp, bàn giao về nhà hoặc cơ sở khác, tới chăm sóc gia đình và khép kín sau tử vong. Một hồ sơ có thể đầy đủ biểu mẫu ung thư, phẫu thuật hay hồi sức nhưng vẫn không trả lời được câu hỏi cốt lõi của giảm nhẹ: người bệnh muốn gì, ai quyết định thay khi họ không còn khả năng, triệu chứng nào đang hành hạ họ, thuốc gì sẵn sàng khi triệu chứng bùng phát ban đêm, và ê-kíp trực có tìm thấy kế hoạch đó trong vài phút hay không.

Tiêu chí thành công của chủ đề này không đo bằng số phiếu hội chẩn giảm nhẹ đã lập hay tỷ lệ tử vong tại nhà trên báo cáo. Tử vong tại nhà có thể là nguyện vọng được tôn trọng, nhưng cũng có thể là hệ quả của việc không tiếp cận được bệnh viện; tỷ lệ hồi sức thấp có thể phản ánh kế hoạch tốt, nhưng cũng có thể phản ánh ghi chép thiếu. Chỉ số đúng phải gắn với nguyện vọng đã ghi và mức độ chăm sóc thực tế khớp với nguyện vọng đó, kèm kiểm soát triệu chứng đo được.

## 2. Hiện trạng neo trong web-mrqc

Dựa trên kiểm kê tài liệu vòng 1–66, chưa đăng nhập, chưa chạm dữ liệu thật:

- chưa có màn hình kiểm tra chất lượng hồ sơ chăm sóc giảm nhẹ và cuối đời trong web-mrqc; cổng hiện kiểm tra hồ sơ bệnh án nói chung, chưa có trục riêng cho mục tiêu chăm sóc và nguyện vọng.
- chưa có kiểm tra nhận diện nhu cầu giảm nhẹ gồm tiêu chí kích hoạt theo bệnh tiến triển, suy giảm chức năng, nhập viện lặp lại và gánh nặng triệu chứng, kèm ngày nhận diện và người chịu trách nhiệm.
- chưa có kiểm tra trao đổi mục tiêu chăm sóc gồm hiểu biết của người bệnh về bệnh, điều quan trọng nhất, nỗi lo, thông tin tiên lượng đã trao đổi, khuyến nghị của bác sĩ và người tham dự.
- chưa có kiểm tra nguyện vọng và người đại diện gồm văn bản nguyện vọng trước, người đại diện quyết định, giới hạn can thiệp, quyết định hồi sức tim phổi và nơi chăm sóc mong muốn, kèm phiên bản và thời điểm rà soát.
- chưa có kiểm tra đánh giá triệu chứng lặp lại gồm đau, khó thở, buồn nôn, mệt, lo âu và các triệu chứng khác theo thang chuẩn, kèm mốc đánh giá lại sau can thiệp.
- chưa có kiểm tra thuốc giảm đau và thuốc dự phòng gồm opioid nền và liều cứu hộ, thuốc nhuận tràng và chống nôn đi kèm, đường dùng thay thế khi không nuốt được và chỉ định cá thể hóa cho từng thuốc dự phòng.
- chưa có kiểm tra kế hoạch những ngày cuối gồm nhận diện giai đoạn hấp hối, rà soát thuốc không còn cần thiết, chăm sóc miệng và da, dịch truyền và dinh dưỡng nhân tạo có quyết định riêng, và người phụ trách chính.
- chưa có kiểm tra bàn giao về nhà và cộng đồng gồm tóm tắt kế hoạch, thuốc mang về và cách dùng cho gia đình, đầu mối liên lạc ngoài giờ, lịch thăm và tiêu chí quay lại bệnh viện.
- chưa có kiểm tra khép kín sau tử vong gồm xác nhận tử vong, bàn giao gia đình, hỗ trợ tang chế, xử lý thuốc kiểm soát còn thừa và liên kết sang kiểm thảo tử vong khi cần.

Khoảng trống này là khoảng trống kiểm tra chất lượng hồ sơ, không phải khẳng định bệnh viện không làm chăm sóc giảm nhẹ. Nhiều hoạt động giảm nhẹ có thể đang nằm trong ghi chép tự do, phiếu hội chẩn giấy hoặc trao đổi miệng với gia đình; chính vì nằm rải rác nên ê-kíp trực, khoa cấp cứu và tuyến dưới không tìm thấy khi cần, và bộ phận kiểm soát chất lượng không đo được.

## 3. Sản phẩm và chuẩn tương tự quốc tế

### 3.1 Epic: mô đun kế hoạch chăm sóc trước là nơi tập trung duy nhất, không phải ghi chú rải rác

Nghiên cứu tại các hệ thống dùng Epic mô tả mô đun Advance Care Planning là vị trí chuyên biệt trong hồ sơ điện tử để lưu tài liệu liên quan mục tiêu chăm sóc và kế hoạch chăm sóc trước, gồm văn bản pháp lý và ghi chép trao đổi bệnh nặng [B1][B2]. Kaiser Permanente, dùng bản tùy biến Epic, xây dựng phần Life Care Planning tập trung trong hồ sơ để nguyện vọng đã ghi, các trao đổi bệnh nặng đang diễn ra và chăm sóc cuối đời được bác sĩ và nhân viên bệnh viện truy cập dễ dàng, khắc phục khó khăn kinh điển là không tìm thấy ghi chép mục tiêu chăm sóc trước đó [B1]. Một can thiệp tăng khả năng truy cập ghi chép kế hoạch chăm sóc trước tại bệnh viện dùng Epic cho thấy tỷ lệ lượt điều trị có ghi chép truy cập được trong ACP Navigator tăng từ 28,1 phần trăm lên 41,6 phần trăm sau can thiệp, và lượt xem vị trí tập trung này cũng tăng [B2]. Bài học cho MRQC không phải sao chép giao diện Epic, mà là nguyên tắc: nguyện vọng phải có một nơi tập trung duy nhất, có phiên bản, tìm thấy trong vài thao tác, và chất lượng đo bằng khả năng truy cập được chứ không phải số ghi chú đã viết. Ghi chú tự do chứa nguyện vọng nhưng không ai tìm thấy trong ca trực đêm thì về mặt an toàn gần như không tồn tại.

Mẫu trao đổi bệnh nặng có cấu trúc cũng cho thấy nội dung tối thiểu cần kiểm tra: hiểu biết của người bệnh hoặc gia đình về bệnh, hy vọng, nỗi lo, tiên lượng đã trao đổi, điều quan trọng nhất và khuyến nghị lâm sàng [B1]. Đây là khung kiểm tra nội dung cuộc trao đổi, không phải đếm số lần hội chẩn.

### 3.2 Oracle Health: nhận diện sớm bằng luật, danh sách việc và kế hoạch liên ngành

Oracle Health công bố giải pháp Palliative Care cho nội trú cấp tính gồm các luật Discern trên nền Millennium theo dõi chỉ số lâm sàng để nhận diện người bệnh hưởng lợi từ can thiệp giảm nhẹ, thuật toán nhận diện sớm cảnh báo dựa trên biến cố lâm sàng đủ điều kiện hoặc sử dụng dịch vụ cao, danh sách việc điện tử cho nhân viên giảm nhẹ, tài liệu điện tử theo vai trò, kế hoạch chăm sóc liên ngành phục vụ cách tiếp cận đa chuyên khoa và mục tiêu riêng của người bệnh, cùng khả năng phân tích gồm bảng điều khiển và báo cáo [B3]. Tài liệu cấu hình của Oracle Health cũng cho thấy các loại tài liệu kế hoạch chăm sóc trước được ánh xạ riêng trong bảng người bệnh, gồm y lệnh y tế mang theo được, y lệnh không hồi sức, di chúc sống và ủy quyền [B4].

Hai điểm đáng học: thứ nhất, nhận diện nhu cầu giảm nhẹ là việc hệ thống chủ động gợi ý bằng tiêu chí, không chờ bác sĩ điều trị nhớ ra khi bệnh đã rất nặng; thứ hai, mỗi loại văn bản nguyện vọng có loại tài liệu riêng, không gộp chung thành một tệp đính kèm vô danh. Nhưng cảnh báo tự động chỉ tạo danh sách ứng viên; quyết định người bệnh có nhu cầu giảm nhẹ và nội dung kế hoạch vẫn là của con người, và MRQC phải kiểm tra cả hai phía: ứng viên bị bỏ sót và cảnh báo bị bỏ qua không lý do.

### 3.3 MEDITECH Expanse và TrakCare: nguyện vọng phải đi theo người bệnh qua các cơ sở

MEDITECH công bố tích hợp MyDirectives trong Expanse để bác sĩ xem tài liệu hiện có và tạo tài liệu mới, người bệnh qua cổng thông tin xem, chia sẻ số với người thân và cơ sở khác, tạo và duy trì chỉ thị trước dạng số; các tài liệu này khám phá được qua trao đổi thông tin y tế cấp bang và quốc gia [C5]. Đây là công bố của hãng và đối tác, chưa phải bằng chứng độc lập về mức độ sử dụng thực tế, nhưng chỉ rõ hướng thiết kế: nguyện vọng ghi ở một nơi phải hiện diện ở nơi khác khi người bệnh chuyển viện hoặc vào cấp cứu.

InterSystems TrakCare, hệ thống thông tin bệnh viện hợp nhất, được nhắc trong hai bối cảnh giảm nhẹ: quan hệ với Coordinate My Care thuộc The Royal Marsden NHS Foundation Trust ở London, nơi kế hoạch cuối đời gồm nơi mong muốn qua đời và y lệnh không hồi sức được truyền thông giữa các nhà cung cấp để xe cấp cứu và dịch vụ khẩn biết nguyện vọng [C6]; và hồ sơ chăm sóc cộng đồng của Ireland triển khai trên TrakCare cho cộng đồng, chăm sóc giảm nhẹ chuyên khoa, sức khỏe tâm thần trẻ em và chăm sóc tại nhà trên một nền hợp nhất [C7]. Điểm chung là kế hoạch cuối đời chỉ có giá trị khi dịch vụ khẩn cấp và tuyến cộng đồng đọc được, không nằm khóa trong hồ sơ nội trú của một bệnh viện.

### 3.4 NHS, ReSPECT và NICE: khuyến nghị cấp cứu cá thể hóa, thuốc dự phòng cá thể hóa

Quá trình ReSPECT của Vương quốc Anh giúp người bệnh cùng bác sĩ và điều dưỡng thảo luận, thống nhất và ghi khuyến nghị về loại chăm sóc và điều trị muốn hoặc không muốn được cân nhắc trong cấp cứu, gồm điều quan trọng với người bệnh, khuyến nghị lâm sàng về trần điều trị và quyết định hồi sức tim phổi, năng lực quyết định, người tham gia và chữ ký bác sĩ chịu trách nhiệm cấp cao [A8][C9]. ReSPECT không phải văn bản pháp lý ràng buộc tự thân mà là bản ghi khuyến nghị lâm sàng; phân biệt này quan trọng cho thiết kế hồ sơ: hệ thống phải phân biệt rõ nguyện vọng của người bệnh, khuyến nghị của bác sĩ và y lệnh có hiệu lực, không gộp ba thứ thành một ô tích. Kế hoạch chăm sóc trước tại NHS cũng được mô tả là tài liệu không ràng buộc pháp lý ghi nguyện vọng tương lai, có thể lưu trong hồ sơ máy tính NHS để mọi nhân viên y tế truy cập và giữ tại nơi chăm sóc [A10].

Hướng dẫn NICE NG31 về chăm sóc người lớn hấp hối những ngày cuối yêu cầu cách tiếp cận cá thể hóa khi kê thuốc dự phòng, ghi rõ chỉ định và liều, đánh giá thuốc có thể cần cho triệu chứng dự kiến như kích động, lo âu, khó thở, buồn nôn, dịch tiết hô hấp và đau, kê thuốc và đường dùng phù hợp càng sớm càng tốt và rà soát khi nhu cầu thay đổi [A11]. Tuyên bố chất lượng của NICE đo tỷ lệ người lớn được nhận diện ở những ngày cuối có nhu cầu kê đơn được đánh giá và được kê thuốc dự phòng với chỉ định, liều và đường dùng cá thể hóa [A12]. Đây là mẫu chỉ số MRQC nên học: tử số và mẫu số rõ, cá thể hóa là điều kiện đạt, không phải có bất kỳ đơn thuốc dự phòng nào cũng đạt.

### 3.5 Tổ chức Y tế Thế giới: giảm nhẹ là quyền, opioid là thuốc thiết yếu, thiếu tiếp cận là vấn đề hệ thống

Tổ chức Y tế Thế giới nêu chăm sóc giảm nhẹ cải thiện chất lượng sống của người bệnh và gia đình đối mặt bệnh đe dọa tính mạng, được công nhận rõ trong quyền con người về sức khỏe; đau và khó thở là hai triệu chứng thường gặp và nghiêm trọng nhất; opioid thiết yếu để kiểm soát đau và có thể giảm khó thở; mỗi năm ước tính 56,8 triệu người cần chăm sóc giảm nhẹ, phần lớn ở nước thu nhập thấp và trung bình [A13]. Thuốc giảm nhẹ gồm thuốc giảm đau nằm trong danh mục thuốc thiết yếu của Tổ chức Y tế Thế giới [A13]. Hệ quả cho kiểm tra chất lượng: hồ sơ ghi đau nặng nhiều ngày mà không có thuốc giảm đau phù hợp, hoặc không có thuốc cứu hộ, là tín hiệu chất lượng cần rà soát, đồng thời phải phân biệt thiếu thuốc do cung ứng với thiếu chỉ định do ghi chép. Không được suy diễn mọi trường hợp không dùng opioid là lỗi của bác sĩ khi nguồn cung và quy định thuốc kiểm soát có thể là nút thắt hệ thống.

## 4. Pháp lý và chuẩn Việt Nam

Các nguồn tìm được cho thấy Quyết định 183/QĐ-BYT ngày 25 tháng 1 năm 2022 ban hành Hướng dẫn chăm sóc giảm nhẹ, áp dụng tại cơ sở khám bệnh chữa bệnh nhà nước và tư nhân trên cả nước [B14][C15]. Nội dung hướng dẫn được mô tả gồm nguyên tắc giảm nhẹ, giao tiếp, kiểm soát triệu chứng, chăm sóc tâm lý xã hội và tâm linh, bệnh nặng, sa sút trí tuệ và suy yếu, chăm sóc cuối đời, chăm sóc tại nhà, kế hoạch ra viện và tích hợp hệ thống y tế; giảm nhẹ có thể bắt đầu sớm song song điều trị chữa bệnh hoặc kéo dài sự sống và không cố ý làm nhanh cái chết [C15]. Nguồn thứ cấp cũng nhắc Luật Khám bệnh, chữa bệnh số 15/2023/QH15 hiệu lực từ ngày 1 tháng 1 năm 2024 quy định quyền được thông tin và quyền từ chối khám chữa bệnh theo điều kiện của luật, và điều 15 về việc thực hiện ý chí bằng văn bản hợp pháp đã bày tỏ trước khi người thành niên mất năng lực hành vi dân sự [C15].

Chưa xác minh gốc từng điều của Quyết định 183/QĐ-BYT, chưa xác minh gốc từng điều của Luật Khám bệnh, chữa bệnh số 15/2023/QH15, và chưa xác minh gốc quy định về thuốc gây nghiện, thuốc hướng thần và đơn thuốc kiểm soát áp dụng cho opioid giảm nhẹ tại nhà trong vòng nghiên cứu này. Không trình bày điều khoản, ngưỡng triệu chứng, thời hạn rà soát kế hoạch, giá trị pháp lý của văn bản nguyện vọng hay nghĩa vụ báo cáo nào như quy định pháp luật đã xác minh. Trước khi biến bất kỳ nội dung nào ở mục này thành tiêu chí chấm điểm bắt buộc, phải đối chiếu văn bản gốc trên cổng thông tin cơ quan ban hành và ghi phiên bản văn bản vào tiêu chí. Đặc biệt, quyết định giới hạn can thiệp và không hồi sức là vùng nhạy cảm pháp lý và đạo đức: MRQC chỉ kiểm tra hồ sơ có ghi quá trình trao đổi, người tham gia, căn cứ và phê duyệt theo quy trình nội bộ hay không, không tự tạo ra căn cứ pháp lý cho quyết định lâm sàng.

## 5. Hãng Việt Nam: VNPT, Viettel, FPT và khoảng trống công bố chuyên sâu giảm nhẹ

VNPT-HIS được giới thiệu là phần mềm quản lý khám chữa bệnh với các phân hệ tiếp đón, khám bệnh, bảo hiểm y tế, viện phí, nội trú, cận lâm sàng và dược, kèm hồ sơ bệnh án điện tử hóa và liên thông giữa các bệnh viện cùng hệ thống [C16]. VNPT EMR hỗ trợ lập, cập nhật, xem, ký và lưu trữ hồ sơ bệnh án, quản lý mượn trả và cấp quyền truy cập, tích hợp ký số từ xa và kết nối HIS, LIS, RIS-PACS [C17]. FPT.eHospital 2.0 là hệ thống quản lý bệnh viện thông minh lấy người bệnh làm trung tâm, tích hợp chữ ký số, hồ sơ bệnh án điện tử và bảo hiểm, hướng bệnh viện không giấy [C18]; FPT.EMR quản lý vòng đời hồ sơ bệnh án, biểu mẫu, ký số và đính kèm tài liệu số hóa [C19]. Viettel công bố giải pháp bệnh án điện tử hướng bệnh viện không giấy tờ, tích hợp dữ liệu và nghiệp vụ HIS, kết nối LIS và PACS [C20].

Trong các công bố tìm được, chưa thấy hãng Việt Nam nào công bố chuyên sâu mô đun chăm sóc giảm nhẹ gồm nhận diện nhu cầu bằng tiêu chí, nơi tập trung nguyện vọng, thang triệu chứng lặp lại, thuốc dự phòng cá thể hóa và bàn giao về nhà có đầu mối ngoài giờ. Đây là khoảng trống công bố, không phải bằng chứng các hệ thống không có chức năng tùy biến theo bệnh viện. Các con số và tính năng trên là công bố tiếp thị của hãng và bài tổng hợp, chưa phải bằng chứng độc lập về hiệu quả lâm sàng, không làm mốc cam kết cho OpenHIS. Cơ hội khác biệt của OpenHIS nằm ở lớp kiểm soát chất lượng: hãng HIS tập trung vận hành khám chữa bệnh, còn MRQC kiểm tra chuỗi nguyện vọng tới chăm sóc thực tế có khớp nhau không, thứ ít được công bố.

## 6. Đề xuất P0–P2 theo mẫu 3

Giao diện theo mẫu 3 đã duyệt: thanh trên xanh biển đậm `#003087`, menu ngang, không thanh bên, nội dung full màn hình, nền trắng nghiêm túc, bảng và chữ là chính, không thẻ nhiều màu. Mọi nhãn tiếng Việt có dấu đầy đủ.

### P0 — nền kiểm tra chuỗi nguyện vọng và triệu chứng

- Bảng kiểm tra chuỗi chăm sóc giảm nhẹ theo người bệnh: một dòng cho mỗi người bệnh có nhu cầu giảm nhẹ, các cột là nhận diện, trao đổi mục tiêu, nguyện vọng và người đại diện, triệu chứng gần nhất, thuốc dự phòng, kế hoạch những ngày cuối, bàn giao và khép kín; ô trống hiện rõ là thiếu, không ẩn sau điểm tổng.
- Nhận diện nhu cầu giảm nhẹ: tiêu chí kích hoạt, ngày nhận diện, người chịu trách nhiệm, trạng thái hội chẩn và lý do nếu ứng viên do hệ thống gợi ý bị bác bỏ.
- Mục tiêu chăm sóc và nguyện vọng: nội dung trao đổi có cấu trúc, người đại diện, giới hạn can thiệp, quyết định hồi sức, nơi chăm sóc mong muốn, phiên bản hiện hành và lịch rà soát; bản cũ giữ nguyên, không sửa hồi tố.
- Triệu chứng và thuốc: thang triệu chứng lặp lại theo thời gian, thuốc nền và cứu hộ, thuốc đi kèm phòng táo bón và buồn nôn, đánh giá lại sau can thiệp và cảnh báo đau nặng kéo dài không có kế hoạch.

### P1 — những ngày cuối và bàn giao

- Kế hoạch những ngày cuối: nhận diện hấp hối, rà soát thuốc, thuốc dự phòng cá thể hóa theo từng triệu chứng dự kiến, đường dùng thay thế, chăm sóc miệng da và quyết định dịch truyền, dinh dưỡng nhân tạo ghi riêng từng quyết định.
- Bàn giao về nhà và cộng đồng: tóm tắt kế hoạch một trang cho gia đình, thuốc mang về và hướng dẫn dùng, đầu mối liên lạc ngoài giờ, lịch thăm, tiêu chí quay lại và xác nhận tuyến nhận đã đọc kế hoạch.
- Khớp nguyện vọng với chăm sóc thực tế: đối soát can thiệp đã thực hiện với giới hạn đã ghi, ghi nhận sai lệch và lý do, liên kết kiểm thảo tử vong và hỗ trợ gia đình sau tử vong.

### P2 — phân tích và cải tiến

- Chỉ số phân tầng theo khoa, bệnh chính và nơi chăm sóc: thời gian từ nhận diện tới trao đổi mục tiêu, tỷ lệ có nguyện vọng truy cập được, tỷ lệ thuốc dự phòng cá thể hóa, mức cải thiện triệu chứng và sai lệch nguyện vọng; luôn hiện mẫu số và tỷ lệ thiếu dữ liệu.
- Gợi ý ứng viên bằng luật minh bạch và, khi đủ dữ liệu, mô hình dự báo có kiểm định; gợi ý chỉ tạo danh sách rà soát, con người xác nhận, và MRQC kiểm tra độ chính xác gợi ý định kỳ.
- Chia sẻ kế hoạch qua liên thông với tuyến cộng đồng và cấp cứu theo chuẩn dữ liệu, kèm kiểm soát truy cập và nhật ký xem kế hoạch nhạy cảm.

## 7. Quyết định senior tự phê duyệt

Senior tự phê duyệt 9 quyết định sau, áp dụng cho thiết kế vòng sau, ghi rõ để người dùng đọc trong tài liệu:

1. Chuỗi nguyện vọng tới chăm sóc thực tế là đơn vị chấm, không phải phiếu hội chẩn giảm nhẹ. Phiếu đầy đủ mà nguyện vọng không tìm thấy khi trực đêm vẫn là lỗi chất lượng.
2. Nguyện vọng có một nơi tập trung duy nhất, có phiên bản và lịch rà soát. Ghi chú tự do chỉ là bằng chứng bổ sung, không thay thế bản nguyện vọng hiện hành.
3. Phân biệt ba lớp: nguyện vọng của người bệnh, khuyến nghị của bác sĩ và y lệnh có hiệu lực. Hệ thống không gộp ba lớp thành một ô tích, và sai lệch giữa các lớp phải hiện rõ.
4. Nhận diện nhu cầu giảm nhẹ do hệ thống gợi ý bằng tiêu chí minh bạch, con người xác nhận hoặc bác bỏ có lý do. Không dùng điểm dự báo không giải thích được làm căn cứ duy nhất.
5. Triệu chứng chấm theo thang chuẩn lặp lại và mức thay đổi sau can thiệp, không chấm theo cảm tính một lần. Thiếu đánh giá lại sau thuốc cứu hộ là thiếu sót riêng.
6. Thuốc dự phòng chỉ đạt khi cá thể hóa chỉ định, liều, đường dùng và điều kiện dùng cho từng triệu chứng dự kiến. Đơn sao chép nguyên mẫu không cá thể hóa không tính đạt.
7. Quyết định giới hạn can thiệp và hồi sức kiểm tra quá trình: trao đổi, người tham gia, năng lực quyết định, căn cứ và phê duyệt. MRQC không quyết định thay lâm sàng và không tự tạo căn cứ pháp lý.
8. Bàn giao về nhà chỉ khép kín khi tuyến nhận và gia đình xác nhận đã nhận kế hoạch, thuốc và đầu mối ngoài giờ. In giấy ra viện chưa phải bàn giao xong.
9. MRQC chỉ kiểm tra và đối soát hồ sơ chăm sóc giảm nhẹ, không điều hành chăm sóc giảm nhẹ và không quyết định thay lâm sàng; mọi chỉ số hiện mẫu số, tỷ lệ thiếu dữ liệu và phân tầng, không xếp hạng khoa bằng một con số duy nhất.

## 8. Rủi ro và Residual

- Residual pháp lý: chưa xác minh gốc từng điều của Quyết định 183/QĐ-BYT, Luật Khám bệnh, chữa bệnh số 15/2023/QH15 và quy định thuốc kiểm soát; tiêu chí chấm bắt buộc phải chờ đối chiếu văn bản gốc.
- Residual dữ liệu: nguyện vọng, người đại diện và giới hạn can thiệp có thể chưa có trường dữ liệu cấu trúc trong hệ thống hiện tại; vòng thiết kế phải kiểm kê API và cơ sở dữ liệu trước khi hứa màn hình.
- Residual đo lường: khớp nguyện vọng với chăm sóc thực tế cần định nghĩa sai lệch và người phân xử; không tự động kết luận vi phạm nguyện vọng chỉ từ mã thủ thuật.
- Residual đạo đức và riêng tư: kế hoạch cuối đời là dữ liệu cực kỳ nhạy cảm; quyền xem phải hẹp, có nhật ký, và hiển thị cảnh báo trên màn hình chung phải cân bằng giữa tìm thấy nhanh và lộ thông tin.
- Residual cung ứng thuốc: thiếu opioid hoặc thuốc dự phòng có thể do cung ứng và quy định thuốc kiểm soát; chỉ số phải tách thiếu chỉ định khỏi thiếu thuốc tại kho.
- Chưa đăng nhập, chưa chạm dữ liệu thật trong vòng nghiên cứu này; hiện trạng dựa trên tài liệu vòng 1–66, cần kiểm chứng live ở vòng thiết kế và triển khai.

## 9. Nguồn

Phân loại: A là cơ quan chuẩn hoặc tổ chức quốc tế, B là hãng hoặc tạp chí chuyên ngành, C là nguồn thứ cấp và công bố tiếp thị.

- [B1] Kaiser Permanente, Life Care Planning trên Epic tùy biến, Journal of Pain and Symptom Management 2023: https://www.researchgate.net/publication/369965238_Evolving_Advance_Care_Planning_in_a_Health_Ecosystem_The_Kaiser_Permanente_Experience
- [B2] Can thiệp ACP Navigator trên Epic, Journal of Pain and Symptom Management: https://www.jpsmjournal.com/article/S0885-3924(21)00333-X/fulltext
- [B3] Oracle Health Palliative Care: https://wiki.cerner.com/display/public/performanceimprovementHP/About+Oracle+Health+Palliative+Care
- [B4] Oracle Health, cấu hình tài liệu kế hoạch chăm sóc trước: https://docs.oracle.com/en/industries/health/oracle-health-ehr/ehrcg/configure-existing-advance-care-planning-documents-settings.html
- [C5] MEDITECH Expanse tích hợp MyDirectives, công bố đối tác: https://www.linkedin.com/posts/dburdette_himss26-activity-7452346619926073344-7g_x
- [C6] InterSystems và Coordinate My Care, kế hoạch cuối đời: https://www.intersystems.com/jp/jp-pulse-blog/r-e-s-p-e-c-t-ending-life-with-dignity/
- [C7] TrakCare cho hồ sơ chăm sóc cộng đồng Ireland gồm chăm sóc giảm nhẹ chuyên khoa, công bố thứ cấp: https://www.linkedin.com/posts/gary-mooney_the-hse-community-care-record-will-be-deployed-activity-7424819487457153024-IyKY
- [A8] ReSPECT, hướng dẫn người bệnh NHS: https://www.walsallhealthcare.nhs.uk/wp-content/uploads/2020/08/10-ReSPECT-Patient-Guide-v1.0_2017_04_29.pdf
- [C9] Tổng hợp ReSPECT trong cấp cứu, nguồn thứ cấp: https://revisemrcem.com/clinical-pathways/respect-form-ed
- [A10] Kế hoạch chăm sóc trước cho người lớn, NHS Thames Valley: https://thamesvalley.icb.nhs.uk/doclink/tv-icb-2026-advance-care-plan-for-adults-1/eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0di1pY2ItMjAyNi1hZHZhbmNlLWNhcmUtcGxhbi1mb3ItYWR1bHRzLTEiLCJpYXQiOjE3NzgyNDcxMTYsImV4cCI6MTc3ODMzMzUxNn0.F6JdbYE6pwn0iH989mzUL1fqhLUWWKfTEwK6mj7AODw
- [A11] NICE NG31, chăm sóc người lớn hấp hối những ngày cuối: https://s3.eu-west-2.amazonaws.com/nhsbn-static/Other/2018/NICE%20-%20Care%20of%20dying%20adults%202015.pdf
- [A12] NICE, tuyên bố chất lượng thuốc dự phòng: https://www.nice.org.uk/guidance/qs144/chapter/quality-statement-3-anticipatory-prescribing
- [A13] Tổ chức Y tế Thế giới, chăm sóc giảm nhẹ: https://www.who.int/news-room/fact-sheets/detail/palliative-care
- [B14] Hướng dẫn chăm sóc giảm nhẹ kèm quyết định Bộ Y tế, bản sao tài liệu: https://files01.duytan.edu.vn/svruploads/kdieuduong-duytan/upload/2022/12/18/cham-soc-giam-nhe.pdf
- [C15] Tổng hợp chăm sóc giảm nhẹ người cao tuổi tại Việt Nam, nguồn thứ cấp: https://healthylongevity.vn/palliative-care-for-older-people-in-viet-nam-integrating-symptom-relief-goals-of-care-and-family-support-across-the-care-continuum
- [C16] VNPT-HIS, giới thiệu giải pháp: https://mst.gov.vn/cac-giai-phap-san-pham-cntt-huu-ich-cho-nganh-y-te-19799502.htm
- [C17] VNPT EMR và lộ trình hồ sơ bệnh án điện tử: https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
- [C18] FPT.eHospital 2.0: https://fpt-is.com/en/ehospital-2-0/
- [C19] FPT.EMR: https://fpt-is.com/en/emr/
- [C20] Viettel EMR hướng bệnh viện không giấy tờ: https://solutions.viettel.vn/vi/tin-tuc-su-kien/giai-phap-benh-an-dien-tu-emr-viettel-huong-toi-benh-vien-khong-giay-to.html
