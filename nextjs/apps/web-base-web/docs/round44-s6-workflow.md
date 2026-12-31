# Vòng 44 — tài liệu review web-base-web (slice 6)

- Nền: `46e4dcb29` trên `V2.2`, branch
  `dot-r44-baseweb-s6-docs`, worktree duy nhất
  `~/workspace/wt-r44-s6-docs`.
- Phạm vi duy nhất của slice 6: tài liệu này
  `docs/round44-s6-workflow.md`, cập nhật ma trận
  `docs/review100-matrix.md` và guard kiểm thử tài liệu
  `tests/unit/round44-s6-docs.test.ts`. Không sửa mã nguồn trong
  `src`, không đăng nhập, không dựng bản dựng (build), không tự
  nâng PASS, không tự hợp nhất (merge), không tự đẩy mã (push),
  không xóa Web MVC và không đụng cây HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `46e4dcb29` và số đếm trực tiếp trên cây mã thật. Việc chưa
  kiểm ở vòng 44 thì ghi rõ là chưa kiểm, không bịa kết quả chưa
  kiểm thành PASS.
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
| Vòng review | **44/100** | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 44 là vòng tiếp theo sau vòng 43 |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng
  24, giữ nguyên qua vòng 25 tới vòng 43 theo
  `docs/review100-matrix.md`. Slice tài liệu này không tự nâng
  mục nào, không tự suy bằng chứng kiểm tra trực tiếp vòng 44;
  parent kiểm chứng bằng chứng của từng mục trước khi chốt
  chính thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
- Vòng review **44/100**: mỗi vòng chỉ tính khi là lượt kiểm tra
  thật trên toàn bộ web, controller, action, job và lịch chạy
  đối chiếu Web MVC gốc, khuyết điểm phát hiện phải sửa và kiểm
  lại; không đếm hình thức và không cộng dồn số slice thành số
  vòng. Số mục 112/112 không thay thế số vòng 44/100, và số
  vòng 44/100 không làm thay đổi số mục 112/112.

### Số liệu đếm trực tiếp trên cây mã tại nền `46e4dcb29`

Số liệu dưới đây đếm bằng lệnh thật chạy trong thư mục
`nextjs/apps/web-base-web` của worktree tại nền `46e4dcb29`,
trước khi slice này thêm tài liệu và guard:

```sh
find src/app -name 'page.tsx' | wc -l
# 38
find src/app -name 'layout.tsx' | wc -l
# 1
find src/app/api -name 'route.ts' | wc -l
# 35
find src/app -name 'route.ts' | wc -l
# 35 (toàn bộ route handler nằm dưới src/app/api)
find src/app \( -name 'loading.tsx' -o -name 'error.tsx' \
  -o -name 'not-found.tsx' -o -name 'global-error.tsx' \) | wc -l
# 2 (error.tsx và not-found.tsx)
ls tests/unit/*.test.ts | wc -l
# 387
find tests/e2e -type f | wc -l
# 7
ls docs/*.md | wc -l
# 126
find src \( -name '*.ts' -o -name '*.tsx' \) | wc -l
# 161
find src -name '*.tsx' | wc -l
# 68
```

| Hạng mục đếm | Số thật tại nền | Cách hiểu |
| --- | --- | --- |
| Trang (`page.tsx`) | **38 trang** | 38 tệp trang trong `src/app`, gồm trang chủ, đăng nhập và các trang nghiệp vụ |
| Bố cục (`layout.tsx`) | **1 bố cục** | Một bố cục gốc duy nhất cho toàn cổng |
| Tuyến API (`route.ts`) | **35 tuyến API** | 35 route handler, toàn bộ nằm dưới `src/app/api` |
| Trang lỗi | **2 tệp** | `error.tsx` và `not-found.tsx` |
| Kiểm thử đơn vị | **387 file** | 387 tệp `tests/unit/*.test.ts` tại nền; guard vòng 44 này là tệp thứ 388 |
| Kiểm thử đầu-cuối | **7 tệp** | 7 tệp trong `tests/e2e` (gồm tệp thiết lập) |
| Tài liệu | **126 file** | 126 tệp `docs/*.md` tại nền; tài liệu vòng 44 này là tệp thứ 127 |
| Mã nguồn | **161 tệp** | 161 tệp `.ts` và `.tsx` trong `src`, trong đó 68 tệp `.tsx` |

