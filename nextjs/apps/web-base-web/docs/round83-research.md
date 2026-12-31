# Nghiên cứu vòng 83 — web-base-web: quản trị vòng đời chứng thư số và chữ ký số của nhân viên y tế

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 83 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không tự cấp, gia hạn, tạm dừng hay thu hồi chứng thư thật, không lưu
> khóa bí mật, mã PIN hay thiết bị lưu khóa của bất kỳ người ký nào, và không thay quyết định của
> lãnh đạo bệnh viện về loại chữ ký, nhà cung cấp dịch vụ tin cậy hay quy chế ký của cơ sở thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, chức vụ, tài khoản, vai trò, phân quyền, danh mục thuốc, danh mục thu phí |
| Nền mã nguồn | `199cbc496` |
| Nhánh nghiên cứu | `dot-r83-baseweb-research` (worktree `~/workspace/wt-r83-research`) |
| Chủ đề vòng này | Quản trị vòng đời chứng thư số và chữ ký số của nhân viên y tế: sổ đăng ký chứng thư gắn với tài khoản và giấy phép hành nghề, cảnh báo hết hạn theo mốc, gia hạn, tạm dừng khi mất thiết bị lưu khóa, thu hồi khi nghỉ việc hoặc đổi vị trí, kiểm tra trạng thái tại thời điểm ký, dấu thời gian và bằng chứng kiểm chứng dài hạn cho bệnh án điện tử và đơn thuốc điện tử |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–82. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm Ctrl+K,
quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel an toàn, chứng nhận
quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị, ánh xạ mã chuẩn
(ConceptMap), phê duyệt hai người (maker-checker), trùng bản ghi, hiệu năng danh mục lớn và tìm
không dấu, khóa API và thông tin xác thực tích hợp, phân cấp danh mục đa cơ sở, mật khẩu và xác
thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm phong pháp lý, truy cập khẩn cấp phá
kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh mục theo thời gian hiệu lực, đào tạo
và giấy phép hành nghề, hộp thư công việc quản trị kèm SLA, kiểm soát truy cập theo ca trực và
bàn giao ca điện tử, ứng phó sự cố an ninh mạng, quản lý nhà cung cấp và bên thứ ba, sổ đăng ký
hoạt động xử lý dữ liệu và hồ sơ đánh giá tác động bảo vệ dữ liệu cá nhân, chất lượng dữ liệu
danh mục nền và điểm sẵn sàng liên thông BHYT, Bộ Y tế. Các vòng đó trả lời tài khoản được cấp
quyền, xác thực, đào tạo và giám sát ra sao. Vòng 83 trả lời câu hỏi đứng sau mọi chữ ký trên hồ
sơ: chứng thư nào đang gắn với người ký nào, còn hiệu lực hay đã bị tạm dừng, thu hồi, ai phải
gia hạn trước ngày nào, và nhiều năm sau bệnh viện còn chứng minh được chữ ký hợp lệ tại thời
điểm ký hay không.

Cần phân biệt rõ với các vòng gần nhất. Mật khẩu và xác thực đa yếu tố vòng 70 xác thực người
đăng nhập vào hệ thống; vòng này quản trị chứng thư dùng để ký, là vật chứng pháp lý gắn với
người hành nghề, không phải yếu tố đăng nhập. Giấy phép hành nghề vòng 76 ghi năng lực chuyên
môn được phép hành nghề; vòng này gắn chứng thư với giấy phép đó để phát hiện người đã hết giấy
phép nhưng chứng thư còn hiệu lực, hoặc ngược lại. Khóa API vòng 68 quản trị bí mật tích hợp
giữa hệ thống với hệ thống; chứng thư ký của cá nhân không được quản trị như khóa API vì khóa bí
mật thuộc về người ký, bệnh viện không được giữ bản sao. Lưu trữ và niêm phong pháp lý vòng 72
quản trị thời hạn giữ hồ sơ; vòng này bổ sung bằng chứng kiểm chứng chữ ký trong thời hạn đó,
vì hồ sơ giữ vĩnh viễn trong khi chứng thư công cộng tối đa 3 năm. Nhà cung cấp bên thứ ba vòng
80 quản trị hợp đồng và quyền truy cập của nhà thầu; vòng này dùng lại sổ nhà cung cấp cho tổ
chức cung cấp dịch vụ tin cậy nhưng quản trị từng chứng thư, không quản trị hợp đồng. Chất lượng
dữ liệu vòng 82 đo danh mục nền; vòng này đo độ bao phủ chứng thư trên đội ngũ người ký, là một
chiều sẵn sàng khác của cùng cổng quản trị.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — văn bản pháp luật, cơ quan nhà nước và tài liệu chính thức của nhà cung cấp:
  Luật Giao dịch điện tử số 20/2023/QH15, Nghị định 23/2025/NĐ-CP về chữ ký điện tử và dịch vụ
  tin cậy, Nghị định 68/2024/NĐ-CP về chữ ký số chuyên dùng công vụ, Thông tư 13/2025/TT-BYT về
  hồ sơ bệnh án điện tử, Thông tư 26/2025/TT-BYT về đơn thuốc điện tử, NHS England Digital với
  Care Identity Service và thông báo hết hạn thẻ thông minh. Dùng để khẳng định nghĩa vụ, thời
  hạn chứng thư và mốc cảnh báo đã công bố.
