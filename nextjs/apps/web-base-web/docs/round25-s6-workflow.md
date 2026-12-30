# Vòng 25 slice S6 — ghi trạng thái thật đầu vòng 25 (web-base-web)

- Nền: `6bd1c3c86` trên `V2.2`, branch mới
  `dot-r25-baseweb-s6-docs`, worktree mới riêng
  `~/workspace/wt-r25-s6-docs`.
- Phạm vi duy nhất: `nextjs/apps/web-base-web/docs/**` cộng một
  guard kiểm thử tài liệu, cùng việc dọn worktree vòng 24 đã hợp
  nhất và sạch. Không sửa mã nguồn sản phẩm, không sửa
  `Shell.tsx`, không sửa `globals.css`, không sửa middleware,
  không sửa backend, không đăng nhập, không tự nâng PASS, không
  tự hợp nhất, không tự đẩy mã, không xóa Web MVC và không đụng
  cây HO71. Không commit symlink hay `.env.local`.

## 1. Planning (kế hoạch)

- Nhiệm vụ: ghi trạng thái thật đầu vòng 25 vào ma trận
  review100 và kế hoạch kiểm tra trực tiếp 112 mục, kèm quy
  trình sáu bước của slice S6 tại tài liệu này.
- Trạng thái đầu vòng 25 ghi đúng trạng thái được giao, tách
  bạch theo tầng: PASS-code **112/112** và PASS live **112/112**.
  Sổ vòng 24 chốt PASS live 108/112 với bốn mục PARTIAL cuối
  thuộc họ chứng hậu Đông y; slice tài liệu này không tự nâng
  mục nào và không tự suy bằng chứng kiểm tra trực tiếp, parent
  kiểm chứng bằng chứng của từng mục trước khi chốt chính thức.
- Ba residual nêu tên giữ nguyên ghi nhận, không trình bày là
  đã đóng: LC-019 là **PASS\*** với thăm dò tự-cha còn nợ;
  hợp đồng phân trang tầng API còn ghi nhận, chưa đóng; cột
  `Name` kiểu `varchar` theo bảng mã GBK làm mất dấu tiếng Việt
  khi lưu tên, chuyển sang `nvarchar` là migration chờ môi
  trường production.
- Cổng xóa Web MVC **chưa mở** dù PASS-code và PASS live đều
  ghi 112/112, vì số vòng review thật chưa đủ **100 vòng** và
  parent chưa kiểm chứng xong để phê duyệt xóa.
- Bối cảnh portal đầu tiên web-base-hosp: ma trận **461/461
  mục**, pilot demo **99 PASS + 1 PASS\* + 0 FAIL**, demo tối
  30/12 đã PASS sát giờ, giao diện xanh nước biển (ocean) vẫn
  chờ user duyệt nên chưa coi là nghiệm thu xong. Kết quả của
  portal đó không đổi số liệu nào của web-base-web.
- Danh mục kiểm thử: số file thật đếm tại nền `6bd1c3c86` là
  **283 file** `tests/unit/*.test.ts`; guard mới của slice này
  khóa mức tối thiểu 284 file (283 file tại nền cộng chính
  guard này) để slice song song thêm file không đỏ oan. Không
  sửa lịch sử số đếm của các vòng trước.
- Dọn worktree: chỉ gỡ cây vòng 24 đã hợp nhất vào nền
  `6bd1c3c86` và sạch hoàn toàn, tháo symlink `node_modules`
  trước nếu có, bằng lệnh gỡ worktree thông thường kèm xóa
  branch đã hợp nhất bằng `branch -d`, không dùng cờ ép buộc,
  không `rm -rf`. Giữ nguyên cây bẩn, cây bị chặn, ba cây
  residual 1968, 1970 và 1973, các cây vòng 25 đang chạy và
  cây HO71.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt bốn quyết định sau, ghi tại đây để
  parent đọc lại:
  1. Ghi PASS-code 112/112 và PASS live 112/112 đúng trạng
     thái đầu vòng 25 được giao, ghi rõ sổ vòng 24 chốt
     108/112 và slice này không tự nâng mục nào; parent kiểm
     chứng bằng chứng của từng mục trước khi chốt chính thức.
  2. Ghi ba residual nêu tên — LC-019 PASS\*, hợp đồng phân
     trang tầng API, cột `Name` kiểu `varchar` theo bảng mã
     GBK chờ migration production — ngay cạnh số 112/112, để
     số tổng không che các phần chưa đóng.
  3. Ghi cổng xóa Web MVC chưa mở vì chưa đủ 100 vòng review
     thật và parent chưa kiểm chứng xong, dù hai tầng PASS
     đều ghi 112/112; cập nhật khóa đếm danh mục kiểm thử theo
     số thật tại nền: 283 file thật, guard mới khóa tối thiểu
     284 file, không sửa guard cũ và không sửa lịch sử số đếm.
  4. Dọn worktree theo tiêu chí chặt: đầu cây phải là tổ tiên
     của nền `6bd1c3c86`, cây sạch hoàn toàn kể cả tệp chưa
     theo dõi, tháo symlink `node_modules` trước nếu có, kiểm
     tra lại cả hai điều kiện ngay trước khi gỡ từng cây, gỡ
     bằng lệnh thông thường và xóa branch bằng `branch -d`.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 25 ở cuối, gồm
  bảng trạng thái thật đầu vòng 25 (PASS-code 112/112, PASS
  live 112/112, LC-019 PASS\*, residual phân trang tầng API,
  cột `Name` kiểu `varchar` theo bảng mã GBK chờ migration
  production), cổng xóa Web MVC chưa mở vì chưa đủ 100 vòng
  review thật và parent chưa kiểm chứng xong, bối cảnh
  web-base-hosp và điều kiện chạy kiểm tra trực tiếp.
