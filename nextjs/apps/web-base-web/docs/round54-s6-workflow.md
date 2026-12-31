# Vòng 54 — tài liệu review và guard tiếng Việt có dấu/CJK web-base-web (slice 6)

- Nền: `2aba93792` trên `V2.2`, branch
  `dot-r54-baseweb-s6`, worktree duy nhất
  `~/workspace/wt-r54-s6`.
- Phạm vi duy nhất của slice 6: tài liệu trong `docs/**`
  (tài liệu này `docs/round54-s6-workflow.md` và mục vòng 54
  bổ sung vào cuối `docs/review100-matrix.md`) cùng guard
  `tests/unit/round54-s6-docs.test.ts` khóa tiếng Việt đầy đủ
  dấu và không ký tự CJK. Không sửa logic, không sửa mã nguồn
  trong `src`, không đăng nhập thật, không dựng bản dựng nặng
  (build), không tự nâng PASS, không tự hợp nhất (merge),
  không tự đẩy mã (push), không xóa Web MVC và không đụng cây
  HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `2aba93792` và số đếm trực tiếp trên cây mã thật. Việc chưa
  kiểm ở vòng 54 thì ghi rõ là chưa kiểm;
  không bịa kết quả chưa kiểm thành PASS.
- Quy trình bắt buộc của slice này đủ sáu bước:
  Planning → Review → Development → Testing → Review →
  Publishing.

## 1. Planning (kế hoạch)

### Tách bạch số mục và số vòng

Hai con số sau đây đo hai thứ khác nhau và phải báo cáo tách
bạch, không đọc lẫn nhau, hai số không thay thế nhau:

| Chỉ số | Giá trị | Ý nghĩa |
| --- | --- | --- |
| Ma trận mục | **112/112 mục** PASS live | Số mục chức năng trên mẫu số hiệu lực 112 mục, đạt PASS live từ vòng 24 và giữ nguyên qua các vòng sau |
| Vòng review | **54/100** đang thực hiện | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 54 là vòng đang thực hiện, chưa đủ 100 vòng |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng
  24, giữ nguyên qua vòng 25 tới vòng 53 theo
  `docs/review100-matrix.md` và các slice đã hợp nhất tới nền
  `2aba93792`. Slice tài liệu này không tự nâng mục nào,
  không tự suy bằng chứng kiểm tra trực tiếp vòng 54; parent
  kiểm chứng bằng chứng của từng mục trước khi chốt chính
  thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
  Như vậy 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực.
- Vòng 53 đã hợp nhất tới nền `2aba93792` trên `V2.2`. Vòng 54
  là vòng review tiếp theo sau vòng 53, tức vòng review
  **54/100**, vòng 54 đang thực hiện: mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện
  phải sửa và kiểm lại; không đếm hình thức và không cộng dồn
  số slice thành số vòng. Số mục 112/112 không thay thế số
  vòng 54/100, và số vòng 54/100 không làm thay đổi số mục
  112/112. Tiến độ review tới mục tiêu 100 vòng: đã qua 53
  vòng, vòng 54 đang thực hiện, còn 46 vòng nữa mới đủ 100
  vòng review thật.

### Rà soát tiếng Việt có dấu và ký tự CJK tại nền `2aba93792`

Trọng tâm vòng 54 của slice 6 là rà soát toàn bộ chữ hiển thị
và tài liệu theo yêu cầu mọi nội dung tiếng Việt phải đầy đủ
dấu, đồng thời khóa guard chống tái phát:

- Bề mặt rà soát trong `src`: toàn bộ chuỗi ký tự và chữ JSX
  trong 164 tệp `.ts`/`.tsx` cùng `src/app/globals.css` và
  `src/app/icon.svg`, gồm cả trang chủ, trang `/co-so` và các
  thư mục mà guard vòng 8 từng loại trừ theo phân slice; chú
  thích mã nguồn không hiển thị nên bỏ qua khi quét chữ hiển
  thị nhưng vẫn quét ký tự CJK trên toàn tệp.
