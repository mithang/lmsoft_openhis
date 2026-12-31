# Nghiên cứu vòng 77 — web-base-web: hộp thư công việc quản trị, nhắc việc theo SLA và leo thang quá hạn trong HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 77 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không gửi nhắc việc thật, không tự phê duyệt bất kỳ việc quản trị nào
> và không thay đổi người chịu trách nhiệm của bất kỳ hồ sơ thật nào.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền |
| Nền mã nguồn | `30a2c33b1` |
| Nhánh nghiên cứu | `dot-r77-baseweb-research` (worktree `~/workspace/wt-r77-research`) |
| Chủ đề vòng này | Hộp thư công việc quản trị tập trung: gom việc cần xử lý từ phê duyệt, rà soát quyền, hết hạn giấy phép và đào tạo, lỗi nhập dữ liệu, rà soát phá kính, thay đổi và bảo trì thành một hàng đợi có người nhận, đồng hồ SLA, nhắc việc theo tầng và leo thang quá hạn có kiểm soát |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–76. Đã đối chiếu danh sách chủ đề tiền nhiệm: quản trị hệ
thống và phân quyền nói chung, tìm kiếm Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, nhập và xuất Excel, rà soát và chứng nhận quyền định kỳ kèm tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn,
phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn và tìm không dấu,
khóa API, phân cấp danh mục đa cơ sở, mật khẩu và xác thực đa yếu tố, hỗ trợ người dùng và bàn
hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp lý, truy cập khẩn cấp phá kính, quản lý thay
đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực, đào tạo, năng lực và giấy phép hành nghề. Các vòng đó tạo ra từng loại việc riêng lẻ và quy định ai được làm gì. Vòng 77
trả lời câu hỏi còn trống ở tầng vận hành hằng ngày: mọi việc quản trị đang chờ nằm ở đâu, ai
đang giữ việc, còn bao lâu tới hạn, ai được nhắc khi sắp quá hạn, quá hạn rồi thì leo thang cho
ai, và làm sao chứng minh không việc nào bị rơi mất giữa các màn hình, hộp thư điện tử và bảng
tính ngoài hệ thống.

Cần phân biệt rõ với bàn hỗ trợ nội bộ HIS vòng 71: bàn hỗ trợ tiếp nhận sự cố và yêu cầu do
người dùng chủ động gửi; hộp thư công việc quản trị vòng này tiếp nhận việc do chính hệ thống và
quy trình quản trị sinh ra — phê duyệt đang chờ, rà soát đến hạn, giấy phép sắp hết hạn, lỗi dữ
liệu cần sửa — kể cả khi không ai gửi yêu cầu. Hai hàng đợi có thể dùng chung cơ chế SLA nhưng
không được trộn lẫn thành một danh sách, vì nguồn việc, người chịu trách nhiệm và tiêu chí đóng
việc khác nhau.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật và tài liệu chính thức của cơ quan nhà nước, nhà cung cấp:
  Luật Bảo vệ dữ liệu cá nhân, Thông tư của Bộ Y tế, Oracle Health, MEDITECH, InterSystems,
  NHS, VNPT, Viettel, FPT. Dùng để khẳng định thời hạn pháp lý và phạm vi sản phẩm công bố.
- **Hạng B** — tài liệu vận hành của bệnh viện đang chạy Epic, Oracle Health PowerChart,
  MEDITECH Expanse và quỹ bệnh viện NHS. Dùng cho cách vận hành thật: hàng đợi dùng chung theo
  nhóm, thời gian phản hồi kỳ vọng, danh sách việc theo người bệnh và theo nhóm.
- **Hạng C** — nghiên cứu và phân tích thứ cấp về hộp thư lâm sàng, quá tải thông điệp và
  thang leo thang theo dõi. Chỉ dùng làm gợi ý kiểm chứng, không thay tài liệu gốc.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công
khai mô hình dữ liệu nội bộ của hộp thư, thuật toán tính đồng hồ SLA, ngưỡng nhắc việc mặc định
cho mọi bệnh viện hay thang leo thang chuẩn áp cho việc quản trị dữ liệu nền; các chi tiết đó
nằm trong cấu hình và chính sách của từng bệnh viện triển khai. Tài liệu này không bịa tên màn
hình, tên trường hay ngưỡng số của các hãng; ngưỡng nào lấy từ một bệnh viện cụ thể thì ghi rõ
là của bệnh viện đó, ngưỡng nào do senior tự quyết cho OpenHIS thì ghi rõ là quyết định tự
chọn. VNPT, Viettel và FPT cũng không công bố chi tiết hộp thư công việc quản trị, đồng hồ SLA
hay leo thang quá hạn trong HIS của họ; chỉ khẳng định được những gì trang chính thức nêu về
phạm vi hệ sinh thái và nhóm quản lý điều hành, văn phòng điện tử.

