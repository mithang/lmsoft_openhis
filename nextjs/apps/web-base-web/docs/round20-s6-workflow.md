# Vòng 20 slice S6 — ghi trạng thái thật và mục tiêu đợt L4 (web-base-web)

- Nền: `54c209b75` trên `V2.2`, branch `dot-r20-baseweb-s6-docs`,
  worktree riêng `~/workspace/wt-r20-s6-docs`.
- Phạm vi duy nhất: `nextjs/apps/web-base-web/docs/**` cộng một
  guard kiểm thử tài liệu và danh mục kiểm thử, cùng việc dọn
  worktree đã hợp nhất và sạch ở bước thực hiện. Không sửa mã
  nguồn sản phẩm, không sửa `Shell.tsx`, không sửa
  `globals.css`, không sửa middleware, không sửa backend, không
  đăng nhập, không tự nâng PASS, không tự hợp nhất, không tự
  đẩy mã, không xóa Web MVC và không đụng cây HO71.

## 1. Planning (kế hoạch)

- Nhiệm vụ: ghi trạng thái thật mở vòng 20 vào ma trận
  review100 và kế hoạch kiểm tra trực tiếp 112 mục, đặt đợt L4
  làm mục tiêu kiểm tra trực tiếp của vòng 20, ghi rõ hai mục
  LC-016 và LC-023 còn PARTIAL chờ quyết đường kiểm, kèm quy
  trình sáu bước của slice S6 tại tài liệu này.
- Số liệu tách bạch theo tầng: ma trận PASS-code **112/112**;
  PASS live **37/112** gồm đợt L1 10/10, đợt L2 họ F3 16/16 và
  đợt L3 họ F2 đạt 11/13; PARTIAL tầng kiểm tra trực tiếp
  **2/112** là LC-016 và LC-023; chưa kiểm tra trực tiếp
  **73/112** gồm các đợt L4 đến L7. Kiểm tra cộng số:
  37 + 2 + 73 = 112.
- Đợt L4 họ F4 gồm 25 mục LC-040 đến LC-064 là mục tiêu vòng
  20. Trần PASS live sau đợt L4 là **62/112** nếu đạt trọn
  25/25 (37 + 25 = 62); đây là trần theo phạm vi, không phải
  kết quả hiện tại. Hai mục PARTIAL của đợt L3 không nằm trong
  trần này và chỉ xét lại khi có quyết định đường kiểm.
- Danh mục kiểm thử: số file thật đếm tại nền `54c209b75` là
  **254 file** `tests/unit/*.test.ts`, mốc khóa tối thiểu hiện
  hành vẫn là 245 file; kiểm thử đầu-cuối giữ nguyên 4 file
  `*.spec.ts` cộng 3 file `*.setup.ts`.
- Bối cảnh portal đầu tiên web-base-hosp: ma trận **461/461
  mục** và pilot demo **99 PASS + 1 PASS\* + 0 FAIL** đã PASS
  sát giờ demo tối 30/12, nhưng giao diện xanh nước biển
  (ocean) vẫn chờ user duyệt nên chưa coi là nghiệm thu xong.
  Kết quả của portal đó không đổi bất kỳ số liệu nào của
  web-base-web.
- Dọn worktree: chỉ gỡ cây đã hợp nhất vào `V2.2` và sạch hoàn
  toàn, không dùng cờ ép buộc; giữ nguyên cây bẩn, cây chưa hợp
  nhất, cây HO71 và cây của các slice vòng 20 đang chạy.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Ghi PASS live 37/112 đúng bằng chứng đợt L3 đạt 11/13 do
     parent giao, không tự nâng thêm mục nào trong slice tài
     liệu này; LC-016 và LC-023 giữ PARTIAL cho tới khi có
     quyết định đường kiểm và bằng chứng của chính từng mục.
  2. Đợt L4 là mục tiêu vòng 20 nhưng trần 62/112 chỉ là trần
     theo phạm vi; tài liệu ghi tách bạch mục tiêu, trần và
     kết quả hiện tại để không đọc nhầm thành đã đạt.
  3. Số file kiểm thử thật 254 ghi kèm mốc khóa tối thiểu 245
     và vai trò từng số, không nâng mốc khóa guard trong slice
     tài liệu này; guard mới của vòng 20 chỉ khóa mức tối
     thiểu 254 để slice song song thêm file không đỏ oan.
  4. Dọn worktree theo tiêu chí chặt: đầu cây phải là tổ tiên
     của `V2.2`, cây sạch hoàn toàn kể cả tệp chưa theo dõi
     (chỉ ngoại lệ liên kết tượng trưng `node_modules` trỏ về
     cây chính, gỡ liên kết đúng cách trước khi gỡ cây), và
     đầu cây khác đỉnh `V2.2` hiện tại để không gỡ nhầm cây
     slice vòng 20 vừa mở cùng nền. Cây bẩn, cây chưa hợp
     nhất, ba cây residual 1968, 1970 và 1973, cùng cây HO71
     đều giữ nguyên; không dùng cờ ép buộc trong mọi trường
     hợp.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 20 ở cuối, gồm
  bảng trạng thái thật (PASS-code 112/112, PASS live 37/112,
  PARTIAL 2/112 là LC-016 và LC-023 chờ quyết đường kiểm,
  chưa kiểm tra trực tiếp 73/112), mục tiêu đợt L4 họ F4 đủ
  25 mục LC-040 đến LC-064 với trần 62/112, danh mục kiểm thử
  số thật 254 file và bối cảnh demo web-base-hosp.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 20 ở
  cuối, gồm trạng thái trực tiếp hiện tại, điều kiện chạy đợt
  L4 và trần 62/112. Bảng 112 mục giữ nguyên.
