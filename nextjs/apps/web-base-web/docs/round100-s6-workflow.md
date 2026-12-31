# Vòng 100 — tài liệu review web-base-web (slice S6 docs)

- Nền: `f344af86e` trên `V2.2`, branch `dot-r100-baseweb-s6`,
  worktree riêng `~/workspace/wt-r100-s6`.
- Phạm vi duy nhất của slice S6 vòng 100: tài liệu này
  `docs/round100-s6-workflow.md` và guard
  `tests/unit/round100-s6-docs.test.ts`. Không sửa logic, không
  sửa mã nguồn trong `src`, không sửa ma trận
  `docs/review100-matrix.md`, không sửa tài liệu khác, không
  đăng nhập thật, không dựng bản dựng nặng, không tự nâng PASS,
  không tự hợp nhất, không tự đẩy mã, không xóa Web MVC và
  không đụng cây HO71. Nếu worktree bị chặn execution-risk thì
  dừng và báo parent, không tự ý đổi phạm vi.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `f344af86e` và số đếm trực tiếp trên cây mã thật. Việc chưa
  kiểm ở vòng 100 thì ghi rõ là chưa kiểm; không bịa kết quả
  chưa kiểm thành PASS.
- Quy trình bắt buộc của slice này đủ sáu bước:
  Planning → Review → Development → Testing → Review →
  Publishing. Bước Publishing thuộc parent: worker chỉ commit
  trên branch của slice và báo cáo, parent kiểm chứng rồi mới
  hợp nhất, đẩy mã và xóa branch đã hợp nhất.

## 1. Planning (kế hoạch)

### Tách bạch số mục và số vòng

Hai con số sau đây đo hai thứ khác nhau và phải báo cáo tách
bạch, không đọc lẫn nhau, hai số không thay thế nhau:

| Chỉ số | Giá trị | Ý nghĩa |
| --- | --- | --- |
| Ma trận mục | **112/112 mục** PASS live | Số mục chức năng trên mẫu số hiệu lực 112 mục, đạt PASS live từ vòng 24 và giữ nguyên qua các vòng sau |
| Vòng review | **100/100** đang thực hiện | Vòng review thật thứ 100 hướng tới mục tiêu 100 vòng; vòng 100 đang thực hiện, chưa chốt và chưa được parent kiểm chứng xong |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng
  24, giữ nguyên qua các vòng sau tới nền `f344af86e` theo
  `docs/review100-matrix.md` và các slice đã hợp nhất tới nền.
  Slice tài liệu này không tự nâng mục nào, không tự suy bằng
  chứng kiểm tra trực tiếp vòng 100; parent kiểm chứng bằng
  chứng của từng mục trước khi chốt chính thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
  Như vậy 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực.
- Các vòng trước đã hợp nhất trọn vẹn tới nền `f344af86e` trên
  `V2.2`. Vòng 100 là vòng review cuối theo mục tiêu, tức vòng
  review **100/100**, vòng 100 đang thực hiện và chưa chốt:
  mỗi vòng chỉ tính khi là lượt kiểm tra thật trên toàn bộ web,
  controller, action, job và lịch chạy đối chiếu Web MVC gốc,
  khuyết điểm phát hiện phải sửa và kiểm lại; không đếm hình
  thức và không cộng dồn số slice thành số vòng.
  Số mục 112/112 không thay thế số vòng 100/100, và số vòng 100/100
  không làm thay đổi số mục 112/112. Đạt con số vòng 100/100
  trong lúc đang thực hiện không tự mở cổng xóa Web MVC và
  không thay thế parent verify; cổng xóa chỉ xét sau khi vòng
  100 hoàn tất thật và parent kiểm chứng xong.

### Số đếm thật tại nền `f344af86e`

Đếm trực tiếp trên cây mã tại nền, lệnh đếm chạy trong thư mục
`nextjs/apps/web-base-web`:

| Hạng mục | Lệnh đếm | Số đếm tại nền |
| --- | --- | --- |
| Trang | `find src/app -name 'page.tsx' \| wc -l` | **38 trang** |
| Tuyến API | `find src/app/api -name 'route.ts' \| wc -l` | **35 tuyến API** |
| Kiểm thử đơn vị | `ls tests/unit/*.test.ts \| wc -l` | **763 file** \| 763 tệp kiểm thử đơn vị tại nền, 764 file sau khi thêm guard vòng 100 |
| Tài liệu | `ls docs/*.md \| wc -l` | **285 file** \| 285 tệp tài liệu tại nền, 286 file sau khi thêm tài liệu vòng 100 |
| Mã nguồn | `find src \( -name '*.ts' -o -name '*.tsx' \) \| wc -l` | 167 tệp `.ts`/`.tsx` trong `src` |
| Kiểm thử đầu-cuối | `find tests/e2e -type f \| wc -l` | 7 tệp kiểm thử đầu-cuối |

