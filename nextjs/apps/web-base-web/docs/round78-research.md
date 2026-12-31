# Nghiên cứu vòng 78 — web-base-web: kiểm soát truy cập theo ca trực và bàn giao ca điện tử trong HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 78 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khóa tài khoản thật nào ngoài ca trực, không thay lịch trực
> thật của bất kỳ khoa phòng nào và không tự phê duyệt đổi trực thay lãnh đạo bệnh viện.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền |
| Nền mã nguồn | `57a925cce` |
| Nhánh nghiên cứu | `dot-r78-baseweb-research` (worktree `~/workspace/wt-r78-research`) |
| Chủ đề vòng này | Lịch trực là một chiều của phân quyền: quyền hiệu lực = vai trò ∩ phạm vi khoa phòng ∩ cửa sổ ca trực, kèm đổi trực ngang cấp có phê duyệt, bàn giao ca điện tử xác nhận hai phía, và kiểm soát phiên trên máy trạm dùng chung tại khoa phòng |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–77. Đã đối chiếu danh sách chủ đề tiền nhiệm: quản trị hệ
thống và phân quyền nói chung, tìm kiếm Ctrl+K, quyền hiệu lực, nhật ký kiểm toán,
nhập và xuất Excel, rà soát và chứng nhận quyền định kỳ kèm tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn,
phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn và tìm không dấu,
khóa API, phân cấp danh mục đa cơ sở, mật khẩu và xác thực đa yếu tố, bàn hỗ trợ nội bộ HIS,
lịch lưu trữ và niêm phong pháp lý, truy cập khẩn cấp phá kính, quản lý thay đổi và
thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực, đào tạo, năng lực và giấy phép hành nghề,
hộp thư công việc quản trị kèm nhắc việc theo SLA và leo thang quá hạn. Các vòng đó trả lời ai
được làm gì, ở đâu, và việc chờ nằm ở đâu. Vòng 78 trả lời câu hỏi còn trống ở chiều thời gian
và trách nhiệm ca kíp: lúc 2 giờ sáng, ai là người đang chịu trách nhiệm trực tại khoa này, hệ
thống có biết điều đó không, quyền ghi của người đã hết ca có tự thu hẹp không, và bàn giao giữa
hai phiên trực được chứng minh bằng gì ngoài sổ giấy ký tay.

Cần phân biệt rõ với ba vòng gần nhất. Phá kính vòng 73 là lối thoát khẩn cấp khi không có quyền
thường; vòng này là cơ chế thường ngày để quyền thường khớp đúng người đang trực, giảm nhu cầu
phá kính. Hộp thư công việc vòng 77 gom việc quản trị chờ xử lý; bàn giao ca vòng này chuyển
trách nhiệm trực và các mục chưa xong giữa hai phiên trực cụ thể, có người giao và người nhận
xác nhận, không phải hàng đợi việc chung. Giấy phép hành nghề vòng 76 quyết định ai đủ điều
kiện hành nghề; lịch trực vòng này quyết định trong số người đủ điều kiện đó, ai đang trực tại
thời điểm này.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật và tài liệu chính thức của cơ quan nhà nước, nhà cung cấp:
  Luật Khám bệnh, chữa bệnh, Thông tư của Bộ Y tế, Luật Bảo vệ dữ liệu cá nhân, Oracle Health,
  MEDITECH, InterSystems, NHS, VNPT, Viettel, FPT, Imprivata. Dùng để khẳng định nghĩa vụ pháp
  lý về tổ chức trực và phạm vi sản phẩm công bố.
- **Hạng B** — tài liệu vận hành của bệnh viện và quỹ bệnh viện NHS đang chạy hệ thống xếp lịch
  trực điện tử, bàn giao điện tử, máy trạm dùng chung. Dùng cho cách vận hành thật: đổi ca, cảnh
  báo xung đột lịch, gói bàn giao có dấu vết kiểm toán.
