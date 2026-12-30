# Vòng 35 — áp dụng mẫu 3 cho web-base-web (slice S6b tài liệu)

- Nền: `cf14fefbf` trên `V2.2`, branch
  `dot-r35-baseweb-s6b-docs`, worktree riêng
  `~/workspace/lmsoft_openhis-r35s6b`.
- Slice S6 gốc bị chặn thực thi tại worktree
  `lmsoft_openhis-r35s6` được giữ nguyên, không đụng vào; slice
  S6b này thay thế phần việc tài liệu trên branch và worktree
  mới. Không đụng cây HO71.
- Phạm vi duy nhất của slice S6b: `nextjs/apps/web-base-web/docs/**`
  cộng một guard kiểm thử tài liệu. Không sửa mã nguồn sản phẩm,
  không đăng nhập, không tự nâng PASS, không tự hợp nhất, không
  tự đẩy mã và không xóa Web MVC.

## 1. Planning (kế hoạch)

### Quyết định mẫu 3 của user

User đã chọn mẫu 3 sau khi xem các mẫu nghiên cứu từ hệ thống
bệnh viện thật, và quyết định này là hướng giao diện bắt buộc
cho vòng 35 của web-base-web:

- Thanh trên (top bar) màu xanh biển đậm `#003087`, chữ trắng.
- Menu ngang nằm ngay dưới thanh trên, điều hướng theo chiều
  ngang; **không sidebar** (không thanh điều hướng dọc bên trái).
- Tổng thể **trắng trong và nghiêm túc** đúng chất hệ thống
  thông tin bệnh viện (HIS): nền trắng và xám nhạt chiếm đa số,
  một màu xanh biển duy nhất làm màu nhấn, bảng và chữ là trung
  tâm của màn hình.
- Nội dung **full màn hình**, trải hết chiều ngang khả dụng,
  **không gom nội dung vào giữa** màn hình.
- **Cấm gradient** (chuyển màu) và **cấm thẻ nhiều màu** (thẻ
  thống kê, thẻ chức năng mỗi thẻ một màu); không trang trí màu
  mè, không hiệu ứng phô trương.
- Toàn bộ nội dung tiếng Việt hiển thị phải có đầy đủ dấu.

Mẫu 3 ưu tiên sự tiết chế: giao diện bệnh viện thật chủ yếu là
trắng, xám và một màu xanh, bảng dữ liệu và văn bản đứng trước.
Đây là tiêu chí nghiệm thu giao diện của vòng 35, không phải
gợi ý tùy chọn.

### Phạm vi 6 slice vòng 35

Vòng 35 gồm 6 slice song song, mỗi slice một branch và một
worktree riêng, không chồng phạm vi:

| Slice | Branch | Phạm vi |
| --- | --- | --- |
| S1 | `dot-r35-baseweb-s1-shell` | Khung giao diện (shell): thanh trên xanh biển đậm `#003087`, menu ngang, bỏ sidebar, nội dung full màn hình |
| S2 | `dot-r35-baseweb-s2-login-home` | Trang đăng nhập và trang chủ theo mẫu 3 trắng trong, nghiêm túc |
| S3 | `dot-r35-baseweb-s3-tables` | Bảng dữ liệu và lưới danh mục theo mẫu 3, không thẻ nhiều màu |
| S4 | `dot-r35-baseweb-s4-components` | Thành phần giao diện dùng chung (nút, biểu mẫu, hộp thoại) theo mẫu 3, cấm gradient |
| S5 | `dot-r35-baseweb-s5-review` | Rà soát đối chiếu vòng 35 với Web MVC gốc và tiêu chí mẫu 3 |
| S6b | `dot-r35-baseweb-s6b-docs` | Tài liệu quyết định mẫu 3, cập nhật ma trận và tiến độ, guard kiểm thử tài liệu (tài liệu này) |

### Trạng thái vòng review và ma trận

- Vòng 35 là vòng review **35/100**: các vòng đã chạy tới vòng
  34, vòng 35 là vòng review tiếp theo hướng tới mục tiêu 100
  vòng review thật. Mỗi vòng chỉ tính khi là lượt kiểm tra thật
  trên toàn bộ web, controller, action, job và lịch chạy đối
  chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm lại;
  không đếm hình thức và không cộng dồn số slice thành số vòng.
- Ma trận review100 giữ nguyên **112/112 mục** trên mẫu số hiệu
  lực 112 mục: PASS-code **112/112** và PASS live **112/112**
  theo trạng thái đã ghi ở vòng 34. Slice tài liệu này không tự
  nâng mục nào, không tự suy bằng chứng kiểm tra trực tiếp;
  parent kiểm chứng bằng chứng của từng mục trước khi chốt
  chính thức. Áp dụng mẫu 3 là thay đổi giao diện, không tự làm
  thay đổi trạng thái mục nào trong ma trận.
