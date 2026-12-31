# Nghiên cứu vòng 86 — web-base-web: quản trị bật/tắt tính năng theo cơ sở và triển khai từng đợt trong HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 86 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không bật hay tắt tính năng thật trên
> môi trường đang chạy và không thay quyết định của bệnh viện thật về lịch đưa tính năng vào
> sử dụng, cơ sở thí điểm hay tiêu chí dừng triển khai.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền, danh mục thuốc, danh mục thu phí |
| Nền mã nguồn | `85dcb78b8` |
| Nhánh nghiên cứu | `dot-r86-baseweb-research` (worktree `~/workspace/wt-r86-research`) |
| Chủ đề vòng này | Quản trị bật/tắt tính năng theo cơ sở và triển khai từng đợt: sổ đăng ký công tắc tính năng (feature flag), phân loại công tắc phát hành, công tắc vận hành khẩn cấp (kill switch), công tắc thí điểm và công tắc quyền dùng; bật theo cơ sở, khoa phòng hoặc nhóm người dùng thí điểm; tăng dần theo đợt có tiêu chí đi tiếp và dừng lại; tắt khẩn cấp không cần triển khai lại; hạn dùng và dọn công tắc hết vai trò; nhật ký ai bật, ai tắt, vì sao |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–85. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm Ctrl+K,
quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel an toàn, chứng nhận
quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị, ánh xạ mã chuẩn
(ConceptMap), phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn và tìm
không dấu, khóa API và thông tin xác thực tích hợp, phân cấp danh mục đa cơ sở, mật khẩu và xác
thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp lý, truy cập khẩn cấp
phá kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực, đào tạo
và giấy phép hành nghề, hộp thư công việc quản trị kèm SLA, kiểm soát truy cập theo ca trực và
bàn giao ca điện tử, ứng phó sự cố an ninh mạng, quản lý nhà cung cấp và bên thứ ba, sổ đăng ký
hoạt động xử lý dữ liệu và hồ sơ đánh giá tác động bảo vệ dữ liệu cá nhân, chất lượng dữ liệu
danh mục nền và điểm sẵn sàng liên thông BHYT, Bộ Y tế, vòng đời chứng thư số và chữ ký số của
nhân viên y tế, vòng đời chính sách, quy chế, quy trình nội bộ và xác nhận đã đọc,
giám sát sức khỏe vận hành và cảnh báo sớm. Các vòng đó trả lời dữ liệu nền đúng chưa, ai được vào hệ thống,
hệ thống còn khỏe không. Vòng 86 trả lời câu hỏi khác: một tính năng mới đã cài lên máy chủ thì
cơ sở nào, khoa nào được dùng trước, khi nào mở rộng sang cơ sở tiếp theo, và nếu tính năng gây
hại thì tắt trong bao lâu mà không phải triển khai lại toàn bộ cổng.

Cần phân biệt rõ với các vòng gần nhất. Quản lý thay đổi và bảo trì vòng 74 lên lịch ngừng hệ
thống có kế hoạch và thông báo bảo trì; vòng này không lên lịch ngừng, mà tách việc cài mã khỏi
việc mở tính năng để giảm nhu cầu ngừng hệ thống. Phân cấp danh mục đa cơ sở vòng 69 kế thừa và
ghi đè dữ liệu danh mục theo cơ sở; vòng này bật hay tắt hành vi của phần mềm theo cơ sở, không
thay đổi nội dung danh mục. Phiên bản danh mục vòng 75 quản trị dữ liệu theo thời gian hiệu lực;
vòng này quản trị thời điểm một tính năng bắt đầu và ngừng áp dụng cho từng phạm vi. Phê duyệt
hai người vòng 65 là cơ chế maker-checker dùng chung; vòng này chỉ yêu cầu áp cơ chế đó cho công
tắc nhạy cảm, không thiết kế lại quy trình phê duyệt. Giám sát sức khỏe vận hành vòng 85 đo độ
trễ, tỉ lệ lỗi và hàng đợi để phát hiện suy giảm; vòng này dùng chính các tín hiệu đó làm tiêu
chí đi tiếp hay dừng một đợt triển khai, không xây lại bảng giám sát. Sao lưu và khôi phục cấu
hình vòng 63 lưu bản sao cấu hình; vòng này phải bảo đảm trạng thái công tắc nằm trong bản sao
đó, nhưng không thiết kế lại sao lưu. Phân quyền và quyền hiệu lực quyết định một người dùng có
quyền làm một việc hay không; công tắc tính năng quyết định tính năng đó có đang mở cho cơ sở
của người dùng hay không, và công tắc quyền dùng không được thay thế phân quyền thật.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật, cơ quan nhà nước và tài liệu chính thức của tổ chức vận hành
  thật: Thông tư 54/2017/TT-BYT ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám
  bệnh, chữa bệnh, Luật An toàn thông tin mạng năm 2015, Nghị định 85/2016/NĐ-CP về bảo đảm an
  toàn hệ thống thông tin theo cấp độ, Thông tư 12/2022/TT-BTTTT hướng dẫn nghị định đó, Nghị
  định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân, tài liệu cấu hình chính thức của Oracle Health
  EHR, danh mục sẵn sàng đưa vào sử dụng của NHS England. Dùng để khẳng định nghĩa vụ quản trị
  thay đổi cấu hình và cách một hệ thống thật kiểm tra sẵn sàng trước khi mở tính năng.
