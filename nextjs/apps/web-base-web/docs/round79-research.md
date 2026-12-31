# Nghiên cứu vòng 79 — web-base-web: quản trị ứng phó sự cố an ninh mạng và khôi phục vận hành HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 79 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không tuyên bố sự cố thật, không gửi thông báo tới cơ quan nhà nước
> và không thay quyết định pháp lý của lãnh đạo bệnh viện trong một sự cố thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền |
| Nền mã nguồn | `c7f544ffd` |
| Nhánh nghiên cứu | `dot-r79-baseweb-research` (worktree `~/workspace/wt-r79-research`) |
| Chủ đề vòng này | Khi HIS bị mã độc, xâm nhập hoặc mất khả dụng nghiêm trọng: tuyên bố sự cố và chỉ huy ứng phó, cô lập mà không phá chứng cứ số, hai đồng hồ pháp lý 24 giờ và 72 giờ, truyền thông trung thực với người bệnh, khôi phục theo thứ tự ưu tiên lâm sàng, đối soát dữ liệu giấy phát sinh trong thời gian ngừng hệ thống và hậu kiểm học bài học không đổ lỗi |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–78. Đã đối chiếu danh sách chủ đề tiền nhiệm: quản trị hệ
thống và phân quyền nói chung, tìm kiếm Ctrl+K, quyền hiệu lực, nhật ký kiểm toán,
nhập và xuất Excel, rà soát và chứng nhận quyền định kỳ kèm tách nhiệm vụ, sao lưu cấu hình,
ánh xạ mã chuẩn, phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn và
tìm không dấu, khóa API, phân cấp danh mục đa cơ sở, mật khẩu và xác thực đa yếu tố,
bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp lý, truy cập khẩn cấp phá kính,
quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực, đào tạo,
năng lực và giấy phép hành nghề, hộp thư công việc quản trị kèm nhắc việc theo SLA và
leo thang quá hạn, kiểm soát truy cập theo ca trực và bàn giao ca điện tử. Các vòng đó trả lời
ai được làm gì, dữ liệu nền đúng ra sao và việc chờ nằm ở đâu. Vòng 79 trả lời câu hỏi còn trống
khi chính hệ thống bị tấn công: ai có quyền tuyên bố sự cố và ra lệnh cô lập, đồng hồ báo cáo
pháp lý bắt đầu chạy từ lúc nào, bằng chứng nào phải giữ nguyên trước khi khôi phục, khôi phục
phân hệ nào trước để cấp cứu không đứt, và dữ liệu ghi giấy trong lúc ngừng hệ thống được đối
soát vào hồ sơ điện tử ra sao để không trùng, không mất, không sai người bệnh.

Cần phân biệt rõ với năm vòng gần nhất. Bàn hỗ trợ vòng 71 tiếp nhận phiếu sự cố và yêu cầu
thường ngày theo cam kết thời gian; vòng này là chế độ chỉ huy khi sự cố vượt ngưỡng an ninh
mạng hoặc an toàn người bệnh, phiếu hỗ trợ chỉ là một đầu vào. Sao lưu và khôi phục cấu hình
vòng 63 lo bản chụp và đường khôi phục kỹ thuật; vòng này lo quyết định quản trị quanh khôi
phục: cô lập hay chạy tiếp, thứ tự ưu tiên lâm sàng, ai phê duyệt mở lại từng phân hệ. Quản lý
thay đổi và bảo trì vòng 74 là ngừng hệ thống có kế hoạch; vòng này là ngừng hệ thống không kế
hoạch do tấn công, nơi nguyên nhân chưa rõ và chứng cứ phải bảo toàn. Hộp thư công việc vòng 77
nhắc việc theo SLA, trong đó có nhắc mốc dữ liệu cá nhân; vòng này là hồ sơ sự cố gốc sinh ra
các việc đó, gồm phân loại, phạm vi ảnh hưởng và quyết định thông báo. Phá kính vòng 73 là truy
cập khẩn cấp hợp lệ; vòng này xử lý truy cập trái phép và phải rà soát cả các lượt phá kính xảy
ra trong cửa sổ sự cố.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật và tài liệu chính thức của cơ quan nhà nước, nhà cung cấp:
  Luật Bảo vệ dữ liệu cá nhân, Luật An ninh mạng, Thông tư của Bộ Y tế, NHS England,
  Oracle Health, MEDITECH, InterSystems, VNPT, FPT. Dùng để khẳng định nghĩa vụ pháp lý và
  phạm vi sản phẩm công bố.
