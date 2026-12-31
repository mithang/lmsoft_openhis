# Nghiên cứu vòng 91 — web-base-web: quản trị sao lưu, khôi phục toàn hệ thống HIS và diễn tập khôi phục theo RPO/RTO

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 91 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không chạy sao lưu hay khôi phục thật
> và không thay quyết định của bệnh viện thật về hạ tầng sao lưu, điểm đặt bản sao ngoài cơ sở
> hay mức RPO/RTO cam kết trong hợp đồng.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, tài khoản, vai trò, phân quyền, danh mục; vòng này đặt sổ quản trị sao lưu/khôi phục tại đây vì nó dùng chung danh mục cơ sở, ứng dụng và người chịu trách nhiệm, còn việc chạy sao lưu thật thuộc hạ tầng và đội vận hành |
| Nền mã nguồn | `f18e9876e` |
| Nhánh nghiên cứu | `dot-r91-baseweb-research` (worktree `~/workspace/wt-r91-research`) |
| Chủ đề vòng này | Quản trị sao lưu, khôi phục toàn hệ thống HIS và diễn tập khôi phục theo RPO/RTO (backup and disaster-recovery governance): phân tầng hệ thống theo mức thiết yếu; chính sách sao lưu 3-2-1-1-0 với bản sao bất biến hoặc tách mạng; mã hóa và quản lý khóa tách khỏi hệ thống chính; sổ đăng ký bản sao lưu và điểm khôi phục chứng minh được; kiểm chứng toàn vẹn; diễn tập khôi phục mẫu hằng tháng, khôi phục toàn phần tầng cốt lõi hằng quý và diễn tập toàn viện hằng năm; biên bản diễn tập đo RPO/RTO thực đạt; phê duyệt hai người trước khi khôi phục ghi đè sản xuất; đối soát dữ liệu phát sinh trong thời gian gián đoạn sau khôi phục |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–90. Đã đối chiếu danh sách chủ đề tiền nhiệm trong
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
đào tạo giả lập, vận hành liên tục khi HIS gián đoạn, quản trị hệ thống trí tuệ nhân tạo, vòng
đời trang thiết bị y tế và tài sản. Các vòng đó trả lời ai được vào hệ thống, dữ liệu nền đúng
chưa, hệ thống sập thì khám chữa bệnh tiếp thế nào. Vòng 91 trả lời câu hỏi khác: nếu máy chủ
chính mất toàn bộ dữ liệu lúc 02:00, bản sao nào còn nguyên vẹn, điểm khôi phục gần nhất cách
thời điểm sự cố bao lâu, khôi phục tới lúc bác sĩ mở lại được hồ sơ người bệnh mất bao lâu, và
lần diễn tập gần nhất chứng minh hai con số đó là khi nào.

Cần phân biệt rõ với các vòng gần nhất, vì đây là chủ đề dễ bị coi là đã làm. Sao lưu và khôi
phục cấu hình quản trị vòng 63 chỉ thiết kế gói bản chụp cấu hình — danh mục, từ điển, cấu hình
toàn cục — để quay lại trạng thái cấu hình tốt mà không khôi phục cả cơ sở dữ liệu; vòng 91 quản
trị lớp toàn hệ thống mà vòng 63 đã nêu là việc của hạ tầng: cơ sở dữ liệu giao dịch, hồ sơ bệnh
án điện tử, tệp đính kèm, ảnh chẩn đoán, nhật ký giao dịch và khóa mã hóa. Ứng phó sự cố an ninh
mạng vòng 79 quản trị quy trình khi sự cố xảy ra; vòng này chuẩn bị và chứng minh khả năng khôi
phục trước sự cố. Vận hành liên tục khi HIS gián đoạn vòng 88 giữ khám chữa bệnh chạy trong lúc
hệ thống chưa trở lại, gồm chế độ chỉ đọc và nhập bù đối soát; vòng này đo và rút ngắn chính thời
gian chưa trở lại đó. Giám sát sức khỏe vận hành vòng 85 cảnh báo dịch vụ đang sống hay chết;
vòng này cảnh báo bản sao lưu có khôi phục được hay không, một trạng thái không nhìn thấy từ
màn hình giám sát thông thường. Môi trường đào tạo giả lập vòng 87 là nơi người dùng luyện tập;
môi trường diễn tập khôi phục vòng này là nơi khôi phục bản sao thật vào hạ tầng tách biệt để đo
thời gian, hai môi trường không dùng chung dữ liệu.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — cơ quan nhà nước, tổ chức quốc tế và tài liệu chính thức của hãng: hướng dẫn
  Data Security and Protection Toolkit (DSPT) của NHS England theo khung Cyber Assessment
  Framework, nguyên tắc B5 về mạng và hệ thống có khả năng chống chịu; tài liệu Oracle Health
  724Access Disaster Recovery trên wiki.cerner.com; tài liệu nền tảng InterSystems IRIS về sao
  lưu, nhật ký giao dịch và khôi phục tại docs.intersystems.com; Nghị định 85/2016/NĐ-CP về bảo
  đảm an toàn hệ thống thông tin theo cấp độ và Thông tư 12/2022/TT-BTTTT hướng dẫn chi tiết.
  Dùng để khẳng định nghĩa vụ và cấu trúc quản trị, không suy diễn màn hình không công bố.