## 2. Hiện trạng thật của cổng web-base-web

Kiểm tra mã nguồn trên nền `30a2c33b1` cho thấy cổng chưa có hàng đợi công việc tập trung:

- Cấu trúc tuyến hiện có gồm dữ liệu cơ bản, từ điển, cơ sở, ứng dụng, cấu hình toàn cục và
  quản trị người dùng; tìm trong toàn bộ `src` không có màn hình hay khái niệm hộp thư công
  việc, nhắc việc, leo thang quá hạn hay cam kết mức dịch vụ xử lý (SLA) cho việc quản trị.
- Việc đang chờ vì vậy bị phân tán theo từng màn hình: người phê duyệt phải tự mở từng danh
  mục để biết có gì chờ mình, trưởng khoa không có một nơi xem việc của khoa sắp quá hạn, và
  quản trị hệ thống không trả lời được câu hỏi đơn giản nhất của vận hành: hôm nay có bao nhiêu
  việc quản trị quá hạn, quá hạn lâu nhất là việc gì, ai đang giữ.
- Không có đồng hồ hạn xử lý gắn với từng việc, nên không phân biệt được việc mới tạo một giờ
  với việc đã chờ ba tuần; mọi việc trông giống nhau trên danh sách và việc quan trọng bị chôn
  dưới việc thường.
- Hiện không có cơ chế nhận việc từ hàng đợi nhóm, nên khi người phụ trách nghỉ phép, việc chờ phê
  duyệt của họ đứng yên mà không ai biết; không có ủy quyền vắng mặt và không có cảnh báo việc
  không người nhận.
- Cũng không có báo cáo tuổi việc (aging) theo khoa, loại việc và mức ưu tiên để lãnh đạo thấy
  nút thắt nằm ở khâu nào; việc quá hạn chỉ được phát hiện khi có người phàn nàn hoặc khi kiểm
  tra, thanh tra hỏi tới.

Nói ngắn gọn: cổng có các màn hình quản trị riêng lẻ nhưng chưa có hộp thư công việc quản trị,
chưa có đồng hồ SLA, chưa có nhắc việc theo tầng và chưa có leo thang quá hạn. Đây là khoảng
trống vận hành thật, không phải thiếu sót trình bày.

## 3. Đối chiếu quốc tế

### 3.1. Epic In Basket — hàng đợi nhóm, kỳ vọng thời gian phản hồi công khai

Kinh nghiệm vận hành In Basket tại các bệnh viện dùng Epic cho thấy ba nguyên tắc lặp lại. Thứ
nhất, việc không đổ thẳng vào hộp thư cá nhân của một người: UNC Health dùng các nhóm (pool)
điều dưỡng và trợ lý y tế xử lý thông điệp trong phạm vi trách nhiệm theo quy trình chuẩn, chỉ
leo thang lên bác sĩ khi cần; cách tổ chức theo nhóm này giảm 25% thông điệp tới bác sĩ và giảm
khoảng 60% thời gian xử lý thông điệp người bệnh. Thứ hai, kỳ vọng thời gian phản hồi được công
bố rõ thay vì để mặc định phải trả lời ngay: UNC Health đặt kỳ vọng ba ngày làm việc cho thông
điệp không khẩn, để nhân viên không phải xử lý hộp thư ngoài giờ. Thứ ba, nghiên cứu quản lý
hộp thư theo nhóm cho thấy phân loại và chuẩn hóa quy trình trước khi chuyển việc cho người có
thẩm quyền cao hơn giúp giảm số thông điệp và thời gian xử lý ngoài giờ của bác sĩ, với nguyên
tắc làm chín thông điệp trước khi gửi lên và chỉ xử lý một lần.

Bài học rút ra: hộp thư quản trị phải có hàng đợi nhóm theo vai trò để việc không chết theo một
cá nhân vắng mặt, mỗi loại việc phải có thời gian phản hồi kỳ vọng công khai theo mức ưu tiên,
và leo thang là chuyển việc kèm đầy đủ ngữ cảnh đã chuẩn hóa, không phải đẩy việc thô lên cấp
trên.

### 3.2. Oracle Health — trung tâm thông điệp và danh sách việc theo nhóm người bệnh

