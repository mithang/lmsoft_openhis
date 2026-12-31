# Vòng 53 — tài liệu review web-base-web (slice 6)

- Nền: `c473adfb4` trên `V2.2`, branch
  `dot-r53-baseweb-s6`, worktree duy nhất
  `~/workspace/wt-r53-s6`.
- Phạm vi duy nhất của slice 6: tài liệu trong `docs/**`
  (tài liệu này `docs/round53-s6-workflow.md` và mục vòng 53
  bổ sung vào cuối `docs/review100-matrix.md`) cùng guard
  `tests/unit/round53-s6-docs.test.ts`. Không sửa logic,
  không sửa mã nguồn trong `src`, không đăng nhập thật, không
  dựng bản dựng nặng (build), không tự nâng PASS, không tự
  hợp nhất (merge), không tự đẩy mã (push), không xóa Web MVC
  và không đụng cây HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `c473adfb4` và số đếm trực tiếp trên cây mã thật. Việc chưa
  kiểm ở vòng 53 thì ghi rõ là chưa kiểm;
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
| Vòng review | **53/100** đang thực hiện | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 53 là vòng đang thực hiện, chưa đủ 100 vòng |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng
  24, giữ nguyên qua vòng 25 tới vòng 52 theo
  `docs/review100-matrix.md` và các slice đã hợp nhất tới nền
  `c473adfb4`. Slice tài liệu này không tự nâng mục nào,
  không tự suy bằng chứng kiểm tra trực tiếp vòng 53; parent
  kiểm chứng bằng chứng của từng mục trước khi chốt chính
  thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
  Như vậy 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực.
- Vòng 52 đã hợp nhất tới nền `c473adfb4` trên `V2.2`. Vòng 53
  là vòng review tiếp theo sau vòng 52, tức vòng review
  **53/100**, vòng 53 đang thực hiện: mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện
  phải sửa và kiểm lại; không đếm hình thức và không cộng dồn
  số slice thành số vòng. Số mục 112/112 không thay thế số
  vòng 53/100, và số vòng 53/100 không làm thay đổi số mục
  112/112. Tiến độ review tới mục tiêu 100 vòng: đã qua 52
  vòng, vòng 53 đang thực hiện, còn 47 vòng nữa mới đủ 100
  vòng review thật.

### Mẫu 3 một xanh và bỏ `#047857`

- Hướng giao diện bắt buộc vẫn là mẫu 3 do người dùng đã chọn:
  thanh trên xanh biển đậm `#003087` chữ trắng, menu ngang ngay
  dưới thanh trên, không sidebar, tổng thể trắng trong và
  nghiêm túc đúng chất hệ thống thông tin bệnh viện, nội dung
  full màn hình không gom vào giữa, cấm gradient và cấm thẻ
  nhiều màu, bảng và chữ là trung tâm. Mẫu 3 là một xanh duy
  nhất: một màu xanh biển `#003087` làm màu nhấn trên nền trắng
  và xám nhạt, không thêm xanh thứ hai.
- Màu xanh lá `#047857` nằm ngoài bảng màu mẫu 3 một xanh nên
  phải bỏ `#047857` khỏi giao diện. Tại nền `c473adfb4`, màu
  này còn thật trong `src/app/globals.css`: biến
  `--his-success: #047857;` và một khai báo
  `background-color: #047857;`, cùng một dòng chú thích nhắc
  lại mã màu cũ. Đây là khuyết điểm trình bày thật đã ghi từ
  vòng 52, không phải màu trạng thái được phép giữ.
- Slice tài liệu này không sửa `src` nên không ghi việc bỏ
  `#047857` thành đã xong: việc bỏ màu xanh lá thuộc slice
  giao diện/CSS của vòng 53, gồm thay biến trạng thái thành
  công và chấm trạng thái phiên về bảng màu mẫu 3 một xanh
  `#003087` hoặc chữ và biểu tượng trên nền trắng, rồi cập
  nhật các khóa kiểm thử cũ còn khóa nguyên mã màu xanh lá.
  Parent kiểm chứng trên cây mã và trên web thật sau khi slice
  phụ trách bàn giao; trước khi có bằng chứng đó, residual
  `#047857` vẫn còn mở.
- Không nới khóa kiểm thử và không thêm `#047857` vào danh sách
  cho phép để che khuyết điểm; khóa đỏ vì màu xanh lá ngoài
  bảng màu mẫu 3 chỉ hết khi mã nguồn thật đã bỏ màu đó.

### Kiểm thử đầu-cuối dot55 (e2e dot55)