- **Hạng B** — cơ quan nhà nước địa phương, nhà cung cấp HIS trong nước và tổ chức triển khai
  thật: cổng thông tin tỉnh về Nghị định 68/2024/NĐ-CP, VNPT với VNPT EMR và ký số từ xa SmartCA.
  Dùng cho cách vận hành thật: cấp mới, gia hạn, thu hồi và tích hợp ký ngay trên HIS, EMR, LIS,
  RIS/PACS.
- **Hạng C** — phân tích thứ cấp về dấu thời gian, phần mềm ký số, quản trị chứng thư trong y tế
  và chữ ký điện tử theo CMS. Chỉ dùng làm gợi ý kiểm chứng, không thay văn bản gốc; mọi số
  hiệu văn bản chỉ thấy ở hạng C đều ghi rõ chưa xác minh văn bản gốc trong tài liệu này.

Giới hạn trung thực bắt buộc: Epic, Oracle Health, MEDITECH và TrakCare không công bố công khai
màn hình sổ đăng ký chứng thư ký của từng bác sĩ, mốc cảnh báo hết hạn hay quy trình thu hồi khi
nghỉ việc của từng bệnh viện khách hàng; tài liệu này không bịa tên màn hình, tên trường hay
ngưỡng số của các hãng. Mốc cảnh báo nào do senior tự quyết cho OpenHIS thì ghi rõ là quyết định
tự chọn. Tương tự, VNPT HIS, Viettel HIS và FPT eHospital công bố năng lực ký số tích hợp và ký
từ xa, nhưng không nguồn công khai nào trong phạm vi nghiên cứu này mô tả một sổ đăng ký vòng
đời chứng thư theo khoa, hàng đợi gia hạn có người phụ trách hay bảng kiểm chứng dài hạn của ba
hãng; không suy diễn rằng sản phẩm của họ đã có sẵn chức năng này.

Hiện trạng thật của web-base-web tại nền `199cbc496`, kiểm bằng tìm kiếm trong `src`: chưa có sổ
đăng ký chứng thư số, chưa có cảnh báo hết hạn chứng thư, chưa có hàng đợi gia hạn và thu hồi,
chưa có kiểm tra trạng thái chứng thư tại thời điểm ký. Cổng hiện có tài khoản, vai trò, phân
quyền, cơ sở và khoa phòng, tức là đã có danh tính người dùng và đơn vị công tác để gắn chứng
thư, nhưng chưa có lớp quản trị nào cho biết người ký nào đang cầm chứng thư nào, còn hạn bao
lâu và phải làm gì khi người đó nghỉ việc, mất thiết bị lưu khóa hay đổi vị trí công tác. Đây là
khoảng trống quản trị, không phải lỗi vận hành của màn hình hiện có.

## 2. Đối chiếu sản phẩm tương tự thật

### 2.1 NHS và Care Identity Service: mô hình vòng đời chứng thư công khai rõ nhất

NHS England Digital vận hành Care Identity Service (CIS) cho nhân viên y tế và chăm sóc xã hội
tại Anh: thẻ thông minh chứa một cặp chứng thư số gắn với danh tính người dùng, phải gia hạn ít
nhất mỗi 3 năm, và người dùng tự gia hạn được trong cửa sổ 90 ngày trước khi hết hạn bằng chính
thẻ còn hiệu lực. Khi chứng thư đã hết hạn, người dùng không tự gia hạn được nữa mà phải gặp trực
tiếp Registration Authority (RA) — cơ quan đăng ký địa phương với các vai trò RA Manager, RA
Agent, Sponsor, ID Checker và Local Smartcard Administrator phân cấp rõ ràng. Thông báo hết hạn
trong CIS2 Authentication đi theo mốc leo thang: 90 ngày, 30 ngày, 14 ngày trước hết hạn rồi mỗi
ngày trong 7 ngày cuối, và người dùng phải xác nhận đã đọc mới tiếp tục xác thực được; bản cập
nhật sau đó nhắc tại 90 ngày, mỗi 7 ngày tới mốc 14 ngày, rồi hằng ngày. Ba bài học rút ra cho
OpenHIS: một, cảnh báo theo mốc cố định và bắt xác nhận, không gửi một thư điện tử rồi thôi;
hai, cửa sổ tự gia hạn có giới hạn và hết hạn là phải gặp người có thẩm quyền trực tiếp, nên
hàng đợi quản trị phải chặn trước khi hết hạn chứ không xử lý sau; ba, vai trò đăng ký và kiểm
tra danh tính tách khỏi vai trò quản trị hệ thống thông thường, đúng tinh thần tách nhiệm vụ đã
chốt ở vòng 62. Khác biệt cần ghi rõ: thẻ NHS chủ yếu xác thực truy cập hệ thống quốc gia, còn
chứng thư tại Việt Nam dùng để ký hồ sơ và đơn thuốc, nên OpenHIS mượn cơ chế vòng đời và mốc
cảnh báo, không mượn nguyên mô hình thẻ.

