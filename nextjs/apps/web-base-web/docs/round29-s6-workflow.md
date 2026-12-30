# Vòng 29 slice S6 — ghi trạng thái thật đầu vòng 29 (web-base-web)

- Nền: `3886acac5` trên `V2.2`, branch
  `dot-r29-baseweb-s6-docs`, worktree riêng
  `~/workspace/wt-r29-s6-docs`.
- Phạm vi duy nhất: `nextjs/apps/web-base-web/docs/**` cộng một
  guard kiểm thử tài liệu, cùng việc dọn worktree vòng 28 đã hợp
  nhất và sạch. Không sửa mã nguồn sản phẩm, không đăng nhập,
  không tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không
  xóa Web MVC và không đụng cây HO71 hay các cây bẩn, cây bị
  chặn, ba cây residual 1968, 1970 và 1973. Không commit symlink
  hay tệp cấu hình cục bộ.

## 1. Planning (kế hoạch)

- Nhiệm vụ: ghi trạng thái thật đầu vòng 29 vào ma trận
  review100 và kế hoạch kiểm tra trực tiếp 112 mục, cập nhật sổ
  vòng review hướng cổng xóa Web MVC, ghi residual còn lại và
  quy trình sáu bước của slice S6 tại tài liệu này.
- Trạng thái đầu vòng 29 ghi đúng trạng thái được giao, tách
  bạch theo tầng: PASS-code **112/112** và PASS live **112/112**
  trên mẫu số hiệu lực 112 mục. Slice tài liệu này không tự nâng
  mục nào và không tự suy bằng chứng kiểm tra trực tiếp; parent
  kiểm chứng bằng chứng của từng mục trước khi chốt chính thức.
- Residual LC-019: đã đóng ở tầng live. Bằng chứng trực tiếp nợ
  từ vòng 27 đã đóng ở slice S1 vòng 28, đã hợp nhất vào nền
  `3886acac5`: triển khai lại HOSP.API, guard chặn tự-cha và
  chu trình trên API đang chạy cho cả ba cây, hành vi hợp lệ
  không phá, dữ liệu không đổi sau lần bị chặn và hàng giả đã
  dọn sạch. Residual phụ giữ nguyên: hai lần sửa đồng thời chéo
  nhau chưa có giao dịch khóa, Organize mới chặn tự-cha ở
  controller và các cây ngoài ba cây được giao chưa áp guard.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên. Việc chuyển sang
  migration `nvarchar` chờ quyết định migration cho môi trường
  production, không tự làm trong vòng này và không dùng số
  112/112 để che residual này.
- Sổ vòng review: các vòng đã chạy tới vòng 28, vòng 29 là vòng
  review tiếp theo hướng tới mục tiêu 100 vòng review thật, mỗi
  vòng là lượt kiểm tra thật và không đếm hình thức.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều ghi
  112/112, vì số vòng review thật chưa đủ 100 vòng và parent
  chưa kiểm chứng xong để phê duyệt xóa.
- Danh mục kiểm thử: số file thật đếm tại nền `3886acac5` là
  **306 file** `tests/unit/*.test.ts`; guard mới của slice này
  khóa mức tối thiểu 307 file (306 file tại nền cộng chính guard
  này) để slice song song thêm file không đỏ oan. Không sửa lịch
  sử số đếm của các vòng trước.