- **Cổng xóa Web MVC chưa mở.** Dù ma trận ghi 112/112 mục, số
  vòng review thật mới tới vòng 35, chưa đủ 100 vòng, và parent
  chưa kiểm chứng xong để phê duyệt xóa. Không slice nào tự xóa
  Web MVC; chỉ xét xóa khi đủ 100 vòng review thật, parent kiểm
  chứng xong và phê duyệt rõ ràng. Sau khi xóa, nguồn .NET của
  cổng này chỉ giữ API.
- Residual cột `Name` giữ nguyên ghi nhận: cột `Name` kiểu
  `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên;
  migration `nvarchar` cho môi trường production chờ quyết định
  migration production, không tự làm và không dùng số 112/112
  để che residual này.
- Danh mục kiểm thử đơn vị: số file thật tại nền `cf14fefbf` là
  **342 file** `tests/unit/*.test.ts`; guard của slice này khóa
  mức tối thiểu 343 file (342 file tại nền cộng chính guard này)
  để slice song song thêm file không đỏ oan.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Ghi nguyên văn quyết định mẫu 3 của user làm tiêu chí giao
     diện vòng 35: thanh trên xanh biển đậm `#003087`, menu
     ngang, không sidebar, trắng trong và nghiêm túc, nội dung
     full màn hình không gom giữa, cấm gradient và cấm thẻ
     nhiều màu.
  2. Ghi phạm vi 6 slice vòng 35 theo đúng branch đã mở, slice
     S6b chỉ làm tài liệu và guard, không chạm mã nguồn sản
     phẩm của các slice còn lại.
  3. Ghi vòng review 35/100 và ma trận 112/112 mục giữ nguyên,
     không tự nâng PASS; cổng xóa Web MVC chưa mở vì chưa đủ
     100 vòng review thật và parent chưa kiểm chứng xong.
  4. Cập nhật ma trận `docs/review100-matrix.md` và kế hoạch
     `docs/livecheck112-plan.md` bằng mục vòng 35 ở cuối mỗi
     tài liệu, không sửa lịch sử các vòng trước.

## 3. Development (thực hiện)

- `docs/round35-mau3.md` (tài liệu này): quyết định mẫu 3 của
  user, phạm vi 6 slice vòng 35, vòng review 35/100, ma trận
  112/112 mục giữ nguyên, cổng xóa Web MVC chưa mở và quy trình
  sáu bước của slice S6b.
- `docs/review100-matrix.md`: thêm mục vòng 35 ở cuối với cùng
  bộ trạng thái; bảng 131 mục lịch sử và mẫu số hiệu lực 112
  mục giữ nguyên.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 35 ở
  cuối với cùng bộ trạng thái; bảng 112 mục giữ nguyên.
- `tests/unit/round35-s6-docs-guard.test.ts`: guard khóa quyết
  định mẫu 3, phạm vi 6 slice, vòng review 35/100, ma trận
  112/112 mục, cổng xóa Web MVC chưa mở và mức tối thiểu 343
  file kiểm thử đơn vị trong các tài liệu, để không ai tự nâng
  PASS hay tự mở cổng xóa bằng cách sửa tài liệu.
- Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã màu, tên
  branch và tên kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy guard vòng 35 cùng guard vòng 34 bằng vitest trong
  worktree S6b, dùng `node_modules` sẵn có của cây chính qua
  đường dẫn tuyệt đối, không tạo symlink trong worktree, không
  đăng nhập và không chạy kiểm tra trực tiếp trong slice tài
  liệu này. Kết quả số lượng kiểm thử đạt ghi trong báo cáo của
  slice cho parent.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `cf14fefbf`:
  342 file `tests/unit/*.test.ts`, khớp số ghi trong tài liệu;
  guard mới nâng mức tối thiểu lên 343 file.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Ba tài liệu ghi cùng một bộ trạng thái: quyết định mẫu 3 của
  user (thanh trên xanh biển đậm `#003087`, menu ngang, không
  sidebar, trắng trong và nghiêm túc, nội dung full màn hình
  không gom giữa, cấm gradient và cấm thẻ nhiều màu), phạm vi
  6 slice vòng 35, vòng review 35/100, ma trận 112/112 mục giữ
  nguyên.
- Cổng xóa Web MVC của web-base-web chưa mở; chỉ xét xóa sau
  khi đủ 100 vòng review thật và parent kiểm chứng xong, phê
  duyệt rõ ràng.
- Slice S6b không sửa mã nguồn sản phẩm, không đăng nhập,
  không tự nâng PASS và không đụng worktree S6 cũ hay cây HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r35-baseweb-s6b-docs` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp nhất
  theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm tài liệu mới, thêm mục ở
  cuối hai tài liệu chính và một guard kiểm thử mới, nên xung
  đột chỉ có thể xảy ra nếu slice song song cùng sửa cuối hai
  tài liệu đó hoặc cùng thêm guard trùng tên; guard khóa mức
  tối thiểu nên slice song song thêm file kiểm thử không làm đỏ
  oan.
