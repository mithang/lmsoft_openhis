# Nghiên cứu vòng 80 — web-base-web: quản lý nhà cung cấp và bên thứ ba chạm dữ liệu HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 80 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không ký hợp đồng, không chấm dứt hợp đồng, không gửi thông báo tới
> cơ quan nhà nước và không thay quyết định pháp lý của lãnh đạo bệnh viện về một nhà cung cấp thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền |
| Nền mã nguồn | `61d6bd690` |
| Nhánh nghiên cứu | `dot-r80-baseweb-research` (worktree `~/workspace/wt-r80-research`) |
| Chủ đề vòng này | Sổ đăng ký nhà cung cấp và bên thứ ba chạm dữ liệu HIS: phân vai pháp lý bên kiểm soát, bên xử lý, bên kiểm soát và xử lý, bên thứ ba; phân tầng rủi ro; hợp đồng xử lý dữ liệu trước khi dữ liệu chảy; chuỗi bên xử lý phụ; bằng chứng an toàn còn hiệu lực; tài khoản và kết nối cấp cho nhà cung cấp có hạn; chuyển dữ liệu xuyên biên giới; và kế hoạch thoát, thu hồi quyền, trả hoặc hủy dữ liệu khi chấm dứt |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–79. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm Ctrl+K,
quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel, chứng nhận quyền kèm
tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn (ConceptMap), phê duyệt hai người (maker-checker),
trùng bản ghi, hiệu năng và tìm không dấu, khóa API, phân cấp danh mục đa cơ sở,
mật khẩu và xác thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lưu trữ và hủy hồ sơ kèm niêm phong pháp lý, truy cập khẩn
cấp phá kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực,
đào tạo và chứng chỉ hành nghề, hộp thư công việc quản trị kèm SLA, kiểm soát truy cập theo ca
trực và bàn giao ca điện tử, ứng phó sự cố an ninh mạng và khôi phục vận hành HIS. Các vòng đó trả
lời người trong bệnh viện được làm gì, dữ liệu nền đúng ra sao và khi hệ thống bị tấn công thì ai
chỉ huy. Vòng 80 trả lời câu hỏi còn trống ở biên ngoài của bệnh viện: tổ chức ngoài nào đang chạm
dữ liệu người bệnh, chạm bằng hợp đồng nào, qua tài khoản và kết nối nào, dùng thêm bên xử lý phụ
nào, bằng chứng an toàn nào còn hạn, và khi chấm dứt thì quyền truy cập cùng dữ liệu được thu hồi
ra sao để không còn cửa sau.

Cần phân biệt rõ với các vòng gần nhất. Khóa API quản trị vòng trước lo vòng đời một khóa kỹ
thuật; vòng này lo chủ thể pháp lý đứng sau khóa, hợp đồng và trách nhiệm của chủ thể đó, một nhà
cung cấp có thể có nhiều khóa, nhiều tài khoản và nhiều kết nối. Chứng nhận quyền định kỳ rà soát
quyền của người dùng nội bộ; vòng này rà soát quan hệ hợp đồng và bằng chứng của tổ chức ngoài,
trong đó tài khoản nhà cung cấp chỉ là một mục phải thu hồi. Ứng phó sự cố vòng 79 bắt đầu khi sự
cố đã xảy ra; vòng này là phòng ngừa và chuẩn bị trước sự cố, để khi nhà cung cấp bị tấn công bệnh
viện biết ngay phạm vi dữ liệu, đầu mối liên lạc và nghĩa vụ báo vi phạm trong hợp đồng thay vì đi
tìm hợp đồng giấy. Quản lý thay đổi vòng 74 duyệt một thay đổi cụ thể; vòng này duyệt việc đưa một
chủ thể ngoài mới vào chuỗi xử lý dữ liệu và việc thay đổi bên xử lý phụ của họ. Sao lưu cấu hình
lo bản chụp kỹ thuật; vòng này lo nếu nhà cung cấp lưu trữ hoặc đám mây ngừng hoạt động hay chấm
dứt hợp đồng thì dữ liệu quay về bệnh viện bằng đường nào.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật và tài liệu chính thức của cơ quan nhà nước, nhà cung cấp:
  Luật Bảo vệ dữ liệu cá nhân, Nghị định hướng dẫn, Luật An ninh mạng, Thông tư của Bộ Y tế,
  NHS England và NHS Supply Chain, Oracle, InterSystems, FPT IS. Dùng để khẳng định nghĩa vụ
  pháp lý và phạm vi sản phẩm công bố.
- **Hạng B** — tài liệu vận hành và hướng dẫn thực hành quản trị nhà cung cấp y tế, hồ sơ mời thầu
  thuê HIS và bệnh án điện tử của bệnh viện Việt Nam. Dùng cho cách vận hành thật: kiểm kê, phân
  tầng, rà soát định kỳ, bàn giao khi chấm dứt.