- **Hạng B** — tài liệu vận hành của bệnh viện và quỹ bệnh viện NHS đang chạy hệ thống báo cáo
  sự cố, quy trình ngừng hệ thống và khôi phục. Dùng cho cách vận hành thật: phân mức, gói ứng
  phó, đối soát sau khôi phục.
- **Hạng C** — báo chí và phân tích thứ cấp về sự cố thật tại bệnh viện Việt Nam, phân tích pháp
  lý về mốc báo cáo. Chỉ dùng làm gợi ý kiểm chứng, không thay văn bản gốc.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công
khai sổ tay chỉ huy sự cố nội bộ, ngưỡng tuyên bố sự cố hay mẫu thông báo vi phạm của từng bệnh
viện khách hàng; các chi tiết đó thuộc chính sách của bệnh viện và hợp đồng hỗ trợ. Tài liệu này
không bịa tên màn hình, tên trường hay ngưỡng số của các hãng; ngưỡng nào do senior tự quyết cho
OpenHIS thì ghi rõ là quyết định tự chọn. VNPT, Viettel và FPT cũng không công bố chi tiết quy
trình ứng phó sự cố trong HIS của họ; chỉ khẳng định được những gì trang chính thức nêu về phạm
vi hệ sinh thái, an toàn thông tin và chữ ký số. Các mốc báo cáo theo văn bản hướng dẫn mới phải
được đối chiếu văn bản gốc và phạm vi áp dụng cho từng bệnh viện trước khi đưa vào mã nguồn,
vì hệ thống thông tin quan trọng về an ninh quốc gia có chế độ riêng.

## 2. Hiện trạng thật của cổng web-base-web

Kiểm tra mã nguồn trên nền `c7f544ffd` cho thấy cổng chưa có khái niệm sự cố an ninh mạng:

- Cấu trúc tuyến hiện có gồm dữ liệu cơ bản, từ điển, cơ sở, ứng dụng, cấu hình toàn cục, danh
  mục thuốc, danh mục thu phí và quản trị người dùng; tìm trong toàn bộ `src` không có màn hình
  hay khái niệm tuyên bố sự cố, chỉ huy ứng phó, cô lập hệ thống, sổ chứng cứ số, đồng hồ báo
  cáo pháp lý hay đối soát sau khôi phục.
- Hệ quả thứ nhất là không có điểm bắt đầu chính thức: khi phát hiện mã độc lúc nửa đêm, thời
  điểm phát hiện nằm trong tin nhắn cá nhân hoặc trí nhớ người trực, không ai ghi nhận thống
  nhất mốc bắt đầu đồng hồ 72 giờ, và tranh luận sau này về việc bệnh viện biết từ lúc nào
  không có bằng chứng hệ thống.
- Hệ quả thứ hai là quyết định cô lập không có chủ: tắt máy chủ để chặn mã độc lan truyền cũng
  có thể phá chứng cứ trong bộ nhớ và làm đứt cấp cứu, nhưng cổng không ghi ai ra lệnh, phạm vi
  cô lập nào, phân hệ nào được chạy tiếp ở chế độ chỉ đọc và khi nào được mở lại.
- Hệ quả thứ ba là truyền thông dễ khẳng định quá sớm: thông báo "không rò rỉ dữ liệu" phát đi
  trước khi rà soát nhật ký xong sẽ thành cam kết pháp lý và uy tín, trong khi cổng không có
  trạng thái phân biệt điều đã kiểm chứng, điều đang kiểm tra và điều chưa biết.
- Hệ quả thứ tư là khôi phục không có đối soát: dữ liệu ghi giấy trong thời gian ngừng hệ thống
  nhập lại thủ công không có danh sách đối soát theo khoa, không đánh dấu bản ghi gốc giấy,
  dễ trùng hồ sơ, trùng y lệnh, trùng thu phí và không ai ký xác nhận đã đối soát đủ.

