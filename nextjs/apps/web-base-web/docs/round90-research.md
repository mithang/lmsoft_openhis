# Nghiên cứu vòng 90 — web-base-web: quản lý vòng đời trang thiết bị y tế và tài sản, hồ sơ thiết bị, bảo trì, kiểm định, hiệu chuẩn và thu hồi

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 90 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không nhập danh mục thiết bị thật của
> bất kỳ bệnh viện nào và không thay quyết định của bệnh viện thật về mua sắm, thanh lý hay
> đưa một thiết bị cụ thể vào sử dụng.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền, danh mục; vòng này đặt sổ đăng ký vòng đời trang thiết bị y tế tại đây vì nó dùng chung danh mục cơ sở, khoa phòng và người chịu trách nhiệm, còn báo hỏng tại khoa và kho vật tư tiêu hao thuộc cổng nghiệp vụ tương ứng khi triển khai thật |
| Nền mã nguồn | `ff4eeebd0` |
| Nhánh nghiên cứu | `dot-r90-baseweb-research` (worktree `~/workspace/wt-r90-research`) |
| Chủ đề vòng này | Quản lý vòng đời trang thiết bị y tế và tài sản (medical device asset lifecycle): sổ đăng ký thiết bị với mã tài sản duy nhất không đổi, số sê-ri, số lưu hành, phân loại rủi ro A–D, vị trí và người chịu trách nhiệm; nghiệm thu và đưa vào sử dụng; bảo trì phòng ngừa theo hướng dẫn nhà sản xuất; kiểm định an toàn và tính năng kỹ thuật; hiệu chuẩn; sửa chữa và phiếu công việc; cảnh báo sắp đến hạn và quá hạn; truy vết thu hồi theo lô và số sê-ri; điều chuyển giữa khoa phòng; kiểm kê định kỳ; ngừng sử dụng, thanh lý và lưu hồ sơ |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–89. Đã đối chiếu danh sách chủ đề tiền nhiệm trong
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
đào tạo giả lập, vận hành liên tục khi HIS gián đoạn, quản trị hệ thống trí tuệ nhân tạo. Các
vòng đó trả lời ai được vào hệ thống, dữ liệu nền đúng chưa, tính năng mở cho cơ sở nào và hệ
thống sập thì làm gì. Vòng 90 trả lời câu hỏi khác: một máy thở, máy phá rung tim hay máy thận
nhân tạo cụ thể của bệnh viện đang ở đâu, ai chịu trách nhiệm, lần bảo trì và kiểm định gần
nhất là khi nào, khi nào đến hạn tiếp theo, nếu nhà sản xuất thu hồi theo số sê-ri thì tìm ra
đúng máy đó trong bao lâu, và máy nào đang quá hạn kiểm định mà vẫn nằm ở khoa điều trị.

Cần phân biệt rõ với các vòng gần nhất. Quản lý nhà cung cấp và bên thứ ba vòng 80 quản trị hợp
đồng và quyền truy cập của đơn vị bên ngoài; vòng này dùng hợp đồng bảo hành, bảo trì làm một
trường dữ liệu của hồ sơ thiết bị, không quản trị nhà cung cấp. Bàn hỗ trợ nội bộ vòng 71 tiếp
nhận yêu cầu hỗ trợ người dùng HIS; phiếu sửa chữa thiết bị vòng này gắn với một mã tài sản cụ
thể, có trạng thái ngừng sử dụng và điều kiện đưa trở lại sử dụng sau sửa chữa, không phải vé
hỗ trợ phần mềm. Hộp thư công việc và SLA vòng 77 là cơ chế nhắc việc chung; vòng này xác định
nội dung nhắc việc của thiết bị: đến hạn bảo trì, kiểm định, hiệu chuẩn, hết bảo hành, kiểm kê.
Giám sát sức khỏe vận hành vòng 85 theo dõi dịch vụ phần mềm; vòng này theo dõi tình trạng vật
lý và hồ sơ pháp lý của thiết bị y tế. Chất lượng dữ liệu danh mục vòng 82 đo độ đầy đủ của
danh mục nền; vòng này áp cùng tư duy đo lường cho hồ sơ từng thiết bị cụ thể. Chủ đề gợi ý
cổng thông tin bệnh nhân và quản trị thay đổi danh mục giá BHYT cũng chưa có trong các vòng
trước, nhưng vòng này chọn vòng đời trang thiết bị y tế vì nó chạm trực tiếp nghĩa vụ hồ sơ
thiết bị của cơ sở y tế và dùng ngay danh mục cơ sở, khoa phòng mà cổng này đã quản trị; hai
chủ đề còn lại để dành vòng sau, không gộp vào đây.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật, cơ quan nhà nước và tổ chức quốc tế chính thức: Nghị định
  98/2021/NĐ-CP về quản lý trang thiết bị y tế, Nghị định 07/2023/NĐ-CP sửa đổi bổ sung một số
  điều của Nghị định 98/2021/NĐ-CP, Thông tư 05/2022/TT-BYT quy định chi tiết thi hành một số
  điều của Nghị định 98/2021/NĐ-CP, hướng dẫn Managing Medical Devices của MHRA (Cơ quan quản
  lý thuốc và sản phẩm y tế Vương quốc Anh) tháng 1/2021 dùng trong hệ thống NHS, ấn phẩm của
  Tổ chức Y tế Thế giới (WHO) về hệ thống thông tin quản lý kiểm kê và bảo trì trang thiết bị y
  tế năm 2025. Dùng để khẳng định nghĩa vụ hồ sơ, bảo trì, kiểm định và cấu trúc vòng đời.
