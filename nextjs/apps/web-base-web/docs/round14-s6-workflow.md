# Vòng 14 slice S6 — tài liệu ma trận và kế hoạch kiểm tra trực tiếp (web-base-web)

- Nền: V2.2 `5eeac579f`, branch `dot-r14-baseweb-s6-docs`,
  worktree `~/workspace/wt-r14-s6`.
- Phạm vi chỉ gồm ba tài liệu:
  `docs/review100-matrix.md`, `docs/livecheck112-plan.md` và
  tài liệu này (`docs/round14-s6-workflow.md`).
- Ngoài phạm vi: không sửa mã nguồn, không sửa kiểm thử, không
  sửa dữ liệu, không tự nâng PASS live, không chạy bản dựng,
  không đăng nhập, không tự hợp nhất, không tự đẩy mã, không
  xóa Web MVC và không đụng cây HO71.

## 1. Planning (kế hoạch)

- Nhiệm vụ: cập nhật ma trận review100 và kế hoạch kiểm tra
  trực tiếp 112 mục để phản ánh kết quả thật vòng 13, gồm
  PASS-code 112/112 giữ nguyên, PASS live đề nghị 21/112, đợt
  L1 đạt trọn 10/10 gồm phiên trượt (sliding) quá 30 phút, đợt
  L2 đạt 11/16 với 5 mục ủy quyền PARTIAL tầng kiểm tra trực
  tiếp và defect trạng thái tích chọn (checkstate),
  `AuthCancelAll`, số đếm (counts).
- Ghi hai defect dữ liệu thành mục riêng chưa sửa, tách khỏi
  ma trận 112 mục: mô tả cơ sở còn CJK = 6 và tên hàng giả
  ZZFAKE mất dấu do mã hóa (encoding) của cơ sở dữ liệu.
- Vì tài liệu đổi số liệu, phải kiểm tra các kiểm thử khóa số
  lượng và danh mục (counts/inventory lock test) đang khóa hai
  tài liệu này trước khi kết luận.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt ba quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Tách ba tầng số liệu, không trộn lẫn: PASS-code 112/112 ở
     tầng mã nguồn; PASS live đề nghị 21/112 (10 mục L1 + 11
     mục L2) chờ parent kiểm chứng; PASS live chính thức vẫn
     0/112 cho tới khi parent kiểm chứng xong. Slice tài liệu
     không tự nâng mục nào lên PASS live.
  2. Năm mục ủy quyền ghi PARTIAL ở tầng kiểm tra trực tiếp
     nhưng giữ nguyên PASS-code trong bảng lịch sử 131, vì
     route, BFF và caller giao diện vẫn tồn tại; defect nằm ở
     luồng thật. Defect ghi ở mức nhóm checkstate và counts,
     riêng `AuthCancelAll` gắn với LC-039, không gán từng
     defect cho từng mục khi bằng chứng vòng 13 chưa tách
     riêng. Kiểm tra cộng số: 21 đề nghị PASS live + 5 PARTIAL
     + 86 chưa kiểm tra trực tiếp = 112.
  3. Bảng 112 mục trong kế hoạch giữ nguyên trạng thái
     PASS-code — chưa live cho mọi mục, vì 21 mục mới là đề
     nghị và kiểm thử khóa `dot3389` đang khóa đúng trạng thái
     đó; chỉ đổi trạng thái từng mục sau khi parent kiểm chứng
     bằng chứng của chính mục đó. Hai defect dữ liệu ghi mục
     riêng chưa sửa, không tính vào 112 mục và không dùng để
     hạ hay nâng trạng thái mục nào.
- Không sửa mã nguồn, kiểm thử hay dữ liệu; diff nằm trọn
  trong ba tài liệu thuộc phạm vi.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm dòng cập nhật vòng 14 ở đầu
  tài liệu và mục vòng 14 ở cuối, gồm bảng kết quả vòng 13,
  bảng năm mục ủy quyền PARTIAL kèm defect, hai defect dữ liệu
  riêng chưa sửa và việc kiểm lại trọn họ F3 ở vòng 14.
