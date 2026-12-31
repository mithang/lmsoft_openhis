# Nghiên cứu vòng 82 — web-base-web: chất lượng dữ liệu danh mục nền và điểm sẵn sàng liên thông BHYT, Bộ Y tế

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 82 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không tự sửa, gộp hay xóa bản ghi danh mục thật, không tự gửi dữ liệu
> lên Cổng Giám định BHYT hay cơ quan nhà nước, và không thay quyết định của lãnh đạo bệnh viện
> về ngưỡng chặn xuất dữ liệu áp dụng cho cơ sở thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền, danh mục thuốc, danh mục thu phí |
| Nền mã nguồn | `6c4ab5a5d` |
| Nhánh nghiên cứu | `dot-r82-baseweb-research` (worktree `~/workspace/wt-r82-research`) |
| Chủ đề vòng này | Chất lượng dữ liệu danh mục nền và điểm sẵn sàng liên thông (BHYT, Bộ Y tế): phát hiện trùng, thiếu, sai mã, mã hết hiệu lực và giá trị mặc định quá mức; hàng đợi sửa dữ liệu có phê duyệt; chỉ số chất lượng theo khoa và cơ sở; cổng chặn xuất dữ liệu khi chưa đạt ngưỡng |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–81. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm Ctrl+K,
quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel, chứng nhận quyền kèm
tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn (ConceptMap), phê duyệt hai người (maker-checker),
trùng bản ghi, hiệu năng và tìm không dấu, khóa API, phân cấp danh mục đa cơ sở,
mật khẩu và xác thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lưu trữ và hủy hồ sơ kèm niêm phong pháp lý,
truy cập khẩn cấp phá kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời
gian hiệu lực, đào tạo và chứng chỉ hành nghề, hộp thư công việc quản trị kèm SLA, kiểm soát truy
cập theo ca trực và bàn giao ca điện tử, ứng phó sự cố an ninh mạng và khôi phục vận hành HIS,
quản lý nhà cung cấp và bên thứ ba chạm dữ liệu HIS, sổ đăng ký hoạt động xử lý dữ liệu và hồ sơ
đánh giá tác động bảo vệ dữ liệu cá nhân. Các vòng đó trả lời danh mục được tạo, duyệt, ánh xạ,
phiên bản hóa và lưu trữ ra sao. Vòng 82 trả lời câu hỏi đo lường đứng trên tất cả: danh mục nền
hiện tại sạch tới mức nào, lỗi nằm ở khoa hay cơ sở nào, ai phải sửa lỗi nào theo hạn nào, và khi
nào dữ liệu đủ sạch để xuất liên thông mà không bị trả về, treo hồ sơ hay xuất toán.

Cần phân biệt rõ với các vòng gần nhất. Trùng bản ghi ở vòng trước xử lý cặp bản ghi nghi trùng
như một nghiệp vụ gộp; vòng này đo trùng như một chiều chất lượng trên toàn bộ danh mục, cùng với
thiếu, sai mã, hết hiệu lực và mặc định quá mức, rồi xếp mọi lỗi vào một hàng đợi sửa có phê duyệt
chung. Ánh xạ mã chuẩn vòng 64 xây bảng tương đương mã địa phương sang mã dùng chung; vòng này
kiểm tra mã đã ánh xạ có còn tồn tại, còn hiệu lực và nhất quán tại thời điểm xuất hay không, tức
là kiểm chứng kết quả của ánh xạ chứ không xây lại bảng ánh xạ. Phiên bản danh mục theo thời gian
hiệu lực vòng 75 cho phép biết mã nào hiệu lực lúc nào; vòng này dùng chính thông tin đó để phát
hiện mã đã hết hiệu lực vẫn đang được dùng trong danh mục đang hoạt động. Phê duyệt hai người vòng
65 là cơ chế duyệt thay đổi nhạy cảm; vòng này tái sử dụng cơ chế đó cho đề xuất sửa dữ liệu, không
tạo thêm một luồng duyệt song song. Sổ đăng ký hoạt động xử lý vòng 81 ghi mục đích xử lý và căn
cứ pháp lý; vòng này đo tính chính xác của chính dữ liệu được xử lý, là bằng chứng vận hành cho
nguyên tắc chính xác mà vòng 81 đăng ký trên giấy tờ.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật, cơ quan nhà nước và tài liệu chính thức của nhà cung cấp:
  Thông tư 13/2025/TT-BYT, Quyết định 130/QĐ-BYT về chuẩn và định dạng dữ liệu đầu ra, Luật Bảo vệ
  dữ liệu cá nhân số 91/2025/QH15, NHS England Digital với chỉ số DQMI, Oracle với tài liệu làm
  sạch dữ liệu chỉ mục người bệnh chủ, InterSystems với nền tảng liên thông. Dùng để khẳng định
  nghĩa vụ, chuẩn dữ liệu đầu ra và cách tính chỉ số đã công bố.
- **Hạng B** — cơ quan y tế địa phương, bảo hiểm xã hội và tổ chức triển khai thật: Sở Y tế Hà
  Tĩnh, Bảo hiểm xã hội Việt Nam, tài liệu chuyển đổi sang MEDITECH Expanse của đối tác triển khai.
  Dùng cho cách vận hành thật: chuẩn hóa danh mục dùng chung, trích xuất dữ liệu đầu ra, khớp
  người bệnh và hàng đợi rà soát.
- **Hạng C** — phân tích thứ cấp về lỗi XML, mã danh mục lỗi thời, quản trị dữ liệu chủ và tích
  hợp. Chỉ dùng làm gợi ý kiểm chứng, không thay văn bản gốc; mọi số hiệu văn bản chỉ thấy ở hạng
  C đều ghi rõ chưa xác minh văn bản gốc trong tài liệu này.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công khai
