# Vòng 40 — tài liệu review web-base-web (slice 6)

- Nền: `17e1df18e` trên `V2.2`, branch
  `dot-r40-baseweb-s6-docs`, worktree riêng `../wt-r40-s6`.
- Phạm vi duy nhất của slice 6: `nextjs/apps/web-base-web/docs/**`
  cộng một guard kiểm thử tài liệu
  `tests/unit/round40-s6-docs.test.ts` theo mẫu guard sẵn có của
  vòng 39. Không sửa mã nguồn sản phẩm, không đăng nhập, không tự
  nâng PASS, không tự hợp nhất (merge), không tự đẩy mã (push),
  không xóa Web MVC và không đụng cây HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `17e1df18e` hoặc thông tin vận hành do parent giao kèm vòng 40.
  Kết quả chưa kiểm ở vòng 40 thì ghi rõ là chưa kiểm, không bịa
  kết quả chưa kiểm thành PASS.

## 1. Planning (kế hoạch)

### Tách bạch số mục và số vòng

Hai con số sau đây đo hai thứ khác nhau và phải báo cáo tách
bạch, không đọc lẫn nhau, hai số không thay thế nhau:

| Chỉ số | Giá trị | Ý nghĩa |
| --- | --- | --- |
| Ma trận mục | **112/112 mục** PASS live | Số mục chức năng trên mẫu số hiệu lực 112 mục, đạt PASS live từ vòng 24 và giữ nguyên qua các vòng sau |
| Vòng review | **40/100** | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 40 là vòng tiếp theo sau vòng 39 |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng 24,
  giữ nguyên qua vòng 25 tới vòng 39. Slice tài liệu này không tự
  nâng mục nào, không tự suy bằng chứng kiểm tra trực tiếp vòng
  40; parent kiểm chứng bằng chứng của từng mục trước khi chốt
  chính thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
- Vòng review **40/100**: mỗi vòng chỉ tính khi là lượt kiểm tra
  thật trên toàn bộ web, controller, action, job và lịch chạy
  đối chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành số
  vòng. Số mục 112/112 không thay thế số vòng 40/100, và số vòng
  40/100 không làm thay đổi số mục 112/112.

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

### Token xám mẫu 3 ghi nhận tại nền

Bộ token chuẩn mẫu 3 trong `src/app/globals.css` tại nền
`17e1df18e` (đối chiếu trực tiếp, slice 6 chỉ ghi nhận, không
sửa mã nguồn):

| Token | Giá trị | Vai trò |
| --- | --- | --- |
| `--his-mau3-blue` | `#003087` | Xanh biển đậm duy nhất, thanh trên và màu nhấn |
| `--his-mau3-surface` | `#ffffff` | Bề mặt trắng |
| `--his-mau3-bg` | `#f0f4f5` | Nền xám rất nhạt của trang |
| `--his-mau3-header-grey` | `#e8edee` | Xám tiêu đề bảng |
| `--his-mau3-border` | `#d8dde0` | Viền xám nhạt |
| `--his-mau3-control-border` | `#768692` | Viền điều khiển xám đậm hơn |
| `--his-mau3-muted` | `#4c6272` | Chữ phụ xám xanh |
| `--his-mau3-text` | `#212b32` | Chữ chính gần đen |

- Token xám là xương sống của mẫu 3: trắng và các cấp xám
  (`#f0f4f5`, `#e8edee`, `#d8dde0`) chiếm đa số diện tích, một
  màu xanh `#003087` duy nhất làm nhấn; không thêm màu trang trí
  ngoài bộ token này và các màu trạng thái kèm chữ hoặc biểu
  tượng.
- Tương phản đã ghi trong chú thích mã nguồn tại nền: trắng trên
  `#003087` là 11,85:1, `#212b32` trên `#f0f4f5` là 13,02:1,
  `#4c6272` trên trắng là 6,37:1, `#768692` trên trắng là
  3,75:1.
