# Vòng 39 — tài liệu review web-base-web (slice 6)

- Nền: `2ba303b0a` trên `V2.2`, branch
  `dot-r39-baseweb-s6-docs`, worktree riêng `../wt-r39-s6`.
- Phạm vi duy nhất của slice 6: `nextjs/apps/web-base-web/docs/**`
  cộng một guard kiểm thử tài liệu
  `tests/unit/round39-s6-docs.test.ts` theo mẫu guard sẵn có của
  vòng 38. Không sửa mã nguồn sản phẩm, không đăng nhập, không tự
  nâng PASS, không tự hợp nhất (merge), không tự đẩy mã (push),
  không xóa Web MVC và không đụng cây HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `2ba303b0a` hoặc thông tin vận hành do parent giao kèm vòng 39.
  Kết quả chưa kiểm ở vòng 39 thì ghi rõ là chưa kiểm, không bịa
  kết quả chưa kiểm thành PASS.

## 1. Planning (kế hoạch)

### Tách bạch số mục và số vòng

Hai con số sau đây đo hai thứ khác nhau và phải báo cáo tách
bạch, không đọc lẫn nhau, hai số không thay thế nhau:

| Chỉ số | Giá trị | Ý nghĩa |
| --- | --- | --- |
| Ma trận mục | **112/112 mục** PASS live | Số mục chức năng trên mẫu số hiệu lực 112 mục, đạt PASS live từ vòng 24 và giữ nguyên qua các vòng sau |
| Vòng review | **39/100** | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 39 là vòng tiếp theo sau vòng 38 |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng 24,
  giữ nguyên qua vòng 25 tới vòng 38. Slice tài liệu này không tự
  nâng mục nào, không tự suy bằng chứng kiểm tra trực tiếp vòng
  39; parent kiểm chứng bằng chứng của từng mục trước khi chốt
  chính thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
- Vòng review **39/100**: mỗi vòng chỉ tính khi là lượt kiểm tra
  thật trên toàn bộ web, controller, action, job và lịch chạy
  đối chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành số
  vòng. Số mục 112/112 không thay thế số vòng 39/100, và số vòng
  39/100 không làm thay đổi số mục 112/112.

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

### Gradient legacy đang xóa ở slice 1 vòng 39

- Tại nền `2ba303b0a`, mã nguồn thật còn gradient legacy trong
  `src/app/globals.css`: **15 dòng** dùng `linear-gradient` hoặc
  `radial-gradient` và **19 dòng** nhắc biến `--his-gradient`
  (khai báo biến cùng các chỗ dùng biến). Một phần trong số đó là
  chuyển màu cùng một màu xanh `#003087` sang `#003087`, nhưng
  vẫn là mã legacy trái tiêu chí cấm gradient của mẫu 3.
- Vòng 39 có slice 1 chuyên xóa gradient legacy này khỏi mã
  nguồn. Slice 6 chỉ ghi nhận việc gradient legacy đang xóa ở
  slice 1; slice 6 không sửa mã nguồn, không tự tuyên bố đã xóa
  xong trên nền `2ba303b0a`. Parent kiểm chứng slice 1 sau khi
  hợp nhất trước khi ghi nhận gradient legacy đã hết.
- Ngoài `globals.css`, các lần nhắc chữ gradient còn lại trong
  `src` tại nền là chú thích ghi cấm gradient, không phải mã
  chuyển màu đang chạy.

### Manifest và biểu tượng đã đồng bộ `#003087` (sửa số liệu lệch)

- Tài liệu vòng 38 ghi tại nền `99c1cb015` manifest và biểu
  tượng vẫn là màu cũ `#073B5C`, chờ slice S2 vòng 38 đồng bộ.
  Ghi nhận đó đã lệch so với code thật tại nền vòng 39:
  `theme_color` trong `src/app/manifest.ts` tại `2ba303b0a` đã
  là `#003087` và biểu tượng `src/app/icon.svg` đã dùng hai màu
  mẫu 3 `#003087` cùng trắng `#FFFFFF`, vì slice S2 vòng 38 đã
  hợp nhất vào nền này.
