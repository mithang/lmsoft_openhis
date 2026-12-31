# Vòng 49 — tài liệu review web-base-web (slice 6b)

- Nền: `f8700bbc8` trên `V2.2`, branch
  `dot-r49-baseweb-s6b-docs`, worktree duy nhất
  `~/workspace/wt-r49-s6b-docs`.
- Phạm vi duy nhất của slice 6b: tài liệu này
  `docs/round49-s6-workflow.md` và guard
  `tests/unit/round49-s6-docs-guard.test.ts`. Không sửa logic,
  không sửa mã nguồn trong `src`, không sửa ma trận trong
  slice này, không đăng nhập thật, không dựng bản dựng nặng
  (build), không tự nâng PASS, không tự hợp nhất (merge),
  không tự đẩy mã (push), không xóa Web MVC và không đụng cây
  HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `f8700bbc8` và số đếm trực tiếp trên cây mã thật. Việc chưa
  kiểm ở vòng 49 thì ghi rõ là chưa kiểm;
  không bịa kết quả chưa kiểm thành PASS.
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
| Vòng review | **49/100** đang thực hiện | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 49 là vòng đang thực hiện, chưa đủ 100 vòng |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng
  24, giữ nguyên qua vòng 25 tới vòng 48 theo
  `docs/review100-matrix.md`. Slice tài liệu này không tự nâng
  mục nào, không tự suy bằng chứng kiểm tra trực tiếp vòng 49;
  parent kiểm chứng bằng chứng của từng mục trước khi chốt
  chính thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
  Như vậy 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực.
- Vòng 48 đã hợp nhất tới nền `f8700bbc8` trên `V2.2`. Vòng 49
  là vòng review tiếp theo sau vòng 48, tức vòng review
  **49/100**, vòng 49 đang thực hiện: mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện
  phải sửa và kiểm lại; không đếm hình thức và không cộng dồn
  số slice thành số vòng. Số mục 112/112 không thay thế số
  vòng 49/100, và số vòng 49/100 không làm thay đổi số mục
  112/112.

### Sự cố hạn ngạch đĩa của slice 6 vòng 49 và việc đã dọn

- Lượt slice 6 đầu tiên của vòng 49 gặp sự cố hạn ngạch đĩa
  (disk quota) khi tạo worktree, nên branch cũ
  `dot-r49-baseweb-s6-docs` bị bỏ, không dùng lại và không
  hợp nhất từ branch cũ đó.
- Parent đã dọn 30 worktree đã hợp nhất của vòng 44 tới vòng
  48, đĩa còn trống 50G tại thời điểm giao slice 6b này.
- Slice 6b làm lại từ đầu trên nền `f8700bbc8` bằng branch mới
  `dot-r49-baseweb-s6b-docs` trong worktree
  `~/workspace/wt-r49-s6b-docs`; sự cố đĩa không được ghi
  thành kết quả kiểm tra và không làm thay đổi số mục hay số
  vòng.
- Bài học vận hành: trước khi mở thêm worktree phải kiểm tra
  đĩa trống và dọn worktree đã hợp nhất, tránh để worktree
  tích lũy làm chạm hạn ngạch đĩa giữa vòng review.

### Số liệu đếm trực tiếp trên cây mã tại nền `f8700bbc8`

Số liệu dưới đây đếm bằng lệnh thật chạy trong thư mục
`nextjs/apps/web-base-web` của worktree tại nền `f8700bbc8`,
trước khi slice này thêm tài liệu và guard vòng 49:

```sh
find src/app -name 'page.tsx' | wc -l
# 38
find src/app/api -name 'route.ts' | wc -l
# 35
ls tests/unit/*.test.ts | wc -l
# 415
find tests/e2e -type f | wc -l
# 7
ls docs/*.md | wc -l
# 140
find src \( -name '*.ts' -o -name '*.tsx' \) | wc -l
# 163
```

| Hạng mục đếm | Số thật tại nền | Cách hiểu |
| --- | --- | --- |
| Trang (`page.tsx`) | **38 trang** | 38 tệp trang trong `src/app`, gồm trang chủ, đăng nhập và các trang nghiệp vụ |
| Tuyến API (`route.ts`) | **35 tuyến API** | 35 route handler, toàn bộ nằm dưới `src/app/api` |
| Kiểm thử đơn vị | **415 file** | 415 tệp `tests/unit/*.test.ts` tại nền; guard vòng 49 là file thứ 416 |
| Kiểm thử đầu-cuối | **7 tệp** | 7 tệp trong `tests/e2e` (gồm tệp thiết lập) |
| Tài liệu | **140 file** | 140 tệp `docs/*.md` tại nền; tài liệu vòng 49 này là tệp thứ 141 |
| Mã nguồn | **163 tệp** | 163 tệp `.ts` và `.tsx` trong `src` |

