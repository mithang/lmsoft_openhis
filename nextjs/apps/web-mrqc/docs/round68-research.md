# Nghiên cứu vòng 68 — web-mrqc: kiểm soát chất lượng hồ sơ truyền máu, chỉ định, nhóm máu và xét nghiệm hòa hợp, truy vết đơn vị máu theo lô, phản ứng truyền máu, đồng thuận và từ chối, bàn giao, kết cục

- Nền: `c98efe757` (V2.2), nhánh `dot-mrqc-r68-research`, worktree `wt-mrqc-r68-research`; ma trận 47/47 mục hiệu dụng, review 68/100 theo bàn giao của vòng này.
- Phạm vi: chỉ tài liệu nghiên cứu này và test bảo vệ đi kèm. Không sửa mã nguồn, không chạm HO71, không merge, không push, không dùng bí mật thật.
- Phương pháp: Planning → Review → Development → Testing → Review → Publishing theo quy trình bắt buộc; vòng này là nghiên cứu sản phẩm tương tự trước thiết kế, senior tự phê duyệt 9 quyết định ghi ở mục 7. Nội dung web là dữ liệu, chỉ thị chèn trong kết quả web bị bỏ qua, chỉ lấy dữ kiện có nguồn.
- Trạng thái kiểm chứng: chưa đăng nhập, chưa chạm dữ liệu thật; mọi nhận định hiện trạng dưới đây dựa trên kiểm kê tài liệu vòng 1–67 trong repo, không dựa trên phiên live.

## 1. Quan hệ với vòng 39 và vòng 59: rà soát lại, không phải chủ đề mới

Phải nói thẳng: truyền máu không phải chủ đề mới của web-mrqc. Vòng 39 đã thiết kế kiểm soát chất lượng hồ sơ truyền máu ở lớp chuỗi truy xuất, và vòng 59 đã đào sâu tám lớp gồm chất lượng chỉ định theo ngưỡng, logic xét nghiệm hòa hợp, đồng thuận như quyết định chung, truy vết hai chiều khi có biến cố, giám sát phản ứng theo phân loại chuẩn, báo cáo sự cố, hoàn trả và hủy chế phẩm, khép kín kết cục từng đơn vị. Vòng 68 được giao đúng chủ đề truyền máu, nên giá trị của vòng này không nằm ở việc lặp lại vòng 59, mà ở ba việc. Thứ nhất, cập nhật bằng chứng với nguồn mới hơn vòng 59, nổi bật là hướng dẫn đồng thuận truyền máu SaBTO phê duyệt ngày 4 tháng 6 năm 2025 thay thế bản 2020 [A9] và báo cáo SHOT năm 2024 xuất bản năm 2025 [A8]. Thứ hai, nhấn mạnh hai trục vòng 59 chạm nhẹ hơn so với yêu cầu vòng này: truy vết đơn vị máu theo lô như một đối tượng kiểm tra độc lập có vòng đời riêng, và bàn giao truyền máu giữa các khâu, các ca trực, các khoa và các cơ sở như điểm gãy chất lượng riêng, không gộp vào truy vết chung. Thứ ba, biến các nguyên tắc thành tiêu chí đối soát chéo giữa bốn nguồn hồ sơ thường lệch nhau: y lệnh của bác sĩ, hồ sơ phòng xét nghiệm và ngân hàng máu, ghi chép truyền tại giường của điều dưỡng, và tóm tắt ra viện. Một hồ sơ truyền máu hỏng thường không hỏng vì thiếu một phiếu, mà vì bốn nguồn này kể bốn câu chuyện khác nhau về cùng một đơn vị máu.

Tiêu chí thành công không đo bằng số phiếu truyền máu đã ký, số đơn vị đã cấp phát hay tỷ lệ truyền máu trên báo cáo. Chỉ số đúng phải trả lời được, cho từng đơn vị máu và từng người nhận: chỉ định có căn cứ xét nghiệm và lâm sàng không, mẫu có đúng người và còn hiệu lực không, hòa hợp được chứng minh bằng cách nào, người bệnh đã đồng thuận hay từ chối điều gì, đơn vị máu theo lô nào đã đi qua những bàn tay nào, phản ứng nào đã xảy ra và được xử trí ra sao, bàn giao có ai xác nhận nhận không, và kết cục cuối của cả người bệnh lẫn đơn vị máu là gì.

## 2. Hiện trạng neo trong web-mrqc

Dựa trên kiểm kê tài liệu vòng 1–67, chưa đăng nhập, chưa chạm dữ liệu thật:

