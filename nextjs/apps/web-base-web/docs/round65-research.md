# Nghiên cứu vòng 65 — web-base-web: phê duyệt hai người và thông báo thay đổi quản trị nhạy cảm

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 65 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa dữ liệu danh mục thật, không tự ý bật cơ chế phê duyệt nào trên hệ thống đang chạy.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: người dùng, cơ sở, ứng dụng, từ điển, cấu hình toàn cục, danh mục thuốc, danh mục thu phí, chẩn đoán |
| Nền mã nguồn | `284ec8c28` |
| Nhánh nghiên cứu | `dot-r65-baseweb-research` (worktree `~/workspace/wt-r65-research`) |
| Ngày lập | 31/12/2026 |
| Chủ đề đào sâu | **Yêu cầu thay đổi quản trị nhạy cảm theo nguyên tắc bốn mắt (phê duyệt hai người, maker-checker) kèm thông báo thay đổi** — thay đổi nhạy cảm không áp dụng ngay khi người đề xuất bấm lưu, mà thành một yêu cầu có bản so sánh trước–sau, lý do, căn cứ, người duyệt độc lập, thời hạn, trạng thái và thông báo tới đúng nhóm bị ảnh hưởng trước và sau khi áp dụng. Đếm trực tiếp cụm "phê duyệt hai người / duyệt hai người / bốn mắt / maker / thông báo thay đổi / yêu cầu thay đổi" trên bảy tài liệu nghiên cứu tiền nhiệm cho kết quả: vòng 54 = 0, vòng 58 = 0, vòng 60 = 0, vòng 61 = 1, vòng 62 = 1, vòng 63 = 3, vòng 64 = 2 lần nhắc lẻ tẻ ở mức một câu, chưa thành thiết kế vòng đời yêu cầu thay đổi. Chủ đề này không trùng các chủ đề đã làm: tìm kiếm nhanh Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục, nhập và xuất Excel, chứng nhận quyền và xung đột tách nhiệm vụ, sao lưu cấu hình, bảng ánh xạ mã chuẩn |
| Hướng thị giác | Mẫu 3 người dùng đã chọn: thanh trên xanh biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, trắng trong và nghiêm túc, một màu xanh duy nhất |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

1. **Chỉ dùng nguồn công khai, tra cứu trực tiếp trong vòng này** bằng tìm kiếm trên internet.
   Không đăng nhập được vào hệ thống thương mại của hãng nào, nên không mô tả màn hình nội bộ
   của Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel hay FPT như thể đã nhìn thấy
   trực tiếp; chỉ rút mẫu quản trị phổ quát rồi áp vào mẫu 3.
2. **Phân hạng nguồn.** Hạng A: tài liệu chính thức của cơ quan nhà nước, dịch vụ y tế quốc gia
   và chuẩn công khai (NHS England, NIST, văn bản Bộ Y tế và Chính phủ). Hạng B: tài liệu hãng
   công bố công khai và phân tích kỹ thuật thứ cấp mô tả thực hành thật. Hạng C: trang giới
   thiệu thương mại và bài tổng hợp thị trường — chỉ dùng để biết định vị, không kết luận tính
   năng chi tiết của từng hãng.
3. **Nói rõ giới hạn của từng nguồn.** Epic, MEDITECH và TrakCare không công bố chi tiết màn
   hình phê duyệt thay đổi quản trị; bằng chứng về các hãng này đến từ phân tích thứ cấp về
   quản trị truy cập và kiểm toán (hạng B/C). Nguồn Viettel công khai tìm được trong vòng này
   chỉ là bài tổng hợp thứ cấp về Viettel Digital Hospital, không mô tả cơ chế phê duyệt của
   Viettel HIS, nên vòng này không suy diễn tính năng đó. Nguồn VNPT và FPT là trang sản phẩm
   chính thức (hạng B cho định vị, hạng C cho tính năng chi tiết), cũng không mô tả quy trình
   duyệt hai người. Kết luận thiết kế vì vậy dựa chủ yếu vào chuẩn kiểm soát công khai (NIST),
   khung quản trị của NHS England và thực hành quản trị truy cập của Oracle Health, không dựa
   vào khẳng định tính năng của từng hãng Việt Nam.
4. **Phân biệt ba khái niệm, không trộn lẫn.** **Tách nhiệm vụ** (vòng 62 đã làm) là chia chức
   năng xung đột cho các vai trò khác nhau theo thời gian. **Phê duyệt hai người** của vòng này
   là hai con người độc lập cùng quyết định trên **một** thay đổi cụ thể trước khi nó có hiệu
   lực: người đề xuất không tự duyệt được yêu cầu của chính mình. **Thông báo thay đổi** là
   việc báo cho nhóm bị ảnh hưởng biết điều gì sắp đổi và điều gì đã đổi, kèm đường dẫn tới yêu
   cầu; thông báo không thay thế phê duyệt, và phê duyệt không thay thế thông báo.
