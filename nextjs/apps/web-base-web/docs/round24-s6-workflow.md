# Vòng 24 slice S6 — ghi trạng thái thật đầu vòng 24 (web-base-web)

- Nền: `fe5f4c6db` trên `V2.2`, branch mới
  `dot-r24-baseweb-s6-docs`, worktree mới riêng
  `~/workspace/wt-r24-s6-docs`.
- Phạm vi duy nhất: `nextjs/apps/web-base-web/docs/**` cộng một
  guard kiểm thử tài liệu, cùng việc dọn worktree vòng 23 đã hợp
  nhất và sạch. Không sửa mã nguồn sản phẩm, không sửa
  `Shell.tsx`, không sửa `globals.css`, không sửa middleware,
  không sửa backend, không đăng nhập, không tự nâng PASS, không
  tự hợp nhất, không tự đẩy mã, không xóa Web MVC và không đụng
  cây HO71. Không commit symlink hay `.env.local`.

## 1. Planning (kế hoạch)

- Nhiệm vụ: ghi trạng thái thật đầu vòng 24 vào ma trận
  review100 và kế hoạch kiểm tra trực tiếp 112 mục, kèm quy
  trình sáu bước của slice S6 tại tài liệu này.
- Nền `fe5f4c6db` đã gồm đủ sáu slice vòng 23 đã hợp nhất: S1
  sửa lưới chứng hậu Đông y theo tổ chức phiên cho LC-090 đến
  LC-094, S2 nâng premium ocean họ công cụ phụ trợ, S3 tiếp cận
  (a11y) lưới danh mục, S4 guard kiểu chặt (typed) khu bệnh và
  quan hệ khoa-khu, S5 rà dấu tiếng Việt và ký tự CJK, S6 ghi
  trạng thái đầu vòng 23.
- Trạng thái đầu vòng 24 ghi đúng nguyên trạng, tách bạch theo
  tầng: PASS-code **112/112**; PASS live **88/112**, giữ nguyên
  như đầu vòng 23 vì trong nền này chưa có bằng chứng kiểm tra
  trực tiếp mới nào được parent kiểm chứng để nâng thêm mục.
  Sửa mã ở vòng 23 không tự nâng PASS live cho bất kỳ mục nào.
- Kế hoạch mang sang vòng 24 gồm bốn nhóm nêu tên: kiểm tra
  trực tiếp lại năm mục LC-090 đến LC-094 thuộc họ chứng hậu
  Đông y (`SysTCMSyndrome`) sau sửa vòng 23; kiểm tra trực tiếp
  năm mục phân trang phía trình duyệt (clientPaging) LC-067,
  LC-075, LC-077, LC-080 và LC-082; kiểm tra trực tiếp ba mục
  lưới chẩn đoán (`SysDiagnosis`) LC-070, LC-071 và LC-072; và
  kiểm tra trực tiếp đợt L7 đủ mười ba mục LC-100 đến LC-112
  thuộc họ phục hồi chức năng.
- Trần PASS live không suy tổng: bốn nhóm kế hoạch nêu tên tổng
  cộng hai mươi sáu lượt mục, trong khi PASS live 88/112 chỉ còn
  hai mươi bốn chỗ chưa đạt trên mẫu số 112, nên không cộng máy
  móc thành trần theo phạm vi. Trần tuyệt đối không vượt
  **112/112**; trần theo phạm vi chỉ xác định sau khi parent đối
  chiếu từng mục nêu tên với sổ PASS live hiện tại. Không tự suy
  tổng số mục PARTIAL hay tổng số mục chưa kiểm tra trực tiếp.
  Các mục PARTIAL còn lại ngoài phạm vi nêu tên và mọi mục trong
  kế hoạch không đạt giữ nguyên PARTIAL hoặc chưa kiểm tra trực
  tiếp kèm khuyết điểm nêu tên.
- Bối cảnh portal đầu tiên web-base-hosp: ma trận **461/461
  mục**, pilot demo **99 PASS + 1 PASS\* + 0 FAIL**, demo tối
  30/12 đã PASS sát giờ, giao diện xanh nước biển (ocean) vẫn chờ
  user duyệt nên chưa coi là nghiệm thu xong. Kết quả của portal
  đó không đổi số liệu nào của web-base-web.
- Danh mục kiểm thử: số file thật đếm tại nền `fe5f4c6db` là
  **277 file** `tests/unit/*.test.ts`; guard mới của slice này
  khóa mức tối thiểu 278 file (277 file tại nền cộng chính guard
  này) để slice song song thêm file không đỏ oan. Không sửa lịch
  sử số đếm của các vòng trước.
