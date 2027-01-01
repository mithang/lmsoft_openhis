# Nghiên cứu vòng 13 — web-mrqc: quản trị ký xác nhận điện tử, chữ ký số, đồng ký, ủy quyền ký và giá trị pháp lý của hồ sơ bệnh án điện tử

- Nền: `a1fc4d1b2`; nhánh `dot-mrqc-r13-research`; worktree `~/workspace/wt-mrqc-r13-research`.
- Phạm vi vòng này: chỉ tài liệu nghiên cứu này và guard test đi kèm. Không sửa mã nguồn, không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không merge, không push, không chạm HO71.
- Ngày nghiên cứu: 01/01/2027 (giờ Việt Nam).
- Quy trình: Planning → Review → Development → Testing → Review → Publishing (commit trên nhánh, không merge/push).

## 1. Quan hệ với vòng 1 tới vòng 12 và lý do chọn chủ đề

Mười hai vòng trước đã bao phủ: chất lượng hồ sơ và sổ thiếu sót (vòng 1); đo lường, bổ sung muộn và thời hạn lưu trữ (vòng 2); phân tầng rủi ro và lấy mẫu (vòng 3); kiểm tra đồng thời trước xuất viện/thanh toán (vòng 4); vòng đời bộ tiêu chí và kháng nghị (vòng 5); nguyên nhân gốc và hành động khắc phục (vòng 6); quản trị truy cập và nhật ký kiểm toán (vòng 7); chỉ số cấp khoa/bệnh viện (vòng 8); đào tạo và hiệu chuẩn người chấm (vòng 9); toàn vẹn định danh và đối soát liên thông (vòng 10); mã hóa ICD-10 và sẵn sàng DRG (vòng 11); trí tuệ nhân tạo hỗ trợ kiểm tra (vòng 12). Vòng 13 không lặp lại mười hai chủ đề đó: vòng này chỉ xét một câu hỏi pháp lý-vận hành riêng — ai được ký xác nhận nội dung nào trong hồ sơ bệnh án điện tử, bằng hình thức nào, đồng ký và ủy quyền ra sao, chứng thư hết hạn/bị thu hồi thì xử lý thế nào, và làm sao chứng minh được chữ ký còn nguyên vẹn sau nhiều năm lưu trữ. Vòng 2 đã nói bổ sung muộn và vòng 7 đã nói nhật ký truy cập; vòng 13 không nhắc lại hai nội dung đó ngoài điểm giao nhau tối thiểu là chữ ký phải gắn với đúng phiên bản nội dung đã ký.

## 2. Đặt vấn đề: năm rủi ro làm mất giá trị pháp lý của hồ sơ

1. **Ký thay, ký hộ và dùng chung chứng thư**: một người dùng khóa bí mật/USB token của người khác, hoặc tài khoản ký số từ xa bị chia sẻ, khiến chữ ký không còn xác định đúng chủ thể ký; khi tranh chấp, bệnh viện không chứng minh được ai chịu trách nhiệm nội dung.
2. **Ký hàng loạt không đọc nội dung**: ký duyệt theo lô hàng trăm biểu mẫu trong một thao tác biến chữ ký thành thủ tục hình thức; nội dung chưa hoàn chỉnh vẫn được ký, lỗi chuyên môn bị "đóng dấu" hợp lệ.
3. **Đồng ký sai thẩm quyền và ủy quyền miệng**: học viên, bác sĩ đang đào tạo hoặc điều dưỡng ký thay bác sĩ phụ trách; ủy quyền khi nghỉ phép không có văn bản, không có thời hạn, không thu hồi được, dẫn tới chữ ký ngoài phạm vi hành nghề.
4. **Chứng thư hết hạn, bị thu hồi hoặc người ký đã nghỉ việc**: nếu hệ thống không lưu bằng chứng kiểm tra trạng thái chứng thư tại thời điểm ký và dấu thời gian tin cậy, nhiều năm sau không kiểm chứng lại được chữ ký có hợp lệ lúc ký hay không.
5. **Sửa nội dung sau khi ký mà chữ ký vẫn hiển thị hợp lệ**: nội dung bị sửa ở tầng cơ sở dữ liệu hoặc biểu mẫu được kết xuất lại khác bản đã ký, nhưng giao diện vẫn hiện dấu "đã ký" — đây là rủi ro toàn vẹn nghiêm trọng nhất vì nó tạo cảm giác an toàn giả.

