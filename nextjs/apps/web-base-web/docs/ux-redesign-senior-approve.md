# Thiết kế lại trải nghiệm người dùng cổng quản trị dữ liệu cơ sở — hồ sơ nghiên cứu và phê duyệt của chuyên gia cấp cao

> Tài liệu này là kết quả nghiên cứu ứng dụng hệ thống thông tin bệnh viện, hồ sơ bệnh án điện tử và bảng điều khiển quản trị dữ liệu nền tương tự, đồng thời là bản thiết kế giao diện, trải nghiệm và luồng nghiệp vụ cho cổng `web-base-web` để các vòng nâng cấp premium sau triển khai theo. Tài liệu không sao chép giao diện có bản quyền của hãng nào; chỉ rút ra mẫu thiết kế phổ quát, đối chiếu với hiện trạng thật của cổng và tự phê duyệt theo thẩm quyền đã được giao. Nền tham chiếu trực tiếp là hồ sơ đã phê duyệt của cổng anh em `web-base-hosp` (`nextjs/apps/web-base-hosp/docs/ux-redesign-senior-approve.md`, 29/12/2026) — cùng một họ sản phẩm Viet HIS, khác vai trò nghiệp vụ.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu cơ sở (dữ liệu nền dùng chung): từ điển, cơ sở, ứng dụng hệ thống, cấu hình toàn cục, dữ liệu cơ bản dược/lâm sàng, danh mục thuốc, danh mục thu phí, phục hồi chức năng, quản trị người dùng |
| Nền mã nguồn | Nhánh chính `V2.2` tại `2a59fdec6` |
| Nhánh nghiên cứu | `dot-3346-baseweb-ux-research` |
| Ngày lập | 30/12/2026 |
| Người thiết kế và phê duyệt | Chuyên gia cấp cao (senior) về giao diện và trải nghiệm người dùng — senior tự approve, ghi rõ ở mục 10 |
| Ngôn ngữ hiển thị | Tiếng Việt có dấu đầy đủ trên mọi nhãn, thông báo, trạng thái và tài liệu hướng dẫn |
| Mục tiêu thương mại | Đủ chất lượng để trình diễn, bán và triển khai thật tại bệnh viện Việt Nam, ngang tầm thị giác với cổng `web-base-hosp` đã nâng cấp premium, không dừng ở mức chuyển đổi kỹ thuật |

## 1. Tóm tắt quyết định

1. Giữ nguyên nghiệp vụ, dữ liệu thật, phân quyền và mọi cổng kiểm tra đã đạt; chỉ nâng cấp lớp trình bày, điều hướng và luồng thao tác. Không đổi ý nghĩa trường dữ liệu, không bịa số liệu, không thêm nút giả, không đổi route và nhãn nghiệp vụ đã đối chiếu với bản gốc.
2. Định vị lại cổng đúng bản chất của nó: đây không phải cổng nghiệp vụ khám chữa bệnh mà là **bảng điều khiển quản trị dữ liệu nền** — nơi một lần sửa mã danh mục, cấu hình hay quyền ứng dụng tác động xuống mọi cổng còn lại. Vì vậy thiết kế premium của cổng này phải toát lên ba phẩm chất: **chính xác** (mã, trạng thái hiệu lực, thứ tự hiển thị luôn đọc rõ), **kiểm soát được** (xem trước hậu quả, xác nhận theo mức nguy hiểm, nhật ký thay đổi) và **tra cứu cực nhanh** (tìm theo mã, tên có dấu/không dấu, mã vần). Đẹp mà thiếu ba phẩm chất này là trượt.
3. Chuyển cổng từ dạng “thanh bên chữ phẳng trên nền xám, nội dung bó hẹp 6xl” thành **bàn làm việc quản trị dữ liệu nền** cùng họ thị giác với `web-base-hosp` premium: thanh bên xanh biển sâu có thương hiệu và hồ sơ người dùng, thanh trên cùng cố định có tìm kiếm toàn cục và đường dẫn phân cấp, vùng nội dung rộng theo mật độ dữ liệu, thẻ chỉ số có ngữ cảnh, bảng dữ liệu chuyên nghiệp, biểu mẫu chia mục có thanh hành động cố định, ngăn kéo chi tiết không mất ngữ cảnh, và hệ trạng thái nhất quán.
4. Nâng cấp qua **thành phần dùng chung trước, trang sau**: phần lớn trong 37 trang của cổng đi qua cùng một bộ máy danh mục (`BaseCrudClient`, `ServerPagedBrowse`, bảng dùng chung của gói `ui-web`). Premium hoá bộ máy này một lần thì cả cổng lên hạng; sửa rời từng trang sẽ sinh 37 kiểu giao diện lệch nhau và không kiểm chứng nổi.
5. Mọi màn hình dùng chung một hệ thống thiết kế với cổng anh em: cùng mã màu ý nghĩa, kiểu chữ, khoảng cách, bo góc, đổ bóng, trạng thái tương tác và quy tắc tiếp cận. Điểm nhận diện riêng của cổng này là sắc nhấn xanh ngọc của dữ liệu nền và biểu tượng nhóm danh mục, để người dùng phân biệt được đang ở cổng nào mà vẫn thấy cùng một sản phẩm.
6. Nâng cấp theo bốn pha ở mục 8, mỗi pha có tiêu chí nghiệm thu đo được ở mục 9 và kế hoạch chia việc theo nhóm màn hình ở mục 8.5. Pha sau không bắt đầu khi pha trước chưa đạt kiểm tra trực tiếp trên web thật ở cả màn hình máy tính và điện thoại.

## 2. Hiện trạng cổng quản trị dữ liệu cơ sở

### 2.1. Quy mô và nền tảng đã có

- Cổng có **37 trang** theo thư mục `src/app`, phủ sáu nhóm màn hình: (A) đăng nhập, trang chủ, giới thiệu; (B) tổ chức và ứng dụng — cơ sở, chi tiết cơ sở, ứng dụng của cơ sở, ứng dụng hệ thống, cơ sở của ứng dụng; (C) quản trị hệ thống — từ điển, cấu hình toàn cục, người dùng và chi tiết người dùng; (D) dữ liệu cơ bản — 19 trang gồm đơn vị thuốc, dạng bào chế và liên hệ cách dùng, cách dùng thuốc, phân loại thuốc, vị trí, chẩn đoán, quốc tịch, dân tộc, phương thức nhập/xuất, chứng hậu Đông y, khoa, tính chất bệnh nhân, chức vụ, khu bệnh, nhóm thu phí, phương thức trả tiền mặt, từ điển dùng chung, đối chiếu mã lỗi; (E) danh mục lớn — thuốc và thu phí kèm trang chi tiết theo mã; (F) phục hồi chức năng — phân loại phí và khoản thu.
- Khung trang dùng chung nằm ở `src/components/Shell.tsx` (145 dòng): thanh bên trắng rộng cố định trên máy tính, xếp dọc trên điện thoại, có liên kết bỏ qua điều hướng, nhãn vùng cho trình đọc màn hình, vùng bấm 44 điểm ảnh và đánh dấu mục đang chọn. Điều hướng hiện có 5 nhóm, khoảng 34 mục. Đây là nền đúng về tiếp cận, phải giữ.
- Bộ máy danh mục dùng chung là tài sản lớn nhất của cổng: `BaseCrudClient.tsx` (khoảng 1.785 dòng) phục vụ phần lớn trang thêm/sửa/xoá danh mục, kèm `ServerPagedBrowse`, `ChargeFeeBrowse`, `OrgsClient`, `SystemAppsClient`, `DiagnoseLookup`. Sửa đúng chỗ này là nâng được gần như toàn cổng.
- Hệ mã thiết kế dùng chung đã tồn tại ở gói `design-tokens`: thang màu xanh ngọc, màu chữ đạt tương phản, màu trạng thái kèm chữ, lưới khoảng cách 4 điểm ảnh, bo góc, đổ bóng và vùng bấm tối thiểu 44 điểm ảnh. Gói `ui-web` đã có nút, cảnh báo, bảng, thẻ và trạng thái dùng chung.
- Lớp kiểu toàn cục đã có kiểu in ấn chỉ in nội dung chính, bảng vừa khổ giấy, đầu bảng lặp mỗi trang. Đây là tài sản phải bảo toàn khi làm đẹp, vì quản trị danh mục thường in danh sách để rà soát và ký duyệt.
- Trang chủ hiện hiển thị dữ liệu thật: biểu đồ số người khám 12 tháng, trạng thái kết nối năm nguồn dữ liệu, nhóm danh mục và bảng cách dùng thuốc tham chiếu. Nguyên tắc “chỉ hiện số thật, lỗi thật thì báo lỗi thật” là đúng chuẩn bệnh viện và phải giữ nguyên.
- Đăng nhập đã có kỷ luật an toàn: khoá gửi lặp đồng bộ để không đếm sai mật khẩu hai lần, lỗi hiện cố định trong trang, không mã xác thực hình ảnh vì bản gốc đang tắt. Thiết kế mới không được phá các kỷ luật này.

