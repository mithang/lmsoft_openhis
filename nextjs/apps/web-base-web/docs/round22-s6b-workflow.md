# Vòng 22 slice S6b — ghi trạng thái thật đầu vòng 22 (web-base-web)

- Nền: `e56d9c9e7` trên `V2.2`, branch mới
  `dot-r22-baseweb-s6b-docs`, worktree mới riêng
  `~/workspace/wt-r22-s6b-docs`. Slice S6b thay slice S6 bị chặn
  ở cây `wt-r22-s6-docs`; không đụng cây đó.
- Phạm vi duy nhất: `nextjs/apps/web-base-web/docs/**` cộng một
  guard kiểm thử tài liệu, cùng việc dọn năm worktree vòng 21
  đã hợp nhất và sạch ở bước thực hiện. Không sửa mã nguồn sản
  phẩm, không sửa `Shell.tsx`, không sửa `globals.css`, không
  sửa middleware, không sửa backend, không đăng nhập, không tự
  nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa Web
  MVC và không đụng cây HO71. Không commit symlink hay
  `.env.local`.

## 1. Planning (kế hoạch)

- Nhiệm vụ: ghi trạng thái thật đầu vòng 22 vào ma trận
  review100 và kế hoạch kiểm tra trực tiếp 112 mục, kèm quy
  trình sáu bước của slice S6b tại tài liệu này.
- Trạng thái được giao, ghi đúng nguyên trạng, tách bạch theo
  tầng: ma trận PASS-code **112/112**; PASS live **75/112**.
  Các mục PARTIAL hoặc còn khuyết điểm được nêu tên gồm:
  LC-040 và LC-042 chờ kiểm tra trực tiếp (live-check); LC-055
  kiểm chứng dữ liệu đầu vào (validation) chờ kiểm tra trực
  tiếp; LC-067, LC-075, LC-077, LC-080 và LC-082 thuộc nhóm
  phân trang phía trình duyệt (clientPaging) đang sửa trong
  vòng 22; LC-070, LC-071 và LC-072 thuộc nhóm phạm vi tổ chức
  (orgScope) đang sửa trong vòng 22. Đợt L6 sắp chạy.
- Không tự suy tổng số mục PARTIAL hay tổng số mục chưa kiểm
  tra trực tiếp: danh sách nêu tên ở trên là danh sách rút gọn
  được giao, cộng với các đợt L6 và L7 sẽ vượt mẫu số 112, nên
  tài liệu chỉ ghi đúng trạng thái được giao theo từng mục nêu
  tên, không cộng dồn thành tổng và không tự nâng PASS cho mục
  nào.
- Bối cảnh portal đầu tiên web-base-hosp: ma trận **461/461
  mục**, pilot demo **99 PASS + 1 PASS\* + 0 FAIL**, demo đã
  PASS, giao diện xanh nước biển (ocean) vẫn chờ user duyệt nên
  chưa coi là nghiệm thu xong. Kết quả của portal đó không đổi
  số liệu nào của web-base-web.
- Hạn chế dữ liệu đã biết: cột `Name` kiểu `varchar` theo bảng
  mã GBK làm mất dấu tiếng Việt khi lưu tên. Việc chuyển cột
  sang `nvarchar` là migration chờ quyết định ở môi trường
  production; slice này chỉ ghi nhận, không tự thực hiện
  migration và không tự quyết thay production.
- Danh mục kiểm thử: số file thật đếm tại nền `e56d9c9e7` là
  **265 file** `tests/unit/*.test.ts`; guard mới của slice này
  khóa mức tối thiểu 266 file (265 file tại nền cộng chính
  guard này) để slice song song thêm file không đỏ oan.
- Dọn worktree: chỉ gỡ năm cây vòng 21 đã hợp nhất vào `V2.2`
  và sạch hoàn toàn gồm `wt-r21-s1`, `wt-r21-s2`,
  `wt-r21-s3-premium`, `wt-r21-s4` và `wt-r21-s6-docs`, bằng
  lệnh gỡ worktree thông thường kèm xóa branch đã hợp nhất
  bằng `branch -d`, không dùng cờ ép buộc. Giữ nguyên cây
  `wt-r21-s5` còn bẩn, các cây bẩn hoặc bị chặn khác, ba cây
  residual 1968, 1970 và 1973, cây `wt-r22-s6-docs` của slice
  S6 bị chặn và cây HO71.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Ghi PASS-code 112/112 và PASS live 75/112 đúng trạng thái
     được giao, không tự nâng thêm mục nào trong slice tài
     liệu này; các mục nêu tên LC-040, LC-042, LC-055, LC-067,
     LC-075, LC-077, LC-080, LC-082, LC-070, LC-071 và LC-072
     giữ nguyên trạng thái được giao cho tới khi có bằng chứng
     kiểm tra trực tiếp của chính từng mục và parent kiểm
     chứng xong.
  2. Không tự suy tổng PARTIAL hay tổng chưa kiểm tra trực
     tiếp từ danh sách rút gọn cộng các đợt L6 và L7, vì phép
     cộng đó vượt mẫu số 112; ghi tách bạch từng nhóm nêu tên
     và đợt L6 sắp chạy, không trình bày con số tổng tự suy.
  3. Cột `Name` kiểu `varchar` theo bảng mã GBK mất dấu tiếng
     Việt được ghi là hạn chế đã biết; migration sang
     `nvarchar` chờ quyết định production, không tự làm trong
     vòng này và không ghi thành đã xử lý.
  4. Dọn worktree theo tiêu chí chặt: đầu cây phải là tổ tiên
     của nền `e56d9c9e7`, cây sạch hoàn toàn kể cả tệp chưa
     theo dõi, tháo symlink `node_modules` trước nếu có, gỡ
     bằng lệnh thông thường và xóa branch bằng `branch -d`.
     Năm cây vòng 21 nêu tên thỏa cả hai điều kiện và không có
     symlink `node_modules`; cây `wt-r21-s5` còn hai mục chưa
     theo dõi nên giữ nguyên.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 22 ở cuối, gồm
  bảng trạng thái thật đầu vòng 22 (PASS-code 112/112, PASS
  live 75/112, các mục nêu tên theo từng nhóm, đợt L6 sắp
  chạy), bối cảnh web-base-hosp và hạn chế cột `Name`.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 22 ở
  cuối, gồm trạng thái trực tiếp hiện tại, các mục nêu tên chờ
  kiểm tra trực tiếp hoặc đang sửa, đợt L6 sắp chạy và hạn chế
  cột `Name`. Bảng 112 mục giữ nguyên.
