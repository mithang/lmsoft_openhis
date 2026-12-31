# Nghiên cứu vòng 97 — web-base-web: quản trị báo cáo và phân tích dữ liệu bệnh viện, sổ đăng ký báo cáo và chỉ số, định nghĩa chuẩn tử số mẫu số, chứng nhận báo cáo chính thức, dòng dõi dữ liệu, đóng băng số liệu kỳ báo cáo và kiểm soát xuất dữ liệu

- Nền: V2.2 `11b81516f`; nhánh `dot-r97-baseweb-research`; worktree `~/workspace/wt-r97-research`.
- Phạm vi vòng này: chỉ tài liệu nghiên cứu này và guard test đi kèm. Không sửa mã nguồn, không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không merge, không push.
- Ngày nghiên cứu: 01/01/2027 (giờ Việt Nam).

## 1. Chọn chủ đề và kiểm tra không trùng vòng 54–96

Đã rà soát tiêu đề toàn bộ `docs/round54-research.md` đến `docs/round96-research.md`. Các vòng trước đã làm, trong số khác: tìm kiếm và bố cục quản trị (54, 58, 60), nhập/xuất Excel danh mục (61), chứng nhận quyền định kỳ (62), sao lưu cấu hình (63), ánh xạ mã chuẩn (64), phê duyệt hai người (65), khóa API (68), mật khẩu và xác thực đa yếu tố (70), lưu trữ và niêm phong hồ sơ (72), truy cập khẩn cấp phá kính (73), quản lý thay đổi và bảo trì (74), phiên bản danh mục theo thời gian hiệu lực (75), hộp thư công việc SLA (77), ca trực và bàn giao ca (78), sự cố an ninh mạng (79), nhà cung cấp bên thứ ba (80), sổ đăng ký xử lý dữ liệu cá nhân (81), chất lượng dữ liệu danh mục và sẵn sàng liên thông BHYT (82), chứng thư số (83), vòng đời quy chế nội bộ (84), giám sát sức khỏe vận hành (85), bật/tắt tính năng (86), môi trường đào tạo dữ liệu giả lập (87), vận hành khi HIS gián đoạn (88), quản trị trí tuệ nhân tạo (89), vòng đời trang thiết bị y tế (90), sao lưu khôi phục toàn hệ thống RPO/RTO (91), vận hành tích hợp HL7/FHIR (92), sự cố y khoa (93), định danh người bệnh và hợp nhất hồ sơ trùng MPI (94), danh mục thuốc và vật tư y tế (95), vòng đời tài khoản nhân viên (96).

Chủ đề vòng 97 chưa trùng: **quản trị báo cáo và phân tích dữ liệu bệnh viện (BI)** — làm sao để một con số lãnh đạo nhìn thấy là con số chính thức, có định nghĩa duy nhất, truy được nguồn, biết dữ liệu cập nhật tới lúc nào, ai được xem chi tiết người bệnh và xuất ra ngoài, và số liệu đã báo cáo lên cấp trên không bị sửa âm thầm sau đó. Phân biệt với các vòng gần nhất:

- Vòng 82 là chất lượng dữ liệu danh mục nền và điểm sẵn sàng liên thông; vòng 97 là quản trị sản phẩm báo cáo/chỉ số ở tầng trên: định nghĩa, chứng nhận, đóng băng kỳ, đối soát giữa các báo cáo cùng một chỉ số.
- Vòng 61 là nhập/xuất Excel an toàn cho danh mục; vòng 97 là kiểm soát xuất dữ liệu phân tích chứa chi tiết người bệnh và dấu vết của mỗi lần xuất.
- Vòng 85 là giám sát sức khỏe vận hành hệ thống; vòng 97 không giám sát máy chủ mà giám sát độ tin cậy của con số quản trị.
- Vòng 81 là sổ đăng ký hoạt động xử lý dữ liệu cá nhân; vòng 97 dùng sổ đó làm căn cứ pháp lý cho từng báo cáo, không lặp lại việc lập sổ.

Câu hỏi cốt lõi: bệnh viện Việt Nam đang có hàng trăm báo cáo (báo cáo Bộ Y tế, báo cáo Sở Y tế, báo cáo bảo hiểm y tế, báo cáo nội bộ khoa/phòng) nhưng thường không có một sổ đăng ký duy nhất trả lời được: báo cáo này ai là chủ, định nghĩa chỉ số là gì, lấy từ bảng nào, cập nhật lúc nào, bản nào đã gửi đi, và vì sao hai phòng ra hai số khác nhau cho cùng một chỉ tiêu.

