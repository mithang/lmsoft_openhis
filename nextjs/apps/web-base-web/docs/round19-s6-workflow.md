# Vòng 19 slice S6 — cập nhật danh mục kiểm thử và trạng thái thật (web-base-web)

- Nền: `9d8bb916c` trên `V2.2`, branch `dot-r19-baseweb-s6-docs`,
  worktree riêng `~/workspace/wt-r19-s6-docs`.
- Phạm vi duy nhất: `nextjs/apps/web-base-web/docs/**`, cộng việc
  dọn worktree đã hợp nhất và sạch ở bước thực hiện. Không sửa
  mã nguồn, không sửa kiểm thử, không sửa dữ liệu, không đăng
  nhập, không tự nâng PASS, không tự hợp nhất, không tự đẩy mã,
  không xóa Web MVC và không đụng cây HO71.

## 1. Planning (kế hoạch)

- Nhiệm vụ: cập nhật số danh mục kiểm thử (counts/inventory)
  trong tài liệu từ ảnh chụp cũ 181 file lên mốc hiện hành
  245 file, ghi trạng thái thật mở vòng 19 vào ma trận
  review100 và kế hoạch kiểm tra trực tiếp 112 mục, kèm quy
  trình sáu bước của slice S6 tại tài liệu này.
- Số liệu tách bạch theo tầng: ma trận PASS-code **112/112**;
  PASS live **26/112** (đợt L1 10/10 cộng đợt L2 họ F3 16/16);
  PARTIAL tầng kiểm tra trực tiếp **0/112**; chưa kiểm tra trực
  tiếp **86/112**. Kiểm tra cộng số: 26 + 0 + 86 = 112.
- Danh mục kiểm thử: ảnh chụp 181 file tại dot-3369 đã cũ; mốc
  khóa tối thiểu hiện hành là **245 file** `tests/unit/*.test.ts`
  (nền 244 file cộng 1 file kiểm thử phiên của slice S5 vòng
  18); số file thật đếm tại nền `9d8bb916c` là **249 file**;
  kiểm thử đầu-cuối giữ nguyên 4 file `*.spec.ts` cộng 3 file
  `*.setup.ts`.
- Đợt L3 gồm 13 mục LC-011 đến LC-023 bị chặn bộ nhớ ở vòng 17
  và chưa có kết quả trực tiếp nào của vòng 18 được ghi vào
  tài liệu tới nền `9d8bb916c`: 13 mục giữ nguyên chưa kiểm
  tra trực tiếp, trần PASS live sau đợt L3 vẫn là **39/112**
  nếu đạt trọn 13/13 (26 + 13 = 39).
- Dọn worktree: chỉ gỡ cây đã hợp nhất vào `V2.2` và sạch hoàn
  toàn, không dùng cờ ép buộc; giữ nguyên cây bẩn, cây chưa
  hợp nhất, cây HO71 và cây của các slice vòng 19 đang chạy.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Không sửa lại dòng lịch sử 181 file tại dot-3369 thành
     245: dòng đó đúng tại thời điểm của nó và hai guard cũ
     đang khóa nguyên văn dòng lịch sử này, sửa lại vừa sai
     lịch sử vừa làm guard đỏ oan. Thay vào đó ghi dòng cập
     nhật ngay dưới ảnh chụp cũ và mục vòng 19 ở cuối ma
     trận, nêu rõ mốc khóa tối thiểu 245 và số thật 249 tại
     nền vòng 19. Đây là cách cập nhật 181 → 245 mà vẫn giữ
     tài liệu đúng sự thật.
  2. Số thật 249 lớn hơn mốc 245 vì các slice vòng 18 còn lại
     cũng thêm file kiểm thử sau mốc của slice S5. Tài liệu
     ghi cả hai số và vai trò từng số, không ghi 245 như số
     thật hiện tại và không nâng mốc khóa guard trong slice
     tài liệu này.
  3. Chưa có bằng chứng trực tiếp mới của đợt L3 trong tài
     liệu tới nền `9d8bb916c` nên PASS live giữ nguyên 26/112;
     slice này không tự nâng PASS cho bất kỳ mục nào, trần
     39/112 chỉ là trần theo phạm vi đợt L3.
  4. Dọn worktree theo tiêu chí chặt: đầu cây phải là tổ tiên
     của `V2.2`, cây sạch hoàn toàn kể cả tệp chưa theo dõi,
     và đầu cây khác đỉnh `V2.2` hiện tại để không gỡ nhầm cây
     slice vòng 19 vừa mở cùng nền. Cây bẩn dù chỉ một dòng,
     cây chưa hợp nhất và cây HO71 đều giữ nguyên; không dùng
     cờ ép buộc trong mọi trường hợp.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm dòng cập nhật danh mục kiểm
  thử ngay dưới ảnh chụp cũ 181 file và thêm mục vòng 19 ở
  cuối, gồm mốc khóa tối thiểu 245 file, số thật 249 file tại
  nền `9d8bb916c`, bảng trạng thái thật (PASS-code 112/112,
  PASS live 26/112, PARTIAL tầng kiểm tra trực tiếp 0/112,
  chưa kiểm tra trực tiếp 86/112), đợt L3 vẫn chờ bằng chứng
  trực tiếp và trần PASS live 39/112 sau đợt L3 nếu đạt trọn.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 19 ở
  cuối, gồm danh mục kiểm thử 181 → 245 và số thật 249, trạng
  thái trực tiếp giữ nguyên, điều kiện chạy đợt L3 và trần
  39/112. Bảng 112 mục giữ nguyên.
