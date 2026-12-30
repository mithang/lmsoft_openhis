# Vòng 43 — tài liệu review web-base-web (slice 6)

- Nền: `a3111ee05` trên `V2.2`, branch
  `dot-r43-baseweb-s6-docs`, worktree riêng
  `../lmsoft_openhis-wt-r43-s6`.
- Phạm vi duy nhất của slice 6: cập nhật ma trận
  `docs/review100-matrix.md`, tài liệu này
  `docs/round43-s6-workflow.md` và một guard kiểm thử tài liệu
  `tests/unit/round43-s6-docs.test.ts`. Không sửa mã nguồn sản
  phẩm, không đăng nhập, không dựng bản dựng, không tự nâng
  PASS, không tự hợp nhất (merge), không tự đẩy mã (push),
  không xóa Web MVC và không đụng cây HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `a3111ee05`. Việc chưa kiểm ở vòng 43 thì ghi rõ là chưa
  kiểm, không bịa kết quả chưa kiểm thành PASS.
- Quy trình bắt buộc của slice này đủ sáu bước:
  Planning → Review → Development → Testing → Review →
  Publishing.

## 1. Planning (kế hoạch)

### Tách bạch số mục và số vòng

Hai con số sau đây đo hai thứ khác nhau và phải báo cáo tách
bạch, không đọc lẫn nhau, hai số không thay thế nhau:

| Chỉ số | Giá trị | Ý nghĩa |
| --- | --- | --- |
| Ma trận mục | **112/112 mục** PASS live | Số mục chức năng trên mẫu số hiệu lực 112 mục, đạt PASS live từ vòng 24 và giữ nguyên qua các vòng sau |
| Vòng review | **43/100** | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 43 là vòng tiếp theo sau vòng 42 |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng
  24, giữ nguyên qua vòng 25 tới vòng 42 theo
  `docs/review100-matrix.md`. Slice tài liệu này không tự nâng
  mục nào, không tự suy bằng chứng kiểm tra trực tiếp vòng 43;
  parent kiểm chứng bằng chứng của từng mục trước khi chốt
  chính thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
- Vòng review **43/100**: mỗi vòng chỉ tính khi là lượt kiểm tra
  thật trên toàn bộ web, controller, action, job và lịch chạy
  đối chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành số
  vòng. Số mục 112/112 không thay thế số vòng 43/100, và số
  vòng 43/100 không làm thay đổi số mục 112/112.

### Trọng tâm vòng 43: focus trang chủ 13 chỗ

- Trọng tâm giao diện của vòng 43 là focus trang chủ 13 chỗ:
  rà soát tiêu điểm bàn phím (focus) tại 13 chỗ trên trang chủ
  để người dùng bàn phím luôn thấy rõ vị trí đang chọn, theo
  hướng mẫu 3 đã chốt (thanh trên xanh biển đậm `#003087`,
  menu ngang, không sidebar, trắng trong và nghiêm túc, nội dung
  full màn hình không gom giữa, cấm gradient,
  cấm thẻ nhiều màu, tham chiếu NHS/TrakCare).
- Slice tài liệu này chỉ ghi trọng tâm focus trang chủ 13 chỗ;
  slice này không sửa mã nguồn trang chủ, không tự khẳng định
  13 chỗ đã đạt và không tự suy kết quả kiểm tra trực tiếp.
  Bằng chứng sửa và kiểm trên web thật thuộc các slice mã nguồn
  song song và web-checker, parent kiểm chứng trước khi chốt.

### Cổng xóa Web MVC chưa mở

- **Cổng xóa Web MVC chưa mở.** Dù ma trận ghi 112/112 mục PASS
  live từ vòng 24, số vòng review thật mới tới vòng 43 trong
  mục tiêu 100 vòng, tức **43/100**, chưa đủ 100 vòng review
  thật và parent chưa kiểm chứng xong để phê duyệt xóa.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng các controller
  của nó vẫn tồn tại trên cây mã tại nền `a3111ee05`; guard của
  slice này kiểm tra sự tồn tại đó trực tiếp trên cây mã.
