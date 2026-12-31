# Nghiên cứu vòng 84 — web-base-web: quản trị vòng đời chính sách, quy chế, quy trình nội bộ và xác nhận đã đọc

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 84 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không ban hành thay bệnh viện bất kỳ chính sách, quy chế hay quy trình
> thật nào, không ghi xác nhận đã đọc thay cho nhân viên, và không thay quyết định của giám đốc
> bệnh viện, hội đồng quản lý chất lượng hay phòng quản lý chất lượng về nội dung, thẩm quyền phê
> duyệt và chu kỳ rà soát của cơ sở thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền, danh mục thuốc, danh mục thu phí |
| Nền mã nguồn | `8b645e79d` |
| Nhánh nghiên cứu | `dot-r84-baseweb-research` (worktree `~/workspace/wt-r84-research`) |
| Chủ đề vòng này | Quản trị vòng đời chính sách, quy chế, quy trình nội bộ: sổ đăng ký văn bản có kiểm soát với chủ sở hữu, phiên bản, ngày hiệu lực, ngày rà soát; luồng soạn thảo, lấy ý kiến, phê duyệt, ban hành, thay thế, bãi bỏ; xác định đối tượng phải đọc theo khoa, vai trò, chức danh; xác nhận đã đọc gắn đúng phiên bản, nhắc việc, leo thang quá hạn; tra cứu văn bản đang hiệu lực tại một thời điểm trong quá khứ phục vụ kiểm tra chất lượng, thanh tra và xử lý sự cố |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–83. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm Ctrl+K,
quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel an toàn, chứng nhận
quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị, ánh xạ mã chuẩn
(ConceptMap), phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn và tìm
không dấu, khóa API và thông tin xác thực tích hợp, phân cấp danh mục đa cơ sở, mật khẩu và xác
thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp lý, truy cập khẩn cấp phá
kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực, đào tạo
và giấy phép hành nghề, hộp thư công việc quản trị kèm SLA, kiểm soát truy cập theo ca trực và
bàn giao ca điện tử, ứng phó sự cố an ninh mạng, quản lý nhà cung cấp và bên thứ ba, sổ đăng ký
hoạt động xử lý dữ liệu và hồ sơ đánh giá tác động bảo vệ dữ liệu cá nhân, chất lượng dữ liệu
danh mục nền và điểm sẵn sàng liên thông BHYT, Bộ Y tế, vòng đời chứng thư số và chữ ký số của
nhân viên y tế. Các vòng đó trả lời ai được vào hệ thống, được làm gì, được đào tạo và ký ra sao.
Vòng 84 trả lời câu hỏi đứng trước mọi thao tác chuyên môn: quy định nội bộ nào đang có hiệu lực,
ai phê duyệt, phiên bản nào thay phiên bản nào, nhân viên thuộc đối tượng áp dụng đã được phổ
biến và xác nhận đã đọc đúng phiên bản đó chưa, và văn bản nào đã quá hạn rà soát mà vẫn đang
được dùng làm căn cứ làm việc hằng ngày.

Cần phân biệt rõ với các vòng gần nhất. Đào tạo và giấy phép hành nghề vòng 76 quản trị năng lực
và khóa học; xác nhận đã đọc một quy trình không phải đào tạo, không cấp năng lực và không thay
kiểm tra tay nghề, nên hai sổ phải tách nhau dù cùng dùng danh sách nhân viên. Hộp thư công việc
vòng 77 là kênh nhắc việc và leo thang dùng chung; vòng này định nghĩa loại việc xác nhận đã đọc
và việc rà soát văn bản đưa vào hộp thư đó, không thiết kế lại hộp thư. Phê duyệt hai người vòng
65 là nguyên tắc maker-checker cho thay đổi quản trị nhạy cảm; vòng này áp nguyên tắc đó vào
luồng phê duyệt văn bản nhưng bổ sung lấy ý kiến, ban hành, phổ biến và thay thế phiên bản, là
vòng đời riêng của tài liệu. Quản lý thay đổi và thông báo bảo trì vòng 74 quản trị thay đổi hệ
thống công nghệ thông tin; thay đổi chính sách chuyên môn là thay đổi nghiệp vụ, có thẩm quyền
phê duyệt khác và đối tượng phải đọc khác. Phiên bản danh mục theo thời gian hiệu lực vòng 75
quản trị dữ liệu danh mục; vòng này quản trị văn bản quy định, trong đó phiên bản cũ phải tra cứu
được để biết tại thời điểm xảy ra sự cố quy định nào đang hiệu lực. Lưu trữ và niêm phong pháp lý
vòng 72 quản trị thời hạn giữ hồ sơ; vòng này quyết định văn bản nào còn hiệu lực, văn bản nào đã
bị thay thế hoặc bãi bỏ trước khi đi vào lưu trữ. Chữ ký số vòng 83 quản trị chứng thư của người
ký; xác nhận đã đọc trong vòng này là xác nhận điện tử gắn tài khoản, không mặc định đòi hỏi chữ
ký số, trừ khi quy chế của cơ sở thật quy định khác.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật, cơ quan nhà nước và tài liệu chính thức của tổ chức vận hành
  thật: Luật Khám bệnh, chữa bệnh năm 2023, Thông tư 19/2013/TT-BYT về quản lý chất lượng dịch
  vụ khám bệnh, chữa bệnh tại bệnh viện, Quyết định 6858/QĐ-BYT ban hành Bộ tiêu chí chất lượng
  bệnh viện Việt Nam, chính sách kiểm soát tài liệu và chính sách phát triển chính sách của các
  NHS trust tại Anh. Dùng để khẳng định nghĩa vụ tổ chức triển khai quy định, hướng dẫn chuyên
  môn và cách một hệ thống bệnh viện thật kiểm soát phiên bản, phê duyệt, ngày rà soát.