- **Hạng B** — nhà cung cấp vận hành thật và đối tác triển khai công bố chính thức: Veeam về bảo
  vệ môi trường Epic gồm cơ sở dữ liệu InterSystems IRIS, bản sao bất biến và khôi phục diễn tập
  sang hạ tầng riêng; bài viết kỹ thuật của Oracle về danh mục kiểm tra sẵn sàng khôi phục cơ sở
  dữ liệu; tài liệu kỹ thuật HPE về chứng nhận lưu trữ cho MEDITECH với Integrated Serverless
  Backup (ISB) và Integrated Disaster Recovery (IDR); BridgeHead về bảo vệ dữ liệu MEDITECH
  Expanse; VNPT về hạ tầng số bệnh viện; Viettel IDC về dịch vụ Cloud Backup cho y tế gồm
  Immutable Backup. Dùng cho cách hệ thống thật tổ chức sao lưu và diễn tập.
- **Hạng C** — phân tích thứ cấp, bài tổng hợp thương mại và trang tư vấn pháp lý: bài tổng hợp
  sao lưu bệnh án điện tử của MyHospital và NextX, các bài giải thích quy tắc 3-2-1-1-0 dẫn CISA
  và NIST, phân tích Thông tư 13/2025/TT-BYT và Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 của đơn
  vị tư vấn. Chỉ dùng làm gợi ý kiểm chứng; mọi con số, mốc thời gian và điều khoản chỉ thấy ở
  hạng C đều ghi rõ là chưa xác minh văn bản gốc, không bịa thành khẳng định.

Giới hạn trung thực xuyên suốt: Epic, MEDITECH và TrakCare không công bố công khai sổ quản trị
sao lưu dành cho bệnh viện tự vận hành trong các nguồn tra cứu được ở vòng này; bằng chứng Epic
đến từ đối tác bảo vệ dữ liệu, bằng chứng TrakCare đến từ tài liệu nền tảng IRIS chứ không phải
tài liệu riêng của TrakCare, và nguồn Viettel công khai tìm được là dịch vụ sao lưu đám mây của
Viettel IDC chứ không phải cơ chế sao lưu bên trong Viettel HIS — vòng này ghi rõ các giới hạn
đó thay vì suy diễn tính năng từ tài liệu tiếp thị. Nghiên cứu này không khẳng định OpenHIS hiện
đang có bản sao lưu nào khôi phục được, vì vòng này không kiểm tra hạ tầng thật; nó thiết kế lớp
quản trị còn thiếu để bệnh viện tự chứng minh điều đó bằng diễn tập.

## 2. Hệ thống quốc tế thật: sao lưu thành công chưa phải khôi phục được

### 2.1 NHS và DSPT: bản sao lưu phải truy cập được, được bảo vệ và đã kiểm thử

Khung DSPT của NHS England, căn theo Cyber Assessment Framework, đặt kết quả B5.c về sao lưu ở
mức kỳ vọng "Achieved" — mức cao nhất trong ba mức của khung — với nội dung cốt lõi: tổ chức giữ
bản sao lưu hiện hành, truy cập được và được bảo vệ của dữ liệu cần để khôi phục vận hành chức
năng thiết yếu. Kết quả B5.a yêu cầu tổ chức biết mọi hệ thống cần để khôi phục, hiểu thứ tự đưa
hệ thống trở lại theo quan hệ phụ thuộc, và có kế hoạch liên tục vận hành cùng khôi phục sau thảm
họa. Bài học áp dụng: sổ quản trị sao lưu phải bắt đầu từ danh mục hệ thống thiết yếu và thứ tự
khôi phục, không bắt đầu từ lịch chạy tác vụ sao lưu; một tác vụ chạy xanh trên hệ thống không
ai xếp vào thứ tự khôi phục là bằng chứng giả.

### 2.2 Oracle Health: khôi phục là một sản phẩm có cam kết thời gian, không phải hy vọng

