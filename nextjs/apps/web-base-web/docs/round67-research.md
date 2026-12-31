# Nghiên cứu vòng 67 — web-base-web: hiệu năng danh mục lớn và tìm kiếm không dấu phía máy chủ

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 67 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cấu hình vận hành, không chạm dữ liệu danh mục thật và không tự ý tạo chỉ mục
> (index) hay đổi quy tắc đối chiếu chuỗi (collation) trên cơ sở dữ liệu đang chạy.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: người dùng, cơ sở, ứng dụng, từ điển, cấu hình toàn cục, danh mục thuốc, danh mục thu phí, chẩn đoán |
| Nền mã nguồn | `8bf70d5c7` |
| Nhánh nghiên cứu | `dot-r67-baseweb-research` (worktree `~/workspace/wt-r67-research`) |
| Chủ đề vòng này | Hợp đồng tìm kiếm phía máy chủ cho danh mục lớn: chuẩn hóa không dấu tiếng Việt, xếp hạng kết quả, phân trang ổn định, chỉ mục và ngân sách hiệu năng đo được |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng trước: vòng 54 và vòng 58 khảo sát quản trị danh mục, phân
quyền nói chung; vòng 60 bàn bố cục, mật độ bảng, tìm kiếm và kiểm toán ở mức giao diện;
vòng 61 là nhập/xuất Excel an toàn; vòng 62 là rà soát, chứng nhận quyền định kỳ và xung đột
tách nhiệm vụ; vòng 63 là sao lưu, khôi phục cấu hình; vòng 64 là bảng ánh xạ mã địa phương
sang mã chuẩn dùng chung; vòng 65 là phê duyệt hai người và thông báo thay đổi nhạy cảm;
vòng 66 không có tài liệu nghiên cứu riêng. Vòng 67 đi sâu vào một câu hỏi kỹ thuật mà các
vòng trên chưa khóa: khi danh mục có hàng chục nghìn dòng, tìm kiếm không dấu phải chạy ở
đâu, chuẩn hóa thế nào, xếp hạng ra sao và đo bằng ngân sách nào thì mới gọi là đạt.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — tài liệu chính thức của nhà cung cấp, tổ chức tiêu chuẩn hoặc cơ quan nhà
  nước: Epic, Oracle Health, MEDITECH, InterSystems TrakCare, NHS England, HL7 FHIR,
  Microsoft Learn và văn bản pháp luật Việt Nam. Dùng để khẳng định năng lực, hợp đồng giao
  diện lập trình và nghĩa vụ pháp lý.
- **Hạng B** — hướng dẫn thiết kế của cơ quan công quyền và bệnh viện đang vận hành hệ
  thống thật (GOV.UK, Home Office, Johns Hopkins Medicine). Dùng cho mẫu tương tác, không
  dùng để khẳng định hiệu năng của nhà cung cấp.
- **Hạng C** — bài phân tích, so sánh của bên thứ ba (VNPT, Viettel, FPT qua nguồn thứ cấp
  khi trang chính thức không công bố chi tiết kỹ thuật; bài kỹ thuật về đối chiếu chuỗi).
  Chỉ dùng làm gợi ý kiểm chứng, không kết luận thay cho đo thực tế trên hệ thống của mình.

Giới hạn trung thực: các nhà cung cấp lớn không công bố thuật toán xếp hạng hay độ trễ tìm
kiếm danh mục nội bộ, nên tài liệu này không bịa số liệu của họ. Mọi ngưỡng mili giây nêu ở
mục 7 là ngân sách nội bộ đề xuất cho OpenHIS, phải đo lại trên dữ liệu và máy chủ thật
trước khi cam kết với bệnh viện. Pháp luật Việt Nam cũng không quy định độ trễ tìm kiếm;
phần pháp lý ở mục 4 chỉ khóa các nghĩa vụ mà thiết kế tìm kiếm phải tôn trọng.

## 2. Hiện trạng cổng và khoảng trống thật