- **Hạng C** — phân tích thứ cấp về sự cố nhà cung cấp thật và phân tích pháp lý. Chỉ dùng làm
  gợi ý kiểm chứng, không thay văn bản gốc.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công khai
sổ đăng ký nhà cung cấp nội bộ, điểm rủi ro hay mẫu điều khoản hợp đồng của từng bệnh viện khách
hàng; các chi tiết đó thuộc chính sách mua sắm và pháp chế của bệnh viện. Tài liệu này không bịa
tên màn hình, tên trường hay ngưỡng số của các hãng; ngưỡng nào do senior tự quyết cho OpenHIS thì
ghi rõ là quyết định tự chọn. VNPT, Viettel và FPT cũng không công bố chi tiết quy trình thẩm định
bên xử lý phụ trong HIS của họ; chỉ khẳng định được những gì trang chính thức nêu về phạm vi hệ
sinh thái, an toàn thông tin và chữ ký số. Phân vai pháp lý của một nhà cung cấp cụ thể phải do
pháp chế bệnh viện xác định theo việc họ thật sự làm, không suy từ tên gọi thương mại trong hợp
đồng.

## 2. Hiện trạng thật của cổng web-base-web

Kiểm tra mã nguồn trên nền `61d6bd690` cho thấy cổng chưa có khái niệm nhà cung cấp:

- Cấu trúc tuyến hiện có gồm dữ liệu cơ bản, từ điển, cơ sở, ứng dụng, cấu hình toàn cục, danh
  mục thuốc, danh mục thu phí và quản trị người dùng; tìm trong toàn bộ `src` không có màn hình
  hay khái niệm sổ đăng ký nhà cung cấp, vai pháp lý bên xử lý dữ liệu, hợp đồng xử lý dữ liệu,
  bên xử lý phụ, bằng chứng an toàn còn hiệu lực hay kế hoạch thoát khi chấm dứt hợp đồng.
- Hệ quả thứ nhất là không biết ai đang chạm dữ liệu: kết nối bảo hiểm y tế, hóa đơn điện tử, chữ
  ký số, nhắn tin, lưu trữ đám mây, hỗ trợ từ xa của hãng phần mềm và công cụ khoa phòng tự đăng
  ký đều có thể chạm dữ liệu người bệnh, nhưng cổng không có danh sách thống nhất, chủ sở hữu nội
  bộ và phạm vi dữ liệu của từng bên.
- Hệ quả thứ hai là tài khoản ngoài sống lâu hơn hợp đồng: tài khoản hỗ trợ, khóa API và kết nối
  cấp cho nhà cung cấp không gắn với một hồ sơ nhà cung cấp có ngày hết hạn hợp đồng, nên khi hợp
  đồng kết thúc không có danh sách thu hồi sinh tự động để kiểm chứng đã khóa hết.
- Hệ quả thứ ba là bằng chứng an toàn hết hạn trong im lặng: chứng chỉ an toàn thông tin, báo cáo
  kiểm toán và cam kết bảo mật nằm trong hồ sơ thầu giấy, không ai được nhắc trước khi hết hạn và
  không phân biệt được bằng chứng đã kiểm chứng với lời tự khai của nhà cung cấp.
- Hệ quả thứ tư là chuỗi bên xử lý phụ vô hình: nhà cung cấp chính dùng thêm đám mây, trung tâm
  dữ liệu hay công cụ trí tuệ nhân tạo của bên khác, kể cả ở nước ngoài, mà bệnh viện không có nơi
  ghi nhận, không có mốc đánh giá tác động chuyển dữ liệu xuyên biên giới và không biết dữ liệu
  thật sự nằm ở đâu.

Nói ngắn gọn: cổng có phân quyền và danh mục nền nhưng chưa có sổ đăng ký nhà cung cấp, chưa có
phân vai pháp lý và hợp đồng xử lý dữ liệu, chưa có chuỗi bên xử lý phụ, chưa có bằng chứng an
toàn theo hạn và chưa có kế hoạch thoát. Đây là khoảng trống quản trị mà vòng này thiết kế lấp
đầy ở tầng cấu trúc, trước khi bất kỳ vòng phát triển nào viết mã.

## 3. Đối chiếu sản phẩm tương tự

### 3.1 NHS: chuỗi cung ứng là một kết quả an ninh mạng phải quản trị

NHS England đặt chuỗi cung ứng thành một kết quả đóng góp riêng trong khung đánh giá an ninh mạng
gắn với bộ công cụ bảo vệ dữ liệu DSPT: tổ chức phải hiểu và quản trị rủi ro an ninh mạng cùng quản
trị thông tin từ nhà cung cấp hỗ trợ chức năng thiết yếu, lôi bộ phận mua sắm vào sớm để yêu cầu
an ninh được cài vào hợp đồng ngay từ đầu, và hợp đồng với mọi nhà cung cấp vận hành chức năng
thiết yếu hoặc chạm dữ liệu cá nhân, thông tin người bệnh bí mật phải có nghĩa vụ an ninh mạng và
bảo vệ dữ liệu bất kể dùng điều khoản mẫu của NHS hay của nhà cung cấp. NHS Supply Chain yêu cầu
nhà cung cấp xử lý dữ liệu cá nhân hoặc cung cấp sản phẩm công nghệ thông tin chứng minh Cyber
Essentials Plus, và nhà cung cấp chạm thông tin người bệnh phải hoàn thành DSPT hằng năm. Bài học
cho OpenHIS: bằng chứng an toàn của nhà cung cấp là vật có hạn dùng, phải gắn ngày hết hạn và chu
kỳ đánh giá lại, không phải giấy tờ nộp một lần lúc trúng thầu rồi quên.