- **Hạng B** — nhà cung cấp HIS trong nước và tổ chức triển khai thật: VNPT với VNPT HIS và quy
  trình triển khai mười bước có thử nghiệm trước khi triển khai chính thức, Viettel Solutions với
  Viettel HIS, FPT IS với FPT eHospital, các đơn vị NHS triển khai EPR theo đợt nhiều cơ sở. Dùng
  cho cách vận hành thật: thử nghiệm tại một phạm vi hẹp, đánh giá rồi mới mở rộng.
- **Hạng C** — phân tích thứ cấp và tài liệu thực hành công tắc tính năng của cộng đồng kỹ thuật
  phần mềm nói chung, không riêng y tế. Chỉ dùng làm gợi ý kiểm chứng cho phân loại công tắc,
  nhịp tăng dần và dọn công tắc hết hạn; mọi con số chỉ thấy ở hạng C đều ghi rõ là số thực hành
  tham khảo, chưa xác minh văn bản gốc của hãng HIS trong tài liệu này.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công khai
màn hình quản trị công tắc tính năng nội bộ, tên công tắc hay nhịp tăng dần thực tế của từng bệnh
viện khách hàng; tài liệu này không bịa tên màn hình, tên trường hay ngưỡng số của các hãng.
Ngưỡng nào do senior tự quyết cho OpenHIS thì ghi rõ là quyết định tự chọn. Tương tự, VNPT HIS,
Viettel HIS và FPT eHospital công bố phân hệ khám chữa bệnh, dược, viện phí, bệnh án điện tử,
liên thông và quy trình triển khai có bước thử nghiệm, nhưng không nguồn công khai nào trong
phạm vi nghiên cứu này mô tả một sổ đăng ký công tắc tính năng kèm bật theo cơ sở, tắt khẩn cấp
và hạn dọn công tắc của ba hãng; không suy diễn rằng sản phẩm của họ đã có sẵn chức năng này, và
cũng không suy diễn ngược rằng họ chắc chắn không có, vì cơ chế bật tắt có thể nằm ở lớp cấu
hình triển khai riêng ngoài phần mềm HIS mà khách hàng nhìn thấy.

Hiện trạng thật của web-base-web tại nền `85dcb78b8`, kiểm bằng tìm kiếm trong `src` với các từ
khóa công tắc tính năng, triển khai từng đợt và tắt khẩn cấp: chưa có sổ đăng ký công tắc tính
năng, chưa có màn hình bật/tắt tính năng theo cơ sở, chưa có cơ chế triển khai từng đợt có tiêu
chí đi tiếp và dừng lại, chưa có tắt khẩn cấp không cần triển khai lại, chưa có hạn dùng và nhắc
dọn công tắc hết vai trò. Cổng hiện có màn hình cấu hình toàn cục và quản trị cơ sở, khoa phòng,
tài khoản, vai trò; các màn hình đó quản trị dữ liệu nền, không điều khiển việc một tính năng có
đang mở cho một cơ sở hay không. Hệ quả thực tế: muốn mở một tính năng mới cho một cơ sở thí
điểm trước, hiện phải triển khai mã cho mọi cơ sở cùng lúc hoặc tách môi trường riêng, và muốn
tắt nhanh một tính năng gây lỗi phải triển khai lại bản cũ. Đây là khoảng trống quản trị, không
phải lỗi của một màn hình cụ thể.

## 2. Đối chiếu sản phẩm tương tự thật

### 2.1 NHS: sẵn sàng trước khi mở, mở theo đợt nhiều cơ sở