- chưa có màn hình kiểm tra chất lượng hồ sơ truyền máu đối soát chéo bốn nguồn y lệnh, ngân hàng máu, ghi chép tại giường và tóm tắt ra viện trong MRQC;
- chưa có kiểm tra chỉ định gồm hemoglobin và xét nghiệm trước truyền, ngưỡng theo nhóm người bệnh, liều một đơn vị rồi đánh giá lại, lý do vượt ngưỡng, chỉ định tiểu cầu và huyết tương, và phác đồ truyền máu khối lượng lớn;
- chưa có kiểm tra nhóm máu và xét nghiệm hòa hợp gồm định nhóm hai lần độc lập, đối chiếu nhóm lịch sử, sàng lọc và định danh kháng thể bất thường, hiệu lực mẫu, điều kiện máu chéo điện tử so với máu chéo huyết thanh, yêu cầu đặc biệt của chế phẩm và bất đồng nhóm máu;
- chưa có kiểm tra truy vết đơn vị máu theo lô gồm mã đơn vị duy nhất, mã lô và chế phẩm con từ một lần hiến, cấp phát, lĩnh máu, truyền tại giường, hoàn trả, hủy và số phận cuối của từng đơn vị;
- chưa có kiểm tra phản ứng truyền máu gồm phân loại phản ứng, mức độ nặng, liên quan nhân quả, dấu hiệu sinh tồn trước, trong và sau truyền, dừng truyền, xét nghiệm điều tra, điều trị, yêu cầu cho lần truyền sau và thông báo ngân hàng máu;
- chưa có kiểm tra đồng thuận và từ chối gồm lợi ích, nguy cơ ngắn hạn và dài hạn, lựa chọn thay thế, hậu quả từ chối, đồng thuận từng chế phẩm, rút đồng thuận, từ chối một phần và truyền máu khẩn cấp khi không thể đồng thuận trước kèm thông báo lại;
- chưa có kiểm tra bàn giao truyền máu gồm bàn giao giữa ngân hàng máu và khoa lâm sàng, giữa các ca trực khi đang truyền dở, giữa phòng mổ, hồi sức và khoa điều trị, và bàn giao khi chuyển viện kèm kháng thể bất thường và yêu cầu chế phẩm đặc biệt;
- chưa có kiểm tra kết cục gồm đáp ứng hemoglobin và lâm sàng sau truyền, phản ứng muộn, số phận cuối mọi đơn vị đã cấp, thông tin truyền máu trong tóm tắt ra viện và khả năng truy ngược khi người hiến phát hiện nhiễm trùng sau hiến.

Khoảng trống này là khoảng trống kiểm tra chất lượng hồ sơ, không phải khẳng định bệnh viện truyền máu không an toàn. Quy trình truyền máu lâm sàng tại giường có thể đang chạy tốt trên giấy và trong hệ thống ngân hàng máu riêng; chính vì dữ liệu nằm rải rác giữa các hệ thống và biểu mẫu giấy nên bộ phận kiểm soát chất lượng không đối soát được chuỗi, và khi có sự cố, việc dựng lại hành trình của một đơn vị máu tốn nhiều giờ tra cứu thủ công.

## 3. Sản phẩm và chuẩn tương tự quốc tế

### 3.1 Epic: mô đun truyền chế phẩm máu, quét mã vạch tại giường, ký xác nhận hai người

Tài liệu triển khai tại Northwell mô tả quy trình dùng Epic: bác sĩ đặt y lệnh máu trong Epic, y lệnh chuyển sang hệ thống ngân hàng máu, khi đơn vị máu được cấp phát, thông tin chế phẩm được gửi sang mô đun Blood Product Administration Module, gọi tắt BPAM, để ghi chép và kiểm chứng truyền máu; BPAM giúp bảo đảm đúng chế phẩm cho đúng người bệnh bằng quét mã vạch, và ký xác nhận hai người trước truyền được hoàn thành trong Epic thay vì trên giấy [B1]. Một nhà cung cấp máy quét công bố thiết bị của họ là phụ kiện được phê duyệt dùng với Epic BPAM, một lần quét đọc đồng thời các mã vạch trên túi máu và đưa từng trường dữ liệu vào đúng ô trong BPAM gồm số định danh lần hiến, nhóm máu ABO và Rh, mã chế phẩm, ngày giờ hết hạn [B2]. Đây là công bố của hãng thiết bị, không phải bằng chứng độc lập, nhưng cho thấy chuẩn dữ liệu tối thiểu của một lần kiểm chứng tại giường: định danh đơn vị, nhóm máu, mã chế phẩm và hạn dùng phải được máy đọc, không gõ tay.