Tài liệu vận hành Oracle Health PowerChart tại bệnh viện triển khai cho thấy Message Center là
nơi tập trung thông điệp chờ xử lý, còn Multi Patient Task List là danh sách việc theo nhóm
người bệnh với khung thời gian, bộ lọc địa điểm và trạng thái được giao; danh sách việc giới
thiệu chuyển tuyến (referral worklist) được tạo theo trạng thái và dùng chung giữa các phân hệ.
Trang sản phẩm chính thức của Oracle Health đặt quản lý khối lượng công việc (workload
management) trong nhóm vận hành lâm sàng cùng điều phối năng lực và bảng điều hành trung tâm
chỉ huy.

Bài học rút ra: việc chờ xử lý cần xem được theo nhiều lát cắt — của tôi, của nhóm tôi, theo
trạng thái, theo khung thời gian tới hạn — từ cùng một nguồn dữ liệu việc, thay vì mỗi phân hệ
giữ một danh sách riêng không đối chiếu được. Oracle không công bố ngưỡng SLA hay thang leo
thang mặc định cho việc quản trị; không suy diễn thêm.

### 3.3. MEDITECH Expanse — danh sách việc tương tác và việc tự xuất hiện trên bàn làm việc

Tài liệu vận hành MEDITECH Expanse mô tả danh sách việc tương tác (interactive worklists) cho
phép nhân viên cấu hình danh sách theo nhu cầu, đi từ việc này sang việc khác ngay trên bàn làm
việc và nhận cảnh báo khi có việc ưu tiên cao hơn xuất hiện; tính năng thông điệp và việc
(Message and Task) nằm trong phân hệ khối lượng công việc (Workload) cho cả nội trú và ngoại
trú. Ở khối tài chính người bệnh, bàn làm việc Expanse có lịch việc cần làm (To Do Schedule)
gồm các danh sách việc định sẵn hoặc do cơ sở tự tạo, và danh sách việc tự động xuất hiện mỗi
ngày thay cho sổ nhắc việc, giấy nhớ và lịch nhắc ngoài hệ thống.

Bài học rút ra: việc đến hạn phải tự xuất hiện trước mặt người phụ trách theo lịch, không chờ
người dùng nhớ đi tìm; danh sách việc phải lọc và sắp xếp được theo hạn, mức ưu tiên và trạng
thái ngay trong màn hình làm việc chính.

### 3.4. TrakCare và NHS — bàn làm việc ưu tiên, bảo đảm mức dịch vụ và thang leo thang

InterSystems công bố bàn làm việc ưu tiên của bác sĩ (Clinician Priority Workbench) trong
TrakCare cho phép đánh giá, xếp ưu tiên và xử lý khối lượng công việc của mọi người bệnh từ một
màn hình, gồm việc cần hoàn thành, kết quả chưa đọc, chỉ định đang chờ và ra viện đang chờ; đồng
thời có chức năng bảo đảm mức dịch vụ (Service Guarantee) giúp đo mức tuân thủ các mục tiêu
dịch vụ bắt buộc hoặc tự nguyện như kiểm soát danh sách chờ và thời gian từ giới thiệu tới điều
trị. Ở tầng hệ thống, NHS vận hành các chuẩn thời gian công khai có đồng hồ rõ ràng: quyền bắt
đầu điều trị không khẩn trong 18 tuần từ khi giới thiệu, chuẩn chẩn đoán nhanh 28 ngày cho giới
thiệu nghi ngờ ung thư khẩn, kèm danh sách theo dõi người bệnh và thang leo thang có chủ sở hữu
rõ ràng; kinh nghiệm NHS Lanarkshire cho thấy thang leo thang được sửa lại cùng nhóm giám sát
danh sách theo dõi hằng tuần và đầu mối chịu trách nhiệm duy nhất cho từng leo thang giúp chuyển
từ phản ứng bị động sang chủ động.

Bài học rút ra: SLA chỉ có ý nghĩa khi đồng hồ bắt đầu, dừng và kết thúc được định nghĩa rõ,
đo được theo từng việc và tổng hợp được thành tỷ lệ tuân thủ; leo thang phải có thang bậc, chủ
sở hữu từng bậc và nhịp rà soát định kỳ của cấp quản lý, không chỉ là gửi thêm một thông báo.

## 4. Đối chiếu Việt Nam: VNPT, Viettel, FPT