ngưỡng điểm chất lượng danh mục, công thức điểm sẵn sàng xuất dữ liệu hay màn hình hàng đợi sửa
dữ liệu của từng bệnh viện khách hàng; tài liệu này không bịa tên màn hình, tên trường hay ngưỡng
số của các hãng. Ngưỡng nào do senior tự quyết cho OpenHIS thì ghi rõ là quyết định tự chọn.
Tương tự, VNPT HIS, Viettel HIS và FPT eHospital công bố năng lực liên thông và chuẩn hóa danh mục
dùng chung, nhưng không nguồn công khai nào trong phạm vi nghiên cứu này mô tả một điểm sẵn sàng
liên thông theo khoa, hàng đợi sửa dữ liệu có phê duyệt hay cổng chặn xuất theo ngưỡng của ba hãng;
không suy diễn rằng sản phẩm của họ đã có sẵn chức năng này.

Hiện trạng thật của web-base-web tại nền `6c4ab5a5d`, kiểm bằng tìm kiếm trong `src`: chưa có chỉ
số chất lượng dữ liệu danh mục, chưa có điểm sẵn sàng liên thông, chưa có hàng đợi sửa dữ liệu có
phê duyệt, chưa có cổng chặn xuất dữ liệu theo ngưỡng. Cổng hiện có danh mục cơ sở, khoa, thuốc,
thu phí và nhãn mã BHYT trong lớp nhãn mã, tức là đã có dữ liệu nền và một phần ngữ nghĩa BHYT,
nhưng chưa có lớp đo lường nào cho biết danh mục đó sạch tới đâu trước khi dữ liệu chảy sang cổng
liên thông. Đây là khoảng trống quản trị dữ liệu, không phải lỗi vận hành của màn hình hiện có.

## 2. Đối chiếu sản phẩm tương tự thật

### 2.1 NHS và DQMI: mô hình đo chất lượng dữ liệu công khai rõ nhất

NHS England công bố chỉ số trưởng thành chất lượng dữ liệu DQMI, đo theo từng trường dữ liệu trên
các bộ dữ liệu quốc gia với bốn chiều: độ bao phủ (coverage, dữ liệu có nhận đủ từ nguồn kỳ vọng
không), tính đầy đủ (completeness, trường có giá trị kỳ vọng không), tính hợp lệ (validity, giá
trị có thỏa chuẩn và quy tắc nghiệp vụ không) và mức dùng giá trị mặc định quá mức (excessive
default values). Điểm từng trường được tính từ số bản ghi hợp lệ và đầy đủ trừ phần mặc định vượt
ngưỡng cho phép, rồi tổng hợp thành điểm tổ chức; kết quả công bố hằng tháng, có báo cáo tương tác
để tổ chức khoan sâu xuống bộ dữ liệu và trường gây mất điểm, và được đưa vào điều kiện hợp đồng
chuẩn của NHS gắn với kế hoạch cải thiện chất lượng dữ liệu. Bài học cho OpenHIS có ba phần. Thứ
nhất, điểm tổng không bao giờ đứng một mình: luôn khoan sâu được tới danh mục, trường và bản ghi
gây lỗi, nếu không điểm số chỉ là trang trí. Thứ hai, giá trị mặc định là một loại lỗi riêng, vì
mã mặc định như khoa khám chung, mã chẩn đoán chung hay mã cơ sở mặc định lấp đầy trường nhưng
không mang thông tin thật, đúng kiểu lỗi làm dữ liệu liên thông qua được kiểm tra hình thức mà sai
nội dung. Thứ ba, chỉ số phải gắn với kế hoạch cải thiện có chủ sở hữu và hạn, nếu không đo xong
rồi để đó. Giới hạn của DQMI cũng được chính tài liệu NHS và phân tích liên quan thừa nhận: chỉ số
tự động không phát hiện được dữ liệu sai nhưng hợp lệ về hình thức; phần đó cần người am hiểu dữ
liệu và bối cảnh lâm sàng rà soát, nên hàng đợi sửa của OpenHIS phải có bước người duyệt, không
chỉ có bộ quét tự động.

### 2.2 Epic, Oracle Health, MEDITECH, TrakCare: làm sạch trước, khớp danh tính, hàng đợi rà soát

Tài liệu chính thức của Oracle về chỉ mục người bệnh chủ mô tả quy trình phân tích và làm sạch dữ
liệu gồm hồ sơ hóa dữ liệu (Data Profiler), làm sạch và chuẩn hóa (Data Cleanser), tách bản ghi tốt
và bản ghi lỗi kèm lý do từng bản ghi bị loại, chạy lặp lại cho tới khi không còn bản ghi lỗi, rồi
mới nạp vào hệ thống chủ. Đây là mẫu vận hành cốt lõi cho vòng này: quét tạo danh sách lỗi có lý
do đọc được, sửa theo hàng đợi, quét lại để chứng minh lỗi đã hết, và chỉ dữ liệu qua được cổng
kiểm tra mới được đi tiếp. Tài liệu chuyển đổi sang MEDITECH Expanse của đối tác triển khai nhấn
mạnh ánh xạ và chuyển đổi dữ liệu, chỉ mục người bệnh chủ doanh nghiệp, khớp người bệnh và bước
kiểm chứng trước khi vận hành chính thức; dữ liệu bẩn nạp thẳng vào hệ thống mới sẽ làm hỏng tính
liên tục lâm sàng ngay ngày đầu. Phân tích tích hợp hạng C về Epic, Oracle Health, MEDITECH và
TrakCare cùng chỉ ra một mẫu chung: khớp danh tính theo quy tắc định danh, họ tên, ngày sinh và địa
chỉ; ánh xạ thuật ngữ sang mã chuẩn; và hàng đợi rà soát để nhân viên phê duyệt các cặp gần khớp
thay vì hệ thống tự gộp. InterSystems công bố nền tảng liên thông hỗ trợ HL7 FHIR, HL7 V2, IHE,
CDA và DICOM cùng chuyển đổi giữa các biểu diễn, và phân tích triển khai TrakCare cảnh báo giao
diện hai chiều hỏng thường không phải vì không gửi được thông điệp, mà vì tạo trùng người bệnh,
lệch thời điểm, xử lý xác nhận sai hoặc ghi đè thay đổi lâm sàng. Bài học rút ra: liên thông là
hạ tầng an toàn, không phải nút xuất tệp; chất lượng danh mục nền là điều kiện tiên quyết của liên
thông, vì mã khoa, mã dịch vụ, mã thuốc và mã cơ sở sai sẽ nhân lỗi ra mọi thông điệp. OpenHIS
không sao chép màn hình của hãng nào; OpenHIS lấy mẫu vận hành đã chứng minh: hồ sơ hóa, tách lỗi
kèm lý do, hàng đợi người duyệt, quét lại, cổng chặn trước khi xuất.

