# Nghiên cứu vòng 75 — web-base-web: quản lý phiên bản danh mục theo thời gian hiệu lực

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 75 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không tự áp dụng phiên bản danh mục nào lên dữ liệu thật và không
> thay đổi giá, mã BHYT hay trạng thái của bất kỳ hạng mục nào đang vận hành.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: cơ sở, từ điển, danh mục thuốc, danh mục thu phí, cấu hình toàn cục, quản trị người dùng |
| Nền mã nguồn | `08737e568` |
| Nhánh nghiên cứu | `dot-r75-baseweb-research` (worktree `~/workspace/wt-r75-research`) |
| Chủ đề vòng này | Quản lý phiên bản danh mục theo thời gian hiệu lực: mỗi mã, tên, giá và thuộc tính thanh toán có khoảng hiệu lực riêng; chuẩn bị phiên bản tương lai, kích hoạt đúng mốc, tra cứu tại thời điểm phát sinh, so sánh chênh lệch giữa hai phiên bản và xử lý sửa hồi tố có kiểm soát |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–74. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm
Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục và tài khoản, nhập và xuất
Excel, rà soát quyền và tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn, phê duyệt hai người
(maker-checker), trùng bản ghi, hiệu năng và tìm không dấu, khóa API, phân cấp đa cơ sở,
mật khẩu và xác thực đa yếu tố, hỗ trợ người dùng và bàn hỗ trợ nội bộ HIS, lịch lưu trữ,
niêm phong pháp lý và xét hủy hồ sơ, truy cập khẩn cấp phá kính, quản lý thay đổi và thông
báo bảo trì. Vòng 58 chỉ nhắc một đoạn ngắn rằng danh mục dùng chung BHYT cập nhật theo đợt
có ngày hiệu lực; đó là ghi chú bối cảnh, chưa phải thiết kế phiên bản. Các vòng khác trả lời
câu hỏi khác: nhập Excel trả lời nạp dữ liệu thế nào, ánh xạ mã chuẩn trả lời mã nội bộ khớp
mã chuẩn nào, vòng đời trả lời khi nào vô hiệu. Vòng 75 trả lời câu hỏi còn trống: tại một
thời điểm bất kỳ trong quá khứ, hiện tại hay tương lai, giá trị nào của danh mục đang có hiệu
lực, ai đã chuẩn bị và phê duyệt giá trị đó, và làm sao chứng minh được điều ấy khi giám định
BHYT hỏi lại sau nhiều tháng.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — tài liệu chính thức của cơ quan nhà nước, nhà cung cấp hoặc văn bản pháp luật:
  NHS England (dm+d, SNOMED CT UK), Oracle, BHXH Việt Nam, Bộ Y tế, VNPT và pháp luật Việt
  Nam. Dùng để khẳng định mô hình phiên bản, chu kỳ phát hành và nghĩa vụ pháp lý.
- **Hạng B** — tài liệu vận hành của bệnh viện và đối tác tích hợp đang chạy Epic, Oracle
  Health, MEDITECH Expanse, TrakCare. Dùng cho cách vận hành thực tế, không dùng để khẳng
  định nút bấm nội bộ của nhà cung cấp gốc.
- **Hạng C** — phân tích và so sánh thứ cấp về quản trị dữ liệu nền. Chỉ dùng làm gợi ý kiểm
  chứng, không thay văn bản gốc.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công
khai toàn bộ mô hình dữ liệu phiên bản danh mục, màn hình quản trị nội bộ hay quy tắc chống
chồng lấn khoảng hiệu lực của từng bảng giá. Tài liệu này không bịa tên màn hình, tên trường
hay ngưỡng số của các hãng đó; phần nào suy ra từ tài liệu công khai của Oracle về dữ liệu
hiệu lực theo ngày (date-effective) và từ chu kỳ phát hành của NHS thì ghi rõ là suy ra,
phần nào không có nguồn công khai thì ghi là không công bố. VNPT, Viettel và FPT cũng không
công bố chi tiết mô hình phiên bản danh mục trong HIS của họ; chỉ khẳng định được những gì
trang sản phẩm chính thức nêu.

## 2. Hiện trạng thật của cổng web-base-web

Kiểm tra mã nguồn trên nền `08737e568` cho thấy cổng hiện quản lý danh mục theo kiểu một bản
ghi hiện hành duy nhất:

- Danh mục thu phí (`danh-muc-thu-phi`) và danh mục thuốc (`danh-muc-thuoc`) chỉ có cờ trạng
  thái `zt` hai giá trị: `1` là hiệu lực, `0` là vô hiệu. Không có ngày bắt đầu hiệu lực,
  không có ngày kết thúc hiệu lực, không có số phiên bản.
- Đơn giá hạng mục phí (`dj`), giá bán lẻ thuốc (`lsj`), giá trần BHYT (`cxjje`), mã BHYT
  (`ybdm`, `gjybdm`) và tỷ lệ tự trả (`zfbl`) nằm ngay trên bản ghi hiện hành. Sửa giá là ghi đè giá cũ; giá tại thời điểm khám tháng trước không còn tra được từ danh mục, chỉ còn suy
  ra từ chứng từ đã chốt nếu chứng từ có lưu giá chụp tại thời điểm phát sinh.
- Không có khái niệm phiên bản tương lai: khi có quyết định giá mới hiệu lực từ ngày đầu
  tháng sau, quản trị viên chỉ có hai lựa chọn xấu — sửa sớm thì sai giá những ngày còn lại
  của tháng này, sửa đúng nửa đêm ngày hiệu lực thì phụ thuộc con người thức đêm và dễ quên.
- Không có màn hình so sánh chênh lệch giữa hai thời điểm, không có báo cáo hạng mục nào sắp
  hết hiệu lực, không có cảnh báo hai khoảng hiệu lực chồng lấn vì mô hình hiện tại không
  biểu diễn được khoảng.
- Trạng thái đồng bộ BHYT (`isSynch`) chỉ cho biết đã đồng bộ hay chưa, không cho biết đồng
  bộ theo đợt danh mục dùng chung nào, văn bản nào, hiệu lực từ khi nào.

Nói ngắn gọn: cổng chưa có phiên bản danh mục theo thời gian hiệu lực, chưa có chuẩn bị
phiên bản tương lai, chưa có tra cứu tại thời điểm và chưa có so sánh chênh lệch phiên bản.
Đây là khoảng trống nghiệp vụ thật, không phải thiếu sót trình bày.

## 3. Đối chiếu quốc tế

### 3.1. NHS England — dm+d và SNOMED CT UK: phát hành theo chu kỳ, phiên bản có số, cập nhật bắt buộc

NHS England vận hành từ điển thuốc và thiết bị dm+d như một sản phẩm dữ liệu có phiên bản:
phát hành hằng tuần vào thứ Hai, trong khi bản mở rộng thuốc SNOMED CT UK phát hành bốn tuần
một lần vào thứ Tư, và biểu giá thuốc (Drug Tariff) công bố ngày đầu mỗi tháng. Chuẩn thông
tin dm+d yêu cầu tổ chức y tế cập nhật dữ liệu phát hành ít nhất sáu tháng một lần; đặc tả
tuân thủ kê đơn điện tử yêu cầu phiên bản dm+d đang dùng không cũ hơn hai tháng so với bản
mới nhất. Mỗi bản phát hành có số phiên bản rõ ràng (ví dụ 41.0.0, 41.5.0, 42.1.0) và ngày
hiệu lực riêng tách khỏi ngày phát hành; trước khi một thay đổi mô hình lớn có hiệu lực, NHS
phát hành tệp thử nghiệm (test file) để các hệ thống kiểm tra trước, rồi mới đi vào bản chính
thức. Trong dữ liệu dm+d, quan hệ ánh xạ có ngày bắt đầu và ngày kết thúc; bản ghi không có
ngày kết thúc là đang hoạt động, có ngày kết thúc là đã ngừng — đúng mô hình khoảng hiệu lực
mở ở đầu tương lai.

Bài học rút ra cho cổng dữ liệu nền: danh mục chuẩn không phải một bảng tĩnh mà là một dòng
phiên bản có chu kỳ, có số hiệu, có ngày hiệu lực và có giai đoạn thử nghiệm trước khi áp
dụng. Bệnh viện cần biết mình đang chạy phiên bản nào, phiên bản đó cũ bao nhiêu so với bản
mới nhất, và phiên bản kế tiếp sẽ thay đổi những gì trước ngày nó có hiệu lực.

