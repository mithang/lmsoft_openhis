# Nghiên cứu vòng 96 — web-base-web: quản trị vòng đời tài khoản nhân viên, vào làm, điều chuyển, tạm ngưng dài hạn và nghỉ việc, thu hồi quyền và phiên đúng thời điểm, tài khoản cộng tác có hạn và đối soát tài khoản mồ côi, ngủ đông

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 96 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không tạo, khóa hay mở khóa tài khoản
> thật nào và không thay quyết định nhân sự của bệnh viện thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền và người dùng: cơ sở, khoa phòng, tài khoản, vai trò, phân quyền, danh mục; vòng này đặt quản trị vòng đời tài khoản tại đây vì tài khoản là dữ liệu nền dùng chung cho mọi cổng lâm sàng qua đăng nhập một lần, một tài khoản còn sống sau khi nhân viên nghỉ việc là cửa vào mọi hồ sơ bệnh án |
| Nền mã nguồn | `82a4ba286` |
| Nhánh nghiên cứu | `dot-r96-baseweb-research` (worktree `~/workspace/wt-r96-research`) |
| Chủ đề vòng này | Quản trị vòng đời tài khoản nhân viên: sự kiện vào làm, điều chuyển khoa và chức danh, tạm ngưng dài hạn, nghỉ việc và chấm dứt hợp đồng, tài khoản cộng tác, thực tập, bác sĩ thỉnh giảng và nhà thầu có ngày hết hạn bắt buộc, thu hồi vai trò, phiên đăng nhập và quyền ký số đúng thời điểm hiệu lực, đối soát định kỳ với danh sách nhân sự để phát hiện tài khoản mồ côi và tài khoản ngủ đông, và chỉ số an toàn vòng đời đo được |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–95. Đã đối chiếu danh sách chủ đề tiền nhiệm trong
`docs/round*-research.md`: quản trị hệ thống và phân quyền, nhập và xuất Excel an toàn,
chứng nhận quyền định kỳ kèm tách nhiệm vụ, sao lưu và khôi phục cấu hình quản trị, ánh xạ mã chuẩn,
phê duyệt hai người (maker-checker), hiệu năng danh mục lớn và tìm không dấu, khóa API, phân cấp
danh mục đa cơ sở, mật khẩu và xác thực đa yếu tố, bàn hỗ trợ nội bộ HIS, lịch lưu trữ và niêm
phong pháp lý, truy cập khẩn cấp phá kính, quản lý thay đổi và thông báo bảo trì, phiên bản danh
mục theo thời gian hiệu lực, đào tạo và giấy phép hành nghề, hộp thư công việc quản trị kèm SLA,
kiểm soát truy cập theo ca trực và bàn giao ca điện tử, ứng phó sự cố an ninh mạng, quản lý nhà
cung cấp và bên thứ ba, sổ đăng ký hoạt động xử lý dữ liệu cá nhân, chất lượng dữ liệu danh mục
nền, vòng đời chứng thư số và chữ ký số, vòng đời chính sách nội bộ, giám sát sức khỏe vận hành,
bật/tắt tính năng theo cơ sở, môi trường đào tạo giả lập, vận hành liên tục khi HIS gián đoạn,
quản trị hệ thống trí tuệ nhân tạo, vòng đời trang thiết bị y tế, sao lưu khôi phục toàn hệ thống,
quản trị vận hành tích hợp liên hệ thống, quản trị sự cố y khoa, quản trị định danh người bệnh và
hợp nhất hồ sơ trùng, quản trị danh mục thuốc và vật tư y tế. Các vòng đó trả lời ai được cấp
quyền gì, quyền còn đúng không khi rà soát định kỳ, và hệ thống hỏng thì khôi phục thế nào. Vòng
96 trả lời câu hỏi khác: khi quan hệ lao động thay đổi thì tài khoản phải thay đổi theo trong bao
lâu, ai là nguồn sự thật kích hoạt thay đổi đó, và làm sao chứng minh không còn tài khoản nào
sống sót sau ngày nghỉ việc, sau ngày hết hạn cộng tác hay sau khi điều chuyển khỏi khoa cũ.

