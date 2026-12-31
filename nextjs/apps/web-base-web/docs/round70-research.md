# Nghiên cứu vòng 70 — web-base-web: chính sách mật khẩu hiện đại và xác thực đa yếu tố cho HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 70 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cấu hình vận hành, không đổi mật khẩu hay khóa bất kỳ tài khoản thật nào.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: cơ sở, từ điển, danh mục thuốc, danh mục thu phí, cấu hình toàn cục, quản trị người dùng |
| Nền mã nguồn | `f38561ccd` |
| Nhánh nghiên cứu | `dot-r70-baseweb-research` (worktree `~/workspace/wt-r70-research`) |
| Chủ đề vòng này | Chính sách mật khẩu theo chuẩn hiện đại và xác thực đa yếu tố (MFA) cho hệ thống thông tin bệnh viện: độ dài thay quy tắc thành phần, sàng lọc mật khẩu đã lộ, không đổi định kỳ, MFA theo mức rủi ro và xác thực lại cho thao tác nhạy cảm |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–69. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm
Ctrl+K, quyền hiệu lực, kiểm toán, vòng đời tài khoản, nhập và xuất Excel, chứng nhận quyền
và tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn, phê duyệt hai người (maker-checker),
phân cấp danh mục đa cơ sở, quản lý khóa API, hiệu năng danh mục. Vòng đời tài khoản trả lời
câu hỏi tài khoản được tạo, khóa, mở và thu hồi ra sao; vòng 70 trả lời câu hỏi khác hẳn:
người dùng chứng minh mình là ai bằng cách nào, mật khẩu phải dài bao nhiêu, khi nào bắt buộc
yếu tố thứ hai và thao tác nào phải xác thực lại. Đó là khoảng trống của vòng 70.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — tài liệu chính thức của cơ quan tiêu chuẩn, nhà cung cấp hoặc cơ quan nhà nước:
  NIST SP 800-63B, Oracle Health, InterSystems TrakCare, VNPT, FPT và văn bản pháp luật Việt
  Nam. Dùng để khẳng định yêu cầu kỹ thuật và nghĩa vụ pháp lý.
- **Hạng B** — tài liệu của đơn vị triển khai, tư vấn đang vận hành Epic hoặc MEDITECH, hướng
  dẫn tích hợp của đối tác. Dùng cho cách vận hành thực tế, không dùng để khẳng định cam kết
  của nhà cung cấp gốc.
- **Hạng C** — bài phân tích, so sánh của bên thứ ba, gồm Epic, Viettel qua nguồn thứ cấp khi
  trang chính thức không công bố chi tiết chính sách xác thực. Chỉ dùng làm gợi ý kiểm chứng.

Giới hạn trung thực: Epic và MEDITECH không công bố đầy đủ màn hình chính sách mật khẩu của
khách hàng, nên tài liệu này không bịa ảnh chụp hay số liệu của họ; phần Epic dựa trên nguồn
hạng C, phần MEDITECH dựa trên nguồn hạng B của đơn vị triển khai thật và ghi rõ hạng. Một
truy vấn tìm kiếm về NHS CIS2 bị giới hạn tốc độ trong vòng này, nên tài liệu không khẳng định
chi tiết CIS2 ngoài mức đã có nguồn ở vòng trước. Các ngưỡng 12 và 15 ký tự, 5 lần sai, 30
phút ở mục 7 là ngân sách nội bộ đề xuất cho OpenHIS dựa trên NIST, phải đo lại khi thực thi.
Pháp luật Việt Nam không quy định độ dài mật khẩu hay bắt buộc MFA cho HIS; phần pháp lý ở
mục 4 chỉ khóa các nghĩa vụ mà thiết kế phải tôn trọng.

## 2. Hiện trạng cổng và khoảng trống thật

Đối chiếu mã nguồn tại nền `f38561ccd` cho thấy cổng đã có đổi mật khẩu cá nhân và khóa tài
khoản, nhưng chính sách mật khẩu đang đi ngược chuẩn hiện đại và chưa có yếu tố thứ hai:

1. **Mật khẩu bị giới hạn 6–16 ký tự, cấm khoảng trắng, bắt buộc trộn chữ và số.** Hàm kiểm
   tra trong `src/lib/personal-password.ts` ép biểu thức chính quy gốc 6–16 ký tự không khoảng
   trắng, gồm cả chữ cái và số, áp ở cả giao diện `/doi-mat-khau` và máy chủ BFF. Trần 16 ký
   tự chặn câu mật khẩu dài dễ nhớ; cấm khoảng trắng chặn đúng dạng mật khẩu mạnh nhất theo
   NIST; bắt buộc trộn loại ký tự đẩy người dùng tới mẫu đoán được và ghi ra giấy.
2. **Chưa có sàng lọc mật khẩu đã lộ hoặc quá phổ biến.** Không có danh sách chặn mật khẩu
   thường dùng, đã bị rò rỉ, chứa tên bệnh viện hay tên tài khoản. Một mật khẩu 8 ký tự đã lộ
   trong vụ rò rỉ công khai vẫn qua được kiểm tra hiện tại nếu trộn chữ và số.
3. **Chưa có xác thực đa yếu tố ở bất kỳ đâu.** Tìm trong mã nguồn không thấy TOTP, khóa bảo
   mật, mã dùng một lần hay xác thực lại cho thao tác nhạy cảm. Tài khoản quản trị toàn hệ
   thống và tài khoản thường dùng cùng một mức chứng minh danh tính: một mật khẩu duy nhất.
4. **Khóa tài khoản đã có nhưng chưa gắn chính sách đăng nhập sai đo được.** Màn hình
   `/quan-tri/nguoi-dung` có khóa và mở khóa thủ công, mật khẩu ban đầu chỉ nhập khi tạo mới,
   phiên hạn chế buộc đổi mật khẩu khi quản trị đặt lại. Chưa có quy định tường minh về số lần
   sai liên tiếp, thời gian chờ tăng dần và cảnh báo cho quản trị khi có dấu hiệu dò mật khẩu.

Khoảng trống cốt lõi: xác thực đang dựa hoàn toàn vào một mật khẩu ngắn theo quy tắc cũ.
Vòng 70 đề xuất nâng chính sách mật khẩu theo NIST SP 800-63B và bổ sung MFA theo mức rủi ro,
không sửa mã nguồn trong vòng này.

## 3. Đối chiếu sản phẩm thật tương tự