Trang chính thức của VNPT giới thiệu VNPT HIS bao phủ tiếp đón, khám chữa bệnh, cận lâm sàng,
dược, viện phí và báo cáo, tuân thủ Thông tư 54/2017/TT-BYT, kiến trúc hướng ERP tùy biến theo
loại bệnh viện. Viettel công bố hệ sinh thái bệnh viện thông minh gồm HIS, LIS, PACS, EMR, trục
tích hợp HL7/FHIR và các hệ thống quản lý khác trong đó có quản lý đào tạo, chỉ đạo tuyến và văn
phòng điện tử. FPT công bố hệ sinh thái FPT.eHospital gồm HIS, LIS, RIS, PACS, EMR, nhóm kiểm
soát tài chính và điều hành, nhóm quản trị và nhóm ứng dụng thông minh, hướng tới bệnh viện
không giấy tờ.

Cả ba nhà cung cấp đều có nhóm quản lý điều hành hoặc văn phòng điện tử trong hệ sinh thái,
nhưng không hãng nào công bố chi tiết hộp thư công việc quản trị trong HIS với đồng hồ SLA,
nhắc việc theo tầng và leo thang quá hạn cho việc phê duyệt, rà soát quyền hay hết hạn giấy phép.
Vì vậy không khẳng định họ đã có hay chưa có tính năng này; điều khẳng định được là nghĩa vụ về
thời hạn xử lý tại Việt Nam là chung cho mọi bệnh viện — đặc biệt các thời hạn pháp lý cứng nêu
ở mục 5 — và cổng quản trị là nơi tự nhiên để đồng hồ hóa các thời hạn đó thay vì để trong trí
nhớ và bảng tính.

## 5. Pháp lý Việt Nam và quyết định tự chọn

- **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, Điều 23**: khi phát hiện vi phạm quy định bảo
  vệ dữ liệu cá nhân có thể gây tổn hại, phải thông báo cho cơ quan chuyên trách chậm nhất 72 giờ kể từ khi phát hiện, đồng thời lập biên bản xác nhận và phối hợp xử lý. Đây là thời hạn
  pháp lý cứng tính theo giờ liên tục, không theo ngày làm việc; hệ thống phải có đồng hồ đếm
  ngược và leo thang trước khi hết 72 giờ, không đợi quá hạn mới báo.
- **Thông tư 13/2025/TT-BYT** về hồ sơ bệnh án điện tử: bệnh viện phải triển khai hồ sơ bệnh án
  điện tử chậm nhất ngày 30 tháng 9 năm 2025, cơ sở khám chữa bệnh khác có nội trú, điều trị
  ban ngày và ngoại trú hoàn thành chậm nhất ngày 31 tháng 12 năm 2026; cơ sở phải ban hành quy
  chế lập, cập nhật, quản lý, lưu trữ, sử dụng và an toàn thông tin hồ sơ bệnh án điện tử, và
  việc ký, xác nhận điện tử thực hiện bằng chữ ký điện tử hợp pháp, kỹ thuật sinh trắc học hoặc
  hình thức xác nhận điện tử khác theo Luật Giao dịch điện tử. Hệ quả cho hộp thư: việc ký còn
  thiếu và hồ sơ chưa hoàn thành phải thành việc có hạn, có người chịu trách nhiệm, không nằm
  im trong phân hệ bệnh án.
- **Thông tư 54/2017/TT-BYT** ban hành bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám
  bệnh, chữa bệnh; nhóm phần mềm quản lý điều hành trong phụ lục gồm quản lý văn bản, thư điện
  tử nội bộ, quản lý nhân lực, quản lý đào tạo và quản lý chất lượng bệnh viện. Hộp thư công
  việc quản trị thuộc đúng nhóm điều hành này: nó là hạ tầng điều phối việc của các phân hệ
  quản lý, không phải tiện ích phụ của một màn hình.
- **Luật Khám bệnh, chữa bệnh số 15/2023/QH15** và các thời hạn đã nghiên cứu ở vòng 76 — giấy
  phép hành nghề thời hạn 05 năm, thủ tục gia hạn ít nhất 60 ngày trước ngày hết hạn, cập nhật
  kiến thức y khoa liên tục tối thiểu 120 giờ tín chỉ trong 05 năm theo Thông tư 32/2023/TT-BYT — là nguồn sinh việc có hạn cứng cho hộp thư: mỗi mốc hết hạn phải sinh việc
  trước hạn đủ sớm để xử lý, đúng tầng người chịu trách nhiệm.

