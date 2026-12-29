# Quy trình vòng 9 — web-base-web (Base Web)

- **Lập:** 2026-12-30, slice 6/6 vòng 9, dot-3399, từ nền V2.2
  `849ed8402`. Slice này chỉ ghi tài liệu ma trận và quy trình
  vòng 9, thêm kiểm thử khóa tài liệu và dọn cây làm việc đã hợp
  nhất, sạch; không sửa chức năng, không tự hợp nhất, không tự
  đẩy mã, không xóa Web MVC.
- **Vị trí của vòng 9:** vòng 9 là review round tiếp theo tiến tới
  100 vòng review thật đối chiếu Web MVC gốc, sau vòng 8 đã hợp
  nhất (dot-3388 đến dot-3393). Vòng 9 không phải vòng cuối và
  không tự nó mở cổng xóa Web MVC.
- **Trọng tâm trực tiếp của vòng 9:** đợt kiểm tra trực tiếp L1
  (đăng nhập, phiên, trang chủ và từ điển khách, 10 mục đầu theo
  `docs/livecheck112-plan.md`) đang chạy trong vòng này bởi
  web-checker và các slice liên quan. Tới khi có bằng chứng trực
  tiếp của L1 và parent kiểm chứng, không mục nào được tự nâng
  lên PASS live: PASS live vẫn **0/112**.
- **Quy trình bắt buộc sáu bước, áp dụng cho mọi việc:**
  Planning → Review → Development → Testing → Review → Publishing.
  Không bước nào được bỏ qua vì việc nhỏ; việc nhỏ thì ghi ngắn,
  nhưng vẫn đủ sáu bước và vẫn có bằng chứng kiểm chứng.
- **Mục tiêu cuối của cổng này:** đủ 100 vòng review thật đối chiếu
  Web MVC gốc, ma trận hiệu lực đạt 100% ở trạng thái đã kiểm tra
  trực tiếp, rồi **parent** mới xóa Web MVC của Base Web, để lại
  API và cổng Next.js. Worker tuyệt đối không tự xóa Web MVC.

## Ma trận hiện tại (đọc từ `docs/review100-matrix.md`)

Số dưới đây lấy nguyên từ ma trận tại nền `849ed8402`, slice này
không đổi trạng thái mục nào và không tự nâng kết quả nào:

| Chỉ số | Giá trị hiện tại |
| --- | --- |
| Mẫu số lịch sử | 131 mục (PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18) |
| Mẫu số hiệu lực | **112** mục (131 trừ 18 mục chết hoặc cấm gọi, trừ 1 mục MISSING theo quyết định không lộ khóa phiên) |
| Kết quả trên mẫu số hiệu lực | **PASS-code 112/112**, PARTIAL 0 |
| Kiểm tra trực tiếp | Đợt L1 đang chạy trong vòng 9; PASS hiện tại vẫn là PASS-code, chưa phải PASS trực tiếp, PASS live **0/112** |
| Cổng xóa Web MVC | Chưa mở: cần kiểm tra trực tiếp đủ 112 mục, đủ 100 vòng review thật và parent kiểm chứng xong mới xóa |

Báo cáo phải tách bạch ba loại số, không gộp lẫn: số mục của ma
trận (112/112 mục), số vòng review đã đạt trên mục tiêu 100 vòng
(vòng 9 là vòng đang chạy, chưa tính là đã đạt), và kết quả từng
đợt kiểm tra trực tiếp (L1 đang chạy, chưa có kết quả nâng trạng
thái). Đọc nhầm số mục thành số vòng là lỗi báo cáo đã xảy ra và
không được lặp lại.

## Sáu bước bắt buộc

### 1. Planning (lập kế hoạch)

- Đọc ma trận hiện tại, xác định mục còn thiếu bằng chứng và thứ
  tự ưu tiên; một cổng làm xong trọn vẹn mới chuyển cổng kế tiếp.
  Vòng 9 ưu tiên bằng chứng trực tiếp của đợt L1, vì phiên đăng
  nhập hỏng thì mọi họ trang sau đều vô nghĩa.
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
  đồng thời tranh nhau; riêng đợt L1 chỉ một lượt đăng nhập kiểm
  tra tại một thời điểm.

