# Nghiên cứu vòng 62 — web-base-web: rà soát và chứng nhận quyền định kỳ, xung đột tách nhiệm vụ

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 62 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cấu hình vận hành, không chạm dữ liệu thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: người dùng, cơ sở, ứng dụng, từ điển, cấu hình toàn cục, danh mục thuốc, danh mục thu phí |
| Nền mã nguồn | `13a725242` |
| Nhánh nghiên cứu | `dot-r62-baseweb-research` (worktree `~/workspace/wt-r62-research`) |
| Ngày lập | 31/12/2026 |
| Chủ đề đào sâu | **Rà soát và chứng nhận quyền định kỳ (access recertification), phát hiện xung đột tách nhiệm vụ (SoD), tài khoản ngủ đông và ngoại lệ có hạn** — đếm trực tiếp trên bốn tài liệu nghiên cứu tiền nhiệm cho kết quả 0 lần nhắc "rà soát quyền", 0 lần nhắc "chứng nhận quyền", 0 lần nhắc "tách nhiệm", 0 lần nhắc "xung đột quyền" và 0 lần nhắc "ngủ đông" ở cả vòng 54, vòng 58, vòng 60 và vòng 61; các vòng đó đã chốt mô hình vai trò, hiệu lực tài khoản, bố cục, mật độ bảng, tìm kiếm, nhật ký kiểm toán và nhập/xuất Excel, nhưng chưa thiết kế vòng đời **sau khi quyền đã được cấp** |
| Hướng thị giác | Mẫu 3 người dùng đã chọn: thanh trên xanh biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, trắng trong và nghiêm túc, một màu xanh duy nhất |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

1. **Chỉ dùng nguồn công khai, tra cứu trực tiếp trong vòng này** bằng tìm kiếm trên internet.
   Không đăng nhập được vào hệ thống thương mại của hãng nào, nên không mô tả màn hình nội bộ
   của Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel hay FPT như thể đã nhìn thấy
   trực tiếp; chỉ rút mẫu quản trị phổ quát rồi áp vào mẫu 3.
2. **Phân hạng nguồn.** Hạng A: tài liệu chính thức của hãng, cơ quan nhà nước, chuẩn công khai
   (Oracle, InterSystems, NHS, NIST). Hạng B: tài liệu đối tác triển khai, nghiên cứu trường hợp
   khách hàng thật, phân tích pháp lý thứ cấp mô tả văn bản thật. Hạng C: trang giới thiệu
   thương mại — chỉ dùng để biết định vị, không kết luận chất lượng giao diện hay tính năng
   chi tiết.
3. **Nói rõ giới hạn của từng nguồn.** Bằng chứng về Epic trong vòng này đến từ đối tác quản trị
   định danh tích hợp với Epic (SailPoint, One Identity — hạng B), không phải tài liệu của chính
   Epic, vì Epic không công bố tài liệu quản trị bảo mật chi tiết. Tài liệu bảo mật InterSystems
   trích ở đây là tài liệu nền tảng IRIS/HealthConnect (hạng A cho nền tảng), không phải tài liệu
   riêng của TrakCare. Nguồn Viettel công khai tìm được trong vòng này là bài tổng hợp thứ cấp
   (hạng C); không suy diễn tính năng rà soát quyền của Viettel HIS từ nguồn đó.
4. **Hiện trạng cổng đọc từ mã nguồn tại nền `13a725242`:** trang quản trị người dùng
   (`src/app/quan-tri/nguoi-dung/`) đã có danh sách, lọc theo khoa, trạng thái khóa/mở khóa và
   thao tác khóa/mở khóa qua API gốc; tìm trong `src` không thấy chiến dịch rà soát quyền, quy
   tắc xung đột tách nhiệm vụ, danh sách tài khoản ngủ đông hay trường "đăng nhập cuối" hiển thị
   trên trang người dùng. Vì vậy vòng 62 thiết kế lớp quản trị sau cấp quyền, không giả định đã có.
5. **Không sao chép giao diện hay thuật ngữ riêng của hãng nào.** Tên gọi trong tài liệu này là
   tiếng Việt nghiệp vụ: chiến dịch rà soát, người chứng nhận, quyết định giữ/thu hồi/điều
   chỉnh, ngoại lệ có hạn, tài khoản ngủ đông.

## 2. Vì sao rà soát quyền là nghiệp vụ lõi còn thiếu của cổng này

Cấp quyền đúng lúc đầu là chưa đủ. Trong bệnh viện, quyền tích tụ theo thời gian: nhân viên
chuyển khoa vẫn giữ quyền khoa cũ, kiêm nhiệm tạm thời không ai thu hồi, tài khoản của người đã
nghỉ việc vẫn còn hoạt động, một người vừa được cấp quyền sửa giá vừa được cấp quyền phê duyệt
bảng giá trong hai lần cấp riêng lẻ mà không lần nào sai quy định. Vòng 58 và vòng 60 đã thiết
kế **mô hình** quyền (vai trò × phạm vi × hiệu lực) và **nhật ký** ghi lại thao tác; vòng 62
thiết kế cơ chế **kiểm chứng lại định kỳ** để mô hình đó không mục ruỗng theo thời gian:

- **Quyền thừa tích tụ (privilege creep)** là rủi ro được nêu đích danh trong tài liệu Oracle và
  trường hợp khách hàng Epic: chuyển vai trò/khoa mà quyền cũ còn nguyên là phát hiện kiểm toán
  lặp lại nhiều nhất [1][3].
