# Vòng 18 slice S6 — tài liệu trạng thái thật và kế hoạch đợt L3 (web-base-web)

- Nền: `2643fc5c8` trên `V2.2`, branch `dot-r18-baseweb-s6-docs`,
  worktree riêng `~/workspace/wt-r18-s6-docs`.
- Phạm vi duy nhất: `nextjs/apps/web-base-web/docs/**`. Không sửa
  mã nguồn, không sửa kiểm thử, không sửa dữ liệu, không đăng
  nhập, không tự nâng PASS, không tự hợp nhất, không tự đẩy mã,
  không xóa Web MVC và không đụng cây HO71.

## 1. Planning (kế hoạch)

- Nhiệm vụ: ghi trạng thái thật mở vòng 18 vào ma trận review100
  và kế hoạch kiểm tra trực tiếp 112 mục, kèm quy trình sáu bước
  của slice S6 tại tài liệu này.
- Số liệu tách bạch theo tầng: ma trận PASS-code **112/112**;
  PASS live **26/112** (đợt L1 10/10 cộng đợt L2 họ F3 16/16);
  PARTIAL tầng kiểm tra trực tiếp **0/112**; chưa kiểm tra trực
  tiếp **86/112**. Kiểm tra cộng số: 26 + 0 + 86 = 112.
- Đợt L3 gồm 13 mục LC-011 đến LC-023 đã bị chặn ở vòng 17 vì
  chưa qua cổng bộ nhớ (BLOCKED-RAM): chưa chạy, chưa có bằng
  chứng trực tiếp của vòng 17, không mục nào được tính PASS live
  hay PARTIAL vì việc bị chặn này.
- Residual ủy quyền đã đóng: năm mục LC-030 và LC-036 đến LC-039
  kiểm lại đạt trọn 5/5 ở vòng 16, họ F3 đạt trọn **16/16** từ
  vòng 16; không còn residual ủy quyền nào đang mở để mang sang
  vòng 18.
- Kế hoạch vòng 18: chạy đợt L3 LC-011 đến LC-023 khi qua cổng
  bộ nhớ, theo thứ tự không tranh tài nguyên với buổi demo
  web-base-hosp tối 30/12; trần PASS live sau đợt L3 là
  **39/112** nếu đạt trọn 13/13 (26 + 13 = 39), còn lại 73 mục
  của các đợt L4 đến L7 chưa kiểm tra trực tiếp.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. BLOCKED-RAM ở vòng 17 là trạng thái chưa chạy, không phải
     kết quả kiểm tra: 13 mục LC-011 đến LC-023 giữ nguyên chưa
     kiểm tra trực tiếp, PASS live giữ nguyên 26/112, và slice
     tài liệu này không tự nâng PASS cho bất kỳ mục nào.
  2. Trần 39/112 là trần theo phạm vi đợt L3, không phải kết quả
     hiện tại. Đạt một phần thì PASS live bằng 26 cộng số mục L3
     đạt thật sau khi parent kiểm chứng; mục còn defect giữ
     PARTIAL tầng kiểm tra trực tiếp hoặc hạ MISSING kèm defect
     cụ thể; mục chưa chạy giữ nguyên chưa kiểm tra trực tiếp.
  3. Thứ tự tài nguyên: đợt L3 chỉ dựng và chạy khi qua cổng bộ
     nhớ đã chốt (heap1536, bộ nhớ khả dụng tối thiểu 1400MB, một
     bản dựng tại một thời điểm) và phải nhường cửa sổ cho việc
     chuẩn bị cùng buổi demo web-base-hosp tối 30/12. Chưa qua
     cổng thì hoãn đợt L3 sang sau demo, ghi rõ bị chặn, không lấy
     ảnh hay bằng chứng cũ thay thế và không dựng dưới cổng.
  4. Demo web-base-hosp tối 30/12 là portal khác: kết quả demo đó
     không đổi bất kỳ số liệu nào của web-base-web. Cổng xóa Web
     MVC của web-base-web vẫn đóng; chỉ xét xóa sau khi đủ 112
     mục PASS live, đủ 100 vòng review thật và parent kiểm chứng
     xong.