Nguyên tắc xuyên suốt của vòng này: **chữ ký xác nhận điện tử phải xác định đúng người, gắn duy nhất với đúng phiên bản nội dung, kiểm chứng lại được sau nhiều năm, và không ai ký thay người chịu trách nhiệm chuyên môn**.

## 3. Sản phẩm tương tự trên thế giới

### 3.1 Epic và Oracle Health: người soạn nháp không ký, người chịu trách nhiệm mới ký

Tài liệu thứ cấp về Epic cho thấy luồng bổ sung (addendum) được soạn, chấp nhận, ký và chuyển đồng ký khi cần; nhật ký kiểm toán tách lớp truy cập, lớp hành động và lịch sử phiên bản ghi chú, phân biệt thời điểm ghi, thời điểm ký và thời điểm lâm sàng [C1][C2]. Với Oracle Health (Millennium), nguồn thứ cấp mô tả nguyên tắc người ghi chép hỗ trợ (scribe) không bao giờ ký, bác sĩ điều trị phải xác nhận và ký, hệ thống giữ chuỗi nguồn gốc gồm định danh người dùng và dấu thời gian độc lập cho từng hành động [C3]. Trang bảo mật chính thức của Oracle Health chỉ xác nhận chương trình an toàn thông tin và ghi nhật ký kiểm toán ở mức nền tảng, không công bố chi tiết luồng ký [A3]. **Chưa xác minh gốc** tài liệu hướng dẫn ký/đồng ký chính thức của Epic và Oracle Health vì tài liệu sản phẩm không công khai; các mô tả trên là nguồn thứ cấp, chỉ dùng để rút nguyên tắc thiết kế, không dùng để khẳng định tính năng của từng phiên bản.

### 3.2 MEDITECH Expanse: thiếu sót ký là một loại thiếu sót có hàng đợi riêng

Chính sách quản lý hồ sơ chưa hoàn chỉnh của một bệnh viện dùng MEDITECH Expanse phân loại rõ thiếu sót "eSign" (đã tạo nhưng chưa ký xác thực, hồ sơ ở trạng thái nháp và không phân phối) tách khỏi thiếu sót "Signature" (thiếu chữ ký tay hoặc điện tử) và thiếu sót nội dung bắt buộc; người hành nghề xem hàng đợi thiếu sót và mục chờ ký trong hệ thống, phải hoàn thành trong thời hạn sau xuất viện theo chính sách bệnh viện [B1]. Bài học cho web-mrqc: trạng thái ký phải là dữ liệu có cấu trúc để đếm, xếp hàng đợi và leo thang, không phải ghi chú tự do; hồ sơ chưa ký xong không được coi là hoàn chỉnh để lưu trữ hay thanh toán.

### 3.3 TrakCare và NHS: xác thực mạnh tại thời điểm ký, người chứng kiến đồng ký

InterSystems công bố TrakCare kết hợp xác thực nhanh (thẻ, sinh trắc) và cơ chế người chứng kiến: khi ghi chú lâm sàng được cập nhật, hệ thống thông báo người chứng kiến thứ hai phải phê duyệt việc đưa ghi chú vào hồ sơ, kèm cảnh báo tự động tới người chứng kiến [B2]. NHS England Digital công bố danh sách hệ thống tích hợp xác thực CIS2, trong đó TrakCare ở trạng thái trực tiếp (live), và dịch vụ chữ ký số cho đơn thuốc điện tử yêu cầu mức xác thực mạnh [A2]. Bài học: xác thực lúc đăng nhập chưa đủ; thao tác ký và đồng ký cần xác thực lại tại thời điểm ký với yếu tố mạnh, và đồng ký của người chứng kiến là một sự kiện riêng có thông báo, không phải sửa chung một ô chữ ký.