- Vòng 39 ghi lại đúng trạng thái thật: manifest/icon đã đồng bộ
  `#003087` khớp thanh trên mẫu 3. Lịch sử vòng 38 trong tài
  liệu cũ giữ nguyên làm lịch sử, mục vòng 39 này là ghi nhận
  hiện hành thay thế ghi nhận chờ đồng bộ của vòng 38.

### Cổng xóa Web MVC chưa mở

- **Cổng xóa Web MVC chưa mở.** Dù ma trận ghi 112/112 mục PASS
  live từ vòng 24, số vòng review thật mới tới vòng 39 trong mục
  tiêu 100 vòng, tức **39/100**, chưa đủ 100 vòng review thật và
  parent chưa kiểm chứng xong để phê duyệt xóa.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng các controller
  của nó vẫn tồn tại trên cây mã tại nền `2ba303b0a`, đối chiếu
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
- Residual gradient legacy: 15 dòng gradient trong
  `globals.css` tại nền đang được slice 1 vòng 39 xóa, chưa kiểm
  chứng kết quả trong slice 6.
- Residual kiểm chứng vòng 39: slice 6 không chạy kiểm tra trực
  tiếp, không đăng nhập và không chụp màn hình; kết quả live
  vòng 39, ảnh chụp desktop và mobile, phiên đăng nhập không hết
  hạn sớm đều là việc chưa kiểm trong slice này, chờ lượt kiểm
  tra trực tiếp của parent qua RAM gate. Không ghi các việc chưa
  kiểm này thành PASS.

### Số liệu đối chiếu trực tiếp tại nền

- Danh mục kiểm thử đơn vị: số file thật tại nền `2ba303b0a` là
  **361 file** `tests/unit/*.test.ts`; guard của slice này khóa
  mức tối thiểu 362 file (361 file tại nền cộng chính guard này)
  để slice song song thêm file không đỏ oan. Con số 359 file
  trong tài liệu vòng 38 là số tại nền cũ `99c1cb015`, không còn
  đúng tại nền vòng 39.
- Thư mục tài liệu `docs` có 115 file tại nền `2ba303b0a`;
  tài liệu vòng 39 này là file thứ 116.
- Manifest/icon, gradient legacy và sự tồn tại của Web MVC đã
  đối chiếu trực tiếp trên cây mã tại nền như ghi ở các mục
  trên, không chép số cũ.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
parent đọc lại:

1. Báo cáo tách bạch số mục với số vòng: ma trận **112/112 mục**
   PASS live từ vòng 24 là số mục, vòng review **39/100** là số
   vòng; hai số không thay thế nhau.
2. Ghi mẫu 3 full màn hình đã chốt làm tiêu chí giao diện: thanh
   trên xanh biển đậm `#003087`, menu ngang, không sidebar,
   trắng trong và nghiêm túc, nội dung full màn hình không gom
   giữa, cấm gradient và cấm thẻ nhiều màu, nghiên cứu tham
   chiếu NHS/TrakCare.
3. Ghi gradient legacy còn thật tại nền (15 dòng gradient, 19
   dòng biến `--his-gradient` trong `globals.css`) và việc đang
   xóa ở slice 1 vòng 39, không tự tuyên bố đã xóa xong.
4. Sửa ghi nhận lệch của vòng 38 về manifest/icon: tại nền
   `2ba303b0a` manifest/icon đã đồng bộ `#003087`, không còn là
   màu cũ `#073B5C` chờ đồng bộ.
5. Ghi cổng xóa Web MVC chưa mở vì mới 39/100 vòng review thật,
   chưa đủ 100 vòng và parent chưa kiểm chứng xong; Web MVC gốc
   vẫn còn trên cây mã, không slice nào tự xóa Web MVC.
6. Ghi RAM gate giữ nguyên: heap1536, bộ nhớ khả dụng tối thiểu
   1400MB, một bản dựng tại một thời điểm, không ép dựng dưới
   cổng và không ghi việc chưa qua cổng thành PASS.
7. Ghi residual còn lại nguyên trạng (cột `Name` GBK, LC-019,
   mẫu số lịch sử, gradient legacy, kiểm chứng live vòng 39
   chưa chạy), không dùng số 112/112 để che residual và không
   bịa kết quả chưa kiểm.