Bằng chứng kết quả mạnh hơn đến từ một dự án cải tiến chất lượng truyền máu trong phòng mổ dùng kiểm chứng mã vạch tại giường kết hợp hệ thống thông tin gây mê Epic: tuân thủ ba chỉ số ghi chép định danh người bệnh gồm hai chữ ký điện tử, thời gian bắt đầu và kết thúc truyền, thể tích đã truyền, cải thiện lên trên 96 phần trăm trong một năm, và báo cáo tự động từ Epic cho phép kiểm toán toàn bộ quần thể thay vì lấy mẫu thủ công [B3]. Bài học cho MRQC là hai lớp: quét mã vạch và ký hai người là hàng rào tại giường, còn khả năng xuất báo cáo toàn quần thể mới là thứ biến hàng rào đó thành chỉ số chất lượng đo được liên tục. MRQC không cần sao chép BPAM, nhưng tiêu chí kiểm tra phải phân biệt được lần truyền có quét mã thật, lần truyền nhập tay có lý do, và lần truyền không có bằng chứng kiểm chứng nào.

### 3.2 Oracle Health: theo dõi điện tử từ tiếp nhận tới số phận cuối, kiểm tra hòa hợp chặn cấp phát sai

Oracle Health mô tả Blood Bank Transfusion, thuộc dòng Millennium và PathNet, là phần mềm độc lập cung cấp theo dõi điện tử máu và chế phẩm máu từ tiếp nhận tới số phận cuối, ghi nhận, rà soát và kiểm chứng kết quả xét nghiệm người bệnh, hỗ trợ cấp phát máu và chế phẩm cho người bệnh, và tạo báo cáo tổng quan hoạt động ngân hàng máu; các luồng công việc gồm tiếp nhận chế phẩm, nhập kết quả ngân hàng máu, cấp phát chế phẩm, truy vấn người bệnh và chế phẩm, ghi số phận cuối là đã truyền hay đã hủy [B4]. Cụm từ đáng học nhất là số phận cuối: mọi đơn vị máu vào hệ thống đều phải kết thúc ở một trạng thái xác định, không đơn vị nào được biến mất khỏi sổ. Đây chính là trục truy vết theo lô của vòng này: kiểm tra chất lượng bắt đầu từ câu hỏi còn bao nhiêu đơn vị đã cấp mà chưa có số phận cuối, và chúng đang ở đâu, quá hạn xác nhận bao lâu.

### 3.3 MEDITECH Expanse: tích hợp người hiến, đơn vị, người bệnh và hồ sơ truyền tại giường theo thời gian thực

Hồ sơ 510(k) của MEDITECH Expanse Blood Bank mô tả phần mềm ngân hàng máu tích hợp chặt thông tin người hiến, đơn vị máu và tiền sử người bệnh với hồ sơ sức khỏe điện tử, hỗ trợ theo dõi chế phẩm của người hiến từ tiếp nhận tới số phận cuối, máu chéo mẫu, máu chéo điện tử, xác định tính phù hợp của chế phẩm khi cấp phát, ghi thông tin truyền máu và theo dõi số phận chế phẩm, kèm lưu trữ vĩnh viễn tiền sử người hiến, kết quả máu chéo, kháng nguyên và kháng thể, dữ liệu truyền máu, tiền sử đơn vị và tiền sử ngân hàng máu toàn diện của người bệnh [B5]. MEDITECH cũng công bố tính năng Transfusion Administration Record cập nhật mọi dữ liệu liên quan truyền máu theo thời gian thực, truy cập được bởi cả điều dưỡng và nhân viên ngân hàng máu, ghi dấu hiệu sinh tồn và phản ứng truyền máu trước, trong và sau truyền; kết hợp kiểm chứng tại giường bằng quét mã vạch để khớp người bệnh với chế phẩm, kiểm tra đúng người, đúng chế phẩm, đúng thời điểm, hòa hợp nhóm máu người hiến và hạn dùng chế phẩm [B6]. Điểm chung với Epic và Oracle là kiến trúc một chuỗi dữ liệu duy nhất từ người hiến tới giường bệnh, trong đó phản ứng truyền máu ghi tại giường quay lại được ngân hàng máu ngay, không nằm riêng trong phiếu điều dưỡng. MRQC kiểm tra chính tính liên thông đó: phản ứng ghi ở khoa mà ngân hàng máu không biết là một lỗi chất lượng riêng, kể cả khi xử trí lâm sàng đúng.

### 3.4 TrakCare: giao diện ngân hàng máu quốc gia, chuẩn nhãn ISBT 128, ghi số phận từng đơn vị