- Dọn worktree: chỉ gỡ cây vòng 23 đã hợp nhất vào nền
  `fe5f4c6db` và sạch hoàn toàn, tháo symlink `node_modules`
  trước nếu có, bằng lệnh gỡ worktree thông thường kèm xóa
  branch đã hợp nhất bằng `branch -d`, không dùng cờ ép buộc,
  không `rm -rf`. Giữ nguyên cây bẩn, cây bị chặn, ba cây
  residual 1968, 1970 và 1973, các cây vòng 24 đang chạy và cây
  HO71.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Ghi PASS-code 112/112 và PASS live 88/112 đúng trạng thái
     đầu vòng 24, không tự nâng thêm mục nào trong slice tài
     liệu này; sáu slice vòng 23 đã hợp nhất chỉ là bằng chứng
     tầng mã, các mục nêu tên LC-090 đến LC-094, LC-067, LC-075,
     LC-077, LC-080, LC-082, LC-070, LC-071, LC-072 và LC-100
     đến LC-112 giữ nguyên trạng thái cho tới khi có bằng chứng
     kiểm tra trực tiếp của chính từng mục và parent kiểm chứng
     xong.
  2. Không tự suy tổng PARTIAL, tổng chưa kiểm tra trực tiếp
     hay trần theo phạm vi từ hai mươi sáu lượt mục nêu tên cộng
     với PASS live 88/112, vì phép cộng đó vượt mẫu số 112; chỉ
     ghi trần tuyệt đối 112/112 và yêu cầu parent đối chiếu từng
     mục trước khi công bố trần theo phạm vi.
  3. Cập nhật khóa đếm danh mục kiểm thử theo số thật tại nền:
     277 file thật, guard mới khóa tối thiểu 278 file; không sửa
     guard cũ và không sửa lịch sử số đếm.
  4. Dọn worktree theo tiêu chí chặt: đầu cây phải là tổ tiên
     của nền `fe5f4c6db`, cây sạch hoàn toàn kể cả tệp chưa theo
     dõi, tháo symlink `node_modules` trước nếu có, kiểm tra lại
     cả hai điều kiện ngay trước khi gỡ từng cây, gỡ bằng lệnh
     thông thường và xóa branch bằng `branch -d`.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 24 ở cuối, gồm bảng
  trạng thái thật đầu vòng 24 (PASS-code 112/112, PASS live
  88/112, sáu slice vòng 23 đã hợp nhất, bốn nhóm kế hoạch nêu
  tên), trần tuyệt đối 112/112 không suy tổng, các mục PARTIAL
  còn lại giữ nguyên, bối cảnh web-base-hosp và điều kiện chạy
  kiểm tra trực tiếp.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 24 ở cuối
  với cùng bộ trạng thái và kế hoạch. Bảng 112 mục giữ nguyên.
- `tests/unit/dot-r24-s6-docs-guard.test.ts`: guard khóa các số
  liệu và trạng thái nêu tên vòng 24 trong hai tài liệu chính và
  tài liệu này, kèm mức tối thiểu 278 file kiểm thử đơn vị.
- Dọn worktree đã hợp nhất và sạch: gỡ sáu cây vòng 23 gồm
  `wt-r23-s1`, `wt-r23-s2`, `wt-r23-s3`, `wt-r23-s4`,
  `wt-r23-s5` và `wt-r23-s6-docs`, kèm xóa sáu branch tương ứng
  bằng `branch -d`, không cờ ép buộc, không `rm -rf`. Sáu cây
  này không có symlink `node_modules` nên không phải tháo symlink
  nào. Tổng số worktree đếm lại sau khi dọn là 35 cây tại thời
  điểm đếm, trong đó có các cây vòng 24 song song đang chạy;
  con số này có thể đổi khi slice song song tạo thêm cây. Các
  cây còn bẩn, cây bị chặn, ba cây residual 1968, 1970 và 1973,
  các cây vòng 24 đang chạy và cây HO71 được giữ nguyên.
- Tài liệu này ghi quy trình sáu bước của slice S6 vòng 24.
  Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục và tên kỹ
  thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy guard vòng 24 cùng guard vòng 23 bằng vitest trong
  worktree S6, dùng `node_modules` sẵn có của cây chính qua
  đường dẫn tuyệt đối, không tạo symlink trong worktree và không
  đăng nhập, không chạy kiểm tra trực tiếp trong slice tài liệu
  này. Kết quả số lượng kiểm thử đạt ghi trong báo cáo của slice
  cho parent.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `fe5f4c6db`:
  277 file `tests/unit/*.test.ts`, khớp số ghi trong tài liệu;
  guard mới nâng mức tối thiểu lên 278 file.
- Đối chiếu việc dọn worktree: trước khi gỡ đã rà từng cây vòng
  23 theo quan hệ tổ tiên với nền `fe5f4c6db` và trạng thái
  sạch, kiểm tra lại ngay trước khi gỡ từng cây; cả sáu cây nêu
  tên thỏa cả hai điều kiện, gỡ xong kiểm lại danh sách worktree
  để bảo đảm ba cây residual và các cây vòng 24 đang chạy vẫn
  còn, tổng số đếm lại là 35 cây tại thời điểm đếm.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ trạng
  thái: PASS-code 112/112, PASS live 88/112 giữ nguyên, sáu slice
  vòng 23 đã hợp nhất không tự nâng PASS live, kiểm tra trực
  tiếp lại LC-090 đến LC-094, kiểm tra trực tiếp LC-067, LC-075,
  LC-077, LC-080 và LC-082, kiểm tra trực tiếp LC-070, LC-071 và
  LC-072, kiểm tra trực tiếp đợt L7 LC-100 đến LC-112, trần
  tuyệt đối 112/112 không suy tổng PARTIAL hay tổng chưa kiểm
  tra trực tiếp, các mục PARTIAL còn lại giữ nguyên.
- Bối cảnh web-base-hosp ghi đúng 461/461 mục, pilot 99 PASS
  cộng 1 PASS\* và 0 FAIL, demo tối 30/12 PASS sát giờ, giao
  diện xanh nước biển chờ user duyệt.
- Cổng xóa Web MVC của web-base-web vẫn đóng; chỉ xét xóa sau
  khi đủ 112 mục PASS live, đủ 100 vòng review thật và parent
  kiểm chứng xong.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r24-baseweb-s6-docs` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp nhất
  theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm mục ở cuối hai tài liệu
  chính, thêm tài liệu quy trình vòng 24 và một guard kiểm thử
  mới, nên xung đột chỉ có thể xảy ra nếu slice song song cùng
  sửa cuối hai tài liệu đó hoặc cùng thêm guard trùng tên;
  guard khóa mức tối thiểu nên slice song song thêm file kiểm
  thử không làm đỏ oan.