- Bề mặt rà soát trong `docs`: toàn bộ 156 tệp tài liệu tại
  nền, bỏ khối mã và đoạn mã trong dấu huyền ngược vì đó là
  định danh kỹ thuật, không phải văn xuôi hiển thị.
- Cách đối chiếu: âm tiết tiếng Việt khi viết đúng gần như
  luôn mang dấu (ví dụ dạng không dấu của không, được, người,
  bệnh, chức, năng, tiếng, quyền, kiểm, vòng) và cụm rõ nghĩa
  khi thiếu dấu (ví dụ đăng nhập, mật khẩu, dữ liệu, danh mục,
  quản trị, người dùng viết không dấu) đều bị bắt; tên riêng
  và thuật ngữ chuẩn ở danh sách cho phép hẹp.
- Kết quả rà soát thật tại nền: **0 ký tự CJK** trong `src` và
  **0 ký tự CJK** trong `docs`; **0 chuỗi tiếng Việt thiếu
  dấu** hiển thị trong `src` ngoài danh sách cho phép. Lượt
  xuất hiện duy nhất bị bộ quét gắn cờ trong `src` là tên riêng
  thương hiệu Viet HIS trong dòng thương hiệu và tiêu đề
  trang; trong `docs` còn tên riêng đó và cụm huy hiệu, là âm
  tiết hợp lệ không dấu.
- Một dòng văn xuôi thiếu dấu thật trong tài liệu cũ được phát
  hiện và sửa trong slice này: `docs/round33-s4-workflow.md`
  liệt kê các route dạng slug không dấu mà không đặt trong dấu
  huyền ngược, khiến chữ hiển thị đọc như tiếng Việt thiếu
  dấu; nay từng slug được đặt trong dấu huyền ngược đúng dạng
  định danh kỹ thuật, không đổi nội dung lịch sử. Sau sửa,
  `docs` còn **0 dòng văn xuôi thiếu dấu** ngoài danh sách cho
  phép. Ngoài dòng đó, không có chữ thiếu dấu hiển thị nào cần
  sửa, nên slice 6 không sửa chuỗi hiển thị nào trong `src` và
  không sửa bừa tên riêng thành sai nhận diện.
- Danh sách cho phép hẹp, kèm lý do: Viet HIS là tên riêng
  thương hiệu hệ thống dùng thống nhất mọi cổng; Base Web là
  tên riêng cổng quản trị dữ liệu cơ sở; ICD-10 là tên chuẩn
  kỹ thuật phân loại bệnh quốc tế; BHYT là viết tắt bảo hiểm y
  tế hiển thị nguyên dạng; Email, Fax, WeChat là nhãn trường
  gốc của biểu mẫu cơ sở, giữ nguyên tên kênh liên lạc. Đổi
  các tên này sẽ vỡ nhận diện hoặc sai nghiệp vụ gốc.
- Ký tự CJK còn tồn tại ngoài bề mặt hiển thị: dữ liệu thăm dò
  gốc trong `tests/fixtures/dot62-probe/` và chuỗi mẫu trong
  một số guard kiểm thử, là dữ liệu đối chiếu của hệ thống gốc
  chứ không phải chữ hiển thị cho người dùng; guard vòng 54
  không quét các tệp đó và không ghi chúng thành đã dịch.
- Residual dữ liệu: tên cơ sở demo còn ký tự CJK hiển thị tại
  trang `/co-so` là dữ liệu tổ chức trong cơ sở dữ liệu, không
  phải chuỗi trong `src`; chờ tên bệnh viện thật mới thay
  được, không tự bịa tên bệnh viện và không ghi tên demo thành
  tên thật.
- Guard mới `tests/unit/round54-s6-docs.test.ts` khóa kết quả
  rà soát này: quét lại toàn bộ `src` và `docs` mỗi lần chạy,
  đỏ khi xuất hiện ký tự CJK hoặc chuỗi thiếu dấu ngoài danh
  sách cho phép, và tự chứng minh bộ quét bắt được mẫu sai,
  bỏ qua mẫu đúng và tên riêng. Guard cũng chống số đếm cũ
  (stale counts) và khóa mục cuối của ma trận là vòng 54.