### 3.2 Epic, Oracle Health, MEDITECH, TrakCare

Cả bốn hãng đều đứng ở phía nhà cung cấp bị bệnh viện thẩm định hơn là công bố công cụ thẩm định
nhà cung cấp cho khách hàng. Oracle công bố tiêu chuẩn an toàn thông tin và vật lý cho nhà cung cấp
của chính Oracle khi họ truy cập cơ sở, mạng và hệ thống của Oracle hoặc khách hàng Oracle, và
công bố danh sách bên xử lý phụ của dịch vụ đám mây qua cổng hỗ trợ khách hàng kèm cơ chế đăng ký
nhận thông báo khi danh sách thay đổi. InterSystems công bố dịch vụ quản trị TrakCare với mã hóa
dữ liệu khi lưu và khi truyền, kiểm soát truy cập đặc quyền tối thiểu, xác thực đa yếu tố, quét lỗ
hổng và kiểm thử xâm nhập định kỳ, cùng phạm vi chứng chỉ ISO 27001, ISO 27017, ISO 27018 theo khu
vực triển khai. MEDITECH và Epic không công bố sổ đăng ký nhà cung cấp hay ngưỡng rủi ro của bệnh
viện khách hàng. Bài học chung rút ra được: bệnh viện phải đòi được ba thứ từ mọi nhà cung cấp HIS
— danh sách bên xử lý phụ có thông báo khi thay đổi, phạm vi chứng chỉ ghi rõ khu vực và dịch vụ
được chứng nhận chứ không chỉ logo, và cam kết kiểm soát truy cập cho nhân sự hỗ trợ từ xa. Tài
liệu này không bịa thêm tính năng quản trị nhà cung cấp cho bốn hãng.

### 3.3 Thực hành quản trị bên thứ ba trong y tế và bài học sự cố thật

Thực hành quản trị rủi ro bên thứ ba trong y tế hội tụ ở một vòng đời bảy bước: kiểm kê mọi bên
thứ ba từ nguồn hệ thống thật như sổ thanh toán, nhật ký đăng nhập một lần và khóa API thay vì trí
nhớ; phân tầng theo mức chạm dữ liệu người bệnh, quyền truy cập hệ thống và mức độ dừng khám chữa
bệnh nếu bên đó ngừng; ký thỏa thuận bảo vệ dữ liệu trước khi bất kỳ dữ liệu nào chảy; thu thập
bằng chứng tương xứng tầng rủi ro như báo cáo kiểm toán độc lập thay vì chỉ bảng tự khai; rà soát
lại định kỳ và khi có sự kiện như nhà cung cấp công bố vi phạm hay đổi bên xử lý phụ; theo dõi phát
hiện tới khi đóng hoặc chấp nhận rủi ro có ghi vết; và chấm dứt sạch gồm thu hồi quyền, xác nhận
trả hoặc hủy dữ liệu. Thỏa thuận bảo vệ dữ liệu là sàn pháp lý, không phải chương trình quản trị
rủi ro: có hợp đồng không chứng minh nhà cung cấp thật sự làm đúng. Sự cố mã độc tống tiền tại
Change Healthcare tháng 2 năm 2024 cho thấy một nhà cung cấp thanh toán bảo hiểm bị tấn công qua
cổng truy cập từ xa thiếu xác thực đa yếu tố làm gián đoạn thanh toán và kê đơn trên diện rộng, kể
cả cơ sở không trực tiếp chọn họ mà đi qua bên trung gian — đúng rủi ro chuỗi bên xử lý phụ và tập
trung phụ thuộc mà sổ đăng ký phải làm lộ ra trước khi sự cố xảy ra.

### 3.4 Việt Nam: VNPT, Viettel, FPT và hồ sơ thuê HIS thật