### 2.3 VNPT HIS, Viettel HIS, FPT eHospital và thực tế liên thông BHYT tại Việt Nam

Thực tế Việt Nam cho thấy chuẩn hóa danh mục dùng chung là điều kiện của liên thông từ rất sớm.
Sở Y tế Hà Tĩnh ghi nhận các bệnh viện dùng VNPT-HIS đã chuẩn hóa trên 90% danh mục theo danh mục
dùng chung của Bộ Y tế, trích xuất được dữ liệu đầu ra khám chữa bệnh BHYT và đẩy dữ liệu lên cổng
giám định của bảo hiểm xã hội; Viettel triển khai phần mềm quản lý khám chữa bệnh BHYT tại tuyến cơ
sở với trích xuất dữ liệu đầu ra đáp ứng yêu cầu. Bảo hiểm xã hội Việt Nam ghi nhận Bộ Y tế đã ban
hành chuẩn trích xuất dữ liệu và bộ mã danh mục dùng chung gồm danh mục dịch vụ kỹ thuật, tân dược,
thuốc và vị thuốc y học cổ truyền, bệnh y học cổ truyền, ICD-10, máu và chế phẩm máu, mã cơ sở
khám chữa bệnh, vật tư y tế; các doanh nghiệp công nghệ thông tin đối tác gồm Viettel, VNPT và FPT
cùng thử nghiệm kết nối dữ liệu giữa các cơ sở khám chữa bệnh. Cùng nguồn đó cũng chỉ rõ khó khăn
gốc: hệ thống danh mục dùng chung giữa cơ quan bảo hiểm xã hội và cơ sở khám chữa bệnh chưa đầy đủ
và thay đổi nhiều, cơ sở chưa phối hợp chặt để thống nhất danh mục. Yêu cầu kỹ thuật được nhắc lại
trong cùng hệ thống văn bản hướng dẫn: HIS phải chuẩn hóa toàn bộ danh mục dùng chung đang sử dụng
theo danh mục do Bộ Y tế và cơ quan có thẩm quyền ban hành, LIS và RIS/PACS áp dụng chuẩn trong
nước và quốc tế, HL7 và DICOM để liên thông, EMR áp dụng HL7 CDA, và cơ sở phải bảo đảm kết nối
liên thông với Cổng Giám định BHYT cùng nhân lực chuyển dữ liệu điện tử phục vụ giám định, thanh
quyết toán. Bài học thương mại hóa: bệnh viện Việt Nam không thiếu nút xuất XML, họ thiếu công cụ
biết trước danh mục nào sắp làm hồ sơ bị trả về và ai phải sửa trước kỳ gửi; đó là khoảng trống
OpenHIS lấp bằng đo lường và hàng đợi, thay vì thêm một biểu đồ trang trí.

Phân tích thứ cấp hạng C về gửi dữ liệu lên Cổng Giám định BHYT mô tả các nhóm lỗi thực tế: sai mã
hóa UTF-8, ký tự BOM, khai báo mã hóa không khớp, trùng bản ghi, thiếu bản ghi và sai liên kết mã
giữa các bảng dữ liệu; đồng thời cảnh báo danh mục dùng chung BHYT không đổi phiên bản theo một
lịch duy nhất, mỗi nhóm mã có văn bản ban hành và mốc hiệu lực riêng, nên mã lỗi thời do đổi tên
dịch vụ khác mã lỗi thời do đổi chuẩn dữ liệu đầu ra. Hai cảnh báo này định hình thiết kế vòng 82:
bộ quét phải phân loại lỗi theo nguyên nhân và văn bản chuẩn liên quan, không gộp mọi lỗi thành
một danh sách đỏ; và kiểm tra hình thức tệp xuất (mã hóa, cấu trúc) là một lớp riêng với kiểm tra
nội dung danh mục, cả hai đều phải qua trước khi gửi.

### 2.4 Pattern bị loại bỏ

Các pattern sau bị loại bỏ, ghi rõ để vòng phát triển không làm lại:

- **Một điểm chất lượng duy nhất không khoan sâu được** bị loại bỏ: lãnh đạo thấy điểm thấp mà
  không biết lỗi ở danh mục nào, khoa nào, bản ghi nào thì điểm số không dẫn tới hành động sửa.
- **Tự động gộp bản ghi trùng và tự động sửa mã** bị loại bỏ: gộp nhầm hai khoa, hai thuốc hay hai
  nhân viên là lỗi an toàn và pháp lý; hệ thống chỉ đề xuất, người có thẩm quyền duyệt từng đề xuất
  có ảnh hưởng.
- **Sửa trực tiếp trong danh mục không qua hàng đợi và phê duyệt** bị loại bỏ: mất dấu vết ai sửa
  gì vì sao, không quét lại chứng minh được, và sửa một nơi hỏng liên kết nơi khác mà không ai biết.
- **Nút xuất dữ liệu luôn bấm được kèm cảnh báo bỏ qua không ghi lý do** bị loại bỏ: cổng chặn mà
  ai cũng qua được bằng một cú bấm thì không phải cổng; vượt cổng phải là quyết định có người ký,
  lý do và hạn khắc phục.
- **Bản đồ nhiệt chất lượng chỉ dựa vào màu** bị loại bỏ: vi phạm nguyên tắc không dựa riêng vào
  màu, người khiếm thị màu không đọc được mức chất lượng, in đen trắng mất thông tin.
- **Bảng xếp hạng khoa theo điểm chất lượng để thi đua, phạt** bị loại bỏ: điểm thấp thường do
  danh mục nền dùng chung và lịch sử dữ liệu, không chỉ do khoa; xếp hạng gây che giấu lỗi thay vì
  khai báo lỗi. Chỉ số theo khoa dùng để phân công sửa và hỗ trợ, không dùng để bêu tên.