NHS England công bố danh mục kiểm tra sẵn sàng đưa hệ thống vào sử dụng, gồm thống nhất ngày mở
với nhà cung cấp, phạm vi mở, truyền thông cho các bên liên quan, đào tạo và nhận biết của bàn
hỗ trợ, quản trị thông tin, sẵn sàng kỹ thuật, kiểm thử tại chỗ với nhà cung cấp và quy trình
vận hành chuẩn đã cập nhật. Bài học cho OpenHIS: mở một tính năng không chỉ là gạt một công tắc,
mà là một quyết định có phạm vi, người chịu trách nhiệm và bằng chứng sẵn sàng đi kèm. Các chương
trình EPR nhiều cơ sở trong NHS, điển hình là chương trình MEDITECH Expanse cho ba bệnh viện cấp
tính ở Norfolk và Waveney, cho thấy mặt trái của mở đồng loạt: ngày mở chung cho ba cơ sở bị lùi
nhiều lần vì xây dựng, kiểm thử, đào tạo và sẵn sàng chưa đạt, và quyết định mở phải được hội
đồng cùng NHS England bảo đảm an toàn cho người bệnh. Ngược lại, phân tích triển khai EPR trong
NHS nhấn mạnh quản trị chung giữa các cơ sở, đánh giá sẵn sàng lâm sàng tách khỏi sẵn sàng kỹ
thuật, và đào tạo kèm kế hoạch kích hoạt theo từng đợt. Áp cho OpenHIS: công tắc theo cơ sở cho
phép một cơ sở sẵn sàng đi trước mà không kéo cả hệ thống chờ nhau, nhưng mỗi đợt vẫn cần tiêu
chí sẵn sàng riêng, không tự động mở rộng chỉ vì đã qua một số ngày.

### 2.2 Oracle Health, Epic, MEDITECH, TrakCare: cấu hình có kiểm toán, mở tính năng gắn với bản phát hành

Tài liệu cấu hình chính thức của Oracle Health EHR mô tả việc cấu hình và kiểm toán cấu hình theo
từng nhóm chức năng, với điều kiện tiên quyết phải hoàn thành trước khi cấu hình. Điều này cho
thấy ở các HIS lớn, bật một hành vi mới là một thay đổi cấu hình có thứ tự, có điều kiện tiên
quyết và có kiểm toán, không phải sửa trực tiếp trên môi trường đang chạy không để lại dấu vết.
Thực hành triển khai Epic, Oracle Health và MEDITECH được mô tả nhất quán ở nguồn thứ cấp: mở
đồng loạt tránh giao diện tạm giữa hệ cũ và hệ mới nhưng rủi ro tập trung vào một ngày; mở theo
đợt theo khoa, cơ sở hoặc phân hệ giảm rủi ro mỗi đợt nhưng kéo dài thời gian chạy song song.
Đánh giá sẵn sàng theo mốc 120, 90, 60 và 30 ngày, lỗi an toàn người bệnh phải bằng không khi mở,
và trung tâm điều hành trực trong giai đoạn mở là các thực hành được nhắc lại. Với TrakCare của
InterSystems, tài liệu công khai tập trung vào lớp tích hợp và cấu hình hệ thống; không có nguồn
công khai mô tả sổ công tắc tính năng cho quản trị bệnh viện. Kết luận trung thực: các hãng lớn
quản trị việc mở tính năng bằng cấu hình có kiểm toán, đánh giá sẵn sàng và mở theo đợt ở cấp
chương trình triển khai; cơ chế công tắc bật/tắt tức thời ở cấp tính năng là thực hành kỹ thuật
phần mềm hiện đại mà OpenHIS tự áp dụng, không khẳng định hãng nào đã công bố đúng cơ chế đó.

### 2.3 Thực hành công tắc tính năng nói chung: bốn loại, tăng dần, tắt khẩn cấp, dọn hạn

