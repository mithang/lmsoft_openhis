# Vòng 41 — tài liệu review web-base-web (slice 6)

- Nền: `155bde540` trên `V2.2`, branch
  `dot-r41-baseweb-s6-docs`, worktree riêng `../wt-r41-s6`.
- Phạm vi duy nhất của slice 6: `nextjs/apps/web-base-web/docs/**`
  cộng một guard kiểm thử tài liệu
  `tests/unit/round41-s6-docs.test.ts` theo mẫu guard sẵn có của
  vòng 40. Không sửa mã nguồn sản phẩm, không sửa
  `src/app/globals.css`, không đăng nhập, không dựng bản dựng,
  không tự nâng PASS, không tự hợp nhất (merge), không tự đẩy mã
  (push), không xóa Web MVC và không đụng cây HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `155bde540` hoặc thông tin vận hành do controller giao kèm
  vòng 41. Kết quả chưa kiểm ở vòng 41 thì ghi rõ là chưa kiểm,
  không bịa kết quả chưa kiểm thành PASS.

## 1. Planning (kế hoạch)

### Tách bạch số mục và số vòng

Hai con số sau đây đo hai thứ khác nhau và phải báo cáo tách
bạch, không đọc lẫn nhau, hai số không thay thế nhau:

| Chỉ số | Giá trị | Ý nghĩa |
| --- | --- | --- |
| Ma trận mục | **112/112 mục** PASS live | Số mục chức năng trên mẫu số hiệu lực 112 mục, đạt PASS live từ vòng 24 và giữ nguyên qua các vòng sau |
| Vòng review | **41/100** | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 41 là vòng tiếp theo sau vòng 40 |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng 24,
  giữ nguyên qua vòng 25 tới vòng 40. Slice tài liệu này không tự
  nâng mục nào, không tự suy bằng chứng kiểm tra trực tiếp vòng
  41; parent kiểm chứng bằng chứng của từng mục trước khi chốt
  chính thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
- Vòng review **41/100**: mỗi vòng chỉ tính khi là lượt kiểm tra
  thật trên toàn bộ web, controller, action, job và lịch chạy
  đối chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành số
  vòng. Số mục 112/112 không thay thế số vòng 41/100, và số vòng
  41/100 không làm thay đổi số mục 112/112.

### Trạng thái đỏ nền đo thật của controller

Controller đã đo thật trên nền `155bde540` trước khi mở vòng 41:
**12 tệp / 19 test đỏ, 2742 pass**. Đây là số đo nền đầu vòng,
không phải kết quả sau sửa; slice 6 ghi nguyên trạng, không tự
tuyên bố đã xanh và không bịa kết quả chưa kiểm.

Thành phần của 19 test đỏ:

- **11 guard CSS / 18 test đỏ** sau khi gộp `:root` ở vòng 40
  slice S3b: các guard cũ còn khóa theo cách khai báo trước khi
  gộp nên lệch với `src/app/globals.css` hiện hành. Danh sách
  đầy đủ theo số test đỏ từng tệp:
  - `round36-s3` ×3
  - `round38-s6` ×1
  - `round39-s1` ×2
  - `dot3391` ×3
  - `dot3380` ×1
  - `dot-r17-s4` ×1
  - `dot3410` ×1
  - `dot3412` ×1
  - `dot3398` ×1
  - `dot3422` ×3
  - `round39-s2` ×1, liên quan `LogoutButton` dùng `bg-red-50`
- **1 guard còn lại / 1 test đỏ**: `round19-s4` CJK stale, tức
  guard ký tự CJK của vòng 19 đã cũ so với cây mã hiện hành.
- Cộng kiểm tra: 18 test đỏ CSS cộng 1 test đỏ CJK bằng đúng
  **19 test đỏ** trên **12 tệp**; phần còn lại **2742 pass**.
  Tổng số test đã đo là 2761 test.