- **Hạng C** — nghiên cứu và phân tích thứ cấp về bàn giao lâm sàng, mô hình SBAR, quá tải và
  an toàn người bệnh khi chuyển ca. Chỉ dùng làm gợi ý kiểm chứng, không thay tài liệu gốc.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công
khai mô hình dữ liệu nội bộ của lịch trực, thuật toán thu hẹp quyền theo cửa sổ ca hay ngưỡng
khóa phiên mặc định cho mọi bệnh viện; các chi tiết đó nằm trong cấu hình và chính sách của
từng bệnh viện triển khai, và phần lớn bệnh viện lớn dùng hệ thống xếp lịch chuyên dụng bên
ngoài HIS rồi đồng bộ vào. Tài liệu này không bịa tên màn hình, tên trường hay ngưỡng số của
các hãng; ngưỡng nào lấy từ một bệnh viện cụ thể thì ghi rõ là của bệnh viện đó, ngưỡng nào do
senior tự quyết cho OpenHIS thì ghi rõ là quyết định tự chọn. VNPT, Viettel và FPT cũng không
công bố chi tiết kiểm soát truy cập theo ca trực hay bàn giao ca điện tử trong HIS của họ; chỉ
khẳng định được những gì trang chính thức nêu về phạm vi hệ sinh thái và phân quyền theo phạm
vi công việc.

## 2. Hiện trạng thật của cổng web-base-web

Kiểm tra mã nguồn trên nền `57a925cce` cho thấy cổng chưa có khái niệm ca trực:

- Cấu trúc tuyến hiện có gồm dữ liệu cơ bản, từ điển, cơ sở, ứng dụng, cấu hình toàn cục và
  quản trị người dùng; tìm trong toàn bộ `src` không có màn hình hay khái niệm lịch trực, phiên
  trực, vị trí trực, đổi trực hay bàn giao ca. Quyền hiện nay là quyền tĩnh theo vai trò và
  phạm vi: cấp một lần, hiệu lực mọi giờ trong ngày, kể cả khi người giữ quyền không trực, đang
  nghỉ phép dài hạn hoặc đã chuyển khoa nhưng chưa thu hồi.
- Hệ quả thứ nhất là trách nhiệm mờ: khi có sự cố ngoài giờ, hệ thống không trả lời được ai là
  trưởng phiên trực lâm sàng, ai trực lãnh đạo, ai trực hậu cần quản trị tại thời điểm đó; phải
  tra bảng lịch giấy hoặc gọi điện hỏi. Nhật ký kiểm toán ghi được tài khoản nào đã thao tác
  nhưng không gắn thao tác với phiên trực nào.
- Hệ quả thứ hai là phiên dùng chung không kiểm soát: tại khoa phòng, máy trạm dùng chung là
  thực tế vận hành; người hết ca quên đăng xuất thì người ca sau thao tác dưới tên người trước,
  và mọi ghi chép, y lệnh, xác nhận đều sai chủ thể. Đây là rủi ro pháp lý trực tiếp vì hồ sơ
  bệnh án phải xác định đúng người hành nghề.
- Hệ quả thứ ba là bàn giao không có bằng chứng điện tử: nội dung bàn giao nằm trong sổ giấy,
  mục chưa xong không tự chuyển sang ca sau, không ai biết bàn giao đã hoàn tất hay chưa, và
  khi tranh chấp trách nhiệm giữa hai ca thì không có dấu vết thời gian, người giao, người nhận
  trong hệ thống.
- Đổi trực hiện nay, nếu có, diễn ra ngoài hệ thống bằng thỏa thuận miệng hoặc giấy; hệ thống
  không biết người trực thực tế khác người trên lịch đã duyệt, nên mọi kiểm soát theo lịch đều
  sai lệch ngay từ dữ liệu đầu vào.

Nói ngắn gọn: cổng có phân quyền tĩnh nhưng chưa có lịch trực, chưa có quyền theo cửa sổ ca,
chưa có đổi trực có phê duyệt trong hệ thống, chưa có bàn giao ca điện tử và chưa có kiểm soát
phiên máy trạm dùng chung gắn với ca. Đây là khoảng trống quản trị mà vòng này thiết kế lấp đầy
ở tầng cấu trúc, trước khi bất kỳ vòng phát triển nào viết mã.