### 2.2 Epic, Oracle Health, MEDITECH, TrakCare: ký là xác thực cá nhân, không tự động ký thay

Tài liệu công khai về các hệ thống này và hướng dẫn chữ ký hồ sơ bệnh án của CMS cho thấy một
nguyên tắc chung: chữ ký điện tử phải gắn với đúng người thực hiện hoặc chịu trách nhiệm, hệ
thống phải yêu cầu người ký xác thực tại thời điểm ký kèm câu xác nhận nội dung đúng và đầy đủ,
và các hình thức tự động xác thực, ký thay, ký mà chưa đọc bị coi là không hợp lệ. Epic,
Oracle Health (Cerner) và MEDITECH Expanse đều được mô tả có xác thực người dùng, nhật ký kiểm
toán và kiểm soát truy cập phục vụ tuân thủ, nhưng không hãng nào công bố sổ đăng ký chứng thư
ký cá nhân hay mốc cảnh báo hết hạn trong tài liệu công khai đã rà. InterSystems TrakCare cũng
không công bố chi tiết tương tự trong phạm vi nghiên cứu này. Phía hạ tầng, phân tích thứ cấp về
quản trị chứng thư trong y tế cho thấy chứng thư hết hạn là nguyên nhân ngừng dịch vụ thật tại
các hệ thống Epic, Cerner, MEDITECH — giao diện liên thông, cổng người bệnh và trao đổi hồ sơ
đứt khi chứng thư TLS hết hạn — và thực hành tốt là kiểm kê tập trung, cảnh báo trước hạn, gắn
chủ sở hữu cho từng chứng thư. OpenHIS tách hai lớp này: chứng thư hạ tầng thuộc vận hành hệ
thống, còn vòng 83 chỉ quản trị chứng thư ký của con người và tổ chức; bài học chung là kiểm kê
tập trung kèm chủ sở hữu và mốc cảnh báo, áp cho từng người ký thay vì từng máy chủ.

### 2.3 VNPT HIS, Viettel HIS, FPT eHospital và thực tế ký số tại Việt Nam

VNPT công bố VNPT EMR tích hợp ký số từ xa VNPT SmartCA, cho phép ký duyệt ngay trên HIS, EMR,
LIS, RIS/PACS thay vì xử lý qua công đoạn riêng, và phân biệt rõ ba hình thức ký, xác nhận điện
tử của bệnh án điện tử với yêu cầu ký số của đơn thuốc điện tử. Ký từ xa và USB token là hai
phương tiện lưu khóa phổ biến; người ký di chuyển nhiều phòng ưu tiên ký từ xa, người ngồi cố
định một máy dùng token vẫn hợp. Lỗi vận hành phổ biến nhất được ghi nhận là chứng thư hết hạn
hoặc chưa đăng ký với tổ chức chứng thực hợp pháp khiến nhân viên không ký được hoặc hệ thống từ
chối chữ ký. Không nguồn công khai nào trong phạm vi nghiên cứu này cho thấy VNPT HIS, Viettel
HIS hay FPT eHospital công bố sổ đăng ký vòng đời chứng thư theo khoa, hàng đợi gia hạn có hạn
xử lý hay kiểm chứng trạng thái tại thời điểm ký dạng bảng quản trị; khoảng trống đó chính là cơ
hội phân biệt của OpenHIS, với điều kiện không suy diễn ngược rằng đối thủ đã có sẵn.

### 2.4 Pattern bị loại bỏ

Các pattern sau bị loại bỏ, ghi rõ để vòng sau không đề xuất lại:

- **Lưu khóa bí mật hoặc mã PIN của người ký trong HIS** bị loại bỏ: khóa bí mật thuộc về người
  ký trên thiết bị lưu khóa hoặc dịch vụ ký từ xa; bệnh viện giữ bản sao làm mất giá trị chứng
  minh người ký tự ký và biến HIS thành mục tiêu tấn công.
- **Một chứng thư dùng chung cho cả khoa hoặc cả bệnh viện ký thay mọi bác sĩ** bị loại bỏ: chữ
  ký phải truy được tới cá nhân chịu trách nhiệm chuyên môn; chứng thư tổ chức chỉ ký phần trách
  nhiệm của cơ sở, không ký thay tờ điều trị hay đơn thuốc của từng người.
- **Tự động ký khi lưu hồ sơ** bị loại bỏ: ký là hành vi xác nhận có ý thức tại thời điểm ký;
  tự động ký là hình thức bị coi là không hợp lệ trong hướng dẫn chữ ký hồ sơ bệnh án.
- **Ảnh chữ ký quét dán vào biểu mẫu** bị loại bỏ: không mã hóa nội dung, sao chép được sang văn
  bản khác mà không để lại dấu vết, không phải chữ ký số.