Đối chiếu mã nguồn tại nền `8bf70d5c7` cho thấy tìm kiếm danh mục đang ở ba trạng thái khác
nhau, chưa có một hợp đồng chung:

1. **Danh mục chẩn đoán đã phân trang phía máy chủ nhưng lọc trong bộ nhớ tầng trung gian
   (BFF).** Tuyến `GET /api/danh-muc/chan-doan` ghi rõ danh mục thật có 37.781 dòng, tầng
   trung gian giữ toàn bộ danh sách trong bộ nhớ đệm tối đa 60 giây, lọc theo từ khóa rồi
   mới phân trang; mặc định 15 dòng mỗi trang, tối đa 100 dòng, từ khóa tối đa 200 ký tự.
   Cách này đúng hướng (trình duyệt không nhận toàn bộ danh sách) nhưng mỗi lần đệm hết hạn
   lại phải nạp và quét toàn bộ 37.781 dòng, và chi phí tăng tuyến tính theo kích thước
   danh mục.
2. **Một số danh mục dữ liệu cơ bản vẫn lọc phía trình duyệt.** `CatalogClient` nạp toàn bộ
   dòng về rồi lọc bằng phép chứa chuỗi thường hóa chữ thường trên các khóa tìm kiếm, cắt
   trang bằng `slice`. Với danh mục nhỏ thì tiện, nhưng danh mục thuốc và thu phí ở bệnh
   viện thật có thể lên hàng chục nghìn dòng: tải nặng, máy yếu ở khoa phòng bị giật, và
   phép chứa chuỗi không tự bỏ dấu nên gõ không dấu có thể không khớp nếu khóa tìm kiếm
   chưa được gắn sẵn bản không dấu.
3. **Tìm không dấu hiện là giải pháp cục bộ từng màn hình.** Dạng bào chế và cách dùng thuốc
   gắn thêm trường `searchText` không dấu để trình duyệt so khớp ("vien nen" ra "Viên nén");
   bảng dữ liệu khách hàng tự chuẩn hóa bằng phân rã Unicode (NFD) và xử lý riêng đ/Đ. Mỗi
   nơi một cách, chưa có quy tắc chuẩn hóa dùng chung, chưa có xếp hạng kết quả và chưa có
   bộ ca kiểm thử chuẩn cho tiếng Việt.

Khoảng trống cốt lõi: chưa có hợp đồng tìm kiếm phía máy chủ thống nhất gồm chuẩn hóa không
dấu, thứ tự ưu tiên khớp mã trước khớp tên, phân trang ổn định khi dữ liệu thay đổi, giới
hạn tải trọng và ngân sách độ trễ. Đây là việc của vòng 67.

## 3. Đối chiếu sản phẩm thật tương tự