- **Hạng B** — nhà cung cấp vận hành thật công bố chính thức: Oracle về bổ sung tồn kho bằng
  RFID trong Oracle Fusion Cloud Inventory Management, FPT IS về FPT.eHospital 2.0+ có phân hệ
  quản lý tài sản cố định và thiết bị, VNPT về VNPT HIS quản lý thuốc và vật tư y tế. Dùng cho
  cách hệ thống thật tổ chức tồn kho, tài sản và vật tư, không suy diễn màn hình không công bố.
- **Hạng C** — phân tích thứ cấp, bài tổng hợp thương mại và tài liệu cộng đồng: bài tổng hợp
  phần mềm quản lý trang thiết bị y tế của POS365 và Nhanh.vn (nơi duy nhất tìm thấy mô tả chi
  tiết phân hệ thiết bị của Viettel HIS), bài viết của CereCore về chuỗi cung ứng trên MEDITECH,
  các bài tổng hợp HIS quốc tế, trang hướng dẫn pháp lý của đơn vị tư vấn. Chỉ dùng làm gợi ý
  kiểm chứng; mọi con số, giá và mốc thời gian chỉ thấy ở hạng C đều ghi rõ là chưa xác minh
  văn bản gốc, không bịa thành khẳng định.

Giới hạn trung thực xuyên suốt: Epic, MEDITECH và TrakCare không công bố công khai màn hình sổ
đăng ký vòng đời trang thiết bị y tế dành cho bệnh viện tự vận hành trong các nguồn tra cứu
được ở vòng này; khi đó tài liệu ghi rõ không công bố thay vì suy diễn tính năng từ tài liệu
tiếp thị. Nghiên cứu này không khẳng định OpenHIS hiện có bất kỳ dữ liệu thiết bị thật nào,
không khẳng định bệnh viện đích đã có quy trình kiểm định riêng và không thay văn bản gốc khi
triển khai thật: trước khi đưa vào sử dụng phải đối chiếu lại toàn văn nghị định, thông tư
hiện hành tại thời điểm đó, vì danh mục và lộ trình kiểm định đã nhiều lần được sửa đổi.

## 2. Hệ thống quốc tế thật: vòng đời thiết bị là một sổ đăng ký, không phải bảng tính rời

### 2.1 NHS và MHRA: quản lý thiết bị theo toàn bộ vòng đời, hồ sơ ở một hệ thống

Hướng dẫn Managing Medical Devices của MHRA (tháng 1/2021, hạng A) mô tả cách tiếp cận hệ
thống đối với mua sắm, triển khai, bảo trì gồm bảo trì phòng ngừa và bảo đảm hiệu năng, sửa
chữa và thải bỏ trang thiết bị y tế, áp dụng cho tổ chức bệnh viện trong NHS. Chính sách quản
lý thiết bị phải bao phủ toàn bộ vòng đời gồm lựa chọn, mua sắm, nghiệm thu, bảo trì, sửa chữa,
theo dõi, truy vết và thải bỏ hoặc thay thế. Trách nhiệm bắt đầu ở cấp lãnh đạo: tổ chức nên
chỉ định một thành viên ban giám đốc chịu trách nhiệm chung về quản lý trang thiết bị y tế, có
cán bộ an toàn thiết bị y tế được nêu tên (Medical Device Safety Officer) và một nhóm quản lý
thiết bị đa chuyên môn. Hồ sơ thiết bị nên giữ ở một hệ thống duy nhất nếu có thể, được bảo vệ
để thay đổi không che khuất thông tin trước đó, và phải chứng minh được mã định danh duy nhất
của thiết bị, giá mua, lịch sử đầy đủ gồm ngày mua và ngày đưa vào sử dụng, yêu cầu pháp lý cụ
thể và việc đã đáp ứng hay chưa, lắp đặt đúng và vị trí của thiết bị. Bài học áp dụng: sổ đăng
ký thiết bị là hồ sơ kiểm toán có lịch sử không ghi đè, có người chịu trách nhiệm được nêu tên
ở cấp tổ chức và từng thiết bị, không phải danh sách tồn kho chỉ có tên và số lượng.