- **Trí tuệ nhân tạo tự phê duyệt sửa dữ liệu** bị loại bỏ: mô hình có thể gợi ý ứng viên mã đúng
  và xếp ưu tiên hàng đợi, nhưng phê duyệt sửa danh mục nền là quyết định của người chịu trách
  nhiệm, phải có tên, ngày và lý do.

## 3. Pháp lý Việt Nam và quyết định tự chọn

### 3.1 Khung pháp luật và chuẩn dữ liệu liên quan

Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, ban hành ngày 06/6/2025, hiệu
lực từ ngày 21/7/2025. Điều 1 yêu cầu hồ sơ bệnh án điện tử bảo đảm đầy đủ thông tin theo Chương X
Thông tư 32/2023/TT-BYT, kết nối thông tin hồ sơ với số định danh cá nhân, và tuân thủ pháp luật về
dữ liệu, công nghệ thông tin, giao dịch điện tử, an toàn thông tin mạng, an ninh mạng, bảo vệ dữ
liệu cá nhân, lưu trữ và quy định quản lý, kết nối, chia sẻ dữ liệu điện tử của cơ quan nhà nước.
Điều 2 yêu cầu hạ tầng và ứng dụng công nghệ thông tin, sẵn sàng phục hồi và truy xuất dữ liệu khi
cần cho điều trị, kiểm tra, thanh tra, nghiên cứu và quản lý y tế. Điều 4 đặt lộ trình: bệnh viện
triển khai hồ sơ bệnh án điện tử chậm nhất ngày 30/9/2025, các cơ sở khám chữa bệnh khác có người
bệnh nội trú, điều trị ban ngày và ngoại trú chậm nhất ngày 31/12/2026 theo phân tích thứ cấp đối
chiếu cùng văn bản. Hệ quả thiết kế: dữ liệu nền thiếu mã định danh, thiếu trường bắt buộc hoặc
không truy xuất được không chỉ là lỗi kỹ thuật, mà là không đáp ứng yêu cầu đầy đủ thông tin và
kết nối định danh của hồ sơ bệnh án điện tử.

Quyết định 130/QĐ-BYT ngày 18/01/2023 quy định chuẩn và định dạng dữ liệu đầu ra phục vụ quản lý,
giám định, thanh toán chi phí khám chữa bệnh và giải quyết các chế độ liên quan. Điều 1 ban hành
bảng check-in trạng thái khám chữa bệnh và các bảng chỉ tiêu dữ liệu gồm tổng hợp khám chữa bệnh,
chi tiết thuốc, chi tiết dịch vụ kỹ thuật và vật tư y tế, chi tiết dịch vụ cận lâm sàng, diễn biến
lâm sàng, hồ sơ HIV/AIDS, giấy ra viện, tóm tắt hồ sơ bệnh án, giấy chứng sinh, giấy chứng nhận
nghỉ dưỡng thai, giấy chứng nhận nghỉ hưởng bảo hiểm xã hội và giám định y khoa; thông tin dùng
bộ mã Unicode UTF-8, mô tả theo định dạng XML. Điều 2 xác định bảng check-in phục vụ thông báo
trạng thái trên Cổng Tiếp nhận dữ liệu thuộc Hệ thống thông tin giám định BHYT, các bảng chi tiết
phục vụ cơ quan bảo hiểm xã hội quản lý, giám định, thanh toán và quyết toán chi phí BHYT. Điều 3
quy định gửi dữ liệu điện tử XML lên cổng tiếp nhận của bảo hiểm xã hội. Hệ quả thiết kế: mọi mã
danh mục nền xuất hiện trong các bảng này, gồm mã cơ sở, mã khoa, mã dịch vụ kỹ thuật, mã thuốc,
mã vật tư, mã chẩn đoán, đều là điểm có thể làm hồ sơ bị từ chối hoặc xuất toán; cổng chặn xuất
của OpenHIS phải kiểm tra đúng các mã sẽ xuất, không kiểm tra một danh mục trừu tượng không liên
quan tới kỳ gửi.

Các văn bản sửa đổi và liên quan chỉ thấy qua phân tích thứ cấp hạng C, ghi rõ chưa xác minh văn
bản gốc: Quyết định 4750/QĐ-BYT ngày 29/12/2023 và Quyết định 3176/QĐ-BYT ngày 29/10/2024 sửa đổi,
bổ sung Quyết định 130/QĐ-BYT; Quyết định 4210/QĐ-BYT đã hết hiệu lực từ 01/7/2024; một quyết định
năm 2026 mở rộng số bảng dữ liệu và yêu cầu ký số dữ liệu XML từ năm 2026 theo nghị định về BHYT
cũng chỉ có ở nguồn thứ cấp. Tài liệu này không khẳng định số điều, số bảng hay mốc hiệu lực của
các văn bản chưa xác minh đó; vòng phát triển phải kiểm chứng văn bản gốc trước khi mã hóa bất kỳ
quy tắc kiểm tra nào dựa trên chúng, và giao diện phải hiển thị phiên bản chuẩn dữ liệu đang áp
dụng để người dùng biết mình đang được kiểm tra theo chuẩn nào.

Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, hiệu lực từ ngày 01/01/2026, đặt nguyên tắc tại khoản
3 Điều 3: bảo đảm tính chính xác của dữ liệu cá nhân và được chỉnh sửa, cập nhật, bổ sung khi cần
thiết. Hàng đợi sửa dữ liệu của vòng này là cơ chế vận hành của nguyên tắc đó đối với dữ liệu nền
chạm tới cá nhân như nhân viên, người hành nghề và định danh người bệnh trong danh mục; đồng thời
chính hàng đợi sửa cũng chứa dữ liệu cá nhân, nên phải phân quyền theo khoa và cơ sở, ghi nhật ký
truy cập và không xuất danh sách lỗi chứa định danh ra ngoài phạm vi người được phân công sửa.
Thông tư 54/2017/TT-BYT về bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám chữa bệnh là
khung năng lực song song; tài liệu này không viện dẫn số điều cụ thể của thông tư đó vì chưa đối
chiếu văn bản gốc trong phạm vi nghiên cứu vòng 82.

### 3.2 Quyết định tự chọn của senior trong phạm vi được giao