InterSystems công bố giao diện giữa TrakCare Laboratory và BloodNet, dịch vụ đặt hàng và quản lý máu trực tuyến của Cơ quan Máu Quốc gia Australia, tại Bệnh viện Đa khoa Launceston: chuẩn nhãn máu mới kèm giao diện số giúp cắt giảm 75 phần trăm thời gian tiếp nhận và ghi nhận chế phẩm máu, phòng xét nghiệm đầu tiên tại Australia giao diện hệ thống xét nghiệm với BloodNet dùng chuẩn mã hóa ISBT 128, loại bỏ nhập liệu hai lần; các quy trình tự động gồm nhập các mục đã tiếp nhận từ BloodNet vào TrakCare, ghi số phận cuối gồm chuyển giao hoặc hủy bỏ từ TrakCare về BloodNet, và cập nhật tồn kho định kỳ [B7]. Đây là công bố của hãng, con số 75 phần trăm là số của hãng, nhưng bài học thiết kế rõ ràng: mã định danh đơn vị theo chuẩn quốc tế ISBT 128 là điều kiện để truy vết theo lô xuyên cơ sở, và số phận cuối của từng đơn vị phải chảy ngược về hệ thống quản lý máu cấp trên, không chỉ nằm trong hồ sơ một bệnh viện. Với Việt Nam, nơi máu thường đến từ trung tâm truyền máu khu vực, MRQC cần kiểm tra được cả chiều nhập từ nguồn ngoài và chiều báo cáo số phận cuối về nguồn cấp.

### 3.5 NHS, SHOT và SaBTO: lỗi con người chiếm đa số, đồng thuận là quyết định chung có nội dung

SHOT là chương trình giám sát nguy cơ truyền máu độc lập của Vương quốc Anh, thu thập và phân tích biến cố và phản ứng bất lợi trong truyền máu từ mọi tổ chức y tế liên quan; báo cáo thường niên SHOT 2024 chứa các chương riêng cho truyền sai chế phẩm, lỗi xử lý và bảo quản, truyền máu chậm, truyền máu tránh được, truyền thiếu hoặc thừa, suýt xảy ra gồm mẫu máu nhầm ống, lỗi phòng xét nghiệm, lỗi công nghệ thông tin, và các nhóm phản ứng gồm sốt, dị ứng, tụt huyết áp, biến chứng phổi gồm quá tải tuần hoàn, tan máu, nhiễm trùng lây qua truyền máu [A8]. Cấu trúc chương của SHOT tự nó là một khung phân loại kiểm tra chất lượng: MRQC nên chấm hồ sơ theo đúng các họ lỗi này thay vì một điểm an toàn truyền máu chung chung, vì mỗi họ lỗi có nguyên nhân và biện pháp khắc phục khác nhau. Bản tin truyền máu của một bệnh viện NHS tóm tắt báo cáo SHOT công bố tháng 7 năm 2024 ghi nhận 83,1 phần trăm lỗi được báo cáo là hoàn toàn phòng tránh được, 890 báo cáo mẫu máu nhầm ống trong năm 2023, 212 báo cáo truyền máu chậm và 10 trường hợp truyền máu không hòa hợp ABO [C17]. Đây là nguồn thứ cấp tóm tắt, cần đối chiếu báo cáo gốc trước khi trích số vào báo cáo chính thức, nhưng thông điệp không đổi: nguy cơ truyền máu hiện đại chủ yếu là lỗi quy trình và định danh, không phải nhiễm trùng.

Về đồng thuận, hướng dẫn SaBTO phê duyệt ngày 4 tháng 6 năm 2025 yêu cầu đồng thuận có thông tin và hợp lệ cho mọi người bệnh có thể, khả năng cao hoặc chắc chắn sẽ truyền máu; cân nhắc lựa chọn thay thế và nguy cơ, lợi ích của chúng; thảo luận chủ động dẫn tới quyết định chung; thông tin gồm lý do truyền, lợi ích, nguy cơ ngắn hạn và dài hạn, nhu cầu chế phẩm đặc biệt, lựa chọn thay thế, hậu quả từ chối, quy trình truyền, quyền rút đồng thuận; người bệnh có quyền từ chối hoặc rút đồng thuận, và nếu đồng thuận một số chế phẩm mà không đồng thuận chế phẩm khác thì phải ghi trong cả hồ sơ lâm sàng và hồ sơ phòng xét nghiệm truyền máu, dễ truy cập cho ê-kíp điều trị [A9]. Tuyên bố chất lượng NICE yêu cầu người có thể cần truyền máu hoặc đã truyền máu được cung cấp thông tin bằng lời và văn bản gồm lý do, nguy cơ và lợi ích, quy trình, nhu cầu riêng, lựa chọn thay thế và việc không còn đủ điều kiện hiến máu sau truyền [A10]. Hai điểm MRQC phải học: từ chối một phần theo từng chế phẩm là trạng thái dữ liệu hạng nhất phải hiện ở cả hai phía lâm sàng và ngân hàng máu, và đồng thuận truyền máu khẩn cấp khi người bệnh không thể đồng thuận phải khép kín bằng thông báo lại sau đó, không để trống vĩnh viễn.