VNPT, Viettel và FPT đều cung cấp HIS trong hệ sinh thái rộng gồm chữ ký số, hóa đơn điện tử, bảo
hiểm y tế, lưu trữ và hạ tầng đám mây; FPT IS công bố HIS và bệnh án điện tử, liên thông HL7 và
FHIR, bảo mật dữ liệu y tế nhiều lớp. Điểm quản trị quan trọng không nằm ở tính năng mà ở cấu trúc
phụ thuộc: một bệnh viện dùng HIS của một hãng, chữ ký số của hãng khác, đám mây của hãng thứ ba
và kết nối bảo hiểm qua bên trung gian sẽ có bốn quan hệ xử lý dữ liệu khác nhau, mỗi quan hệ cần
vai pháp lý, hợp đồng và kế hoạch thoát riêng, kể cả khi cùng một tập đoàn cung cấp nhiều lớp.
Hồ sơ mời thầu thuê HIS và bệnh án điện tử của bệnh viện Việt Nam đã ghi yêu cầu bàn giao tài khoản
quản trị, toàn bộ dữ liệu thuộc sở hữu bệnh viện dưới dạng truy xuất và đọc được khi chấm dứt hợp
đồng, cùng cam kết bảo mật của nhà cung cấp — bằng chứng yêu cầu kế hoạch thoát là nhu cầu thật
trong mua sắm công, không phải ý tưởng nhập khẩu. Ba hãng không công bố chi tiết thẩm định bên xử
lý phụ; tài liệu này không khẳng định thay họ.

## 4. Pháp lý Việt Nam và quyết định tự chọn

Khung pháp lý gốc là Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, hiệu lực từ ngày 1 tháng 1 năm
2026, cùng Nghị định số 356/2025/NĐ-CP hướng dẫn thi hành thay thế Nghị định số 13/2023/NĐ-CP.
Khoản 7 đến khoản 10 Điều 2 phân biệt bốn vai: bên kiểm soát dữ liệu cá nhân quyết định mục đích
và phương tiện xử lý; bên xử lý dữ liệu cá nhân xử lý theo hợp đồng, thỏa thuận với bên kiểm soát;
bên kiểm soát và xử lý vừa quyết định vừa trực tiếp xử lý; bên thứ ba là tổ chức, cá nhân khác
tham gia xử lý theo quy định của pháp luật. Nhà cung cấp bên ngoài không mặc nhiên là bên thứ ba
theo nghĩa pháp lý này — phần lớn nhà cung cấp HIS, đám mây, chữ ký số và nhắn tin là bên xử lý,
và ghi sai vai trong sổ đăng ký sẽ kéo theo sai nghĩa vụ. Điều 37 đặt trách nhiệm tương ứng: bên
kiểm soát phải nêu rõ quyền, nghĩa vụ các bên trong hợp đồng, lựa chọn bên xử lý phù hợp, áp dụng
và rà soát biện pháp quản lý, kỹ thuật, thông báo vi phạm theo Điều 23 và chịu trách nhiệm trước
chủ thể dữ liệu; bên xử lý chỉ được tiếp nhận dữ liệu sau khi có hợp đồng, thỏa thuận với bên kiểm
soát, chỉ xử lý đúng hợp đồng, áp dụng đầy đủ biện pháp bảo vệ, báo vi phạm kịp thời cho bên kiểm
soát, chịu trách nhiệm trước bên kiểm soát và xóa, trả lại dữ liệu khi kết thúc. Hệ quả thiết kế
trực tiếp: không có hợp đồng xử lý dữ liệu thì không cấp tài khoản, không cấp khóa API, không mở
kết nối — cổng phải chặn bằng trạng thái, không chỉ nhắc bằng chữ.

Chuyển dữ liệu xuyên biên giới theo khoản 1 Điều 20 gồm lưu trữ ở nước ngoài, chuyển cho bên ở
nước ngoài và xử lý trên nền tảng ở nước ngoài, trong đó lưu trữ trên dịch vụ điện toán đám mây
của nhà cung cấp nước ngoài thuộc diện này theo Nghị định số 356/2025/NĐ-CP; bên chuyển phải lập
hồ sơ đánh giá tác động và gửi cơ quan chuyên trách trong 60 ngày kể từ lần chuyển đầu tiên, cập
nhật khi thay đổi bên nhận hoặc bên xử lý. Hợp đồng điện toán đám mây phải nêu rõ tuân thủ pháp
luật Việt Nam, luồng xử lý dữ liệu, vai từng bên, yêu cầu bảo mật, thời hạn xử lý, xóa và hủy dữ
liệu, thực hiện quyền của chủ thể dữ liệu. Luật An ninh mạng số 116/2025/QH15, hiệu lực từ ngày 1
tháng 7 năm 2026, đặt nghĩa vụ lên chủ quản hệ thống thông tin và doanh nghiệp cung cấp dịch vụ
trên không gian mạng, gồm phương án ứng phó và báo cáo lực lượng chuyên trách; bệnh viện không
chuyển được trách nhiệm chủ quản hệ thống cho nhà cung cấp bằng hợp đồng. Thông tư 13/2025/TT-BYT
yêu cầu hạ tầng, bảo mật thông tin và lưu trữ dự phòng cho hồ sơ bệnh án điện tử, với trách nhiệm
tuân thủ cuối cùng thuộc người đứng đầu cơ sở khám bệnh, chữa bệnh. Thông tư 54/2017/TT-BYT còn
giá trị tham chiếu tiêu chí ứng dụng công nghệ thông tin, phần tiêu chí bệnh án điện tử đã chấm
dứt hiệu lực theo Thông tư 13/2025/TT-BYT. Luật Khám bệnh, chữa bệnh số 15/2023/QH15 là khung gốc
về hồ sơ bệnh án và bí mật thông tin người bệnh mà mọi quan hệ nhà cung cấp phải tôn trọng.