Các quyết định sau là quyết định tự chọn, ghi rõ để lãnh đạo bệnh viện thật rà soát khi triển khai,
không trình bày như quy định của pháp luật hay ngưỡng của hãng nào:

1. **Năm chiều chất lượng đo riêng, không trộn thành một số mờ.** Mỗi danh mục nền được chấm theo
   độ bao phủ, tính đầy đủ, tính hợp lệ của mã, mức trùng lặp và mức dùng giá trị mặc định, lấy
   cảm hứng từ bốn chiều DQMI của NHS và tách trùng lặp thành chiều riêng vì trùng danh mục là lỗi
   đặc thù của dữ liệu nền HIS. Điểm sẵn sàng liên thông là điểm tổng hợp có trọng số công khai
   trong giao diện, luôn kèm năm điểm thành phần và số lỗi chặn.
2. **Lỗi chặn và lỗi cảnh báo tách bạch.** Lỗi chặn gồm thiếu mã bắt buộc cho liên thông, mã không
   tồn tại trong danh mục dùng chung, mã hết hiệu lực vẫn đang dùng, trùng mã định danh, sai liên
   kết khóa ngoại giữa danh mục. Lỗi cảnh báo gồm thiếu trường mô tả, tên viết tắt không chuẩn,
   giá trị mặc định vượt ngưỡng, bản ghi lâu không rà soát. Chỉ lỗi chặn mới đóng cổng xuất; lỗi
   cảnh báo làm giảm điểm và vào hàng đợi theo ưu tiên.
3. **Ngưỡng cổng xuất mặc định tự chọn: 0 lỗi chặn và điểm sẵn sàng liên thông tối thiểu 95 trên
   100 cho phạm vi xuất.** Bệnh viện được cấu hình ngưỡng điểm cao hơn, nhưng không cấu hình được
   việc bỏ qua lỗi chặn; vượt cổng khi chưa đạt ngưỡng chỉ thực hiện được bằng quyết định vượt
   cổng có người ký, lý do, phạm vi dữ liệu và hạn khắc phục, ghi nhật ký kiểm toán và tự hết hạn.
4. **Mọi sửa dữ liệu đi qua hàng đợi có phê duyệt hai người.** Bộ quét tạo việc sửa kèm bằng chứng
   lỗi, người được phân công đề xuất giá trị sửa, người duyệt khác người đề xuất phê duyệt, hệ
   thống áp dụng và quét lại đúng phạm vi đã sửa; sửa hàng loạt cùng một quy tắc được duyệt theo lô
   nhưng từng bản ghi trong lô vẫn liệt kê được và quay lui được.
5. **Chỉ số theo khoa và cơ sở để phân công, không để xếp hạng phạt.** Bảng chỉ số hiển thị số lỗi
   theo chiều, tuổi lỗi trung bình và tỉ lệ sửa đúng hạn theo khoa, cơ sở, kèm xu hướng kỳ trước;
   không hiển thị thứ hạng thi đua, không tô màu nóng lạnh theo vị trí.
6. **Quét theo lịch và quét trước kỳ xuất.** Quét toàn bộ danh mục nền hằng đêm, quét tăng dần khi
   danh mục thay đổi, và quét bắt buộc trên đúng phạm vi dữ liệu sắp xuất trước khi mở cổng; kết
   quả quét có mã lần quét, thời điểm, phiên bản quy tắc và phiên bản chuẩn dữ liệu để đối chiếu
   khi hồ sơ bị trả về.

## 4. Thiết kế áp mẫu 3: trắng trong, một xanh, toàn màn hình

### 4.1 Bố cục và nguyên tắc giao diện

Giữ nguyên mẫu 3: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung
toàn màn hình, nền trắng trong và nghiêm túc, bảng và chữ trước, không thẻ nhiều màu, không dải
màu trang trí, không biểu đồ tròn cho điểm chất lượng. Một mục menu ngang mới trong nhóm quản trị:
Chất lượng dữ liệu. Bên trong là bốn thẻ tab chữ trên nền trắng, đường kẻ dưới màu `#003087` cho
tab đang chọn: Tổng quan chất lượng, Hàng đợi sửa dữ liệu, Chỉ số theo khoa và cơ sở, Cổng xuất
liên thông. Mức chất lượng hiển thị bằng chữ và số đầy đủ, không dựa riêng vào màu: Đạt ngưỡng,
Chưa đạt ngưỡng, Có lỗi chặn, Chờ phê duyệt sửa, Quá hạn sửa, Đã quét lại đạt. Mọi nhãn, thông báo
và báo cáo xuất ra dùng tiếng Việt có dấu đầy đủ; mã danh mục, mã lỗi và tên trường kỹ thuật giữ
nguyên dạng mã. Bảng chiếm toàn bộ chiều rộng màn hình, cột cố định cho mã và trạng thái, cuộn
ngang có kiểm soát trên màn hình hẹp thay vì bóp chữ, hàng cao vừa đủ cho người dùng lớn tuổi,
tiêu điểm bàn phím nhìn thấy rõ, mọi thao tác chính đi được bằng bàn phím và có tên truy cập cho
trình đọc màn hình. Điểm số luôn hiển thị kèm tử số, mẫu số và thời điểm quét, ví dụ 95 trên 100
từ 1.240 trên 1.305 bản ghi đạt, quét lúc giờ nào, theo phiên bản quy tắc nào; không hiển thị một
con số phần trăm trơ trọi không truy vết được.

### 4.2 Bốn màn hình và trường dữ liệu

**Tổng quan chất lượng.** Bảng toàn màn hình theo từng danh mục nền: tên danh mục, tổng số bản ghi
đang hoạt động, điểm độ bao phủ, điểm đầy đủ, điểm hợp lệ mã, điểm trùng lặp, điểm mặc định, điểm
sẵn sàng liên thông, số lỗi chặn, số lỗi cảnh báo, lần quét gần nhất, chủ sở hữu danh mục. Bộ lọc
theo cơ sở, trạng thái đạt ngưỡng và danh mục có lỗi chặn. Chọn một danh mục mở chi tiết lỗi theo
quy tắc: mã quy tắc, mô tả quy tắc bằng tiếng Việt có dấu, văn bản chuẩn liên quan, số bản ghi vi
phạm, ví dụ bản ghi vi phạm đã che định danh khi không thuộc phạm vi người xem, và nút đưa toàn bộ
vi phạm của quy tắc vào hàng đợi sửa.