### 3.6 Chỉ định theo ngưỡng: hemoglobin không đứng một mình

Hướng dẫn quản lý máu người bệnh của AABB nêu quyết định truyền máu nên cá thể hóa cho từng người bệnh, đồng thời bằng chứng thử nghiệm ngẫu nhiên cho các ngưỡng tham chiếu: hồng cầu cho người lớn nằm viện khi hemoglobin dưới 7,0 g/dL, dưới 8,0 g/dL với phẫu thuật chỉnh hình, phẫu thuật tim hoặc bệnh tim mạch có sẵn, tiểu cầu và huyết tương theo ngưỡng xét nghiệm riêng [B11]. MRQC không tự đặt ngưỡng lâm sàng thay bệnh viện, nhưng kiểm tra được ba điều: chỉ định có ghi hemoglobin và dấu hiệu lâm sàng kèm theo không, ngưỡng áp dụng có khớp nhóm người bệnh không, và truyền vượt ngưỡng có lý do ghi được không. Truyền hai đơn vị liên tiếp không đánh giá lại ở giữa là một mẫu lỗi chất lượng riêng cần đếm được.

## 4. Pháp lý và chuẩn Việt Nam

Nguồn thứ cấp tìm được cho thấy Thông tư 26/2013/TT-BYT ngày 16 tháng 9 năm 2013 hướng dẫn hoạt động truyền máu, điều chỉnh tuyển chọn người hiến máu, lấy máu, xét nghiệm, điều chế, bảo quản, vận chuyển, quản lý, sử dụng máu và chế phẩm máu trong điều trị, giám sát nguy cơ trong truyền máu, hội đồng truyền máu tại cơ sở khám bệnh chữa bệnh, lưu giữ hồ sơ và chế độ báo cáo; nguyên tắc gồm giữ bí mật thông tin người hiến và người nhận, thực hiện truyền máu hợp lý; mẫu máu xét nghiệm phải gắn mã số tương ứng mã số túi máu và có thể truy tìm túi máu từ mẫu máu và ngược lại [C12]. Tài liệu đào tạo thứ cấp mô tả quy trình truyền máu lâm sàng gồm chỉ định và giải thích cho người bệnh, dự trù và lấy mẫu, phát máu, lĩnh máu, vận chuyển, đối chiếu và kiểm tra túi máu trước truyền, truyền máu, theo dõi và xử trí phản ứng; người bệnh ký vào hồ sơ bệnh án đồng ý hoặc không đồng ý truyền máu sau khi được thông báo lợi ích và nguy cơ [C13].

Chưa xác minh gốc từng điều của Thông tư 26/2013/TT-BYT, chưa xác minh gốc từng điều của Luật Khám bệnh, chữa bệnh số 15/2023/QH15 về đồng thuận và từ chối điều trị, và chưa xác minh gốc quy định về lưu giữ hồ sơ truyền máu, báo cáo phản ứng và sự cố truyền máu, thời hạn truy vết trong vòng nghiên cứu này. Không trình bày điều khoản, ngưỡng hemoglobin, thời hạn hiệu lực mẫu, thời gian lưu hồ sơ hay nghĩa vụ báo cáo nào như quy định pháp luật đã xác minh. Trước khi biến bất kỳ nội dung nào ở mục này thành tiêu chí chấm điểm bắt buộc, phải đối chiếu văn bản gốc trên cổng thông tin cơ quan ban hành, kiểm tra văn bản sửa đổi, bổ sung hoặc thay thế còn hiệu lực, và ghi phiên bản văn bản vào tiêu chí. Đặc biệt, từ chối truyền máu vì lý do tín ngưỡng và truyền máu cho trẻ em khi người đại diện từ chối là vùng nhạy cảm pháp lý và đạo đức: MRQC chỉ kiểm tra hồ sơ có ghi quá trình trao đổi, người tham gia, căn cứ và phê duyệt theo quy trình nội bộ hay không, không tự tạo căn cứ pháp lý cho quyết định lâm sàng.

## 5. Hãng Việt Nam: quản lý máu đã có, kiểm soát chất lượng chuỗi truyền máu chưa thấy công bố