5. **Hiện trạng cổng đọc từ mã nguồn tại nền `284ec8c28`:** cổng đã có quản trị người dùng, cơ
   sở, ứng dụng, từ điển, cấu hình toàn cục, danh mục thuốc và danh mục thu phí ghi thật qua
   API gốc; tìm trong `src/app` không thấy hàng đợi yêu cầu thay đổi, màn hình phê duyệt hay
   hộp thư thông báo thay đổi quản trị. Vì vậy vòng 65 thiết kế lớp còn thiếu, không giả định
   đã có, và không khẳng định thay đổi hiện tại là đúng hay sai.
6. **Không sao chép giao diện hay thuật ngữ riêng của hãng nào.** Tên gọi trong tài liệu này là
   tiếng Việt nghiệp vụ: yêu cầu thay đổi, người đề xuất, người duyệt, thay đổi nhạy cảm, bản
   so sánh trước–sau, thông báo thay đổi, duyệt khẩn cấp hậu kiểm.

## 2. Vì sao phê duyệt hai người là nghiệp vụ lõi còn thiếu của cổng này

Cổng `web-base-web` là nơi một thao tác lưu duy nhất có thể đổi hành vi của mọi cổng còn lại:
cấp quyền quản trị cho một tài khoản, tắt một dịch vụ thu phí đang dùng, đổi cấu hình toàn cục,
khóa người dùng, sửa danh mục thuốc. Nhật ký kiểm toán (vòng trước) trả lời "ai đã làm gì" sau
khi việc đã xảy ra; chứng nhận quyền (vòng 62) rà soát định kỳ sau khi quyền đã cấp. Cả hai đều
là kiểm soát **phát hiện sau**. Lớp còn thiếu là kiểm soát **ngăn trước** cho số ít thay đổi có
bán kính ảnh hưởng lớn:

- **Một tài khoản quản trị bị chiếm hoặc dùng chung** có thể tự cấp thêm quyền, tự mở khóa, tự
  đổi cấu hình rồi xóa dấu vết trong phạm vi quyền của mình; không có con người thứ hai nào
  nhìn thấy thay đổi trước khi nó có hiệu lực.
- **Lỗi thao tác hợp lệ nhưng sai ngữ cảnh:** tắt nhầm dòng danh mục đang có hồ sơ dở dang, sửa
  giá thu phí áp dụng ngay giữa ca trực, đổi cấu hình toàn cục mà các khoa chưa biết. Người
  duyệt thứ hai nhìn bản so sánh trước–sau và phạm vi ảnh hưởng là điểm dừng rẻ nhất.
- **Thay đổi đúng nhưng không ai được báo:** khoa phòng phát hiện dịch vụ biến mất, thu ngân
  phát hiện giá đổi, bộ phận bảo hiểm y tế phát hiện mã danh mục ngừng hiệu lực — tất cả qua
  sự cố vận hành thay vì thông báo có chủ đích. Thông báo thay đổi biến thay đổi quản trị thành
  sự kiện vận hành có lịch, có người chịu trách nhiệm.
- **Áp lực phê duyệt mọi thứ cũng là rủi ro:** nếu mọi sửa chữa nhỏ đều chờ duyệt, người duyệt
  sẽ bấm duyệt hàng loạt không đọc, và cơ chế bốn mắt thành hình thức. Vì vậy thiết kế phải
  phân tầng theo mức nhạy cảm, chỉ giữ hai người cho thay đổi thật sự nhạy cảm.

## 3. Đối chiếu sản phẩm thật tương tự