- Dọn worktree: chỉ gỡ sáu cây vòng 28 đã hợp nhất vào nền
  `3886acac5` và sạch hoàn toàn, tháo symlink `node_modules`
  trước nếu có, bằng lệnh gỡ worktree thông thường kèm xóa
  branch đã hợp nhất bằng `branch -d`, không dùng cờ ép buộc,
  không xóa đệ quy cưỡng bức. Kiểm tra lại quan hệ hợp nhất,
  đúng branch và trạng thái sạch ngay trước khi gỡ từng cây.
  Giữ nguyên cây bẩn, cây bị chặn, ba cây residual 1968, 1970
  và 1973, các cây vòng 29 đang chạy và cây HO71.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Ghi PASS-code 112/112 và PASS live 112/112 đúng trạng thái
     đầu vòng 29 được giao; slice này không tự nâng mục nào,
     parent kiểm chứng bằng chứng của từng mục trước khi chốt
     chính thức.
  2. Ghi LC-019 đã đóng ở tầng live theo bằng chứng trực tiếp
     của slice S1 vòng 28 đã hợp nhất, kèm residual phụ của
     guard cây còn lại; đồng thời ghi residual cột `Name` kiểu
     `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ quyết
     định migration `nvarchar` cho môi trường production và
     không tự làm, ngay cạnh số 112/112.
  3. Cập nhật sổ vòng review hướng cổng xóa Web MVC và ghi cổng
     chưa mở vì chưa đủ 100 vòng review thật và parent chưa
     kiểm chứng xong, dù hai tầng PASS đều ghi 112/112; cập
     nhật khóa đếm danh mục kiểm thử theo số thật tại nền: 306
     file thật, guard mới khóa tối thiểu 307 file, không sửa
     guard cũ và không sửa lịch sử số đếm.
  4. Dọn worktree theo tiêu chí chặt: đầu cây phải là tổ tiên
     của nền `3886acac5`, đúng branch vòng 28 tương ứng, cây
     sạch hoàn toàn kể cả tệp chưa theo dõi sau khi tháo symlink
     `node_modules`, kiểm tra lại các điều kiện ngay trước khi
     gỡ từng cây, gỡ bằng lệnh thông thường và xóa branch bằng
     `branch -d`.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 29 ở cuối, gồm bảng
  trạng thái thật đầu vòng 29 (PASS-code 112/112, PASS live
  112/112, LC-019 đã đóng ở tầng live kèm residual phụ, cột
  `Name` kiểu `varchar` theo bảng mã GBK mất dấu tiếng Việt chờ
  quyết định migration `nvarchar` cho môi trường production và
  không tự làm), sổ vòng review hướng cổng xóa Web MVC, cổng
  xóa chưa mở vì chưa đủ 100 vòng review thật và parent chưa
  kiểm chứng xong, cùng điều kiện chạy kiểm tra trực tiếp.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 29 ở cuối
  với cùng bộ trạng thái, hai residual nêu tên và sổ vòng
  review. Bảng 112 mục giữ nguyên.
- `tests/unit/dot-r29-s6-docs-guard.test.ts`: guard khóa các số
  liệu, trạng thái LC-019, residual cột `Name`, sổ vòng review
  và trạng thái cổng xóa Web MVC vòng 29 trong hai tài liệu
  chính và tài liệu này, kèm mức tối thiểu 307 file kiểm thử đơn
  vị, để không ai tự nâng PASS bằng cách sửa tài liệu.
- Dọn worktree đã hợp nhất và sạch: đã gỡ sáu cây vòng 28 gồm
  `wt-r28-s1`, `wt-r28-s2`, `wt-r28-s3`, `wt-r28-s4`,
  `wt-r28-s5` và `wt-r28-s6-docs`, kèm xóa sáu branch tương ứng
  bằng `branch -d`, không cờ ép buộc, không xóa đệ quy cưỡng
  bức. Trước khi gỡ, từng cây được kiểm tra đầu cây là tổ tiên
  của nền `3886acac5`, đúng branch và sạch sau khi tháo các
  symlink `node_modules` (chỉ tháo symlink, không chạm đích
  của symlink). Cây bẩn, cây bị chặn, ba cây residual 1968,
  1970 và 1973, các cây vòng 29 đang chạy và cây HO71 giữ
  nguyên; số cây tổng có thể thay đổi do slice song song tạo
  thêm cây trong lúc dọn, số đếm thật ghi trong báo cáo của
  slice cho parent.
- Tài liệu này ghi quy trình sáu bước của slice S6 vòng 29.
  Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục và tên kỹ
  thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy guard vòng 29 cùng guard vòng 28 bằng vitest trong
  worktree S6, dùng `node_modules` sẵn có của cây chính qua
  đường dẫn tuyệt đối, không tạo symlink trong worktree và
  không đăng nhập, không chạy kiểm tra trực tiếp trong slice
  tài liệu này. Kết quả số lượng kiểm thử đạt ghi trong báo
  cáo của slice cho parent.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `3886acac5`:
  306 file `tests/unit/*.test.ts`, khớp số ghi trong tài liệu;
  guard mới nâng mức tối thiểu lên 307 file.
- Đối chiếu việc dọn worktree: trước khi gỡ đã rà từng cây theo
  quan hệ tổ tiên với nền `3886acac5`, đúng branch và trạng
  thái sạch, kiểm tra lại ngay trước khi gỡ từng cây; sáu cây
  nêu tên thỏa các điều kiện và đã gỡ xong, kiểm lại danh sách
  worktree để bảo đảm ba cây residual và các cây vòng 29 đang
  chạy vẫn còn, không còn cây hay branch vòng 28.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ trạng
  thái: PASS-code 112/112, PASS live 112/112 đầu vòng 29 theo
  trạng thái được giao, LC-019 đã đóng ở tầng live kèm residual
  phụ của guard cây, cột `Name` kiểu `varchar` theo bảng mã GBK
  mất dấu tiếng Việt chờ quyết định migration `nvarchar` cho
  môi trường production và không tự làm.
- Sổ vòng review ghi các vòng đã chạy tới vòng 28 và vòng 29 là
  vòng tiếp theo hướng tới 100 vòng review thật, không đếm hình
  thức.
- Cổng xóa Web MVC của web-base-web chưa mở; chỉ xét xóa sau
  khi đủ 100 vòng review thật và parent kiểm chứng xong, phê
  duyệt rõ ràng.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r29-baseweb-s6-docs` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp nhất
  theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm mục ở cuối hai tài liệu
  chính, thêm tài liệu quy trình vòng 29 và một guard kiểm thử
  mới, nên xung đột chỉ có thể xảy ra nếu slice song song cùng
  sửa cuối hai tài liệu đó hoặc cùng thêm guard trùng tên;
  guard khóa mức tối thiểu nên slice song song thêm file kiểm
  thử không làm đỏ oan.