| Hệ thống | Bằng chứng công khai | Bài học rút ra cho web-base-web |
| --- | --- | --- |
| NIST SP 800-63B bản 4 (chuẩn xác thực, hạng A) | Mật khẩu dùng làm yếu tố duy nhất tối thiểu 15 ký tự; không dùng quy tắc thành phần bắt buộc trộn loại ký tự; không bắt đổi mật khẩu định kỳ; phải cho phép trình quản lý mật khẩu và dán; sàng lọc mật khẩu mới với danh sách đã lộ, phổ biến, theo ngữ cảnh; giới hạn lần thử sai; mức bảo đảm AAL2 cần hai yếu tố khác loại, AAL3 cần khóa phần cứng chống lừa đảo | Đây là chuẩn nền để chốt chính sách: dài thay phức tạp, sàng lọc thay đổi định kỳ, MFA là đòn bẩy chính. Quy tắc 6–16 ký tự hiện tại phải bỏ, không vá thêm |
| Oracle Health (Millennium, hạng A) | Tài liệu chính thức về MFA: hỗ trợ mã dùng một lần theo thời gian TOTP qua thiết bị di động, bộ điều hợp RADIUS, liên kết danh tính SAML 2.0 để nhà cung cấp danh tính của khách hàng áp MFA khi đăng nhập; MFA áp cho đăng nhập ban đầu ở một số phân khúc, kê đơn chất kiểm soát, xác thực lại khi ký cấp phát thuốc và duyệt đơn dược | MFA không chỉ ở cửa đăng nhập: xác thực lại đúng lúc ký và duyệt thao tác nhạy cảm. Cho phép liên kết nhà cung cấp danh tính sẵn có của bệnh viện thay vì tự chế mọi thứ |
| Epic (qua nguồn thứ cấp, hạng C) | Phân tích thứ cấp ghi nhận Epic hỗ trợ đăng nhập một lần và MFA, chính sách mật khẩu cấu hình được, tự động khóa phiên khi không hoạt động, truy cập khẩn cấp kiểu phá kính kèm lý do bắt buộc | Ba lớp đi cùng nhau: xác thực mạnh, khóa phiên tự động, đường khẩn cấp có lý do và ghi vết. Thiếu đường khẩn cấp, nhân viên sẽ chia sẻ tài khoản khi cấp cứu |
| MEDITECH Expanse (qua đơn vị triển khai, hạng B) | Đơn vị triển khai ghi nhận quyền người hành nghề xây theo từng cơ sở, chỉ truy cập cơ sở được phép, thiết lập riêng theo cơ sở | Xác thực mạnh phải gắn đúng phạm vi cơ sở: yếu tố thứ hai chứng minh con người, phân quyền theo cơ sở giới hạn nơi con người đó được vào |
| TrakCare (InterSystems, hạng A) | Điều khoản sản phẩm chính thức định nghĩa cơ sở và cấp phép theo từng cơ sở; mô hình đa cơ sở cân bằng quy tắc tập trung với vận hành riêng từng nơi | Chính sách xác thực là quy tắc tập trung không thương lượng theo cơ sở: độ dài, sàng lọc và MFA bắt buộc cho quản trị áp thống nhất, cơ sở không tự hạ chuẩn |
| NHS England (hạng A cho mã tổ chức, chi tiết CIS2 chưa kiểm chứng vòng này) | Mã tổ chức và mã địa điểm do Dịch vụ dữ liệu tổ chức cấp và quản lý tập trung, chỉ mã đã cấp mới được dùng | Danh tính tổ chức và danh tính con người đều cần đầu mối cấp tập trung. OpenHIS neo tài khoản vào mã nhân viên và mã cơ sở duy nhất trước khi gắn yếu tố thứ hai |
| VNPT HIS, Viettel HIS, FPT eHospital (Việt Nam) | VNPT công bố giải pháp theo quy định Bộ Y tế và Bảo hiểm xã hội, nhiều tuyến, nhiều chi nhánh; FPT eHospital chuẩn hóa nghiệp vụ theo tiêu chuẩn Bộ Y tế; nguồn thứ cấp ghi Viettel HIS mạnh về triển khai đồng bộ đa điểm | Thị trường Việt Nam bán chuẩn hóa và đa chi nhánh; xác thực hiện đại là điểm khác biệt còn trống trong tài liệu công khai của đối thủ nội địa, OpenHIS chứng minh được bằng màn hình chính sách và báo cáo bao phủ MFA |

Điểm chung rút ra: không hệ thống lớn nào còn dựa vào mật khẩu ngắn trộn loại ký tự đổi định
kỳ. Tất cả đều đi về mật khẩu dài được sàng lọc, yếu tố thứ hai cho tài khoản và thao tác rủi
ro cao, và xác thực lại tại điểm ký duyệt.

## 4. Pháp lý và quy định Việt Nam liên quan

- **Thông tư 13/2025/TT-BYT** hướng dẫn triển khai hồ sơ bệnh án điện tử, hiệu lực từ ngày
  21 tháng 7 năm 2025: cơ sở khám bệnh, chữa bệnh phải có thiết bị, giải pháp bảo mật thông
  tin, lưu trữ dự phòng, sẵn sàng phục hồi và truy xuất; tuân thủ pháp luật về an toàn thông
  tin mạng, an ninh mạng và bảo vệ dữ liệu cá nhân; ký và xác nhận điện tử bằng chữ ký điện tử
  hợp pháp, sinh trắc học hoặc hình thức xác nhận điện tử khác theo Luật Giao dịch điện tử.
  Hệ quả thiết kế: xác thực người ký phải đủ mạnh để chữ ký và xác nhận trong hồ sơ bệnh án
  điện tử quy trách nhiệm được tới đúng một con người, không phải một tài khoản dùng chung.
