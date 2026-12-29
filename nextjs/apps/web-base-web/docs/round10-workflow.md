# Quy trình vòng 10 — web-base-web (Base Web)

- **Lập:** 2026-12-30, slice 6/6 vòng 10, dot-3404, nhánh
  `dot-3404-baseweb-round10-matrix`, cây làm việc riêng, từ nền
  V2.2 `6596f506d` (đã gồm vòng 9 dot-3394 đến dot-3399). Slice
  này chỉ chạm tài liệu: tạo tài liệu vòng 10 này và cập nhật
  `docs/review100-matrix.md`. Không sửa chức năng, không tự hợp
  nhất, không tự đẩy mã, không xóa Web MVC, không đụng cây HO71.
- **Vị trí của vòng 10:** vòng 10 là review round tiếp theo tiến
  tới 100 vòng review thật đối chiếu Web MVC gốc, sau vòng 9 đã
  hợp nhất vào nền `6596f506d`. Vòng 10 không phải vòng cuối và
  không tự nó mở cổng xóa Web MVC.
- **Trọng tâm trực tiếp của vòng 10:** đóng hai mục chưa đạt của
  đợt kiểm tra trực tiếp L1 vòng 9 (LC-002 PARTIAL, LC-010 FAIL,
  chi tiết ở mục dưới), rồi kiểm lại toàn bộ L1 để có bằng chứng
  vòng 10. Tới khi có bằng chứng vòng 10 và parent kiểm chứng,
  không mục nào được nâng lên PASS live: PASS live vẫn **0/112**.
- **Quy trình bắt buộc sáu bước, áp dụng cho mọi việc:**
  Planning → Review → Development → Testing → Review → Publishing.
  Không bước nào được bỏ qua vì việc nhỏ; việc nhỏ thì ghi ngắn,
  nhưng vẫn đủ sáu bước và vẫn có bằng chứng kiểm chứng.
- **Mục tiêu cuối của cổng này:** đủ 100 vòng review thật đối chiếu
  Web MVC gốc, ma trận hiệu lực đạt 100% ở trạng thái đã kiểm tra
  trực tiếp, rồi **parent** mới xóa Web MVC của Base Web, để lại
  API và cổng Next.js. Worker tuyệt đối không tự xóa Web MVC.

## Kết quả L1 vòng 9 và ma trận hiện tại

Đợt L1 vòng 9 kiểm tra 10 mục đầu theo `docs/livecheck112-plan.md`
(đăng nhập, phiên, trang chủ và từ điển khách). Kết quả ghi lại
nguyên trạng, không suy diễn nguyên nhân khi chưa có báo cáo bằng
chứng kèm theo trong slice tài liệu này:

| Kết quả L1 vòng 9 | Mục | Nội dung |
| --- | --- | --- |
| PASS 8/10 | LC-001, LC-003, LC-004, LC-005, LC-006, LC-007, LC-008, LC-009 | Tám mục đạt trong lượt kiểm tra vòng 9 |
| PARTIAL | LC-002 | Mục 2 `Login/CheckLogin`: đạt một phần, chưa đóng |
| FAIL | LC-010 | Mục 13 `ClientsData/GetClientsDataJson`: chưa đạt, phải sửa và kiểm lại |

Cách ghi vào ma trận, giữ tách bạch ba loại số:

| Chỉ số | Giá trị hiện tại |
| --- | --- |
| Mẫu số lịch sử | 131 mục (PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18) |
| Mẫu số hiệu lực | **112** mục (131 trừ 18 mục chết hoặc cấm gọi, trừ 1 mục MISSING theo quyết định không lộ khóa phiên) |
| Kết quả trên mẫu số hiệu lực | **PASS-code 112/112** giữ nguyên, PARTIAL 0 ở tầng mã nguồn |
| Kiểm tra trực tiếp | L1 vòng 9 PASS 8/10, PARTIAL LC-002, FAIL LC-010; chưa nâng PASS live khi chưa có bằng chứng vòng 10, PASS live **0/112** |
| Cổng xóa Web MVC | Chưa mở: cần bằng chứng trực tiếp vòng 10 cho L1, kiểm tra trực tiếp đủ 112 mục, đủ 100 vòng review thật và parent kiểm chứng xong mới xóa |