| Hệ thống / khung | Bằng chứng công khai trong vòng này | Mẫu rút ra cho web-base-web |
| --- | --- | --- |
| Epic | Phân tích thứ cấp (hạng B) mô tả quyền truy cập xây từ mẫu bảo mật và mẫu con, tổ chức y tế tự quyết định ứng dụng và tài khoản nào được kết nối; sự kiện thay đổi quản trị cần đưa vào giám sát riêng tư và hệ thống cảnh báo an ninh, đo độ phủ rà soát | Quyền là đối tượng cấu hình có chủ sở hữu phía bệnh viện; thay đổi quản trị là sự kiện phải được người thứ hai nhìn thấy, không chỉ ghi nhật ký |
| Oracle Health | Oracle công bố tích hợp quản trị truy cập cho hồ sơ bệnh án điện tử: yêu cầu cấp quyền tự phục vụ với quy trình phê duyệt tự động theo chính sách, nhìn thấy ai có quyền gì, thu hồi tự động khi nhu cầu kết thúc; trang bảo mật của hãng nêu cảnh báo và thông báo theo ngưỡng tự đặt cho truy cập dữ liệu người bệnh | Yêu cầu → phê duyệt theo chính sách là luồng chuẩn của quản trị truy cập hiện đại; thông báo theo ngưỡng và thu hồi tự động đi cùng phê duyệt, không tách rời |
| MEDITECH | Tổng hợp thứ cấp (hạng C) ghi nhận quản trị theo vai trò và nhật ký kiểm toán cho thay đổi vận hành trong MEDITECH Expanse; không có tài liệu công khai về màn hình duyệt hai người | Chỉ rút nguyên tắc: thay đổi quản trị phải truy vết được tới người thực hiện; không suy diễn tính năng duyệt của hãng |
| TrakCare (InterSystems) | Tổng hợp thứ cấp (hạng C) ghi nhận động cơ luồng công việc theo quy tắc, quản trị đa cơ sở và khả năng kiểm toán; triển khai đa cơ sở đòi hỏi kiểm soát thay đổi chặt | Thay đổi cấu hình dùng chung nhiều cơ sở cần một điểm kiểm soát thay đổi duy nhất, có trạng thái và người chịu trách nhiệm |
| NHS England | Khung DSPT và nguyên tắc B2 về danh tính, kiểm soát truy cập: quản lý chặt người dùng đặc quyền, ngoại lệ phải được đánh giá rủi ro, phê duyệt nội bộ và lưu bằng chứng kiểm toán; tiêu chuẩn quản lý truy cập yêu cầu hồ sơ nhân sự và vai trò cập nhật, cách thu hồi hoặc sửa quyền tin cậy, thỏa thuận trách nhiệm của quản trị viên | Người dùng đặc quyền là đối tượng quản trị riêng; ngoại lệ không bị cấm nhưng phải có phê duyệt, đánh giá rủi ro và bằng chứng — đúng mẫu cho duyệt khẩn cấp hậu kiểm |
| NIST SP 800-53 | Kiểm soát AC-3(2) ủy quyền kép: hai cá nhân được ủy quyền phải phê duyệt trước khi thực thi, giảm rủi ro từ người trong nội bộ, nên luân phiên nhiệm vụ ủy quyền kép để giảm thông đồng; AC-5 tách nhiệm vụ: người quản trị kiểm soát truy cập không đồng thời quản trị kiểm toán | Chuẩn gốc của bốn mắt: hai người độc lập trên một quyết định, luân phiên người duyệt, và người duyệt không được là người giữ nhật ký |
| VNPT HIS | Trang chính thức của VNPT (hạng B/C) mô tả quản lý tập trung, cấu hình theo quy trình từng bệnh viện, kết nối LIS/RIS/PACS; không mô tả quy trình phê duyệt thay đổi | Cấu hình theo từng bệnh viện nghĩa là chính sách nhạy cảm phải cấu hình được theo cơ sở, không đóng cứng một danh sách cho mọi nơi |
| Viettel HIS | Chỉ tìm được bài tổng hợp thứ cấp về Viettel Digital Hospital (hạng C): kiến trúc web, vi dịch vụ, tuân thủ HL7 FHIR; không có bằng chứng công khai về cơ chế phê duyệt | Không suy diễn tính năng; chỉ ghi nhận định vị bệnh viện số và nhu cầu thay đổi nghiệp vụ thường xuyên của bệnh viện |
| FPT eHospital | Trang chính thức của FPT IS (hạng B/C) mô tả hệ sinh thái HIS/LIS/RIS/PACS/EMR, nhóm quản trị, tích hợp chữ ký số và bảo hiểm y tế; không mô tả quy trình duyệt hai người | Chữ ký số đã là hạ tầng sẵn có trong hệ sinh thái bệnh viện Việt Nam; phê duyệt trong cổng nên gắn được với xác nhận điện tử của người duyệt khi bệnh viện yêu cầu |

Điểm chung rút ra: các hệ thống lớn không để thay đổi đặc quyền đi thẳng từ một người bấm lưu
tới hiệu lực toàn hệ thống. Chúng chèn một **yêu cầu có trạng thái** ở giữa, gắn phê duyệt với
chính sách, gắn thông báo với ngưỡng và nhóm bị ảnh hưởng, và giữ bằng chứng để kiểm toán. Đó
là lớp vòng 65 đề xuất cho `web-base-web`, ở quy mô vừa với một bệnh viện Việt Nam.