Quyết định tự chọn của senior cho OpenHIS, ghi rõ là quyết định tự chọn chứ không phải ngưỡng của
hãng hay của pháp luật: phân tầng rủi ro ba tầng — tầng một chạm dữ liệu người bệnh diện rộng,
có quyền quản trị hoặc dừng khám chữa bệnh nếu ngừng; tầng hai chạm dữ liệu giới hạn hoặc kết nối
một chiều; tầng ba không chạm dữ liệu cá nhân. Rà soát lại tầng một mỗi 12 tháng, tầng hai mỗi 24
tháng, tầng ba mỗi 36 tháng, và rà soát theo sự kiện trong 10 ngày làm việc khi nhà cung cấp công
bố vi phạm, đổi bên xử lý phụ, đổi chủ sở hữu hoặc đổi nơi lưu trữ. Nhắc hết hạn hợp đồng và bằng
chứng an toàn tại các mốc 90 ngày, 30 ngày và 7 ngày. Tài khoản hỗ trợ từ xa của nhà cung cấp
hết hạn tối đa 90 ngày một lần và phải gắn với một hồ sơ nhà cung cấp đang hiệu lực. Kế hoạch
thoát bắt buộc cho tầng một và tầng hai ngay từ khi ký, gồm định dạng xuất dữ liệu đọc được, thời
gian bàn giao và xác nhận hủy dữ liệu. Cổng không bao giờ tự chấm dứt hợp đồng, không tự gửi thông
báo tới cơ quan nhà nước và không tự kết luận một nhà cung cấp là an toàn; cổng chỉ ghi trạng
thái, nhắc hạn và chặn cấp quyền khi thiếu hợp đồng, quyết định thuộc lãnh đạo, pháp chế và chủ
sở hữu nội bộ của quan hệ nhà cung cấp.

Ba nguyên tắc vận hành rút ra từ đối chiếu và pháp lý. Thứ nhất, hợp đồng trước dữ liệu: trạng
thái nhà cung cấp đi theo thứ tự Đang thẩm định, Đã ký hợp đồng xử lý dữ liệu, Đang vận hành, Đang
thoát, Đã chấm dứt và thu hồi; chỉ trạng thái Đang vận hành mới được có tài khoản, khóa API và kết
nối đang mở. Thứ hai, bằng chứng có hạn và có phạm vi: mỗi bằng chứng an toàn ghi loại, tổ chức
cấp, phạm vi dịch vụ và khu vực được chứng nhận, ngày hết hạn và người đã đọc, phân biệt rõ Đã
kiểm chứng với Tự khai chưa kiểm chứng, vì bảng tự khai không thay kiểm toán độc lập. Thứ ba,
chuỗi xử lý phụ phải nhìn thấy được: mọi bên xử lý phụ ghi tên, vai, nơi lưu trữ, loại dữ liệu và
ngày bắt đầu; thay đổi bên xử lý phụ của nhà cung cấp tầng một phải được thông báo trước và ghi
vào sổ, và nếu bên xử lý phụ ở nước ngoài thì hồ sơ đánh giá tác động chuyển dữ liệu xuyên biên
giới phải được rà soát lại trước khi dữ liệu chảy sang bên mới.

## 5. Thiết kế đề xuất áp mẫu 3

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên,
nội dung toàn màn hình, nền trắng trong và nghiêm túc, bảng và chữ trước, một màu xanh duy nhất
cho hành động chính, trạng thái không dựa riêng vào màu mà luôn kèm chữ,
tiếng Việt có dấu đầy đủ. Bốn màn hình đề xuất, đều là bảng toàn màn hình có bộ lọc trên một hàng:

- **Sổ đăng ký nhà cung cấp:** một bảng duy nhất gồm tên nhà cung cấp, dịch vụ, vai pháp lý, tầng
  rủi ro, loại dữ liệu chạm tới, chủ sở hữu nội bộ, trạng thái hợp đồng, ngày hết hạn hợp đồng và
  ngày rà soát tiếp theo; nhà cung cấp chưa ký hợp đồng xử lý dữ liệu mà đã có kết nối đang mở
  hiển thị chữ Chưa có hợp đồng kèm số kết nối phải đóng.
- **Hồ sơ nhà cung cấp và bằng chứng:** hợp đồng xử lý dữ liệu, điều khoản báo vi phạm, nơi lưu
  trữ dữ liệu, danh sách bằng chứng an toàn với phạm vi và ngày hết hạn, trạng thái Đã kiểm chứng
  hoặc Tự khai chưa kiểm chứng, lịch sử rà soát định kỳ và theo sự kiện.