- **Chỉ so ngày hết hạn để kết luận chứng thư hợp lệ** bị loại bỏ: chứng thư có hiệu lực là chưa
  hết hạn, không bị tạm dừng và không bị thu hồi; bỏ qua hai trạng thái sau là chấp nhận cả chữ
  ký bằng chứng thư đã thu hồi.
- **Bảng xếp hạng khoa theo tỉ lệ chứng thư sắp hết hạn** bị loại bỏ: biến quản trị an toàn thành
  thi đua hình thức; chỉ hiển thị hàng đợi việc phải làm kèm người phụ trách và hạn.
- **Trí tuệ nhân tạo tự phê duyệt gia hạn hoặc thu hồi** bị loại bỏ: quyết định vòng đời chứng
  thư do người có thẩm quyền thực hiện, hệ thống chỉ nhắc việc và ghi bằng chứng.

## 3. Pháp lý Việt Nam và quyết định tự chọn

### 3.1 Khung pháp luật liên quan

- **Luật Giao dịch điện tử số 20/2023/QH15**: khoản 1 Điều 22 chia chữ ký điện tử theo phạm vi
  gồm chữ ký điện tử chuyên dùng, chữ ký số công cộng và chữ ký số chuyên dùng công vụ; khoản 2
  Điều 23 xác định chữ ký điện tử chuyên dùng bảo đảm an toàn hoặc chữ ký số có giá trị pháp lý
  tương đương chữ ký tay. Khoản 4 Điều 22 là căn cứ cho hình thức xác nhận điện tử khác mà
  Thông tư 13/2025/TT-BYT dẫn chiếu. Dấu thời gian là dữ liệu điện tử gắn với thông điệp dữ liệu
  cho phép xác định thông điệp đã tồn tại tại một thời điểm cụ thể.
- **Nghị định 23/2025/NĐ-CP** về chữ ký điện tử và dịch vụ tin cậy, ban hành 21/02/2025, hiệu
  lực 10/4/2025, bãi bỏ Nghị định 130/2018/NĐ-CP và Nghị định 48/2024/NĐ-CP, và không điều chỉnh
  chữ ký số chuyên dùng công vụ. Điều 3: chứng thư có hiệu lực là chứng thư chưa hết hạn, không
  bị tạm dừng, không bị thu hồi. Điều 7: chứng thư chữ ký số công cộng có hiệu lực tối đa 03
  năm. Khoản 2 Điều 16: người nhận kiểm tra trạng thái chứng thư tại thời điểm ký, không phải
  thời điểm mở tệp. Điều 17 đặt yêu cầu chức năng bắt buộc với phần mềm ký số, gồm kiểm tra hiệu
  lực chứng thư kết nối cổng dịch vụ chứng thực chữ ký số công cộng; phần mềm ứng dụng tích hợp
  ký số phải rà soát, nâng cấp đáp ứng Điều 17 trong hai năm từ ngày nghị định hiệu lực, tức hạn
  10/4/2027 theo phân tích hạng C, cần đối chiếu văn bản gốc trước khi cam kết với khách hàng.
  Điều 32: dấu thời gian phải do tổ chức cung cấp dịch vụ cấp dấu thời gian được cấp phép phát
  hành, người nhận tự chịu trách nhiệm nếu bỏ qua kiểm tra hoặc đã biết chứng thư liên quan bị
  tạm dừng, thu hồi, hết hạn mà vẫn chấp nhận. Thuê bao phải thông báo trong 24 giờ khi khóa bí
  mật có dấu hiệu bị lộ, bị đánh cắp hoặc bị sử dụng trái phép.
- **Nghị định 68/2024/NĐ-CP** về chữ ký số chuyên dùng công vụ, ban hành 25/6/2024, hiệu lực
  15/8/2024: dịch vụ gồm tạo và phân phối cặp khóa, cấp mới, gia hạn, thay đổi thông tin, thu
  hồi, khôi phục thiết bị lưu khóa bí mật, công bố cơ sở dữ liệu chứng thư trực tuyến, kiểm tra
  chứng thư trực tuyến và cấp dấu thời gian. Chứng thư thuê bao cấp mới hiệu lực tối đa 5 năm,
  gia hạn tối đa 3 năm và chỉ gia hạn 1 lần khi còn ít nhất 30 ngày. Thu hồi khi hết hạn, khóa
  bí mật bị lộ hoặc nghi bị lộ, thiết bị lưu khóa hỏng hoặc thất lạc, theo yêu cầu cơ quan quản
  lý trực tiếp hoặc cơ quan tố tụng; riêng cá nhân còn thu hồi khi đổi vị trí công tác không còn
  phù hợp thông tin chứng thư, nghỉ hưu, thôi việc hoặc từ trần. Tổ chức cung cấp dịch vụ phải
  làm chứng thư hết hiệu lực trong 1 ngày làm việc kể từ khi nhận đề nghị thu hồi. Bệnh viện
  công lập dùng chứng thư chuyên dùng công vụ phải làm việc qua cơ quan quản lý cơ yếu, khác quy
  trình mua chứng thư công cộng; sổ đăng ký của OpenHIS phải phân biệt hai loại này trên từng
  bản ghi.
