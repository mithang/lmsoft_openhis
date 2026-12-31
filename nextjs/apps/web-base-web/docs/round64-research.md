# Nghiên cứu vòng 64 — web-base-web: bảng ánh xạ mã địa phương sang mã chuẩn dùng chung

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 64 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa dữ liệu danh mục thật, không tự ý nạp bộ mã chuẩn nào vào hệ thống.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: người dùng, cơ sở, ứng dụng, từ điển, cấu hình toàn cục, danh mục thuốc, danh mục thu phí, chẩn đoán |
| Nền mã nguồn | `9ff1892d7` |
| Nhánh nghiên cứu | `dot-r64-baseweb-research` (worktree `~/workspace/wt-r64-research`) |
| Ngày lập | 31/12/2026 |
| Chủ đề đào sâu | **Bảng ánh xạ mã (ConceptMap) từ mã địa phương của bệnh viện sang mã chuẩn dùng chung** — mỗi dòng danh mục nội bộ giữ mã riêng, đồng thời khai báo mã tương đương thuộc bộ mã danh mục dùng chung của Bộ Y tế và bảo hiểm xã hội, ICD-10, và về sau là SNOMED CT, LOINC; kèm phiên bản bộ mã chuẩn, mức tương đương, hiệu lực theo thời gian, hàng đợi mã chưa ánh xạ và kiểm tra độ phủ trước khi trích xuất dữ liệu liên thông. Đếm trực tiếp trên sáu tài liệu nghiên cứu tiền nhiệm (vòng 54, vòng 58, vòng 60, vòng 61, vòng 62, vòng 63) cho kết quả 0 lần nhắc "ConceptMap", 0 lần nhắc "bảng ánh xạ" và 0 lần nhắc "mã địa phương" ở cả sáu vòng; cụm "ánh xạ mã" chỉ xuất hiện lẻ tẻ ở mức một câu, chưa thành thiết kế vòng đời ánh xạ. Chủ đề này không trùng các chủ đề đã làm: tìm kiếm nhanh Ctrl+K, nhật ký kiểm toán, vòng đời tài khoản, nhập và xuất Excel, chứng nhận quyền, sao lưu cấu hình |
| Hướng thị giác | Mẫu 3 người dùng đã chọn: thanh trên xanh biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, trắng trong và nghiêm túc, một màu xanh duy nhất |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

1. **Chỉ dùng nguồn công khai, tra cứu trực tiếp trong vòng này** bằng tìm kiếm trên internet.
   Không đăng nhập được vào hệ thống thương mại của hãng nào, nên không mô tả màn hình nội bộ
   của Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel hay FPT như thể đã nhìn thấy
   trực tiếp; chỉ rút mẫu quản trị phổ quát rồi áp vào mẫu 3.
2. **Phân hạng nguồn.** Hạng A: tài liệu chính thức của cơ quan nhà nước, dịch vụ y tế quốc gia
   và chuẩn công khai (NHS England, HL7 FHIR, văn bản Bộ Y tế). Hạng B: tài liệu hãng công bố
   công khai và phân tích kỹ thuật thứ cấp mô tả thực hành thật. Hạng C: trang giới thiệu
   thương mại và bài tổng hợp thị trường — chỉ dùng để biết định vị, không kết luận tính năng
   chi tiết của từng hãng.
3. **Nói rõ giới hạn của từng nguồn.** Epic, Oracle Health và MEDITECH không công bố chi tiết
   màn hình quản trị ánh xạ mã; bằng chứng về ba hãng này trong vòng này đến từ tài liệu tích
   hợp và phân tích ánh xạ dữ liệu của bên thứ ba (hạng B/C). Nguồn Viettel công khai tìm được
   chỉ cho thấy triển khai liên thông bảo hiểm y tế tại địa phương, không mô tả cơ chế ánh xạ
   mã của Viettel HIS, nên vòng này không suy diễn tính năng đó. Nguồn FPT và VNPT là trang
   sản phẩm chính thức (hạng B cho định vị, hạng C cho tính năng chi tiết).
4. **Phân biệt ba lớp mã, không trộn lẫn.** Lớp một là **mã địa phương**: mã bệnh viện tự đặt
   cho dịch vụ, thuốc, vật tư, xét nghiệm, khoa phòng — ổn định theo thời gian, là khóa nghiệp
   vụ nội bộ. Lớp hai là **mã chuẩn dùng chung trong nước**: bộ mã danh mục dùng chung của Bộ
   Y tế phục vụ quản lý khám bệnh, chữa bệnh và thanh toán bảo hiểm y tế. Lớp ba là **mã chuẩn
   quốc tế**: ICD-10 cho chẩn đoán, về sau SNOMED CT cho thuật ngữ lâm sàng và LOINC cho xét
   nghiệm. Bảng ánh xạ nối lớp một với lớp hai và lớp ba; nó không thay thế bất kỳ lớp nào.