Oracle Health công bố 724Access Disaster Recovery như một sản phẩm riêng: nhân bản mã nguồn và
cấu hình Millennium Platform sang trung tâm dữ liệu thứ hai, cho khả năng đọc ghi đầy đủ chức
năng cốt lõi khi thảm họa, và môi trường khôi phục thường sẵn sàng trong khoảng một đến hai giờ
với điểm tự host, khoảng sáu giờ với điểm host từ xa. Bài viết kỹ thuật của Oracle về sẵn sàng
khôi phục cơ sở dữ liệu nhấn mạnh cùng một điểm từ phía vận hành: tác vụ sao lưu thành công
không chứng minh cơ sở dữ liệu khôi phục được trong thời gian yêu cầu; danh mục kiểm tra phải
xác nhận điểm khôi phục chứng minh được, chuỗi bản sao đầy đủ và truy cập được, xem trước khôi
phục thành công, khóa mã hóa lấy lại được, hiệu năng khôi phục đã đo so với RTO, khôi phục trên
máy sạch đã kiểm thử và bằng chứng diễn tập còn hiệu lực. Áp dụng cho OpenHIS: mỗi hệ thống
thiết yếu có RTO cam kết bằng số, và trạng thái "sẵn sàng khôi phục" chỉ bật khi đủ bằng chứng
diễn tập còn hạn, không bật theo trạng thái tác vụ sao lưu gần nhất.

### 2.3 Epic qua đối tác bảo vệ dữ liệu: bản chụp nhất quán ứng dụng và bản sao bất biến

Epic không công bố tài liệu sao lưu chi tiết; bằng chứng hạng B từ Veeam mô tả môi trường Epic
thật: cơ sở dữ liệu vận hành InterSystems IRIS được bảo vệ bằng bản chụp lưu trữ có điều phối
nhận biết ứng dụng, đóng băng ngắn để bản sao nhất quán ở mức ứng dụng; bản sao nằm trong kho
lưu trữ bất biến không sửa xóa được kể cả khi kẻ tấn công chiếm được hệ thống chính; khôi phục có
thể đích tới vị trí khác sản xuất để diễn tập trên hạ tầng riêng và kiểm chứng trước khi cần
thật, và các tầng máy ảo xung quanh được khôi phục theo trình tự đã ghi và đã kiểm thử. Ba mẫu
rút ra: sao lưu phải nhất quán ở mức ứng dụng chứ không chỉ sao chép tệp; ít nhất một bản sao
phải bất biến trước tài khoản quản trị bị chiếm; diễn tập khôi phục sang hạ tầng tách biệt là
một phần của thiết kế, không phải việc làm thêm khi rảnh.

### 2.4 MEDITECH: sao lưu tích hợp theo điểm thời gian và bản sao khôi phục nhanh tại chỗ

Tài liệu kỹ thuật HPE về MEDITECH mô tả hai cơ chế tích hợp sẵn: ISB tạo bản sao nhất quán theo
điểm thời gian của cơ sở dữ liệu MEDITECH rồi ghi ra thiết bị sao lưu để giữ lâu dài và đưa ra
ngoài cơ sở, còn IDR giữ bản sao ngay trên hệ thống lưu trữ để khôi phục tức thời, trong kiểm
thử chứng nhận được tạo mỗi sáu giờ và giữ bốn thế hệ trong hai mươi bốn giờ, khoảng tối thiểu
một giờ. BridgeHead, đối tác bảo vệ dữ liệu lâu năm của MEDITECH, đo bảo vệ dữ liệu bằng đúng hai
chỉ số RPO — điểm sao lưu gần nhất khôi phục được — và RTO — thời gian đưa bản sao trở lại trạng
thái vận hành. Mẫu rút ra: hai lớp bản sao phục vụ hai mục đích khác nhau, bản sao nhanh tại chỗ
cho sự cố nhỏ và bản sao bền ngoài cơ sở cho thảm họa; gộp hai lớp thành một lịch sao lưu duy
nhất sẽ làm một trong hai mục đích không đạt.

### 2.5 TrakCare qua nền tảng InterSystems IRIS: bản sao lưu cộng nhật ký mới thành khôi phục

Tài liệu chính thức của InterSystems, nền tảng chạy dưới TrakCare, khẳng định thực hành tốt nhất
là khôi phục mọi bản sao lưu sản xuất sang máy chủ thay thế và kiểm chứng toàn vẹn cấu trúc cơ
sở dữ liệu đã khôi phục; đồng thời bản sao lưu đơn độc không đủ, phải áp thêm tệp nhật ký giao
dịch để đưa dữ liệu tới thời điểm sự cố và hoàn nguyên giao dịch chưa cam kết, và phương tiện sao
lưu phải định kỳ chuyển tới nơi an toàn ngoài cơ sở. Đây là giới hạn hạng A cho nền tảng, không
phải khẳng định về màn hình của TrakCare. Mẫu rút ra cho OpenHIS trên SQL Server tương đương về
nguyên tắc: chuỗi khôi phục gồm bản sao đầy đủ, bản sao nhật ký giao dịch và thứ tự áp dụng; sổ
quản trị phải theo dõi cả chuỗi, vì thiếu một đoạn nhật ký là điểm khôi phục lùi về trước đó mà
không ai báo.

### 2.6 Chuẩn chung 3-2-1-1-0 và kiểm thử khôi phục