| Hệ thống | Bằng chứng công khai | Bài học rút ra cho web-base-web |
| --- | --- | --- |
| Epic | Tài liệu giao diện FHIR chính thức; bệnh viện dùng Epic mô tả ô tìm kiếm trong hồ sơ và danh sách ưu tiên (preference list), bộ lệnh mẫu (SmartSet) để rút ngắn đường tới mục hay dùng | Tìm kiếm phải đi kèm đường tắt tới mục thường dùng, nhưng danh mục nền vẫn cần tìm toàn cục nhanh; không thay tìm kiếm bằng danh sách yêu thích |
| Oracle Health (Millennium) | Tài liệu chính thức: tập mã (code set) 200 là toàn bộ danh mục y lệnh do khách hàng định nghĩa, rất lớn và tùy biến cao; giao diện FHIR giới hạn số dòng mỗi trang bằng `_count` (mặc định 50, tối đa 200 ở tài nguyên quan sát) và khuyên tìm theo mã, ngày | Danh mục y lệnh, thuốc, thu phí mặc định là lớn; máy chủ phải tự giới hạn trang, không tin phía trình duyệt; tìm theo mã là đường nhanh nhất và phải được ưu tiên |
| MEDITECH Expanse | Trang chính thức quảng bá tìm kiếm trên dữ liệu có cấu trúc và không cấu trúc "trong vài giây", nền tảng đám mây mở rộng được | Kỳ vọng thị trường là tìm kiếm gần như tức thời; nhưng đây là tuyên bố tiếp thị hạng A về năng lực, không phải số đo — OpenHIS phải tự đặt và tự đo ngân sách của mình |
| InterSystems TrakCare | Trợ lý TrakCare (TrakCare Assistant) tìm kiếm theo văn bản để bỏ qua menu truyền thống, nhà cung cấp tuyên bố giảm tới 66 phần trăm thời gian tương tác trong thử nghiệm nội bộ; nền dữ liệu IRIS nhấn mạnh hiệu năng, độ tin cậy, khả năng mở rộng | Tìm kiếm là lối đi chính, không phải tính năng phụ; số 66 phần trăm là thử nghiệm nội bộ của nhà cung cấp nên chỉ tham khảo hướng, không lấy làm cam kết |
| NHS England | Yêu cầu tìm và chọn thuật ngữ SNOMED CT: bắt buộc tối thiểu 3 ký tự vì bộ thuật ngữ có hơn 2,7 triệu thuật ngữ, tìm 1–2 ký tự cho kết quả khó đoán và gây tải nặng; tìm không phụ thuộc thứ tự từ; mặc định xếp theo độ dài thuật ngữ tăng dần | Ba quy tắc đáng học: ngưỡng ký tự tối thiểu để bảo vệ hiệu năng, khớp không phụ thuộc thứ tự từ, và xếp hạng có chủ đích thay vì chỉ theo bảng chữ cái |
| HL7 FHIR | Chuẩn tìm kiếm: `_count` là số tài nguyên mỗi trang, máy chủ không được trả nhiều hơn yêu cầu, trang tiếp theo đi theo liên kết `next` mờ (opaque) do máy chủ cấp; hướng dẫn danh mục y lệnh của HL7 yêu cầu phân trang vì danh mục thường cồng kềnh | Hợp đồng phân trang phía máy chủ là chuẩn ngành: giới hạn trang cứng, liên kết trang do máy chủ quản lý, phía trình duyệt không tự chế tham số trang sâu |
| VNPT, Viettel, FPT | VNPT HIS và FPT.eHospital công bố bao phủ đầy đủ phân hệ khám chữa bệnh, dược, viện phí, bảo hiểm y tế và tuân thủ tiêu chí của Bộ Y tế; Viettel HIS được mô tả qua nguồn thứ cấp là kiến trúc web, vi dịch vụ, đám mây lai | Đối thủ trong nước cạnh tranh bằng độ phủ nghiệp vụ và khả năng triển khai, ít công bố chi tiết hiệu năng tìm kiếm; đây là khoảng trống để OpenHIS tạo khác biệt đo được, đồng thời không được suy diễn tính năng của họ từ bài giới thiệu |

Điểm chung của các hệ thống trưởng thành: tìm kiếm chạy phía máy chủ trên chỉ mục, kết quả
được giới hạn trang cứng, mã định danh là đường tìm nhanh nhất, và phạm vi tìm luôn bị khóa
bởi quyền của người dùng trước khi xếp hạng — kết quả người dùng không có quyền xem không
được xuất hiện, kể cả trong gợi ý.

## 4. Pháp lý và quy định Việt Nam liên quan

- **Thông tư 13/2025/TT-BYT** về hồ sơ bệnh án điện tử yêu cầu sẵn sàng phục hồi, truy xuất
  thông tin khi cần cho điều trị, kiểm tra, thanh tra, nghiên cứu và quản lý y tế. Tìm kiếm
  danh mục chậm hoặc không tìm thấy mã đúng làm chậm chính khâu lập hồ sơ, nên hiệu năng
  tìm kiếm là một phần của khả năng truy xuất, dù thông tư không đặt ngưỡng mili giây.