- **Xung đột tách nhiệm vụ** không nhìn thấy khi xét từng lần cấp riêng lẻ; chỉ nhìn thấy khi
  xét **hợp quyền** của một tài khoản tại một thời điểm, ví dụ vừa cấp quyền cho người khác vừa
  là người duy nhất xem nhật ký kiểm toán của chính mình.
- **Tài khoản ngủ đông** (không đăng nhập trong thời gian dài nhưng vẫn còn quyền) là cửa ngõ
  bị chiếm đoạt ít bị phát hiện nhất, vì chủ tài khoản không còn dùng để nhận ra bất thường.
- **Bằng chứng cho thanh tra, giám định và nghiệm thu:** bệnh viện cần trả lời được "ai đã xác
  nhận tài khoản này còn cần quyền này, vào ngày nào, dựa trên căn cứ gì" — nhật ký thao tác
  không trả lời được câu hỏi đó, biên bản chứng nhận mới trả lời được.

## 3. Oracle — chiến dịch chứng nhận, rà soát theo sự kiện và hàng rào tách nhiệm vụ

Oracle Access Governance tích hợp trực tiếp với Oracle Health EHR và là bằng chứng hạng A rõ
nhất cho chủ đề này [1][2]:

1. **Chiến dịch chứng nhận (access certification):** hệ thống giao nhiệm vụ rà soát cho quản lý
   trực tiếp hoặc chủ sở hữu quyền; người rà soát phê duyệt giữ hoặc thu hồi từng quyền, mọi
   quyết định được ghi lại phục vụ tuân thủ. Rà soát chạy theo ba nhịp: định kỳ, đột xuất và
   **theo sự kiện** — đổi vai trò, đổi địa điểm làm việc, đổi quản lý thì tự kích hoạt rà soát
   nhỏ (micro-certification) ngay, không đợi kỳ sau [1].
2. **Hàng rào truy cập (access guardrails) cho tách nhiệm vụ:** quy tắc theo siêu dữ liệu định
   nghĩa điều kiện được cấp quyền, gồm tổ hợp quyền độc hại (toxic combinations), yêu cầu đào
   tạo, thuộc tính tổ chức/địa điểm; hệ thống tự phát hiện và xử lý vi phạm tách nhiệm vụ thay
   vì chỉ báo cáo sau [1].
3. **Vòng đời tự động theo nhân sự:** cấp và thu hồi quyền tự động theo vai trò và thay đổi việc
   làm; tài khoản người rời tổ chức được thu hồi theo thay đổi vòng đời, không phụ thuộc trí nhớ
   của quản trị viên [2].
4. **Báo cáo "ai có quyền gì"** là chức năng hạng nhất phục vụ kiểm toán, không phải báo cáo
   phụ; người rà soát được hỗ trợ thông tin gợi ý để quyết định nhanh nhưng quyết định vẫn là
   của người có trách nhiệm [1].

Bài học cho `web-base-web`: rà soát quyền phải là **chiến dịch có chủ, có hạn, có quyết định
từng dòng**, không phải một báo cáo xuất ra rồi để đó; và tách nhiệm vụ phải kiểm tra ở **thời
điểm cấp** (ngăn) lẫn **định kỳ** (phát hiện hợp quyền đã thành xung đột).

## 4. Epic qua đối tác quản trị định danh — chứng nhận ở mức mẫu bảo mật

Epic không công bố tài liệu bảo mật chi tiết, nhưng hai đối tác tích hợp chính thức mô tả cách
bệnh viện dùng Epic vận hành rà soát quyền (hạng B) [3][4]:

1. **Chứng nhận ở mức mẫu bảo mật (template-level recertification):** trường hợp Main Line
   Health cho thấy rà soát Epic trước đây chỉ ở mức tổng quát, quản lý xác nhận mà không thấy
   quyền chi tiết bên dưới, khiến chứng nhận khó và tốn thời gian; chuyển sang rà soát ở mức
   mẫu bảo mật giúp người chứng nhận hiểu mình đang giữ lại cái gì [3].
2. **Quyền tồn đọng sau chuyển vai trò** là vấn đề trung tâm được nêu: nhân viên chuyển khoa
   giữ quyền cũ lâu hơn cần thiết khi không có khung rà soát theo vai trò [3].
3. **Cả tài khoản nhân viên lẫn tài khoản nhà cung cấp dịch vụ** đều nằm trong cùng một vòng
   chứng nhận và kiểm toán, không xử lý tài khoản bên ngoài như quy trình hạng hai; thu hồi khi
   chấm dứt hợp đồng là điểm kiểm toán HIPAA hay phát hiện nhất [4].
4. **Tách người thiết kế mẫu quyền khỏi người gán mẫu quyền** khi nhân sự cho phép, và ghi nhật
   ký cả hai việc — chính là tách nhiệm vụ áp vào đội quản trị [5].

Bài học cho `web-base-web`: dòng rà soát phải hiện **quyền hiệu dụng bằng chữ nghiệp vụ**
("Sửa danh mục thu phí — toàn viện", "Khóa/mở khóa tài khoản"), không hiện mã vai trò trần;
tài khoản nhà thầu, sinh viên thực tập, hỗ trợ của nhà cung cấp phải vào cùng chiến dịch với
hạn ngắn hơn, không có vùng ngoại lệ vô hình.

## 5. MEDITECH Expanse — đồng bộ thư mục định danh, vô hiệu hoá tự động

Bằng chứng công khai về MEDITECH trong chủ đề này đến từ đối tác đồng bộ thư mục (hạng B) [6]:

1. **Một nguồn sự thật cho vòng đời:** tài khoản bị vô hiệu hoá trong thư mục mạng (Active
   Directory) thì tự động bị vô hiệu hoá trong từ điển người dùng của MEDITECH Expanse, để người
   đã rời tổ chức không "rơi qua khe" và giữ quyền truy cập hồ sơ sức khỏe lâu hơn quy định [6].
2. **Chỉnh sửa một nơi:** thay đổi thông tin người dùng ở thư mục mạng phản ánh sang từ điển
   người dùng, giảm cảnh hai hệ thống lệch nhau — lệch dữ liệu nhân sự là nguyên nhân gốc của
   nhiều tài khoản mồ côi [6].

Bài học cho `web-base-web`: rà soát định kỳ là lưới an toàn cuối, không thay cho thu hồi theo
sự kiện nhân sự. Thiết kế phải có **đối soát nhân sự** (tài khoản còn hoạt động nhưng nhân viên
đã nghỉ/chuyển khoa theo dữ liệu gốc) chạy trước mỗi chiến dịch, và kết quả đối soát là đầu vào
bắt buộc của chiến dịch, không phải báo cáo tùy chọn.

## 6. TrakCare/IRIS — phân quyền theo vai trò và kiểm toán nền tảng

Tài liệu bảo mật nền tảng InterSystems (hạng A cho nền tảng) và trang sản phẩm TrakCare cho
thấy hai lớp kiểm soát [7][8]:

1. **Xác thực và phân quyền tách bạch:** xác thực xác định danh tính, phân quyền kiểm soát quan
   hệ người dùng — tài nguyên; kiểm toán ghi nhật ký sự kiện hệ thống và sự kiện ứng dụng định
   nghĩa trước [7].
2. **Bảo mật theo vai trò kèm nhật ký kiểm toán toàn diện** được InterSystems nêu là nền cho
   quản trị lâm sàng, tuân thủ và trách nhiệm giải trình trong TrakCare [8].

Bài học cho `web-base-web`: chứng nhận quyền chỉ đáng tin khi **bằng chứng sử dụng** đi kèm —
lần đăng nhập cuối, lần dùng quyền nhạy cảm cuối — lấy từ nhật ký kiểm toán đã thiết kế ở vòng
60. Người chứng nhận không nên quyết định "giữ" cho một quyền không ai dùng trong 12 tháng mà
không nhìn thấy con số đó ngay trên dòng rà soát.

## 7. NHS — chuẩn quản lý truy cập dữ liệu và nguyên tắc quyền tối thiểu

Chuẩn 4 về quản lý truy cập dữ liệu trong bộ công cụ bảo mật dữ liệu của NHS (hạng A) đặt yêu
cầu ở mức tổ chức, rất gần với cách bệnh viện Việt Nam bị thanh tra [9]:

1. **Nguyên tắc gốc:** dữ liệu cá nhân bí mật chỉ truy cập được bởi nhân viên cần cho vai trò
   **hiện tại**; quyền bị thu hồi ngay khi không còn cần; mọi truy cập quy được về cá nhân [9].
2. **Quyền tối thiểu và chống tích tụ:** nhân viên không tích lũy quyền theo thời gian; đặc
   quyền được quản trị chủ động để truy vết được tới từng người [9].
3. **Quy trình vào — chuyển — rời (joiners, movers, leavers)** và hồ sơ nhân sự cập nhật là
   bằng chứng nền; tài khoản quản trị hệ thống chịu chuẩn cao hơn và có cam kết trách nhiệm
   riêng [9].

Bài học cho `web-base-web`: chiến dịch rà soát phải gắn với **vai trò hiện tại** lấy từ dữ liệu
nhân sự gốc, và tài khoản quản trị (quyền cấp quyền, khóa tài khoản, sửa cấu hình toàn cục)
phải rà soát **thường xuyên hơn** tài khoản thường, có người chứng nhận khác hẳn đội quản trị.

## 8. Chuẩn kiểm soát quốc tế — NIST SP 800-53

NIST SP 800-53 Rev. 5 (hạng A) là khung kiểm soát được viện dẫn nhiều nhất cho chủ đề này, qua
bốn kiểm soát [10][11]:

1. **AC-2(j):** rà soát tài khoản theo tần suất tổ chức tự định nghĩa, đối chiếu yêu cầu quản
   lý tài khoản [11].
2. **AC-6(7):** rà soát đặc quyền đã cấp cho vai trò/lớp người dùng để xác nhận nhu cầu còn
   đúng; gán lại hoặc thu hồi khi không còn cần [11].
3. **AC-2(3):** vô hiệu hoá tài khoản đã hết hạn, không còn gắn với người dùng, vi phạm chính
   sách hoặc không hoạt động trong thời gian định nghĩa [11].
4. **AC-5 tách nhiệm vụ:** xác định và ghi thành văn bản các nhiệm vụ cần tách; định nghĩa
   phân quyền để hỗ trợ tách nhiệm vụ; ví dụ kinh điển là người quản trị kiểm soát truy cập
   không đồng thời quản trị chức năng kiểm toán [10].

Bài học cho `web-base-web`: tần suất rà soát là **quyết định chính sách của bệnh viện** ghi
trong cấu hình, không hard-code; nhưng hệ thống phải ép được tần suất đó bằng hạn chiến dịch,
nhắc việc và hậu quả khi quá hạn, nếu không chính sách chỉ nằm trên giấy.

## 9. Việt Nam — VNPT, Viettel, FPT và pháp lý hiện hành