5. **Hiện trạng cổng đọc từ mã nguồn tại nền `9ff1892d7`:** cổng đã có trang chẩn đoán trong
   dữ liệu cơ bản, danh mục thuốc, danh mục thu phí, từ điển và cấu hình toàn cục đọc và ghi
   thật qua API gốc; tìm trong `src/app` không thấy trang bảng ánh xạ mã, hàng đợi mã chưa
   ánh xạ hay báo cáo độ phủ ánh xạ. Vì vậy vòng 64 thiết kế lớp còn thiếu, không giả định
   đã có, và không khẳng định dữ liệu hiện tại đã ánh xạ đúng hay sai.
6. **Không sao chép giao diện hay thuật ngữ riêng của hãng nào.** Tên gọi trong tài liệu này là
   tiếng Việt nghiệp vụ: bảng ánh xạ, mã địa phương, mã chuẩn, mức tương đương, độ phủ ánh xạ,
   mã chưa ánh xạ, phiên bản bộ mã.

## 2. Vì sao bảng ánh xạ là nghiệp vụ lõi còn thiếu của cổng này

Cổng `web-base-web` quản trị đúng những danh mục mà mọi cổng lâm sàng và cổng thanh toán tiêu
thụ. Khi bệnh viện đổi nhà cung cấp, sáp nhập cơ sở, thêm dịch vụ mới hoặc Bộ Y tế ban hành
phiên bản bộ mã mới, mã địa phương và mã chuẩn lệch nhau theo bốn cách cụ thể:

- **Mã địa phương không có mã chuẩn tương đương:** dịch vụ mới mở, thuốc mới nhập, xét nghiệm
  mới triển khai chưa được khai báo mã dùng chung; hồ sơ trích xuất gửi cổng giám định bảo
  hiểm y tế bị trả lỗi hoặc bị loại khỏi thanh toán, phát hiện muộn sau khi đã khám và thu tiền.
- **Một mã địa phương trỏ tới mã chuẩn đã hết hiệu lực:** bộ mã dùng chung và ICD-10 được cập
  nhật theo phiên bản; mã cũ bị thay thế, tách hoặc gộp. Nếu bảng ánh xạ không ghi phiên bản
  và khoảng hiệu lực, cùng một dịch vụ cho ra mã chuẩn khác nhau tùy thời điểm trích xuất,
  không giải trình được với cơ quan giám định.
- **Ánh xạ sai mức tương đương:** mã địa phương hẹp hơn hoặc rộng hơn mã chuẩn (ví dụ gói dịch
  vụ nội bộ gồm nhiều kỹ thuật nhưng chỉ khai một mã kỹ thuật tương đương) làm sai lệch giá
  thanh toán và thống kê bệnh tật, trong khi giao diện danh mục hiện tại không có chỗ ghi
  nhận mức tương đương và căn cứ ánh xạ.
- **Không đo được độ phủ:** quản trị viên không trả lời được câu hỏi đơn giản nhất trước mỗi
  kỳ trích xuất — bao nhiêu phần trăm dòng danh mục đang hiệu lực đã có ánh xạ hợp lệ, còn
  bao nhiêu mã chưa ánh xạ, thuộc khoa phòng nào, ai chịu trách nhiệm xử lý.

Bốn rủi ro trên đều nằm ở lớp quản trị danh mục của cổng này, không nằm ở cổng lâm sàng:
bác sĩ chọn dịch vụ theo mã địa phương quen thuộc, còn nghĩa vụ khai báo mã chuẩn thuộc về
quản trị viên danh mục. Thiết kế đúng phải tách hai việc đó ra, để thay đổi bộ mã chuẩn không
buộc đổi mã địa phương và không làm gián đoạn chỉ định đang chạy.

## 3. Đối chiếu sản phẩm thật tương tự

### 3.1. NHS England — máy chủ thuật ngữ quốc gia và công cụ ánh xạ mã địa phương

NHS England vận hành một máy chủ thuật ngữ (Terminology Server) tập trung, lưu trữ SNOMED CT,
dm+d (từ điển thuốc và thiết bị), ICD-10 và OPCS, cung cấp qua giao diện FHIR, kèm công cụ
Snapper:Map để ánh xạ mã địa phương sang hệ mã quốc gia và Snapper:Author để biên soạn tài
nguyên thuật ngữ. Điểm đáng học không phải quy mô quốc gia, mà là ba nguyên tắc: một nguồn
sự thật duy nhất cho bộ mã chuẩn, công cụ ánh xạ chuyên dụng tách khỏi màn hình nghiệp vụ,
và khả năng truy vấn cả phiên bản cũ của bộ mã để giải trình dữ liệu lịch sử. Quản trị nội
dung theo kiểm soát biên tập nghiêm ngặt, không sửa trực tiếp mã chuẩn tại cơ sở.