Nói ngắn gọn: cổng có phân quyền và danh mục nền nhưng chưa có hồ sơ sự cố, chưa có đồng hồ
pháp lý, chưa có sổ chứng cứ và cô lập, chưa có kế hoạch khôi phục theo ưu tiên lâm sàng và
chưa có đối soát sau khôi phục. Đây là khoảng trống quản trị mà vòng này thiết kế lấp đầy ở
tầng cấu trúc, trước khi bất kỳ vòng phát triển nào viết mã.

## 3. Đối chiếu sản phẩm tương tự

### 3.1 Epic và chế độ ngừng hệ thống tại bệnh viện khách hàng

Epic không công bố sổ tay ứng phó sự cố của bệnh viện khách hàng, nhưng tài liệu vận hành của
các bệnh viện chạy Epic cho thấy mẫu hình rõ: máy trạm ngừng hệ thống chuyên dụng (Business
Continuity Access) và chế độ chỉ đọc dự phòng (Shadow Read Only) cho xem thông tin đã ghi trước
thời điểm ngừng, biểu mẫu giấy cho chỉ định và xét nghiệm, sổ tay ngừng hệ thống theo khoa ghi
rõ dữ liệu nào phải nhập lại sau khôi phục. Bài học rút ra cho OpenHIS: chế độ chỉ đọc dự phòng
và biểu mẫu giấy không phải tính năng phụ, chúng là một phần của thiết kế ứng phó và phải được
tuyên bố, kích hoạt, tắt đi bằng quyết định có ghi vết, kèm danh sách dữ liệu chờ đối soát sinh
ra ngay từ lúc kích hoạt chứ không gom lại sau khi hệ thống đã mở.

### 3.2 Oracle Health, MEDITECH, TrakCare

Oracle Health công bố giải pháp 724Access: trình xem ngừng hệ thống cho truy cập chỉ đọc một
tập dữ liệu lâm sàng rộng khi mạng nội trú mất, trình xem ngoại trú cho lịch hẹn và tài liệu lâm
sàng, và khôi phục thảm họa nhân bản dữ liệu, mã nguồn cùng cấu hình sang trung tâm dữ liệu thứ
hai để giảm mất dữ liệu. MEDITECH công bố cách tiếp cận an ninh mạng theo mô hình trách nhiệm
chung: phân quyền theo vai trò, nhật ký kiểm toán theo người dùng và người bệnh, theo dõi sửa
danh mục, ứng phó nhanh sự cố mã độc tống tiền với mục tiêu thời gian khôi phục chặt, phối hợp
kiểm tra pháp chứng và cơ quan thực thi pháp luật khi cần, cùng bản tin lỗ hổng cho khách hàng.
InterSystems công bố TrakCare với bảo mật theo vai trò, nhật ký kiểm toán toàn diện và quy trình
chuẩn hóa phục vụ quản trị và trách nhiệm giải trình. Cả ba hãng không công bố ngưỡng tuyên bố
sự cố hay mẫu thông báo vi phạm cho khách hàng; bài học chung là nhật ký kiểm toán và chế độ chỉ
đọc là nền chứng cứ, còn quyết định chỉ huy, thông báo pháp lý và thứ tự khôi phục thuộc bệnh
viện, nên cổng quản trị của OpenHIS phải giữ các quyết định đó thay vì chờ nhà cung cấp.

### 3.3 NHS: khung ứng phó sự cố an toàn người bệnh PSIRF

NHS England ban hành Khung ứng phó sự cố an toàn người bệnh (Patient Safety Incident Response
Framework, PSIRF) thay khung sự cố nghiêm trọng cũ: không phân biệt cứng sự cố thường và sự cố
nghiêm trọng, ứng phó tương xứng với nguy cơ tái diễn và khả năng học bài học, dùng cách tiếp
cận hệ thống thay vì tìm một nguyên nhân duy nhất, gắn kết người bị ảnh hưởng và giám sát hỗ trợ
thay vì đổ lỗi. Các quỹ bệnh viện NHS vận hành báo cáo sự cố trên hệ thống chuyên dụng như Datix
hoặc InPhase, nối với dịch vụ học từ sự kiện an toàn người bệnh cấp quốc gia (LFPSE). Bài học
cho OpenHIS: hồ sơ sự cố an ninh mạng phải tách ba việc thường bị trộn lẫn — khôi phục vận hành,
thông báo pháp lý và học bài học hậu kiểm; hậu kiểm theo hướng hệ thống và không đổ lỗi cá nhân
thì nhân viên mới dám báo sớm, mà báo sớm chính là điều kiện để đồng hồ pháp lý còn kịp.