1. **Định vị nhà cung cấp trong nước:** VNPT HIS nhấn mạnh một tài khoản truy cập nhiều nghiệp
   vụ và liên thông cổng bảo hiểm xã hội, cổng dữ liệu Bộ Y tế [12]; FPT eHospital nhấn mạnh
   quản trị bệnh viện tích hợp chữ ký số, hồ sơ bệnh án điện tử, bảo hiểm y tế và quản trị hệ
   thống trong 12 nhóm phần mềm [13]. Nguồn thứ cấp về Viettel HIS mô tả quản lý tổng thể và
   phân quyền theo cơ sở ở quy mô lớn (hạng C, không kết luận tính năng rà soát) [14]. Điểm
   chung: thị trường trong nước bán **toàn trình và liên thông**, chưa nhà cung cấp nào công bố
   chiến dịch chứng nhận quyền như tính năng bán hàng — đây là khoảng trống cạnh tranh thật
   cho OpenHIS khi đi nghiệm thu an toàn thông tin.
2. **Thông tư 13/2025/TT-BYT** (hiệu lực 21/7/2025; Thông tư 46/2018/TT-BYT đã hết hiệu lực từ
   06/6/2025) yêu cầu điều kiện công nghệ thông tin gồm giải pháp bảo mật, khả năng phục hồi và
   truy xuất dữ liệu; cơ sở phải ban hành quy chế lập, cập nhật, quản lý, lưu trữ, sử dụng và an
   toàn thông tin hồ sơ bệnh án điện tử [15][16]. Phân quyền theo chức danh, xác thực người dùng
   và lưu lịch sử thao tác là cách cụ thể hoá yêu cầu bảo mật đó [16].
3. **Rà soát định kỳ và thu hồi khi chuyển khoa/nghỉ việc** được phân tích pháp lý thứ cấp nêu
   đích danh như yêu cầu vận hành của phân quyền hồ sơ bệnh án điện tử, kèm tách bạch quyền
   xem — sửa — ký và nguyên tắc quản trị kỹ thuật không mặc định xem nội dung bệnh án [15].
4. **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân: tình trạng sức khỏe trong hồ sơ bệnh
   án là dữ liệu cá nhân nhạy cảm; bên kiểm soát/xử lý dữ liệu phải áp biện pháp tổ chức và kỹ
   thuật, ghi và lưu trữ nhật ký hệ thống quá trình xử lý dữ liệu cá nhân [17]. Chiến dịch rà
   soát quyền là biện pháp tổ chức chứng minh được bằng biên bản, đúng tinh thần nghị định.
5. **Hệ quả thiết kế:** quy chế an toàn thông tin của bệnh viện (theo Thông tư 13/2025/TT-BYT)
   sẽ ghi tần suất rà soát; hệ thống phải cho cấu hình tần suất theo mức nhạy cảm và xuất biên
   bản chứng nhận để đính kèm hồ sơ quy chế, thay vì bắt bệnh viện làm bảng tính rời.

## 10. Thiết kế chuẩn cho rà soát quyền trên mẫu 3

### 10.1. Ba nhịp rà soát, một sổ quyết định

1. **Định kỳ theo mức nhạy cảm:** quyền quản trị và quyền nhạy cảm (cấp/thu quyền, khóa tài
   khoản, sửa cấu hình toàn cục, hủy/khôi phục, xuất dữ liệu hàng loạt) rà soát **hàng quý**;
   quyền nghiệp vụ thường rà soát **6 tháng**; quyền chỉ xem rà soát **hàng năm**. Tần suất là
   cấu hình chính sách, mặc định như trên.
2. **Theo sự kiện:** chuyển khoa, đổi chức danh, nghỉ việc, hết hạn hợp đồng nhà thầu, đổi
   quản lý trực tiếp — hệ thống tự sinh nhiệm vụ rà soát nhỏ cho đúng tài khoản đó trong 5 ngày
   làm việc, không đợi kỳ định kỳ (mẫu Oracle micro-certification [1], NHS movers/leavers [9]).
3. **Đột xuất:** sau sự cố an toàn thông tin hoặc yêu cầu thanh tra, mở chiến dịch theo phạm vi
   (một khoa, một ứng dụng, một vai trò) bất kỳ lúc nào.
4. Mọi nhịp ghi vào **một sổ quyết định chứng nhận** duy nhất: chiến dịch, dòng rà soát, người
   chứng nhận, quyết định, lý do, thời điểm, bằng chứng sử dụng tại thời điểm quyết định.
   Sổ này không sửa, không xóa qua giao diện; quyết định sai được sửa bằng quyết định mới
   tham chiếu quyết định cũ.

### 10.2. Ai chứng nhận cho ai — tách nhiệm vụ ngay trong quy trình rà soát

1. **Không tự chứng nhận:** người giữ quyền không bao giờ là người chứng nhận dòng quyền của
   chính mình, kiểm tra ở máy chủ.
2. **Trưởng khoa/phòng chứng nhận quyền nghiệp vụ** của nhân viên thuộc khoa mình, vì họ biết
   vai trò hiện tại; **chủ sở hữu ứng dụng/danh mục chứng nhận quyền nhạy cảm** trên ứng dụng
   đó; **quyền quản trị hệ thống do lãnh đạo phụ trách công nghệ thông tin hoặc kiểm toán nội
   bộ chứng nhận**, không do đội quản trị tự chứng nhận cho nhau.
3. **Người cấp quyền không là người chứng nhận duy nhất** cho quyền nhạy cảm mình đã cấp trong
   cùng kỳ; nếu nhân sự mỏng, hệ thống ghi rõ "chứng nhận một người" thành ngoại lệ có hạn để
   kỳ sau phải có người thứ hai, không âm thầm cho qua.