## 2. Đối chiếu sản phẩm tương tự trên internet

### 2.1 Epic Cogito — danh mục phân tích, chứng nhận và chủ sở hữu chỉ số

Epic tách lớp phân tích thành Cogito gồm bảng điều khiển Radar cho lãnh đạo, Reporting Workbench cho báo cáo vận hành dạng danh sách hành động được, SlicerDicer cho khám phá tự phục vụ, cùng Analytics Catalog và các kho dữ liệu Clarity/Caboodle. Bài học quản trị quan trọng nhất không nằm ở biểu đồ mà ở kỷ luật: mỗi chỉ số được định nghĩa một lần, có chủ sở hữu là lãnh đạo nghiệp vụ (không phải người viết báo cáo), ghi rõ tử số, mẫu số và tiêu chí loại trừ; một nhóm quản trị phân tích nhỏ phê duyệt định nghĩa và gắn dấu chứng nhận để người dùng phân biệt số chính thức với số cá nhân tự làm; quyền xem chi tiết người bệnh và xuất dữ liệu được rà soát riêng, chặt hơn quyền xem số tổng hợp. Kinh nghiệm một hệ thống y tế dùng Epic được ghi lại: xây kho định nghĩa tập trung với 124 định nghĩa dữ liệu đã phê duyệt đầy đủ và hơn 90 tiêu chuẩn tài liệu hóa, chuẩn hóa thuật ngữ giúp giảm từ chối thanh toán do sai địa chỉ. Điểm cần học: chứng nhận là trạng thái hiển thị ngay trên báo cáo, không phải văn bản nằm trong tủ.

### 2.2 Oracle Health — kho dữ liệu doanh nghiệp, bảo mật theo dòng và kiểm toán

Oracle Health (trước là Cerner) đi theo hướng kho dữ liệu doanh nghiệp HealtheIntent và lớp phân tích HealtheAnalytics truy vấn trên kho, thay vì báo cáo thẳng trên cơ sở dữ liệu vận hành. Các mô tả sản phẩm và tài liệu bên thứ ba nhấn mạnh: mô hình dữ liệu y tế định sẵn cho lâm sàng, tài chính, vận hành; bảo mật theo dòng (row-level security) để một khoa chỉ thấy dữ liệu của mình; dấu vết kiểm toán cho truy cập và xuất dữ liệu; báo cáo dựng sẵn cho chất lượng lâm sàng (tái nhập viện, tử vong, ngày điều trị trung bình), chu trình doanh thu (từ chối thanh toán, tuổi nợ) và vận hành (thông lượng, công suất giường). Oracle cũng công bố sổ tay định nghĩa và quy tắc (Definitions and Rules Booklet) định nghĩa từng chỉ số đo lường một cách chính thức — minh chứng rằng nhà cung cấp lớn coi từ điển định nghĩa là sản phẩm, không phải phụ lục. Bài học: tách kho phân tích khỏi hệ vận hành để báo cáo nặng không làm chậm khám chữa bệnh, và quyền xem phải cắt theo phạm vi tổ chức ngay ở tầng dữ liệu.

### 2.3 MEDITECH Expanse Business and Clinical Analytics — tự phục vụ có quản trị

MEDITECH định vị Business and Clinical Analytics (BCA) là nguồn sự thật duy nhất cho dữ liệu lâm sàng, tài chính, vận hành, với phân tích tự phục vụ có quản trị. Trường hợp Emanate Health được MEDITECH công bố rất đáng học: từ hơn 5.000 báo cáo cũ và 3 lập trình viên, họ chuyển sang mô hình phân công rõ — bộ phận công nghệ thông tin sở hữu nền dữ liệu (xây và kiểm chứng tập dữ liệu, định nghĩa nhất quán, bảo mật và kiến trúc), chuyên gia nghiệp vụ đã đào tạo tự lọc, khám phá xu hướng và dựng bảng điều khiển cho khoa của mình; báo cáo thử phải qua rà soát trước khi đưa lên môi trường thật; họp nhóm nòng cốt hằng tháng để kiểm chứng phép tính. Bài học: tự phục vụ không có nghĩa là ai cũng truy vấn tự do vào dữ liệu người bệnh; tự phục vụ bền vững = tập dữ liệu đã kiểm chứng + định nghĩa thống nhất + quyền theo vai trò + đào tạo + rà soát trước khi công bố.