### 3.2. Oracle — dữ liệu hiệu lực theo ngày: khoảng liên tục, không chồng lấn, không khoảng trống

Tài liệu chính thức của Oracle về dữ liệu hiệu lực theo ngày (date-effective) mô tả mô hình
chuẩn của ngành cho dữ liệu nền thay đổi theo thời gian: một đối tượng có nhiều bản ghi lịch
sử, mỗi bản ghi giữ khoảng ngày bắt đầu và ngày kết thúc hiệu lực; các khoảng phải liên tục,
không chồng lấn và không có khoảng trống; bản ghi đang có hiệu lực vô hạn dùng ngày kết thúc
xa trong tương lai hoặc để trống. Khi sửa một bản ghi ở giữa lịch sử, hệ thống phân biệt rõ
hai chế độ: giữ nguyên các bản ghi tương lai đã chuẩn bị (retain) hay thay thế toàn bộ từ
mốc sửa trở đi (replace), và người dùng phải chọn có ý thức vì hai chế độ cho kết quả khác
nhau. Với bảng giá, Oracle ngăn nhập hai khoảng hiệu lực chồng lấn cho cùng một hạng mục vì
khi đó một sản phẩm sẽ có hai giá trong cùng một tháng — hệ thống chặn ngay lúc nhập thay vì
để lỗi lộ ra lúc thanh toán. Danh mục và nhóm danh mục cũng có ngày bắt đầu, ngày kết thúc
quyết định trạng thái đang hoạt động, sắp có hiệu lực hay đã hết hiệu lực, và bộ lọc mặc định
chỉ hiện mục đang hoạt động.

Bài học rút ra: ba quy tắc cứng phải nằm ở tầng dữ liệu chứ không nằm ở trí nhớ quản trị
viên — không chồng lấn, không khoảng trống ngoài ý muốn, và sửa hồi tố phải khai rõ ảnh
hưởng tới các phiên bản tương lai đã chuẩn bị.

### 3.3. Epic, Oracle Health, MEDITECH, TrakCare — phần công khai và phần không công bố

Cả bốn hệ thống đều vận hành danh mục lâm sàng và bảng giá (charge master, formulary,
dictionary) trong môi trường sản xuất của bệnh viện lớn, và tài liệu đối tác tích hợp công
khai cho thấy chúng có khái niệm phiên bản phần mềm theo đợt phát hành, từ điển tài liệu có
ánh xạ mã chuẩn và quy trình nâng cấp theo gói ưu tiên. Tuy nhiên, không hãng nào trong bốn
hãng công bố công khai mô hình khoảng hiệu lực của từng dòng danh mục, quy tắc chống chồng
lấn hay màn hình so sánh phiên bản; các chi tiết đó nằm trong tài liệu triển khai dành cho
khách hàng. Tài liệu này ghi nhận giới hạn đó, không bịa chi tiết nội bộ, và chỉ dùng hai
nguồn công khai kiểm chứng được — chu kỳ phát hành của NHS England và mô hình hiệu lực theo
ngày của Oracle — làm nền thiết kế, vì cả hai đều là mô hình đã vận hành thật ở quy mô quốc
gia và doanh nghiệp.

## 4. Đối chiếu Việt Nam: VNPT, Viettel, FPT và danh mục dùng chung BHYT

Trang sản phẩm chính thức của VNPT giới thiệu VNPT HIS bao phủ tiếp đón, khám chữa bệnh, viện
phí, dược, thống kê báo cáo và liên thông thanh toán BHYT, tuân thủ Thông tư 54/2017/TT-BYT;
Viettel HIS và FPT.eHospital 2.0 cũng công bố phạm vi tương tự gồm HIS, LIS, RIS-PACS, EMR,
thanh toán và liên thông cổng giám định. Cả ba nhà cung cấp đều không công bố chi tiết mô
hình phiên bản danh mục theo thời gian hiệu lực, nên không khẳng định được họ đã có hay chưa
có tính năng này; điều khẳng định được là bài toán danh mục dùng chung là nghĩa vụ chung của
mọi HIS tại Việt Nam, không phụ thuộc nhà cung cấp.

