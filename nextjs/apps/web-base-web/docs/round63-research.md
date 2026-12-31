# Nghiên cứu vòng 63 — web-base-web: sao lưu và khôi phục cấu hình quản trị

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 63 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cấu hình vận hành, không chạm dữ liệu thật, không chạy sao lưu hay khôi phục thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: người dùng, cơ sở, ứng dụng, từ điển, cấu hình toàn cục, danh mục thuốc, danh mục thu phí |
| Nền mã nguồn | `72e228fbf` |
| Nhánh nghiên cứu | `dot-r63-baseweb-research` (worktree `~/workspace/wt-r63-research`) |
| Ngày lập | 31/12/2026 |
| Chủ đề đào sâu | **Sao lưu và khôi phục cấu hình quản trị theo gói bản chụp có kiểm chứng** — bản chụp cấu hình (snapshot), gói xuất có danh mục tệp và mã băm, xem trước chênh lệch trước khi khôi phục (dry-run), khôi phục từng phần hoặc toàn phần, diễn tập khôi phục định kỳ, mục tiêu điểm khôi phục và mục tiêu thời gian khôi phục (RPO/RTO) cho riêng lớp cấu hình. Đếm trực tiếp trên năm tài liệu nghiên cứu tiền nhiệm cho kết quả 0 lần nhắc "khôi phục cấu hình", 0 lần nhắc "bản chụp cấu hình" và 0 lần nhắc "snapshot" ở cả vòng 54, vòng 58, vòng 60, vòng 61 và vòng 62; từ "sao lưu" chỉ xuất hiện rải rác ở mức yêu cầu hạ tầng, chưa thành thiết kế vòng đời bản chụp, khôi phục có kiểm chứng và diễn tập |
| Hướng thị giác | Mẫu 3 người dùng đã chọn: thanh trên xanh biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, trắng trong và nghiêm túc, một màu xanh duy nhất |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

1. **Chỉ dùng nguồn công khai, tra cứu trực tiếp trong vòng này** bằng tìm kiếm trên internet.
   Không đăng nhập được vào hệ thống thương mại của hãng nào, nên không mô tả màn hình nội bộ
   của Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel hay FPT như thể đã nhìn thấy
   trực tiếp; chỉ rút mẫu quản trị phổ quát rồi áp vào mẫu 3.
2. **Phân hạng nguồn.** Hạng A: tài liệu chính thức của hãng, cơ quan nhà nước, chuẩn công khai
   (Oracle, InterSystems, NHS, văn bản pháp luật). Hạng B: tài liệu đối tác triển khai, phân
   tích pháp lý hoặc kỹ thuật thứ cấp mô tả văn bản và thực hành thật. Hạng C: trang giới thiệu
   thương mại và bài tổng hợp thị trường — chỉ dùng để biết định vị, không kết luận tính năng
   chi tiết của từng hãng.
3. **Nói rõ giới hạn của từng nguồn.** Bằng chứng Epic trong vòng này đến từ đối tác bảo vệ dữ
   liệu và tài liệu phục hồi thảm họa của bên thứ ba mô tả môi trường Epic (hạng B/C), vì Epic
   không công bố tài liệu sao lưu chi tiết. Tài liệu InterSystems trích ở đây là tài liệu nền
   tảng IRIS (hạng A cho nền tảng), không phải tài liệu riêng của TrakCare. Nguồn Viettel công
   khai tìm được không mô tả cơ chế sao lưu cấu hình của Viettel HIS, nên vòng này không suy
   diễn tính năng đó; định vị trong nước rút từ VNPT, FPT và phân tích kỹ thuật Việt Nam.
4. **Phân biệt hai lớp sao lưu, không trộn lẫn.** Sao lưu cơ sở dữ liệu toàn viện (hồ sơ bệnh
   án, giao dịch, ảnh) là việc của hạ tầng và đội vận hành, đo bằng RPO/RTO của toàn hệ thống.
   Vòng 63 thiết kế lớp hẹp hơn và thuộc đúng cổng này: **gói bản chụp cấu hình quản trị** —
   danh mục, từ điển, cấu hình toàn cục, cơ sở, ứng dụng, menu, mẫu vai trò — để quản trị viên
   quay lại trạng thái cấu hình tốt đã biết sau một đợt sửa sai, nhập sai hàng loạt hoặc nâng
   cấp lỗi, mà không phải khôi phục cả cơ sở dữ liệu và làm mất giao dịch phát sinh sau đó.
5. **Hiện trạng cổng đọc từ mã nguồn tại nền `72e228fbf`:** các trang danh mục thuốc, danh mục
   thu phí, nhóm thu phí, cơ sở, từ điển và cấu hình toàn cục đã đọc/ghi thật qua API gốc với
   trạng thái hiệu lực/vô hiệu; tìm trong `src/app` không thấy trang sao lưu, bản chụp cấu hình
   hay khôi phục cấu hình (mục `phuc-hoi` hiện có là khôi phục khoản thu/phân loại phí nghiệp
   vụ, không phải khôi phục cấu hình). Vì vậy vòng 63 thiết kế lớp còn thiếu, không giả định
   đã có.
6. **Không sao chép giao diện hay thuật ngữ riêng của hãng nào.** Tên gọi trong tài liệu này là
   tiếng Việt nghiệp vụ: bản chụp cấu hình, gói khôi phục, xem trước chênh lệch, diễn tập khôi
   phục, điểm khôi phục, biên bản diễn tập.

## 2. Vì sao sao lưu cấu hình là nghiệp vụ lõi còn thiếu của cổng này

Cổng `web-base-web` sửa đúng những dữ liệu mà mọi cổng lâm sàng khác tiêu thụ: giá thu phí,
danh mục thuốc, từ điển dùng chung, cấu hình toàn cục, ứng dụng và quyền. Một lần nhập bảng
giá sai, đổi trạng thái hàng loạt nhầm hoặc sửa cấu hình toàn cục lỗi có thể làm sai lệch thu
phí, chỉ định và giám định bảo hiểm y tế trên toàn viện trong vài phút, trong khi khôi phục cơ
sở dữ liệu toàn viện là biện pháp quá nặng: mất giao dịch hợp lệ phát sinh sau thời điểm sao
lưu và phải dừng hệ thống. Bốn rủi ro cụ thể:

- **Sửa sai có hệ thống, không phải sửa sai từng dòng:** nhập Excel (vòng 61) và đổi trạng thái
  hàng loạt nhân lỗi lên hàng trăm dòng; sửa tay từng dòng không kịp và không chứng minh được
  đã quay về đúng trạng thái trước.
- **Không biết trạng thái tốt gần nhất là gì:** không có bản chụp có thời điểm, người tạo và
  mã băm thì câu hỏi "trước đợt cập nhật giá hôm qua hệ thống trông thế nào" không trả lời
  được bằng bằng chứng.
- **Bản sao lưu chưa từng khôi phục thử chỉ là giả định:** chuẩn NHS và NIST đều nhấn mạnh sao
  lưu chỉ có giá trị khi đã khôi phục thử trong thời gian chấp nhận được và ghi lại kết quả
  [7][8][10].
- **Gói cấu hình là tài sản nhạy cảm:** chứa cấu trúc quyền, cấu hình toàn cục và danh mục giá;
  xuất ra tệp rời không mã hóa, không kiểm soát người tải là tự tạo đường rò rỉ và đường tấn
  công ngược (khôi phục gói bị sửa để mở quyền).

## 3. Oracle Health — sao chép cả cấu hình, xem chỉ đọc khi mất mạng

Trang bảo mật Oracle Health (hạng A) mô tả hai lớp liên quan trực tiếp [1]:

1. **Phục hồi thảm họa sao chép dữ liệu bệnh nhân, mã chương trình và tệp cấu hình liên quan**
   sang trung tâm dữ liệu thứ hai, để khi thảm họa xảy ra hệ thống chuyển hướng sang nơi dự
   phòng và hạn chế nhu cầu khôi phục từ bản sao lưu. Bài học gốc: **cấu hình là một phần của
   đối tượng được bảo vệ**, không phải thứ dựng lại bằng trí nhớ sau sự cố.
2. **Chế độ xem chỉ đọc khi mất mạng** (downtime viewer) cho phép tra cứu tập dữ liệu lâm sàng
   khi mạng nội bộ không khả dụng — tách bạch "đọc được để vận hành tiếp" khỏi "khôi phục xong
   toàn bộ".

Tài liệu phục hồi thảm họa của Oracle (hạng A cho nền tảng đám mây) định nghĩa rõ hai chỉ số
đo mà vòng 63 dùng: **RTO** là khung thời gian tối đa để hệ thống khôi phục và vận hành lại,
**RPO** là lượng dữ liệu tối đa chấp nhận mất tính theo thời gian [2]. Bài học cho
`web-base-web`: mỗi lớp dữ liệu có RPO/RTO riêng ghi thành chính sách; cấu hình quản trị thay
đổi ít nhưng sai một lần là sai toàn viện, nên RPO của cấu hình phải tính theo **sự kiện thay
đổi** (bản chụp trước mỗi đợt thay đổi lớn) chứ không chỉ theo lịch.

## 4. Epic và MEDITECH qua đối tác bảo vệ dữ liệu — điểm khôi phục nhất quán, diễn tập

Epic và MEDITECH không công bố tài liệu sao lưu chi tiết; bằng chứng công khai đến từ đối tác
bảo vệ dữ liệu bệnh viện (hạng B/C) [3][4][5]:

1. **Khôi phục về trạng thái đáng tin, theo thứ tự ưu tiên lâm sàng:** mô hình "bệnh viện tối
   thiểu khả thi" (minimum viable hospital) yêu cầu khôi phục trước các dịch vụ lâm sàng trọng
   yếu về trạng thái tin cậy được, với bộ công cụ, thông tin xác thực và **cấu hình** tối thiểu
   đã chuẩn bị sẵn; danh tính, hồ sơ bệnh án điện tử (Epic, Oracle Health, MEDITECH), hình ảnh
   và xét nghiệm là nhóm khôi phục đầu tiên [3].
2. **Bản sao tại một thời điểm nhất quán (point-in-time):** giao thức sao lưu tích hợp của
   MEDITECH qua đối tác tạo bản sao nhất quán tại một thời điểm trong mảng lưu trữ rồi mới sao
   lưu tiếp, kèm tiện ích khôi phục liệt kê mọi điểm khôi phục khả dụng; chất lượng bảo vệ đo
   bằng RPO (điểm sao lưu cuối khôi phục được) và RTO (thời gian đưa về vận hành) [4].
3. **Sao lưu không thể sửa/xóa và kiểm thử định kỳ** là yêu cầu lặp lại trong các giải pháp
   phục hồi cho Epic/MEDITECH/Oracle Health: mã hóa, tập dữ liệu bất biến chống mã độc tống
   tiền, kiểm thử ban đầu và định kỳ [5].

Bài học cho `web-base-web`: bản chụp cấu hình phải là **điểm nhất quán có danh sách điểm khôi
phục tra cứu được** (thời điểm, người tạo, lý do, phạm vi, mã băm), không phải một tệp xuất
rời không rõ trạng thái; và thứ tự khôi phục phải định trước theo mức trọng yếu (cấu hình toàn
cục và quyền trước, danh mục giá và thuốc sau, từ điển cuối) thay vì khôi phục theo thứ tự bảng
dữ liệu.

## 5. TrakCare/IRIS — nhân bản logic, nhật ký và tương thích phiên bản khi khôi phục

Tài liệu sẵn sàng cao của InterSystems IRIS (hạng A cho nền tảng) cho ba bài học [6]:

1. **Nhân bản logic giữa hai hệ lưu trữ độc lập** (mirroring) loại bỏ điểm lỗi đơn và không
   mang theo phần lớn hỏng hóc dữ liệu; nhưng ngay cả khi có nhân bản, tài liệu vẫn yêu cầu
   dự phòng đĩa, ghi nhật ký cơ sở dữ liệu và **quy trình sao lưu/khôi phục tốt** luôn là một
   phần của phương án.
2. **Quy trình khôi phục vận hành phải rõ ràng và chi tiết**, gồm nhật ký và sao lưu/khôi phục,
   là đặc điểm của các khách hàng vận hành tốt kể cả khi không có giải pháp sẵn sàng cao.
3. **Tương thích phiên bản khi khôi phục:** bản sao lưu chỉ khôi phục được trên phiên bản bằng
   hoặc mới hơn phiên bản đã tạo ra nó; khôi phục về phiên bản cũ hơn không được bảo đảm.

Bài học cho `web-base-web`: gói bản chụp phải ghi **phiên bản lược đồ cấu hình và phiên bản ứng
dụng** đã tạo gói; khôi phục gói của phiên bản mới hơn vào hệ thống cũ hơn phải bị chặn cứng
kèm thông báo tiếng Việt, và nhật ký thao tác (vòng 60) phải ghi mọi lần tạo, tải, xem trước và
khôi phục gói như một sự kiện kiểm toán hạng nhất.

## 6. NHS — chuẩn sao lưu, kiểm thử khôi phục và quy tắc 3-2-1

Chuẩn hạ tầng NHS về sao lưu và khả năng khôi phục (hạng A, cập nhật 18/6/2026) đặt yêu cầu ở
mức tổ chức, rất gần cách bệnh viện Việt Nam bị kiểm tra [7]:

1. Mọi hệ thống và tập dữ liệu lưu trữ tại chỗ phải có **chính sách sao lưu xác định**, được
   tham chiếu trong kế hoạch liên tục vận hành và phục hồi; lịch sao lưu tự động hóa khi có
   thể; bản sao lưu được bảo vệ chống xóa, hỏng và mã độc tống tiền (lưu trữ bất biến hoặc
   cách ly logic), mã hóa khi truyền và khi lưu.
2. **Sao lưu phải được kiểm thử khôi phục thường xuyên** và khôi phục được trong khung thời
   gian lâm sàng/vận hành chấp nhận được; RTO/RPO phải xác định cho hệ thống trọng yếu; kiểm
   thử khôi phục thực hiện ở môi trường phi sản xuất khi có thể, kết quả ghi lại phục vụ bảo
   đảm và kiểm toán; hỗ trợ cả khôi phục từng phần và toàn phần.

Chuẩn 7 về lập kế hoạch liên tục trong bộ công cụ bảo mật dữ liệu NHS (hạng A) bổ sung: kế
hoạch liên tục phải được **kiểm thử tối thiểu mỗi năm** kèm báo cáo lãnh đạo, và quy tắc
**3-2-1** (ba bản sao, hai loại phương tiện, một bản ngoài cơ sở) là khung tham chiếu cho bản
sao lưu [8]. Bài học cho `web-base-web`: màn hình bản chụp phải hiện trạng thái bảo đảm bằng
chữ và số — lần chụp cuối, lần diễn tập khôi phục cuối và kết quả, bản sao ngoài cơ sở có hay
không — để lãnh đạo nhìn một màn hình biết ngay mức sẵn sàng, không phải hỏi đội kỹ thuật.

## 7. Chuẩn kiểm soát quốc tế — NIST SP 800-53 họ CP

Họ kiểm soát lập kế hoạch dự phòng (CP) của NIST SP 800-53 Rev. 5 (hạng A về khung, qua tổng
hợp thứ cấp hạng B) là khung viện dẫn chuẩn cho chủ đề này [10]:

1. **CP-9 Sao lưu hệ thống:** sao lưu thông tin mức người dùng, mức hệ thống và tài liệu hệ
   thống theo tần suất tổ chức tự định nghĩa; bảo vệ tính bí mật, toàn vẹn và sẵn sàng của bản
   sao lưu. **CP-9(1)** kiểm thử bản sao lưu về độ tin cậy và toàn vẹn; **CP-9(2)** kiểm thử
   khôi phục bằng lấy mẫu; **CP-9(8)** bảo vệ bằng mã hóa.
2. **CP-6 Nơi lưu trữ thay thế:** nơi lưu bản sao lưu tách khỏi nơi chính, có kiểm soát tương
   đương; **CP-6(2)** gắn với RTO/RPO.
3. **CP-4 Kiểm thử kế hoạch dự phòng:** kiểm thử theo tần suất và loại kiểm thử tổ chức định
   nghĩa, xem xét kết quả và hành động khắc phục.
4. **CP-2 Kế hoạch dự phòng:** xác định chức năng trọng yếu, mục tiêu khôi phục, thứ tự ưu
   tiên khôi phục và vai trò chịu trách nhiệm; **CP-10** khôi phục hệ thống về trạng thái đã
   biết.

Bài học cho `web-base-web`: tần suất chụp, thời gian giữ, RPO/RTO và tần suất diễn tập là
**chính sách của bệnh viện ghi trong cấu hình**, hệ thống ép thực thi bằng lịch tự động, cảnh
báo quá hạn diễn tập và biên bản kết quả; không hard-code một con số cho mọi bệnh viện, nhưng
cũng không để chính sách chỉ nằm trên giấy.

## 8. Việt Nam — VNPT, Viettel, FPT và pháp lý hiện hành