- Bộ kiểm thử đầu-cuối dot55 còn trên cây mã tại nền
  `c473adfb4`: `tests/e2e/dot55-catalog.spec.ts` kiểm danh mục
  dùng chung chỉ đọc (khoa, dân tộc, quốc tịch, tính chất bệnh
  nhân, khu bệnh, nhóm thu phí, phương thức trả tiền mặt,
  `Sys_Items`) với số dòng thật, tìm kiếm lọc đúng và phân
  trang; `tests/e2e/dot55.setup.ts` là bước thiết lập phiên;
  `playwright.dot55.config.ts` là cấu hình riêng trỏ tới cổng
  staging của vòng dot55, không sửa cấu hình mặc định.
- Giao thức an toàn của e2e dot55 giữ nguyên: đăng nhập đúng
  một lần duy nhất trong bước thiết lập, mọi kiểm thử tái dùng
  phiên đã lưu, mật khẩu chỉ lấy qua biến môi trường lúc chạy
  và không ghi vào tệp, không có kiểm thử sai mật khẩu, đăng
  nhập thất bại thì dừng cả bộ và không thử lại.
- Slice tài liệu này không chạy e2e dot55, không đăng nhập
  thật và không dựng bản dựng nặng, nên không ghi kết quả chạy
  e2e dot55 vòng 53 thành PASS. Số dòng ghi trong spec là số
  đo của đợt dot55; khi parent chạy lại trên web thật phải đối
  chiếu lại số dòng hiện tại thay vì đọc số cũ thành trạng
  thái hiện tại.

### Số liệu đếm trực tiếp trên cây mã tại nền `c473adfb4`

Số liệu dưới đây đếm bằng lệnh thật chạy trong thư mục
`nextjs/apps/web-base-web` của worktree tại nền `c473adfb4`,
trước khi slice này thêm tài liệu và guard vòng 53:

```sh
find src/app -name 'page.tsx' | wc -l
# 38
find src/app/api -name 'route.ts' | wc -l
# 35
ls tests/unit/*.test.ts | wc -l
# 439
find tests/e2e -type f | wc -l
# 7
ls docs/*.md | wc -l
# 155
find src \( -name '*.ts' -o -name '*.tsx' \) | wc -l
# 164
```

| Hạng mục đếm | Số thật tại nền | Cách hiểu |
| --- | --- | --- |
| Trang (`page.tsx`) | **38 trang** | 38 tệp trang trong `src/app`, gồm trang chủ, đăng nhập và các trang nghiệp vụ |
| Tuyến API (`route.ts`) | **35 tuyến API** | 35 route handler, toàn bộ nằm dưới `src/app/api` |
| Kiểm thử đơn vị | **439 file** | 439 tệp `tests/unit/*.test.ts` tại nền; guard vòng 53 là file thứ 440 |
| Kiểm thử đầu-cuối | **7 tệp** | 7 tệp trong `tests/e2e` (gồm tệp thiết lập dot55, dot56 và dot62) |
| Tài liệu | **155 file** | 155 tệp `docs/*.md` tại nền; tài liệu vòng 53 này là tệp thứ 156 |
| Mã nguồn | **164 tệp** | 164 tệp `.ts` và `.tsx` trong `src` |

- Số trang và số tuyến API là số đếm cấu trúc cây mã, không
  phải bằng chứng kiểm tra trực tiếp; không suy từ số đếm này
  rằng từng trang hay từng tuyến đã đạt PASS live vòng 53.
- Guard mới `tests/unit/round53-s6-docs.test.ts` chống số đếm
  cũ (stale counts): guard đọc số đếm ghi trong tài liệu này
  và trong mục vòng 53 của ma trận, đối chiếu với số tệp thật
  trên cây mã theo mức tối thiểu tại nền cộng tệp mới của
  slice này, để slice song song thêm mới không đỏ oan nhưng
  xóa bớt dưới mức nền hoặc ghi lại số đếm của vòng trước thì
  đỏ. Guard cũng khóa mục cuối của ma trận là vòng 53.

### Quy trình cổng xóa Web MVC (deletion gate)

- **Cổng xóa Web MVC chưa mở** (deletion gate chưa mở). Dù ma
  trận ghi 112/112 mục PASS live từ vòng 24, số vòng review
  thật mới tới vòng 53, tức **53/100** đang thực hiện, chưa đủ
  100 vòng review thật và parent chưa kiểm chứng xong để phê
  duyệt xóa. Ghi rõ: **chưa xóa Web MVC** ở vòng 53.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng thư mục
  `Controllers` của nó vẫn tồn tại trên cây mã tại nền
  `c473adfb4`.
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