### 2.2 WHO: kiểm kê là nền của kế hoạch bảo trì, thay thế và ứng phó thu hồi

Ấn phẩm của WHO năm 2025 về hệ thống thông tin quản lý kiểm kê và bảo trì trang thiết bị y tế
(hạng A, ISBN 978 92 4 011125 7 theo trang ấn phẩm của WHO) đặt kiểm kê trong quản trị công
nghệ y tế gồm đánh giá nhu cầu, mua sắm, kiểm tra khi tiếp nhận, kiểm kê, đào tạo, bảo trì và
ngừng sử dụng. Tài liệu kỹ thuật trước đó của WHO về chương trình bảo trì thiết bị y tế yêu cầu
hệ thống lập lịch kiểm tra và bảo trì phòng ngừa, ghi kết quả đạt hoặc không đạt kèm số đo và
khoảng chấp nhận, và ghi bảo trì khắc phục gồm sự cố, thời gian, công việc đã làm và linh kiện
đã dùng. Hồ sơ một thiết bị gồm mã định danh thiết bị duy nhất, tên gọi chuẩn hóa, nhà sản
xuất, mẫu mã, số sê-ri, vị trí vật lý và tình trạng vận hành; bổ sung hữu ích là số lô, phân
loại rủi ro, ngày mua, bảo hành, lịch bảo trì và hiệu chuẩn, thu hồi, số lượng tồn và mức đặt
lại. Hai lớp định danh làm hai việc khác nhau: tên gọi chuẩn hóa gom các loại thiết bị tương
đương để báo cáo và lập kế hoạch theo nhóm, còn mã định danh duy nhất của từng thiết bị
(Unique Device Identification, UDI) chỉ đúng một máy cụ thể khi nhà sản xuất thông báo thu hồi
theo lô hoặc số sê-ri. Bài học áp dụng: thiết kế phải tách danh mục loại thiết bị (tên gọi
chuẩn, phân loại rủi ro) khỏi hồ sơ từng máy (mã tài sản, số sê-ri, vị trí, tình trạng), và
phiếu bảo trì phải ghi kết quả đo, không chỉ ghi đã làm.

### 2.3 Oracle Health và Oracle Cloud SCM: tồn kho vật tư tự động, thiết bị là lớp riêng

Oracle công bố chính thức (hạng B, tháng 9/2024) giải pháp RFID for Replenishment trong Oracle
Fusion Cloud Inventory Management: gắn thẻ RFID cho vật tư giá trị cao, tủ và tủ lạnh có RFID
cho vật tư cần điều kiện bảo quản, thùng PAR cho vật tư giá trị thấp; hệ thống tự ghi nhận sử
dụng, cập nhật số dư tồn, theo dõi vị trí và kích hoạt yêu cầu bổ sung. Điểm đáng học không
phải công nghệ RFID mà là nguyên tắc: mỗi lần sử dụng hoặc di chuyển đều sinh một sự kiện ghi
vào sổ, số dư và vị trí là kết quả của các sự kiện đó chứ không sửa tay. Đồng thời cần phân
biệt: Oracle Cloud SCM quản lý chuỗi cung ứng và tồn kho vật tư tiêu hao, còn hồ sơ vòng đời,
bảo trì và kiểm định của từng máy là lớp quản lý tài sản và bảo trì riêng; gộp hai lớp này
thành một màn hình tồn kho sẽ làm mất lịch sử kiểm định của từng máy. Bài học áp dụng: vật tư
tiêu hao quản lý theo lô, hạn dùng và mức tồn; thiết bị quản lý theo từng máy với lịch sử sự
kiện; hai lớp liên kết qua khoa phòng và phiếu công việc, không trộn thành một bảng.

### 2.4 Epic, MEDITECH, TrakCare: không công bố sổ đăng ký thiết bị, không suy diễn