- Dọn worktree đã hợp nhất và sạch: gỡ 6 cây vòng 18 gồm
  `wt-r18-s1`, `wt-r18-s2`, `wt-r18-s3-premium`,
  `wt-r18-s4-diacritics`, `wt-r18-s5` và `wt-r18-s6-docs`,
  bằng lệnh gỡ worktree thông thường, không cờ ép buộc. Các
  branch vòng 18 tương ứng giữ nguyên cho parent xử lý. Mọi
  cây còn lại đều giữ: cây bẩn, cây chưa hợp nhất, ba cây
  residual 1968, 1970 và 1973 thuộc diện giữ nguyên, cùng các
  cây slice vòng 19 đang chạy trên cùng nền `9d8bb916c`.
- Tài liệu này ghi quy trình sáu bước của slice S6 vòng 19.
  Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục, tên
  controller và action giữ nguyên dạng định danh kỹ thuật.

## 4. Testing (kiểm thử)

- Chạy kiểm thử guard liên quan ma trận, tài liệu, kế hoạch
  112 mục, tiếng Việt có dấu và khóa đếm danh mục bằng vitest:
  6 tệp kiểm thử, **42/42 kiểm thử đạt** (`dot3343` ma trận,
  `dot3354` guard tài liệu, `dot3389` kế hoạch 112 mục,
  `dot-r16-s5` tiếng Việt có dấu, `dot3369` khóa ảnh chụp
  lịch sử 181 file và kiểm thử phiên slice S5 vòng 18 khóa
  mốc tối thiểu 245 file). Không đăng nhập và không chạy kiểm
  tra trực tiếp trong slice tài liệu này, đúng phạm vi đã giao.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `9d8bb916c`:
  249 file `tests/unit/*.test.ts`, 4 file `tests/e2e/*.spec.ts`
  và 3 file `*.setup.ts`, khớp số ghi trong tài liệu.
- Đối chiếu số học: 10 + 16 = 26, 26 + 0 + 86 = 112,
  26 + 13 = 39 là trần sau đợt L3 và 39 + 73 = 112 khi đạt
  trọn trần; 244 + 1 = 245 là mốc khóa tối thiểu và số thật
  249 không nhỏ hơn mốc này.
- Đối chiếu việc dọn worktree: trước khi gỡ đã rà từng cây
  theo quan hệ tổ tiên với `V2.2` và trạng thái sạch; chỉ 6
  cây vòng 18 thỏa cả hai điều kiện và đầu cây khác đỉnh
  `V2.2`, gỡ xong kiểm lại danh sách worktree để bảo đảm các
  cây vòng 19 và cây giữ nguyên vẫn còn.
- Đọc lại diff để bảo đảm chỉ các tệp tài liệu thuộc phạm vi
  thay đổi; quét nội dung mới để bảo đảm không có ký tự CJK và
  không có khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ số: danh
  mục kiểm thử mốc khóa tối thiểu 245 file và số thật 249
  file tại nền `9d8bb916c`, PASS-code 112/112, PASS live
  26/112, PARTIAL tầng kiểm tra trực tiếp 0/112, chưa kiểm tra
  trực tiếp 86/112, đợt L3 LC-011 đến LC-023 vẫn chờ bằng
  chứng trực tiếp, trần PASS live 39/112 sau đợt L3 nếu đạt
  trọn 13/13, slice không tự nâng PASS, cổng xóa Web MVC vẫn
  đóng.
- Việc chạy đợt L3 thuộc web-checker khi qua cổng bộ nhớ và
  không tranh tài nguyên với demo web-base-hosp tối 30/12;
  việc ghi PASS live chính thức thuộc parent sau khi kiểm
  chứng bằng chứng của từng mục. Việc xóa branch vòng 18 sau
  khi gỡ worktree thuộc parent.

## 6. Publishing (bàn giao)

- Commit trên branch `dot-r19-baseweb-s6-docs` và báo mã băm
  (hash) cùng danh sách tệp cho parent; không tự hợp nhất,
  không tự đẩy mã. Parent quyết định hợp nhất, giao web-checker
  chạy đợt L3 đúng cửa sổ bộ nhớ và kiểm chứng bằng chứng
  trước khi ghi bất kỳ mục L3 nào lên PASS live chính thức.