Các bài tổng hợp hạng C dẫn hướng dẫn chống mã độc tống tiền của CISA và NIST SP 800-209 thống
nhất một khung: ba bản sao dữ liệu, trên hai loại phương tiện, một bản ngoài cơ sở, cộng một bản
ngoài mạng hoặc bất biến mà thông tin xác thực bị đánh cắp không xóa được, và số 0 là không lỗi
khi kiểm chứng khôi phục. CISA khuyến nghị bản sao ngoài mạng, mã hóa, và kiểm thử định kỳ khả
năng khôi phục toàn phần lẫn từng phần, gồm khả năng quay lui ít nhất bảy ngày vì mã độc thường
nằm im nhiều ngày trước khi lộ diện. Khung này là quy ước thực hành, không phải chuẩn bắt buộc;
vòng 91 tự chọn áp dụng nó làm chính sách mặc định và ghi rõ đó là quyết định tự chọn.

## 3. Hệ thống Việt Nam thật: hạ tầng sao lưu được công bố, sổ quản trị diễn tập thì chưa

VNPT công bố hạ tầng số bệnh viện gồm máy chủ và hệ thống lưu trữ tích hợp cơ chế sao lưu, dự
phòng và phục hồi dữ liệu khi sự cố, đặt tại trung tâm dữ liệu tại chỗ hoặc đám mây, làm nền cho
HIS, LIS, RIS/PACS và EMR. Viettel IDC công bố Cloud Backup cho y tế: sao lưu tự động theo lịch,
nhiều điểm phục hồi, mã hóa đầu cuối AES-256 và đường truyền SSL, Immutable Backup trên lưu trữ
đối tượng để chống mã độc tống tiền, khôi phục mức ứng dụng cho SQL Server và Oracle, giao diện
quản trị tác vụ sao lưu và khôi phục; với bệnh viện lớn, Viettel IDC khuyến nghị kết hợp sao lưu
đám mây với khôi phục sau thảm họa dạng dịch vụ cho HIS, PACS, LIS. FPT công bố hệ sinh thái
FPT.eHospital gồm HIS và EMR triển khai thật tại bệnh viện, nhưng nguồn công khai tra cứu được ở
vòng này không mô tả cơ chế sao lưu hay diễn tập khôi phục của FPT.eHospital, nên không suy diễn.
Điểm chung của thị trường trong nước: nhà cung cấp bán năng lực sao lưu ở tầng hạ tầng và dịch
vụ, còn lớp quản trị phía bệnh viện — phân tầng RPO/RTO, sổ điểm khôi phục, lịch diễn tập, biên
bản đo thời gian thực đạt, phê duyệt khôi phục ghi đè — không thấy công bố như một phân hệ quản
trị trong HIS. Đó chính là khoảng trống vòng 91 thiết kế, và nó không cạnh tranh với dịch vụ sao
lưu của nhà cung cấp nào: sổ quản trị ghi nhận bằng chứng từ bất kỳ hạ tầng sao lưu nào bệnh
viện đang dùng.

## 4. Pháp lý Việt Nam liên quan và quyết định tự chọn đo được

Các nghĩa vụ pháp lý chạm trực tiếp chủ đề này, với mức xác minh ghi rõ từng mục:

- **Thông tư 13/2025/TT-BYT** hướng dẫn triển khai hồ sơ bệnh án điện tử, ban hành 06/06/2025,
  hiệu lực từ 21/07/2025, thay thế Thông tư 46/2018/TT-BYT. Theo phân tích thứ cấp hạng C chưa
  xác minh văn bản gốc: Điều 2 khoản 1 yêu cầu hạ tầng tối thiểu gồm giải pháp hoặc thiết bị lưu
  trữ dữ liệu, gồm cả lưu trữ dự phòng; Điều 2 khoản 4 yêu cầu sẵn sàng phục hồi dữ liệu và truy
  xuất hồ sơ khi cần cho điều trị, kiểm tra, thanh tra, nghiên cứu và quản lý y tế; Điều 6 khoản
  3 điểm b yêu cầu ban hành quy chế lập, cập nhật, quản lý, lưu trữ, sử dụng và an toàn thông tin
  đối với hồ sơ bệnh án điện tử. Ba yêu cầu này là căn cứ pháp lý trực tiếp nhất cho sổ quản trị
  sao lưu: có lưu trữ dự phòng chưa đủ, phải sẵn sàng phục hồi, và phải có quy chế bằng văn bản.
- **Nghị định 85/2016/NĐ-CP** về bảo đảm an toàn hệ thống thông tin theo cấp độ: Điều 19 khoản 2
  quy định phương án bảo đảm an toàn hệ thống thông tin gồm bảy nhóm nội dung, trong đó điểm e
  là "Dự phòng, ứng cứu sự cố, khôi phục sau thảm họa". **Thông tư 12/2022/TT-BTTTT** hướng dẫn
  chi tiết nghị định này có yêu cầu phương án quản lý sao lưu dự phòng tập trung ở các cấp độ
  tương ứng. Hệ thống HIS của bệnh viện thuộc phạm vi phân cấp độ nào là quyết định của cơ quan
  chủ quản, vòng này không tự xếp cấp; nhưng dù ở cấp độ nào, nội dung dự phòng và khôi phục sau
  thảm họa cũng phải có trong hồ sơ phương án an toàn.