### 2.4 InterSystems TrakCare — giới hạn bằng chứng công khai

TrakCare là hệ thống hồ sơ bệnh án điện tử dùng tại nhiều nước và là một trong các mẫu tham chiếu của mẫu 3 giao diện OpenHIS, nhưng tài liệu công khai chi tiết về quản trị báo cáo, chứng nhận chỉ số hay từ điển định nghĩa của TrakCare không công bố công khai đủ để trích dẫn kiểm chứng được trong vòng này. Ghi nhận trung thực: không suy diễn tính năng quản trị BI của TrakCare từ tài liệu tiếp thị; khi cần đối chiếu sâu phải xin tài liệu nhà cung cấp hoặc bản dùng thử. Đây là residual, không bịa thành khẳng định.

### 2.5 NHS (Anh) — chính sách chất lượng dữ liệu, dấu chất lượng cho chỉ số và chủ sở hữu tài sản thông tin

Các quỹ tín thác NHS công bố chính sách chất lượng dữ liệu rất cụ thể: dữ liệu phải chính xác, đầy đủ, kịp thời, phù hợp, truy cập được; trách nhiệm chia cho mọi nhân viên, ban giám đốc và chủ sở hữu hệ thống; kiểm toán định kỳ, kiểm tra xác thực, báo cáo sự cố dữ liệu. Một chính sách tiêu biểu yêu cầu đội chất lượng thông tin đánh giá từng chỉ số hiệu quả chính trong báo cáo chất lượng tích hợp theo sáu nguyên tắc chất lượng dữ liệu và gắn dấu chất lượng (kite-mark) cho từng chỉ số — tương đương dấu chứng nhận của Epic nhưng ở góc độ chất lượng dữ liệu. Dữ liệu lâm sàng phải tuân thủ mô hình và từ điển dữ liệu NHS cùng các hệ mã chuẩn. Bài học chuyển giao được: mỗi chỉ số công bố kèm mức tin cậy và ngày kiểm chứng gần nhất; lỗi dữ liệu được báo cáo như sự cố, có người chịu trách nhiệm sửa tại nguồn, không sửa tay trên báo cáo.

### 2.6 Việt Nam — VNPT HIS, Viettel HIS, FPT.eHospital

Tài liệu công khai trong nước chủ yếu ở mức giới thiệu tính năng: VNPT HIS được mô tả có báo cáo thống kê hoạt động bệnh viện, một nguồn tổng hợp thứ cấp nêu con số 96 báo cáo Bộ Y tế cộng 201 báo cáo phát sinh (chưa xác minh từ nhà cung cấp, chỉ dùng làm chỉ dấu quy mô danh mục báo cáo); Viettel HIS/Viettel Digital Hospital có báo cáo thống kê và báo cáo tổng hợp, định hướng phân tích dữ liệu lớn; FPT.eHospital 2.0 nhấn mạnh hệ thống báo cáo tài chính hiện đại, phân tích dữ liệu lớn và điều hành theo thời gian thực từ tiếp nhận đến xuất viện. Điểm chung: cả ba đều mạnh ở số lượng báo cáo dựng sẵn và báo cáo theo mẫu cơ quan quản lý, nhưng tài liệu công khai không cho thấy cơ chế sổ đăng ký báo cáo, chứng nhận chỉ số, đóng băng số liệu kỳ hay đối soát định nghĩa giữa các phòng — đây chính là khoảng trống OpenHIS có thể khác biệt khi bán cho bệnh viện Việt Nam, thay vì đua số lượng mẫu báo cáo. Các khẳng định tính năng của nhà cung cấp trong nước ở đoạn này dựa trên nguồn thứ cấp, chưa xác minh văn bản gốc của nhà cung cấp.

## 3. Pháp lý và chuẩn mực Việt Nam liên quan

Các văn bản dưới đây nêu để định hướng thiết kế; trừ khi ghi khác, vòng này chưa xác minh văn bản gốc trên cổng văn bản quy phạm pháp luật, cần kiểm tra bản chính thức và hiệu lực hiện hành trước khi đưa vào cam kết sản phẩm:

- Luật Khám bệnh, chữa bệnh số 15/2023/QH15: khung pháp lý về hồ sơ bệnh án, công khai thông tin cơ sở khám chữa bệnh và quản lý chất lượng; báo cáo công khai (giấy phép, kết quả đánh giá chất lượng, giá dịch vụ, danh sách người hành nghề) phải khớp số liệu nội bộ.
- Thông tư số 38/2024/TT-BYT ngày 16/11/2024 về xây dựng, quản lý, khai thác và sử dụng Hệ thống thông tin về quản lý hoạt động khám bệnh, chữa bệnh: hệ thống tập trung từ trung ương đến địa phương, yêu cầu thông tin đầy đủ, chính xác, kịp thời; có báo cáo động dạng bảng, biểu đồ; báo cáo thống kê hoạt động khám chữa bệnh, tài chính, nhân lực, dược, điều dưỡng, kiểm soát nhiễm khuẩn; dữ liệu nguồn gồm báo cáo thống kê định kỳ và kết quả kiểm tra đánh giá chất lượng bệnh viện. Hệ quả thiết kế: OpenHIS phải xuất được số liệu theo đúng định nghĩa cơ quan quản lý dùng, và lưu lại bản đã gửi kèm thời điểm gửi.
- Quyết định số 7051/QĐ-BYT ngày 29/11/2016 ban hành hướng dẫn xây dựng thí điểm một số chỉ số cơ bản đo lường chất lượng bệnh viện: chỉ số đo cấu trúc, quá trình, kết quả; lựa chọn theo tính liên quan, khả thi, giá trị và khả năng cải tiến; bệnh viện căn cứ điều kiện thực tế để chọn chỉ số và đo lường định kỳ. Đây là căn cứ để từ điển chỉ số của OpenHIS có trường thành tố (đầu vào, quá trình, đầu ra), tần suất đo và nguồn số liệu như mẫu chỉ số bệnh viện vẫn dùng.
- Thông tư số 19/2013/TT-BYT hướng dẫn quản lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh viện: căn cứ tổ chức đo lường và cải tiến chất lượng, là nơi chỉ số báo cáo gắn với trách nhiệm của phòng quản lý chất lượng và kế hoạch tổng hợp.
- Thông tư số 46/2018/TT-BYT quy định hồ sơ bệnh án điện tử: dữ liệu nguồn của báo cáo phải truy được về hồ sơ có giá trị pháp lý, ký số và bảo vệ thông tin cá nhân; báo cáo tổng hợp không được làm lộ thông tin định danh ngoài mục đích.
- Nghị định số 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân (chưa xác minh văn bản gốc trong vòng này): xuất danh sách chi tiết người bệnh ra Excel là hoạt động xử lý dữ liệu cá nhân nhạy cảm, cần mục đích rõ, giới hạn người nhận, thời hạn lưu và ghi nhật ký; báo cáo tổng hợp ẩn danh được ưu tiên mặc định.
- Chuẩn dữ liệu đầu ra khám chữa bệnh bảo hiểm y tế và các quyết định của Bộ Y tế về chuẩn thông tin y tế: chỉ số liên quan thanh toán bảo hiểm y tế phải dùng đúng mã và định nghĩa giám định, tránh chênh lệch giữa báo cáo nội bộ và dữ liệu gửi cơ quan bảo hiểm xã hội (nêu định hướng, chưa xác minh số hiệu văn bản gốc trong vòng này).

Nguyên tắc tự quyết theo ủy quyền thường trực: khi pháp lý chỉ yêu cầu kết quả (đầy đủ, chính xác, kịp thời, bảo vệ dữ liệu cá nhân) mà không quy định cơ chế phần mềm, OpenHIS tự chọn cơ chế trong mục 4 và ghi quyết định tại đây; không chờ hỏi lại.

## 4. Đề xuất cho OpenHIS web-base-web (senior tự phê duyệt)

Phạm vi áp dụng: web-base-web là cổng quản trị nền, nơi đặt sổ đăng ký và từ điển; các cổng nghiệp vụ chỉ tiêu thụ báo cáo đã chứng nhận. Giao diện theo mẫu 3 đã chốt: thanh trên xanh đậm một màu #003087, menu ngang, không thanh bên, nền trắng nghiêm túc, nội dung full màn hình, bảng và chữ là chính, không gradient, không thẻ nhiều màu. Trạng thái chứng nhận thể hiện bằng chữ và một dấu xanh #003087 duy nhất, không dùng đèn giao thông nhiều màu.