- **Hạng B** — nhà cung cấp HIS trong nước và tổ chức triển khai thật: VNPT với VNPT HIS, FPT IS
  với FPT eHospital và FPT.EMR, thông tin về Viettel Digital Hospital, nền tảng quản lý chính
  sách bệnh viện RLDatix qua đơn vị triển khai. Dùng cho cách vận hành thật: thư viện duy nhất,
  tuyến phê duyệt theo loại văn bản, chiến dịch xác nhận theo đối tượng.
- **Hạng C** — phân tích thứ cấp, trang so sánh sản phẩm quản lý chính sách, tin tức về tiêu
  chuẩn chất lượng mới và trang giới thiệu tích hợp. Chỉ dùng làm gợi ý kiểm chứng, không thay
  văn bản gốc; mọi số hiệu văn bản chỉ thấy ở hạng C đều ghi rõ chưa xác minh văn bản gốc trong
  tài liệu này.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công khai
màn hình thư viện chính sách nội bộ, luồng phê duyệt quy chế hay tỉ lệ xác nhận đã đọc của từng
bệnh viện khách hàng; tài liệu này không bịa tên màn hình, tên trường hay ngưỡng số của các hãng.
Chu kỳ rà soát, mốc cảnh báo và hạn xác nhận nào do senior tự quyết cho OpenHIS thì ghi rõ là
quyết định tự chọn. Tương tự, VNPT HIS, Viettel HIS và FPT eHospital công bố các phân hệ khám
chữa bệnh, dược, viện phí, bệnh án điện tử, quản lý hành chính, văn phòng, nhân sự, nhưng không
nguồn công khai nào trong phạm vi nghiên cứu này mô tả một sổ đăng ký chính sách có kiểm soát,
chiến dịch xác nhận đã đọc theo phiên bản hay hàng đợi rà soát quá hạn của ba hãng; không suy
diễn rằng sản phẩm của họ đã có sẵn chức năng này, và cũng không suy diễn ngược rằng họ chắc chắn
không có, vì quản lý văn bản có thể nằm ở sản phẩm văn phòng điện tử riêng ngoài HIS.

Hiện trạng thật của web-base-web tại nền `8b645e79d`, kiểm bằng tìm kiếm trong `src`: chưa có sổ
đăng ký chính sách, quy chế, quy trình nội bộ, chưa có thư viện văn bản đang hiệu lực, chưa có
luồng phê duyệt và ban hành văn bản, chưa có xác nhận đã đọc theo phiên bản, chưa có cảnh báo quá
hạn rà soát. Cổng hiện có cơ sở, khoa phòng, chức vụ, tài khoản, vai trò và phân quyền, tức là đã
có cấu trúc tổ chức và danh tính người dùng để xác định đối tượng phải đọc và người phê duyệt,
nhưng chưa có lớp quản trị nào cho biết quy định nội bộ nào đang hiệu lực, ai phải đọc và ai chưa
đọc. Đây là khoảng trống quản trị, không phải lỗi vận hành của màn hình hiện có.

## 2. Đối chiếu sản phẩm tương tự thật

### 2.1 NHS trust: kiểm soát tài liệu là một chính sách đứng trên mọi chính sách

Các NHS trust tại Anh công khai chính sách kiểm soát tài liệu của chính họ, và đây là mô hình
vòng đời văn bản rõ nhất có thể kiểm chứng. Cambridgeshire and Peterborough NHS Foundation Trust
có Trust-Wide Document Control Policy với chủ sở hữu văn bản, nhóm phê duyệt, nhóm phê chuẩn,
ngày phê duyệt, ngày rà soát và bảng kiểm soát phiên bản ghi từng lần sửa, tác giả và nội dung
thay đổi. North Cumbria Integrated Care NHS Foundation Trust quy định chính sách phải được rà
soát ít nhất mỗi 4 năm, sớm hơn nếu yêu cầu hoặc pháp luật thay đổi; thay đổi phải được ủy ban
hoặc nhóm cấp cao liên quan phê duyệt trước khi trình Policy Management Group phê chuẩn; bản trên
trang chính sách là bản duy nhất được duy trì, bản in và bản trên trang khác coi là không kiểm
soát. St George's, Epsom and St Helier ghi sổ đăng ký mọi văn bản trên Policy Hub, có số hiệu,
phiên bản, phạm vi áp dụng, nhóm phê duyệt, ngày phê chuẩn, ngày công bố và ngày rà soát tiếp
theo, kèm cảnh báo bản in có thể đã bị sửa. Sheffield Partnership có Policy Governance Group,
chủ sở hữu chính sách, gia hạn ngày rà soát phải được phê duyệt và sổ lịch chính sách chủ. Bốn
bài học rút ra cho OpenHIS: một, mỗi văn bản có một chủ sở hữu chịu trách nhiệm và một ngày rà
soát bắt buộc, không có văn bản vô chủ; hai, phê duyệt nội dung và phê chuẩn ban hành là hai
bước tách nhau, đúng tinh thần tách nhiệm vụ vòng 62; ba, chỉ một nơi chứa bản đang hiệu lực,
mọi bản sao khác đều ghi rõ không kiểm soát; bốn, gia hạn ngày rà soát là quyết định có phê
duyệt và ghi lý do, không phải sửa ngày cho qua. Khác biệt cần ghi rõ: chu kỳ 3 đến 4 năm của NHS
trust là quy định nội bộ của từng trust, không phải luật Việt Nam, nên OpenHIS chỉ mượn cơ chế,
còn chu kỳ cụ thể là quyết định tự chọn ở mục 3.