1. **Định vị nhà cung cấp trong nước:** VNPT HIS nhấn mạnh tuân thủ Thông tư 54/2017/TT-BYT và
   kiến trúc linh hoạt thích ứng thay đổi chính sách [11]; FPT eHospital nhấn mạnh hệ sinh thái
   HIS/EMR tích hợp và chuẩn hóa danh mục kỹ thuật trên toàn hệ thống [12][13]. Nguồn công khai
   về Viettel HIS tìm được trong vòng này không mô tả cơ chế sao lưu/khôi phục cấu hình, nên
   không kết luận tính năng của Viettel từ nguồn đó. Phân tích kỹ thuật Việt Nam về sao lưu
   bệnh viện (hạng B/C) thống nhất ở các điểm: phân tầng dữ liệu theo mức trọng yếu, quy tắc
   3-2-1, mã hóa bản sao lưu, tự động hóa và giám sát, **kiểm tra khôi phục định kỳ vào môi
   trường thử**, thứ tự khôi phục lâm sàng trước hành chính [14][15]. Khoảng trống cạnh tranh:
   chưa nhà cung cấp trong nước nào công bố "gói bản chụp cấu hình có xem trước chênh lệch và
   diễn tập khôi phục" như tính năng quản trị bán được; đây là điểm OpenHIS có thể đi trước khi
   nghiệm thu an toàn thông tin.
2. **Thông tư 13/2025/TT-BYT** (hiệu lực 21/7/2025, thay Thông tư 46/2018/TT-BYT) yêu cầu hạ
   tầng công nghệ thông tin tối thiểu gồm giải pháp/thiết bị lưu trữ dữ liệu **bao gồm cả lưu
   trữ dự phòng**, thiết bị/giải pháp bảo mật, và **sẵn sàng phục hồi thông tin, dữ liệu** cùng
   khả năng truy xuất hồ sơ bệnh án điện tử khi cần cho điều trị, kiểm tra, thanh tra, nghiên
   cứu và quản lý y tế; cơ sở phải ban hành quy chế lập, cập nhật, quản lý, lưu trữ, sử dụng và
   an toàn thông tin hồ sơ bệnh án điện tử [16][17]. Bản chụp cấu hình và biên bản diễn tập là
   bằng chứng cụ thể cho yêu cầu "sẵn sàng phục hồi" ở lớp quản trị.
3. **Thông tư 54/2017/TT-BYT** ban hành bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám
   bệnh, chữa bệnh, trong đó nhóm tiêu chí hồ sơ bệnh án điện tử có tiêu chí **sao lưu dự phòng
   và phục hồi cơ sở dữ liệu**; phần mềm HIS phải chuẩn hóa danh mục dùng chung theo danh mục
   do Bộ Y tế và cơ quan có thẩm quyền ban hành [18][19]. Khôi phục cấu hình phải giữ nguyên
   ánh xạ danh mục dùng chung, không khôi phục về trạng thái lệch chuẩn giám định bảo hiểm y tế.
4. **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân: tình trạng sức khỏe trong hồ sơ bệnh
   án là dữ liệu cá nhân nhạy cảm; dữ liệu cá nhân phải được bảo vệ, bảo mật trong quá trình
   xử lý, chỉ lưu trữ trong thời gian phù hợp với mục đích, và quá trình xử lý phải ghi nhật ký
   [20]. Hệ quả trực tiếp: gói bản chụp cấu hình **không chứa dữ liệu bệnh nhân, không chứa mật
   khẩu hay mã băm mật khẩu, không chứa khóa bí mật**; nếu chứa thông tin tài khoản thì chỉ ở
   mức định danh và mẫu vai trò, mã hóa khi lưu và khi truyền, tải xuống là quyền riêng có nhật
   ký.
5. **Hệ quả thiết kế:** quy chế an toàn thông tin của bệnh viện (theo Thông tư 13/2025/TT-BYT)
   sẽ ghi tần suất sao lưu, nơi lưu dự phòng và chu kỳ diễn tập; hệ thống phải cấu hình được
   các tham số đó và xuất biên bản diễn tập để đính kèm hồ sơ quy chế, thay vì bắt bệnh viện
   ghi chép rời.

## 9. Thiết kế chuẩn cho sao lưu/khôi phục cấu hình trên mẫu 3

### 9.1. Phạm vi gói bản chụp — chứa gì, không chứa gì

Một gói bản chụp cấu hình gồm các nhóm, chọn được từng nhóm khi chụp và khi khôi phục:

| Nhóm | Nội dung | Ghi chú |
| --- | --- | --- |
| CFG-01 | Cấu hình toàn cục | Khôi phục đầu tiên theo thứ tự ưu tiên |
| CFG-02 | Cơ sở, khoa/phòng nền | Giữ nguyên mã, không đổi định danh |
| CFG-03 | Ứng dụng, menu, mẫu vai trò và gán quyền mẫu | Không chứa mật khẩu, không chứa phiên đăng nhập |
| CFG-04 | Từ điển và danh mục dùng chung | Kèm ánh xạ mã bảo hiểm y tế tại thời điểm chụp |
| CFG-05 | Danh mục thuốc | Kèm giá và trạng thái hiệu lực tại thời điểm chụp |
| CFG-06 | Danh mục thu phí, nhóm thu phí, tỉ lệ thanh toán | Nhóm nhạy cảm nhất về tiền, khôi phục cần phê duyệt riêng |

Không bao giờ đưa vào gói: dữ liệu bệnh nhân, hồ sơ bệnh án, giao dịch thu phí đã phát sinh,
mật khẩu/mã băm mật khẩu, khóa bí mật, chuỗi kết nối cơ sở dữ liệu, nhật ký kiểm toán (nhật ký
là bằng chứng, không khôi phục ngược). Gói gồm **tệp danh mục (manifest)** ghi: mã gói, thời
điểm chụp theo giờ Việt Nam, người/tác nhân tạo, lý do, phạm vi nhóm, số dòng từng nhóm, phiên
bản lược đồ, phiên bản ứng dụng, **mã băm SHA-256 từng nhóm và toàn gói**, trạng thái mã hóa.
Thiếu manifest hoặc mã băm không khớp thì gói bị coi là không tin cậy và không khôi phục được.

### 9.2. Ba nhịp chụp và chính sách giữ bản chụp

1. **Theo lịch:** chụp tự động hằng ngày ngoài giờ cao điểm (mặc định 01:00 giờ Việt Nam, cấu
   hình được); giữ 30 bản hằng ngày gần nhất.
