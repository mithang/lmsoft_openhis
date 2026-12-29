# Kế hoạch kinh doanh giai đoạn 21 — Điều dưỡng và chăm sóc người bệnh khép kín: phân công chăm sóc, kế hoạch chăm sóc, theo dõi tại giường, an toàn chăm sóc, dinh dưỡng, giáo dục sức khỏe và đo lường chất lượng chăm sóc (dot-3267)

> Tài liệu lập kế hoạch (planning) giai đoạn 21 cho cổng đầu tiên
> `web-base-hosp`, nối tiếp hai mươi giai đoạn trong
> `docs/planning-kinh-doanh-dot3102.md`,
> `docs/planning-kinh-doanh-phase19-dot3253.md` và
> `docs/planning-kinh-doanh-phase20-dot3260.md`. Đây là tài liệu kế
> hoạch, không phải cam kết bán hàng, không phải bằng chứng đã triển
> khai thêm tính năng điều dưỡng nào, và không mở khóa tuyên bố nào khi
> tồn đọng (residual) tương ứng chưa đóng bằng bằng chứng trực tiếp.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-hosp` — cổng quản trị bệnh viện đầu tiên; không chuyển sang cổng khác khi người dùng chưa đồng ý |
| Nền mã nguồn | Nhánh chính `V2.2` tại `cbbfe90d7` |
| Nhánh lập kế hoạch | `dot-3267-business-planning` |
| Đồng bộ dot-3267 | Nền `V2.2` tại `cbbfe90d7`, nhánh `dot-3267-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3263 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3264 và rà soát ZZFAKE dot-3251 (bốn mươi bảy dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 21 điều dưỡng và chăm sóc người bệnh khép kín ở mục 4, gắn gói P0/P1/P2 với tổ chức điều dưỡng và phân công chăm sóc, nhận định và kế hoạch chăm sóc cá thể hóa, thực hiện chăm sóc và theo dõi tại giường, an toàn chăm sóc và bàn giao ca, dinh dưỡng, phục hồi chức năng, giáo dục sức khỏe và chuẩn bị xuất viện, đo lường chất lượng chăm sóc và cải tiến; chỉ tài liệu planning và khóa kiểm thử dot3267 (`tests/unit/dot3267-business-planning-phase21.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Ma trận rà soát | 461/461 mục; pilot trình diễn 99+1+0 = 100 |
| Ngày lập | 29/12/2026 |
| Tài liệu nền trong kho mã | `docs/planning-kinh-doanh-dot3102.md`, `docs/planning-kinh-doanh-phase19-dot3253.md`, `docs/planning-kinh-doanh-phase20-dot3260.md`, `docs/ux-redesign-senior-approve.md`, `docs/decisions-vn-group34.md`, `docs/pilot100-tracker.md`, `docs/pilot-residual-production-dot3263.md`, `docs/demo-gonogo-screenshots-dot3264.md`, `docs/zzfake-verify-readonly-dot3251.md` |
| Ngôn ngữ | Tiếng Việt có dấu đầy đủ |
| Giới hạn trung thực | Không bịa số liệu thị trường: tài liệu này không nêu thị phần, doanh thu, số bệnh viện khách hàng hay giá bán của bất kỳ hãng nào, vì không có nguồn kiểm chứng được trong kho mã. Mọi nhận định về hãng tương tự chỉ ở mức mẫu tính năng công khai đã ghi trong `docs/planning-kinh-doanh-dot3102.md` mục 2 và `docs/ux-redesign-senior-approve.md` mục 3. Mọi căn cứ pháp lý nêu trong tài liệu này phải kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai, không suy diễn điều khoản chưa đối chiếu nguyên văn |

## 1. Quy trình sáu bước và phê duyệt của senior

Kế hoạch này tuân thủ quy trình bắt buộc cho mọi nhiệm vụ:

1. **Planning (lập kế hoạch):** đối chiếu hai mươi giai đoạn đã có để
   chọn chủ đề chưa trùng, nghiên cứu hệ thống tương tự ở mục 2, đồng
   bộ hiện trạng thật ở mục 3, rồi mới xếp ưu tiên ở mục 4. Chủ đề giai
   đoạn 21 là điều dưỡng và chăm sóc người bệnh khép kín, khác bước 11.1
   ở chỗ bước 11.1 điều hành luồng người bệnh và giường bệnh như dòng
   công suất, còn giai đoạn 21 quản trị trọn quá trình chăm sóc một
   người bệnh từ nhận định, kế hoạch chăm sóc, phân công điều dưỡng,
   thực hiện và theo dõi tại giường, an toàn chăm sóc, dinh dưỡng, giáo
   dục sức khỏe đến chuẩn bị xuất viện và đo lường chất lượng chăm sóc;
   khác giai đoạn 12 ở chỗ giai đoạn 12 là quản trị chất lượng và an
   toàn toàn viện, còn giai đoạn 21 đi sâu nghiệp vụ phòng điều dưỡng,
   điều dưỡng trưởng khoa và điều dưỡng chăm sóc trực tiếp; khác giai
   đoạn 15 ở chỗ giai đoạn 15 quản trị nhân lực và quan hệ lao động,
   còn giai đoạn 21 gắn nhân lực điều dưỡng vào từng người bệnh, từng
   ca trực và từng nhiệm vụ chăm sóc cụ thể; khác giai đoạn 20 ở chỗ
   giai đoạn 20 truy vết thuốc và liều thuốc, còn giai đoạn 21 truy vết
   nhiệm vụ chăm sóc, người thực hiện và kết quả chăm sóc.
2. **Review (rà soát, senior tự phê duyệt):** senior rà soát tính không
   trùng chủ đề, tính trung thực của khoảng cách tính năng, tính đo được
   của tiêu chí ở mục 5 và rủi ro pháp lý ở mục 6, rồi tự phê duyệt ở
   mục 8.
3. **Development (phát triển):** vòng dot-3267 chỉ soạn tài liệu kế hoạch
   giai đoạn 21 này, một dòng chỉ mục đồng bộ trong
   `docs/planning-kinh-doanh-dot3102.md` và khóa kiểm thử của nó; không
   sửa mã sản phẩm, không thêm nút giả, không hứa tính năng chưa có.
4. **Testing (kiểm thử):** kiểm thử đơn vị
   `tests/unit/dot3267-business-planning-phase21.test.ts` khóa riêng số
   pilot 99+1+0 đối chiếu sổ pilot, residual dot-3263, chốt GO có điều
   kiện và NO-GO năm tuyên bố dot-3264, rà soát ZZFAKE dot-3251, đủ sáu
   bước 21.1 đến 21.6 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và
   P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT
   eHospital, Epic, Oracle Health và Bahmni, tiêu chí đo được, rủi ro
   pháp lý Việt Nam, cổng vào/ra của từng bước giai đoạn 21, tiếng Việt
   có dấu và điều cấm bịa số liệu thị trường; không đăng nhập, không gửi
   dữ liệu ghi, không dựng bản mới.
5. **Review (rà soát lại):** đối chiếu lại từng khẳng định với tài liệu
   nền; khẳng định nào chưa có bằng chứng trực tiếp thì ghi rõ là kế
   hoạch hoặc tồn đọng, không ghi là đã đạt. Pilot trình diễn không thay
   kiểm thử chấp nhận của người dùng (UAT), nghiệm thu P1/P2 hay điều
   kiện thoát các giai đoạn trước; PASS* không nâng thành PASS sạch;
   degrade không thành dữ liệu thật; bịt dạng phá hoại hình thức ZZFAKE
   không thành lần dọn thật; bảng phân công chăm sóc không thành chăm
   sóc đã thực hiện; phiếu chăm sóc ghi đủ không thành người bệnh đã
   được chăm sóc tốt.
6. **Publishing (phát hành):** chỉ ghi nhận (commit) trên nhánh riêng chờ
   parent rà soát và hợp nhất; không tự hợp nhất, không tự đẩy, không
   chuyển sang cổng tiếp theo khi người dùng chưa đồng ý.

## 2. Nghiên cứu hệ thống tương tự

Nguồn nghiên cứu là hồ sơ nghiên cứu sẵn có trong kho mã
(`docs/planning-kinh-doanh-dot3102.md` mục 2,
`docs/ux-redesign-senior-approve.md` mục 3) và kiến thức phổ quát về mẫu
tính năng đã công bố. Không sao chép giao diện hay tài liệu có bản quyền
của hãng nào; chỉ rút ra mẫu tính năng điều dưỡng mà bệnh viện Việt Nam
thường yêu cầu khi mua hệ thống. Đồng bộ dot-3267 kiểm tra lại nguồn công
khai ngày 29/12/2026 ở mức định tính cho điều dưỡng giai đoạn 21: VNPT
HIS công bố quản lý tổng thể trong quy trình tiếp nhận đến xuất viện cùng
bệnh án điện tử và chữ ký số, trong đó ghi chép điều dưỡng nằm trong hồ
sơ người bệnh; Viettel HIS công bố quản lý khoa, phòng, dược, vật tư, tài
chính, bảo hiểm y tế và báo cáo tổng hợp cho nhiều quy mô bệnh viện;
FPT eHospital công bố lấy người bệnh làm trung tâm với đăng ký khám,
thanh toán trực tuyến, chữ ký số và bệnh án điện tử, trong đó hướng dẫn
chăm sóc và tái khám tới tay người bệnh qua kênh người bệnh; Epic và
Oracle Health công bố hồ sơ bệnh án điện tử hợp nhất với danh sách công
việc theo vai trò, cảnh báo có màu kèm chữ và dữ liệu hợp nhất nhiều môi
trường chăm sóc, trong đó nhiệm vụ điều dưỡng, dấu hiệu sinh tồn và bàn
giao ca nằm trên cùng hồ sơ người bệnh; Bahmni và OpenMRS công bố màn
hình chia đôi, tìm kiếm toàn cục và thành phần dùng chung thống nhất cho
ghi chép tại giường không mất ngữ cảnh. Bài học cho giai đoạn 21 là không
bán một phiếu chăm sóc điện tử đẹp đứng một mình, mà bán năng lực chăm
sóc khép kín từ phân công điều dưỡng theo mức độ phụ thuộc của người
bệnh, nhận định và kế hoạch chăm sóc cá thể hóa, thực hiện nhiệm vụ chăm
sóc có đối chiếu người bệnh, theo dõi dấu hiệu sinh tồn và cảnh báo sớm,
phòng ngừa té ngã, loét tỳ đè và nhiễm khuẩn, bàn giao ca có cấu trúc,
dinh dưỡng và giáo dục sức khỏe, đến đo lường chất lượng chăm sóc dựa
trên hồ sơ thật đã nghiệm thu; vẫn không sao chép giao diện hay tài liệu
của hãng nào và không nêu thị phần, giá hay số khách hàng của hãng nào.

| Hệ thống | Mẫu tính năng điều dưỡng rút ra (định tính) | Bài học cho giai đoạn 21 |
| --- | --- | --- |
| VNPT HIS | Quản lý tổng thể tiếp nhận đến xuất viện, bệnh án điện tử, chữ ký số, báo cáo thống kê | Ghi chép điều dưỡng, phiếu chăm sóc và bàn giao ca phải khép kín vào hồ sơ bệnh án điện tử và báo cáo theo từng mô hình cơ sở, không ghi sổ giấy rồi nhập lại |
| Viettel HIS | Quản lý khoa, phòng, dược, vật tư, tài chính, bảo hiểm y tế và báo cáo tổng hợp | Phân công điều dưỡng theo khoa, phòng và ca trực phải khớp cơ cấu tổ chức, nhân viên và chi phí dịch vụ chăm sóc, không phân công trên bảng giấy tách rời hệ thống |
| FPT eHospital | Người bệnh làm trung tâm, hàng đợi thông minh, đăng ký khám, thanh toán trực tuyến, chữ ký số | Người bệnh và thân nhân nhận hướng dẫn chăm sóc, dinh dưỡng và tái khám qua kênh người bệnh sau khi nội dung đã được điều dưỡng xác nhận, không gửi hướng dẫn chưa kiểm duyệt |
| Epic | Hồ sơ hợp nhất, danh sách công việc cá nhân, cảnh báo có màu kèm chữ, không gian làm việc theo vai trò | Nhiệm vụ chăm sóc đến hạn, dấu hiệu sinh tồn bất thường và người bệnh nguy cơ té ngã cao là danh sách công việc theo vai trò có cảnh báo kèm chữ, không chỉ đổi màu |
| Oracle Health | Dữ liệu hợp nhất nhiều môi trường chăm sóc, cấu hình sâu theo cơ sở, xem và ghi trên cùng một màn hình | Ghi phiếu chăm sóc xem cạnh y lệnh, kết quả cận lâm sàng và tiền sử dị ứng, cấu hình biểu mẫu chăm sóc và ngưỡng cảnh báo theo cơ sở có giao diện quản trị |
| Bahmni và OpenMRS | Màn hình chia đôi, tìm kiếm toàn cục, thành phần dùng chung thống nhất, in một lần bấm | Xem kế hoạch chăm sóc và nhiệm vụ còn tồn cạnh màn hình ghi chép tại giường, in phiếu bàn giao ca một lần bấm từ đúng ngữ cảnh người bệnh |

## 3. Đồng bộ hiện trạng thật và giới hạn tuyên bố

**Đồng bộ pilot cho giai đoạn 21:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual
`docs/pilot-residual-production-dot3263.md`, chốt
`docs/demo-gonogo-screenshots-dot3264.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3251.md`. Residual dot-3263 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản
hợp nhất tới nền `cbbfe90d7` đóng thêm residual; kết luận hiện hành vẫn
là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3264, đồng
thời NO-GO năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn
màn phụ thuộc dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu
thật, hứa thông báo đẩy thời gian thực đã chứng minh trực tiếp, và tuyên
bố bộ ảnh final25 đã PASS trọn vòng gồm phiên rảnh hay là ảnh của chính
cơ sở `cbbfe90d7`. Số pilot 99+1+0 là bằng chứng trình diễn của cổng
quản trị, không phải cổng vào giai đoạn 21, không thay biên bản UAT giai
đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không
thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7,
giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai
đoạn 13, giai đoạn 14, giai đoạn 15, giai đoạn 16, giai đoạn 17, giai
đoạn 18, giai đoạn 19 hay giai đoạn 20, không chứng minh dữ liệu nội trú
thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, không
chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành
và không chứng minh phân công chăm sóc, kế hoạch chăm sóc, phiếu chăm
sóc điện tử, bàn giao ca điện tử hay đo lường chất lượng chăm sóc đã vận
hành. Bốn residual dot-3263 phải nói thẳng trong mọi hồ sơ điều dưỡng
giai đoạn 21: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp
gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực
chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ
chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE
dot-3251 đã bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng
synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội
dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và
chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa
đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố
tương ứng trong hồ sơ tổ chức điều dưỡng và phân công chăm sóc, hồ sơ
nhận định và kế hoạch chăm sóc, hồ sơ thực hiện chăm sóc và theo dõi tại
giường, hồ sơ an toàn chăm sóc và bàn giao ca, hồ sơ dinh dưỡng, giáo dục
sức khỏe và xuất viện hay hồ sơ đo lường chất lượng chăm sóc ở bất kỳ
bước giai đoạn 21 nào, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát
ghi 461/461 mục.

Liên hệ tính năng `web-base-hosp` hiện có: cổng quản trị hiện quản trị tổ
chức, khoa/phòng, nhân viên, vai trò/quyền, menu, danh mục dùng chung và
thông báo, là nền để phân công điều dưỡng đúng khoa, đúng người, đúng vai
trò và đúng phạm vi hành nghề; cổng quản trị chưa phải phân hệ điều dưỡng
lâm sàng, chưa có phiếu chăm sóc điện tử, bảng phân công chăm sóc hay bàn
giao ca điện tử đã nghiệm thu, và đường nội trú còn degrade khi dịch vụ
thanh toán tắt, nên giai đoạn 21 là kế hoạch mở rộng trên nền quản trị
đó, không phải mô tả tính năng đã có.

## 4. Giai đoạn 21 — Điều dưỡng và chăm sóc người bệnh khép kín

Giai đoạn 21 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn
21 là lớp nghiệp vụ điều dưỡng bao quanh toàn bộ hành trình đã dựng ở các
giai đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ quản trị, điều hành
được, chứng minh được chất lượng, bền vững tài chính, đáng tin về công
nghệ, được quản trị có kiểm soát, phát triển có quy hoạch, truy vết được
cận lâm sàng và an toàn sử dụng thuốc mà còn giúp điều dưỡng, bác sĩ và
ban giám đốc chứng minh được mọi nhiệm vụ chăm sóc đều truy vết tới đúng
người bệnh, đúng nhu cầu chăm sóc, đúng người thực hiện, đúng thời điểm
và đúng kết quả đánh giá lại: phân công chăm sóc theo mức độ phụ thuộc và
năng lực điều dưỡng, nhận định và kế hoạch chăm sóc cá thể hóa, thực hiện
chăm sóc và theo dõi dấu hiệu sinh tồn tại giường có đối chiếu người
bệnh, phòng ngừa té ngã, loét tỳ đè, nhiễm khuẩn và bàn giao ca có cấu
trúc, dinh dưỡng, phục hồi chức năng, giáo dục sức khỏe và chuẩn bị xuất
viện, đo lường chất lượng chăm sóc bằng hồ sơ chứ không bằng khẩu hiệu.
Thứ tự sáu bước dưới đây là thứ tự phụ thuộc hồ sơ chăm sóc: chưa có tổ
chức điều dưỡng và phân công rõ người chịu trách nhiệm thì kế hoạch chăm
sóc không có chủ, chưa nhận định và lập kế hoạch chăm sóc thì nhiệm vụ
chăm sóc không có căn cứ, chưa thực hiện và ghi chép tại giường đúng
người bệnh thì an toàn chăm sóc không chứng minh được, chưa phòng ngừa và
bàn giao ca có cấu trúc thì ca sau nhận người bệnh trong mù thông tin,
chưa dinh dưỡng, giáo dục sức khỏe và chuẩn bị xuất viện thì người bệnh
ra viện không tự chăm sóc được, chưa đo lường chất lượng chăm sóc thì
chưa chứng minh được chăm sóc tốt lên. Đây là lộ trình phụ thuộc, không
phải cam kết ngày tháng; không hứa ngày không còn té ngã, ngày không còn
loét tỳ đè, ngày đạt mức hài lòng nào hay ngày giảm thời gian nằm viện
nào khi chưa có cơ sở vận hành thật nghiệm thu, và không dùng giai đoạn
21 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0, hay dùng
phiếu chăm sóc đẹp để che tồn đọng nghiệm thu của các giai đoạn trước.

**Cổng vào giai đoạn 21 (điều kiện bắt đầu, thiếu một mục là chưa mở điều
dưỡng khép kín):** ít nhất một cơ sở vận hành thật đã thoát giai đoạn 20
hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn residual dot-3263
và năm tuyên bố NO-GO dot-3264 được ghi nguyên văn vào hồ sơ điều dưỡng;
bảng phạm vi P0, P1, P2 kèm trạng thái bằng chứng còn hiệu lực cho từng
khoa lâm sàng, từng đơn nguyên chăm sóc và từng ca trực; quy chế tổ chức
điều dưỡng và phân công chăm sóc, quy chế nhận định và kế hoạch chăm sóc,
quy chế thực hiện chăm sóc và ghi chép tại giường, quy chế an toàn chăm
sóc và bàn giao ca, quy chế dinh dưỡng, giáo dục sức khỏe và xuất viện,
quy chế đo lường chất lượng chăm sóc cùng điều kiện dừng đã ký. Nếu khách
hàng là cơ sở công lập, hồ sơ giai đoạn 21 phải trung thực theo Luật Đấu
thầu 22/2023/QH15: không khai phiếu chăm sóc điện tử, phân công chăm sóc
tự động, cảnh báo sớm dấu hiệu sinh tồn hay đo lường chất lượng chăm sóc
chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng
lực điều dưỡng, không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 21 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 21.1 Tổ chức điều dưỡng, phân công chăm sóc theo mức độ phụ thuộc và ca trực | P0-2 nhập dữ liệu ban đầu tổ chức, khoa/phòng, nhân viên và P0-8 phân quyền, nhật ký làm lõi phân công đúng khoa, đúng người, đúng vai trò trên nền quản trị hiện có của `web-base-hosp`, P1-5 báo cáo quản trị cho tải chăm sóc theo khoa và ca trực sau khi giai đoạn 2 thoát thật; mẫu Viettel HIS quản lý khoa, phòng và báo cáo tổng hợp, Epic danh sách công việc cá nhân cho điều dưỡng theo ca, VNPT HIS quản lý tổng thể tiếp nhận đến xuất viện, Oracle Health cấu hình sâu theo cơ sở cho đơn nguyên chăm sóc | Mỗi người bệnh nội trú có điều dưỡng chịu trách nhiệm chăm sóc theo ca truy vết được, phân công ghi mức độ phụ thuộc, số người bệnh mỗi điều dưỡng và người thay thế khi vắng, phân công vượt định mức bệnh viện đã phê duyệt ghi cảnh báo và phê duyệt của điều dưỡng trưởng chứ không xếp lặng lẽ; điều dưỡng chỉ được phân công kỹ thuật chăm sóc trong phạm vi hành nghề và năng lực đã được bệnh viện xác nhận, ngoài phạm vi ghi chặn phân công chứ không ghi đã phân công; số dòng ZZFAKE trong dữ liệu phân công chăm sóc bằng 0 | Thông tư 31/2021/TT-BYT quy định hoạt động điều dưỡng trong bệnh viện, hiệu lực từ ngày 27/02/2022 và thay thế Thông tư 07/2011/TT-BYT, cùng văn bản sửa đổi, bổ sung còn hiệu lực: nhiệm vụ chuyên môn chăm sóc điều dưỡng, tổ chức hoạt động điều dưỡng và nhiệm vụ các chức danh đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai; Luật Khám bệnh, chữa bệnh 15/2023/QH15: người hành nghề đúng phạm vi hành nghề và giấy phép còn hiệu lực, điều dưỡng chưa đủ điều kiện hành nghề không phân công chăm sóc độc lập | Bệnh viện cấp cơ cấu phòng điều dưỡng, điều dưỡng trưởng khoa, định mức phân công theo mức độ phụ thuộc, danh sách năng lực kỹ thuật chăm sóc từng điều dưỡng và đầu mối phòng điều dưỡng; dừng tuyên bố phân công chăm sóc qua hệ thống khi người bệnh nội trú không có điều dưỡng chịu trách nhiệm vẫn ghi đã phân công, điều dưỡng ngoài phạm vi hành nghề vẫn nhận nhiệm vụ, hoặc dữ liệu phân công còn dòng ZZFAKE |
| 21.2 Nhận định điều dưỡng, chẩn đoán điều dưỡng và kế hoạch chăm sóc cá thể hóa | P0-3 danh mục chuẩn có hiệu lực theo thời gian làm lõi biểu mẫu nhận định và vấn đề chăm sóc, P0-5 chữ ký số cho kế hoạch chăm sóc trong hồ sơ bệnh án điện tử, P0-8 nhật ký cho từng lần đánh giá lại kế hoạch; mẫu Oracle Health xem và ghi trên cùng một màn hình cho nhận định cạnh y lệnh, Epic cảnh báo có màu kèm chữ cho nguy cơ chăm sóc, Bahmni và OpenMRS màn hình chia đôi xem tiền sử cạnh biểu mẫu nhận định, VNPT HIS bệnh án điện tử cho kế hoạch chăm sóc | Mỗi người bệnh nhập viện có nhận định điều dưỡng ban đầu ghi nhu cầu chăm sóc, nguy cơ té ngã, loét tỳ đè, dinh dưỡng, đau và khả năng tự chăm sóc truy vết được tới người nhận định và thời điểm, nhận định chưa làm vẫn ghi chưa làm chứ không ghi đã đánh giá; mỗi vấn đề chăm sóc có mục tiêu, can thiệp, tần suất và thời điểm đánh giá lại, kế hoạch thay đổi khi tình trạng người bệnh thay đổi giữ bản gốc, lý do sửa và người sửa; người bệnh nguy cơ cao chưa có kế hoạch phòng ngừa ghi cảnh báo chứ không ghi đạt; số dòng ZZFAKE trong dữ liệu nhận định và kế hoạch chăm sóc bằng 0 | Thông tư 31/2021/TT-BYT cùng văn bản sửa đổi, bổ sung còn hiệu lực: chăm sóc người bệnh theo quy trình điều dưỡng gồm nhận định, lập kế hoạch, thực hiện và đánh giá kết quả chăm sóc, kiểm chứng lại nguyên văn điều khoản tại thời điểm triển khai, không suy diễn điều khoản chưa đối chiếu; Thông tư 32/2023/TT-BYT về biểu mẫu hồ sơ bệnh án và Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử: phiếu chăm sóc, kế hoạch chăm sóc đúng biểu mẫu, ký xác nhận và lưu trữ đúng quy định; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: nhận định chăm sóc là dữ liệu sức khỏe nhạy cảm, chỉ hiện cho vai trò điều trị | Bệnh viện cấp biểu mẫu nhận định, thang điểm nguy cơ té ngã, loét tỳ đè, dinh dưỡng, đau được hội đồng chuyên môn phê duyệt, quy chế lập và đánh giá lại kế hoạch chăm sóc và đầu mối phòng điều dưỡng; dừng tuyên bố kế hoạch chăm sóc qua hệ thống khi nhận định sao chép hàng loạt không cá thể hóa vẫn ghi đạt, người bệnh nguy cơ cao không kế hoạch phòng ngừa vẫn ghi an toàn, hoặc dữ liệu kế hoạch chăm sóc còn dòng ZZFAKE |
| 21.3 Thực hiện chăm sóc, theo dõi dấu hiệu sinh tồn, y lệnh chăm sóc và ghi phiếu chăm sóc điện tử | P0-5 chữ ký số và P0-8 nhật ký cho từng nhiệm vụ chăm sóc, lần đo dấu hiệu sinh tồn và lần sửa ghi chép, P1-8 thông báo thời gian thực cho nhiệm vụ chăm sóc đến hạn và dấu hiệu sinh tồn bất thường chỉ bán khi đã chứng minh trực tiếp, P2-2 cảnh báo hỗ trợ quyết định cho ngưỡng dấu hiệu sinh tồn sau khi giai đoạn 3 thoát thật; mẫu Epic danh sách công việc cá nhân cho nhiệm vụ chăm sóc đến hạn, Oracle Health dữ liệu hợp nhất cho y lệnh và ghi chép tại giường, Viettel HIS báo cáo tổng hợp cho thực hiện chăm sóc, Bahmni và OpenMRS thành phần dùng chung thống nhất cho phiếu chăm sóc | Mỗi nhiệm vụ chăm sóc truy vết được tới kế hoạch chăm sóc hoặc y lệnh, người bệnh, người thực hiện, thời điểm thực hiện và kết quả, nhiệm vụ chưa làm, làm muộn hoặc người bệnh từ chối ghi lý do chứ không ghi đã thực hiện; mỗi lần đo dấu hiệu sinh tồn ghi giá trị, thời điểm đo thật và người đo, giá trị bất thường có xử trí và báo bác sĩ ghi nhật ký chứ không ghi bình thường, ghi chép sửa sau giữ bản gốc và lý do sửa; đối chiếu nhận diện người bệnh trước kỹ thuật chăm sóc nguy cơ cao ghi kết quả đối chiếu chứ không mặc định đúng người; số dòng ZZFAKE trong dữ liệu phiếu chăm sóc bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Thông tư 32/2023/TT-BYT: y lệnh, phiếu chăm sóc và hồ sơ điều trị đúng biểu mẫu, người thực hiện đúng phạm vi hành nghề; Thông tư 13/2025/TT-BYT và Thông tư 33/2025/TT-BYT: ghi chép chăm sóc điện tử ký xác nhận, lưu trữ đúng thời hạn theo loại hồ sơ, sửa ghi chép không xóa dấu vết bản gốc; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15: dịch vụ kỹ thuật chăm sóc ghi không đúng thực hiện thật dẫn tới xuất toán chi phí | Bệnh viện cấp quy chế thực hiện y lệnh chăm sóc, tần suất theo dõi dấu hiệu sinh tồn theo mức độ bệnh, ngưỡng báo bác sĩ, quy trình nhận diện người bệnh và đầu mối điều dưỡng trưởng khoa; dừng tuyên bố phiếu chăm sóc điện tử qua hệ thống khi nhiệm vụ chưa làm vẫn ghi đã thực hiện, dấu hiệu sinh tồn bất thường không xử trí vẫn ghi bình thường, ghi chép sửa xóa mất bản gốc, hoặc dữ liệu phiếu chăm sóc còn dòng ZZFAKE |
| 21.4 An toàn chăm sóc: phòng té ngã, loét tỳ đè, nhiễm khuẩn, nhận diện người bệnh và bàn giao ca có cấu trúc | P1-5 báo cáo quản trị cho sự cố chăm sóc và tuân thủ phòng ngừa sau khi giai đoạn 2 thoát thật, P0-8 nhật ký cho từng lần đánh giá nguy cơ, biện pháp phòng ngừa và bàn giao ca, P1-8 thông báo thời gian thực cho người bệnh nguy cơ cao chỉ bán khi đã chứng minh trực tiếp; mẫu Epic cảnh báo có màu kèm chữ cho nguy cơ té ngã, Oracle Health dữ liệu hợp nhất cho bàn giao ca, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital kênh người bệnh cho hướng dẫn phòng té ngã | Mỗi người bệnh nguy cơ té ngã, loét tỳ đè cao có biện pháp phòng ngừa ghi rõ, lần đánh giá lại theo tần suất bệnh viện phê duyệt và kết quả kiểm tra tại giường, biện pháp chưa thực hiện vẫn ghi chưa thực hiện chứ không ghi đã phòng ngừa; mỗi lần bàn giao ca ghi tình trạng người bệnh, nhiệm vụ còn tồn, nguy cơ và việc cần theo dõi theo cấu trúc bệnh viện phê duyệt, ca nhận xác nhận đã nhận bàn giao, người bệnh nguy cơ cao bàn giao thiếu thông tin ghi cảnh báo chứ không ghi đã bàn giao đầy đủ; sự cố té ngã, loét tỳ đè mới phát sinh ghi mức độ hại và xử trí chứ không giấu để đẹp chỉ số; số dòng ZZFAKE trong dữ liệu an toàn chăm sóc và bàn giao ca bằng 0 | Thông tư 16/2018/TT-BYT về kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh cùng văn bản sửa đổi, bổ sung còn hiệu lực: vệ sinh tay, phòng ngừa chuẩn và chăm sóc ống thông, vết thương đúng quy trình kiểm soát nhiễm khuẩn; Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh: nhận diện, báo cáo và phân tích sự cố liên quan chăm sóc đúng quy định, không giấu sự cố; Thông tư 31/2021/TT-BYT: bàn giao người bệnh giữa các ca trực và khi chuyển khoa đúng nhiệm vụ điều dưỡng, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai | Bệnh viện cấp quy trình phòng té ngã, loét tỳ đè, kiểm soát nhiễm khuẩn, mẫu bàn giao ca có cấu trúc, quy chế báo cáo sự cố chăm sóc và đầu mối quản lý chất lượng, phòng điều dưỡng; dừng tuyên bố an toàn chăm sóc qua hệ thống khi biện pháp phòng ngừa chưa làm vẫn ghi đã phòng ngừa, bàn giao ca thiếu người bệnh nguy cơ cao vẫn ghi đầy đủ, sự cố chăm sóc không báo cáo vẫn tuyên bố an toàn, hoặc dữ liệu bàn giao ca còn dòng ZZFAKE |
| 21.5 Chăm sóc dinh dưỡng, phục hồi chức năng, giáo dục sức khỏe và chuẩn bị xuất viện | P1-2 ứng dụng cho người bệnh nhận hướng dẫn chăm sóc, dinh dưỡng và tái khám sau khi giai đoạn 2 thoát thật, P0-3 danh mục chuẩn cho chế độ ăn và bài tập phục hồi chức năng, P0-9 tài liệu và đào tạo cho nội dung giáo dục sức khỏe theo bệnh; mẫu FPT eHospital kênh người bệnh và chữ ký số, VNPT HIS bệnh án điện tử và báo cáo bảo hiểm y tế, Epic danh sách công việc cá nhân cho nhiệm vụ giáo dục sức khỏe, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc | Mỗi người bệnh có đánh giá dinh dưỡng, chế độ ăn theo y lệnh và theo dõi khẩu phần thực tế truy vết được, người bệnh suy dinh dưỡng hoặc nguy cơ cao có can thiệp dinh dưỡng và đánh giá lại chứ không ghi đã tư vấn khi chưa tư vấn; mỗi người bệnh cần phục hồi chức năng có mục tiêu vận động, bài tập đã hướng dẫn và mức độ tự thực hiện ghi theo lần đánh giá; mỗi người bệnh xuất viện có hướng dẫn chăm sóc tại nhà, dấu hiệu cần quay lại viện, lịch tái khám và xác nhận người bệnh hoặc thân nhân đã được hướng dẫn, hướng dẫn chưa trao vẫn ghi chưa trao chứ không ghi đã giáo dục sức khỏe; số dòng ZZFAKE trong dữ liệu dinh dưỡng, giáo dục sức khỏe và xuất viện bằng 0 | Thông tư 18/2020/TT-BYT quy định về hoạt động dinh dưỡng trong bệnh viện cùng văn bản sửa đổi, bổ sung còn hiệu lực: đánh giá tình trạng dinh dưỡng, chỉ định chế độ ăn và trách nhiệm phối hợp của điều dưỡng đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai; Thông tư 31/2021/TT-BYT: tư vấn, hướng dẫn giáo dục sức khỏe cho người bệnh và thân nhân đúng nhiệm vụ điều dưỡng; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: hướng dẫn chăm sóc gửi qua kênh người bệnh đúng người, không gửi nhầm thân nhân chưa được ủy quyền | Bệnh viện cấp quy chế dinh dưỡng bệnh viện, danh mục chế độ ăn, tài liệu giáo dục sức khỏe theo bệnh được phê duyệt, quy trình chuẩn bị xuất viện và đầu mối khoa dinh dưỡng, phòng điều dưỡng; dừng tuyên bố giáo dục sức khỏe, chuẩn bị xuất viện qua hệ thống khi hướng dẫn chưa trao vẫn ghi đã hướng dẫn, chế độ ăn lệch y lệnh không giải trình, người bệnh xuất viện không lịch tái khám vẫn ghi đầy đủ, hoặc dữ liệu xuất viện còn dòng ZZFAKE |
| 21.6 Đo lường chất lượng chăm sóc, sự cố liên quan chăm sóc, hài lòng và cải tiến | P1-5 báo cáo quản trị cho chất lượng chăm sóc, sự cố và hài lòng sau khi giai đoạn 2 thoát thật, P2-4 phân tích dữ liệu nâng cao cho dự báo nhu cầu điều dưỡng theo mức độ phụ thuộc sau khi giai đoạn 3 thoát thật, P0-7 sao lưu, phục hồi và giám sát vận hành cho hồ sơ chất lượng chăm sóc; mẫu Oracle Health dữ liệu hợp nhất cho phân tích quản trị, Epic cảnh báo có màu kèm chữ và danh sách công việc cá nhân, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi chỉ số chất lượng chăm sóc công bố kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải về tỷ lệ người bệnh có kế hoạch chăm sóc, tỷ lệ nhiệm vụ chăm sóc thực hiện đúng hạn, tỷ lệ té ngã, loét tỳ đè mới phát sinh, tỷ lệ bàn giao ca đầy đủ và mức hài lòng về chăm sóc, chưa đo được mức giảm sự cố hay cải thiện hài lòng nhờ hệ thống thì ghi chưa đo; mỗi sự cố liên quan chăm sóc ghi khâu xảy ra, mức độ hại, nguyên nhân và hành động khắc phục, sự cố suýt xảy ra được ghi nhận chứ không giấu; kiểm tra chất lượng chăm sóc tại giường theo mẫu có biên bản và phản hồi tới khoa, không ghi đạt khi chưa kiểm tra; số dòng ZZFAKE trong dữ liệu chất lượng chăm sóc bằng 0 | Thông tư 19/2013/TT-BYT hướng dẫn quản lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh viện cùng văn bản sửa đổi, bổ sung còn hiệu lực: đo lường, đánh giá và cải tiến chất lượng chăm sóc đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký; Thông tư 43/2018/TT-BYT: báo cáo, phân tích sự cố y khoa và hành động khắc phục đúng quy định; Luật Đấu thầu 22/2023/QH15: không khai tỷ lệ té ngã, loét tỳ đè, mức hài lòng hay năng lực chăm sóc chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp bộ chỉ số chất lượng chăm sóc, quy chế kiểm tra chất lượng chăm sóc, đầu mối báo cáo sự cố, kế hoạch đánh giá nội bộ và đầu mối quản lý chất lượng, phòng điều dưỡng; dừng mở rộng điều dưỡng khép kín khi sự cố chăm sóc nghiêm trọng chưa báo cáo vẫn tuyên bố an toàn chăm sóc, chỉ số không rõ định nghĩa và mẫu số, sự cố lặp lại không hành động khắc phục, hoặc khiếu nại chăm sóc chưa xử lý vẫn tuyên bố chất lượng chăm sóc tốt |

- Giai đoạn 21 không tạo quyền tuyên bố mới: bảng phân công chăm sóc
  không thành cam kết chăm sóc đã thực hiện, kế hoạch chăm sóc không
  thành cam kết người bệnh hồi phục nhanh hơn, phiếu chăm sóc ghi đủ
  không thành cam kết người bệnh đã được chăm sóc tốt, bàn giao ca có cấu
  trúc không thành cam kết không còn sai sót bàn giao, hướng dẫn xuất
  viện không thành cam kết người bệnh tự chăm sóc đúng tại nhà, một kỳ
  chỉ số chất lượng chăm sóc đẹp không thành cam kết mọi ca chăm sóc đều
  đạt.
- Điều kiện thoát giai đoạn: tổ chức điều dưỡng, phân công chăm sóc theo
  mức độ phụ thuộc và ca trực, nhận định điều dưỡng, chẩn đoán điều dưỡng
  và kế hoạch chăm sóc cá thể hóa, thực hiện chăm sóc, theo dõi dấu hiệu
  sinh tồn, y lệnh chăm sóc và ghi phiếu chăm sóc điện tử, an toàn chăm
  sóc từ phòng té ngã, loét tỳ đè, nhiễm khuẩn, nhận diện người bệnh đến
  bàn giao ca có cấu trúc, chăm sóc dinh dưỡng, phục hồi chức năng, giáo
  dục sức khỏe và chuẩn bị xuất viện, đo lường chất lượng chăm sóc, sự cố
  liên quan chăm sóc, hài lòng và cải tiến đều đã dùng thật tại ít nhất
  một cơ sở vận hành thật hoặc ghi rõ mục chưa đạt kèm lý do được hai bên
  ký; residual dot-3263 liên quan tới tuyên bố điều dưỡng đã đóng bằng
  bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO
  dot-3264. Thiếu một điều kiện này thì giai đoạn 21 chưa thoát, dù pilot
  trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

## 5. Tiêu chí hoàn thành đo được (DOD)

Các ngưỡng dưới đây là mục tiêu nội bộ để nghiệm thu, không phải số liệu
thị trường. Ngưỡng nào chưa đo được trên dữ liệu thật thì ghi “chưa đo”,
không suy từ dữ liệu trình diễn hay dòng ZZFAKE.

- **Cổng vào giai đoạn 21:** đủ 100% mục cổng vào có văn bản hoặc bằng
  chứng; thiếu một mục thì chưa mở điều dưỡng khép kín.
- **Phân công và kế hoạch chăm sóc:** 100% người bệnh nội trú trong kỳ
  nghiệm thu truy vết được tới điều dưỡng chịu trách nhiệm theo ca và kế
  hoạch chăm sóc; phân công vượt định mức vẫn ghi cảnh báo và phê duyệt
  chứ không ghi đã đạt; nhận định chưa làm vẫn ghi chưa làm chứ không ghi
  đã đánh giá.
- **Thực hiện chăm sóc và theo dõi:** nhiệm vụ chưa làm, làm muộn hoặc
  người bệnh từ chối vẫn ghi lý do chứ không ghi đã thực hiện; dấu hiệu
  sinh tồn bất thường vẫn ghi xử trí và báo bác sĩ chứ không ghi bình
  thường.
- **An toàn chăm sóc và bàn giao ca:** biện pháp phòng ngừa chưa thực
  hiện vẫn ghi chưa thực hiện chứ không ghi đã phòng ngừa; bàn giao ca
  thiếu người bệnh nguy cơ cao vẫn ghi cảnh báo chứ không ghi đã bàn giao
  đầy đủ.
- **Dinh dưỡng, giáo dục sức khỏe và xuất viện:** hướng dẫn chưa trao vẫn
  ghi chưa trao chứ không ghi đã giáo dục sức khỏe; dữ liệu xuất viện đối
  chiếu được 100% tới kế hoạch chăm sóc, hướng dẫn tại nhà và lịch tái
  khám trong kỳ mẫu nghiệm thu hai bên ký.
- **Đo lường chất lượng chăm sóc:** sự cố chăm sóc nghiêm trọng chưa báo
  cáo vẫn ghi chưa báo cáo chứ không ghi đã báo cáo; chưa đo được mức
  giảm té ngã, loét tỳ đè hay cải thiện hài lòng nhờ hệ thống thì ghi
  chưa đo, không suy từ việc mới bật phiếu chăm sóc điện tử.
- **Cổng ra giai đoạn 21:** điều kiện thoát ở mục 4 đạt bằng biên bản
  nghiệm thu tại cơ sở vận hành thật; pilot 99+1+0 và ma trận 461/461 mục
  không thay được điều kiện nào.

## 6. Rủi ro pháp lý tại Việt Nam

- **Hoạt động điều dưỡng trong bệnh viện:** Thông tư 31/2021/TT-BYT quy
  định hoạt động điều dưỡng trong bệnh viện, hiệu lực từ ngày 27/02/2022
  và thay thế Thông tư 07/2011/TT-BYT, cùng văn bản sửa đổi, bổ sung còn
  hiệu lực: nhiệm vụ chuyên môn chăm sóc điều dưỡng, tổ chức hoạt động
  điều dưỡng, nhiệm vụ các chức danh và chăm sóc người bệnh theo quy
  trình điều dưỡng đúng quy định; kiểm chứng lại văn bản còn hiệu lực và
  nguyên văn điều khoản tại thời điểm ký và triển khai, không áp dụng văn
  bản đã bị thay thế như còn hiệu lực.
- **Hành nghề và phạm vi chăm sóc:** Luật Khám bệnh, chữa bệnh
  15/2023/QH15: điều dưỡng hành nghề đúng phạm vi hành nghề và giấy phép
  còn hiệu lực, cập nhật kiến thức y khoa liên tục theo Thông tư
  32/2023/TT-BYT; phân công kỹ thuật chăm sóc ngoài phạm vi hành nghề là
  rủi ro pháp lý và an toàn người bệnh.
- **Hồ sơ bệnh án và phiếu chăm sóc điện tử:** Thông tư 32/2023/TT-BYT về
  biểu mẫu hồ sơ bệnh án, Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện
  tử, Thông tư 33/2025/TT-BYT về thời hạn lưu trữ hồ sơ và Luật Giao dịch
  điện tử 20/2023/QH15: phiếu chăm sóc, kế hoạch chăm sóc, bàn giao ca
  đúng biểu mẫu, ký xác nhận, lưu trữ đúng hạn, sửa ghi chép giữ dấu vết
  bản gốc.
- **Kiểm soát nhiễm khuẩn trong chăm sóc:** Thông tư 16/2018/TT-BYT về
  kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh cùng văn bản
  sửa đổi, bổ sung còn hiệu lực: vệ sinh tay, phòng ngừa chuẩn, chăm sóc
  ống thông và vết thương đúng quy trình; ghi chép tuân thủ không thay
  thực hành thật tại giường.
- **Sự cố y khoa liên quan chăm sóc:** Thông tư 43/2018/TT-BYT hướng dẫn
  phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh: nhận
  diện, báo cáo, phân tích nguyên nhân và hành động khắc phục đối với té
  ngã, loét tỳ đè, sai người bệnh và sai sót bàn giao đúng quy định,
  không giấu sự cố để đẹp chỉ số.
- **Dinh dưỡng trong bệnh viện:** Thông tư 18/2020/TT-BYT quy định về hoạt
  động dinh dưỡng trong bệnh viện cùng văn bản sửa đổi, bổ sung còn hiệu
  lực: đánh giá tình trạng dinh dưỡng, chỉ định chế độ ăn, theo dõi khẩu
  phần và trách nhiệm phối hợp của điều dưỡng đúng quy định, kiểm chứng
  lại văn bản còn hiệu lực tại thời điểm triển khai.
- **Quản lý chất lượng chăm sóc:** Thông tư 19/2013/TT-BYT hướng dẫn quản
  lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh viện cùng văn bản
  sửa đổi, bổ sung còn hiệu lực: đo lường chỉ số chất lượng chăm sóc,
  kiểm tra nội bộ và cải tiến đúng quy định, chỉ số không rõ định nghĩa
  và mẫu số không dùng để tuyên bố chất lượng.
- **Bảo hiểm y tế và chi phí chăm sóc:** Luật Bảo hiểm y tế sửa đổi
  51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT cùng văn
  bản sửa đổi về định dạng XML: dịch vụ kỹ thuật chăm sóc ghi không đúng
  thực hiện thật, sai danh mục hoặc sai điều kiện thanh toán dẫn tới
  không thanh toán, xuất toán chi phí.
- **Dữ liệu cá nhân và an toàn thông tin:** Luật Bảo vệ dữ liệu cá nhân
  91/2025/QH15, Nghị định 356/2025/NĐ-CP, Luật An toàn thông tin mạng
  86/2015/QH13 và Luật An ninh mạng 24/2018/QH14: nhận định chăm sóc, dấu
  hiệu sinh tồn, kế hoạch chăm sóc là dữ liệu cá nhân nhạy cảm, phân
  quyền tối thiểu theo ca trực và khoa, gửi hướng dẫn chăm sóc đúng
  người, sao lưu và phục hồi diễn tập thật.
- **Đấu thầu và chào hàng:** Luật Đấu thầu 22/2023/QH15: không khai phiếu
  chăm sóc điện tử, phân công chăm sóc tự động, cảnh báo sớm dấu hiệu
  sinh tồn, bàn giao ca điện tử hay năng lực điều dưỡng chưa nghiệm thu
  như đã vận hành, không khai số pilot 99+1+0 thành năng lực điều dưỡng,
  không khai residual chưa đóng thành tính năng đã có, không khai quy chế
  điều dưỡng chưa đối chiếu thành năng lực đã chứng minh.

## 7. Mô hình kinh doanh gợi ý và điều kiện tiên quyết

Giai đoạn 21 không thêm nhóm tính năng mới ngoài P0, P1 và P2 đã định
nghĩa trong `docs/planning-kinh-doanh-dot3102.md` mục 4: gói thí điểm gồm
toàn bộ P0 (P0-1 đến P0-10), gói mở rộng gồm P1 sau khi giai đoạn 1 thoát
thật (P1-1 đến P1-8, trong đó P1-2 ứng dụng cho người bệnh, P1-5 báo cáo
quản trị và P1-8 thông báo thời gian thực phục vụ chăm sóc khép kín), gói
trưởng thành gồm P2 sau khi giai đoạn 2 thoát thật (P2-1 đến P2-5, trong
đó P2-2 cảnh báo hỗ trợ quyết định và P2-4 phân tích dữ liệu nâng cao
phục vụ theo dõi dấu hiệu sinh tồn và dự báo nhu cầu điều dưỡng). Không
dùng giai đoạn 21 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng
P0, không hứa ngày không còn té ngã, ngày không còn loét tỳ đè hay ngày
giảm thời gian nằm viện khi chưa có cơ sở vận hành thật nghiệm thu. Điều
kiện tiên quyết thương mại: bệnh viện cấp cơ cấu phòng điều dưỡng, định
mức phân công chăm sóc, biểu mẫu nhận định và thang điểm nguy cơ được phê
duyệt, quy chế thực hiện chăm sóc, an toàn chăm sóc, bàn giao ca, dinh
dưỡng, giáo dục sức khỏe, bộ chỉ số chất lượng chăm sóc, đầu mối phòng
điều dưỡng và quản lý chất lượng; nhà cung cấp chỉ bán phạm vi đã nghiệm
thu theo từng bước 21.1 đến 21.6, phần chưa nghiệm thu ghi rõ là kế hoạch.

## 8. Phê duyệt của senior và việc tiếp theo

Tôi, với vai trò senior rà soát kế hoạch, **tự phê duyệt** bản kế hoạch
giai đoạn 21 này làm cơ sở xếp ưu tiên kinh doanh tiếp theo cho cổng quản
trị bệnh viện:

- Phê duyệt đồng bộ dot-3267: số pilot vẫn là 99+1+0 với vòng 11 PASS*
  còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo thời
  gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3263 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp
  sáu chặng đồng thời NO-GO năm tuyên bố theo dot-3264, rà soát ZZFAKE
  dot-3251 chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 21 (21.1
  đến 21.6) cùng cổng vào và cổng ra ở mục 4 là lớp điều dưỡng và chăm
  sóc người bệnh khép kín bao quanh P0, P1, P2 so với mẫu VNPT HIS,
  Viettel HIS, FPT eHospital, Epic, Oracle Health và Bahmni, không phải
  cam kết ngày không còn té ngã, ngày không còn loét tỳ đè hay ngày vận
  hành thật và không mở khóa tuyên bố nào khi residual tương ứng chưa
  đóng.
- Việc tiếp theo thuộc parent: rà soát nhánh `dot-3267-business-planning`,
  quyết định hợp nhất tài liệu giai đoạn 21 và dòng chỉ mục đồng bộ trong
  `docs/planning-kinh-doanh-dot3102.md`; không chuyển sang cổng tiếp theo
  khi người dùng chưa đồng ý, không bật thêm dịch vụ ngoài phạm vi một
  cổng để làm đẹp bằng chứng.