- `docs/livecheck112-plan.md`: thêm dòng cập nhật vòng 14 ở đầu
  tài liệu và mục cập nhật vòng 14 ở cuối, gồm bảng kết quả
  vòng 13, năm mục PARTIAL, kế hoạch sửa defect rồi kiểm lại
  trọn họ F3 đủ 16 mục trước khi mở đợt L3, và hai defect dữ
  liệu riêng chưa sửa. Bảng 112 mục và tiêu chí nâng trạng
  thái giữ nguyên.
- Toàn bộ nội dung mới viết tiếng Việt đủ dấu, không chứa ký
  tự CJK thật; cụm CJK = 6 chỉ là số đếm defect dữ liệu đã ghi
  nhận, không phải nội dung chữ Hán trong tài liệu.

## 4. Testing (kiểm thử)

- Chạy targeted tám file kiểm thử khóa số lượng, danh mục và
  tài liệu đang khóa hai tài liệu đã sửa:
  `dot3343` (ma trận 131 mục), `dot3354` (guard tài liệu),
  `dot3362` và `dot3369` (delta ma trận), `dot3386` (tài liệu
  identitySig và ma trận), `dot3389` (kế hoạch 112 mục),
  `dot3393` (quy trình vòng 8) và `dot3399` (ma trận vòng 9).
- Kết quả: 7/8 file đạt, 52/53 kiểm thử đạt. File duy nhất đỏ
  là `dot3354` với một kiểm thử: bộ quét tiếng Việt báo âm
  tiết `quen` trong `docs/round13-s1-workflow.md` (cụm từ chỉ tập quán
  viết đúng chính tả nhưng âm tiết này nằm trong danh
  sách âm tiết thiếu dấu bị cấm). Đây là lỗi đỏ có sẵn trên
  nền V2.2 `5eeac579f`, nằm ở tài liệu vòng 13 ngoài phạm vi
  slice S6; hai tài liệu đã sửa trong slice này không phát
  sinh âm tiết thiếu dấu hay ký tự CJK nào, và mọi kiểm thử
  khóa số lượng 112/131 mục đều đạt.
- Không chạy bản dựng và không đăng nhập trong slice tài liệu
  này; bằng chứng vòng 13 lấy nguyên từ kết quả đã giao, slice
  này không tạo bằng chứng kiểm tra trực tiếp mới.

## 5. Review (rà soát sau thực hiện)

- Đối chiếu lại số liệu trong hai tài liệu: mẫu số hiệu lực
  112, PASS-code 112/112, L1 10/10, L2 11/16, PASS live đề
  nghị 21/112, PARTIAL 5/112, chưa kiểm tra trực tiếp 86/112,
  PASS live chính thức 0/112, trần hai đợt L1 và L2 là 26/112
  chưa đạt trọn, cổng xóa Web MVC vẫn đóng. Hai tài liệu ghi
  cùng một bộ số, không mâu thuẫn.
- Năm mã LC-030, LC-036, LC-037, LC-038, LC-039 khớp đúng năm
  mục ủy quyền trong bảng 112 mục của kế hoạch và các mục 35,
  42, 43, 44, 45 của ma trận.
- Diff chỉ chạm ba tài liệu thuộc phạm vi; liên kết
  `node_modules` dùng để chạy kiểm thử targeted trong worktree
  không đưa vào commit.

## 6. Publishing (bàn giao)

- Commit trên branch `dot-r14-baseweb-s6-docs` và báo mã băm
  (hash) cho parent; không tự hợp nhất, không tự đẩy mã.
  Parent kiểm chứng 21 mục PASS live đề nghị và quyết định
  hợp nhất; việc sửa ba nhóm defect ủy quyền, kiểm lại họ F3
  và xử lý hai defect dữ liệu thuộc các slice khác của vòng
  14.