2. **Theo sự kiện:** chụp tự động **trước** mỗi thay đổi lớn — nhập Excel hàng loạt (vòng 61),
   đổi trạng thái hàng loạt, sửa cấu hình toàn cục, nâng cấp phiên bản, khôi phục một gói khác
   (bản chụp "trước khôi phục" để quay lui). Đây là nhịp quyết định RPO thực tế của cấu hình:
   mất mát tối đa bằng một đợt thay đổi, không phải một ngày.
3. **Thủ công theo yêu cầu:** quản trị viên chụp trước đợt bảo trì hoặc trước khi bàn giao ca
   trực quản trị, bắt buộc ghi lý do.
4. **Giữ dài hạn:** bản chụp cuối tháng giữ 12 tháng; bản chụp gắn với sự cố hoặc thanh tra
   được ghim giữ, không tự xóa. Xóa bản chụp hết hạn là tác vụ tự động có nhật ký; xóa thủ
   công bản chụp chưa hết hạn cần quyền riêng và lý do.
5. **Nơi lưu theo 3-2-1:** bản chính trên máy chủ ứng dụng, một bản trên lưu trữ tách biệt
   trong bệnh viện, một bản ngoài cơ sở hoặc đám mây trong nước; bản ngoài cơ sở mã hóa và
   dùng thông tin xác thực tách khỏi tài khoản quản trị hằng ngày, để người chiếm được tài
   khoản quản trị không xóa được mọi bản chụp. Ít nhất một bản ở trạng thái không sửa/xóa được
   trong thời gian giữ (bất biến).

### 9.3. Khôi phục an toàn — xem trước, phê duyệt, quay lui

Khôi phục là thao tác nguy hiểm ngang cấp quyền, quy trình bắt buộc bốn bước, không có đường tắt:

1. **Kiểm chứng gói:** hệ thống kiểm tra manifest, mã băm, phiên bản lược đồ tương thích
   (chặn khôi phục gói phiên bản mới hơn vào hệ thống cũ hơn), chữ ký/mã hóa và phạm vi nhóm.
2. **Xem trước chênh lệch (dry-run):** hệ thống tính và hiện bảng chênh lệch giữa trạng thái
   hiện tại và gói sẽ khôi phục theo từng nhóm: số dòng thêm, sửa, ngừng hiệu lực, và các dòng
   xung đột (ví dụ mã đã phát sinh giao dịch sau thời điểm chụp thì không xóa cứng, chỉ ngừng
   hiệu lực kèm cảnh báo). Chưa xem trước thì nút khôi phục bị khóa ở máy chủ, không chỉ ẩn ở
   giao diện.
3. **Phê duyệt hai người cho nhóm nhạy cảm:** khôi phục CFG-01, CFG-03 hoặc CFG-06 cần người
   thứ hai phê duyệt khác người yêu cầu, nối với tách nhiệm vụ vòng 62; khôi phục nhóm thường
   cần xác nhận gõ lại mã gói và lý do bắt buộc.
4. **Chụp trước khôi phục và quay lui:** ngay trước khi áp dụng, hệ thống tự chụp trạng thái
   hiện tại; khôi phục lỗi giữa chừng thì tự quay về bản chụp đó và ghi biên bản lỗi. Sau khôi
   phục, hệ thống chạy kiểm tra hậu khôi phục: đếm dòng từng nhóm khớp manifest, kiểm tra toàn
   vẹn tham chiếu (menu trỏ ứng dụng còn tồn tại, danh mục trỏ nhóm còn tồn tại), đăng nhập thử
   bằng tài khoản kiểm tra và mở thử các trang danh mục trọng yếu; kết quả hiện bằng chữ
   Đạt/Không đạt từng mục.

Khôi phục **từng phần theo nhóm** là mặc định khuyến nghị; khôi phục toàn phần chỉ dùng khi sự
cố lan rộng và phải hiện cảnh báo phạm vi toàn cổng. Không khôi phục đè âm thầm: mọi dòng bị
thay đổi đều nằm trong bảng chênh lệch đã xem trước, và nhật ký kiểm toán ghi mã gói, người yêu
cầu, người phê duyệt, số dòng thay đổi từng nhóm.

### 9.4. Diễn tập khôi phục và chỉ số bảo đảm

1. **Diễn tập hàng tháng** khôi phục bản chụp mới nhất vào môi trường thử tách biệt, đo thời
   gian thực tế so với RTO cấu hình (mặc định mục tiêu 60 phút cho toàn phần, 15 phút cho một
   nhóm); **diễn tập hàng quý** gồm cả bản sao ngoài cơ sở và kịch bản mất máy chủ chính.
   Tần suất là chính sách cấu hình, quá hạn diễn tập thì cảnh báo leo thang như quá hạn chứng
   nhận quyền vòng 62.
2. **Biên bản diễn tập** ghi: mã gói, môi trường đích, người thực hiện, thời gian bắt đầu/kết
   thúc, kết quả kiểm tra hậu khôi phục từng mục, sự cố phát hiện và hành động khắc phục — đúng
   yêu cầu ghi kết quả kiểm thử của NHS và CP-4 [7][10].
3. **Bảng chỉ số bảo đảm** trên màn hình chính của mục Sao lưu: lần chụp thành công cuối, tuổi
   bản chụp mới nhất, số bản chụp theo nơi lưu, lần diễn tập cuối và kết quả, RPO/RTO cấu hình
   so với thực đo gần nhất. Mọi chỉ số hiện bằng số và chữ, không chỉ màu.

### 9.5. Trình bày trên mẫu 3

1. Mục "Sao lưu cấu hình" nằm trong nhóm Quản trị của menu ngang; không thanh bên, nội dung
   toàn màn hình, nền trắng, một xanh `#003087` cho thanh trên, tiêu đề và nút chính; đỏ chỉ
   cho bản chụp hỏng mã băm, quá hạn diễn tập và khôi phục thất bại, luôn kèm chữ trạng thái,
   **không dựa riêng vào màu**.