- **Thông tư 13/2025/TT-BYT** về hồ sơ bệnh án điện tử, ban hành 06/6/2025, hiệu lực 21/7/2025,
  thay Thông tư 46/2018/TT-BYT đã hết hiệu lực: Điều 3 cho phép ba hình thức ký, xác nhận điện
  tử — chữ ký điện tử hợp pháp bao gồm chữ ký số, kỹ thuật sinh trắc học, hoặc hình thức xác
  nhận điện tử khác theo khoản 4 Điều 22 Luật Giao dịch điện tử. Chữ ký số không còn là hình
  thức duy nhất cho bệnh án, nhưng vẫn là lựa chọn có giá trị chứng minh cao và kiểm chứng độc
  lập được. Điều 2 yêu cầu hạ tầng công nghệ thông tin đáp ứng thiết bị, kết nối, lưu trữ, bảo
  mật và phục hồi dữ liệu. Tài liệu đào tạo, báo giá soạn trước tháng 7/2025 ghi chữ ký số là
  bắt buộc cho bệnh án đã lỗi thời, phải đối chiếu lại Điều 3 hiện hành.
- **Thông tư 26/2025/TT-BYT** về đơn thuốc điện tử: Điều 10 mô tả đơn điện tử được lập, hiển thị,
  ký số, chia sẻ và lưu trữ bằng phương thức điện tử; người ký là bác sĩ, y sĩ kê đơn và chịu
  trách nhiệm về đơn của mình, nên dù bệnh án chọn hình thức xác nhận khác, khâu kê đơn vẫn cần
  chữ ký số cho từng người kê đơn. Thứ tự đúng là kê đơn, kiểm tra, xác nhận, ký số rồi mới gửi
  lên Hệ thống đơn thuốc quốc gia, vì đơn đã gửi không sửa, không xóa được.
- **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** và sổ đăng ký xử lý vòng 81: sổ đăng ký chứng
  thư chứa họ tên, khoa, số hiệu chứng thư và trạng thái của nhân viên, là dữ liệu cá nhân của
  người lao động; chỉ thu thập trường cần cho quản trị vòng đời, phân quyền xem theo vai trò và
  không hiển thị số định danh cá nhân đầy đủ trên bảng quản trị.

Lưu ý chưa xác minh văn bản gốc: một số phân tích hạng C nhắc văn bản sửa đổi Nghị định
23/2025/NĐ-CP hiệu lực từ 01/3/2027 và quy chuẩn dấu thời gian QCVN 138:2025/BKHCN áp dụng từ
01/7/2026; các số hiệu này chưa xác minh văn bản gốc trong vòng này, chỉ ghi để vòng triển khai
đối chiếu lại trước khi đưa vào cam kết sản phẩm.

### 3.2 Quyết định tự chọn của senior trong phạm vi được giao

Các quyết định sau là quyết định tự chọn của senior cho OpenHIS, không phải quy định pháp luật
và không phải ngưỡng của hãng nào:

1. **Mốc cảnh báo hết hạn 90, 60, 30, 14 và 7 ngày**: mượn nhịp 90, 30, 14, 7 của NHS CIS2, thêm
   mốc 60 ngày cho thủ tục hành chính tại Việt Nam vì gia hạn chứng thư chuyên dùng công vụ cần
   văn bản đề nghị của cơ quan quản lý trực tiếp và chỉ gia hạn khi còn ít nhất 30 ngày. Từ mốc
   30 ngày, việc gia hạn vào hộp thư công việc quản trị vòng 77 với hạn xử lý và leo thang quá
   hạn; từ mốc 14 ngày nhắc hằng ngày tới người ký và trưởng khoa; còn 7 ngày mà chưa gia hạn
   thì khóa quyền ký đơn thuốc điện tử của tài khoản đó trong HIS cho tới khi chứng thư mới có
   hiệu lực, tránh ký bằng chứng thư sắp hết hạn rồi tranh chấp kiểm chứng.
2. **Một người ký, một chứng thư ký chính đang hiệu lực cho mỗi loại**: hệ thống cảnh báo khi một
   tài khoản gắn hai chứng thư cùng loại đang hiệu lực hoặc một chứng thư gắn hai tài khoản,
   vì cả hai đều phá vỡ truy vết cá nhân. Chứng thư tổ chức, con dấu điện tử của thủ trưởng cơ
   sở đăng ký riêng, không dùng chung sổ với chứng thư cá nhân.
3. **Kiểm tra trạng thái tại thời điểm ký là bắt buộc trong luồng ký**: trước khi chấp nhận chữ
   ký, hệ thống kiểm tra chứng thư chưa hết hạn, không bị tạm dừng, không bị thu hồi tại thời
   điểm ký và lưu kết quả kiểm tra kèm dấu thời gian vào bằng chứng ký; không kiểm tra được
   trạng thái thì xếp chữ ký vào hàng chờ xác minh, không mặc định hợp lệ.
