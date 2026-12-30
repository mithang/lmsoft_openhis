# Quy trình vòng 12 — web-base-web (Base Web)

- **Lập:** 2026-12-30, slice 4 vòng 12, dot-3420, nhánh
  `dot-3420-baseweb-round12-docs`, cây làm việc riêng, từ nền
  `26670d244`. Slice này chỉ chạm tài liệu trong
  `nextjs/apps/web-base-web/docs/`: tạo tài liệu vòng 12 này,
  thêm mục vòng 12 ở cuối `docs/review100-matrix.md` và cập nhật
  `docs/livecheck112-plan.md`. Không sửa chức năng, không tự hợp
  nhất, không tự đẩy mã, không xóa Web MVC, không đụng cây HO71.
- **Vị trí của vòng 12:** vòng 12 là review round tiếp theo tiến
  tới 100 vòng review thật đối chiếu Web MVC gốc, sau các hợp
  nhất vòng 11 đã vào nền `26670d244`. Vòng 12 không phải vòng
  cuối và không tự nó mở cổng xóa Web MVC.
- **Trạng thái thật vòng 11:** bản dựng bị chặn ở bước kiểm tra
  mã (lint) và đã thực hiện **0 lần đăng nhập**, nên đợt L1 và
  đợt L2 vòng 11 đều chưa chạy, chưa có bằng chứng trực tiếp
  vòng 11 cho mục nào và trần PASS live **26/112** của vòng 11
  chưa đạt. PASS live hiện tại vẫn **0/112**.
- **Trọng tâm trực tiếp của vòng 12:** bản dựng qua bước kiểm
  tra mã và cổng bộ nhớ, rồi web-checker chạy lại đợt L1 đủ 10
  mục LC-001 đến LC-010 kèm chứng minh phiên trượt quá 30 phút;
  L1 đạt trọn mới chạy đợt L2 đủ 16 mục LC-024 đến LC-039 họ F3
  cơ sở và ứng dụng. Tới khi có bằng chứng vòng 12 và parent
  kiểm chứng, không mục nào được nâng lên PASS live.
- **Quy trình bắt buộc sáu bước, áp dụng cho mọi việc:**
  Planning → Review → Development → Testing → Review → Publishing.
  Không bước nào được bỏ qua vì việc nhỏ; việc nhỏ thì ghi ngắn,
  nhưng vẫn đủ sáu bước và vẫn có bằng chứng kiểm chứng.
- **Mục tiêu cuối của cổng này:** đủ 100 vòng review thật đối
  chiếu Web MVC gốc, ma trận hiệu lực đạt 100% ở trạng thái đã
  kiểm tra trực tiếp, rồi **parent** mới xóa Web MVC của Base
  Web, để lại API và cổng Next.js. Worker tuyệt đối không tự
  xóa Web MVC.

## Ma trận hiện tại và hai đợt kiểm tra của vòng 12

Cách ghi vào ma trận, giữ tách bạch ba loại số:

| Chỉ số | Giá trị hiện tại |
| --- | --- |
| Mẫu số lịch sử | 131 mục (PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18) |
| Mẫu số hiệu lực | **112** mục (131 trừ 18 mục chết hoặc cấm gọi, trừ 1 mục MISSING theo quyết định không lộ khóa phiên) |
| Kết quả trên mẫu số hiệu lực | **PASS-code 112/112** giữ nguyên, PARTIAL 0 ở tầng mã nguồn |
| Vòng 11 | Bản dựng bị chặn ở bước kiểm tra mã (lint), **0 lần đăng nhập**, L1 và L2 chưa chạy, trần PASS live **26/112** chưa đạt |
| Kiểm tra trực tiếp | Chưa có bằng chứng vòng 12 tại thời điểm lập tài liệu, nên chưa nâng mục nào: PASS live **0/112**, chưa live **112/112** |
| Cổng xóa Web MVC | Chưa mở: cần kiểm tra trực tiếp đủ 112 mục, đủ 100 vòng review thật và parent kiểm chứng xong mới xóa |