### Mẫu 3 một xanh và residual `#047857` đã đóng ở vòng 53

- Hướng giao diện bắt buộc vẫn là mẫu 3 do người dùng đã chọn:
  thanh trên xanh biển đậm `#003087` chữ trắng, menu ngang ngay
  dưới thanh trên, không sidebar, tổng thể trắng trong và
  nghiêm túc đúng chất hệ thống thông tin bệnh viện, nội dung
  full màn hình không gom vào giữa, cấm gradient và cấm thẻ
  nhiều màu, bảng và chữ là trung tâm. Mẫu 3 là một xanh duy
  nhất: một màu xanh biển `#003087` làm màu nhấn trên nền trắng
  và xám nhạt, không thêm xanh thứ hai.
- Residual màu xanh lá ghi ở vòng 53 đã đóng trên nền
  `2aba93792`: quét toàn bộ `src` cho 0 lượt xuất hiện của mã
  màu xanh lá cũ, biến trạng thái thành công trong
  `src/app/globals.css` nay trỏ về xanh biển mẫu 3
  (`--his-success: var(--his-mau3-blue);`). Mã màu cũ chỉ còn
  trong tài liệu lịch sử và trong guard vòng 53 khóa không tái
  phát. Slice tài liệu này ghi việc đóng residual theo bằng
  chứng quét tại nền, parent kiểm chứng trên web thật.

### Kiểm thử đầu-cuối dot55 (e2e dot55)

- Bộ kiểm thử đầu-cuối dot55 còn trên cây mã tại nền
  `2aba93792`: `tests/e2e/dot55-catalog.spec.ts` kiểm danh mục
  dùng chung chỉ đọc với số dòng thật, tìm kiếm lọc đúng và
  phân trang; `tests/e2e/dot55.setup.ts` là bước thiết lập
  phiên; `playwright.dot55.config.ts` là cấu hình riêng trỏ
  tới cổng staging của vòng dot55, không sửa cấu hình mặc
  định.
- Giao thức an toàn của e2e dot55 giữ nguyên: đăng nhập đúng
  một lần duy nhất trong bước thiết lập, mọi kiểm thử tái dùng
  phiên đã lưu, mật khẩu chỉ lấy qua biến môi trường lúc chạy
  và không ghi vào tệp, không có kiểm thử sai mật khẩu, đăng
  nhập thất bại thì dừng cả bộ và không thử lại.
- Slice tài liệu này không chạy e2e dot55, không đăng nhập
  thật và không dựng bản dựng nặng, nên không ghi kết quả chạy
  e2e dot55 vòng 54 thành PASS. Số dòng ghi trong spec là số
  đo của đợt dot55; khi parent chạy lại trên web thật phải đối
  chiếu lại số dòng hiện tại thay vì đọc số cũ thành trạng
  thái hiện tại.

### Số liệu đếm trực tiếp trên cây mã tại nền `2aba93792`

Số liệu dưới đây đếm bằng lệnh thật chạy trong thư mục
`nextjs/apps/web-base-web` của worktree tại nền `2aba93792`,
trước khi slice này thêm tài liệu và guard vòng 54:

```sh
find src/app -name 'page.tsx' | wc -l
# 38
find src/app/api -name 'route.ts' | wc -l
# 35
ls tests/unit/*.test.ts | wc -l
# 446
find tests/e2e -type f | wc -l
# 7
ls docs/*.md | wc -l
# 156
find src \( -name '*.ts' -o -name '*.tsx' \) | wc -l
# 164
```

| Hạng mục đếm | Số thật tại nền | Cách hiểu |
| --- | --- | --- |
| Trang (`page.tsx`) | **38 trang** | 38 tệp trang trong `src/app`, gồm trang chủ, đăng nhập và các trang nghiệp vụ |
| Tuyến API (`route.ts`) | **35 tuyến API** | 35 route handler, toàn bộ nằm dưới `src/app/api` |
| Kiểm thử đơn vị | **446 file** | 446 tệp `tests/unit/*.test.ts` tại nền; guard vòng 54 là file thứ 447 |
| Kiểm thử đầu-cuối | **7 tệp** | 7 tệp trong `tests/e2e` (gồm tệp thiết lập dot55, dot56 và dot62) |
| Tài liệu | **156 file** | 156 tệp `docs/*.md` tại nền; tài liệu vòng 54 này là tệp thứ 157 |
| Mã nguồn | **164 tệp** | 164 tệp `.ts` và `.tsx` trong `src` |