- Guard `tests/unit/round44-s6-docs.test.ts` khóa các mức tối
  thiểu tương ứng trên cây mã thật: tối thiểu 38 trang, tối
  thiểu 35 tuyến API, tối thiểu 388 file kiểm thử đơn vị (387
  file tại nền cộng chính guard này), tối thiểu 7 tệp kiểm thử
  đầu-cuối và tối thiểu 127 file tài liệu. Khóa mức tối thiểu
  thay vì số đúng tuyệt đối để slice song song thêm trang, tuyến
  API hay kiểm thử không làm guard đỏ oan, nhưng xóa bớt dưới
  mức nền thì guard đỏ.
- Số trang và số tuyến API là số đếm cấu trúc cây mã, không
  phải bằng chứng kiểm tra trực tiếp; không suy từ số đếm này
  rằng từng trang hay từng tuyến đã đạt PASS live vòng 44.

### Cổng xóa Web MVC chưa mở

- **Cổng xóa Web MVC chưa mở.** Dù ma trận ghi 112/112 mục PASS
  live từ vòng 24, số vòng review thật mới tới vòng 44 trong
  mục tiêu 100 vòng, tức **44/100**, chưa đủ 100 vòng review
  thật và parent chưa kiểm chứng xong để phê duyệt xóa.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng thư mục
  `Controllers` của nó vẫn tồn tại trên cây mã tại nền
  `46e4dcb29`; guard của slice này kiểm tra sự tồn tại đó trực
  tiếp trên cây mã.
- Không slice nào tự xóa Web MVC. Cổng xóa chỉ xét khi đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng; sau khi xóa, nguồn .NET của cổng này chỉ
  giữ API.

### Residual thật còn lại

Residual là phần còn tồn đọng thật, không bị số 112/112 che đi:

- Residual Web MVC: Web MVC chưa xóa, cổng xóa cần đủ 100 vòng
  review thật cộng parent kiểm chứng (parent verify) như đã ghi
  ở trên; mới 44/100 vòng nên chưa xét xóa được.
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
- Residual kiểm chứng form và phiên vòng 43: kiểm tra trực
  tiếp form và phiên đăng nhập (session) của vòng 43 bị khởi
  động lại máy (reboot) cắt giữa chừng nên chưa có kết quả
  trọn vẹn; vòng 44 đang kiểm lại form và phiên. Slice tài
  liệu này không tự khẳng định kết quả kiểm lại đó, bằng chứng
  thuộc web-checker và parent kiểm chứng.
- Residual mẫu số: 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực 112
  mục theo quyết định đã ghi; nếu sau này cần chuyển cổng chiều
  ra phải thiết kế chuyển hướng phía máy chủ không lộ khóa
  phiên và mở mục mới, không hồi sinh action gốc.
- Residual kiểm chứng vòng 44: slice 6 không chạy kiểm tra trực
  tiếp, không đăng nhập và không chụp màn hình; kết quả kiểm
  tra trên web thật, ảnh chụp desktop và mobile, phiên đăng
  nhập không hết hạn sớm đều là việc chưa kiểm trong slice này.
  Không ghi các việc chưa kiểm này thành PASS.
- Cổng bộ nhớ (RAM gate) cho dựng và kiểm tra trực tiếp giữ
  nguyên giao thức đã chốt: heap1536, bộ nhớ khả dụng tối thiểu
  1400MB, một bản dựng tại một thời điểm, không ép dựng khi bộ
  nhớ khả dụng dưới 1400MB. Slice tài liệu này không dựng bản
  dựng nên không tiêu thụ cổng bộ nhớ.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
parent đọc lại:

1. Báo cáo tách bạch số mục với số vòng: ma trận **112/112 mục**
   PASS live từ vòng 24 là số mục, vòng review **44/100** là số
   vòng; hai số không thay thế nhau.
2. Phạm vi slice 6 chỉ gồm tài liệu này, cập nhật ma trận và
   guard `tests/unit/round44-s6-docs.test.ts`; không sửa mã
   nguồn trong `src`, không tự nâng PASS và không bịa kết quả
   chưa kiểm.
3. Số liệu vòng 44 phải đếm bằng lệnh thật trên cây mã tại nền
   `46e4dcb29` và ghi kèm lệnh đếm, gồm 38 trang, 35 tuyến API,
   387 file kiểm thử đơn vị và 126 file tài liệu tại nền.
4. Ghi cổng xóa Web MVC chưa mở vì mới 44/100 vòng review thật,
   chưa đủ 100 vòng và parent chưa kiểm chứng xong; Web MVC gốc
   vẫn còn trên cây mã, không slice nào tự xóa Web MVC.