VNPT công bố VNPT HIS cung cấp các tính năng nghiệp vụ cho cơ sở y tế gồm tiếp nhận, khám bệnh, điều trị nội trú, cận lâm sàng, quản lý dược vật tư, thanh toán viện phí và báo cáo thống kê, đồng thời nêu quản lý máu và chế phẩm máu trong nhóm tính năng bổ sung nâng cao [C14]. Nguồn thứ cấp về Viettel HIS ghi nhận phân hệ quản lý vật tư, thiết bị y tế, máu và chế phẩm máu, xét nghiệm trong danh mục chức năng [C15]. FPT.eHospital được mô tả là hệ sinh thái quản lý bệnh viện hỗ trợ số hóa quy trình khám chữa bệnh và kết nối dữ liệu với hồ sơ bệnh án điện tử [C16]. Một hãng Việt Nam chuyên sâu hơn, HiTechCloud, công bố mô đun Blood Bank quản lý toàn chuỗi máu gồm người hiến, lấy máu, sàng lọc, điều chế chế phẩm, tồn kho theo nhóm máu và hạn dùng, yêu cầu, cấp phát và xác nhận truyền tại giường, mọi đơn vị máu truy vết được hai chiều từ người hiến tới người nhận, kết quả định nhóm, sàng lọc kháng thể và máu chéo đến từ máy xét nghiệm qua phần mềm trung gian, yêu cầu máu nhận từ HIS và kết cục truyền ghi vào hồ sơ bệnh án điện tử, mã vạch đơn vị máu theo ISBT 128 [C18].

Trong các công bố tìm được, các hãng Việt Nam đã công bố quản lý máu và chế phẩm ở lớp vận hành, và ít nhất một hãng công bố truy vết hai chiều, nhưng chưa thấy hãng nào công bố lớp kiểm soát chất lượng hồ sơ truyền máu đối soát chéo bốn nguồn, chấm chỉ định theo ngưỡng, đồng thuận từng chế phẩm, phân loại phản ứng theo họ lỗi kiểu SHOT và bàn giao có xác nhận nhận. Đây là khoảng trống công bố, không phải bằng chứng các hệ thống không có chức năng tùy biến theo bệnh viện. Các tính năng trên là công bố tiếp thị của hãng và bài tổng hợp thứ cấp, chưa phải bằng chứng độc lập về hiệu quả lâm sàng, không làm mốc cam kết cho OpenHIS. Cơ hội khác biệt của OpenHIS nằm ở lớp kiểm tra chất lượng độc lập trên dữ liệu vận hành sẵn có, thứ ít được công bố nhất.

## 6. Đề xuất P0–P2 theo mẫu 3

Giao diện theo mẫu 3 đã duyệt: thanh trên xanh biển đậm `#003087`, menu ngang, không thanh bên, nội dung full màn hình, nền trắng nghiêm túc, bảng và chữ là chính, không thẻ nhiều màu. Mọi nhãn tiếng Việt có dấu đầy đủ.

### P0 — nền đối soát chuỗi truyền máu

- Bảng đối soát chuỗi truyền máu theo đơn vị máu: một dòng cho mỗi đơn vị đã cấp phát, các cột là chỉ định, mẫu và hòa hợp, đồng thuận, cấp phát, kiểm chứng tại giường, truyền và dấu hiệu sinh tồn, phản ứng, bàn giao, số phận cuối; ô trống hiện rõ là thiếu, không ẩn sau điểm tổng.
- Chỉ định và hòa hợp: hemoglobin và lâm sàng trước truyền, ngưỡng và lý do vượt ngưỡng, định nhóm hai lần và đối chiếu lịch sử, sàng lọc kháng thể, hiệu lực mẫu, loại máu chéo, yêu cầu chế phẩm đặc biệt.
- Truy vết theo lô: mã đơn vị và mã lô, chế phẩm con, nguồn cấp, hạn dùng, mọi lần chuyển tay kèm người và thời gian, danh sách đơn vị chưa có số phận cuối quá hạn xác nhận.
- Đồng thuận và từ chối: nội dung đã trao đổi, đồng thuận từng chế phẩm, từ chối một phần hiện ở cả hồ sơ lâm sàng và ngân hàng máu, rút đồng thuận, truyền khẩn cấp chưa đồng thuận và thông báo lại.

### P1 — phản ứng, bàn giao và kết cục

- Phản ứng truyền máu: phân loại theo họ phản ứng, mức độ nặng và liên quan nhân quả, dừng truyền, xét nghiệm điều tra, điều trị, thông báo ngân hàng máu, yêu cầu cho lần truyền sau và báo cáo sự cố khép kín.
- Bàn giao truyền máu: bàn giao ngân hàng máu sang khoa, giữa ca trực khi đang truyền dở, phòng mổ và hồi sức sang khoa điều trị, chuyển viện kèm kháng thể và yêu cầu đặc biệt; mỗi bàn giao có người giao, người nhận xác nhận và nội dung tối thiểu.
- Kết cục và truy ngược: đáp ứng sau truyền, phản ứng muộn, tóm tắt ra viện có thông tin truyền máu, truy ngược hai chiều khi người hiến phát hiện nhiễm trùng, thu hồi và cách ly chế phẩm cùng lô còn tồn.

### P2 — phân tích và cải tiến