Phía cơ quan quản lý, BHXH Việt Nam yêu cầu cơ sở khám chữa bệnh cập nhật, điều chỉnh và
chuẩn hóa danh mục sử dụng trong liên thông dữ liệu BHYT — thuốc, vật tư y tế, dịch vụ kỹ
thuật, chẩn đoán — bảo đảm dữ liệu danh mục đúng, đủ, sạch, sống, thống nhất, dùng chung,
đồng bộ giữa phần mềm của cơ sở và dữ liệu gửi lên hệ thống giám định. Hướng dẫn năm 2026
của BHXH đặt mốc thời gian cụ thể: từ mốc đó, hệ thống giám định tự động ngừng hiệu lực các
danh mục mã hóa không đúng quy định và từ chối chi phí của hồ sơ dùng danh mục sai sót. Đây
chính là bằng chứng thực tế rằng danh mục tại Việt Nam đã vận hành theo mốc hiệu lực: trước
mốc thì một bộ mã còn được chấp nhận, sau mốc thì không, và bệnh viện không chuẩn bị phiên
bản đúng hạn sẽ bị từ chối thanh toán chứ không chỉ bị nhắc nhở.

## 5. Pháp lý Việt Nam và quyết định tự chọn

- **Thông tư 13/2025/TT-BYT** về hồ sơ bệnh án điện tử: hồ sơ điện tử có giá trị pháp lý
  tương đương bệnh án giấy, phải bảo đảm toàn vẹn và lưu vết chỉnh sửa. Hệ quả cho danh mục:
  khi hồ sơ đã ký viện dẫn một mã dịch vụ, một giá hay một mã chẩn đoán, hệ thống phải chứng
  minh được giá trị đó tại thời điểm lập hồ sơ; ghi đè danh mục làm mất khả năng chứng minh
  này.
- **Luật Khám bệnh, chữa bệnh số 15/2023/QH15**: hồ sơ bệnh án lập bằng giấy hay bản điện tử
  có giá trị pháp lý như nhau; giá dịch vụ khám chữa bệnh thực hiện theo quy định của cơ
  quan có thẩm quyền và phải công khai. Giá áp dụng cho người bệnh phải là giá có hiệu lực
  tại thời điểm cung cấp dịch vụ, không phải giá hiện hành lúc tra cứu lại.
- **Nghị định 85/2016/NĐ-CP** về bảo đảm an toàn hệ thống thông tin theo cấp độ và khung an
  toàn thông tin đi kèm: thay đổi dữ liệu nền ảnh hưởng thanh toán là thay đổi nhạy cảm, cần
  phân quyền, lưu vết và sẵn sàng phục hồi về trạng thái đúng tại một thời điểm.
- **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15**: dữ liệu sức khỏe là dữ liệu cá nhân nhạy
  cảm; báo cáo chênh lệch phiên bản và nhật ký kích hoạt phiên bản không chứa dữ liệu người
  bệnh, chỉ chứa mã, tên danh mục, giá và người thực hiện, nên không phát sinh nghĩa vụ mới
  ngoài kiểm soát truy cập quản trị thông thường.
- Chuẩn dữ liệu đầu ra phục vụ giám định, thanh toán BHYT theo Quyết định 130/QĐ-BYT và các
  quyết định sửa đổi, bổ sung: dữ liệu gửi giám định phải dùng danh mục dùng chung đúng quy
  định tại thời điểm phát sinh chi phí.

Quyết định tự chọn của senior, ghi tại đây để người dùng đọc trong tài liệu thay vì hỏi lại:
mốc hiệu lực tính theo ngày theo giờ Việt Nam, khoảng hiệu lực là khoảng nửa mở gồm ngày
bắt đầu và không gồm ngày kết thúc, để hai phiên bản kề nhau không bao giờ cùng có hiệu lực
trong một ngày. Sửa hồi tố (đổi giá trị của khoảng đã qua) bị cấm mặc định; chỉ mở cho vai
trò quản trị cao nhất kèm lý do văn bản và phê duyệt hai người theo vòng 65, vì sửa quá khứ
làm thay đổi căn cứ của chứng từ đã chốt. Phiên bản tương lai được chuẩn bị và phê duyệt
trước, hệ thống tự kích hoạt khi tới ngày hiệu lực, không cần người trực nửa đêm.

## 6. Thiết kế đề xuất cho web-base-web