5. Ghi residual thật nguyên trạng (Web MVC chưa xóa, cột `Name`
   `varchar` GBK chờ quyết định `nvarchar`, trình đọc màn hình
   thật BLOCKED trong máy ảo, tên cơ sở demo còn ký tự CJK chờ
   tên bệnh viện thật, form và phiên vòng 43 bị reboot cắt đang
   kiểm lại vòng 44, mẫu số lịch sử, kiểm chứng live vòng 44
   chưa chạy trong slice 6), không dùng số 112/112 để che
   residual.
6. Guard phải đối chiếu tài liệu với cây mã thật: ma trận trong
   `docs/review100-matrix.md` có mục vòng 44, thư mục Web MVC
   còn tồn tại, số đếm trang, tuyến API, kiểm thử và tài liệu
   không dưới mức nền, tiếng Việt có đầy đủ dấu và không ký tự
   CJK trong tài liệu này.

## 3. Development (thực hiện)

- `docs/round44-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với 44/100 vòng review, số
  liệu đếm thật tại nền `46e4dcb29` kèm lệnh đếm, cổng xóa Web
  MVC chưa mở, residual thật còn lại và quy trình sáu bước của
  slice 6.
- `docs/review100-matrix.md`: thêm mục vòng 44 ở cuối ma trận,
  ghi 112/112 mục PASS live từ vòng 24 tách bạch với vòng review
  44/100, số đếm cây mã tại nền, Web MVC chưa xóa và residual
  thật còn lại.
- `tests/unit/round44-s6-docs.test.ts`: guard khóa tách bạch số
  mục 112/112 với số vòng 44/100, đối chiếu mục vòng 44 của ma
  trận với cây mã, khóa mức tối thiểu số trang, tuyến API, kiểm
  thử đơn vị, kiểm thử đầu-cuối và tài liệu, kiểm thư mục Web
  MVC còn tồn tại, khóa residual thật, thứ tự sáu bước và tiếng
  Việt có đầy đủ dấu không ký tự CJK, để không ai tự nâng PASS,
  tự mở cổng xóa hay đọc lẫn số mục với số vòng bằng cách sửa
  tài liệu.
- Toàn bộ nội dung mới viết tiếng Việt đầy đủ dấu; tên branch,
  tên tệp guard, lệnh đếm và tên kỹ thuật giữ nguyên dạng định
  danh.

## 4. Testing (kiểm thử)

- Chạy targeted guard mới `tests/unit/round44-s6-docs.test.ts`
  bằng vitest trong worktree slice 6, dùng `node_modules` sẵn
  có qua symlink không commit nếu cần, không đăng nhập, không
  dựng bản dựng và không chạy kiểm tra trực tiếp trong slice
  tài liệu này. Guard mới phải xanh; kết quả số lượng kiểm thử
  đạt ghi trong báo cáo của slice cho parent, không ghi trước
  kết quả chưa chạy vào tài liệu.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `46e4dcb29`
  bằng các lệnh đã ghi ở mục 1: 38 trang, 1 bố cục, 35 tuyến
  API, 2 tệp trang lỗi, **387 file** kiểm thử đơn vị, 7 tệp
  kiểm thử đầu-cuối, 126 file tài liệu và 161 tệp mã nguồn
  trong `src`; guard mới nâng mức tối thiểu kiểm thử đơn vị lên
  388 file và tài liệu lên 127 file.
- Đọc lại diff để bảo đảm chỉ ba tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Tài liệu ghi cùng một bộ trạng thái: ma trận **112/112 mục**
  PASS live từ vòng 24 tách bạch với vòng review **44/100**, số
  đếm cây mã tại nền `46e4dcb29`, cổng xóa Web MVC chưa mở,
  residual thật còn lại giữ nguyên.
- Slice 6 không sửa mã nguồn trong `src`, không đăng nhập,
  không tự nâng PASS, không bịa kết quả chưa kiểm và không đụng
  cây HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r44-baseweb-s6-docs` trong
  worktree duy nhất `~/workspace/wt-r44-s6-docs`; không tự hợp
  nhất, không tự đẩy mã. Parent kiểm chứng rồi mới hợp nhất,
  đẩy mã và xóa branch đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm một tài liệu mới, một
  guard kiểm thử mới và một mục cuối ma trận, nên xung đột chỉ
  có thể xảy ra nếu slice song song cùng thêm tệp trùng tên
  hoặc cùng sửa cuối ma trận; guard khóa mức tối thiểu số đếm
  nên slice song song thêm trang, tuyến API hay kiểm thử không
  làm đỏ oan.
