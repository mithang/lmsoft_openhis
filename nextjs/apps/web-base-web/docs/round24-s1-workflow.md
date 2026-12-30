# Vòng 24 slice S1 — đối chiếu sổ PASS live từng mục (web-base-web)

- Nền: `fe5f4c6db` trên `V2.2`, branch mới
  `dot-r24-baseweb-s1-ledger`, worktree riêng `~/workspace/wt-r24-s1`.
- Phạm vi duy nhất: tài liệu ma trận, kế hoạch kiểm tra trực
  tiếp 112 mục, tài liệu quy trình này và một guard kiểm thử
  tài liệu. Không sửa mã nguồn sản phẩm, không đăng nhập, không
  tự nâng PASS, không tự hợp nhất, không tự đẩy mã, không xóa
  Web MVC và không đụng cây HO71.

## 1. Planning (kế hoạch)

- Đối chiếu từng mục LC-001 đến LC-112 từ ma trận và báo cáo
  kiểm tra trực tiếp vòng 13 đến 23 trong thư mục bằng chứng
  của mục tiêu, chốt tổng đúng với trần **108/112** và bốn mục
  PARTIAL LC-090, LC-091, LC-092, LC-094.
- Sửa hai tài liệu chính và thêm guard khóa số, để tổng không
  lệch lại khi các slice sau cộng dồn.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt: chỉ tính PASS live cho mục được nêu
  tên PASS trong báo cáo của vòng tương ứng; mục kiểm lại đạt
  chỉ tính một lần ở vòng đạt; vòng không có báo cáo kết quả
  riêng (14, 15, 17) không đóng góp mục nào.
- Không sửa lịch sử các mục vòng 22 và 23; ghi mục vòng 24
  thay thế tổng, kèm gốc lệch để truy vết.

## 3. Development (thực hiện)

- Kết quả đối chiếu: vòng 13 đạt 21 mục, vòng 16 thêm 5, vòng
  18 thêm 4, vòng 19 thêm 7, vòng 20 thêm 19, vòng 21 thêm 18,
  vòng 22 thêm 13 và vòng 23 thêm 21; tổng đúng **108/112**.
- Gốc lệch một mục nằm ở báo cáo vòng 21: tiêu đề ghi đợt L5
  13 PASS cộng 7 PARTIAL, nhưng bảng từng mục liệt kê 12 PASS
  và 8 PARTIAL. Tổng đầu vòng 22 đúng là 74/112, đầu vòng 23
  đúng là 87/112.
- Bốn mục PARTIAL còn lại là LC-090, LC-091, LC-092 và LC-094
  thuộc họ chứng hậu Đông y; LC-093 đã PASS từ vòng 22.
- Đã thêm sổ từng mục 112 dòng vào cuối
  `docs/review100-matrix.md`, mục cập nhật vòng 24 vào cuối
  `docs/livecheck112-plan.md` và guard
  `tests/unit/dot-r24-s1-ledger-guard.test.ts`.

## 4. Testing (kiểm thử)

- Chạy guard vòng 24 cùng các guard tài liệu vòng 20 đến 23
  bằng vitest trong worktree này; kết quả ghi trong báo cáo
  của slice cho parent.
- Guard tự đếm lại sổ: đủ 112 mã duy nhất LC-001 đến LC-112,
  đúng 108 mục PASS live, đúng bốn mục PARTIAL nêu tên, và
  tổng cộng dồn theo vòng khớp 21, 26, 30, 37, 56, 74, 87, 108.
- Quét nội dung mới: tiếng Việt đủ dấu, không ký tự CJK, không
  khoảng trắng thừa cuối dòng; đọc lại diff để chắc chắn chỉ
  tệp thuộc phạm vi thay đổi.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ số:
  PASS-code 112/112, PASS live **108/112**, PARTIAL **4/112**
  gồm LC-090, LC-091, LC-092 và LC-094, không còn mục chưa
  kiểm tra trực tiếp.
- Residual LC-019 (thăm dò tự-cha còn nợ) và hợp đồng phân
  trang tầng API được ghi nhận, không làm đổi sổ đã chốt.
- Cổng xóa Web MVC vẫn đóng; chỉ xét xóa sau khi đủ 112 mục
  PASS live, đủ 100 vòng review thật và parent kiểm chứng xong.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r24-baseweb-s1-ledger` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp nhất
  theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm mục ở cuối hai tài liệu
  chính, thêm tài liệu quy trình vòng 24 và một guard mới, nên
  xung đột chỉ có thể xảy ra nếu slice song song cùng sửa cuối
  hai tài liệu đó.