### 2.2 Nền tảng quản lý chính sách bệnh viện: thư viện duy nhất, tuyến phê duyệt, chiến dịch xác nhận

Ngoài HIS lõi, thị trường bệnh viện có lớp sản phẩm riêng cho quản lý chính sách. Đơn vị triển
khai nền tảng RLDatix mô tả một nơi duy nhất bệnh viện giữ chính sách và quy trình: văn bản mới
hoặc sửa đổi đi qua tuyến phê duyệt theo khoa, loại chính sách hoặc ủy ban, phê duyệt ghi tên và
ngày, chủ sở hữu được nhắc khi đến hạn rà soát, khi chính sách thay đổi thì gửi xác nhận tới đúng
người bị ảnh hưởng và theo dõi tới khi hoàn thành, nhân viên chỉ thấy bản đã phê duyệt, bản cũ
giữ kèm phê duyệt và ngày hiệu lực để chứng minh quy định tại một ngày trong quá khứ, bằng chứng
phê duyệt, rà soát và xác nhận được chuẩn bị sẵn cho kiểm định và kiểm toán. Phân tích thứ cấp
hạng C về NAVEX PolicyTech, MedTrainer và Symplr Policy Manager cho thấy cùng một bộ khả năng:
phiên bản gắn với trạng thái phê duyệt, xác nhận gắn đúng phiên bản đã sửa, gán đối tượng theo
vai trò và đơn vị, báo cáo quá hạn theo khoa. Bài học cho OpenHIS là xác nhận đã đọc phải gắn với
số phiên bản cụ thể: nhân viên đã xác nhận phiên bản 2 không tự động coi là đã đọc phiên bản 3,
và báo cáo tuân thủ phải trả lời được theo từng phiên bản, không chỉ theo tên văn bản. Đồng thời
các nền tảng này tách rõ xác nhận đã đọc với đào tạo: xác nhận chứng minh đã được phổ biến, không
chứng minh đã hiểu hay làm đúng, và tài liệu này giữ nguyên giới hạn đó khi đặt chỉ số ở mục 5.

### 2.3 Epic, Oracle Health, MEDITECH, TrakCare: không công bố thư viện chính sách trong HIS lõi

Không nguồn công khai nào trong phạm vi nghiên cứu này cho thấy Epic, Oracle Health, MEDITECH
hay InterSystems TrakCare công bố một thư viện chính sách, quy chế nội bộ kèm xác nhận đã đọc
theo phiên bản ngay trong HIS lõi. Tài liệu tích hợp OnBase với Epic mô tả bác sĩ xác nhận đã xem
tài liệu lâm sàng trong hộp thư, có dấu xác nhận và nhật ký kiểm toán, nhưng đó là xác nhận tài
liệu của người bệnh, không phải phổ biến quy chế cho nhân viên, và không được mượn làm bằng
chứng Epic có quản lý chính sách. Một trang giới thiệu hạng C tuyên bố nền tảng quản lý chính
sách tích hợp được với Epic, Oracle Health, MEDITECH qua HL7, FHIR; tuyên bố tích hợp của bên
thứ ba không phải tài liệu chính thức của các hãng và chỉ dùng ở mức gợi ý rằng quản lý chính
sách thường là lớp riêng nối với danh mục nhân viên, khoa phòng của HIS. Kết luận trung thực:
OpenHIS đặt sổ chính sách trong web-base-web vì cổng này đã giữ cơ cấu tổ chức, tài khoản và vai
trò, là dữ liệu gốc để xác định đối tượng phải đọc; đây là quyết định kiến trúc của OpenHIS,
không phải sao chép một màn hình đã công bố của hãng nào.

### 2.4 VNPT HIS, Viettel HIS, FPT eHospital: phân hệ văn phòng có, sổ chính sách chưa thấy công bố

