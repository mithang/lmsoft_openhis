# Vòng 21 slice S6 — ghi trạng thái thật đầu vòng 21 và mục tiêu đợt L5 (web-base-web)

- Nền: `c6294d298` trên `V2.2`, branch `dot-r21-baseweb-s6-docs`,
  worktree riêng `~/workspace/wt-r21-s6-docs`.
- Phạm vi duy nhất: `nextjs/apps/web-base-web/docs/**` cộng một
  guard kiểm thử tài liệu và danh mục kiểm thử, cùng việc dọn
  worktree đã hợp nhất và sạch ở bước thực hiện. Không sửa mã
  nguồn sản phẩm, không sửa `Shell.tsx`, không sửa
  `globals.css`, không sửa middleware, không sửa backend, không
  đăng nhập, không tự nâng PASS, không tự hợp nhất, không tự
  đẩy mã, không xóa Web MVC và không đụng cây HO71.

## 1. Planning (kế hoạch)

- Nhiệm vụ: ghi trạng thái thật đầu vòng 21 vào ma trận
  review100 và kế hoạch kiểm tra trực tiếp 112 mục, đặt đợt L5
  làm mục tiêu kiểm tra trực tiếp của vòng 21, ghi rõ tám mục
  PARTIAL tầng kiểm tra trực tiếp, kèm quy trình sáu bước của
  slice S6 tại tài liệu này.
- Số liệu tách bạch theo tầng: ma trận PASS-code **112/112**;
  PASS live **56/112** gồm đợt L1 10/10, đợt L2 họ F3 16/16,
  đợt L3 họ F2 đạt 11/13 và đợt L4 họ F4 đạt 19/25; PARTIAL
  tầng kiểm tra trực tiếp **8/112** là LC-016, LC-023, LC-040,
  LC-042, LC-050, LC-052, LC-055 và LC-058; chưa kiểm tra trực
  tiếp **48/112** gồm các đợt L5 đến L7. Kiểm tra cộng số:
  56 + 8 + 48 = 112.
- Đợt L5 họ F5 gồm 20 mục LC-065 đến LC-084 là mục tiêu vòng
  21. Trần PASS live sau đợt L5 là **76/112** nếu đạt trọn
  20/20 (56 + 20 = 76); đây là trần theo phạm vi, không phải
  kết quả hiện tại. Tám mục PARTIAL không nằm trong trần này
  và chỉ xét lại khi có quyết định đường kiểm cùng bằng chứng
  của chính từng mục.
- Danh mục kiểm thử: số file thật đếm tại nền `c6294d298` là
  **259 file** `tests/unit/*.test.ts`, mốc khóa tối thiểu hiện
  hành vẫn là 245 file; kiểm thử đầu-cuối giữ nguyên 4 file
  `*.spec.ts` cộng 3 file `*.setup.ts`.
- Dọn worktree: chỉ gỡ cây đã hợp nhất vào `V2.2` và sạch hoàn
  toàn, không dùng cờ ép buộc; giữ nguyên cây bẩn, cây chưa hợp
  nhất, cây HO71 và cây của các slice vòng 21 đang chạy.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Ghi PASS live 56/112 đúng bằng chứng đợt L4 đạt 19/25 do
     parent giao, không tự nâng thêm mục nào trong slice tài
     liệu này; tám mục LC-016, LC-023, LC-040, LC-042, LC-050,
     LC-052, LC-055 và LC-058 giữ PARTIAL cho tới khi có quyết
     định đường kiểm và bằng chứng của chính từng mục.
  2. Đợt L5 là mục tiêu vòng 21 nhưng trần 76/112 chỉ là trần
     theo phạm vi; tài liệu ghi tách bạch mục tiêu, trần và
     kết quả hiện tại để không đọc nhầm thành đã đạt.
  3. Số file kiểm thử thật 259 ghi kèm mốc khóa tối thiểu 245
     và vai trò từng số, không nâng mốc khóa guard trong slice
     tài liệu này; guard mới của vòng 21 chỉ khóa mức tối
     thiểu 260 file (259 file tại nền cộng chính guard này)
     để slice song song thêm file không đỏ oan.
  4. Dọn worktree theo tiêu chí chặt: đầu cây phải là tổ tiên
     của `V2.2`, cây sạch hoàn toàn kể cả tệp chưa theo dõi, và
     đầu cây khác đỉnh `V2.2` hiện tại để không gỡ nhầm cây
     slice vòng 21 vừa mở cùng nền. Cây bẩn, cây chưa hợp
     nhất, ba cây residual 1968, 1970 và 1973, cùng cây HO71
     đều giữ nguyên; không dùng cờ ép buộc trong mọi trường
     hợp.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 21 ở cuối, gồm
  bảng trạng thái thật (PASS-code 112/112, PASS live 56/112,
  PARTIAL 8/112 là LC-016, LC-023, LC-040, LC-042, LC-050,
  LC-052, LC-055 và LC-058, chưa kiểm tra trực tiếp 48/112),
  mục tiêu đợt L5 họ F5 đủ 20 mục LC-065 đến LC-084 với trần
  76/112 và danh mục kiểm thử số thật 259 file.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 21 ở
  cuối, gồm trạng thái trực tiếp hiện tại, điều kiện chạy đợt
  L5 và trần 76/112. Bảng 112 mục giữ nguyên.