PASS-code 112/112 là trạng thái tầng mã nguồn và không đổi ở
slice tài liệu này. Kết quả kiểm tra trực tiếp các vòng trước
nằm ở sổ kiểm tra trực tiếp riêng và không tự thành PASS live;
chỉ bằng chứng vòng 12 kèm parent kiểm chứng mới nâng được từng
mục theo tiêu chí ở mục dưới. Báo cáo không gộp số mục của ma
trận (112/112 mục), số vòng review trên mục tiêu 100 vòng (vòng
12 đang chạy, chưa tính là đã đạt) và kết quả từng đợt kiểm tra
trực tiếp thành một số.

Hai đợt kiểm tra trực tiếp của vòng 12, theo
`docs/livecheck112-plan.md`:

| Đợt | Phạm vi | Trọng tâm vòng 12 |
| --- | --- | --- |
| L1 | 10 mục LC-001 đến LC-010, họ F1 đăng nhập, phiên, trang chủ và từ điển khách | Chạy lại sau khi bản dựng qua bước kiểm tra mã; đóng LC-010 và chứng minh phiên trượt quá 30 phút khi có hoạt động; chín mục còn lại kiểm lại trong cùng lượt đăng nhập duy nhất để chắc chắn không hồi quy |
| L2 | 16 mục LC-024 đến LC-039, họ F3 cơ sở và ứng dụng | Kiểm trọn họ F3 sau khi L1 đạt: cơ sở, ứng dụng và ủy quyền cơ sở cho ứng dụng, từng mục có bằng chứng riêng |

L2 chỉ chạy khi L1 đạt trọn 10/10. Bản dựng còn bị chặn ở bước
kiểm tra mã, LC-010 còn hỏng hoặc phiên không trượt đúng quá 30
phút là lỗi chặn nền: dừng, ghi lỗi kèm bằng chứng, giao slice
sửa và kiểm lại L1, không chạy L2 để nâng mục nào và không tắt
kiểm chứng để cho qua. Nếu cả L1 và L2 vòng 12 đều đạt trọn và
parent kiểm chứng xong, PASS live tối đa sau vòng 12 là
**26/112** (10 + 16), còn lại 86 mục chưa live; con số đó là
trần theo phạm vi hai đợt, không phải kết quả hiện tại, vì hiện
tại PASS live vẫn **0/112**.

## Tiêu chí nâng PASS live theo bằng chứng vòng 12

Nguyên tắc chung cho cả L1 và L2, không có ngoại lệ:

- Chỉ nâng **từng mục** có bằng chứng riêng của web-checker
  vòng 12 và đã được parent kiểm chứng; không nâng hàng loạt
  theo họ, không nâng theo kết quả vòng trước, không nâng theo
  kiểm thử targeted hay bản dựng xanh.
- Bằng chứng từng mục phải ghi đủ: thời gian, route, mã HTTP và
  `sub_code` khi có, ảnh máy tính và điện thoại sau đăng nhập
  (mục không có trang riêng thì ảnh của trang chứa nó), số lần
  ghi và số bản ghi trước và sau nếu có ghi, kết quả phiên.
- Luồng thật chạy trên dữ liệu thật qua giao diện thật; mục
  trang và biểu mẫu không gọi tắt API thay thao tác giao diện.
  Giao diện xanh biển và trắng trong, trang trọng, mọi nội dung
  tiếng Việt hiển thị đủ dấu.
- Thiếu bất kỳ điều kiện nào thì mục giữ nguyên chưa live và
  PASS live giữ nguyên **0/112** cho tới khi có mục đầu tiên đủ
  bằng chứng. Phát hiện lỗi thì mục đó ghi PARTIAL hoặc MISSING
  ở sổ kiểm tra trực tiếp, sửa xong kiểm lại toàn bộ họ chứa
  lỗi mới được nâng lại.

### Đợt L1: LC-001 đến LC-010 và phiên trượt quá 30 phút

Mười mục L1 chỉ được đề nghị nâng PASS live khi bằng chứng
vòng 12 đủ cả các điều sau trong cùng một lượt kiểm tra:

1. **LC-010 đạt:** dữ liệu từ điển khách thật hiển thị đúng ở
   `/tu-dien`, bộ phân tích chặn dữ liệu sai định dạng, danh mục
   rỗng không lỗi, ảnh máy tính và điện thoại sau đăng nhập.
2. **Phiên trượt quá 30 phút:** có hoạt động trước mốc 30 phút,
   qua mốc vẫn dùng được mà không bị đăng xuất sớm, cookie
   phiên được cấp lại thời hạn theo hoạt động; ghi rõ mốc thời
   gian đăng nhập, thời gian hoạt động và thời gian kiểm tra
   sau mốc. Để yên quá 30 phút thì phiên hết hạn thật và không
   hồi sinh, đúng hành vi gốc.
3. **Chín mục còn lại không hồi quy:** LC-001 đến LC-009 đạt
   trong cùng lượt vòng 12, gồm đăng nhập đúng một lần với giá
   trị băm đã kiểm tra, không lộ khóa phiên, chuyển hướng và
   đăng xuất đúng, trang chủ và biểu đồ khớp dữ liệu thật.
4. **Không ghi ngoài ý muốn:** số lần ghi bằng 0 ngoài hàng giả
   đánh dấu rõ và đảo ngược được, nếu có.

Chỉ chứng minh được LC-010 hoặc chỉ chứng minh được phiên
trượt thì chưa nâng mục nào của L1; phải đủ cả lượt L1 và
parent kiểm chứng xong mới ghi PASS live cho từng mục, tối đa
10 mục của đợt này.

### Đợt L2: họ F3 cơ sở và ứng dụng

Mười sáu mục LC-024 đến LC-039 chỉ được đề nghị nâng PASS live
khi L1 đã đạt trọn và bằng chứng vòng 12 của từng mục đủ tiêu
chí riêng trong `docs/livecheck112-plan.md`, gồm:

1. Trang cơ sở `/co-so`, chi tiết cơ sở, trang ứng dụng
   `/ung-dung` và trang ủy quyền `/ung-dung/co-so` mở đúng sau
   đăng nhập trên máy tính và điện thoại, dữ liệu thật hiển thị
   đủ dấu, tìm kiếm và phân trang đúng, trạng thái rỗng và chưa
   chọn trung thực, không lỗi giao diện.
2. Lưới, biểu mẫu và chi tiết khớp số bản ghi và từng trường dữ
   liệu thật; mã không tồn tại báo lỗi rõ và không ghi; trạng
   thái tích chọn ủy quyền khớp dữ liệu thật của ứng dụng đã
   chọn.
3. Mọi thao tác ghi chỉ trên hàng giả đánh dấu rõ: đếm bản ghi
   trước và sau, sửa rồi khôi phục hoặc xóa sạch, chụp trạng
   thái ủy quyền trước và sau rồi khôi phục nguyên trạng; danh
   sách rỗng bị chặn đúng gốc. Thăm dò biểu mẫu phải làm một
   trường không hợp lệ trước khi bấm lưu, kể cả bỏ tích hộp kiểm
   đã tích sẵn, cho lỗi theo trường và 0 lần ghi.
4. Phiên không hết hạn sớm trong suốt đợt L2 và số lần ghi bằng
   0 ngoài hàng giả.

Mục nào của họ F3 thiếu bằng chứng riêng hoặc còn lỗi thì mục
đó giữ nguyên chưa live, các mục còn lại chỉ nâng khi từng mục
đủ bằng chứng và parent kiểm chứng; không tuyên bố đợt L2 đạt
toàn bộ khi còn mục mở.

## Sáu bước bắt buộc

### 1. Planning (lập kế hoạch)

- Đọc ma trận hiện tại, kế hoạch kiểm tra trực tiếp 112 mục và
  trạng thái thật vòng 11 (bản dựng bị chặn ở bước kiểm tra mã,
  0 lần đăng nhập, trần PASS live 26/112 chưa đạt), xác định
  thứ tự việc còn thiếu bằng chứng: bản dựng xanh trước, L1
  LC-001 đến LC-010 kèm phiên trượt quá 30 phút tiếp theo, họ
  F3 ở L2 sau cùng, một cổng làm xong trọn vẹn mới chuyển cổng
  kế tiếp.