- `docs/livecheck112-plan.md`: thêm mục cập nhật vòng 25 ở
  cuối với cùng bộ trạng thái và ba residual nêu tên. Bảng 112
  mục giữ nguyên.
- `tests/unit/dot-r25-s6-docs-guard.test.ts`: guard khóa các
  số liệu, ba residual và trạng thái cổng xóa Web MVC vòng 25
  trong hai tài liệu chính và tài liệu này, kèm mức tối thiểu
  284 file kiểm thử đơn vị.
- Dọn worktree đã hợp nhất và sạch: gỡ năm cây vòng 24 gồm
  `wt-r24-baseweb-s2`, `wt-r24-baseweb-s3`, `wt-r24-s1`,
  `wt-r24-s5` và `wt-r24-s6-docs`, kèm xóa năm branch tương
  ứng bằng `branch -d`, không cờ ép buộc, không `rm -rf`. Năm
  cây này không có symlink `node_modules` nên không phải tháo
  symlink nào. Cây `wt-r24-s4` còn bẩn nên giữ nguyên. Tổng số
  worktree đếm lại sau khi dọn là 39 cây tại thời điểm đếm,
  trong đó có các cây vòng 25 song song đang chạy; con số này
  có thể đổi khi slice song song tạo thêm cây. Các cây còn
  bẩn, cây bị chặn, ba cây residual 1968, 1970 và 1973, các
  cây vòng 25 đang chạy và cây HO71 được giữ nguyên.
- Tài liệu này ghi quy trình sáu bước của slice S6 vòng 25.
  Toàn bộ nội dung mới viết tiếng Việt đủ dấu; mã mục và tên
  kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy guard vòng 25 cùng guard vòng 24 bằng vitest trong
  worktree S6, dùng `node_modules` sẵn có của cây chính qua
  đường dẫn tuyệt đối, không tạo symlink trong worktree và
  không đăng nhập, không chạy kiểm tra trực tiếp trong slice
  tài liệu này. Kết quả số lượng kiểm thử đạt ghi trong báo
  cáo của slice cho parent.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `6bd1c3c86`:
  283 file `tests/unit/*.test.ts`, khớp số ghi trong tài
  liệu; guard mới nâng mức tối thiểu lên 284 file.
- Đối chiếu việc dọn worktree: trước khi gỡ đã rà từng cây
  theo quan hệ tổ tiên với nền `6bd1c3c86` và trạng thái sạch,
  kiểm tra lại ngay trước khi gỡ từng cây; năm cây nêu tên
  thỏa cả hai điều kiện, cây `wt-r24-s4` bẩn nên giữ, gỡ xong
  kiểm lại danh sách worktree để bảo đảm ba cây residual và
  các cây vòng 25 đang chạy vẫn còn, tổng số đếm lại là 39
  cây tại thời điểm đếm.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Hai tài liệu chính và tài liệu này ghi cùng một bộ trạng
  thái: PASS-code 112/112, PASS live 112/112 đầu vòng 25 theo
  trạng thái được giao, sổ vòng 24 chốt 108/112, LC-019
  PASS\*, residual phân trang tầng API, cột `Name` kiểu
  `varchar` theo bảng mã GBK chờ migration production.
- Bối cảnh web-base-hosp ghi đúng 461/461 mục, pilot 99 PASS
  cộng 1 PASS\* và 0 FAIL, demo tối 30/12 PASS sát giờ, giao
  diện xanh nước biển chờ user duyệt.
- Cổng xóa Web MVC của web-base-web chưa mở; chỉ xét xóa sau
  khi đủ 100 vòng review thật và parent kiểm chứng xong, phê
  duyệt rõ ràng.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r25-baseweb-s6-docs` trong
  worktree riêng; không tự hợp nhất, không tự đẩy mã. Parent
  kiểm chứng rồi mới hợp nhất, đẩy mã và xóa branch đã hợp
  nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm mục ở cuối hai tài liệu
  chính, thêm tài liệu quy trình vòng 25 và một guard kiểm thử
  mới, nên xung đột chỉ có thể xảy ra nếu slice song song cùng
  sửa cuối hai tài liệu đó hoặc cùng thêm guard trùng tên;
  guard khóa mức tối thiểu nên slice song song thêm file kiểm
  thử không làm đỏ oan.