Số đếm trên là số tại nền cộng phần slice này thêm vào; các
slice vòng 100 khác hợp nhất sau sẽ làm số file tăng thêm, nên
guard chỉ khóa số đếm tối thiểu theo nền, không khóa cứng tổng
số sau hợp nhất. Guard đồng thời chống số đếm cũ bị đọc thành
trạng thái hiện tại: số vòng, số file và mã nền của vòng trước
không được xuất hiện như trạng thái vòng 100 trong tài liệu này.

### Residual trung thực còn lại

- Nợ web-check vòng 95: kiểm tra trực tiếp vòng 95 bị chặn ở
  bước dựng bản dựng do lỗi lint (BLOCKED-BUILD lint) nên chưa
  có bằng chứng live của vòng 95, không ghi thành PASS live.
  Slice S7 vòng 95 đã sửa lỗi lint đó và đã hợp nhất vào nền
  từ các vòng trước, nhưng việc sửa mã chưa thay thế bằng chứng
  live: vòng 100 web-checker phải rebuild/live-check (dựng lại
  bản dựng rồi kiểm tra trực tiếp trên web thật) để đóng nợ
  web-check vòng 95, gồm kiểm tra cây điều hướng (tree),
  phiên chờ không hoạt động (idle) và đăng xuất (logout) dưới cổng
  bộ nhớ RAM gate heap1536 và bộ nhớ khả dụng tối thiểu
  1400MB. Trước khi rebuild/live-check vòng 100 chạy xong và
  parent kiểm chứng, nợ web-check vòng 95 vẫn còn mở.
  Bằng chứng live đóng nợ của vòng 96, vòng 97, vòng 98 và
  vòng 99 cũng chưa nằm trong slice tài liệu này, nên
  không ghi vòng 96 đã đóng nợ, không ghi vòng 97 đã đóng nợ,
  không ghi vòng 98 đã đóng nợ và không ghi vòng 99 đã đóng nợ
  web-check vòng 95; vòng 100 web-checker phải
  rebuild/live-check và parent kiểm chứng mới đóng được.
- Các nợ web-check cũ hơn vẫn chưa đóng trong tài liệu này:
  web-check vòng 84 còn nợ do RAM (bộ nhớ khả dụng chưa đạt
  cổng RAM gate heap1536 với bộ nhớ khả dụng tối thiểu 1400MB
  khi tới lượt kiểm tra, nên vòng 84 nợ bằng chứng live);
  bằng chứng web-check vòng 85, vòng 86, vòng 87, vòng 88,
  vòng 89, vòng 90, vòng 91, vòng 92, vòng 93 và vòng 94 cũng
  còn nợ chưa đóng trong tài liệu này, trong đó nợ web-check
  vòng 93 cũng là BLOCKED-BUILD lint đã được S7 sửa nhưng
  chưa có bằng chứng rebuild live đóng nợ nằm trong slice
  này. Slice này không tự ghi kiểm tra trực tiếp vòng 84, vòng
  85, vòng 86, vòng 87, vòng 88, vòng 89, vòng 90, vòng 91,
  vòng 92, vòng 93, vòng 94, vòng 95, vòng 96, vòng 97, vòng 98,
  vòng 99 hay vòng 100 thành PASS;
  việc đóng bằng chứng live thuộc slice kiểm tra trực tiếp và
  parent kiểm chứng bằng bằng chứng live thật.
- Tên tổ chức demo còn ký tự CJK trong dữ liệu tổ chức tại
  `/co-so`, cụ thể còn 6 ký tự CJK trong mô tả cơ sở demo theo
  ghi nhận trong ma trận, chờ tên bệnh viện thật mới thay
  được; không tự bịa tên bệnh viện và không ghi là đã hết ký
  tự CJK ở dữ liệu demo.