Nguồn hạng C về thực hành công tắc tính năng thống nhất một phân loại bốn loại. Công tắc phát
hành tách việc cài mã khỏi việc mở tính năng, sống vài ngày đến vài tuần và phải bị gỡ sau khi mở
toàn bộ. Công tắc vận hành là công tắc tắt khẩn cấp và cầu dao cho phụ thuộc bên ngoài, sống lâu
dài nhưng phải rà soát định kỳ. Công tắc thí điểm phục vụ thử nghiệm có thời hạn. Công tắc quyền
dùng quyết định nhóm khách hàng nào được dùng một năng lực, sống lâu dài và cần kiểm toán chặt
như phân quyền. Nhịp tăng dần tham khảo thường gặp là nhóm nội bộ, rồi 1%, 5%, 25%, 50%, 100%,
mỗi nấc giữ đủ lâu để so tỉ lệ lỗi và độ trễ với đường nền, và chỉ đi tiếp khi không có suy giảm
vượt ngưỡng. Trong HIS, phần trăm người dùng ngẫu nhiên ít ý nghĩa hơn phạm vi cơ sở và khoa
phòng, vì một quy trình khám chữa bệnh phải nhất quán trong cùng một khoa; do đó OpenHIS tăng
dần theo phạm vi tổ chức, không chia người dùng trong cùng một khoa thành hai hành vi khác nhau.
Các nguyên tắc còn lại áp nguyên vẹn: mỗi công tắc có người chịu trách nhiệm và hạn dùng, mặc
định tắt và an toàn khi mất kết nối tới nơi lưu công tắc, tắt khẩn cấp phải có hiệu lực nhanh
không cần triển khai lại và để lại sự kiện kiểm toán, thay đổi công tắc trên môi trường thật là
thay đổi trên môi trường thật nên cần phê duyệt và ghi nhật ký ai đổi, đổi từ giá trị nào sang
giá trị nào, vì sao, và công tắc hết vai trò là nợ kỹ thuật phải dọn theo lịch vì mỗi công tắc
còn sống nhân đôi số đường mã phải kiểm thử.

### 2.4 VNPT HIS, Viettel HIS, FPT eHospital: thử nghiệm trước, chính thức sau

VNPT công bố quy trình triển khai VNPT HIS mười bước, trong đó có thống nhất tính năng và quy
trình với bệnh viện, đào tạo, triển khai thử nghiệm, đánh giá thử nghiệm và điều chỉnh theo yêu
cầu bổ sung, rồi mới lập kế hoạch và triển khai chính thức. Đây là bằng chứng công khai rõ nhất
trong nước cho nguyên tắc mở theo đợt: phạm vi thử nghiệm hẹp, đánh giá bằng số liệu thật, điều
chỉnh, rồi mở rộng. Viettel Solutions công bố Viettel HIS trong hệ sinh thái y tế số liên thông
từ trạm y tế tới bệnh viện và trung tâm điều hành y tế; FPT IS công bố FPT eHospital gồm HIS,
LIS, RIS, PACS, EMR, kiểm soát tài chính, tích hợp và quản trị, triển khai tại hàng trăm bệnh
viện và đẩy nhanh bệnh án điện tử theo từng bệnh viện. Cả ba hãng đều triển khai theo từng cơ sở
và từng giai đoạn trong thực tế thương mại, nhưng như đã ghi ở giới hạn trung thực, không nguồn
công khai nào mô tả sổ công tắc tính năng, tắt khẩn cấp hay hạn dọn công tắc của họ. OpenHIS học
quy trình thử nghiệm rồi mở rộng của VNPT và nhịp triển khai theo cơ sở của Viettel, FPT, đồng
thời tự bổ sung lớp công tắc để việc mở rộng không phụ thuộc vào một lần triển khai mã duy nhất.

### 2.5 Pattern bị loại bỏ

- **Bật tính năng bằng cách sửa mã hoặc sửa trực tiếp cơ sở dữ liệu** bị loại bỏ: không có nhật
  ký ai bật, không tắt khẩn cấp được, và mỗi cơ sở một trạng thái không ai tra cứu được.
- **Một công tắc toàn cục duy nhất cho mọi cơ sở** bị loại bỏ: một cơ sở chưa sẵn sàng sẽ chặn
  cả hệ thống, hoặc bị ép mở khi chưa đào tạo xong.
- **Chia người dùng trong cùng một khoa thành hai hành vi** bị loại bỏ: quy trình khám chữa bệnh
  phải nhất quán trong một khoa; tăng dần theo cơ sở và khoa phòng, không theo phần trăm ngẫu
  nhiên của từng người dùng.
- **Công tắc không người chịu trách nhiệm và không hạn dùng** bị loại bỏ: công tắc phát hành
  sống mãi thành nợ kỹ thuật, không ai dám gỡ vì không biết còn ai phụ thuộc.
- **Tắt khẩn cấp phải triển khai lại** bị loại bỏ: khi tính năng gây hại, thời gian tắt tính
  bằng phút, không tính bằng chu kỳ phát hành.