## 4. Pháp lý và quy định Việt Nam liên quan

1. **Thông tư 13/2025/TT-BYT** hướng dẫn triển khai hồ sơ bệnh án điện tử (ban hành 06/6/2025,
   hiệu lực 21/7/2025, thay thế Thông tư 46/2018/TT-BYT): Điều 2 yêu cầu hạ tầng công nghệ
   thông tin có thiết bị, giải pháp bảo mật thông tin và khả năng phục hồi, truy xuất dữ liệu
   khi kiểm tra, thanh tra; Điều 3 quy định ký, xác nhận điện tử; Điều 6 yêu cầu cơ sở khám
   bệnh, chữa bệnh xây dựng, ban hành quy chế lập, cập nhật, quản lý, lưu trữ, sử dụng và an
   toàn thông tin đối với hồ sơ bệnh án điện tử. Phê duyệt hai người cho thay đổi quản trị là
   một nội dung cụ thể hóa quy chế an toàn thông tin đó ở tầng cấu hình nền: ai được đề xuất,
   ai được duyệt, bằng chứng nào được lưu.
2. **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân (hiệu lực 01/7/2023): tình trạng sức
   khỏe và đời tư ghi trong hồ sơ bệnh án là dữ liệu cá nhân nhạy cảm (khoản 4 Điều 2); biện
   pháp bảo vệ gồm biện pháp quản lý và biện pháp kỹ thuật áp dụng ngay từ khi bắt đầu và
   trong suốt quá trình xử lý (Điều 26); với dữ liệu nhạy cảm phải chỉ định bộ phận, nhân sự
   phụ trách bảo vệ dữ liệu cá nhân. Quyền truy cập vào hồ sơ bệnh án điện tử vì vậy không phải
   cấu hình thường: cấp quyền là hành vi mở đường tới dữ liệu nhạy cảm, cần kiểm soát tương
   xứng và người chịu trách nhiệm rõ ràng.
3. **Luật Khám bệnh, chữa bệnh 2023** là căn cứ của Thông tư 13/2025/TT-BYT về hồ sơ bệnh án,
   trong đó hồ sơ bệnh án điện tử có giá trị pháp lý như bản giấy. Hệ quả quản trị: thay đổi
   danh mục, cấu hình và phân quyền làm thay đổi cách hồ sơ được tạo, ký và lưu trữ phải truy
   vết được như thay đổi trên hồ sơ giấy có chữ ký, không thể là thao tác vô danh.
4. **Thông tư 54/2017/TT-BYT** về bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh,
   chữa bệnh đặt quản trị hệ thống và an toàn thông tin trong thang mức trưởng thành của bệnh
   viện; các hãng Việt Nam công khai lấy mức cao của thông tư này làm định vị. Một cơ chế phê
   duyệt thay đổi có bằng chứng là điểm cộng kiểm chứng được khi đánh giá mức, thay vì tuyên bố
   miệng.
5. **Giới hạn trung thực pháp lý:** không văn bản nào nêu trên bắt buộc đích danh cơ chế bốn mắt
   cho từng thay đổi danh mục. Vòng 65 không trình bày phê duyệt hai người như nghĩa vụ luật
   định; đây là **biện pháp quản lý và kỹ thuật tự chọn** của bệnh viện để chứng minh kiểm soát
   đối với dữ liệu cá nhân nhạy cảm và quy chế an toàn thông tin của chính cơ sở. Danh sách
   thay đổi nhạy cảm, thời hạn duyệt và người được ủy quyền duyệt là quyết định quản trị của
   bệnh viện, ghi trong quy chế nội bộ, không phải mặc định của phần mềm áp cho mọi nơi.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Phân tầng thay đổi theo mức nhạy cảm

| Tầng | Ví dụ | Luồng áp dụng |
| --- | --- | --- |
| Thường | Sửa tên hiển thị, bổ sung dòng từ điển mới, sửa ghi chú | Một người lưu trực tiếp như hiện nay, vẫn ghi nhật ký kiểm toán |
| Nhạy cảm | Cấp hoặc thu hồi quyền quản trị, mở khóa tài khoản, tắt dòng danh mục thuốc hoặc thu phí đang có dữ liệu liên quan, đổi cấu hình toàn cục, đổi cấu trúc cơ sở, đăng ký ứng dụng kết nối, ngoại lệ xung đột tách nhiệm vụ | Bắt buộc yêu cầu thay đổi và phê duyệt hai người trước khi có hiệu lực |
| Khẩn cấp | Khóa ngay tài khoản nghi bị chiếm, tắt dịch vụ gây lỗi thanh toán hàng loạt giữa ca trực | Duyệt khẩn cấp hậu kiểm: một người được ủy quyền áp dụng ngay kèm lý do khẩn cấp, người thứ hai hậu kiểm trong 24 giờ, quá hạn chưa hậu kiểm thì leo thang thông báo cho lãnh đạo phụ trách |