Cần phân biệt rõ với các vòng gần nhất, vì đây là chủ đề dễ bị coi là đã làm. Chứng nhận quyền
định kỳ vòng 62 rà soát quyền của người đang làm việc theo chu kỳ; vòng này xử lý sự kiện nhân sự
theo thời điểm, nơi một tài khoản của người đã nghỉ việc còn đăng nhập được một ngày cũng là sự
cố, không chờ tới kỳ rà soát. Mật khẩu và xác thực đa yếu tố vòng 70 bảo vệ cách đăng nhập; vòng
này quyết định tài khoản còn được tồn tại hay không. Truy cập khẩn cấp phá kính vòng 73 mở quyền
ngoại lệ có kiểm soát cho người đang trực; vòng này đóng quyền thường trực khi người đó rời vị
trí. Đào tạo và giấy phép hành nghề vòng 76 quản trị năng lực hành nghề; vòng này quản trị quan
hệ công tác làm căn cứ tồn tại của tài khoản. Kiểm soát theo ca trực vòng 78 giới hạn quyền theo
ca; vòng này giới hạn quyền theo vòng đời công tác. Quản lý nhà cung cấp vòng 80 quản trị tổ chức
bên thứ ba; vòng này quản trị từng tài khoản cá nhân của người cộng tác, thực tập và nhà thầu với
ngày hết hạn bắt buộc. Vòng đời chứng thư số vòng 83 thu hồi chứng thư ký số; vòng này là sự kiện
kích hoạt việc thu hồi đó cùng lúc với vai trò và phiên đăng nhập.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — cơ quan nhà nước, tổ chức chuẩn và tài liệu chính thức của hãng: biểu mẫu và hướng
  dẫn người rời tổ chức của các tổ chức NHS, Oracle về tích hợp Oracle Access Governance với
  Oracle Health EHR, văn bản Bộ Y tế và Chính phủ Việt Nam về hồ sơ bệnh án điện tử, an toàn hệ
  thống thông tin theo cấp độ và bảo vệ dữ liệu cá nhân.
- **Hạng B** — tài liệu bệnh viện triển khai, hiệp hội chuyên ngành và trang sản phẩm chính thức
  của hãng Việt Nam: VNPT HIS và VNPT HSSK, FPT.eHospital, tài liệu đối tác quản trị định danh
  tích hợp Epic về cấp phát và thu hồi tài khoản EMP và SER.
- **Hạng C** — bài tổng hợp, so sánh sản phẩm và blog chuyên ngành: chỉ dùng để gợi ý câu hỏi
  kiểm chứng, không dùng làm căn cứ khẳng định tính năng của Epic, MEDITECH Expanse, TrakCare,
  Viettel HIS hay FPT.eHospital khi hãng không công bố công khai chi tiết vòng đời tài khoản.

Giới hạn trung thực: Epic, MEDITECH và InterSystems không công bố công khai toàn bộ màn hình
quản trị vòng đời tài khoản nội bộ; phần mô tả các hệ này dựa trên tài liệu đối tác tích hợp và
nguồn thứ cấp được ghi rõ, không suy diễn thành khẳng định về mọi phiên bản triển khai. VNPT,
Viettel và FPT công bố phân hệ quản trị người dùng và phân quyền ở mức giới thiệu sản phẩm; chi
tiết quy trình thu hồi tài khoản khi nhân viên nghỉ việc trong từng sản phẩm chưa xác minh văn
bản gốc nên không bịa thành khẳng định. Các ngưỡng thời gian và tỷ lệ trong tài liệu này là quyết
định tự chọn của senior cho OpenHIS, không phải quy định pháp luật, trừ khi ghi rõ căn cứ văn bản.

## 2. Hệ thống quốc tế thật: sự kiện nhân sự là nguồn kích hoạt, không phải phiếu yêu cầu rời rạc

### 2.1 NHS: người rời tổ chức được đánh dấu trước ngày nghỉ, quyền quản trị bị gỡ ngay