PASS-code 112/112 là trạng thái tầng mã nguồn và không đổi ở vòng
10 slice này; kết quả L1 vòng 9 nằm ở sổ kiểm tra trực tiếp riêng.
Tám mục PASS của L1 vòng 9 chưa thành PASS live, vì LC-002 và
LC-010 chưa đóng và chưa có lượt kiểm lại vòng 10 xác nhận toàn bộ
L1 cùng lúc sau khi sửa. Báo cáo không gộp số mục của ma trận
(112/112 mục), số vòng review trên mục tiêu 100 vòng (vòng 10 đang
chạy, chưa tính là đã đạt) và kết quả đợt L1 (8/10) thành một số.

## Sáu bước bắt buộc

### 1. Planning (lập kế hoạch)

- Đọc ma trận hiện tại và kết quả L1 vòng 9, xác định việc còn
  thiếu bằng chứng theo thứ tự: LC-010 FAIL sửa trước, LC-002
  PARTIAL đóng tiếp, rồi kiểm lại toàn bộ 10 mục L1 trong vòng 10.
  Một cổng làm xong trọn vẹn mới chuyển cổng kế tiếp.
- Trước khi sửa, controller gắn báo cáo bằng chứng của web-checker
  vòng 9 cho LC-002 và LC-010 (thời gian, mã HTTP, ảnh chụp, bước
  tái hiện) vào nhiệm vụ sửa; slice sửa không tự đoán nguyên nhân
  và không sửa mò khi chưa có bằng chứng tái hiện.
- Trước khi thiết kế giao diện, luồng thao tác hoặc trải nghiệm,
  phải nghiên cứu ứng dụng tương tự cùng lĩnh vực hệ thống thông
  tin bệnh viện và hồ sơ bệnh án điện tử, rồi thiết kế theo chuẩn
  đó; giao diện đơn giản, sơ sài là không đạt, tài liệu kế hoạch
  không thay thế được giao diện nhìn thấy được.
- Màu sắc giữ xanh biển và trắng trong, trang trọng, nghiêm túc;
  mọi nội dung tiếng Việt hiển thị phải đủ dấu.
- Kế hoạch ghi rõ phạm vi được phép sửa, nhánh riêng, cây làm
  việc riêng, tiêu chí hoàn thành đo được và cách kiểm chứng
  từng tiêu chí. Quyết định tự quyết phải ghi kèm căn cứ để đọc
  lại được; chỉ quyết định thật mới, rủi ro cao hoặc thuộc cổng
  an toàn mới trình người dùng, không hỏi lại điều đã có lệnh.

### 2. Review (rà soát kế hoạch)

- Vai senior tự rà soát và tự phê duyệt thiết kế giao diện, luồng
  thao tác và phạm vi kỹ thuật trước khi viết mã, ghi lại quyết
  định phê duyệt trong tài liệu của vòng.
- Controller kiểm tra chồng chéo giữa các slice trước khi giao:
  không hai slice cùng sửa một vùng tệp, không giao trùng việc,
  không giao sai việc. Tài nguyên dùng chung như bản dựng, đăng
  nhập kiểm tra và dữ liệu trình diễn phải xếp hàng, không chạy
  đồng thời tranh nhau; lượt kiểm lại L1 chỉ một lượt đăng nhập
  kiểm tra tại một thời điểm.

### 3. Development (phát triển)

- Mỗi worker chỉ làm đúng slice được giao, trên nhánh và cây làm
  việc riêng của mình, trong phạm vi đường dẫn đã chốt; worker
  không tự hợp nhất, không tự đẩy mã, không ghi quyết định nhân
  danh parent.
- Sửa LC-010 và LC-002 phải nối dữ liệu thật đầu cuối, không nút
  giả, không dữ liệu giả không đánh dấu; dữ liệu giả chỉ dùng khi
  đánh dấu rõ, đảo ngược được, và dữ liệu thật để dành môi trường
  thật. Không nới lỏng tiêu chí kiểm tra để cho mục đạt.