### 2.2. Điểm yếu khiến giao diện bị đánh giá đơn giản và sơ sài

| # | Quan sát từ mã nguồn hiện tại | Hệ quả với người dùng và với việc bán hàng |
| --- | --- | --- |
| 1 | Khung trang không có thanh trên cùng: không tìm kiếm toàn cục, không đường dẫn phân cấp, không chọn cơ sở, không hồ sơ người dùng cố định; tên sản phẩm chỉ là một dòng chữ xanh ngọc trên nền trắng | Người quản trị phải nhớ vị trí từng danh mục trong menu dài khoảng 34 mục; khi trình diễn cạnh cổng `web-base-hosp` premium, cổng này trông như sản phẩm của hãng khác, chưa hoàn thiện |
| 2 | Vùng nội dung bị giới hạn chiều rộng tối đa 6xl (khoảng 72rem) cho mọi trang, kể cả bảng danh mục thuốc, thu phí, chẩn đoán nhiều cột | Bảng bị chật, cuộn ngang sớm trên màn hình rộng; lãng phí không gian máy trạm quản trị, nơi bảng càng rộng càng ít sai sót |
| 3 | Thanh bên là danh sách chữ phẳng: không biểu tượng nhóm, không thu gọn, không ghim yêu thích, không mục dùng gần đây, nhóm “Dữ liệu cơ bản” dài 20 mục không có phân tầng thị giác | Quét mắt chậm, khó phân biệt nhóm dược, nhóm lâm sàng, nhóm hành chính trong cùng một danh sách dài; không tạo cảm giác “bàn làm việc” |
| 4 | Trang chủ lặp lại menu thành ba thẻ chữ đơn giản, và danh sách nhóm ở trang chủ (3 nhóm theo bản gốc) đã lệch với điều hướng thật ở thanh bên (5 nhóm, đã thêm khoa, khu bệnh, danh mục thuốc, thu phí, người dùng) | Hai nguồn sự thật về điều hướng mâu thuẫn nhau ngay trên cùng một cổng; người dùng mới không biết tin vào đâu, người trình diễn bị hỏi khó |
| 5 | Bảng danh mục còn cơ bản: bo góc nhỏ, gần như không đổ bóng hay phân cấp bề mặt (toàn cổng chỉ có một bóng đổ trung bình), chưa có thanh công cụ bảng thống nhất, ẩn/hiện cột, mật độ hiển thị, cố định cột mã khi cuộn ngang | Quản trị danh mục lớn chậm và dễ nhầm dòng; mỗi trang tự chế thêm nút lọc, nút hành động theo kiểu riêng |
| 6 | Biểu mẫu thêm/sửa chưa có mục lục mục, thanh hành động cố định, tóm tắt lỗi đầu biểu mẫu và cảnh báo chưa lưu theo một mẫu chung; trường mã kỹ thuật và tên nghiệp vụ chưa phân cấp thị giác | Dễ sửa nhầm mã đã dùng ở cổng khác, khó tìm trường lỗi, mất dữ liệu khi bấm nhầm; đào tạo nhân viên quản trị mới tốn thời gian |
| 7 | Thao tác nguy hiểm (sửa cấu hình toàn cục, cấp/thu quyền ứng dụng cho mọi cơ sở, khoá tài khoản, ngừng hiệu lực danh mục) chưa có mẫu xác nhận phân mức theo hậu quả và xem trước tác động | Một lần bấm nhầm ở cổng này lan xuống mọi cổng nghiệp vụ; giao diện không cảnh báo tương xứng với rủi ro thật |
| 8 | Chưa có tìm kiếm xuyên danh mục theo mã, tên không dấu và mã vần với gợi ý tức thời, dù dữ liệu đã có sẵn trường mã vần | Thao tác thường xuyên nhất của quản trị dữ liệu nền — “tìm đúng một mã” — vẫn phải đi qua nhiều lớp menu và từng trang riêng |
| 9 | Trang giới thiệu còn là trang tĩnh giới thiệu nền tảng gốc, chưa thành trang giới thiệu sản phẩm và trợ giúp trong ứng dụng theo vai trò | Khó bán hàng, khó đào tạo; bệnh viện phải tự viết tài liệu vận hành cho phần dữ liệu nền quan trọng nhất |
| 10 | Tài liệu kiểm kê route lập từ 11/12/2026 đã cũ so với mã hiện tại (nhiều trang sau này đã có dữ liệu thật, điều hướng đã mở rộng) | Thiết kế hay kiểm thử dựa trên tài liệu cũ sẽ sai trạng thái; mỗi nhóm màn hình phải kiểm chứng trực tiếp trên web thật trước khi nâng cấp, không suy từ tài liệu |

Kết luận hiện trạng: **nghiệp vụ và bộ máy danh mục đã đi trước giao diện**. Việc cần làm không phải vẽ lại cho đẹp, mà nâng lớp trình bày lên ngang tầm nghiệp vụ và ngang tầm cổng anh em đã premium, theo mẫu ở mục 3.

## 3. Nghiên cứu hệ thống tương tự

### 3.1. Hệ thống thương mại lớn: Epic và Oracle Health (Cerner)

- Epic tổ chức màn hình quanh “bảng tóm tắt” của từng đối tượng, thẻ thông tin tuỳ biến theo người dùng, cảnh báo có màu kèm chữ và danh sách công việc cá nhân. Bài học rút ra: mỗi vai trò có một bàn làm việc riêng, thông tin quan trọng nhất luôn ở cùng một vị trí.
- Oracle Health (Cerner) mạnh ở bố cục ba vùng: điều hướng bên trái, dữ liệu ở giữa, nhập liệu bên phải, để xem và ghi trên cùng một màn hình. Bài học rút ra: **không mất ngữ cảnh** — đang xem danh sách danh mục thì chi tiết mở cạnh bên, không nhảy trang làm mất vị trí cuộn và bộ lọc.
- Nghiên cứu khả dụng trên hồ sơ bệnh án điện tử ghi nhận các điểm gây khó chịu lặp lại: quá nhiều lần bấm, cuộn quá nhiều, bộ lọc mặc định che mất thông tin quan trọng, trạng thái không rõ ràng và không tuỳ biến được. Đây là danh sách “không được mắc” cho cổng quản trị: mặc định phải hiện đúng thứ cần xử lý, trạng thái phải đọc được thành chữ, thao tác thường xuyên phải ít bước nhất.