- Trước khi sửa, controller gắn báo cáo bằng chứng của
  web-checker cho lỗi cần sửa (thời gian, mã HTTP, ảnh chụp,
  bước tái hiện) vào nhiệm vụ sửa; slice sửa không tự đoán
  nguyên nhân và không sửa mò khi chưa có bằng chứng tái hiện.
  Riêng lỗi kiểm tra mã chặn bản dựng vòng 11, slice sửa phải
  ghi rõ lỗi, tệp liên quan và kết quả chạy lại bước kiểm tra
  mã trước khi mở đợt L1.
- Trước khi thiết kế giao diện, luồng thao tác hoặc trải
  nghiệm, phải nghiên cứu ứng dụng tương tự cùng lĩnh vực hệ
  thống thông tin bệnh viện và hồ sơ bệnh án điện tử, rồi thiết
  kế theo chuẩn đó; giao diện đơn giản, sơ sài là không đạt,
  tài liệu kế hoạch không thay thế được giao diện nhìn thấy
  được.
- Màu sắc giữ xanh biển và trắng trong, trang trọng, nghiêm
  túc; mọi nội dung tiếng Việt hiển thị phải đủ dấu.
- Kế hoạch ghi rõ phạm vi được phép sửa, nhánh riêng, cây làm
  việc riêng, tiêu chí hoàn thành đo được và cách kiểm chứng
  từng tiêu chí. Quyết định tự quyết phải ghi kèm căn cứ để đọc
  lại được; chỉ quyết định thật mới, rủi ro cao hoặc thuộc cổng
  an toàn mới trình người dùng, không hỏi lại điều đã có lệnh.

### 2. Review (rà soát kế hoạch)

- Vai senior tự rà soát và tự phê duyệt thiết kế giao diện,
  luồng thao tác và phạm vi kỹ thuật trước khi viết mã, ghi lại
  quyết định phê duyệt trong tài liệu của vòng.
- Controller kiểm tra chồng chéo giữa các slice trước khi giao:
  không hai slice cùng sửa một vùng tệp, không giao trùng việc,
  không giao sai việc. Tài nguyên dùng chung như bản dựng, đăng
  nhập kiểm tra và dữ liệu trình diễn phải xếp hàng, không chạy
  đồng thời tranh nhau; lượt kiểm tra L1 và L2 chỉ một lượt đăng
  nhập kiểm tra tại một thời điểm, và mốc phiên trượt quá 30
  phút phải được theo dõi trong cùng lượt đăng nhập đó.
- Rà soát số liệu giữa ba tài liệu của slice này trước khi kết
  thúc: mẫu số hiệu lực 112, PASS-code 112/112, PASS live 0/112,
  L1 10 mục, L2 16 mục, trần PASS live 26/112 và lịch sử 131 mục
  phải khớp nhau ở mọi chỗ nhắc tới.

### 3. Development (phát triển)

- Mỗi worker chỉ làm đúng slice được giao, trên nhánh và cây
  làm việc riêng của mình, trong phạm vi đường dẫn đã chốt;
  worker không tự hợp nhất, không tự đẩy mã, không ghi quyết
  định nhân danh parent. Slice dot-3420 chỉ chạm
  `nextjs/apps/web-base-web/docs/`.
- Mọi sửa chữa phải nối dữ liệu thật đầu cuối, không nút giả,
  không dữ liệu giả không đánh dấu; dữ liệu giả chỉ dùng khi
  đánh dấu rõ, đảo ngược được, và dữ liệu thật để dành môi
  trường thật. Không nới lỏng tiêu chí kiểm tra để cho mục đạt
  và không tắt kiểm chứng phiên hay ủy quyền để cho qua.
- Không đoán đường dẫn, không trình bản dựng dở thành hoàn
  thành, không sửa mã do người dùng tự thay đổi.

### 4. Testing (kiểm thử)