Thực hành NHS cho thấy vòng đời tài khoản được vận hành như một quy trình có hạn chót rõ ràng.
Biểu mẫu người rời tổ chức của NHS North East London yêu cầu quản lý trực tiếp gửi biểu mẫu không
muộn hơn một tuần làm việc trước ngày nghỉ để mọi tài khoản công nghệ thông tin được vô hiệu hóa
đúng lúc và thiết bị được thu hồi; tài khoản thư mục bị vô hiệu hóa mặc định, hộp thư bị gỡ khỏi
mọi danh sách phân phối và bị xóa sau 30 ngày không hoạt động. Hướng dẫn NHSmail về người rời và
người vào tổ chức quy định tài khoản được đánh dấu là người rời tổ chức, ở trạng thái đó 30 ngày
rồi đủ điều kiện xóa, khôi phục được tối đa 180 ngày chỉ cho tổ chức cũ, và mọi quyền quản trị
địa phương bị gỡ tự động ngay khi đánh dấu rời tổ chức; trong 30 ngày đó tài khoản có thể được
nối vào tổ chức mới nếu nhân viên chuyển sang một tổ chức NHS khác, thay vì tạo danh tính mới và
để lại danh tính cũ. Tài khoản vắng mặt dài hạn được vô hiệu hóa tối đa 18 tháng rồi mới vào chu
trình xóa, và được kích hoạt lại khi nhân viên trở về. Bài học rút ra cho OpenHIS: trạng thái rời
tổ chức là một trạng thái riêng có đồng hồ đếm ngược, không phải xóa ngay và cũng không phải khóa
vô thời hạn không ai theo dõi; quyền quản trị là thứ bị gỡ đầu tiên, trước cả quyền thường.

### 2.2 Oracle Health và Epic: cấp phát, điều chuyển, thu hồi tự động theo thay đổi việc làm

Oracle công bố tích hợp Oracle Access Governance với Oracle Health EHR (tiền thân Cerner
Millennium) cho phép tự động cấp phát và thu hồi quyền dựa trên vai trò và thay đổi việc làm, tự
động hóa tiếp nhận và thôi việc khi nhân viên vào hoặc rời tổ chức để giảm lỗi thủ công, và tự
động thu hồi quyền khi nhu cầu đã qua để không còn quyền tồn đọng. Với Epic, tài liệu đối tác
quản trị định danh mô tả việc đồng bộ và cấp phát tự động cả hai loại tài khoản EMP của nhân viên
và SER của người hành nghề, gán mẫu bảo mật theo thuộc tính tổ chức như khoa, vai trò, địa điểm
và chức danh, sửa quyền khi điều chuyển và vô hiệu hóa ngay khi chấm dứt công tác, đồng thời nêu
rõ đây là điểm kiểm toán thường bị phát hiện nhất: nhân viên hoặc nhà thầu cũ còn giữ quyền vào
hệ thống chứa thông tin sức khỏe. Điểm chung của cả hai hệ: nguồn kích hoạt là thay đổi nhân sự,
quyền được suy ra từ vị trí công tác hiện tại chứ không cộng dồn theo lịch sử, và điều chuyển là
trường hợp nguy hiểm nhất vì quyền mới được cấp trong khi quyền cũ không bị gỡ.

### 2.3 MEDITECH Expanse và TrakCare: phân quyền theo vai trò và nhật ký kiểm toán là nền, vòng đời chưa công bố

Nguồn hạng C về MEDITECH Expanse và InterSystems TrakCare chỉ xác nhận được nền chung: kiểm soát
truy cập theo vai trò, nhật ký kiểm toán cho hành động quản trị và người dùng, quản trị tập trung
cho nhiều cơ sở. Cả hai hãng không công bố công khai quy trình vào, chuyển, nghỉ, hạn chót thu
hồi hay đối soát tài khoản mồ côi trong tài liệu tiếp cận được ở vòng này, nên tài liệu này không
khẳng định hai hệ đó có hay không có tính năng vòng đời tự động; đó là residual cần kiểm chứng
khi có tài liệu triển khai thật. Điều rút ra được chỉ là: phân quyền theo vai trò và nhật ký kiểm
toán là điều kiện cần nhưng chưa đủ, vì chúng không tự trả lời tài khoản của người đã nghỉ việc
còn sống bao lâu.

### 2.4 Tài khoản mồ côi và ngủ đông: phép thử đối soát là bằng chứng, không phải cảm tính