## 4. Sản phẩm tại Việt Nam

- **VNPT**: trang sản phẩm VNPT EMR mô tả tiếp nhận hồ sơ từ HIS, tích hợp chữ ký số, quản lý xác thực điện tử cho nhân viên y tế và người bệnh, cùng lưu trữ/bàn giao/mượn trả/hủy sau thời hạn [B3]. Bài tư vấn của VNPT nêu bệnh án điện tử tích hợp ký số từ xa VNPT SmartCA để ký duyệt ngay trên phần mềm và trên thiết bị di động, đồng thời dẫn Điều 3 Thông tư 13/2025/TT-BYT về ba hình thức ký/xác nhận điện tử [B4]. Đây là tài liệu nhà cung cấp, chưa kiểm chứng độc lập tại bệnh viện cụ thể.
- **FPT.eHospital/FPT.EMR**: FPT công bố triển khai bệnh án điện tử tại hơn 70 bệnh viện trong 6 tháng, hồ sơ ký số qua FPT.eSign, tuân thủ Thông tư 46 (cũ) và Thông tư 13 của Bộ Y tế [B5]. Con số triển khai là tuyên bố của hãng, **chưa xác minh gốc** danh sách bệnh viện và kết quả nghiệm thu.
- **Viettel HIS/EMR**: Viettel Solutions mô tả EMR tích hợp HIS/LIS/PACS, hướng bệnh viện không giấy tờ, và một chiến dịch cấp, tích hợp hơn 1.500 chữ ký số Mysign cho 27 bệnh viện quân y [B6]. Đây cũng là công bố của hãng; chưa thấy bằng chứng công khai kiểm chứng được về cơ chế đồng ký, ủy quyền, thu hồi chứng thư hay kiểm chứng chữ ký dài hạn ở cả ba hãng Việt Nam, nên web-mrqc không được giả định các cơ chế đó đã có sẵn ở tầng HIS/EMR khi thiết kế kiểm tra chất lượng.

## 5. Pháp lý Việt Nam

- **Luật Khám bệnh, chữa bệnh số 15/2023/QH15, Điều 69**: hồ sơ bệnh án lập bằng giấy hoặc bản điện tử có giá trị pháp lý như nhau; hồ sơ phải lưu giữ, giữ bí mật và lưu trữ theo pháp luật về lưu trữ [C4]. Nguồn đã đọc là bản tóm tắt thứ cấp, **chưa xác minh văn bản gốc** điều khoản này trong vòng nghiên cứu.
- **Thông tư 13/2025/TT-BYT** (ban hành 06/06/2025, hiệu lực 21/07/2025) hướng dẫn triển khai hồ sơ bệnh án điện tử và thay thế Thông tư 46/2018/TT-BYT; Điều 3 cho phép nhân viên y tế, người bệnh hoặc người đại diện ký/xác nhận điện tử bằng chữ ký điện tử hợp pháp, kỹ thuật sinh trắc học hoặc hình thức xác nhận điện tử khác theo Luật Giao dịch điện tử; cơ sở khám chữa bệnh phải ban hành quy chế nội bộ gồm nội dung ký, xác nhận điện tử [C5][B4]. **Chưa xác minh gốc** nguyên văn Thông tư 13/2025/TT-BYT trong vòng này — mọi trích dẫn điều khoản cần đối chiếu bản chính thức trên cổng thông tin Bộ Y tế trước khi đưa vào quy chế bệnh viện. Lưu ý vòng 12 còn dẫn Thông tư 46/2018/TT-BYT; từ vòng 13 trở đi phải coi Thông tư 46 là văn bản đã hết hiệu lực và không dùng làm căn cứ thiết kế mới.
- **Luật Giao dịch điện tử số 20/2023/QH15**: Điều 22 phân loại chữ ký điện tử chuyên dùng và chữ ký số công cộng, đặt yêu cầu chữ ký số xác định chủ thể ký, gắn duy nhất với nội dung, dữ liệu tạo chữ ký thuộc kiểm soát của người ký tại thời điểm ký và phát hiện được thay đổi sau khi ký; Điều 23 quy định chữ ký điện tử chuyên dùng bảo đảm an toàn hoặc chữ ký số có giá trị pháp lý tương đương chữ ký của cá nhân trên văn bản giấy [A1][C6]. Trang hỏi đáp của Bộ Thông tin và Truyền thông (nay thuộc Bộ Khoa học và Công nghệ) xác nhận cách hiểu này và lưu ý nghị định chi tiết về chữ ký điện tử/dịch vụ tin cậy đang được xây dựng để thay Nghị định 130/2018/NĐ-CP tại thời điểm trả lời [A1] — trạng thái nghị định thay thế cần kiểm tra lại khi triển khai thật, ghi vào residual.
- Hệ quả thiết kế: pháp luật Việt Nam **không bắt buộc mọi xác nhận đều là chữ ký số công cộng**; sinh trắc học và hình thức xác nhận khác được phép. Vì vậy web-mrqc phải ghi nhận loại hình thức xác nhận cho từng biểu mẫu và không được hiển thị mọi xác nhận như thể đều là chữ ký số có giá trị tương đương chữ ký tay.

