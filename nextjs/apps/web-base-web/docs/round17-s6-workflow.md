# Vòng 17 slice S6b — tài liệu PASS live 26/112 và kế hoạch đợt L3 (web-base-web)

- Nền: `38451034c`, branch `dot-r17-baseweb-s6b-docs`, worktree
  mới `~/workspace/wt-r17-s6b-docs` do controller provision.
- Slice S6b thay slice S6 vòng 17 bị chặn execution-risk ở
  worktree cũ; worktree cũ giữ nguyên, không đụng. Controller xác
  nhận rõ slice này được sửa tài liệu, chạy kiểm thử và guard,
  commit trên branch này.
- Phạm vi duy nhất là tài liệu, gồm ba tệp chính:
  `docs/review100-matrix.md`, `docs/livecheck112-plan.md` và tài
  liệu này (`docs/round17-s6-workflow.md`). Trong hai tài liệu
  đầu chỉ thêm mục vòng 17 ở cuối, không sửa nội dung cũ, trừ
  năm dòng sửa guard có sẵn trên nền ghi ở mục kiểm thử.
- Ngoài phạm vi: không sửa mã nguồn, không sửa kiểm thử, không
  sửa dữ liệu, không đăng nhập, không tự nâng PASS, không tự hợp
  nhất, không tự đẩy mã, không xóa Web MVC và không đụng cây
  HO71.

## 1. Planning (kế hoạch)

- Nhiệm vụ: cập nhật ma trận review100 và kế hoạch kiểm tra trực
  tiếp 112 mục với kết quả vòng 16 và kế hoạch đợt L3 của vòng
  17, trên worktree mới do controller provision thay worktree cũ
  bị chặn execution-risk.
- Số liệu phải ghi đúng và tách bạch: PASS-code 112/112 trên mẫu
  số hiệu lực 112; đợt L1 đạt trọn 10/10; đợt L2 họ F3 đạt trọn
  16/16 ở vòng 16 sau khi năm mục ủy quyền LC-030 và LC-036 đến
  LC-039 kiểm lại đạt trọn 5/5; PASS live 26/112 (10 + 16) ghi
  nhận từ kết quả kiểm tra trực tiếp vòng 16; PARTIAL tầng kiểm
  tra trực tiếp 0/112; chưa kiểm tra trực tiếp 86/112; trần vòng
  17 là 39/112 nếu đợt L3 đạt trọn 13/13 (26 + 13), còn lại 73
  mục của các đợt L4 đến L7 chưa kiểm tra trực tiếp.
- Kế hoạch vòng 17 là đợt L3 họ F2 đủ 13 mục LC-011 đến LC-023,
  mở được vì điều kiện tiên quyết đã thỏa ở vòng 16. Tiêu chí
  nâng PASS live giữ nguyên: slice này không tự nâng PASS, chỉ
  đề nghị nâng từng mục L3 khi bằng chứng vòng 17 của chính mục
  đó đủ năm điều kiện đã chốt, và parent kiểm chứng xong mới ghi
  PASS live chính thức.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Mức PASS live 26/112 là ghi nhận kết quả kiểm tra trực tiếp
     vòng 16 (họ F3 đạt 16/16), không phải slice tài liệu tự
     nâng: slice này không nâng thêm mục nào, parent kiểm chứng
     bằng chứng để chốt chính thức từng mục. Không mục L3 nào
     được tính PASS live trước bằng chứng vòng 17 của chính nó.
  2. Đợt L3 mở đúng thứ tự đã chốt từ vòng 14 đến vòng 16 vì năm
     mục F3 từng PARTIAL đã kiểm lại đạt trọn 5/5 ở vòng 16;
     không còn defect đang mở nào của họ F3 để né, và cũng không
     mở thêm đợt L4 trong cùng vòng để giữ trần 39/112 rõ ràng.
  3. Trần 39/112 là trần theo phạm vi vòng 17, không phải kết
     quả. Đạt một phần thì PASS live bằng 26 cộng số mục L3 đạt
     thật; mục còn defect giữ nguyên PARTIAL tầng kiểm tra trực
     tiếp hoặc hạ MISSING kèm defect, mục chưa chạy giữ nguyên
     chưa kiểm tra trực tiếp. Kiểm tra cộng số: 26 + 0 + 86 =
     112 ở điểm xuất phát và 39 + 73 = 112 khi đạt trọn trần.
  4. Bảng 112 mục trong kế hoạch và bảng lịch sử 131 mục trong
     ma trận giữ nguyên trạng thái; cổng xóa Web MVC vẫn đóng,
     vì slice tài liệu này không tạo bằng chứng trực tiếp mới và
     không có thẩm quyền nâng PASS live hay xóa Web MVC.