- Các bí danh cũ (`--his-ocean-*`, `--his-surface`, `--his-text`
  cùng nhóm) chỉ trỏ thẳng về token mẫu 3 tương ứng, không tự
  mang giá trị màu riêng; khi nơi dùng ngoài `globals.css` đổi
  hết sang `--his-mau3-*` thì xóa hẳn nhóm bí danh.

### Gradient legacy đã hết hàm chuyển màu tại nền

- Tại nền vòng 39 `2ba303b0a` còn 15 dòng dùng
  `linear-gradient` hoặc `radial-gradient` trong
  `src/app/globals.css`, ghi nhận đang xóa ở slice 1 vòng 39.
  Tại nền vòng 40 `17e1df18e`, đối chiếu trực tiếp cho thấy
  **0 dòng** hàm `linear-gradient`/`radial-gradient` còn lại:
  slice 1 vòng 39 đã hợp nhất vào nền này.
- Tên biến `--his-gradient` còn **19 dòng** nhắc tới trong
  `globals.css`, nhưng giá trị đều phẳng một màu mẫu 3 (ví dụ
  `--his-gradient-thead: var(--his-mau3-header-grey)`), không
  còn chuyển màu. Residual còn lại chỉ là đổi tên biến cho sạch
  nghĩa, thuộc slice mã nguồn sau, không phải lỗi giao diện.

### Kiểm tra tiếng Việt có dấu trong tài liệu

- Slice 6 rà toàn bộ 117 file trong `docs` tại nền `17e1df18e`
  bằng quét cụm từ tiếng Việt thiếu dấu phổ biến (sau khi loại
  đoạn mã trong dấu nháy ngược, khối mã và địa chỉ web) và quét
  ký tự CJK.
- Kết quả: không có cụm thiếu dấu thật nào; các lần khớp đều là
  dương tính giả (ví dụ chữ "kho" nằm trong "khóa", cụm "sau
  khi" và "menu ngang" vốn không cần dấu, tên tuyến đường dạng
  slug trong tài liệu cũ). Không file nào trong `docs` chứa ký
  tự CJK. Vì vậy vòng 40 không phải sửa dấu ở tài liệu cũ; ghi
  nhận này thay cho việc sửa chữa không có căn cứ.
- Toàn bộ nội dung mới của vòng 40 viết tiếng Việt đủ dấu; mã
  màu, tên branch, tên token và tên kỹ thuật giữ nguyên dạng
  định danh. Guard vòng 40 khóa thêm việc ba tài liệu vòng 40
  không chứa từ lõi thiếu dấu và không chứa ký tự CJK.

### Cổng xóa Web MVC chưa mở

- **Cổng xóa Web MVC chưa mở.** Dù ma trận ghi 112/112 mục PASS
  live từ vòng 24, số vòng review thật mới tới vòng 40 trong mục
  tiêu 100 vòng, tức **40/100**, chưa đủ 100 vòng review thật và
  parent chưa kiểm chứng xong để phê duyệt xóa.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng các controller
  của nó vẫn tồn tại trên cây mã tại nền `17e1df18e`, đối chiếu
  trực tiếp khi viết tài liệu này.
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
  slice mã nguồn và lượt kiểm tra trực tiếp của parent.

### Residual còn lại

Residual là phần còn tồn đọng đã ghi nhận, không bị số 112/112
che đi:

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
- Residual tên biến gradient: 19 dòng nhắc `--his-gradient`
  trong `globals.css` tại nền chỉ còn là bí danh phẳng một màu
  mẫu 3; đổi tên cho sạch nghĩa chờ slice mã nguồn, slice 6
  không sửa mã nguồn.
- Residual kiểm chứng vòng 40: slice 6 không chạy kiểm tra trực
  tiếp, không đăng nhập và không chụp màn hình; kết quả live
  vòng 40, ảnh chụp desktop và mobile, phiên đăng nhập không hết
  hạn sớm đều là việc chưa kiểm trong slice này, chờ lượt kiểm
  tra trực tiếp của parent qua RAM gate. Không ghi các việc chưa
  kiểm này thành PASS.