## 6. Đề xuất cho web-mrqc

### P0 — làm trước, đo được

1. **Sổ đăng ký thẩm quyền ký theo loại biểu mẫu**: bảng cấu hình loại biểu mẫu → vai trò được ký, vai trò đồng ký bắt buộc, hình thức xác nhận tối thiểu (chữ ký số/chuyên dùng/sinh trắc/khác), thời hạn ký sau sự kiện lâm sàng. Đo: 100% loại biểu mẫu trong phạm vi kiểm tra có dòng cấu hình đã phê duyệt; 0 biểu mẫu ký bởi vai trò ngoài bảng được coi là đạt.
2. **Kiểm tra toàn vẹn chữ ký khi kiểm tra hồ sơ**: mỗi mục đã ký hiển thị người ký, thời điểm ký, loại xác nhận, mã băm phiên bản nội dung đã ký và kết quả kiểm chứng (hợp lệ/không kiểm chứng được/nội dung đã đổi sau ký). Đo: 100% mục đã ký trong mẫu kiểm tra có đủ năm trường; mọi trường hợp "nội dung đã đổi sau ký" đều sinh thiếu sót mức nghiêm trọng, mục tiêu phát hiện 100% trong bộ ca thử cố ý sửa nội dung.
3. **Cấm ký thay và ký hàng loạt mù**: kiểm tra chất lượng phải gắn cờ ký thay (người ký khác người chịu trách nhiệm nội dung mà không có ủy quyền văn bản còn hiệu lực) và ký hàng loạt bất thường (nhiều biểu mẫu ký trong khoảng thời gian ngắn bất thường theo ngưỡng cấu hình). Đo: 0 ca ký thay không ủy quyền được đóng thiếu sót mà không có giải trình của trưởng khoa; báo cáo tuần liệt kê 100% ca vượt ngưỡng ký hàng loạt.
4. **Hàng đợi thiếu ký và quá hạn ký**: tách thiếu sót chưa ký/chưa đồng ký thành hàng đợi riêng như cách MEDITECH phân loại, có hạn xử lý và leo thang. Đo: 100% hồ sơ xuất viện quá hạn cấu hình mà còn mục chưa ký đều xuất hiện trong hàng đợi; thời gian trung vị từ xuất viện tới ký hoàn chỉnh được báo cáo theo khoa mỗi tuần.

### P1 — làm tiếp