Nguyên tắc xử lý đã chốt cho vòng 41: cập nhật guard cho khớp
cấu trúc `:root` đã gộp và cây mã hiện hành nhưng giữ nguyên ý
nghĩa bảo vệ của từng guard, không nới lỏng guard chỉ để lấy
xanh, không sửa `src/app/globals.css` trong slice 6, và không
giấu ký tự CJK thật bằng cách mở rộng danh sách miễn trừ không
có căn cứ. Riêng `round39-s2` đã chốt hướng sửa nguồn: sửa nguồn
`LogoutButton` `bg-red-50` thành `bg-white` cho khớp tiêu chí
mẫu 3 (trắng trong và nghiêm túc, một màu xanh biển duy nhất làm
nhấn), không nới lỏng guard `round39-s2` để giữ nền đỏ nhạt.

### Phân công vòng 41: S1–S6 và web-checker

Phân công không chồng chéo, mỗi slice một phạm vi riêng, worker
không tự hợp nhất và không tự đẩy mã:

| Slice | Phạm vi được giao | Số test đỏ nền phụ trách |
| --- | --- | --- |
| S1 | `round36-s3` ×3 + `round38-s6` ×1 + `round39-s1` ×2 | 6 |
| S2 | `dot3391` ×3 + `dot3380` ×1 + `dot-r17-s4` ×1 | 5 |
| S3 | `dot3410` ×1 + `dot3412` ×1 + `dot3398` ×1 | 3 |
| S4 | `dot3422` ×3 + `round39-s2` ×1, sửa nguồn `LogoutButton` `bg-red-50` thành `bg-white` | 4 |
| S5 | `round19-s4` CJK stale ×1 và siết typed một họ `src/lib` | 1 |
| S6 | Tài liệu vòng 41 trong `docs/**` cộng guard `tests/unit/round41-s6-docs.test.ts` | 0, chỉ ghi và khóa số liệu nền |
| Web-checker | Form probe trực tiếp trên web thật, thăm dò không hợp lệ trước khi lưu, POST ghi 0, kiểm cả desktop và mobile | Không phụ trách test đỏ, phụ trách bằng chứng live |

- Cộng S1 tới S5: 6 + 5 + 3 + 4 + 1 bằng đúng **19 test đỏ**
  trên **12 tệp** của nền; không tệp đỏ nào bị bỏ sót và không
  tệp nào giao cho hai slice.
- S1–S5 chỉ sửa trong phạm vi tệp được giao, chạy targeted test
  của phạm vi mình phải xanh, và báo rõ nếu phát hiện guard cũ
  sai ý nghĩa bảo vệ thay vì tự nới lỏng.
- S6 chỉ ghi tài liệu và guard tài liệu, không sửa
  `src/app/globals.css`, không sửa guard của S1–S5.
- Web-checker chạy form probe trên web thật theo giao thức
  không ghi: thăm dò không hợp lệ trước khi lưu, bỏ tích hộp
  kiểm trạng thái đang tích sẵn trước khi bấm lưu, mã thăm dò
  phải thật sự không tồn tại và không đệm khoảng trắng vào mã
  thật, POST ghi 0 (0 lần ghi); kiểm cả desktop và mobile, phiên
  đăng nhập không hết hạn sớm. Kết quả form probe vòng 41 chưa
  có trong slice 6, không ghi thành PASS khi chưa kiểm.

### Mẫu 3 full màn hình đã chốt

Hướng giao diện mẫu 3 đã chốt cho web-base-web, xuất phát từ
nghiên cứu các hệ thống bệnh viện thật (tham chiếu NHS/TrakCare)
và lựa chọn của user sau khi xem các mẫu đề xuất. Mẫu 3 là tiêu
chí giao diện bắt buộc, không phải gợi ý tùy chọn:

- Thanh trên (top bar) màu xanh biển đậm `#003087`, chữ trắng.
- Menu ngang nằm ngay dưới thanh trên; **không sidebar** (không
  thanh điều hướng dọc bên trái).
- Tổng thể trắng trong và nghiêm túc đúng chất hệ thống thông
  tin bệnh viện (HIS): nền trắng và xám nhạt chiếm đa số, một
  màu xanh biển duy nhất làm màu nhấn, bảng dữ liệu và chữ là
  trung tâm của màn hình.
- Nội dung full màn hình, trải hết chiều ngang khả dụng, không
  gom nội dung vào giữa màn hình.
