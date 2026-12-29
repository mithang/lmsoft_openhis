# Kế hoạch kinh doanh giai đoạn 22 — Cấp cứu và hồi sức tích cực khép kín: phân loại ưu tiên, ổn định ban đầu, hồi sức tích cực, an toàn hồi sức, chuyển khoa và chuyển tuyến, đo lường chất lượng cấp cứu (dot-3274)

> Tài liệu lập kế hoạch (planning) giai đoạn 22 cho cổng đầu tiên
> `web-base-hosp`, nối tiếp hai mươi mốt giai đoạn trong
> `docs/planning-kinh-doanh-dot3102.md`,
> `docs/planning-kinh-doanh-phase19-dot3253.md`,
> `docs/planning-kinh-doanh-phase20-dot3260.md` và
> `docs/planning-kinh-doanh-phase21-dot3267.md`. Đây là tài liệu kế
> hoạch, không phải cam kết bán hàng, không phải bằng chứng đã triển
> khai thêm tính năng cấp cứu hay hồi sức tích cực nào, và không mở
> khóa tuyên bố nào khi tồn đọng (residual) tương ứng chưa đóng bằng
> bằng chứng trực tiếp.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-hosp` — cổng quản trị bệnh viện đầu tiên; không chuyển sang cổng khác khi người dùng chưa đồng ý |
| Nền mã nguồn | Nhánh chính `V2.2` tại `cedfe23c8` |
| Nhánh lập kế hoạch | `dot-3274-business-planning` |
| Đồng bộ dot-3274 | Nền `V2.2` tại `cedfe23c8`, nhánh `dot-3274-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3270 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3271 và rà soát ZZFAKE dot-3251 (bốn mươi bảy dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 22 cấp cứu và hồi sức tích cực khép kín ở mục 4, gắn gói P0/P1/P2 với tổ chức cấp cứu và phân loại ưu tiên, ổn định ban đầu và hồi sức theo phác đồ, hồi sức tích cực và hỗ trợ cơ quan, an toàn hồi sức và kiểm soát nhiễm khuẩn, chuyển khoa, chuyển tuyến và bàn giao cấp cứu, đo lường chất lượng cấp cứu, hồi sức tích cực và cải tiến; chỉ tài liệu planning và khóa kiểm thử dot3274 (`tests/unit/dot3274-business-planning-phase22.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Ma trận rà soát | 461/461 mục; pilot trình diễn 99+1+0 = 100 |
| Ngày lập | 29/12/2026 |
| Tài liệu nền trong kho mã | `docs/planning-kinh-doanh-dot3102.md`, `docs/planning-kinh-doanh-phase19-dot3253.md`, `docs/planning-kinh-doanh-phase20-dot3260.md`, `docs/planning-kinh-doanh-phase21-dot3267.md`, `docs/ux-redesign-senior-approve.md`, `docs/decisions-vn-group34.md`, `docs/pilot100-tracker.md`, `docs/pilot-residual-production-dot3270.md`, `docs/demo-gonogo-screenshots-dot3271.md`, `docs/zzfake-verify-readonly-dot3251.md` |
| Ngôn ngữ | Tiếng Việt có dấu đầy đủ |
| Giới hạn trung thực | Không bịa số liệu thị trường: tài liệu này không nêu thị phần, doanh thu, số bệnh viện khách hàng hay giá bán của bất kỳ hãng nào, vì không có nguồn kiểm chứng được trong kho mã. Mọi nhận định về hãng tương tự chỉ ở mức mẫu tính năng công khai đã ghi trong `docs/planning-kinh-doanh-dot3102.md` mục 2 và `docs/ux-redesign-senior-approve.md` mục 3, bổ sung kiểm tra nguồn công khai định tính ngày 29/12/2026 ở mục 2. Mọi căn cứ pháp lý nêu trong tài liệu này phải kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai, không suy diễn điều khoản chưa đối chiếu nguyên văn |

## 1. Quy trình sáu bước và phê duyệt của senior

Kế hoạch này tuân thủ quy trình bắt buộc cho mọi nhiệm vụ:

1. **Planning (lập kế hoạch):** đối chiếu hai mươi mốt giai đoạn đã có
   để chọn chủ đề chưa trùng, nghiên cứu hệ thống tương tự ở mục 2,
   đồng bộ hiện trạng thật ở mục 3, rồi mới xếp ưu tiên ở mục 4. Chủ đề
   giai đoạn 22 là cấp cứu và hồi sức tích cực khép kín, khác bước 11.1
   ở chỗ bước 11.1 điều hành luồng người bệnh và giường bệnh như dòng
   công suất toàn viện, còn giai đoạn 22 quản trị trọn hành trình người
   bệnh nguy kịch theo thời gian thật từ phân loại ưu tiên, ổn định ban
   đầu, hồi sức, hỗ trợ cơ quan tại khoa hồi sức tích cực đến chuyển
   khoa, chuyển tuyến và đo lường kết cục; khác giai đoạn 12 ở chỗ giai
   đoạn 12 là quản trị chất lượng và an toàn toàn viện, còn giai đoạn 22
   đi sâu nghiệp vụ khoa cấp cứu, khoa hồi sức tích cực - chống độc và
   đội cấp cứu nội viện; khác giai đoạn 19 ở chỗ giai đoạn 19 truy vết
   mẫu và kết quả cận lâm sàng, còn giai đoạn 22 truy vết mốc thời gian
   cấp cứu, can thiệp hồi sức và đáp ứng của người bệnh nguy kịch; khác
   giai đoạn 20 ở chỗ giai đoạn 20 truy vết thuốc và liều thuốc toàn
   viện, còn giai đoạn 22 truy vết thuốc vận mạch, an thần, giảm đau
   truyền liên tục và điều chỉnh theo huyết động; khác giai đoạn 21 ở
   chỗ giai đoạn 21 là chăm sóc điều dưỡng thường quy tại giường, còn
   giai đoạn 22 là chăm sóc người bệnh nguy kịch có hỗ trợ cơ quan,
   theo dõi liên tục và quyết định hồi sức theo phút, theo giờ.
2. **Review (rà soát, senior tự phê duyệt):** senior rà soát tính không
   trùng chủ đề, tính trung thực của khoảng cách tính năng, tính đo
   được của tiêu chí ở mục 5 và rủi ro pháp lý ở mục 6, rồi tự phê
   duyệt ở mục 8.
3. **Development (phát triển):** vòng dot-3274 chỉ soạn tài liệu kế
   hoạch giai đoạn 22 này, một dòng chỉ mục đồng bộ trong
   `docs/planning-kinh-doanh-dot3102.md` và khóa kiểm thử của nó; không
   sửa mã sản phẩm, không thêm nút giả, không hứa tính năng chưa có.
4. **Testing (kiểm thử):** kiểm thử đơn vị
   `tests/unit/dot3274-business-planning-phase22.test.ts` khóa riêng số
   pilot 99+1+0 đối chiếu sổ pilot, residual dot-3270, chốt GO có điều
   kiện và NO-GO năm tuyên bố dot-3271, rà soát ZZFAKE dot-3251, đủ sáu
   bước 22.1 đến 22.6 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và
   P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT
   eHospital, Epic, Oracle Health và Bahmni, tiêu chí đo được, rủi ro
   pháp lý Việt Nam, cổng vào/ra của từng bước giai đoạn 22, tiếng Việt
   có dấu và điều cấm bịa số liệu thị trường; không đăng nhập, không gửi
   dữ liệu ghi, không dựng bản mới.
5. **Review (rà soát lại):** đối chiếu lại từng khẳng định với tài liệu
   nền; khẳng định nào chưa có bằng chứng trực tiếp thì ghi rõ là kế
   hoạch hoặc tồn đọng, không ghi là đã đạt. Pilot trình diễn không thay
   kiểm thử chấp nhận của người dùng (UAT), nghiệm thu P1/P2 hay điều
   kiện thoát các giai đoạn trước; PASS* không nâng thành PASS sạch;
   degrade không thành dữ liệu thật; bịt dạng phá hoại hình thức ZZFAKE
   không thành lần dọn thật; bảng theo dõi cấp cứu không thành người
   bệnh đã được cấp cứu kịp thời; phiếu theo dõi hồi sức ghi đủ không
   thành người bệnh nguy kịch đã hồi phục.
6. **Publishing (phát hành):** chỉ ghi nhận (commit) trên nhánh riêng
   chờ parent rà soát và hợp nhất; không tự hợp nhất, không tự đẩy,
   không chuyển sang cổng tiếp theo khi người dùng chưa đồng ý.

## 2. Nghiên cứu hệ thống tương tự

Nguồn nghiên cứu là hồ sơ nghiên cứu sẵn có trong kho mã
(`docs/planning-kinh-doanh-dot3102.md` mục 2,
`docs/ux-redesign-senior-approve.md` mục 3) và kiến thức phổ quát về mẫu
tính năng đã công bố. Không sao chép giao diện hay tài liệu có bản quyền
của hãng nào; chỉ rút ra mẫu tính năng cấp cứu, hồi sức tích cực mà bệnh
viện Việt Nam thường yêu cầu khi mua hệ thống. Đồng bộ dot-3274 kiểm tra
lại nguồn công khai ngày 29/12/2026 ở mức định tính cho cấp cứu và hồi
sức tích cực giai đoạn 22: VNPT HIS công bố quản lý tổng thể tiếp nhận,
khám bệnh, điều trị nội trú, cận lâm sàng, dược vật tư, thanh toán viện
phí và báo cáo thống kê trên các tuyến, trong đó tiếp nhận cấp cứu nằm
trong cùng hồ sơ người bệnh; Viettel HIS công bố quản lý khoa, phòng,
dược, vật tư, tài chính, bảo hiểm y tế và báo cáo tổng hợp cho nhiều quy
mô bệnh viện, trong đó khoa cấp cứu và khoa hồi sức tích cực là đơn vị
tổ chức được quản trị như mọi khoa lâm sàng; FPT eHospital công bố lấy
người bệnh làm trung tâm với hàng đợi thông minh, bệnh án điện tử, chữ
ký số, hỗ trợ quyết định lâm sàng và ứng dụng cho nhân viên y tế tại
giường, trong đó phân loại ưu tiên và theo dõi người bệnh nguy kịch cần
hàng đợi theo mức độ nặng chứ không theo thứ tự đến; Epic công bố phân
hệ hồi sức tích cực hỗ trợ bác sĩ hồi sức và điều dưỡng chăm sóc người
bệnh nặng nhất, phát hiện sớm vấn đề và can thiệp sớm trên cùng hồ sơ
bệnh án điện tử hợp nhất, kèm danh sách công việc theo vai trò và cảnh
báo có màu kèm chữ; Oracle Health công bố y học cấp cứu giúp ghi chép,
quản trị luồng người bệnh tại khoa cấp cứu và tổng hợp chi phí, tính
năng sự kiện khẩn cấp gộp ghi chép chấn thương vào một màn hình, theo
dõi khoa và báo cáo công suất tích hợp hồ sơ bệnh án điện tử, cùng phân
hệ hồi sức tích cực hợp nhất phiếu theo dõi, kết quả xét nghiệm, thuốc
truyền, dữ liệu thiết bị, hồ sơ thuốc và lượng dịch vào ra thành một
dòng thời gian duy nhất; Bahmni và OpenMRS công bố màn hình chia đôi,
tìm kiếm toàn cục và thành phần dùng chung thống nhất cho ghi chép tại
giường không mất ngữ cảnh. Bài học cho giai đoạn 22 là không bán một
bảng theo dõi khoa cấp cứu đẹp đứng một mình, mà bán năng lực cấp cứu và
hồi sức tích cực khép kín từ phân loại ưu tiên có mốc thời gian, ổn định
ban đầu và hồi sức theo phác đồ, theo dõi liên tục và hỗ trợ cơ quan tại
khoa hồi sức tích cực, an toàn hồi sức và kiểm soát nhiễm khuẩn, chuyển
khoa, chuyển tuyến và bàn giao có cấu trúc, đến đo lường chất lượng cấp
cứu và hồi sức tích cực dựa trên hồ sơ thật đã nghiệm thu; vẫn không sao
chép giao diện hay tài liệu của hãng nào và không nêu thị phần, giá hay
số khách hàng của hãng nào.

| Hệ thống | Mẫu tính năng cấp cứu, hồi sức tích cực rút ra (định tính) | Bài học cho giai đoạn 22 |
| --- | --- | --- |
| VNPT HIS | Quản lý tổng thể tiếp nhận đến xuất viện, bệnh án điện tử, chữ ký số, báo cáo thống kê | Tiếp nhận cấp cứu, phiếu theo dõi hồi sức và giấy chuyển tuyến phải khép kín vào hồ sơ bệnh án điện tử và báo cáo theo từng mô hình cơ sở, không ghi sổ cấp cứu giấy rồi nhập lại |
| Viettel HIS | Quản lý khoa, phòng, dược, vật tư, tài chính, bảo hiểm y tế và báo cáo tổng hợp | Khoa cấp cứu, khoa hồi sức tích cực - chống độc, giường hồi sức và ca trực cấp cứu phải khớp cơ cấu tổ chức, nhân viên và chi phí dịch vụ cấp cứu, không quản trị trên bảng giấy tách rời hệ thống |
| FPT eHospital | Người bệnh làm trung tâm, hàng đợi thông minh, hỗ trợ quyết định lâm sàng, ứng dụng tại giường | Hàng đợi cấp cứu xếp theo mức độ nặng sau phân loại ưu tiên chứ không theo thứ tự đến, hỗ trợ quyết định chỉ nhắc phác đồ bệnh viện đã phê duyệt, không tự quyết định thay bác sĩ cấp cứu |
| Epic | Hồi sức tích cực trên hồ sơ hợp nhất, danh sách công việc cá nhân, cảnh báo có màu kèm chữ, không gian làm việc theo vai trò | Người bệnh nguy kịch, nhiệm vụ hồi sức đến hạn và chỉ số theo dõi bất thường là danh sách công việc theo vai trò có cảnh báo kèm chữ, không chỉ đổi màu trên bảng theo dõi |
| Oracle Health | Y học cấp cứu với theo dõi khoa, báo cáo công suất, sự kiện khẩn cấp gộp một màn hình; hồi sức tích cực hợp nhất phiếu theo dõi, xét nghiệm, thuốc truyền, dữ liệu thiết bị và dịch vào ra thành dòng thời gian | Mốc thời gian cấp cứu, can thiệp hồi sức, thuốc vận mạch và đáp ứng huyết động xem trên một dòng thời gian duy nhất, cấu hình biểu mẫu phân loại, phiếu theo dõi và ngưỡng cảnh báo theo cơ sở có giao diện quản trị |
| Bahmni và OpenMRS | Màn hình chia đôi, tìm kiếm toàn cục, thành phần dùng chung thống nhất, in một lần bấm | Xem phác đồ cấp cứu và kết quả cận lâm sàng cạnh màn hình ghi chép hồi sức, in phiếu bàn giao chuyển khoa, chuyển tuyến một lần bấm từ đúng ngữ cảnh người bệnh |

## 3. Đồng bộ hiện trạng thật và giới hạn tuyên bố

**Đồng bộ pilot cho giai đoạn 22:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual
`docs/pilot-residual-production-dot3270.md`, chốt
`docs/demo-gonogo-screenshots-dot3271.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3251.md`. Residual dot-3270 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản
hợp nhất tới nền `cedfe23c8` đóng thêm residual; kết luận hiện hành vẫn
là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3271, đồng
thời NO-GO năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn
màn phụ thuộc dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu
thật, hứa thông báo đẩy thời gian thực đã chứng minh trực tiếp, và tuyên
bố bản của cơ sở `cbbfe90d7` đã được kiểm tra trực tiếp trọn vòng hay bộ
ảnh final26 là ảnh của chính cơ sở `cbbfe90d7`. Số pilot 99+1+0 là bằng
chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 22,
không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn
2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn
5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10,
giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15,
giai đoạn 16, giai đoạn 17, giai đoạn 18, giai đoạn 19, giai đoạn 20 hay
giai đoạn 21, không chứng minh dữ liệu nội trú thật khi dịch vụ thanh
toán còn tắt theo lệnh tập trung một cổng, không chứng minh thông báo
thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh
phân loại ưu tiên cấp cứu, bảng theo dõi khoa cấp cứu, phiếu theo dõi
hồi sức điện tử, bàn giao chuyển khoa hay đo lường chất lượng cấp cứu đã
vận hành. Bốn residual dot-3270 phải nói thẳng trong mọi hồ sơ cấp cứu,
hồi sức tích cực giai đoạn 22: vòng 11 còn PASS* vì thiếu định nghĩa dữ
liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo
thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía
backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật. Rà
soát ZZFAKE dot-3251 đã bịt bốn mươi bảy dạng phá hoại hình thức nữa
nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện
giả mạo và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần
dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận
hành. Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa
tuyên bố tương ứng trong hồ sơ tổ chức cấp cứu và phân loại ưu tiên, hồ
sơ ổn định ban đầu và hồi sức theo phác đồ, hồ sơ hồi sức tích cực và hỗ
trợ cơ quan, hồ sơ an toàn hồi sức và kiểm soát nhiễm khuẩn, hồ sơ
chuyển khoa, chuyển tuyến và bàn giao cấp cứu hay hồ sơ đo lường chất
lượng cấp cứu, hồi sức tích cực ở bất kỳ bước giai đoạn 22 nào, dù pilot
trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

Liên hệ tính năng `web-base-hosp` hiện có: cổng quản trị hiện quản trị tổ
chức, khoa/phòng, nhân viên, vai trò/quyền, menu, danh mục dùng chung và
thông báo, là nền để tổ chức khoa cấp cứu, khoa hồi sức tích cực - chống
độc đúng khoa, đúng người, đúng vai trò và đúng phạm vi hành nghề; cổng
quản trị chưa phải phân hệ cấp cứu, hồi sức tích cực lâm sàng, chưa có
phân loại ưu tiên cấp cứu, bảng theo dõi khoa cấp cứu hay phiếu theo dõi
hồi sức điện tử đã nghiệm thu, và đường nội trú còn degrade khi dịch vụ
thanh toán tắt, nên giai đoạn 22 là kế hoạch mở rộng trên nền quản trị
đó, không phải mô tả tính năng đã có.

## 4. Giai đoạn 22 — Cấp cứu và hồi sức tích cực khép kín

Giai đoạn 22 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn
22 là lớp nghiệp vụ cấp cứu, hồi sức tích cực bao quanh toàn bộ hành
trình đã dựng ở các giai đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ
quản trị, điều hành được, chứng minh được chất lượng, bền vững tài
chính, đáng tin về công nghệ, được quản trị có kiểm soát, phát triển có
quy hoạch, truy vết được cận lâm sàng, an toàn sử dụng thuốc và chăm sóc
điều dưỡng mà còn giúp bác sĩ cấp cứu, bác sĩ hồi sức, điều dưỡng và ban
giám đốc chứng minh được mọi người bệnh nguy kịch đều truy vết tới đúng
mốc thời gian đến viện, đúng mức độ nặng khi phân loại, đúng can thiệp
hồi sức, đúng người thực hiện và đúng kết cục: tổ chức cấp cứu và phân
loại ưu tiên theo mức độ nặng, ổn định ban đầu và hồi sức theo phác đồ
bệnh viện phê duyệt, hồi sức tích cực và hỗ trợ cơ quan có theo dõi liên
tục, an toàn hồi sức và kiểm soát nhiễm khuẩn, chuyển khoa, chuyển tuyến
và bàn giao có cấu trúc, đo lường chất lượng cấp cứu, hồi sức tích cực
bằng hồ sơ chứ không bằng khẩu hiệu. Thứ tự sáu bước dưới đây là thứ tự
phụ thuộc hồ sơ cấp cứu: chưa tổ chức cấp cứu và phân loại ưu tiên rõ
mức độ nặng thì ổn định ban đầu không có thứ tự, chưa ổn định ban đầu và
hồi sức theo phác đồ thì người bệnh nguy kịch không qua được giai đoạn
đe dọa tính mạng, chưa hồi sức tích cực và hỗ trợ cơ quan có theo dõi
liên tục thì suy cơ quan không được phát hiện sớm, chưa an toàn hồi sức
và kiểm soát nhiễm khuẩn thì can thiệp xâm lấn thành nguồn hại mới, chưa
chuyển khoa, chuyển tuyến và bàn giao có cấu trúc thì khoa nhận nhận
người bệnh trong mù thông tin, chưa đo lường chất lượng cấp cứu, hồi sức
tích cực thì chưa chứng minh được cấp cứu nhanh hơn, an toàn hơn. Đây là
lộ trình phụ thuộc, không phải cam kết ngày tháng; không hứa ngày không
còn người bệnh cấp cứu chờ lâu, ngày không còn tử vong tại khoa cấp cứu,
ngày đạt mức hài lòng nào hay ngày giảm thời gian nằm hồi sức nào khi
chưa có cơ sở vận hành thật nghiệm thu, và không dùng giai đoạn 22 để hứa
kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0, hay dùng bảng theo
dõi cấp cứu đẹp để che tồn đọng nghiệm thu của các giai đoạn trước.

**Cổng vào giai đoạn 22 (điều kiện bắt đầu, thiếu một mục là chưa mở cấp
cứu và hồi sức tích cực khép kín):** ít nhất một cơ sở vận hành thật đã
thoát giai đoạn 21 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký;
bốn residual dot-3270 và năm tuyên bố NO-GO dot-3271 được ghi nguyên văn
vào hồ sơ cấp cứu, hồi sức tích cực; bảng phạm vi P0, P1, P2 kèm trạng
thái bằng chứng còn hiệu lực cho khoa cấp cứu, khoa hồi sức tích cực -
chống độc, từng giường hồi sức và từng ca trực; quy chế tổ chức cấp cứu
và phân loại ưu tiên, quy chế ổn định ban đầu và hồi sức theo phác đồ,
quy chế hồi sức tích cực và hỗ trợ cơ quan, quy chế an toàn hồi sức và
kiểm soát nhiễm khuẩn, quy chế chuyển khoa, chuyển tuyến và bàn giao cấp
cứu, quy chế đo lường chất lượng cấp cứu, hồi sức tích cực cùng điều
kiện dừng đã ký. Nếu khách hàng là cơ sở công lập, hồ sơ giai đoạn 22
phải trung thực theo Luật Đấu thầu 22/2023/QH15: không khai phân loại ưu
tiên tự động, bảng theo dõi khoa cấp cứu, phiếu theo dõi hồi sức điện tử
hay đo lường chất lượng cấp cứu chưa nghiệm thu như đã vận hành, không
khai số pilot 99+1+0 thành năng lực cấp cứu, không khai residual chưa
đóng thành tính năng đã có.

| Bước giai đoạn 22 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 22.1 Tổ chức cấp cứu, phân loại ưu tiên theo mức độ nặng và tiếp nhận liên tục | P0-2 nhập dữ liệu ban đầu tổ chức, khoa/phòng, nhân viên và P0-8 phân quyền, nhật ký làm lõi tổ chức khoa cấp cứu, khoa hồi sức tích cực - chống độc đúng khoa, đúng người, đúng vai trò trên nền quản trị hiện có của `web-base-hosp`, P1-5 báo cáo quản trị cho tải cấp cứu theo ca trực sau khi giai đoạn 2 thoát thật; mẫu Viettel HIS quản lý khoa, phòng và báo cáo tổng hợp, FPT eHospital hàng đợi thông minh cho phân loại ưu tiên, VNPT HIS quản lý tổng thể tiếp nhận đến xuất viện, Oracle Health theo dõi khoa và báo cáo công suất khoa cấp cứu | Mỗi người bệnh đến cấp cứu có mốc thời gian đến viện, thời điểm phân loại ưu tiên, mức độ nặng, người phân loại và khu vực xử trí truy vết được, người bệnh chưa phân loại vẫn ghi chưa phân loại chứ không ghi đã tiếp nhận xong; phân loại lại khi tình trạng thay đổi giữ mức cũ, lý do đổi mức và người đổi, người bệnh mức nặng nhất chờ vượt ngưỡng bệnh viện phê duyệt ghi cảnh báo và xử trí của trưởng ca chứ không xếp lặng lẽ; đội cấp cứu nội viện kích hoạt ghi thời điểm gọi, thời điểm có mặt và người chỉ huy cấp cứu; số dòng ZZFAKE trong dữ liệu phân loại ưu tiên bằng 0 | Quyết định 01/2008/QĐ-BYT ban hành Quy chế cấp cứu, hồi sức tích cực và chống độc cùng văn bản sửa đổi, bổ sung còn hiệu lực: tổ chức khoa cấp cứu, khoa hồi sức tích cực - chống độc theo hạng bệnh viện, cấp cứu liên tục 24/24 giờ và phân loại tình trạng người bệnh theo mức độ ưu tiên cấp cứu đúng quy chế, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai, không áp dụng văn bản đã bị thay thế như còn hiệu lực; Luật Khám bệnh, chữa bệnh 15/2023/QH15: người hành nghề đúng phạm vi hành nghề và giấy phép còn hiệu lực, nhân viên chưa đủ điều kiện hành nghề không phân loại, xử trí cấp cứu độc lập | Bệnh viện cấp cơ cấu khoa cấp cứu, khoa hồi sức tích cực - chống độc, thang phân loại ưu tiên và ngưỡng chờ theo mức độ nặng được hội đồng chuyên môn phê duyệt, danh sách đội cấp cứu nội viện theo ca và đầu mối khoa cấp cứu; dừng tuyên bố phân loại ưu tiên qua hệ thống khi người bệnh đến cấp cứu không có mốc thời gian và mức độ nặng vẫn ghi đã tiếp nhận, người bệnh nặng nhất chờ vượt ngưỡng không cảnh báo vẫn ghi đạt, hoặc dữ liệu phân loại còn dòng ZZFAKE |
| 22.2 Ổn định ban đầu, hồi sức và xử trí cấp cứu theo phác đồ | P0-3 danh mục chuẩn có hiệu lực theo thời gian làm lõi phác đồ cấp cứu và bộ y lệnh cấp cứu, P0-5 chữ ký số cho y lệnh cấp cứu và biên bản hội chẩn cấp cứu, P0-8 nhật ký cho từng mốc can thiệp hồi sức; mẫu Oracle Health sự kiện khẩn cấp gộp ghi chép chấn thương một màn hình, Epic cảnh báo có màu kèm chữ cho người bệnh nguy kịch, Bahmni và OpenMRS màn hình chia đôi xem phác đồ cạnh ghi chép, VNPT HIS bệnh án điện tử cho hồ sơ cấp cứu | Mỗi người bệnh cấp cứu truy vết được đánh giá ban đầu đường thở, hô hấp, tuần hoàn, ý thức, can thiệp ổn định ban đầu, thuốc và dịch đã dùng, đáp ứng sau can thiệp theo mốc thời gian thật, can thiệp chưa làm vẫn ghi chưa làm chứ không ghi đã hồi sức; ngừng tuần hoàn ghi thời điểm phát hiện, thời điểm ép tim, sốc điện, thuốc dùng và kết quả hồi sức, không ghi hồi phục khi chưa có tuần hoàn tự nhiên; phản vệ ghi mức độ, thời điểm tiêm adrenalin và theo dõi sau xử trí, thuốc cấp cứu dùng ngoài phác đồ bệnh viện phê duyệt ghi lý do và người quyết định; số dòng ZZFAKE trong dữ liệu ổn định ban đầu và hồi sức bằng 0 | Quyết định 01/2008/QĐ-BYT cùng văn bản sửa đổi, bổ sung còn hiệu lực: đánh giá, phân loại và thực hiện biện pháp cấp cứu thích hợp theo mức độ ưu tiên đến khi người bệnh qua khỏi tình trạng nguy kịch, kiểm chứng lại nguyên văn điều khoản tại thời điểm triển khai, không suy diễn điều khoản chưa đối chiếu; Thông tư 51/2017/TT-BYT hướng dẫn phòng, chẩn đoán và xử trí phản vệ cùng văn bản sửa đổi, bổ sung còn hiệu lực: phát hiện sớm, xử trí khẩn cấp tại chỗ, adrenalin là thuốc thiết yếu hàng đầu và theo dõi liên tục sau xử trí đúng hướng dẫn, hộp thuốc cấp cứu phản vệ sẵn có tại nơi sử dụng thuốc; Luật Khám bệnh, chữa bệnh 15/2023/QH15: cấp cứu người bệnh trong tình trạng nguy kịch đúng quy định, không trì hoãn cấp cứu vì thủ tục hành chính | Bệnh viện cấp phác đồ cấp cứu, bộ y lệnh cấp cứu, danh mục thuốc và trang thiết bị cấp cứu tối thiểu, quy trình kích hoạt đội cấp cứu nội viện và đầu mối khoa cấp cứu, khoa hồi sức tích cực; dừng tuyên bố hồi sức theo phác đồ qua hệ thống khi can thiệp chưa làm vẫn ghi đã hồi sức, mốc thời gian cấp cứu ghi lùi không dấu vết, phản vệ không ghi thời điểm tiêm adrenalin vẫn ghi đạt, hoặc dữ liệu hồi sức còn dòng ZZFAKE |
| 22.3 Hồi sức tích cực, hỗ trợ cơ quan và theo dõi liên tục người bệnh nguy kịch | P0-5 chữ ký số và P0-8 nhật ký cho từng y lệnh hồi sức, lần điều chỉnh thuốc vận mạch, an thần và thông số máy thở, P1-8 thông báo thời gian thực cho chỉ số theo dõi bất thường chỉ bán khi đã chứng minh trực tiếp, P2-2 cảnh báo hỗ trợ quyết định cho ngưỡng theo dõi hồi sức sau khi giai đoạn 3 thoát thật; mẫu Epic hồi sức tích cực trên hồ sơ hợp nhất, Oracle Health dòng thời gian hợp nhất phiếu theo dõi, xét nghiệm, thuốc truyền, dữ liệu thiết bị và dịch vào ra, Viettel HIS báo cáo tổng hợp cho hoạt động hồi sức, Bahmni và OpenMRS thành phần dùng chung thống nhất cho phiếu theo dõi hồi sức | Mỗi người bệnh hồi sức tích cực có phiếu theo dõi ghi dấu hiệu sinh tồn, ý thức, lượng dịch vào ra, thuốc vận mạch, an thần, giảm đau truyền liên tục và thông số hỗ trợ hô hấp theo tần suất bệnh viện phê duyệt truy vết được tới người ghi và thời điểm ghi thật, giá trị bất thường có xử trí và báo bác sĩ ghi nhật ký chứ không ghi bình thường; mỗi thủ thuật xâm lấn ghi chỉ định, người thực hiện, thời điểm và biến chứng nếu có, thiết bị hỗ trợ cơ quan ghi thời điểm bắt đầu, điều chỉnh và kết thúc, cai máy thở, cai thuốc vận mạch ghi tiêu chí đánh giá chứ không ghi đã cai khi chưa đánh giá; ghi chép sửa sau giữ bản gốc và lý do sửa; số dòng ZZFAKE trong dữ liệu hồi sức tích cực bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Thông tư 32/2023/TT-BYT về biểu mẫu hồ sơ bệnh án: y lệnh hồi sức, phiếu theo dõi và hồ sơ điều trị người bệnh nguy kịch đúng biểu mẫu, người thực hiện đúng phạm vi hành nghề; Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử và Thông tư 33/2025/TT-BYT về thời hạn lưu trữ hồ sơ: ghi chép hồi sức điện tử ký xác nhận, lưu trữ đúng thời hạn theo loại hồ sơ, sửa ghi chép không xóa dấu vết bản gốc; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: dữ liệu theo dõi người bệnh nguy kịch là dữ liệu sức khỏe nhạy cảm, chỉ hiện cho vai trò điều trị | Bệnh viện cấp quy chế hồi sức tích cực, tần suất theo dõi theo mức độ nặng, ngưỡng báo bác sĩ hồi sức, quy trình thở máy, lọc máu, an thần, giảm đau và đầu mối khoa hồi sức tích cực - chống độc; dừng tuyên bố phiếu theo dõi hồi sức điện tử qua hệ thống khi chỉ số bất thường không xử trí vẫn ghi bình thường, thuốc vận mạch điều chỉnh không ghi người điều chỉnh, ghi chép sửa xóa mất bản gốc, hoặc dữ liệu hồi sức tích cực còn dòng ZZFAKE |
| 22.4 An toàn hồi sức: kiểm soát nhiễm khuẩn, an toàn thuốc nguy cơ cao và phòng ngừa biến chứng | P1-5 báo cáo quản trị cho nhiễm khuẩn bệnh viện và sự cố hồi sức sau khi giai đoạn 2 thoát thật, P0-8 nhật ký cho từng lần đánh giá gói phòng ngừa và kiểm tra an toàn thuốc truyền, P1-8 thông báo thời gian thực cho người bệnh nguy cơ cao chỉ bán khi đã chứng minh trực tiếp; mẫu Epic cảnh báo có màu kèm chữ cho nguy cơ hồi sức, Oracle Health dữ liệu hợp nhất cho an toàn hồi sức, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital hỗ trợ quyết định lâm sàng cho nhắc gói phòng ngừa | Mỗi người bệnh có ống thông mạch máu trung tâm, ống nội khí quản, ống thông tiểu có gói phòng ngừa nhiễm khuẩn ghi rõ, lần đánh giá lại theo tần suất bệnh viện phê duyệt và kết quả kiểm tra tại giường, biện pháp chưa thực hiện vẫn ghi chưa thực hiện chứ không ghi đã phòng ngừa; thuốc vận mạch, an thần, insulin truyền liên tục đối chiếu độc lập hai người ghi kết quả đối chiếu chứ không mặc định đúng; biến chứng nhiễm khuẩn bệnh viện, loét tỳ đè, huyết khối, sảng ghi mức độ hại và xử trí chứ không giấu để đẹp chỉ số; số dòng ZZFAKE trong dữ liệu an toàn hồi sức bằng 0 | Thông tư 16/2018/TT-BYT về kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh cùng văn bản sửa đổi, bổ sung còn hiệu lực: vệ sinh tay, phòng ngừa chuẩn, chăm sóc ống thông và phòng ngừa nhiễm khuẩn liên quan thiết bị xâm lấn đúng quy trình kiểm soát nhiễm khuẩn; Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh: nhận diện, báo cáo và phân tích sự cố hồi sức đúng quy định, không giấu sự cố; Thông tư 31/2021/TT-BYT về hoạt động điều dưỡng trong bệnh viện: phối hợp điều dưỡng chăm sóc người bệnh nguy kịch và bàn giao đúng nhiệm vụ điều dưỡng, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai | Bệnh viện cấp quy trình kiểm soát nhiễm khuẩn liên quan thiết bị xâm lấn, danh mục thuốc nguy cơ cao truyền liên tục, gói phòng ngừa biến chứng hồi sức, quy chế báo cáo sự cố hồi sức và đầu mối quản lý chất lượng, khoa hồi sức tích cực; dừng tuyên bố an toàn hồi sức qua hệ thống khi biện pháp phòng ngừa chưa làm vẫn ghi đã phòng ngừa, thuốc nguy cơ cao không đối chiếu vẫn ghi an toàn, sự cố hồi sức không báo cáo vẫn tuyên bố an toàn, hoặc dữ liệu an toàn hồi sức còn dòng ZZFAKE |
| 22.5 Chuyển khoa, chuyển tuyến, bàn giao cấp cứu và cấp cứu ngoại viện | P1-2 ứng dụng cho thân nhân nhận thông tin tình trạng và hướng dẫn sau chuyển khoa sau khi giai đoạn 2 thoát thật, P0-3 danh mục chuẩn cho biểu mẫu bàn giao và giấy chuyển tuyến, P0-9 tài liệu và đào tạo cho quy trình bàn giao cấp cứu; mẫu Oracle Health trung tâm điều phối chuyển viện và dữ liệu hợp nhất nhiều môi trường chăm sóc, VNPT HIS bệnh án điện tử và báo cáo bảo hiểm y tế, Epic danh sách công việc cá nhân cho nhiệm vụ bàn giao, FPT eHospital kênh người bệnh cho thông tin thân nhân | Mỗi lần chuyển khoa, chuyển tuyến ghi tình trạng người bệnh, can thiệp đang duy trì, thuốc truyền, thiết bị hỗ trợ, nguy cơ trên đường vận chuyển và xác nhận của khoa, cơ sở nhận, bàn giao thiếu thông tin nguy kịch ghi cảnh báo chứ không ghi đã bàn giao đầy đủ; người bệnh chuyển tuyến có giấy chuyển tuyến, tóm tắt hồ sơ và liên hệ cơ sở nhận truy vết được, chuyển tuyến vì thiếu giường hồi sức ghi lý do thật chứ không ghi lý do chuyên môn giả; cấp cứu ngoại viện ghi thời điểm nhận tin, xuất phát, tiếp cận người bệnh, bàn giao tại khoa cấp cứu và tình trạng khi bàn giao; số dòng ZZFAKE trong dữ liệu chuyển khoa, chuyển tuyến bằng 0 | Thông tư 14/2014/TT-BYT quy định việc chuyển tuyến giữa các cơ sở khám bệnh, chữa bệnh cùng văn bản sửa đổi, bổ sung còn hiệu lực và Thông tư 01/2025/TT-BYT về phiếu chuyển cơ sở khám bệnh, chữa bệnh bảo hiểm y tế: điều kiện, thủ tục và biểu mẫu chuyển tuyến đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai; Quyết định 01/2008/QĐ-BYT: cấp cứu ngoài bệnh viện và vận chuyển người bệnh cấp cứu đúng quy chế cấp cứu, hồi sức tích cực và chống độc; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: thông tin tình trạng người bệnh nguy kịch gửi thân nhân đúng người, không gửi nhầm người chưa được ủy quyền | Bệnh viện cấp quy trình chuyển khoa, chuyển tuyến, mẫu bàn giao cấp cứu có cấu trúc, danh sách cơ sở nhận chuyển tuyến, quy trình cấp cứu ngoại viện và đầu mối khoa cấp cứu, phòng kế hoạch tổng hợp; dừng tuyên bố bàn giao cấp cứu qua hệ thống khi bàn giao thiếu thông tin nguy kịch vẫn ghi đầy đủ, chuyển tuyến không liên hệ cơ sở nhận vẫn ghi đã chuyển, lý do chuyển tuyến ghi sai sự thật, hoặc dữ liệu chuyển tuyến còn dòng ZZFAKE |
| 22.6 Đo lường chất lượng cấp cứu, hồi sức tích cực, kết cục và cải tiến | P1-5 báo cáo quản trị cho chất lượng cấp cứu, hồi sức tích cực và kết cục sau khi giai đoạn 2 thoát thật, P2-4 phân tích dữ liệu nâng cao cho dự báo nhu cầu giường hồi sức sau khi giai đoạn 3 thoát thật, P0-7 sao lưu, phục hồi và giám sát vận hành cho hồ sơ chất lượng cấp cứu; mẫu Oracle Health dữ liệu hợp nhất cho phân tích quản trị và báo cáo công suất, Epic cảnh báo có màu kèm chữ và danh sách công việc cá nhân, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi chỉ số chất lượng cấp cứu, hồi sức tích cực công bố kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải về thời gian từ đến viện tới phân loại, thời gian chờ theo mức độ nặng, thời gian lưu tại khoa cấp cứu, tỷ lệ người bệnh rời khoa cấp cứu khi chưa hoàn tất điều trị, thời gian nằm hồi sức, tỷ lệ nhiễm khuẩn liên quan thiết bị xâm lấn và tử vong tại khoa cấp cứu, khoa hồi sức tích cực, chưa đo được mức cải thiện kết cục nhờ hệ thống thì ghi chưa đo; mỗi sự cố cấp cứu, hồi sức ghi khâu xảy ra, mức độ hại, nguyên nhân và hành động khắc phục, sự cố suýt xảy ra được ghi nhận chứ không giấu; kiểm tra chất lượng cấp cứu theo mẫu hồ sơ có biên bản và phản hồi tới khoa, không ghi đạt khi chưa kiểm tra; số dòng ZZFAKE trong dữ liệu chất lượng cấp cứu bằng 0 | Thông tư 19/2013/TT-BYT hướng dẫn quản lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh viện cùng văn bản sửa đổi, bổ sung còn hiệu lực: đo lường, đánh giá và cải tiến chất lượng cấp cứu, hồi sức tích cực đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký; Thông tư 43/2018/TT-BYT: báo cáo, phân tích sự cố y khoa và hành động khắc phục đúng quy định; Luật Đấu thầu 22/2023/QH15: không khai thời gian chờ cấp cứu, tỷ lệ tử vong hồi sức hay năng lực cấp cứu chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp bộ chỉ số chất lượng cấp cứu, hồi sức tích cực, quy chế kiểm tra chất lượng cấp cứu, đầu mối báo cáo sự cố, kế hoạch đánh giá nội bộ và đầu mối quản lý chất lượng, khoa cấp cứu, khoa hồi sức tích cực; dừng mở rộng cấp cứu và hồi sức tích cực khép kín khi sự cố cấp cứu nghiêm trọng chưa báo cáo vẫn tuyên bố an toàn cấp cứu, chỉ số không rõ định nghĩa và mẫu số, sự cố lặp lại không hành động khắc phục, hoặc khiếu nại cấp cứu chưa xử lý vẫn tuyên bố chất lượng cấp cứu tốt |

- Giai đoạn 22 không tạo quyền tuyên bố mới: bảng theo dõi khoa cấp cứu
  không thành cam kết người bệnh đã được cấp cứu kịp thời, phác đồ cấp
  cứu trên hệ thống không thành cam kết hồi sức thành công, phiếu theo
  dõi hồi sức ghi đủ không thành cam kết người bệnh nguy kịch đã hồi
  phục, bàn giao có cấu trúc không thành cam kết không còn sai sót bàn
  giao, giấy chuyển tuyến điện tử không thành cam kết cơ sở nhận đã sẵn
  sàng tiếp nhận, một kỳ chỉ số chất lượng cấp cứu đẹp không thành cam
  kết mọi ca cấp cứu đều đạt.
- Điều kiện thoát giai đoạn: tổ chức cấp cứu, phân loại ưu tiên theo mức
  độ nặng và tiếp nhận liên tục, ổn định ban đầu, hồi sức và xử trí cấp
  cứu theo phác đồ, hồi sức tích cực, hỗ trợ cơ quan và theo dõi liên
  tục người bệnh nguy kịch, an toàn hồi sức từ kiểm soát nhiễm khuẩn, an
  toàn thuốc nguy cơ cao đến phòng ngừa biến chứng, chuyển khoa, chuyển
  tuyến, bàn giao cấp cứu và cấp cứu ngoại viện, đo lường chất lượng cấp
  cứu, hồi sức tích cực, kết cục và cải tiến đều đã dùng thật tại ít
  nhất một cơ sở vận hành thật hoặc ghi rõ mục chưa đạt kèm lý do được
  hai bên ký; residual dot-3270 liên quan tới tuyên bố cấp cứu, hồi sức
  tích cực đã đóng bằng bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn
  bị khóa theo NO-GO dot-3271. Thiếu một điều kiện này thì giai đoạn 22
  chưa thoát, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi
  461/461 mục.

## 5. Tiêu chí hoàn thành đo được (DOD)

Các ngưỡng dưới đây là mục tiêu nội bộ để nghiệm thu, không phải số liệu
thị trường. Ngưỡng nào chưa đo được trên dữ liệu thật thì ghi “chưa đo”,
không suy từ dữ liệu trình diễn hay dòng ZZFAKE.

- **Cổng vào giai đoạn 22:** đủ 100% mục cổng vào có văn bản hoặc bằng
  chứng; thiếu một mục thì chưa mở cấp cứu và hồi sức tích cực khép kín.
- **Phân loại ưu tiên và ổn định ban đầu:** 100% người bệnh cấp cứu trong
  kỳ nghiệm thu truy vết được tới mốc thời gian đến viện, mức độ nặng và
  can thiệp ổn định ban đầu; người bệnh chưa phân loại vẫn ghi chưa phân
  loại chứ không ghi đã tiếp nhận xong; can thiệp chưa làm vẫn ghi chưa
  làm chứ không ghi đã hồi sức.
- **Hồi sức tích cực và theo dõi liên tục:** chỉ số theo dõi bất thường
  vẫn ghi xử trí và báo bác sĩ chứ không ghi bình thường; thuốc vận mạch
  điều chỉnh vẫn ghi người điều chỉnh và thời điểm điều chỉnh chứ không
  ghi mặc định đúng.
- **An toàn hồi sức:** biện pháp phòng ngừa chưa thực hiện vẫn ghi chưa
  thực hiện chứ không ghi đã phòng ngừa; thuốc nguy cơ cao chưa đối
  chiếu độc lập vẫn ghi chưa đối chiếu chứ không ghi an toàn.
- **Chuyển khoa, chuyển tuyến và bàn giao:** bàn giao thiếu thông tin
  nguy kịch vẫn ghi cảnh báo chứ không ghi đã bàn giao đầy đủ; dữ liệu
  chuyển tuyến đối chiếu được 100% tới giấy chuyển tuyến, tóm tắt hồ sơ
  và xác nhận cơ sở nhận trong kỳ mẫu nghiệm thu hai bên ký.
- **Đo lường chất lượng cấp cứu, hồi sức tích cực:** sự cố cấp cứu
  nghiêm trọng chưa báo cáo vẫn ghi chưa báo cáo chứ không ghi đã báo
  cáo; chưa đo được mức giảm thời gian chờ, nhiễm khuẩn liên quan thiết
  bị hay tử vong nhờ hệ thống thì ghi chưa đo, không suy từ việc mới bật
  bảng theo dõi khoa cấp cứu.
- **Cổng ra giai đoạn 22:** điều kiện thoát ở mục 4 đạt bằng biên bản
  nghiệm thu tại cơ sở vận hành thật; pilot 99+1+0 và ma trận 461/461 mục
  không thay được điều kiện nào.

## 6. Rủi ro pháp lý tại Việt Nam

- **Quy chế cấp cứu, hồi sức tích cực và chống độc:** Quyết định
  01/2008/QĐ-BYT ban hành Quy chế cấp cứu, hồi sức tích cực và chống độc
  cùng văn bản sửa đổi, bổ sung còn hiệu lực: tổ chức khoa cấp cứu, khoa
  hồi sức tích cực - chống độc theo hạng bệnh viện, cấp cứu liên tục
  24/24 giờ, phân loại tình trạng người bệnh theo mức độ ưu tiên, cấp
  cứu ngoài bệnh viện và vận chuyển người bệnh cấp cứu đúng quy chế;
  kiểm chứng lại văn bản còn hiệu lực và nguyên văn điều khoản tại thời
  điểm ký và triển khai, không áp dụng văn bản đã bị thay thế như còn
  hiệu lực.
- **Hành nghề và phạm vi cấp cứu:** Luật Khám bệnh, chữa bệnh
  15/2023/QH15: bác sĩ cấp cứu, bác sĩ hồi sức, điều dưỡng hành nghề
  đúng phạm vi hành nghề và giấy phép còn hiệu lực, cập nhật kiến thức y
  khoa liên tục theo Thông tư 32/2023/TT-BYT; phân công thủ thuật hồi
  sức ngoài phạm vi hành nghề là rủi ro pháp lý và an toàn người bệnh,
  không trì hoãn cấp cứu người bệnh nguy kịch vì thủ tục hành chính.
- **Phản vệ và thuốc cấp cứu:** Thông tư 51/2017/TT-BYT hướng dẫn phòng,
  chẩn đoán và xử trí phản vệ cùng văn bản sửa đổi, bổ sung còn hiệu
  lực: phát hiện sớm, xử trí khẩn cấp tại chỗ, adrenalin là thuốc thiết
  yếu hàng đầu, hộp thuốc cấp cứu phản vệ và trang thiết bị tối thiểu
  sẵn có, theo dõi liên tục sau xử trí đúng hướng dẫn.
- **Hồ sơ bệnh án và phiếu theo dõi hồi sức điện tử:** Thông tư
  32/2023/TT-BYT về biểu mẫu hồ sơ bệnh án, Thông tư 13/2025/TT-BYT về
  hồ sơ bệnh án điện tử, Thông tư 33/2025/TT-BYT về thời hạn lưu trữ hồ
  sơ và Luật Giao dịch điện tử 20/2023/QH15: hồ sơ cấp cứu, phiếu theo
  dõi hồi sức, biên bản hội chẩn, giấy chuyển tuyến đúng biểu mẫu, ký
  xác nhận, lưu trữ đúng hạn, sửa ghi chép giữ dấu vết bản gốc.
- **Chuyển tuyến và bảo hiểm y tế cấp cứu:** Thông tư 14/2014/TT-BYT quy
  định việc chuyển tuyến giữa các cơ sở khám bệnh, chữa bệnh, Thông tư
  01/2025/TT-BYT về phiếu chuyển cơ sở khám bệnh, chữa bệnh bảo hiểm y
  tế, Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP
  và Quyết định 130/QĐ-BYT cùng văn bản sửa đổi về định dạng XML: chuyển
  tuyến đúng điều kiện và biểu mẫu, dịch vụ kỹ thuật cấp cứu, hồi sức
  ghi không đúng thực hiện thật, sai danh mục hoặc sai điều kiện thanh
  toán dẫn tới không thanh toán, xuất toán chi phí.
- **Kiểm soát nhiễm khuẩn trong hồi sức:** Thông tư 16/2018/TT-BYT về
  kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh cùng văn
  bản sửa đổi, bổ sung còn hiệu lực: vệ sinh tay, phòng ngừa chuẩn, chăm
  sóc ống thông và phòng ngừa nhiễm khuẩn liên quan thiết bị xâm lấn
  đúng quy trình; ghi chép tuân thủ không thay thực hành thật tại giường
  hồi sức.
- **Sự cố y khoa liên quan cấp cứu, hồi sức:** Thông tư 43/2018/TT-BYT
  hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa
  bệnh: nhận diện, báo cáo, phân tích nguyên nhân và hành động khắc phục
  đối với chậm phân loại, chậm hồi sức, sai thuốc vận mạch và sai sót
  bàn giao đúng quy định, không giấu sự cố để đẹp chỉ số.
- **Quản lý chất lượng cấp cứu, hồi sức tích cực:** Thông tư
  19/2013/TT-BYT hướng dẫn quản lý chất lượng dịch vụ khám bệnh, chữa
  bệnh tại bệnh viện cùng văn bản sửa đổi, bổ sung còn hiệu lực: đo
  lường chỉ số chất lượng cấp cứu, hồi sức tích cực, kiểm tra nội bộ và
  cải tiến đúng quy định, chỉ số không rõ định nghĩa và mẫu số không
  dùng để tuyên bố chất lượng.
- **Dữ liệu cá nhân và an toàn thông tin:** Luật Bảo vệ dữ liệu cá nhân
  91/2025/QH15, Nghị định 356/2025/NĐ-CP, Luật An toàn thông tin mạng
  86/2015/QH13 và Luật An ninh mạng 24/2018/QH14: dữ liệu phân loại ưu
  tiên, theo dõi hồi sức, kết cục người bệnh nguy kịch là dữ liệu cá
  nhân nhạy cảm, phân quyền tối thiểu theo ca trực và khoa, gửi thông
  tin tình trạng đúng người, sao lưu và phục hồi diễn tập thật, hệ thống
  cấp cứu không thành điểm nghẽn khi mất mạng nội bộ.
- **Đấu thầu và chào hàng:** Luật Đấu thầu 22/2023/QH15: không khai phân
  loại ưu tiên tự động, bảng theo dõi khoa cấp cứu, phiếu theo dõi hồi
  sức điện tử, cảnh báo sớm người bệnh nguy kịch hay năng lực cấp cứu
  chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng
  lực cấp cứu, không khai residual chưa đóng thành tính năng đã có,
  không khai quy chế cấp cứu chưa đối chiếu thành năng lực đã chứng
  minh.

## 7. Mô hình kinh doanh gợi ý và điều kiện tiên quyết

Giai đoạn 22 không thêm nhóm tính năng mới ngoài P0, P1 và P2 đã định
nghĩa trong `docs/planning-kinh-doanh-dot3102.md` mục 4: gói thí điểm gồm
toàn bộ P0 (P0-1 đến P0-10), gói mở rộng gồm P1 sau khi giai đoạn 1 thoát
thật (P1-1 đến P1-8, trong đó P1-2 ứng dụng cho người bệnh, P1-5 báo cáo
quản trị và P1-8 thông báo thời gian thực phục vụ cấp cứu và hồi sức
tích cực khép kín), gói trưởng thành gồm P2 sau khi giai đoạn 2 thoát
thật (P2-1 đến P2-5, trong đó P2-2 cảnh báo hỗ trợ quyết định và P2-4
phân tích dữ liệu nâng cao phục vụ cảnh báo sớm người bệnh nguy kịch và
dự báo nhu cầu giường hồi sức). Không dùng giai đoạn 22 để hứa kèm tính
năng P1 hoặc P2 trong phạm vi hợp đồng P0, không hứa ngày không còn người
bệnh cấp cứu chờ lâu, ngày không còn tử vong tại khoa cấp cứu hay ngày
giảm thời gian nằm hồi sức khi chưa có cơ sở vận hành thật nghiệm thu.
Điều kiện tiên quyết thương mại: bệnh viện cấp cơ cấu khoa cấp cứu, khoa
hồi sức tích cực - chống độc, thang phân loại ưu tiên và ngưỡng chờ được
phê duyệt, phác đồ cấp cứu và bộ y lệnh cấp cứu, quy chế hồi sức tích
cực, an toàn hồi sức, chuyển khoa, chuyển tuyến, bộ chỉ số chất lượng
cấp cứu, hồi sức tích cực, đầu mối khoa cấp cứu, khoa hồi sức tích cực
và quản lý chất lượng; nhà cung cấp chỉ bán phạm vi đã nghiệm thu theo
từng bước 22.1 đến 22.6, phần chưa nghiệm thu ghi rõ là kế hoạch.

## 8. Phê duyệt của senior và việc tiếp theo

Tôi, với vai trò senior rà soát kế hoạch, **tự phê duyệt** bản kế hoạch
giai đoạn 22 này làm cơ sở xếp ưu tiên kinh doanh tiếp theo cho cổng quản
trị bệnh viện:

- Phê duyệt đồng bộ dot-3274: số pilot vẫn là 99+1+0 với vòng 11 PASS*
  còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo thời
  gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3270 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp
  sáu chặng đồng thời NO-GO năm tuyên bố theo dot-3271, rà soát ZZFAKE
  dot-3251 chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 22 (22.1
  đến 22.6) cùng cổng vào và cổng ra ở mục 4 là lớp cấp cứu và hồi sức
  tích cực khép kín bao quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel
  HIS, FPT eHospital, Epic, Oracle Health và Bahmni, không phải cam kết
  ngày không còn người bệnh cấp cứu chờ lâu, ngày không còn tử vong tại
  khoa cấp cứu hay ngày vận hành thật và không mở khóa tuyên bố nào khi
  residual tương ứng chưa đóng.
- Việc tiếp theo thuộc parent: rà soát nhánh `dot-3274-business-planning`,
  quyết định hợp nhất tài liệu giai đoạn 22 và dòng chỉ mục đồng bộ trong
  `docs/planning-kinh-doanh-dot3102.md`; không chuyển sang cổng tiếp theo
  khi người dùng chưa đồng ý, không bật thêm dịch vụ ngoài phạm vi một
  cổng để làm đẹp bằng chứng.