- **Luật Khám bệnh, chữa bệnh 2023** và hệ thống danh mục dùng chung của Bộ Y tế, Bảo hiểm
  xã hội Việt Nam: mã thuốc, dịch vụ kỹ thuật, chẩn đoán phải khớp danh mục chuẩn khi liên
  thông và giám định bảo hiểm y tế. Tìm kiếm phải trả đúng mã chuẩn, hiển thị tên có dấu
  đầy đủ; bản không dấu chỉ là khóa so khớp nội bộ, không bao giờ thay thế tên hiển thị
  hay mã gửi đi.
- **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân: tình trạng sức khỏe trong hồ sơ
  bệnh án là dữ liệu cá nhân nhạy cảm. Từ khóa tìm kiếm danh mục tuy thường không chứa dữ
  liệu người bệnh, nhưng nhật ký tìm kiếm vẫn phải tránh ghi nội dung nhạy cảm, phải giới
  hạn thời gian lưu và chỉ phục vụ cải thiện danh mục, đồng nghĩa và xếp hạng.
- **Thông tư 54/2017/TT-BYT** về tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh,
  chữa bệnh là khung đánh giá mức độ số hóa mà VNPT, FPT cùng viện dẫn; lưu ý một phần liên
  quan bệnh án điện tử đã được Thông tư 13/2025/TT-BYT thay thế, nên khi viện dẫn phải ghi
  đúng phạm vi còn hiệu lực, không khẳng định toàn bộ thông tư còn nguyên giá trị.

Kết luận pháp lý tự quyết, ghi lại để không hỏi lại: không văn bản nào bắt buộc thuật toán
tìm kiếm cụ thể, vì vậy đội ngũ được tự chọn chuẩn hóa không dấu và ngân sách hiệu năng,
miễn là tên hiển thị giữ dấu đầy đủ, mã chuẩn không bị biến đổi, quyền truy cập khóa trước
khi tìm, và nhật ký từ khóa không chứa dữ liệu cá nhân nhạy cảm.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Chuẩn hóa không dấu dùng chung một quy tắc

Một hàm chuẩn hóa duy nhất phía máy chủ, áp dụng giống hệt cho từ khóa và cho khóa tìm kiếm
của từng dòng danh mục:

1. Phân rã Unicode dạng NFD, loại bỏ dấu kết hợp (combining marks) gồm dấu thanh và dấu
   mũ, dấu móc, dấu trăng.
2. Chuyển đ thành d và Đ thành D bằng quy tắc riêng, vì đ không phân rã theo NFD.
3. Thường hóa chữ, gộp khoảng trắng thừa, cắt khoảng trắng hai đầu; giữ nguyên chữ số và
   dấu gạch, dấu chấm trong mã (ví dụ mã chẩn đoán dạng chữ-số-chấm-số).
4. Không sửa dữ liệu gốc: tên hiển thị và mã chuẩn giữ nguyên có dấu; khóa không dấu là
   cột suy ra (computed) hoặc trường chỉ mục riêng, tái tạo được từ dữ liệu gốc.

Ca kiểm thử chuẩn tối thiểu: "dau" khớp "Đau", "duong" khớp "Đường", "vien nen" khớp
"Viên nén", "kham benh" khớp "Khám bệnh", gõ có dấu "đau" vẫn khớp "Đau", và hai tên chỉ
khác nhau ở dấu thanh vẫn phân biệt được khi người dùng gõ đủ dấu nhờ điểm ưu tiên khớp
chính xác ở mục 5.2.

Cảnh báo kỹ thuật phải kiểm chứng trên máy chủ thật trước khi áp dụng: quy tắc đối chiếu
chuỗi không phân biệt dấu của SQL Server mang tên tiếng Việt chưa chắc đã gộp các nguyên âm
có dấu thành chữ gốc, vì trong tiếng Việt các nguyên âm có dấu được coi là chữ cái riêng;
nguồn hạng C cho thấy `Vietnamese_100_CI_AI` không tìm thấy dạng không dấu trong khi
`Latin1_General_100_CI_AI` thì có. Vì vậy không đổi collation của cột tên gốc theo cảm
tính; phương án an toàn là cột khóa tìm kiếm không dấu riêng có chỉ mục, kiểm chứng bằng
bộ ca tiếng Việt ở trên trên đúng phiên bản SQL Server của bệnh viện. Việc chuyển cột tên
sang nvarchar vẫn là quyết định di trú riêng đã ghi ở các vòng trước, không gộp vào vòng
này.

