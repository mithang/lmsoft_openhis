# Kế hoạch kinh doanh giai đoạn 20 — Dược khép kín và an toàn sử dụng thuốc: kê đơn điện tử, dược lâm sàng, cấp phát, thuốc kiểm soát đặc biệt và cảnh giác dược (dot-3260)

> Tài liệu lập kế hoạch (planning) giai đoạn 20 cho cổng đầu tiên
> `web-base-hosp`, nối tiếp mười chín giai đoạn trong
> `docs/planning-kinh-doanh-dot3102.md` và
> `docs/planning-kinh-doanh-phase19-dot3253.md`. Đây là tài liệu kế
> hoạch, không phải cam kết bán hàng, không phải bằng chứng đã triển
> khai thêm tính năng dược nào, và không mở khóa tuyên bố nào khi tồn
> đọng (residual) tương ứng chưa đóng bằng bằng chứng trực tiếp.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-hosp` — cổng quản trị bệnh viện đầu tiên; không chuyển sang cổng khác khi người dùng chưa đồng ý |
| Nền mã nguồn | Nhánh chính `V2.2` tại `ca78b5a3d` |
| Nhánh lập kế hoạch | `dot-3260-business-planning` |
| Đồng bộ dot-3260 | Nền `V2.2` tại `ca78b5a3d`, nhánh `dot-3260-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3256 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3257 và rà soát ZZFAKE dot-3251 (bốn mươi bảy dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 20 dược khép kín và an toàn sử dụng thuốc ở mục 4, gắn gói P0/P1/P2 với danh mục thuốc và kê đơn điện tử, dược lâm sàng và hội chẩn kháng sinh, cấp phát và dùng thuốc tại giường, thuốc kiểm soát đặc biệt và chuỗi lạnh, nhà thuốc bệnh viện và bảo hiểm y tế thuốc, cảnh giác dược và đo lường sử dụng thuốc hợp lý; chỉ tài liệu planning và khóa kiểm thử dot3260 (`tests/unit/dot3260-business-planning-phase20.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Ma trận rà soát | 461/461 mục; pilot trình diễn 99+1+0 = 100 |
| Ngày lập | 29/12/2026 |
| Tài liệu nền trong kho mã | `docs/planning-kinh-doanh-dot3102.md`, `docs/planning-kinh-doanh-phase19-dot3253.md`, `docs/ux-redesign-senior-approve.md`, `docs/decisions-vn-group34.md`, `docs/pilot100-tracker.md`, `docs/pilot-residual-production-dot3256.md`, `docs/demo-gonogo-screenshots-dot3257.md`, `docs/zzfake-verify-readonly-dot3251.md` |
| Ngôn ngữ | Tiếng Việt có dấu đầy đủ |
| Giới hạn trung thực | Không bịa số liệu thị trường: tài liệu này không nêu thị phần, doanh thu, số bệnh viện khách hàng hay giá bán của bất kỳ hãng nào, vì không có nguồn kiểm chứng được trong kho mã. Mọi nhận định về hãng tương tự chỉ ở mức mẫu tính năng công khai đã ghi trong `docs/planning-kinh-doanh-dot3102.md` mục 2 và `docs/ux-redesign-senior-approve.md` mục 3 |

## 1. Quy trình sáu bước và phê duyệt của senior

Kế hoạch này tuân thủ quy trình bắt buộc cho mọi nhiệm vụ:

1. **Planning (lập kế hoạch):** đối chiếu mười chín giai đoạn đã có để
   chọn chủ đề chưa trùng, nghiên cứu hệ thống tương tự ở mục 2, đồng
   bộ hiện trạng thật ở mục 3, rồi mới xếp ưu tiên ở mục 4. Chủ đề giai
   đoạn 20 là dược khép kín và an toàn sử dụng thuốc, khác bước 11.3 ở
   chỗ bước 11.3 quản trị chuỗi cung ứng dược như dòng vật tư, còn giai
   đoạn 20 quản trị trọn vòng đời một liều thuốc từ danh mục, kê đơn,
   rà soát dược lâm sàng, cấp phát, dùng tại giường đến cảnh giác dược;
   khác bước 12.3 ở chỗ bước 12.3 là an toàn thuốc trong quản trị chất
   lượng toàn viện, còn giai đoạn 20 đi sâu nghiệp vụ khoa dược, hội
   đồng thuốc và điều trị, nhà thuốc bệnh viện; khác giai đoạn 19 ở chỗ
   giai đoạn 19 truy vết mẫu và kết quả cận lâm sàng, còn giai đoạn 20
   truy vết thuốc, lô thuốc và người dùng thuốc.
2. **Review (rà soát, senior tự phê duyệt):** senior rà soát tính không
   trùng chủ đề, tính trung thực của khoảng cách tính năng, tính đo được
   của tiêu chí ở mục 5 và rủi ro pháp lý ở mục 6, rồi tự phê duyệt ở
   mục 8.
3. **Development (phát triển):** vòng dot-3260 chỉ soạn tài liệu kế hoạch
   giai đoạn 20 này, một dòng chỉ mục đồng bộ trong
   `docs/planning-kinh-doanh-dot3102.md` và khóa kiểm thử của nó; không
   sửa mã sản phẩm, không thêm nút giả, không hứa tính năng chưa có.
4. **Testing (kiểm thử):** kiểm thử đơn vị
   `tests/unit/dot3260-business-planning-phase20.test.ts` khóa riêng số
   pilot 99+1+0 đối chiếu sổ pilot, residual dot-3256, chốt GO có điều
   kiện và NO-GO năm tuyên bố dot-3257, rà soát ZZFAKE dot-3251, đủ sáu
   bước 20.1 đến 20.6 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và
   P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT
   eHospital, Epic, Oracle Health và Bahmni, tiêu chí đo được, rủi ro
   pháp lý Việt Nam, cổng vào/ra của từng bước giai đoạn 20, tiếng Việt
   có dấu và điều cấm bịa số liệu thị trường; không đăng nhập, không gửi
   dữ liệu ghi, không dựng bản mới.
5. **Review (rà soát lại):** đối chiếu lại từng khẳng định với tài liệu
   nền; khẳng định nào chưa có bằng chứng trực tiếp thì ghi rõ là kế
   hoạch hoặc tồn đọng, không ghi là đã đạt. Pilot trình diễn không thay
   kiểm thử chấp nhận của người dùng (UAT), nghiệm thu P1/P2 hay điều
   kiện thoát các giai đoạn trước; PASS* không nâng thành PASS sạch;
   degrade không thành dữ liệu thật; bịt dạng phá hoại hình thức ZZFAKE
   không thành lần dọn thật; danh mục thuốc không thành kê đơn đúng;
   cảnh báo tương tác hiện lên không thành đã ngăn được sai sót thuốc.
6. **Publishing (phát hành):** chỉ ghi nhận (commit) trên nhánh riêng chờ
   parent rà soát và hợp nhất; không tự hợp nhất, không tự đẩy, không
   chuyển sang cổng tiếp theo khi người dùng chưa đồng ý.

## 2. Nghiên cứu hệ thống tương tự

Nguồn nghiên cứu là hồ sơ nghiên cứu sẵn có trong kho mã
(`docs/planning-kinh-doanh-dot3102.md` mục 2,
`docs/ux-redesign-senior-approve.md` mục 3) và kiến thức phổ quát về mẫu
tính năng đã công bố. Không sao chép giao diện hay tài liệu có bản quyền
của hãng nào; chỉ rút ra mẫu tính năng dược mà bệnh viện Việt Nam thường
yêu cầu khi mua hệ thống. Đồng bộ dot-3260 kiểm tra lại nguồn công khai
ngày 29/12/2026 ở mức định tính cho dược giai đoạn 20: VNPT HIS công bố
quản lý dược, vật tư trong quy trình tiếp nhận đến xuất viện cùng bệnh án
điện tử và chữ ký số; Viettel HIS công bố quản lý khoa, phòng, dược, vật
tư, tài chính, bảo hiểm y tế và báo cáo tổng hợp cho nhiều quy mô bệnh
viện; FPT eHospital công bố lấy người bệnh làm trung tâm với đăng ký
khám, thanh toán trực tuyến, chữ ký số và bệnh án điện tử, trong đó đơn
thuốc và hướng dẫn dùng thuốc tới tay người bệnh qua kênh người bệnh;
Epic và Oracle Health công bố hồ sơ bệnh án điện tử hợp nhất với danh
sách công việc theo vai trò, cảnh báo có màu kèm chữ và dữ liệu hợp nhất
nhiều môi trường chăm sóc, trong đó kê đơn, rà soát của dược sĩ và dùng
thuốc tại giường nằm trên cùng hồ sơ người bệnh; Bahmni và OpenMRS công
bố màn hình chia đôi, tìm kiếm toàn cục và thành phần dùng chung thống
nhất cho kê đơn và xem tiền sử dùng thuốc không mất ngữ cảnh. Bài học
cho giai đoạn 20 là không bán một màn hình kê đơn đẹp đứng một mình, mà
bán năng lực dược khép kín từ danh mục thuốc được hội đồng phê duyệt, kê
đơn điện tử có kiểm tra dị ứng và tương tác, dược sĩ rà soát, cấp phát
đúng lô, điều dưỡng dùng thuốc có đối chiếu, thuốc kiểm soát đặc biệt
truy vết tới từng liều, đến cảnh giác dược và đo lường sử dụng thuốc hợp
lý dựa trên hồ sơ thật đã nghiệm thu; vẫn không sao chép giao diện hay
tài liệu của hãng nào và không nêu thị phần, giá hay số khách hàng của
hãng nào.

| Hệ thống | Mẫu tính năng dược rút ra (định tính) | Bài học cho giai đoạn 20 |
| --- | --- | --- |
| VNPT HIS | Quản lý dược, vật tư trong quy trình tiếp nhận đến xuất viện, bệnh án điện tử, chữ ký số, báo cáo thống kê | Đơn thuốc, cấp phát và dùng thuốc phải khép kín vào hồ sơ bệnh án điện tử và báo cáo theo từng mô hình cơ sở, không nhập tay đơn thuốc |
| Viettel HIS | Quản lý khoa, phòng, dược, vật tư, tài chính, bảo hiểm y tế và báo cáo tổng hợp | Tồn kho thuốc theo lô, hạn dùng và chi phí thuốc phải đối chiếu cấp phát thật và giám định bảo hiểm y tế, không đối chiếu trên sổ giấy |
| FPT eHospital | Người bệnh làm trung tâm, hàng đợi thông minh, đăng ký khám, thanh toán trực tuyến, chữ ký số | Người bệnh nhận đơn thuốc điện tử, hướng dẫn dùng thuốc và nhắc tái khám qua kênh người bệnh sau khi đơn đã ký số, không gửi đơn chưa ký |
| Epic | Hồ sơ hợp nhất, danh sách công việc cá nhân, cảnh báo có màu kèm chữ, không gian làm việc theo vai trò | Hàng đợi đơn chờ dược sĩ rà soát, thuốc đến giờ dùng và cảnh báo dị ứng là danh sách công việc theo vai trò có cảnh báo kèm chữ, không chỉ đổi màu |
| Oracle Health | Dữ liệu hợp nhất nhiều môi trường chăm sóc, cấu hình sâu theo cơ sở, xem và ghi trên cùng một màn hình | Kê đơn xem cạnh tiền sử dùng thuốc, dị ứng và kết quả cận lâm sàng, cấu hình danh mục thuốc và quy tắc cảnh báo theo cơ sở có giao diện quản trị |
| Bahmni và OpenMRS | Màn hình chia đôi, tìm kiếm toàn cục, thành phần dùng chung thống nhất, in một lần bấm | Xem tiền sử dùng thuốc và dị ứng cạnh màn hình kê đơn, in đơn thuốc và nhãn thuốc một lần bấm từ đúng ngữ cảnh người bệnh |

## 3. Đồng bộ hiện trạng thật và giới hạn tuyên bố

**Đồng bộ pilot cho giai đoạn 20:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual
`docs/pilot-residual-production-dot3256.md`, chốt
`docs/demo-gonogo-screenshots-dot3257.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3251.md`. Residual dot-3256 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản
hợp nhất tới nền `ca78b5a3d` đóng thêm residual; kết luận hiện hành vẫn
là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3257, đồng
thời NO-GO năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn
màn phụ thuộc dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu
thật, hứa thông báo đẩy thời gian thực đã chứng minh trực tiếp, và tuyên
bố bộ ảnh final23 đã PASS trọn vòng gồm phiên rảnh hay là ảnh của chính
cơ sở `ca78b5a3d`. Số pilot 99+1+0 là bằng chứng trình diễn của cổng
quản trị, không phải cổng vào giai đoạn 20, không thay biên bản UAT giai
đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không
thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7,
giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai
đoạn 13, giai đoạn 14, giai đoạn 15, giai đoạn 16, giai đoạn 17, giai
đoạn 18 hay giai đoạn 19, không chứng minh dữ liệu nội trú thật khi dịch
vụ thanh toán còn tắt theo lệnh tập trung một cổng, không chứng minh
thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không
chứng minh kê đơn điện tử, dược lâm sàng, cấp phát thuốc, thuốc kiểm
soát đặc biệt, cảnh giác dược hay liên thông đơn thuốc quốc gia đã vận
hành. Bốn residual dot-3256 phải nói thẳng trong mọi hồ sơ dược giai
đoạn 20: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc,
đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa
chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức
mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3251
đã bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng synonym,
view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung
`RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa
chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa đóng
residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương
ứng trong hồ sơ danh mục thuốc và kê đơn, hồ sơ dược lâm sàng, hồ sơ cấp
phát và dùng thuốc, hồ sơ thuốc kiểm soát đặc biệt, hồ sơ nhà thuốc và
bảo hiểm y tế thuốc hay hồ sơ cảnh giác dược ở bất kỳ bước giai đoạn 20
nào, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

## 4. Giai đoạn 20 — Dược khép kín và an toàn sử dụng thuốc

Giai đoạn 20 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn
20 là lớp nghiệp vụ dược bao quanh toàn bộ hành trình đã dựng ở các giai
đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ quản trị, điều hành
được, chứng minh được chất lượng, bền vững tài chính, đáng tin về công
nghệ, được quản trị có kiểm soát, phát triển có quy hoạch và truy vết
được cận lâm sàng mà còn giúp bác sĩ, dược sĩ, điều dưỡng và ban giám
đốc chứng minh được mọi liều thuốc đều truy vết tới đúng người bệnh,
đúng thuốc, đúng liều, đúng đường dùng, đúng thời điểm, đúng lô và đúng
người kê, người rà soát, người cấp phát, người cho dùng: danh mục thuốc
do hội đồng thuốc và điều trị phê duyệt, kê đơn điện tử có kiểm tra dị
ứng, tương tác và liều theo chức năng thận, dược lâm sàng rà soát và hội
chẩn kháng sinh, cấp phát và dùng thuốc tại giường có đối chiếu, thuốc
kiểm soát đặc biệt và chuỗi lạnh truy vết tới từng liều, nhà thuốc bệnh
viện liên thông đơn thuốc quốc gia và bảo hiểm y tế không nhập tay, cảnh
giác dược và sử dụng thuốc hợp lý được đo bằng hồ sơ chứ không bằng khẩu
hiệu. Thứ tự sáu bước dưới đây là thứ tự phụ thuộc hồ sơ dược: chưa có
danh mục thuốc và phác đồ được phê duyệt thì kê đơn không có căn cứ, chưa
kê đơn điện tử đúng người bệnh thì dược sĩ không rà soát được, chưa rà
soát và cấp phát đúng lô thì dùng thuốc tại giường không an toàn, chưa
quản trị thuốc kiểm soát đặc biệt và chuỗi lạnh thì thuốc nguy cơ cao
không truy vết được, chưa liên thông đơn thuốc và bảo hiểm y tế thì
người bệnh và quỹ bảo hiểm vẫn đối chiếu tay, chưa cảnh giác dược và đo
lường thì chưa chứng minh được sử dụng thuốc hợp lý. Đây là lộ trình phụ
thuộc, không phải cam kết ngày tháng; không hứa ngày liên thông đơn
thuốc quốc gia vận hành, ngày không còn sai sót thuốc, ngày đạt mức thực
hành tốt nhà thuốc hay ngày giảm chi phí thuốc nào khi chưa có cơ sở vận
hành thật nghiệm thu, và không dùng giai đoạn 20 để hứa kèm tính năng P1
hoặc P2 trong phạm vi hợp đồng P0, hay dùng đơn thuốc đẹp để che tồn
đọng nghiệm thu của các giai đoạn trước.

**Cổng vào giai đoạn 20 (điều kiện bắt đầu, thiếu một mục là chưa mở dược
khép kín):** ít nhất một cơ sở vận hành thật đã thoát giai đoạn 19 hoặc
ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn residual dot-3256 và
năm tuyên bố NO-GO dot-3257 được ghi nguyên văn vào hồ sơ dược; bảng phạm
vi P0, P1, P2 kèm trạng thái bằng chứng còn hiệu lực cho từng nhóm thuốc,
từng khoa lâm sàng, từng kho thuốc và từng nhà thuốc bệnh viện; quy chế
danh mục thuốc và kê đơn, quy chế dược lâm sàng và hội chẩn kháng sinh,
quy chế cấp phát và dùng thuốc, quy chế thuốc kiểm soát đặc biệt và chuỗi
lạnh, quy chế nhà thuốc và bảo hiểm y tế thuốc, quy chế cảnh giác dược và
đo lường cùng điều kiện dừng đã ký. Nếu khách hàng là cơ sở công lập, hồ
sơ giai đoạn 20 phải trung thực theo Luật Đấu thầu 22/2023/QH15: không
khai kê đơn điện tử, liên thông đơn thuốc quốc gia, cảnh báo tương tác
thuốc hay mức thực hành tốt chưa nghiệm thu như đã vận hành, không khai
số pilot 99+1+0 thành năng lực dược, không khai residual chưa đóng thành
tính năng đã có.

| Bước giai đoạn 20 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 20.1 Danh mục thuốc bệnh viện, hội đồng thuốc và điều trị, phác đồ và kê đơn điện tử | P0-3 danh mục chuẩn có hiệu lực theo thời gian làm lõi danh mục thuốc, giá thuốc và điều kiện thanh toán bảo hiểm y tế, P0-5 chữ ký số cho đơn thuốc điện tử, P0-8 phân quyền, nhật ký cho từng đơn thuốc và lần sửa đơn; mẫu VNPT HIS quản lý dược trong quy trình tiếp nhận đến xuất viện, FPT eHospital kênh người bệnh và chữ ký số, Epic danh sách công việc cá nhân cho đơn chờ ký, Bahmni và OpenMRS tìm kiếm toàn cục không mất ngữ cảnh người bệnh | Mỗi thuốc trong danh mục có hoạt chất, hàm lượng, dạng bào chế, số đăng ký lưu hành, nhà cung cấp, giá, điều kiện thanh toán và quyết định phê duyệt của hội đồng thuốc và điều trị truy vết được, thuốc ngoài danh mục kê phải có lý do và phê duyệt ghi nhật ký chứ không kê lặng lẽ; mỗi đơn thuốc điện tử có người bệnh, chẩn đoán, bác sĩ kê, liều, đường dùng, số lần dùng, số ngày dùng và chữ ký số kiểm tra được, đơn sửa sau ký giữ bản gốc, lý do sửa và người ký lại; số dòng ZZFAKE trong dữ liệu danh mục thuốc và đơn thuốc bằng 0 | Luật Dược 105/2016/QH13 sửa đổi bởi Luật 44/2024/QH15 và Nghị định 163/2025/NĐ-CP: đăng ký lưu hành, kê đơn, sử dụng thuốc và quản lý thuốc trong cơ sở khám bệnh, chữa bệnh đúng quy định, thuốc chưa đủ điều kiện lưu hành không đưa vào danh mục như đã đủ điều kiện; Thông tư 26/2025/TT-BYT về đơn thuốc và kê đơn thuốc hóa dược, sinh phẩm trong điều trị ngoại trú: mẫu đơn, thẩm quyền kê đơn, đơn thuốc điện tử lập, hiển thị, ký số, chia sẻ, lưu trữ bằng phương thức điện tử có giá trị pháp lý như đơn giấy và liên thông Hệ thống đơn thuốc quốc gia đúng lộ trình; Luật Khám bệnh, chữa bệnh 15/2023/QH15: người kê đơn đúng phạm vi hành nghề | Bệnh viện cấp danh mục thuốc đã phê duyệt, phác đồ điều trị, quy chế kê đơn và đầu mối hội đồng thuốc và điều trị, khoa dược; dừng tuyên bố kê đơn điện tử qua hệ thống khi đơn không chữ ký số vẫn cấp phát như đơn hợp lệ, thuốc ngoài danh mục kê không phê duyệt, bác sĩ ngoài phạm vi hành nghề vẫn kê, hoặc dữ liệu đơn thuốc còn dòng ZZFAKE |
| 20.2 Dược lâm sàng: rà soát đơn, cảnh báo dị ứng, tương tác, liều và hội chẩn kháng sinh | P2-2 cảnh báo hỗ trợ quyết định tương tác thuốc, dị ứng, trùng xét nghiệm làm lõi cảnh báo sau khi giai đoạn 3 thoát thật, P0-8 nhật ký cho từng cảnh báo, quyết định bỏ qua cảnh báo và ý kiến dược lâm sàng, P1-3 tích hợp cận lâm sàng cho liều theo chức năng thận và kết quả vi sinh; mẫu Epic cảnh báo có màu kèm chữ cho dị ứng và tương tác, Oracle Health xem và ghi trên cùng một màn hình cho rà soát đơn, VNPT HIS bệnh án điện tử cho tiền sử dùng thuốc, Viettel HIS báo cáo tổng hợp cho sử dụng kháng sinh | Mỗi đơn thuốc nội trú và đơn ngoại trú nguy cơ cao có trạng thái rà soát của dược sĩ truy vết được, cảnh báo dị ứng, tương tác, trùng hoạt chất, liều vượt giới hạn và liều theo chức năng thận hiện kèm căn cứ chứ không chỉ đổi màu, bác sĩ bỏ qua cảnh báo ghi lý do chứ không tắt lặng lẽ; kháng sinh thuộc diện hội chẩn có biên bản hội chẩn trước khi dùng trừ cấp cứu ghi rõ lý do, thời điểm duyệt và người duyệt; ý kiến dược lâm sàng được bác sĩ chấp nhận hay từ chối đều ghi kết quả, không ghi đã can thiệp khi chưa có phản hồi; số dòng ZZFAKE trong dữ liệu dược lâm sàng bằng 0 | Quy định dược lâm sàng trong bệnh viện và hướng dẫn sử dụng thuốc trong cơ sở y tế có giường bệnh còn hiệu lực, gồm Thông tư 31/2012/TT-BYT và Thông tư 23/2011/TT-BYT cùng văn bản sửa đổi, bổ sung: dược sĩ lâm sàng rà soát đơn, thông tin thuốc và giám sát phản ứng có hại đúng nhiệm vụ, rà soát lại văn bản còn hiệu lực tại thời điểm ký; hướng dẫn quản lý sử dụng kháng sinh trong bệnh viện của Bộ Y tế còn hiệu lực và Thông tư 20/2022/TT-BYT: kháng sinh có ký hiệu dấu sao phải hội chẩn đúng quy trình mới được quỹ bảo hiểm y tế thanh toán; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: tiền sử dị ứng và dùng thuốc là dữ liệu sức khỏe nhạy cảm, chỉ hiện cho vai trò điều trị | Bệnh viện cấp quy chế dược lâm sàng, danh mục kháng sinh hội chẩn, cơ sở dữ liệu tương tác và dị ứng được hội đồng chuyên môn phê duyệt, đầu mối khoa dược và vi sinh; dừng tuyên bố dược lâm sàng qua hệ thống khi cảnh báo dị ứng bị tắt toàn cục không phê duyệt, kháng sinh hội chẩn dùng không biên bản vẫn ghi đạt, ý kiến dược sĩ không phản hồi vẫn ghi đã can thiệp, hoặc dữ liệu rà soát đơn còn dòng ZZFAKE |
| 20.3 Cấp phát, pha chế, chia liều và dùng thuốc tại giường có đối chiếu | P1-4 quản lý dược và vật tư sâu cho tồn kho theo lô, hạn dùng và cấp phát sau khi giai đoạn 2 thoát thật, P0-8 phân quyền, nhật ký cho từng lần cấp phát, pha chế và cho dùng thuốc, P1-8 thông báo thời gian thực cho thuốc đến giờ dùng chỉ bán khi đã chứng minh trực tiếp; mẫu Viettel HIS quản lý dược, vật tư và báo cáo tổng hợp, Epic danh sách công việc cá nhân cho thuốc đến giờ, Oracle Health dữ liệu hợp nhất cho y lệnh và dùng thuốc, Bahmni và OpenMRS thành phần dùng chung thống nhất cho nhãn thuốc | Mỗi lần cấp phát truy vết được tới đơn thuốc, người bệnh, thuốc, lô, hạn dùng, số lượng, người cấp phát và người nhận, thuốc hết hạn hoặc lô bị thu hồi vẫn ghi đúng trạng thái chứ không ghi sẵn sàng cấp phát; thuốc pha chế, chia liều có nhãn ghi người bệnh, thuốc, liều, thời điểm pha, hạn dùng sau pha và người pha, thuốc nguy cơ cao pha chế có người kiểm tra thứ hai ghi nhật ký; mỗi lần cho dùng thuốc đối chiếu đúng người bệnh, đúng thuốc, đúng liều, đúng đường dùng, đúng thời điểm, liều bỏ sót, liều từ chối và liều dùng muộn ghi lý do chứ không ghi đã dùng; số dòng ZZFAKE trong dữ liệu cấp phát và dùng thuốc bằng 0 | Luật Dược 105/2016/QH13 sửa đổi bởi Luật 44/2024/QH15 và quy định thực hành tốt bảo quản, cấp phát thuốc còn hiệu lực: bảo quản, cấp phát, pha chế đúng điều kiện, thuốc hết hạn, thuốc thu hồi không cấp phát như thuốc đạt; Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Thông tư 32/2023/TT-BYT: y lệnh, phiếu dùng thuốc và hồ sơ điều trị đúng biểu mẫu, người cho dùng thuốc đúng phạm vi hành nghề; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15: thuốc cấp phát lệch đơn hoặc không dùng vẫn tính chi phí dẫn tới xuất toán | Bệnh viện cấp quy chế cấp phát, pha chế, danh mục thuốc nguy cơ cao, quy trình đối chiếu khi cho dùng thuốc và đầu mối khoa dược, điều dưỡng; dừng tuyên bố cấp phát, dùng thuốc qua hệ thống khi thuốc hết hạn vẫn cấp phát, liều chưa dùng vẫn ghi đã dùng, thuốc pha chế không nhãn vẫn đưa tới giường bệnh, hoặc dữ liệu cấp phát còn dòng ZZFAKE |
| 20.4 Thuốc kiểm soát đặc biệt, thuốc nguy cơ cao, chuỗi lạnh, tồn kho và thu hồi thuốc | P1-4 quản lý dược sâu cho tồn kho theo lô, hạn dùng, cảnh báo hết hạn và kiểm kê sau khi giai đoạn 2 thoát thật, P0-7 sao lưu, giám sát vận hành cho cảnh báo nhiệt độ chuỗi lạnh, P0-8 nhật ký cho từng liều thuốc kiểm soát đặc biệt và từng lần mở tủ thuốc trực; mẫu Viettel HIS quản lý vật tư và báo cáo tổng hợp, VNPT HIS báo cáo thống kê theo mô hình cơ sở, Epic cảnh báo có màu kèm chữ cho tồn kho nguy cơ, Oracle Health cấu hình sâu theo cơ sở cho kho thuốc | Mỗi liều thuốc gây nghiện, hướng thần, tiền chất truy vết được từ nhập kho, bảo quản tủ riêng có khóa, cấp phát, người dùng, liều hủy và bàn giao ca trực, sổ theo dõi khớp tồn thực tế từng kỳ kiểm kê, chênh lệch ghi biên bản chứ không điều chỉnh lặng lẽ; thuốc chuỗi lạnh có nhật ký nhiệt độ liên tục, lần vượt ngưỡng ghi thời gian, mức độ và quyết định dùng hay hủy của dược sĩ chứ không ghi đạt; thuốc, lô thuốc bị đình chỉ lưu hành hoặc thu hồi bị khóa cấp phát trên toàn hệ thống và truy vết được người bệnh đã dùng lô đó; số dòng ZZFAKE trong dữ liệu thuốc kiểm soát đặc biệt và tồn kho bằng 0 | Thông tư 18/2026/TT-BYT về thuốc và nguyên liệu làm thuốc phải kiểm soát đặc biệt cùng Nghị định 163/2025/NĐ-CP: bảo quản kho, tủ riêng có khóa chắc chắn, người quản lý đủ trình độ, ghi chép xuất, nhập, tồn và bàn giao tủ thuốc trực đúng quy định; Luật Dược 105/2016/QH13 sửa đổi bởi Luật 44/2024/QH15: thu hồi thuốc, đình chỉ lưu hành và cảnh giác dược đúng thẩm quyền, không cấp phát thuốc đã thu hồi như thuốc đạt; quy định thực hành tốt bảo quản thuốc còn hiệu lực: chuỗi lạnh, điều kiện bảo quản và kiểm kê đúng quy định | Bệnh viện cấp danh mục thuốc kiểm soát đặc biệt, thuốc nguy cơ cao, quy chế tủ thuốc trực, chuỗi lạnh, kiểm kê và đầu mối khoa dược; dừng tuyên bố thuốc kiểm soát đặc biệt qua hệ thống khi tồn sổ lệch tồn thực tế không biên bản, thuốc thu hồi vẫn cấp phát, nhiệt độ chuỗi lạnh vượt ngưỡng vẫn ghi đạt, hoặc dữ liệu tồn kho còn dòng ZZFAKE |
| 20.5 Nhà thuốc bệnh viện, liên thông đơn thuốc quốc gia, bảo hiểm y tế thuốc, giá và mua sắm thuốc | P0-4 xuất dữ liệu giám định bảo hiểm y tế dạng XML và P0-6 hóa đơn điện tử, thanh toán làm lõi chi phí thuốc có giá trị pháp lý, P1-2 ứng dụng cho người bệnh nhận đơn thuốc và hướng dẫn dùng thuốc sau khi giai đoạn 2 thoát thật, P1-7 giao diện lập trình ứng dụng mở cho liên thông đơn thuốc quốc gia và hệ thống dược vệ tinh; mẫu FPT eHospital kênh người bệnh, thanh toán trực tuyến và chữ ký số, VNPT HIS bệnh án điện tử và báo cáo bảo hiểm y tế, Viettel HIS quản lý dược, tài chính và bảo hiểm y tế, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc | Mỗi đơn thuốc ngoại trú đã ký số liên thông Hệ thống đơn thuốc quốc gia với trạng thái gửi, lỗi gửi tra cứu được tới từng đơn chứ không ghi đã liên thông khi chưa có xác nhận; chi phí thuốc gửi giám định bảo hiểm y tế đối chiếu được tới đơn thuốc, lần cấp phát, lô, giá và điều kiện thanh toán, thuốc ngoài danh mục hoặc sai điều kiện thanh toán cảnh báo trước khi gửi; giá thuốc bán tại nhà thuốc bệnh viện công khai, khớp giá kê khai và hóa đơn, thuốc mua sắm truy vết được tới gói thầu, hợp đồng, biên bản nghiệm thu và lô nhập kho; số dòng ZZFAKE trong dữ liệu nhà thuốc và bảo hiểm y tế thuốc bằng 0 | Thông tư 26/2025/TT-BYT: kê đơn điện tử và liên thông đơn thuốc quốc gia đúng lộ trình, đơn thuốc điện tử có giá trị pháp lý như đơn giấy khi đủ thông tin và ký số; Thông tư 20/2022/TT-BYT về danh mục và tỷ lệ, điều kiện thanh toán thuốc bảo hiểm y tế cùng Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP: sai danh mục, sai điều kiện, thuốc đình chỉ lưu hành hoặc thu hồi dẫn tới không thanh toán, xuất toán; Luật Đấu thầu 22/2023/QH15 và quy định mua sắm thuốc, quản lý giá thuốc còn hiệu lực: mua sắm, giá bán buôn dự kiến và giá bán lẻ thuốc đúng quy định, không khai giá chưa kê khai như giá hợp lệ | Bệnh viện cấp mã cơ sở, chứng thư số thật, quy chế nhà thuốc bệnh viện, danh mục giá, đầu mối bảo hiểm y tế, khoa dược và tài chính; dừng tuyên bố liên thông đơn thuốc, bảo hiểm y tế thuốc qua hệ thống khi đơn chưa ký số đã gửi liên thông như đơn hợp lệ, chi phí thuốc lệch cấp phát chưa giải trình vẫn gửi giám định, giá bán lệch giá kê khai không biên bản, hoặc dữ liệu nhà thuốc còn dòng ZZFAKE |
| 20.6 Cảnh giác dược, sai sót thuốc, đo lường sử dụng thuốc hợp lý và cải tiến | P1-5 báo cáo quản trị cho sử dụng thuốc, sai sót thuốc và phản ứng có hại sau khi giai đoạn 2 thoát thật, P2-4 phân tích dữ liệu nâng cao cho dự báo nhu cầu thuốc sau khi giai đoạn 3 thoát thật, P0-7 sao lưu, phục hồi và giám sát vận hành cho hồ sơ cảnh giác dược; mẫu Oracle Health dữ liệu hợp nhất cho phân tích quản trị, Epic cảnh báo có màu kèm chữ và danh sách công việc cá nhân, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi phản ứng có hại của thuốc ghi thuốc nghi ngờ, lô, liều, thời điểm dùng, biểu hiện, mức độ nghiêm trọng, xử trí và trạng thái báo cáo tới đầu mối cảnh giác dược, phản ứng nghiêm trọng chưa báo cáo vẫn ghi chưa báo cáo chứ không ghi đã báo cáo; mỗi sai sót thuốc ghi khâu xảy ra, mức độ hại, nguyên nhân và hành động khắc phục, sai sót suýt xảy ra được ghi nhận chứ không giấu để đẹp chỉ số; mỗi chỉ số sử dụng thuốc hợp lý công bố kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải về tỷ lệ đơn có kháng sinh, tỷ lệ đơn được dược sĩ rà soát, tỷ lệ liều dùng đúng giờ và chi phí thuốc theo ca bệnh, chưa đo được mức giảm sai sót hay chi phí nhờ hệ thống thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu cảnh giác dược bằng 0 | Luật Dược 105/2016/QH13 sửa đổi bởi Luật 44/2024/QH15 về thông tin thuốc, cảnh giác dược: theo dõi, phát hiện, báo cáo phản ứng có hại, sai sót liên quan đến thuốc, nghi ngờ thuốc giả, thuốc không đạt chất lượng đúng trách nhiệm của cơ sở khám bệnh, chữa bệnh; hướng dẫn giám sát phản ứng có hại của thuốc tại cơ sở khám bệnh, chữa bệnh còn hiệu lực, gồm Quyết định 29/QĐ-BYT cùng văn bản sửa đổi, bổ sung: báo cáo đúng mẫu, đúng hạn theo mức độ nghiêm trọng; Luật Đấu thầu 22/2023/QH15: không khai tỷ lệ sai sót thuốc, mức giảm chi phí thuốc hay năng lực cảnh giác dược chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp quy chế cảnh giác dược, đầu mối báo cáo phản ứng có hại, bộ chỉ số sử dụng thuốc hợp lý, kế hoạch đánh giá nội bộ và đầu mối quản lý chất lượng, khoa dược; dừng mở rộng dược khép kín khi phản ứng có hại nghiêm trọng chưa báo cáo vẫn tuyên bố an toàn thuốc, chỉ số không rõ định nghĩa và mẫu số, sai sót thuốc lặp lại không hành động khắc phục, hoặc tranh chấp thuốc với người bệnh chưa xử lý vẫn tuyên bố sử dụng thuốc hợp lý |

- Giai đoạn 20 không tạo quyền tuyên bố mới: danh mục thuốc không thành
  cam kết kê đơn đúng, cảnh báo tương tác không thành cam kết không còn
  sai sót thuốc, cấp phát đúng lô không thành cam kết người bệnh dùng
  thuốc đúng tại nhà, sổ thuốc kiểm soát đặc biệt không thành cam kết
  không thất thoát, liên thông đơn thuốc không thành cam kết bảo hiểm y
  tế thanh toán mọi chi phí thuốc, một kỳ chỉ số sử dụng thuốc đẹp không
  thành cam kết mọi đơn thuốc đều hợp lý.
- Điều kiện thoát giai đoạn: danh mục thuốc bệnh viện, hội đồng thuốc và
  điều trị, phác đồ và kê đơn điện tử, dược lâm sàng từ rà soát đơn, cảnh
  báo dị ứng, tương tác, liều đến hội chẩn kháng sinh, cấp phát, pha chế,
  chia liều và dùng thuốc tại giường có đối chiếu, thuốc kiểm soát đặc
  biệt, thuốc nguy cơ cao, chuỗi lạnh, tồn kho và thu hồi thuốc, nhà
  thuốc bệnh viện, liên thông đơn thuốc quốc gia, bảo hiểm y tế thuốc,
  giá và mua sắm thuốc, cảnh giác dược, sai sót thuốc, đo lường sử dụng
  thuốc hợp lý và cải tiến đều đã dùng thật tại ít nhất một cơ sở vận
  hành thật hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; residual
  dot-3256 liên quan tới tuyên bố dược đã đóng bằng bằng chứng trực tiếp
  hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO dot-3257. Thiếu một điều
  kiện này thì giai đoạn 20 chưa thoát, dù pilot trình diễn ghi 99+1+0 và
  ma trận rà soát ghi 461/461 mục.

## 5. Tiêu chí hoàn thành đo được (DOD)

Các ngưỡng dưới đây là mục tiêu nội bộ để nghiệm thu, không phải số liệu
thị trường. Ngưỡng nào chưa đo được trên dữ liệu thật thì ghi “chưa đo”,
không suy từ dữ liệu trình diễn hay dòng ZZFAKE.

- **Cổng vào giai đoạn 20:** đủ 100% mục cổng vào có văn bản hoặc bằng
  chứng; thiếu một mục thì chưa mở dược khép kín.
- **Kê đơn và rà soát:** 100% đơn thuốc trong kỳ nghiệm thu truy vết được
  tới người bệnh, bác sĩ kê, chẩn đoán và chữ ký số; thuốc ngoài danh mục
  vẫn ghi lý do và phê duyệt chứ không ghi đã phê duyệt; bác sĩ bỏ qua
  cảnh báo dị ứng, tương tác vẫn ghi lý do chứ không ghi đã an toàn.
- **Cấp phát và dùng thuốc:** thuốc hết hạn hoặc lô bị thu hồi vẫn ghi
  đúng trạng thái chứ không ghi sẵn sàng cấp phát; liều bỏ sót, liều từ
  chối vẫn ghi lý do chứ không ghi đã dùng.
- **Thuốc kiểm soát đặc biệt và chuỗi lạnh:** tồn sổ lệch tồn thực tế vẫn
  ghi chênh lệch và biên bản chứ không điều chỉnh lặng lẽ; nhiệt độ chuỗi
  lạnh vượt ngưỡng vẫn ghi vượt ngưỡng chứ không ghi đạt.
- **Liên thông và bảo hiểm y tế thuốc:** đơn thuốc chưa ký số không liên
  thông như đơn hợp lệ; dữ liệu giám định chi phí thuốc đối chiếu được
  100% tới đơn thuốc, lần cấp phát và giá trong kỳ mẫu nghiệm thu hai bên
  ký.
- **Cảnh giác dược và đo lường:** phản ứng có hại nghiêm trọng chưa báo
  cáo vẫn ghi chưa báo cáo chứ không ghi đã báo cáo; chưa đo được mức
  giảm sai sót thuốc hay chi phí thuốc nhờ hệ thống thì ghi chưa đo,
  không suy từ việc mới bật cảnh báo tương tác.
- **Cổng ra giai đoạn 20:** điều kiện thoát ở mục 4 đạt bằng biên bản
  nghiệm thu tại cơ sở vận hành thật; pilot 99+1+0 và ma trận 461/461 mục
  không thay được điều kiện nào.

## 6. Rủi ro pháp lý tại Việt Nam

- **Luật Dược và quản lý thuốc trong bệnh viện:** Luật Dược
  105/2016/QH13 sửa đổi bởi Luật 44/2024/QH15 và Nghị định
  163/2025/NĐ-CP: đăng ký lưu hành, kê đơn, sử dụng thuốc, dược lâm sàng,
  quản lý thuốc trong cơ sở khám bệnh, chữa bệnh, thu hồi thuốc và cảnh
  giác dược đúng quy định; thuốc chưa đủ điều kiện lưu hành không đưa vào
  danh mục như đã đủ điều kiện.
- **Kê đơn và đơn thuốc điện tử:** Thông tư 26/2025/TT-BYT về đơn thuốc và
  kê đơn thuốc hóa dược, sinh phẩm trong điều trị ngoại trú: mẫu đơn,
  thẩm quyền kê đơn, đơn thuốc gây nghiện, hướng thần, tiền chất, đơn
  thuốc điện tử ký số và liên thông Hệ thống đơn thuốc quốc gia đúng lộ
  trình; đơn chưa ký số không có giá trị như đơn hợp lệ.
- **Dược lâm sàng và sử dụng thuốc:** quy định dược lâm sàng trong bệnh
  viện và hướng dẫn sử dụng thuốc trong cơ sở y tế có giường bệnh còn
  hiệu lực, gồm Thông tư 31/2012/TT-BYT và Thông tư 23/2011/TT-BYT cùng
  văn bản sửa đổi, bổ sung, rà soát lại văn bản còn hiệu lực tại thời
  điểm ký: dược sĩ rà soát đơn, thông tin thuốc, giám sát phản ứng có hại
  đúng nhiệm vụ.
- **Kháng sinh và hội chẩn:** hướng dẫn quản lý sử dụng kháng sinh trong
  bệnh viện của Bộ Y tế còn hiệu lực và Thông tư 20/2022/TT-BYT: kháng
  sinh có ký hiệu dấu sao phải hội chẩn đúng quy trình, dùng kháng sinh
  không hội chẩn dẫn tới nguy cơ kháng thuốc và xuất toán bảo hiểm y tế.
- **Thuốc kiểm soát đặc biệt:** Thông tư 18/2026/TT-BYT về thuốc và nguyên
  liệu làm thuốc phải kiểm soát đặc biệt cùng Nghị định 163/2025/NĐ-CP:
  bảo quản kho, tủ riêng có khóa chắc chắn, người quản lý đủ trình độ,
  ghi chép xuất, nhập, tồn, cấp phát, hủy và bàn giao tủ thuốc trực đúng
  quy định; thất thoát thuốc gây nghiện là rủi ro pháp lý nghiêm trọng.
- **Cảnh giác dược:** Luật Dược 105/2016/QH13 sửa đổi bởi Luật
  44/2024/QH15 và hướng dẫn giám sát phản ứng có hại của thuốc tại cơ sở
  khám bệnh, chữa bệnh còn hiệu lực, gồm Quyết định 29/QĐ-BYT cùng văn
  bản sửa đổi, bổ sung: báo cáo phản ứng có hại, sai sót thuốc, nghi ngờ
  thuốc giả đúng mẫu, đúng hạn theo mức độ nghiêm trọng.
- **Bảo hiểm y tế thuốc:** Thông tư 20/2022/TT-BYT về danh mục và tỷ lệ,
  điều kiện thanh toán thuốc bảo hiểm y tế, Luật Bảo hiểm y tế sửa đổi
  51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT cùng văn
  bản sửa đổi về định dạng XML: sai danh mục, sai điều kiện thanh toán,
  thuốc đình chỉ lưu hành hoặc thu hồi dẫn tới không thanh toán, xuất
  toán chi phí thuốc.
- **Mua sắm và giá thuốc:** Luật Đấu thầu 22/2023/QH15 và quy định mua sắm
  thuốc, quản lý giá thuốc còn hiệu lực: đấu thầu, hợp đồng, nghiệm thu,
  giá bán buôn dự kiến và giá bán lẻ thuốc đúng quy định, không khai giá
  chưa kê khai như giá hợp lệ, không khai năng lực dược chưa nghiệm thu
  như đã vận hành.
- **Hồ sơ bệnh án điện tử và chữ ký số:** Luật Khám bệnh, chữa bệnh
  15/2023/QH15 Điều 10 và Điều 69, Thông tư 13/2025/TT-BYT, Thông tư
  33/2025/TT-BYT và Luật Giao dịch điện tử 20/2023/QH15: y lệnh, đơn
  thuốc trong hồ sơ bệnh án điện tử đúng biểu mẫu, ký xác nhận, lưu trữ
  đúng hạn, chữ ký số kiểm tra được sau bàn giao.
- **Dữ liệu cá nhân và an toàn thông tin:** Luật Bảo vệ dữ liệu cá nhân
  91/2025/QH15, Nghị định 356/2025/NĐ-CP, Luật An toàn thông tin mạng
  86/2015/QH13 và Luật An ninh mạng 24/2018/QH14: tiền sử dị ứng, đơn
  thuốc, phản ứng có hại là dữ liệu cá nhân nhạy cảm, phân quyền tối
  thiểu, gửi đơn thuốc đúng người, sao lưu và phục hồi diễn tập thật.
- **Đấu thầu và chào hàng:** Luật Đấu thầu 22/2023/QH15: không khai kê đơn
  điện tử, liên thông đơn thuốc quốc gia, cảnh báo tương tác thuốc, mức
  thực hành tốt nhà thuốc hay năng lực dược chưa nghiệm thu như đã vận
  hành, không khai số pilot 99+1+0 thành năng lực dược, không khai
  residual chưa đóng thành tính năng đã có, không khai danh mục thuốc hay
  quy chế dược chưa đối chiếu thành năng lực đã chứng minh.

## 7. Mô hình kinh doanh gợi ý và điều kiện tiên quyết

Giai đoạn 20 không thêm nhóm tính năng mới ngoài P0, P1 và P2 đã định
nghĩa trong `docs/planning-kinh-doanh-dot3102.md` mục 4: gói thí điểm gồm
toàn bộ P0 (P0-1 đến P0-10), gói mở rộng gồm P1 sau khi giai đoạn 1 thoát
thật (P1-1 đến P1-8, trong đó P1-4 quản lý dược và vật tư sâu là lõi dược
khép kín), gói trưởng thành gồm P2 sau khi giai đoạn 2 thoát thật (P2-1
đến P2-5, trong đó P2-2 cảnh báo tương tác thuốc, dị ứng và P2-4 phân
tích dữ liệu nâng cao phục vụ sử dụng thuốc hợp lý). Không dùng giai đoạn
20 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0, không hứa
ngày liên thông đơn thuốc quốc gia, ngày không còn sai sót thuốc hay ngày
giảm chi phí thuốc khi chưa có cơ sở vận hành thật nghiệm thu. Điều kiện
tiên quyết thương mại: bệnh viện cấp danh mục thuốc đã phê duyệt, phác đồ
điều trị, quy chế kê đơn, dược lâm sàng, cấp phát, thuốc kiểm soát đặc
biệt, cảnh giác dược, chứng thư số thật, đầu mối khoa dược và hội đồng
thuốc và điều trị; nhà cung cấp chỉ bán phạm vi đã nghiệm thu theo từng
bước 20.1 đến 20.6, phần chưa nghiệm thu ghi rõ là kế hoạch.

## 8. Phê duyệt của senior và việc tiếp theo

Tôi, với vai trò senior rà soát kế hoạch, **tự phê duyệt** bản kế hoạch
giai đoạn 20 này làm cơ sở xếp ưu tiên kinh doanh tiếp theo cho cổng quản
trị bệnh viện:

- Phê duyệt đồng bộ dot-3260: số pilot vẫn là 99+1+0 với vòng 11 PASS*
  còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo thời
  gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3256 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp
  sáu chặng đồng thời NO-GO năm tuyên bố theo dot-3257, rà soát ZZFAKE
  dot-3251 chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 20 (20.1
  đến 20.6) cùng cổng vào và cổng ra ở mục 4 là lớp dược khép kín và an
  toàn sử dụng thuốc bao quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel
  HIS, FPT eHospital, Epic, Oracle Health và Bahmni, không phải cam kết
  ngày liên thông đơn thuốc quốc gia, ngày không còn sai sót thuốc hay
  ngày vận hành thật và không mở khóa tuyên bố nào khi residual tương ứng
  chưa đóng.
- Việc tiếp theo thuộc parent: rà soát nhánh `dot-3260-business-planning`,
  quyết định hợp nhất tài liệu giai đoạn 20 và dòng chỉ mục đồng bộ trong
  `docs/planning-kinh-doanh-dot3102.md`; không chuyển sang cổng tiếp theo
  khi người dùng chưa đồng ý, không bật thêm dịch vụ ngoài phạm vi một
  cổng để làm đẹp bằng chứng.