### P0 — Sổ đăng ký báo cáo và từ điển chỉ số (làm trước, đo được)

1. Mỗi báo cáo có một dòng sổ đăng ký: mã báo cáo, tên tiếng Việt có dấu, chủ sở hữu nghiệp vụ (phòng/khoa), người xây dựng, mục đích, đối tượng nhận, tần suất, kỳ số liệu, nguồn dữ liệu, trạng thái (nháp, đang rà soát, đã chứng nhận, đã ngừng dùng), ngày chứng nhận và ngày rà soát lại. Tiêu chí đo: 100% báo cáo hiển thị cho lãnh đạo có đủ các trường trên; báo cáo không có chủ sở hữu bị đánh dấu rõ và không được chứng nhận.
2. Từ điển chỉ số dùng chung: mỗi chỉ số một định nghĩa duy nhất gồm tử số, mẫu số, tiêu chí bao gồm và loại trừ, đơn vị, thành tố đầu vào/quá trình/đầu ra, tần suất, nguồn số liệu, căn cứ văn bản (ví dụ Quyết định 7051/QĐ-BYT) và phiên bản định nghĩa có ngày hiệu lực. Khi định nghĩa đổi, tạo phiên bản mới, không sửa đè; báo cáo cũ vẫn chỉ về phiên bản đã dùng. Tiêu chí đo: hai báo cáo cùng một chỉ số phải tham chiếu cùng mã chỉ số; hệ thống cảnh báo khi phát hiện hai định nghĩa khác nhau cho cùng tên chỉ số.
3. Dấu chứng nhận hiển thị trên đầu mỗi báo cáo và bảng điều khiển: đã chứng nhận hay tự phục vụ chưa chứng nhận, chủ sở hữu, phiên bản định nghĩa, dữ liệu cập nhật đến thời điểm nào. Tiêu chí đo: người xem trả lời được ba câu "số này của ai, tính thế nào, cập nhật lúc nào" trong một màn hình, không cần hỏi phòng kế hoạch tổng hợp.
4. Độ trễ và tính đầy đủ của dữ liệu: mỗi báo cáo ghi thời điểm dữ liệu nguồn chốt gần nhất và cảnh báo khi dữ liệu quá hạn so với tần suất (ví dụ báo cáo ngày mà dữ liệu mới đến hôm kia). Tiêu chí đo: báo cáo quá hạn hiển thị cảnh báo chữ rõ ràng, không trình bày số cũ như số mới.

### P1 — Đóng băng kỳ, đối soát và kiểm soát xuất dữ liệu

5. Đóng băng số liệu kỳ báo cáo: khi đã gửi báo cáo lên Sở Y tế, Bộ Y tế hoặc cơ quan bảo hiểm xã hội, lưu bản chụp số liệu kèm định nghĩa phiên bản, người gửi, thời điểm gửi và kênh gửi; sửa số sau đó tạo bản điều chỉnh có lý do, không ghi đè bản đã gửi. Tiêu chí đo: truy xuất được 100% bản đã gửi của một kỳ bất kỳ trong dưới một phút thao tác.
6. Đối soát chéo tự động: cùng một chỉ số xuất hiện ở nhiều báo cáo (ví dụ tổng lượt khám ngoại trú trong báo cáo hoạt động và báo cáo tài chính) được so khớp theo kỳ; chênh lệch vượt ngưỡng cấu hình tạo việc rà soát giao cho chủ sở hữu chỉ số, ghi kết luận nguyên nhân (định nghĩa, thời điểm chốt, dữ liệu nguồn, lỗi nhập). Tiêu chí đo: mọi chênh lệch trên ngưỡng đều có phiếu rà soát đóng hoặc đang mở, không chênh lệch im lặng.
7. Quyền xem và xuất theo phạm vi: xem số tổng hợp toàn viện, xem chi tiết theo khoa và xem danh sách định danh người bệnh là ba mức quyền riêng; xuất Excel chứa định danh yêu cầu lý do, giới hạn số dòng, đóng dấu người xuất và thời điểm vào tệp, ghi nhật ký xuất. Mặc định báo cáo tổng hợp ẩn danh. Tiêu chí đo: 100% lần xuất có định danh có nhật ký gồm người, báo cáo, kỳ, số dòng, lý do; tài khoản không có quyền xuất định danh bị chặn ở máy chủ, không chỉ ẩn nút.
8. Hàng đợi yêu cầu báo cáo mới: yêu cầu báo cáo đi qua biểu mẫu ngắn (câu hỏi cần trả lời, quyết định sẽ dựa vào số, tần suất, người nhận) để tránh sinh báo cáo trùng; trước khi xây mới, hệ thống gợi ý báo cáo và chỉ số đã có. Tiêu chí đo: tỷ lệ yêu cầu được đáp ứng bằng báo cáo đã chứng nhận sẵn được thống kê theo quý.

