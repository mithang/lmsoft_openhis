# Vòng 15 slice S6 — tài liệu kế hoạch kiểm tra trực tiếp lại F3 và đợt L3 (web-base-web)

- Nền: V2.2 `e55bec24a`, branch `dot-r15-baseweb-s6-docs`,
  worktree `~/workspace/wt-r15-s6`.
- Phạm vi duy nhất là tài liệu, gồm ba tệp:
  `docs/review100-matrix.md`, `docs/livecheck112-plan.md` và
  tài liệu này (`docs/round15-s6-workflow.md`). Trong hai tài
  liệu đầu chỉ thêm mục vòng 15 ở cuối, không sửa nội dung cũ.
- Ngoài phạm vi: không sửa mã nguồn, không sửa kiểm thử, không
  sửa dữ liệu, không chạy bản dựng, không đăng nhập, không tự
  nâng PASS live, không tự hợp nhất, không tự đẩy mã, không xóa
  Web MVC và không đụng cây HO71.

## 1. Planning (kế hoạch)

- Nhiệm vụ: ghi kế hoạch vòng 15 vào ma trận review100 và kế
  hoạch kiểm tra trực tiếp 112 mục, gồm kiểm tra trực tiếp lại
  năm mục F3 còn PARTIAL là LC-030 và LC-036 đến LC-039 sau các
  sửa chữa họ F3 của vòng 14, rồi mới mở đợt L3 họ F2 gồm 13
  mục LC-011 đến LC-023.
- Số liệu phải giữ nguyên và tách bạch: PASS-code 112/112,
  PASS live đề nghị 21/112 chờ parent kiểm chứng, 5/112 mục
  PARTIAL tầng kiểm tra trực tiếp, 86/112 mục chưa kiểm tra trực
  tiếp, PASS live chính thức 0/112, trần của vòng này 39/112
  nếu trọn cả hai bước (21 + 5 + 13), còn lại 73 mục của các
  đợt L4 đến L7 chưa kiểm tra trực tiếp.
- Tiêu chí nâng PASS live phải ghi rõ: chỉ đề nghị nâng từng
  mục khi bằng chứng vòng 15 của chính mục đó đủ năm điều kiện
  đã chốt trong kế hoạch 112 mục, và chỉ ghi PASS live chính
  thức sau khi web-checker giao bằng chứng và parent kiểm chứng
  xong; không tự nâng khi chưa có hai lớp bằng chứng đó.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Thứ tự bắt buộc là năm mục F3 trước, đợt L3 sau. Đợt L3
     chỉ mở khi năm mục F3 đạt trọn 5/5 ở mức đề nghị nâng PASS
     live, hoặc parent quyết định thứ tự khác và ghi lại quyết
     định đó, để không mở đợt mới né defect đang mở của họ F3.
  2. Sửa chữa vòng 14 ở tầng mã và kiểm thử không tự làm năm
     mục hết PARTIAL. Năm mục giữ nguyên PARTIAL tầng kiểm tra
     trực tiếp cho tới khi web-checker chứng minh trên web thật
     trạng thái tích chọn khớp dữ liệu thật, số đếm trước và sau
     khớp số dòng ủy quyền thật và hủy ủy quyền tất cả đúng
     phạm vi ứng dụng giả, rồi parent kiểm chứng xong.
  3. Trần 39/112 là trần theo phạm vi vòng này, không phải kết
     quả. Đạt một phần thì chỉ cộng số mục đạt thật vào mức đề
     nghị 21/112; mục còn defect giữ nguyên PARTIAL hoặc hạ
     MISSING kèm defect, mục chưa chạy giữ nguyên chưa kiểm tra
     trực tiếp. Kiểm tra cộng số: 21 + 5 + 86 = 112 ở điểm xuất
     phát và 39 + 73 = 112 khi đạt trọn trần.
  4. Bảng 112 mục trong kế hoạch giữ nguyên trạng thái PASS-code
     — chưa live cho mọi mục và cổng xóa Web MVC vẫn đóng, vì
     slice tài liệu này không tạo bằng chứng trực tiếp mới và
     không có thẩm quyền nâng PASS live.
- Đợt L3 dùng lại danh sách kiểm tra chi tiết
  `docs/round14-l3-f2-checklist.md` đã lập ở vòng 14, không viết
  lại một danh sách thứ hai dễ lệch nhau; mục vòng 15 chỉ chốt
  thứ tự, điều kiện mở đợt, tiêu chí nâng và trần số liệu.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 15 ở cuối, gồm điểm
  xuất phát 21/112 đề nghị, thứ tự kiểm lại năm mục F3 rồi đợt
  L3, tiêu chí nâng PASS live và trần 39/112 nếu trọn.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 15 ở cuối,
  gồm điều kiện tiên quyết, bảng năm mục F3 với điều phải chứng
  minh khi kiểm lại, phạm vi và thứ tự đợt L3, tiêu chí nâng và
  trần 39/112. Bảng 112 mục và tiêu chí nâng trạng thái giữ
  nguyên.
- Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục, tên
  controller và action giữ nguyên dạng định danh kỹ thuật.

## 4. Testing (kiểm thử)

- Không chạy bản dựng và không đăng nhập trong slice tài liệu
  này, đúng phạm vi đã giao. Kiểm tra bằng đọc lại diff: chỉ ba
  tệp tài liệu thuộc phạm vi thay đổi, hai tài liệu đầu chỉ thêm
  mục vòng 15 ở cuối và không sửa dòng cũ nào.
- Đối chiếu số học trong nội dung mới: 21 + 5 + 86 = 112,
  21 + 5 = 26 sau bước một nếu trọn, 21 + 5 + 13 = 39 là trần
  của vòng và 39 + 73 = 112 khi đạt trọn trần.
- Đối chiếu mã mục: năm mục F3 là LC-030, LC-036, LC-037,
  LC-038, LC-039 với mục ma trận 35, 42, 43, 44, 45; đợt L3 là
  đủ 13 mục LC-011 đến LC-023, gồm LC-011 đến LC-016 của từ
  điển dữ liệu và LC-017 đến LC-023 của loại dữ liệu.
- Quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu ghi cùng một bộ số và cùng một thứ tự: đề nghị
  21/112, kiểm lại năm mục F3, đợt L3 13 mục, trần 39/112 nếu
  trọn, PASS live chính thức vẫn 0/112 cho tới khi parent kiểm
  chứng, cổng xóa Web MVC vẫn đóng.
- Không mục nào được nâng trạng thái trong slice này; việc kiểm
  tra trực tiếp thuộc web-checker của vòng 15 và việc ghi PASS
  live chính thức thuộc parent sau khi kiểm chứng bằng chứng
  của từng mục.

## 6. Publishing (bàn giao)

- Commit trên branch `dot-r15-baseweb-s6-docs` và báo mã băm
  (hash) cho parent; không tự hợp nhất, không tự đẩy mã.
  Parent quyết định hợp nhất, giao web-checker chạy bước một
  rồi bước hai theo đúng thứ tự, và kiểm chứng bằng chứng trước
  khi ghi bất kỳ mục nào lên PASS live chính thức.