4. Ủy quyền chứng nhận khi trưởng khoa vắng mặt phải có hạn và ghi nhật ký; người được ủy quyền
   không chứng nhận được dòng của chính mình qua đường ủy quyền.

### 10.3. Dòng rà soát phải đủ căn cứ để quyết định trong một màn hình

Mỗi dòng rà soát là một cặp tài khoản — quyền hiệu dụng, hiện bằng chữ nghiệp vụ và đủ căn cứ:
họ tên, khoa hiện tại theo dữ liệu nhân sự, quyền bằng chữ ("Sửa danh mục thu phí — toàn
viện"), nguồn quyền (vai trò nào cấp, cấp ngày nào, ai cấp), lần đăng nhập cuối, lần dùng
quyền này cuối, cờ ngủ đông, cờ xung đột tách nhiệm vụ, hạn hiệu lực nếu là quyền tạm. Thiếu
một trong các căn cứ trên, người chứng nhận chỉ còn cách bấm "giữ" theo thói quen — đúng thất
bại mà trường hợp Epic mô tả [3].

Quyết định có ba giá trị: **Giữ** (kèm xác nhận nhu cầu còn đúng), **Thu hồi** (có hiệu lực ngay
hoặc từ ngày chỉ định, ghi lý do), **Điều chỉnh** (đổi phạm vi khoa/cơ sở hoặc hạ mức quyền,
sinh yêu cầu thay đổi để quản trị thực hiện và người chứng nhận xác nhận lại sau khi xong).
Quyết định hàng loạt chỉ cho phép với dòng thường, không cờ; dòng có cờ xung đột, ngủ đông
hoặc quyền quản trị bắt buộc quyết định từng dòng kèm lý do — **không có nút "giữ tất cả"**
cho các dòng đó.

### 10.4. Xung đột tách nhiệm vụ — danh mục quy tắc cho cổng này

Quy tắc xung đột là cặp quyền không được cùng thuộc một tài khoản trong cùng phạm vi, kiểm tra
ở ba thời điểm: khi cấp mới (chặn hoặc cảnh báo có phê duyệt ngoại lệ), khi sửa vai trò (xem
trước tài khoản bị ảnh hưởng), và trong chiến dịch rà soát (quét hợp quyền hiện tại). Danh mục
quy tắc khởi đầu cho `web-base-web`, senior phê duyệt:

| Mã quy tắc | Cặp quyền xung đột | Mức xử lý |
| --- | --- | --- |
| SOD-01 | Cấp/thu quyền ứng dụng + xem/xuất nhật ký kiểm toán của chính mình | Chặn cứng, không ngoại lệ |
| SOD-02 | Tạo người dùng + gán vai trò quản trị cho người dùng đó | Cảnh báo, cần người thứ hai phê duyệt |
| SOD-03 | Sửa danh mục thu phí/giá + phê duyệt nhập bảng giá (vòng 61) | Cảnh báo, cần người thứ hai phê duyệt |
| SOD-04 | Khóa/mở khóa tài khoản + sửa cấu hình toàn cục | Cảnh báo, ghi ngoại lệ có hạn |
| SOD-05 | Hủy dữ liệu + khôi phục dữ liệu cùng danh mục | Cảnh báo, lý do bắt buộc mỗi lần dùng |
| SOD-06 | Xuất dữ liệu hàng loạt + sửa danh mục cùng phạm vi | Cảnh báo, rà soát hàng quý |
| SOD-07 | Quản trị kỹ thuật + xem nội dung bệnh án (khi liên thông cổng lâm sàng) | Chặn cứng theo nguyên tắc tách quản trị — lâm sàng [15] |

Ngoại lệ cho quy tắc cảnh báo phải có: lý do nghiệp vụ, biện pháp bù trừ (ví dụ rà soát hàng
tháng thay vì hàng quý), người phê duyệt khác người giữ quyền, **ngày hết hạn tối đa 6 tháng**;
hết hạn mà không gia hạn thì quyền bị đưa vào hàng đợi thu hồi, không tự gia hạn.

### 10.5. Tài khoản ngủ đông và quá hạn chứng nhận — hậu quả có thang bậc

1. **Ngủ đông:** không đăng nhập 90 ngày (cấu hình được) mà vẫn còn quyền thì gắn cờ; 180 ngày
   thì tự động khóa tài khoản kèm thông báo cho trưởng khoa, mở lại phải qua xác nhận nhu cầu
   như cấp mới. Tài khoản nhà thầu/sinh viên: ngưỡng ngắn hơn theo hạn hợp đồng/thực tập.
2. **Nhắc việc theo thang:** chiến dịch mở thì thông báo người chứng nhận; còn 14 ngày, 7 ngày,
   1 ngày thì nhắc lại và báo cấp trên của người chứng nhận khi còn 7 ngày.
3. **Quá hạn:** dòng quyền nhạy cảm chưa chứng nhận sau hạn + 7 ngày ân hạn thì **tự động tạm
   thu hồi** quyền đó (không khóa toàn bộ tài khoản, để không chặn công việc lâm sàng thường),
   khôi phục bằng chứng nhận bổ sung; dòng thường quá hạn thì leo thang lên lãnh đạo khoa và
   ghi vào báo cáo tuân thủ. Tự động thu hồi phải thông báo trước cho người giữ quyền và
   trưởng khoa, và mọi lần tự động thu hồi đều vào sổ quyết định với lý do "quá hạn chứng nhận".
4. **Không xóa cứng:** thu hồi quyền, khóa tài khoản, hết hiệu lực đều giữ lịch sử; tài khoản
   đã nghỉ việc vẫn tra được quyết định chứng nhận cũ phục vụ thanh tra.

### 10.6. Trình bày trên mẫu 3

1. Mục "Rà soát quyền" nằm trong nhóm Quản trị của menu ngang; không thanh bên, nội dung toàn
   màn hình, nền trắng, một xanh `#003087` cho thanh trên, tiêu đề và nút chính; đỏ chỉ cho
   dòng quá hạn và xung đột chặn cứng, luôn kèm chữ trạng thái, **không dựa riêng vào màu**.
2. Màn hình chiến dịch: hàng tóm tắt bằng số và chữ (tổng dòng, đã quyết định, còn lại, quá
   hạn, xung đột, ngủ đông), thanh tiến độ kèm phần trăm bằng chữ, bảng dày toàn màn hình lọc
   theo khoa, mức nhạy cảm, cờ, người chứng nhận, trạng thái; mỗi điều kiện lọc hiện thành
   nhãn gỡ được như chuẩn tìm kiếm vòng 60.
3. Quyết định thực hiện ngay trên bảng (Giữ / Thu hồi / Điều chỉnh) với hộp lý do khi bắt
   buộc; chi tiết dòng mở lớp phủ toàn màn hình xem nguồn quyền và lịch sử quyết định, không
   rời khỏi chiến dịch.
4. Điện thoại: bảng chuyển thành danh sách thẻ một cột, nút quyết định tối thiểu 44px, tiến độ
   và cờ vẫn đọc bằng chữ; không cuộn ngang để quyết định.
5. Biên bản chứng nhận xuất được (PDF/Excel theo chuẩn xuất vòng 61, quyền xuất riêng, nhật
   ký xuất) để đính kèm quy chế an toàn thông tin và hồ sơ thanh tra.

## 11. Quyết định áp dụng và không áp dụng cho mẫu 3

### 11.1. Áp dụng

1. Chiến dịch chứng nhận ba nhịp (định kỳ theo mức nhạy cảm, theo sự kiện nhân sự, đột xuất)
   với sổ quyết định không sửa/xóa, mẫu Oracle [1] và NIST AC-2(j)/AC-6(7) [11].
2. Người chứng nhận theo vai trò hiện tại: trưởng khoa cho quyền nghiệp vụ, chủ sở hữu ứng
   dụng cho quyền nhạy cảm, lãnh đạo/kiểm toán cho quyền quản trị; không tự chứng nhận, kiểm
   tra ở máy chủ (NHS chuẩn 4 [9], NIST AC-5 [10]).
3. Dòng rà soát đủ căn cứ một màn hình: quyền bằng chữ nghiệp vụ, nguồn quyền, lần đăng nhập
   cuối, lần dùng quyền cuối, cờ ngủ đông, cờ xung đột (bài học Epic [3], TrakCare [8]).
4. Danh mục quy tắc xung đột SOD-01 đến SOD-07, kiểm tra khi cấp, khi sửa vai trò và khi rà
   soát; ngoại lệ có biện pháp bù trừ và hết hạn tối đa 6 tháng (Oracle guardrails [1]).
5. Ngủ đông 90/180 ngày, nhắc việc 14/7/1 ngày, quá hạn thì tạm thu hồi quyền nhạy cảm sau ân
   hạn 7 ngày, không khóa toàn bộ tài khoản (NIST AC-2(3) [11]).
6. Đối soát nhân sự trước chiến dịch: tài khoản còn hoạt động nhưng nhân viên đã nghỉ/chuyển
   khoa là đầu vào bắt buộc (MEDITECH đồng bộ thư mục [6], NHS leavers [9]).
7. Biên bản chứng nhận xuất theo chuẩn vòng 61 để phục vụ quy chế Thông tư 13/2025/TT-BYT và
   biện pháp tổ chức của Nghị định 13/2023/NĐ-CP [16][17].

### 11.2. Không áp dụng

1. Không nút "giữ tất cả" cho dòng quyền quản trị, dòng xung đột hoặc dòng ngủ đông; quyết
   định hàng loạt chỉ cho dòng thường không cờ.
2. Không tự động thu hồi toàn bộ tài khoản khi quá hạn chứng nhận một quyền; chỉ tạm thu hồi
   đúng quyền chưa chứng nhận, tránh chặn công việc đang diễn ra.
3. Không dùng điểm rủi ro hộp đen kiểu trí tuệ nhân tạo để tự quyết định giữ/thu hồi; gợi ý
   chỉ là thông tin phụ, quyết định và trách nhiệm thuộc người chứng nhận có tên.
4. Không chứng nhận trên bảng tính rời ngoài hệ thống rồi nhập kết quả; quyết định phải ghi
   trực tiếp vào sổ để có người, thời điểm và bằng chứng sử dụng tại thời điểm quyết định.
5. Không xóa cứng tài khoản, quyền hay quyết định chứng nhận đã có lịch sử; chỉ thu hồi, khóa,
   hết hiệu lực kèm lý do.
6. Không sao chép giao diện hay thuật ngữ riêng của hãng nào; chỉ áp mẫu quản trị phổ quát vào
   mẫu 3 trắng nghiêm túc, một xanh `#003087`, menu ngang, không thanh bên, toàn màn hình.

## 12. Đề xuất ưu tiên P0–P2 đo được

### P0 — làm trước, chặn quyền thừa và xung đột nguy hiểm nhất

1. Báo cáo hợp quyền và xung đột SOD-01 đến SOD-07 trên dữ liệu hiện tại (chỉ đọc): chạy quét
   cho ra danh sách tài khoản vi phạm theo mã quy tắc; kiểm chứng bằng cách gieo dữ liệu giả
   có đánh dấu gồm đúng 3 vi phạm biết trước, báo cáo phải tìm đúng 3, không thừa không thiếu.
2. Danh sách tài khoản ngủ đông 90/180 ngày và tài khoản mồ côi đối soát nhân sự: số lượng
   khớp truy vấn trực tiếp trên dữ liệu mẫu; tài khoản đã khóa không xuất hiện trong danh sách
   cần xử lý.
3. Chặn tự chứng nhận và chặn cấp quyền vi phạm SOD-01/SOD-07 ở máy chủ: bộ kiểm thử quyền gọi
   trực tiếp hành động ngoài giao diện phải bị từ chối 100% trường hợp tự chứng nhận và cặp
   quyền chặn cứng.
4. Sổ quyết định chứng nhận ghi đủ chiến dịch, dòng, người chứng nhận, quyết định, lý do, thời
   điểm, bằng chứng sử dụng; thử sửa/xóa quyết định qua giao diện và qua hành động máy chủ đều
   bị từ chối 100%.

### P1 — nâng chất lượng vận hành hằng ngày

1. Chiến dịch định kỳ hàng quý cho quyền nhạy cảm: tạo chiến dịch mẫu 200 dòng, đo thời gian
   trưởng khoa quyết định xong, tỉ lệ dòng quyết định hàng loạt, tỉ lệ dòng phải mở chi tiết;
   mục tiêu hoàn thành trong hạn 14 ngày với 0 dòng quá hạn không lý do.
2. Rà soát theo sự kiện: chuyển khoa một nhân viên mẫu thì nhiệm vụ rà soát nhỏ tự sinh trong
   5 ngày làm việc và quyền khoa cũ bị thu hồi hoặc có ngoại lệ có hạn; đo bằng nhật ký sự kiện.
3. Nhắc việc 14/7/1 ngày và leo thang: chiến dịch mẫu cố ý để quá hạn phải sinh đúng chuỗi
   thông báo và tạm thu hồi quyền nhạy cảm sau ân hạn 7 ngày, tài khoản vẫn đăng nhập và dùng
   quyền thường được.
4. Ngoại lệ xung đột có hạn: ngoại lệ hết hạn không gia hạn phải tự vào hàng đợi thu hồi trong
   24 giờ; báo cáo ngoại lệ sắp hết hạn 30 ngày khớp dữ liệu mẫu.

### P2 — hoàn thiện để cạnh tranh dài hạn

1. Biên bản chứng nhận xuất PDF/Excel đính kèm quy chế an toàn thông tin: biên bản một chiến
   dịch mẫu đối chiếu khớp 100% số dòng, quyết định và người chứng nhận trong sổ.
2. Chỉ số quản trị quyền theo quý: tỉ lệ chứng nhận đúng hạn, số quyền thu hồi mỗi kỳ, số vi
   phạm xung đột còn tồn, tuổi trung bình của ngoại lệ, số tài khoản ngủ đông; hiển thị xu
   hướng 4 quý gần nhất bằng bảng số, không biểu đồ màu mè.
3. Đồng bộ thư mục định danh hai chiều kiểu MEDITECH khi bệnh viện có Active Directory: vô
   hiệu hoá ở thư mục thì tài khoản cổng bị khóa trong tối đa 15 phút, đo bằng kiểm thử tích hợp.
4. Đo tác vụ thật trước/sau: một trưởng khoa rà soát 50 nhân viên bằng cách cũ (bảng tính) và
   bằng màn hình chiến dịch, đếm thời gian và số quyết định thiếu căn cứ; mục tiêu giảm ít
   nhất một nửa thời gian và 0 quyết định thiếu lý do ở dòng có cờ.

## 13. Phê duyệt cấu trúc của senior và quy trình vòng 62

**Senior tự duyệt cấu trúc:** chủ đề vòng 62 là rà soát và chứng nhận quyền định kỳ, xung đột
tách nhiệm vụ, tài khoản ngủ đông và ngoại lệ có hạn — không lặp mô hình vai trò/hiệu lực
(vòng 58), bố cục/mật độ/tìm kiếm/nhật ký kiểm toán (vòng 60), nhập/xuất Excel (vòng 61) hay
sáu chủ đề vòng 54, và đã chứng minh bằng đếm lần nhắc bằng 0 trên cả bốn tài liệu tiền nhiệm.
Cấu trúc tài liệu được phê duyệt theo thứ tự: phương pháp và phân hạng nguồn → lý do nghiệp vụ
→ bằng chứng từng hệ thống thật (Oracle, Epic qua đối tác, MEDITECH, TrakCare, NHS, NIST,
VNPT/Viettel/FPT) → pháp lý Việt Nam → thiết kế chuẩn ba nhịp rà soát trên mẫu 3 → quyết định
áp dụng/không áp dụng → đề xuất P0–P2 đo được. Mọi đề xuất đều có cách đo bằng số (số vi phạm
tìm đúng, tỉ lệ từ chối ở máy chủ, ngày nhắc việc, ngày ân hạn), không đề xuất cảm tính. Hướng
thị giác giữ nguyên mẫu 3: thanh trên `#003087`, menu ngang, không thanh bên, toàn màn hình,
trắng nghiêm túc, không dựa riêng vào màu.

Quy trình sáu bước của vòng 62:

1. **Planning:** chọn chủ đề chưa lặp bằng đếm lần nhắc trên vòng 54/58/60/61; xác định hiện
   trạng cổng (đã có khóa/mở khóa tài khoản, chưa có chiến dịch rà soát, quy tắc xung đột hay
   danh sách ngủ đông trong `src`).
2. **Review:** đối chiếu phạm vi với vòng 54/58/60/61 để không lặp; phân hạng nguồn trước khi viết.
3. **Development:** tra cứu internet thật về Oracle, Epic, MEDITECH, TrakCare, NHS, NIST,
   VNPT/Viettel/FPT và pháp lý Việt Nam; viết tài liệu này và bài kiểm tra bảo vệ (guard).
4. **Testing:** chạy guard `tests/unit/round62-research.test.ts`, kiểm tra tiếng Việt đủ dấu,
   không ký tự CJK, đủ nguồn và quyết định.
5. **Review:** tự rà soát tính trung thực của nguồn (ghi rõ giới hạn bằng chứng Epic qua đối
   tác, tài liệu nền tảng InterSystems, nguồn Viettel hạng C), tính đo được của P0–P2.
6. **Publishing:** commit trên nhánh `dot-r62-baseweb-research`, không merge, không push, chờ
   cấp trên kiểm chứng và hợp nhất.

## 14. Nguồn tham khảo

1. Hạng A — Oracle Access Governance: chứng nhận quyền theo chiến dịch, rà soát theo sự kiện,
   hàng rào tách nhiệm vụ, tích hợp Oracle Health EHR:
   https://www.oracle.com/security/cloud-security/access-governance/
2. Hạng A — Oracle, tích hợp quản trị truy cập với Oracle Health EHR (cấp/thu hồi theo vòng đời):
   https://blogs.oracle.com/cloud-infrastructure/oracle-health-ehr-access-governance
3. Hạng B — SailPoint, trường hợp Main Line Health chứng nhận quyền Epic ở mức mẫu bảo mật:
   https://www.sailpoint.com/customers/main-line-health
4. Hạng B — One Identity, tích hợp quản trị định danh với Epic (chứng nhận định kỳ, thu hồi khi
   chấm dứt): https://www.oneidentity.com/documents/keep-epic-access-secure-auditable-and-hipaa-compliant-datasheet-174705.pdf
5. Hạng B — Phân tích bảo mật nền tảng Epic và Oracle Health (tách thiết kế mẫu quyền khỏi gán
   mẫu quyền, rà soát nhật ký): https://nhimg.org/epic-cerner-and-ehr-platform-security-guide
6. Hạng B — iatricSystems UserSync, đồng bộ Active Directory với từ điển người dùng MEDITECH
   Expanse, vô hiệu hoá tự động: https://iatric.com/usersync/
7. Hạng A — InterSystems, tài liệu bảo mật nền tảng IRIS (xác thực, phân quyền, kiểm toán;
   không phải tài liệu riêng TrakCare):
   https://docs.intersystems.com/healthconnect20221/csp/docbook/pdfs/pdfs/ASECURITY.pdf
8. Hạng C — InterSystems TrakCare, bảo mật theo vai trò và nhật ký kiểm toán:
   https://www.intersystems.com/uk/products/trakcare/departments-documentation-extensions/trakcare-icu/
9. Hạng A — NHS, chuẩn 4 quản lý truy cập dữ liệu (quyền tối thiểu, vào/chuyển/rời, thu hồi khi
   không còn cần): https://www.dsptoolkit.nhs.uk/News/Attachment/761
10. Hạng A — NIST SP 800-53 Rev. 5, kiểm soát AC-5 tách nhiệm vụ:
    https://www.nist.gov/document/presentation-oscal-content-sp-800-53-rev5-sp-800-53b-and-beyond
11. Hạng B — Tổng hợp kiểm soát NIST SP 800-53 về rà soát tài khoản/đặc quyền AC-2(j), AC-6(7),
    AC-2(3): https://itcommons.com/blog/user-access-review
12. Hạng C — VNPT HIS, một tài khoản nhiều nghiệp vụ, liên thông bảo hiểm xã hội và Bộ Y tế:
    https://vnpt.vn/tin-tuc/vnpt-his-%E2%80%93-%E2%80%9Csmart-hospital-4-0%E2%80%9D.html
13. Hạng C — FPT eHospital 2.0, quản trị bệnh viện tích hợp chữ ký số, bệnh án điện tử, bảo hiểm
    y tế: https://fpt-is.com/en/ehospital-2-0/
14. Hạng C — Tổng hợp thứ cấp về Viettel HIS và phân quyền theo cơ sở (không phải trang chính
    thức của Viettel): https://amis.misa.vn/312841/his-la-gi/
15. Hạng B — Phân quyền truy cập hồ sơ bệnh án điện tử theo Thông tư 13/2025/TT-BYT, rà soát
    định kỳ và thu hồi khi chuyển khoa/nghỉ việc:
    https://myhospital.vn/tin-tuc/phan-quyen-truy-cap-ho-so-benh-an-dien-tu/
16. Hạng B/C — VNPT, lộ trình triển khai bệnh án điện tử theo Thông tư 13/2025/TT-BYT (xác thực,
    phân quyền, lưu lịch sử thao tác, quy chế an toàn thông tin):
    https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
17. Hạng A/B — Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân (dữ liệu sức khỏe là dữ liệu
    nhạy cảm, nhật ký quá trình xử lý):
    https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Nghi-dinh-13-2023-ND-CP-bao-ve-du-lieu-ca-nhan-465185.aspx