- Cột `Name` kiểu `varchar` theo bảng mã GBK ở tầng dữ liệu
  làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar` cho
  môi trường production chờ quyết định migration production
  riêng, không tự làm migration và không ghi là đã hết mất
  dấu. Guard tiếng Việt đầy đủ dấu ở tầng hiển thị không thay
  thế được migration `nvarchar` ở tầng dữ liệu.
- Kiểm thử trình đọc màn hình thật BLOCKED trong máy ảo vì
  không có NVDA, VoiceOver hay Orca; chưa kiểm bằng trình đọc
  màn hình thật nên không ghi thành PASS.
- Phân trang `clientPaging` phía trình duyệt ở một số lưới dữ
  liệu vẫn là residual đã ghi nhận, chưa đổi sang phân trang
  phía máy chủ trong slice tài liệu này.
- Kiểm tra trực tiếp vòng 100 chưa chạy trong slice tài liệu
  này; bằng chứng live của vòng 100 do slice kiểm tra trực tiếp
  và parent kiểm chứng, không suy từ tài liệu này.
- Test đỏ sẵn trên nền ngoài phạm vi guard của slice này chưa
  đo được trong slice này, không ghi là đã xanh và không che
  bằng số 112/112.
- Không dùng số 112/112 để che residual và không bịa kết quả
  chưa kiểm.

## 2. Review (rà soát kế hoạch)

- Rà soát phạm vi: chỉ hai tệp thuộc slice S6 vòng 100 gồm tài
  liệu này và guard `tests/unit/round100-s6-docs.test.ts`; không
  chồng lấn tệp với các slice vòng 100 khác, không sửa `src`,
  không sửa ma trận, không sửa cấu hình dùng chung.
- Rà soát số liệu: 112/112 mục PASS live và 100/100 vòng review
  ghi tách bạch ở mọi chỗ nhắc tới; số đếm file đối chiếu lệnh
  đếm thật tại nền `f344af86e` trước khi ghi.
- Rà soát cổng xóa Web MVC: cổng xóa Web MVC chưa mở
  (deletion gate chưa mở) tại slice này dù vòng review đã tới
  100/100 đang thực hiện, vì vòng 100 chưa chốt và parent chưa
  kiểm chứng xong để phê duyệt xóa. Cổng xóa Web MVC chỉ mở
  sau parent verify và phê duyệt rõ ràng; worker không xóa
  Web MVC trong bất kỳ trường hợp nào của slice này. Web MVC gốc chưa xóa, thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` vẫn tồn tại tại
  nền; ghi rõ chưa xóa Web MVC ở vòng 100. Không slice nào tự
  xóa Web MVC; chỉ xét xóa khi đủ đồng thời ma trận 112/112
  mục, đủ 100 vòng review thật đã hoàn tất, parent kiểm chứng
  xong (parent verify) và phê duyệt rõ ràng. Sau khi xóa,
  nguồn .NET của cổng này chỉ giữ API cùng phụ thuộc dùng
  chung sao cho API vẫn dựng và chạy được.
- Rà soát an toàn vận hành: không đăng nhập thật trong slice
  này nên không chạm quy tắc đăng nhập; không dựng bản dựng
  nặng nên không chạm cổng bộ nhớ. Điều kiện cho kiểm tra trực
  tiếp vòng 100 giữ nguyên: RAM gate heap1536, bộ nhớ khả dụng
  tối thiểu 1400MB, một bản dựng tại một thời điểm, không ép
  dựng dưới cổng; đăng nhập tối đa một lần với giá trị băm đã
  kiểm tra, thăm dò không hợp lệ trước khi lưu cho 0 lần ghi.

## 3. Development (thực hiện)

- Viết tài liệu này `docs/round100-s6-workflow.md` ghi tách
  bạch 112/112 mục PASS live với vòng review 100/100, quy trình
  sáu bước, số đếm thật tại nền và residual trung thực gồm nợ
  web-check vòng 95 (BLOCKED-BUILD lint, S7 đã sửa, vòng 100
  web-checker phải rebuild/live-check đóng nợ), các nợ
  web-check cũ hơn chưa đóng trong tài liệu này, 6 ký tự CJK
  tại `/co-so` chờ tên bệnh viện thật, cột `Name` kiểu
  `varchar` GBK chờ quyết định migration `nvarchar` và trình
  đọc màn hình thật BLOCKED trong máy ảo.
