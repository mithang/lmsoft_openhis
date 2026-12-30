# Vòng 42 — tài liệu review web-base-web (slice 6)

- Nền: `d17216eb8` trên `V2.2`, branch
  `dot-r42-baseweb-s6-docs`, worktree riêng `../wt-r42-s6`.
- Phạm vi duy nhất của slice 6: tài liệu này
  `docs/round42-s6-workflow.md` cộng một guard kiểm thử tài liệu
  `tests/unit/round42-s6-docs.test.ts`. Không sửa mã nguồn sản
  phẩm, không sửa tài liệu ma trận hay kế hoạch, không đăng
  nhập, không dựng bản dựng, không tự nâng PASS, không tự hợp
  nhất (merge), không tự đẩy mã (push), không xóa Web MVC và
  không đụng cây HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `d17216eb8`. Việc chưa kiểm ở vòng 42 thì ghi rõ là chưa
  kiểm, không bịa kết quả chưa kiểm thành PASS.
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
| Vòng review | **42/100** | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 42 là vòng tiếp theo sau vòng 41 |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng
  24, giữ nguyên qua vòng 25 tới vòng 41 theo
  `docs/review100-matrix.md`. Slice tài liệu này không tự nâng
  mục nào, không tự suy bằng chứng kiểm tra trực tiếp vòng 42;
  parent kiểm chứng bằng chứng của từng mục trước khi chốt
  chính thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
- Vòng review **42/100**: mỗi vòng chỉ tính khi là lượt kiểm tra
  thật trên toàn bộ web, controller, action, job và lịch chạy
  đối chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành số
  vòng. Số mục 112/112 không thay thế số vòng 42/100, và số
  vòng 42/100 không làm thay đổi số mục 112/112.

### Mẫu 3 full màn hình đã chốt

Hướng giao diện mẫu 3 đã chốt cho web-base-web, xuất phát từ
nghiên cứu các hệ thống bệnh viện thật (tham chiếu NHS/TrakCare)
và lựa chọn của người dùng sau khi xem các mẫu đề xuất:

- Thanh trên (top bar) màu xanh biển đậm `#003087`, chữ trắng;
  mã màu này vẫn còn trong `src/app/globals.css` tại nền
  `d17216eb8` và guard của slice này đối chiếu trực tiếp.
- Menu ngang nằm ngay dưới thanh trên; **không sidebar** (không
  thanh điều hướng dọc bên trái).
- Tổng thể trắng trong và nghiêm túc đúng chất hệ thống thông
  tin bệnh viện (HIS): nền trắng và xám nhạt chiếm đa số, một
  màu xanh biển duy nhất làm màu nhấn, bảng dữ liệu và chữ là
  trung tâm của màn hình.
- Nội dung full màn hình, trải hết chiều ngang khả dụng, không
  gom nội dung vào giữa màn hình.
- Cấm gradient (chuyển màu) và cấm thẻ nhiều màu.
- Toàn bộ nội dung tiếng Việt hiển thị phải có đầy đủ dấu.

### Cổng xóa Web MVC chưa mở

- **Cổng xóa Web MVC chưa mở.** Dù ma trận ghi 112/112 mục PASS
  live từ vòng 24, số vòng review thật mới tới vòng 42 trong
  mục tiêu 100 vòng, tức **42/100**, chưa đủ 100 vòng review
  thật và parent chưa kiểm chứng xong để phê duyệt xóa.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng các controller
  của nó vẫn tồn tại trên cây mã tại nền `d17216eb8`; guard của
  slice này kiểm tra sự tồn tại đó trực tiếp trên cây mã.
- Không slice nào tự xóa Web MVC. Cổng xóa chỉ xét khi đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng; sau khi xóa, nguồn .NET của cổng này chỉ
  giữ API.

### Residual thật còn lại

Residual là phần còn tồn đọng thật, không bị số 112/112 che đi:

- Residual Web MVC: Web MVC chưa xóa, cổng xóa cần đủ 100 vòng
  review thật cộng parent kiểm chứng (parent verify) như đã ghi
  ở trên; mới 42/100 vòng nên chưa xét xóa được.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar`
  cho môi trường production chờ quyết định migration
  production, không tự làm trong slice tài liệu này.
- Residual tên cơ sở demo: tên cơ sở demo còn ký tự CJK, chờ
  tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện
  và không ghi tên demo thành tên thật.
- Residual mẫu số: 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực 112
  mục theo quyết định đã ghi; nếu sau này cần chuyển cổng chiều
  ra phải thiết kế chuyển hướng phía máy chủ không lộ khóa
  phiên và mở mục mới, không hồi sinh action gốc.
- Residual kiểm chứng vòng 42: slice 6 không chạy kiểm tra trực
  tiếp, không đăng nhập và không chụp màn hình; kết quả kiểm
  tra trên web thật, ảnh chụp desktop và mobile, phiên đăng
  nhập không hết hạn sớm đều là việc chưa kiểm trong slice này.
  Không ghi các việc chưa kiểm này thành PASS.

### Số liệu đối chiếu trực tiếp tại nền

- Danh mục kiểm thử đơn vị: số file thật tại nền `d17216eb8` là
  **375 file** `tests/unit/*.test.ts`; guard của slice này khóa
  mức tối thiểu 376 file (375 file tại nền cộng chính guard
  này) để slice song song thêm file không đỏ oan.
- Thư mục tài liệu `docs` có 119 file tại nền `d17216eb8`;
  tài liệu vòng 42 này là file thứ 120.
- Cổng bộ nhớ (RAM gate) cho dựng và kiểm tra trực tiếp giữ
  nguyên giao thức đã chốt: heap1536, bộ nhớ khả dụng tối thiểu
  1400MB, một bản dựng tại một thời điểm, không ép dựng khi bộ
  nhớ khả dụng dưới 1400MB. Slice tài liệu này không dựng bản
  dựng nên không tiêu thụ cổng bộ nhớ.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
parent đọc lại:

1. Báo cáo tách bạch số mục với số vòng: ma trận **112/112 mục**
   PASS live từ vòng 24 là số mục, vòng review **42/100** là số
   vòng; hai số không thay thế nhau.
2. Phạm vi slice 6 chỉ gồm tài liệu này và guard
   `tests/unit/round42-s6-docs.test.ts`; không sửa mã nguồn sản
   phẩm, không sửa tài liệu khác, không tự nâng PASS và không
   bịa kết quả chưa kiểm.
3. Ghi mẫu 3 full màn hình đã chốt làm tiêu chí giao diện: thanh
   trên xanh biển đậm `#003087`, menu ngang, không sidebar,
   trắng trong và nghiêm túc, nội dung full màn hình không gom
   giữa, cấm gradient và cấm thẻ nhiều màu, tham chiếu
   NHS/TrakCare.
4. Ghi cổng xóa Web MVC chưa mở vì mới 42/100 vòng review thật,
   chưa đủ 100 vòng và parent chưa kiểm chứng xong; Web MVC gốc
   vẫn còn trên cây mã, không slice nào tự xóa Web MVC.
5. Ghi residual thật nguyên trạng (Web MVC chưa xóa, cột `Name`
   `varchar` GBK chờ quyết định `nvarchar`, tên cơ sở demo còn
   ký tự CJK chờ tên bệnh viện thật, mẫu số lịch sử, kiểm chứng
   live vòng 42 chưa chạy trong slice 6), không dùng số 112/112
   để che residual.
6. Guard phải đối chiếu tài liệu với cây mã thật: ma trận trong
   `docs/review100-matrix.md`, thư mục Web MVC còn tồn tại, mã
   màu `#003087` trong `src/app/globals.css`, số file kiểm thử
   tối thiểu và tiếng Việt có đầy đủ dấu, không ký tự CJK trong
   tài liệu này.

## 3. Development (thực hiện)

- `docs/round42-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với 42/100 vòng review, mẫu 3
  full màn hình đã chốt, cổng xóa Web MVC chưa mở, residual
  thật còn lại và quy trình sáu bước của slice 6.
- `tests/unit/round42-s6-docs.test.ts`: guard khóa tách bạch số
  mục 112/112 với số vòng 42/100, đối chiếu ma trận và mã màu
  mẫu 3 với cây mã, kiểm thư mục Web MVC còn tồn tại, khóa
  residual thật, mức tối thiểu 376 file kiểm thử đơn vị, thứ tự
  sáu bước và tiếng Việt có đầy đủ dấu không ký tự CJK, để
  không ai tự nâng PASS, tự mở cổng xóa hay đọc lẫn số mục với
  số vòng bằng cách sửa tài liệu.
- Toàn bộ nội dung mới viết tiếng Việt đầy đủ dấu; mã màu, tên
  branch, tên tệp guard và tên kỹ thuật giữ nguyên dạng định
  danh.

## 4. Testing (kiểm thử)

- Chạy targeted guard mới `tests/unit/round42-s6-docs.test.ts`
  bằng vitest trong worktree slice 6, dùng `node_modules` sẵn
  có qua symlink không commit nếu cần, không đăng nhập, không
  dựng bản dựng và không chạy kiểm tra trực tiếp trong slice
  tài liệu này. Guard mới phải xanh; kết quả số lượng kiểm thử
  đạt ghi trong báo cáo của slice cho parent, không ghi trước
  kết quả chưa chạy vào tài liệu.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `d17216eb8`:
  **375 file** `tests/unit/*.test.ts` và 119 file trong `docs`,
  khớp số ghi trong tài liệu; guard mới nâng mức tối thiểu lên
  376 file.
- Đọc lại diff để bảo đảm chỉ hai tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Tài liệu ghi cùng một bộ trạng thái: ma trận **112/112 mục**
  PASS live từ vòng 24 tách bạch với vòng review **42/100**,
  mẫu 3 full màn hình đã chốt (thanh trên xanh biển đậm
  `#003087`, menu ngang, không sidebar, trắng trong và nghiêm
  túc, nội dung full màn hình không gom giữa, cấm gradient, cấm
  thẻ nhiều màu, tham chiếu NHS/TrakCare), cổng xóa Web MVC
  chưa mở, residual thật còn lại giữ nguyên.
- Slice 6 không sửa mã nguồn sản phẩm, không đăng nhập, không
  tự nâng PASS, không bịa kết quả chưa kiểm và không đụng cây
  HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r42-baseweb-s6-docs` trong
  worktree riêng `../wt-r42-s6`; không tự hợp nhất, không tự
  đẩy mã. Parent kiểm chứng rồi mới hợp nhất, đẩy mã và xóa
  branch đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm một tài liệu mới và một
  guard kiểm thử mới, nên xung đột chỉ có thể xảy ra nếu slice
  song song cùng thêm tệp trùng tên; guard khóa mức tối thiểu
  số file nên slice song song thêm file kiểm thử không làm đỏ
  oan.