2. Màn hình danh sách bản chụp: bảng dày toàn màn hình gồm mã gói, thời điểm, tác nhân, lý do,
   phạm vi nhóm, số dòng, dung lượng, nơi lưu, trạng thái mã băm, trạng thái diễn tập; lọc theo
   khoảng thời gian, nhóm, tác nhân, trạng thái; mỗi điều kiện lọc hiện thành nhãn gỡ được như
   chuẩn tìm kiếm vòng 60.
3. Chi tiết gói mở lớp phủ toàn màn hình: manifest, mã băm từng nhóm, bảng chênh lệch xem
   trước, lịch sử tải/khôi phục của gói; thao tác Tải gói, Xem trước chênh lệch, Khôi phục từng
   nhóm đặt rõ ràng, nút khôi phục chỉ mở sau khi xem trước và đủ phê duyệt.
4. Điện thoại: bảng chuyển thành danh sách thẻ một cột, nút thao tác tối thiểu 44px, trạng thái
   đọc bằng chữ; khôi phục nhóm nhạy cảm trên điện thoại vẫn bắt buộc phê duyệt hai người,
   không hạ chuẩn theo thiết bị.
5. Biên bản diễn tập và báo cáo trạng thái sao lưu xuất được theo chuẩn xuất vòng 61 (quyền
   xuất riêng, nhật ký xuất) để đính kèm quy chế an toàn thông tin và hồ sơ thanh tra.

## 10. Quyết định áp dụng và không áp dụng cho mẫu 3

### 10.1. Áp dụng

1. Gói bản chụp cấu hình theo sáu nhóm CFG-01 đến CFG-06, có manifest, mã băm SHA-256, phiên
   bản lược đồ và phiên bản ứng dụng; không chứa dữ liệu bệnh nhân, mật khẩu hay khóa bí mật
   (Oracle bảo vệ cả tệp cấu hình [1], Nghị định 13/2023/NĐ-CP [20]).
2. Ba nhịp chụp: lịch hằng ngày, theo sự kiện trước thay đổi lớn, thủ công có lý do; giữ 30 bản
   hằng ngày và 12 bản cuối tháng, ghim giữ bản gắn sự cố/thanh tra (NIST CP-9 [10]).
3. Lưu trữ 3-2-1, mã hóa, ít nhất một bản bất biến, thông tin xác thực nơi lưu tách khỏi tài
   khoản quản trị hằng ngày (NHS [7][8], NIST CP-6 [10]).
4. Khôi phục bốn bước: kiểm chứng gói, xem trước chênh lệch, phê duyệt hai người cho nhóm nhạy
   cảm, chụp trước khôi phục để quay lui, kèm kiểm tra hậu khôi phục (tách nhiệm vụ vòng 62,
   tương thích phiên bản kiểu InterSystems [6]).
5. Diễn tập khôi phục hàng tháng/hàng quý vào môi trường thử, biên bản diễn tập, bảng chỉ số
   bảo đảm RPO/RTO thực đo (NHS [7][8], NIST CP-4/CP-9(1) [10]).
6. Khôi phục từng phần theo nhóm là mặc định; dòng đã phát sinh giao dịch chỉ ngừng hiệu lực,
   không xóa cứng, giữ lịch sử phục vụ giám định bảo hiểm y tế và thanh tra.

### 10.2. Không áp dụng

1. Không khôi phục đè trực tiếp khi chưa xem trước chênh lệch; không có nút "khôi phục ngay"
   bỏ qua kiểm chứng mã băm và phiên bản.
2. Không lưu mọi bản chụp trên cùng máy chủ, cùng ổ đĩa hoặc cùng thông tin xác thực với hệ
   thống chính; không coi thư mục sao lưu trên máy chủ vận hành là lưu trữ dự phòng.
3. Không đưa dữ liệu bệnh nhân, mật khẩu, mã băm mật khẩu, khóa bí mật hay chuỗi kết nối vào
   gói; không xuất gói dạng bảng tính rời không mã hóa để gửi qua thư điện tử hay thiết bị nhớ
   cá nhân.
4. Không tự động khôi phục lên môi trường vận hành theo lịch hay theo cảnh báo; khôi phục luôn
   do người có tên yêu cầu, người thứ hai phê duyệt với nhóm nhạy cảm.
5. Không xóa cứng bản chụp chưa hết hạn giữ, không sửa nội dung gói đã chụp; gói sai được đánh
   dấu không tin cậy và chụp gói mới.
6. Không sao chép giao diện hay thuật ngữ riêng của hãng nào; chỉ áp mẫu quản trị phổ quát vào
   mẫu 3 trắng nghiêm túc, một xanh `#003087`, menu ngang, không thanh bên, toàn màn hình.

## 11. Đề xuất ưu tiên P0–P2 đo được

### P0 — làm trước, chặn mất cấu hình và khôi phục mù

1. Tạo gói bản chụp sáu nhóm CFG-01 đến CFG-06 kèm manifest và mã băm: chụp trên dữ liệu mẫu,
   số dòng từng nhóm trong manifest khớp truy vấn trực tiếp 100%; sửa một ký tự trong gói thì
   kiểm chứng phải báo hỏng mã băm và chặn khôi phục 100% trường hợp thử.
2. Chụp tự động trước thay đổi lớn: nhập Excel mẫu và sửa cấu hình toàn cục mẫu phải sinh bản
   chụp sự kiện trước khi áp dụng; kiểm chứng bằng nhật ký thứ tự thời gian, 0 lần thay đổi
   lớn không có bản chụp trước.
3. Xem trước chênh lệch và chặn khôi phục chưa xem trước ở máy chủ: gọi trực tiếp hành động
   khôi phục ngoài giao diện khi chưa xem trước, hoặc khôi phục nhóm nhạy cảm thiếu phê duyệt
   người thứ hai, phải bị từ chối 100% trường hợp thử.
4. Gói không chứa dữ liệu cấm: quét gói mẫu không xuất hiện dữ liệu bệnh nhân, mật khẩu, mã băm
   mật khẩu, khóa bí mật; tải gói cần quyền riêng và mọi lần tải có nhật ký người tải, thời
   điểm, mã gói.