### 3. Development (phát triển)

- Mỗi worker chỉ làm đúng slice được giao, trên nhánh và cây làm
  việc riêng của mình, trong phạm vi đường dẫn đã chốt; worker
  không tự hợp nhất, không tự đẩy mã, không ghi quyết định nhân
  danh parent.
- Chức năng phải nối dữ liệu thật đầu cuối, không nút giả, không
  dữ liệu giả không đánh dấu; dữ liệu giả chỉ dùng khi đánh dấu
  rõ, đảo ngược được, và dữ liệu thật để dành môi trường thật.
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
- Đợt L1 đang chạy trong vòng 9 tuân thủ các quy tắc trên và tiêu
  chí riêng từng mục trong `docs/livecheck112-plan.md`; slice tài
  liệu này không chạy L1 thay web-checker và không ghi kết quả L1
  khi chưa có bằng chứng.

### 5. Review (rà soát sau kiểm thử)

- Đối chiếu kết quả với Web MVC gốc về chức năng, nghiệp vụ,
  giao diện, tài sản giao diện và phiên đăng nhập không hết hạn
  sớm; kiểm tra cả màn hình máy tính và điện thoại, ảnh chụp sau
  đăng nhập cho phần giao diện.
- Phát hiện lỗi thì sửa, kiểm lại vùng chứa lỗi và ghi delta thật
  vào ma trận trước khi tính vòng tiếp theo; không đếm vòng hình
  thức. Mục hỏng quay về PARTIAL hoặc MISSING trên mẫu số hiệu
  lực, cổng xóa Web MVC đóng lại tới khi sửa xong và kiểm lại.
- Chỉ nâng một mục lên PASS live khi bằng chứng trực tiếp của mục
  đó đủ theo tiêu chí trong kế hoạch kiểm tra trực tiếp và parent
  kiểm chứng xong; L1 đang chạy chưa phải bằng chứng đã đạt, nên
  vòng 9 chưa nâng mục nào.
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

## Phân công vòng 9: sáu slice và một web-checker

Controller giữ ma trận phân công việc, nhánh, cây làm việc và
phạm vi đường dẫn của từng slice, kiểm tra chồng chéo trước khi
giao và dừng hoặc giao lại ngay slice nào ra ngoài phạm vi. Số
lượng agent song song là tối đa an toàn mà controller giữ được
không chồng chéo và hợp nhất được, đồng thời bị chặn bởi hàng
đợi hợp nhất, dung lượng đĩa và bộ nhớ; không mở nhánh mới khi
hàng đợi hợp nhất đang phình.

| Vai | Nhánh | Phạm vi |
| --- | --- | --- |
| Slice 1/6 | `dot-3394-baseweb-identitysig-live-ready` | Sẵn sàng kiểm tra trực tiếp chữ ký định danh, nhánh và cây làm việc riêng |
| Slice 2/6 | `dot-3395-baseweb-l1-session-guard` | Khóa phiên cho đợt L1, nhánh và cây làm việc riêng |
| Slice 3/6 | `dot-3396-baseweb-ocean-shell-home2` | Khung và trang chủ xanh biển đợt hai, nhánh và cây làm việc riêng |
| Slice 4/6 | `dot-3397-baseweb-ocean-crud2` | Bảng và biểu mẫu xanh biển đợt hai, nhánh và cây làm việc riêng |
| Slice 5/6 | `dot-3398-baseweb-viet-dau-a11y` | Tiếng Việt đủ dấu và trợ năng, nhánh và cây làm việc riêng |
| Slice 6/6 | `dot-3399-baseweb-matrix-round9` | Tài liệu ma trận và quy trình vòng 9 này, kiểm thử khóa tài liệu và dọn cây làm việc đã hợp nhất, sạch |
| Web-checker | — | Một agent riêng, liên tục mở web thật kiểm tra mục và tài sản, chức năng, nghiệp vụ, giao diện và phiên không hết hạn sớm, đối chiếu Web MVC gốc; vòng 9 chạy đợt L1 |