- **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân, hiệu lực từ ngày 1 tháng 7 năm 2023:
  dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm; biện pháp bảo vệ gồm biện pháp quản lý và kỹ
  thuật áp dụng từ khi bắt đầu và suốt quá trình xử lý. Hệ quả: chính sách mật khẩu, MFA và
  giới hạn thử sai là biện pháp kỹ thuật phải chứng minh được khi có sự cố lộ dữ liệu, không
  phải tính năng tùy chọn.
- **Luật An ninh mạng 2018 và Luật An toàn thông tin mạng 2015**: hệ thống thông tin của cơ sở
  y tế phải bảo đảm an toàn, phòng chống truy cập trái phép, ghi nhật ký và ứng cứu sự cố.
  Hệ quả: dò mật khẩu phải bị chặn và ghi vết; tài khoản quản trị bị chiếm là sự cố an ninh
  mạng, không chỉ là lỗi vận hành.
- **Thông tư 54/2017/TT-BYT** về bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh,
  chữa bệnh có nhóm tiêu chí quản trị hệ thống và bảo mật ngay từ mức đầu tiên. Hệ quả: chính
  sách xác thực tường minh, đo được là bằng chứng đáp ứng tiêu chí, thay cho quy tắc nằm trong
  mã nguồn không ai đọc được.

Kết luận pháp lý tự quyết định và ghi tại đây: pháp luật Việt Nam không ấn định độ dài mật
khẩu hay bắt buộc MFA, nhưng nghĩa vụ bảo mật hồ sơ bệnh án điện tử và bảo vệ dữ liệu cá nhân
nhạy cảm buộc OpenHIS phải có chính sách xác thực đủ mạnh và chứng minh được; áp NIST SP
800-63B làm chuẩn kỹ thuật là quyết định hợp lệ, ghi tại đây, không chờ hỏi lại.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Chính sách mật khẩu mới

1. **Độ dài tối thiểu 12 ký tự khi đã có MFA, 15 ký tự khi mật khẩu là yếu tố duy nhất; tối
   đa cho phép ít nhất 64 ký tự**, chấp nhận khoảng trắng và tiếng Việt có dấu, cho phép dán
   và trình quản lý mật khẩu. Bỏ quy tắc bắt buộc trộn loại ký tự và bỏ trần 16 ký tự hiện tại.
2. **Sàng lọc khi đặt và đổi mật khẩu**: chặn mật khẩu nằm trong danh sách đã lộ, phổ biến,
   dãy lặp hoặc tuần tự, chứa tên tài khoản, mã nhân viên, tên bệnh viện. Thông báo lỗi tiếng
   Việt có dấu nêu lý do bị chặn và gợi ý câu mật khẩu dài, không hiện lại mật khẩu.
3. **Không đổi mật khẩu định kỳ**; chỉ buộc đổi khi có bằng chứng lộ, khi quản trị đặt lại
   mật khẩu tạm, hoặc khi tài khoản bị khóa vì dò mật khẩu. Mật khẩu tạm dùng một lần và hết
   hạn trong 24 giờ.
4. **Giới hạn thử sai**: chờ tăng dần sau mỗi lần sai, khóa tạm sau 5 lần sai liên tiếp trong
   15 phút, cảnh báo quản trị khi một tài khoản bị khóa tạm 3 lần trong ngày; mọi lần sai ghi
   nhật ký kiểm toán gồm tài khoản, thời điểm và nguồn, không ghi mật khẩu đã thử.

### 5.2. Xác thực đa yếu tố theo mức rủi ro