Áp dụng cho cổng dữ liệu cơ sở: bàn làm việc theo vai trò quản trị dữ liệu nền, chi tiết mã danh mục mở dạng ngăn kéo cạnh bảng, và khối “việc cần rà soát” thay cho trang chủ chỉ để xem.

### 3.2. Hệ thống mã nguồn mở: OpenMRS và Bahmni

- Bahmni (xây trên OpenMRS) công bố hướng thiết kế lại trải nghiệm với **màn hình chia đôi**: thông tin tham chiếu ở một bên, nhập liệu ở bên còn lại, nhằm giảm chuyển thẻ, giảm mất ngữ cảnh và giảm tải nhận thức. Phiên bản mới của Bahmni dùng hệ thống thiết kế Carbon, tìm kiếm toàn cục ở mọi nơi, biểu mẫu có tìm kiếm tức thời và ghim mục hay dùng, in một lần bấm.
- Bài học rút ra: dùng một hệ thống thiết kế có kỷ luật thay vì tự chế từng trang; tìm kiếm toàn cục là chức năng hạng nhất; mục hay dùng được ghim; in ấn và xuất dữ liệu một lần bấm từ đúng ngữ cảnh.

Áp dụng: giữ hệ mã thiết kế hiện có, bổ sung thành phần còn thiếu ở mục 5.3, thêm tìm kiếm toàn cục theo mã và ghim danh mục hay bảo trì trên thanh bên.

### 3.3. Bảng điều khiển quản trị và quản trị dữ liệu nền (master data)

Cổng này gần với **bảng điều khiển quản trị hệ thống** hơn là màn hình lâm sàng, nên phải học thêm mẫu của nhóm này (đã ghi nhận từ vòng kiểm kê route của chính cổng):

- Quản trị người dùng và tổ chức kiểu Okta / Azure AD: danh sách có tìm kiếm và phân trang phía máy chủ, chi tiết mở cạnh danh sách, thao tác nguy hiểm như khoá tài khoản và cấp quyền luôn có xác nhận nêu rõ đối tượng và hậu quả.
- Quản trị tham số hệ thống: bảng khoá–giá trị có kiểm tra hợp lệ, sửa một giá trị phải thấy giá trị cũ, giá trị mới và phạm vi ảnh hưởng trước khi lưu.
- Quản trị dữ liệu nền trong y tế (danh mục thuốc, chẩn đoán ICD-10, thuật ngữ dùng chung): mã đã phát hành thì không sửa tuỳ tiện, thay đổi đi qua hiệu lực theo thời gian và ngừng hiệu lực thay cho xoá cứng, luôn có nhật ký ai sửa gì khi nào, và cảnh báo trùng mã, trùng tên trước khi tạo mới.

Bài học rút ra cho cổng này: **mã là danh tính, trạng thái hiệu lực là vòng đời, nhật ký là bằng chứng**. Giao diện phải làm ba thứ đó nhìn thấy được, không giấu trong biểu mẫu phẳng.

### 3.4. Hệ thống bệnh viện tại Việt Nam: FPT eHospital, VNPT HIS, Viettel HIS

- FPT eHospital nhấn mạnh nguyên lý lấy người bệnh làm trung tâm, hàng đợi thông minh, đăng ký khám qua ứng dụng và ki-ốt, thanh toán trực tuyến, tích hợp chữ ký số, bệnh án điện tử và bảo hiểm y tế cho nhà quản lý.
- VNPT HIS nhấn mạnh tích hợp toàn bộ nghiệp vụ từ tiếp nhận đến xuất viện, quy trình theo quy định của cơ quan quản lý khám chữa bệnh, triển khai nhiều mô hình cơ sở và thanh toán viện phí trực tuyến.
- Viettel HIS nhấn mạnh quản lý chặt dữ liệu người bệnh và bảo hiểm y tế, quản lý khoa/phòng, dược, vật tư, viện phí và phù hợp nhiều quy mô bệnh viện.

Bài học rút ra: giao diện phải nói ngôn ngữ nghiệp vụ Việt Nam (danh mục thuốc, hạng mục thu phí, chẩn đoán, chứng hậu Đông y, cơ sở, khoa/phòng), hiện rõ trạng thái hiệu lực và đồng bộ, và trang chủ phải phục vụ người quản trị ra quyết định rà soát dữ liệu nền. Đây cũng là lợi thế cạnh tranh: cổng đã có nghiệp vụ Việt Nam thật, chỉ cần trình bày xứng tầm.

### 3.5. Chuẩn tiếp cận và mẫu dữ liệu dày

- Bảng dữ liệu là nơi cổng quản trị đạt hay trượt chuẩn tiếp cận: phải là bảng thật có chú thích, tiêu đề cột có phạm vi, nút sắp xếp thật kèm trạng thái sắp xếp cho trình đọc màn hình, và trạng thái truyền đạt bằng chữ chứ không chỉ bằng màu.
- Biểu mẫu quản trị cần nhãn nhìn thấy được cho mọi trường, lỗi mô tả cách sửa, tóm tắt lỗi, không dùng chữ gợi ý thay cho nhãn, và giữ lại dữ liệu khi bị gián đoạn.
- Mã thiết kế phải mang ý nghĩa nghiệp vụ (hiệu lực, ngừng hiệu lực, cảnh báo, nguy hiểm, thông tin, trung tính) thay vì tên màu thuần tuý, để đổi chủ đề mà không đổi ý nghĩa.

### 3.6. Nguồn tham khảo công khai

1. So sánh trải nghiệm Epic và Cerner/Oracle Health, bảng tóm tắt và cảnh báo: <https://nurseseducator.com/nurses-complete-guide-to-the-top-2-ehr-systems-epic-vs-cerner-2026/>
2. Khác biệt luồng công việc Epic, Cerner, Meditech và bố cục ba vùng: <https://residencyadvisor.com/resources/medical-technology-advancements/epic-vs-cerner-vs-meditech-subtle-workflow-differences-for-attendings>
3. Bảng tổng hợp nghiên cứu khả dụng hồ sơ bệnh án điện tử: <https://pmc.ncbi.nlm.nih.gov/articles/PMC11705737/table/Tab1/>
4. Thiết kế lại trải nghiệm Bahmni, màn hình chia đôi và hệ thống thiết kế Carbon: <https://talk.openmrs.org/t/bahmni-ux-redesign/47122>
5. Bahmni phiên bản mới: tìm kiếm toàn cục, ghim mục hay dùng, in một lần bấm: <https://www.bahmni.org/campaigns/view-campaign/KciFxGvpCDAzYK-S0YfUg7xCVCofdkpsiT0vUtevaTtnrFNCm3otYctSNFD4D11jZpDbEpNclgRyySo004CxZ5hae2Mbkhjp>
6. FPT eHospital, VNPT HIS, Viettel HIS và các hệ thống quản lý bệnh viện tại Việt Nam: <https://fpt-is.com/goc-nhin-so/phan-mem-quan-ly-benh-vien/>
7. Tiếp cận trong cổng dữ liệu dày, bảng dữ liệu là bài kiểm tra quyết định: <https://medium.com/@chandradevisetti/accessibility-in-data-heavy-portals-the-table-is-the-test-9ea9fa219f91>
8. Mẫu giao diện và hệ thống thiết kế cho ứng dụng y tế: <https://www.themomentum.ai/blog/healthcare-app-design-ui-patterns-design-systems>
9. Hồ sơ nghiên cứu và phê duyệt của cổng anh em `web-base-hosp` trong cùng kho mã (mục 3 của tài liệu đó) — nền trực tiếp của tài liệu này.