### 5.2. Xếp hạng kết quả có chủ đích

Thứ tự ưu tiên giảm dần, ổn định và giải thích được:

1. Khớp chính xác mã (không phân biệt hoa thường).
2. Mã bắt đầu bằng từ khóa.
3. Tên có dấu khớp chính xác cụm từ khóa có dấu.
4. Mọi từ trong từ khóa đều là tiền tố của một từ trong tên không dấu, không phụ thuộc
   thứ tự từ (học từ yêu cầu SNOMED CT của NHS England).
5. Tên không dấu chứa cụm từ khóa như một chuỗi con.
6. Hòa điểm thì xếp theo độ dài tên tăng dần, rồi mã tăng dần làm khóa phá hòa duy nhất để
   phân trang không lặp hay sót dòng.

Không dùng xếp hạng mờ (fuzzy) kiểu sửa lỗi chính tả trong giai đoạn đầu: với danh mục
thuốc và thu phí, gợi ý sai một chữ có thể dẫn tới chọn nhầm mã; chỉ mở khi có dữ liệu đo
cho thấy người dùng thật sự cần và có ngưỡng tương đồng chặt.

### 5.3. Hợp đồng giao diện lập trình phía máy chủ

- Tham số: `keyword` tối đa 200 ký tự như hiện tại, `page` từ 1, `pageSize` mặc định 15,
  tối đa 100 và máy chủ tự cắt xuống trần thay vì tin phía trình duyệt, đúng tinh thần
  `_count` của HL7 FHIR và giới hạn trang của Oracle Health.
- Ngưỡng kích hoạt: tìm theo mã từ 1 ký tự; tìm theo tên từ 2 ký tự trở lên (tiếng Việt
  nhiều từ hai chữ, ngưỡng 3 ký tự của NHS dành cho 2,7 triệu thuật ngữ là quá chặt cho
  danh mục bệnh viện), phía trình duyệt chờ 250 mili giây sau lần gõ cuối và hủy yêu cầu
  cũ khi có yêu cầu mới, không để kết quả cũ ghi đè kết quả mới.
- Phản hồi gồm dòng của trang hiện tại, tổng số khớp, trang hiện tại và kích thước trang;
  tổng số phải là số đếm thật trong cùng điều kiện lọc và phạm vi quyền, không ước lượng
  khi giao diện đang hiển thị "trang x trên y".
- Phạm vi quyền và cơ sở khóa trước khi tìm và trước khi đếm: người dùng chỉ thấy, và tổng
  số chỉ đếm, các dòng thuộc phạm vi được phép.
- Ký tự đại diện của người dùng (`%`, `_`, `[`) phải được thoát (escape) để không biến
  thành mẫu tìm kiếm ngoài ý muốn; từ khóa rỗng trả trang đầu theo thứ tự mặc định thay vì
  quét toàn bộ rồi trả hết.
- Trang sâu: khi danh mục vượt 100.000 dòng hoặc người dùng thường xuyên lật quá trang 100,
  chuyển sang phân trang theo khóa (keyset/cursor) dựa trên khóa phá hòa ở mục 5.2 thay vì
  bỏ qua số dòng tăng dần; liên kết trang do máy chủ cấp như FHIR, phía trình duyệt không
  tự chế con trỏ.

### 5.4. Chỉ mục và bộ nhớ đệm

- Chỉ mục trên cột khóa tìm kiếm không dấu kết hợp mã và phạm vi cơ sở, để khớp tiền tố và
  khớp mã đi theo chỉ mục thay vì quét toàn bảng; khớp chuỗi con ở giữa tên là đường đắt
  nhất, chỉ chạy khi các mức ưu tiên cao hơn không đủ kết quả hoặc có chỉ mục toàn văn
  (full-text) đã kiểm chứng với tiếng Việt.