- Không đoán đường dẫn, không trình bản dựng dở thành hoàn
  thành, không sửa mã do người dùng tự thay đổi.

### 4. Testing (kiểm thử)

- Kiểm thử đơn vị khóa hành vi và tài liệu của slice; kiểm thử
  targeted phải xanh trước khi báo hoàn thành, kiểm chứng đỏ thì
  tiếp tục sửa, không tuyên bố xong trên kết quả đỏ.
- Một bản dựng tại một thời điểm, qua cổng bộ nhớ đã chốt; không
  ép dựng dưới cổng bộ nhớ. Trước khi báo bản dựng, kiểm tra dấu
  xung đột hợp nhất còn sót, cân bằng ngoặc trong tệp kiểu dáng
  và chú thích đóng sớm; lỗi dựng phải sửa ngay trong vòng.
- Đăng nhập trình diễn tối đa một lần mỗi cổng, kiểm tra trước
  rằng mã gửi đúng giá trị băm đã tính; sai một lần là dừng và
  điều tra, không thử lại, không tự mở khóa tài khoản. Dùng
  `http://127.0.0.1:5208` cho SSO, không dùng tên máy chủ cục bộ
  khác cho SSO vì cookie gắn theo máy chủ.
- Kiểm tra trực tiếp mặc định không ghi: biểu mẫu thăm dò phải
  làm một trường không hợp lệ trước khi bấm lưu, kể cả bỏ tích
  hộp kiểm đã tích sẵn, không đệm khoảng trắng vào mã thật; chỉ
  ghi trên hàng giả đánh dấu rõ và đảo ngược được, đếm bản ghi
  trước và sau, công khai ngay mọi lần ghi ngoài ý muốn kèm cách
  dọn.
- Lượt kiểm lại L1 vòng 10 chạy đủ 10 mục LC-001 đến LC-010 trên
  máy tính và điện thoại, kèm ảnh chụp sau đăng nhập, kiểm tra
  phiên không hết hạn sớm và số lần ghi bằng 0 ngoài hàng giả.
  Slice tài liệu này không chạy kiểm lại thay web-checker và không
  ghi kết quả vòng 10 khi chưa có bằng chứng.

### 5. Review (rà soát sau kiểm thử)

- Đối chiếu kết quả với Web MVC gốc về chức năng, nghiệp vụ,
  giao diện, tài sản giao diện và phiên đăng nhập không hết hạn
  sớm; kiểm tra cả màn hình máy tính và điện thoại, ảnh chụp sau
  đăng nhập cho phần giao diện.
- LC-002 hoặc LC-010 còn hỏng thì giữ nguyên PARTIAL hoặc FAIL ở
  sổ kiểm tra trực tiếp, sửa tiếp và kiểm lại họ chứa lỗi trước
  khi tính vòng tiếp theo; không đếm vòng hình thức và không nâng
  PASS live cho tám mục còn lại trong khi L1 chưa đạt trọn.
- Chỉ nâng một mục lên PASS live khi bằng chứng trực tiếp vòng 10
  của mục đó đủ theo tiêu chí trong kế hoạch kiểm tra trực tiếp
  và parent kiểm chứng xong; kết quả vòng 9 một mình chưa đủ để
  nâng, nên tại thời điểm lập tài liệu này PASS live vẫn 0/112.
- Báo cáo trung thực phần đạt, phần chưa chứng minh và phần bị
  chặn kèm lý do; kết quả kiểm thử targeted hoặc bản dựng xanh
  không tự chứng minh hành vi trực tiếp.

### 6. Publishing (phát hành)

- Chỉ parent kiểm chứng, hợp nhất vào V2.2, đẩy mã và xác minh
  đầu xa, rồi xóa nhánh và cây làm việc đã hợp nhất. Worker dừng
  ở báo cáo kèm mã băm nhánh của mình.