## 4. Nguyên tắc thiết kế đã phê duyệt

1. **Việc cần rà soát lên trước.** Trang chủ và đầu mỗi danh sách trả lời: danh mục nào có mã trùng hoặc thiếu mã vần, cấu hình nào vừa thay đổi, nguồn dữ liệu nào lỗi kết nối, tài khoản nào đang bị khoá. Số liệu trang trí bị loại bỏ.
2. **Không mất ngữ cảnh.** Bộ lọc, vị trí cuộn, trang đang xem và bản ghi đang chọn được giữ khi mở chi tiết, sửa và quay lại. Chi tiết mở dạng ngăn kéo hoặc vùng cạnh bên trên máy tính, toàn màn hình trên điện thoại.
3. **Một mẫu cho một việc, nâng qua bộ máy dùng chung.** Mọi danh sách dùng cùng thanh công cụ bảng; mọi biểu mẫu dùng cùng bố cục mục và thanh hành động; mọi trạng thái dùng cùng bộ nhãn. Người dùng học một lần, dùng khắp cổng; đội phát triển sửa một chỗ, cả cổng được hưởng.
4. **Mã là danh tính, hiệu lực là vòng đời.** Mã danh mục luôn hiện cạnh tên, dùng kiểu chữ đều cột; trạng thái hiệu lực/ngừng hiệu lực là nhãn chữ kèm màu; ngừng hiệu lực được ưu tiên trình bày hơn xoá cứng, và mọi thay đổi quan trọng đều xem trước được hậu quả.
5. **Chữ đi cùng màu, biểu tượng đi cùng chữ.** Không trạng thái nào chỉ dựa vào màu; không nút biểu tượng nào thiếu nhãn cho trình đọc màn hình và chú thích khi di chuột.
6. **Tiếng Việt có dấu, thuật ngữ nghiệp vụ chuẩn.** Mọi nhãn hiển thị có dấu đầy đủ; mã kỹ thuật chỉ hiện phụ dưới tên nghiệp vụ. Tìm kiếm chấp nhận gõ không dấu, gõ tắt mã và gõ mã vần.
7. **Nhanh cho người dùng chuột, đủ lớn cho cảm ứng.** Mật độ gọn cho bảng quản trị trên máy trạm nhưng vùng bấm không dưới 44 điểm ảnh ở chế độ cảm ứng; phím tắt cho thao tác lặp lại.
8. **Trung thực dữ liệu.** Số liệu, xu hướng và trạng thái kết nối đều từ dữ liệu thật; chưa có dữ liệu thì hiện trạng thái rỗng có hướng dẫn, không vẽ số minh hoạ; lỗi kết nối không bao giờ hiện thành số 0.
9. **Cùng họ với cổng anh em, khác vai rõ ràng.** Khung trang, thẻ, bảng, biểu mẫu dùng chung ngôn ngữ thị giác với `web-base-hosp` premium; sắc nhấn xanh ngọc và biểu tượng dữ liệu nền là dấu nhận diện riêng của cổng này. Không tự chế một hệ màu thứ ba.
10. **Đẹp có kỷ luật.** Phân cấp thị giác bằng khoảng cách, cỡ chữ và độ đậm trước khi dùng màu; màu thương hiệu dùng tiết chế cho hành động chính và điểm nhấn, không nhuộm toàn màn hình.

## 5. Hệ thống thiết kế (design system): mã thiết kế (tokens) và thành phần

### 5.1. Mã màu và ý nghĩa

Giữ thang xanh ngọc hiện có trong gói `design-tokens` làm màu thương hiệu của cổng, đặt trên khung xanh biển sâu cùng họ với cổng anh em, bổ sung lớp ý nghĩa để mọi trang dùng cùng một ngôn ngữ:

| Mã ý nghĩa | Dùng cho | Quy tắc |
| --- | --- | --- |
| Thương hiệu chính | Nút hành động chính, mục menu đang chọn, liên kết | Mỗi màn hình chỉ một hành động chính nổi bật nhất |
| Khung điều hướng | Thanh bên, dải thương hiệu, hồ sơ người dùng | Xanh biển sâu cùng họ `web-base-hosp`, chữ trắng đạt tương phản, sắc nhấn xanh ngọc cho mục đang chọn |
| Nền trang | Nền ngoài vùng nội dung | Xám rất nhạt để thẻ trắng nổi rõ, không dùng nền trắng toàn trang |
| Bề mặt thẻ | Thẻ, bảng, biểu mẫu, ngăn kéo | Trắng, viền nhạt, đổ bóng nhẹ khi nổi trên nền, bo góc 12 |
| Chữ chính / chữ phụ / chữ mờ | Tiêu đề, nội dung, chú thích | Tương phản tối thiểu 4.5:1 cho chữ thường |
| Hiệu lực / thành công | Đang hiệu lực, đã đồng bộ, kết nối được | Luôn kèm chữ trạng thái và biểu tượng |
| Cảnh báo | Thiếu mã vần, trùng tên nghi ngờ, sắp ngừng hiệu lực, chưa đồng bộ | Kèm hành động khắc phục ngay tại chỗ |
| Nguy hiểm | Ngừng hiệu lực, khoá tài khoản, thu quyền, lỗi kết nối, xoá | Hành động phá huỷ phải xác nhận phân mức và ghi rõ đối tượng |
| Thông tin | Gợi ý, thay đổi mới, hướng dẫn | Không dùng cho lỗi; lỗi có mẫu riêng |

Chế độ tối chỉ triển khai khi mọi cặp màu chữ/nền đạt tương phản và biểu đồ, nhãn trạng thái được kiểm tra riêng; không đảo màu tự động.

### 5.2. Kiểu chữ, khoảng cách, hình khối

- Phông chữ: ưu tiên phông hỗ trợ tiếng Việt tốt (Be Vietnam Pro hoặc Noto Sans) tải cục bộ để không phụ thuộc mạng ngoài bệnh viện; dự phòng phông hệ thống. Mã danh mục, mã vần và chữ số dùng dạng đều cột.
- Thang cỡ chữ: tiêu đề trang 24, tiêu đề mục 18, nội dung 14–16, chú thích 12–13. Không dùng chữ dưới 12 cho thông tin nghiệp vụ.
- Khoảng cách theo lưới 4 điểm ảnh; đệm thẻ 16–24; khoảng cách giữa các khối 16–24; hàng bảng cao 44 ở mật độ thường, 36 ở mật độ gọn cho chuột, và vùng bấm cảm ứng vẫn đạt 44 nhờ đệm vùng chạm.
- Bo góc: thẻ và ngăn kéo 12, nút và trường nhập 8, nhãn trạng thái bo tròn hoàn toàn. Đổ bóng chỉ cho lớp nổi (menu, ngăn kéo, hộp thoại) và thẻ chỉ số, không đổ bóng mọi khối.

### 5.3. Thành phần bắt buộc bổ sung vào thư viện dùng chung