- Đợt L3 dùng lại danh sách kiểm tra chi tiết
  `docs/round14-l3-f2-checklist.md` và tiêu chí riêng từng mục
  trong `docs/livecheck112-plan.md`, không viết danh sách thứ hai
  dễ lệch nhau.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 18 ở cuối, gồm bảng
  trạng thái thật (PASS-code 112/112, PASS live 26/112, PARTIAL
  tầng kiểm tra trực tiếp 0/112, chưa kiểm tra trực tiếp 86/112),
  đợt L3 LC-011 đến LC-023 BLOCKED-RAM ở vòng 17, residual ủy
  quyền đã đóng với họ F3 đạt 16/16 ở vòng 16, kế hoạch đợt L3
  không tranh tài nguyên với demo web-base-hosp tối 30/12 và
  trần PASS live 39/112 sau đợt L3 nếu đạt trọn.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 18 ở cuối,
  gồm kết quả BLOCKED-RAM của vòng 17, điều kiện tiên quyết,
  thứ tự đợt L3 so với demo web-base-hosp tối 30/12, tiêu chí
  nâng PASS live và trần 39/112. Bảng 112 mục giữ nguyên.
- Tài liệu này ghi quy trình sáu bước của slice S6 vòng 18. Toàn
  bộ nội dung mới viết tiếng Việt đủ dấu; mã mục, tên controller
  và action giữ nguyên dạng định danh kỹ thuật.

## 4. Testing (kiểm thử)

- Chạy kiểm thử guard tài liệu liên quan ma trận và kế hoạch 112
  mục bằng vitest: 4 tệp kiểm thử, **22/22 kiểm thử đạt**
  (`dot3343` ma trận, `dot3354` guard tài liệu, `dot3389` kế
  hoạch 112 mục và `dot-r16-s5` tiếng Việt có dấu). Không đăng
  nhập và không chạy kiểm tra trực tiếp trong slice tài liệu
  này, đúng phạm vi đã giao.
- Một lỗi guard đỏ có sẵn trên nền `2643fc5c8` đã sửa trong phạm
  vi tài liệu để guard đạt trọn: hai chỗ trong
  `docs/round17-s1-workflow.md` viết nguyên văn cụm tìm kiếm
  không dấu của "Viên nén" bị bộ quét âm tiết của `dot3354` báo
  thiếu dấu, được diễn đạt lại thành dạng không dấu của cụm có
  dấu, không đổi nghĩa và không mở allowlist. Không sửa tệp kiểm
  thử nào.
- Đối chiếu số học: 10 + 16 = 26, 26 + 0 + 86 = 112,
  26 + 13 = 39 là trần sau đợt L3 và 39 + 73 = 112 khi đạt trọn
  trần.
- Đối chiếu mã mục: đợt L3 là đủ 13 mục LC-011 đến LC-023, gồm
  LC-011 đến LC-016 của từ điển dữ liệu và LC-017 đến LC-023 của
  loại dữ liệu; họ F3 là 16 mục LC-024 đến LC-039, năm mục ủy
  quyền kiểm lại ở vòng 16 là LC-030, LC-036, LC-037, LC-038 và
  LC-039.
- Đọc lại diff để bảo đảm chỉ các tệp tài liệu thuộc phạm vi thay
  đổi; quét nội dung mới để bảo đảm không có ký tự CJK và không
  có khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ số và cùng
  một kế hoạch: PASS-code 112/112, PASS live 26/112, PARTIAL tầng
  kiểm tra trực tiếp 0/112, chưa kiểm tra trực tiếp 86/112, đợt
  L3 LC-011 đến LC-023 BLOCKED-RAM ở vòng 17, residual ủy quyền
  đã đóng với họ F3 đạt 16/16 ở vòng 16, trần PASS live 39/112
  sau đợt L3 nếu đạt trọn 13/13, slice không tự nâng PASS, cổng
  xóa Web MVC vẫn đóng.
- Việc chạy đợt L3 thuộc web-checker khi qua cổng bộ nhớ và
  không tranh tài nguyên với demo web-base-hosp tối 30/12; việc
  ghi PASS live chính thức thuộc parent sau khi kiểm chứng bằng
  chứng của từng mục.

## 6. Publishing (bàn giao)

- Commit trên branch `dot-r18-baseweb-s6-docs` và báo mã băm
  (hash) cùng danh sách tệp cho parent; không tự hợp nhất, không
  tự đẩy mã. Parent quyết định hợp nhất, giao web-checker chạy
  đợt L3 đúng cửa sổ bộ nhớ và kiểm chứng bằng chứng trước khi
  ghi bất kỳ mục L3 nào lên PASS live chính thức.