1. **Bắt buộc MFA cho tài khoản quản trị** toàn hệ thống và quản trị cơ sở ngay khi tính năng
   mở; **bắt buộc cho mọi tài khoản** khi truy cập từ ngoài mạng nội bộ bệnh viện; khuyến
   khích và đo tỷ lệ bao phủ cho tài khoản thường trong mạng nội bộ trước khi bắt buộc toàn bộ.
2. **Phương thức theo thứ tự ưu tiên**: khóa bảo mật hoặc khóa truy cập chống lừa đảo cho quản
   trị; ứng dụng tạo mã TOTP cho đa số nhân viên; mã dự phòng dùng một lần in ra giấy niêm
   phong cho trường hợp mất thiết bị. Không dùng câu hỏi bảo mật; mã qua tin nhắn chỉ là
   phương án cuối khi bệnh viện không có lựa chọn khác và phải ghi quyết định riêng.
3. **Xác thực lại cho thao tác nhạy cảm**: đổi chính sách xác thực, đặt lại mật khẩu người
   khác, khóa và mở khóa tài khoản hàng loạt, xuất dữ liệu người dùng, ký xác nhận hồ sơ bệnh
   án điện tử. Xác thực lại có hiệu lực 10 phút cho đúng nhóm thao tác, không mở khóa toàn
   phiên vô thời hạn.
4. **Đường khẩn cấp phá kính**: tài khoản khẩn cấp niêm phong, dùng phải nhập lý do, cảnh báo
   ngay cho quản trị và vào hàng đợi rà soát sau sự cố; không chia sẻ tài khoản thường khi cấp
   cứu.

### 5.3. Bố cục màn hình mẫu 3

Giữ nguyên mẫu 3: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội
dung toàn màn hình, nền trắng trong, một màu xanh duy nhất, bảng và chữ là chính, không thẻ
nhiều màu, không chuyển sắc. Ba màn hình đề xuất:

- **Chính sách xác thực**: bảng toàn màn hình liệt kê từng quy tắc, giá trị hiện hành, giá trị
  đề xuất theo NIST, trạng thái áp dụng; sửa chính sách là thao tác nhạy cảm cần xác thực lại
  và phê duyệt hai người theo vòng 65.
- **Bao phủ MFA**: bảng theo cơ sở và vai trò, số tài khoản đã gắn yếu tố thứ hai, chưa gắn,
  quá hạn đăng ký; lọc chỉ chưa gắn để đôn đốc, xuất báo cáo cho ban giám đốc.
- **Sự kiện xác thực**: đăng nhập sai, khóa tạm, xác thực lại, dùng phá kính; lọc theo tài
  khoản và thời gian, mỗi dòng có người chịu trách nhiệm rà soát và trạng thái xử lý.

Màn hình đăng ký yếu tố thứ hai cho cá nhân đặt trong trang tài khoản của chính người dùng:
hướng dẫn từng bước bằng tiếng Việt có dấu, mã QR kèm khóa nhập tay cho người không quét
được, xác nhận bằng mã đầu tiên trước khi kích hoạt. Mọi chữ hiển thị
tiếng Việt có dấu đầy đủ; nhãn trạng thái không dựa riêng vào màu, luôn có chữ; vùng chạm tối thiểu 44 điểm ảnh;
dùng được bằng bàn phím và trình đọc màn hình.

### 5.4. Phân quyền và kiểm soát

Chỉ quản trị toàn hệ thống sửa chính sách xác thực, và sửa phải qua phê duyệt hai người; quản
trị cơ sở xem bao phủ MFA của cơ sở mình và hỗ trợ đăng ký lại yếu tố thứ hai sau khi xác minh
danh tính trực tiếp, không tự gỡ MFA của người khác một mình. Mọi thay đổi chính sách, đăng
ký, gỡ yếu tố thứ hai, khóa tạm và phá kính ghi nhật ký kiểm toán. Bí mật TOTP và mã dự phòng
chỉ lưu dạng băm hoặc mã hóa bằng khóa riêng, không hiện lại sau khi tạo.

## 6. Mẫu áp dụng và loại bỏ

### 6.1. Áp dụng