Quyết định tự chọn của senior, ghi tại đây để người dùng đọc trong tài liệu thay vì hỏi lại.
Thứ nhất, tách ba loại đồng hồ không trộn lẫn: thời hạn pháp lý cứng tính theo giờ hoặc ngày
liên tục và không được tạm dừng; SLA nội bộ của bệnh viện tính theo giờ làm việc của cơ sở; mốc
cảnh báo sớm tính ngược từ hạn cứng. Thứ hai, quá hạn không bao giờ tự phê duyệt, tự đóng việc
hay tự chuyển trách nhiệm pháp lý: leo thang chỉ thêm người giám sát và quyền điều phối, người
đang giữ việc vẫn chịu trách nhiệm cho tới khi có người nhận việc thay thế được ghi nhận. Thứ
ba, nhắc việc ngoài hệ thống qua thư điện tử hoặc tin nhắn chỉ chứa mã việc, loại việc, hạn xử
lý và liên kết đăng nhập, tuyệt đối không chứa tên người bệnh, chẩn đoán hay nội dung hồ sơ.
Thứ tư, tạm dừng đồng hồ SLA nội bộ chỉ khi chờ bên ngoài bệnh viện và phải ghi lý do, người
duyệt tạm dừng và ngày hẹn tiếp tục; đồng hồ pháp lý cứng không có trạng thái tạm dừng. Thứ năm,
việc không người nhận quá một ngày làm việc tự leo thang lên trưởng nhóm phụ trách loại việc đó,
vì việc không chủ là dạng quá hạn nguy hiểm nhất.

## 6. Thiết kế đề xuất cho web-base-web

### 6.1. Mô hình dữ liệu việc

Mỗi việc quản trị là một bản ghi có vòng đời, không phải một thông báo đọc rồi mất. Trường tối
thiểu: mã việc, loại việc (phê duyệt đang chờ, rà soát quyền đến hạn, giấy phép sắp hết hạn, đào
tạo sắp hết hạn, lỗi nhập dữ liệu, rà soát phá kính, thay đổi và bảo trì, sự cố dữ liệu cá nhân,
ký hồ sơ còn thiếu), nguồn sinh việc và liên kết tới bản ghi gốc, cơ sở và khoa liên quan, mức
ưu tiên, hàng đợi nhóm phụ trách, người đang giữ việc, người ủy quyền vắng mặt nếu có, thời
điểm tạo, hạn phản hồi đầu tiên, hạn hoàn thành, loại đồng hồ (pháp lý cứng hay SLA nội bộ),
trạng thái (Mới, Đang xử lý, Chờ bên ngoài, Sắp quá hạn, Quá hạn, Đã leo thang, Hoàn thành, Hủy
có lý do), lịch sử nhắc việc và leo thang. Mọi chuyển trạng thái lưu vết người thực hiện, thời
điểm và lý do, nối với nhật ký kiểm toán vòng 60; việc sinh từ phê duyệt hai người vòng 65 giữ
nguyên nguyên tắc người tạo không tự phê duyệt việc của mình, kể cả khi việc đã leo thang.

### 6.2. Luồng nghiệp vụ

1. **Sinh việc tự động từ sự kiện quản trị:** phê duyệt mới, rà soát quyền tới kỳ, giấy phép và
   đào tạo sắp hết hạn, dòng nhập Excel lỗi, phiên phá kính cần rà soát, cửa sổ bảo trì sắp tới,
   phát hiện vi phạm dữ liệu cá nhân — mỗi sự kiện sinh đúng một việc, chống trùng bằng khóa
   nguồn, đóng việc khi sự kiện gốc được xử lý xong ở màn hình gốc.
2. **Nhận việc từ hàng đợi nhóm:** việc vào hàng đợi theo vai trò trước, thành viên nhóm nhận
   việc để giữ quyền xử lý; nhận việc là thao tác nguyên tử để hai người không cùng xử lý một
   việc, trưởng nhóm điều phối lại được khi có người vắng mặt.
3. **Đồng hồ SLA theo mức ưu tiên:** mức khẩn pháp lý và an toàn phản hồi đầu tiên trong 4 giờ
   liên tục; mức cao trong một ngày làm việc; mức thường trong ba ngày làm việc theo tiền lệ
   kỳ vọng công khai đã nêu; hạn hoàn thành đặt riêng theo loại việc. Đây là ngưỡng quyết định
   tự chọn của senior cho OpenHIS, bệnh viện cấu hình lại được nhưng không tắt được đồng hồ
   pháp lý cứng.
4. **Nhắc việc theo tầng:** nhắc người giữ việc khi còn 50% và 20% thời gian SLA, nhắc trưởng
   nhóm khi chạm hạn, nhắc cấp quản lý cao hơn khi quá hạn một chu kỳ SLA nữa; việc pháp lý 72
   giờ nhắc tại 24, 48 và 60 giờ kể từ khi phát hiện. Nhắc việc gộp theo đợt trong ngày cho mức
   thường để không gây quá tải thông điệp, mức khẩn nhắc ngay.