- `tests/unit/round20-s6-docs-guard.test.ts`: guard khóa các
  số liệu vòng 20 trong hai tài liệu chính và tài liệu này,
  kèm mức tối thiểu 254 file kiểm thử đơn vị.
- Dọn worktree đã hợp nhất và sạch: gỡ 16 cây gồm 7 cây vòng
  19 (`wt-r19-s1`, `wt-r19-s2`, `wt-r19-s3`,
  `wt-r19-s3b-premium2`, `wt-r19-s4-diacritics2`, `wt-r19-s5`,
  `wt-r19-s6-docs`), 7 cây vòng 17 (`wt-r17-s1-f4`,
  `wt-r17-s2-f5`, `wt-r17-s3-f6`, `wt-r17-s4-premium`,
  `wt-r17-s5-f7`, `wt-r17-s6-docs`, `wt-r17-s6b-docs`), cây
  `wt-r13-s7` và cây `wt-r14-int`, bằng lệnh gỡ worktree thông
  thường, không cờ ép buộc; các liên kết tượng trưng
  `node_modules` trong cây vòng 13, 14 và 17 được gỡ liên kết
  trước, không đụng thư mục đích ở cây chính. Các branch tương
  ứng giữ nguyên cho parent xử lý. Số worktree trước khi dọn
  là 49 cây tính cả cây vòng 20 slice S6 vừa mở, sau khi dọn
  còn 33 cây. Mọi cây còn lại đều giữ: cây bẩn, cây chưa hợp
  nhất, ba cây residual 1968, 1970 và 1973 thuộc diện giữ
  nguyên, cùng các cây slice vòng 20 đang chạy trên cùng nền
  `54c209b75`.
- Tài liệu này ghi quy trình sáu bước của slice S6 vòng 20.
  Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục, tên
  controller và action giữ nguyên dạng định danh kỹ thuật.

## 4. Testing (kiểm thử)

- Chạy kiểm thử guard liên quan ma trận, tài liệu, kế hoạch
  112 mục, tiếng Việt có dấu và guard vòng 20 bằng vitest:
  6 tệp kiểm thử, **34/34 kiểm thử đạt** (`dot3343` ma trận,
  `dot3354` guard tài liệu, `dot3389` kế hoạch 112 mục,
  `dot3369` khóa ảnh chụp lịch sử, `dot-r16-s5` tiếng Việt có
  dấu và guard vòng 20 slice S6). Không đăng nhập và không
  chạy kiểm tra trực tiếp trong slice tài liệu này, đúng phạm
  vi đã giao.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `54c209b75`:
  254 file `tests/unit/*.test.ts`, 4 file `tests/e2e/*.spec.ts`
  và 3 file `*.setup.ts`, khớp số ghi trong tài liệu.
- Đối chiếu số học: 10 + 16 + 11 = 37, 37 + 2 + 73 = 112,
  25 + 20 + 15 + 13 = 73 là các đợt L4 đến L7, 37 + 25 = 62
  là trần sau đợt L4 và 62 + 2 + 48 = 112 khi đạt trọn trần.
- Đối chiếu việc dọn worktree: trước khi gỡ đã rà từng cây
  theo quan hệ tổ tiên với `V2.2` và trạng thái sạch; chỉ 16
  cây thỏa cả hai điều kiện và đầu cây khác đỉnh `V2.2`, gỡ
  xong kiểm lại danh sách worktree để bảo đảm các cây vòng 20
  và cây giữ nguyên vẫn còn, tổng số từ 49 xuống 33 cây.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ số:
  PASS-code 112/112, PASS live 37/112, PARTIAL 2/112 là
  LC-016 và LC-023 chờ quyết đường kiểm, chưa kiểm tra trực
  tiếp 73/112, đợt L4 là mục tiêu vòng 20 với trần 62/112,
  danh mục kiểm thử số thật 254 file tại nền `54c209b75`.
- Bối cảnh web-base-hosp ghi đúng trạng thái: 461/461 mục và
  pilot 99 PASS + 1 PASS\* + 0 FAIL đã PASS sát giờ demo,
  giao diện ocean chờ user duyệt, chưa nghiệm thu; số liệu
  đó không nâng PASS cho web-base-web.
- Cổng xóa Web MVC của web-base-web vẫn đóng; chỉ xét xóa sau
  khi đủ 112 mục PASS live, đủ 100 vòng review thật và parent
  kiểm chứng xong.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r20-baseweb-s6-docs` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp
  nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm mục ở cuối hai tài liệu
  chính, thêm tài liệu quy trình vòng 20 và một guard kiểm thử
  mới, nên xung đột chỉ có thể xảy ra nếu slice song song cùng
  sửa cuối hai tài liệu đó hoặc cùng thêm guard trùng tên;
  guard khóa mức tối thiểu nên slice song song thêm file kiểm
  thử không làm đỏ oan.