### 6.1. Mô hình dữ liệu

Mỗi hạng mục danh mục tách thành hai lớp. Lớp định danh giữ mã ổn định không bao giờ tái sử
dụng cho hạng mục khác. Lớp phiên bản giữ tên hiển thị, đơn giá, mã BHYT, tỷ lệ tự trả, nhóm
phí và các thuộc tính thanh toán, kèm ngày bắt đầu hiệu lực, ngày kết thúc hiệu lực (để
trống nghĩa là đang có hiệu lực vô hạn), số thứ tự phiên bản, nguồn gốc (văn bản ban hành,
đợt danh mục dùng chung), người tạo, người phê duyệt và trạng thái phiên bản: nháp, đã phê
duyệt chờ hiệu lực, đang có hiệu lực, đã hết hiệu lực, đã hủy. Ràng buộc cứng ở tầng dữ liệu:
hai phiên bản đã phê duyệt của cùng một hạng mục không được chồng lấn khoảng hiệu lực; không
được để khoảng trống giữa hai phiên bản kề nhau trừ khi hạng mục được khai báo ngừng áp dụng
có chủ đích; phiên bản đang có hiệu lực và đã hết hiệu lực không sửa trực tiếp được.

### 6.2. Luồng nghiệp vụ

1. **Chuẩn bị phiên bản tương lai:** quản trị viên tạo phiên bản nháp với ngày hiệu lực trong
   tương lai, nhập hoặc nhập Excel theo cơ chế vòng 61, hệ thống kiểm tra chồng lấn, khoảng
   trống, mã BHYT thiếu và giá thay đổi bất thường trước khi cho gửi phê duyệt.
2. **So sánh chênh lệch:** trước khi phê duyệt, màn hình chênh lệch liệt kê từng hạng mục
   thêm mới, ngừng áp dụng, đổi giá (giá cũ, giá mới, tỷ lệ thay đổi), đổi mã BHYT và đổi
   thuộc tính thanh toán so với phiên bản đang có hiệu lực; người phê duyệt ký trên đúng bản
   chênh lệch đó.
3. **Phê duyệt hai người:** người tạo không tự phê duyệt, áp dụng nguyên tắc vòng 65 cho mọi
   phiên bản chạm tới giá hoặc mã BHYT.
4. **Kích hoạt đúng mốc:** tới ngày hiệu lực, hệ thống tự chuyển phiên bản chờ thành đang có
   hiệu lực và đóng khoảng của phiên bản trước; nhật ký kích hoạt ghi thời điểm, phiên bản
   và kết quả kiểm tra sau kích hoạt. Kích hoạt thất bại phải báo động ngay trong ngày, không
   âm thầm chạy tiếp bằng giá cũ.
5. **Tra cứu tại thời điểm:** mọi màn hình danh mục có ô chọn ngày tra cứu; mặc định là hôm
   nay, chọn ngày quá khứ thì hiện đúng phiên bản có hiệu lực ngày đó kèm nhãn chỉ đọc, chọn
   ngày tương lai thì hiện phiên bản đã phê duyệt chờ hiệu lực nếu có.
6. **Sửa hồi tố có kiểm soát:** chỉ vai trò cao nhất, bắt buộc lý do, phê duyệt hai người,
   và hệ thống liệt kê số chứng từ đã chốt nằm trong khoảng bị sửa để phòng tài chính biết
   trước khi quyết định; mặc định là không sửa quá khứ mà tạo phiên bản đính chính từ ngày
   hiện tại.
7. **Cảnh báo sắp hết hiệu lực và phiên bản cũ:** danh sách hạng mục sắp hết hiệu lực trong
   30 ngày, đợt danh mục dùng chung đang áp dụng cũ hơn đợt mới nhất đã nhận, và hạng mục
   đang có hiệu lực nhưng chưa có mã BHYT.

### 6.3. Giao diện mẫu 3