| Thành phần | Đặc tả ngắn | Thay thế tình trạng hiện tại |
| --- | --- | --- |
| Thanh trên cùng | Tìm kiếm toàn cục, chọn cơ sở, trợ giúp, hồ sơ người dùng, đường dẫn phân cấp | Chưa có |
| Thanh bên nâng cấp | Nhóm nghiệp vụ có biểu tượng, thu gọn thành dải biểu tượng, ghim danh mục hay dùng, dùng gần đây, huy hiệu số việc chờ rà soát | Danh sách chữ phẳng khoảng 34 mục |
| Nguồn điều hướng duy nhất | Một cấu hình điều hướng dùng chung cho thanh bên, trang chủ và tìm kiếm toàn cục | Trang chủ và thanh bên đang lệch nhau (3 nhóm so với 5 nhóm) |
| Thẻ chỉ số | Giá trị, nhãn, trạng thái hoặc xu hướng có chữ, thời điểm cập nhật, liên kết đi sâu, trạng thái lỗi riêng | Thẻ chữ đơn giản lặp lại menu |
| Thanh công cụ bảng | Tìm kiếm mã/tên/mã vần, bộ lọc trạng thái hiệu lực, cột hiển thị, mật độ, xuất dữ liệu, in, hành động hàng loạt | Mỗi trang tự chế |
| Bảng nâng cấp | Sắp xếp, chọn hàng, cố định tiêu đề và cột mã, nhãn hiệu lực, hành động hàng, phân trang có tổng số | Bảng cơ bản bo góc nhỏ |
| Ngăn kéo chi tiết | Xem nhanh và sửa tại chỗ, hiện mã, hiệu lực, nhật ký thay đổi, giữ bộ lọc và vị trí cuộn của danh sách | Nhảy trang mất ngữ cảnh |
| Biểu mẫu chia mục | Mục lục mục, thanh hành động cố định, tóm tắt lỗi, cảnh báo chưa lưu, cảnh báo trùng mã/trùng tên, trường mã khoá khi đã phát hành | Biểu mẫu dài một cột |
| Nhãn trạng thái | Màu, biểu tượng và chữ đi cùng nhau; một bộ từ vựng duy nhất: hiệu lực, ngừng hiệu lực, bị khoá, chờ rà soát, lỗi kết nối | Nhãn tự chế theo trang |
| Xác nhận phân mức | Mức thường xác nhận một bước; mức nguy hiểm nêu đối tượng, hậu quả lan xuống cổng khác, bắt gõ lại mã hoặc ghi lý do | Xác nhận chung chung |
| Xem trước thay đổi | Giá trị cũ và mới cạnh nhau cho cấu hình, giá thu phí, quyền ứng dụng; chênh lệch được tô rõ kèm chữ | Lưu thẳng không thấy hậu quả |
| Trạng thái rỗng/tải/lỗi | Minh hoạ nhẹ, nguyên nhân, hành động khắc phục, nút thử lại; phân biệt “không có dữ liệu” và “không lấy được dữ liệu” | Chữ thông báo đơn lẻ |
| Thông báo thoáng | Xác nhận việc đã xong kèm tên và mã bản ghi, có hoàn tác khi an toàn, không dùng cho cảnh báo quan trọng | Thiếu mẫu thống nhất |
| Tìm kiếm toàn cục | Gợi ý theo nhóm danh mục, không dấu và theo mã vần, phím tắt mở nhanh, điều hướng bàn phím đầy đủ | Chưa có |

Mọi thành phần phải có trạng thái: mặc định, di chuột, tiêu điểm bàn phím, đang bấm, vô hiệu hoá có lý do, đang tải và lỗi. Thiếu một trạng thái là chưa đạt nghiệm thu.

## 6. Thiết kế các màn hình chính theo nhóm

### 6.1. Nhóm A — Khung trang, đăng nhập, trang chủ, giới thiệu, trang lỗi

- **Khung trang.** Máy tính: thanh bên trái 264–288 điểm ảnh xanh biển sâu, thu gọn còn 72; thanh trên cùng cao 56 cố định có tìm kiếm toàn cục, chọn cơ sở, trợ giúp và hồ sơ người dùng; vùng nội dung tối đa 1600 điểm ảnh cho bảng rộng, 960 cho biểu mẫu và trang đọc. Không còn giới hạn 6xl cho mọi trang. Điện thoại: thanh trên cùng gọn, menu mở dạng ngăn kéo toàn chiều cao, hành động chính cố định dưới cùng khi biểu mẫu dài. Không cuộn ngang menu, không cắt chữ nhãn.
- **Điều hướng.** Năm nhóm hiện tại được giữ nguyên route và nhãn, chỉ thêm biểu tượng, phân tầng thị giác và ghim yêu thích: Trang chủ; Quản trị hệ thống; Tổ chức; Dữ liệu cơ bản; Chức năng bổ sung. Nhóm Dữ liệu cơ bản dài được chia tầng thị giác phụ theo cụm dược, lâm sàng, hành chính mà không đổi route. Mục không có quyền thì không hiện, đúng nguyên tắc phân quyền hiện tại; menu tĩnh của bản gốc không bị diễn giải lại thành quyền.
- **Trang chủ — bàn làm việc dữ liệu nền.** Từ trên xuống: hàng chào theo vai trò kèm cơ sở đang làm việc và thời điểm cập nhật; bốn thẻ chỉ số thật (cơ sở và ứng dụng đang hiệu lực, danh mục thuốc và thu phí đang hiệu lực, người dùng và tài khoản bị khoá, trạng thái kết nối năm nguồn dữ liệu) bấm vào đi thẳng tới danh sách đã lọc sẵn; khối “Việc cần rà soát” (nguồn dữ liệu lỗi, danh mục thiếu mã vần hoặc nghi trùng, cấu hình vừa thay đổi) rỗng thì hiện “Không có việc chờ” kèm thời điểm kiểm tra; biểu đồ số người khám 12 tháng giữ nguyên dữ liệu thật, bổ sung bảng số liệu đi kèm cho trình đọc màn hình; lối tắt theo vai trò và mục dùng gần đây thay cho ba thẻ lặp lại menu. Bảng cách dùng thuốc tham chiếu hiện tại thu về một khối phụ có nhãn rõ “dữ liệu tham chiếu”, không chiếm vị trí trung tâm của trang chủ nữa.
- **Đăng nhập.** Trình bày thương hiệu bệnh viện và tên sản phẩm cùng họ với cổng anh em, một biểu mẫu duy nhất, lỗi rõ nguyên nhân không lộ thông tin tài khoản, hỗ trợ trình quản lý mật khẩu và dán mật khẩu, giữ nguyên khoá gửi lặp và không mã xác thực hình ảnh. Liên kết đăng nhập chung và phạm vi phiên được giải thích bằng tiếng Việt có dấu ngay tại chỗ.
- **Giới thiệu và trợ giúp.** Trang giới thiệu chuyển từ giới thiệu nền tảng gốc thành giới thiệu sản phẩm và hướng dẫn theo vai trò quản trị dữ liệu nền: danh mục nào sửa ở đâu, quy tắc mã và hiệu lực, thao tác nguy hiểm cần lưu ý. Nội dung chỉ nói điều sản phẩm làm thật.
- **Trang lỗi.** Không có quyền, không tìm thấy, lỗi hệ thống và mất kết nối dùng chung mẫu: biểu tượng, tiêu đề tiếng Việt có dấu, nguyên nhân khả thi, hành động tiếp theo và mã tra cứu khi cần hỗ trợ.

### 6.2. Nhóm B — Tổ chức và ứng dụng