VNPT công bố VNPT HIS bao phủ tiếp nhận, khám bệnh, điều trị, cận lâm sàng, dược, vật tư, viện
phí và báo cáo trên một hệ thống thống nhất, xây dựng theo quy định của Bộ Y tế và bảo hiểm xã
hội. FPT IS công bố FPT eHospital gồm HIS, LIS, RIS-PACS, EMR, quản lý hành chính, văn phòng,
quản lý nhân sự và tiền lương, có ký số, bệnh án điện tử, quản lý thuật ngữ chuẩn theo phiên bản
và quy tắc nghiệp vụ điều khiển luồng công việc. Viettel Digital Hospital được mô tả quản lý toàn
bộ hoạt động từ tiếp nhận tới ra viện, gồm khám chữa bệnh nội ngoại trú, xét nghiệm, chẩn đoán
hình ảnh, dược vật tư máu, thanh toán và báo cáo. Cả ba đều có nền tảng tổ chức, nhân sự và văn
phòng để gắn đối tượng phải đọc, nhưng không nguồn công khai nào trong phạm vi nghiên cứu này mô
tả sổ đăng ký chính sách có chủ sở hữu, ngày rà soát, tuyến phê duyệt và xác nhận đã đọc theo
phiên bản. Khoảng trống đó là cơ hội phân biệt của OpenHIS khi đi kiểm tra chất lượng bệnh viện,
với điều kiện không suy diễn ngược rằng đối thủ đã có sẵn, và khi trình diễn phải nói rõ đây là
năng lực quản trị bổ sung, không phải yêu cầu bắt buộc của một thông tư nào về HIS.

### 2.5 Pattern bị loại bỏ

Các pattern sau bị loại bỏ, ghi rõ để vòng sau không đề xuất lại:

- **Ổ đĩa dùng chung và tệp PDF rời rạc làm thư viện chính sách** bị loại bỏ: không biết bản nào
  đang hiệu lực, không có chủ sở hữu, không có ngày rà soát, bản cũ và bản mới nằm cạnh nhau với
  tên gần giống nhau.
- **Bản in dán tại khoa làm bản chính** bị loại bỏ: bản in là bản không kiểm soát theo đúng bài
  học NHS; in được phép nhưng phải ghi số phiên bản, ngày in và dòng chữ kiểm tra bản điện tử
  đang hiệu lực trước khi áp dụng.
- **Sửa tại chỗ văn bản đang hiệu lực mà không tăng phiên bản** bị loại bỏ: mất khả năng chứng
  minh quy định tại thời điểm xảy ra sự cố và làm xác nhận đã đọc cũ thành vô nghĩa.
- **Xác nhận đã đọc thay mặt, xác nhận hàng loạt cho cả khoa** bị loại bỏ: xác nhận gắn tài
  khoản cá nhân và phiên bản cụ thể; trưởng khoa chỉ nhắc và theo dõi, không bấm thay nhân viên.
- **Đếm lượt mở tệp hoặc thời gian mở trang làm bằng chứng đã đọc** bị loại bỏ: mở tệp không
  phải xác nhận có ý thức; hệ thống chỉ ghi xác nhận khi nhân viên chủ động xác nhận sau khi xem
  tóm tắt thay đổi và toàn văn.
- **Coi xác nhận đã đọc là đã hiểu và làm đúng** bị loại bỏ: xác nhận chỉ chứng minh đã được phổ
  biến; hiểu và thực hành thuộc đào tạo vòng 76, kiểm định chất lượng và giám sát chuyên môn.
- **Tự động gia hạn ngày rà soát khi quá hạn** bị loại bỏ: gia hạn là quyết định có phê duyệt,
  lý do và hạn mới, tối đa một lần theo quyết định tự chọn ở mục 3.
- **Bảng xếp hạng khoa theo tỉ lệ xác nhận để thi đua** bị loại bỏ: biến quản trị an toàn thành
  thi đua hình thức; chỉ hiển thị hàng đợi việc phải làm kèm người phụ trách và hạn, như đã chốt
  ở các vòng trước.
- **Trí tuệ nhân tạo tự phê duyệt, tự ban hành hoặc tự xác nhận thay nhân viên** bị loại bỏ:
  phê duyệt và xác nhận là hành vi của người có thẩm quyền và của từng nhân viên; hệ thống chỉ
  nhắc việc, đối chiếu phiên bản và ghi bằng chứng.
- **Chặn cấp cứu hoặc chặn đăng nhập HIS vì chưa xác nhận một quy trình** bị loại bỏ: chưa xác
  nhận là việc quản trị phải leo thang qua quản lý trực tiếp, không được biến thành rào cản chăm
  sóc người bệnh; ngoại lệ duy nhất là quy định của cơ sở thật về điều kiện hành nghề, thuộc thẩm
  quyền của cơ sở, không tự đặt trong phần mềm.

## 3. Pháp lý Việt Nam và quyết định tự chọn

### 3.1 Khung pháp luật liên quan

- **Luật Khám bệnh, chữa bệnh năm 2023**: Điều 57 và Điều 58 đặt khung tiêu chuẩn chất lượng cơ
  bản, tiêu chuẩn chất lượng nâng cao và đánh giá, chứng nhận chất lượng cơ sở khám bệnh, chữa
  bệnh; khoản 2 Điều 60 buộc cơ sở thực hiện quy định về chuyên môn kỹ thuật và các quy định
  khác của pháp luật có liên quan, chịu trách nhiệm về kết quả khám bệnh, chữa bệnh của người
  hành nghề thuộc thẩm quyền quản lý; khoản 7 Điều 60 buộc cơ sở tự đánh giá chất lượng và công
  khai kết quả theo Điều 58. Sổ chính sách là bằng chứng tổ chức để thực hiện các nghĩa vụ này,
  không phải nghĩa vụ phần mềm độc lập do luật đặt ra.