- Mật khẩu dài, sàng lọc đã lộ, không đổi định kỳ, cho dán và trình quản lý mật khẩu như NIST
  SP 800-63B bản 4: bỏ hẳn quy tắc 6–16 ký tự trộn chữ số hiện tại.
- MFA ở đăng nhập và xác thực lại tại điểm ký duyệt như Oracle Health: yếu tố thứ hai gắn với
  thao tác nhạy cảm, không chỉ ở cửa vào.
- Khóa phiên tự động và phá kính kèm lý do như Epic qua nguồn thứ cấp: xác thực mạnh đi cùng
  đường khẩn cấp có ghi vết để nhân viên không chia sẻ tài khoản.
- Chính sách xác thực tập trung không hạ chuẩn theo cơ sở như mô hình đa cơ sở của TrakCare;
  phạm vi cơ sở giới hạn nơi vào như MEDITECH qua đơn vị triển khai.
- Báo cáo bao phủ MFA và sự kiện xác thực là màn hình hạng nhất, không phải truy vấn tay khi
  có sự cố mới làm.

### 6.2. Loại bỏ

- Quy tắc thành phần bắt buộc trộn loại ký tự và trần độ dài ngắn: NIST đã bỏ, giữ lại chỉ tạo
  mật khẩu đoán được và ghi ra giấy.
- Đổi mật khẩu định kỳ 60 hoặc 90 ngày: tạo mật khẩu yếu dần theo dãy, không tăng an toàn khi
  đã có sàng lọc và MFA.
- Câu hỏi bảo mật và gợi ý mật khẩu: thông tin đoán được từ hồ sơ nhân viên và mạng xã hội.
- MFA chỉ bằng mã tin nhắn cho quản trị: dễ bị chiếm SIM và lừa đảo, quản trị phải dùng khóa
  bảo mật hoặc TOTP.
- Chia sẻ tài khoản dùng chung theo ca trực: phá vỡ quy trách nhiệm ký hồ sơ bệnh án điện tử
  theo Thông tư 13/2025/TT-BYT, thay bằng đăng nhập nhanh cá nhân và phá kính có lý do.
- Đánh dấu trạng thái MFA chỉ bằng màu: phải có nhãn chữ, không dựa riêng vào màu.

## 7. Đề xuất P0–P2 đo được

### P0 — nền chính sách an toàn, làm trước mọi bắt buộc MFA diện rộng

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P0-1 | Chính sách mật khẩu mới: tối thiểu 12 ký tự có MFA và 15 ký tự không MFA, cho phép ít nhất 64 ký tự, khoảng trắng, dán, bỏ quy tắc trộn loại ký tự và trần 16 | Kiểm tra tự động phủ 100 phần trăm trường hợp biên: câu mật khẩu 20 ký tự có khoảng trắng được nhận, mật khẩu 11 ký tự bị chặn, 0 trường hợp lọt |
| P0-2 | Sàng lọc mật khẩu đã lộ, phổ biến, chứa tên tài khoản, mã nhân viên, tên bệnh viện khi đặt và đổi | Danh sách mẫu 100 mật khẩu yếu đều bị chặn kèm thông báo tiếng Việt có dấu; mật khẩu dài không nằm danh sách được nhận |
| P0-3 | Giới hạn thử sai: chờ tăng dần, khóa tạm sau 5 lần sai liên tiếp trong 15 phút, ghi nhật ký mọi lần sai | Thử sai 5 lần liên tiếp trên tài khoản mẫu: lần thứ 6 bị chặn tạm, nhật ký đủ 5 dòng, không dòng nào chứa mật khẩu đã thử |
| P0-4 | Màn hình chính sách xác thực hiển thị quy tắc hiện hành và trạng thái áp dụng theo mẫu 3 | Kiểm tra trực tiếp trên web thật ở máy tính và di động: đọc được mọi quy tắc không cần màu, không tràn ngang, vùng chạm tối thiểu 44 điểm ảnh |