5. **Leo thang quá hạn có kiểm soát:** quá hạn thì thêm trưởng nhóm làm người giám sát và mở
   quyền điều phối lại; quá hạn hai chu kỳ SLA thì leo thang lên lãnh đạo phụ trách lĩnh vực kèm
   báo cáo tuổi việc; leo thang không tự phê duyệt, không tự đóng, không xóa dấu quá hạn khỏi
   báo cáo tuân thủ.
6. **Ủy quyền vắng mặt:** người dùng đặt người ủy quyền theo khoảng ngày và loại việc; việc mới
   tới trong thời gian vắng mặt vào hàng đợi nhóm kèm ghi chú ủy quyền, việc đang giữ được bàn
   giao có xác nhận của người nhận, không bàn giao âm thầm.
7. **Báo cáo tuổi việc và tuân thủ SLA:** số việc đang mở theo loại, khoa, mức ưu tiên và nhóm
   tuổi; tỷ lệ hoàn thành đúng hạn theo tháng; danh sách quá hạn lâu nhất; báo cáo chỉ hiện dữ
   liệu quản trị, không hiện nội dung hồ sơ người bệnh.

### 6.3. Giao diện mẫu 3 và pattern bị loại bỏ

Giữ nguyên mẫu 3: thanh trên xanh `#003087`, menu ngang, không thanh bên, nội dung toàn màn
hình, nền trắng trong, một xanh duy nhất cho tiêu đề, liên kết và nút chính, bảng và chữ trước
mọi trang trí. Hộp thư là bảng dày toàn chiều rộng với cột mã việc, loại việc, nội dung tóm tắt,
khoa, người giữ việc, hạn xử lý, thời gian còn lại ghi bằng chữ (Còn 2 ngày làm việc, Quá hạn 3
giờ), trạng thái ghi bằng chữ đầy đủ (Mới, Đang xử lý, Chờ bên ngoài, Sắp quá hạn, Quá hạn, Đã
leo thang, Hoàn thành), không dựa riêng vào màu để phân biệt trạng thái và mức ưu tiên. Bộ lọc
theo lát cắt Việc của tôi, Việc của nhóm, Quá hạn, Sắp tới hạn nằm trên cùng một bảng, không mở
nhiều trang rời. Mọi nhãn, nhắc việc và báo cáo dùng tiếng Việt có dấu đầy đủ. Trên màn hình
hẹp, bảng cuộn ngang trong khung của nó, trang không tràn ngang.

Pattern nghiên cứu được nhưng bị loại bỏ vì không hợp HIS Việt Nam hoặc không hợp mẫu 3: huy
hiệu số đếm đỏ nhấp nháy và thẻ việc nhiều màu theo mức ưu tiên, vì phá tính trắng trong nghiêm
túc và gây mệt cảnh báo; bảng Kanban kéo thả làm giao diện chính, vì việc quản trị cần lọc, sắp
xếp theo hạn và kiểm toán trên bảng dày chứ không cần kéo thả; tự động phê duyệt khi quá hạn để
làm đẹp chỉ số SLA, vì sai bản chất trách nhiệm pháp lý; gửi nội dung hồ sơ người bệnh trong thư
nhắc việc, vì rò rỉ dữ liệu cá nhân qua kênh không kiểm soát; chấm điểm và xếp hạng cá nhân theo
tốc độ đóng việc, vì khuyến khích đóng việc hình thức thay vì xử lý đúng; hộp thư trò chuyện tự
do thay cho việc có trạng thái, vì không đo được SLA và không kiểm toán được.

## 7. Đề xuất ưu tiên đo được

### P0 — không việc quản trị nào bị rơi mất và không quá hạn pháp lý

- Hộp thư công việc tập trung với sinh việc tự động chống trùng cho phê duyệt đang chờ, rà soát
  quyền, hết hạn giấy phép và đào tạo, lỗi nhập dữ liệu, rà soát phá kính. Đo bằng: 100% sự kiện
  thuộc các loại trên sinh đúng một việc trong 5 phút; 0 việc không người nhận quá một ngày làm
  việc; kiểm chứng bằng kiểm thử tự động trên mọi nguồn sinh việc.
- Đồng hồ pháp lý cứng cho sự cố dữ liệu cá nhân với nhắc việc tại 24, 48 và 60 giờ và leo thang
  trước mốc 72 giờ. Đo bằng: 100% sự cố được ghi nhận có đồng hồ đếm ngược hiển thị đúng; 0 sự
  cố vượt mốc thông báo 72 giờ mà không có leo thang và biên bản xác nhận.