- **Thông tư 19/2013/TT-BYT** hướng dẫn quản lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh
  viện: Điều 2 xác định giám đốc bệnh viện chịu trách nhiệm về chất lượng và mọi nhân viên y tế
  có trách nhiệm tham gia quản lý chất lượng; Điều 3 yêu cầu xây dựng, ban hành, phổ biến mục
  tiêu chất lượng để nhân viên y tế được biết; Điều 6 yêu cầu tổ chức triển khai thực hiện các
  quy định, hướng dẫn chuyên môn do Bộ Y tế và bệnh viện ban hành, gồm hướng dẫn chẩn đoán và
  điều trị, quy trình kỹ thuật, quy trình chăm sóc, đồng thời kiểm định chất lượng việc thực
  hiện các quy định đó; Điều 7 yêu cầu biện pháp bảo đảm an toàn người bệnh và nhân viên y tế.
  Đây là căn cứ trực tiếp nhất cho vòng này: ban hành mà không phổ biến tới đúng đối tượng và
  không kiểm định được việc thực hiện là chưa hoàn thành Điều 6.
- **Quyết định 6858/QĐ-BYT ngày 18/11/2016** ban hành Bộ tiêu chí chất lượng bệnh viện Việt Nam
  gồm 83 tiêu chí, dùng để đánh giá, chứng nhận và cải tiến chất lượng bệnh viện nhà nước và tư
  nhân; nhiều tiêu chí đòi hỏi bệnh viện có quy định, quy trình bằng văn bản và tổ chức thực
  hiện. Tin tức hạng C tháng 12/2026 cho biết Bộ Y tế công bố tiêu chuẩn chất lượng nâng cao
  TCCS 01:2026/BYT theo Quyết định 3757/QĐ-BYT gồm 112 tiêu chuẩn và 2.026 tiêu chí, trong đó
  mức quy trình yêu cầu bệnh viện xây dựng, ban hành quy trình, quy định, hướng dẫn chuyên môn
  và tổ chức thực hiện trong thực tế; số hiệu và nội dung này chưa xác minh văn bản gốc trong
  tài liệu này, chỉ ghi nhận xu hướng đo bằng chứng thực hành thay vì chỉ đếm văn bản.
- **Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân**: danh sách nhân viên đã và chưa xác nhận
  là dữ liệu cá nhân của nhân viên; hệ thống chỉ thu thập tối thiểu gồm tài khoản, khoa, phiên
  bản văn bản, thời điểm xác nhận, không ghi nội dung đọc dở, không theo dõi hành vi đọc chi
  tiết, và phân quyền xem báo cáo theo khoa cho quản lý trực tiếp cùng phòng quản lý chất lượng.
  Sổ này dùng lại nguyên tắc tối thiểu hóa đã chốt ở vòng 81.
- **Quan hệ với văn bản cấp trên**: chính sách nội bộ không được trái quy định của Bộ Y tế, cơ
  quan quản lý và pháp luật; mỗi văn bản trong sổ phải ghi căn cứ ban hành và văn bản cấp trên
  liên quan, và khi văn bản cấp trên thay đổi, chủ sở hữu phải rà soát sớm hơn chu kỳ, đúng bài
  học NHS về rà soát sớm khi pháp luật thay đổi. Hệ thống không tự kết luận một chính sách nội bộ
  có trái luật hay không; đó là thẩm quyền của phòng quản lý chất lượng và lãnh đạo cơ sở.

### 3.2 Quyết định tự chọn của senior, ghi rõ không phải quy định pháp luật

Pháp luật Việt Nam yêu cầu ban hành, phổ biến và kiểm định việc thực hiện quy định, nhưng không
quy định chu kỳ rà soát từng quy trình nội bộ, hạn xác nhận đã đọc hay mốc cảnh báo trong phần
mềm. Các ngưỡng sau là quyết định tự chọn của senior cho OpenHIS, cơ sở thật được cấu hình lại:

- **Chu kỳ rà soát mặc định**: 24 tháng cho chính sách, quy trình lâm sàng và an toàn người
  bệnh; 36 tháng cho quy chế hành chính, quản trị. Ngắn hơn chu kỳ 3 đến 4 năm của NHS trust vì
  quy định chuyên môn và thanh toán bảo hiểm y tế tại Việt Nam thay đổi nhanh; văn bản có căn cứ
  pháp luật thay đổi phải rà soát trong 30 ngày kể từ khi văn bản cấp trên có hiệu lực.
- **Cảnh báo đến hạn rà soát**: nhắc chủ sở hữu tại 90, 30 và 7 ngày trước ngày rà soát; quá hạn
  1 ngày chuyển trạng thái Quá hạn rà soát và leo thang tới trưởng phòng quản lý chất lượng.
- **Gia hạn rà soát**: tối đa 1 lần, tối đa 90 ngày, phải có lý do và người phê duyệt khác chủ sở
  hữu; hết gia hạn mà chưa ban hành bản mới thì văn bản vẫn hiển thị nhưng gắn cảnh báo quá hạn
  trên mọi màn hình tra cứu, không tự ẩn đi vì nhân viên vẫn cần quy định để làm việc.
- **Hạn xác nhận đã đọc**: 14 ngày lịch cho văn bản thường, 72 giờ cho văn bản khẩn về an toàn
  người bệnh do giám đốc hoặc người được ủy quyền đánh dấu khẩn kèm lý do; nhắc tại ngày thứ 3,
  ngày thứ 7 và ngày cuối hạn, quá hạn leo thang tới trưởng khoa, quá hạn thêm 7 ngày leo thang
  tới phòng quản lý chất lượng.