- Viết guard `tests/unit/round100-s6-docs.test.ts` khóa: tách
  bạch số mục với số vòng, thứ tự sáu bước quy trình, residual
  còn ghi đầy đủ, số đếm ghi trong tài liệu khớp lệnh đếm và
  cây mã thật tại nền theo mức tối thiểu, chống số đếm cũ của
  vòng trước bị đọc thành hiện tại, tài liệu vòng 100 không ký
  tự CJK và tiếng Việt đầy đủ dấu, Web MVC gốc vẫn tồn tại
  trên cây mã, cổng xóa chỉ mở sau parent verify.
- Mọi nội dung tiếng Việt trong tài liệu vòng 100 viết đầy đủ
  dấu; tên tệp, tên branch và định danh mã nguồn giữ nguyên
  trong dấu huyền ngược.

## 4. Testing (kiểm thử)

- Chạy guard vòng 100 bằng vitest trên đúng tệp
  `tests/unit/round100-s6-docs.test.ts` trong worktree của
  slice với heap768; kết quả thật ghi trong báo cáo cho
  parent, không ghi trước kết quả chưa chạy.
- Đồng thời chạy lại guard của vòng review trước (vòng 99)
  làm kiểm tra hồi quy kèm guard vòng 100, kết quả thật ghi
  trong báo cáo cho parent. Toàn bộ bộ kiểm thử đơn vị không
  chạy trong slice này vì bộ nhớ máy ảo hạn chế; test đỏ sẵn
  trên nền ngoài phạm vi hai guard trên chưa đo được trong
  slice này và không ghi là đã xanh.
- Guard đối chiếu số đếm ghi trong tài liệu với cây mã thật:
  số trang, số tuyến API, số file kiểm thử đơn vị, số file tài
  liệu và số tệp mã nguồn phải đạt tối thiểu bằng số tại nền
  cộng phần slice này thêm vào.
- Slice này không chạy kiểm tra trực tiếp, không đăng nhập
  thật và không dựng bản dựng nặng; các kiểm tra đó thuộc
  slice kiểm tra trực tiếp vòng 100 dưới cổng bộ nhớ RAM gate
  heap1536 và bộ nhớ khả dụng tối thiểu 1400MB; slice kiểm tra
  trực tiếp vòng 100 phải rebuild/live-check để đóng nợ
  web-check vòng 95 (BLOCKED-BUILD lint, S7 đã sửa).

## 5. Review (rà soát sau thực hiện)

- Đọc lại toàn bộ tài liệu vòng 100: kiểm tra không chỗ nào đọc
  lẫn 112/112 mục với 100/100 vòng, không ghi vòng 100 là đã
  chốt khi parent chưa kiểm chứng, không ghi cổng xóa Web MVC
  đã mở, không ghi Web MVC đã xóa.
- Kiểm tra residual còn đủ: nợ web-check vòng 95
  BLOCKED-BUILD lint đã được S7 sửa nhưng vòng 100 web-checker
  phải rebuild/live-check mới đóng được, các nợ web-check cũ
  hơn chưa đóng trong tài liệu này, 6 ký tự CJK tại `/co-so`
  chờ tên bệnh viện thật, cột `Name` kiểu `varchar` GBK chờ
  migration `nvarchar`, trình đọc màn hình thật BLOCKED trong
  máy ảo, phân trang `clientPaging` phía trình duyệt, 18 mục
  BLOCKED và 1 mục MISSING `Login/GetUALoginAddres` ngoài mẫu
  số hiệu lực.
- Kiểm tra phạm vi thay đổi bằng trạng thái git: chỉ hai tệp
  thuộc slice S6 vòng 100 thay đổi, không tệp nào trong `src`,
  không đụng cây HO71, không tự hợp nhất và không tự đẩy mã.

## 6. Publishing (xuất bản)

- Publishing thuộc parent. Worker chỉ commit trên branch
  `dot-r100-baseweb-s6` trong worktree riêng
  `~/workspace/wt-r100-s6`, nền `f344af86e`; không tự hợp nhất
  vào `V2.2`, không tự đẩy mã lên remote, parent kiểm chứng
  rồi mới hợp nhất, đẩy mã và xóa branch đã hợp nhất. Worker
  không xóa Web MVC; việc xóa chỉ do parent thực hiện sau khi
  parent verify vòng 100 xong và phê duyệt rõ ràng.
- Báo cáo cho parent gồm branch, commit, số tệp thay đổi, kết
  quả chạy guard vòng 100 thật kèm guard vòng 99 và residual
  còn lại; ghi tách bạch ma trận 112/112 mục PASS live với
  vòng review 100/100, cổng xóa Web MVC chưa mở tại slice này.