### 3.2. Chuẩn HL7 FHIR — CodeSystem, ValueSet, ConceptMap và các phép toán thuật ngữ

FHIR định nghĩa ba tài nguyên thuật ngữ: CodeSystem (bộ mã), ValueSet (tập mã chọn lọc cho
một mục đích) và ConceptMap (bảng ánh xạ giữa hai bộ mã), cùng các phép toán chuẩn
`$lookup` (tra nghĩa mã), `$validate-code` (kiểm tra mã có hợp lệ trong tập mã không),
`$expand` (liệt kê mã trong tập) và `$translate` (dịch mã qua bảng ánh xạ). Đây là khung khái
niệm chín muồi nhất cho chủ đề vòng 64: bảng ánh xạ là một đối tượng quản trị độc lập, có
phiên bản, có hướng dịch, và việc dịch mã là một phép toán kiểm chứng được chứ không phải
một cột phụ ghi tay trong bảng danh mục.

### 3.3. Epic, Oracle Health, MEDITECH — mã nội bộ của từng cơ sở và lớp chuẩn hóa khi trao đổi

Phân tích tích hợp công khai cho thấy cả ba hệ thống lớn đều giữ mã nội bộ riêng của từng cơ
sở (mã vấn đề, mã chỉ định, mã xét nghiệm do cơ sở cấu hình) và chuẩn hóa sang SNOMED CT,
LOINC, ICD-10 ở lớp trao đổi FHIR hoặc HL7 v2; cùng một khái niệm lâm sàng có thể mang mã nội
bộ khác nhau giữa các cơ sở, và lỗi kinh điển là coi mã địa phương như mã chuẩn khi gửi ra
ngoài. Bài học rút ra cho OpenHIS: giữ nguyên mã địa phương làm khóa nội bộ, chuẩn hóa tại
biên trích xuất bằng bảng ánh xạ có quản trị, và luôn lưu kèm mã gốc bên cạnh mã đã dịch để
truy vết. Ba hãng đều cổng hóa quyền truy cập API theo chương trình đối tác, nên vòng này
không kết luận gì về màn hình quản trị nội bộ của họ.

### 3.4. InterSystems TrakCare — bộ mã hóa lâm sàng gắn với quy trình ghi chép

TrakCare tích hợp bộ mã hóa lâm sàng (clinical encoder) của đối tác để người mã hóa tra cứu,
gán và ánh xạ thuật ngữ sang phân loại quốc gia ICD-10 và OPCS ngay trong bàn làm việc lâm
sàng, kết quả mã hóa lưu thẳng vào hồ sơ điện tử. Mẫu đáng học là hỗ trợ tìm mã theo ngôn ngữ
tự nhiên của người dùng và gợi ý mã chuẩn tại điểm ghi chép, thay vì bắt người dùng nhớ mã.
Phần không áp dụng cho cổng quản trị này: mã hóa chẩn đoán từng hồ sơ thuộc cổng lâm sàng và
bệnh án, không thuộc `web-base-web`; cổng này chỉ quản trị bảng ánh xạ dùng chung cho mọi hồ
sơ, không mã hóa từng ca bệnh.

### 3.5. VNPT HIS, Viettel HIS, FPT eHospital — chuẩn hóa danh mục theo bộ mã dùng chung

Trong nước, VNPT công bố VNPT HIS xây dựng theo quy định của Bộ Y tế và Bảo hiểm xã hội Việt
Nam, đáp ứng liên thông thanh toán bảo hiểm y tế và hướng tới mức cao nhất của Thông tư
54/2017/TT-BYT; thực tế triển khai tại Hà Tĩnh ghi nhận chuẩn hóa trên 90 phần trăm danh mục
theo danh mục dùng chung của Bộ Y tế, đồng thời nêu khó khăn khi đồng bộ danh mục thuốc: có
thuốc có số đăng ký nhưng không có trong danh mục dùng chung. FPT công bố FPT.eHospital tuân
thủ HL7, DICOM và quy định của Bộ Y tế, bảo hiểm y tế, triển khai tại các bệnh viện lớn.
Viettel hiện diện trong triển khai liên thông tại địa phương nhưng không có tài liệu công
khai mô tả cơ chế ánh xạ. Ba điểm chung rút ra: chuẩn hóa danh mục là việc đo được theo phần
trăm, mã địa phương không có trong danh mục dùng chung là tình huống thật và thường xuyên,
và liên thông bảo hiểm y tế là động lực chính buộc phải ánh xạ đúng.