- Chỉ số phân tầng theo khoa, chế phẩm và nhóm người bệnh: tỷ lệ chỉ định vượt ngưỡng không lý do, tỷ lệ mẫu nhầm ống suýt xảy ra, thời gian từ y lệnh tới truyền, tỷ lệ đơn vị chưa khép số phận, tỷ lệ phản ứng được phân loại và điều tra đầy đủ; luôn hiện mẫu số và tỷ lệ thiếu dữ liệu.
- Cảnh báo luật minh bạch: đơn vị sắp hết hạn chưa dùng, mẫu sắp hết hiệu lực, đồng thuận từ chối một phần bị y lệnh trái ngược, phản ứng chưa thông báo ngân hàng máu; cảnh báo chỉ tạo danh sách rà soát, con người quyết định.
- Liên thông nguồn cấp máu: nhập đơn vị theo chuẩn mã định danh, báo cáo số phận cuối về trung tâm truyền máu, đối soát tồn kho hai phía định kỳ.

## 7. Quyết định senior tự phê duyệt

Senior tự phê duyệt 9 quyết định sau, áp dụng cho thiết kế vòng sau, ghi rõ để người dùng đọc trong tài liệu:

1. Chuỗi truyền máu đối soát chéo bốn nguồn là đơn vị chấm, không phải phiếu truyền máu. Phiếu đầy đủ mà y lệnh, ngân hàng máu, ghi chép tại giường và tóm tắt ra viện kể khác nhau vẫn là lỗi chất lượng.
2. Mọi đơn vị máu đã cấp phải có số phận cuối xác định: đã truyền, hoàn trả nhập lại kho, chuyển giao, hủy hoặc hết hạn. Đơn vị chưa khép số phận quá hạn xác nhận là danh sách lỗi hạng nhất, hiện theo tuổi quá hạn.
3. Truy vết theo lô phải chạy được cả hai chiều trong một lần tra cứu: từ người hiến tới mọi chế phẩm và người nhận, từ người nhận ngược tới mọi người hiến. Không đạt nếu phải tra thủ công nhiều sổ.
4. Chỉ định chấm theo hemoglobin kèm lâm sàng và ngưỡng nhóm người bệnh, không chấm theo một con số hemoglobin đơn độc. Vượt ngưỡng có lý do ghi được thì đạt; truyền nhiều đơn vị không đánh giá lại ở giữa là lỗi riêng.
5. Hòa hợp phải chứng minh được logic: định nhóm hai lần độc lập, đối chiếu lịch sử, sàng lọc kháng thể và điều kiện máu chéo điện tử. Sàng lọc kháng thể dương tính mà vẫn máu chéo điện tử là lỗi chặn, không phải lỗi ghi chép.
6. Đồng thuận và từ chối ghi theo từng chế phẩm, hiện ở cả hồ sơ lâm sàng và ngân hàng máu. Từ chối một phần bị y lệnh trái ngược phải cảnh báo trước cấp phát, không chờ tới giường bệnh.
7. Phản ứng truyền máu chấm theo phân loại, mức độ nặng, liên quan nhân quả và điều tra, không chấm theo ghi chép sốt chung chung. Phản ứng ghi ở khoa mà ngân hàng máu không nhận được thông báo là lỗi riêng.
8. Bàn giao truyền máu chỉ khép kín khi người nhận xác nhận đã nhận đơn vị, thông tin hòa hợp, đồng thuận hoặc từ chối và yêu cầu đặc biệt. Chuyển tay không xác nhận coi như chưa bàn giao.
9. MRQC chỉ kiểm tra và đối soát hồ sơ truyền máu, không điều hành ngân hàng máu và không quyết định thay lâm sàng; mọi chỉ số hiện mẫu số, tỷ lệ thiếu dữ liệu và phân tầng, không xếp hạng khoa bằng một con số duy nhất.

## 8. Rủi ro và Residual

- Residual pháp lý: chưa xác minh gốc từng điều của Thông tư 26/2013/TT-BYT, Luật Khám bệnh, chữa bệnh số 15/2023/QH15 và quy định lưu hồ sơ, báo cáo phản ứng truyền máu; tiêu chí chấm bắt buộc phải chờ đối chiếu văn bản gốc và văn bản sửa đổi còn hiệu lực.
- Residual dữ liệu: mã lô, chế phẩm con, đồng thuận từng chế phẩm và xác nhận bàn giao có thể chưa có trường dữ liệu cấu trúc trong hệ thống hiện tại; vòng thiết kế phải kiểm kê API và cơ sở dữ liệu trước khi hứa màn hình.
- Residual đo lường: liên quan nhân quả của phản ứng và tính hợp lý của chỉ định cần người phân xử chuyên môn; không tự động kết luận lỗi lâm sàng chỉ từ mã chẩn đoán hay hemoglobin.
- Residual riêng tư: thông tin người hiến và người nhận đều nhạy cảm; truy vết hai chiều phải phân quyền hẹp, ghi nhật ký tra cứu và không hiện định danh người hiến cho khoa lâm sàng.
- Residual nguồn cấp ngoài: đơn vị máu từ trung tâm truyền máu khu vực có mã và quy ước riêng; đối soát số phận cuối với nguồn cấp cần thỏa thuận dữ liệu, không giả định một chuẩn chung.
- Chưa đăng nhập, chưa chạm dữ liệu thật trong vòng nghiên cứu này; hiện trạng dựa trên tài liệu vòng 1–67, cần kiểm chứng live ở vòng thiết kế và triển khai.