- **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15**, hiệu lực từ 01/01/2026: dữ liệu sức khỏe và tình
  trạng y tế là dữ liệu cá nhân nhạy cảm. Theo phân tích thứ cấp hạng C chưa xác minh văn bản
  gốc, khoản 2 Điều 27 yêu cầu giải pháp khôi phục dữ liệu cá nhân khi bị mất chỉ nêu riêng cho
  tổ chức hoạt động thông tin tín dụng, nên không suy rộng thành nghĩa vụ sao lưu chung cho bệnh
  viện; ngược lại khoản 3 Điều 14 yêu cầu xóa, hủy dữ liệu bằng biện pháp an toàn, ngăn khôi
  phục trái phép dữ liệu đã xóa — điều này tạo căng thẳng thật với bản sao lưu giữ lâu: dữ liệu
  đã xóa hợp lệ trên hệ thống chính vẫn nằm trong bản sao lưu cũ, nên chính sách giữ bản sao
  phải có thời hạn và quy trình xử lý khi khôi phục làm sống lại dữ liệu đã xóa.
- Pháp luật Việt Nam hiện không quy định một chu kỳ sao lưu hay một mức RPO/RTO cụ thể cho bệnh
  viện trong các nguồn tra cứu được ở vòng này. Mọi con số dưới đây là quyết định tự chọn của
  senior để đo được khi triển khai, không phải quy định pháp luật, và bệnh viện thật phải phê
  duyệt lại theo quy mô, hạ tầng và hợp đồng của mình trước khi cam kết.

Quyết định tự chọn đo được:

1. **Phân tầng hệ thống thiết yếu, mỗi tầng một cặp RPO/RTO.** Tầng 0 lâm sàng cốt lõi — HIS,
   EMR, cơ sở dữ liệu giao dịch, xác thực đăng nhập: RPO tối đa 15 phút, RTO tối đa 4 giờ. Tầng 1
   cận lâm sàng và vận hành — LIS, RIS/PACS, dược, viện phí, BHYT: RPO tối đa 1 giờ, RTO tối đa
   8 giờ. Tầng 2 hỗ trợ — báo cáo tổng hợp, kho dữ liệu phân tích, tệp hành chính: RPO tối đa
   24 giờ, RTO tối đa 72 giờ. Mốc RTO đo từ lúc tuyên bố sự cố tới lúc người dùng lâm sàng mở
   được hồ sơ người bệnh trên hệ thống đã khôi phục, không đo tới lúc tác vụ khôi phục chạy xong.
2. **Chính sách 3-2-1-1-0 cho tầng 0 và tầng 1.** Ba bản sao gồm bản vận hành, hai loại phương
   tiện khác nhau, một bản ngoài cơ sở, một bản bất biến hoặc tách mạng giữ tối thiểu 30 ngày,
   và kiểm chứng khôi phục không lỗi. Thông tin xác thực của kho bản sao bất biến phải tách khỏi
   miền quản trị của hệ thống chính; kiểm thử bằng tài khoản quản trị miền chính phải thất bại
   khi thử xóa bản sao bất biến, và kết quả kiểm thử đó ghi vào biên bản.
3. **Giữ bản sao theo thế hệ.** Bản sao hằng ngày giữ 14 ngày, hằng tuần giữ 8 tuần, hằng tháng
   giữ 12 tháng cho tầng 0 và tầng 1; khả năng quay lui tối thiểu 7 ngày luôn sẵn sàng cho kịch
   bản mã độc nằm im. Hết thời hạn giữ, bản sao bị hủy theo quy trình có ghi vết, không giữ vô
   hạn vì căng thẳng với nghĩa vụ xóa dữ liệu cá nhân nêu trên.
4. **Mã hóa và khóa tách biệt.** Mọi bản sao ngoài cơ sở mã hóa AES-256 khi lưu và mã hóa đường
   truyền khi chuyển; khóa mã hóa lưu tách khỏi hệ thống được sao lưu, có ít nhất hai người giữ
   phần khóa hoặc quy trình khôi phục khóa đã diễn tập. Khôi phục thất bại vì mất khóa được tính
   là diễn tập không đạt, không tính là sự cố ngoài ý muốn.
5. **Diễn tập theo lịch cố định, quá hạn là cảnh báo đỏ.** Khôi phục mẫu từng phần hằng tháng;
   khôi phục toàn phần tầng 0 vào hạ tầng tách biệt hằng quý; diễn tập toàn viện gồm thứ tự khôi
   phục đa hệ thống và đối soát nhập bù hằng năm. Diễn tập quá hạn hơn 30 ngày so với lịch thì hệ
   thống tương ứng mất trạng thái sẵn sàng khôi phục trên màn hình tổng quan.