## 4. Pháp lý và quy định Việt Nam liên quan

1. **Bộ mã danh mục dùng chung** — Quyết định 7603/QĐ-BYT ngày 25/12/2018 ban hành bộ mã danh
   mục dùng chung phiên bản số 6 gồm 11 danh mục (dịch vụ kỹ thuật tương đương, khám bệnh theo
   hạng bệnh viện, tiền giường, thuốc tân dược, thuốc và vị thuốc y học cổ truyền, bệnh y học
   cổ truyền, vật tư y tế, máu và chế phẩm máu, bệnh theo ICD-10, xét nghiệm), là cơ sở dữ
   liệu đầu vào để cơ sở khám bệnh, chữa bệnh và cơ quan bảo hiểm xã hội liên thông trên phạm
   vi toàn quốc; cơ sở có trách nhiệm hoàn thiện phần mềm để khai thác, sử dụng bộ mã này.
   Hệ quả thiết kế: bộ mã chuẩn có phiên bản và thay thế lẫn nhau, nên bảng ánh xạ bắt buộc
   ghi phiên bản bộ mã đích, không ghi mã chuẩn trần.
2. **Chuẩn và định dạng dữ liệu đầu ra** — Quyết định 130/QĐ-BYT ngày 18/01/2023, sửa đổi bởi
   Quyết định 4750/QĐ-BYT ngày 29/12/2023 và Quyết định 3176/QĐ-BYT ngày 29/10/2024 (áp dụng
   đồng bộ từ 01/01/2025), quy định các bảng chỉ tiêu dữ liệu phục vụ quản lý, giám định,
   thanh toán chi phí khám bệnh, chữa bệnh. Hệ quả thiết kế: mã chuẩn trong dữ liệu trích
   xuất phải đúng tại thời điểm khám chữa bệnh, nên ánh xạ cần khoảng hiệu lực và khả năng
   trích xuất lại theo phiên bản cũ khi cơ quan giám định yêu cầu giải trình.
3. **Mã hóa bệnh tật theo ICD-10** — Thông tư 06/2026/TT-BYT quy định mã hóa bệnh tật, nguyên
   nhân tử vong theo ICD-10, hiệu lực từ 01/7/2026, yêu cầu cơ sở phối hợp với đơn vị cung
   cấp phần mềm HIS cập nhật danh mục mã bệnh theo phụ lục vào phần mềm để ghi chép, mã hóa.
   Hệ quả thiết kế: danh mục chẩn đoán của cổng này phải nạp được phụ lục ICD-10 theo phiên
   bản, và ánh xạ từ chẩn đoán nội bộ sang ICD-10 phải sẵn sàng trước mốc hiệu lực, không
   sửa tay từng dòng khi thông tư đã có hiệu lực.
4. **Bộ tiêu chí ứng dụng công nghệ thông tin** — Thông tư 54/2017/TT-BYT đặt tiêu chí quản lý
   danh mục dùng chung trong nhóm HIS ngay từ mức cơ bản, cùng các tiêu chí kết nối liên
   thông và áp dụng chuẩn quốc gia, quốc tế như HL7, DICOM, ICD-10. Hệ quả thiết kế: quản lý
   danh mục dùng chung không phải tính năng phụ trợ mà là tiêu chí đánh giá mức ứng dụng công
   nghệ thông tin của cơ sở.
5. **Hồ sơ bệnh án điện tử** — Luật Khám bệnh, chữa bệnh 2023 quy định hồ sơ bệnh án lập bằng
   giấy hoặc bản điện tử có giá trị pháp lý như nhau; Thông tư 13/2025/TT-BYT hướng dẫn triển
   khai hồ sơ bệnh án điện tử thay thế Thông tư 46/2018/TT-BYT. Hệ quả thiết kế: mã chẩn
   đoán, dịch vụ, thuốc ghi trong hồ sơ điện tử là chứng cứ pháp lý, nên ánh xạ sai không chỉ
   là lỗi thanh toán mà còn là sai lệch hồ sơ; bảng ánh xạ phải truy vết được ai ánh xạ, khi
   nào, căn cứ văn bản nào.
6. **Giới hạn tự quyết:** vòng này tự quyết cấu trúc bảng ánh xạ và quy trình quản trị trong
   phạm vi mục tiêu sản phẩm, nhưng không tự quyết nội dung bộ mã chuẩn thật của bệnh viện
   cụ thể, không tự nạp dữ liệu danh mục thật, và không thay thế quyết định chuyên môn của
   hội đồng thuốc, phòng kế hoạch tổng hợp hay cơ quan bảo hiểm xã hội về mã tương đương.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Bố cục và điều hướng

