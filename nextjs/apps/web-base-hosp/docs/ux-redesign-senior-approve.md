# Thiết kế lại trải nghiệm người dùng cổng quản trị bệnh viện — hồ sơ nghiên cứu và phê duyệt của chuyên gia cấp cao

> Tài liệu này là kết quả nghiên cứu ứng dụng hệ thống thông tin bệnh viện và hồ sơ bệnh án điện tử tương tự, đồng thời là bản thiết kế giao diện, trải nghiệm và luồng nghiệp vụ cho cổng `web-base-hosp` để các vòng nâng cấp sau triển khai theo. Tài liệu không sao chép giao diện có bản quyền của hãng nào; chỉ rút ra mẫu thiết kế phổ quát, đối chiếu với hiện trạng thật của cổng và tự phê duyệt theo thẩm quyền đã được giao.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-hosp` — quản trị bệnh viện: tổ chức, khoa/phòng, nhân viên, vai trò/quyền, danh mục dùng chung, thanh toán, phục hồi, hệ thống |
| Nền mã nguồn | Nhánh chính `V2.2` tại `3345d69db` |
| Nhánh nghiên cứu | `dot-3028-basehosp-ux-research` |
| Ngày lập | 29/12/2026 |
| Người thiết kế và phê duyệt | Chuyên gia cấp cao (senior) về giao diện và trải nghiệm người dùng — senior tự approve, ghi rõ ở mục 10 |
| Ngôn ngữ hiển thị | Tiếng Việt có dấu đầy đủ trên mọi nhãn, thông báo, trạng thái và tài liệu hướng dẫn |
| Mục tiêu thương mại | Đủ chất lượng để trình diễn, bán và triển khai thật tại bệnh viện Việt Nam, không dừng ở mức chuyển đổi kỹ thuật |

## 1. Tóm tắt quyết định

1. Giữ nguyên nghiệp vụ, dữ liệu thật, phân quyền theo vai trò và các cổng kiểm tra đã đạt; chỉ nâng cấp lớp trình bày, điều hướng và luồng thao tác. Không đổi ý nghĩa trường dữ liệu, không bịa số liệu, không thêm nút giả.
2. Chuyển cổng từ dạng “trang danh sách đơn giản trên nền xám” thành **bàn làm việc quản trị bệnh viện** gồm: thanh trên cùng cố định có tìm kiếm toàn cục, thanh bên theo nhóm nghiệp vụ có thu gọn, vùng nội dung rộng theo mật độ dữ liệu, thẻ chỉ số có ngữ cảnh, bảng dữ liệu chuyên nghiệp, biểu mẫu chia mục có thanh hành động cố định, và hệ trạng thái nhất quán.
3. Mọi màn hình dùng chung một hệ thống thiết kế: mã màu, kiểu chữ, khoảng cách, bo góc, đổ bóng, trạng thái tương tác và quy tắc tiếp cận. Không tự chế màu, không tự chế khoảng cách theo từng trang.
4. Ưu tiên tốc độ thao tác của nhân viên quản trị dùng hằng ngày: tìm kiếm không dấu vẫn ra kết quả có dấu, phím tắt, bộ lọc lưu lại, hành động hàng loạt có xác nhận, và không mất ngữ cảnh khi chuyển trang.
5. Nâng cấp theo bốn pha ở mục 8, mỗi pha có tiêu chí nghiệm thu đo được ở mục 9. Pha sau không bắt đầu khi pha trước chưa đạt kiểm tra trực tiếp trên web thật ở cả màn hình máy tính và điện thoại.

## 2. Hiện trạng cổng quản trị bệnh viện

### 2.1. Quy mô và nền tảng đã có

- Cổng có 69 trang theo thư mục `src/app`, phủ các nhóm: tổ chức, dữ liệu cơ bản, thanh toán, phục hồi, sản phẩm, từ điển, hệ thống, thông báo, chọn cơ sở, đổi mật khẩu và trang tổng quan.
- Khung trang dùng chung nằm ở `src/components/Shell.tsx` (66 dòng): thanh bên rộng cố định trên máy tính, xếp dọc trên điện thoại, có liên kết bỏ qua điều hướng, nhãn vùng cho trình đọc màn hình và menu động theo vai trò qua `DynamicMenuNav`. Đây là nền đúng, phải giữ.
- Hệ mã thiết kế dùng chung đã tồn tại ở gói `design-tokens`: thang màu xanh ngọc, màu chữ đạt tương phản, màu trạng thái kèm chữ, lưới khoảng cách 4 điểm ảnh, bo góc, đổ bóng và vùng bấm tối thiểu 44 điểm ảnh. Trang tổng quan và nhiều trang đã dùng thành phần dùng chung như bảng, thẻ, cảnh báo.
- Lớp kiểu toàn cục đã có sàn vùng bấm 44 điểm ảnh, viền tiêu điểm nhìn thấy được, tôn trọng chế độ giảm chuyển động, chế độ màu cưỡng bức của hệ điều hành và kiểu in ấn. Đây là tài sản tiếp cận phải bảo toàn, không được đánh đổi lấy vẻ đẹp.
- Trang tổng quan hiện hiển thị dữ liệu thật: biểu đồ lượt khám 12 tháng, trạng thái kết nối năm nguồn dữ liệu, menu nhanh và nhóm điều hướng. Nguyên tắc “chỉ hiện số thật, lỗi thật thì báo lỗi thật” là đúng chuẩn bệnh viện và phải giữ nguyên khi làm đẹp.

### 2.2. Điểm yếu khiến giao diện bị đánh giá đơn giản và sơ sài

| # | Quan sát từ mã nguồn hiện tại | Hệ quả với người dùng và với việc bán hàng |
| --- | --- | --- |
| 1 | Khung trang không có thanh trên cùng: không tìm kiếm toàn cục, không đường dẫn phân cấp, không chuông thông báo cố định, không chọn cơ sở, không hồ sơ người dùng | Người quản trị phải nhớ vị trí từng chức năng trong menu dài; khi trình diễn, sản phẩm trông như trang nội bộ tạm thời, không như sản phẩm thương mại |
| 2 | Vùng nội dung bị giới hạn chiều rộng tối đa 6xl (khoảng 72rem) cho mọi trang, kể cả bảng nhiều cột | Bảng danh mục thuốc, hạng mục phí, nhân viên bị chật, phải cuộn ngang sớm trên màn hình rộng; lãng phí không gian của máy trạm bệnh viện |
| 3 | Thanh bên chỉ có tên sản phẩm dạng chữ, dòng mô tả nhỏ và danh sách menu; không biểu tượng nhóm, không thu gọn, không mục yêu thích, không mục dùng gần đây | Quét mắt chậm, khó phân biệt nhóm nghiệp vụ, không tạo được cảm giác “bàn làm việc” như các hệ thống lớn |
| 4 | Thẻ và khối nội dung chủ yếu là nền trắng, viền xám nhạt, ít phân cấp thị giác; thẻ chỉ số chưa có xu hướng, thời điểm cập nhật, liên kết đi sâu | Trang tổng quan chưa trả lời được câu hỏi “hôm nay có gì cần xử lý” trong năm giây đầu |
| 5 | Bảng dùng chung còn cơ bản: chưa có sắp xếp tương tác đầy đủ, chọn hàng, hành động hàng loạt, ẩn/hiện cột, mật độ hiển thị, hàng cố định khi cuộn và thanh công cụ bảng thống nhất | Nhân viên quản trị xử lý danh mục lớn chậm; mỗi trang tự chế thêm nút lọc và nút hành động theo kiểu riêng |
| 6 | Biểu mẫu dài (nhân viên, thuốc, hạng mục phí) chưa có mục lục mục, thanh hành động cố định, tóm tắt lỗi đầu biểu mẫu và cảnh báo chưa lưu khi rời trang theo một mẫu chung | Dễ lưu thiếu, khó tìm trường lỗi, mất dữ liệu khi bấm nhầm; đào tạo nhân viên mới tốn thời gian |
| 7 | Trạng thái rỗng, đang tải, lỗi, không có quyền, mất kết nối chưa thành một bộ mẫu có minh họa, nguyên nhân và hành động khắc phục thống nhất | Người dùng không biết chờ, thử lại hay gọi hỗ trợ; khi trình diễn, màn hình lỗi trông như sản phẩm chưa hoàn thiện |
| 8 | Chưa có tìm kiếm xuyên chức năng theo mã và tên (khoa, nhân viên, thuốc, hạng mục phí) với gợi ý tức thời | Thao tác thường xuyên nhất của quản trị — “tìm đúng một bản ghi” — vẫn phải đi qua nhiều lớp menu |
| 9 | Chưa có chế độ mật độ gọn cho máy trạm và chế độ thoáng cho cảm ứng; chưa có chủ đề sáng/tối có kiểm soát tương phản | Một kích thước cho mọi người làm bảng vừa chật với người dùng chuột, vừa khó bấm với người dùng cảm ứng |
| 10 | Chưa có trang giới thiệu sản phẩm, trang trợ giúp trong ứng dụng và hướng dẫn lần đầu theo vai trò | Khó bán hàng, khó đào tạo, bệnh viện phải tự viết tài liệu vận hành |

Kết luận hiện trạng: **nghiệp vụ và độ tin cậy đã đi trước giao diện**. Việc cần làm không phải vẽ lại cho đẹp, mà nâng lớp trình bày lên ngang tầm nghiệp vụ, theo mẫu của các hệ thống bệnh viện hiện đại ở mục 3.

## 3. Nghiên cứu hệ thống tương tự

### 3.1. Hệ thống thương mại lớn: Epic và Oracle Health (Cerner)

Nguồn công khai cho thấy hai hệ thống này thắng ở **không gian làm việc theo vai trò** chứ không thắng ở màu sắc:

- Epic tổ chức màn hình quanh “bảng tóm tắt” của từng đối tượng, thẻ thông tin tùy biến theo người dùng, cảnh báo có màu kèm chữ, lối tắt nhập liệu và danh sách công việc cá nhân. Bài học rút ra: mỗi vai trò có một bàn làm việc riêng, thông tin quan trọng nhất luôn ở cùng một vị trí, và người dùng sắp xếp được thứ tự ưu tiên của mình.
- Oracle Health (Cerner) mạnh ở khả năng cấu hình sâu và bố cục ba vùng: điều hướng bên trái, dữ liệu ở giữa, nhập liệu bên phải, để xem và ghi trên cùng một màn hình. Bài học rút ra: **không mất ngữ cảnh** — đang xem danh sách thì chi tiết mở cạnh bên, không nhảy trang làm mất vị trí cuộn và bộ lọc.
- Nghiên cứu khả dụng trên hồ sơ bệnh án điện tử ghi nhận các điểm gây khó chịu lặp lại: quá nhiều lần bấm, cuộn quá nhiều, bộ lọc mặc định che mất thông tin quan trọng, trạng thái không rõ ràng và không tùy biến được. Đây là danh sách “không được mắc” cho cổng quản trị: mặc định phải hiện đúng thứ cần xử lý, trạng thái phải đọc được thành chữ, và thao tác thường xuyên phải ít bước nhất.

Áp dụng cho cổng quản trị bệnh viện: bàn làm việc theo vai trò quản trị (tổ chức, nhân sự, danh mục, thanh toán), chi tiết mở dạng ngăn kéo cạnh bảng, và danh sách “việc cần xử lý” thay cho trang tổng quan chỉ để xem.

### 3.2. Hệ thống mã nguồn mở: OpenMRS và Bahmni

- Bahmni (xây trên OpenMRS) công bố hướng thiết kế lại trải nghiệm với **màn hình chia đôi**: lịch sử và thông tin tham chiếu ở một bên, nhập liệu ở bên còn lại, nhằm giảm chuyển thẻ, giảm mất ngữ cảnh và giảm tải nhận thức. Phiên bản mới của Bahmni dùng hệ thống thiết kế Carbon, tìm kiếm toàn cục ở mọi nơi, biểu mẫu có tìm kiếm tức thời và ghim biểu mẫu hay dùng, in một lần bấm.
- Bài học rút ra cho cổng quản trị: dùng một hệ thống thiết kế có sẵn kỷ luật (thành phần, mã màu, khoảng cách) thay vì tự chế từng trang; tìm kiếm toàn cục là chức năng hạng nhất; biểu mẫu hay dùng được ghim; và mọi thao tác in ấn, xuất dữ liệu phải một lần bấm từ đúng ngữ cảnh.

Áp dụng: giữ hệ mã thiết kế hiện có nhưng bổ sung đầy đủ thành phần còn thiếu (mục 5), thêm tìm kiếm toàn cục và mục ghim yêu thích trên thanh bên.

### 3.3. Hệ thống bệnh viện tại Việt Nam: FPT eHospital, VNPT HIS, Viettel HIS

Nguồn công khai của các nhà cung cấp trong nước cho thấy điểm bán hàng tập trung vào **quy trình khép kín và trải nghiệm người bệnh**, đồng thời quản trị phải đáp ứng quy định Việt Nam:

- FPT eHospital nhấn mạnh nguyên lý lấy người bệnh làm trung tâm, hàng đợi thông minh, đăng ký khám qua ứng dụng và ki-ốt, thanh toán trực tuyến, tích hợp chữ ký số, bệnh án điện tử và bảo hiểm xã hội/bảo hiểm y tế cho nhà quản lý.
- VNPT HIS nhấn mạnh tích hợp toàn bộ nghiệp vụ từ tiếp nhận đến xuất viện, quy trình theo quy định của cơ quan quản lý khám chữa bệnh, triển khai nhiều mô hình cơ sở và thanh toán viện phí trực tuyến.
- Viettel HIS nhấn mạnh quản lý chặt dữ liệu người bệnh và bảo hiểm y tế, quản lý khoa/phòng, dược, vật tư, viện phí và phù hợp nhiều quy mô bệnh viện.

Bài học rút ra cho cổng quản trị: giao diện phải nói ngôn ngữ nghiệp vụ Việt Nam (khoa/phòng, hạng mục phí, bảo hiểm y tế, giường bệnh), hiện rõ trạng thái đồng bộ và phê duyệt, và trang tổng quan phải phục vụ nhà quản lý ra quyết định chứ không chỉ liệt kê chức năng. Đây cũng là lợi thế cạnh tranh: cổng đã có nghiệp vụ Việt Nam thật, chỉ cần trình bày xứng tầm.

### 3.4. Chuẩn tiếp cận và mẫu dữ liệu dày

- Bảng dữ liệu là nơi cổng quản trị đạt hay trượt chuẩn tiếp cận: phải là bảng thật có chú thích, tiêu đề cột có phạm vi, nút sắp xếp thật kèm trạng thái sắp xếp cho trình đọc màn hình, và trạng thái truyền đạt bằng chữ chứ không chỉ bằng màu.
- Biểu mẫu lâm sàng và quản trị cần nhãn nhìn thấy được cho mọi trường, lỗi mô tả cách sửa, tóm tắt lỗi, không dùng chữ gợi ý thay cho nhãn, và giữ lại dữ liệu khi bị gián đoạn.
- Mã thiết kế phải mang ý nghĩa nghiệp vụ (trạng thái nguy cấp, cảnh báo, thông tin, trung tính) thay vì tên màu thuần túy, để đổi chủ đề mà không đổi ý nghĩa.

Áp dụng: toàn bộ quy tắc ở mục 5 và tiêu chí ở mục 9 đều kiểm tra được bằng máy và bằng kiểm tra trực tiếp, không dựa vào cảm tính.

### 3.5. Nguồn tham khảo công khai

1. So sánh trải nghiệm Epic và Cerner/Oracle Health, bảng tóm tắt và cảnh báo: <https://nurseseducator.com/nurses-complete-guide-to-the-top-2-ehr-systems-epic-vs-cerner-2026/>
2. Khác biệt luồng công việc Epic, Cerner, Meditech và bố cục ba vùng: <https://residencyadvisor.com/resources/medical-technology-advancements/epic-vs-cerner-vs-meditech-subtle-workflow-differences-for-attendings>
3. Bảng tổng hợp nghiên cứu khả dụng hồ sơ bệnh án điện tử: <https://pmc.ncbi.nlm.nih.gov/articles/PMC11705737/table/Tab1/>
4. Thiết kế lại trải nghiệm Bahmni, màn hình chia đôi và hệ thống thiết kế Carbon: <https://talk.openmrs.org/t/bahmni-ux-redesign/47122>
5. Bahmni phiên bản mới: tìm kiếm toàn cục, biểu mẫu ghim, in một lần bấm: <https://www.bahmni.org/campaigns/view-campaign/KciFxGvpCDAzYK-S0YfUg7xCVCofdkpsiT0vUtevaTtnrFNCm3otYctSNFD4D11jZpDbEpNclgRyySo004CxZ5hae2Mbkhjp>
6. FPT eHospital, VNPT HIS, Viettel HIS và các hệ thống quản lý bệnh viện tại Việt Nam: <https://fpt-is.com/goc-nhin-so/phan-mem-quan-ly-benh-vien/>
7. Tiếp cận trong cổng dữ liệu dày, bảng dữ liệu là bài kiểm tra quyết định: <https://medium.com/@chandradevisetti/accessibility-in-data-heavy-portals-the-table-is-the-test-9ea9fa219f91>
8. Mẫu giao diện và hệ thống thiết kế cho ứng dụng y tế: <https://www.themomentum.ai/blog/healthcare-app-design-ui-patterns-design-systems>

## 4. Nguyên tắc thiết kế đã phê duyệt

1. **Việc cần xử lý lên trước.** Trang tổng quan và đầu mỗi danh sách trả lời: có gì bất thường, có gì chờ phê duyệt, có gì sắp hết hiệu lực. Số liệu trang trí bị loại bỏ.
2. **Không mất ngữ cảnh.** Bộ lọc, vị trí cuộn, trang đang xem và bản ghi đang chọn được giữ khi mở chi tiết, sửa và quay lại. Chi tiết mở dạng ngăn kéo hoặc vùng cạnh bên trên máy tính, toàn màn hình trên điện thoại.
3. **Một mẫu cho một việc.** Mọi danh sách dùng cùng thanh công cụ bảng; mọi biểu mẫu dùng cùng bố cục mục và thanh hành động; mọi trạng thái dùng cùng bộ nhãn. Người dùng học một lần, dùng khắp cổng.
4. **Chữ đi cùng màu, biểu tượng đi cùng chữ.** Không trạng thái nào chỉ dựa vào màu; không nút biểu tượng nào thiếu nhãn cho trình đọc màn hình và chú thích khi di chuột.
5. **Tiếng Việt có dấu, thuật ngữ nghiệp vụ chuẩn.** Mọi nhãn hiển thị có dấu đầy đủ; mã kỹ thuật chỉ hiện phụ dưới tên nghiệp vụ. Tìm kiếm chấp nhận gõ không dấu và gõ tắt mã.
6. **Nhanh cho người dùng chuột, đủ lớn cho cảm ứng.** Mật độ gọn cho bảng quản trị trên máy trạm nhưng vùng bấm không dưới 44 điểm ảnh ở chế độ cảm ứng; phím tắt cho thao tác lặp lại.
7. **Trung thực dữ liệu.** Số liệu, xu hướng và trạng thái kết nối đều từ dữ liệu thật; chưa có dữ liệu thì hiện trạng thái rỗng có hướng dẫn, không vẽ số minh họa.
8. **Đẹp có kỷ luật.** Phân cấp thị giác bằng khoảng cách, cỡ chữ và độ đậm trước khi dùng màu; màu thương hiệu dùng tiết chế cho hành động chính và điểm nhấn, không nhuộm toàn màn hình.

## 5. Hệ thống thiết kế (design system): mã thiết kế (tokens) và thành phần

### 5.1. Mã màu và ý nghĩa

Giữ thang xanh ngọc hiện có làm màu thương hiệu, bổ sung lớp ý nghĩa để mọi trang dùng cùng một ngôn ngữ:

| Mã ý nghĩa | Dùng cho | Quy tắc |
| --- | --- | --- |
| Thương hiệu chính | Nút hành động chính, mục menu đang chọn, liên kết | Mỗi màn hình chỉ một hành động chính nổi bật nhất |
| Nền trang | Nền ngoài vùng nội dung | Xám rất nhạt để thẻ trắng nổi rõ, không dùng nền trắng toàn trang |
| Bề mặt thẻ | Thẻ, bảng, biểu mẫu, ngăn kéo | Trắng, viền nhạt, đổ bóng nhẹ khi nổi trên nền |
| Chữ chính / chữ phụ / chữ mờ | Tiêu đề, nội dung, chú thích | Tương phản tối thiểu 4.5:1 cho chữ thường |
| Thành công | Đang hoạt động, đã phê duyệt, đã đồng bộ | Luôn kèm chữ trạng thái và biểu tượng |
| Cảnh báo | Sắp hết hiệu lực, chờ bổ sung, chưa đồng bộ | Kèm hành động khắc phục ngay tại chỗ |
| Nguy hiểm | Ngừng hoạt động, lỗi kết nối, xóa | Hành động phá hủy phải xác nhận và ghi rõ đối tượng |
| Thông tin | Gợi ý, thay đổi mới, hướng dẫn | Không dùng cho lỗi; lỗi có mẫu riêng |

Chế độ tối chỉ triển khai khi mọi cặp màu chữ/nền đạt tương phản và biểu đồ, nhãn trạng thái được kiểm tra riêng; không đảo màu tự động.

### 5.2. Kiểu chữ, khoảng cách, hình khối

- Phông chữ: ưu tiên phông hỗ trợ tiếng Việt tốt (Be Vietnam Pro hoặc Noto Sans) tải cục bộ để không phụ thuộc mạng ngoài bệnh viện; dự phòng phông hệ thống. Chữ số dùng dạng đều cột cho bảng tiền và mã.
- Thang cỡ chữ: tiêu đề trang 24, tiêu đề mục 18, nội dung 14–16, chú thích 12–13. Không dùng chữ dưới 12 cho thông tin nghiệp vụ.
- Khoảng cách theo lưới 4 điểm ảnh; đệm thẻ 16–24; khoảng cách giữa các khối 16–24; hàng bảng cao 44 ở mật độ thường, 36 ở mật độ gọn cho chuột, và vùng bấm cảm ứng vẫn đạt 44 nhờ đệm vùng chạm.
- Bo góc: thẻ và ngăn kéo 12, nút và trường nhập 8, nhãn trạng thái bo tròn hoàn toàn. Đổ bóng chỉ cho lớp nổi (menu, ngăn kéo, hộp thoại), không đổ bóng mọi thẻ.

### 5.3. Thành phần bắt buộc bổ sung vào thư viện dùng chung

| Thành phần | Đặc tả ngắn | Thay thế tình trạng hiện tại |
| --- | --- | --- |
| Thanh trên cùng | Tìm kiếm toàn cục, chọn cơ sở, thông báo, trợ giúp, hồ sơ người dùng, đường dẫn phân cấp | Chưa có |
| Thanh bên nâng cấp | Nhóm nghiệp vụ có biểu tượng, thu gọn thành dải biểu tượng, ghim yêu thích, dùng gần đây, huy hiệu số việc chờ | Danh sách chữ phẳng |
| Thẻ chỉ số | Giá trị, nhãn, xu hướng có chữ, thời điểm cập nhật, liên kết đi sâu, trạng thái lỗi riêng | Thẻ số đơn giản |
| Thanh công cụ bảng | Tìm kiếm, bộ lọc, cột hiển thị, mật độ, xuất dữ liệu, hành động hàng loạt | Mỗi trang tự chế |
| Bảng nâng cấp | Sắp xếp, chọn hàng, cố định tiêu đề và cột mã, nhãn trạng thái, hành động hàng, phân trang có tổng số | Bảng cơ bản |
| Ngăn kéo chi tiết | Xem nhanh và sửa tại chỗ, giữ bộ lọc và vị trí cuộn của danh sách | Nhảy trang mất ngữ cảnh |
| Biểu mẫu chia mục | Mục lục mục, thanh hành động cố định, tóm tắt lỗi, cảnh báo chưa lưu, trường có gợi ý và ví dụ | Biểu mẫu dài một cột |
| Nhãn trạng thái | Màu, biểu tượng và chữ đi cùng nhau, một bộ từ vựng trạng thái duy nhất | Nhãn tự chế theo trang |
| Trạng thái rỗng/tải/lỗi | Minh họa nhẹ, nguyên nhân, hành động khắc phục, nút thử lại | Chữ thông báo đơn lẻ |
| Hộp thoại xác nhận | Nêu rõ đối tượng, hậu quả, nút phá hủy tách riêng, gõ lại mã khi xóa quan trọng | Xác nhận chung chung |
| Thông báo thoáng | Xác nhận việc đã xong, có hoàn tác khi an toàn, không dùng cho cảnh báo lâm sàng/quản trị quan trọng | Thiếu mẫu thống nhất |
| Tìm kiếm toàn cục | Gợi ý theo nhóm, không dấu, phím tắt mở nhanh, điều hướng bàn phím đầy đủ | Chưa có |

Mọi thành phần phải có trạng thái: mặc định, di chuột, tiêu điểm bàn phím, đang bấm, vô hiệu hóa có lý do, đang tải và lỗi. Thiếu một trạng thái là chưa đạt nghiệm thu.

## 6. Thiết kế các màn hình chính

### 6.1. Khung trang và điều hướng

- Máy tính: thanh bên trái 264 điểm ảnh, thu gọn còn 72; thanh trên cùng cao 56 cố định; vùng nội dung tối đa 1600 điểm ảnh cho bảng rộng, 960 cho biểu mẫu và trang đọc. Không còn giới hạn 6xl cho mọi trang.
- Thanh bên nhóm theo luồng quản trị: Tổng quan; Tổ chức và nhân sự; Danh mục dùng chung; Dược và vật tư; Thanh toán và bảo hiểm y tế; Phục hồi và sản phẩm; Hệ thống và phân quyền; Thông báo. Mục không có quyền thì không hiện, đúng nguyên tắc menu theo vai trò hiện tại.
- Điện thoại: thanh trên cùng gọn, menu mở dạng ngăn kéo toàn chiều cao, hành động chính cố định dưới cùng khi biểu mẫu dài. Không cuộn ngang menu, không cắt chữ nhãn.
- Đường dẫn phân cấp hiện ở đầu nội dung, tiêu đề trang kèm mô tả một dòng và hành động chính ở góc phải trên cùng một hàng trên máy tính.

### 6.2. Trang tổng quan — bàn làm việc quản trị

Bố cục từ trên xuống:

1. Hàng chào theo vai trò kèm cơ sở đang làm việc và thời điểm cập nhật dữ liệu.
2. Bốn thẻ chỉ số thật: tổ chức/khoa đang hoạt động, nhân viên đang làm việc, danh mục chờ rà soát, kết nối hệ thống. Mỗi thẻ có xu hướng hoặc trạng thái, bấm vào đi thẳng tới danh sách đã lọc sẵn.
3. Khối “Việc cần xử lý”: bản ghi chờ phê duyệt, danh mục sắp hết hiệu lực, nguồn dữ liệu lỗi kết nối, thông báo chưa đọc. Rỗng thì hiện trạng thái “Không có việc chờ” kèm thời điểm kiểm tra, không để trống trơn.
4. Biểu đồ lượt khám 12 tháng giữ nguyên dữ liệu thật, bổ sung bảng số liệu đi kèm cho trình đọc màn hình và nút xuất dữ liệu.
5. Lối tắt theo vai trò và mục dùng gần đây, thay cho lưới thẻ màu không hành động.

### 6.3. Trang danh sách và bảng dữ liệu

- Đầu trang: tiêu đề, mô tả, hành động chính “Thêm mới” (khi có quyền), hành động phụ xuất dữ liệu và in.
- Thanh công cụ: ô tìm kiếm theo mã/tên không dấu, bộ lọc theo trạng thái và khoa/cơ sở, nút xóa lọc, số kết quả đang hiện trên tổng số.
- Bảng: cột mã cố định bên trái khi cuộn ngang, tiêu đề cố định khi cuộn dọc, sắp xếp bằng nút thật, chọn hàng bằng hộp kiểm có nhãn, hành động hàng gom vào menu có chữ, nhãn trạng thái thống nhất.
- Chân bảng: phân trang có chọn số dòng, nhảy trang và tổng số bản ghi; giữ bộ lọc trên địa chỉ trang để chia sẻ liên kết và quay lại không mất ngữ cảnh.
- Điện thoại: mỗi hàng thành thẻ tóm tắt gồm mã, tên, trạng thái và hành động chính; không ép bảng nhiều cột vào màn hình hẹp.

### 6.4. Biểu mẫu thêm/sửa

- Chia mục theo nghiệp vụ (thông tin chung, phân loại, hiệu lực, ghi chú) với mục lục bên trái trên máy tính, thanh mục cuộn ngang trên điện thoại.
- Trường nhập có nhãn nhìn thấy, dấu bắt buộc kèm chữ “bắt buộc”, gợi ý định dạng dưới trường, lỗi hiện ngay dưới trường và tóm tắt lỗi đầu biểu mẫu có liên kết tới từng trường.
- Thanh hành động cố định dưới cùng: Lưu, Lưu và thêm tiếp (khi phù hợp), Hủy. Rời trang khi chưa lưu phải hỏi xác nhận. Lưu thành công quay về danh sách giữ nguyên bộ lọc và hiện thông báo thoáng có tên bản ghi.
- Trường chọn từ danh mục dùng ô tìm kiếm gợi ý không dấu, hiện cả mã và tên; không bắt người dùng nhớ mã.

### 6.5. Chi tiết bản ghi

- Ngăn kéo bên phải rộng 480–640 điểm ảnh trên máy tính: tiêu đề là tên bản ghi, phụ đề là mã và trạng thái, các thẻ thông tin theo nhóm, lịch sử thay đổi và hành động sửa/ngừng hoạt động.
- Trên điện thoại ngăn kéo thành trang toàn màn hình có nút quay lại giữ ngữ cảnh danh sách.

### 6.6. Đăng nhập, chọn cơ sở và trạng thái đặc biệt

- Trang đăng nhập trình bày thương hiệu bệnh viện, tên sản phẩm, hỗ trợ đăng nhập chung và thông báo lỗi rõ nguyên nhân, không lộ thông tin tài khoản. Hỗ trợ trình quản lý mật khẩu, dán mật khẩu và cảnh báo phiên sắp hết hạn có nút gia hạn.
- Chọn cơ sở dạng thẻ có tìm kiếm khi nhiều cơ sở, hiện rõ cơ sở đang chọn trên thanh trên cùng ở mọi trang.
- Trang không có quyền, không tìm thấy, lỗi hệ thống và mất kết nối dùng chung mẫu: biểu tượng, tiêu đề tiếng Việt có dấu, nguyên nhân khả thi, hành động tiếp theo và mã tra cứu khi cần hỗ trợ.

## 7. Luồng nghiệp vụ chính đã thiết kế

| Luồng | Các bước chuẩn | Điểm kiểm soát trải nghiệm |
| --- | --- | --- |
| Thiết lập cơ sở mới | Tạo tổ chức → tạo khoa/phòng → tạo nhân viên → gán vai trò → kiểm tra menu theo vai trò | Thanh tiến trình các bước, mỗi bước lưu riêng, quay lại không mất dữ liệu, cuối luồng có danh sách kiểm tra |
| Thêm nhân viên và cấp quyền | Tìm nhân viên theo mã/tên → mở ngăn kéo → gán khoa và chức vụ → gán vai trò → xem trước quyền → lưu | Xem trước quyền bằng ngôn ngữ nghiệp vụ, cảnh báo khi cấp quyền quản trị, ghi nhật ký thay đổi |
| Bảo trì danh mục dùng chung | Lọc theo trạng thái → chọn nhiều bản ghi → rà soát hàng loạt → phê duyệt hoặc ngừng hoạt động → xuất biên bản | Hành động hàng loạt hiện rõ số bản ghi và hậu quả, có hoàn tác khi an toàn |
| Cập nhật hạng mục phí | Tìm theo mã/tên không dấu → sửa giá và hiệu lực trong ngăn kéo → xem chênh lệch trước/sau → xác nhận → lưu | Hiện giá cũ và giá mới cạnh nhau, bắt buộc ghi lý do khi thay đổi giá |
| Xử lý lỗi kết nối nguồn dữ liệu | Thẻ chỉ số báo lỗi → mở chi tiết nguyên nhân → thử lại → nếu vẫn lỗi, sao chép mã tra cứu gửi hỗ trợ | Không hiện số 0 giả khi lỗi; phân biệt “không có dữ liệu” và “không lấy được dữ liệu” |
| Tìm nhanh một bản ghi | Mở tìm kiếm toàn cục bằng phím tắt → gõ mã hoặc tên không dấu → chọn kết quả theo nhóm → mở đúng ngăn kéo chi tiết | Điều hướng hoàn toàn bằng bàn phím, kết quả hiện mã, tên, trạng thái và nhóm nghiệp vụ |

## 8. Kế hoạch nâng cấp theo pha

### Pha 1 — Nền tảng khung trang và hệ thống thiết kế

- Thanh trên cùng, thanh bên nâng cấp, đường dẫn phân cấp, vùng nội dung theo loại trang, phông chữ tiếng Việt cục bộ, bổ sung thành phần dùng chung ở mục 5.3.
- Nghiệm thu: mọi trang hiện trong khung mới mà không đổi nghiệp vụ; kiểm tra trực tiếp máy tính và điện thoại; không trang nào tràn ngang; menu theo vai trò giữ nguyên.

### Pha 2 — Trang tổng quan và danh sách trọng điểm

- Bàn làm việc quản trị ở mục 6.2; bảng nâng cấp áp dụng trước cho nhân viên, khoa/phòng, thuốc, hạng mục phí, người dùng và vai trò.
- Nghiệm thu: tìm một bản ghi bất kỳ trong tối đa ba thao tác từ trang tổng quan; bộ lọc giữ nguyên khi mở và đóng chi tiết; số liệu đối chiếu dữ liệu thật.

### Pha 3 — Biểu mẫu, ngăn kéo chi tiết và tìm kiếm toàn cục

- Biểu mẫu chia mục cho các biểu mẫu dài, ngăn kéo chi tiết cho danh sách trọng điểm, tìm kiếm toàn cục không dấu, ghim yêu thích và dùng gần đây.
- Nghiệm thu: lỗi biểu mẫu tìm thấy trong một lần quét mắt; rời trang chưa lưu có cảnh báo; tìm kiếm không dấu ra đúng bản ghi có dấu.

### Pha 4 — Hoàn thiện thương mại

- Trang giới thiệu sản phẩm, trợ giúp trong ứng dụng theo vai trò, hướng dẫn lần đầu, chế độ mật độ và chủ đề tối (khi đạt tương phản), bộ ảnh trình diễn máy tính và điện thoại sau đăng nhập.
- Nghiệm thu: người dùng mới hoàn thành ba luồng ở mục 7 không cần tài liệu ngoài; bộ ảnh trình diễn không chứa dữ liệu nhạy cảm.

Mỗi pha triển khai theo quy trình bắt buộc: lập kế hoạch, rà soát, phát triển, kiểm thử, rà soát lại, phát hành. Không gộp nhiều pha vào một lần thay đổi lớn khó kiểm chứng.

## 9. Tiêu chí nghiệm thu đo được

1. **Tiếp cận:** tương phản chữ tối thiểu 4.5:1; vùng bấm tối thiểu 44 điểm ảnh ở chế độ cảm ứng; điều hướng bàn phím tới mọi hành động; tiêu điểm luôn nhìn thấy; bảng có chú thích và tiêu đề cột đúng phạm vi; trạng thái không chỉ dựa vào màu; phóng to 200% không mất nội dung và hành động.
2. **Tiếng Việt:** 100% nhãn, nút, thông báo, trạng thái và tài liệu hiển thị có dấu đầy đủ; tìm kiếm không dấu và có dấu cho cùng kết quả; không còn chữ nước ngoài trên giao diện trừ tên riêng và mã kỹ thuật có giải thích.
3. **Hiệu quả thao tác:** từ trang tổng quan tới đúng bản ghi cần sửa tối đa ba thao tác; mở và đóng chi tiết không mất bộ lọc, trang và vị trí cuộn; lưu biểu mẫu lỗi chỉ rõ trường và cách sửa ngay tại chỗ.
4. **Dữ liệu trung thực:** mọi số liệu truy vết được tới nguồn thật; lỗi kết nối hiện trạng thái lỗi, không hiện số 0 hoặc số minh họa; hành động phá hủy nêu rõ đối tượng và hậu quả.
5. **Thiết bị:** kiểm tra trực tiếp trên web thật ở màn hình máy tính và điện thoại cho mỗi pha, kèm ảnh chụp sau đăng nhập; không tràn ngang, không cắt chữ, phiên đăng nhập không hết hạn bất thường trong lúc thao tác.
6. **Kiểm thử tự động:** mỗi thành phần và luồng mới có kiểm thử khóa hành vi; kiểm thử cũ liên quan vẫn đạt; không giảm độ phủ của các cổng kiểm tra hiện có.
7. **Thương mại:** trang tổng quan và ba luồng chính đủ chất lượng trình diễn cho bệnh viện; trợ giúp trong ứng dụng trả lời được câu hỏi thường gặp của từng vai trò; thời gian tải trang danh sách trọng điểm được đo và ghi lại trước/sau mỗi pha.

## 10. Phê duyệt của chuyên gia cấp cao

Tôi, với vai trò chuyên gia cấp cao về giao diện và trải nghiệm người dùng, đã nghiên cứu các hệ thống tương tự ở mục 3, đối chiếu hiện trạng thật của cổng ở mục 2 và **tự phê duyệt** bản thiết kế này làm chuẩn triển khai cho các vòng nâng cấp giao diện của cổng quản trị bệnh viện:

- Phê duyệt nguyên tắc thiết kế ở mục 4 và hệ thống thiết kế ở mục 5 làm chuẩn bắt buộc; trang nào tự chế màu, khoảng cách hoặc mẫu trạng thái riêng là không đạt.
- Phê duyệt bố cục khung trang, trang tổng quan, danh sách, biểu mẫu và chi tiết ở mục 6 cùng sáu luồng nghiệp vụ ở mục 7.
- Phê duyệt kế hoạch bốn pha ở mục 8 và tiêu chí nghiệm thu ở mục 9; không tuyên bố hoàn thành pha nào khi chưa kiểm tra trực tiếp trên web thật ở cả hai kích thước màn hình.
- Không phê duyệt việc sao chép giao diện của hãng khác, bịa số liệu trình diễn, thêm nút không có nghiệp vụ thật, hoặc đánh đổi tiếp cận và phân quyền để lấy vẻ đẹp.

Ký phê duyệt: **Chuyên gia cấp cao — giao diện và trải nghiệm người dùng** · Ngày 29/12/2026 · Trạng thái: **ĐÃ PHÊ DUYỆT, đủ điều kiện triển khai theo pha**.

## 11. Rủi ro và giới hạn trung thực

- Tài liệu này là thiết kế và kế hoạch, chưa phải giao diện đã triển khai. Không được báo cáo là “đã nâng cấp giao diện” cho tới khi từng pha đạt nghiệm thu ở mục 9 trên web thật.
- Nghiên cứu dựa trên nguồn công khai; giao diện nội bộ của các hãng thương mại không được truy cập và không được suy đoán chi tiết. Mẫu rút ra là mẫu phổ quát đã công bố.
- Chế độ tối, mật độ gọn và tìm kiếm toàn cục cần kiểm chứng hiệu năng trên dữ liệu danh mục lớn thật trước khi mở cho mọi vai trò.
- Mọi thay đổi khung trang phải giữ nguyên menu theo vai trò, nguyên tắc không hiện chức năng không có quyền và các cổng kiểm tra bảo mật hiện có.