- Số trang và số tuyến API là số đếm cấu trúc cây mã, không
  phải bằng chứng kiểm tra trực tiếp; không suy từ số đếm này
  rằng từng trang hay từng tuyến đã đạt PASS live vòng 54.
- Guard mới `tests/unit/round54-s6-docs.test.ts` chống số đếm
  cũ (stale counts): guard đọc số đếm ghi trong tài liệu này
  và trong mục vòng 54 của ma trận, đối chiếu với số tệp thật
  trên cây mã theo mức tối thiểu tại nền cộng tệp mới của
  slice này, để slice song song thêm mới không đỏ oan nhưng
  xóa bớt dưới mức nền hoặc ghi lại số đếm của vòng trước thì
  đỏ. Guard cũng khóa mục cuối của ma trận là vòng 54.

### Quy trình cổng xóa Web MVC (deletion gate)

- **Cổng xóa Web MVC chưa mở** (deletion gate chưa mở). Dù ma
  trận ghi 112/112 mục PASS live từ vòng 24, số vòng review
  thật mới tới vòng 54, tức **54/100** đang thực hiện, chưa đủ
  100 vòng review thật và parent chưa kiểm chứng xong để phê
  duyệt xóa. Ghi rõ: **chưa xóa Web MVC** ở vòng 54.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng thư mục
  `Controllers` của nó vẫn tồn tại trên cây mã tại nền
  `2aba93792`.
- Quy trình xét xóa Web MVC chỉ mở khi đủ đồng thời ba điều
  kiện: một là ma trận giữ 112/112 mục trên mẫu số hiệu lực;
  hai là đủ **100 vòng** review thật, mỗi vòng kiểm tra toàn
  bộ web, controller, action, job và lịch chạy đối chiếu Web
  MVC gốc, khuyết điểm phát hiện phải sửa và kiểm lại, không
  đếm hình thức; ba là parent kiểm chứng xong (parent verify)
  toàn bộ bằng chứng và phê duyệt rõ ràng việc xóa.
- Thứ tự thực hiện khi cổng mở: parent kiểm chứng và phê
  duyệt trước, sau đó mới xóa thư mục Web MVC của cổng này,
  giữ lại API cùng các phụ thuộc dùng chung đã tách sao cho
  API vẫn dựng và chạy được, rồi kiểm tra trực tiếp cổng
  Next.js sau xóa, commit và đẩy mã, cuối cùng xóa branch đã
  hợp nhất. Không slice nào tự xóa Web MVC, worker không tự
  hợp nhất và không tự đẩy mã; mọi bước xóa đều do parent thực
  hiện hoặc phê duyệt. Sau khi xóa, nguồn .NET của cổng này
  chỉ giữ API.
- Trước khi đủ 100 vòng, Web MVC gốc giữ nguyên làm mốc đối
  chiếu cho từng vòng review; không xóa sớm, không xóa từng
  phần để lấy số và không ghi cổng xóa thành đã mở.

### Residual thật còn lại

Residual là phần còn tồn đọng thật, không bị số 112/112 che đi:

- Residual e2e dot55 chưa chạy lại vòng 54: bộ
  `tests/e2e/dot55-catalog.spec.ts` cùng bước thiết lập và cấu
  hình riêng còn trên cây mã, nhưng slice này không chạy, số
  dòng trong spec là số đo đợt dot55 cần đối chiếu lại khi
  chạy thật; không ghi thành PASS vòng 54.