### Số liệu đối chiếu trực tiếp tại nền

- Danh mục kiểm thử đơn vị: số file thật tại nền `17e1df18e` là
  **367 file** `tests/unit/*.test.ts`; guard của slice này khóa
  mức tối thiểu 368 file (367 file tại nền cộng chính guard này)
  để slice song song thêm file không đỏ oan. Con số 361 file
  trong tài liệu vòng 39 là số tại nền cũ `2ba303b0a`, không còn
  đúng tại nền vòng 40.
- Thư mục tài liệu `docs` có 117 file tại nền `17e1df18e`;
  tài liệu vòng 40 này là file thứ 118.
- Token xám mẫu 3, số dòng gradient, sự tồn tại của Web MVC và
  kết quả rà dấu tiếng Việt đã đối chiếu trực tiếp trên cây mã
  tại nền như ghi ở các mục trên, không chép số cũ.
  `theme_color` trong manifest vẫn là `#003087`, khớp thanh trên
  mẫu 3.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
parent đọc lại:

1. Báo cáo tách bạch số mục với số vòng: ma trận **112/112 mục**
   PASS live từ vòng 24 là số mục, vòng review **40/100** là số
   vòng; hai số không thay thế nhau.
2. Ghi mẫu 3 full màn hình đã chốt làm tiêu chí giao diện: thanh
   trên xanh biển đậm `#003087`, menu ngang, không sidebar,
   trắng trong và nghiêm túc, nội dung full màn hình không gom
   giữa, cấm gradient và cấm thẻ nhiều màu, nghiên cứu tham
   chiếu NHS/TrakCare.
3. Ghi bộ token xám mẫu 3 tại nền (`--his-mau3-bg` `#f0f4f5`,
   `--his-mau3-header-grey` `#e8edee`, `--his-mau3-border`
   `#d8dde0`, `--his-mau3-control-border` `#768692`,
   `--his-mau3-muted` `#4c6272`, `--his-mau3-text` `#212b32`)
   làm xương sống trắng và xám của giao diện, một màu xanh duy
   nhất làm nhấn.
4. Ghi gradient legacy đã hết hàm chuyển màu tại nền (0 dòng
   `linear-gradient`/`radial-gradient`), residual chỉ còn đổi
   tên 19 dòng biến `--his-gradient` phẳng một màu.
5. Ghi kết quả rà dấu tiếng Việt trong 117 file `docs`: không cụm thiếu dấu thật, không ký tự CJK, không sửa tài liệu cũ
   khi không có căn cứ; nội dung mới đủ dấu và guard khóa lại.
6. Ghi cổng xóa Web MVC chưa mở vì mới 40/100 vòng review thật,
   chưa đủ 100 vòng và parent chưa kiểm chứng xong; Web MVC gốc
   vẫn còn trên cây mã, không slice nào tự xóa Web MVC.
7. Ghi RAM gate giữ nguyên: heap1536, bộ nhớ khả dụng tối thiểu
   1400MB, một bản dựng tại một thời điểm, không ép dựng dưới
   cổng và không ghi việc chưa qua cổng thành PASS.
8. Ghi residual còn lại nguyên trạng (cột `Name` GBK, LC-019,
   mẫu số lịch sử, tên biến gradient, kiểm chứng live vòng 40
   chưa chạy), không dùng số 112/112 để che residual và không
   bịa kết quả chưa kiểm.
9. Cập nhật ma trận `docs/review100-matrix.md` và kế hoạch
   `docs/livecheck112-plan.md` bằng mục vòng 40 ở cuối mỗi tài
   liệu, không sửa lịch sử các vòng trước.

## 3. Development (thực hiện)