- Residual màu xanh lá `#047857`: tại nền `c473adfb4` màu này
  còn trong `src/app/globals.css` ngoài bảng màu mẫu 3 một
  xanh `#003087`; phải bỏ `#047857` ở slice giao diện/CSS của
  vòng 53 và parent kiểm chứng lại, slice tài liệu này không
  ghi thành đã bỏ.
- Residual e2e dot55 chưa chạy lại vòng 53: bộ
  `tests/e2e/dot55-catalog.spec.ts` cùng bước thiết lập và cấu
  hình riêng còn trên cây mã, nhưng slice này không chạy, số
  dòng trong spec là số đo đợt dot55 cần đối chiếu lại khi
  chạy thật; không ghi thành PASS vòng 53.
- Residual cột `Name` và `nvarchar` GBK: cột `Name` kiểu
  `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu
  tên, ví dụ tên mục từ và tên chi tiết mục từ lưu qua API có
  thể bị cắt dấu ở tầng cột dù tầng ghi đã sửa cách gửi chuỗi;
  migration `nvarchar` cho môi trường production chờ quyết
  định migration production riêng, gồm rà soát độ dài cột,
  sao lưu, chuyển đổi dữ liệu cũ và kiểm tra lại dấu tiếng
  Việt sau chuyển đổi, không tự làm trong slice tài liệu này
  và không ghi là đã hết mất dấu.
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
  trình đã ghi ở trên; mới tới vòng 53/100 nên chưa xét xóa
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
- Residual kiểm chứng vòng 53: slice 6 không chạy kiểm tra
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
   mục** PASS live từ vòng 24 là số mục, vòng review **53/100**
   đang thực hiện là số vòng, còn 47 vòng nữa mới đủ 100 vòng;
   hai số không thay thế nhau.
2. Phạm vi slice 6 chỉ gồm tài liệu trong `docs/**` (tài liệu
   này và mục vòng 53 cuối ma trận) cùng guard
   `tests/unit/round53-s6-docs.test.ts`; không sửa logic,
   không sửa mã nguồn trong `src`, không tự nâng PASS và không
   bịa kết quả chưa kiểm.
3. Ghi mẫu 3 một xanh `#003087` là hướng giao diện bắt buộc và
   màu xanh lá `#047857` phải bỏ khỏi giao diện; tại nền màu
   xanh lá còn thật trong `src/app/globals.css` nên ghi là
   residual đang xử lý ở slice giao diện/CSS vòng 53, không
   ghi thành đã bỏ và không nới khóa để che.
4. Ghi e2e dot55 còn trên cây mã với giao thức đăng nhập một
   lần duy nhất và mật khẩu qua biến môi trường; slice này
   không chạy e2e dot55 nên không ghi kết quả vòng 53 thành
   PASS, số dòng trong spec phải đối chiếu lại khi chạy thật.
5. Số liệu vòng 53 phải đếm bằng lệnh thật trên cây mã tại nền
   `c473adfb4` và ghi kèm lệnh đếm, gồm 38 trang, 35 tuyến
   API, 439 file kiểm thử đơn vị và 155 file tài liệu tại nền.
6. Guard chống số đếm cũ phải đối chiếu số ghi trong tài liệu
   và mục vòng 53 của ma trận với cây mã thật, khóa mục cuối
   của ma trận là vòng 53, và đỏ khi số đếm ghi lại của vòng
   trước hoặc khi tệp bị xóa dưới mức nền.
7. Ghi quy trình cổng xóa Web MVC đầy đủ: cổng chưa mở, chưa
   xóa Web MVC vì mới tới vòng 53/100, chỉ xét xóa khi ma trận
   112/112, đủ 100 vòng review thật và parent kiểm chứng xong
   rồi phê duyệt rõ ràng; Web MVC gốc vẫn còn trên cây mã,
   không slice nào tự xóa Web MVC.
8. Ghi residual thật còn lại nguyên trạng, trọng tâm vòng này
   là bỏ `#047857` về mẫu 3 một xanh, e2e dot55 chưa chạy lại,
   cột `Name` `varchar` GBK chờ quyết định migration
   `nvarchar` production, ký tự CJK ở `/co-so` chờ tên bệnh
   viện thật và trình đọc màn hình thật BLOCKED trong máy ảo,
   kèm Web MVC chưa xóa, phân trang `clientPaging` phía trình
   duyệt, 18 mục BLOCKED và 1 mục MISSING ngoài mẫu số hiệu
   lực, kiểm chứng live vòng 53 chưa chạy trong slice 6; không
   dùng số 112/112 để che residual.

## 3. Development (thực hiện)

- `docs/round53-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với vòng review 53/100 đang
  thực hiện và tiến độ còn 47 vòng tới 100 vòng, mẫu 3 một
  xanh `#003087` và việc bỏ `#047857` còn là residual tại nền,
  e2e dot55 còn trên cây mã nhưng chưa chạy lại vòng 53, số
  liệu đếm thật tại nền `c473adfb4` kèm lệnh đếm, quy trình
  cổng xóa Web MVC, chưa xóa Web MVC, residual thật còn lại
  và quy trình sáu bước của slice 6.
- `docs/review100-matrix.md`: bổ sung mục vòng 53 vào cuối ma
  trận với cùng bộ trạng thái, số đếm tại nền `c473adfb4`, sổ
  vòng review 53/100, mẫu 3 một xanh và residual `#047857`,
  e2e dot55 chưa chạy lại, quy trình cổng xóa và residual
  trọng tâm `nvarchar`, trình đọc màn hình thật, ký tự CJK tên
  cơ sở; không sửa các mục lịch sử phía trên.
- `tests/unit/round53-s6-docs.test.ts`: guard chống số đếm cũ
  đối chiếu tài liệu và mục vòng 53 của ma trận với cây mã
  thật, khóa tách bạch số mục với số vòng, mục cuối ma trận
  là vòng 53, mẫu 3 một xanh và residual bỏ `#047857`, e2e
  dot55 chưa chạy lại, quy trình cổng xóa chưa mở, residual
  còn lại, thứ tự sáu bước và tiếng Việt đầy đủ dấu.
- Toàn bộ nội dung mới viết tiếng Việt đầy đủ dấu; tên branch,
  tên tệp, lệnh đếm và tên kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy targeted guard mới `tests/unit/round53-s6-docs.test.ts`
  bằng vitest trong worktree slice 6, dùng `node_modules` sẵn
  có qua symlink không commit nếu cần, không đăng nhập thật,
  không dựng bản dựng nặng và không chạy kiểm tra trực tiếp
  trong slice tài liệu này. Guard phải xanh; kết quả số lượng
  kiểm thử đạt ghi trong báo cáo của slice cho parent, không
  ghi trước kết quả chưa chạy vào tài liệu.
- Chạy kèm guard tài liệu vòng 47, vòng 48, vòng 50, vòng 51
  và vòng 52 để bảo đảm mục vòng 53 bổ sung vào ma trận không
  làm đỏ guard cũ.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `c473adfb4`
  bằng các lệnh đã ghi ở mục 1: 38 trang, 35 tuyến API,
  **439 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối,
  155 file tài liệu tại nền (156 file sau khi thêm tài liệu
  này) và 164 tệp mã nguồn trong `src`.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Tài liệu ghi cùng một bộ trạng thái: ma trận **112/112 mục**
  PASS live từ vòng 24 tách bạch với vòng review **53/100**
  đang thực hiện, mẫu 3 một xanh `#003087` với residual bỏ
  `#047857` còn mở tại nền, e2e dot55 chưa chạy lại vòng 53,
  số đếm cây mã tại nền `c473adfb4`, mục cuối ma trận là vòng
  53, quy trình cổng xóa Web MVC chưa mở, chưa xóa Web MVC,
  residual thật còn lại giữ nguyên.
- Slice 6 không sửa logic, không sửa mã nguồn trong `src`,
  không đăng nhập thật, không tự nâng PASS, không bịa kết quả
  chưa kiểm và không đụng cây HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r53-baseweb-s6` trong
  worktree duy nhất `~/workspace/wt-r53-s6`; không tự hợp
  nhất, không tự đẩy mã. Parent kiểm chứng rồi mới hợp nhất,
  đẩy mã và xóa branch đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này thêm một tài liệu mới, một guard
  mới và bổ sung mục cuối ma trận; xung đột chỉ có thể xảy ra
  nếu slice song song cùng sửa cuối ma trận hoặc thêm tệp
  trùng tên. Guard dùng mức tối thiểu tại nền nên slice song
  song vòng 53 thêm tệp kiểm thử, tài liệu hoặc mã nguồn
  không làm guard này đỏ oan. Nếu slice giao diện/CSS vòng 53
  bỏ xong `#047857` trước khi hợp nhất, câu ghi residual tại
  nền `c473adfb4` vẫn đúng theo mốc nền và parent cập nhật
  trạng thái đóng residual khi kiểm chứng.