### P1 — MFA cho rủi ro cao và xác thực lại

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P1-1 | MFA bắt buộc cho 100 phần trăm tài khoản quản trị, đăng ký TOTP hoặc khóa bảo mật, mã dự phòng dùng một lần | Báo cáo bao phủ cho thấy 0 tài khoản quản trị chưa gắn yếu tố thứ hai sau hạn đăng ký 14 ngày; đăng nhập quản trị không yếu tố thứ hai bị chặn |
| P1-2 | Xác thực lại hiệu lực 10 phút cho thao tác nhạy cảm: sửa chính sách, đặt lại mật khẩu người khác, xuất dữ liệu người dùng | Thử từng thao tác khi chưa xác thực lại đều bị chặn; xác thực lại xong thực hiện được; sau 10 phút bị hỏi lại |
| P1-3 | Màn hình bao phủ MFA theo cơ sở và vai trò, lọc chỉ chưa gắn, xuất báo cáo | Số liệu khớp truy vấn gốc, chênh lệch 0 dòng; lọc chỉ chưa gắn cho đúng danh sách tài khoản mẫu chưa đăng ký |
| P1-4 | Phá kính: tài khoản khẩn cấp niêm phong, nhập lý do bắt buộc, cảnh báo quản trị, hàng đợi rà soát sau sự cố | Dùng thử trên môi trường mẫu: thiếu lý do bị chặn, đủ lý do thì cảnh báo tới quản trị trong 1 phút và mục rà soát xuất hiện |

### P2 — mở rộng bao phủ và giảm ma sát

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P2-1 | MFA bắt buộc cho mọi tài khoản truy cập ngoài mạng nội bộ; đo tỷ lệ bao phủ tài khoản thường trong mạng nội bộ theo tháng | Truy cập ngoài mạng mẫu không yếu tố thứ hai bị chặn 100 phần trăm; báo cáo tháng cho tỷ lệ bao phủ theo cơ sở |
| P2-2 | Khóa truy cập chống lừa đảo cho quản trị và nhân viên có thiết bị hỗ trợ, thay dần TOTP | Ít nhất 80 phần trăm tài khoản quản trị dùng khóa bảo mật hoặc khóa truy cập sau 2 quý; TOTP còn lại có lý do ghi rõ |
| P2-3 | Rà soát sự kiện xác thực hằng tháng: khóa tạm bất thường, phá kính, gỡ yếu tố thứ hai | Báo cáo tháng liệt kê 100 phần trăm sự kiện kèm người rà soát và kết luận; 0 sự kiện phá kính không có rà soát |

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- Vòng 70 không sửa mã nguồn, không đổi chính sách đang chạy, không gắn MFA cho tài khoản thật
  và không khóa tài khoản nào; mọi ngưỡng số là đề xuất chờ vòng thực thi đo lại.
- Nâng độ dài tối thiểu phải kèm truyền thông và một lần đổi mật khẩu có hướng dẫn; áp đột ngột
  không báo trước sẽ làm nhân viên ghi mật khẩu ra giấy, đúng rủi ro NIST cảnh báo.
- MFA cho nhân viên không có điện thoại thông minh phải có phương án khóa cứng hoặc mã dự
  phòng niêm phong; không được biến thiếu thiết bị thành lý do chia sẻ tài khoản.
- Không suy diễn năng lực nội bộ của Epic, MEDITECH, NHS ngoài bằng chứng công khai đã phân
  hạng; khi thực thi phải kiểm chứng lại trên hệ thống của mình bằng tài khoản mẫu có đánh dấu
  rõ ràng, dữ liệu thật chỉ nhập khi vận hành thật.

## 9. Phê duyệt cấu trúc của senior