## 3. Đối chiếu sản phẩm tương tự

### 3.1 Epic và lớp truy cập máy trạm dùng chung

Epic không tự xếp lịch trực cho bệnh viện; các bệnh viện chạy Epic thường ghép lớp truy cập
Imprivata trên máy trạm dùng chung tại khoa: nhân viên chạm thẻ định danh hoặc quét vân tay để
vào đúng phiên của mình trong vài giây, chạm lại để khóa hoặc đăng xuất khi rời máy, chuyển
người dùng nhanh mà không đóng ứng dụng hồ sơ bệnh án đang mở. Tài liệu cấu hình chính thức của
Imprivata cho Epic Hyperdrive qua Citrix mô tả rõ mô hình này: máy trạm khởi động bằng tài
khoản máy chung chỉ để mở ứng dụng, từng nhân viên xác thực bằng thẻ gần cộng mật khẩu và làm
việc dưới danh tính của chính mình, hệ thống giữ ứng dụng mở khi chuyển người nhưng đổi chủ thể
đăng nhập, và cảnh báo việc kết nối lại phiên cũ có thể làm lộ thông tin sức khỏe. Bài học rút
ra cho OpenHIS không phải mua thẻ chạm, mà là nguyên tắc: tài khoản máy chung không bao giờ là
chủ thể thao tác lâm sàng; chuyển người phải nhanh đến mức không ai có cớ dùng chung phiên của
người khác; và khóa phiên khi rời máy phải là hành động một chạm, không phải chuỗi thao tác dài.
Epic cũng có cơ chế bảo vệ phiên khi nhân viên quay lại đúng hồ sơ đang xem, cho thấy tốc độ
chuyển người và an toàn phiên là một bài toán chung, không đối lập.

### 3.2 Oracle Health, MEDITECH, TrakCare

Oracle Health, MEDITECH Expanse và InterSystems TrakCare đều công bố phân quyền theo vai trò,
phạm vi khoa phòng và nhật ký kiểm toán ở tầng nền tảng; danh sách người bệnh theo nhóm chăm
sóc và theo khoa là ngữ cảnh làm việc mặc định, giúp nhân viên ca sau nhìn đúng nhóm người bệnh
của mình thay vì toàn viện. MEDITECH nhấn mạnh biểu mẫu ghi chép nội trú có cấu trúc nhất quán
giữa các ca, giảm biến thiên khi bàn giao. Tuy nhiên cả ba hãng không công bố công khai cơ chế
tự thu hẹp quyền ghi khi hết ca trực hay mô hình gói bàn giao chuẩn; xếp lịch trực trong các
bệnh viện dùng các hệ này thường do hệ thống nhân sự và xếp lịch chuyên dụng đảm nhiệm, đồng bộ
một chiều vào HIS. Bài học cho OpenHIS: không cần xây hệ thống xếp lịch nhân sự đầy đủ trong
cổng quản trị; cần một sổ lịch trực tối thiểu đủ tin cậy làm nguồn sự thật cho phân quyền theo
thời gian, có đường nhập từ bảng tính và đường đồng bộ sau này, thay vì chờ tích hợp nhân sự
hoàn hảo mới bắt đầu kiểm soát.

### 3.3 NHS: xếp lịch điện tử và bàn giao điện tử