### P1 — nâng chất lượng vận hành hằng ngày

1. Khôi phục từng nhóm có quay lui: gieo sai lệch mẫu ở danh mục thu phí, khôi phục riêng
   CFG-06 về bản chụp trước, đối chiếu số dòng và giá khớp manifest 100%, các nhóm khác không
   đổi; mô phỏng lỗi giữa chừng thì hệ thống quay về bản chụp trước khôi phục và ghi biên bản.
2. Lưu trữ 3-2-1 và bản bất biến: tắt máy chủ chính trong môi trường thử, vẫn tải và kiểm
   chứng được bản sao ngoài cơ sở; thử xóa bản bất biến bằng tài khoản quản trị hằng ngày phải
   bị từ chối.
3. Diễn tập hàng tháng tự nhắc và ghi biên bản: diễn tập mẫu đo thời gian khôi phục toàn phần
   so với RTO mục tiêu 60 phút và một nhóm so với 15 phút; quá hạn diễn tập sinh cảnh báo đúng
   thang leo thang đã cấu hình.
4. Tương thích phiên bản: gói tạo bởi phiên bản lược đồ mới hơn bị chặn khôi phục vào hệ thống
   cũ hơn kèm thông báo tiếng Việt rõ nguyên nhân; gói cùng phiên bản và phiên bản cũ hơn khôi
   phục được trong môi trường thử.

### P2 — hoàn thiện để cạnh tranh dài hạn

1. Bảng chỉ số bảo đảm và báo cáo trạng thái sao lưu xuất theo chuẩn vòng 61: báo cáo một kỳ
   mẫu đối chiếu khớp 100% số bản chụp, lần diễn tập và kết quả trong sổ biên bản.
2. So sánh hai bản chụp bất kỳ theo nhóm và từng dòng, phục vụ truy vết "ai đổi giá này giữa
   hai thời điểm"; kiểm chứng bằng cặp bản chụp mẫu có đúng số dòng chênh lệch biết trước.
3. Đồng bộ bản chụp giữa các cơ sở trong chuỗi bệnh viện: cơ sở nhận gói chuẩn từ trụ sở, xem
   trước chênh lệch và phê duyệt trước khi áp dụng, không tự động đè cấu hình địa phương.
4. Đo tác vụ thật trước/sau: một quản trị viên khôi phục trạng thái giá trước đợt nhập sai bằng
   cách cũ (sửa tay từng dòng) và bằng gói bản chụp, đếm thời gian và số dòng còn sai; mục tiêu
   giảm ít nhất một nửa thời gian và 0 dòng sai còn lại sau kiểm tra hậu khôi phục.

## 12. Phê duyệt cấu trúc của senior và quy trình vòng 63

**Senior tự duyệt cấu trúc:** chủ đề vòng 63 là sao lưu và khôi phục cấu hình quản trị theo gói
bản chụp có kiểm chứng — không lặp mô hình vai trò/hiệu lực (vòng 58), bố cục/mật độ/tìm
kiếm/nhật ký kiểm toán (vòng 60), nhập/xuất Excel (vòng 61), rà soát và chứng nhận quyền
(vòng 62) hay sáu chủ đề vòng 54, và đã chứng minh bằng đếm lần nhắc bằng 0 của "khôi phục cấu
hình", "bản chụp cấu hình" và "snapshot" trên cả năm tài liệu tiền nhiệm. Cấu trúc tài liệu
được phê duyệt theo thứ tự: phương pháp và phân hạng nguồn → lý do nghiệp vụ → bằng chứng từng
hệ thống thật (Oracle Health, Epic và MEDITECH qua đối tác, TrakCare/IRIS, NHS, NIST,
VNPT/Viettel/FPT) → pháp lý Việt Nam → thiết kế chuẩn gói bản chụp và khôi phục bốn bước trên
mẫu 3 → quyết định áp dụng/không áp dụng → đề xuất P0–P2 đo được. Mọi đề xuất đều có cách đo
bằng số (tỉ lệ khớp manifest, tỉ lệ từ chối ở máy chủ, RTO mục tiêu theo phút, số bản giữ),
không đề xuất cảm tính. Hướng thị giác giữ nguyên mẫu 3: thanh trên `#003087`, menu ngang,
không thanh bên, toàn màn hình, trắng nghiêm túc, không dựa riêng vào màu.

Quy trình sáu bước của vòng 63:

1. **Planning:** chọn chủ đề chưa lặp bằng đếm lần nhắc trên vòng 54/58/60/61/62; xác định hiện
   trạng cổng (đã có danh mục và cấu hình đọc/ghi thật, chưa có bản chụp hay khôi phục cấu
   hình trong `src/app`).
2. **Review:** đối chiếu phạm vi với vòng 54/58/60/61/62 để không lặp; phân hạng nguồn trước
   khi viết; tách rõ sao lưu cấu hình khỏi sao lưu cơ sở dữ liệu toàn viện.
3. **Development:** tra cứu internet thật về Oracle Health, Epic, MEDITECH, TrakCare, NHS, NIST,
   VNPT/Viettel/FPT và pháp lý Việt Nam; viết tài liệu này và bài kiểm tra bảo vệ (guard).
4. **Testing:** chạy guard `tests/unit/round63-research.test.ts`, kiểm tra tiếng Việt đủ dấu,
   không ký tự CJK, đủ nguồn và quyết định.
5. **Review:** tự rà soát tính trung thực của nguồn (ghi rõ giới hạn bằng chứng Epic/MEDITECH
   qua đối tác, tài liệu nền tảng InterSystems, không suy diễn tính năng Viettel), tính đo
   được của P0–P2.
6. **Publishing:** commit trên nhánh `dot-r63-baseweb-research`, không merge, không push, chờ
   cấp trên kiểm chứng và hợp nhất.

## 13. Nguồn tham khảo