- **Đối tượng phải đọc**: xác định theo khoa, vai trò, chức danh tại thời điểm ban hành và lưu
  ảnh chụp danh sách đối tượng; nhân viên mới thuộc đối tượng phải xác nhận trong 7 ngày đầu
  nhận việc; nhân viên chuyển khoa được gán bổ sung theo khoa mới, không xóa xác nhận cũ.
- **Mức độ phổ biến**: mỗi văn bản chọn một trong hai mức, Bắt buộc xác nhận đã đọc hoặc Chỉ phổ
  biến để biết; mặc định Bắt buộc xác nhận cho quy trình lâm sàng, an toàn người bệnh, kiểm soát
  nhiễm khuẩn, quản lý thuốc và quy chế trực; Chỉ phổ biến cho thông báo hành chính ít rủi ro.
- **Hiệu lực và thay thế**: phiên bản mới chỉ có hiệu lực từ ngày hiệu lực đã phê duyệt, không
  hồi tố; tại một thời điểm, một mã văn bản chỉ có tối đa một phiên bản Đang hiệu lực; phiên bản
  cũ chuyển Đã thay thế nhưng tra cứu được theo ngày trong quá khứ.
- **Không chặn chuyên môn**: chưa xác nhận không chặn đăng nhập, không chặn cấp cứu, không chặn
  kê đơn; hệ thống chỉ nhắc, báo cáo và leo thang quản trị theo các mốc trên.

## 4. Thiết kế áp mẫu 3

Mẫu 3 giữ nguyên không đổi: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc, bảng và chữ trước, một màu xanh duy
nhất cho hành động chính, không thẻ nhiều màu, không biểu đồ trang trí, trạng thái không dựa
riêng vào màu mà luôn kèm chữ, tiếng Việt có dấu đầy đủ trên mọi nhãn, thông báo và báo cáo.

Bốn màn hình đề xuất, đều là bảng toàn màn hình có tìm kiếm không dấu, lọc theo trạng thái, khoa
chủ quản, loại văn bản và hạn rà soát:

- **Tổng quan chính sách**: số văn bản Đang hiệu lực, Sắp đến hạn rà soát trong 90 ngày, Quá hạn
  rà soát, chờ phê duyệt, tỉ lệ xác nhận đã đọc của các văn bản Bắt buộc xác nhận trong hạn, và
  hàng đợi việc của người đang đăng nhập. Mọi con số bấm được để mở danh sách tương ứng, không
  hiển thị số không truy được tới danh sách.
- **Thư viện chính sách**: chỉ hiển thị phiên bản Đang hiệu lực theo mặc định, cột mã văn bản,
  tên văn bản, loại văn bản, khoa chủ quản, chủ sở hữu, phiên bản, ngày hiệu lực, ngày rà soát,
  mức độ phổ biến, trạng thái xác nhận của tôi. Mở một văn bản thấy tóm tắt thay đổi so với phiên
  bản trước, toàn văn, căn cứ ban hành, đối tượng áp dụng, lịch sử phiên bản và nút xác nhận đã
  đọc khi thuộc đối tượng. Tra cứu theo ngày cho phép chọn một ngày trong quá khứ để xem phiên
  bản đang hiệu lực tại ngày đó, phục vụ kiểm tra chất lượng và phân tích sự cố.
- **Hàng đợi rà soát và phê duyệt**: việc của chủ sở hữu, người lấy ý kiến, người phê duyệt và
  phòng quản lý chất lượng, gồm văn bản sắp đến hạn, quá hạn, bản nháp chờ ý kiến, chờ phê
  duyệt, chờ ban hành, yêu cầu gia hạn rà soát. Mỗi việc có người phụ trách, hạn xử lý và trạng
  thái; soạn thảo, lấy ý kiến, phê duyệt và ban hành là bốn bước tách người theo nguyên tắc vòng
  65, hệ thống chặn tự phê duyệt văn bản do chính mình soạn.
- **Xác nhận đã đọc**: phía nhân viên là danh sách văn bản tôi phải đọc, hạn xác nhận và trạng
  thái Chưa xác nhận, Đã xác nhận, Quá hạn xác nhận; phía quản lý là báo cáo theo văn bản và
  theo khoa với danh sách chưa xác nhận để nhắc việc, xuất danh sách phục vụ kiểm tra chất lượng.
  Báo cáo ghi rõ xác nhận gắn phiên bản nào, tại thời điểm nào, không suy diễn thành đã hiểu.

Trạng thái văn bản dùng đúng tám nhãn chữ: Bản nháp, Đang lấy ý kiến, Chờ phê duyệt, Đang hiệu
lực, Sắp đến hạn rà soát, Quá hạn rà soát, Đã thay thế, Đã bãi bỏ. Trạng thái xác nhận dùng ba
nhãn: Chưa xác nhận, Đã xác nhận, Quá hạn xác nhận. Trường bắt buộc của một văn bản: mã văn bản
duy nhất không đổi qua các phiên bản, tên văn bản, loại văn bản, khoa chủ quản, chủ sở hữu, căn
cứ ban hành, đối tượng áp dụng, mức độ phổ biến, ngày hiệu lực, ngày rà soát, tóm tắt thay đổi;
thiếu một trường thì không trình phê duyệt được. Tệp đính kèm toàn văn lưu kèm mã kiểm tra toàn
vẹn, thay tệp là tăng phiên bản, không ghi đè tệp của phiên bản đang hiệu lực.