- **Chuỗi bên xử lý phụ và quyền truy cập:** cây quan hệ nhà cung cấp chính tới từng bên xử lý
  phụ kèm nơi lưu trữ và cờ xuyên biên giới; danh sách tài khoản, khóa API và kết nối đang cấp cho
  nhà cung cấp kèm ngày hết hạn, sinh tự động danh sách thu hồi khi chuyển sang trạng thái Đang
  thoát.
- **Kế hoạch thoát và chấm dứt:** định dạng xuất dữ liệu, mốc bàn giao, xác nhận trả dữ liệu, xác
  nhận hủy dữ liệu, danh sách quyền đã thu hồi và tồn đọng chưa đóng; chỉ đóng hồ sơ khi mọi mục
  thu hồi có xác nhận của chủ sở hữu nội bộ.

Pattern không hợp bị loại bỏ, ghi rõ để không ai đưa vào sau này: bảng xếp hạng nhà cung cấp theo
điểm số trò chơi hóa bị loại bỏ vì biến quản trị rủi ro thành thi đua và che mất nhà cung cấp tầng
một ít nhưng trọng yếu; bản đồ nhiệt rủi ro chỉ dựa vào màu bị loại bỏ vì không đọc được khi in
trắng đen và vi phạm nguyên tắc trạng thái kèm chữ của mẫu 3; tự động chấm dứt hợp đồng hoặc tự
khóa kết nối lâm sàng khi bằng chứng hết hạn bị loại bỏ vì có thể dừng khám chữa bệnh, cổng chỉ
nhắc hạn và leo thang cho người quyết định; lưu mật khẩu, khóa bí mật hay bản chụp hợp đồng chứa
điều khoản thương mại nhạy cảm trong sổ đăng ký bị loại bỏ vì sổ chỉ ghi siêu dữ liệu và nơi lưu
hồ sơ gốc; coi bảng câu hỏi tự khai là bằng chứng an toàn bị loại bỏ vì tự khai không thay kiểm
toán độc lập; ghi nhà cung cấp là bên thứ ba theo thói quen thương mại bị loại bỏ vì sai vai pháp
lý theo khoản 7 đến khoản 10 Điều 2 Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15.

## 6. Đề xuất P0–P2 đo được

### P0 — sổ đăng ký, phân vai và cổng hợp đồng

- Kiểm kê nhà cung cấp từ nguồn hệ thống thật gồm sổ thanh toán, nhật ký đăng nhập một lần, khóa
  API và kết nối đang mở, mỗi nhà cung cấp có chủ sở hữu nội bộ, dịch vụ, loại dữ liệu và vai pháp
  lý. Chỉ số: 100% kết nối và khóa API đang mở gắn với một hồ sơ nhà cung cấp; 0 kết nối không xác
  định được chủ thể pháp lý đứng sau sau đợt kiểm kê đầu tiên.
- Cổng hợp đồng trước dữ liệu: chỉ nhà cung cấp ở trạng thái Đang vận hành với hợp đồng xử lý dữ
  liệu còn hiệu lực mới được cấp tài khoản, khóa API và kết nối. Chỉ số: 100% nhà cung cấp chạm
  dữ liệu người bệnh có hợp đồng xử lý dữ liệu ghi rõ mục đích, loại dữ liệu, thời hạn, xóa và hủy
  dữ liệu, nghĩa vụ báo vi phạm; 0 tài khoản nhà cung cấp được tạo trước ngày ký hợp đồng.
- Nhắc hết hạn hợp đồng tại các mốc 90 ngày, 30 ngày và 7 ngày cho chủ sở hữu nội bộ và pháp chế.
  Chỉ số: 100% hợp đồng tầng một và tầng hai được nhắc trước hạn ít nhất 90 ngày; 0 hợp đồng hết
  hạn mà kết nối vẫn mở quá 7 ngày không có quyết định gia hạn hoặc thoát ghi trong hệ thống.

### P1 — phân tầng, bằng chứng, bên xử lý phụ và xuyên biên giới

- Phân tầng rủi ro ba tầng và rà soát định kỳ theo tầng, rà soát theo sự kiện trong 10 ngày làm
  việc khi nhà cung cấp công bố vi phạm, đổi bên xử lý phụ, đổi chủ sở hữu hoặc đổi nơi lưu trữ.
  Chỉ số: tối thiểu 98% nhà cung cấp tầng một được rà soát đúng chu kỳ 12 tháng; 100% sự kiện kích
  hoạt rà soát có hồ sơ rà soát hoặc chấp nhận rủi ro có chữ ký chủ sở hữu nội bộ.
- Bằng chứng an toàn có phạm vi và ngày hết hạn, phân biệt Đã kiểm chứng với Tự khai chưa kiểm
  chứng. Chỉ số: 100% nhà cung cấp tầng một có bằng chứng kiểm toán hoặc chứng chỉ còn hiệu lực
  đúng phạm vi dịch vụ đang dùng; 0 bằng chứng hết hạn quá 30 ngày ở tầng một mà không có kế
  hoạch bổ sung ghi trong hệ thống.