- Sau khi hợp nhất, mở vòng kế tiếp ngay trong cùng lượt làm
  việc, không để việc chờ trong im lặng. Khi hết việc làm được,
  lập kế hoạch và nghiên cứu tính năng, ứng dụng tương tự hướng
  tới sản phẩm bán được, đồng thời nói rõ mục còn lại và lý do.
- Chỉ khi đủ 100 vòng review thật, ma trận hiệu lực vẫn 112/112
  ở trạng thái đã kiểm tra trực tiếp và parent kiểm chứng xong,
  parent mới xóa Web MVC của Base Web; thiếu vòng hoặc thiếu
  bằng chứng thì ghi rõ số vòng đã đạt và phần còn thiếu.

## Phân công vòng 10

Controller giữ ma trận phân công việc, nhánh, cây làm việc và phạm
vi đường dẫn của từng slice, kiểm tra chồng chéo trước khi giao và
dừng hoặc giao lại ngay slice nào ra ngoài phạm vi. Số lượng agent
song song là tối đa an toàn mà controller giữ được không chồng
chéo và hợp nhất được, đồng thời bị chặn bởi hàng đợi hợp nhất,
dung lượng đĩa và bộ nhớ; không mở nhánh mới khi hàng đợi hợp nhất
đang phình.

| Vai | Nhánh | Phạm vi |
| --- | --- | --- |
| Web-checker | — | Một agent riêng, liên tục mở web thật kiểm tra mục và tài sản, chức năng, nghiệp vụ, giao diện và phiên không hết hạn sớm, đối chiếu Web MVC gốc; vòng 10 kiểm lại toàn bộ L1 sau khi LC-002 và LC-010 đã sửa, kèm bằng chứng từng mục |
| Slice sửa LC-010 | Theo ma trận controller | Sửa `ClientsData/GetClientsDataJson` (mục 13) theo bằng chứng FAIL vòng 9, nhánh và cây làm việc riêng, không chạm vùng của slice khác |
| Slice đóng LC-002 | Theo ma trận controller | Đóng phần còn thiếu của `Login/CheckLogin` (mục 2) theo bằng chứng PARTIAL vòng 9, nhánh và cây làm việc riêng, giữ quy tắc đăng nhập tối đa một lần |
| Slice dữ liệu nền | `dot-3401-baseweb-metadatabase` | Phạm vi theo tên nhánh và ma trận controller, nhánh và cây làm việc riêng |
| Slice tên hiển thị có dấu | `dot-3402-baseweb-display-name-dau` | Tên hiển thị tiếng Việt đủ dấu, nhánh và cây làm việc riêng |
| Slice xanh biển họ F3 | `dot-3403-baseweb-ocean-f3` | Giao diện xanh biển và trắng trong cho họ trang F3, nhánh và cây làm việc riêng |
| Slice 6/6 tài liệu | `dot-3404-baseweb-round10-matrix` | Tài liệu vòng 10 này và cập nhật ma trận ghi kết quả L1 vòng 9, chỉ chạm tài liệu |

Tên nhánh của hai slice sửa LC-002 và LC-010 do controller chốt
trong ma trận phân công; tài liệu này không tự đoán tên nhánh khi
chưa thấy nhánh tại thời điểm lập. Web-checker không sửa mã của
slice khác; phát hiện lỗi thì báo kèm bằng chứng để controller
giao slice sửa, rồi kiểm lại. Kiểm tra trực tiếp tuân thủ quy tắc
không ghi, đăng nhập tối đa một lần và hàng giả đánh dấu rõ ở bước
Testing.

## Tiêu chí hoàn thành đo được của vòng 10 (DOD)