Senior tự duyệt cấu trúc vòng 70 và ghi rõ tại đây theo quy trình đã chốt, không chờ hỏi lại:
chủ đề chính sách mật khẩu hiện đại và xác thực đa yếu tố được phê duyệt làm hướng thiết kế cho
web-base-web; NIST SP 800-63B bản 4 là chuẩn kỹ thuật chính thức để bám theo; chính sách ở mục
5.1 và MFA theo mức rủi ro ở mục 5.2 là bản chốt để vòng thực thi bám theo, thay đổi phải ghi
quyết định mới. Mẫu 3 giữ nguyên không đổi: một xanh `#003087`, menu ngang, không thanh bên,
toàn màn hình, trắng trong và nghiêm túc. Thứ tự thực thi P0 trước P1 trước P2; không bắt buộc
MFA diện rộng trước khi P0-1 và P0-2 đạt đo lường, vì MFA gắn trên nền mật khẩu yếu vẫn để hở
đường dò mật khẩu. Phê duyệt này là phê duyệt cấu trúc và hướng đi, không phải tuyên bố tính
năng đã xong; tính năng chỉ được coi là xong khi vòng thực thi kiểm tra trực tiếp trên web thật
và báo cáo bao phủ MFA khớp dữ liệu gốc.

## 10. Nguồn tham khảo

### Hạng A — chính thức

- NIST, hỏi đáp triển khai SP 800-63 bản 4 về yêu cầu mật khẩu mới: https://pages.nist.gov/800-63-4-Implementation-Resources/faqs/
- NIST, tiêu chí tuân thủ SP 800-63B xác thực và quản lý vòng đời: https://www.nist.gov/document/conformance-criteria-sp-800-63b-authentication-and-lifecycle-management
- Oracle Health, các trường hợp dùng xác thực đa yếu tố trong hồ sơ sức khỏe điện tử được chứng nhận: https://wwwcmsapi.oracle.com/a/ocom/docs/industries/healthcare/certified-health-it-multi-factor-authentication-mfa-use-cases.pdf
- Oracle Health, bảo mật và xác thực quy trình lâm sàng: https://www.oracle.com/health/security
- InterSystems TrakCare, điều khoản sản phẩm và định nghĩa cơ sở: https://www.intersystems.com/Product-Terms-TrakCare-Facility-User
- VNPT, VNPT HIS theo quy định Bộ Y tế và Bảo hiểm xã hội, nhiều tuyến: https://vnpt.vn/tu-van/vnpt-his-%E2%80%9Cbenh-vien-thong-minh%E2%80%9D-thoi-4-0.html
- FPT, eHospital chuẩn hóa nghiệp vụ theo tiêu chuẩn Bộ Y tế: https://fpt-is.com/en/ehospital-2-0/
- Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, toàn văn: https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf

### Hạng B — đơn vị triển khai và văn bản qua nguồn đăng lại

- CereCore, xây quyền người hành nghề trong MEDITECH Expanse theo từng cơ sở: https://cerecore.net/resources/5-key-steps-to-building-provider-access-in-meditech-expanse
- Phân quyền truy cập hồ sơ bệnh án điện tử theo Thông tư 13/2025/TT-BYT: https://myhospital.vn/tin-tuc/phan-quyen-truy-cap-ho-so-benh-an-dien-tu/
- Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân, toàn văn đăng lại: https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Nghi-dinh-13-2023-ND-CP-bao-ve-du-lieu-ca-nhan-465185.aspx

### Hạng C — phân tích và so sánh thứ cấp

- Phân tích tính năng bảo mật Epic, đăng nhập một lần, MFA, phá kính: https://www.accountablehq.com/post/epic-ehr-security-features-explained-access-controls-audit-logs-and-hipaa-compliance
- Chính sách mật khẩu bệnh án điện tử theo NIST SP 800-63, phân tích thứ cấp: https://emrsoftwarepro.com/articles/emr-password-policy-what-nist-800-63-actually-recommends.html
- Yêu cầu MFA trong quy định bảo mật y tế Hoa Kỳ, trạng thái đề xuất chưa ban hành: https://medcurity.com/hipaa-mfa-requirements-2026/
- So sánh phần mềm quản lý bệnh viện tại Việt Nam gồm Viettel HIS, FPT eHospital, VNPT HIS: https://medicrm.vn/tin-tuc/phan-mem-quan-ly-benh-vien-his/