### 3.4 VNPT, Viettel, FPT và sự cố thật tại bệnh viện Việt Nam

Trang chính thức của VNPT mô tả hạ tầng số bệnh viện gồm HIS, EMR, LIS, RIS/PACS, lớp an toàn
thông tin đa tầng với tường lửa, chống mã độc, kiểm soát truy cập, mã hóa, sao lưu và phương án
khôi phục khi xảy ra sự cố, cùng chữ ký số cho bệnh án điện tử. FPT.eHospital 2.0 công bố quản
trị bệnh viện tích hợp chữ ký số, bệnh án điện tử và bảo hiểm y tế. Viettel HIS được giới thiệu
cho bệnh viện quy mô lớn, đa điểm, liên thông và bảo mật cao qua nguồn thứ cấp. Cả ba không công
bố chi tiết chỉ huy sự cố hay đồng hồ báo cáo trong sản phẩm. Sự cố thật cuối tháng 12 năm 2026
tại Bệnh viện Nguyễn Tri Phương, Thành phố Hồ Chí Minh cho thấy trình tự vận hành đúng phải ghi
lại được: phát hiện dấu hiệu mã độc trên máy chủ HIS, kích hoạt phương án ứng phó, cô lập máy
chủ bị ảnh hưởng, phối hợp đơn vị chuyên môn và nhà cung cấp phần mềm, tạm ngưng tiếp nhận ngoại
trú mới trong thời gian ngắn, thông báo công khai, khẳng định chưa ghi nhận dấu hiệu mất dữ liệu
sau kiểm tra bước đầu, khôi phục và tiếp tục rà soát nhật ký sau sự cố. Bài học: OpenHIS thắng ở
việc biến trình tự đó thành hồ sơ sự cố có mốc thời gian, người quyết định và trạng thái kiểm
chứng rõ ràng, thay vì để nó nằm trong thông báo báo chí và trí nhớ đội ứng phó.

## 4. Pháp lý Việt Nam và quyết định tự chọn

Khung pháp lý đã đủ rõ để thiết kế, với điều kiện đối chiếu văn bản gốc khi triển khai:

- **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15**, khoản 1 Điều 23: bên kiểm soát, bên kiểm soát
  và xử lý, bên thứ ba phát hiện vi phạm có thể ảnh hưởng quốc phòng, an ninh quốc gia, trật tự,
  an toàn xã hội hoặc tính mạng, sức khỏe, danh dự, nhân phẩm, tài sản của chủ thể dữ liệu phải
  thông báo cơ quan chuyên trách chậm nhất 72 giờ kể từ khi phát hiện; bên xử lý phải thông báo
  kịp thời cho bên kiểm soát. Dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm, nên sự cố HIS gần
  như luôn phải qua bước đánh giá nghĩa vụ thông báo này.
- **Luật An ninh mạng số 116/2025/QH15** và văn bản hướng dẫn: chủ quản hệ thống thông tin có
  trách nhiệm xây dựng phương án ứng phó, triển khai khi xảy ra sự cố và báo cáo lực lượng chuyên
  trách; phân tích thứ cấp ghi nhận mốc thông báo ban đầu 24 giờ và báo cáo nguyên nhân, phạm vi,
  biện pháp khắc phục trong 72 giờ đối với sự cố nghiêm trọng thuộc phạm vi điều chỉnh, trường
  hợp dấu hiệu xâm phạm an ninh quốc gia hoặc gián đoạn nghiêm trọng phải báo cáo ngay. Phạm vi
  áp dụng theo loại hệ thống phải được pháp chế bệnh viện xác nhận cho từng cơ sở.
- **Thông tư 13/2025/TT-BYT** về hồ sơ bệnh án điện tử và **Thông tư 54/2017/TT-BYT** về ứng dụng
  công nghệ thông tin tại cơ sở khám bệnh, chữa bệnh: hạ tầng phải đáp ứng yêu cầu bảo mật và
  khả năng phục hồi dữ liệu, ghi chép điện tử gắn đúng người hành nghề và có dấu vết kiểm toán;
  dữ liệu nhập lại sau ngừng hệ thống phải phân biệt được với ghi chép gốc theo thời gian thực.