- Giữ nguyên mẫu 3: thanh trên xanh biển đậm `#003087`, menu ngang, không thanh bên, nội dung
  toàn màn hình, nền trắng, chữ đen xám, một màu xanh duy nhất cho nhấn mạnh và liên kết.
- Thêm một mục menu ngang cấp hai dưới nhóm danh mục: **Bảng ánh xạ mã**. Trang gồm ba vùng
  xếp dọc toàn màn hình: dải chỉ số độ phủ ở trên, thanh lọc ở giữa, bảng ánh xạ chiếm phần
  còn lại; không dùng thẻ màu, không biểu đồ trang trí, không gom nội dung vào giữa màn hình.
- Dải chỉ số hiển thị bằng số và nhãn chữ: tổng dòng danh mục đang hiệu lực, đã ánh xạ hợp
  lệ, chưa ánh xạ, ánh xạ hết hiệu lực trong 90 ngày tới, độ phủ theo phần trăm. Trạng thái
  luôn có nhãn chữ đi kèm, không dựa riêng vào màu.
- Bảng ánh xạ cột theo thứ tự đọc của quản trị viên: mã địa phương, tên danh mục nội bộ, nhóm
  danh mục, mã chuẩn, tên mã chuẩn, bộ mã đích, phiên bản bộ mã, mức tương đương, hiệu lực
  từ, hiệu lực đến, trạng thái, người cập nhật cuối. Hàng chưa ánh xạ hiển thị ô mã chuẩn
  trống kèm nhãn "Chưa ánh xạ" để lọc và xử lý hàng loạt.

### 5.2. Mô hình dữ liệu ánh xạ

Mỗi dòng ánh xạ là một bản ghi độc lập, không phải cột phụ trong bảng danh mục, gồm:

| Trường | Ý nghĩa |
| --- | --- |
| Mã địa phương và nhóm danh mục | Khóa nguồn: dịch vụ kỹ thuật, thuốc, vật tư y tế, xét nghiệm, chẩn đoán, khoa phòng |
| Bộ mã đích | Danh mục dùng chung Bộ Y tế, ICD-10, về sau SNOMED CT hoặc LOINC |
| Mã chuẩn và tên mã chuẩn | Giá trị đích tại phiên bản đã chọn, lưu kèm tên để đọc lại khi bộ mã đổi |
| Phiên bản bộ mã đích | Ví dụ phiên bản bộ mã dùng chung hoặc phụ lục ICD-10 kèm thông tư ban hành |
| Mức tương đương | Tương đương hoàn toàn, hẹp hơn mã chuẩn, rộng hơn mã chuẩn, một phần, không có mã tương đương |
| Khoảng hiệu lực | Hiệu lực từ và hiệu lực đến; ánh xạ cũ không xóa, chỉ đóng hiệu lực |
| Căn cứ ánh xạ | Văn bản, quyết định hoặc biên bản hội đồng làm căn cứ, ghi dạng tham chiếu chữ |
| Trạng thái duyệt | Nháp, chờ duyệt, đã duyệt, bị trả lại; chỉ ánh xạ đã duyệt mới dùng khi trích xuất |
| Người tạo, người duyệt, thời điểm | Truy vết trách nhiệm, tách người tạo khỏi người duyệt |

Quy tắc toàn vẹn: tại một thời điểm, một mã địa phương chỉ có tối đa một ánh xạ đã duyệt đang
hiệu lực cho mỗi bộ mã đích; ánh xạ mới chồng lấn khoảng hiệu lực phải đóng ánh xạ cũ trước;
mã chuẩn phải tồn tại trong phiên bản bộ mã đích đã chọn; khai báo "không có mã tương đương"
là một quyết định có căn cứ và người duyệt, không phải để trống.

### 5.3. Quy trình làm việc của quản trị viên

1. **Hàng đợi mã chưa ánh xạ:** hệ thống tự liệt kê dòng danh mục đang hiệu lực chưa có ánh xạ
   đã duyệt, sắp xếp theo tần suất sử dụng giảm dần để xử lý mã phát sinh giao dịch trước.
2. **Gợi ý mã chuẩn:** tìm kiếm theo tên tiếng Việt có dấu và không dấu, theo mã, theo từ
   đồng nghĩa đã khai báo; hiển thị tối đa mười gợi ý kèm tên mã chuẩn và phiên bản, quản trị
   viên chọn và ghi mức tương đương, hệ thống không tự chốt ánh xạ thay người.
3. **Duyệt hai người:** người tạo ánh xạ không tự duyệt ánh xạ của mình; người duyệt thấy căn
   cứ, mức tương đương và chênh lệch tên giữa mã địa phương và mã chuẩn trước khi duyệt.