Trong các nguồn tra cứu được ở vòng này, Epic không công bố công khai phân hệ sổ đăng ký vòng
đời trang thiết bị y tế cho bệnh viện tự vận hành; các tài liệu thứ cấp chỉ nhắc quản lý tồn
kho thuốc và vật tư gắn với quy trình lâm sàng. MEDITECH có quản lý vật tư và tồn kho theo cấu
trúc kho chính, kho phụ và kho khoa, tích hợp với phân hệ phẫu thuật, theo bài viết của đối tác
triển khai CereCore (hạng C, năm 2019): tồn kho khoa ghi nhận khi chuyển từ kho chính, tự động
hóa giảm thao tác tay và dùng thiết bị di động hỗ trợ kiểm kê. InterSystems TrakCare được mô tả
ở hạng C là hệ thống thông tin y tế thống nhất về hành chính người bệnh, lâm sàng và liên thông,
không tìm thấy công bố chính thức về sổ đăng ký bảo trì, kiểm định thiết bị. Kết luận trung
thực: với ba hệ thống này, bằng chứng công khai mạnh ở lớp tồn kho vật tư và quy trình lâm
sàng, yếu hoặc không có ở lớp hồ sơ vòng đời thiết bị; OpenHIS không sao chép một màn hình
không tồn tại trong nguồn, mà học nguyên tắc kho phân cấp theo khoa của MEDITECH và ghi nhận sự
kiện tự động của Oracle, còn cấu trúc hồ sơ thiết bị lấy từ MHRA, WHO và pháp lý Việt Nam.

## 3. Hệ thống Việt Nam thật: phân hệ tài sản và thiết bị nằm trong HIS, mức công bố khác nhau

FPT IS công bố chính thức (hạng B) FPT.eHospital 2.0+ gồm 12 nhóm phần mềm, trong đó có quản lý
tài sản cố định và thiết bị (Fixed asset and equipment management) bên cạnh HIS, LIS, PACS, tài
chính kế toán; hệ thống nhấn mạnh kiến trúc hướng dịch vụ, dữ liệu tập trung và liên kết với
bảo hiểm xã hội, ngân hàng, Sở Y tế và Bộ Y tế. VNPT công bố chính thức (hạng B) VNPT HIS hỗ trợ
quản lý thuốc và vật tư y tế, kết nối hệ thống bảo hiểm xã hội, dữ liệu Bộ Y tế và chính quyền
điện tử; trang chính thức tra cứu được không mô tả chi tiết phân hệ vòng đời thiết bị, nên
không khẳng định thêm. Với Viettel HIS, nguồn chính thức tra cứu được ở vòng này không mô tả
phân hệ thiết bị; mô tả chi tiết như số hóa danh mục thiết bị, phân nhóm rủi ro, quản lý vị trí
phòng ban, theo dõi bảo dưỡng và kiểm định đo lường chỉ thấy ở bài tổng hợp thương mại hạng C,
và các con số giá thuê bao trong cùng bài đó là chưa xác minh văn bản gốc, không dùng làm căn
cứ thiết kế hay báo giá. Bài học chung từ thị trường Việt Nam: phân hệ tài sản và thiết bị là
một phần được kỳ vọng của HIS tổng thể, gắn với kế toán tài sản cố định và kho vật tư, nhưng
mức công bố chi tiết của từng hãng không đều; OpenHIS cần tự thiết kế hồ sơ thiết bị theo nghĩa
vụ pháp lý và nguyên tắc MHRA, WHO thay vì chờ sao chép màn hình của hãng khác.

## 4. Pháp lý Việt Nam liên quan và quyết định tự chọn đo được

Nghị định 98/2021/NĐ-CP (hạng A) quy định quản lý trang thiết bị y tế gồm phân loại, sản xuất,
lưu hành, kinh doanh, xuất nhập khẩu, thông tin và quảng cáo, quản lý giá, và quản lý, sử dụng
trang thiết bị y tế trong cơ sở y tế. Nguyên tắc quản lý tại Điều 3 gồm chất lượng, an toàn và
hiệu quả phải được kiểm chứng, thông tin đầy đủ chính xác kịp thời, và phải bảo đảm truy xuất
nguồn gốc trang thiết bị y tế. Điều 63 quy định nguyên tắc quản lý, sử dụng thiết bị y tế: đúng
mục đích, công năng, chế độ, tiết kiệm và hiệu quả; thiết bị phải được bảo quản, bảo trì, bảo
dưỡng, sử dụng theo hướng dẫn kỹ thuật của nhà sản xuất và được kiểm định theo quy định để bảo
đảm chất lượng; phải lập, quản lý, lưu trữ đầy đủ hồ sơ về thiết bị y tế và hạch toán kịp thời,
đầy đủ về hiện vật và giá trị theo pháp luật kế toán, thống kê. Điều 65 quy định trách nhiệm
của cơ sở y tế gồm sử dụng, vận hành đúng hướng dẫn của chủ sở hữu thiết bị, định kỳ bảo dưỡng,
kiểm định, hiệu chuẩn theo hướng dẫn của chủ sở hữu hoặc quy định pháp luật, và tham gia thử
nghiệm, đánh giá chất lượng thiết bị. Nghị định 07/2023/NĐ-CP (hạng A, ngày 3/3/2023) sửa đổi,
bổ sung một số điều của Nghị định 98/2021/NĐ-CP, gồm điều kiện lưu hành, thu hồi số lưu hành và
xử lý trang thiết bị y tế sau khi thu hồi số lưu hành, niêm yết và kê khai giá. Thông tư
05/2022/TT-BYT (hạng A, ngày 1/8/2022) quy định chi tiết thi hành một số điều của Nghị định
98/2021/NĐ-CP, trong đó Điều 5 liệt kê danh mục trang thiết bị y tế phải kiểm định về an toàn
và tính năng kỹ thuật gồm sáu loại: máy thở, máy gây mê kèm thở, dao mổ điện, lồng ấp trẻ sơ
sinh, máy phá rung tim và máy thận nhân tạo; Điều 2 quy định phân loại theo mức rủi ro A, B, C,
D. Lộ trình áp dụng kiểm định đối với sáu loại này đã được sửa đổi qua các văn bản sau đó; các
mốc thời gian cụ thể chỉ thấy ở nguồn thứ cấp hạng C trong vòng này nên ghi là chưa xác minh
văn bản gốc và phải đối chiếu văn bản hiện hành trước khi triển khai, không ghi cứng vào phần
mềm như một hằng số pháp lý.