**Hàng đợi sửa dữ liệu.** Bảng việc sửa toàn màn hình: mã việc, danh mục, bản ghi, quy tắc vi
phạm, giá trị hiện tại, giá trị đề xuất, người được phân công, người đề xuất, người duyệt, hạn
sửa, trạng thái, tuổi lỗi. Trạng thái gồm Mới phát hiện, Đang đề xuất sửa, Chờ phê duyệt, Đã duyệt
chờ áp dụng, Đã áp dụng chờ quét lại, Đã quét lại đạt, Từ chối sửa có lý do, Quá hạn sửa. Màn hình
chi tiết việc sửa hiện bằng chứng lỗi, lịch sử bản ghi, các bản ghi liên quan sẽ bị ảnh hưởng khi
sửa mã, và cảnh báo nếu sửa chạm mã đã xuất liên thông kỳ trước. Người đề xuất không tự duyệt việc
của mình; duyệt theo lô chỉ cho cùng một quy tắc và cùng một kiểu sửa, vẫn liệt kê từng bản ghi.

**Chỉ số theo khoa và cơ sở.** Bảng chỉ số toàn màn hình theo khoa và theo cơ sở: số bản ghi danh
mục thuộc phạm vi, năm điểm thành phần, điểm sẵn sàng liên thông, số lỗi chặn, số việc sửa quá
hạn, tỉ lệ sửa đúng hạn, thay đổi so với kỳ quét trước bằng số và chữ tăng giảm. Không cột thứ
hạng, không huy chương, không màu nóng lạnh; khoa điểm thấp hiện kèm danh sách lỗi chặn cần hỗ trợ
và chủ sở hữu danh mục dùng chung liên quan, vì nhiều lỗi thuộc danh mục dùng chung chứ không thuộc
khoa. Xuất báo cáo kỳ dạng bảng in được đen trắng, một màu xanh cho tiêu đề mục.

**Cổng xuất liên thông.** Màn hình kiểm tra trước xuất cho từng đích liên thông, trước hết là BHYT
theo chuẩn dữ liệu đầu ra và báo cáo Bộ Y tế: phạm vi xuất gồm kỳ, cơ sở, khoa; phiên bản chuẩn dữ
liệu áp dụng; kết quả quét trên đúng phạm vi; số lỗi chặn, số lỗi cảnh báo, điểm sẵn sàng liên
thông so với ngưỡng; danh sách lỗi chặn còn lại liên kết thẳng tới việc sửa trong hàng đợi; kiểm
tra hình thức tệp gồm mã hóa UTF-8, cấu trúc XML và liên kết mã giữa các bảng dữ liệu. Nút xuất chỉ
mở khi 0 lỗi chặn và điểm đạt ngưỡng; khi chưa đạt, nút xuất khóa kèm lý do bằng chữ và danh sách
việc phải sửa, không khóa im lặng. Quyết định vượt cổng, nếu bệnh viện cho phép, là một biểu mẫu
riêng có người ký, lý do, phạm vi, hạn khắc phục và cảnh báo rủi ro bị trả hồ sơ, không phải nút bỏ
qua trong cùng màn hình.

### 4.3 Luồng nghiệp vụ và cổng kiểm soát

Luồng chuẩn: bộ quét chạy theo lịch và khi danh mục thay đổi, sinh lỗi theo quy tắc có mã và phiên
bản, lỗi vào hàng đợi sửa được phân công theo chủ sở hữu danh mục và khoa liên quan, người được
phân công đề xuất sửa, người duyệt phê duyệt, hệ thống áp dụng sửa trong một giao dịch có quay lui,
quét lại đúng phạm vi, lỗi đóng khi quét lại đạt và mở lại nếu tái phát. Trước kỳ xuất liên thông,
cổng xuất quét lại trên đúng phạm vi sắp gửi, chặn xuất khi còn lỗi chặn hoặc điểm dưới ngưỡng,
và ghi biên bản kiểm tra trước xuất gồm mã lần quét, phiên bản quy tắc, phiên bản chuẩn dữ liệu,
số lỗi, điểm, người thực hiện và kết quả gửi thực tế để đối chiếu khi cơ quan tiếp nhận trả hồ sơ.
Mọi chuyển trạng thái việc sửa và mọi quyết định vượt cổng ghi nhật ký kiểm toán: ai, khi nào, từ
trạng thái nào sang trạng thái nào, lý do, giá trị trước và sau. Phân quyền: người xem chỉ số theo
khoa chỉ thấy khoa mình nếu không có quyền toàn cơ sở, người sửa không tự duyệt, chỉ lãnh đạo bệnh
viện hoặc người được ủy quyền ký quyết định vượt cổng và cấu hình ngưỡng. Liên kết vòng trước: quy
tắc kiểm tra mã dùng bảng ánh xạ mã chuẩn vòng 64 và thời gian hiệu lực vòng 75, phê duyệt sửa tái
sử dụng phê duyệt hai người vòng 65, việc sửa quá hạn xuất hiện trong hộp thư công việc quản trị
vòng 77, và hoạt động xử lý dữ liệu của hàng đợi sửa phải có mặt trong sổ đăng ký vòng 81.

## 5. Đề xuất P0–P2 đo được

### P0 — Quét lỗi, hàng đợi sửa và cổng chặn dùng được ngay

- Bộ quy tắc quét cho danh mục nền gồm thiếu mã bắt buộc, mã không tồn tại trong danh mục dùng
  chung, mã hết hiệu lực vẫn đang dùng, trùng mã định danh, sai liên kết khóa ngoại, thiếu trường
  bắt buộc và giá trị mặc định vượt ngưỡng; tiêu chí đạt: 100% quy tắc có mã quy tắc, mô tả tiếng
  Việt có dấu, mức lỗi chặn hoặc cảnh báo và văn bản chuẩn liên quan, kiểm bằng danh mục quy tắc
  không quy tắc nào trống trường.
