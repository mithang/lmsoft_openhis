# Vòng 26 slice S6b — ghi trạng thái thật đầu vòng 26 (web-base-web)

- Nền: `8ff05d67d` trên `V2.2`, branch mới
  `dot-r26-baseweb-s6b-docs`, worktree mới riêng
  `~/workspace/wt-r26-s6b-docs`. Slice S6b thay slice S6 gốc bị
  chặn ở khâu thực thi; cây `wt-r26-s6-docs` của slice gốc giữ
  nguyên không đụng.
- Phạm vi duy nhất: `nextjs/apps/web-base-web/docs/**` cộng một
  guard kiểm thử tài liệu, cùng việc dọn worktree vòng 25 đã hợp
  nhất và sạch. Không sửa mã nguồn sản phẩm, không đăng nhập,
  không tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không
  xóa Web MVC và không đụng cây HO71. Không commit symlink hay
  tệp cấu hình cục bộ.

## 1. Planning (kế hoạch)

- Nhiệm vụ: ghi trạng thái thật đầu vòng 26 vào ma trận
  review100 và kế hoạch kiểm tra trực tiếp 112 mục, lập sổ vòng
  review hướng cổng xóa Web MVC, ghi residual và quy trình sáu
  bước của slice S6b tại tài liệu này.
- Trạng thái đầu vòng 26 ghi đúng trạng thái được giao, tách
  bạch theo tầng: PASS-code **112/112** và PASS live **112/112**.
  Slice tài liệu này không tự nâng mục nào và không tự suy bằng
  chứng kiểm tra trực tiếp; parent kiểm chứng bằng chứng của
  từng mục trước khi chốt chính thức.