## 5. Đề xuất P0–P2 đo được

### P0 — sổ đăng ký và thư viện bản đang hiệu lực, làm trước

- Sổ đăng ký chính sách với mã văn bản duy nhất, chủ sở hữu, khoa chủ quản, phiên bản, ngày hiệu
  lực, ngày rà soát và tám trạng thái ở mục 4; tiêu chí đạt: 100% văn bản Đang hiệu lực có đủ
  trường bắt buộc, số mã văn bản có hai phiên bản Đang hiệu lực cùng lúc bằng 0.
- Thư viện chỉ hiển thị bản Đang hiệu lực theo mặc định và tra cứu được phiên bản tại một ngày
  trong quá khứ; tiêu chí đạt: kiểm thử với tối thiểu 20 văn bản mẫu gồm bản đã thay thế và đã
  bãi bỏ, tra cứu theo ngày đúng 100% trường hợp, bản nháp không xuất hiện trong thư viện của
  nhân viên thường.
- Luồng soạn thảo, lấy ý kiến, phê duyệt, ban hành tách người, chặn tự phê duyệt; tiêu chí đạt:
  kiểm thử vai trò cho thấy người soạn không phê duyệt được văn bản của mình trong 100% trường
  hợp, mọi lần chuyển trạng thái ghi người thực hiện và thời điểm.
- Cảnh báo rà soát tại 90, 30 và 7 ngày, trạng thái Quá hạn rà soát tự chuyển sau ngày rà soát;
  tiêu chí đạt: văn bản quá hạn rà soát mà không gắn cảnh báo trên thư viện bằng 0, gia hạn quá 1
  lần hoặc quá 90 ngày bị chặn 100% trường hợp kiểm thử.

### P1 — xác nhận đã đọc theo phiên bản và báo cáo kiểm tra chất lượng

- Gán đối tượng phải đọc theo khoa, vai trò, chức danh, lưu ảnh chụp danh sách tại thời điểm ban
  hành, gán bổ sung cho nhân viên mới và nhân viên chuyển khoa; tiêu chí đạt: đối tượng xác nhận
  khớp ảnh chụp tối thiểu 99% khi đối chiếu mẫu, nhân viên ngoài đối tượng không bị gán việc.
- Xác nhận đã đọc gắn đúng phiên bản, hạn 14 ngày thường và 72 giờ khẩn, nhắc ngày thứ 3, ngày
  thứ 7, ngày cuối hạn, leo thang trưởng khoa và phòng quản lý chất lượng; tiêu chí đạt: xác
  nhận phiên bản cũ không tính cho phiên bản mới trong 100% trường hợp, tỉ lệ xác nhận đúng hạn
  của văn bản Bắt buộc xác nhận đạt tối thiểu 95% sau 3 tháng vận hành thử, số xác nhận thay mặt
  bằng 0.
- Báo cáo theo văn bản và theo khoa, xuất danh sách chưa xác nhận phục vụ kiểm tra chất lượng
  theo Thông tư 19/2013/TT-BYT; tiêu chí đạt: báo cáo xuất trong tối đa 10 giây với 5.000 bản
  ghi xác nhận, số liệu báo cáo khớp sổ xác nhận 100% khi đối chiếu mẫu.

### P2 — nâng cao sau khi P0 và P1 ổn định

- Liên kết văn bản với tiêu chí chất lượng bệnh viện và văn bản cấp trên, cảnh báo rà soát sớm
  khi văn bản cấp trên thay đổi; tiêu chí đạt: 100% văn bản lâm sàng gắn tối thiểu một căn cứ cấp
  trên, cảnh báo rà soát sớm phát trong 1 ngày làm việc kể từ khi ghi nhận văn bản cấp trên mới.
- Câu hỏi kiểm tra hiểu biết ngắn cho văn bản rủi ro cao, tách khỏi xác nhận đã đọc và nối với
  đào tạo vòng 76; tiêu chí đạt: chỉ áp cho tối đa 10% văn bản rủi ro cao nhất, kết quả không
  dùng để chặn chuyên môn, tỉ lệ hoàn thành đạt tối thiểu 90% trong hạn xác nhận.
- Thống kê vòng đời phục vụ hội đồng quản lý chất lượng: thời gian từ soạn thảo tới ban hành,
  tỉ lệ văn bản rà soát đúng hạn, văn bản quá hạn theo khoa chủ quản; tiêu chí đạt: tỉ lệ văn
  bản rà soát đúng hạn đạt tối thiểu 98% theo quý, báo cáo quý xuất tự động không cần tổng hợp
  tay.

## 6. Rủi ro, giới hạn và phê duyệt của senior