- Quá hạn không tự phê duyệt và không tự đóng việc. Đo bằng: 0 việc chuyển sang Hoàn thành mà
  không có thao tác xử lý ở màn hình gốc hoặc xác nhận đóng có lý do của người có thẩm quyền,
  kiểm chứng trên nhật ký kiểm toán.

### P1 — SLA nội bộ, nhắc việc theo tầng và báo cáo tuổi việc

- SLA phản hồi đầu tiên theo mức ưu tiên: khẩn 4 giờ liên tục, cao một ngày làm việc, thường ba
  ngày làm việc. Đo bằng: tối thiểu 95% việc mức khẩn và cao phản hồi đúng hạn, tối thiểu 90%
  việc mức thường phản hồi đúng hạn, tính theo tháng và theo khoa, không tính trung bình toàn
  viện che khoa yếu.
- Nhắc việc theo tầng tại 50% và 20% thời gian SLA còn lại, leo thang khi chạm hạn và khi quá hạn
  hai chu kỳ SLA. Đo bằng: 100% việc quá hạn có ít nhất một nhắc việc trước hạn và một leo thang
  đúng thang; tỷ lệ việc quá hạn trên tổng việc đang mở dưới 5% sau ba tháng vận hành.
- Báo cáo tuổi việc theo loại, khoa, mức ưu tiên và nhóm tuổi cập nhật hằng ngày. Đo bằng: lãnh
  đạo khoa xem được việc quá hạn của khoa mình trong một lần mở trang; chênh lệch giữa báo cáo
  và dữ liệu việc gốc bằng 0 khi kiểm tra mẫu.

### P2 — mở rộng và tối ưu

- Ủy quyền vắng mặt theo khoảng ngày và loại việc, bàn giao việc đang giữ có xác nhận. Đo bằng:
  0 việc đứng yên vì người giữ việc nghỉ phép quá một ngày làm việc trong các đợt nghỉ đã đăng
  ký ủy quyền.
- Gộp nhắc việc mức thường theo đợt và giới hạn số nhắc mỗi ngày cho mỗi người để chống quá tải
  thông điệp. Đo bằng: số nhắc việc trung bình mỗi người mỗi ngày giảm tối thiểu 30% so với nhắc
  từng việc, trong khi tỷ lệ quá hạn không tăng.
- Dự báo tải việc theo lịch hết hạn và kỳ rà soát 90 ngày tới để trưởng khoa bố trí nhân lực, chỉ
  đọc, không chứa nội dung hồ sơ người bệnh.

## 8. Nguồn trích dẫn

Hạng A:

- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, Điều 23 về thông báo vi phạm chậm nhất 72 giờ kể
  từ khi phát hiện và lập biên bản xác nhận:
  https://thuvienphapluat.vn/van-ban/Bo-may-hanh-chinh/Luat-Bao-ve-du-lieu-ca-nhan-2025-so-91-2025-QH15-625628.aspx
- Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử, lộ trình bệnh viện chậm nhất 30 tháng 9 năm
  2025 và cơ sở khác chậm nhất 31 tháng 12 năm 2026, ký và xác nhận điện tử:
  https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf
- Thông tư 54/2017/TT-BYT, bộ tiêu chí ứng dụng công nghệ thông tin, nhóm phần mềm quản lý điều
  hành gồm quản lý văn bản, thư điện tử nội bộ và quản lý chất lượng bệnh viện:
  https://vnras.com/thong-tu-54-2017-tt-byt-ban-hanh-bo-tieu-chi-ung-dung-cong-nghe-thong-tin/
- Oracle Health, nhóm vận hành lâm sàng gồm quản lý khối lượng công việc và bảng điều hành trung
  tâm chỉ huy: https://www.oracle.com/health/products/
- InterSystems, TrakCare mở rộng tại North Tees and Hartlepool NHS Foundation Trust với danh
  sách việc điều dưỡng thời gian thực:
  https://www.intersystems.com/uk/news/north-tees-nhs-streamlines-icu-admissions-with-intersystems-trakcare/
- VNPT, VNPT HIS tuân thủ Thông tư 54/2017/TT-BYT và bao phủ các phân hệ quản lý bệnh viện:
  https://vnptit.vn/en/products/health
- Viettel, hệ sinh thái bệnh viện thông minh gồm HIS, LIS, PACS, EMR, quản lý đào tạo, chỉ đạo
  tuyến và văn phòng điện tử:
  https://solutions.viettel.vn/en/thong-nhat-hospital-cooperates-with-viettel-group-to-deploy-the-smart-hospital-solution-ecosystem