- **Dùng công tắc thay phân quyền** bị loại bỏ: công tắc quyền dùng chỉ mở năng lực cho một
  phạm vi, quyền của từng người vẫn do vai trò và phân quyền quyết định.
- **Tự động mở rộng đợt chỉ vì đã qua số ngày định trước** bị loại bỏ: đi tiếp phải dựa trên
  tiêu chí đo được về lỗi, độ trễ và phản hồi của cơ sở thí điểm.
- **Mặc định bật khi mất kết nối tới nơi lưu công tắc** bị loại bỏ: tính năng mới mặc định tắt,
  tính năng đang vận hành ổn định giữ nguyên trạng thái cuối đã biết, không tự đổi hành vi.

## 3. Pháp lý Việt Nam và quyết định tự chọn

### 3.1 Khung pháp luật liên quan

Thông tư 54/2017/TT-BYT ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh,
chữa bệnh với tám nhóm tiêu chí gồm hạ tầng, phần mềm quản lý điều hành, HIS, RIS-PACS, LIS, phi
chức năng, bảo mật và an toàn thông tin, EMR; người đứng đầu cơ sở quyết định đầu tư và xác định
mức ứng dụng công nghệ thông tin của cơ sở mình. Hệ quả cho vòng này: việc mở một tính năng làm
thay đổi mức ứng dụng hoặc phạm vi chức năng của cơ sở là quyết định quản trị của cơ sở, cần ghi
lại phạm vi, thời điểm và người quyết định, không phải thao tác kỹ thuật vô danh. Luật An toàn
thông tin mạng năm 2015 quy định phân loại cấp độ an toàn hệ thống thông tin tại Điều 21, nhiệm
vụ và biện pháp bảo vệ hệ thống thông tin tại Điều 22 và Điều 23, giám sát an toàn hệ thống
thông tin tại Điều 24 và trách nhiệm của chủ quản hệ thống thông tin tại Điều 25; Nghị định
85/2016/NĐ-CP và Thông tư 12/2022/TT-BTTTT chi tiết hóa bảo đảm an toàn theo cấp độ. Bật một tính
năng mới, nhất là tính năng chạm dữ liệu người bệnh hoặc kênh liên thông, là thay đổi trạng thái
an toàn của hệ thống nên phải nằm trong quản trị thay đổi có kiểm soát và giám sát được. Nghị
định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân yêu cầu xử lý dữ liệu cá nhân đúng mục đích và có
biện pháp bảo vệ; một tính năng thí điểm thu thập thêm dữ liệu cá nhân chỉ được mở cho phạm vi đã
đánh giá, không mở toàn hệ thống rồi mới đánh giá. Không văn bản nào trong các văn bản trên quy
định tên công tắc, nhịp tăng dần hay thời gian tắt khẩn cấp; các con số ở mục 3.2 là quyết định
tự chọn của senior cho OpenHIS, ghi rõ không phải quy định pháp luật.

### 3.2 Quyết định tự chọn của senior, ghi rõ không phải quy định pháp luật

- Bốn loại công tắc duy nhất: Phát hành, Vận hành khẩn cấp, Thí điểm, Quyền dùng. Mỗi công tắc
  bắt buộc có mã, tên tiếng Việt có dấu, mô tả một câu, người chịu trách nhiệm, ngày hết hạn và
  trạng thái mặc định khi mất kết nối; thiếu một trong các trường này thì không tạo được.
- Phạm vi bật theo thứ tự hẹp đến rộng: một khoa phòng thí điểm, một cơ sở, nhóm cơ sở, toàn hệ
  thống. Không chia người dùng trong cùng một khoa thành hai hành vi khác nhau.
- Mỗi đợt triển khai giữ tối thiểu 3 ngày làm việc tại phạm vi thí điểm và tối thiểu 7 ngày tại
  mỗi phạm vi mở rộng tiếp theo trước khi xét đi tiếp, trừ khi tiêu chí dừng bị chạm.
- Tiêu chí đi tiếp đo được: tỉ lệ lỗi của tính năng không cao hơn đường nền quá
  1 điểm phần trăm, độ trễ p95 không tăng quá 20% so với trước đợt, không có sự cố an toàn người bệnh liên
  quan, và cơ sở thí điểm xác nhận bằng văn bản trong hệ thống. Thiếu một tiêu chí thì không đi
  tiếp.