- Bộ nhớ đệm danh mục ở tầng trung gian (hiện 60 giây cho chẩn đoán) chỉ là giải pháp tạm;
  khi đã có chỉ mục phía cơ sở dữ liệu, bỏ đệm toàn danh sách, thay bằng đệm trang kết quả
  theo từ khóa đã chuẩn hóa kèm phiên bản danh mục, và hủy đệm ngay khi danh mục thay đổi
  để không trả mã đã ngừng dùng.
- Mọi thay đổi chỉ mục, cột suy ra hay collation đều là thay đổi cơ sở dữ liệu phải qua
  quy trình phê duyệt, sao lưu và kiểm chứng riêng; vòng nghiên cứu này không tự thực hiện.

### 5.5. Giao diện mẫu 3

Giữ nguyên mẫu 3: thanh trên `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình
trên nền trắng, một màu xanh duy nhất cho điểm nhấn, bảng và chữ là chính, không thẻ nhiều
màu, không hiệu ứng chuyển màu. Ô tìm kiếm ghi rõ "Tìm theo mã hoặc tên, gõ không dấu vẫn
khớp tên có dấu"; kết quả hiển thị tên có dấu đầy đủ kèm mã; trạng thái đang tìm, không có
kết quả và lỗi tải phân biệt bằng chữ, không dựa riêng vào màu; số lượng kết quả được thông
báo cho trình đọc màn hình; toàn bộ thao tác dùng được bằng bàn phím và tiêu điểm không bị
mất khi trang kết quả thay đổi. Không thêm thanh bên lọc, không thu hẹp nội dung vào giữa
màn hình vì lý do tìm kiếm.

## 6. Mẫu áp dụng và mẫu loại bỏ

### 6.1. Áp dụng

- Tìm kiếm phía máy chủ có giới hạn trang cứng như HL7 FHIR và Oracle Health.
- Ngưỡng ký tự tối thiểu, khớp không phụ thuộc thứ tự từ và xếp hạng có chủ đích như yêu
  cầu SNOMED CT của NHS England, điều chỉnh ngưỡng cho tiếng Việt.
- Khóa phạm vi quyền trước khi tìm và đếm như nguyên tắc tìm kiếm theo quyền của các hệ
  thống lớn.
- Đường tắt mục thường dùng như danh sách ưu tiên của Epic và tìm kiếm theo văn bản của
  TrakCare, nhưng chỉ bổ trợ, không thay tìm kiếm toàn danh mục.
- Chuẩn hóa không dấu một quy tắc dùng chung, có bộ ca kiểm thử tiếng Việt, tên hiển thị
  giữ dấu đầy đủ.

### 6.2. Loại bỏ

- Nạp toàn bộ danh mục về trình duyệt rồi lọc và cắt trang phía trình duyệt cho danh mục
  lớn.
- Quét toàn bảng trong bộ nhớ tầng trung gian như giải pháp lâu dài cho danh mục hàng chục
  nghìn dòng.
- Đổi collation cột tên gốc theo tên gọi nghe hợp lý mà chưa kiểm chứng bằng ca tiếng Việt
  trên máy chủ thật.
- Xếp hạng mờ sửa lỗi chính tả cho danh mục thuốc, thu phí khi chưa có dữ liệu đo và ngưỡng
  an toàn.
- Ghi nhật ký từ khóa kèm dữ liệu cá nhân nhạy cảm, hoặc dùng nhật ký tìm kiếm ngoài mục
  đích cải thiện danh mục.
- Thêm thanh bên, thẻ nhiều màu hay thu hẹp nội dung để "làm đẹp" màn hình tìm kiếm, trái
  mẫu 3 đã chốt.

## 7. Đề xuất ưu tiên đo được

### P0 — hợp đồng tìm kiếm phía máy chủ, làm trước

- Một hàm chuẩn hóa không dấu dùng chung phía máy chủ, đạt 100 phần trăm bộ ca chuẩn ở
  mục 5.1 gồm đ/Đ, dấu thanh, dấu mũ, dấu móc và mã có dấu chấm, dấu gạch.
- Mọi danh mục từ 5.000 dòng trở lên chuyển sang tìm và phân trang phía máy chủ; trình
  duyệt không nhận quá 100 dòng và không quá 50 KiB dữ liệu cho một trang kết quả.
- Xếp hạng theo sáu mức ở mục 5.2; kiểm thử tự động chứng minh khớp mã đứng trước khớp tên
  và thứ tự không đổi giữa hai lần gọi cùng điều kiện.
- Ngân sách độ trễ trên dữ liệu kiểm thử 100.000 dòng: phân vị 95 (p95) của một lần tìm
  theo mã và theo tiền tố tên không quá 300 mili giây tính từ máy chủ ứng dụng tới khi có
  trang kết quả, đo tối thiểu 200 lần gọi sau khi làm nóng.
- Phạm vi quyền khóa trước khi tìm và đếm; kiểm thử chứng minh tổng số không lộ số dòng
  ngoài phạm vi.

### P1 — hiệu năng và trải nghiệm gõ tìm

- Chỉ mục khóa tìm kiếm không dấu cho các danh mục lớn; kế hoạch thực thi truy vấn khớp mã
  và khớp tiền tố không còn quét toàn bảng trên dữ liệu 100.000 dòng.
- Chờ 250 mili giây sau lần gõ cuối, hủy yêu cầu cũ, kết quả cũ không ghi đè kết quả mới;
  kiểm thử bằng cách gõ nhanh liên tục và xác nhận chỉ kết quả của từ khóa cuối hiển thị.
- Bỏ đệm toàn danh sách 60 giây ở tầng trung gian cho chẩn đoán sau khi có chỉ mục; mã vừa
  ngừng dùng không còn xuất hiện trong kết quả tìm ngay sau khi thay đổi được lưu.
- Nhật ký từ khóa đã loại bỏ dữ liệu cá nhân nhạy cảm, có thời hạn lưu ghi rõ, và báo cáo
  từ khóa không có kết quả được rà soát hằng tháng để bổ sung đồng nghĩa.

### P2 — mở rộng sau khi P0 và P1 ổn định

- Phân trang theo khóa cho danh mục trên 100.000 dòng; lật tới trang tương đương 1.000
  không chậm hơn hai lần trang đầu theo p95.
- Gợi ý mục thường dùng theo khoa phòng như danh sách ưu tiên của Epic, đo bằng tỉ lệ chọn
  từ gợi ý và không làm giảm độ chính xác chọn mã.
- Cân nhắc tìm mờ có ngưỡng tương đồng chặt chỉ khi báo cáo từ khóa không kết quả cho thấy
  nhu cầu thật, kèm kiểm thử an toàn chọn nhầm mã thuốc, thu phí bằng 0 ca trong bộ kiểm
  thử hồi quy.

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- Chuẩn hóa không dấu làm tăng số kết quả khớp (nhiều tên chỉ khác dấu thanh); xếp hạng ưu
  tiên khớp có dấu chính xác là biện pháp giảm nhiễu bắt buộc, không phải tùy chọn.
- Cột khóa tìm kiếm và chỉ mục làm tăng dung lượng và chi phí ghi; phải đo trên bản sao dữ
  liệu thật trước khi áp dụng cho từng danh mục.
- Số liệu của nhà cung cấp trong mục 3 là tuyên bố năng lực hoặc thử nghiệm nội bộ của họ,
  không phải cam kết cho OpenHIS; ngân sách ở mục 7 phải được đo lại trên hạ tầng bệnh viện.
- Vòng 67 không sửa mã nguồn, không tạo chỉ mục, không đổi collation, không di trú cột tên
  sang nvarchar, không nạp dữ liệu danh mục thật và không kết luận thay cho kiểm thử hiệu
  năng trên máy chủ thật.

## 9. Phê duyệt cấu trúc của senior

Senior tự duyệt cấu trúc sau, ghi lại để các vòng thực thi không phải hỏi lại: tìm kiếm danh
mục lớn chạy phía máy chủ trên khóa không dấu dùng chung một quy tắc; mã khớp trước tên;
phân trang giới hạn cứng 100 dòng và ổn định bằng khóa phá hòa; phạm vi quyền khóa trước
khi tìm và đếm; giao diện giữ nguyên mẫu 3 toàn màn hình, trắng trong, một màu xanh
`#003087`, không thanh bên; tên hiển thị luôn có dấu đầy đủ, bản không dấu chỉ là khóa so
khớp nội bộ. Thứ tự thực thi là P0 rồi P1 rồi P2, mỗi mức chỉ coi là xong khi số đo tương
ứng đạt trên dữ liệu kiểm thử đã nêu, không tuyên bố hoàn thành bằng cảm nhận nhanh chậm.