6. **Tiêu chí đạt của một lần diễn tập.** Khôi phục đúng điểm khôi phục đã chọn; kiểm chứng toàn
   vẹn cấu trúc cơ sở dữ liệu đạt; số dòng các bảng trọng yếu khớp sổ điểm khôi phục; đăng nhập
   được bằng tài khoản kiểm thử; mở được hồ sơ người bệnh mẫu và một chỉ định mẫu; RPO và RTO
   thực đạt đo bằng đồng hồ ghi trong biên bản và không vượt cam kết của tầng. Thiếu bất kỳ tiêu
   chí nào là không đạt, kèm việc khắc phục có người chịu trách nhiệm và hạn xử lý.
7. **Khôi phục ghi đè sản xuất cần phê duyệt hai người.** Người đề xuất và người phê duyệt khác
   nhau, ghi rõ điểm khôi phục chọn, dữ liệu dự kiến mất theo RPO thực tế và kế hoạch nhập bù;
   khôi phục vào môi trường diễn tập tách biệt không cần phê duyệt hai người nhưng vẫn ghi vết.
8. **Cảnh báo theo cửa sổ RPO, không theo lịch tác vụ.** Nếu điểm khôi phục chứng minh được gần
   nhất của một hệ thống tầng 0 cũ hơn 15 phút, hoặc chuỗi nhật ký giao dịch đứt đoạn, hệ thống
   báo đỏ ngay cả khi tác vụ sao lưu gần nhất báo thành công.

## 5. Hiện trạng thật của web-base-web đối với chủ đề này

Đọc mã nguồn tại nền `f18e9876e`: cổng có các trang cơ sở, ứng dụng, từ điển, cấu hình toàn cục,
danh mục thuốc, danh mục thu phí và quản trị người dùng, nhưng chưa có màn hình sổ quản trị sao
lưu và khôi phục toàn hệ thống, chưa có danh mục hệ thống thiết yếu kèm phân tầng RPO/RTO, chưa
có sổ đăng ký bản sao lưu và điểm khôi phục chứng minh được, chưa có lịch diễn tập khôi phục và
biên bản đo RPO/RTO thực đạt, chưa có cờ bản sao bất biến hay tách mạng kèm hạn giữ, chưa có quy
trình phê duyệt hai người cho khôi phục ghi đè sản xuất, và chưa có cảnh báo khi điểm khôi phục
gần nhất vượt cửa sổ RPO. Tìm trong `src/app` không thấy trang sao lưu hay diễn tập khôi phục;
mục `phuc-hoi` hiện có là khôi phục khoản thu và phân loại phí nghiệp vụ, không phải khôi phục hệ
thống. Vì vậy vòng 91 thiết kế lớp quản trị còn thiếu, không giả định đã có, và không khẳng định
gì về hạ tầng sao lưu thật đang chạy phía sau cổng demo.

## 6. Thiết kế đề xuất theo mẫu 3: bốn màn hình, bảng và chữ trước

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, một màu xanh duy nhất, bảng và chữ
trước, trạng thái ghi bằng chữ đầy đủ chứ không dựa riêng vào màu, tiếng Việt có dấu đầy đủ.
Bốn màn hình đề xuất, đều là bảng toàn màn hình có bộ lọc theo tầng, cơ sở và trạng thái:

1. **Tổng quan sẵn sàng khôi phục.** Một dòng cho mỗi hệ thống thiết yếu: tầng, RPO và RTO cam
   kết, điểm khôi phục chứng minh được gần nhất và tuổi của nó, lần diễn tập gần nhất và kết quả
   đạt hay không đạt, ngày diễn tập tiếp theo, trạng thái sẵn sàng khôi phục ghi bằng chữ: "Sẵn
   sàng", "Chưa diễn tập", "Diễn tập quá hạn", "Điểm khôi phục vượt cửa sổ RPO", "Chuỗi nhật ký
   đứt đoạn". Dòng cảnh báo đầy đủ câu, ví dụ: "Hệ thống HIS tầng 0 — điểm khôi phục gần nhất
   cách đây 52 phút, vượt RPO cam kết 15 phút".
2. **Sổ đăng ký bản sao lưu và điểm khôi phục.** Mỗi dòng một điểm khôi phục: hệ thống, thời điểm
   dữ liệu, loại bản sao (đầy đủ, nhật ký giao dịch, bản chụp), vị trí lưu (tại chỗ, ngoài cơ sở,
   bất biến hoặc tách mạng), hạn giữ, trạng thái mã hóa, kết quả kiểm chứng toàn vẹn gần nhất và
   chuỗi phụ thuộc tới bản sao đầy đủ gốc. Điểm khôi phục không chứng minh được chuỗi đầy đủ thì
   ghi "Chưa chứng minh được", không hiển thị như điểm khôi phục dùng được.