- Tiêu chí dừng và tắt khẩn cấp: chạm bất kỳ điều kiện nào trong ba điều kiện gồm lỗi an toàn
  người bệnh, tỉ lệ lỗi tăng trên 5 điểm phần trăm, hoặc kênh liên thông bảo hiểm y tế bị chặn
  do tính năng mới, thì tắt khẩn cấp ngay và mở phiếu việc ở bàn hỗ trợ.
- Tắt khẩn cấp có hiệu lực tối đa 60 giây trên mọi cổng đang chạy, không cần triển khai lại, và
  chỉ người có quyền vận hành khẩn cấp mới gạt được; mọi lần gạt ghi nhật ký kiểm toán gồm người
  gạt, thời điểm, giá trị cũ, giá trị mới và lý do bắt buộc.
- Công tắc Phát hành và Thí điểm hết hạn tối đa 90 ngày kể từ ngày tạo; quá hạn mà chưa gỡ thì
  hệ thống nhắc người chịu trách nhiệm mỗi tuần và báo cáo nợ công tắc mỗi tháng. Công tắc Vận
  hành khẩn cấp và Quyền dùng rà soát lại mỗi 6 tháng.
- Công tắc đã mở 100% toàn hệ thống quá 14 ngày thì phải có kế hoạch gỡ khỏi mã trong bản phát
  hành kế tiếp; số công tắc không người chịu trách nhiệm phải bằng 0 tại mọi thời điểm.
- Thay đổi công tắc nhạy cảm, gồm công tắc chạm dữ liệu người bệnh, viện phí hoặc liên thông bảo
  hiểm y tế, phải qua phê duyệt hai người theo vòng 65 trước khi có hiệu lực, trừ tắt khẩn cấp
  được gạt ngay và phê duyệt hồi tố trong 24 giờ.
- Nhật ký thay đổi công tắc lưu tối thiểu 13 tháng để đối chiếu được một chu kỳ báo cáo năm và
  đợt kiểm tra tiếp theo; nội dung nhật ký không chứa dữ liệu người bệnh.
- Khi mất kết nối tới nơi lưu công tắc: tính năng mới mặc định tắt, tính năng đang mở giữ nguyên
  trạng thái cuối đã biết tối đa 30 phút, sau đó chuyển về trạng thái mặc định an toàn đã khai
  báo của từng công tắc và ghi sự kiện vận hành.

## 4. Thiết kế áp mẫu 3

Bốn màn hình, tất cả theo mẫu 3: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, một màu xanh duy nhất,
bảng và chữ trước, không thẻ nhiều màu, không chuyển sắc, trạng thái ghi bằng chữ tiếng Việt có dấu đầy đủ
và không dựa riêng vào màu để phân biệt.

- **Sổ công tắc tính năng**: bảng toàn màn hình mỗi hàng một công tắc gồm mã, tên, loại công tắc,
  người chịu trách nhiệm, phạm vi đang mở, ngày hết hạn và trạng thái. Trạng thái gồm Chưa mở,
  Đang thí điểm, Đang mở rộng, Đã mở toàn hệ thống, Đã tắt khẩn cấp, Đã hết hạn chờ gỡ. Lọc theo
  loại, trạng thái, cơ sở và người chịu trách nhiệm; tìm theo mã và tên không dấu.
- **Chi tiết công tắc và phạm vi**: một công tắc với danh sách phạm vi theo cơ sở và khoa phòng,
  mỗi phạm vi ghi ngày mở, người mở, đợt triển khai thuộc về và tiêu chí đi tiếp của đợt. Nút mở
  thêm phạm vi và nút tắt khẩn cấp tách rõ; tắt khẩn cấp yêu cầu nhập lý do và xác nhận hai bước.
- **Đợt triển khai**: bảng các đợt đang chạy gồm tính năng, phạm vi đợt này, ngày bắt đầu, ngày
  xét đi tiếp, bốn tiêu chí đi tiếp với giá trị đo hiện tại và kết luận Đạt hoặc Chưa đạt ghi
  bằng chữ. Đợt chạm tiêu chí dừng hiển thị dòng cảnh báo chữ đậm kèm nút tắt khẩn cấp.
- **Nợ công tắc và nhật ký**: danh sách công tắc quá hạn, công tắc đã mở toàn hệ thống quá 14
  ngày chưa có kế hoạch gỡ, công tắc sắp tới hạn rà soát 6 tháng, và nhật ký thay đổi công tắc
  tra cứu theo người gạt, công tắc và khoảng thời gian.