- Đợt L3 dùng lại danh sách kiểm tra chi tiết
  `docs/round14-l3-f2-checklist.md`, không viết lại một danh sách
  thứ hai dễ lệch nhau; mục vòng 17 chỉ chốt kết quả vòng 16,
  điều kiện tiên quyết, phạm vi đợt L3, tiêu chí nâng và trần số
  liệu.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 17 ở cuối, gồm bảng
  trạng thái thật (PASS-code 112/112, đợt L1 10/10, đợt L2 họ F3
  16/16 ở vòng 16, PASS live 26/112, PARTIAL live 0/112, chưa
  kiểm tra trực tiếp 86/112), ghi nhận năm mục ủy quyền kiểm lại
  đạt và defect nhóm đã đóng, kế hoạch đợt L3 13 mục LC-011 đến
  LC-023, tiêu chí nâng PASS live và trần 39/112 nếu trọn.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 17 ở cuối,
  gồm kết quả vòng 16, điều kiện tiên quyết của vòng 17, phạm vi
  và thứ tự đợt L3, tiêu chí nâng và trần 39/112. Bảng 112 mục
  và tiêu chí nâng trạng thái giữ nguyên.
- Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục, tên
  controller và action giữ nguyên dạng định danh kỹ thuật.

## 4. Testing (kiểm thử)

- Chạy kiểm thử guard tài liệu liên quan ma trận và kế hoạch 112
  mục bằng vitest trong worktree này: 4 tệp kiểm thử, 22/22 kiểm
  thử đạt (`dot3343` ma trận, `dot3354` guard tài liệu, `dot3389`
  kế hoạch 112 mục, `dot-r16-s5` tiếng Việt có dấu). Không đăng
  nhập và không chạy kiểm tra trực tiếp trong slice tài liệu
  này, đúng phạm vi đã giao.
- Hai lỗi guard đỏ có sẵn trên nền `38451034c` đã sửa trong phạm
  vi tài liệu để guard đạt trọn: năm dòng bảng kiểm lại F3 ở mục
  cập nhật vòng 15 của `docs/livecheck112-plan.md` bọc mã mục
  trong dấu mã để bộ đếm tiêu chí của `dot3389` đếm đúng 112 mục
  của bảng chính thay vì 117; và bốn cụm tiếng Việt đúng chính
  tả bị bộ quét âm tiết của `dot3354` báo nhầm được diễn đạt lại
  trong `docs/round13-s1-workflow.md`,
  `docs/round14-s6-workflow.md`, `docs/round15-s1-workflow.md`
  và `docs/round15-s5-workflow.md`, không đổi nghĩa và không mở
  allowlist. Không sửa tệp kiểm thử nào.
- Kiểm tra bằng đọc lại diff: chỉ các tệp tài liệu thuộc phạm vi
  thay đổi; không tệp mã nguồn nào thay đổi.
- Đối chiếu số học trong nội dung mới: 10 + 16 = 26,
  26 + 0 + 86 = 112, 26 + 13 = 39 là trần của vòng và
  39 + 73 = 112 khi đạt trọn trần.
- Đối chiếu mã mục: họ F3 là 16 mục LC-024 đến LC-039, năm mục
  kiểm lại là LC-030, LC-036, LC-037, LC-038, LC-039; đợt L3 là
  đủ 13 mục LC-011 đến LC-023, gồm LC-011 đến LC-016 của từ điển
  dữ liệu và LC-017 đến LC-023 của loại dữ liệu.
- Quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu ghi cùng một bộ số và cùng một kế hoạch: PASS
  live 26/112 ghi nhận từ vòng 16 với họ F3 đạt 16/16, PARTIAL
  tầng kiểm tra trực tiếp 0/112, chưa kiểm tra trực tiếp 86/112,
  đợt L3 13 mục LC-011 đến LC-023, trần 39/112 nếu trọn, slice
  không tự nâng PASS, cổng xóa Web MVC vẫn đóng.
- Không mục nào được nâng trạng thái trong slice này; việc kiểm
  tra trực tiếp đợt L3 thuộc web-checker của vòng 17 và việc ghi
  PASS live chính thức thuộc parent sau khi kiểm chứng bằng
  chứng của từng mục.

## 6. Publishing (bàn giao)

- Commit trên branch `dot-r17-baseweb-s6b-docs` và báo mã băm
  (hash) cho parent; không tự hợp nhất, không tự đẩy mã. Parent
  quyết định hợp nhất, giao web-checker chạy đợt L3 theo đúng
  phạm vi và kiểm chứng bằng chứng trước khi ghi bất kỳ mục L3
  nào lên PASS live chính thức.