- Chuỗi bên xử lý phụ nhìn thấy được, cờ xuyên biên giới và mốc hồ sơ đánh giá tác động chuyển dữ
  liệu trong 60 ngày kể từ lần chuyển đầu tiên. Chỉ số: 100% bên xử lý phụ của nhà cung cấp tầng
  một được ghi tên, vai, nơi lưu trữ và loại dữ liệu; 0 luồng dữ liệu xuyên biên giới mới mở trước
  khi hồ sơ đánh giá tác động được rà soát.
- Tài khoản hỗ trợ từ xa gắn hồ sơ nhà cung cấp và hết hạn tối đa 90 ngày. Chỉ số: tối thiểu 95%
  tài khoản nhà cung cấp còn hiệu lực thuộc nhà cung cấp đang vận hành; 0 tài khoản nhà cung cấp
  không có ngày hết hạn.

### P2 — tập trung phụ thuộc, kế hoạch thoát và diễn tập chấm dứt

- Báo cáo tập trung phụ thuộc theo quý: dịch vụ trọng yếu nào chỉ có một nhà cung cấp, nhà cung
  cấp nào chạm nhiều phân hệ nhất, bên xử lý phụ nào dùng chung cho nhiều nhà cung cấp chính. Chỉ
  số: báo cáo quý tự sinh 100% từ dữ liệu hệ thống, không nhập tay; 100% dịch vụ trọng yếu đơn
  nguồn có phương án dự phòng hoặc chấp nhận rủi ro của lãnh đạo.
- Kế hoạch thoát bắt buộc cho tầng một và tầng hai, diễn tập xuất dữ liệu và thu hồi quyền ít
  nhất một lần mỗi năm cho một nhà cung cấp tầng một luân phiên. Chỉ số: tối thiểu 90% nhà cung
  cấp tầng một và tầng hai có kế hoạch thoát ghi định dạng xuất dữ liệu đọc được và thời gian bàn
  giao; diễn tập thu hồi đóng 100% tài khoản, khóa API và kết nối trong danh sách thu hồi sinh tự
  động.
- Chấm dứt sạch: xác nhận trả dữ liệu, xác nhận hủy dữ liệu và đóng hồ sơ chỉ khi mọi mục thu hồi
  có xác nhận. Chỉ số: 100% hồ sơ Đã chấm dứt và thu hồi có xác nhận hủy hoặc trả dữ liệu; 0 tài
  khoản, khóa API hay kết nối còn mở thuộc nhà cung cấp đã chấm dứt sau 7 ngày.
- Giảm nhà cung cấp bóng ma: rà soát công cụ khoa phòng tự đăng ký chạm dữ liệu người bệnh mỗi
  quý từ nhật ký đăng nhập và thanh toán. Chỉ số: số công cụ chưa đăng ký phát hiện mỗi quý giảm
  tối thiểu 30% sau hai chu kỳ; 100% công cụ phát hiện được đăng ký hoặc đóng trong 30 ngày.

## 7. Nguồn tham khảo phân hạng

Hạng A:

- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, khoản 7 đến khoản 10 Điều 2 về bốn vai, Điều 20
  về chuyển dữ liệu xuyên biên giới, Điều 23 về thông báo vi phạm, Điều 37 về trách nhiệm các
  bên; Nghị định số 356/2025/NĐ-CP về hồ sơ đánh giá tác động và hợp đồng điện toán đám mây;
  Luật An ninh mạng số 116/2025/QH15; Thông tư 13/2025/TT-BYT; Thông tư 54/2017/TT-BYT;
  Luật Khám bệnh, chữa bệnh số 15/2023/QH15.
- NHS England, kết quả chuỗi cung ứng trong khung an ninh mạng gắn DSPT, nghĩa vụ hợp đồng với
  nhà cung cấp chạm dữ liệu người bệnh:
  https://digital.nhs.uk/cyber-and-data-security/guidance-and-resources/caf-aligned-dspt-guidance/objective-a/supply-chain
- NHS Supply Chain, kỳ vọng an ninh mạng với nhà cung cấp, Cyber Essentials Plus và DSPT hằng năm:
  https://www.supplychain.nhs.uk/news-article/cyber-security-expectations-of-suppliers
- Oracle, tiêu chuẩn an toàn cho nhà cung cấp và danh sách bên xử lý phụ của dịch vụ đám mây:
  https://www.oracle.com/corporate/security-practices/corporate/supply-chain/suppliers/
- InterSystems TrakCare Managed Service, mã hóa, đặc quyền tối thiểu, xác thực đa yếu tố, phạm vi
  chứng chỉ ISO 27001, ISO 27017, ISO 27018:
  https://prod.intersystems.psdops.com/resources/trakcare-managed-service-datasheet/
- FPT IS, HIS, bệnh án điện tử, liên thông HL7 và FHIR, bảo mật dữ liệu y tế:
  https://fpt-is.com/en/medical-healthcare/