### P2 — Tự phục vụ có quản trị và cải tiến liên tục

9. Tập dữ liệu đã kiểm chứng cho tự phục vụ: chuyên gia nghiệp vụ đã đào tạo được tự lọc và dựng bảng điều khiển trên tập dữ liệu đã chứng nhận, trong phạm vi quyền của mình; sản phẩm tự phục vụ mang dấu chưa chứng nhận cho đến khi qua rà soát của nhóm quản trị phân tích. Tiêu chí đo: không có bảng điều khiển tự phục vụ nào hiển thị như số chính thức khi chưa chứng nhận.
10. Thống kê sử dụng và loại bỏ báo cáo chết: đếm lượt xem, lượt xuất, lần dùng gần nhất; báo cáo không ai xem trong hai quý liên tiếp được đề xuất ngừng dùng sau khi chủ sở hữu xác nhận. Tiêu chí đo: danh mục báo cáo hoạt động giảm dần báo cáo trùng và chết, có báo cáo quý về số báo cáo đã ngừng.
11. Dòng dõi dữ liệu mức trường cho chỉ số trọng yếu: từ chỉ số truy ngược được về bảng và trường nguồn cùng quy tắc biến đổi, phục vụ kiểm toán và giải trình với cơ quan quản lý. Tiêu chí đo: chỉ số thuộc báo cáo bắt buộc có dòng dõi đầy đủ; chỉ số nội bộ có tối thiểu nguồn bảng.

Quyết định senior tự phê duyệt: chọn P0 làm điều kiện tiên quyết trước khi thêm bất kỳ bảng điều khiển lãnh đạo mới nào, vì thêm biểu đồ trên định nghĩa chưa thống nhất chỉ nhân rộng tranh cãi số liệu; P1 đóng băng kỳ và kiểm soát xuất là yêu cầu tuân thủ, không hoãn sau khi đã có báo cáo gửi cơ quan quản lý; P2 tự phục vụ chỉ mở khi P0 và P1 vận hành ổn định ít nhất một quý. Không xây kho dữ liệu riêng trong giai đoạn đầu nếu quy mô bệnh viện nhỏ: dùng bản sao đọc hoặc khung nhìn tổng hợp có lịch chốt, nhưng giữ nguyên kỷ luật định nghĩa và chứng nhận như hệ lớn.

## 5. Nguồn phân hạng A/B/C

Hạng A là tài liệu chính thức của nhà cung cấp, cơ quan quản lý hoặc bệnh viện công bố; hạng B là phân tích chuyên ngành có dẫn nguồn kiểm chứng được; hạng C là tổng hợp thứ cấp, chỉ dùng làm chỉ dấu và phải ghi rõ chưa xác minh.