- Điểm năm chiều và điểm sẵn sàng liên thông theo danh mục, khoa và cơ sở, luôn kèm tử số, mẫu số,
  thời điểm quét và phiên bản quy tắc; tiêu chí đạt: 100% điểm hiển thị truy vết được tới danh
  sách bản ghi vi phạm, kiểm thử đối chiếu số lỗi trên bảng tổng quan khớp số việc trong hàng đợi,
  sai lệch bằng 0.
- Hàng đợi sửa có phê duyệt hai người, quét lại sau áp dụng và quay lui theo lô; tiêu chí đạt: 100%
  sửa dữ liệu trong kiểm thử đi qua hàng đợi, 0 sửa trực tiếp ngoài hàng đợi, 100% việc đã áp dụng
  có kết quả quét lại đạt hoặc mở lại có lý do.
- Cổng chặn xuất liên thông BHYT với ngưỡng mặc định 0 lỗi chặn và điểm tối thiểu 95 trên 100,
  kiểm tra hình thức UTF-8, cấu trúc XML và liên kết mã giữa các bảng; tiêu chí đạt: 100% trường
  hợp kiểm thử còn lỗi chặn bị khóa nút xuất kèm lý do bằng chữ, 0 trường hợp xuất được khi còn
  lỗi chặn mà không có quyết định vượt cổng đã ký.
- Guard kiểm chuỗi trong kiểm thử đơn vị cho tài liệu nghiên cứu và nhãn giao diện tiếng Việt có
  dấu; tiêu chí đạt: kiểm thử vòng 82 xanh, không ký tự CJK trong tài liệu.

### P1 — Chỉ số quản trị, phân công và đối chiếu kỳ gửi

- Chỉ số theo khoa và cơ sở kèm tuổi lỗi, tỉ lệ sửa đúng hạn và xu hướng kỳ trước, không xếp hạng
  thi đua; tiêu chí đạt: tối thiểu 95% lỗi chặn được phân công đúng chủ sở hữu trong dữ liệu kiểm
  thử, 0 lỗi chặn không chủ sở hữu sau mỗi lần quét.
- Nhắc việc sửa sắp quá hạn và leo thang lỗi chặn quá hạn vào hộp thư công việc quản trị; tiêu chí
  đạt: tối thiểu 95% việc sắp quá hạn trong dữ liệu kiểm thử sinh đúng nhắc việc, 0 nhắc việc cho
  việc đã đóng.
- Biên bản kiểm tra trước xuất và đối chiếu kết quả gửi thực tế, gồm hồ sơ bị trả về gắn ngược tới
  quy tắc và bản ghi gây lỗi; tiêu chí đạt: tối thiểu 98% lần xuất trong kiểm thử có biên bản đầy
  đủ mã lần quét, phiên bản quy tắc, phiên bản chuẩn dữ liệu và kết quả gửi, sai lệch đối chiếu
  bằng 0.
- Báo cáo chất lượng dữ liệu một trang cho lãnh đạo: điểm sẵn sàng liên thông toàn cơ sở, lỗi chặn
  còn lại, khoa cần hỗ trợ, việc sửa quá hạn, quyết định vượt cổng còn hiệu lực; tiêu chí đạt: số
  liệu báo cáo khớp truy vấn gốc trong kiểm thử đối chiếu, sai lệch bằng 0.
- Cấu hình ngưỡng theo đích liên thông và theo cơ sở, có lịch sử thay đổi ngưỡng; tiêu chí đạt:
  100% lần đổi ngưỡng ghi người đổi, lý do và thời điểm hiệu lực, ngưỡng lỗi chặn không cấu hình
  bỏ qua được trong kiểm thử phân quyền.

### P2 — Gợi ý sửa, dự báo và cải tiến liên tục

- Gợi ý ứng viên mã đúng cho lỗi sai mã và mã hết hiệu lực dựa trên bảng ánh xạ, tên gần giống và
  lịch sử sửa đã duyệt, người dùng xác nhận từng gợi ý; tiêu chí đạt: tối thiểu 90% gợi ý trong bộ
  dữ liệu mẫu được người kiểm chứng đánh giá đúng ứng viên, 0 gợi ý tự áp dụng không qua phê duyệt.
- Dự báo rủi ro kỳ gửi: ước lượng số hồ sơ có nguy cơ bị trả về dựa trên lỗi chặn còn lại, tốc độ
  sửa và lịch sử trả hồ sơ; tiêu chí đạt: dự báo hiển thị kèm giả định và khoảng tin cậy bằng chữ,
  sai số dự báo được đo sau mỗi kỳ và công bố trong báo cáo chất lượng, không trình bày dự báo như
  cam kết.
- Thư viện quy tắc kiểm tra theo văn bản chuẩn, có phiên bản, ngày hiệu lực và chủ sở hữu quy tắc;
  tiêu chí đạt: tối thiểu 95% quy tắc đang bật có chủ sở hữu và ngày rà soát trong 12 tháng, quy
  tắc quá hạn rà soát bị đánh dấu chữ rõ ràng và không tự tắt.
- Đối chiếu định kỳ danh mục nền với danh mục dùng chung mới nhất và nhật ký thay đổi danh mục để
  phát hiện mã sắp hết hiệu lực trong 90 ngày tới; tiêu chí đạt: báo cáo mã sắp hết hiệu lực chạy
  được trên dữ liệu mẫu, mọi mã sắp hết hiệu lực có việc chuẩn bị trong hàng đợi trước ngày hết
  hiệu lực tối thiểu 30 ngày.
- Chỉ số cải tiến theo quý: tỉ lệ lỗi chặn tái phát, thời gian trung bình từ phát hiện tới quét
  lại đạt, tỉ lệ kỳ xuất đạt ngưỡng ngay lần kiểm tra đầu; tiêu chí đạt: tối thiểu 30% giảm số lỗi
  chặn tái phát sau hai quý vận hành so với quý đầu, đo trên cùng định nghĩa chỉ số.

## 6. Nguồn tham khảo phân hạng

### Hạng A — pháp luật, cơ quan nhà nước và tài liệu chính thức

- Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, Điều 1, Điều 2, Điều 4:
  https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf
- Quyết định 130/QĐ-BYT ngày 18/01/2023, chuẩn và định dạng dữ liệu đầu ra, Điều 1, Điều 2, Điều 3:
  https://luatminhkhue.vn/van-ban/quyet-dinh-130-qd-byt-nam-2023.aspx
- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, khoản 3 Điều 3 nguyên tắc chính xác dữ liệu:
  https://m.thuvienphapluat.vn/van-ban/Bo-may-hanh-chinh/Luat-Bao-ve-du-lieu-ca-nhan-2025-so-91-2025-QH15-625628.aspx
- NHS England Digital, phương pháp tính DQMI và ví dụ tính điểm từng trường dữ liệu:
  https://digital.nhs.uk/data-and-information/data-tools-and-services/data-services/data-quality/data-quality-maturity-index-methodology/appendix-1-example-of-dqmi-calculation
- NHS England Digital, khung chất lượng dữ liệu cho nhà cung cấp dịch vụ và vai trò DQMI:
  https://digital.nhs.uk/data-and-information/data-tools-and-services/data-services/data-quality/framework-for-providers-part-1/measures
- Oracle, hướng dẫn phân tích và làm sạch dữ liệu chỉ mục người bệnh chủ, Data Profiler và Data
  Cleanser: https://docs.oracle.com/cd/E72226_02/doc.401/e68329.pdf
- InterSystems, hướng dẫn công nghệ IRIS for Health, liên thông HL7 FHIR, HL7 V2, IHE, CDA, DICOM:
  https://www.intersystems.com/hu/resources/intersystems-iris-for-health-technology-guide/

### Hạng B — cơ quan địa phương, bảo hiểm xã hội và triển khai thật

- Sở Y tế Hà Tĩnh, VNPT-HIS và Viettel liên thông giám định BHYT, chuẩn hóa danh mục dùng chung:
  https://soyte.hatinh.gov.vn/tin-tuc-su-kien/tin-trong-nganh/day-nhanh-tien-do-ung-dung-cong-nghe-thong-tin-trong-trien-k.html
- Bảo hiểm xã hội Việt Nam, bộ mã danh mục dùng chung và đối tác Viettel, VNPT, FPT thử nghiệm kết
  nối: https://laocai.baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-bhxh-dia-phuong.aspx?CateID=0&ItemID=2462
- Bảo hiểm xã hội Việt Nam, yêu cầu chuẩn hóa danh mục dùng chung, HL7, DICOM, HL7 CDA và liên
  thông Cổng Giám định BHYT:
  https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=10177
- Tài liệu chuyển đổi sang MEDITECH Expanse, ánh xạ dữ liệu, chỉ mục người bệnh chủ và kiểm chứng:
  https://www.rldatix.com/en-nam/wp-content/uploads/sites/4/2026/02/Switching-to-MEDITECH-EXPANSE-Preserving-Data-at-the-Point-of-Care.pdf

### Hạng C — phân tích thứ cấp, chỉ dùng gợi ý kiểm chứng

- Phân tích lỗi gửi dữ liệu XML lên Cổng Giám định BHYT và chuỗi văn bản chuẩn dữ liệu đầu ra, gồm
  các văn bản chưa xác minh văn bản gốc: https://myhospital.vn/tin-tuc/gui-du-lieu-xml-4210-cong-giam-dinh-bhyt/
- Phân tích rà soát danh mục dùng chung BHYT và mã lỗi thời theo từng nhóm văn bản:
  https://myhospital.vn/tin-tuc/ai-ra-soat-danh-muc-dung-chung-bhyt/
- Phân tích lộ trình hồ sơ bệnh án điện tử theo Thông tư 13/2025/TT-BYT:
  https://medicrm.vn/tin-tuc/emr-co-bat-buoc-khong/
- Phân tích quản trị dữ liệu chủ y tế, trùng bản ghi và hàng đợi rà soát khớp danh tính:
  https://www.informatica.com/resources/articles/healthcare-master-data-management.html
- Phân tích tích hợp Epic, Oracle Health, MEDITECH, TrakCare, khớp người bệnh và ánh xạ thuật ngữ:
  https://relevant.software/healthcare-data-integration-services/
- Phân tích giao diện hai chiều TrakCare, trùng người bệnh và quản trị giao diện:
  https://6b.health/insight/intersystems-trakcare-integration-designing-bidirectional-interfaces-between-ehr-and-third-party-systems/

## 7. Phê duyệt cấu trúc của senior

Senior tự phê duyệt cấu trúc nghiên cứu vòng 82 theo các điểm sau: chủ đề chất lượng dữ liệu danh
mục nền và điểm sẵn sàng liên thông chưa trùng vòng 54–81; đối chiếu đủ Epic, Oracle Health,
MEDITECH, TrakCare, NHS, VNPT HIS, Viettel HIS, FPT eHospital với giới hạn trung thực không bịa
chức năng hay ngưỡng chưa công bố; pháp lý và chuẩn dữ liệu Việt Nam lấy Thông tư 13/2025/TT-BYT,
Quyết định 130/QĐ-BYT và khoản 3 Điều 3 Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 làm trục đã
xác minh, các văn bản sửa đổi chỉ thấy ở nguồn thứ cấp ghi rõ chưa xác minh văn bản gốc; quyết
định tự chọn về năm chiều chất lượng, lỗi chặn, ngưỡng 0 lỗi chặn và điểm tối thiểu 95 trên 100
được tách khỏi nghĩa vụ luật định; thiết kế giữ mẫu 3 thanh trên `#003087`, menu ngang, không
thanh bên, toàn màn hình, trắng trong, một xanh, bảng và chữ trước, không dựa riêng vào màu, tiếng
Việt có dấu đầy đủ; đề xuất P0, P1, P2 có chỉ số đo được và cổng kiểm soát không tự gộp bản ghi,
không tự sửa mã, không tự phê duyệt sửa dữ liệu và không tự gửi dữ liệu lên cổng liên thông. Vòng
này chỉ nghiên cứu và phê duyệt cấu trúc; phát triển chức năng, cấu hình ngưỡng thật, sửa dữ liệu
thật của bệnh viện và gửi dữ liệu liên thông thật thuộc các vòng sau dưới điều phối của controller
và quyết định của lãnh đạo bệnh viện.