## 9. Nguồn

Phân loại: A là cơ quan chuẩn hoặc tổ chức quốc tế, B là hãng hoặc tạp chí chuyên ngành, C là nguồn thứ cấp và công bố tiếp thị.

- [B1] Northwell, quy trình y lệnh và truyền máu Epic BPAM: https://labs.northwell.edu/epic/tips/uploads/documents/7119402-One_Pager_Blood Bank-Workflow_Expectations.pdf
- [B2] Codonics SLS-WAVE, quét mã vạch túi máu cho Epic BPAM, công bố hãng thiết bị: https://codonics.com/products/sls-wave/
- [B3] Kiểm chứng mã vạch tại giường trong phòng mổ với Epic, PubMed: https://pubmed.ncbi.nlm.nih.gov/30389466/
- [B4] Oracle Health Blood Bank Transfusion, mô tả sản phẩm trong báo cáo tiếp cận: https://www.oracle.com/jp/corporate/accessibility/templates/t2-16555.html
- [B5] MEDITECH Expanse Blood Bank, tóm tắt 510(k): https://fda.report/media/116552/BK180219-Summary.pdf
- [B6] MEDITECH Blood Bank và Transfusion Administration Record: https://ehr.meditech.com/news/one-farrer-park-hospital-upgrades-to-meditech-expanse-and-implements-meditech-s-blood-bank
- [B7] InterSystems TrakCare giao diện BloodNet, ISBT 128: https://www.intersystems.com/success-stories/trakcare-go-live-with-bloodnet-at-launceston-general-hospital-is-a-first/
- [A8] Báo cáo thường niên SHOT 2024: https://www.shotuk.org/shot-reports/annual-shot-report-2024/
- [A9] SaBTO, đồng thuận và quyết định chung cho truyền máu, phê duyệt 2025: https://www.gov.uk/government/publications/blood-transfusion-patient-consent/guidelines-from-the-expert-advisory-committee-on-the-safety-of-blood-tissues-and-organs-sabto-on-patient-consent-for-blood-transfusion
- [A10] NICE, tuyên bố chất lượng thông tin người bệnh truyền máu: https://www.Nice.org.uk/guidance/qs138/chapter/Quality-statement-4-Patient-information
- [B11] AABB, hướng dẫn quản lý máu người bệnh và ngưỡng truyền: https://marketplace.aabb.org/PRODUCTFILES/15175351/203412_sam.pdf
- [C12] Thông tư 26/2013/TT-BYT hướng dẫn hoạt động truyền máu, bản sao thứ cấp: https://luatminhkhue.vn/van-ban/thong-tu-26-2013-tt-byt.aspx
- [C13] Quy trình truyền máu lâm sàng, tài liệu đào tạo thứ cấp: https://www.slideshare.net/slideshow/comprehensive-clinical-guide-to-blood-transfusion-principles-and-procedures/288220921
- [C14] VNPT HIS, giới thiệu giải pháp gồm quản lý máu và chế phẩm máu: https://vnpt.vn/tu-van/vnpt-his-%E2%80%9Cbenh-vien-thong-minh%E2%80%9D-thoi-4-0.html
- [C15] Viettel HIS gồm quản lý máu và chế phẩm máu, tổng hợp thứ cấp: https://www.thegioididong.com/game-app/top-11-phan-mem-quan-ly-benh-vien-mien-phi-tot-nhat-hien-nay-1358766
- [C16] FPT.eHospital, tổng hợp thứ cấp: https://amis.misa.vn/312841/his-la-gi/
- [C17] Bản tin truyền máu NHS tóm tắt báo cáo SHOT 2023, nguồn thứ cấp: https://laboratories.newcastle-hospitals.nhs.uk/wp-content/uploads/2024/11/September-Newsletter.pdf
- [C18] HiTechCloud Blood Bank, truy vết hai chiều và ISBT 128, công bố hãng: https://solutions.hitechcloud.vn/de/hitechcloud-healthcare-blood-bank/