Danh sách nhạy cảm là cấu hình theo cơ sở (bài học VNPT), có giá trị mặc định đề xuất sẵn;
thay đổi chính danh sách này cũng là thay đổi nhạy cảm, tránh vòng lặp tự nới lỏng kiểm soát.

### 5.2. Vòng đời yêu cầu thay đổi

Trạng thái: **Nháp → Chờ phê duyệt → Đã phê duyệt → Đã áp dụng**, cùng các nhánh kết thúc
**Từ chối**, **Hết hạn**, **Thu hồi**. Quy tắc cứng:

- Người đề xuất **không tự duyệt** được yêu cầu của chính mình, kể cả khi có quyền quản trị
  cao nhất; người duyệt cũng không được là người hưởng lợi trực tiếp của thay đổi (ví dụ người
  được cấp quyền). Đây là điểm khác nhau giữa bốn mắt thật và nút duyệt hình thức.
- Mỗi yêu cầu bắt buộc có: bản so sánh trước–sau từng trường, lý do nghiệp vụ, căn cứ (văn bản
  hoặc quyết định nội bộ nếu có), phạm vi ảnh hưởng ước tính (số người dùng, số dòng danh mục,
  số hồ sơ đang mở liên quan), thời điểm hiệu lực mong muốn.
- Nội dung yêu cầu được **khóa bằng mã băm** khi gửi duyệt; sửa nội dung sau khi đã duyệt tạo
  yêu cầu mới, không sửa lặng lẽ yêu cầu đã duyệt. Người duyệt duyệt đúng thứ đã nhìn thấy.
- Yêu cầu chờ duyệt **hết hạn sau 72 giờ** nếu không ai xử lý, chuyển trạng thái Hết hạn và báo
  người đề xuất; không để yêu cầu treo vô hạn rồi bất ngờ được duyệt khi ngữ cảnh đã đổi.
- Áp dụng là một bước riêng sau phê duyệt, có thể hẹn giờ hiệu lực ngoài giờ cao điểm; áp dụng
  thất bại một phần phải báo rõ phần nào đã đổi, phần nào chưa, không báo thành công chung
  chung. Không xóa cứng yêu cầu đã kết thúc; yêu cầu là bằng chứng kiểm toán.
- Ủy quyền duyệt phải có thời hạn, phạm vi và người ủy quyền rõ ràng; hết hạn ủy quyền thì
  quyền duyệt tự mất, không cần thu hồi thủ công. Luân phiên người duyệt theo ca hoặc theo tuần
  để giảm thông đồng và mệt mỏi phê duyệt (bài học NIST).

### 5.3. Thông báo thay đổi

- **Trước khi áp dụng:** thông báo tới nhóm bị ảnh hưởng (khoa, phòng, bộ phận thu ngân, bộ
  phận bảo hiểm y tế tùy loại thay đổi) gồm nội dung tóm tắt, thời điểm hiệu lực và đường dẫn
  tới yêu cầu; thay đổi nhạy cảm có hiệu lực hẹn giờ phải báo trước ít nhất một ca trực, trừ
  duyệt khẩn cấp.
- **Sau khi áp dụng:** thông báo kết quả cho người đề xuất, người duyệt và nhóm bị ảnh hưởng;
  áp dụng thất bại hoặc áp dụng một phần báo ngay, không chờ người dùng phát hiện qua sự cố.
- **Kênh:** hộp thư việc trong cổng là kênh chính, có trạng thái đã đọc; thư điện tử nội bộ là
  kênh phụ tùy chọn và **không chứa dữ liệu cá nhân nhạy cảm**, chỉ chứa tóm tắt thay đổi và
  đường dẫn đăng nhập. Không dùng nhóm chat ngoài hệ thống làm kênh phê duyệt hay bằng chứng.
- **Chống ngập thông báo:** gộp bản tin thay đổi thường theo ngày; chỉ thay đổi nhạy cảm và
  khẩn cấp mới báo tức thời. Nhắc quá hạn duyệt theo mốc 24 giờ và 48 giờ, leo thang ở mốc hết
  hạn 72 giờ.

### 5.4. Giao diện mẫu 3