Từ pháp lý và nghiên cứu trên, senior ghi các quyết định tự chọn sau; đây là quyết định tự chọn
của dự án để đo được khi triển khai, không phải quy định pháp luật và không thay hướng dẫn của
nhà sản xuất hay văn bản hiện hành:

- Mỗi thiết bị có một mã tài sản duy nhất không đổi suốt vòng đời, không tái sử dụng sau thanh
  lý; số sê-ri và UDI nếu có là trường riêng, trùng số sê-ri phải cảnh báo và ghi lý do xác
  nhận, không tự ghi đè.
- Hồ sơ thiết bị bắt buộc đủ các trường: loại thiết bị theo tên gọi chuẩn, nhà sản xuất, mẫu
  mã, số sê-ri, số lưu hành nếu thuộc diện cấp, phân loại rủi ro A–D, khoa phòng và vị trí,
  người chịu trách nhiệm, ngày đưa vào sử dụng, tình trạng hiện tại; thiếu một trường bắt buộc
  thì hồ sơ ở trạng thái Chưa đầy đủ và không được chuyển sang Đang sử dụng.
- Thiết bị thuộc sáu loại phải kiểm định an toàn và tính năng kỹ thuật theo Điều 5 Thông tư
  05/2022/TT-BYT được gắn cờ kiểm định bắt buộc ngay khi tạo hồ sơ; số thiết bị thuộc nhóm này
  đang ở trạng thái Đang sử dụng mà quá hạn kiểm định phải bằng 0, hệ thống tự chuyển sang
  trạng thái Quá hạn kiểm định và chặn ghi nhận sử dụng lâm sàng cho tới khi có kết quả kiểm
  định đạt.
- Cảnh báo đến hạn bảo trì, kiểm định, hiệu chuẩn và hết bảo hành phát trước tối thiểu 90 ngày,
  nhắc lại ở mốc 30 ngày và 7 ngày; quá hạn 1 ngày đã phải xuất hiện trong danh sách quá hạn
  của người chịu trách nhiệm và quản trị thiết bị.
- Phiếu bảo trì và sửa chữa phải ghi kết quả đạt hoặc không đạt, số đo kiểm tra nếu có, linh
  kiện thay thế, người thực hiện và thời gian ngừng sử dụng; thiết bị sửa chữa chỉ trở lại
  Đang sử dụng sau khi có xác nhận kiểm tra an toàn sau sửa chữa của người có thẩm quyền.
- Khi có thông báo thu hồi, hệ thống lập được danh sách thiết bị và vật tư bị ảnh hưởng theo số
  lưu hành, số lô và số sê-ri trong tối đa 24 giờ kể từ khi nhập thông báo, và ghi trạng thái
  xử lý cho từng máy: đã cách ly, đã trả nhà cung cấp, đã thay thế hoặc không thuộc diện.
- Kiểm kê toàn bộ thiết bị tối thiểu 12 tháng một lần theo khoa phòng; tỷ lệ sai lệch vị trí
  hoặc không tìm thấy thiết bị sau kiểm kê phải dưới 1% tổng số thiết bị, mọi sai lệch đều có
  phiếu xử lý, không sửa vị trí lặng lẽ.
- Điều chuyển thiết bị giữa khoa phòng phải có phiếu điều chuyển với người giao, người nhận và
  thời điểm; lịch sử vị trí giữ nguyên, không ghi đè, để truy vết thu hồi và kiểm kê đối chiếu
  được.