- Không slice nào tự xóa Web MVC. Cổng xóa chỉ xét khi đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng; sau khi xóa, nguồn .NET của cổng này chỉ
  giữ API.

### Residual thật còn lại

Residual là phần còn tồn đọng thật, không bị số 112/112 che đi:

- Residual Web MVC: Web MVC chưa xóa, cổng xóa cần đủ 100 vòng
  review thật cộng parent kiểm chứng (parent verify) như đã ghi
  ở trên; mới 43/100 vòng nên chưa xét xóa được.
- Residual cột `Name`: cột `Name` kiểu `varchar` theo bảng mã
  GBK làm mất dấu tiếng Việt khi lưu tên; migration `nvarchar`
  cho môi trường production chờ quyết định migration
  production, không tự làm trong slice tài liệu này.
- Residual trình đọc màn hình: kiểm thử bằng trình đọc màn hình
  thật (screen-reader) đang BLOCKED trong máy ảo (VM) vì không
  có NVDA, VoiceOver hay Orca; chưa kiểm được bằng trình đọc
  màn hình thật nên không ghi thành PASS.
- Residual tên cơ sở demo: tên cơ sở demo còn ký tự CJK, chờ
  tên bệnh viện thật mới thay được; không tự bịa tên bệnh viện
  và không ghi tên demo thành tên thật.
- Residual mẫu số: 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực 112
  mục theo quyết định đã ghi; nếu sau này cần chuyển cổng chiều
  ra phải thiết kế chuyển hướng phía máy chủ không lộ khóa
  phiên và mở mục mới, không hồi sinh action gốc.
- Residual kiểm chứng vòng 43: slice 6 không chạy kiểm tra trực
  tiếp, không đăng nhập và không chụp màn hình; kết quả kiểm
  tra trên web thật, ảnh chụp desktop và mobile, phiên đăng
  nhập không hết hạn sớm đều là việc chưa kiểm trong slice này.
  Không ghi các việc chưa kiểm này thành PASS.

### Số liệu đối chiếu trực tiếp tại nền

- Danh mục kiểm thử đơn vị: số file thật tại nền `a3111ee05` là
  **381 file** `tests/unit/*.test.ts`; guard của slice này khóa
  mức tối thiểu 382 file (381 file tại nền cộng chính guard
  này) để slice song song thêm file không đỏ oan.
- Thư mục tài liệu `docs` có 120 file tại nền `a3111ee05`;
  tài liệu vòng 43 này là file thứ 121.
- Cổng bộ nhớ (RAM gate) cho dựng và kiểm tra trực tiếp giữ
  nguyên giao thức đã chốt: heap1536, bộ nhớ khả dụng tối thiểu
  1400MB, một bản dựng tại một thời điểm, không ép dựng khi bộ
  nhớ khả dụng dưới 1400MB. Slice tài liệu này không dựng bản
  dựng nên không tiêu thụ cổng bộ nhớ.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
parent đọc lại:

1. Báo cáo tách bạch số mục với số vòng: ma trận **112/112 mục**
   PASS live từ vòng 24 là số mục, vòng review **43/100** là số
   vòng; hai số không thay thế nhau.
2. Phạm vi slice 6 chỉ gồm cập nhật ma trận, tài liệu này và
   guard `tests/unit/round43-s6-docs.test.ts`; không sửa mã
   nguồn sản phẩm, không tự nâng PASS và không bịa kết quả chưa
   kiểm.
3. Ghi trọng tâm focus trang chủ 13 chỗ của vòng 43, đồng thời
   ghi rõ slice tài liệu không tự khẳng định 13 chỗ đã đạt;
   bằng chứng thuộc slice mã nguồn, web-checker và parent kiểm
   chứng.
4. Ghi cổng xóa Web MVC chưa mở vì mới 43/100 vòng review thật,
   chưa đủ 100 vòng và parent chưa kiểm chứng xong; Web MVC gốc
   vẫn còn trên cây mã, không slice nào tự xóa Web MVC.