- Thanh trên xanh biển đậm `#003087`, menu ngang thêm mục "Yêu cầu thay đổi" với số lượng chờ
  duyệt của chính người đang đăng nhập; không thanh bên; nội dung toàn màn hình, nền trắng,
  một màu xanh duy nhất cho nhấn mạnh, trạng thái phân biệt bằng nhãn chữ và biểu tượng,
  không dựa riêng vào màu.
- Màn hình hàng đợi: bảng toàn màn hình lọc theo trạng thái, loại thay đổi, người đề xuất, hạn
  duyệt; hàng quá hạn hiển thị nhãn "Quá hạn" bằng chữ. Không thẻ màu, không biểu đồ trang trí.
- Màn hình chi tiết: bản so sánh trước–sau hai cột, trường thay đổi được đánh dấu bằng nhãn
  "Thay đổi" kèm giá trị cũ và mới; khối phạm vi ảnh hưởng, lý do, căn cứ; thanh hành động cố
  định cuối màn hình gồm Duyệt, Từ chối kèm lý do bắt buộc, Yêu cầu bổ sung. Nút Duyệt bị vô
  hiệu hóa kèm giải thích khi người xem là người đề xuất.
- Bàn phím và trợ năng: duyệt hoặc từ chối thao tác được hoàn toàn bằng bàn phím, tiêu điểm rõ
  ràng, thông báo trạng thái đọc được bằng trình đọc màn hình; bản so sánh không dùng màu đỏ
  xanh làm tín hiệu duy nhất.

## 6. Mẫu áp dụng và mẫu loại bỏ

### 6.1. Áp dụng

1. Yêu cầu thay đổi có trạng thái, bản so sánh trước–sau, lý do, căn cứ và phạm vi ảnh hưởng
   (Oracle Health, NIST AC-3(2)).
2. Không tự duyệt, người duyệt độc lập với người hưởng lợi, luân phiên người duyệt, ủy quyền
   duyệt có thời hạn (NIST AC-3(2) và AC-5, NHS England).
3. Ngoại lệ khẩn cấp được phép nhưng phải hậu kiểm có hạn và lưu bằng chứng (NHS England về
   ngoại lệ được phê duyệt và đánh giá rủi ro).
4. Thông báo theo ngưỡng và nhóm bị ảnh hưởng, trước và sau khi áp dụng; thu hồi tự động khi
   hết nhu cầu, áp cho ủy quyền duyệt và yêu cầu hết hạn (Oracle Health).
5. Chính sách nhạy cảm cấu hình theo cơ sở, gắn với quy chế an toàn thông tin của bệnh viện
   (VNPT HIS, Thông tư 13/2025/TT-BYT Điều 6).
6. Xác nhận điện tử của người duyệt gắn được với hạ tầng chữ ký số sẵn có khi bệnh viện yêu
   cầu (FPT eHospital, Thông tư 13/2025/TT-BYT Điều 3).

### 6.2. Loại bỏ

1. **Duyệt qua thư điện tử hoặc nhóm chat ngoài hệ thống:** không có bản so sánh, không khóa
   nội dung, không bằng chứng kiểm toán; thông báo chỉ được dẫn về yêu cầu trong cổng.
2. **Duyệt hàng loạt một lần bấm cho nhiều yêu cầu:** phá vỡ nguyên tắc người duyệt đọc từng
   bản so sánh; hàng đợi chỉ hỗ trợ lọc và mở từng yêu cầu.
3. **Phê duyệt mọi thay đổi kể cả thay đổi thường:** gây mệt mỏi phê duyệt, biến bốn mắt thành
   hình thức và làm chậm vận hành; phân tầng nhạy cảm là bắt buộc.
4. **Tự duyệt khi người duyệt vắng mặt:** thay bằng ủy quyền duyệt có thời hạn khai báo trước,
   không mở ngoại lệ tự duyệt trong mã nguồn.
5. **Áp dụng trước, thông báo sau cho thay đổi nhạy cảm không khẩn cấp:** nhóm bị ảnh hưởng
   phải biết trước ít nhất một ca trực khi thay đổi có hẹn giờ hiệu lực.
6. **Thông báo ngập và nhiều màu:** không cửa sổ bật lên màu mè, không báo tức thời cho thay đổi
   thường; trắng trong, một xanh, nhãn chữ rõ ràng theo mẫu 3.
7. **Sửa yêu cầu đã duyệt tại chỗ:** mọi sửa đổi nội dung sau phê duyệt tạo yêu cầu mới; yêu
   cầu cũ giữ nguyên làm bằng chứng.

## 7. Đề xuất ưu tiên đo được

### P0 — nền kiểm soát, làm trước