Quyền truy cập: chỉ vai trò quản trị hệ thống xem được sổ công tắc; mở thêm phạm vi cần quyền
quản trị triển khai; tắt khẩn cấp cần quyền vận hành khẩn cấp riêng, tách khỏi quyền mở để người
trực xử lý sự cố không cần quyền quản trị đầy đủ. Mọi thao tác ghi đều qua kiểm tra phía máy chủ
và ghi nhật ký kiểm toán; giao diện không tự quyết định trạng thái công tắc.

## 5. Đề xuất P0–P2 đo được

### P0 — sổ công tắc, bật theo cơ sở và tắt khẩn cấp, làm trước

- Sổ đăng ký công tắc với bốn loại, người chịu trách nhiệm và ngày hết hạn bắt buộc; 100% công
  tắc trong sổ có đủ mã, tên, mô tả, người chịu trách nhiệm, hạn dùng và trạng thái mặc định an
  toàn, kiểm bằng truy vấn đếm bản ghi thiếu trường phải bằng 0.
- Bật và tắt theo phạm vi cơ sở và khoa phòng; một tính năng thí điểm mở cho đúng một khoa của
  một cơ sở mà các cơ sở còn lại không thấy thay đổi hành vi, chứng minh bằng kiểm tra trực tiếp
  trên hai cơ sở.
- Tắt khẩn cấp có hiệu lực tối đa 60 giây trên mọi cổng đang chạy mà không triển khai lại, đo
  bằng đồng hồ trong buổi diễn tập tắt khẩn cấp mỗi quý, kết quả ghi vào nhật ký.
- Mọi lần bật, tắt và tắt khẩn cấp ghi nhật ký kiểm toán gồm người thao tác, thời điểm, giá trị
  cũ, giá trị mới và lý do; tỉ lệ thao tác có đủ năm trường đạt 100%, kiểm bằng truy vấn mẫu.
- Mặc định an toàn khi mất kết nối tới nơi lưu công tắc đúng quy tắc mục 3.2, chứng minh bằng
  kiểm thử ngắt kết nối có kiểm soát trên môi trường thử nghiệm.

### P1 — đợt triển khai có tiêu chí và dọn nợ công tắc

- Màn hình đợt triển khai hiển thị bốn tiêu chí đi tiếp với giá trị đo lấy từ giám sát vòng 85;
  100% đợt đang chạy có ngày xét đi tiếp và kết luận Đạt hoặc Chưa đạt ghi bằng chữ.
- Nhắc hạn tự động: công tắc Phát hành và Thí điểm quá hạn 90 ngày được nhắc mỗi tuần, báo cáo
  nợ công tắc gửi quản trị mỗi tháng; số công tắc không người chịu trách nhiệm bằng 0.
- Công tắc đã mở toàn hệ thống quá 14 ngày tự động vào danh sách chờ gỡ kèm bản phát hành dự
  kiến gỡ; tỉ lệ công tắc chờ gỡ quá hai bản phát hành liên tiếp dưới 10%.
- Phê duyệt hai người cho thay đổi công tắc nhạy cảm và phê duyệt hồi tố trong 24 giờ cho tắt
  khẩn cấp, đo bằng tỉ lệ thao tác nhạy cảm có đủ hai người phê duyệt đạt 100%.

### P2 — nâng cao sau khi P0 và P1 ổn định

- Tự động đề xuất dừng đợt khi tiêu chí dừng bị chạm, nhưng vẫn cần người có quyền xác nhận tắt,
  không tự tắt tính năng lâm sàng khi chưa có người chịu trách nhiệm.
- Báo cáo quý về tốc độ triển khai: thời gian từ mở thí điểm tới mở toàn hệ thống, số đợt bị
  dừng, thời gian tắt khẩn cấp trung vị, mục tiêu trung vị tối đa 60 giây.
- Liên kết công tắc với phiếu việc bàn hỗ trợ vòng 71 và thông báo bảo trì vòng 74 để cơ sở sắp
  được mở tính năng nhận thông báo và tài liệu đào tạo trước ngày mở tối thiểu 3 ngày làm việc.

## 6. Rủi ro, giới hạn và phê duyệt của senior