1. Hạng A — Oracle Health, bảo mật và phục hồi thảm họa: sao chép dữ liệu, mã chương trình và
   tệp cấu hình sang trung tâm dữ liệu thứ hai, xem chỉ đọc khi mất mạng:
   https://www.oracle.com/health/security/
2. Hạng A — Oracle, định nghĩa RTO và RPO trong phục hồi thảm họa:
   https://www.oracle.com/middleeast/cloud/full-stack-disaster-recovery/faq/
3. Hạng B/C — Cohesity và HPE, mô hình bệnh viện tối thiểu khả thi: khôi phục dịch vụ lâm sàng
   trọng yếu về trạng thái đáng tin, gồm danh tính, Epic, Oracle Health, MEDITECH:
   https://www.cohesity.com/resources/solution-brief/cohesity-and-hpe-minimum-viable-hospital/
4. Hạng B — BridgeHead, quản lý và bảo vệ dữ liệu MEDITECH: bản sao tại một thời điểm nhất
   quán, tiện ích khôi phục theo điểm khôi phục, đo bằng RPO/RTO:
   https://storage.pardot.com/60892/1631197102o2TgYzEu/_Whitepaper__Healthcare_Data_Management_for_MEDITECH_EHR.pdf
5. Hạng C — Giải pháp sao lưu và phục hồi thảm họa cho Epic, MEDITECH, Oracle Health: mã hóa,
   tập dữ liệu bất biến, kiểm thử định kỳ:
   https://aws.amazon.com/marketplace/pp/prodview-lw6fyzb7u3vfe
6. Hạng A — InterSystems IRIS, giải pháp sẵn sàng cao: nhân bản logic, nhật ký, quy trình sao
   lưu/khôi phục, tương thích phiên bản khi khôi phục (tài liệu nền tảng, không phải tài liệu
   riêng TrakCare): https://docs.intersystems.com/iris20252/csp/docbook/pdfs/pdfs/ADCHA.pdf
7. Hạng A — NHS, chuẩn sao lưu, bảo vệ dữ liệu và khả năng khôi phục: chính sách sao lưu, lưu
   trữ bất biến, mã hóa, kiểm thử khôi phục thường xuyên, RTO/RPO, khôi phục từng phần và toàn
   phần: https://digital.nhs.uk/services/cloud-centre-of-excellence/infrastructure-centre-of-excellence/standards-policy-and-architecture/infrastructure-hosting-standards-for-the-nhs/backup-and-data-protection-and-recoverability
8. Hạng A — NHS, chuẩn 7 lập kế hoạch liên tục: kiểm thử kế hoạch tối thiểu mỗi năm, quy tắc
   3-2-1: https://www.dsptoolkit.nhs.uk/News/Attachment/764
9. Hạng B — Tổng hợp tần suất kiểm thử phục hồi thảm họa theo NHS và khung liên quan:
   https://futuretechnologyhq.com/article/how-often-test-disaster-recovery-plan/
10. Hạng B — Tổng hợp họ kiểm soát CP của NIST SP 800-53 Rev. 5: CP-2, CP-4, CP-6, CP-9,
    CP-9(1), CP-9(2), CP-9(8), CP-10:
    https://nhimg.org/nist-sp-800-53-cp-contingency-planning-family-guide
11. Hạng C — VNPT, y tế số và VNPT HIS tuân thủ Thông tư 54, kiến trúc linh hoạt theo chính
    sách: https://vnptit.vn/en/products/health
12. Hạng C — FPT eHospital tại Bệnh viện Quân y 105: hệ sinh thái HIS và hồ sơ bệnh án điện tử:
    https://fpt.com/vi/tin-tuc/fpt-dong-hanh-benh-vien-quan-y-105-day-manh-chuyen-doi-so-voi-he-sinh-thai-fpt-ehospital
13. Hạng C — FPT IS, y tế số: HIS, LIS, RIS-PACS, hồ sơ bệnh án điện tử, chuẩn hóa danh mục kỹ
    thuật toàn hệ thống: https://fpt-is.com/en/medical-healthcare/
14. Hạng B/C — Phân tích kỹ thuật Việt Nam về sao lưu hồ sơ bệnh án điện tử: quy tắc 3-2-1,
    phân tầng dữ liệu, kiểm thử khôi phục, Thông tư 13/2025/TT-BYT:
    https://myhospital.vn/tin-tuc/sao-luu-du-lieu-benh-an-dien-tu/
15. Hạng C — Quy trình sao lưu và khôi phục dữ liệu bệnh viện tư nhân tại Việt Nam: RPO/RTO,
    3-2-1, mã hóa, kiểm tra khôi phục hàng tháng:
    https://nextx.vn/sao-luu-khoi-phuc-du-lieu-benh-vien-quy-trinh
16. Hạng A/B — Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử: lưu trữ dự
    phòng, bảo mật, sẵn sàng phục hồi và truy xuất dữ liệu:
    https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf
17. Hạng B/C — VNPT, lộ trình triển khai hồ sơ bệnh án điện tử theo Thông tư 13/2025/TT-BYT:
    https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
18. Hạng A/B — Thông tư 54/2017/TT-BYT, bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám
    bệnh, chữa bệnh, gồm tiêu chí sao lưu dự phòng và phục hồi cơ sở dữ liệu:
    https://soyte.hungyen.gov.vn/portal/VanBan/2018-08/a8e8bd6751f2b6fd_FilesUpload_Thong%20tu%2054%20-%20UDCNTT.pdf
19. Hạng A/B — Bảo hiểm xã hội Việt Nam: HIS phải chuẩn hóa danh mục dùng chung theo danh mục
    của Bộ Y tế và cơ quan có thẩm quyền:
    https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=10177
20. Hạng A/B — Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân: dữ liệu sức khỏe là dữ liệu
    nhạy cảm, bảo vệ trong quá trình xử lý, lưu trữ phù hợp mục đích, ghi nhật ký:
    https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Nghi-dinh-13-2023-ND-CP-bao-ve-du-lieu-ca-nhan-465185.aspx