- `docs/round40-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với 40/100 vòng review, mẫu 3
  full màn hình đã chốt, token xám mẫu 3 tại nền, gradient
  legacy đã hết hàm chuyển màu, kết quả rà dấu tiếng Việt trong
  `docs`, cổng xóa Web MVC chưa mở, RAM gate, residual còn lại
  và quy trình sáu bước của slice 6.
- `docs/review100-matrix.md`: thêm mục vòng 40 ở cuối với cùng
  bộ trạng thái; bảng 131 mục lịch sử và mẫu số hiệu lực 112 mục
  giữ nguyên.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 40 ở cuối
  với cùng bộ trạng thái; bảng 112 mục giữ nguyên.
- `tests/unit/round40-s6-docs.test.ts`: guard khóa tách bạch số
  mục 112/112 với số vòng 40/100, mẫu 3 full màn hình, token xám
  mẫu 3, gradient legacy đã hết hàm chuyển màu tại nền, kết quả
  rà dấu tiếng Việt, cổng xóa Web MVC chưa mở, residual còn lại
  và mức tối thiểu 368 file kiểm thử đơn vị trong các tài liệu,
  để không ai tự nâng PASS, tự mở cổng xóa hay đọc lẫn số mục
  với số vòng bằng cách sửa tài liệu.
- Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã màu, tên
  branch, tên token và tên kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy guard vòng 40 cùng guard vòng 39 bằng vitest trong
  worktree slice 6, dùng `node_modules` sẵn có của cây chính qua
  đường dẫn tuyệt đối, không tạo symlink trong worktree, không
  đăng nhập, không dựng bản dựng và không chạy kiểm tra trực
  tiếp trong slice tài liệu này. Kết quả số lượng kiểm thử đạt
  ghi trong báo cáo của slice cho parent, không ghi trước kết
  quả chưa chạy vào tài liệu.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `17e1df18e`:
  367 file `tests/unit/*.test.ts`, 117 file trong `docs`, 0 dòng
  hàm gradient và 19 dòng biến `--his-gradient` trong
  `globals.css`, khớp số ghi trong tài liệu; guard mới nâng mức
  tối thiểu lên 368 file.
- Rà dấu tiếng Việt trên 117 file `docs` tại nền: không cụm
  thiếu dấu thật, không ký tự CJK; các lần khớp là dương tính
  giả đã nêu ở mục kiểm tra tiếng Việt có dấu.
- Đối chiếu trực tiếp tại nền `17e1df18e`: bộ token xám mẫu 3
  trong `globals.css`, `theme_color` trong manifest là
  `#003087`, thư mục Web MVC gốc vẫn tồn tại, khớp ghi nhận.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Ba tài liệu ghi cùng một bộ trạng thái: ma trận **112/112
  mục** PASS live từ vòng 24 tách bạch với vòng review
  **40/100**, mẫu 3 full màn hình đã chốt (thanh trên xanh biển
  đậm `#003087`, menu ngang, không sidebar, trắng trong và
  nghiêm túc, nội dung full màn hình không gom giữa, cấm
  gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare), token
  xám mẫu 3 tại nền, gradient legacy đã hết hàm chuyển màu, rà
  dấu tiếng Việt trong `docs` không có cụm thiếu dấu thật, cổng
  xóa Web MVC chưa mở, residual còn lại giữ nguyên.
- Slice 6 không sửa mã nguồn sản phẩm, không đăng nhập, không tự
  nâng PASS, không bịa kết quả chưa kiểm và không đụng cây HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r40-baseweb-s6-docs` trong
  worktree riêng `../wt-r40-s6`; không tự hợp nhất, không tự đẩy
  mã. Parent kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch
  đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm tài liệu mới, thêm mục ở
  cuối hai tài liệu chính và một guard kiểm thử mới, nên xung
  đột chỉ có thể xảy ra nếu slice song song cùng sửa cuối hai
  tài liệu đó hoặc cùng thêm guard trùng tên; guard khóa mức tối
  thiểu nên slice song song thêm file kiểm thử không làm đỏ oan.
  Guard vòng 40 không khóa số dòng gradient trong mã nguồn nên
  slice mã nguồn đổi tên biến `--his-gradient` không làm đỏ
  guard tài liệu này.