Bài phân tích hạng C về người bắt đầu, người điều chuyển và người rời tổ chức trong NHS nêu phép
thử đơn giản mà mọi bệnh viện làm được: lấy mọi trường hợp chấm dứt công tác trong 90 ngày gần
nhất, đối chiếu với tài khoản thư mục còn hoạt động, hộp thư còn hoạt động và người dùng hồ sơ
bệnh án điện tử còn hoạt động; phần chênh lệch chính là rủi ro. Hệ thống nhân sự là nguồn sự thật
của sự kiện nhưng không phải bộ máy cấp phát cho mọi hệ phía sau, nên cần một lớp điều phối nhận
sự kiện và phân phối tới từng hệ, hoặc tối thiểu một báo cáo đối soát định kỳ có người chịu trách
nhiệm xử lý từng dòng chênh lệch. OpenHIS chưa có hệ nhân sự tích hợp, vì vậy thiết kế vòng này
chọn đối soát bán tự động có bằng chứng trước, tự động hóa sau, thay vì giả vờ đã có nguồn sự
kiện nhân sự thời gian thực.

## 3. Hệ thống Việt Nam thật: phân quyền theo vai trò đã công bố, vòng đời tài khoản chưa thấy công bố chi tiết

VNPT công bố phần mềm hồ sơ sức khỏe cá nhân VNPT HSSK bảo đảm khả năng kiểm soát truy cập của
người dùng tại bất kỳ thời điểm nào, gồm xác thực người dùng, cấp quyền cho người dùng, bảo đảm
quyền riêng tư, bảo mật và kiểm tra truy vết; các trang sản phẩm HIS của VNPT và FPT.eHospital
công bố quản trị hệ thống, phân quyền theo tài khoản và vai trò, tích hợp chữ ký số và hồ sơ bệnh
án điện tử ở mức giới thiệu. Bài phân tích phân quyền hồ sơ bệnh án điện tử trên myhospital.vn
nêu nguyên tắc rà soát định kỳ và thu hồi quyền ngay khi nhân sự chuyển khoa hoặc nghỉ việc để
tránh tồn đọng tài khoản có quyền không còn phù hợp với vị trí công tác, đồng thời giới hạn quyền
theo khoa phòng và theo người bệnh đang điều trị. Tuy nhiên, không nguồn công khai nào của VNPT
HIS, Viettel HIS hay FPT.eHospital tiếp cận được ở vòng này mô tả chi tiết máy trạng thái vòng
đời tài khoản, hạn chót thu hồi sau nghỉ việc, ngày hết hạn bắt buộc cho tài khoản cộng tác hay
báo cáo đối soát tài khoản mồ côi; các chi tiết đó chưa xác minh văn bản gốc và được ghi là
residual, không suy diễn thành khẳng định sản phẩm Việt Nam đã có hay chưa có. Khoảng trống công
bố này chính là cơ hội thương mại: bệnh viện Việt Nam khi nghiệm thu hồ sơ bệnh án điện tử sẽ hỏi
bằng chứng thu hồi quyền, và hệ thống trả lời được bằng báo cáo đo được sẽ thắng thế.

## 4. Pháp lý Việt Nam liên quan và quyết định tự chọn đo được

- **Thông tư 13/2025/TT-BYT** hướng dẫn triển khai hồ sơ bệnh án điện tử, có hiệu lực từ
  21/07/2025 theo nguồn hạng B tiếp cận được, đặt điều kiện công nghệ thông tin gồm giải pháp bảo
  mật, khả năng phục hồi và truy xuất dữ liệu. Công văn 365/TTYQG-GPQLCL ngày 06/06/2025 hướng dẫn
  yêu cầu kỹ thuật triển khai phần mềm hồ sơ bệnh án điện tử yêu cầu phần mềm giám sát được hành
  động của người sử dụng, bảo đảm xác thực người dùng và cấp quyền cho người dùng, ghi vết mọi
  giao dịch và tương tác, phân quyền theo từng vai trò công việc, thiết lập khoảng thời gian giới
  hạn cho phép người dùng truy cập và ngăn chặn truy cập trái phép. Yêu cầu khoảng thời gian giới
  hạn truy cập là căn cứ trực tiếp cho ngày hết hạn bắt buộc của tài khoản cộng tác và cho việc
  đóng tài khoản khi quan hệ công tác kết thúc.