- Thanh lý và ngừng sử dụng vĩnh viễn phải có quyết định hoặc biên bản đính kèm, mã tài sản
  được niêm phong không dùng lại, hồ sơ thiết bị lưu trữ tối thiểu 13 tháng sau thanh lý trước
  khi xét hủy theo lịch lưu trữ chung, và lâu hơn nếu pháp luật kế toán, tài sản công yêu cầu.

## 5. Hiện trạng thật của web-base-web đối với chủ đề này

Đối chiếu mã nguồn tại nền `ff4eeebd0`: cổng này quản trị cơ sở, khoa phòng, danh mục, tài khoản
và phân quyền, nhưng chưa có màn hình sổ đăng ký trang thiết bị y tế, chưa có hồ sơ từng thiết
bị với mã tài sản và số sê-ri, chưa có lịch bảo trì phòng ngừa và cảnh báo đến hạn, chưa có cờ
kiểm định bắt buộc cho sáu loại thiết bị theo Điều 5 Thông tư 05/2022/TT-BYT, chưa có phiếu sửa
chữa gắn với thiết bị và xác nhận an toàn sau sửa chữa, chưa có truy vết thu hồi theo số lô và
số sê-ri, chưa có phiếu điều chuyển và kiểm kê thiết bị theo khoa phòng. Danh mục thuốc và danh
mục thu phí hiện có không thay thế được hồ sơ thiết bị, vì chúng quản lý mặt hàng và giá, không
quản lý từng máy cụ thể với lịch sử bảo trì, kiểm định. Đây là khoảng trống thật cần lấp theo
P0–P2 dưới đây, không trình bày nghiên cứu này như tính năng đã có.

## 6. Thiết kế đề xuất theo mẫu 3: bốn màn hình, bảng và chữ trước

Mọi màn hình giữ mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087` là màu nhấn duy nhất,
menu ngang, không thanh bên, nội dung toàn màn hình không gom vào giữa, nền trắng trong và
nghiêm túc, bảng và chữ trước, không biểu đồ trang trí nhiều màu, trạng thái phân biệt bằng chữ
và biểu tượng kèm màu chứ không dựa riêng vào màu, tiếng Việt có dấu đầy đủ trên mọi nhãn,
thông báo và trạng thái.

- **Tổng quan thiết bị**: hàng chỉ số dạng chữ và số trên nền trắng gồm tổng số thiết bị đang
  sử dụng, số sắp đến hạn bảo trì hoặc kiểm định trong 90 ngày, số quá hạn, số đang sửa chữa,
  số hồ sơ chưa đầy đủ, số thiết bị thuộc diện thu hồi chưa xử lý xong; dưới là bảng việc cần xử
  lý sắp xếp theo mức khẩn cấp, mỗi dòng dẫn thẳng tới hồ sơ thiết bị. Không thẻ màu, không
  biểu đồ tròn trang trí.
- **Sổ đăng ký thiết bị**: bảng toàn màn hình với cột mã tài sản, tên thiết bị, nhà sản xuất và
  mẫu mã, số sê-ri, phân loại rủi ro, khoa phòng và vị trí, người chịu trách nhiệm, tình trạng,
  hạn bảo trì hoặc kiểm định gần nhất; bộ lọc theo cơ sở, khoa phòng, phân loại rủi ro, tình
  trạng và khoảng đến hạn; tìm kiếm theo mã tài sản, số sê-ri, số lưu hành và tên thiết bị có
  dấu hoặc không dấu. Trạng thái hiển thị bằng chữ: Chưa đầy đủ, Đang sử dụng, Đang bảo trì,
  Đang sửa chữa, Quá hạn kiểm định, Cách ly thu hồi, Ngừng sử dụng, Đã thanh lý.
- **Hồ sơ thiết bị và lịch sử vòng đời**: trang chi tiết một thiết bị gồm thông tin định danh,
  số lưu hành, phân loại rủi ro, bảo hành, hợp đồng bảo trì, vị trí hiện tại và lịch sử điều
  chuyển, dòng thời gian sự kiện gồm nghiệm thu, bảo trì, kiểm định, hiệu chuẩn, sửa chữa, thu
  hồi, thanh lý; mỗi sự kiện có người thực hiện, thời điểm, kết quả và tệp đính kèm biên bản.
  Thiết bị quá hạn kiểm định hiển thị dòng cảnh báo chữ rõ ràng: Thiết bị quá hạn kiểm định —
  không sử dụng cho người bệnh cho tới khi có kết quả kiểm định đạt.
- **Lịch bảo trì, kiểm định và thu hồi**: danh sách công việc đến hạn theo tuần và tháng với
  người chịu trách nhiệm, trạng thái phiếu, kết quả đạt hoặc không đạt; khu vực riêng cho thông
  báo thu hồi gồm số lưu hành, số lô, số sê-ri bị ảnh hưởng, danh sách máy khớp và trạng thái
  xử lý từng máy, xuất danh sách để khoa phòng kiểm tra thực tế và xác nhận.

## 7. Mẫu thiết kế không hợp bị loại bỏ

- Chỉ quản lý thiết bị theo tên và số lượng như tồn kho vật tư, không hồ sơ từng máy: bị loại
  bỏ vì không truy vết được thu hồi theo số sê-ri và không biết máy nào quá hạn kiểm định.
- Dùng số sê-ri của nhà sản xuất làm mã duy nhất: bị loại bỏ vì số sê-ri có thể trùng
  giữa hãng, khó đọc, và phụ kiện có thể không có số sê-ri; mã tài sản nội bộ không đổi mới là
  khóa hồ sơ.
- Lịch bảo trì ghi trong bảng tính rời ngoài HIS: bị loại bỏ vì không cảnh báo tự động, không
  chặn sử dụng khi quá hạn kiểm định và không kiểm toán được ai sửa lịch.
- Ghi đè vị trí và tình trạng hiện tại không giữ lịch sử: bị loại bỏ vì phá truy vết điều
  chuyển, kiểm kê và thu hồi, trái nguyên tắc hồ sơ một hệ thống của MHRA.
- Đưa thiết bị sửa chữa trở lại sử dụng chỉ bằng một cú bấm trạng thái: bị loại bỏ vì thiếu xác
  nhận kiểm tra an toàn sau sửa chữa và kết quả đo.
- Bảng điều khiển thiết bị nhiều màu biểu đồ trang trí, thẻ trạng thái bảy màu: bị loại bỏ vì
  trái mẫu 3 trắng trong nghiêm túc, một xanh `#003087`, bảng và chữ trước.