- Số trang và số tuyến API là số đếm cấu trúc cây mã, không
  phải bằng chứng kiểm tra trực tiếp; không suy từ số đếm này
  rằng từng trang hay từng tuyến đã đạt PASS live vòng 49.
- Guard mới `tests/unit/round49-s6-docs-guard.test.ts` chống
  số đếm cũ (stale counts): guard đọc số đếm ghi trong tài
  liệu này, đối chiếu với số tệp thật trên cây mã theo mức tối
  thiểu tại nền cộng tệp mới của slice này, để slice song song
  thêm mới không đỏ oan nhưng xóa bớt dưới mức nền hoặc ghi
  lại số đếm của vòng trước thì đỏ.

### Cổng xóa Web MVC chưa mở

- **Cổng xóa Web MVC chưa mở** (deletion gate chưa mở). Dù ma
  trận ghi 112/112 mục PASS live từ vòng 24, số vòng review
  thật mới tới vòng 49, tức **49/100** đang thực hiện, chưa đủ
  100 vòng review thật và parent chưa kiểm chứng xong để phê
  duyệt xóa.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng thư mục
  `Controllers` của nó vẫn tồn tại trên cây mã tại nền
  `f8700bbc8`.
- Không slice nào tự xóa Web MVC. Cổng xóa chỉ xét khi đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng; sau khi xóa, nguồn .NET của cổng này chỉ
  giữ API.

### Residual thật còn lại

Residual là phần còn tồn đọng thật, không bị số 112/112 che đi:

- Residual Web MVC: Web MVC chưa xóa, cổng xóa cần đủ 100 vòng
  review thật cộng parent kiểm chứng (parent verify) như đã
  ghi ở trên; mới tới vòng 49/100 nên chưa xét xóa được.
- Residual cột `Name` và `nvarchar` GBK: cột `Name` kiểu
  `varchar` theo bảng mã GBK làm mất dấu tiếng Việt khi lưu
  tên; migration `nvarchar` cho môi trường production chờ
  quyết định migration production, không tự làm trong slice
  tài liệu này.
- Residual ký tự CJK ở `/co-so`: tên cơ sở demo còn ký tự CJK
  hiển thị tại trang `/co-so`, chờ tên bệnh viện thật mới thay
  được; không tự bịa tên bệnh viện và không ghi tên demo thành
  tên thật.
- Residual trình đọc màn hình: kiểm thử bằng trình đọc màn
  hình thật (screen-reader) đang BLOCKED trong máy ảo (VM) vì
  không có NVDA, VoiceOver hay Orca; chưa kiểm được bằng trình
  đọc màn hình thật nên không ghi thành PASS.
- Residual phân trang `clientPaging`: một số lưới dữ liệu còn
  phân trang phía trình duyệt (`clientPaging`), tức tải danh
  sách rồi chia trang tại trình duyệt thay vì phân trang phía
  máy chủ; cần rà soát hiệu năng khi dữ liệu production lớn
  hơn dữ liệu demo, không ghi thành đã tối ưu.
- Residual mẫu số: 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực 112
  mục theo quyết định đã ghi; nếu sau này cần chuyển cổng
  chiều ra phải thiết kế chuyển hướng phía máy chủ không lộ
  khóa phiên và mở mục mới, không hồi sinh action gốc.
- Residual kiểm chứng vòng 49: slice 6b không chạy kiểm tra
  trực tiếp, không đăng nhập thật và không chụp màn hình; kết
  quả kiểm tra trên web thật, ảnh chụp desktop và mobile,
  phiên đăng nhập không hết hạn sớm đều là việc chưa kiểm
  trong slice này. Không ghi các việc chưa kiểm này thành
  PASS.
- Cổng bộ nhớ (RAM gate) cho dựng và kiểm tra trực tiếp giữ
  nguyên giao thức đã chốt: heap1536, bộ nhớ khả dụng tối
  thiểu 1400MB, một bản dựng tại một thời điểm, không ép dựng
  khi bộ nhớ khả dụng dưới 1400MB. Slice tài liệu này không
  dựng bản dựng nặng nên không tiêu thụ cổng bộ nhớ.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt các quyết định sau, ghi tại đây để
parent đọc lại:

1. Báo cáo tách bạch số mục với số vòng: ma trận **112/112
   mục** PASS live từ vòng 24 là số mục, vòng review **49/100**
   đang thực hiện là số vòng; hai số không thay thế nhau.