1. Danh mục thay đổi nhạy cảm mặc định phủ 100 phần trăm các thao tác: cấp và thu hồi quyền
   quản trị, mở khóa tài khoản, tắt dòng danh mục thuốc và thu phí đang có dữ liệu liên quan,
   đổi cấu hình toàn cục, đăng ký ứng dụng kết nối; kiểm chứng bằng danh sách đối chiếu từng
   thao tác ghi của cổng, không thao tác nhạy cảm nào còn đường lưu trực tiếp.
2. Tự duyệt bị chặn ở tầng máy chủ trong 100 phần trăm trường hợp kiểm thử, gồm cả tài khoản
   quản trị cao nhất và trường hợp người duyệt là người hưởng lợi; giao diện vô hiệu hóa nút
   chỉ là lớp phụ, không phải lớp chặn duy nhất.
3. 100 phần trăm yêu cầu nhạy cảm có bản so sánh trước–sau, lý do và phạm vi ảnh hưởng trước
   khi gửi duyệt được; thiếu một trong ba thì không gửi được, kiểm chứng bằng kiểm thử tự động.
4. Yêu cầu chờ duyệt hết hạn đúng mốc 72 giờ, chuyển trạng thái và thông báo người đề xuất;
   nội dung đã duyệt không sửa được tại chỗ, sửa tạo yêu cầu mới với mã băm khác.

### P1 — vận hành và thông báo

1. Thông báo trước khi áp dụng tới đúng nhóm bị ảnh hưởng cho 100 phần trăm thay đổi nhạy cảm
   có hẹn giờ, báo trước ít nhất một ca trực; thông báo kết quả sau áp dụng trong 5 phút kể từ
   khi áp dụng xong hoặc thất bại.
2. Duyệt khẩn cấp hậu kiểm đạt 100 phần trăm trong 24 giờ; quá hạn chưa hậu kiểm leo thang
   thông báo và xuất hiện trong báo cáo tuần cho lãnh đạo phụ trách.
3. Ủy quyền duyệt hết hạn tự mất quyền trong mọi kiểm thử; nhắc quá hạn ở mốc 24 giờ và 48 giờ
   đo được qua nhật ký thông báo.
4. Chỉ số vận hành hiển thị được: số yêu cầu chờ duyệt, thời gian duyệt trung vị, tỉ lệ từ
   chối, số yêu cầu hết hạn; mục tiêu thời gian duyệt trung vị dưới 4 giờ làm việc trong tháng
   đầu vận hành thử.

### P2 — mở rộng sau khi P0 và P1 ổn định

1. Hẹn giờ hiệu lực ngoài giờ cao điểm và cửa sổ thay đổi theo lịch của bệnh viện, kèm thông
   báo gộp bản tin thay đổi thường theo ngày.
2. Chấm điểm rủi ro yêu cầu dựa trên phạm vi ảnh hưởng để sắp xếp hàng đợi, không tự động duyệt
   hay từ chối thay con người.
3. Gắn xác nhận điện tử bằng chữ ký số của người duyệt cho nhóm thay đổi nhạy cảm cao nhất khi
   bệnh viện ban hành quy chế yêu cầu, theo Điều 3 Thông tư 13/2025/TT-BYT.
4. Xuất báo cáo bằng chứng phê duyệt theo kỳ phục vụ đánh giá mức ứng dụng công nghệ thông tin
   và kiểm tra an toàn thông tin, không chứa dữ liệu cá nhân nhạy cảm.

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- **Bệnh viện nhỏ ít nhân sự quản trị:** bốn mắt có thể thiếu người duyệt độc lập ngoài giờ.
  Thiết kế giảm nhẹ bằng ủy quyền duyệt có thời hạn và duyệt khẩn cấp hậu kiểm, nhưng không
  hạ chuẩn thành tự duyệt; nếu bệnh viện chỉ có một quản trị viên, người duyệt thứ hai có thể
  là lãnh đạo phụ trách được cấp quyền duyệt giới hạn, ghi trong quy chế.
- **Mệt mỏi phê duyệt và thông đồng:** luân phiên người duyệt, phân tầng nhạy cảm và chỉ số tỉ
  lệ từ chối giúp phát hiện duyệt hình thức; cơ chế kỹ thuật không thay thế văn hóa kiểm soát.
- **Phụ thuộc máy chủ:** chặn tự duyệt, khóa nội dung và hết hạn yêu cầu phải thực thi ở API
  gốc, không chỉ ở giao diện Next.js; vòng này chỉ nghiên cứu, chưa thiết kế hợp đồng API và
  chưa sửa mã nguồn.