- Tự động thanh lý hoặc xóa hồ sơ khi hết khấu hao: bị loại bỏ vì thanh lý tài sản cần quyết
  định và biên bản, hồ sơ phải lưu trữ theo lịch, không xóa lặng lẽ.
- Gắn RFID hoặc mã QR rồi coi quét mã là bằng chứng thiết bị an toàn: bị loại bỏ vì nhãn chỉ
  giúp tìm hồ sơ, an toàn phải chứng minh bằng kết quả bảo trì, kiểm định và hiệu chuẩn.

## 8. Đề xuất P0–P2 đo được

### P0 — sổ đăng ký và chặn quá hạn kiểm định

- Tạo danh mục loại thiết bị với tên gọi chuẩn, phân loại rủi ro A–D và cờ kiểm định bắt buộc
  cho sáu loại theo Điều 5 Thông tư 05/2022/TT-BYT; tạo hồ sơ từng thiết bị với mã tài sản duy
  nhất không đổi và các trường bắt buộc ở mục 4; tiêu chí đạt: 100% thiết bị tạo mới có mã tài
  sản không trùng, hồ sơ thiếu trường bắt buộc ở trạng thái Chưa đầy đủ và không chuyển được
  sang Đang sử dụng trong kiểm thử.
- Ghi lịch bảo trì, kiểm định, hiệu chuẩn theo từng máy và cảnh báo trước 90, 30, 7 ngày; tiêu
  chí đạt: thiết bị thuộc nhóm kiểm định bắt buộc quá hạn mà vẫn Đang sử dụng bằng 0 trong dữ
  liệu kiểm thử và trong báo cáo tổng quan, cảnh báo xuất hiện đúng ba mốc.
- Dòng thời gian sự kiện vòng đời không ghi đè gồm nghiệm thu, điều chuyển, bảo trì, kiểm định,
  sửa chữa, thanh lý; tiêu chí đạt: mọi thay đổi vị trí và tình trạng đều sinh sự kiện có người
  thực hiện và thời điểm, kiểm thử truy vết một máy qua tối thiểu 5 sự kiện cho kết quả đúng
  thứ tự.

### P1 — phiếu công việc, thu hồi và kiểm kê

- Phiếu bảo trì và sửa chữa ghi kết quả đạt hoặc không đạt, số đo, linh kiện, thời gian ngừng
  sử dụng và xác nhận an toàn sau sửa chữa; tiêu chí đạt: 100% phiếu đóng có đủ các trường này,
  thiết bị không trở lại Đang sử dụng khi chưa có xác nhận an toàn trong kiểm thử.
- Thông báo thu hồi theo số lưu hành, số lô, số sê-ri với danh sách máy khớp và trạng thái xử lý
  từng máy; tiêu chí đạt: lập danh sách ảnh hưởng trong tối đa 24 giờ kể từ khi nhập thông báo
  trong diễn tập, 100% máy khớp có trạng thái xử lý, máy Cách ly thu hồi không ghi nhận sử
  dụng lâm sàng được.