Hạng B:

- Hồ sơ mời thầu thuê HIS và bệnh án điện tử của bệnh viện Việt Nam, yêu cầu bàn giao tài khoản
  quản trị, toàn bộ dữ liệu thuộc sở hữu bệnh viện dạng truy xuất và đọc được khi chấm dứt hợp
  đồng: https://bvnghean.vn/wp-content/uploads/6.2-Phu_luc_cau_hinh_tinh_nang_ky_thuat_HIS.EMR36t.pdf
- Hướng dẫn thực hành quản trị nhà cung cấp y tế: kiểm kê từ sổ thanh toán và nhật ký đăng nhập,
  phân tầng theo dữ liệu người bệnh, thỏa thuận bảo vệ dữ liệu trước khi dữ liệu chảy, rà soát
  định kỳ và theo sự kiện, chấm dứt sạch:
  https://www.superhipaa.com/guides/hipaa-vendor-management/
- Vòng đời quản trị rủi ro bên thứ ba trong y tế, chiến lược thoát ghi trong hợp đồng, chu kỳ
  đánh giá lại theo mức rủi ro:
  https://www.healthcareitnews.com/news/manage-third-party-risk-more-effectively

Hạng C:

- Phân tích bốn vai bên kiểm soát, bên xử lý, bên kiểm soát và xử lý, bên thứ ba theo Điều 2 và
  Điều 37 Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15:
  https://intecovietnam.vn/en/personal-data-controllers-processors-and-third-parties-roles-and-responsibilities/
- Phân tích chuyển dữ liệu cá nhân xuyên biên giới, hồ sơ đánh giá tác động gửi trong 60 ngày
  theo Điều 20 Luật số 91/2025/QH15 và Nghị định số 356/2025/NĐ-CP:
  https://www.justeps.vn/vi/news/chuyen-du-lieu-ca-nhan-xuyen-bien-gioi-ho-so-60-ngay
- Sự cố mã độc tống tiền tại Change Healthcare tháng 2 năm 2024, cổng truy cập từ xa thiếu xác
  thực đa yếu tố, gián đoạn thanh toán diện rộng kể cả cơ sở đi qua bên trung gian:
  https://bunkergridtech.com/resources/change-healthcare-outage-vendor-dependency/

Các hãng Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel, FPT không công bố chi tiết nội
bộ nêu ở mục 1; tài liệu này không bịa ngưỡng hay tên màn hình của họ, và mọi ngưỡng số của
OpenHIS đều ghi là quyết định tự chọn.

## 8. Phê duyệt cấu trúc của senior

Cấu trúc nghiên cứu vòng 80 do senior tự phê duyệt như sau: chủ đề quản lý nhà cung cấp và bên thứ
ba chạm dữ liệu HIS là khoảng trống thật chưa trùng vòng 54–79, có căn cứ pháp lý trực tiếp từ
khoản 7 đến khoản 10 Điều 2 và Điều 37 Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 về phân vai và
hợp đồng trước khi bên xử lý tiếp nhận dữ liệu, Điều 20 cùng Nghị định số 356/2025/NĐ-CP về hồ sơ
đánh giá tác động chuyển dữ liệu xuyên biên giới trong 60 ngày, nghĩa vụ chủ quản hệ thống của
Luật An ninh mạng số 116/2025/QH15, yêu cầu bảo mật và lưu trữ dự phòng của Thông tư
13/2025/TT-BYT, có bằng chứng vận hành thật từ kết quả chuỗi cung ứng của NHS, danh sách bên xử
lý phụ của Oracle, phạm vi chứng chỉ của InterSystems TrakCare, yêu cầu bàn giao khi chấm dứt
trong hồ sơ thuê HIS của bệnh viện Việt Nam và bài học tập trung phụ thuộc từ sự cố Change
Healthcare. Thứ tự P0 sổ đăng ký, phân vai và cổng hợp đồng trước, P1 phân tầng, bằng chứng, bên
xử lý phụ và xuyên biên giới, P2 tập trung phụ thuộc, kế hoạch thoát và diễn tập chấm dứt là đúng
phụ thuộc quản trị: chưa biết ai đang chạm dữ liệu và bằng hợp đồng nào thì mọi rà soát, nhắc hạn
và thu hồi sau đó đều không có đối tượng. Mẫu 3 giữ nguyên, pattern không hợp đã loại bỏ có ghi
lý do, chỉ số P0–P2 đo được bằng dữ liệu hệ thống. Vòng phát triển sau chỉ được triển khai trong
phạm vi này; thay đổi chu kỳ rà soát theo tầng, mốc nhắc hạn 90 ngày, 30 ngày và 7 ngày hay hạn
tài khoản hỗ trợ 90 ngày phải ghi quyết định mới thay thế quyết định tự chọn ở mục 4, và phân vai
pháp lý của từng nhà cung cấp thật phải do pháp chế bệnh viện xác nhận trước khi ghi vào sổ đăng
ký vận hành.