4. **Thu hồi gắn với sự kiện nhân sự, không chờ người ký tự báo**: nghỉ việc, nghỉ hưu, chuyển
   khoa làm sai thông tin chứng thư, mất thiết bị lưu khóa hoặc nghi lộ khóa đều tạo việc thu
   hồi hoặc tạm dừng với hạn 1 ngày làm việc, khớp nhịp xử lý của tổ chức cung cấp dịch vụ
   chuyên dùng công vụ; tài khoản bị khóa đăng nhập theo vòng đời tài khoản không thay thế thu
   hồi chứng thư, vì chứng thư còn dùng được ngoài HIS.
5. **Bằng chứng kiểm chứng dài hạn lưu cùng hồ sơ**: chuỗi chứng thư đầy đủ, kết quả kiểm tra
   trạng thái tại thời điểm ký, dấu thời gian và nhật ký ký được lưu kèm hồ sơ theo thời hạn lưu
   trữ vòng 72, vì chứng thư công cộng tối đa 3 năm trong khi hồ sơ bệnh án giữ dài hơn nhiều;
   hết hạn chứng thư không làm chữ ký đã ký đúng lúc mất hiệu lực, nhưng thiếu bằng chứng thì
   không chứng minh được.
6. **Không lưu khóa bí mật, mã PIN hay ảnh chữ ký**: sổ đăng ký chỉ giữ siêu dữ liệu chứng thư —
   số hiệu, tổ chức cấp, loại chứng thư, phương tiện lưu khóa dạng USB token hay ký từ xa, ngày
   hiệu lực, ngày hết hạn, trạng thái — không giữ bất kỳ bí mật nào của người ký.

## 4. Thiết kế áp mẫu 3: trắng trong, một xanh, toàn màn hình

### 4.1 Bố cục và nguyên tắc giao diện

Giữ nguyên mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên,
nội dung toàn màn hình không gom vào giữa, nền trắng trong và nghiêm túc, bảng và chữ trước,
không thẻ nhiều màu, không chuyển sắc. Trạng thái chứng thư hiển thị bằng chữ tiếng Việt có dấu
đầy đủ kèm biểu tượng, không dựa riêng vào màu: "Còn hiệu lực", "Sắp hết hạn", "Đã hết hạn",
"Đang tạm dừng", "Đã thu hồi", "Chờ xác minh trạng thái". Số ngày còn lại hiển thị dạng số kèm
chữ, ví dụ "Còn 23 ngày", để người quản trị quét nhanh mà không cần đoán màu. Mọi màn hình dùng
chung một bảng toàn chiều ngang với bộ lọc theo khoa, loại chứng thư, trạng thái và mốc hết hạn;
hàng đợi việc dùng lại hộp thư công việc quản trị vòng 77 thay vì tạo hộp thư riêng. Trên điện
thoại, bảng chuyển thành danh sách thẻ một cột giữ nguyên thứ tự ưu tiên theo ngày hết hạn, nút
hành động tối thiểu 44 điểm ảnh, không cuộn ngang.

### 4.2 Bốn màn hình và trường dữ liệu

1. **Tổng quan chứng thư**: bốn con số đầu trang dạng chữ lớn trên nền trắng — tổng chứng thư
   đang hiệu lực, sắp hết hạn trong 90 ngày, đã hết hạn hoặc bị tạm dừng, thu hồi chờ xử lý —
   kèm tỉ lệ bao phủ người ký có chứng thư còn hiệu lực theo khoa. Bấm vào từng con số mở đúng
   danh sách đã lọc tương ứng, không mở trang báo cáo riêng.
2. **Sổ đăng ký chứng thư**: bảng toàn màn hình gồm họ tên người ký, tài khoản, khoa phòng, giấy
   phép hành nghề, loại chứng thư (công cộng, chuyên dùng công vụ, tổ chức), tổ chức cấp, số
   hiệu chứng thư rút gọn, phương tiện lưu khóa, ngày hiệu lực, ngày hết hạn, số ngày còn lại,
   trạng thái và người phụ trách gia hạn. Tìm kiếm không dấu theo họ tên, số hiệu và khoa; xuất
   danh sách theo cơ chế xuất Excel an toàn vòng 61, không xuất số định danh cá nhân đầy đủ.
3. **Hàng đợi vòng đời**: các việc cấp mới, gia hạn, tạm dừng, thu hồi và xác minh trạng thái,
   mỗi việc có người phụ trách, hạn xử lý, căn cứ sự kiện nhân sự và bằng chứng hoàn thành;
   việc quá hạn leo thang theo cơ chế SLA vòng 77. Thao tác nhạy cảm như thu hồi hàng loạt dùng
   phê duyệt hai người vòng 65.