4. **Kiểm tra độ phủ trước trích xuất:** trước mỗi kỳ trích xuất dữ liệu liên thông, màn hình
   kiểm tra báo số mã chưa ánh xạ có phát sinh giao dịch trong kỳ; còn mã chưa ánh xạ thì
   cảnh báo rõ danh sách, không trích xuất lặng lẽ với mã trống.
5. **Cập nhật phiên bản bộ mã:** khi Bộ Y tế ban hành phiên bản mới, nạp bộ mã đích mới ở
   trạng thái nháp, hệ thống báo cáo chênh lệch: mã chuẩn bị thay thế, bị tách, bị gộp, mã
   mới; quản trị viên xử lý từng nhóm chênh lệch rồi mới kích hoạt phiên bản theo ngày hiệu
   lực, giữ nguyên khả năng trích xuất lại kỳ cũ theo phiên bản cũ.

### 5.4. Phân quyền theo vai trò quản trị

- Quản trị viên danh mục: tạo và sửa ánh xạ nháp, xử lý hàng đợi chưa ánh xạ.
- Người duyệt ánh xạ: duyệt hoặc trả lại, không duyệt ánh xạ do mình tạo.
- Quản trị viên hệ thống: nạp phiên bản bộ mã đích, kích hoạt phiên bản theo ngày hiệu lực.
- Người chỉ xem: xem bảng ánh xạ và báo cáo độ phủ, không sửa.
- Mọi thao tác tạo, duyệt, đóng hiệu lực, kích hoạt phiên bản đều ghi nhật ký kiểm toán theo
  thiết kế vòng trước; vòng 64 không thiết kế lại nhật ký, chỉ khai báo các sự kiện ánh xạ
  phải ghi.

## 6. Mẫu áp dụng và mẫu loại bỏ

### 6.1. Áp dụng

- **Bảng ánh xạ là đối tượng độc lập có phiên bản** theo khung ConceptMap của HL7 FHIR, tách
  khỏi bảng danh mục nội bộ.
- **Một nguồn sự thật cho bộ mã chuẩn** theo mẫu máy chủ thuật ngữ của NHS: bộ mã đích nạp
  tập trung theo phiên bản, cơ sở không sửa mã chuẩn, chỉ khai báo ánh xạ tới mã chuẩn.
- **Công cụ ánh xạ chuyên dụng và hàng đợi chưa ánh xạ** theo mẫu Snapper:Map, thay vì sửa
  từng dòng trong màn hình danh mục.
- **Giữ mã gốc bên cạnh mã đã dịch** theo bài học tích hợp Epic, Oracle Health, MEDITECH:
  trích xuất gửi mã chuẩn, truy vết giữ mã địa phương.
- **Đo độ phủ theo phần trăm và theo tần suất sử dụng** theo thực tế triển khai trong nước,
  nơi chuẩn hóa danh mục được báo cáo bằng tỷ lệ phần trăm.
- **Gợi ý mã theo ngôn ngữ tự nhiên** theo mẫu bộ mã hóa lâm sàng của TrakCare, nhưng giới
  hạn ở gợi ý cho quản trị viên, không tự chốt.
- **Mức tương đương và căn cứ ánh xạ bắt buộc** cho mọi ánh xạ không tương đương hoàn toàn.

### 6.2. Loại bỏ

- **Không đổi mã địa phương thành mã chuẩn:** mã nội bộ là khóa nghiệp vụ và khóa lịch sử hồ
  sơ; đổi mã hàng loạt phá vỡ truy vết và chỉ định đang chạy.
- **Không ánh xạ tự động bằng trí tuệ nhân tạo rồi áp dụng ngay:** gợi ý máy chỉ xếp hạng,
  người có thẩm quyền chốt và chịu trách nhiệm, nhất là với thuốc và dịch vụ thanh toán.
- **Không xây máy chủ thuật ngữ quốc gia trong cổng này:** OpenHIS là phần mềm bệnh viện,
  chỉ tiêu thụ bộ mã chuẩn theo phiên bản, không biên soạn bộ mã chuẩn thay Bộ Y tế.
- **Không mã hóa chẩn đoán từng hồ sơ trong cổng quản trị:** việc đó thuộc cổng lâm sàng và
  bệnh án; cổng này quản trị bảng ánh xạ dùng chung.
- **Không xóa cứng ánh xạ cũ:** đóng hiệu lực và giữ lịch sử để trích xuất lại và giải trình.
- **Không thêm màu trạng thái mới:** giữ một màu xanh `#003087` của mẫu 3, trạng thái phân
  biệt bằng nhãn chữ và vị trí cột, không dựa riêng vào màu.

## 7. Đề xuất ưu tiên đo được

### P0 — nền tảng ánh xạ và độ phủ