- `tests/unit/dot-r22-s6b-docs-guard.test.ts`: guard khóa các
  số liệu và trạng thái nêu tên vòng 22 trong hai tài liệu
  chính và tài liệu này, kèm mức tối thiểu 266 file kiểm thử
  đơn vị.
- Dọn worktree đã hợp nhất và sạch: gỡ năm cây vòng 21 gồm
  `wt-r21-s1`, `wt-r21-s2`, `wt-r21-s3-premium`, `wt-r21-s4`
  và `wt-r21-s6-docs`, kèm xóa năm branch tương ứng bằng
  `branch -d`, không cờ ép buộc, không `rm -rf`. Năm cây này
  không có symlink `node_modules` nên không phải tháo symlink
  nào. Số worktree trước khi tạo cây S6b là 40 cây, sau khi
  tạo cây S6b là 41 cây, sau khi dọn năm cây vòng 21 còn 36
  cây. Cây `wt-r21-s5` còn bẩn được giữ nguyên, cùng các cây
  bẩn, cây bị chặn, ba cây residual 1968, 1970 và 1973, cây
  `wt-r22-s6-docs` và cây HO71.
- Tài liệu này ghi quy trình sáu bước của slice S6b vòng 22.
  Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục và tên
  kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy kiểm thử guard vòng 22 cùng guard vòng 21 bằng vitest
  trong worktree S6b, dùng `node_modules` sẵn có của cây chính
  qua đường dẫn tuyệt đối, không tạo symlink trong worktree và
  không đăng nhập, không chạy kiểm tra trực tiếp trong slice
  tài liệu này. Kết quả số lượng kiểm thử đạt ghi trong báo
  cáo của slice cho parent.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `e56d9c9e7`:
  265 file `tests/unit/*.test.ts`, khớp số ghi trong tài
  liệu; guard mới nâng mức tối thiểu lên 266 file.
- Đối chiếu việc dọn worktree: trước khi gỡ đã rà từng cây
  theo quan hệ tổ tiên với nền `e56d9c9e7` và trạng thái sạch;
  chỉ năm cây vòng 21 nêu tên thỏa cả hai điều kiện, gỡ xong
  kiểm lại danh sách worktree để bảo đảm cây `wt-r21-s5`, cây
  `wt-r22-s6-docs` và các cây vòng 22 đang chạy vẫn còn, tổng
  số từ 41 xuống 36 cây sau khi dọn.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ trạng
  thái: PASS-code 112/112, PASS live 75/112, LC-040 và LC-042
  chờ kiểm tra trực tiếp, LC-055 chờ kiểm tra trực tiếp phần
  kiểm chứng dữ liệu đầu vào, LC-067, LC-075, LC-077, LC-080
  và LC-082 đang sửa phân trang phía trình duyệt trong vòng
  22, LC-070, LC-071 và LC-072 đang sửa phạm vi tổ chức trong
  vòng 22, đợt L6 sắp chạy, không tự suy tổng PARTIAL hay tổng
  chưa kiểm tra trực tiếp.
- Bối cảnh web-base-hosp ghi đúng 461/461 mục, pilot 99 PASS
  cộng 1 PASS\* và 0 FAIL, demo PASS, giao diện xanh nước biển
  chờ user duyệt; hạn chế cột `Name` kiểu `varchar` theo bảng
  mã GBK mất dấu và migration `nvarchar` chờ quyết định
  production được ghi rõ, không tự thực hiện.
- Cổng xóa Web MVC của web-base-web vẫn đóng; chỉ xét xóa sau
  khi đủ 112 mục PASS live, đủ 100 vòng review thật và parent
  kiểm chứng xong.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r22-baseweb-s6b-docs` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp
  nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm mục ở cuối hai tài liệu
  chính, thêm tài liệu quy trình vòng 22 và một guard kiểm thử
  mới, nên xung đột chỉ có thể xảy ra nếu slice song song cùng
  sửa cuối hai tài liệu đó hoặc cùng thêm guard trùng tên;
  guard khóa mức tối thiểu nên slice song song thêm file kiểm
  thử không làm đỏ oan.