- `tests/unit/round21-s6-docs-guard.test.ts`: guard khóa các
  số liệu vòng 21 trong hai tài liệu chính và tài liệu này,
  kèm mức tối thiểu 260 file kiểm thử đơn vị.
- Dọn worktree đã hợp nhất và sạch: gỡ 6 cây vòng 20 gồm
  `wt-r20-s1`, `wt-r20-s2`, `wt-r20-s3-premium`,
  `wt-r20-s4-a11y`, `wt-r20-s5` và `wt-r20-s6-docs`, bằng lệnh
  gỡ worktree thông thường, không cờ ép buộc. Các branch tương
  ứng giữ nguyên cho parent xử lý. Số worktree tại thời điểm
  rà soát là 37 cây tính cả cây chính và các cây vòng 21 vừa
  mở, sau khi dọn còn 31 cây. Mọi cây còn lại đều giữ: cây
  bẩn, cây chưa hợp nhất, ba cây residual 1968, 1970 và 1973
  thuộc diện giữ nguyên, cùng các cây slice vòng 21 đang chạy
  trên cùng nền `c6294d298`.
- Tài liệu này ghi quy trình sáu bước của slice S6 vòng 21.
  Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục, tên
  controller và action giữ nguyên dạng định danh kỹ thuật.

## 4. Testing (kiểm thử)

- Chạy kiểm thử guard liên quan ma trận, tài liệu, kế hoạch
  112 mục, tiếng Việt có dấu và guard vòng 21 bằng vitest.
  Không đăng nhập và không chạy kiểm tra trực tiếp trong slice
  tài liệu này, đúng phạm vi đã giao. Kết quả số lượng kiểm
  thử đạt ghi trong báo cáo của slice cho parent.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `c6294d298`:
  259 file `tests/unit/*.test.ts`, 4 file `tests/e2e/*.spec.ts`
  và 3 file `*.setup.ts`, khớp số ghi trong tài liệu.
- Đối chiếu số học: 10 + 16 + 11 + 19 = 56, 56 + 8 + 48 = 112,
  20 + 15 + 13 = 48 là các đợt L5 đến L7, 56 + 20 = 76 là
  trần sau đợt L5 và 76 + 8 + 28 = 112 khi đạt trọn trần.
- Đối chiếu việc dọn worktree: trước khi gỡ đã rà từng cây
  theo quan hệ tổ tiên với `V2.2` và trạng thái sạch; chỉ 6
  cây vòng 20 thỏa cả hai điều kiện và đầu cây khác đỉnh
  `V2.2`, gỡ xong kiểm lại danh sách worktree để bảo đảm các
  cây vòng 21 và cây giữ nguyên vẫn còn, tổng số từ 37 xuống
  31 cây.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ số:
  PASS-code 112/112, PASS live 56/112, PARTIAL 8/112 là
  LC-016, LC-023, LC-040, LC-042, LC-050, LC-052, LC-055 và
  LC-058, chưa kiểm tra trực tiếp 48/112, đợt L5 là mục tiêu
  vòng 21 với trần 76/112, danh mục kiểm thử số thật 259 file
  tại nền `c6294d298`.
- Cổng xóa Web MVC của web-base-web vẫn đóng; chỉ xét xóa sau
  khi đủ 112 mục PASS live, đủ 100 vòng review thật và parent
  kiểm chứng xong.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r21-baseweb-s6-docs` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp
  nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm mục ở cuối hai tài liệu
  chính, thêm tài liệu quy trình vòng 21 và một guard kiểm thử
  mới, nên xung đột chỉ có thể xảy ra nếu slice song song cùng
  sửa cuối hai tài liệu đó hoặc cùng thêm guard trùng tên;
  guard khóa mức tối thiểu nên slice song song thêm file kiểm
  thử không làm đỏ oan.