1. Bảng ánh xạ độc lập với đủ trường ở mục 5.2; kiểm thử tự động chứng minh một mã địa phương
   không thể có hai ánh xạ đã duyệt chồng lấn hiệu lực cho cùng bộ mã đích.
2. Hàng đợi mã chưa ánh xạ liệt kê đúng 100 phần trăm dòng danh mục đang hiệu lực chưa có ánh
   xạ đã duyệt, sắp xếp theo tần suất sử dụng; kiểm thử bằng dữ liệu mẫu đánh dấu rõ.
3. Báo cáo độ phủ theo nhóm danh mục: đã ánh xạ hợp lệ, chưa ánh xạ, hết hiệu lực trong 90
   ngày; số liệu khớp truy vấn kiểm chứng độc lập trên cùng dữ liệu mẫu.
4. Duyệt hai người: người tạo không duyệt được ánh xạ của mình, kiểm thử bằng hai tài khoản
   quản trị mẫu; ánh xạ chưa duyệt không xuất hiện trong kết quả dịch mã.
5. Kiểm tra trước trích xuất: còn mã chưa ánh xạ có giao dịch trong kỳ thì cảnh báo danh sách
   cụ thể và chặn trích xuất lặng lẽ; hết mã chưa ánh xạ thì cho qua.

### P1 — cập nhật phiên bản và gợi ý mã

1. Nạp phiên bản bộ mã đích mới ở trạng thái nháp và báo cáo chênh lệch bốn nhóm: thay thế,
   tách, gộp, mới; kích hoạt theo ngày hiệu lực mà không sửa ánh xạ lịch sử.
2. Trích xuất lại một kỳ cũ theo phiên bản bộ mã cũ cho kết quả mã chuẩn giống hệt lần trích
   xuất đầu, kiểm thử bằng cách so khớp hai tệp kết quả.
3. Gợi ý mã chuẩn theo tên có dấu và không dấu đạt tỷ lệ mã đúng nằm trong mười gợi ý đầu ít
   nhất 90 phần trăm trên tập mẫu 200 tên danh mục thật đã ẩn danh.
4. Khai báo "không có mã tương đương" có căn cứ và người duyệt; báo cáo riêng nhóm này để làm
   việc với cơ quan bảo hiểm xã hội, không trộn với nhóm chưa xử lý.

### P2 — mở rộng chuẩn quốc tế và tối ưu vận hành

1. Thêm bộ mã đích SNOMED CT cho chẩn đoán và LOINC cho xét nghiệm khi bệnh viện có nhu cầu
   trao đổi quốc tế, dùng lại nguyên mô hình bảng ánh xạ, không đổi mã địa phương.
2. Cảnh báo chủ động 90 ngày trước khi ánh xạ hết hiệu lực hoặc phiên bản bộ mã sắp bị thay
   thế, gửi tới người duyệt phụ trách nhóm danh mục.
3. Thống kê chất lượng ánh xạ theo người tạo và người duyệt: tỷ lệ bị trả lại, thời gian xử
   lý hàng đợi trung bình, phục vụ đào tạo chứ không xếp hạng cá nhân công khai.
4. Giao diện dịch mã theo phép toán chuẩn `$translate` và `$validate-code` cho các cổng khác
   trong hệ thống gọi dùng chung, thay vì mỗi cổng tự tra bảng ánh xạ.

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- Nội dung bộ mã chuẩn thật và quyết định mã tương đương thuộc thẩm quyền Bộ Y tế, Bảo hiểm
  xã hội Việt Nam và hội đồng chuyên môn của bệnh viện; tài liệu này chỉ thiết kế cơ chế quản
  trị, không khẳng định bất kỳ cặp ánh xạ cụ thể nào là đúng.
- SNOMED CT và LOINC có điều kiện cấp phép và bản dịch tiếng Việt riêng; vòng này chỉ chừa
  chỗ trong mô hình dữ liệu, không cam kết nạp hai bộ mã đó khi chưa có quyết định và giấy
  phép phù hợp.
- Tần suất sử dụng để sắp xếp hàng đợi phụ thuộc dữ liệu giao dịch thật; trên dữ liệu mẫu
  chỉ kiểm chứng được cơ chế sắp xếp, không kết luận thứ tự ưu tiên của bệnh viện thật.
- Vòng 64 không sửa mã nguồn, không nạp dữ liệu, không thay đổi cấu hình vận hành; mọi đề
  xuất P0 đến P2 cần vòng phát triển riêng theo quy trình đầy đủ và kiểm tra trực tiếp trên
  web thật trước khi tuyên bố hoàn thành.

## 9. Phê duyệt cấu trúc của senior