Giữ nguyên mẫu 3: thanh trên xanh `#003087`, menu ngang, không thanh bên, nội dung toàn màn
hình, nền trắng trong, một xanh duy nhất cho tiêu đề, liên kết và nút chính. Bảng phiên bản
là bảng dày toàn chiều rộng với cột mã, tên, giá, mã BHYT, khoảng hiệu lực và trạng thái
phiên bản ghi bằng chữ đầy đủ (Nháp, Chờ hiệu lực, Đang có hiệu lực, Đã hết hiệu lực), không dựa riêng vào màu để phân biệt trạng thái. Dòng thời gian phiên bản của một hạng mục hiển thị
dạng bảng xếp theo ngày hiệu lực, không dùng biểu đồ màu mè. Mọi nhãn, thông báo và báo cáo
chênh lệch dùng tiếng Việt có dấu đầy đủ. Trên màn hình hẹp, bảng cuộn ngang trong khung của
nó, trang không tràn ngang.

## 7. Đề xuất ưu tiên đo được

### P0 — chặn sai giá và mất dấu quá khứ

- Thêm lớp phiên bản với khoảng hiệu lực cho danh mục thu phí và danh mục thuốc; ràng buộc
  không chồng lấn và không khoảng trống được kiểm tra ở tầng dữ liệu. Đo bằng kiểm thử tự
  động: 100% trường hợp chồng lấn bị chặn, 0 phiên bản đã phê duyệt chồng lấn trong dữ liệu
  thật sau khi chuyển đổi.
- Chuẩn bị và tự kích hoạt phiên bản tương lai. Đo bằng: 100% đợt đổi giá theo quyết định
  được chuẩn bị trước ngày hiệu lực ít nhất ba ngày làm việc trong quý đầu vận hành; 0 lần
  phải sửa giá thủ công đúng ngày hiệu lực.
- Tra cứu tại thời điểm cho hai danh mục trên. Đo bằng: chọn bất kỳ ngày nào trong 24 tháng
  gần nhất, hệ thống trả đúng phiên bản có hiệu lực ngày đó trong dưới hai giây với danh mục
  mười nghìn hạng mục.

### P1 — kiểm soát chất lượng trước khi áp dụng

- Màn hình so sánh chênh lệch và phê duyệt hai người cho phiên bản chạm giá hoặc mã BHYT. Đo
  bằng: 100% phiên bản đã kích hoạt có bản chênh lệch đã được người thứ hai phê duyệt; tỷ lệ
  phiên bản bị trả lại sau phê duyệt dưới 10% sau quý đầu.
- Cảnh báo sắp hết hiệu lực 30 ngày và đợt danh mục dùng chung đã cũ. Đo bằng: 0 hạng mục
  hết hiệu lực bất ngờ không có cảnh báo trước; báo cáo quá hạn cập nhật danh mục dùng chung
  bằng 0 tại mỗi kỳ quyết toán BHYT.
- Nhật ký kích hoạt và báo cáo sau kích hoạt gửi phòng tài chính, phòng kế hoạch tổng hợp
  trong một ngày làm việc kể từ ngày hiệu lực.

### P2 — mở rộng và tối ưu

- Mở rộng mô hình phiên bản cho từ điển, nhóm thu phí và cấu hình toàn cục có tính thời điểm.
- Mô phỏng tác động doanh thu của phiên bản giá mới dựa trên sản lượng kỳ trước, chỉ đọc,
  không chứa dữ liệu người bệnh.
- Đồng bộ tự động đợt danh mục dùng chung khi cơ quan ban hành công bố kênh dữ liệu chính
  thức; trước đó nhập theo quy trình vòng 61 có kiểm tra chênh lệch.

## 8. Nguồn trích dẫn

Hạng A:

- NHS England, khảo sát chu kỳ phát hành dm+d và SNOMED CT UK Drug Extension (dm+d hằng tuần,
  bản mở rộng thuốc bốn tuần một lần, yêu cầu cập nhật và độ cũ tối đa của phiên bản):
  https://digital.nhs.uk/services/terminology-and-classifications/uk-medicines-terminology-futures/changes-to-digital-terminologies/survey-dm-d-and-snomed-ct-uk-drug-extension-release-cycles
- NHS England, cập nhật mô hình SNOMED CT UK Drug Extension theo giai đoạn, tệp thử nghiệm
  trước khi có hiệu lực, số phiên bản phát hành:
  https://digital.nhs.uk/services/terminology-and-classifications/uk-medicines-terminology-futures/changes-to-digital-terminologies/updating-the-snomed-ct-uk-drug-extension-model