## 10. Nguồn tham khảo

### Hạng A — chính thức

- Epic, giao diện FHIR: https://open.epic.com/Interface/FHIR
- Oracle Health, mã độc quyền và tập mã danh mục y lệnh:
  https://docs.oracle.com/en/industries/health/millennium-platform-apis/mfrap/proprietary.html
- Oracle Health, giới hạn trang `_count` ở tài nguyên quan sát:
  https://docs.oracle.com/en/industries/health/millennium-platform-apis/mfrap/op-observation-get.html
- MEDITECH Expanse: https://ehr.meditech.com/ehr-solutions/meditech-expanse
- InterSystems TrakCare: https://www.intersystems.com/products/trakcare/
- InterSystems, trợ lý tìm kiếm TrakCare Assistant:
  https://www.intersystems.com/uk/news/reimagine-clinician-workflow-trakcare-assistant/
- NHS England, yêu cầu tìm và chọn thuật ngữ SNOMED CT:
  https://nhsengland.kahootz.com/t_c_home/view?objectId=50805008
- HL7 FHIR R4, chuẩn tìm kiếm và phân trang: http://hl7.org/fhir/R4//search.html
- HL7, hướng dẫn danh mục y lệnh và phân trang danh mục:
  https://build.fhir.org/ig/HL7/fhir-order-catalog/interactions.html