5. **Quản trị vòng đời chứng thư và ủy quyền**: danh sách chứng thư sắp hết hạn trong 30/60/90 ngày, chứng thư bị thu hồi, ủy quyền ký sắp hết hạn; kiểm tra chữ ký dùng chứng thư đã hết hạn tại thời điểm ký. Đo: 0 chữ ký mới bằng chứng thư hết hạn/bị thu hồi trong kỳ; 100% ủy quyền có văn bản, thời hạn và người ủy quyền.
6. **Bằng chứng kiểm chứng dài hạn**: lưu kèm mỗi chữ ký bằng chứng trạng thái chứng thư tại thời điểm ký và dấu thời gian tin cậy nếu nhà cung cấp hỗ trợ; diễn tập kiểm chứng lại mẫu hồ sơ cũ mỗi quý. Đo: mẫu diễn tập tối thiểu 30 hồ sơ/quý, tỷ lệ kiểm chứng lại thành công báo cáo rõ, mục tiêu 100% với hồ sơ ký sau ngày áp dụng.

### P2 — sau khi P0/P1 ổn định

7. **Phân tích hành vi ký để cải tiến quy trình**: bản đồ nhiệt giờ ký theo khoa, tỷ lệ ký ngoài giờ, tỷ lệ đồng ký trả lại; dùng để sửa quy trình chứ không phạt cá nhân. Đo: báo cáo quý có đủ ba chỉ số và ít nhất một hành động cải tiến được ghi nhận.
8. **Trải nghiệm ký cho người bệnh/người đại diện**: kiểm tra chất lượng việc ký cam kết, đồng ý thủ thuật bằng sinh trắc/chữ ký điện tử, gồm trường hợp người đại diện và trường hợp không ký được phải ghi lý do. Đo: 100% biểu mẫu cam kết trong mẫu có hình thức xác nhận hợp lệ hoặc lý do không ký được ghi rõ.

## 7. Áp mẫu 3 và quyết định senior tự phê duyệt

Giao diện kiểm tra ký xác nhận áp **mẫu 3**: thanh trên xanh đậm `#003087`, menu ngang, không thanh bên, nền trắng nghiêm túc, nội dung full màn hình; bảng hàng đợi thiếu ký và bảng kiểm chứng chữ ký chiếm toàn chiều ngang, một màu xanh duy nhất, trạng thái nghiêm trọng dùng nhãn chữ rõ ràng thay vì nhiều màu trang trí. **Quyết định senior tự phê duyệt**: phê duyệt chủ đề vòng 13 và thứ tự P0→P1→P2 như trên; nguyên tắc không thương lượng là chữ ký phải xác định đúng người và gắn duy nhất với phiên bản nội dung đã ký, không hiển thị xác nhận thường như chữ ký số, và Thông tư 46/2018/TT-BYT không còn là căn cứ thiết kế. Lý do: đây là điểm pháp lý mà kiểm tra chất lượng hồ sơ có thể đo khách quan bằng dữ liệu cấu trúc, và sai sót ở đây làm mất giá trị chứng cứ của toàn bộ hồ sơ chứ không chỉ một biểu mẫu.

## 8. Nguồn và phân hạng

Phân hạng: A = văn bản cơ quan nhà nước/tổ chức chuẩn chính thức; B = tài liệu nhà cung cấp hoặc chính sách bệnh viện công bố; C = nguồn thứ cấp (báo, blog, phân tích). Mọi nguồn C và tuyên bố hiệu quả của hãng đều ghi rõ chưa xác minh gốc ở mục tương ứng.