Rủi ro lớn nhất là hình thức hóa: bệnh viện ban hành nhiều văn bản, nhân viên bấm xác nhận cho
xong, tỉ lệ đẹp nhưng thực hành không đổi. Giảm thiểu bằng cách giới hạn Bắt buộc xác nhận cho
văn bản thật sự cần, bắt buộc tóm tắt thay đổi ngắn gọn ở đầu mỗi phiên bản, và ghi rõ trong mọi
báo cáo xác nhận đã đọc không chứng minh đã hiểu hay làm đúng. Rủi ro thứ hai là sổ chính sách
thành nơi chứa văn bản trái quy định cấp trên mà không ai rà soát; giảm thiểu bằng trường căn cứ
ban hành bắt buộc, rà soát sớm khi văn bản cấp trên thay đổi và chủ sở hữu chịu trách nhiệm theo
từng văn bản. Rủi ro thứ ba là dữ liệu xác nhận bị dùng để kỷ luật máy móc; giảm thiểu bằng phân
quyền xem báo cáo, tối thiểu hóa dữ liệu theo Nghị định 13/2023/NĐ-CP và nguyên tắc không chặn
chuyên môn, không xếp hạng thi đua đã chốt ở mục 2.5. Giới hạn còn lại: vòng này không soạn nội
dung chính sách thay bệnh viện, không quyết định thẩm quyền phê duyệt của cơ sở thật, không thay
hệ thống quản lý văn bản hành chính của cơ quan chủ quản, và mọi ngưỡng chu kỳ, hạn xác nhận đều
là quyết định tự chọn cần cơ sở thật xác nhận khi triển khai.

**Phê duyệt cấu trúc của senior**: Senior tự phê duyệt cấu trúc bốn màn hình Tổng quan chính
sách, Thư viện chính sách, Hàng đợi rà soát và phê duyệt, Xác nhận đã đọc theo mẫu 3, tám trạng
thái văn bản, ba trạng thái xác nhận, chu kỳ rà soát 24 tháng và 36 tháng, cảnh báo 90, 30, 7
ngày, hạn xác nhận 14 ngày và 72 giờ khẩn, cùng thứ tự P0, P1, P2 ở mục 5. Lý do phê duyệt:
chủ đề chưa trùng vòng 54–83, bám nghĩa vụ ban hành, phổ biến, kiểm định tại Điều 6 Thông tư
19/2013/TT-BYT và trách nhiệm chất lượng tại Điều 60 Luật Khám bệnh, chữa bệnh năm 2023, học cơ
chế kiểm soát tài liệu của NHS trust và chiến dịch xác nhận theo phiên bản của nền tảng quản lý
chính sách bệnh viện, không bịa năng lực của Epic, Oracle Health, MEDITECH, TrakCare, VNPT HIS,
Viettel HIS hay FPT eHospital, và mọi chỉ số đều đo được bằng kiểm thử hoặc báo cáo vận hành.

## 7. Nguồn tham khảo phân hạng

Hạng A:

- Luật Khám bệnh, chữa bệnh năm 2023, Điều 57, Điều 58, Điều 60.
- Thông tư 19/2013/TT-BYT về quản lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh viện,
  Điều 2, Điều 3, Điều 6, Điều 7: https://thuvienphapluat.vn/van-ban/The-thao-Y-te/Thong-tu-19-2013-TT-BYT-quan-ly-chat-luong-dich-vu-kham-chua-benh-tai-benh-vien-199707.aspx
- Quyết định 6858/QĐ-BYT ngày 18/11/2016 ban hành Bộ tiêu chí chất lượng bệnh viện Việt Nam.
- Cambridgeshire and Peterborough NHS Foundation Trust, Trust-Wide Document Control Policy:
  https://www.cpft.nhs.uk/download/cp05-trustwide-document-control-policy.pdf?ver=22060
- North Cumbria Integrated Care NHS Foundation Trust, Policy Development and Management:
  https://staff.cumbria.nhs.uk/download_file/20911/0
- St George's, Epsom and St Helier University Hospitals and Health Group, Policy on the
  Development, Approval and Governance of Policy and Procedural Documents:
  https://www.suttonhealthandcare.nhs.uk/download/policy-on-the-development-approval-and-governance-of-policy-and-procedural-documents-geshpol0033.pdf?ver=58288

Hạng B:

- VNPT, VNPT HIS và hệ thống thông tin bệnh viện: https://vnpt.vn/doanh-nghiep/tu-van/his-la-gi.html
- FPT IS, FPT eHospital 2.0+: https://fpt-is.com/en/ehospital-2-0/
- FPT IS, FPT.EMR: https://fpt-is.com/en/emr/
- Nền tảng quản lý chính sách RLDatix qua đơn vị triển khai Moraph:
  https://apps.moraph.com/marketplace/policy-management

Hạng C:

- Phân tích thứ cấp về phần mềm quản lý chính sách bệnh viện, NAVEX PolicyTech, MedTrainer,
  Symplr Policy Manager: https://gitnux.org/best/hospital-policy-management-software/
- Tuyên bố tích hợp nền tảng quản lý chính sách với Epic, Oracle Health, MEDITECH của bên thứ
  ba, chưa xác minh văn bản gốc của các hãng: https://complygovern.com/service/policy-hub.html
- Tin tức về Quyết định 3757/QĐ-BYT và TCCS 01:2026/BYT, chưa xác minh văn bản gốc:
  https://nc23.cnnd.vn/bo-y-te-ban-hanh-bo-tieu-chuan-chat-luong-nang-cao-doi-voi-benh-vien-gom-hang-nghin-tieu-chi-169261201173958972.htm
- Viettel Digital Hospital qua báo điện tử ứng dụng:
  https://dientuungdung.vn/viettel-digital-hospital-chuyen-doi-so-toan-dien-cho-nganh-y-te-8594.html