- Cấm gradient (chuyển màu) và cấm thẻ nhiều màu; không trang
  trí màu mè, không hiệu ứng phô trương.
- Toàn bộ nội dung tiếng Việt hiển thị phải có đầy đủ dấu.

### Cổng xóa Web MVC chưa mở

- **Cổng xóa Web MVC chưa mở.** Dù ma trận ghi 112/112 mục PASS
  live từ vòng 24, số vòng review thật mới tới vòng 41 trong mục
  tiêu 100 vòng, tức **41/100**, chưa đủ 100 vòng review thật và
  parent chưa kiểm chứng xong để phê duyệt xóa.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng các controller
  của nó vẫn tồn tại trên cây mã tại nền `155bde540`.
- Không slice nào tự xóa Web MVC. Chỉ xét xóa khi đủ 100 vòng
  review thật, parent kiểm chứng xong và phê duyệt rõ ràng; sau
  khi xóa, nguồn .NET của cổng này chỉ giữ API.

### Cổng bộ nhớ (RAM gate) cho dựng và kiểm tra trực tiếp

- Điều kiện dựng bản dựng và chạy kiểm tra trực tiếp giữ nguyên
  giao thức đã chốt: chỉ dựng khi qua cổng bộ nhớ (RAM gate) với
  heap1536, bộ nhớ khả dụng tối thiểu 1400MB và một bản dựng tại
  một thời điểm; không ép dựng khi bộ nhớ khả dụng dưới 1400MB.
- RAM gate là điều kiện tiên quyết, không phải kết quả kiểm tra:
  chưa qua cổng thì chờ cửa sổ bộ nhớ trống, không ghi thành
  PASS và không bỏ qua cổng để lấy kết quả nhanh.
- Slice tài liệu 6 không dựng bản dựng, không đăng nhập và không
  chạy kiểm tra trực tiếp, nên không tiêu thụ RAM gate của các
  slice mã nguồn và lượt form probe của web-checker.

### Residual còn lại

Residual là phần còn tồn đọng đã ghi nhận, không bị số 112/112
che đi:

- Residual đỏ nền vòng 41: **12 tệp / 19 test đỏ, 2742 pass**
  tại nền `155bde540` như đã ghi ở trên, chờ S1–S5 sửa trong
  phạm vi được giao và parent kiểm chứng sau hợp nhất; chưa có
  bằng chứng đã xanh trong slice 6.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production
  chờ quyết định migration production,
  không tự làm trong slice tài liệu này.
- Residual LC-019: mục LC-019 đã đóng ở tầng live từ vòng 28;
  residual phụ giữ nguyên gồm hai lần sửa đồng thời chéo nhau
  chưa có giao dịch khóa, Organize mới chặn tự-cha ở controller
  và các cây ngoài ba cây được giao chưa áp guard.
- Residual mẫu số: 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực 112
  mục theo quyết định đã ghi; nếu sau này cần chuyển cổng chiều
  ra phải thiết kế chuyển hướng phía máy chủ không lộ khóa phiên
  và mở mục mới, không hồi sinh action gốc.
- Residual kiểm chứng vòng 41: slice 6 không chạy kiểm tra trực
  tiếp, không đăng nhập và không chụp màn hình; kết quả form
  probe của web-checker, ảnh chụp desktop và mobile, phiên đăng
  nhập không hết hạn sớm đều là việc chưa kiểm trong slice này.
  Không ghi các việc chưa kiểm này thành PASS.

### Số liệu đối chiếu trực tiếp tại nền

- Danh mục kiểm thử đơn vị: số file thật tại nền `155bde540` là
  **373 file** `tests/unit/*.test.ts`; guard của slice này khóa
  mức tối thiểu 374 file (373 file tại nền cộng chính guard này)
  để slice song song thêm file không đỏ oan. Con số 367 file
  trong tài liệu vòng 40 là số tại nền cũ `17e1df18e`, không còn
  đúng tại nền vòng 41.
- Thư mục tài liệu `docs` có 118 file tại nền `155bde540`;
  tài liệu vòng 41 này là file thứ 119.