- **Quản lý cơ sở** trình bày dạng cây tổ chức kết hợp bảng: cơ sở cha–con nhìn thấy cấu trúc, mã và trạng thái hiệu lực luôn hiện, chi tiết mở ngăn kéo gồm thông tin liên hệ, phân loại và ứng dụng được cấp quyền.
- **Ứng dụng hệ thống và cơ sở của ứng dụng** trình bày dạng ma trận cấp quyền đọc được: ứng dụng nào đang mở cho cơ sở nào, cấp/thu quyền từng cơ sở là thao tác thường, cấp/thu cho mọi cơ sở là thao tác nguy hiểm phải xác nhận phân mức cao và xem trước danh sách cơ sở bị ảnh hưởng.
- Mọi thay đổi quyền đều ghi nhật ký và hiện thông báo thoáng nêu rõ ứng dụng, cơ sở và chiều thay đổi.

### 6.3. Nhóm C — Quản trị hệ thống: từ điển, cấu hình toàn cục, người dùng

- **Quản lý từ điển** trình bày cây loại từ điển bên trái, mục từ điển bên phải theo mẫu chia đôi: chọn loại thì danh sách mục lọc theo, sửa mục trong ngăn kéo, trạng thái cho phép sửa hiện thành nhãn chữ rõ ràng.
- **Cấu hình toàn cục** là màn hình nguy hiểm nhất của cổng: bảng khoá–giá trị có tìm kiếm theo mã và tên, sửa giá trị phải qua xem trước cũ–mới, ghi lý do, xác nhận phân mức cao; giá trị nhạy cảm không hiện toàn văn khi không cần. Không có nút sửa nhanh một chạm trên bảng này.
- **Quản trị người dùng** theo mẫu bảng điều khiển quản trị: tìm theo tài khoản, mã nhân viên, tên, khoa; nhãn khoá tài khoản nổi bật kèm chữ; chi tiết người dùng mở ngăn kéo hoặc trang chi tiết có cơ sở, khoa, trạng thái và hành động khoá/mở khoá có xác nhận nêu rõ tài khoản.

### 6.4. Nhóm D — Dữ liệu cơ bản (19 trang)

- Toàn nhóm dùng chung một mẫu danh sách và biểu mẫu của bộ máy dùng chung ở mục 6.6 và 6.7; khác biệt chỉ ở cột và trường nghiệp vụ. Đây là nhóm hưởng lợi lớn nhất từ premium hoá bộ máy dùng chung và cũng là nhóm cấm tự chế giao diện riêng.
- **Cụm dược** (đơn vị thuốc, dạng bào chế, cách dùng, phân loại thuốc, phương thức nhập/xuất): mã vần hiện cạnh mã để tra cứu nhanh; màn hình liên hệ dạng bào chế – cách dùng trình bày hai cột chọn–đã chọn rõ ràng, thay đổi liên hệ phải xem trước số liên hệ thêm/bớt trước khi lưu.
- **Cụm lâm sàng** (chẩn đoán, chứng hậu Đông y, khoa, khu bệnh, tính chất bệnh nhân, chức vụ, vị trí): chẩn đoán hiện mã ICD-10 nổi bật cạnh tên, tra cứu theo mã ICD, tên không dấu và mã vần; khoa và khu bệnh hiện quan hệ thuộc cơ sở rõ ràng.
- **Cụm hành chính** (quốc tịch, dân tộc, nhóm thu phí, phương thức trả tiền mặt, từ điển dùng chung, đối chiếu mã lỗi): bảng gọn mật độ cao, tìm kiếm tức thời, thứ tự hiển thị sửa được bằng trường số có kiểm tra trùng thứ tự trong cùng nhóm.

### 6.5. Nhóm E — Danh mục lớn: thuốc và thu phí; Nhóm F — Phục hồi chức năng

- **Danh mục thuốc và danh mục thu phí** là bảng lớn nhất cổng: phân trang phía máy chủ, thanh công cụ đầy đủ, cột mã cố định khi cuộn ngang, lọc theo nhóm và trạng thái hiệu lực, trang chi tiết theo mã trình bày dạng hồ sơ danh mục gồm thông tin chung, phân loại, hiệu lực và nhật ký thay đổi. Giá thu phí hiển thị dạng số đều cột kèm đơn vị; sửa giá phải xem trước chênh lệch và ghi lý do.
- **Phục hồi chức năng** (phân loại phí, khoản thu) dùng cùng mẫu danh mục lớn thu gọn: phân loại là bộ lọc chính của khoản thu, liên kết hai chiều giữa phân loại và khoản thu nhìn thấy được, không bắt người dùng nhớ mã phân loại.

### 6.6. Mẫu danh sách và bảng dữ liệu dùng chung

- Đầu trang: đường dẫn phân cấp, tiêu đề, mô tả một dòng, hành động chính “Thêm mới” khi có quyền, hành động phụ xuất dữ liệu và in ở cùng một hàng trên máy tính.
- Thanh công cụ: ô tìm kiếm theo mã/tên không dấu/mã vần, bộ lọc trạng thái hiệu lực và nhóm, nút xoá lọc, số kết quả đang hiện trên tổng số.
- Bảng: cột mã cố định bên trái khi cuộn ngang, tiêu đề cố định khi cuộn dọc, sắp xếp bằng nút thật, chọn hàng bằng hộp kiểm có nhãn, hành động hàng gom vào menu có chữ, nhãn hiệu lực thống nhất, hàng ngừng hiệu lực giảm độ nổi bật nhưng vẫn đọc rõ chữ.
- Chân bảng: phân trang có chọn số dòng, nhảy trang và tổng số bản ghi; giữ bộ lọc trên địa chỉ trang để chia sẻ liên kết và quay lại không mất ngữ cảnh.
- Điện thoại: mỗi hàng thành thẻ tóm tắt gồm mã, tên, trạng thái và hành động chính; không ép bảng nhiều cột vào màn hình hẹp.

### 6.7. Mẫu biểu mẫu thêm/sửa và chi tiết bản ghi

- Biểu mẫu chia mục theo nghiệp vụ (thông tin chung, phân loại, hiệu lực, ghi chú) với mục lục bên trái trên máy tính, thanh mục cuộn ngang trên điện thoại. Trường mã và tên là hai trường đầu tiên, phân cấp thị giác rõ; mã đã phát hành và đã được dùng ở cổng khác thì khoá sửa kèm giải thích, muốn đổi phải qua quy trình ngừng hiệu lực và tạo mã mới.
- Trường nhập có nhãn nhìn thấy, dấu bắt buộc kèm chữ “bắt buộc”, gợi ý định dạng dưới trường, lỗi hiện ngay dưới trường và tóm tắt lỗi đầu biểu mẫu có liên kết tới từng trường. Cảnh báo trùng mã, trùng tên và thiếu mã vần hiện ngay khi nhập, trước khi lưu.
- Thanh hành động cố định dưới cùng: Lưu, Lưu và thêm tiếp khi phù hợp, Huỷ. Rời trang khi chưa lưu phải hỏi xác nhận. Lưu thành công quay về danh sách giữ nguyên bộ lọc và hiện thông báo thoáng có tên và mã bản ghi.
- Chi tiết bản ghi mở ngăn kéo bên phải rộng 480–640 điểm ảnh trên máy tính: tiêu đề là tên bản ghi, phụ đề là mã và trạng thái hiệu lực, các thẻ thông tin theo nhóm, lịch sử thay đổi và hành động sửa/ngừng hiệu lực. Trên điện thoại ngăn kéo thành trang toàn màn hình có nút quay lại giữ ngữ cảnh danh sách.
- Trường chọn từ danh mục dùng ô tìm kiếm gợi ý không dấu, hiện cả mã và tên; không bắt người dùng nhớ mã.