- [A1] Bộ Thông tin và Truyền thông, hỏi đáp về cá nhân sử dụng chữ ký điện tử theo Luật Giao dịch điện tử 2023: https://mst.gov.vn/hoi-dap/quy-dinh-ve-ca-nhan-su-dung-chu-ky-dien-tu-14815.htm
- [A2] NHS England Digital, danh sách hệ thống tích hợp CIS2 Authentication và Digital Signature Service: https://digital.nhs.uk/services/care-identity-service/applications-and-services/cis2-authentication/websites-and-apps-you-can-access-with-nhs-cis2-authentication
- [A3] Oracle Health, chương trình an toàn thông tin nền tảng: https://www.oracle.com/corporate/acquisitions/cerner/security
- [B1] Sault Area Hospital, chính sách quản lý hồ sơ chưa hoàn chỉnh trên MEDITECH Expanse: https://sah.on.ca/incomplete-record-management-policy/
- [B2] InterSystems, TrakCare kết hợp Imprivata Confirm ID, người chứng kiến đồng ký: https://www.intersystems.com/uk/intersystems-and-imprivata-collaborate-to-enable-fast-and-secure-access-to-unified-patient-information/
- [B3] VNPT IT, trang sản phẩm VNPT EMR: https://vnptit.vn/en/products/health/emr
- [B4] VNPT, chữ ký số bệnh án điện tử: quy định và cách triển khai: https://vnpt.vn/doanh-nghiep/tu-van/chu-ky-so-benh-an-dien-tu-quy-dinh-va-cach-trien-khai.html
- [B5] FPT IS, triển khai bệnh án điện tử cho hơn 70 bệnh viện: https://fpt-is.com/fpt-trien-khai-benh-an-dien-tu-cho-hon-70-benh-vien-tren-toan-quoc-trong-6-thang/
- [B6] Viettel Solutions, giải pháp bệnh án điện tử EMR Viettel: https://solutions.viettel.vn/vi/tin-tuc-su-kien/giai-phap-benh-an-dien-tu-emr-viettel-huong-toi-benh-vien-khong-giay-to.html
- [C1] Phân tích thứ cấp về sửa chữa hồ sơ điện tử, addendum và đồng ký trên Epic: https://legalclarity.org/how-are-corrections-made-to-the-electronic-health-record/
- [C2] Phân tích thứ cấp về nhật ký kiểm toán Epic: https://emrcheck.com/resources/how-to-read-epic-audit-trail
- [C3] Phân tích thứ cấp về xác nhận nguồn gốc trên Epic/Oracle Health: https://www.scribing.io/blog/soc-2-type-ii-vs-hipaa-ai-scribes-need-both
- [C4] Tóm tắt thứ cấp Điều 69 Luật Khám bệnh, chữa bệnh 2023: https://esign.misa.vn/9309/mau-ho-so-benh-an-dien-tu/
- [C5] Phân tích thứ cấp về Thông tư 13/2025/TT-BYT và lộ trình: https://hmlf.vn/clinic-hospital/electronic-medical-records-in-vietnam-requirements-and-deadlines/
- [C6] Tóm tắt thứ cấp Luật Giao dịch điện tử 20/2023/QH15: https://congdongdoanhnghiep.vn/van-ban-phap-luat/luat-20-2023-qh15

## 9. Residual

- Residual 1: chưa xác minh gốc nguyên văn Thông tư 13/2025/TT-BYT và Điều 69 Luật Khám bệnh, chữa bệnh 2023; phải đối chiếu bản chính thức trước khi ban hành quy chế ký nội bộ.
- Residual 2: trạng thái nghị định về chữ ký điện tử và dịch vụ tin cậy thay Nghị định 130/2018/NĐ-CP cần kiểm tra lại tại thời điểm triển khai; chưa rõ yêu cầu dấu thời gian tin cậy cho hồ sơ bệnh án.
- Residual 3: chưa có bằng chứng công khai về cơ chế đồng ký, ủy quyền, thu hồi chứng thư và kiểm chứng dài hạn của VNPT HIS, Viettel HIS, FPT.eHospital; cần khảo sát nhà cung cấp HIS/EMR thực tế của bệnh viện trước khi chốt thiết kế P0 mục 2 và P1 mục 6.
- Residual 4: ngưỡng ký hàng loạt bất thường chưa có số liệu nền của bệnh viện; cần đo phân phối thật trong ít nhất một tháng trước khi đặt ngưỡng cảnh báo chính thức.