- Số đỏ nền **12 tệp / 19 test đỏ, 2742 pass** là số đo thật của
  controller giao kèm vòng 41, slice 6 không tự đo lại toàn bộ
  bộ kiểm thử và không ghi số đo của controller thành kết quả
  của riêng slice 6.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
parent đọc lại:

1. Báo cáo tách bạch số mục với số vòng: ma trận **112/112 mục**
   PASS live từ vòng 24 là số mục, vòng review **41/100** là số
   vòng; hai số không thay thế nhau.
2. Ghi nguyên trạng đỏ nền đo thật của controller tại
   `155bde540`: **12 tệp / 19 test đỏ, 2742 pass**, gồm 11 guard
   CSS / 18 test đỏ sau gộp `:root` vòng 40 S3b và
   `round19-s4` CJK stale / 1 test đỏ, kèm danh sách đầy đủ từng
   tệp và số test đỏ.
3. Phân công S1–S5 phủ đúng 19 test đỏ không chồng chéo
   (6 + 5 + 3 + 4 + 1): S1 gồm `round36-s3` ×3 +
   `round38-s6` ×1 + `round39-s1` ×2, S2 gồm `dot3391` ×3 +
   `dot3380` ×1 + `dot-r17-s4` ×1, S3 gồm `dot3410` ×1 +
   `dot3412` ×1 + `dot3398` ×1, S4 gồm `dot3422` ×3 +
   `round39-s2` ×1 với sửa nguồn `LogoutButton` `bg-red-50`
   thành `bg-white`, S5 gồm `round19-s4` CJK stale ×1 và siết
   typed một họ `src/lib`; S6 làm tài liệu và guard tài liệu,
   web-checker chạy form probe thăm dò không hợp lệ trước khi
   lưu, POST ghi 0, kiểm cả desktop và mobile trên web thật.
4. Nguyên tắc sửa guard: khớp cấu trúc `:root` đã gộp, giữ ý
   nghĩa bảo vệ, không nới lỏng để lấy xanh, không giấu CJK
   thật; riêng S4 sửa nguồn `LogoutButton` `bg-red-50` thành
   `bg-white` theo mẫu 3 thay vì nới lỏng guard `round39-s2`,
   và S5 siết typed một họ `src/lib` bên cạnh `round19-s4` CJK
   stale.
5. Ghi mẫu 3 full màn hình đã chốt làm tiêu chí giao diện: thanh
   trên xanh biển đậm `#003087`, menu ngang, không sidebar,
   trắng trong và nghiêm túc, nội dung full màn hình không gom
   giữa, cấm gradient và cấm thẻ nhiều màu, tham chiếu
   NHS/TrakCare.
6. Ghi cổng xóa Web MVC chưa mở vì mới 41/100 vòng review thật,
   chưa đủ 100 vòng và parent chưa kiểm chứng xong; Web MVC gốc
   vẫn còn trên cây mã, không slice nào tự xóa Web MVC.
7. Ghi RAM gate giữ nguyên: heap1536, bộ nhớ khả dụng tối thiểu
   1400MB, một bản dựng tại một thời điểm, không ép dựng dưới
   cổng và không ghi việc chưa qua cổng thành PASS.
8. Ghi residual còn lại nguyên trạng (đỏ nền vòng 41, cột `Name`
   GBK, LC-019, mẫu số lịch sử, kiểm chứng live vòng 41 chưa
   chạy trong slice 6), không dùng số 112/112 để che residual và
   không bịa kết quả chưa kiểm.
9. Cập nhật ma trận `docs/review100-matrix.md` và kế hoạch
   `docs/livecheck112-plan.md` bằng mục vòng 41 ở cuối mỗi tài
   liệu, không sửa lịch sử các vòng trước.

## 3. Development (thực hiện)