| # | Tiêu chí | Bằng chứng phải có | Trạng thái tại thời điểm lập tài liệu |
| ---: | --- | --- | --- |
| 1 | LC-010 hết FAIL: dữ liệu từ điển khách thật hiển thị đúng, bộ phân tích chặn dữ liệu sai định dạng, danh mục rỗng không lỗi | Kiểm thử targeted xanh, lượt kiểm lại trực tiếp vòng 10 đạt, ảnh máy tính và điện thoại | Chưa đạt, chờ slice sửa và kiểm lại |
| 2 | LC-002 hết PARTIAL: đăng nhập đúng một lần với giá trị băm đã kiểm tra, phiên và cookie đúng, không lộ khóa phiên, chuyển hướng đúng | Kiểm thử targeted xanh, lượt kiểm lại trực tiếp vòng 10 đạt, ghi rõ số lần đăng nhập bằng một | Chưa đạt, chờ slice đóng và kiểm lại |
| 3 | Kiểm lại toàn bộ L1 vòng 10 đạt 10/10, không mục nào hồi quy so với tám mục PASS vòng 9 | Bảng kết quả LC-001 đến LC-010 kèm thời gian, mã HTTP, ảnh máy tính và điện thoại, phiên không hết hạn sớm, số lần ghi bằng 0 ngoài hàng giả | Chưa đạt, chưa có bằng chứng vòng 10 |
| 4 | Ma trận giữ PASS-code 112/112 trên mẫu số hiệu lực 112; PASS live chỉ nâng sau bằng chứng vòng 10 và parent kiểm chứng | `docs/review100-matrix.md` ghi kết quả L1 vòng 9 và điều kiện nâng PASS live, không đổi trạng thái tầng mã nguồn | Đạt ở slice tài liệu này: PASS live vẫn 0/112 |
| 5 | Mọi nội dung tiếng Việt hiển thị đủ dấu, giao diện xanh biển và trắng trong, trang trọng | Quét thiếu dấu và ký tự lạ bằng 0 ngoài danh sách cho phép, ảnh chụp sau đăng nhập | Chờ các slice giao diện và web-checker xác nhận |
| 6 | Sáu bước đầy đủ cho từng slice, phân công không chồng chéo, mỗi worker một nhánh và một cây làm việc riêng | Tài liệu vòng, báo cáo từng slice kèm mã băm, controller xác nhận không chồng phạm vi | Đang chạy, slice tài liệu này đủ sáu bước |
| 7 | Chỉ parent hợp nhất, đẩy mã và xác minh đầu xa; worker không tự hợp nhất, không tự đẩy mã, không xóa Web MVC | Đầu xa đã xác minh sau khi parent hợp nhất, nhánh và cây đã hợp nhất được dọn an toàn | Chưa tới bước phát hành của vòng 10 |

Vòng 10 chỉ tính là đạt khi cả bảy tiêu chí trên có bằng chứng;
thiếu tiêu chí nào thì ghi rõ tiêu chí đó còn thiếu và mở vòng sửa
tiếp, không tuyên bố hoàn thành và không nâng PASS live.

## Tiêu chí kẹt và tự thay thế

- Vòng kiểm tra mười lăm phút chỉ kiểm tra agent hoặc việc nào đã
  dừng để kích hoạt lại; việc đang chạy thật thì để chạy tự động
  tới hoàn thành, không mở trùng.
- Ngoại lệ duy nhất: controller hoặc worker **không hoạt động
  quá 30 phút** thì coi là kẹt, dù trạng thái vẫn ghi đang chạy.
  Việc kẹt phải được báo ngay, đóng lại và thay bằng agent mới
  nhận đúng phạm vi còn dở, không để yên chờ và không mở trùng
  hai agent cùng một phạm vi.
- Khi thay thế, agent mới đọc lại tài liệu, ma trận và trạng thái
  cây làm việc của phạm vi được giao trước khi làm tiếp; phần đã
  có bằng chứng giữ nguyên, phần chưa chứng minh làm lại, không
  tuyên bố đạt thay cho agent cũ. Riêng lượt kiểm lại L1, agent
  thay thế không đăng nhập lại nếu lượt đăng nhập của vòng đã
  dùng, trừ khi controller xác nhận an toàn và ghi rõ căn cứ.
- Máy ảo khởi động lại hoặc dịch vụ lõi chết thì kiểm chứng trực
  tiếp trạng thái hồi phục trước khi báo lên hay xuống, không suy
  đoán nguyên nhân, và dọn cây làm việc đã hợp nhất, sạch như một
  phần của hồi phục.