2. Phạm vi slice 6b chỉ gồm tài liệu này và guard
   `tests/unit/round49-s6-docs-guard.test.ts`; không sửa logic,
   không sửa mã nguồn trong `src`, không tự nâng PASS và không
   bịa kết quả chưa kiểm.
3. Số liệu vòng 49 phải đếm bằng lệnh thật trên cây mã tại nền
   `f8700bbc8` và ghi kèm lệnh đếm, gồm 38 trang, 35 tuyến
   API, 415 file kiểm thử đơn vị và 140 file tài liệu tại nền.
4. Guard chống số đếm cũ phải đối chiếu số ghi trong tài liệu
   với cây mã thật và đỏ khi số đếm ghi lại của vòng trước
   hoặc khi tệp bị xóa dưới mức nền.
5. Ghi cổng xóa Web MVC chưa mở vì mới tới vòng 49/100, chưa
   đủ 100 vòng review thật và parent chưa kiểm chứng xong; Web
   MVC gốc vẫn còn trên cây mã, không slice nào tự xóa Web MVC.
6. Ghi residual thật nguyên trạng (Web MVC chưa xóa, cột `Name`
   `varchar` GBK chờ quyết định `nvarchar`, ký tự CJK ở
   `/co-so` chờ tên bệnh viện thật, trình đọc màn hình thật
   BLOCKED trong máy ảo, phân trang `clientPaging` phía trình
   duyệt, 18 mục BLOCKED và 1 mục MISSING ngoài mẫu số hiệu
   lực, kiểm chứng live vòng 49 chưa chạy trong slice 6b),
   không dùng số 112/112 để che residual.
7. Ghi sự cố hạn ngạch đĩa của lượt slice 6 đầu tiên, branch
   cũ bị bỏ, parent đã dọn 30 worktree đã hợp nhất của vòng 44
   tới vòng 48 và đĩa còn trống 50G, để lịch sử vận hành không
   bị mất và không ai hợp nhất nhầm từ branch cũ.

## 3. Development (thực hiện)

- `docs/round49-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với vòng review 49/100 đang
  thực hiện, số liệu đếm thật tại nền `f8700bbc8` kèm lệnh
  đếm, sự cố hạn ngạch đĩa và việc đã dọn, cổng xóa Web MVC
  chưa mở, residual thật còn lại và quy trình sáu bước của
  slice 6b.
- `tests/unit/round49-s6-docs-guard.test.ts`: guard chống số
  đếm cũ đối chiếu tài liệu với cây mã thật, khóa tách bạch số
  mục với số vòng, sự cố đĩa, cổng xóa chưa mở, residual, thứ
  tự sáu bước và tiếng Việt đầy đủ dấu.
- Toàn bộ nội dung mới viết tiếng Việt đầy đủ dấu; tên branch,
  tên tệp, lệnh đếm và tên kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy targeted guard mới
  `tests/unit/round49-s6-docs-guard.test.ts` bằng vitest trong
  worktree slice 6b, dùng `node_modules` sẵn có qua symlink
  không commit nếu cần, không đăng nhập thật, không dựng bản
  dựng nặng và không chạy kiểm tra trực tiếp trong slice tài
  liệu này. Guard phải xanh; kết quả số lượng kiểm thử đạt ghi
  trong báo cáo của slice cho parent, không ghi trước kết quả
  chưa chạy vào tài liệu.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `f8700bbc8`
  bằng các lệnh đã ghi ở mục 1: 38 trang, 35 tuyến API,
  **415 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối,
  140 file tài liệu tại nền (141 file sau khi thêm tài liệu
  này) và 163 tệp mã nguồn trong `src`.
- Đọc lại diff để bảo đảm chỉ hai tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Tài liệu ghi cùng một bộ trạng thái: ma trận **112/112 mục**
  PASS live từ vòng 24 tách bạch với vòng review **49/100**
  đang thực hiện, số đếm cây mã tại nền `f8700bbc8`, sự cố hạn
  ngạch đĩa đã dọn, cổng xóa Web MVC chưa mở, residual thật
  còn lại giữ nguyên.
- Slice 6b không sửa logic, không sửa mã nguồn trong `src`,
  không đăng nhập thật, không tự nâng PASS, không bịa kết quả
  chưa kiểm và không đụng cây HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r49-baseweb-s6b-docs` trong
  worktree duy nhất `~/workspace/wt-r49-s6b-docs`; không tự hợp
  nhất, không tự đẩy mã. Parent kiểm chứng rồi mới hợp nhất,
  đẩy mã và xóa branch đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này chỉ thêm một tài liệu mới và một
  guard mới, nên xung đột chỉ có thể xảy ra nếu slice song
  song cùng thêm tệp trùng tên.