5. Ghi residual thật nguyên trạng (Web MVC chưa xóa, cột `Name`
   `varchar` GBK chờ quyết định `nvarchar`, trình đọc màn hình
   thật BLOCKED trong máy ảo, tên cơ sở demo còn ký tự CJK chờ
   tên bệnh viện thật, mẫu số lịch sử, kiểm chứng live vòng 43
   chưa chạy trong slice 6), không dùng số 112/112 để che
   residual.
6. Guard phải đối chiếu tài liệu với cây mã thật: ma trận trong
   `docs/review100-matrix.md` có mục vòng 43, thư mục Web MVC
   còn tồn tại, mã màu `#003087` trong `src/app/globals.css`, số
   file kiểm thử tối thiểu và tiếng Việt có đầy đủ dấu, không ký
   tự CJK trong tài liệu này.

## 3. Development (thực hiện)

- `docs/review100-matrix.md`: thêm mục vòng 43 ở cuối ma trận,
  ghi 112/112 mục PASS live từ vòng 24 tách bạch với vòng review
  43/100, trọng tâm focus trang chủ 13 chỗ, Web MVC chưa xóa và
  residual thật còn lại.
- `docs/round43-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với 43/100 vòng review, trọng
  tâm focus trang chủ 13 chỗ, cổng xóa Web MVC chưa mở, residual
  thật còn lại và quy trình sáu bước của slice 6.
- `tests/unit/round43-s6-docs.test.ts`: guard khóa tách bạch số
  mục 112/112 với số vòng 43/100, đối chiếu ma trận vòng 43 và
  mã màu mẫu 3 với cây mã, kiểm thư mục Web MVC còn tồn tại,
  khóa residual thật, mức tối thiểu 382 file kiểm thử đơn vị,
  thứ tự sáu bước và tiếng Việt có đầy đủ dấu không ký tự CJK,
  để không ai tự nâng PASS, tự mở cổng xóa hay đọc lẫn số mục
  với số vòng bằng cách sửa tài liệu.
- Toàn bộ nội dung mới viết tiếng Việt đầy đủ dấu; mã màu, tên
  branch, tên tệp guard và tên kỹ thuật giữ nguyên dạng định
  danh.

## 4. Testing (kiểm thử)

- Chạy targeted guard mới `tests/unit/round43-s6-docs.test.ts`
  bằng vitest trong worktree slice 6, dùng `node_modules` sẵn
  có qua symlink không commit nếu cần, không đăng nhập, không
  dựng bản dựng và không chạy kiểm tra trực tiếp trong slice
  tài liệu này. Guard mới phải xanh; kết quả số lượng kiểm thử
  đạt ghi trong báo cáo của slice cho parent, không ghi trước
  kết quả chưa chạy vào tài liệu.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `a3111ee05`:
  **381 file** `tests/unit/*.test.ts` và 120 file trong `docs`,
  khớp số ghi trong tài liệu; guard mới nâng mức tối thiểu lên
  382 file.
- Đọc lại diff để bảo đảm chỉ ba tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Tài liệu ghi cùng một bộ trạng thái: ma trận **112/112 mục**
  PASS live từ vòng 24 tách bạch với vòng review **43/100**,
  trọng tâm focus trang chủ 13 chỗ, cổng xóa Web MVC chưa mở,
  residual thật còn lại giữ nguyên.
- Slice 6 không sửa mã nguồn sản phẩm, không đăng nhập, không
  tự nâng PASS, không bịa kết quả chưa kiểm và không đụng cây
  HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r43-baseweb-s6-docs` trong
  worktree riêng `../lmsoft_openhis-wt-r43-s6`; không tự hợp
  nhất, không tự đẩy mã. Parent kiểm chứng rồi mới hợp nhất,
  đẩy mã và xóa branch đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm một tài liệu mới, một
  guard kiểm thử mới và một mục cuối ma trận, nên xung đột chỉ
  có thể xảy ra nếu slice song song cùng thêm tệp trùng tên
  hoặc cùng sửa cuối ma trận; guard khóa mức tối thiểu số file
  nên slice song song thêm file kiểm thử không làm đỏ oan.