- **Thông tư 54/2017/TT-BYT** ban hành Bộ tiêu chí ứng dụng công nghệ thông tin tại các cơ sở khám
  bệnh, chữa bệnh, gồm nhóm tiêu chí bảo mật và an toàn thông tin; cơ sở đạt mức nào phải đáp ứng
  toàn bộ tiêu chí của mức đó. Vòng đời tài khoản có bằng chứng đối soát là nội dung kiểm chứng
  được trong nhóm tiêu chí này khi bệnh viện tự đánh giá mức ứng dụng công nghệ thông tin.
- **Nghị định 85/2016/NĐ-CP** về bảo đảm an toàn hệ thống thông tin theo cấp độ yêu cầu bảo đảm an
  toàn thường xuyên, liên tục từ thiết kế, xây dựng, vận hành đến khi hủy bỏ, và phương án bảo
  đảm an toàn gồm khâu vận hành, kiểm tra đánh giá, quản lý rủi ro và giám sát. Tài khoản của
  người đã nghỉ việc còn hoạt động là vi phạm trực tiếp nghĩa vụ vận hành an toàn liên tục đó.
- **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** có hiệu lực từ 01/01/2026, cùng Nghị định
  356/2025/NĐ-CP hướng dẫn thi hành thay thế Nghị định 13/2023/NĐ-CP. Bên kiểm soát dữ liệu phải
  áp dụng và thường xuyên rà soát biện pháp quản lý, kỹ thuật; tổ chức xử lý dữ liệu cá nhân nhạy
  cảm, trong đó có dữ liệu sức khỏe, phải có quy định về quyền và giới hạn truy cập cùng quy
  trình xử lý; vi phạm phải thông báo trong 72 giờ. Một tài khoản mồ côi truy cập hồ sơ người
  bệnh là vi phạm dữ liệu cá nhân mà bệnh viện phải chứng minh đã ngăn chặn bằng biện pháp quản
  lý và kỹ thuật, không chỉ bằng quy chế giấy.

Quyết định tự chọn của senior cho OpenHIS, không phải quy định pháp luật: sự kiện nghỉ việc và
chấm dứt hợp đồng phải khóa đăng nhập, thu hồi phiên và gỡ vai trò quản trị trong tối đa 4 giờ
làm việc kể từ thời điểm hiệu lực đã ghi; điều chuyển khoa hoặc chức danh phải gỡ quyền của vị
trí cũ trong tối đa 1 ngày làm việc; tài khoản cộng tác, thực tập, thỉnh giảng và nhà thầu bắt
buộc có ngày hết hạn, tối đa 12 tháng mỗi lần cấp và tự khóa khi hết hạn; tài khoản không đăng
nhập 90 ngày bị đưa vào hàng đợi rà soát ngủ đông, 180 ngày không có xác nhận của quản lý thì tự
khóa; đối soát tài khoản với danh sách nhân sự thực hiện mỗi tháng, chênh lệch chưa xử lý quá 7
ngày phải leo thang lên quản trị hệ thống; tài khoản đã đóng được giữ ở trạng thái đóng tối thiểu
12 tháng để truy vết chữ ký và nhật ký, không xóa hẳn và không tái sử dụng tên đăng nhập cho người
khác.

## 5. Hiện trạng thật của web-base-web đối với chủ đề này

Đọc mã nguồn thật tại nền `82a4ba286` cho thấy cổng đã có nền quản trị người dùng nhưng chưa có
vòng đời. Màn hình `/quan-tri/nguoi-dung` liệt kê tài khoản qua `User_GetGridJson`, tạo và sửa qua
`User_SubmitForm` với mật khẩu ban đầu chỉ nhập khi tạo mới, khóa và mở khóa qua
`User_DisabledAccount` và `User_EnabledAccount`; bản ghi người dùng mang các trường tài khoản, mã
nhân viên, tên nhân viên, cơ sở, khoa, cờ khóa `Locked`, trạng thái `zt`, người tạo và người sửa
cuối. Gán vai trò cho người dùng đã có qua cây vai trò của tổ chức. Nhưng chưa có màn hình tổng
quan vòng đời tài khoản, chưa có trường ngày vào làm, ngày điều chuyển, ngày nghỉ việc hay ngày
hết hạn cộng tác trên biểu mẫu người dùng, chưa có hàng đợi sự kiện nhân sự chờ xử lý, chưa có tự
khóa khi hết hạn, chưa có thu hồi phiên đăng nhập tập trung khi khóa tài khoản, chưa có báo cáo
đối soát tài khoản mồ côi và ngủ đông, và chưa có chỉ số đo thời gian từ sự kiện nhân sự tới khi
quyền bị thu hồi. Khóa tài khoản hiện là thao tác thủ công từng dòng, không gắn với sự kiện nhân
sự nào và không để lại bằng chứng hạn chót đã đạt hay đã trễ.