- Residual cột `Name` và `nvarchar` GBK: cột `Name` kiểu
  `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu
  tên, ví dụ tên mục từ và tên chi tiết mục từ lưu qua API có
  thể bị cắt dấu ở tầng cột dù tầng ghi đã sửa cách gửi chuỗi;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production riêng, gồm rà soát độ dài cột,
  sao lưu, chuyển đổi dữ liệu cũ và kiểm tra lại dấu tiếng
  Việt sau chuyển đổi, không tự làm trong slice tài liệu này
  và không ghi là đã hết mất dấu. Đây là residual dấu tiếng
  Việt ở tầng dữ liệu, khác với chữ hiển thị trong `src` đã rà
  soát sạch ở vòng này.
- Residual ký tự CJK ở `/co-so`: tên cơ sở demo còn ký tự CJK
  hiển thị tại trang `/co-so`, chờ tên bệnh viện thật mới thay
  được; không tự bịa tên bệnh viện và không ghi tên demo thành
  tên thật. Khi có tên bệnh viện thật, thay ở dữ liệu tổ chức
  rồi kiểm tra lại trang `/co-so` và các nơi hiển thị tên cơ
  sở trước khi ghi residual này là đã đóng.
- Residual trình đọc màn hình: kiểm thử bằng trình đọc màn
  hình thật (screen-reader) đang BLOCKED trong máy ảo (VM) vì
  không có NVDA, VoiceOver hay Orca; các kiểm tra vai trò,
  nhãn và tiêu điểm tự động không thay thế được trình đọc màn
  hình thật, nên chưa kiểm được bằng trình đọc màn hình thật
  thì không ghi thành PASS.
- Residual Web MVC: Web MVC chưa xóa, cổng xóa cần đủ 100 vòng
  review thật cộng parent kiểm chứng (parent verify) theo quy
  trình đã ghi ở trên; mới tới vòng 54/100 nên chưa xét xóa
  được.
- Residual phân trang `clientPaging`: một số lưới dữ liệu còn
  phân trang phía trình duyệt (`clientPaging`), tức tải danh
  sách rồi chia trang tại trình duyệt thay vì phân trang phía
  máy chủ; cần rà soát hiệu năng khi dữ liệu production lớn
  hơn dữ liệu demo, không ghi thành đã tối ưu.
- Residual mẫu số: 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực 112
  mục theo quyết định đã ghi; nếu sau này cần chuyển cổng
  chiều ra phải thiết kế chuyển hướng phía máy chủ không lộ
  khóa phiên và mở mục mới, không hồi sinh action gốc.
- Residual kiểm chứng vòng 54: slice 6 không chạy kiểm tra
  trực tiếp, không đăng nhập thật và không chụp màn hình; kết
  quả kiểm tra trên web thật, ảnh chụp desktop và mobile,
  phiên đăng nhập không hết hạn sớm đều là việc chưa kiểm
  trong slice này. Không ghi các việc chưa kiểm này thành
  PASS.
- Cổng bộ nhớ (RAM gate) cho dựng và kiểm tra trực tiếp giữ
  nguyên giao thức đã chốt: heap1536, bộ nhớ khả dụng tối
  thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng
  khi bộ nhớ khả dụng dưới 1400MB. Slice tài liệu này không
  dựng bản dựng nặng nên không tiêu thụ cổng bộ nhớ.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
parent đọc lại:

1. Báo cáo tách bạch số mục với số vòng: ma trận **112/112
   mục** PASS live từ vòng 24 là số mục, vòng review **54/100**
   đang thực hiện là số vòng, còn 46 vòng nữa mới đủ 100 vòng;
   hai số không thay thế nhau.
2. Phạm vi slice 6 chỉ gồm tài liệu trong `docs/**` (tài liệu
   này và mục vòng 54 cuối ma trận) cùng guard
   `tests/unit/round54-s6-docs.test.ts`; không sửa logic,
   không sửa mã nguồn trong `src`, không tự nâng PASS và không
   bịa kết quả chưa kiểm.
3. Rà soát tiếng Việt có dấu và CJK phải quét toàn bộ `src`
   (kể cả trang chủ và `/co-so` từng bị loại trừ theo phân
   slice) cùng toàn bộ `docs`, với danh sách cho phép hẹp chỉ
   tên riêng và thuật ngữ chuẩn; kết quả tại nền là 0 ký tự
   CJK, 0 chuỗi thiếu dấu trong `src` và một dòng slug thiếu
   dấu trong tài liệu cũ đã sửa bằng dấu huyền ngược, rồi khóa
   guard chống tái phát thay vì sửa bừa tên riêng.
4. Ghi mẫu 3 một xanh `#003087` là hướng giao diện bắt buộc và
   residual màu xanh lá của vòng 53 đã đóng theo bằng chứng
   quét tại nền `2aba93792`; không nới khóa kiểm thử để che
   khuyết điểm.
5. Ghi e2e dot55 còn trên cây mã với giao thức đăng nhập một
   lần duy nhất và mật khẩu qua biến môi trường; slice này
   không chạy e2e dot55 nên không ghi kết quả vòng 54 thành
   PASS, số dòng trong spec phải đối chiếu lại khi chạy thật.
6. Số liệu vòng 54 phải đếm bằng lệnh thật trên cây mã tại nền
   `2aba93792` và ghi kèm lệnh đếm, gồm 38 trang, 35 tuyến
   API, 446 file kiểm thử đơn vị và 156 file tài liệu tại nền.
7. Guard chống số đếm cũ phải đối chiếu số ghi trong tài liệu
   và mục vòng 54 của ma trận với cây mã thật, khóa mục cuối
   của ma trận là vòng 54, và đỏ khi số đếm ghi lại của vòng
   trước hoặc khi tệp bị xóa dưới mức nền.
8. Ghi quy trình cổng xóa Web MVC đầy đủ: cổng chưa mở, chưa
   xóa Web MVC vì mới tới vòng 54/100, chỉ xét xóa khi ma trận
   112/112, đủ 100 vòng review thật và parent kiểm chứng xong
   rồi phê duyệt rõ ràng; Web MVC gốc vẫn còn trên cây mã,
   không slice nào tự xóa Web MVC.
9. Ghi residual thật còn lại nguyên trạng, trọng tâm vòng này
   là dấu tiếng Việt ở tầng dữ liệu cột `Name` `varchar` GBK
   chờ quyết định migration `nvarchar` production, ký tự CJK
   tên cơ sở ở `/co-so` chờ tên bệnh viện thật, e2e dot55 chưa
   chạy lại và trình đọc màn hình thật BLOCKED trong máy ảo,
   kèm Web MVC chưa xóa, phân trang `clientPaging` phía trình
   duyệt, 18 mục BLOCKED và 1 mục MISSING ngoài mẫu số hiệu
   lực, kiểm chứng live vòng 54 chưa chạy trong slice 6; không
   dùng số 112/112 để che residual.

## 3. Development (thực hiện)

- `docs/round54-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với vòng review 54/100 đang
  thực hiện và tiến độ còn 46 vòng tới 100 vòng, rà soát tiếng
  Việt có dấu và CJK toàn bộ `src` cùng `docs` cho 0 vi phạm
  ngoài danh sách cho phép, mẫu 3 một xanh `#003087` với
  residual xanh lá đã đóng tại nền, e2e dot55 còn trên cây mã
  nhưng chưa chạy lại vòng 54, số liệu đếm thật tại nền
  `2aba93792` kèm lệnh đếm, quy trình cổng xóa Web MVC, chưa
  xóa Web MVC, residual thật còn lại và quy trình sáu bước của
  slice 6.
- `docs/review100-matrix.md`: bổ sung mục vòng 54 vào cuối ma
  trận với cùng bộ trạng thái, số đếm tại nền `2aba93792`, sổ
  vòng review 54/100, kết quả rà soát dấu tiếng Việt và CJK,
  mẫu 3 một xanh, e2e dot55 chưa chạy lại, quy trình cổng xóa
  và residual trọng tâm `nvarchar`, trình đọc màn hình thật,
  ký tự CJK tên cơ sở; không sửa các mục lịch sử phía trên.
- `docs/round33-s4-workflow.md`: đặt từng slug route trong dấu
  huyền ngược ở hai chỗ liệt kê, sửa dòng chữ hiển thị thiếu
  dấu duy nhất phát hiện khi rà soát; đồng thời gỡ mục cho
  phép đã stale của cụm slug đó khỏi ba guard dấu tiếng Việt
  cũ (`dot3354`, `dot3398`, vòng 19) để danh sách cho phép
  không còn che chữ thiếu dấu, và bổ sung hai tệp guard tài
  liệu vòng 52–53 vào danh sách cho phép CJK của guard vòng 19
  (chỉ khoảng ký tự trong biểu thức cấm CJK; guard này đỏ sẵn
  tại nền vì danh sách chốt từ vòng 52).
- `tests/unit/round54-s6-docs.test.ts`: guard quét toàn bộ
  `src` và `docs` khóa 0 ký tự CJK và 0 chuỗi tiếng Việt thiếu
  dấu ngoài danh sách cho phép, chống số đếm cũ đối chiếu tài
  liệu và mục vòng 54 của ma trận với cây mã thật, khóa tách
  bạch số mục với số vòng, mục cuối ma trận là vòng 54, mẫu 3
  một xanh, e2e dot55 chưa chạy lại, quy trình cổng xóa chưa
  mở, residual còn lại, thứ tự sáu bước và tiếng Việt đầy đủ
  dấu.
- Toàn bộ nội dung mới viết tiếng Việt đầy đủ dấu; tên branch,
  tên tệp, lệnh đếm và tên kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy targeted guard mới `tests/unit/round54-s6-docs.test.ts`
  bằng vitest trong worktree slice 6, dùng `node_modules` sẵn
  có qua symlink không commit nếu cần, không đăng nhập thật,
  không dựng bản dựng nặng và không chạy kiểm tra trực tiếp
  trong slice tài liệu này. Guard phải xanh; kết quả số lượng
  kiểm thử đạt ghi trong báo cáo của slice cho parent, không
  ghi trước kết quả chưa chạy vào tài liệu.
- Chạy kèm guard tài liệu vòng 50, vòng 51, vòng 52 và vòng 53
  cùng guard dấu tiếng Việt vòng 50, vòng 51 để bảo đảm mục
  vòng 54 bổ sung vào ma trận không làm đỏ guard cũ.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `2aba93792`
  bằng các lệnh đã ghi ở mục 1: 38 trang, 35 tuyến API,
  **446 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối,
  156 file tài liệu tại nền (157 file sau khi thêm tài liệu
  này) và 164 tệp mã nguồn trong `src`.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Tài liệu ghi cùng một bộ trạng thái: ma trận **112/112 mục**
  PASS live từ vòng 24 tách bạch với vòng review **54/100**
  đang thực hiện, rà soát dấu tiếng Việt và CJK cho 0 vi phạm
  ngoài danh sách cho phép tại nền, mẫu 3 một xanh `#003087`,
  e2e dot55 chưa chạy lại vòng 54, số đếm cây mã tại nền
  `2aba93792`, mục cuối ma trận là vòng 54, quy trình cổng xóa
  Web MVC chưa mở, chưa xóa Web MVC, residual thật còn lại giữ
  nguyên.
- Slice 6 không sửa logic, không sửa mã nguồn trong `src`,
  không đăng nhập thật, không tự nâng PASS, không bịa kết quả
  chưa kiểm và không đụng cây HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r54-baseweb-s6` trong
  worktree duy nhất `~/workspace/wt-r54-s6`; không tự hợp
  nhất, không tự đẩy mã. Parent kiểm chứng rồi mới hợp nhất,
  đẩy mã và xóa branch đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này thêm một tài liệu mới, một guard
  mới và bổ sung mục cuối ma trận; xung đột chỉ có thể xảy ra
  nếu slice song song cùng sửa cuối ma trận hoặc thêm tệp
  trùng tên. Guard dùng mức tối thiểu tại nền nên slice song
  song vòng 54 thêm tệp kiểm thử, tài liệu hoặc mã nguồn
  không làm guard này đỏ oan; ngược lại, slice song song thêm
  chuỗi hiển thị thiếu dấu hoặc ký tự CJK vào `src`/`docs` sẽ
  làm guard này đỏ đúng mục đích khóa dấu tiếng Việt.