8. Cập nhật ma trận `docs/review100-matrix.md` và kế hoạch
   `docs/livecheck112-plan.md` bằng mục vòng 39 ở cuối mỗi tài
   liệu, không sửa lịch sử các vòng trước.

## 3. Development (thực hiện)

- `docs/round39-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với 39/100 vòng review, mẫu 3
  full màn hình đã chốt, gradient legacy đang xóa ở slice 1,
  manifest/icon đã đồng bộ `#003087`, cổng xóa Web MVC chưa mở,
  RAM gate, residual còn lại và quy trình sáu bước của slice 6.
- `docs/review100-matrix.md`: thêm mục vòng 39 ở cuối với cùng
  bộ trạng thái; bảng 131 mục lịch sử và mẫu số hiệu lực 112 mục
  giữ nguyên.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 39 ở cuối
  với cùng bộ trạng thái; bảng 112 mục giữ nguyên.
- `tests/unit/round39-s6-docs.test.ts`: guard khóa tách bạch số
  mục 112/112 với số vòng 39/100, mẫu 3 full màn hình, gradient
  legacy đang xóa ở slice 1 với số đếm tại nền, manifest/icon đã
  đồng bộ `#003087`, cổng xóa Web MVC chưa mở, residual còn lại
  và mức tối thiểu 362 file kiểm thử đơn vị trong các tài liệu,
  để không ai tự nâng PASS, tự mở cổng xóa hay đọc lẫn số mục
  với số vòng bằng cách sửa tài liệu.
- Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã màu, tên
  branch và tên kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy guard vòng 39 cùng guard vòng 38 bằng vitest trong
  worktree slice 6, dùng `node_modules` sẵn có của cây chính qua
  đường dẫn tuyệt đối, không tạo symlink trong worktree, không
  đăng nhập, không dựng bản dựng và không chạy kiểm tra trực
  tiếp trong slice tài liệu này. Kết quả số lượng kiểm thử đạt
  ghi trong báo cáo của slice cho parent, không ghi trước kết
  quả chưa chạy vào tài liệu.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `2ba303b0a`:
  361 file `tests/unit/*.test.ts`, 115 file trong `docs`, 15
  dòng gradient và 19 dòng biến `--his-gradient` trong
  `globals.css`, khớp số ghi trong tài liệu; guard mới nâng mức
  tối thiểu lên 362 file.
- Đối chiếu trực tiếp tại nền `2ba303b0a`: `theme_color` trong
  manifest là `#003087`, biểu tượng dùng `#003087` và trắng,
  thư mục Web MVC gốc vẫn tồn tại, khớp ghi nhận đã sửa.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Ba tài liệu ghi cùng một bộ trạng thái: ma trận **112/112
  mục** PASS live từ vòng 24 tách bạch với vòng review
  **39/100**, mẫu 3 full màn hình đã chốt (thanh trên xanh biển
  đậm `#003087`, menu ngang, không sidebar, trắng trong và
  nghiêm túc, nội dung full màn hình không gom giữa, cấm
  gradient, cấm thẻ nhiều màu, tham chiếu NHS/TrakCare),
  gradient legacy đang xóa ở slice 1, manifest/icon đã đồng bộ
  `#003087`, cổng xóa Web MVC chưa mở, residual còn lại giữ
  nguyên.
- Slice 6 không sửa mã nguồn sản phẩm, không đăng nhập, không tự
  nâng PASS, không bịa kết quả chưa kiểm và không đụng cây HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r39-baseweb-s6-docs` trong
  worktree riêng `../wt-r39-s6`; không tự hợp nhất, không tự đẩy
  mã. Parent kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch
  đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm tài liệu mới, thêm mục ở
  cuối hai tài liệu chính và một guard kiểm thử mới, nên xung
  đột chỉ có thể xảy ra nếu slice song song cùng sửa cuối hai
  tài liệu đó hoặc cùng thêm guard trùng tên; guard khóa mức tối
  thiểu nên slice song song thêm file kiểm thử không làm đỏ oan.
  Guard vòng 39 không khóa số dòng gradient trong mã nguồn nên
  slice 1 xóa gradient legacy không làm đỏ guard tài liệu này.