NHS là bằng chứng vận hành rõ nhất ở quy mô lớn. Hệ thống xếp lịch điện tử HealthRoster của
Allocate được dùng tại phần lớn quỹ bệnh viện NHS có xếp lịch điện tử; quản lý điều dưỡng xây
lịch theo khoa, hệ thống nhớ mẫu lịch kỳ trước và cảnh báo xung đột như ca ngày ngay sau ca
đêm, nhân viên xem lịch của mình và của đồng đội để đề nghị đổi ca, nhân viên ngân hàng ca
(bank staff) nhận ca trống qua điện thoại, và dữ liệu lịch nối với hệ thống nhân sự để trả lương
cùng công cụ kiểm toán quản trị. Về bàn giao, nghiên cứu tại một quỹ bệnh viện cấp tính NHS dùng
hệ thống bàn giao điện tử eHandover ghi nhận 11.071 gói bàn giao trong khoảng mười tháng, đội
nhận báo cáo hoàn thành 89,4% số gói, mỗi gói có dấu vết kiểm toán gồm thời điểm yêu cầu, nội
dung việc và thời điểm dự kiến hoàn thành; tác giả kết luận bàn giao điện tử kết hợp họp bàn
giao trực tiếp giúp giảm nguy cơ đứt gãy thông tin giữa các ca, nhất là ban đêm và cuối tuần.
Mô hình SBAR (Tình huống, Bối cảnh, Đánh giá, Khuyến nghị) là khung nội dung bàn giao được các
hội nghề nghiệp Anh khuyến nghị. Bài học: đổi ca là nhu cầu thường ngày phải có đường chính
thức trong hệ thống kèm phê duyệt, không cấm đoán rồi để nhân viên tự thỏa thuận ngoài hệ
thống; và gói bàn giao phải đo được tỷ lệ hoàn thành, không chỉ lưu trữ.

### 3.4 VNPT, Viettel, FPT và thực tế bệnh viện Việt Nam

Trang chính thức của VNPT HIS nêu nhân viên đăng nhập một tài khoản để vào các nghiệp vụ quản
trị, khám ngoại trú, điều trị nội trú, viện phí, bảo hiểm y tế, dược và vật tư, kết nối hệ
thống của Bộ Y tế và bảo hiểm xã hội. FPT.eHospital 2.0+ công bố kiến trúc tập trung, phân hệ
quản lý hệ thống, tài sản và thiết bị, hồ sơ bệnh án điện tử và chữ ký số. Viettel HIS được giới
thiệu cho bệnh viện quy mô lớn, đa điểm, liên thông dữ liệu và bảo mật cao. Cả ba không công bố
chi tiết lịch trực, quyền theo ca hay bàn giao điện tử; thực tế tại nhiều bệnh viện Việt Nam,
lịch trực vẫn lập bằng bảng tính hoặc văn bản ký duyệt rồi treo bảng tại vị trí trực, sổ bàn
giao điều dưỡng ghi tay gồm thuốc trực, dụng cụ, trang thiết bị và người bệnh nặng, nhân viên
phải có mặt trước giờ trực 15 phút để nhận bàn giao theo quy định nội bộ của từng bệnh viện.
Bài học: OpenHIS không cần thắng các hãng ở độ rộng phân hệ; thắng ở điểm pháp lý Việt Nam đã
quy định rất cụ thể về trực mà hệ thống phải phản ánh đúng, và ở việc biến sổ bàn giao giấy
thành gói bàn giao điện tử có xác nhận hai phía nhưng vẫn in được ra giấy khi cần.

## 4. Pháp lý Việt Nam và quyết định tự chọn

Khung pháp lý về trực đã rõ và là căn cứ thiết kế trực tiếp:

- **Luật Khám bệnh, chữa bệnh số 15/2023/QH15**, khoản 3 Điều 70: trực khám bệnh, chữa bệnh là
  nghĩa vụ tổ chức của cơ sở; cơ sở có giường nội trú phải tổ chức trực liên tục theo thời
  gian ghi trong giấy phép hoạt động, kể cả ngày lễ, tết, ngày nghỉ.
- **Thông tư 32/2023/TT-BYT**, Điều 43 về nguyên tắc trực: trực ngoài giờ hành chính, ngày lễ,
  ngày nghỉ phải bảo đảm hoạt động liên tục 24/24 giờ trong ngày; phiên trực tổ chức chặt chẽ,
  đủ nhân lực, phương tiện, thiết bị và thuốc cấp cứu; người trực phải có mặt trước giờ nhận
  trực để nhận bàn giao của phiên trực trước và khi hết giờ phải bàn giao cho phiên trực sau,
  không được rời bỏ vị trí trực; danh sách thành viên trực phân công theo tháng, lịch trực
  được công bố trước thời điểm trực ít nhất một tuần, do lãnh đạo bệnh viện ký duyệt và ghi trên
  bảng ở mỗi vị trí trực; người đã được phân công chỉ được đổi trực ngang cấp khi được sự phê
  duyệt của lãnh đạo.