- **Không làm trong vòng này:** không bật cơ chế phê duyệt trên hệ thống đang chạy, không đổi
  quyền của tài khoản nào, không gửi thông báo thật, không tự quyết danh sách nhạy cảm cuối
  cùng thay bệnh viện. Quyết định áp dụng thuộc vòng triển khai sau khi người dùng duyệt hướng.

## 9. Phê duyệt cấu trúc của senior

Senior tự duyệt cấu trúc nghiên cứu vòng 65 theo quy trình Planning → Review → Development →
Testing → Review → Publishing: chủ đề không trùng vòng 54–64 theo đếm trực tiếp ở bảng đầu
trang; đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS England, NIST và ba hãng Việt
Nam VNPT, Viettel, FPT với giới hạn nguồn ghi rõ; pháp lý Việt Nam gồm Thông tư 13/2025/TT-BYT,
Nghị định 13/2023/NĐ-CP, Luật Khám bệnh, chữa bệnh 2023 và Thông tư 54/2017/TT-BYT, kèm khẳng
định trung thực rằng bốn mắt là biện pháp tự chọn chứ không phải nghĩa vụ luật định đích danh;
thiết kế giữ nguyên mẫu 3 trắng trong, một xanh `#003087`, menu ngang, không thanh bên, toàn
màn hình; đề xuất P0–P2 đều đo được bằng kiểm thử hoặc chỉ số vận hành. Cấu trúc đạt để chuyển
sang vòng triển khai khi người dùng đồng ý; vòng này không tự triển khai.

## 10. Nguồn tham khảo

Hạng A — cơ quan nhà nước, dịch vụ y tế quốc gia, chuẩn công khai:

1. NHS England, nguyên tắc B2 về danh tính và kiểm soát truy cập, quản lý người dùng đặc quyền
   và ngoại lệ được phê duyệt: https://digital.nhs.uk/cyber-and-data-security/guidance-and-resources/caf-aligned-dspt-guidance/audit-guides/how-to-audit-each-outcome/objective-b---protecting-against-cyber-attack-and-data-breaches/principle-b2-identity-and-access-control
2. NIST, trình bày kiểm soát AC-5 tách nhiệm vụ trong SP 800-53 Rev. 5:
   https://www.nist.gov/document/presentation-oscal-content-sp-800-53-rev5-sp-800-53b-and-beyond
3. Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử, bản sao văn bản:
   https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf
4. Công an tỉnh Hà Tĩnh, điểm nổi bật của Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân,
   dữ liệu sức khỏe là dữ liệu nhạy cảm và biện pháp bảo vệ Điều 26:
   https://congan.hatinh.gov.vn/bai-viet/mot-so-diem-noi-bat-cua-nghi-dinh-bao-ve-du-lieu-ca-nhan-5163

Hạng B — tài liệu hãng công bố và phân tích kỹ thuật thứ cấp:

5. Oracle, tích hợp quản trị truy cập cho Oracle Health EHR, yêu cầu cấp quyền và phê duyệt
   theo chính sách: https://blogs.oracle.com/cloud-infrastructure/oracle-health-ehr-access-governance
6. Oracle Health, trang bảo mật, cảnh báo và thông báo theo ngưỡng cho truy cập dữ liệu người
   bệnh: https://www.oracle.com/health/security
7. NHI Management Group, bảo mật nền tảng Epic và Oracle Health, mẫu bảo mật và sự kiện thay
   đổi quản trị: https://nhimg.org/epic-cerner-and-ehr-platform-security-guide
8. NHI Management Group, kiểm soát kép và phê duyệt bốn mắt, đối chiếu NIST AC-3(2) và AC-5:
   https://nhimg.org/dual-control-and-four-eyes-approval-guide
9. VNPT, giới thiệu VNPT HIS và cấu hình theo quy trình từng bệnh viện:
   https://vnpt.vn/doanh-nghiep/tu-van/his-la-gi.html
10. FPT IS, hệ sinh thái FPT.eHospital gồm nhóm quản trị và tích hợp chữ ký số:
    https://fpt-is.com/en/ehospital-2-0/

Hạng C — tổng hợp thị trường, chỉ dùng cho định vị:

11. Tổng hợp phần mềm quản trị bệnh viện gồm MEDITECH Expanse và TrakCare, quản trị theo vai
    trò và nhật ký kiểm toán: https://gitnux.org/best/hospital-administration-software/
12. Bài tổng hợp thứ cấp về Viettel Digital Hospital, kiến trúc web và tuân thủ HL7 FHIR:
    https://dientuungdung.vn/viettel-digital-hospital-chuyen-doi-so-toan-dien-cho-nganh-y-te-8594.html
