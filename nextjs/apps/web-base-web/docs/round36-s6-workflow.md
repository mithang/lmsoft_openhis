# Vòng 36 — tài liệu review web-base-web (slice S6)

- Nền: `979184064` trên `V2.2`, branch
  `dot-r36-baseweb-s6-docs`, worktree riêng
  `~/workspace/wt-r36-s6`.
- Phạm vi duy nhất của slice S6: `nextjs/apps/web-base-web/docs/**`
  cộng một guard kiểm thử tài liệu
  `tests/unit/round36-s6-docs.test.ts`. Không sửa mã nguồn sản
  phẩm, không đăng nhập, không tự nâng PASS, không tự hợp nhất
  (merge), không tự đẩy mã (push), không xóa Web MVC và không
  đụng cây HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng hoặc đã được
  ghi nhận ở các vòng trước. Kết quả chưa kiểm ở vòng 36 thì ghi
  rõ là chưa kiểm, không bịa kết quả chưa kiểm thành PASS.

## 1. Planning (kế hoạch)

### Mẫu 3 đã chốt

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

Vòng 35 đã áp mẫu 3 vào khung giao diện, trang đăng nhập, trang
chủ, bảng dữ liệu và thành phần dùng chung; các slice đó đã hợp
nhất vào nền `979184064` của vòng 36. Slice tài liệu S6 vòng 36
không tự tuyên bố giao diện vòng 36 đã đạt mẫu 3 trên mọi màn
hình: việc đó thuộc các slice mã nguồn vòng 36 và lượt kiểm tra
trực tiếp (live check) của parent, chưa có kết quả trong slice
này nên không ghi thành kết quả đã kiểm.

### Tách bạch số mục và số vòng

Hai con số sau đây đo hai thứ khác nhau và phải báo cáo tách
bạch, không đọc lẫn nhau:

| Chỉ số | Giá trị | Ý nghĩa |
| --- | --- | --- |
| Ma trận mục | **112/112 mục** PASS live | Số mục chức năng trên mẫu số hiệu lực 112 mục, theo trạng thái đã ghi ở vòng 34 và giữ nguyên ở vòng 35 |
| Vòng review | **36/100** | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 36 là vòng tiếp theo sau vòng 35 |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** theo trạng
  thái đã ghi ở vòng 34, giữ nguyên qua vòng 35. Slice tài liệu
  này không tự nâng mục nào, không tự suy bằng chứng kiểm tra
  trực tiếp vòng 36; parent kiểm chứng bằng chứng của từng mục
  trước khi chốt chính thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
- Vòng review **36/100**: mỗi vòng chỉ tính khi là lượt kiểm tra
  thật trên toàn bộ web, controller, action, job và lịch chạy
  đối chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành số
  vòng. Số mục 112/112 không thay thế số vòng 36/100, và số
  vòng 36/100 không làm thay đổi số mục 112/112.

### Cổng xóa Web MVC chưa mở

- **Cổng xóa Web MVC chưa mở.** Dù ma trận ghi 112/112 mục PASS
  live, số vòng review thật mới tới vòng 36 trong mục tiêu 100
  vòng, tức **36/100**, chưa đủ 100 vòng review thật và parent
  chưa kiểm chứng xong để phê duyệt xóa.
- Không slice nào tự xóa Web MVC. Chỉ xét xóa khi đủ 100 vòng
  review thật, parent kiểm chứng xong và phê duyệt rõ ràng; sau
  khi xóa, nguồn .NET của cổng này chỉ giữ API.

### Residual còn lại

Residual là phần còn tồn đọng đã ghi nhận, không bị số 112/112
che đi:

- Residual cột `Name`: cột `Name` kiểu
  `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên;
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
- Residual kiểm chứng vòng 36: slice S6 không chạy kiểm tra trực
  tiếp, không đăng nhập và không chụp màn hình; kết quả live
  vòng 36, ảnh chụp desktop và mobile, phiên đăng nhập không hết
  hạn sớm đều là việc chưa kiểm trong slice này, chờ lượt kiểm
  tra trực tiếp của parent. Không ghi các việc chưa kiểm này
  thành PASS.

### Phạm vi slice vòng 36 đã thấy trên cây mã

Tại thời điểm mở slice S6, các branch vòng 36 song song đã tồn
tại gồm `dot-r36-baseweb-s1-guard`, `dot-r36-baseweb-s2-shell`,
`dot-r36-baseweb-s3-css`, `dot-r36-baseweb-s4-home` và
`dot-r36-baseweb-s5-tables`, cộng branch tài liệu
`dot-r36-baseweb-s6-docs` của slice này. Slice S6 không ghi kết
quả của các slice song song vì chưa kiểm chứng chúng; parent
kiểm chứng từng slice trước khi hợp nhất.

- Danh mục kiểm thử đơn vị: số file thật tại nền `979184064` là
  **348 file** `tests/unit/*.test.ts`; guard của slice này khóa
  mức tối thiểu 349 file (348 file tại nền cộng chính guard này)
  để slice song song thêm file không đỏ oan.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
parent đọc lại:

1. Ghi mẫu 3 đã chốt làm tiêu chí giao diện: thanh trên xanh
   biển đậm `#003087`, menu ngang, không sidebar, trắng trong và
   nghiêm túc, nội dung full màn hình không gom giữa, cấm
   gradient và cấm thẻ nhiều màu, nghiên cứu tham chiếu
   NHS/TrakCare.
2. Báo cáo tách bạch số mục với số vòng: ma trận **112/112 mục**
   PASS live là số mục, vòng review **36/100** là số vòng; hai
   số không thay thế nhau.
3. Ghi cổng xóa Web MVC chưa mở vì mới 36/100 vòng review thật,
   chưa đủ 100 vòng và parent chưa kiểm chứng xong; không slice
   nào tự xóa Web MVC.
4. Ghi residual còn lại nguyên trạng (cột `Name` GBK, LC-019,
   mẫu số lịch sử, kiểm chứng live vòng 36 chưa chạy), không
   dùng số 112/112 để che residual và không bịa kết quả chưa
   kiểm.
5. Cập nhật ma trận `docs/review100-matrix.md` và kế hoạch
   `docs/livecheck112-plan.md` bằng mục vòng 36 ở cuối mỗi tài
   liệu, không sửa lịch sử các vòng trước.

## 3. Development (thực hiện)

- `docs/round36-s6-workflow.md` (tài liệu này): mẫu 3 đã chốt,
  tách bạch 112/112 mục với 36/100 vòng, cổng xóa Web MVC chưa
  mở, residual còn lại và quy trình sáu bước của slice S6.
- `docs/review100-matrix.md`: thêm mục vòng 36 ở cuối với cùng
  bộ trạng thái; bảng 131 mục lịch sử và mẫu số hiệu lực 112 mục
  giữ nguyên.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 36 ở cuối
  với cùng bộ trạng thái; bảng 112 mục giữ nguyên.
- `tests/unit/round36-s6-docs.test.ts`: guard khóa mẫu 3 đã
  chốt, tách bạch số mục 112/112 với số vòng 36/100, cổng xóa
  Web MVC chưa mở, residual còn lại và mức tối thiểu 349 file
  kiểm thử đơn vị trong các tài liệu, để không ai tự nâng PASS,
  tự mở cổng xóa hay đọc lẫn số mục với số vòng bằng cách sửa
  tài liệu.
- Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã màu, tên
  branch và tên kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy guard vòng 36 cùng guard vòng 35 bằng vitest trong
  worktree S6, dùng `node_modules` sẵn có của cây chính qua
  đường dẫn tuyệt đối, không tạo symlink trong worktree, không
  đăng nhập và không chạy kiểm tra trực tiếp trong slice tài
  liệu này. Kết quả số lượng kiểm thử đạt ghi trong báo cáo của
  slice cho parent, không ghi trước kết quả chưa chạy vào tài
  liệu.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `979184064`:
  348 file `tests/unit/*.test.ts`, khớp số ghi trong tài liệu;
  guard mới nâng mức tối thiểu lên 349 file.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Ba tài liệu ghi cùng một bộ trạng thái: mẫu 3 đã chốt (thanh
  trên xanh biển đậm `#003087`, menu ngang, không sidebar, trắng
  trong và nghiêm túc, nội dung full màn hình không gom giữa,
  cấm gradient và cấm thẻ nhiều màu, tham chiếu NHS/TrakCare),
  ma trận **112/112 mục** PASS live tách bạch với vòng review
  **36/100**, cổng xóa Web MVC chưa mở, residual còn lại giữ
  nguyên.
- Slice S6 không sửa mã nguồn sản phẩm, không đăng nhập, không
  tự nâng PASS, không bịa kết quả chưa kiểm và không đụng cây
  HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r36-baseweb-s6-docs` trong
  worktree riêng `~/workspace/wt-r36-s6`; không tự hợp nhất,
  không tự đẩy mã. Parent kiểm chứng rồi mới hợp nhất, đẩy mã và
  xóa branch đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm tài liệu mới, thêm mục ở
  cuối hai tài liệu chính và một guard kiểm thử mới, nên xung
  đột chỉ có thể xảy ra nếu slice song song cùng sửa cuối hai
  tài liệu đó hoặc cùng thêm guard trùng tên; guard khóa mức tối
  thiểu nên slice song song thêm file kiểm thử không làm đỏ oan.
