# Kế hoạch kinh doanh giai đoạn 23 — Sản khoa, sơ sinh và nhi khoa khép kín: quản lý thai kỳ, chuyển dạ và đỡ đẻ, chăm sóc sơ sinh, nhi khoa và tiêm chủng, an toàn mẹ và bé, đo lường chất lượng sản nhi (dot-3283)

> Tài liệu lập kế hoạch (planning) giai đoạn 23 cho cổng đầu tiên
> `web-base-hosp`, nối tiếp hai mươi hai giai đoạn trong
> `docs/planning-kinh-doanh-dot3102.md`,
> `docs/planning-kinh-doanh-phase19-dot3253.md`,
> `docs/planning-kinh-doanh-phase20-dot3260.md`,
> `docs/planning-kinh-doanh-phase21-dot3267.md` và
> `docs/planning-kinh-doanh-phase22-dot3274.md`. Đây là tài liệu kế
> hoạch, không phải cam kết bán hàng, không phải bằng chứng đã triển
> khai thêm tính năng sản khoa, sơ sinh hay nhi khoa nào, và không mở
> khóa tuyên bố nào khi tồn đọng (residual) tương ứng chưa đóng bằng
> bằng chứng trực tiếp.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-hosp` — cổng quản trị bệnh viện đầu tiên; không chuyển sang cổng khác khi người dùng chưa đồng ý |
| Nền mã nguồn | Nhánh chính `V2.2` tại `aede682b5` |
| Nhánh lập kế hoạch | `dot-3283-business-planning` |
| Đồng bộ dot-3283 | Nền `V2.2` tại `aede682b5`, nhánh `dot-3283-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3277 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3280 và rà soát ZZFAKE dot-3251 (bốn mươi bảy dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 23 sản khoa, sơ sinh và nhi khoa khép kín ở mục 4, gắn gói P0/P1/P2 với quản lý thai kỳ và sàng lọc trước sinh, chuyển dạ, đỡ đẻ và xử trí tai biến sản khoa, chăm sóc sơ sinh và sàng lọc sơ sinh, nhi khoa, tiêm chủng và theo dõi tăng trưởng, an toàn mẹ và bé, đo lường chất lượng sản nhi và cải tiến; chỉ tài liệu planning và khóa kiểm thử dot3283 (`tests/unit/dot3283-business-planning-phase23.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Ma trận rà soát | 461/461 mục; pilot trình diễn 99+1+0 = 100 |
| Ngày lập | 29/12/2026 |
| Tài liệu nền trong kho mã | `docs/planning-kinh-doanh-dot3102.md`, `docs/planning-kinh-doanh-phase19-dot3253.md`, `docs/planning-kinh-doanh-phase20-dot3260.md`, `docs/planning-kinh-doanh-phase21-dot3267.md`, `docs/planning-kinh-doanh-phase22-dot3274.md`, `docs/ux-redesign-senior-approve.md`, `docs/decisions-vn-group34.md`, `docs/pilot100-tracker.md`, `docs/pilot-residual-production-dot3277.md`, `docs/demo-gonogo-screenshots-dot3280.md`, `docs/zzfake-verify-readonly-dot3251.md` |
| Ngôn ngữ | Tiếng Việt có dấu đầy đủ |
| Giới hạn trung thực | Không bịa số liệu thị trường: tài liệu này không nêu thị phần, doanh thu, số bệnh viện khách hàng hay giá bán của bất kỳ hãng nào, vì không có nguồn kiểm chứng được trong kho mã. Mọi nhận định về hãng tương tự chỉ ở mức mẫu tính năng công khai đã ghi trong `docs/planning-kinh-doanh-dot3102.md` mục 2 và `docs/ux-redesign-senior-approve.md` mục 3, bổ sung kiểm tra nguồn công khai định tính ngày 29/12/2026 ở mục 2. Mọi căn cứ pháp lý nêu trong tài liệu này phải kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai, không suy diễn điều khoản chưa đối chiếu nguyên văn |

## 1. Quy trình sáu bước và phê duyệt của senior

Kế hoạch này tuân thủ quy trình bắt buộc cho mọi nhiệm vụ:

1. **Planning (lập kế hoạch):** đối chiếu hai mươi hai giai đoạn đã có
   để chọn chủ đề chưa trùng, nghiên cứu hệ thống tương tự ở mục 2,
   đồng bộ hiện trạng thật ở mục 3, rồi mới xếp ưu tiên ở mục 4. Chủ đề
   giai đoạn 23 là sản khoa, sơ sinh và nhi khoa khép kín, khác giai
   đoạn 9 ở chỗ giai đoạn 9 là sức khỏe dân số, sàng lọc và quản lý
   bệnh mạn tính ở cộng đồng, còn giai đoạn 23 quản trị trọn hành trình
   thai phụ, sản phụ, trẻ sơ sinh và trẻ em trong bệnh viện từ khám
   thai, chuyển dạ, đỡ đẻ, chăm sóc sơ sinh đến khám nhi, tiêm chủng và
   theo dõi tăng trưởng; khác giai đoạn 19 ở chỗ giai đoạn 19 truy vết
   mẫu và kết quả cận lâm sàng, còn giai đoạn 23 truy vết thai kỳ, cuộc
   đẻ, trẻ sơ sinh gắn đúng mẹ và lịch tiêm chủng của trẻ; khác giai
   đoạn 20 ở chỗ giai đoạn 20 truy vết thuốc toàn viện, còn giai đoạn
   23 truy vết thuốc dùng trong thai kỳ, trong chuyển dạ và liều thuốc
   nhi theo cân nặng; khác giai đoạn 21 ở chỗ giai đoạn 21 là chăm sóc
   điều dưỡng thường quy, còn giai đoạn 23 là chăm sóc chuyên khoa sản,
   sơ sinh, nhi với hai người bệnh gắn nhau là mẹ và bé; khác giai đoạn
   22 ở chỗ giai đoạn 22 là cấp cứu và hồi sức tích cực người bệnh nguy
   kịch nói chung, còn giai đoạn 23 đi sâu tai biến sản khoa, hồi sức
   sơ sinh và cấp cứu nhi theo đặc thù tuổi.
2. **Review (rà soát, senior tự phê duyệt):** senior rà soát tính không
   trùng chủ đề, tính trung thực của khoảng cách tính năng, tính đo
   được của tiêu chí ở mục 5 và rủi ro pháp lý ở mục 6, rồi tự phê
   duyệt ở mục 8.
3. **Development (phát triển):** vòng dot-3283 chỉ soạn tài liệu kế
   hoạch giai đoạn 23 này và khóa kiểm thử của nó; không sửa mã sản
   phẩm, không thêm nút giả, không hứa tính năng chưa có.
4. **Testing (kiểm thử):** kiểm thử đơn vị
   `tests/unit/dot3283-business-planning-phase23.test.ts` khóa riêng số
   pilot 99+1+0 đối chiếu sổ pilot, residual dot-3277, chốt GO có điều
   kiện và NO-GO năm tuyên bố dot-3280, rà soát ZZFAKE dot-3251, đủ sáu
   bước 23.1 đến 23.6 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và
   P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT
   eHospital, Epic, Oracle Health và Bahmni, tiêu chí đo được, rủi ro
   pháp lý Việt Nam, cổng vào/ra của từng bước giai đoạn 23, tiếng Việt
   có dấu và điều cấm bịa số liệu thị trường; không đăng nhập, không gửi
   dữ liệu ghi, không dựng bản mới.
5. **Review (rà soát lại):** đối chiếu lại từng khẳng định với tài liệu
   nền; khẳng định nào chưa có bằng chứng trực tiếp thì ghi rõ là kế
   hoạch hoặc tồn đọng, không ghi là đã đạt. Pilot trình diễn không thay
   kiểm thử chấp nhận của người dùng (UAT), nghiệm thu P1/P2 hay điều
   kiện thoát các giai đoạn trước; PASS* không nâng thành PASS sạch;
   degrade không thành dữ liệu thật; bịt dạng phá hoại hình thức ZZFAKE
   không thành lần dọn thật; hồ sơ quản lý thai kỳ ghi đủ không thành
   thai phụ đã được quản lý an toàn; biểu đồ chuyển dạ vẽ đẹp không
   thành cuộc đẻ an toàn; sổ tiêm chủng điện tử không thành trẻ đã được
   tiêm chủng đầy đủ.
6. **Publishing (phát hành):** chỉ ghi nhận (commit) trên nhánh riêng
   chờ parent rà soát và hợp nhất; không tự hợp nhất, không tự đẩy,
   không chuyển sang cổng tiếp theo khi người dùng chưa đồng ý.

## 2. Nghiên cứu hệ thống tương tự

Nguồn nghiên cứu là hồ sơ nghiên cứu sẵn có trong kho mã
(`docs/planning-kinh-doanh-dot3102.md` mục 2,
`docs/ux-redesign-senior-approve.md` mục 3) và kiến thức phổ quát về mẫu
tính năng đã công bố. Không sao chép giao diện hay tài liệu có bản quyền
của hãng nào; chỉ rút ra mẫu tính năng sản khoa, sơ sinh và nhi khoa mà
bệnh viện Việt Nam thường yêu cầu khi mua hệ thống. Đồng bộ dot-3283
kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho sản
khoa, sơ sinh và nhi khoa giai đoạn 23: VNPT HIS công bố quản lý tổng
thể tiếp nhận, khám bệnh, điều trị nội trú, cận lâm sàng, dược vật tư,
thanh toán viện phí và báo cáo thống kê trên các tuyến, trong đó khám
thai, đỡ đẻ và khám nhi nằm trong cùng hồ sơ người bệnh; Viettel HIS
công bố quản lý khoa, phòng, dược, vật tư, tài chính, bảo hiểm y tế và
báo cáo tổng hợp cho nhiều quy mô bệnh viện, trong đó khoa sản, khoa sơ
sinh và khoa nhi là đơn vị tổ chức được quản trị như mọi khoa lâm sàng;
FPT eHospital công bố lấy người bệnh làm trung tâm với hàng đợi thông
minh, bệnh án điện tử, chữ ký số, hỗ trợ quyết định lâm sàng và ứng
dụng cho nhân viên y tế tại giường, trong đó lịch khám thai, lịch tiêm
chủng và theo dõi chuyển dạ cần nhắc việc theo mốc thời gian chứ không
theo trí nhớ; Epic công bố phân hệ sản khoa trên hồ sơ hợp nhất với
biểu đồ chuyển dạ, theo dõi tim thai và hồ sơ trẻ sơ sinh gắn với hồ sơ
mẹ, kèm danh sách công việc theo vai trò và cảnh báo có màu kèm chữ;
Oracle Health công bố quản trị sản khoa và nhi khoa hợp nhất dòng thời
gian thai kỳ, cuộc đẻ, phiếu theo dõi sơ sinh, lịch tiêm chủng và biểu
đồ tăng trưởng thành một hồ sơ duy nhất, cùng theo dõi khoa và báo cáo
công suất phòng sinh, giường sơ sinh; Bahmni và OpenMRS công bố màn
hình chia đôi, tìm kiếm toàn cục và thành phần dùng chung thống nhất
cho ghi chép tại giường không mất ngữ cảnh. Bài học cho giai đoạn 23 là
không bán một biểu đồ chuyển dạ đẹp đứng một mình, mà bán năng lực sản
khoa, sơ sinh và nhi khoa khép kín từ quản lý thai kỳ có phân loại nguy
cơ, chuyển dạ và đỡ đẻ có biểu đồ chuyển dạ truy vết được, chăm sóc và
sàng lọc sơ sinh gắn đúng mẹ, nhi khoa và tiêm chủng theo lịch, an toàn
mẹ và bé từ nhận dạng đến nuôi con bằng sữa mẹ, đến đo lường chất
lượng sản nhi dựa trên hồ sơ thật đã nghiệm thu; vẫn không sao chép
giao diện hay tài liệu của hãng nào và không nêu thị phần, giá hay số
khách hàng của hãng nào.

| Hệ thống | Mẫu tính năng sản khoa, sơ sinh, nhi khoa rút ra (định tính) | Bài học cho giai đoạn 23 |
| --- | --- | --- |
| VNPT HIS | Quản lý tổng thể tiếp nhận đến xuất viện, bệnh án điện tử, chữ ký số, báo cáo thống kê | Hồ sơ thai kỳ, biểu đồ chuyển dạ, hồ sơ sơ sinh và sổ tiêm chủng phải khép kín vào hồ sơ bệnh án điện tử và báo cáo theo từng mô hình cơ sở, không ghi sổ khám thai giấy rồi nhập lại |
| Viettel HIS | Quản lý khoa, phòng, dược, vật tư, tài chính, bảo hiểm y tế và báo cáo tổng hợp | Khoa sản, phòng sinh, khoa sơ sinh, khoa nhi, giường và ca trực đỡ đẻ phải khớp cơ cấu tổ chức, nhân viên và chi phí dịch vụ sản nhi, không quản trị trên bảng giấy tách rời hệ thống |
| FPT eHospital | Người bệnh làm trung tâm, hàng đợi thông minh, hỗ trợ quyết định lâm sàng, ứng dụng tại giường | Lịch khám thai, mốc sàng lọc trước sinh, lịch tiêm chủng và nhiệm vụ theo dõi chuyển dạ là hàng đợi theo mốc thời gian và nguy cơ, hỗ trợ quyết định chỉ nhắc phác đồ bệnh viện đã phê duyệt, không tự quyết định thay bác sĩ sản khoa hay nhi khoa |
| Epic | Sản khoa trên hồ sơ hợp nhất, biểu đồ chuyển dạ, hồ sơ sơ sinh gắn hồ sơ mẹ, danh sách công việc cá nhân, cảnh báo có màu kèm chữ | Thai phụ nguy cơ cao, sản phụ đang chuyển dạ, trẻ sơ sinh cần sàng lọc và trẻ đến hạn tiêm là danh sách công việc theo vai trò có cảnh báo kèm chữ, không chỉ đổi màu trên bảng theo dõi |
| Oracle Health | Dòng thời gian hợp nhất thai kỳ, cuộc đẻ, theo dõi sơ sinh, tiêm chủng và tăng trưởng; theo dõi khoa và báo cáo công suất | Khám thai, xét nghiệm sàng lọc, diễn biến chuyển dạ, tình trạng sơ sinh và lịch tiêm chủng xem trên một dòng thời gian duy nhất, cấu hình biểu mẫu khám thai, biểu đồ chuyển dạ và ngưỡng cảnh báo theo cơ sở có giao diện quản trị |
| Bahmni và OpenMRS | Màn hình chia đôi, tìm kiếm toàn cục, thành phần dùng chung thống nhất, in một lần bấm | Xem kết quả siêu âm, sàng lọc trước sinh cạnh màn hình ghi chép chuyển dạ, in giấy chứng sinh, phiếu tiêm chủng một lần bấm từ đúng ngữ cảnh mẹ và bé |

## 3. Đồng bộ hiện trạng thật và giới hạn tuyên bố

**Đồng bộ pilot cho giai đoạn 23:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual
`docs/pilot-residual-production-dot3277.md`, chốt
`docs/demo-gonogo-screenshots-dot3280.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3251.md`. Residual dot-3277 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản
hợp nhất tới nền `aede682b5` đóng thêm residual; kết luận hiện hành vẫn
là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3280, đồng
thời NO-GO năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn
màn phụ thuộc dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu
thật, hứa thông báo đẩy thời gian thực đã chứng minh trực tiếp, và tuyên
bố bản của cơ sở `cedfe23c8` đã được kiểm tra trực tiếp trọn vòng hay bộ
ảnh final27 là ảnh của chính cơ sở `cedfe23c8`. Số pilot 99+1+0 là bằng
chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 23,
không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn
2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn
5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10,
giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15,
giai đoạn 16, giai đoạn 17, giai đoạn 18, giai đoạn 19, giai đoạn 20,
giai đoạn 21 hay giai đoạn 22, không chứng minh dữ liệu nội trú thật khi
dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, không chứng
minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và
không chứng minh hồ sơ quản lý thai kỳ, biểu đồ chuyển dạ, hồ sơ sơ
sinh gắn mẹ, sổ tiêm chủng điện tử hay đo lường chất lượng sản nhi đã
vận hành. Bốn residual dot-3277 phải nói thẳng trong mọi hồ sơ sản
khoa, sơ sinh và nhi khoa giai đoạn 23: vòng 11 còn PASS* vì thiếu định
nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát,
thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác
thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh
viện thật. Rà soát ZZFAKE dot-3251 đã bịt bốn mươi bảy dạng phá hoại hình
thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng,
điều kiện giả mạo và nội dung `RS2_SQL` còn ngoài mô hình hình thức,
chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ
sở dữ liệu vận hành. Chưa đóng residual nào bằng bằng chứng trực tiếp
thì không mở khóa tuyên bố tương ứng trong hồ sơ quản lý thai kỳ và
sàng lọc trước sinh, hồ sơ chuyển dạ, đỡ đẻ và xử trí tai biến sản
khoa, hồ sơ chăm sóc sơ sinh và sàng lọc sơ sinh, hồ sơ nhi khoa, tiêm
chủng và theo dõi tăng trưởng, hồ sơ an toàn mẹ và bé hay hồ sơ đo
lường chất lượng sản nhi ở bất kỳ bước giai đoạn 23 nào, dù pilot trình
diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

Liên hệ tính năng `web-base-hosp` hiện có: cổng quản trị hiện quản trị tổ
chức, khoa/phòng, nhân viên, vai trò/quyền, menu, danh mục dùng chung và
thông báo, là nền để tổ chức khoa sản, phòng sinh, khoa sơ sinh, khoa
nhi đúng khoa, đúng người, đúng vai trò và đúng phạm vi hành nghề; cổng
quản trị chưa phải phân hệ sản khoa, sơ sinh hay nhi khoa lâm sàng, chưa
có hồ sơ quản lý thai kỳ, biểu đồ chuyển dạ hay hồ sơ tiêm chủng trẻ em
đã nghiệm thu, và đường nội trú còn degrade khi dịch vụ thanh toán tắt,
nên giai đoạn 23 là kế hoạch mở rộng trên nền quản trị đó, không phải mô
tả tính năng đã có.

## 4. Giai đoạn 23 — Sản khoa, sơ sinh và nhi khoa khép kín

Giai đoạn 23 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn
23 là lớp nghiệp vụ sản khoa, sơ sinh và nhi khoa bao quanh toàn bộ hành
trình đã dựng ở các giai đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ
quản trị, điều hành được, chứng minh được chất lượng, bền vững tài
chính, đáng tin về công nghệ, được quản trị có kiểm soát, phát triển có
quy hoạch, truy vết được cận lâm sàng, an toàn sử dụng thuốc, chăm sóc
điều dưỡng và cấp cứu hồi sức mà còn giúp bác sĩ sản khoa, nữ hộ sinh,
bác sĩ sơ sinh, bác sĩ nhi và ban giám đốc chứng minh được mọi thai phụ,
sản phụ và trẻ em đều truy vết tới đúng tuổi thai, đúng mức nguy cơ,
đúng diễn biến chuyển dạ, đúng trẻ sơ sinh gắn đúng mẹ, đúng lịch tiêm
chủng và đúng kết cục: quản lý thai kỳ và sàng lọc trước sinh, chuyển
dạ, đỡ đẻ và xử trí tai biến sản khoa, chăm sóc sơ sinh và sàng lọc sơ
sinh, nhi khoa, tiêm chủng và theo dõi tăng trưởng, an toàn mẹ và bé,
đo lường chất lượng sản nhi và cải tiến. Giai đoạn 23 gắn với toàn bộ
P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5 theo định nghĩa gói ở
mục 7, không hứa ngày không còn tử vong mẹ, ngày không còn tử vong sơ
sinh, ngày đạt mức hài lòng nào hay ngày giảm tỷ lệ mổ lấy thai nào khi
chưa có cơ sở vận hành thật nghiệm thu, không dùng giai đoạn 23 để hứa
kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0, và không phải cam
kết ngày tháng.

**Cổng vào giai đoạn 23 (điều kiện bắt đầu, thiếu một mục là chưa mở sản
khoa, sơ sinh và nhi khoa khép kín):** giai đoạn 1 đã thoát thật tại cơ
sở thí điểm, phạm vi giấy phép hoạt động khám bệnh, chữa bệnh của cơ sở
gồm đúng chuyên khoa sản, sơ sinh, nhi dự kiến bán, phác đồ sản khoa,
sơ sinh, nhi khoa và lịch tiêm chủng được hội đồng chuyên môn bệnh viện
phê duyệt, cơ cấu khoa sản, phòng sinh, khoa sơ sinh, khoa nhi khớp dữ
liệu tổ chức thật, đầu mối khoa sản, khoa sơ sinh, khoa nhi và quản lý
chất lượng được bệnh viện cử bằng văn bản, dữ liệu thai phụ, sản phụ,
trẻ sơ sinh và trẻ em dự kiến dùng đã dọn số dòng ZZFAKE bằng 0, và
residual liên quan tới tuyên bố dự kiến mở đã đóng bằng bằng chứng trực
tiếp.

| Bước | Gắn gói P0/P1/P2 và mẫu hệ thống tương tự | Tiêu chí đo được của bước | Rủi ro pháp lý Việt Nam của bước | Đầu vào bệnh viện và điều kiện dừng tuyên bố |
| --- | --- | --- | --- | --- |
| 23.1 Quản lý thai kỳ, khám thai và sàng lọc trước sinh | P0-2 nhập dữ liệu ban đầu tổ chức, khoa/phòng, nhân viên và P0-8 phân quyền, nhật ký làm lõi tổ chức khoa sản đúng khoa, đúng người, đúng vai trò trên nền quản trị hiện có của `web-base-hosp`, P0-3 danh mục chuẩn có hiệu lực theo thời gian cho lịch khám thai và mốc sàng lọc, P1-5 báo cáo quản trị cho thai phụ nguy cơ cao sau khi giai đoạn 2 thoát thật; mẫu VNPT HIS quản lý tổng thể tiếp nhận đến xuất viện, FPT eHospital hàng đợi thông minh cho lịch khám thai, Oracle Health dòng thời gian hợp nhất thai kỳ, Epic danh sách công việc theo vai trò cho thai phụ nguy cơ cao | Mỗi thai phụ có tuổi thai, ngày dự sinh, tiền sử sản khoa, mức nguy cơ và kế hoạch khám thai, sàng lọc trước sinh truy vết được tới người khám và thời điểm khám thật, thai phụ nguy cơ cao chưa có kế hoạch xử trí vẫn ghi chưa có kế hoạch chứ không ghi đã quản lý an toàn; kết quả sàng lọc trước sinh bất thường ghi tư vấn, quyết định của thai phụ và hướng xử trí chứ không ghi bình thường; thai phụ bỏ hẹn khám thai ghi nhắc hẹn và kết quả liên hệ chứ không ghi đã khám; số dòng ZZFAKE trong dữ liệu quản lý thai kỳ bằng 0 | Quyết định 4620/QĐ-BYT ban hành Hướng dẫn quốc gia về các dịch vụ chăm sóc sức khỏe sinh sản cùng văn bản sửa đổi, bổ sung còn hiệu lực: khám thai, sàng lọc trước sinh và quản lý thai kỳ nguy cơ cao đúng hướng dẫn quốc gia, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai, không áp dụng văn bản đã bị thay thế như còn hiệu lực; Luật Khám bệnh, chữa bệnh 15/2023/QH15: người hành nghề đúng phạm vi hành nghề và giấy phép còn hiệu lực, dịch vụ phá thai, hỗ trợ sinh sản chỉ thực hiện khi cơ sở đủ điều kiện và được cấp phép đúng phạm vi, không khai dịch vụ ngoài giấy phép thành tính năng đã có | Bệnh viện cấp phác đồ khám thai, lịch sàng lọc trước sinh, tiêu chí phân loại thai kỳ nguy cơ cao, quy trình tư vấn kết quả sàng lọc và đầu mối khoa sản; dừng tuyên bố quản lý thai kỳ qua hệ thống khi thai phụ nguy cơ cao không có kế hoạch xử trí vẫn ghi đã quản lý an toàn, kết quả sàng lọc bất thường không tư vấn vẫn ghi bình thường, tuổi thai ghi sai làm lệch mốc sàng lọc vẫn ghi đạt, hoặc dữ liệu thai kỳ còn dòng ZZFAKE |
| 23.2 Chuyển dạ, đỡ đẻ, mổ lấy thai và xử trí tai biến sản khoa | P0-5 chữ ký số cho y lệnh trong chuyển dạ, biên bản hội chẩn sản khoa và giấy cam kết mổ lấy thai, P0-8 nhật ký cho từng mốc diễn biến chuyển dạ, P1-8 thông báo thời gian thực cho gọi hỗ trợ tai biến sản khoa chỉ bán khi đã chứng minh trực tiếp; mẫu Epic biểu đồ chuyển dạ và theo dõi tim thai trên hồ sơ hợp nhất, Oracle Health dòng thời gian hợp nhất cuộc đẻ, Bahmni và OpenMRS màn hình chia đôi xem kết quả cận lâm sàng cạnh ghi chép chuyển dạ, VNPT HIS bệnh án điện tử cho hồ sơ cuộc đẻ | Mỗi sản phụ chuyển dạ có biểu đồ chuyển dạ ghi độ mở cổ tử cung, cơn co, tim thai, tình trạng ối và dấu hiệu sinh tồn theo tần suất bệnh viện phê duyệt truy vết được tới người ghi và thời điểm ghi thật, diễn biến bất thường có xử trí và báo bác sĩ ghi nhật ký chứ không ghi bình thường; mổ lấy thai ghi chỉ định, người quyết định, thời điểm quyết định và thời điểm lấy thai chứ không ghi chỉ định chung chung; tai biến sản khoa như băng huyết sau sinh, tiền sản giật nặng, sản giật ghi thời điểm phát hiện, xử trí, thuốc và máu đã dùng, kết quả chứ không giấu để đẹp chỉ số; số dòng ZZFAKE trong dữ liệu chuyển dạ và đỡ đẻ bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Thông tư 32/2023/TT-BYT về biểu mẫu hồ sơ bệnh án: hồ sơ cuộc đẻ, biểu đồ chuyển dạ, biên bản mổ lấy thai và hồ sơ tai biến sản khoa đúng biểu mẫu, người thực hiện đúng phạm vi hành nghề; Quyết định 4620/QĐ-BYT cùng văn bản sửa đổi, bổ sung còn hiệu lực: đỡ đẻ, xử trí tai biến sản khoa và chăm sóc thiết yếu bà mẹ, trẻ sơ sinh trong và ngay sau đẻ đúng hướng dẫn quốc gia, kiểm chứng lại nguyên văn tại thời điểm triển khai; Thông tư 51/2017/TT-BYT hướng dẫn phòng, chẩn đoán và xử trí phản vệ: thuốc dùng trong chuyển dạ có hộp thuốc cấp cứu phản vệ sẵn có tại phòng sinh | Bệnh viện cấp phác đồ theo dõi chuyển dạ, chỉ định mổ lấy thai, quy trình xử trí băng huyết sau sinh và tiền sản giật, danh mục thuốc và máu dự phòng tại phòng sinh, đầu mối khoa sản và khoa gây mê hồi sức; dừng tuyên bố biểu đồ chuyển dạ qua hệ thống khi diễn biến bất thường không xử trí vẫn ghi bình thường, mổ lấy thai không ghi chỉ định và người quyết định vẫn ghi đạt, tai biến sản khoa không ghi thời điểm phát hiện và xử trí vẫn tuyên bố an toàn, hoặc dữ liệu chuyển dạ còn dòng ZZFAKE |
| 23.3 Chăm sóc sơ sinh, hồi sức sơ sinh và sàng lọc sơ sinh | P0-3 danh mục chuẩn cho biểu mẫu hồ sơ sơ sinh và lịch sàng lọc sơ sinh, P0-5 chữ ký số cho giấy chứng sinh và phiếu sàng lọc, P2-2 cảnh báo hỗ trợ quyết định cho trẻ sơ sinh nguy cơ cao sau khi giai đoạn 3 thoát thật; mẫu Epic hồ sơ trẻ sơ sinh gắn với hồ sơ mẹ, Oracle Health phiếu theo dõi sơ sinh hợp nhất dòng thời gian, Viettel HIS báo cáo tổng hợp cho hoạt động sơ sinh, Bahmni và OpenMRS thành phần dùng chung thống nhất cho phiếu theo dõi sơ sinh | Mỗi trẻ sơ sinh gắn đúng một hồ sơ mẹ, ghi cân nặng, tuổi thai khi sinh, chỉ số Apgar, tình trạng hô hấp và kế hoạch chăm sóc truy vết được, trẻ chưa sàng lọc sơ sinh vẫn ghi chưa sàng lọc chứ không ghi đã sàng lọc; hồi sức sơ sinh ghi thời điểm phát hiện, biện pháp hồi sức, người thực hiện và đáp ứng chứ không ghi đã hồi phục khi chưa có hô hấp tự nhiên; kết quả sàng lọc sơ sinh bất thường ghi thông báo gia đình, hẹn tái khám và hướng xử trí chứ không ghi bình thường; nhận dạng mẹ và bé đối chiếu vòng tay ghi kết quả đối chiếu chứ không mặc định đúng; số dòng ZZFAKE trong dữ liệu sơ sinh bằng 0 | Quy định cấp giấy chứng sinh và giấy báo tử còn hiệu lực: giấy chứng sinh cấp đúng trẻ, đúng mẹ, đúng thời điểm sinh, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai, không suy diễn điều khoản chưa đối chiếu; hướng dẫn sàng lọc, chẩn đoán, điều trị trước sinh và sơ sinh của Bộ Y tế còn hiệu lực: sàng lọc sơ sinh, thông báo kết quả và chuyển gửi trẻ bất thường đúng hướng dẫn; Luật Trẻ em 102/2016/QH13: quyền được chăm sóc sức khỏe của trẻ em được bảo đảm, thông tin trẻ sơ sinh chỉ hiện cho vai trò điều trị và người đại diện hợp pháp | Bệnh viện cấp quy trình chăm sóc và hồi sức sơ sinh, lịch sàng lọc sơ sinh, quy trình nhận dạng mẹ và bé, quy trình cấp giấy chứng sinh và đầu mối khoa sơ sinh, khoa sản; dừng tuyên bố hồ sơ sơ sinh qua hệ thống khi trẻ gắn sai hồ sơ mẹ vẫn ghi đúng, trẻ chưa sàng lọc vẫn ghi đã sàng lọc, kết quả sàng lọc bất thường không thông báo gia đình vẫn ghi bình thường, hoặc dữ liệu sơ sinh còn dòng ZZFAKE |
| 23.4 Nhi khoa: khám, điều trị, tiêm chủng và theo dõi tăng trưởng phát triển | P0-3 danh mục chuẩn cho lịch tiêm chủng và biểu đồ tăng trưởng, P1-2 ứng dụng cho cha mẹ nhận lịch tiêm chủng và hướng dẫn chăm sóc trẻ sau khi giai đoạn 2 thoát thật, P1-5 báo cáo quản trị cho trẻ bỏ tiêm, trẻ suy dinh dưỡng sau khi giai đoạn 2 thoát thật; mẫu Oracle Health lịch tiêm chủng và biểu đồ tăng trưởng hợp nhất hồ sơ trẻ, FPT eHospital hàng đợi thông minh cho lịch tiêm chủng, VNPT HIS báo cáo thống kê theo mô hình cơ sở, Epic danh sách công việc cá nhân cho trẻ đến hạn tiêm | Mỗi trẻ có cân nặng, chiều cao, biểu đồ tăng trưởng, tiền sử tiêm chủng và lịch tiêm tiếp theo truy vết được tới người khám và thời điểm khám thật, trẻ chưa tiêm mũi đến hạn vẫn ghi chưa tiêm chứ không ghi đã tiêm đủ; liều thuốc nhi ghi cân nặng làm căn cứ tính liều và người kê chứ không ghi liều người lớn thu nhỏ; phản ứng sau tiêm chủng ghi mức độ, xử trí và báo cáo chứ không giấu; trẻ suy dinh dưỡng, chậm tăng trưởng ghi kế hoạch can thiệp và hẹn đánh giá lại chứ không ghi bình thường; số dòng ZZFAKE trong dữ liệu nhi khoa và tiêm chủng bằng 0 | Nghị định 104/2016/NĐ-CP quy định về hoạt động tiêm chủng và Thông tư 34/2018/TT-BYT quy định chi tiết một số điều của nghị định này cùng văn bản sửa đổi, bổ sung còn hiệu lực: khám sàng lọc trước tiêm, theo dõi sau tiêm, ghi chép và báo cáo phản ứng sau tiêm chủng đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai; Luật Trẻ em 102/2016/QH13: trẻ em được ưu tiên khám bệnh, chữa bệnh và tiêm chủng theo quy định; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: dữ liệu sức khỏe trẻ em là dữ liệu nhạy cảm, chỉ hiện cho vai trò điều trị và người đại diện hợp pháp | Bệnh viện cấp lịch tiêm chủng áp dụng tại cơ sở, quy trình khám sàng lọc trước tiêm và xử trí phản ứng sau tiêm, biểu đồ tăng trưởng, phác đồ nhi khoa thường gặp và đầu mối khoa nhi; dừng tuyên bố sổ tiêm chủng điện tử qua hệ thống khi trẻ chưa tiêm vẫn ghi đã tiêm đủ, phản ứng sau tiêm không ghi và không báo cáo vẫn tuyên bố an toàn tiêm chủng, liều thuốc nhi không ghi căn cứ cân nặng vẫn ghi đạt, hoặc dữ liệu tiêm chủng còn dòng ZZFAKE |
| 23.5 An toàn mẹ và bé: nhận dạng, phòng ngừa nhiễm khuẩn, dinh dưỡng và nuôi con bằng sữa mẹ | P1-5 báo cáo quản trị cho nhiễm khuẩn sau sinh, nhiễm khuẩn sơ sinh và sự cố mẹ bé sau khi giai đoạn 2 thoát thật, P0-8 nhật ký cho từng lần đối chiếu nhận dạng mẹ bé và đánh giá nuôi con bằng sữa mẹ, P0-9 tài liệu và đào tạo cho giáo dục sức khỏe thai phụ, sản phụ; mẫu Epic cảnh báo có màu kèm chữ cho nguy cơ mẹ và bé, Oracle Health dữ liệu hợp nhất cho an toàn sản nhi, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital hỗ trợ quyết định lâm sàng cho nhắc gói chăm sóc thiết yếu | Mỗi cặp mẹ và bé đối chiếu nhận dạng khi sinh, khi chuyển khoa, khi xuất viện ghi kết quả đối chiếu hai người chứ không mặc định đúng, đối chiếu không khớp ghi cảnh báo và xử trí chứ không ghi đã bàn giao; biện pháp phòng ngừa nhiễm khuẩn sau sinh, nhiễm khuẩn sơ sinh chưa thực hiện vẫn ghi chưa thực hiện chứ không ghi đã phòng ngừa; nuôi con bằng sữa mẹ ghi đánh giá, tư vấn và khó khăn của sản phụ chứ không ghi mặc định bú mẹ hoàn toàn; sự cố trao nhầm trẻ, trẻ ngã, sản phụ ngã ghi mức độ hại và xử trí chứ không giấu để đẹp chỉ số; số dòng ZZFAKE trong dữ liệu an toàn mẹ và bé bằng 0 | Thông tư 16/2018/TT-BYT về kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh cùng văn bản sửa đổi, bổ sung còn hiệu lực: vệ sinh tay, phòng ngừa chuẩn và chăm sóc rốn, vết mổ đúng quy trình kiểm soát nhiễm khuẩn; Nghị định 100/2014/NĐ-CP về kinh doanh, sử dụng các sản phẩm dinh dưỡng dùng cho trẻ nhỏ, bình bú và vú giả cùng văn bản sửa đổi, bổ sung còn hiệu lực: không quảng cáo, tiếp thị sữa thay thế sữa mẹ trái quy định tại cơ sở, bảo vệ nuôi con bằng sữa mẹ đúng quy định; Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa: nhận diện, báo cáo và phân tích sự cố mẹ và bé đúng quy định, không giấu sự cố | Bệnh viện cấp quy trình nhận dạng mẹ và bé, quy trình kiểm soát nhiễm khuẩn sản nhi, quy trình tư vấn nuôi con bằng sữa mẹ, quy chế báo cáo sự cố mẹ bé và đầu mối quản lý chất lượng, khoa sản, khoa sơ sinh; dừng tuyên bố an toàn mẹ và bé qua hệ thống khi đối chiếu nhận dạng không khớp vẫn ghi đã bàn giao, biện pháp phòng ngừa nhiễm khuẩn chưa làm vẫn ghi đã phòng ngừa, tiếp thị sữa thay thế sữa mẹ trái quy định vẫn tuyên bố bảo vệ nuôi con bằng sữa mẹ, hoặc dữ liệu an toàn mẹ bé còn dòng ZZFAKE |
| 23.6 Đo lường chất lượng sản nhi, tử vong mẹ và trẻ, báo cáo và cải tiến | P1-5 báo cáo quản trị cho chất lượng sản nhi và kết cục mẹ bé sau khi giai đoạn 2 thoát thật, P2-4 phân tích dữ liệu nâng cao cho dự báo nhu cầu giường sản, giường sơ sinh sau khi giai đoạn 3 thoát thật, P0-7 sao lưu, phục hồi và giám sát vận hành cho hồ sơ chất lượng sản nhi; mẫu Oracle Health dữ liệu hợp nhất cho phân tích quản trị và báo cáo công suất phòng sinh, Epic cảnh báo có màu kèm chữ và danh sách công việc cá nhân, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi chỉ số chất lượng sản nhi công bố kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải về tỷ lệ mổ lấy thai, băng huyết sau sinh, nhiễm khuẩn sau sinh, tử vong mẹ, tử vong sơ sinh, trẻ nhẹ cân, tỷ lệ tiêm chủng đầy đủ và trẻ bỏ tiêm, chưa đo được mức cải thiện kết cục nhờ hệ thống thì ghi chưa đo; mỗi trường hợp tử vong mẹ, tử vong sơ sinh ghi thẩm định, nguyên nhân và hành động khắc phục chứ không giấu; mỗi sự cố sản nhi ghi khâu xảy ra, mức độ hại, nguyên nhân và hành động khắc phục, sự cố suýt xảy ra được ghi nhận chứ không giấu; kiểm tra chất lượng sản nhi theo mẫu hồ sơ có biên bản và phản hồi tới khoa, không ghi đạt khi chưa kiểm tra; số dòng ZZFAKE trong dữ liệu chất lượng sản nhi bằng 0 | Thông tư 19/2013/TT-BYT hướng dẫn quản lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh viện cùng văn bản sửa đổi, bổ sung còn hiệu lực: đo lường, đánh giá và cải tiến chất lượng sản nhi đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký; quy định thẩm định tử vong mẹ, tử vong trẻ em còn hiệu lực: thẩm định, báo cáo tử vong mẹ và tử vong trẻ đúng quy định, không giấu trường hợp tử vong; Luật Đấu thầu 22/2023/QH15: không khai tỷ lệ mổ lấy thai, tử vong mẹ, tử vong sơ sinh hay năng lực sản nhi chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp bộ chỉ số chất lượng sản nhi, quy chế thẩm định tử vong mẹ và trẻ, đầu mối báo cáo sự cố, kế hoạch đánh giá nội bộ và đầu mối quản lý chất lượng, khoa sản, khoa nhi; dừng mở rộng sản khoa, sơ sinh và nhi khoa khép kín khi tử vong mẹ chưa thẩm định vẫn tuyên bố an toàn sản khoa, chỉ số không rõ định nghĩa và mẫu số, sự cố lặp lại không hành động khắc phục, hoặc khiếu nại sản nhi chưa xử lý vẫn tuyên bố chất lượng sản nhi tốt |

- Điều kiện thoát giai đoạn: quản lý thai kỳ, khám thai và sàng lọc
  trước sinh, chuyển dạ, đỡ đẻ, mổ lấy thai và xử trí tai biến sản
  khoa, chăm sóc sơ sinh, hồi sức sơ sinh và sàng lọc sơ sinh, nhi
  khoa, tiêm chủng và theo dõi tăng trưởng phát triển, an toàn mẹ và bé
  từ nhận dạng, phòng ngừa nhiễm khuẩn đến dinh dưỡng và nuôi con bằng
  sữa mẹ, đo lường chất lượng sản nhi, tử vong mẹ và trẻ, báo cáo và cải
  tiến đều đã dùng thật tại ít nhất một cơ sở vận hành thật, có biên bản
  nghiệm thu từng bước 23.1 đến 23.6, số dòng ZZFAKE bằng 0 trên dữ liệu
  sản nhi vận hành, và không tuyên bố nào còn bị NO-GO theo residual
  tương ứng.

## 5. Tiêu chí hoàn thành đo được (DOD)

- **Cổng vào giai đoạn 23:** đủ 100% mục cổng vào có văn bản hoặc bằng
  chứng; thiếu một mục thì chưa mở sản khoa, sơ sinh và nhi khoa khép
  kín.
- **Bước 23.1:** thai phụ nguy cơ cao chưa có kế hoạch xử trí vẫn ghi
  chưa có kế hoạch chứ không ghi đã quản lý an toàn, kết quả sàng lọc
  trước sinh bất thường có tư vấn và quyết định của thai phụ ghi nhật
  ký chứ không ghi bình thường.
- **Bước 23.2:** diễn biến chuyển dạ bất thường có xử trí và báo bác sĩ
  ghi nhật ký chứ không ghi bình thường, mổ lấy thai ghi chỉ định và
  người quyết định chứ không ghi chỉ định chung chung.
- **Bước 23.3:** trẻ chưa sàng lọc sơ sinh vẫn ghi chưa sàng lọc chứ
  không ghi đã sàng lọc, trẻ sơ sinh gắn sai hồ sơ mẹ ghi cảnh báo chứ
  không ghi đúng.
- **Bước 23.4:** trẻ chưa tiêm mũi đến hạn vẫn ghi chưa tiêm chứ không
  ghi đã tiêm đủ, phản ứng sau tiêm chủng ghi mức độ và xử trí chứ
  không giấu.
- **Bước 23.5:** đối chiếu nhận dạng mẹ và bé không khớp ghi cảnh báo
  chứ không ghi đã bàn giao, biện pháp phòng ngừa nhiễm khuẩn chưa thực
  hiện vẫn ghi chưa thực hiện chứ không ghi đã phòng ngừa.
- **Bước 23.6:** chưa đo được mức cải thiện kết cục nhờ hệ thống thì
  ghi chưa đo, tử vong mẹ và tử vong sơ sinh có thẩm định và hành động
  khắc phục chứ không giấu.
- **Cổng ra giai đoạn 23:** điều kiện thoát ở mục 4 đạt bằng biên bản
  nghiệm thu từng bước tại cơ sở vận hành thật; pilot 99+1+0 và ma trận
  461/461 mục không thay được điều kiện nào.

## 6. Rủi ro pháp lý tại Việt Nam

Mọi căn cứ pháp lý nêu trong tài liệu này phải kiểm chứng lại văn bản còn
hiệu lực tại thời điểm ký và triển khai, không suy diễn điều khoản chưa
đối chiếu nguyên văn, không áp dụng văn bản đã bị thay thế như còn hiệu
lực, và không khai quy chế sản nhi chưa đối chiếu thành năng lực đã
chứng minh.

- **Chào hàng và đấu thầu:** Luật Đấu thầu 22/2023/QH15: không khai hồ sơ
  quản lý thai kỳ, biểu đồ chuyển dạ, hồ sơ sơ sinh gắn mẹ, sổ tiêm
  chủng điện tử hay đo lường chất lượng sản nhi chưa nghiệm thu như đã
  vận hành, không khai số pilot 99+1+0 thành năng lực sản nhi, không
  khai residual chưa đóng thành tính năng đã có.
- **Chăm sóc sức khỏe sinh sản:** Quyết định 4620/QĐ-BYT ban hành Hướng
  dẫn quốc gia về các dịch vụ chăm sóc sức khỏe sinh sản cùng văn bản
  sửa đổi, bổ sung còn hiệu lực: khám thai, đỡ đẻ, xử trí tai biến sản
  khoa và chăm sóc thiết yếu bà mẹ, trẻ sơ sinh đúng hướng dẫn quốc
  gia, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển
  khai.
- **Hành nghề và phạm vi sản nhi:** Luật Khám bệnh, chữa bệnh
  15/2023/QH15: bác sĩ sản khoa, nữ hộ sinh, bác sĩ sơ sinh và bác sĩ
  nhi hành nghề đúng phạm vi hành nghề và giấy phép còn hiệu lực, cơ sở
  chỉ bán và vận hành dịch vụ sản, sơ sinh, nhi trong phạm vi giấy phép
  hoạt động, dịch vụ phá thai và hỗ trợ sinh sản chỉ khi đủ điều kiện
  cấp phép riêng, kiểm chứng lại nguyên văn điều khoản tại thời điểm
  triển khai, không suy diễn điều khoản chưa đối chiếu.
- **Sàng lọc trước sinh và sơ sinh:** hướng dẫn sàng lọc, chẩn đoán,
  điều trị trước sinh và sơ sinh của Bộ Y tế còn hiệu lực: tư vấn trước
  và sau sàng lọc, thông báo kết quả bất thường và chuyển gửi đúng
  hướng dẫn, không dùng kết quả sàng lọc để quyết định thay thai phụ
  hay gia đình trẻ.
- **Giấy chứng sinh và hồ sơ mẹ bé:** quy định cấp giấy chứng sinh và
  giấy báo tử còn hiệu lực cùng Thông tư 32/2023/TT-BYT về biểu mẫu hồ
  sơ bệnh án, Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử và Thông
  tư 33/2025/TT-BYT về thời hạn lưu trữ hồ sơ: giấy chứng sinh cấp đúng
  trẻ, đúng mẹ, hồ sơ cuộc đẻ và hồ sơ trẻ ký xác nhận, lưu trữ đúng
  thời hạn theo loại hồ sơ, sửa ghi chép không xóa dấu vết bản gốc.
- **Tiêm chủng:** Nghị định 104/2016/NĐ-CP quy định về hoạt động tiêm
  chủng và Thông tư 34/2018/TT-BYT quy định chi tiết một số điều của
  nghị định này cùng văn bản sửa đổi, bổ sung còn hiệu lực: khám sàng
  lọc trước tiêm, theo dõi và xử trí phản ứng sau tiêm, ghi chép, báo
  cáo tiêm chủng đúng quy định, vắc xin bảo quản chuỗi lạnh truy vết
  được theo lô.
- **Quyền trẻ em và dữ liệu trẻ em:** Luật Trẻ em 102/2016/QH13 và Luật
  Bảo vệ dữ liệu cá nhân 91/2025/QH15: dữ liệu sức khỏe thai phụ, sản
  phụ và trẻ em là dữ liệu nhạy cảm, chỉ hiện cho vai trò điều trị và
  người đại diện hợp pháp, thông tin trẻ gửi cha mẹ đúng người, không
  gửi nhầm người chưa được ủy quyền.
- **Nuôi con bằng sữa mẹ:** Nghị định 100/2014/NĐ-CP về kinh doanh, sử
  dụng các sản phẩm dinh dưỡng dùng cho trẻ nhỏ, bình bú và vú giả cùng
  văn bản sửa đổi, bổ sung còn hiệu lực: không quảng cáo, tiếp thị, tài
  trợ sữa thay thế sữa mẹ trái quy định tại cơ sở khám bệnh, chữa
  bệnh, nhân viên y tế tư vấn nuôi con bằng sữa mẹ đúng quy định.
- **Kiểm soát nhiễm khuẩn sản nhi:** Thông tư 16/2018/TT-BYT về kiểm
  soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh cùng văn bản
  sửa đổi, bổ sung còn hiệu lực: vệ sinh tay, phòng ngừa chuẩn, chăm
  sóc rốn trẻ sơ sinh, vết mổ lấy thai và phòng ngừa nhiễm khuẩn sau
  sinh đúng quy trình kiểm soát nhiễm khuẩn.
- **Sự cố y khoa liên quan sản nhi:** Thông tư 43/2018/TT-BYT hướng dẫn
  phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh: nhận
  diện, báo cáo và phân tích sự cố sản khoa, sơ sinh, nhi khoa đúng quy
  định, không giấu sự cố trao nhầm trẻ hay tai biến sản khoa.
- **Chuyển tuyến và bảo hiểm y tế sản nhi:** Thông tư 14/2014/TT-BYT quy
  định việc chuyển tuyến giữa các cơ sở khám bệnh, chữa bệnh cùng văn
  bản sửa đổi, bổ sung còn hiệu lực và Thông tư 01/2025/TT-BYT về phiếu
  chuyển cơ sở khám bệnh, chữa bệnh bảo hiểm y tế: chuyển tuyến thai
  phụ nguy cơ cao, trẻ sơ sinh bệnh lý đúng điều kiện, thủ tục và biểu
  mẫu, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai.
- **Quản lý chất lượng sản nhi:** Thông tư 19/2013/TT-BYT hướng dẫn quản
  lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh viện cùng văn bản
  sửa đổi, bổ sung còn hiệu lực và quy định thẩm định tử vong mẹ, tử
  vong trẻ em còn hiệu lực: đo lường, thẩm định, báo cáo và cải tiến
  chất lượng sản nhi đúng quy định, không công bố chỉ số tử vong mẹ,
  tử vong sơ sinh khi chưa thẩm định.

## 7. Mô hình kinh doanh gợi ý và điều kiện tiên quyết

Mô hình gợi ý giữ nguyên định nghĩa gói trong
`docs/planning-kinh-doanh-dot3102.md` mục 4: gói thí điểm gồm toàn bộ P0
(P0-1 đến P0-10), gói mở rộng gồm P1 sau khi giai đoạn 1 thoát thật
(P1-1 đến P1-8, trong đó thông báo thời gian thực cho gọi hỗ trợ tai
biến sản khoa và nhắc lịch tiêm chủng chỉ bán khi đã chứng minh trực
tiếp), gói trưởng thành gồm P2 sau khi giai đoạn 2 thoát thật (P2-1 đến
P2-5). Giai đoạn 23 không tạo quyền tuyên bố mới, không hứa kèm tính
năng P1 hoặc P2 trong phạm vi hợp đồng P0, và một kỳ chỉ số chất lượng
sản nhi đẹp không thành cam kết mọi cuộc đẻ đều an toàn. Điều kiện tiên
quyết thương mại: cơ sở khách hàng có giấy phép hoạt động gồm chuyên
khoa sản, sơ sinh, nhi tương ứng, có khoa sản, phòng sinh, khoa sơ
sinh, khoa nhi và nhân lực hành nghề đúng phạm vi, dữ liệu tổ chức và
danh mục thật đã nhập và dọn ZZFAKE về 0, phác đồ sản nhi và lịch tiêm
chủng được hội đồng chuyên môn phê duyệt, và nghiệm thu từng bước 23.1
đến 23.6 bằng biên bản tại cơ sở vận hành thật trước khi mở rộng tuyên
bố. Nhà cung cấp chỉ bán phạm vi đã nghiệm thu theo từng bước, phần chưa
nghiệm thu ghi rõ là kế hoạch.

## 8. Phê duyệt của senior và việc tiếp theo

Tôi, với vai trò senior rà soát kế hoạch, **tự phê duyệt** bản kế hoạch
giai đoạn 23 này làm cơ sở xếp ưu tiên kinh doanh tiếp theo cho cổng quản
trị bệnh viện:

- Phê duyệt đồng bộ dot-3283: số pilot vẫn là 99+1+0 với vòng 11 PASS*
  còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo thời
  gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3277 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp
  sáu chặng đồng thời NO-GO năm tuyên bố theo dot-3280, rà soát ZZFAKE
  dot-3251 chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 23 (23.1
  đến 23.6) cùng cổng vào và cổng ra ở mục 4 là lớp sản khoa, sơ sinh
  và nhi khoa khép kín bao quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel
  HIS, FPT eHospital, Epic, Oracle Health và Bahmni, không phải cam kết
  ngày không còn tử vong mẹ, ngày không còn tử vong sơ sinh hay ngày vận
  hành thật và không mở khóa tuyên bố nào khi residual tương ứng chưa
  đóng.
- Việc tiếp theo thuộc parent: rà soát nhánh `dot-3283-business-planning`,
  quyết định hợp nhất tài liệu giai đoạn 23; không chuyển sang cổng tiếp
  theo khi người dùng chưa đồng ý, không bật thêm dịch vụ ngoài phạm vi
  một cổng để làm đẹp bằng chứng.