- NHS England, ngày bắt đầu và ngày kết thúc quyết định trạng thái hoạt động của ánh xạ dm+d:
  https://digital.nhs.uk/services/terminology-and-classifications/uk-medicines-terminology-futures/changes-to-digital-terminologies/addition-of-gtins-to-snomed-ct-uk-drug-extension
- Oracle, dữ liệu hiệu lực theo ngày: khoảng liên tục không khoảng trống, sửa lịch sử, giữ
  hay thay thế bản ghi tương lai:
  https://docs.oracle.com/en/cloud/saas/human-resources/fahdl/options-for-updating-date-effective-objects-with-future-dated.html
- Oracle, ngày hiệu lực của dòng bảng giá và ngăn chồng lấn khoảng hiệu lực:
  https://docs.oracle.com/cd/G30554_01/books/PriceAdm/c-About-Effective-Dates-for-Pricing-Line-Items-su1024283.html
- Oracle, ngày bắt đầu và ngày kết thúc của danh mục quyết định trạng thái đang hoạt động,
  sắp có hiệu lực, đã hết hiệu lực:
  https://docs.oracle.com/en/cloud/saas/financials/26c/faitx/date-enablement-for-catalogs-and-categories.html
- BHXH Việt Nam, hướng dẫn cập nhật, điều chỉnh, chuẩn hóa danh mục liên thông BHYT đúng, đủ,
  sạch, sống, thống nhất, dùng chung:
  https://luatvietnam.vn/y-te/cong-van-3055-bhxh-ttks-2026-huong-dan-cap-nhat-dieu-chinh-du-lieu-thanh-toan-chi-phi-kham-chua-benh-bhyt-443998-d6.html
- BHXH Việt Nam, mốc ngừng hiệu lực danh mục mã hóa không đúng quy định và từ chối chi phí:
  https://www.justepslegal.com/cong-van-2046-bhxh-ttks-2026-chan-chinh-ma-hoa-danh-muc-dung-chung-lien-thong-du-lieu-kcb-bhyt
- VNPT, trang sản phẩm y tế số và VNPT HIS:
  https://vnptit.vn/en/products/health

Hạng B:

- Tài liệu đối tác tích hợp MEDITECH Expanse, phiên bản theo gói phát hành và từ điển tài
  liệu có ánh xạ mã chuẩn: https://docs.ambient.commure.com/ehr-integrations/meditech-expanse-integration
- VNPT, lộ trình triển khai bệnh án điện tử và chuẩn hóa danh mục dùng chung giữa HIS, EMR,
  LIS, RIS-PACS: https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html

Hạng C:

- Tổng quan hệ thống thông tin bệnh viện gồm Epic, Oracle Health, MEDITECH Expanse và
  InterSystems TrakCare, chỉ dùng làm gợi ý kiểm chứng phạm vi:
  https://www.surgeryplanet.com/blog/top-10-hospital-information-systems-features-benefits-and-comparison/
- Giới thiệu FPT.eHospital 2.0 và phạm vi tuân thủ quy định Bộ Y tế, BHYT:
  https://bambuup.com/opportunities/fpt-ehospital-2-0/

## 9. Phê duyệt cấu trúc của senior

Senior tự phê duyệt (senior tự phê duyệt) cấu trúc nghiên cứu và thiết kế vòng 75 như sau: chủ đề phiên bản danh
mục theo thời gian hiệu lực là khoảng trống thật của cổng, chưa trùng vòng 54–74, và là điều
kiện để bệnh viện chứng minh giá, mã BHYT tại thời điểm phát sinh khi giám định hỏi lại.
Thiết kế giữ mẫu 3 trắng trong, một xanh `#003087`, menu ngang, không thanh bên, toàn màn
hình; không thêm màu trang trí, không biểu đồ màu mè, trạng thái ghi bằng chữ. Thứ tự triển
khai bắt buộc P0 trước P1 trước P2; không triển khai giao diện khi tầng dữ liệu chưa chặn
được chồng lấn khoảng hiệu lực. Sửa hồi tố mặc định bị cấm, chỉ mở có kiểm soát như mục 6.2.
Quyết định này là phê duyệt cấu trúc của senior trong phạm vi nghiên cứu; việc triển khai
thật thuộc các vòng phát triển sau và phải qua kiểm tra trực tiếp trên web thật trước khi
báo cáo hoàn thành.