3. **Lịch diễn tập và biên bản diễn tập.** Lịch theo tháng, quý, năm cho từng hệ thống; mỗi lần
   diễn tập một biên bản: kịch bản, điểm khôi phục đã chọn, giờ bắt đầu và giờ người dùng mẫu mở
   được hồ sơ, RPO và RTO thực đạt so với cam kết, từng tiêu chí đạt hay không đạt, việc khắc
   phục kèm người chịu trách nhiệm và hạn xử lý, người thực hiện và người chứng kiến. Biên bản
   không đạt vẫn giữ nguyên, không sửa thành đạt sau khi khắc phục; lần diễn tập lại là biên bản
   mới liên kết tới biên bản cũ.
4. **Phê duyệt khôi phục và đối soát sau khôi phục.** Hồ sơ đề xuất khôi phục ghi đè sản xuất:
   lý do, điểm khôi phục chọn, khoảng dữ liệu dự kiến mất, kế hoạch nhập bù theo vòng 88, người
   đề xuất và người phê duyệt khác nhau; sau khôi phục, danh sách đối soát dữ liệu phát sinh trong
   khoảng mất và trạng thái nhập bù từng nhóm. Khôi phục vào môi trường diễn tập ghi vết tại màn
   hình này nhưng không qua phê duyệt hai người.

## 7. Mẫu thiết kế không hợp bị loại bỏ

- **Chỉ hiển thị trạng thái tác vụ sao lưu xanh đỏ** bị loại bỏ: tác vụ thành công không chứng
  minh khôi phục được, đúng cảnh báo của Oracle và NHS; màn hình phải hiển thị điểm khôi phục
  chứng minh được và bằng chứng diễn tập.
- **Một lịch sao lưu duy nhất cho mọi hệ thống** bị loại bỏ: HIS tầng 0 và kho báo cáo tầng 2
  không cùng RPO/RTO, gộp chung làm tốn chi phí hoặc thiếu bảo vệ, trái mẫu phân tầng của
  MEDITECH và Oracle Health.
- **Bản sao lưu nằm cùng miền quản trị với hệ thống chính** bị loại bỏ: tài khoản quản trị bị
  chiếm xóa được cả bản sao thì không còn đường khôi phục trước mã độc tống tiền; bản sao bất
  biến hoặc tách mạng với thông tin xác thực riêng là bắt buộc cho tầng 0 và tầng 1.
- **Diễn tập khôi phục ghi đè thẳng lên sản xuất** bị loại bỏ: diễn tập phải đích tới hạ tầng
  tách biệt như mẫu Epic qua đối tác và InterSystems; ghi đè sản xuất chỉ khi sự cố thật và đã
  qua phê duyệt hai người.
- **Bảng điều khiển sao lưu nhiều màu biểu đồ trang trí** bị loại bỏ: trái mẫu 3 trắng trong,
  một xanh, bảng và chữ trước; con số RPO/RTO thực đạt quan trọng hơn biểu đồ.
- **Giữ mọi bản sao vô hạn cho an toàn** bị loại bỏ: giữ vô hạn làm dữ liệu cá nhân đã xóa hợp lệ
  sống mãi trong bản sao lưu, trái nghĩa vụ xóa an toàn của Luật Bảo vệ dữ liệu cá nhân; giữ theo
  thế hệ có hạn và hủy có ghi vết.

## 8. Đề xuất P0–P2 đo được

### P0 — sổ hệ thống thiết yếu, điểm khôi phục và cảnh báo vượt RPO

- Danh mục hệ thống thiết yếu với tầng 0, 1, 2 và cặp RPO/RTO cam kết; 100% hệ thống tầng 0 và
  tầng 1 có người chịu trách nhiệm và thứ tự khôi phục, số hệ thống thiết yếu chưa xếp tầng
  phải bằng 0 trong dữ liệu kiểm thử.
- Sổ điểm khôi phục ghi chuỗi bản sao đầy đủ cộng nhật ký giao dịch; điểm khôi phục thiếu đoạn
  chuỗi hiển thị "Chưa chứng minh được" trong 100% trường hợp kiểm thử, không hiển thị như dùng
  được.
- Cảnh báo đỏ khi tuổi điểm khôi phục chứng minh được vượt RPO của tầng, kiểm thử bằng dữ liệu
  giả lập quá hạn 1 phút so với cam kết tầng 0 và xác nhận cảnh báo xuất hiện.
- Cờ bản sao bất biến hoặc tách mạng kèm hạn giữ tối thiểu 30 ngày cho tầng 0 và tầng 1; hệ
  thống tầng 0 không có bản sao như vậy hiển thị cảnh báo đầy đủ câu trên tổng quan.

### P1 — diễn tập khôi phục, biên bản và phê duyệt hai người

- Lịch diễn tập mẫu hằng tháng, toàn phần tầng 0 hằng quý, toàn viện hằng năm; quá hạn hơn
  30 ngày thì hệ thống mất trạng thái sẵn sàng khôi phục, kiểm thử bằng biên bản giả lập quá hạn.