- [A] MEDITECH, Business and Clinical Analytics: https://ehr.meditech.com/ehr-solutions/meditech-business-clinical-analytics — nguồn sự thật duy nhất, tự phục vụ có quản trị.
- [A] MEDITECH blog, trường hợp Emanate Health tự phục vụ phân tích: https://blog.meditech.com/empowering-the-frontline-how-self-service-analytics-turns-healthcare-data-into-action?hs_amp=true — phân công công nghệ thông tin và chuyên gia nghiệp vụ, rà soát báo cáo thử trước khi lên thật, từ hơn 5.000 báo cáo cũ.
- [A] Oracle, sổ tay định nghĩa và quy tắc Oracle Health: https://www.oracle.com/contracts/docs/health_oracle_health_definitions_and_rules_v061526.pdf — định nghĩa chỉ số chính thức của nhà cung cấp.
- [A] Oracle Health Connection Hub, bảng điều khiển quản trị và kiểm toán chia sẻ dữ liệu: https://www.oracle.com/news/announcement/health-systems-simplify-secure-data-exchange-with-oracle-health-2025-10-09/
- [A] Chính sách chất lượng dữ liệu NHS RDaSH: https://www.rdash.nhs.uk/policies/data-quality-policy/ — trách nhiệm chủ sở hữu hệ thống, dấu chất lượng cho chỉ số, kiểm toán định kỳ.
- [A] Quy trình quản lý chất lượng dữ liệu lâm sàng NHS East London: https://WWW.ELFT.NHS.UK/sites/default/files/2022-01/clinical_data_quality_management_procedure_3.0.pdf
- [A] Quyết định 7051/QĐ-BYT về chỉ số đo lường chất lượng bệnh viện (bản đăng trên cổng Sở Y tế Đắk Lắk): http://yte.daklak.gov.vn/images_upload/imgND/BHEaS/files/Q%C4%90%20ch%E1%BB%89%20s%E1%BB%91%20%C4%90o%20l%C6%B0%E1%BB%9Dng%20ch%E1%BA%A5t%20l%C6%B0%E1%BB%A3ng%20BYT.docx
- [B] Giới thiệu Thông tư 38/2024/TT-BYT trên cổng phổ biến giáo dục pháp luật Lào Cai: https://pbgdpl.laocai.gov.vn/phap-luat-khac/bo-truong-bo-y-te-ban-hanh-thong-tu-quy-dinh-xay-dung-quan-ly-khai-thac-va-su-dung-he-thong-thon-1311587 — nguồn thứ cấp về văn bản, chưa thay văn bản gốc.
- [B] Epic Cogito, bản tin cộng đồng Epic về quản trị dữ liệu doanh nghiệp: https://mailchi.mp/epic/cogito-to-know-winter-2023-edition — kho định nghĩa 124 định nghĩa đã phê duyệt.
- [B] Phân tích Epic Cogito cho lãnh đạo, chứng nhận và chủ sở hữu chỉ số: https://www.agnotic.com/blogs/epic-cogito-executive-guide
- [B] Tổng quan Epic Cogito và danh mục phân tích: https://digitalhealth.folio3.com/blog/epic-cogito-detailed-guide/
- [C] Báo cáo BI Oracle Healthcare dựng sẵn, bảo mật theo dòng: https://dataterrain.com/pre-built-oracle-healthcare-bi-reports — nguồn thương mại thứ cấp, chỉ lấy ý mô hình.
- [C] FPT IS giới thiệu FPT.eHospital 2.0, Viettel HIS, VNPT HIS: https://fpt-is.com/goc-nhin-so/phan-mem-quan-ly-benh-nhan/ — giới thiệu tính năng, chưa xác minh văn bản gốc của từng nhà cung cấp.
- [C] Tổng hợp phần mềm HIS Việt Nam, con số báo cáo VNPT HIS: https://cloudgo.vn/phan-mem-quan-ly-benh-vien — chỉ dấu quy mô, không dùng làm khẳng định tính năng.
- [C] Viettel Digital Hospital: https://dientuungdung.vn/viettel-digital-hospital-chuyen-doi-so-toan-dien-cho-nganh-y-te-8594.html

## 6. Residual và giới hạn

- TrakCare: chưa có bằng chứng công khai kiểm chứng được về quản trị BI; cần tài liệu nhà cung cấp nếu muốn đối chiếu sâu.
- Pháp lý Việt Nam: Thông tư 38/2024/TT-BYT, Nghị định 13/2023/NĐ-CP và chuẩn dữ liệu đầu ra bảo hiểm y tế chưa xác minh văn bản gốc trong vòng này; phải kiểm tra bản chính thức, hiệu lực và văn bản sửa đổi trước khi cam kết với bệnh viện.
- Tính năng VNPT HIS, Viettel HIS, FPT.eHospital dựa trên nguồn hạng C; không dùng để khẳng định đối thủ thiếu tính năng trong tài liệu bán hàng khi chưa kiểm chứng trực tiếp.
- Vòng này là nghiên cứu và đề xuất; chưa có mã nguồn, chưa có dữ liệu thật, chưa đo hiệu năng truy vấn báo cáo trên cơ sở dữ liệu demo. Việc triển khai P0 cần quyết định mô hình dữ liệu sổ đăng ký ở vòng phát triển riêng, vẫn trong web-base-web trước.
- Số liệu bệnh viện thật, danh mục báo cáo thật của một bệnh viện cụ thể và chủ sở hữu chỉ số thật thuộc nhóm chờ dữ liệu thật khi triển khai production, không bịa trong tài liệu này.