## 7. Luồng nghiệp vụ chính đã thiết kế

| Luồng | Các bước chuẩn | Điểm kiểm soát trải nghiệm |
| --- | --- | --- |
| Thêm mã danh mục mới | Chọn nhóm danh mục → Thêm mới → nhập mã, tên, mã vần → kiểm tra trùng ngay khi nhập → chọn phân loại và hiệu lực → lưu → quay về danh sách đã lọc tới bản ghi mới | Trùng mã chặn lưu kèm liên kết tới bản ghi trùng; mã vần gợi ý tự động nhưng sửa được; thông báo thành công nêu mã vừa tạo |
| Ngừng hiệu lực một mã đang dùng | Tìm mã → mở ngăn kéo chi tiết → xem nơi đang dùng và hậu quả → ghi lý do → xác nhận phân mức → ngừng hiệu lực | Ưu tiên ngừng hiệu lực hơn xoá cứng; bản ghi vẫn tra cứu được với nhãn “Ngừng hiệu lực”; có đường khôi phục khi an toàn |
| Liên hệ dạng bào chế – cách dùng | Mở dạng bào chế → cột trái chọn cách dùng, cột phải danh sách đã liên hệ → xem trước thêm/bớt → lưu | Không mất lựa chọn khi tìm kiếm trong cột; chênh lệch hiện thành chữ trước khi lưu |
| Cấp quyền ứng dụng cho cơ sở | Mở ứng dụng → ma trận cơ sở → cấp/thu từng cơ sở hoặc mọi cơ sở → xem trước danh sách bị ảnh hưởng → xác nhận theo mức → lưu | Cấp/thu mọi cơ sở là mức nguy hiểm cao nhất của nhóm B; nhật ký ghi rõ người thao tác và phạm vi |
| Sửa cấu hình toàn cục | Tìm cấu hình theo mã/tên → mở sửa → xem giá trị cũ và mới cạnh nhau → ghi lý do bắt buộc → xác nhận phân mức cao → lưu | Không sửa nhanh trên bảng; giá trị nhạy cảm che mặc định; sau lưu hiện tóm tắt thay đổi để đối chiếu |
| Khoá và mở khoá tài khoản | Tìm người dùng → mở chi tiết → khoá hoặc mở khoá → xác nhận nêu rõ tài khoản và hậu quả phiên đăng nhập → lưu | Nhãn khoá luôn kèm chữ; hành động nguy hiểm tách khỏi hành động thường trong giao diện |
| Tra cứu chẩn đoán và danh mục lớn | Mở tìm kiếm toàn cục bằng phím tắt → gõ mã ICD, mã thuốc, tên không dấu hoặc mã vần → chọn kết quả theo nhóm → mở đúng ngăn kéo chi tiết | Điều hướng hoàn toàn bằng bàn phím; kết quả hiện mã, tên, trạng thái hiệu lực và nhóm danh mục |
| Cập nhật giá hạng mục thu phí | Tìm theo mã/tên không dấu → sửa giá và hiệu lực → xem chênh lệch trước/sau → ghi lý do → xác nhận → lưu | Giá cũ và giá mới cạnh nhau, số đều cột kèm đơn vị; thay đổi giá không có lý do thì không lưu được |

## 8. Kế hoạch nâng cấp theo pha và theo nhóm màn hình

### 8.1. Pha 1 — Nền tảng khung trang và hệ thống thiết kế

- Thanh trên cùng, thanh bên nâng cấp, đường dẫn phân cấp, vùng nội dung theo loại trang, phông chữ tiếng Việt cục bộ, nguồn điều hướng duy nhất cho thanh bên, trang chủ và tìm kiếm, bổ sung thành phần dùng chung ở mục 5.3.
- Nghiệm thu: mọi trang hiện trong khung mới mà không đổi nghiệp vụ; kiểm tra trực tiếp máy tính và điện thoại; không trang nào tràn ngang; điều hướng và phân quyền giữ nguyên; trang chủ hết lệch nhóm với thanh bên.

### 8.2. Pha 2 — Trang chủ và bộ máy danh mục dùng chung

- Bàn làm việc dữ liệu nền ở mục 6.1; bảng nâng cấp và thanh công cụ bảng áp dụng trong bộ máy dùng chung, kiểm chứng trước trên một trang đại diện của mỗi nhóm B, C, D, E, F rồi mới mở cho toàn nhóm.
- Nghiệm thu: tìm một mã bất kỳ trong tối đa ba thao tác từ trang chủ; bộ lọc giữ nguyên khi mở và đóng chi tiết; số liệu thẻ chỉ số đối chiếu dữ liệu thật; in danh sách vẫn vừa khổ giấy như trước.

### 8.3. Pha 3 — Biểu mẫu, ngăn kéo chi tiết, xác nhận phân mức và tìm kiếm toàn cục

- Biểu mẫu chia mục, ngăn kéo chi tiết kèm nhật ký, xem trước thay đổi và xác nhận phân mức cho cấu hình toàn cục, cấp quyền ứng dụng, khoá tài khoản, ngừng hiệu lực và sửa giá; tìm kiếm toàn cục không dấu theo mã và mã vần; ghim danh mục hay dùng và mục dùng gần đây.
- Nghiệm thu: lỗi biểu mẫu tìm thấy trong một lần quét mắt; rời trang chưa lưu có cảnh báo; tìm kiếm không dấu ra đúng bản ghi có dấu; thao tác nguy hiểm không thực hiện được bằng một lần bấm vô ý.

### 8.4. Pha 4 — Hoàn thiện thương mại

- Trang giới thiệu sản phẩm và trợ giúp trong ứng dụng theo vai trò, hướng dẫn lần đầu, chế độ mật độ và chủ đề tối khi đạt tương phản, bộ ảnh trình diễn máy tính và điện thoại sau đăng nhập.
- Nghiệm thu: người dùng mới hoàn thành ba luồng ở mục 7 không cần tài liệu ngoài; bộ ảnh trình diễn không chứa dữ liệu nhạy cảm; cổng đặt cạnh `web-base-hosp` premium trong cùng buổi trình diễn mà không lệch họ thị giác.

Mỗi pha triển khai theo quy trình bắt buộc: lập kế hoạch, rà soát, phát triển, kiểm thử, rà soát lại, phát hành. Không gộp nhiều pha vào một lần thay đổi lớn khó kiểm chứng.

### 8.5. Kế hoạch chia việc premium theo nhóm màn hình

Chia việc theo đường dẫn không chồng nhau, một chủ sở hữu duy nhất cho khung trang dùng chung, bộ máy danh mục dùng chung chỉ sửa ở một lát việc rồi các nhóm màn hình còn lại kiểm chứng trên bộ máy đó:

| Lát việc | Phạm vi màn hình | Nội dung premium chính | Phụ thuộc |
| --- | --- | --- | --- |
| 1. Khung và đăng nhập | Nhóm A: khung trang, đăng nhập, trang lỗi | Thanh bên xanh biển sâu, thanh trên cùng, đường dẫn phân cấp, nguồn điều hướng duy nhất, đăng nhập cùng họ thị giác | Không; làm trước |
| 2. Trang chủ và giới thiệu | Nhóm A: trang chủ, giới thiệu/trợ giúp | Thẻ chỉ số thật, khối việc cần rà soát, biểu đồ kèm bảng số, lối tắt theo vai trò | Lát 1 |
| 3. Bộ máy danh mục dùng chung | Thành phần dùng chung phục vụ nhóm B–F | Thanh công cụ bảng, bảng nâng cấp, biểu mẫu chia mục, ngăn kéo chi tiết, nhãn trạng thái, xác nhận phân mức, xem trước thay đổi | Lát 1 |
| 4. Tổ chức, ứng dụng, người dùng, cấu hình | Nhóm B và C | Cây cơ sở, ma trận cấp quyền, từ điển chia đôi, cấu hình xem trước cũ–mới, chi tiết người dùng | Lát 3 |
| 5. Dữ liệu cơ bản và phục hồi | Nhóm D và F | Áp mẫu dùng chung cho 19 trang dữ liệu cơ bản và 2 trang phục hồi, liên hệ dạng bào chế – cách dùng hai cột, tra cứu chẩn đoán ICD-10 | Lát 3 |
| 6. Danh mục lớn và kiểm chứng tích hợp | Nhóm E: thuốc, thu phí và chi tiết theo mã; kiểm tra trực tiếp toàn cổng | Bảng lớn phân trang máy chủ, hồ sơ danh mục, sửa giá xem trước chênh lệch; ảnh máy tính và điện thoại sau đăng nhập cho mọi nhóm | Lát 3; kiểm chứng sau các lát 2, 4, 5 |

## 9. Tiêu chí nghiệm thu đo được

1. **Tiếp cận:** tương phản chữ tối thiểu 4.5:1; vùng bấm tối thiểu 44 điểm ảnh ở chế độ cảm ứng; điều hướng bàn phím tới mọi hành động; tiêu điểm luôn nhìn thấy; bảng có chú thích và tiêu đề cột đúng phạm vi; trạng thái không chỉ dựa vào màu; phóng to 200% không mất nội dung và hành động.
2. **Tiếng Việt:** 100% nhãn, nút, thông báo, trạng thái và tài liệu hiển thị có dấu đầy đủ; tìm kiếm không dấu, có dấu và theo mã vần cho cùng kết quả đúng; không còn chữ nước ngoài trên giao diện trừ tên riêng và mã kỹ thuật có giải thích.
3. **Hiệu quả thao tác:** từ trang chủ tới đúng mã cần sửa tối đa ba thao tác; mở và đóng chi tiết không mất bộ lọc, trang và vị trí cuộn; lưu biểu mẫu lỗi chỉ rõ trường và cách sửa ngay tại chỗ; trùng mã bị chặn trước khi lưu.
4. **Kiểm soát rủi ro:** sửa cấu hình toàn cục, cấp/thu quyền mọi cơ sở, khoá tài khoản, ngừng hiệu lực và sửa giá đều qua xem trước hậu quả và xác nhận phân mức; không thao tác nguy hiểm nào hoàn thành bằng một lần bấm vô ý; mọi thay đổi quan trọng tra được nhật ký.
5. **Dữ liệu trung thực:** mọi số liệu truy vết được tới nguồn thật; lỗi kết nối hiện trạng thái lỗi, không hiện số 0 hoặc số minh hoạ; hành động phá huỷ nêu rõ đối tượng và hậu quả.
6. **Thiết bị và in ấn:** kiểm tra trực tiếp trên web thật ở màn hình máy tính và điện thoại cho mỗi pha, kèm ảnh chụp sau đăng nhập; không tràn ngang, không cắt chữ, phiên đăng nhập không hết hạn bất thường trong lúc thao tác; in danh sách vừa khổ giấy, đầu bảng lặp mỗi trang như hiện tại.
7. **Kiểm thử tự động:** mỗi thành phần và luồng mới có kiểm thử khoá hành vi; kiểm thử cũ liên quan vẫn đạt; không giảm độ phủ của các cổng kiểm tra hiện có; bộ máy danh mục dùng chung có kiểm thử riêng vì nó phục vụ gần như toàn cổng.
8. **Thương mại:** trang chủ và ba luồng chính đủ chất lượng trình diễn cho bệnh viện; trợ giúp trong ứng dụng trả lời được câu hỏi thường gặp của vai trò quản trị dữ liệu nền; thời gian tải trang danh mục lớn được đo và ghi lại trước/sau mỗi pha.

## 10. Phê duyệt của chuyên gia cấp cao

Tôi, với vai trò chuyên gia cấp cao về giao diện và trải nghiệm người dùng, đã nghiên cứu các hệ thống tương tự ở mục 3, đối chiếu hiện trạng thật của cổng ở mục 2 và **tự phê duyệt** bản thiết kế này làm chuẩn triển khai cho các vòng nâng cấp premium của cổng quản trị dữ liệu cơ sở:

- Phê duyệt nguyên tắc thiết kế ở mục 4 và hệ thống thiết kế ở mục 5 làm chuẩn bắt buộc; trang nào tự chế màu, khoảng cách hoặc mẫu trạng thái riêng là không đạt.
- Phê duyệt bố cục theo sáu nhóm màn hình ở mục 6, mẫu danh sách/biểu mẫu/chi tiết dùng chung và tám luồng nghiệp vụ ở mục 7.
- Phê duyệt kế hoạch bốn pha, cách chia sáu lát việc không chồng đường dẫn ở mục 8.5 và tiêu chí nghiệm thu ở mục 9; không tuyên bố hoàn thành pha nào khi chưa kiểm tra trực tiếp trên web thật ở cả hai kích thước màn hình.
- Không phê duyệt việc sao chép giao diện của hãng khác, bịa số liệu trình diễn, thêm nút không có nghiệp vụ thật, đổi route hoặc nhãn nghiệp vụ đã đối chiếu, hoặc đánh đổi tiếp cận, phân quyền và kiểm soát rủi ro để lấy vẻ đẹp.

Ký phê duyệt: **Chuyên gia cấp cao — giao diện và trải nghiệm người dùng** · Ngày 30/12/2026 · Trạng thái: **ĐÃ PHÊ DUYỆT, đủ điều kiện triển khai theo pha**.

## 11. Rủi ro và giới hạn trung thực

- Tài liệu này là thiết kế và kế hoạch, chưa phải giao diện đã triển khai. Không được báo cáo là “đã nâng cấp giao diện” cho tới khi từng pha đạt nghiệm thu ở mục 9 trên web thật.
- Nghiên cứu dựa trên nguồn công khai và hồ sơ đã phê duyệt của cổng anh em; giao diện nội bộ của các hãng thương mại không được truy cập và không được suy đoán chi tiết. Mẫu rút ra là mẫu phổ quát đã công bố.
- Tài liệu kiểm kê route của cổng lập ngày 11/12/2026 đã cũ so với mã tại `2a59fdec6`; trạng thái thật của từng nhóm màn hình phải kiểm chứng trực tiếp trước khi triển khai từng lát việc, không suy từ tài liệu cũ.
- Bộ máy danh mục dùng chung phục vụ gần như toàn cổng nên một lỗi ở đó lan ra mọi nhóm màn hình; lát việc 3 phải có kiểm thử khoá hành vi và kiểm chứng trên trang đại diện của từng nhóm trước khi mở rộng.
- Chế độ tối, mật độ gọn và tìm kiếm toàn cục cần kiểm chứng hiệu năng trên dữ liệu danh mục thuốc và thu phí thật trước khi mở cho mọi vai trò.
- Mọi thay đổi khung trang phải giữ nguyên điều hướng, nguyên tắc không hiện chức năng không có quyền, kỷ luật đăng nhập an toàn và các cổng kiểm tra bảo mật hiện có.