- Biên bản diễn tập ghi tối thiểu 6 tiêu chí đạt hay không đạt và RPO/RTO thực đạt đo bằng đồng
  hồ; biên bản thiếu tiêu chí không đóng được ở trạng thái đạt.
- Phê duyệt hai người cho khôi phục ghi đè sản xuất: người đề xuất tự phê duyệt bị chặn trong
  100% trường hợp kiểm thử; khôi phục diễn tập tách biệt ghi vết nhưng không cần phê duyệt.
- Việc khắc phục sau diễn tập không đạt có người chịu trách nhiệm và hạn xử lý; việc quá hạn xử
  lý hiển thị trên tổng quan cho tới khi có biên bản diễn tập lại đạt.

### P2 — tối ưu chi phí và tự động hóa bằng chứng

- Báo cáo chi phí lưu trữ theo tầng và thế hệ giữ bản sao, chỉ ra bản sao quá hạn giữ chưa hủy;
  mục tiêu bản sao quá hạn giữ chưa xử lý dưới 1% tổng số điểm khôi phục mỗi quý.
- Tự động nạp bằng chứng từ hạ tầng sao lưu của nhà cung cấp qua giao diện lập trình hoặc tệp
  xuất chuẩn, giảm nhập tay; mục tiêu tối thiểu 90% điểm khôi phục được nạp tự động sau khi nối.
- Diễn tập kịch bản mã độc nằm im quay lui 7 ngày và kịch bản mất toàn bộ cơ sở chính mỗi năm
  một lần, đo RTO thực đạt và so với cam kết tầng 0 tối đa 4 giờ.
- Rà soát chính sách giữ bản sao so với nghĩa vụ xóa dữ liệu cá nhân mỗi 12 tháng, ghi quyết
  định giữ hay rút ngắn thế hệ bản sao kèm căn cứ.

## 9. Phê duyệt cấu trúc của senior, residual và nguồn

**Phê duyệt cấu trúc của senior:** Senior tự phê duyệt cấu trúc bốn màn hình, phân tầng RPO/RTO,
chính sách 3-2-1-1-0, lịch diễn tập và phê duyệt hai người ghi trong tài liệu này làm hướng thiết
kế cho vòng triển khai sau, với điều kiện các con số RPO/RTO, thời hạn giữ bản sao và lịch diễn
tập là quyết định tự chọn phải được bệnh viện thật phê duyệt lại trước khi cam kết vận hành.
Senior không phê duyệt bất kỳ khẳng định nào rằng hạ tầng sao lưu hiện tại của OpenHIS đã khôi
phục được, vì vòng này không kiểm tra hạ tầng thật và không chạy khôi phục thật.

Residual trung thực còn lại: chưa có màn hình, API hay bảng dữ liệu nào cho sổ quản trị sao lưu
trong cổng; chưa biết hạ tầng sao lưu thật của môi trường demo và bệnh viện đích đang gồm những
gì, bản sao có bất biến hay tách mạng không, khóa mã hóa giữ ở đâu; chưa có môi trường diễn tập
tách biệt đủ tài nguyên để khôi phục toàn phần tầng 0 trong điều kiện RAM hiện tại của máy ảo;
các điều khoản Thông tư 13/2025/TT-BYT và Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 trích ở đây
chưa xác minh văn bản gốc, phải đối chiếu toàn văn hiện hành trước khi triển khai thật; cấp độ an
toàn hệ thống thông tin của HIS bệnh viện đích chưa được cơ quan chủ quản xác định trong phạm vi
vòng này; đối soát nhập bù sau khôi phục phụ thuộc thiết kế vòng 88 chưa triển khai.

Nguồn chính đã tra cứu trong vòng này, theo hạng: NHS England DSPT nguyên tắc B5 tại
digital.nhs.uk; Oracle Health 724Access Disaster Recovery tại wiki.cerner.com; tài liệu sao lưu
và nhật ký InterSystems IRIS tại docs.intersystems.com; Nghị định 85/2016/NĐ-CP và Thông tư
12/2022/TT-BTTTT qua congbaocdn.chinhphu.vn; Veeam về bảo vệ Epic tại veeam.com; bài kỹ thuật
Oracle về sẵn sàng khôi phục tại blogs.oracle.com; tài liệu HPE chứng nhận MEDITECH và BridgeHead
về bảo vệ dữ liệu MEDITECH Expanse tại bridgeheadsoftware.com; VNPT hạ tầng số bệnh viện tại
vnpt.vn; Viettel IDC Cloud Backup y tế tại viettelidc.com.vn; phân tích Thông tư 13/2025/TT-BYT,
Luật 91/2025/QH15 và quy tắc 3-2-1-1-0 ở hạng C qua myhospital.vn, nextx.vn và các bài tổng hợp
dẫn CISA, NIST.