4. **Kiểm chứng chữ ký**: tra cứu theo hồ sơ hoặc đơn thuốc để xem người ký, chứng thư đã dùng,
   kết quả kiểm tra trạng thái tại thời điểm ký, dấu thời gian và chuỗi chứng thư; kết quả hiển
   thị bằng chữ "Hợp lệ tại thời điểm ký", "Không hợp lệ" hoặc "Thiếu bằng chứng kiểm chứng",
   không chỉ biểu tượng màu.

### 4.3 Luồng nghiệp vụ và cổng kiểm soát

Luồng chuẩn: nhân viên mới có giấy phép hành nghề và tài khoản thì tạo việc cấp chứng thư; chứng
thư cấp xong đăng ký vào sổ và gắn tài khoản trước khi mở quyền ký. Hệ thống quét hằng ngày,
tạo việc gia hạn tại mốc 90 ngày, nhắc tại 60, 30, 14, 7 ngày và khóa quyền ký đơn thuốc tại mốc
7 ngày nếu chưa gia hạn xong. Sự kiện nghỉ việc, chuyển khoa, mất thiết bị hoặc nghi lộ khóa tạo
việc tạm dừng hoặc thu hồi hạn 1 ngày làm việc; người ký báo mất thiết bị thì tạm dừng ngay
trong ngày, xác minh xong mới thu hồi hoặc khôi phục. Mỗi lần ký, hệ thống kiểm tra trạng thái
tại thời điểm ký, gắn dấu thời gian và lưu bằng chứng cùng hồ sơ. Cổng kiểm soát gồm: không mở
quyền ký cho tài khoản chưa gắn chứng thư còn hiệu lực khi nghiệp vụ yêu cầu ký số; không chấp
nhận chữ ký của chứng thư đã tạm dừng hoặc thu hồi; không cho một chứng thư gắn hai tài khoản;
không xóa bản ghi chứng thư đã từng ký hồ sơ, chỉ chuyển trạng thái và lưu lịch sử.

## 5. Đề xuất P0–P2 đo được

### P0 — Sổ đăng ký, cảnh báo hết hạn và thu hồi theo sự kiện nhân sự dùng được ngay

- Sổ đăng ký chứng thư gắn 100% chứng thư đang dùng với đúng một tài khoản, một khoa và một
  giấy phép hành nghề; kiểm chứng bằng truy vấn đối chiếu, số bản ghi mồ côi bằng 0.
- Quét hết hạn hằng ngày, tạo việc gia hạn tại mốc 90 ngày và nhắc tại 60, 30, 14, 7 ngày;
  tỉ lệ chứng thư được gia hạn trước ngày hết hạn tối thiểu 98% trong kỳ đo đầu tiên.
- Việc tạm dừng khi mất thiết bị và thu hồi khi nghỉ việc hoàn thành trong 1 ngày làm việc ở
  tối thiểu 95% trường hợp, đo từ nhật ký hàng đợi vòng đời.
- Kiểm tra trạng thái tại thời điểm ký cho 100% chữ ký mới, gồm cả ba trạng thái chưa hết hạn,
  không tạm dừng, không thu hồi; chữ ký không kiểm tra được trạng thái vào hàng chờ xác minh,
  số chữ ký mặc định hợp lệ khi chưa kiểm tra bằng 0.
- Không lưu khóa bí mật, mã PIN hay ảnh chữ ký trong cơ sở dữ liệu; kiểm chứng bằng rà soát
  lược đồ và tìm kiếm mã nguồn, số trường bí mật bằng 0.

### P1 — Bao phủ người ký, kiểm chứng dài hạn và đối chiếu tổ chức cấp

- Bảng bao phủ theo khoa: tỉ lệ người có quyền ký sở hữu chứng thư còn hiệu lực tối thiểu 95%
  toàn viện và không khoa nào dưới 90%, cập nhật hằng ngày.
- Bằng chứng kiểm chứng dài hạn gồm chuỗi chứng thư, kết quả kiểm tra tại thời điểm ký và dấu
  thời gian lưu cùng 100% hồ sơ và đơn thuốc đã ký từ ngày áp dụng; kiểm chứng lại mẫu ngẫu
  nhiên 100 hồ sơ mỗi quý, tỉ lệ kiểm chứng thành công tối thiểu 99%.
- Đối chiếu định kỳ với danh sách trạng thái của tổ chức cấp chứng thư, sai lệch trạng thái giữa
  sổ đăng ký và nguồn cấp bằng 0 sau mỗi kỳ đối chiếu tháng.
- Báo cáo quản trị tháng cho lãnh đạo: chứng thư sắp hết hạn theo khoa, việc quá hạn, thời gian
  xử lý thu hồi trung bình; xuất bản trong 5 ngày làm việc đầu tháng, đúng hạn tối thiểu 95% kỳ.

### P2 — Dự báo nhu cầu cấp mới và cải tiến liên tục

- Dự báo số chứng thư hết hạn theo quý trong 12 tháng tới để lập dự toán gia hạn, sai số dự báo
  tối đa 10% so với thực tế khi không có biến động nhân sự lớn.