- **Thông tư 32/2023/TT-BYT**, Điều 44 về nhiệm vụ các vị trí trực: trực lãnh đạo, trực lâm sàng
  (trưởng phiên trực, bác sĩ trực, điều dưỡng trực), trực cận lâm sàng và trực hậu cần, quản
  trị; bác sĩ trực theo dõi, xử lý người bệnh được bàn giao và ghi hồ sơ bệnh án sau mỗi lần
  thăm khám.
- **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** và **Nghị định 13/2023/NĐ-CP**: dữ liệu sức
  khỏe là dữ liệu cá nhân nhạy cảm; nguyên tắc tối thiểu hóa quyền truy cập theo đúng mục đích
  và thời gian cần thiết là căn cứ để thu hẹp quyền ngoài ca, đồng thời nhật ký truy cập phải
  xác định được đúng chủ thể.
- **Thông tư 13/2025/TT-BYT** về hồ sơ bệnh án điện tử và **Thông tư 54/2017/TT-BYT** về ứng
  dụng công nghệ thông tin tại cơ sở khám bệnh, chữa bệnh: ghi chép điện tử phải gắn đúng người
  hành nghề, có dấu vết kiểm toán và chữ ký số theo quy định; phiên dùng chung dưới tên người
  khác phá vỡ yêu cầu này.

Quyết định tự chọn của senior, ghi rõ để vòng phát triển áp dụng thống nhất và người dùng đọc
lại trong tài liệu:

1. **Lịch trực là nguồn sự thật của quyền theo thời gian, không phải hệ thống nhân sự.** Cổng
   quản trị giữ sổ lịch trực tối thiểu: vị trí trực, khoa phòng, người trực, thời gian bắt đầu
   và kết thúc, trạng thái duyệt. Nhập tay hoặc nhập bảng tính có kiểm tra; đồng bộ nhân sự là
   việc sau, không chặn kiểm soát ca.
2. **Cửa sổ ca có ân hạn bàn giao.** Quyền ghi lâm sàng và quyền xác nhận bàn giao mở trước giờ
   trực 30 phút và đóng sau giờ hết trực 60 phút để hoàn tất ghi chép và bàn giao; ngoài cửa sổ
   đó quyền ghi tự thu hẹp thành chỉ đọc đối với phạm vi khoa trực, trừ phá kính vòng 73. Ngưỡng
   30 và 60 phút là quyết định tự chọn, cấu hình được theo khoa, không phải quy định pháp luật.
3. **Nguyên tắc không khóa cứng cấp cứu.** Thu hẹp quyền ngoài ca không bao giờ chặn xem thông tin tối
   thiểu để cấp cứu và không thay thế phá kính; mọi truy cập ngoài cửa sổ ca đều ghi nhật ký
   kèm lý do, rà soát sau theo cơ chế vòng 73.
4. **Quyền quản trị dữ liệu nền không theo ca trực lâm sàng.** Nhân viên hành chính quản trị
   danh mục làm việc giờ hành chính; áp cửa sổ ca lâm sàng lên họ là sai nghiệp vụ. Quyền theo
   ca chỉ áp cho vai trò lâm sàng và vị trí trực; quyền quản trị nhạy cảm vẫn theo phê duyệt hai
   người vòng 65 và hộp thư công việc vòng 77.
5. **Đổi trực ngang cấp có phê duyệt trong hệ thống.** Đề nghị đổi trực gồm hai người, hai ca,
   lý do; chỉ hiệu lực khi lãnh đạo hoặc trưởng khoa được ủy quyền phê duyệt; lịch đã công bố
   không sửa lặng lẽ, mọi thay đổi giữ phiên bản và người duyệt, đúng tinh thần Điều 43 Thông tư
   32/2023/TT-BYT.