- Kiểm kê theo khoa phòng tối thiểu 12 tháng một lần với phiếu xử lý sai lệch; tiêu chí đạt: tỷ
  lệ sai lệch sau kiểm kê dưới 1% tổng số thiết bị trong đợt kiểm kê thử, mọi sai lệch có phiếu
  xử lý và không có sửa vị trí lặng lẽ.

### P2 — tối ưu vận hành và kế hoạch thay thế

- Báo cáo tuổi thiết bị, chi phí bảo trì và sửa chữa theo máy, thời gian ngừng sử dụng và tần
  suất hỏng để lập kế hoạch thay thế; tiêu chí đạt: báo cáo xuất được theo cơ sở và khoa phòng
  với số liệu khớp dòng thời gian sự kiện, không nhập tay số tổng.
- Liên kết hồ sơ thiết bị với kế toán tài sản cố định và hợp đồng bảo hành, bảo trì của nhà cung
  cấp; tiêu chí đạt: mỗi thiết bị đối chiếu được một mã tài sản kế toán hoặc ghi rõ lý do chưa
  đối chiếu, cảnh báo hết bảo hành đúng mốc 90, 30, 7 ngày.
- Hỗ trợ quét mã QR hoặc mã vạch trên nhãn tài sản để mở hồ sơ và ghi sự kiện kiểm kê, điều
  chuyển; tiêu chí đạt: quét mã mở đúng hồ sơ trong kiểm thử thiết bị thật, và tài liệu hướng
  dẫn ghi rõ quét mã không thay kết quả kiểm định.

## 9. Phê duyệt cấu trúc của senior, residual và nguồn

Senior tự phê duyệt cấu trúc nghiên cứu và thiết kế đề xuất ở mục 6–8 theo mẫu 3, ghi quyết
định: chọn chủ đề vòng đời trang thiết bị y tế cho vòng 90 vì chưa trùng vòng 54–89 và chạm
nghĩa vụ hồ sơ thiết bị tại Điều 63, Điều 65 Nghị định 98/2021/NĐ-CP; lấy cấu trúc hồ sơ và
trách nhiệm nêu tên từ MHRA và WHO, nguyên tắc sự kiện tồn kho từ Oracle, kho phân cấp theo
khoa từ MEDITECH qua nguồn hạng C, và ghi rõ Epic, TrakCare, Viettel HIS không công bố đủ chi
tiết trong nguồn tra cứu được nên không suy diễn. Phê duyệt này là phê duyệt cấu trúc nghiên cứu
và thứ tự P0–P2, không phải phê duyệt đưa tính năng vào sử dụng thật; triển khai thật cần đối
chiếu văn bản gốc hiện hành về danh mục và lộ trình kiểm định, dữ liệu thiết bị thật của bệnh
viện đích và kiểm thử trên web thật theo quy trình chung.

Residual còn mở: lộ trình kiểm định sáu loại thiết bị sau các văn bản sửa đổi chưa xác minh văn
bản gốc trong vòng này; phân hệ thiết bị chi tiết của Viettel HIS và VNPT HIS chưa có nguồn
chính thức đủ chi tiết; Epic và TrakCare không công bố sổ đăng ký thiết bị trong nguồn tra cứu
được; chưa có API hay bảng dữ liệu thiết bị trong web-base-web nên P0 cần thiết kế dữ liệu và
phân quyền riêng ở vòng triển khai; liên kết với kế toán tài sản cố định và kho vật tư tiêu hao
cần quyết định phạm vi giữa các cổng trước khi làm P2.

Nguồn chính đã tra cứu, ghi theo hạng tin cậy ở mục 1:

- Hạng A: Nghị định 98/2021/NĐ-CP và Thông tư 05/2022/TT-BYT qua bản dịch và văn bản tại
  vnlawfirm.vn và english.luatvietnam.vn; Nghị định 07/2023/NĐ-CP tại english.luatvietnam.vn;
  hướng dẫn Managing Medical Devices của MHRA tại assets.publishing.service.gov.uk; ấn phẩm
  kiểm kê và bảo trì trang thiết bị y tế của WHO tại who.int.
- Hạng B: Oracle RFID for Replenishment tại oracle.com; FPT.eHospital 2.0+ tại fpt-is.com; VNPT
  HIS tại vnpt.vn.
- Hạng C: tổng hợp phần mềm quản lý trang thiết bị y tế tại pos365.vn và nhanh.vn; bài chuỗi
  cung ứng MEDITECH tại cerecore.net; hướng dẫn pháp lý thứ cấp tại thuvienphapluat.vn và
  luatminhkhue.vn. Mọi mốc thời gian, giá và con số chỉ thấy ở hạng C đều là chưa xác minh văn
  bản gốc như đã ghi ở mục 1 và mục 4.