- Kiểm thử đơn vị khóa hành vi và tài liệu của slice; kiểm thử
  targeted phải xanh trước khi báo hoàn thành, kiểm chứng đỏ
  thì tiếp tục sửa, không tuyên bố xong trên kết quả đỏ. Slice
  tài liệu kiểm tra số liệu khớp nhau giữa các tài liệu và quét
  tiếng Việt thiếu dấu, ký tự lạ trong phần mới ghi.
- Một bản dựng tại một thời điểm, qua cổng bộ nhớ đã chốt
  (heap1536, bộ nhớ khả dụng tối thiểu 1400MB); không ép dựng
  dưới cổng bộ nhớ, chưa qua cổng thì ghi chặn bộ nhớ và không
  lấy ảnh hay bằng chứng cũ thay thế. Bản dựng vòng 12 phải qua
  bước kiểm tra mã (lint) đã chặn vòng 11; trước khi báo bản
  dựng, kiểm tra dấu xung đột hợp nhất còn sót, cân bằng ngoặc
  trong tệp kiểu dáng và chú thích đóng sớm; lỗi dựng phải sửa
  ngay trong vòng.
- Đăng nhập trình diễn tối đa một lần mỗi cổng, kiểm tra trước
  rằng mã gửi đúng giá trị băm đã tính; sai một lần là dừng và
  điều tra, không thử lại, không tự mở khóa tài khoản. Dùng
  `http://127.0.0.1:5208` cho SSO, không dùng tên máy chủ cục
  bộ khác cho SSO vì cookie gắn theo máy chủ.
- Kiểm tra trực tiếp mặc định không ghi: biểu mẫu thăm dò phải
  làm một trường không hợp lệ trước khi bấm lưu, kể cả bỏ tích
  hộp kiểm đã tích sẵn, không đệm khoảng trắng vào mã thật; chỉ
  ghi trên hàng giả đánh dấu rõ và đảo ngược được, đếm bản ghi
  trước và sau, dọn sạch hàng giả sau mỗi đợt và công khai ngay
  mọi lần ghi ngoài ý muốn kèm cách dọn.
- Web-checker vòng 12 chạy L1 đủ 10 mục LC-001 đến LC-010 trên
  máy tính và điện thoại, kèm ảnh chụp sau đăng nhập, bằng
  chứng LC-010 và phiên trượt quá 30 phút theo tiêu chí ở trên;
  L1 đạt trọn mới chạy L2 đủ 16 mục LC-024 đến LC-039 họ F3.
  Slice tài liệu này không chạy kiểm tra thay web-checker và
  không ghi kết quả vòng 12 khi chưa có bằng chứng.

### 5. Review (rà soát sau kiểm thử)

- Đối chiếu kết quả với Web MVC gốc về chức năng, nghiệp vụ,
  giao diện, tài sản giao diện và phiên đăng nhập không hết hạn
  sớm; kiểm tra cả màn hình máy tính và điện thoại, ảnh chụp
  sau đăng nhập cho phần giao diện.
- Bản dựng còn bị chặn ở bước kiểm tra mã, LC-010 còn hỏng,
  phiên không trượt đúng quá 30 phút hoặc mục nào của họ F3 còn
  lỗi thì giữ nguyên trạng thái chưa live của mục đó ở sổ kiểm
  tra trực tiếp, sửa tiếp và kiểm lại họ chứa lỗi trước khi
  tính vòng tiếp theo; không đếm vòng hình thức.
- Chỉ nâng một mục lên PASS live khi bằng chứng trực tiếp vòng
  12 của mục đó đủ theo tiêu chí L1 hoặc L2 ở trên và parent
  kiểm chứng xong; tại thời điểm lập tài liệu này chưa có bằng
  chứng vòng 12 nên PASS live vẫn 0/112 và không mục nào được
  tự nâng.
- Báo cáo trung thực phần đạt, phần chưa chứng minh và phần bị
  chặn kèm lý do; kết quả kiểm thử targeted hoặc bản dựng xanh
  không tự chứng minh hành vi trực tiếp.

### 6. Publishing (phát hành)