- **Luật Khám bệnh, chữa bệnh số 15/2023/QH15**: nghĩa vụ tổ chức trực liên tục và bảo đảm cấp
  cứu là căn cứ để thứ tự khôi phục ưu tiên cấp cứu, hồi sức, phẫu thuật và dược trước các phân
  hệ hành chính, viện phí.

Quyết định tự chọn của senior, ghi rõ để vòng phát triển áp dụng thống nhất và người dùng đọc
lại trong tài liệu:

1. **Đồng hồ bắt đầu khi phát hiện, không chờ xác nhận.** Mốc phát hiện là thời điểm đầu tiên
   nhân viên hoặc hệ thống ghi nhận dấu hiệu đáng tin cậy, do người tuyên bố sự cố xác nhận và
   khóa lại; sửa mốc phát hiện phải có phê duyệt hai người vòng 65 và lý do, vì đây là mốc pháp
   lý 72 giờ.
2. **Hai đồng hồ tách bạch.** Đồng hồ an ninh mạng (thông báo ban đầu 24 giờ, báo cáo 72 giờ khi
   thuộc phạm vi) và đồng hồ dữ liệu cá nhân (thông báo chậm nhất 72 giờ) chạy song song trên
   cùng hồ sơ sự cố nhưng có trạng thái, người phụ trách và bằng chứng gửi riêng; hệ thống
   không bao giờ tự gửi thông báo tới cơ quan nhà nước, chỉ soạn gói nội dung để lãnh đạo duyệt
   và gửi ngoài hệ thống rồi ghi lại biên nhận.
3. **Tuyên bố sự cố theo mức tác động lâm sàng.** Bốn mức neo vào tác động: mức một mất HIS toàn
   viện hoặc nghi rò rỉ dữ liệu nhạy cảm diện rộng, mức hai mất phân hệ trọng yếu của nhiều khoa,
   mức ba ảnh hưởng một khoa có cách làm tạm, mức bốn dấu hiệu bất thường chưa ảnh hưởng vận
   hành. Chỉ mức một và mức hai mới kích hoạt chế độ chỉ huy và đồng hồ pháp lý đầy đủ; ngưỡng
   này là quyết định tự chọn, không phải quy định pháp luật.
4. **Cô lập không phá chứng cứ.** Lệnh cô lập ghi rõ phạm vi máy chủ, phân hệ, tài khoản bị khóa,
   người ra lệnh và thời điểm; mặc định cô lập mạng trước, không tắt máy, không xóa nhật ký,
   không cài lại hệ thống trước khi chụp trạng thái và sao lưu nhật ký phục vụ kiểm tra pháp
   chứng, trừ khi lãnh đạo chỉ huy quyết định khác và ghi lý do.
5. **Truyền thông ba trạng thái kiểm chứng.** Mọi thông báo nội bộ và công khai tách rõ điều đã
   kiểm chứng, điều đang kiểm tra và điều chưa biết; cấm khẳng định không rò rỉ dữ liệu khi rà
   soát nhật ký chưa xong, chỉ được nói chưa ghi nhận dấu hiệu kèm thời điểm kiểm tra bước đầu
   như cách bệnh viện trong sự cố thật đã làm.
6. **Khôi phục theo thứ tự lâm sàng, mở lại có phê duyệt.** Thứ tự mặc định: cấp cứu và hồi sức,
   phẫu thuật, dược và vật tư cấp cứu, xét nghiệm và chẩn đoán hình ảnh cấp cứu, điều trị nội
   trú, khám ngoại trú, viện phí và bảo hiểm. Mỗi phân hệ mở lại phải có xác nhận của chỉ huy sự
   cố và trưởng khoa liên quan, kèm trạng thái đối soát dữ liệu giấy của khoa đó.
7. **Đối soát giấy là một phần của khôi phục, không phải việc sau.** Ngay khi kích hoạt chế độ
   ngừng hệ thống, hệ thống sinh danh sách đối soát theo khoa; bản ghi nhập lại gắn cờ nguồn
   giấy, thời gian gốc trên giấy, người nhập và người kiểm tra chéo; sự cố chỉ đóng khi đối soát
   đạt ngưỡng ở mục 6 hoặc có danh sách tồn đọng được lãnh đạo chấp nhận bằng văn bản trong hệ
   thống.