- Microsoft Learn, tên collation Windows và độ nhạy dấu:
  https://learn.microsoft.com/he-il/sql/t-sql/statements/windows-collation-name-transact-sql?view=sql-server-linux-ver16
- Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử (bản sao văn bản):
  https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf
- Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân:
  https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Nghi-dinh-13-2023-ND-CP-bao-ve-du-lieu-ca-nhan-465185.aspx
- VNPT, hệ sinh thái y tế số và VNPT HIS: https://vnptit.vn/en/products/health
- FPT.eHospital 2.0+, tài liệu giới thiệu chính thức:
  https://cdn.fpt-is.com/en/sites/3/FPT.eHospital-Brochure-ENG-10.5.2024-view-1716880506.pdf

### Hạng B — hướng dẫn thiết kế và bệnh viện vận hành thật

- Home Office, mẫu chọn từ danh sách dài:
  https://design.homeoffice.gov.uk/design-system/patterns/help-users-to/long-lists
- GOV.UK, gợi ý tìm kiếm tự động:
  https://docs.publishing.service.gov.uk/repos/govuk-design-guide/components/search-autocomplete.html
- Johns Hopkins Medicine, mẹo tìm kiếm trong Epic:
  https://www.hopkinsmedicine.org/news/articles/2019/08/epic-shortcuts-experts-share-their-favorite-tips

### Hạng C — phân tích thứ cấp, chỉ để gợi ý kiểm chứng

- Tìm kiếm không phân biệt dấu trên các hệ quản trị cơ sở dữ liệu, gồm cảnh báo về
  collation tiếng Việt: https://dbabrain.dev/en/articles/search-without-accents-database-or-elasticsearch/
- Giới thiệu Viettel Digital Hospital qua tạp chí ngành:
  https://dientuungdung.vn/viettel-digital-hospital-chuyen-doi-so-toan-dien-cho-nganh-y-te-8594.html