Web-checker không sửa mã của slice khác; phát hiện lỗi thì báo
kèm bằng chứng để controller giao slice sửa, rồi kiểm lại. Kiểm
tra trực tiếp tuân thủ quy tắc không ghi, đăng nhập tối đa một
lần và hàng giả đánh dấu rõ ở bước Testing.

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
  tuyên bố đạt thay cho agent cũ. Riêng đợt L1, agent thay thế
  không đăng nhập lại nếu lượt đăng nhập của vòng đã dùng, trừ
  khi controller xác nhận an toàn và ghi rõ căn cứ.
- Máy ảo khởi động lại hoặc dịch vụ lõi chết thì kiểm chứng trực
  tiếp trạng thái hồi phục trước khi báo lên hay xuống, không suy
  đoán nguyên nhân, và dọn cây làm việc đã hợp nhất, sạch như một
  phần của hồi phục.

## Dọn cây làm việc ở slice 6/6 vòng 9 (số liệu thật)

Quy tắc dọn giữ nguyên như vòng 8: chỉ gỡ cây làm việc mà nhánh
đã hợp nhất vào V2.2, cây sạch và không bị khóa; kiểm tra lại cả
ba điều kiện ngay trước mỗi lần gỡ. Trước khi gỡ, chỉ gỡ liên kết
tượng trưng thư mục phụ thuộc `node_modules` nếu có, chỉ gỡ liên
kết, không xóa nội dung đích của liên kết. Gỡ bằng lệnh gỡ cây
làm việc thông thường, không ép buộc; xóa nhánh bằng tùy chọn xóa
an toàn, không xóa ép. Lệnh nào từ chối thì giữ nguyên cây đó và
ghi lý do, không tìm cách lách. Giữ mọi cây bẩn, chưa hợp nhất,
đang bị khóa và cây HO71 tuyệt đối không đụng tới; cây chính của
V2.2 và cây của các slice vòng 9 đang chạy cũng không gỡ.

Kết quả dọn của slice này, đếm ngay trước và ngay sau khi dọn
(gồm cây chính và sáu cây vòng 9 đang chạy):

- **Trước khi dọn: 39 cây. Sau khi dọn: 28 cây. Đã gỡ 11 cây.**
- Đã gỡ sáu cây vòng 8 đã hợp nhất và sạch, kèm xóa an toàn sáu
  nhánh: `lmsoft_openhis-wt3388`
  (`dot-3388-baseweb-middleware-assets`, chỉ bẩn hai liên kết
  tượng trưng `node_modules` đã gỡ liên kết trước khi gỡ cây),
  `lmsoft_openhis-wt3389` (`dot-3389-baseweb-livecheck112-plan`),
  `lmsoft_openhis-wt3390` (`dot-3390-baseweb-ocean-shell-home`),
  `lmsoft_openhis-wt3391` (`dot-3391-baseweb-ocean-tables-forms`),
  `lmsoft_openhis-wt3392` (`dot-3392-baseweb-viet-dau`) và
  `lmsoft_openhis-wt3393` (`dot-3393-baseweb-workflow-cleanup`).
- Đã gỡ năm cây tách rời đã hợp nhất, không có nhánh để xóa, mỗi
  cây chỉ bẩn hai liên kết tượng trưng `node_modules` đã gỡ liên
  kết trước khi gỡ cây: `wt-r167`, `wt-r168`, `wt-r169`, `wt-r170`
  và `wt-r171`.
- Giữ lại 28 cây kèm lý do: cây chính V2.2; sáu cây vòng 9 đang
  chạy `lmsoft_openhis-wt3394` đến `lmsoft_openhis-wt3399`; ba cây
  tồn dư `wt-dot-1311`, `openhis-wt-dot1276`, `wt-dot-1317` không
  đụng tới theo quy tắc HO71 và tồn dư bẩn; bảy cây sạch nhưng
  chưa hợp nhất; ba cây bẩn và chưa hợp nhất; tám cây đã hợp nhất
  nhưng còn bẩn thật (thay đổi hoặc tệp chưa theo dõi không phải
  liên kết tượng trưng `node_modules`), không gỡ ép.

Số cây trên là ảnh chụp tại thời điểm dọn của slice này; các vòng
sau đếm lại trước và sau mỗi lần dọn, không dùng số cũ thay số
thật.