8. **Hậu kiểm không đổ lỗi, hoàn thành trong 14 ngày.** Họp hậu kiểm theo tinh thần PSIRF: dòng
   thời gian, yếu tố hệ thống, hành động cải thiện có chủ sở hữu và hạn; báo cáo hậu kiểm không
   xếp hạng khoa hay cá nhân gây sự cố. Mốc 14 ngày là quyết định tự chọn, cấu hình được.

## 5. Thiết kế đề xuất áp mẫu 3

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, bảng và chữ trước, một màu xanh duy
nhất cho hành động chính, trạng thái không dựa riêng vào màu mà luôn kèm chữ,
tiếng Việt có dấu đầy đủ. Bốn màn hình đề xuất, đều là bảng toàn màn hình có bộ lọc trên một hàng:

- **Bảng chỉ huy sự cố:** một bảng duy nhất cho sự cố đang mở gồm mức sự cố, chỉ huy ứng phó,
  phạm vi ảnh hưởng theo khoa và phân hệ, trạng thái Cô lập, Đang khôi phục, Đã mở lại, quyết
  định mới nhất và thời điểm cập nhật tiếp theo; in được thành bản treo tại phòng trực lãnh đạo.
- **Dòng thời gian và đồng hồ pháp lý:** mốc phát hiện đã khóa, hai đồng hồ 24 giờ và 72 giờ
  hiển thị bằng chữ còn bao nhiêu giờ, người phụ trách từng báo cáo, trạng thái Chưa gửi, Đã
  gửi, Đã có biên nhận; quá mốc hiển thị chữ Quá hạn báo cáo kèm số giờ chậm, không chỉ đổi màu.
- **Sổ chứng cứ và cô lập:** danh sách máy chủ, tài khoản, khóa API và kết nối nhà cung cấp đã
  cô lập hoặc khóa, người ra lệnh, thời điểm, trạng thái chụp trạng thái và sao lưu nhật ký;
  mục chưa chụp chứng cứ mà đã đề nghị cài lại hệ thống bị chặn kèm lý do bằng chữ.
- **Khôi phục và đối soát:** thứ tự mở lại phân hệ theo ưu tiên lâm sàng, xác nhận mở lại hai
  phía chỉ huy và trưởng khoa, danh sách đối soát giấy theo khoa với số bản ghi chờ nhập, chờ
  kiểm tra chéo, đã đối soát và tồn đọng được chấp nhận.

Pattern không hợp bị loại bỏ, ghi rõ để không ai đưa vào sau này: đồng hồ đếm ngược nhấp nháy đỏ
toàn màn hình bị loại bỏ vì gây hoảng loạn và không hợp mẫu 3 nghiêm túc; tự động gửi thông báo
tới cơ quan nhà nước khi quá mốc bị loại bỏ vì quyết định thông báo thuộc lãnh đạo và pháp chế;
tự kết luận không rò rỉ dữ liệu từ việc chưa thấy cảnh báo bị loại bỏ vì khẳng định pháp lý phải
dựa trên rà soát nhật ký; xếp hạng khoa phòng theo số sự cố bị loại bỏ vì phá văn hóa báo sớm
theo PSIRF; xóa hoặc ghi đè nhật ký trong lúc ứng phó bị loại bỏ vì phá chứng cứ; thông báo sự
cố chứa tên người bệnh bị loại bỏ vì lộ dữ liệu nhạy cảm qua kênh thông báo.

## 6. Đề xuất P0–P2 đo được

### P0 — hồ sơ sự cố và đồng hồ pháp lý

- Tuyên bố sự cố bốn mức, mốc phát hiện khóa lại, chỉ huy ứng phó và phạm vi ảnh hưởng. Chỉ số:
  100% sự cố mức một và mức hai có hồ sơ tuyên bố trong 30 phút từ mốc phát hiện trong diễn tập;
  0 sự cố không xác định được mốc phát hiện.