- Chỉ parent kiểm chứng, hợp nhất vào V2.2, đẩy mã và xác minh
  đầu xa, rồi xóa nhánh và cây làm việc đã hợp nhất. Worker
  dừng ở báo cáo kèm mã băm nhánh của mình.
- Sau khi hợp nhất, mở vòng kế tiếp ngay trong cùng lượt làm
  việc, không để việc chờ trong im lặng. Khi hết việc làm được,
  lập kế hoạch và nghiên cứu tính năng, ứng dụng tương tự hướng
  tới sản phẩm bán được, đồng thời nói rõ mục còn lại và lý do.
- Chỉ khi đủ 100 vòng review thật, ma trận hiệu lực vẫn 112/112
  ở trạng thái đã kiểm tra trực tiếp và parent kiểm chứng xong,
  parent mới xóa Web MVC của Base Web; thiếu vòng hoặc thiếu
  bằng chứng thì ghi rõ số vòng đã đạt và phần còn thiếu.

## Phân công vòng 12

Controller giữ ma trận phân công việc, nhánh, cây làm việc và
phạm vi đường dẫn của từng slice, kiểm tra chồng chéo trước khi
giao và dừng hoặc giao lại ngay slice nào ra ngoài phạm vi. Số
lượng agent song song là tối đa an toàn mà controller giữ được
không chồng chéo và hợp nhất được, đồng thời bị chặn bởi hàng
đợi hợp nhất, dung lượng đĩa và bộ nhớ; không mở nhánh mới khi
hàng đợi hợp nhất đang phình.

| Vai | Nhánh | Phạm vi |
| --- | --- | --- |
| Web-checker | — | Một agent riêng, liên tục mở web thật kiểm tra mục và tài sản, chức năng, nghiệp vụ, giao diện và phiên không hết hạn sớm, đối chiếu Web MVC gốc; vòng 12 kiểm L1 LC-001 đến LC-010 kèm phiên trượt quá 30 phút, L1 đạt trọn mới kiểm L2 họ F3, kèm bằng chứng từng mục |
| Các slice mã còn lại | Theo ma trận controller | Phạm vi rời rạc theo ma trận phân công của controller, mỗi slice một nhánh và một cây làm việc riêng, không chạm vùng của slice khác; tài liệu này không tự đoán tên nhánh khi chưa thấy nhánh tại thời điểm lập |
| Slice 4 tài liệu | `dot-3420-baseweb-round12-docs` | Tài liệu vòng 12 này, mục vòng 12 ở cuối ma trận và cập nhật kế hoạch kiểm tra trực tiếp, chỉ chạm `nextjs/apps/web-base-web/docs/` |

Web-checker không sửa mã của slice khác; phát hiện lỗi thì báo
kèm bằng chứng để controller giao slice sửa, rồi kiểm lại.
Kiểm tra trực tiếp tuân thủ quy tắc không ghi, đăng nhập tối đa
một lần và hàng giả đánh dấu rõ ở bước Testing.

## Tiêu chí hoàn thành đo được của vòng 12 (DOD)