- `docs/round41-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với 41/100 vòng review, trạng
  thái đỏ nền **12 tệp / 19 test đỏ, 2742 pass** với danh sách
  đầy đủ 11 guard CSS sau gộp `:root` vòng 40 S3b cộng
  `round19-s4` CJK stale, phân công S1–S6 và web-checker form
  probe, mẫu 3 full màn hình đã chốt, cổng xóa Web MVC chưa mở,
  RAM gate, residual còn lại và quy trình sáu bước của slice 6.
- `docs/review100-matrix.md`: thêm mục vòng 41 ở cuối với cùng
  bộ trạng thái; bảng 131 mục lịch sử và mẫu số hiệu lực 112 mục
  giữ nguyên.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 41 ở cuối
  với cùng bộ trạng thái; bảng 112 mục giữ nguyên.
- `tests/unit/round41-s6-docs.test.ts`: guard khóa tách bạch số
  mục 112/112 với số vòng 41/100, số đỏ nền 12 tệp / 19 test đỏ
  và 2742 pass, danh sách 11 guard CSS cùng `round19-s4` CJK
  stale, phân công S1–S6 và web-checker form probe, mẫu 3 full
  màn hình, cổng xóa Web MVC chưa mở, residual còn lại và mức
  tối thiểu 374 file kiểm thử đơn vị trong các tài liệu, để
  không ai tự nâng PASS, tự mở cổng xóa, sửa số đỏ nền hay đọc
  lẫn số mục với số vòng bằng cách sửa tài liệu.
- Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã màu, tên
  branch, tên tệp guard và tên kỹ thuật giữ nguyên dạng định
  danh.

## 4. Testing (kiểm thử)

- Chạy targeted guard mới `tests/unit/round41-s6-docs.test.ts`
  bằng vitest trong worktree slice 6, dùng `node_modules` sẵn có
  qua symlink không commit nếu cần, không đăng nhập, không dựng
  bản dựng và không chạy kiểm tra trực tiếp trong slice tài
  liệu này. Guard mới phải xanh; kết quả số lượng kiểm thử đạt
  ghi trong báo cáo của slice cho parent, không ghi trước kết
  quả chưa chạy vào tài liệu.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `155bde540`:
  **373 file** `tests/unit/*.test.ts` và 118 file trong `docs`,
  khớp số ghi trong tài liệu; guard mới nâng mức tối thiểu lên
  374 file.
- Cộng kiểm tra phân công: S1–S5 phụ trách 6 + 5 + 3 + 4 + 1
  bằng 19 test đỏ, khớp số đo nền của controller; 18 test đỏ
  CSS cộng 1 test đỏ CJK bằng 19.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi,
  không sửa `src/app/globals.css`; quét nội dung mới để bảo đảm
  không có ký tự CJK và không có khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Ba tài liệu ghi cùng một bộ trạng thái: ma trận **112/112
  mục** PASS live từ vòng 24 tách bạch với vòng review
  **41/100**, đỏ nền **12 tệp / 19 test đỏ, 2742 pass** gồm 11
  guard CSS sau gộp `:root` vòng 40 S3b cộng `round19-s4` CJK
  stale, phân công S1–S6 và web-checker form probe, mẫu 3 full
  màn hình đã chốt (thanh trên xanh biển đậm `#003087`, menu
  ngang, không sidebar, trắng trong và nghiêm túc, nội dung
  full màn hình không gom giữa, cấm gradient, cấm thẻ nhiều
  màu, tham chiếu NHS/TrakCare), cổng xóa Web MVC chưa mở,
  residual còn lại giữ nguyên.
- Slice 6 không sửa mã nguồn sản phẩm, không sửa
  `src/app/globals.css`, không đăng nhập, không tự nâng PASS,
  không bịa kết quả chưa kiểm và không đụng cây HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r41-baseweb-s6-docs` trong
  worktree riêng `../wt-r41-s6`; không tự hợp nhất, không tự đẩy
  mã. Parent kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch
  đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm tài liệu mới, thêm mục ở
  cuối hai tài liệu chính và một guard kiểm thử mới, nên xung
  đột chỉ có thể xảy ra nếu slice song song cùng sửa cuối hai
  tài liệu đó hoặc cùng thêm guard trùng tên; guard khóa mức tối
  thiểu nên slice song song thêm file kiểm thử không làm đỏ oan.
  Guard vòng 41 chỉ khóa số liệu và phân công ghi trong tài
  liệu, không khóa nội dung guard của S1–S5, nên S1–S5 sửa guard
  được giao không làm đỏ guard tài liệu này.