- Hai đồng hồ 24 giờ và 72 giờ hiển thị đúng, nhắc việc tại các mốc trước hạn, ghi biên nhận gửi
  báo cáo. Chỉ số: 100% báo cáo thuộc diện nghĩa vụ được gửi trước hạn trong diễn tập và sự cố
  thật; 0 báo cáo quá hạn mà không có cảnh báo trước ít nhất 12 giờ.
- Sổ cô lập và chứng cứ: máy chủ, tài khoản, kết nối bị cô lập kèm người ra lệnh. Chỉ số: 100%
  lệnh cô lập có người ra lệnh và thời điểm; 0 hệ thống bị cài lại trước khi chụp trạng thái và
  sao lưu nhật ký mà không có quyết định ghi lý do.

### P1 — khôi phục lâm sàng và đối soát giấy

- Khôi phục theo thứ tự ưu tiên lâm sàng, mở lại từng phân hệ có xác nhận hai phía. Chỉ số: phân
  hệ cấp cứu và dược cấp cứu khôi phục trong mục tiêu thời gian khôi phục bệnh viện tự đặt cho
  từng mức sự cố; 100% phân hệ mở lại có xác nhận của chỉ huy và trưởng khoa.
- Danh sách đối soát giấy theo khoa sinh ngay khi kích hoạt ngừng hệ thống, bản ghi nhập lại gắn
  cờ nguồn giấy và kiểm tra chéo. Chỉ số: tối thiểu 98% bản ghi giấy được đối soát trong 72 giờ
  sau khôi phục; 0 bản ghi trùng hồ sơ hoặc trùng thu phí phát hiện sau đối soát mà không có
  xử lý ghi vết; 100% tồn đọng còn lại có chấp nhận của lãnh đạo trong hệ thống.
- Truyền thông ba trạng thái kiểm chứng cho nội bộ và người bệnh. Chỉ số: 100% thông báo sự cố
  mức một và mức hai tách rõ đã kiểm chứng, đang kiểm tra, chưa biết; 0 thông báo khẳng định
  không rò rỉ dữ liệu trước khi rà soát nhật ký hoàn tất.

### P2 — diễn tập, hậu kiểm và cải thiện hệ thống

- Diễn tập ứng phó sự cố ít nhất hai lần mỗi năm, một lần ngoài giờ hành chính, gồm kịch bản mã
  độc tống tiền và mất phân hệ trọng yếu. Chỉ số: 100% vai trò chỉ huy, pháp chế, truyền thông,
  trưởng khoa trọng yếu tham gia ít nhất một diễn tập mỗi năm; thời gian tuyên bố sự cố trong
  diễn tập giảm tối thiểu 30% sau hai chu kỳ.
- Hậu kiểm không đổ lỗi trong 14 ngày, hành động cải thiện có chủ sở hữu và hạn, theo dõi tới
  khi đóng. Chỉ số: tối thiểu 90% hành động cải thiện đóng đúng hạn; 100% sự cố mức một và mức
  hai có báo cáo hậu kiểm.
- Báo cáo quản trị sự cố theo quý tự sinh từ dữ liệu hệ thống: số sự cố theo mức, thời gian phát
  hiện, thời gian cô lập, thời gian khôi phục, tỷ lệ đối soát đúng hạn. Chỉ số: báo cáo quý tự
  sinh 100% từ dữ liệu hệ thống, không nhập tay; xu hướng thời gian khôi phục được trình lãnh
  đạo mỗi quý.

## 7. Nguồn tham khảo phân hạng

Hạng A:

- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, khoản 1 Điều 23 — thông báo vi phạm chậm nhất
  72 giờ kể từ khi phát hiện; Luật An ninh mạng số 116/2025/QH15 — phương án ứng phó và báo cáo
  lực lượng chuyên trách; Thông tư 13/2025/TT-BYT; Thông tư 54/2017/TT-BYT;
  Luật Khám bệnh, chữa bệnh số 15/2023/QH15.
- NHS England, Khung ứng phó sự cố an toàn người bệnh PSIRF:
  https://www.england.nhs.uk/long-read/patient-safety-incident-response-framework/
- Oracle Health, an toàn và chế độ ngừng hệ thống 724Access:
  https://www.oracle.com/health/security/
- MEDITECH, cách tiếp cận an ninh mạng, trách nhiệm chung, kiểm tra pháp chứng:
  https://blog.meditech.com/how-meditechs-approach-to-cybersecurity-ensures-safety-for-patients-providers-and-organizations