6. **Bàn giao xác nhận hai phía, không tự đóng.** Gói bàn giao gồm người bệnh nặng và diễn biến,
   việc chưa xong, thuốc và dụng cụ trực, sự cố trong ca, mục cần theo dõi; người giao ký gửi,
   người nhận ký nhận, mục chưa xong tự chuyển thành mục mở của ca sau; quá giờ bàn giao mà chưa
   xác nhận thì nhắc trưởng phiên trực và ghi nhận chậm bàn giao, hệ thống không bao giờ tự xác
   nhận thay người nhận.
7. **Thông báo nhắc bàn giao không chứa tên người bệnh.** Nhắc việc chỉ nêu khoa, vị trí
   trực, số mục mở và thời hạn; nội dung lâm sàng chỉ xem sau đăng nhập đúng quyền, tránh lộ dữ
   liệu nhạy cảm qua kênh thông báo.
8. **Tài khoản máy chung bị cấm làm chủ thể thao tác.** Máy trạm khoa phòng có thể tự mở màn
   hình đăng nhập, nhưng mọi thao tác phải dưới danh tính cá nhân; chuyển người dùng nhanh và
   khóa phiên một chạm là yêu cầu thiết kế, phiên còn mở quá giờ hết ca bị cảnh báo và tự khóa
   sau ân hạn.

## 5. Thiết kế đề xuất áp mẫu 3

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, bảng và chữ trước, một màu xanh duy
nhất cho hành động chính, trạng thái không dựa riêng vào màu mà luôn kèm chữ,
tiếng Việt có dấu đầy đủ. Bốn màn hình đề xuất, đều là bảng toàn màn hình có bộ lọc trên một hàng:

- **Lịch trực theo khoa:** bảng tuần và tháng theo vị trí trực (trực lãnh đạo, trưởng phiên trực
  lâm sàng, bác sĩ trực, điều dưỡng trực, trực cận lâm sàng, trực hậu cần quản trị), trạng thái
  Nháp, Đã công bố, Đã đổi có phê duyệt; cảnh báo ô trống chưa có người trực và xung đột ca đêm
  nối ca ngày; nút công bố chỉ bật khi đủ vị trí bắt buộc và lịch công bố trước ít nhất một tuần
  theo Điều 43, trường hợp công bố muộn phải ghi lý do.
- **Ai đang trực:** một bảng duy nhất trả lời tại thời điểm hiện tại mỗi khoa ai đang trực vị trí
  nào, ca bắt đầu và kết thúc khi nào, đã xác nhận nhận bàn giao chưa; đây là màn hình trực lãnh
  đạo mở đầu tiên khi có sự cố ngoài giờ, in được thành bảng treo tại vị trí trực.
- **Đổi trực:** danh sách đề nghị đổi trực ngang cấp với hai ca đối ứng, người đề nghị, người
  nhận đổi, lý do, trạng thái Chờ phê duyệt, Đã phê duyệt, Từ chối; phê duyệt xong lịch trực cập
  nhật và giữ dấu vết phiên bản cũ.
- **Bàn giao ca:** gói bàn giao theo khoa và phiên trực với các mục có trạng thái Mở, Đã bàn
  giao, Đã nhận, Chuyển ca sau; hai nút ký gửi và ký nhận tách bạch hai người; mục quá hạn xác
  nhận hiển thị chữ Quá hạn bàn giao kèm số phút chậm, không chỉ đổi màu.

Pattern không hợp bị loại bỏ, ghi rõ để không ai đưa vào sau này: lịch trực dạng thẻ màu cầu
vồng theo từng người bị loại bỏ vì mẫu 3 chỉ một xanh và bảng chữ trước; tự động phê duyệt đổi
trực khi quá hạn chờ bị loại bỏ vì đổi trực ngang cấp phải có phê duyệt của lãnh đạo theo pháp
luật; khóa cứng tài khoản ngoài ca không lối thoát bị loại bỏ vì nguy hiểm cấp cứu và đã có phá
kính; xếp hạng cá nhân theo số ca đêm trên màn hình chung bị loại bỏ vì biến công cụ an toàn
thành bảng thi đua gây phản ứng ngược; thông báo nhắc chứa tên người bệnh bị loại bỏ vì lộ dữ
liệu nhạy cảm.