Rủi ro lớn nhất là công tắc trở thành đường tắt bỏ qua kiểm thử: mở thí điểm không thay thế kiểm
thử tích hợp và kiểm thử chấp nhận của người dùng. Rủi ro thứ hai là hai hành vi chạy song song
quá lâu làm dữ liệu ghi bởi tính năng mới không đọc được khi tắt khẩn cấp quay về hành vi cũ; mọi
công tắc Phát hành phải khai báo tính năng mới ghi dữ liệu gì và hành vi cũ xử lý dữ liệu đó ra
sao trước khi mở thí điểm. Rủi ro thứ ba là lạm dụng công tắc Quyền dùng để cấp quyền ngoài phân
quyền; thiết kế đã tách hai lớp và nhật ký công tắc phải được rà soát cùng nhật ký phân quyền.
Giới hạn: vòng này không quyết định tính năng cụ thể nào được mở trước, cơ sở nào làm thí điểm
hay tiêu chí an toàn lâm sàng của từng tính năng; đó là quyết định của bệnh viện thật và ban
chuyên môn. Con số 3 ngày, 7 ngày, 60 giây, 90 ngày, 14 ngày và 13 tháng là quyết định tự chọn
của senior dựa trên thực hành hạng C và nhịp vận hành bệnh viện, cần hiệu chỉnh sau hai đợt
triển khai thật đầu tiên.

Phê duyệt cấu trúc của senior: Senior tự phê duyệt cấu trúc bốn màn hình, phân loại bốn loại công
tắc, phạm vi tăng dần theo cơ sở và khoa phòng, tiêu chí đi tiếp và dừng đo được, tắt khẩn cấp
tối đa 60 giây và lịch dọn nợ công tắc trong tài liệu này để đưa vào hàng đợi phát triển theo thứ
tự P0, P1, P2. Phê duyệt này không thay quyết định của bệnh viện thật về tính năng, cơ sở thí
điểm và tiêu chí an toàn lâm sàng.

## 7. Nguồn tham khảo phân hạng

Hạng A:

- Thông tư 54/2017/TT-BYT ngày 29/12/2017 ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại
  cơ sở khám bệnh, chữa bệnh: http://bvndtp.org.vn/wp-content/uploads/2017/08/thong-tu-54-2017-tt-byt.pdf
- Luật An toàn thông tin mạng năm 2015, Nghị định 85/2016/NĐ-CP, Thông tư 12/2022/TT-BTTTT về bảo
  đảm an toàn hệ thống thông tin theo cấp độ, Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.
- Oracle Health EHR Configuration Guide, tài liệu cấu hình và kiểm toán cấu hình chính thức:
  https://docs.oracle.com/en/industries/health/oracle-health-ehr/ehrcg/oracle-health-ehr-configuration-guide.pdf
- NHS England, danh mục kiểm tra sẵn sàng đưa hệ thống vào sử dụng (go-live checklist):
  https://england.nhs.uk/wp-content/uploads/2018/11/go-live-checklist-template.docx

Hạng B:

- VNPT, VNPT HIS và quy trình triển khai mười bước có thử nghiệm trước khi triển khai chính thức:
  https://banhangvnpt.vn/ho-tro/vnpt-his-giai-phap-quan-ly-tong-the-benh-vien-2746
- VNPT, VNPT HIS bệnh viện thông minh và phạm vi triển khai các tuyến:
  https://vnpt.vn/tu-van/vnpt-his-%E2%80%9Cbenh-vien-thong-minh%E2%80%9D-thoi-4-0.html
- FPT IS, hệ sinh thái FPT eHospital gồm HIS, LIS, RIS, PACS, EMR và quản trị:
  https://fpt-is.com/fpt-san-sang-cung-bo-y-te-dua-cong-nghe-so-tao-nen-dot-pha-cho-y-te-toan-trinh-thong-minh/
- Viettel Solutions với Viettel HIS trong hệ sinh thái y tế số liên thông, qua nguồn giới thiệu
  triển lãm và báo chí; chưa có tài liệu kỹ thuật công khai về công tắc tính năng.

Hạng C:

- Phân tích triển khai EPR nhiều cơ sở trong NHS và chương trình MEDITECH Norfolk và Waveney:
  https://www.techuk.org/resource/we-need-to-think-differently-about-epr-rollouts-redefining-the-pre-implementation-approach.html
  và https://www.digitalhealth.net/2026/10/go-live-date-announced-for-delayed-norfolk-and-waveney-epr/
- Thực hành công tắc tính năng nói chung, phân loại bốn loại, nhịp tăng dần và dọn nợ công tắc:
  https://www.flagsman.com/blog/feature-flag-best-practices và
  https://palakorn.com/blog/feature-flags-progressive-delivery
- Kế hoạch triển khai EHR theo giai đoạn, đánh giá sẵn sàng và mở đồng loạt so với mở theo đợt:
  https://pminfohub.org/industries/us-healthcare/ehr-implementation