- InterSystems TrakCare, bảo mật theo vai trò và nhật ký kiểm toán:
  https://www.intersystems.com/uk/products/trakcare/departments-documentation-extensions/trakcare-icu/
- VNPT, hạ tầng số bệnh viện và lớp an toàn thông tin:
  https://vnpt.vn/doanh-nghiep/tu-van/ha-tang-so-benh-vien.html
- FPT IS, FPT.eHospital 2.0 tích hợp chữ ký số và bệnh án điện tử:
  https://fpt-is.com/goc-nhin-so/phan-mem-quan-ly-benh-nhan/

Hạng B:

- Quỹ bệnh viện NHS, chính sách PSIRF và báo cáo sự cố, chuyển từ Datix sang InPhase, nối LFPSE:
  https://www.elft.nhs.uk/sites/default/files/2026-09/DA6617%20Appendix%201.pdf
- Bệnh viện chạy Epic, thông báo ngừng hệ thống có kế hoạch, máy trạm BCA và chế độ chỉ đọc dự
  phòng SRO, biểu mẫu giấy và nhập lại sau khôi phục:
  https://rsfvitalsigns.com/2026/12/04/it-alert-epic-production-downtime-dec-19/

Hạng C:

- Phân tích mốc thông báo vi phạm dữ liệu cá nhân 72 giờ theo Điều 23 Luật số 91/2025/QH15:
  https://dadilaw.vn/vi/vietnam-personal-data-protection-vi/
- Phân tích mốc báo cáo sự cố an ninh mạng 24 giờ và 72 giờ, cần đối chiếu văn bản gốc:
  https://flaw.vn/en/cybersecurity-incident-reporting-deadlines-vietnam/
- Sự cố mã độc tại Bệnh viện Nguyễn Tri Phương tháng 12 năm 2026, cô lập máy chủ, thông báo công
  khai, khôi phục và rà soát nhật ký sau sự cố:
  https://baocaovien.vn/tin-tuc/su-co-ma-doc-tan-cong-may-chu-o-benh-vien-nguyen-tri-phuong-da-duoc-khac-phuc/438816.html

Các hãng Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel, FPT không công bố chi tiết nội
bộ nêu ở mục 1; tài liệu này không bịa ngưỡng hay tên màn hình của họ, và mọi ngưỡng số của
OpenHIS đều ghi là quyết định tự chọn.

## 8. Phê duyệt cấu trúc của senior

Cấu trúc nghiên cứu vòng 79 do senior tự phê duyệt như sau: chủ đề quản trị ứng phó sự cố an ninh
mạng và khôi phục vận hành HIS là khoảng trống thật chưa trùng vòng 54–78, có căn cứ pháp lý trực
tiếp từ khoản 1 Điều 23 Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 với mốc 72 giờ kể từ khi phát
hiện, nghĩa vụ phương án ứng phó của Luật An ninh mạng số 116/2025/QH15, yêu cầu bảo mật và phục
hồi của Thông tư 13/2025/TT-BYT, có bằng chứng vận hành thật từ PSIRF của NHS, chế độ ngừng hệ
thống quanh Epic và Oracle Health, mô hình trách nhiệm chung của MEDITECH và sự cố thật tại bệnh
viện Việt Nam cuối tháng 12 năm 2026. Thứ tự P0 hồ sơ sự cố và đồng hồ pháp lý trước, P1 khôi
phục lâm sàng và đối soát giấy, P2 diễn tập và hậu kiểm là đúng phụ thuộc quản trị: chưa khóa
được mốc phát hiện và chủ quyết định thì mọi báo cáo sau đó đều tranh cãi được. Mẫu 3 giữ nguyên,
pattern không hợp đã loại bỏ có ghi lý do, chỉ số P0–P2 đo được bằng dữ liệu hệ thống và diễn
tập. Vòng phát triển sau chỉ được triển khai trong phạm vi này; thay đổi ngưỡng mức sự cố, mốc
hậu kiểm 14 ngày hay thứ tự khôi phục phải ghi quyết định mới thay thế quyết định tự chọn ở mục
4, và mốc báo cáo theo văn bản hướng dẫn phải được pháp chế đối chiếu văn bản gốc trước khi mã
hóa thành đồng hồ cứng.