| # | Tiêu chí | Bằng chứng phải có | Trạng thái tại thời điểm lập tài liệu |
| ---: | --- | --- | --- |
| 1 | Bản dựng vòng 12 qua bước kiểm tra mã (lint) đã chặn vòng 11 và qua cổng bộ nhớ | Nhật ký bản dựng xanh kèm kiểm tra dấu xung đột, cân bằng ngoặc và chú thích đóng sớm | Chưa đạt, chờ bản dựng vòng 12 |
| 2 | L1 đạt trọn 10/10 mục LC-001 đến LC-010, gồm LC-010 đạt và chín mục còn lại không hồi quy | Bảng kết quả từng mục kèm thời gian, mã HTTP, ảnh máy tính và điện thoại, số lần ghi bằng 0 ngoài hàng giả, đăng nhập đúng một lần | Chưa đạt, vòng 11 có 0 lần đăng nhập nên chưa có bằng chứng |
| 3 | Phiên trượt quá 30 phút khi có hoạt động, không đăng xuất sớm; để yên quá 30 phút hết hạn thật và không hồi sinh | Ghi rõ mốc đăng nhập, hoạt động trước mốc và kiểm tra sau mốc trong cùng lượt đăng nhập duy nhất | Chưa đạt, chờ bằng chứng web-checker vòng 12 |
| 4 | L2 họ F3 kiểm trọn 16 mục LC-024 đến LC-039 sau khi L1 đạt, ủy quyền khôi phục nguyên trạng | Bảng kết quả từng mục kèm ảnh máy tính và điện thoại, số bản ghi và trạng thái ủy quyền trước và sau, hàng giả đã dọn sạch | Chưa đạt, chờ L1 đạt rồi mới chạy L2 |
| 5 | Ma trận giữ PASS-code 112/112 trên mẫu số hiệu lực 112; PASS live chỉ nâng từng mục sau bằng chứng vòng 12 và parent kiểm chứng, trần 26/112 | Ba tài liệu của slice này ghi khớp số liệu, không đổi trạng thái tầng mã nguồn | Đạt ở slice tài liệu này: PASS live vẫn 0/112 |
| 6 | Mọi nội dung tiếng Việt hiển thị đủ dấu, giao diện xanh biển và trắng trong, trang trọng | Quét thiếu dấu và ký tự lạ bằng 0 ngoài danh sách cho phép, ảnh chụp sau đăng nhập | Chờ các slice giao diện và web-checker xác nhận |
| 7 | Sáu bước đầy đủ cho từng slice, phân công không chồng chéo, mỗi worker một nhánh và một cây làm việc riêng | Tài liệu vòng, báo cáo từng slice kèm mã băm, controller xác nhận không chồng phạm vi | Đang chạy, slice tài liệu này đủ sáu bước |
| 8 | Chỉ parent hợp nhất, đẩy mã và xác minh đầu xa; worker không tự hợp nhất, không tự đẩy mã, không xóa Web MVC | Đầu xa đã xác minh sau khi parent hợp nhất, nhánh và cây đã hợp nhất được dọn an toàn | Chưa tới bước phát hành của vòng 12 |

Vòng 12 chỉ tính là đạt khi cả tám tiêu chí trên có bằng chứng;
thiếu tiêu chí nào thì ghi rõ tiêu chí đó còn thiếu và mở vòng
sửa tiếp, không tuyên bố hoàn thành và không nâng PASS live.

## Tiêu chí kẹt và tự thay thế

- Vòng kiểm tra mười lăm phút chỉ kiểm tra agent hoặc việc nào
  đã dừng để kích hoạt lại; việc đang chạy thật thì để chạy tự
  động tới hoàn thành, không mở trùng.
- Ngoại lệ duy nhất: controller hoặc worker **không hoạt động
  quá 30 phút** thì coi là kẹt, dù trạng thái vẫn ghi đang
  chạy. Việc kẹt phải được báo ngay, đóng lại và thay bằng
  agent mới nhận đúng phạm vi còn dở, không để yên chờ và không
  mở trùng hai agent cùng một phạm vi.
- Khi thay thế, agent mới đọc lại tài liệu, ma trận và trạng
  thái cây làm việc của phạm vi được giao trước khi làm tiếp;
  phần đã có bằng chứng giữ nguyên, phần chưa chứng minh làm
  lại, không tuyên bố đạt thay cho agent cũ. Riêng lượt kiểm tra
  L1 và L2, agent thay thế không đăng nhập lại nếu lượt đăng
  nhập của vòng đã dùng, trừ khi controller xác nhận an toàn và
  ghi rõ căn cứ; mốc phiên trượt quá 30 phút đã lỡ thì ghi rõ
  là chưa chứng minh, không suy diễn thành đạt.
- Máy ảo khởi động lại hoặc dịch vụ lõi chết thì kiểm chứng
  trực tiếp trạng thái hồi phục trước khi báo lên hay xuống,
  không suy đoán nguyên nhân, và dọn cây làm việc đã hợp nhất,
  sạch như một phần của hồi phục.