- Ba residual nêu tên giữ nguyên ghi nhận, không trình bày là
  đã đóng: LC-019 là **PASS\*** với residual còn nợ; hợp đồng
  phân trang tầng API còn ghi nhận, chưa đóng; cột `Name` kiểu
  `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu tên,
  chuyển sang migration `nvarchar` chờ môi trường production và
  không tự làm.
- Sổ vòng review: các vòng đã chạy tới vòng 25, vòng 26 là vòng
  review tiếp theo hướng tới mục tiêu 100 vòng review thật, mỗi
  vòng là lượt kiểm tra thật và không đếm hình thức.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ 100 vòng và parent
  chưa kiểm chứng xong để phê duyệt xóa.
- Danh mục kiểm thử: số file thật đếm tại nền `8ff05d67d` là
  **289 file** `tests/unit/*.test.ts`; guard mới của slice này
  khóa mức tối thiểu 290 file (289 file tại nền cộng chính guard
  này) để slice song song thêm file không đỏ oan. Không sửa lịch
  sử số đếm của các vòng trước.
- Dọn worktree: chỉ gỡ cây đã hợp nhất vào nền `8ff05d67d` và
  sạch hoàn toàn, tháo symlink `node_modules` trước nếu có, bằng
  lệnh gỡ worktree thông thường kèm xóa branch đã hợp nhất bằng
  `branch -d`, không dùng cờ ép buộc, không xóa đệ quy cưỡng bức.
  Giữ nguyên cây bẩn, cây bị chặn, ba cây residual 1968, 1970 và
  1973, các cây vòng 26 đang chạy, cây `wt-r26-s6-docs` của slice
  S6 gốc và cây HO71.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Ghi PASS-code 112/112 và PASS live 112/112 đúng trạng thái
     đầu vòng 26 được giao; slice này không tự nâng mục nào,
     parent kiểm chứng bằng chứng của từng mục trước khi chốt
     chính thức.
  2. Ghi ba residual nêu tên — LC-019 PASS\*, hợp đồng phân
     trang tầng API, cột `Name` kiểu `varchar` theo bảng mã GBK
     mất dấu tiếng Việt chờ migration `nvarchar` ở môi trường
     production và không tự làm — ngay cạnh số 112/112, để số
     tổng không che các phần chưa đóng.
  3. Lập sổ vòng review hướng cổng xóa Web MVC và ghi cổng chưa
     mở vì chưa đủ 100 vòng review thật và parent chưa kiểm
     chứng xong, dù hai tầng PASS đều ghi 112/112; cập nhật khóa
     đếm danh mục kiểm thử theo số thật tại nền: 289 file thật,
     guard mới khóa tối thiểu 290 file, không sửa guard cũ và
     không sửa lịch sử số đếm.
  4. Dọn worktree theo tiêu chí chặt: đầu cây phải là tổ tiên
     của nền `8ff05d67d`, cây sạch hoàn toàn kể cả tệp chưa theo
     dõi, tháo symlink `node_modules` trước nếu có, kiểm tra lại
     cả hai điều kiện ngay trước khi gỡ từng cây, gỡ bằng lệnh
     thông thường và xóa branch bằng `branch -d`.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 26 ở cuối, gồm bảng
  trạng thái thật đầu vòng 26 (PASS-code 112/112, PASS live
  112/112, LC-019 PASS\*, residual phân trang tầng API, cột
  `Name` kiểu `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ
  migration `nvarchar` ở môi trường production và không tự làm),
  sổ vòng review hướng cổng xóa Web MVC, cổng xóa chưa mở vì
  chưa đủ 100 vòng review thật và parent chưa kiểm chứng xong,
  cùng điều kiện chạy kiểm tra trực tiếp.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 26 ở cuối
  với cùng bộ trạng thái, ba residual nêu tên và sổ vòng review.
  Bảng 112 mục giữ nguyên.
- `tests/unit/dot-r26-s6b-docs-guard.test.ts`: guard khóa các số
  liệu, ba residual, sổ vòng review và trạng thái cổng xóa Web
  MVC vòng 26 trong hai tài liệu chính và tài liệu này, kèm mức
  tối thiểu 290 file kiểm thử đơn vị, để không ai tự nâng PASS
  bằng cách sửa tài liệu.
- Dọn worktree đã hợp nhất và sạch: gỡ sáu cây vòng 25 gồm
  `wt-r25-s2`, `wt-r25-s3`, `wt-r25-s4`, `wt-r25-s4b`,
  `wt-r25-s5` và `wt-r25-s6-docs`, kèm xóa sáu branch tương ứng
  bằng `branch -d`, không cờ ép buộc, không xóa đệ quy cưỡng
  bức; symlink `node_modules` lồng trong cây `wt-r25-s5` đã tháo
  trước khi gỡ. Tổng số worktree là 45 cây lúc bắt đầu slice,
  46 cây sau khi tạo worktree S6b, 47 cây ngay trước khi dọn do
  slice song song tạo thêm cây, và 42 cây đếm lại sau khi dọn
  tại thời điểm đếm; con số này có thể đổi khi slice song song
  tạo thêm cây. Cây `wt-r25-s1` còn bẩn nên giữ nguyên, cùng các
  cây còn bẩn khác, cây bị chặn, ba cây residual 1968, 1970 và
  1973, các cây vòng 26 đang chạy, cây `wt-r26-s6-docs` của slice
  S6 gốc và cây HO71.
- Tài liệu này ghi quy trình sáu bước của slice S6b vòng 26.
  Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục và tên kỹ
  thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy guard vòng 26 cùng guard vòng 25 bằng vitest trong
  worktree S6b, dùng `node_modules` sẵn có của cây chính qua
  đường dẫn tuyệt đối, không tạo symlink trong worktree và không
  đăng nhập, không chạy kiểm tra trực tiếp trong slice tài liệu
  này. Kết quả số lượng kiểm thử đạt ghi trong báo cáo của slice
  cho parent.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `8ff05d67d`:
  289 file `tests/unit/*.test.ts`, khớp số ghi trong tài liệu;
  guard mới nâng mức tối thiểu lên 290 file.
- Đối chiếu việc dọn worktree: trước khi gỡ đã rà từng cây theo
  quan hệ tổ tiên với nền `8ff05d67d` và trạng thái sạch, kiểm
  tra lại ngay trước khi gỡ từng cây; sáu cây nêu tên thỏa cả
  hai điều kiện, cây `wt-r25-s1` bẩn nên giữ, gỡ xong kiểm lại
  danh sách worktree để bảo đảm ba cây residual, các cây vòng 26
  đang chạy và cây `wt-r26-s6-docs` của slice S6 gốc vẫn còn,
  tổng số đếm lại là 42 cây tại thời điểm đếm.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ trạng thái:
  PASS-code 112/112, PASS live 112/112 đầu vòng 26 theo trạng
  thái được giao, LC-019 PASS\*, residual phân trang tầng API,
  cột `Name` kiểu `varchar` theo bảng mã GBK mất dấu tiếng Việt
  chờ migration `nvarchar` ở môi trường production và không tự
  làm.
- Sổ vòng review ghi các vòng đã chạy tới vòng 25 và vòng 26 là
  vòng tiếp theo hướng tới 100 vòng review thật, không đếm hình
  thức.
- Cổng xóa Web MVC của web-base-web chưa mở; chỉ xét xóa sau khi
  đủ 100 vòng review thật và parent kiểm chứng xong, phê duyệt
  rõ ràng.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r26-baseweb-s6b-docs` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp nhất
  theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm mục ở cuối hai tài liệu
  chính, thêm tài liệu quy trình vòng 26 và một guard kiểm thử
  mới, nên xung đột chỉ có thể xảy ra nếu slice song song cùng
  sửa cuối hai tài liệu đó hoặc cùng thêm guard trùng tên; guard
  khóa mức tối thiểu nên slice song song thêm file kiểm thử
  không làm đỏ oan.