## 6. Đề xuất P0–P2 đo được

### P0 — sổ lịch trực và ai đang trực

- Sổ lịch trực theo khoa, vị trí trực, người trực, thời gian ca, trạng thái duyệt; nhập bảng
  tính có kiểm tra trùng ca và ô trống. Chỉ số: 100% khoa có lịch trực tháng được công bố trong
  hệ thống; 100% lịch công bố trước thời điểm trực ít nhất một tuần hoặc có lý do công bố muộn;
  0 vị trí trực bắt buộc bị trống mà không cảnh báo.
- Màn hình ai đang trực cập nhật theo thời gian thực. Chỉ số: trả lời đúng người trực tại thời
  điểm tra cứu trong tối đa 5 giây thao tác; 100% phiên trực có trưởng phiên trực xác định được
  trong hệ thống.
- Đổi trực ngang cấp có phê duyệt, giữ phiên bản. Chỉ số: 100% thay đổi lịch sau công bố có
  người duyệt và lý do; 0 sửa lịch lặng lẽ.

### P1 — quyền theo cửa sổ ca và bàn giao hai phía

- Quyền ghi lâm sàng theo cửa sổ ca với ân hạn 30 phút trước và 60 phút sau, ngoài cửa sổ chỉ
  đọc kèm ghi nhật ký, phá kính là lối thoát. Chỉ số: tối thiểu 95% thao tác ghi lâm sàng nằm
  trong cửa sổ ca của người thao tác sau ba tháng vận hành; 100% truy cập ngoài cửa sổ có nhật
  ký và lý do; 0 trường hợp cấp cứu bị chặn xem thông tin tối thiểu.
- Gói bàn giao xác nhận hai phía, mục chưa xong tự chuyển ca sau. Chỉ số: tối thiểu 90% phiên
  trực có bàn giao xác nhận đủ hai phía trong 60 phút quanh giờ giao ca; 100% mục chưa xong
  xuất hiện ở ca sau; tỷ lệ gói bàn giao hoàn thành đo được như bằng chứng NHS 89,4% để đặt mục
  tiêu cải thiện.
- Kiểm soát phiên máy trạm dùng chung: khóa một chạm, tự khóa sau ân hạn hết ca, cảnh báo phiên
  mở qua giờ bàn giao. Chỉ số: phiên còn mở quá 60 phút sau hết ca dưới 5% tổng phiên; 0 thao
  tác lâm sàng dưới tài khoản máy chung.

### P2 — tối ưu và đồng bộ

- Đồng bộ lịch trực từ hệ thống nhân sự hoặc bảng tính chuẩn của bệnh viện, cảnh báo xung đột
  ca đêm nối ca ngày và quá tải ca trực liên tiếp. Chỉ số: giảm tối thiểu 30% thời gian lập lịch
  tháng so với bảng tính thủ công; 100% xung đột ca được cảnh báo trước khi công bố.
- Báo cáo quản trị ca trực theo khoa: tỷ lệ bàn giao đúng hạn, đổi trực, truy cập ngoài ca, phá
  kính theo ca. Chỉ số: báo cáo tháng tự sinh 100% từ dữ liệu hệ thống, không nhập tay.
- Gợi ý người thay ca khi có ca trống dựa trên năng lực và giấy phép hành nghề vòng 76, chỉ gợi
  ý, lãnh đạo vẫn phê duyệt. Chỉ số: tối thiểu 90% ca trống có ít nhất một gợi ý hợp lệ về giấy
  phép và phạm vi hành nghề.

## 7. Nguồn tham khảo phân hạng

Hạng A:

- Luật Khám bệnh, chữa bệnh số 15/2023/QH15, Điều 70 — nghĩa vụ tổ chức trực.
- Thông tư 32/2023/TT-BYT, Điều 43 và Điều 44 — nguyên tắc trực, công bố lịch trước ít nhất một
  tuần, đổi trực ngang cấp có phê duyệt, nhiệm vụ vị trí trực:
  https://trogiupluat.vn/van-ban/thong-tu-32-2023-tt-byt-quy-dinh-chi-tiet-mot-so-dieu-cua-luat-kham-benh-chua-benh-6593ceb0112c74edf7c47190.html
- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15; Nghị định 13/2023/NĐ-CP; Thông tư 13/2025/TT-BYT;
  Thông tư 54/2017/TT-BYT.
- Imprivata, tài liệu cấu hình Epic trên máy trạm dùng chung và chuyển người dùng nhanh:
  https://docs.imprivata.com/supported/content/topics/locallyhostedepic/configure/lhe_configureit_persistent_citrixwindows.html
  và https://www.imprivata.com/sites/imprivata/files/2026-05/7042-2026_EAM-DS-fast-user-switching.pdf
- VNPT HIS: https://vnpt.vn/tin-tuc/vnpt-his-%E2%80%9Csmart-hospital-4-0%E2%80%9D.html
- FPT.eHospital 2.0+: https://fpt-is.com/en/ehospital-2-0/

Hạng B:

- Quỹ bệnh viện NHS, hồ sơ xếp lịch điện tử HealthRoster và SafeCare:
  https://www.sath.nhs.uk/wp-content/uploads/2016/09/20-Erostering-Business-Case.pdf
- Bệnh viện Trường Đại học Y khoa Thái Nguyên, hướng dẫn bàn giao trực điều dưỡng, có mặt trước
  giờ trực 15 phút, sổ bàn giao thuốc, dụng cụ, trang thiết bị (đường dẫn chứa khoảng trắng,
  ghi nguyên văn): http://benhvien.tump.edu.vn/uploads/media/hd-01 Ban giao truc dieu duong (1).pdf

Hạng C:

- Nghiên cứu bàn giao điện tử tại quỹ bệnh viện cấp tính NHS, 11.071 gói bàn giao, 89,4% hoàn
  thành, khung SBAR: https://pmc.ncbi.nlm.nih.gov/articles/PMC6438229/
- Tổng quan HealthRoster trong NHS: https://en.wikipedia.org/wiki/HealthRoster

Các hãng Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel, FPT không công bố chi tiết nội
bộ nêu ở mục 1; tài liệu này không bịa ngưỡng hay tên màn hình của họ, và mọi ngưỡng số của
OpenHIS đều ghi là quyết định tự chọn.

## 8. Phê duyệt cấu trúc của senior

Cấu trúc nghiên cứu vòng 78 do senior tự phê duyệt như sau: chủ đề kiểm soát truy cập theo ca trực
và bàn giao ca điện tử là khoảng trống thật chưa trùng vòng 54–77, có căn cứ pháp lý trực tiếp
từ Điều 70 Luật Khám bệnh, chữa bệnh số 15/2023/QH15 và Điều 43, Điều 44 Thông tư
32/2023/TT-BYT, có bằng chứng vận hành thật từ NHS và lớp truy cập máy trạm dùng chung quanh
Epic, và không đòi hỏi xây hệ thống nhân sự đầy đủ trước khi kiểm soát được ca. Thứ tự P0 sổ
lịch trực và ai đang trực trước, P1 quyền theo cửa sổ ca và bàn giao hai phía, P2 đồng bộ và
gợi ý thay ca là đúng phụ thuộc dữ liệu: chưa có lịch trực tin cậy thì quyền theo ca chỉ là
khóa nhầm người. Mẫu 3 giữ nguyên, pattern không hợp đã loại bỏ có ghi lý do, chỉ số P0–P2 đo
được bằng dữ liệu hệ thống. Vòng phát triển sau chỉ được triển khai trong phạm vi này; thay đổi
ngưỡng ân hạn, phạm vi vai trò áp quyền theo ca hay cơ chế phê duyệt đổi trực phải ghi quyết
định mới thay thế quyết định tự chọn ở mục 4.