## 6. Thiết kế đề xuất theo mẫu 3: bốn màn hình, bảng và chữ trước

Giữ nguyên mẫu 3: thanh trên `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình,
nền trắng trong và nghiêm túc, một màu xanh duy nhất cho hành động và trạng thái nhấn, bảng và
chữ trước, trạng thái ghi bằng chữ đầy đủ không dựa riêng vào màu, tiếng Việt có dấu đầy đủ trên
mọi nhãn, thông báo và báo cáo. Bốn màn hình đề xuất:

1. **Tổng quan vòng đời tài khoản** — một bảng chỉ số đầu trang: tài khoản đang hoạt động, tài
   khoản cộng tác hết hạn trong 30 ngày, sự kiện nhân sự quá hạn xử lý, tài khoản ngủ đông trên
   90 ngày, tài khoản mồ côi chưa xử lý; mỗi con số bấm được vào danh sách chi tiết tương ứng,
   không dùng thẻ màu trang trí.
2. **Hàng đợi sự kiện nhân sự** — bảng sự kiện vào làm, điều chuyển, tạm ngưng, nghỉ việc và hết
   hạn cộng tác với cột người, khoa cũ, khoa mới, thời điểm hiệu lực, hạn chót xử lý, người chịu
   trách nhiệm và trạng thái; sự kiện quá hạn hiện chữ Quá hạn kèm số giờ trễ, sắp xếp mặc định
   theo hạn chót tăng dần.
3. **Hồ sơ vòng đời một tài khoản** — dòng thời gian sự kiện của một người: tạo tài khoản, cấp vai
   trò, điều chuyển, tạm ngưng, đóng tài khoản, kèm vai trò hiện tại, phiên đang mở, chứng thư ký
   số gắn kèm và bằng chứng ai đã thu hồi cái gì lúc nào; nút đóng tài khoản yêu cầu nhập lý do và
   thời điểm hiệu lực, không xóa hẳn bản ghi.
4. **Đối soát và tài khoản ngủ đông** — bảng chênh lệch giữa danh sách nhân sự nạp vào và tài
   khoản đang hoạt động: có trong nhân sự mà chưa có tài khoản, có tài khoản mà không còn trong
   nhân sự, tài khoản không đăng nhập trên 90 ngày; mỗi dòng có hành động xử lý và ghi nhận kết
   quả, xuất được báo cáo tháng có dấu tiếng Việt đầy đủ.

## 7. Mẫu thiết kế không hợp bị loại bỏ

- **Xóa hẳn tài khoản khi nhân viên nghỉ việc** bị loại bỏ: mất khả năng truy vết chữ ký, nhật ký
  và trách nhiệm lịch sử; đóng tài khoản và giữ trạng thái đóng mới đúng.
- **Tái sử dụng tên đăng nhập cho nhân viên mới** bị loại bỏ: hai người cùng một danh tính trong
  nhật ký kiểm toán phá vỡ truy vết và chứng cứ pháp lý.
- **Tài khoản cộng tác không ngày hết hạn** bị loại bỏ: đây là nguồn tài khoản mồ côi lớn nhất ở
  mọi bệnh viện có bác sĩ thỉnh giảng, thực tập sinh và nhà thầu.
- **Chỉ khóa đăng nhập mà không thu hồi phiên và vai trò** bị loại bỏ: phiên đang mở và quyền ký
  số còn sống sau khi khóa là thu hồi nửa vời, không đạt yêu cầu ngăn chặn truy cập trái phép.
- **Điều chuyển chỉ cấp thêm quyền mới** bị loại bỏ: quyền cộng dồn theo lịch sử là lỗi kiểm toán
  kinh điển; quyền phải suy ra từ vị trí hiện tại, vị trí cũ bị gỡ có bằng chứng.
- **Báo cáo đối soát chỉ hiện tổng số không hiện từng dòng chênh lệch** bị loại bỏ: tổng số không
  xử lý được; từng dòng phải có người chịu trách nhiệm và hạn xử lý.

## 8. Đề xuất P0–P2 đo được

### P0 — đóng tài khoản theo sự kiện nghỉ việc, hết hạn cộng tác và thu hồi phiên

- Thêm trường sự kiện vòng đời vào hồ sơ người dùng: loại sự kiện, thời điểm hiệu lực, lý do,
  người ghi nhận; đóng tài khoản khóa đăng nhập, thu hồi mọi phiên và gỡ vai trò quản trị trong
  tối đa 4 giờ làm việc kể từ thời điểm hiệu lực, kiểm thử tự động chứng minh 100% trường hợp
  kiểm thử đạt hạn chót này.
- Tài khoản cộng tác, thực tập, thỉnh giảng và nhà thầu bắt buộc có ngày hết hạn tối đa 12 tháng;
  số tài khoản cộng tác không có ngày hết hạn phải bằng 0, và tài khoản hết hạn tự khóa trong
  vòng 24 giờ kể từ ngày hết hạn trong 100% trường hợp kiểm thử.
- Tên đăng nhập đã đóng không được tái sử dụng; kiểm thử tạo lại tên đã đóng phải bị từ chối trong
  100% trường hợp kiểm thử, và bản ghi đóng giữ tối thiểu 12 tháng.

### P1 — điều chuyển gỡ quyền cũ, ngủ đông và đối soát tháng

- Điều chuyển khoa hoặc chức danh gỡ vai trò của vị trí cũ trong tối đa 1 ngày làm việc; tỷ lệ sự
  kiện điều chuyển xử lý đúng hạn đạt tối thiểu 95% mỗi tháng, phần trễ hiện rõ trong báo cáo.
- Tài khoản không đăng nhập 90 ngày vào hàng đợi rà soát ngủ đông, 180 ngày không xác nhận thì tự
  khóa; số tài khoản ngủ đông trên 180 ngày còn hoạt động phải bằng 0 sau mỗi đợt rà soát.
- Đối soát tháng giữa danh sách nhân sự và tài khoản hoạt động: mọi dòng chênh lệch có người chịu
  trách nhiệm, chênh lệch quá 7 ngày chưa xử lý phải bằng 0 chấp nhận trừ khi có phê duyệt gia hạn
  ghi rõ lý do; báo cáo đối soát lưu được và xuất được.

### P2 — tự động hóa nguồn sự kiện và liên thông định danh

- Nhận sự kiện nhân sự từ hệ quản trị nhân sự hoặc tệp chuẩn theo lịch, giảm nhập tay; mục tiêu
  tối đa một phần trăm sự kiện phải sửa tay do lỗi nạp dữ liệu, đo theo tháng.
- Đồng bộ trạng thái đóng tài khoản sang chứng thư ký số và các cổng vệ tinh trong cùng một giao
  dịch nghiệp vụ, có nhật ký từng hệ đích và hàng đợi thử lại khi hệ đích lỗi.
- Ánh xạ trạng thái vòng đời sang chuẩn liên thông khi bệnh viện yêu cầu, ví dụ FHIR Practitioner
  với trường active và kỳ hiệu lực, để trao đổi danh sách người hành nghề còn hiệu lực với cơ
  quan quản lý mà không lộ tài khoản đã đóng.

## 9. Phê duyệt cấu trúc của senior, residual và nguồn

**Phê duyệt cấu trúc của senior:** Senior tự phê duyệt cấu trúc bốn màn hình tổng quan, hàng đợi
sự kiện nhân sự, hồ sơ vòng đời một tài khoản và đối soát ngủ đông, cùng các ngưỡng P0–P2 ở trên,
vì chúng bám đúng bằng chứng NHS về trạng thái rời tổ chức có đồng hồ đếm ngược, bằng chứng Oracle
và Epic về thu hồi tự động theo thay đổi việc làm, yêu cầu giới hạn thời gian truy cập của hướng
dẫn kỹ thuật hồ sơ bệnh án điện tử Việt Nam, và hiện trạng thật của cổng là mới có khóa mở khóa
thủ công từng dòng. Thiết kế giữ mẫu 3, bảng và chữ trước, không thêm màu trang trí, mọi trạng
thái ghi bằng chữ tiếng Việt có dấu đầy đủ.

**Residual trung thực còn lại:** chi tiết vòng đời tài khoản của MEDITECH Expanse, TrakCare,
Viettel HIS và FPT.eHospital chưa xác minh văn bản gốc vì hãng không công bố công khai; văn bản
gốc Thông tư 13/2025/TT-BYT và Luật 91/2025/QH15 chưa được đọc trực tiếp từ Công báo trong vòng
này, nội dung pháp lý dựa trên nguồn hạng B và hạng C đã ghi rõ nên cần đối chiếu bản gốc trước
khi trích dẫn trong hồ sơ nghiệm thu; OpenHIS chưa có hệ nhân sự tích hợp nên nguồn sự kiện giai
đoạn đầu là nhập tay và nạp tệp đối soát, chưa phải tự động thời gian thực; thu hồi phiên tập
trung phụ thuộc cơ chế đăng nhập một lần hiện tại và cần kiểm chứng kỹ thuật riêng trước khi cam
kết hạn chót 4 giờ.

Nguồn chính đã dùng, theo hạng:

- Hạng A: biểu mẫu người rời tổ chức NHS North East London
  (https://intranet.northeastlondon.icb.nhs.uk/wp-content/uploads/2026/03/IT-Leavers-and-Equipment-Return-Form_V1.4.docx),
  hướng dẫn NHSmail người rời và người vào tổ chức
  (https://s3-eu-west-1.amazonaws.com/comms-mat/Comms-Archive/Leavers+and+Joiners+Guidance+v1.pdf),
  Oracle về Oracle Access Governance tích hợp Oracle Health EHR
  (https://blogs.oracle.com/cloud-infrastructure/oracle-health-ehr-access-governance),
  Nghị định 85/2016/NĐ-CP (https://vplsdms.vn/upload/post/ND_85_2016_ND_CP.pdf).
- Hạng B: hướng dẫn quản trị NHSmail địa phương (https://migrate.nhs.net/local-admins/other-actions-for-las/),
  biểu mẫu người rời tổ chức NHS Midlands and Lancashire
  (https://itservices.midlandsandlancashirecsu.nhs.uk/forms/staff-leavers-form/),
  tài liệu đối tác quản trị định danh Epic
  (https://www.oneidentity.com/documents/keep-epic-access-secure-auditable-and-hipaa-compliant-datasheet-174705.pdf),
  Công văn 365/TTYQG-GPQLCL qua bản đăng lại
  (https://vbpl.freshdesk.com/support/solutions/articles/16000226138-c%C3%B4ng-v%C4%83n-365-ttyqg-gpqlcl-ng%C3%A0y-06-06-2025-h%C6%B0%E1%BB%9Bng-d%E1%BA%ABn-y%C3%AAu-c%E1%BA%A7u-k%E1%BB%B9-thu%E1%BA%ADt-tri%E1%BB%83n-khai-ph%E1%BA%A7n-m%E1%BB%81m-h%E1%BB%93-s%C6%A1-b%E1%BB%87nh-%C3%A1),
  Thông tư 54/2017/TT-BYT qua bản đăng lại
  (https://thuvienphapluat.vn/van-ban/EN/Cong-nghe-thong-tin/Circular-54-2017-TT-BYT-assessment-of-information-technology-application-at-health-facilities/375859/tieng-anh.aspx?tab=0),
  VNPT HSSK (https://vnpt.vn/doanh-nghiep/san-pham-dich-vu/phan-mem-ho-so-suc-khoe-ca-nhan-vnpt-hssk/),
  FPT.eHospital (https://fpt-is.com/en/ehospital-2-0/),
  phân quyền hồ sơ bệnh án điện tử (https://myhospital.vn/tin-tuc/phan-quyen-truy-cap-ho-so-benh-an-dien-tu/).
- Hạng C: phân tích người bắt đầu, điều chuyển, rời tổ chức NHS
  (https://mywehub.io/blog/nhs-esr-starters-movers-leavers-workforce-lifecycle),
  tổng quan Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15
  (https://vn.terrabytegroup.com/articles/luat-91-2025-qh15.html) và
  (https://fdi.sunlawfirm.com.vn/personal-data-protection-vietnam-fdi-compliance/),
  so sánh hệ thống lâm sàng về MEDITECH Expanse và TrakCare
  (https://gitnux.org/best/clinical-information-systems/).