- FPT, hệ sinh thái FPT.eHospital gồm HIS, LIS, RIS, PACS, EMR, kiểm soát tài chính và điều
  hành, quản trị: https://fpt-is.com/en/ehospital-2-0/

Hạng B:

- EpicShare, UNC Health dùng nhóm điều dưỡng và trợ lý y tế xử lý In Basket, kỳ vọng phản hồi ba
  ngày làm việc, giảm 25% thông điệp tới bác sĩ:
  https://www.epicshare.org/share-and-learn/unc-health-patient-messages
- Tài liệu vận hành Oracle Health PowerChart, Message Center, Multi Patient Task List và danh
  sách việc giới thiệu chuyển tuyến theo trạng thái:
  https://www.munsonhealthcare.org/sites/default/files/2026-07/Clerical%20Staff%20Personalization%2007.17.2026.pdf
- CereCore, MEDITECH Expanse danh sách việc tương tác, thông điệp và việc trong phân hệ khối
  lượng công việc: https://cerecore.net/resources/meditech-expanse-why-clinicians-will-love-it?hs_amp=true
- CereCore, bàn làm việc tài chính Expanse với lịch việc cần làm và danh sách việc tự động mỗi
  ngày:
  https://cerecore.net/resources/automated-tools-save-staff-time-in-meditech-expanse-patient-accounting-desktop-pad?hs_amp=true
- NHS, chuẩn chẩn đoán nhanh 28 ngày cho giới thiệu nghi ngờ ung thư khẩn và các mốc thời gian
  chờ ung thư: https://archive.datadictionary.nhs.uk/DD%20Release%20August%202019/data_dictionary/messages/clinical_data_sets/overviews/national_cancer_waiting_times_monitoring_data_set_overview/national_cancer_waiting_times_monitoring_data_set_overview.asp@show.html

Hạng C:

- Nghiên cứu quản lý hộp thư theo nhóm trong chăm sóc ban đầu, nguyên tắc làm chín thông điệp và
  chỉ xử lý một lần, chỉ dùng gợi ý kiểm chứng:
  https://www.thieme-connect.com/products/ejournals/html/10.1055/s-0044-1789575
- NHS Lanarkshire, thang leo thang theo dõi động và nhóm giám sát danh sách theo dõi hằng tuần,
  chỉ dùng đối chiếu cách vận hành leo thang:
  https://www.rightdecisions.scot.nhs.uk/framework-for-effective-cancer-management-fecm/the-toolkit/8-dynamic-tracking-escalation-and-action/
- InterSystems TrakCare bàn làm việc ưu tiên và bảo đảm mức dịch vụ qua bản tin ngành, chỉ dùng
  đối chiếu vì là nguồn thứ cấp:
  https://www.fiercehealthcare.com/healthcare/new-release-intersystems-trakcare-extends-web-based-healthcare-information-system

## 9. Phê duyệt cấu trúc của senior

Senior tự phê duyệt (senior tự phê duyệt) cấu trúc nghiên cứu và thiết kế vòng 77 như sau: chủ
đề hộp thư công việc quản trị, nhắc việc theo SLA và leo thang quá hạn là khoảng trống vận hành
thật của cổng, chưa trùng vòng 54–76, và là tầng điều phối đứng trên các loại việc mà các vòng
trước đã tạo ra chứ không thay thế chúng. Thiết kế giữ mẫu 3 trắng trong, một xanh `#003087`,
menu ngang, không thanh bên, toàn màn hình, bảng và chữ trước; trạng thái và thời gian còn lại
ghi bằng chữ, không thẻ nhiều màu, không huy hiệu nhấp nháy, không bảng Kanban kéo thả làm giao
diện chính. Ba loại đồng hồ phải tách bạch: thời hạn pháp lý cứng không tạm dừng, SLA nội bộ
theo giờ làm việc, mốc cảnh báo sớm tính ngược từ hạn cứng; quá hạn không bao giờ tự phê duyệt,
tự đóng hay tự chuyển trách nhiệm pháp lý, leo thang chỉ thêm giám sát và quyền điều phối. Thứ
tự triển khai bắt buộc P0 trước P1 trước P2; không bật nhắc việc diện rộng khi việc chưa có
người nhận và đồng hồ chưa đúng, vì nhắc sai chỉ tạo quá tải thông điệp. Quyết định này là phê
duyệt cấu trúc của senior trong phạm vi nghiên cứu; việc triển khai thật thuộc các vòng phát
triển sau và phải qua kiểm tra trực tiếp trên web thật trước khi báo cáo hoàn thành.
