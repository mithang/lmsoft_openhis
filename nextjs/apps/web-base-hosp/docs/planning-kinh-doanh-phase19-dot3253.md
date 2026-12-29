# Kế hoạch kinh doanh giai đoạn 19 — Cận lâm sàng khép kín: xét nghiệm, chẩn đoán hình ảnh, giải phẫu bệnh và ngân hàng máu (dot-3253)

> Tài liệu lập kế hoạch (planning) giai đoạn 19 cho cổng đầu tiên
> `web-base-hosp`, nối tiếp mười tám giai đoạn trong
> `docs/planning-kinh-doanh-dot3102.md`. Đây là tài liệu kế hoạch, không
> phải cam kết bán hàng, không phải bằng chứng đã triển khai thêm tính
> năng cận lâm sàng nào, và không mở khóa tuyên bố nào khi tồn đọng
> (residual) tương ứng chưa đóng bằng bằng chứng trực tiếp.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-hosp` — cổng quản trị bệnh viện đầu tiên; không chuyển sang cổng khác khi người dùng chưa đồng ý |
| Nền mã nguồn | Nhánh chính `V2.2` tại `4d64fcd42` |
| Nhánh lập kế hoạch | `dot-3253-business-planning` |
| Đồng bộ dot-3253 | Nền `V2.2` tại `4d64fcd42`, nhánh `dot-3253-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3249 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3250 và rà soát ZZFAKE dot-3251 (bốn mươi bảy dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 19 cận lâm sàng khép kín ở mục 4, gắn gói P0/P1/P2 với chỉ định và truy vết mẫu, xét nghiệm và kiểm soát chất lượng, chẩn đoán hình ảnh và thăm dò chức năng, giải phẫu bệnh và ngân hàng máu, liên thông kết quả vào hồ sơ bệnh án điện tử và bảo hiểm y tế, đo lường thời gian trả kết quả và cải tiến chất lượng cận lâm sàng; chỉ tài liệu planning và khóa kiểm thử dot3253 (`tests/unit/dot3253-business-planning-phase19.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Ma trận rà soát | 461/461 mục; pilot trình diễn 99+1+0 = 100 |
| Ngày lập | 29/12/2026 |
| Tài liệu nền trong kho mã | `docs/planning-kinh-doanh-dot3102.md`, `docs/ux-redesign-senior-approve.md`, `docs/decisions-vn-group34.md`, `docs/pilot100-tracker.md`, `docs/pilot-residual-production-dot3249.md`, `docs/demo-gonogo-screenshots-dot3250.md`, `docs/zzfake-verify-readonly-dot3251.md` |
| Ngôn ngữ | Tiếng Việt có dấu đầy đủ |
| Giới hạn trung thực | Không bịa số liệu thị trường: tài liệu này không nêu thị phần, doanh thu, số bệnh viện khách hàng hay giá bán của bất kỳ hãng nào, vì không có nguồn kiểm chứng được trong kho mã. Mọi nhận định về hãng tương tự chỉ ở mức mẫu tính năng công khai đã ghi trong `docs/planning-kinh-doanh-dot3102.md` mục 2 và `docs/ux-redesign-senior-approve.md` mục 3 |

## 1. Quy trình sáu bước và phê duyệt của senior

Kế hoạch này tuân thủ quy trình bắt buộc cho mọi nhiệm vụ:

1. **Planning (lập kế hoạch):** đối chiếu mười tám giai đoạn đã có trong
   `docs/planning-kinh-doanh-dot3102.md` để chọn chủ đề chưa trùng,
   nghiên cứu hệ thống tương tự ở mục 2, đồng bộ hiện trạng thật ở mục 3,
   rồi mới xếp ưu tiên ở mục 4. Chủ đề giai đoạn 19 là cận lâm sàng khép
   kín, khác giai đoạn 8 ở chỗ giai đoạn 8 mở hệ sinh thái và chuẩn liên
   thông quốc tế nói chung, còn giai đoạn 19 quản trị trọn vòng đời chỉ
   định, mẫu, phân tích, ảnh, kết quả và máu trong một cơ sở; khác giai
   đoạn 12 ở chỗ giai đoạn 12 quản trị chất lượng lâm sàng và an toàn
   người bệnh toàn viện, còn giai đoạn 19 đi sâu nghiệp vụ phòng xét
   nghiệm, khoa chẩn đoán hình ảnh, giải phẫu bệnh và ngân hàng máu;
   khác giai đoạn 18 ở chỗ giai đoạn 18 quản trị vòng đời trang thiết bị
   như tài sản, còn giai đoạn 19 quản trị kết quả chuyên môn sinh ra từ
   thiết bị đó.
2. **Review (rà soát, senior tự phê duyệt):** senior rà soát tính không
   trùng chủ đề, tính trung thực của khoảng cách tính năng, tính đo được
   của tiêu chí ở mục 5 và rủi ro pháp lý ở mục 6, rồi tự phê duyệt ở
   mục 8.
3. **Development (phát triển):** vòng dot-3253 chỉ soạn tài liệu kế hoạch
   giai đoạn 19 này, một dòng chỉ mục đồng bộ trong
   `docs/planning-kinh-doanh-dot3102.md` và khóa kiểm thử của nó; không
   sửa mã sản phẩm, không thêm nút giả, không hứa tính năng chưa có.
4. **Testing (kiểm thử):** kiểm thử đơn vị
   `tests/unit/dot3253-business-planning-phase19.test.ts` khóa riêng số
   pilot 99+1+0 đối chiếu sổ pilot, residual dot-3249, chốt GO có điều
   kiện và NO-GO năm tuyên bố dot-3250, rà soát ZZFAKE dot-3251, đủ sáu
   bước 19.1 đến 19.6 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và
   P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT
   eHospital, Epic, Oracle Health và Bahmni, tiêu chí đo được, rủi ro
   pháp lý Việt Nam, cổng vào/ra của từng bước giai đoạn 19, tiếng Việt
   có dấu và điều cấm bịa số liệu thị trường; không đăng nhập, không gửi
   dữ liệu ghi, không dựng bản mới.
5. **Review (rà soát lại):** đối chiếu lại từng khẳng định với tài liệu
   nền; khẳng định nào chưa có bằng chứng trực tiếp thì ghi rõ là kế
   hoạch hoặc tồn đọng, không ghi là đã đạt. Pilot trình diễn không thay
   kiểm thử chấp nhận của người dùng (UAT), nghiệm thu P1/P2 hay điều
   kiện thoát các giai đoạn trước; PASS* không nâng thành PASS sạch;
   degrade không thành dữ liệu thật; bịt dạng phá hoại hình thức ZZFAKE
   không thành lần dọn thật; danh mục chỉ định không thành kết quả đúng;
   ảnh lưu trữ được không thành chẩn đoán đúng.
6. **Publishing (phát hành):** chỉ ghi nhận (commit) trên nhánh riêng chờ
   parent rà soát và hợp nhất; không tự hợp nhất, không tự đẩy, không
   chuyển sang cổng tiếp theo khi người dùng chưa đồng ý.

## 2. Nghiên cứu hệ thống tương tự

Nguồn nghiên cứu là hồ sơ nghiên cứu sẵn có trong kho mã
(`docs/planning-kinh-doanh-dot3102.md` mục 2,
`docs/ux-redesign-senior-approve.md` mục 3) và kiến thức phổ quát về mẫu
tính năng đã công bố. Không sao chép giao diện hay tài liệu có bản quyền
của hãng nào; chỉ rút ra mẫu tính năng cận lâm sàng mà bệnh viện Việt Nam
thường yêu cầu khi mua hệ thống. Đồng bộ dot-3253 kiểm tra lại nguồn
công khai ngày 29/12/2026 ở mức định tính cho cận lâm sàng giai đoạn 19:
VNPT HIS công bố kết nối xét nghiệm và chẩn đoán hình ảnh cùng báo cáo
thống kê, chữ ký số và bệnh án điện tử; Viettel HIS công bố quản lý khoa,
phòng, dược, vật tư, tài chính và báo cáo tổng hợp cho nhiều quy mô bệnh
viện; FPT eHospital công bố lấy người bệnh làm trung tâm với hàng đợi
thông minh, đăng ký khám, thanh toán trực tuyến, chữ ký số và bệnh án
điện tử; Epic và Oracle Health công bố hồ sơ bệnh án điện tử hợp nhất
với danh sách công việc theo vai trò và dữ liệu hợp nhất nhiều môi
trường chăm sóc, trong đó chỉ định và kết quả cận lâm sàng nằm trên cùng
hồ sơ người bệnh; Bahmni và OpenMRS công bố màn hình chia đôi, tìm kiếm
toàn cục và thành phần dùng chung thống nhất cho chỉ định và xem kết quả
không mất ngữ cảnh. Bài học cho giai đoạn 19 là không bán một màn hình
trả kết quả đẹp đứng một mình, mà bán năng lực cận lâm sàng khép kín từ
chỉ định, định danh mẫu, phân tích và kiểm soát chất lượng, đọc ảnh và
bệnh phẩm, cấp phát máu, liên thông kết quả vào hồ sơ bệnh án điện tử
đến đo lường thời gian trả kết quả dựa trên hồ sơ thật đã nghiệm thu;
vẫn không sao chép giao diện hay tài liệu của hãng nào và không nêu thị
phần, giá hay số khách hàng của hãng nào.

| Hệ thống | Mẫu tính năng cận lâm sàng rút ra (định tính) | Bài học cho giai đoạn 19 |
| --- | --- | --- |
| VNPT HIS | Kết nối xét nghiệm và chẩn đoán hình ảnh, báo cáo thống kê, chữ ký số, bệnh án điện tử, nhiều mô hình cơ sở | Chỉ định và kết quả phải khép kín vào hồ sơ bệnh án điện tử và báo cáo theo từng mô hình cơ sở, không nhập tay kết quả |
| Viettel HIS | Quản lý khoa, phòng, dược, vật tư, tài chính, bảo hiểm y tế và báo cáo tổng hợp | Hóa chất, vật tư xét nghiệm và chi phí cận lâm sàng phải đối chiếu tồn kho, lô, hạn dùng và giám định bảo hiểm y tế |
| FPT eHospital | Người bệnh làm trung tâm, hàng đợi thông minh, đăng ký khám, thanh toán trực tuyến, chữ ký số | Người bệnh tra cứu kết quả, lịch chụp và trạng thái mẫu qua kênh người bệnh sau khi kết quả đã duyệt, không trả kết quả chưa duyệt |
| Epic | Hồ sơ hợp nhất, danh sách công việc cá nhân, cảnh báo có màu kèm chữ, không gian làm việc theo vai trò | Hàng đợi mẫu, ảnh chờ đọc và kết quả nguy kịch là danh sách công việc theo vai trò có cảnh báo kèm chữ, không chỉ đổi màu |
| Oracle Health | Dữ liệu hợp nhất nhiều môi trường chăm sóc, cấu hình sâu theo cơ sở, xem và ghi trên cùng một màn hình | Kết quả cận lâm sàng xem cạnh chỉ định và hồ sơ người bệnh, cấu hình khoảng tham chiếu và quy trình theo cơ sở có giao diện quản trị |
| Bahmni và OpenMRS | Màn hình chia đôi, tìm kiếm toàn cục, thành phần dùng chung thống nhất, in một lần bấm | Xem kết quả và lịch sử cận lâm sàng cạnh màn hình nhập, in phiếu kết quả một lần bấm từ đúng ngữ cảnh người bệnh |

## 3. Đồng bộ hiện trạng thật và giới hạn tuyên bố

**Đồng bộ pilot cho giai đoạn 19:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual
`docs/pilot-residual-production-dot3249.md`, chốt
`docs/demo-gonogo-screenshots-dot3250.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3251.md`. Residual dot-3249 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản
hợp nhất tới nền `4d64fcd42` đóng thêm residual; kết luận hiện hành vẫn
là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3250, đồng
thời NO-GO năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn
màn phụ thuộc dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu
thật, hứa thông báo đẩy thời gian thực đã chứng minh trực tiếp, và tuyên
bố bản của cơ sở `7f3379bbf` đã được kiểm tra trực tiếp trọn vòng hay bộ
ảnh final23 là ảnh của chính cơ sở `7f3379bbf`. Số pilot 99+1+0 là bằng
chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 19,
không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2
hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5,
giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai
đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15, giai
đoạn 16, giai đoạn 17 hay giai đoạn 18, không chứng minh dữ liệu nội trú
thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, không
chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành
và không chứng minh xét nghiệm, chẩn đoán hình ảnh, giải phẫu bệnh, ngân
hàng máu, kết quả nguy kịch hay thời gian trả kết quả đã vận hành. Bốn
residual dot-3249 phải nói thẳng trong mọi hồ sơ cận lâm sàng giai đoạn
19: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc,
đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa
chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức
mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3251
đã bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng synonym,
view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung
`RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa
chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa đóng
residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương
ứng trong hồ sơ chỉ định và truy vết mẫu, hồ sơ xét nghiệm và kiểm soát
chất lượng, hồ sơ chẩn đoán hình ảnh và thăm dò chức năng, hồ sơ giải
phẫu bệnh và ngân hàng máu, hồ sơ liên thông kết quả hay hồ sơ chất
lượng và thời gian trả kết quả cận lâm sàng ở bất kỳ bước giai đoạn 19
nào, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

## 4. Giai đoạn 19 — Cận lâm sàng khép kín: xét nghiệm, chẩn đoán hình ảnh, giải phẫu bệnh và ngân hàng máu

Giai đoạn 19 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn
19 là lớp nghiệp vụ cận lâm sàng bao quanh toàn bộ hành trình đã dựng ở
các giai đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ quản trị, điều
hành được, chứng minh được chất lượng, bền vững tài chính, đáng tin về
công nghệ, được quản trị có kiểm soát và phát triển có quy hoạch mà còn
giúp bác sĩ lâm sàng, khoa cận lâm sàng và ban giám đốc chứng minh được
mọi chỉ định đều truy vết tới đúng người bệnh, đúng mẫu, đúng phương
pháp, đúng người thực hiện, đúng người duyệt và đúng thời điểm trả kết
quả: chỉ định và tiếp nhận mẫu có định danh không nhầm lẫn, xét nghiệm
có kiểm soát chất lượng nội kiểm và ngoại kiểm, chẩn đoán hình ảnh và
thăm dò chức năng có an toàn bức xạ và đọc kết quả có trách nhiệm, giải
phẫu bệnh và ngân hàng máu có truy vết bệnh phẩm và đơn vị máu tới người
nhận, kết quả liên thông vào hồ sơ bệnh án điện tử và giám định bảo hiểm
y tế không nhập tay, thời gian trả kết quả và chất lượng cận lâm sàng
được đo bằng hồ sơ chứ không bằng khẩu hiệu. Thứ tự sáu bước dưới đây là
thứ tự phụ thuộc hồ sơ cận lâm sàng: chưa định danh đúng mẫu và người
bệnh thì chưa phân tích được, chưa kiểm soát chất lượng xét nghiệm thì
kết quả chưa đáng tin, chưa quản trị ảnh và bệnh phẩm thì kết quả chẩn
đoán hình ảnh và giải phẫu bệnh không truy vết được, chưa liên thông kết
quả vào hồ sơ bệnh án điện tử thì bác sĩ vẫn nhập tay, chưa đo thời gian
trả kết quả và bảo đảm độc lập thì chưa chứng minh được cận lâm sàng
đúng hẹn và an toàn. Đây là lộ trình phụ thuộc, không phải cam kết ngày
tháng; không hứa ngày kết nối máy xét nghiệm, ngày lưu trữ ảnh y tế vận
hành, ngày đạt mức chất lượng phòng xét nghiệm hay ngày trả kết quả
nhanh hơn nào khi chưa có cơ sở vận hành thật nghiệm thu, và không dùng
giai đoạn 19 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0,
hay dùng phiếu kết quả đẹp để che tồn đọng nghiệm thu của các giai đoạn
trước.

**Cổng vào giai đoạn 19 (điều kiện bắt đầu, thiếu một mục là chưa mở cận
lâm sàng khép kín):** ít nhất một cơ sở vận hành thật đã thoát giai đoạn
18 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn residual
dot-3249 và năm tuyên bố NO-GO dot-3250 được ghi nguyên văn vào hồ sơ cận
lâm sàng; bảng phạm vi P0, P1, P2 kèm trạng thái bằng chứng còn hiệu lực
cho từng nhóm chỉ định, từng phòng xét nghiệm, từng phương thức chẩn
đoán hình ảnh, từng loại bệnh phẩm và từng hoạt động ngân hàng máu; quy
chế chỉ định và truy vết mẫu, quy chế kiểm soát chất lượng xét nghiệm,
quy chế an toàn bức xạ và đọc kết quả chẩn đoán hình ảnh, quy chế giải
phẫu bệnh và truyền máu, quy chế liên thông và trả kết quả, quy chế đo
thời gian trả kết quả và bảo đảm độc lập cùng điều kiện dừng đã ký. Nếu
khách hàng là cơ sở công lập, hồ sơ giai đoạn 19 phải trung thực theo
Luật Đấu thầu 22/2023/QH15: không khai kết nối máy xét nghiệm, lưu trữ
ảnh y tế, mức chất lượng phòng xét nghiệm hay thời gian trả kết quả chưa
nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực cận
lâm sàng, không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 19 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 19.1 Chỉ định cận lâm sàng, tiếp nhận mẫu và người bệnh, định danh và truy vết mẫu | P0-3 danh mục chuẩn có hiệu lực theo thời gian làm lõi danh mục chỉ định, khoảng tham chiếu và giá dịch vụ, P0-8 phân quyền, nhật ký cho từng chỉ định, mẫu và lần bàn giao, P2-2 cảnh báo trùng xét nghiệm sau khi giai đoạn 3 thoát thật; mẫu VNPT HIS kết nối xét nghiệm và chẩn đoán hình ảnh, FPT eHospital hàng đợi thông minh cho lịch chụp và lấy mẫu, Epic danh sách công việc cá nhân cho hàng đợi mẫu, Bahmni và OpenMRS tìm kiếm toàn cục không mất ngữ cảnh người bệnh | Mỗi chỉ định có người bệnh, bác sĩ chỉ định, chẩn đoán, mức ưu tiên, thời điểm chỉ định và trạng thái truy vết được, mẫu có mã định danh duy nhất gắn người bệnh, loại mẫu, thời điểm lấy, người lấy và từng lần bàn giao, mẫu không đạt tiêu chí tiếp nhận ghi rõ lý do từ chối và chỉ định lấy lại chứ không phân tích lặng lẽ; chỉ định trùng, chỉ định ngoài danh mục được phê duyệt và chỉ định cho người bệnh không còn tại khoa có cảnh báo và quyết định của bác sĩ ghi nhật ký; số dòng ZZFAKE trong dữ liệu chỉ định và mẫu bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Nghị định 96/2023/NĐ-CP cùng Thông tư 32/2023/TT-BYT: chỉ định, biểu mẫu và hồ sơ cận lâm sàng đúng quy định, người thực hiện đúng phạm vi hành nghề; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: nhãn mẫu và màn hình hàng đợi chỉ hiện thông tin tối thiểu, dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm | Bệnh viện cấp danh mục chỉ định, quy chế tiếp nhận và từ chối mẫu, quy tắc ưu tiên cấp cứu và đầu mối khoa lâm sàng, cận lâm sàng; dừng tuyên bố truy vết mẫu qua hệ thống khi mẫu không mã định danh vẫn phân tích, mẫu nhầm người bệnh không có biên bản sự cố, chỉ định không bác sĩ vẫn thực hiện, hoặc dữ liệu chỉ định còn dòng ZZFAKE |
| 19.2 Xét nghiệm: phân tích, kiểm soát chất lượng nội kiểm và ngoại kiểm, duyệt trả kết quả và kết quả nguy kịch | P1-3 tích hợp xét nghiệm, chẩn đoán hình ảnh và lưu trữ ảnh y tế làm lõi kết nối máy phân tích sau khi giai đoạn 2 thoát thật, P0-8 nhật ký cho từng lần phân tích, kiểm soát chất lượng và duyệt kết quả, P1-8 thông báo thời gian thực cho kết quả nguy kịch chỉ bán khi đã chứng minh trực tiếp; mẫu VNPT HIS kết nối xét nghiệm, Viettel HIS quản lý vật tư và báo cáo tổng hợp cho hóa chất xét nghiệm, Epic cảnh báo có màu kèm chữ cho kết quả nguy kịch, Oracle Health xem và ghi trên cùng một màn hình cho duyệt kết quả | Mỗi kết quả xét nghiệm truy vết được tới mẫu, máy phân tích, phương pháp, hóa chất và lô hóa chất, người thực hiện, người duyệt, khoảng tham chiếu theo tuổi, giới và thời điểm trả kết quả, kết quả ngoài khoảng kiểm soát chất lượng nội kiểm vẫn ghi đúng trạng thái chứ không ghi đạt; chương trình ngoại kiểm có kỳ tham gia, kết quả đánh giá và hành động khắc phục khi không đạt, kết quả nguy kịch có thời điểm thông báo, người nhận thông báo và xác nhận đã nhận của bác sĩ điều trị; kết quả sửa sau duyệt giữ bản gốc, lý do sửa và người duyệt lại; số dòng ZZFAKE trong dữ liệu xét nghiệm bằng 0 | Quy định của Bộ Y tế về quản lý chất lượng xét nghiệm và tiêu chí đánh giá mức chất lượng phòng xét nghiệm y học còn hiệu lực, gồm Quyết định 2429/QĐ-BYT cùng văn bản sửa đổi, bổ sung: phòng xét nghiệm chỉ khai mức chất lượng đã được đánh giá, không tự khai đạt mức cao hơn bằng chứng; Nghị định 98/2021/NĐ-CP về quản lý trang thiết bị y tế và Luật Đo lường 04/2011/QH12: máy phân tích, hóa chất và phương tiện đo phải đủ điều kiện lưu hành, kiểm định và hiệu chuẩn đúng hạn; Luật Phòng, chống bệnh truyền nhiễm 03/2007/QH12: kết quả xét nghiệm bệnh truyền nhiễm thuộc diện báo cáo phải báo cáo đúng quy định, không giữ trong hệ thống nội bộ | Bệnh viện cấp danh mục xét nghiệm, khoảng tham chiếu, quy chế kiểm soát chất lượng, danh sách kết quả nguy kịch và đầu mối phòng xét nghiệm; dừng tuyên bố xét nghiệm qua hệ thống khi kiểm soát chất lượng không đạt vẫn trả kết quả như đạt, kết quả nguy kịch không xác nhận đã nhận vẫn ghi đã thông báo, kết quả sửa không giữ bản gốc, hoặc dữ liệu xét nghiệm còn dòng ZZFAKE |
| 19.3 Chẩn đoán hình ảnh và thăm dò chức năng: lịch thực hiện, an toàn bức xạ, đọc kết quả và lưu trữ ảnh y tế | P1-3 tích hợp chẩn đoán hình ảnh và lưu trữ ảnh y tế làm lõi lưu trữ và truy xuất ảnh sau khi giai đoạn 2 thoát thật, P1-1 đăng ký khám trực tuyến và hàng đợi thông minh cho lịch chụp, lịch thăm dò, P0-5 chữ ký số cho phiếu kết quả chẩn đoán hình ảnh; mẫu VNPT HIS kết nối chẩn đoán hình ảnh, FPT eHospital hàng đợi thông minh và kênh người bệnh, Epic danh sách công việc cá nhân cho ảnh chờ đọc, Oracle Health dữ liệu hợp nhất cho ảnh và kết quả đa cơ sở | Mỗi lượt chụp, thăm dò có chỉ định, chống chỉ định đã sàng lọc, kỹ thuật viên thực hiện, thông số kỹ thuật, liều bức xạ khi áp dụng và trạng thái ảnh truy vết được, ảnh chưa đọc, đọc sơ bộ và đọc chính thức ghi đúng trạng thái chứ không ghi đã có kết quả; phiếu kết quả có bác sĩ đọc, thời điểm đọc, chữ ký xác nhận và liên kết tới ảnh gốc truy xuất được, kết quả bổ sung sau đọc chính thức giữ bản gốc và lý do bổ sung; ảnh mất, ảnh nhầm người bệnh và thiết bị dừng hoạt động có biên bản sự cố và phương án chụp lại hoặc chuyển tuyến; số dòng ZZFAKE trong dữ liệu chẩn đoán hình ảnh bằng 0 | Luật Năng lượng nguyên tử 18/2008/QH12 và quy định an toàn bức xạ còn hiệu lực: cơ sở, thiết bị và nhân viên bức xạ phải đủ điều kiện, liều chiếu và bảo vệ người bệnh, nhân viên đúng quy định, không khai an toàn bức xạ khi chưa có giấy phép và kiểm xạ còn hạn; Nghị định 98/2021/NĐ-CP về quản lý trang thiết bị y tế: thiết bị chẩn đoán hình ảnh chưa đủ điều kiện lưu hành hoặc hết hạn kiểm định không dùng như đã đủ điều kiện; Luật Khám bệnh, chữa bệnh 15/2023/QH15: bác sĩ đọc kết quả đúng phạm vi hành nghề và chịu trách nhiệm chuyên môn về kết luận | Bệnh viện cấp danh mục kỹ thuật chẩn đoán hình ảnh và thăm dò chức năng, quy chế an toàn bức xạ, quy trình đọc và trả kết quả, đầu mối khoa chẩn đoán hình ảnh; dừng tuyên bố chẩn đoán hình ảnh qua hệ thống khi ảnh nhầm người bệnh vẫn trả kết quả, thiết bị hết hạn kiểm định, kiểm xạ vẫn chụp như đạt, phiếu kết quả không bác sĩ đọc vẫn ghi đã duyệt, hoặc dữ liệu ảnh còn dòng ZZFAKE |
| 19.4 Giải phẫu bệnh, tế bào học và ngân hàng máu, truyền máu | P0-8 phân quyền, nhật ký cho từng bệnh phẩm, khối nến, tiêu bản và đơn vị máu, P1-4 quản lý dược và vật tư sâu cho tồn kho chế phẩm máu theo nhóm, hạn dùng sau khi giai đoạn 2 thoát thật, P0-3 danh mục chuẩn cho mã bệnh phẩm và chế phẩm máu; mẫu Viettel HIS quản lý vật tư và báo cáo tổng hợp, VNPT HIS báo cáo thống kê theo mô hình cơ sở, Epic danh sách công việc cá nhân cho bệnh phẩm chờ đọc và máu chờ cấp phát, Bahmni và OpenMRS thành phần dùng chung thống nhất cho truy vết | Mỗi bệnh phẩm truy vết được từ người bệnh, vị trí lấy, người lấy, thời điểm nhận, quá trình xử lý, khối nến, tiêu bản, bác sĩ đọc và kết luận, bệnh phẩm không đủ điều kiện ghi rõ lý do và yêu cầu lấy lại chứ không kết luận lặng lẽ; mỗi đơn vị máu và chế phẩm máu truy vết được từ nguồn hiến hoặc nguồn cấp, nhóm máu, xét nghiệm sàng lọc, hạn dùng, điều kiện bảo quản, người cấp phát, người nhận và phản ứng truyền máu nếu có, máu hết hạn hoặc không đạt sàng lọc vẫn ghi đúng trạng thái chứ không ghi sẵn sàng cấp phát; đối chiếu chéo nhóm máu trước truyền có hai người kiểm tra ghi nhật ký; số dòng ZZFAKE trong dữ liệu giải phẫu bệnh và ngân hàng máu bằng 0 | Thông tư 26/2013/TT-BYT cùng văn bản sửa đổi, bổ sung còn hiệu lực về hoạt động truyền máu: tuyển chọn người hiến, xét nghiệm sàng lọc, bảo quản, cấp phát và theo dõi phản ứng truyền máu đúng quy định, không cấp phát máu chưa đủ điều kiện sàng lọc như đã đủ điều kiện; Luật Khám bệnh, chữa bệnh 15/2023/QH15 và quy định chuyên môn giải phẫu bệnh còn hiệu lực: kết luận giải phẫu bệnh do người đúng phạm vi hành nghề ký, bệnh phẩm lưu trữ và hủy đúng quy trình; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: thông tin người hiến máu và người nhận máu chỉ dùng đúng mục đích, quyền tối thiểu | Bệnh viện cấp quy chế giải phẫu bệnh, quy chế truyền máu, danh mục chế phẩm máu, nguồn cấp máu và đầu mối giải phẫu bệnh, ngân hàng máu; dừng tuyên bố giải phẫu bệnh, truyền máu qua hệ thống khi bệnh phẩm nhầm người bệnh vẫn kết luận, máu hết hạn hoặc chưa sàng lọc vẫn cấp phát, phản ứng truyền máu không ghi nhật ký và báo cáo, hoặc dữ liệu bệnh phẩm và máu còn dòng ZZFAKE |
| 19.5 Liên thông kết quả vào hồ sơ bệnh án điện tử, bảo hiểm y tế, trả kết quả cho người bệnh và hội chẩn | P0-4 xuất dữ liệu giám định bảo hiểm y tế dạng XML và P0-5 chữ ký số hồ sơ bệnh án điện tử làm lõi liên thông có giá trị pháp lý, P1-2 ứng dụng cho người bệnh tra cứu kết quả sau khi giai đoạn 2 thoát thật, P1-7 giao diện lập trình ứng dụng mở cho hệ thống cận lâm sàng vệ tinh, P2-3 liên thông hồ sơ sức khỏe điện tử sau khi giai đoạn 3 thoát thật; mẫu VNPT HIS bệnh án điện tử và báo cáo thống kê bảo hiểm y tế, FPT eHospital kênh người bệnh và chữ ký số, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, Epic hồ sơ hợp nhất trên cùng người bệnh | Mỗi kết quả đã duyệt xuất hiện trong hồ sơ bệnh án điện tử của đúng người bệnh, đúng lượt khám hoặc đợt điều trị mà không nhập tay, kết quả chưa duyệt không hiện như kết quả chính thức cho người bệnh và bác sĩ ngoài khoa cận lâm sàng; dữ liệu chi phí cận lâm sàng gửi giám định bảo hiểm y tế đối chiếu được tới chỉ định, kết quả và giá dịch vụ, lỗi giám định tra cứu được tới từng hồ sơ; người bệnh tra cứu kết quả của chính mình sau xác thực, kết quả nhạy cảm có quy chế tư vấn kèm theo chứ không trả lặng lẽ qua ứng dụng; số dòng ZZFAKE trong dữ liệu liên thông kết quả bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT và Thông tư 33/2025/TT-BYT: kết quả cận lâm sàng trong hồ sơ bệnh án điện tử đúng biểu mẫu, ký xác nhận và lưu trữ đúng hạn theo loại hồ sơ; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT cùng văn bản sửa đổi về định dạng XML: sai danh mục, sai giá hoặc thiếu kết quả kèm chỉ định dẫn tới xuất toán; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Luật Giao dịch điện tử 20/2023/QH15: trả kết quả qua kênh điện tử phải đúng người, chữ ký số kiểm tra được, chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép | Bệnh viện cấp quy chế trả kết quả, danh mục kết quả nhạy cảm cần tư vấn, chứng thư số thật và đầu mối bảo hiểm y tế, công nghệ thông tin; dừng tuyên bố liên thông kết quả qua hệ thống khi kết quả chưa duyệt đã trả người bệnh như chính thức, kết quả vào nhầm hồ sơ người bệnh không có biên bản khắc phục, dữ liệu giám định lệch chỉ định chưa giải trình vẫn gửi, hoặc dữ liệu liên thông còn dòng ZZFAKE |
| 19.6 Chất lượng cận lâm sàng, an toàn, đo lường thời gian trả kết quả và cải tiến | P1-5 báo cáo quản trị cho thời gian trả kết quả, tỷ lệ mẫu từ chối và tồn đọng đọc kết quả sau khi giai đoạn 2 thoát thật, P2-4 phân tích dữ liệu nâng cao cho dự báo tải cận lâm sàng sau khi giai đoạn 3 thoát thật, P0-7 sao lưu, phục hồi và giám sát vận hành cho hệ thống lưu trữ ảnh và kết quả; mẫu Oracle Health dữ liệu hợp nhất cho phân tích quản trị, Epic cảnh báo có màu kèm chữ và danh sách công việc cá nhân, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi chỉ số cận lâm sàng công bố kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải về thời gian từ chỉ định tới trả kết quả theo mức ưu tiên, tỷ lệ mẫu từ chối, tỷ lệ kết quả nguy kịch xác nhận đúng hạn, tỷ lệ ảnh đọc đúng hẹn và sự cố nhầm mẫu, nhầm ảnh, phản ứng truyền máu, chưa đo được thời gian trả kết quả hay mức cải thiện chất lượng nhờ hệ thống thì ghi chưa đo, không suy từ việc máy mới được kết nối; đánh giá chất lượng nội bộ, ngoại kiểm và bảo đảm độc lập có kiến nghị, chủ sở hữu, hạn khắc phục và kiểm tra lại, kiến nghị quá hạn vẫn ghi quá hạn chứ không ghi đã đóng; số dòng ZZFAKE trong dữ liệu chất lượng cận lâm sàng bằng 0 | Quy định quản lý chất lượng xét nghiệm, tiêu chí mức chất lượng phòng xét nghiệm và quy định hoạt động truyền máu còn hiệu lực: chỉ số chất lượng và mức chất lượng chỉ khai theo bằng chứng đánh giá, không khai đạt chuẩn cận lâm sàng khi chưa được đánh giá; Luật Đấu thầu 22/2023/QH15: không khai thời gian trả kết quả, công suất máy hay mức chất lượng chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14: sao lưu, phục hồi và bảo vệ dữ liệu ảnh, kết quả cận lâm sàng đúng cấp độ đã quyết định | Bệnh viện cấp bộ chỉ số chất lượng cận lâm sàng, kế hoạch đánh giá nội bộ và ngoại kiểm, bảo đảm độc lập và đầu mối quản lý chất lượng, cận lâm sàng; dừng mở rộng cận lâm sàng khi chỉ số không rõ định nghĩa và mẫu số, sự cố nhầm mẫu hoặc nhầm ảnh lặp lại không hành động khắc phục, kiến nghị chất lượng quá hạn vẫn ghi đã đóng, hoặc tranh chấp kết quả với người bệnh chưa xử lý vẫn tuyên bố cận lâm sàng an toàn |

- Giai đoạn 19 không tạo quyền tuyên bố mới: danh mục chỉ định không
  thành cam kết chỉ định đúng, kết nối máy xét nghiệm không thành cam
  kết kết quả chính xác, lưu trữ ảnh y tế không thành cam kết chẩn đoán
  đúng, sổ ngân hàng máu không thành cam kết luôn đủ máu an toàn, liên
  thông kết quả không thành cam kết bảo hiểm y tế thanh toán mọi chi
  phí, một kỳ thời gian trả kết quả nhanh không thành cam kết mọi kết
  quả đều đúng hẹn.
- Điều kiện thoát giai đoạn: chỉ định cận lâm sàng, tiếp nhận mẫu và
  người bệnh, định danh và truy vết mẫu, xét nghiệm từ phân tích, kiểm
  soát chất lượng nội kiểm và ngoại kiểm, duyệt trả kết quả đến kết quả
  nguy kịch, chẩn đoán hình ảnh và thăm dò chức năng từ lịch thực hiện,
  an toàn bức xạ, đọc kết quả đến lưu trữ ảnh y tế, giải phẫu bệnh, tế
  bào học và ngân hàng máu, truyền máu, liên thông kết quả vào hồ sơ
  bệnh án điện tử, bảo hiểm y tế, trả kết quả cho người bệnh và hội chẩn,
  chất lượng cận lâm sàng, an toàn, đo lường thời gian trả kết quả và
  cải tiến đều đã dùng thật tại ít nhất một cơ sở vận hành thật hoặc ghi
  rõ mục chưa đạt kèm lý do được hai bên ký; residual dot-3249 liên quan
  tới tuyên bố cận lâm sàng đã đóng bằng bằng chứng trực tiếp hoặc tuyên
  bố tương ứng vẫn bị khóa theo NO-GO dot-3250. Thiếu một điều kiện này
  thì giai đoạn 19 chưa thoát, dù pilot trình diễn ghi 99+1+0 và ma trận
  rà soát ghi 461/461 mục.

## 5. Tiêu chí hoàn thành đo được (DOD)

Các ngưỡng dưới đây là mục tiêu nội bộ để nghiệm thu, không phải số liệu
thị trường. Ngưỡng nào chưa đo được trên dữ liệu thật thì ghi “chưa đo”,
không suy từ dữ liệu trình diễn hay dòng ZZFAKE.

- **Cổng vào giai đoạn 19:** đủ 100% mục cổng vào có văn bản hoặc bằng
  chứng; thiếu một mục thì chưa mở cận lâm sàng khép kín.
- **Định danh và truy vết:** 100% mẫu, bệnh phẩm, ảnh và đơn vị máu trong
  kỳ nghiệm thu truy vết được tới đúng người bệnh và chỉ định; mẫu không
  đạt tiêu chí tiếp nhận vẫn ghi lý do từ chối chứ không ghi đã phân
  tích.
- **Kiểm soát chất lượng xét nghiệm:** kỳ kiểm soát chất lượng nội kiểm
  không đạt vẫn ghi đúng trạng thái chứ không ghi đạt; kết quả nguy kịch
  chưa xác nhận đã nhận vẫn ghi chưa xác nhận chứ không ghi đã thông báo.
- **Chẩn đoán hình ảnh và giải phẫu bệnh:** ảnh chưa đọc, đọc sơ bộ và
  đọc chính thức ghi đúng trạng thái; bệnh phẩm không đủ điều kiện vẫn
  ghi lý do chứ không ghi kết luận; thiết bị hết hạn kiểm định, kiểm xạ
  vẫn ghi quá hạn chứ không ghi đạt.
- **Ngân hàng máu:** máu hết hạn hoặc chưa đạt sàng lọc vẫn ghi đúng
  trạng thái chứ không ghi sẵn sàng cấp phát; phản ứng truyền máu có
  nhật ký và báo cáo đầy đủ trong kỳ nghiệm thu.
- **Liên thông và trả kết quả:** kết quả chưa duyệt không trả người bệnh
  như kết quả chính thức; dữ liệu giám định bảo hiểm y tế đối chiếu được
  100% tới chỉ định và kết quả trong kỳ mẫu nghiệm thu hai bên ký.
- **Đo lường:** chưa đo được thời gian trả kết quả, tỷ lệ mẫu từ chối hay
  mức cải thiện chất lượng nhờ hệ thống thì ghi chưa đo, không suy từ
  việc máy mới được kết nối.
- **Cổng ra giai đoạn 19:** điều kiện thoát ở mục 4 đạt bằng biên bản
  nghiệm thu tại cơ sở vận hành thật; pilot 99+1+0 và ma trận 461/461 mục
  không thay được điều kiện nào.

## 6. Rủi ro pháp lý tại Việt Nam

- **Chỉ định, mẫu và kết quả cận lâm sàng:** Luật Khám bệnh, chữa bệnh
  15/2023/QH15, Nghị định 96/2023/NĐ-CP và Thông tư 32/2023/TT-BYT: chỉ
  định, biểu mẫu, phạm vi hành nghề và hồ sơ cận lâm sàng đúng quy định;
  kết quả do người không đúng phạm vi hành nghề ký làm hồ sơ mất giá trị
  chuyên môn và pháp lý.
- **Chất lượng xét nghiệm:** quy định quản lý chất lượng xét nghiệm và
  tiêu chí đánh giá mức chất lượng phòng xét nghiệm y học còn hiệu lực,
  gồm Quyết định 2429/QĐ-BYT cùng văn bản sửa đổi, bổ sung: không khai
  mức chất lượng phòng xét nghiệm cao hơn bằng chứng đánh giá, không trả
  kết quả khi kiểm soát chất lượng không đạt như kết quả đạt.
- **Trang thiết bị, hóa chất và đo lường:** Nghị định 98/2021/NĐ-CP về
  quản lý trang thiết bị y tế và Luật Đo lường 04/2011/QH12: máy phân
  tích, thiết bị chẩn đoán hình ảnh, hóa chất và phương tiện đo phải đủ
  điều kiện lưu hành, kiểm định, hiệu chuẩn đúng hạn.
- **An toàn bức xạ:** Luật Năng lượng nguyên tử 18/2008/QH12 và quy định
  an toàn bức xạ còn hiệu lực: giấy phép, kiểm xạ, liều chiếu và bảo vệ
  người bệnh, nhân viên bức xạ đúng quy định.
- **Truyền máu và giải phẫu bệnh:** Thông tư 26/2013/TT-BYT cùng văn bản
  sửa đổi, bổ sung còn hiệu lực về hoạt động truyền máu và quy định
  chuyên môn giải phẫu bệnh còn hiệu lực: sàng lọc, bảo quản, cấp phát
  máu và lưu trữ, hủy bệnh phẩm đúng quy trình, không cấp phát máu chưa
  đủ điều kiện như đã đủ điều kiện.
- **Bệnh truyền nhiễm và báo cáo:** Luật Phòng, chống bệnh truyền nhiễm
  03/2007/QH12: kết quả xét nghiệm thuộc diện báo cáo phải báo cáo đúng
  quy định và đúng thời hạn.
- **Hồ sơ bệnh án điện tử và chữ ký số:** Luật Khám bệnh, chữa bệnh
  15/2023/QH15 Điều 10 và Điều 69, Thông tư 13/2025/TT-BYT, Thông tư
  33/2025/TT-BYT và Luật Giao dịch điện tử 20/2023/QH15: kết quả trong hồ
  sơ bệnh án điện tử đúng biểu mẫu, ký xác nhận, lưu trữ đúng hạn, chữ ký
  số kiểm tra được sau bàn giao.
- **Bảo hiểm y tế:** Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định
  188/2025/NĐ-CP và Quyết định 130/QĐ-BYT cùng văn bản sửa đổi về định
  dạng XML: sai danh mục chỉ định, sai giá hoặc thiếu kết quả kèm theo
  dẫn tới xuất toán chi phí cận lâm sàng.
- **Dữ liệu cá nhân và an toàn thông tin:** Luật Bảo vệ dữ liệu cá nhân
  91/2025/QH15, Nghị định 356/2025/NĐ-CP, Luật An toàn thông tin mạng
  86/2015/QH13 và Luật An ninh mạng 24/2018/QH14: dữ liệu kết quả, ảnh y
  tế, người hiến máu là dữ liệu cá nhân nhạy cảm, phân quyền tối thiểu,
  trả kết quả đúng người, sao lưu và phục hồi diễn tập thật.
- **Đấu thầu và chào hàng:** Luật Đấu thầu 22/2023/QH15: không khai kết
  nối máy xét nghiệm, lưu trữ ảnh y tế, mức chất lượng phòng xét nghiệm,
  thời gian trả kết quả hay năng lực cận lâm sàng chưa nghiệm thu như đã
  vận hành, không khai số pilot 99+1+0 thành năng lực cận lâm sàng, không
  khai residual chưa đóng thành tính năng đã có, không khai danh mục chỉ
  định hay quy chế cận lâm sàng chưa đối chiếu thành năng lực đã chứng
  minh.

## 7. Mô hình kinh doanh gợi ý và điều kiện tiên quyết

Giai đoạn 19 không thêm nhóm tính năng mới ngoài P0, P1 và P2 đã định
nghĩa trong `docs/planning-kinh-doanh-dot3102.md` mục 4: gói thí điểm gồm
toàn bộ P0 (P0-1 đến P0-10), gói mở rộng gồm P1 sau khi giai đoạn 1 thoát
thật (P1-1 đến P1-8, trong đó P1-3 tích hợp xét nghiệm, chẩn đoán hình
ảnh và lưu trữ ảnh y tế là lõi cận lâm sàng), gói trưởng thành gồm P2 sau
khi giai đoạn 2 thoát thật (P2-1 đến P2-5, trong đó P2-2 cảnh báo trùng
xét nghiệm và P2-4 phân tích dữ liệu nâng cao phục vụ chất lượng cận lâm
sàng). Không dùng giai đoạn 19 để hứa kèm tính năng P1 hoặc P2 trong phạm
vi hợp đồng P0, không hứa ngày kết nối máy, ngày đạt mức chất lượng
phòng xét nghiệm hay ngày trả kết quả nhanh hơn khi chưa có cơ sở vận
hành thật nghiệm thu. Điều kiện tiên quyết thương mại: bệnh viện cấp
danh mục chỉ định và khoảng tham chiếu, quy chế kiểm soát chất lượng, an
toàn bức xạ, truyền máu, trả kết quả, chứng thư số thật, đầu mối cận lâm
sàng và quản lý chất lượng; nhà cung cấp chỉ bán phạm vi đã nghiệm thu
theo từng bước 19.1 đến 19.6, phần chưa nghiệm thu ghi rõ là kế hoạch.

## 8. Phê duyệt của senior và việc tiếp theo

Tôi, với vai trò senior rà soát kế hoạch, **tự phê duyệt** bản kế hoạch
giai đoạn 19 này làm cơ sở xếp ưu tiên kinh doanh tiếp theo cho cổng quản
trị bệnh viện:

- Phê duyệt đồng bộ dot-3253: số pilot vẫn là 99+1+0 với vòng 11 PASS*
  còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo thời
  gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3249 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp
  sáu chặng đồng thời NO-GO năm tuyên bố theo dot-3250, rà soát ZZFAKE
  dot-3251 chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 19 (19.1
  đến 19.6) cùng cổng vào và cổng ra ở mục 4 là lớp cận lâm sàng khép kín
  bao quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel HIS, FPT eHospital,
  Epic, Oracle Health và Bahmni, không phải cam kết ngày kết nối máy xét
  nghiệm, ngày đạt mức chất lượng phòng xét nghiệm hay ngày vận hành
  thật và không mở khóa tuyên bố nào khi residual tương ứng chưa đóng.
- Việc tiếp theo thuộc parent: rà soát nhánh `dot-3253-business-planning`,
  quyết định hợp nhất tài liệu giai đoạn 19 và dòng chỉ mục đồng bộ trong
  `docs/planning-kinh-doanh-dot3102.md`; không chuyển sang cổng tiếp theo
  khi người dùng chưa đồng ý, không bật thêm dịch vụ ngoài phạm vi một
  cổng để làm đẹp bằng chứng.