Senior tự duyệt cấu trúc: chủ đề bảng ánh xạ mã địa phương sang mã chuẩn dùng chung chưa trùng
vòng 54 đến vòng 63 theo số đếm trực tiếp ở bảng đầu tài liệu; cấu trúc tài liệu đi từ phương
pháp và giới hạn trung thực, lý do nghiệp vụ, đối chiếu sản phẩm thật (NHS, HL7 FHIR, Epic,
Oracle Health, MEDITECH, TrakCare, VNPT, Viettel, FPT), pháp lý Việt Nam, thiết kế theo mẫu 3
với thanh trên `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, mẫu áp dụng và
loại bỏ, rồi đề xuất P0, P1, P2 đo được. Quyết định: chấp nhận cấu trúc này làm nền cho vòng
phát triển tiếp theo; không chấp nhận bất kỳ phương án nào đổi mã địa phương hàng loạt, ánh
xạ tự động không người duyệt, hay xóa cứng lịch sử ánh xạ. Việc còn thiếu có chủ đích: nội
dung bộ mã thật của từng bệnh viện và giấy phép bộ mã quốc tế, chờ quyết định và dữ liệu thật
khi triển khai sản xuất.

## 10. Nguồn tham khảo

### Hạng A — cơ quan nhà nước, dịch vụ quốc gia, chuẩn công khai

- NHS England, máy chủ thuật ngữ quốc gia: https://digital.nhs.uk/services/terminology-server
- NHS England, cách dùng máy chủ thuật ngữ, công cụ Snapper:Map:
  https://digital.nhs.uk/services/terminology-server/how-to-use-the-terminology-server
- HL7 FHIR, dịch vụ thuật ngữ CodeSystem, ValueSet, ConceptMap:
  https://hl7.org/fhir/6.0.0-ballot4/terminology-service.html
- Quyết định 7603/QĐ-BYT ban hành bộ mã danh mục dùng chung phiên bản số 6:
  https://www.benhvien103.vn/vanban/9._Quyet_dinh_mo_tuong_duong_7603.pdf
- Công văn triển khai Thông tư 06/2026/TT-BYT về mã hóa bệnh tật theo ICD-10:
  https://kcb.vn/upload/2005611/20260605/CV_chi_dao_trien_khai_Thong_tu_06_ve_danh_muc_ma_benh_theo_ICD10_nga_y_2_6_2026_signed_a5f70.pdf

### Hạng B — tài liệu hãng công khai và phân tích kỹ thuật, pháp lý thứ cấp

- Quyết định 3176/QĐ-BYT về chuẩn dữ liệu đầu ra khám bệnh, chữa bệnh:
  https://LuatVietnam.vn/y-te/quyet-dinh-3176-qd-byt-2024-sua-doi-quyet-dinh-4750-qd-byt-sua-doi-quy-dinh-chuan-du-lieu-dau-ra-370146-d1.html
- Thông tư 54/2017/TT-BYT về bộ tiêu chí ứng dụng công nghệ thông tin:
  https://vnras.com/thong-tu-54-2017-tt-byt-ban-hanh-bo-tieu-chi-ung-dung-cong-nghe-thong-tin/
- InterSystems, tích hợp bộ mã hóa lâm sàng với TrakCare:
  https://www.intersystems.com/uk/intersystems-integrates-advanced-3m-medicode360-clinical-encoder-with-intersystems-trakcare-to-facilitate-clinical-coding/
- Phân tích ánh xạ dữ liệu Epic, Oracle Health, MEDITECH:
  https://langate.com/service/ehr-data-mapping-pointclickcare-epic-oracle-health/
- FPT IS, hệ thống quản lý bệnh viện FPT.eHospital: https://fpt-is.com/en/ehospital-2-0/
- VNPT, phần mềm quản lý bệnh viện VNPT HIS:
  https://vnpt.vn/tu-van/vnpt-his-%E2%80%9Cbenh-vien-thong-minh%E2%80%9D-thoi-4-0.html

### Hạng C — trang giới thiệu thương mại và triển khai địa phương

- Sở Y tế Hà Tĩnh, liên thông giám định bảo hiểm y tế và chuẩn hóa danh mục dùng chung:
  https://soyte.hatinh.gov.vn/tin-tuc-su-kien/tin-trong-nganh/day-nhanh-tien-do-ung-dung-cong-nghe-thong-tin-trong-trien-k.html
- Phân tích mã hóa tự động tích hợp Epic, Oracle Health, MEDITECH:
  https://mediqcode.com/blog/autonomous-coding-ehr-integration
- Tổng hợp chuyển đổi số y tế, Luật Khám bệnh, chữa bệnh 2023 và Thông tư 13/2025/TT-BYT:
  https://vbpo.com.vn/chuyen-doi-so-trong-y-te/