- Gợi ý phương tiện lưu khóa theo tính chất công việc, ký từ xa cho người di chuyển nhiều phòng
  và USB token cho vị trí cố định; tỉ lệ người ký hài lòng tối thiểu 90% trong khảo sát sau áp
  dụng, đo bằng phiếu khảo sát nội bộ.
- Rà soát hằng năm quy chế ký của cơ sở theo văn bản hiện hành, gồm đối chiếu Điều 17 Nghị định
  23/2025/NĐ-CP và hạn nâng cấp phần mềm ký số; số điểm không phù hợp còn mở sau rà soát bằng 0
  trong 90 ngày.

## 6. Nguồn tham khảo phân hạng

### Hạng A — pháp luật, cơ quan nhà nước và tài liệu chính thức

- Luật Giao dịch điện tử số 20/2023/QH15, Điều 22 và Điều 23 về chữ ký điện tử, chữ ký số.
- Nghị định 23/2025/NĐ-CP về chữ ký điện tử và dịch vụ tin cậy: Điều 3, Điều 7, khoản 2 Điều
  16, Điều 17, Điều 32.
- Nghị định 68/2024/NĐ-CP về chữ ký số chuyên dùng công vụ: thời hạn cấp mới, gia hạn, thu hồi.
- Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử: Điều 2, Điều 3.
- Thông tư 26/2025/TT-BYT về đơn thuốc điện tử: Điều 10, khoản 8 Điều 12.
- NHS England Digital, Care Identity Service và CIS2 Authentication: digital.nhs.uk/services/care-identity-service
- NHS England Digital, tự gia hạn chứng thư thẻ thông minh và thông báo hết hạn tại mốc 90, 30,
  14, 7 ngày: digital.nhs.uk/services/care-identity-service/smartcard-and-authentication-users/self-renewal-nhs-smartcard-service

### Hạng B — cơ quan địa phương và triển khai thật

- Cổng thông tin tỉnh Lào Cai giới thiệu Nghị định 68/2024/NĐ-CP: laocai.gov.vn
- VNPT, chữ ký số bệnh án điện tử và tích hợp VNPT EMR với ký số từ xa SmartCA: vnpt.vn/doanh-nghiep/tu-van/chu-ky-so-benh-an-dien-tu-quy-dinh-va-cach-trien-khai.html
- Cổng thông tin tỉnh Quảng Ninh giới thiệu Thông tư 46/2018/TT-BYT, văn bản tiền nhiệm đã hết
  hiệu lực, dùng để đối chiếu thay đổi: quangninh.gov.vn

### Hạng C — phân tích thứ cấp, chỉ dùng gợi ý kiểm chứng

- Phân tích dấu thời gian và kiểm tra trạng thái tại thời điểm ký theo Nghị định 23/2025/NĐ-CP:
  fastca.vn, tetra.vn — số hiệu văn bản sửa đổi nhắc trong các bài này chưa xác minh văn bản gốc.
- Phân tích quản trị chứng thư trong y tế và chứng thư hết hạn gây ngừng dịch vụ tại Epic,
  Cerner, MEDITECH: qcecuring.com
- Hướng dẫn chữ ký hồ sơ bệnh án và xác thực người ký của CMS qua bản tin nhà thanh toán:
  bcbsm.com
- Phân tích ký số đơn thuốc điện tử và thực tế Hệ thống đơn thuốc quốc gia: myhospital.vn,
  qub-x.com

## 7. Phê duyệt cấu trúc của senior

Senior tự phê duyệt cấu trúc nghiên cứu vòng 83 như sau: chủ đề quản trị vòng đời chứng thư số và
chữ ký số của nhân viên y tế là chủ đề quản trị mới, không trùng vòng 54–82, bám đúng cổng
web-base-web nơi tài khoản, khoa phòng và phân quyền đã có sẵn để gắn chứng thư. Thiết kế bốn
màn hình tổng quan, sổ đăng ký, hàng đợi vòng đời và kiểm chứng chữ ký áp nguyên mẫu 3 trắng
trong, một xanh `#003087`, menu ngang, không thanh bên, toàn màn hình, bảng và chữ trước, trạng
thái bằng chữ không dựa riêng vào màu, tiếng Việt có dấu đầy đủ. Đề xuất P0–P2 đo được bằng tỉ
lệ gia hạn trước hạn, thời gian thu hồi, độ bao phủ người ký và tỉ lệ kiểm chứng lại thành công,
không đo bằng số màn hình đã vẽ. Các pattern lưu khóa bí mật, chứng thư dùng chung, tự động ký,
ảnh chữ ký quét và chỉ so ngày hết hạn bị loại bỏ vĩnh viễn khỏi thiết kế. Quyết định còn thuộc
lãnh đạo bệnh viện thật — loại chữ ký cho bệnh án, nhà cung cấp dịch vụ tin cậy, quy chế ký nội
bộ — ghi rõ là chờ quyết định của cơ sở, không tự quyết thay. Vòng 83 dừng ở nghiên cứu và phê
duyệt cấu trúc; triển khai mã nguồn thuộc các vòng sau dưới điều phối của controller.
