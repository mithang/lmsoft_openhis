# Vòng 51 — tài liệu review web-base-web (slice 6)

- Nền: `1bef334f2` trên `V2.2`, branch
  `dot-r51-baseweb-s6-docs`, worktree duy nhất
  `~/workspace/wt-r51-s6-docs`.
- Phạm vi duy nhất của slice 6: tài liệu trong `docs/**`
  (tài liệu này `docs/round51-s6-workflow.md` và mục vòng 51
  bổ sung vào cuối `docs/review100-matrix.md`) cùng guard
  `tests/unit/round51-s6-docs.test.ts`. Không sửa logic,
  không sửa mã nguồn trong `src`, không đăng nhập thật, không
  dựng bản dựng nặng (build), không tự nâng PASS, không tự
  hợp nhất (merge), không tự đẩy mã (push), không xóa Web MVC
  và không đụng cây HO71.
- Tài liệu này chỉ ghi trạng thái đã có bằng chứng trên nền
  `1bef334f2` và số đếm trực tiếp trên cây mã thật. Việc chưa
  kiểm ở vòng 51 thì ghi rõ là chưa kiểm;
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
| Vòng review | **51/100** đang thực hiện | Số vòng review thật hướng tới mục tiêu 100 vòng; vòng 51 là vòng đang thực hiện, chưa đủ 100 vòng |

- Ma trận giữ nguyên **112/112 mục** trên mẫu số hiệu lực 112
  mục: PASS-code **112/112** và PASS live **112/112** từ vòng
  24, giữ nguyên qua vòng 25 tới vòng 50 theo
  `docs/review100-matrix.md` và các slice đã hợp nhất tới nền
  `1bef334f2`. Slice tài liệu này không tự nâng mục nào,
  không tự suy bằng chứng kiểm tra trực tiếp vòng 51; parent
  kiểm chứng bằng chứng của từng mục trước khi chốt chính
  thức.
- Mẫu số hiệu lực 112 mục là 131 mục lịch sử trừ 18 mục BLOCKED
  chết ở gốc hoặc cấm gọi (hard-ban) và 1 mục MISSING
  `Login/GetUALoginAddres` theo quyết định fail-closed không lộ
  khóa phiên; lịch sử 131 mục giữ nguyên trong
  `docs/review100-matrix.md`, không tự nâng các mục đã loại.
  Như vậy 18 mục BLOCKED và 1 mục MISSING
  `Login/GetUALoginAddres` vẫn nằm ngoài mẫu số hiệu lực.
- Vòng 50 đã hợp nhất tới nền `1bef334f2` trên `V2.2`. Vòng 51
  là vòng review tiếp theo sau vòng 50, tức vòng review
  **51/100**, vòng 51 đang thực hiện: mỗi vòng chỉ tính khi là
  lượt kiểm tra thật trên toàn bộ web, controller, action, job
  và lịch chạy đối chiếu Web MVC gốc, khuyết điểm phát hiện
  phải sửa và kiểm lại; không đếm hình thức và không cộng dồn
  số slice thành số vòng. Số mục 112/112 không thay thế số
  vòng 51/100, và số vòng 51/100 không làm thay đổi số mục
  112/112.

### Số liệu đếm trực tiếp trên cây mã tại nền `1bef334f2`

Số liệu dưới đây đếm bằng lệnh thật chạy trong thư mục
`nextjs/apps/web-base-web` của worktree tại nền `1bef334f2`,
trước khi slice này thêm tài liệu và guard vòng 51:

```sh
find src/app -name 'page.tsx' | wc -l
# 38
find src/app/api -name 'route.ts' | wc -l
# 35
ls tests/unit/*.test.ts | wc -l
# 428
find tests/e2e -type f | wc -l
# 7
ls docs/*.md | wc -l
# 147
find src \( -name '*.ts' -o -name '*.tsx' \) | wc -l
# 164
```

| Hạng mục đếm | Số thật tại nền | Cách hiểu |
| --- | --- | --- |
| Trang (`page.tsx`) | **38 trang** | 38 tệp trang trong `src/app`, gồm trang chủ, đăng nhập và các trang nghiệp vụ |
| Tuyến API (`route.ts`) | **35 tuyến API** | 35 route handler, toàn bộ nằm dưới `src/app/api` |
| Kiểm thử đơn vị | **428 file** | 428 tệp `tests/unit/*.test.ts` tại nền; guard vòng 51 là file thứ 429 |
| Kiểm thử đầu-cuối | **7 tệp** | 7 tệp trong `tests/e2e` (gồm tệp thiết lập) |
| Tài liệu | **147 file** | 147 tệp `docs/*.md` tại nền; tài liệu vòng 51 này là tệp thứ 148 |
| Mã nguồn | **164 tệp** | 164 tệp `.ts` và `.tsx` trong `src` |

- Số trang và số tuyến API là số đếm cấu trúc cây mã, không
  phải bằng chứng kiểm tra trực tiếp; không suy từ số đếm này
  rằng từng trang hay từng tuyến đã đạt PASS live vòng 51.
- Guard mới `tests/unit/round51-s6-docs.test.ts` chống số đếm
  cũ (stale counts): guard đọc số đếm ghi trong tài liệu này
  và trong mục vòng 51 của ma trận, đối chiếu với số tệp thật
  trên cây mã theo mức tối thiểu tại nền cộng tệp mới của
  slice này, để slice song song thêm mới không đỏ oan nhưng
  xóa bớt dưới mức nền hoặc ghi lại số đếm của vòng trước thì
  đỏ. Guard cũng khóa mục cuối của ma trận là vòng 51.

### Cổng xóa Web MVC chưa mở

- **Cổng xóa Web MVC chưa mở** (deletion gate chưa mở). Dù ma
  trận ghi 112/112 mục PASS live từ vòng 24, số vòng review
  thật mới tới vòng 51, tức **51/100** đang thực hiện, chưa đủ
  100 vòng review thật và parent chưa kiểm chứng xong để phê
  duyệt xóa. Ghi rõ: **chưa xóa Web MVC** ở vòng 51.
- Web MVC gốc chưa xóa: thư mục
  `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng thư mục
  `Controllers` của nó vẫn tồn tại trên cây mã tại nền
  `1bef334f2`.
- Không slice nào tự xóa Web MVC. Cổng xóa chỉ xét khi đủ 100
  vòng review thật, parent kiểm chứng xong (parent verify) và
  phê duyệt rõ ràng; sau khi xóa, nguồn .NET của cổng này chỉ
  giữ API.

### Residual thật còn lại

Residual là phần còn tồn đọng thật, không bị số 112/112 che đi:

- Residual tree-caller đang xử lý vòng này: schema
  `src/lib/tree-node-schema.ts` của vòng 50 slice 4 đã có
  nhưng chưa được nối vào caller, tức hai parser
  `parseItemsTypeTree` trong `src/lib/items-type-tree.ts` và
  `parseParentTree` trong `src/lib/parent-tree.ts` vẫn chưa gọi
  `parseTreeNodeRows`, nên chưa thể ghi là đã fail-closed trên
  web thật. Việc nối tree-caller đang được xử lý ở vòng 51
  bởi slice phụ trách mã nguồn tương ứng; slice tài liệu này
  không sửa `src`, không tự ghi residual này thành đã xong và
  parent kiểm chứng kết quả nối caller cùng kiểm tra trực
  tiếp cây lựa chọn trước khi chốt.
- Residual dot3390 đang xử lý vòng này: khóa cũ
  `tests/unit/dot3390-baseweb-ocean-shell-home.test.ts` còn
  khóa nguyên chuỗi trình bày cũ của thẻ chỉ số trang chủ,
  trong khi vòng 50 slice 3 đã thêm viền tiêu điểm
  `focus-visible:outline-2` cho 13 control trang chủ để tiêu
  điểm không biến mất ở chế độ forced-colors; tại vòng 50
  khóa dot3390 đỏ đúng một assertion khóa chuỗi cũ. Việc cập
  nhật khóa dot3390 đang được xử lý ở vòng 51 bởi slice phụ
  trách tương ứng; slice tài liệu này không sửa khóa đó,
  không ghi dot3390 thành đã xanh và parent kiểm chứng lại
  sau khi slice phụ trách bàn giao.
- Residual Web MVC: Web MVC chưa xóa, cổng xóa cần đủ 100 vòng
  review thật cộng parent kiểm chứng (parent verify) như đã
  ghi ở trên; mới tới vòng 51/100 nên chưa xét xóa được.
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
- Residual kiểm chứng vòng 51: slice 6 không chạy kiểm tra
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
   mục** PASS live từ vòng 24 là số mục, vòng review **51/100**
   đang thực hiện là số vòng; hai số không thay thế nhau.
2. Phạm vi slice 6 chỉ gồm tài liệu trong `docs/**` (tài liệu
   này và mục vòng 51 cuối ma trận) cùng guard
   `tests/unit/round51-s6-docs.test.ts`; không sửa logic,
   không sửa mã nguồn trong `src`, không tự nâng PASS và không
   bịa kết quả chưa kiểm.
3. Số liệu vòng 51 phải đếm bằng lệnh thật trên cây mã tại nền
   `1bef334f2` và ghi kèm lệnh đếm, gồm 38 trang, 35 tuyến
   API, 428 file kiểm thử đơn vị và 147 file tài liệu tại nền.
4. Guard chống số đếm cũ phải đối chiếu số ghi trong tài liệu
   và mục vòng 51 của ma trận với cây mã thật, khóa mục cuối
   của ma trận là vòng 51, và đỏ khi số đếm ghi lại của vòng
   trước hoặc khi tệp bị xóa dưới mức nền.
5. Ghi cổng xóa Web MVC chưa mở và chưa xóa Web MVC vì mới tới
   vòng 51/100, chưa đủ 100 vòng review thật và parent chưa
   kiểm chứng xong; Web MVC gốc vẫn còn trên cây mã, không
   slice nào tự xóa Web MVC.
6. Ghi residual tree-caller và residual dot3390 là đang xử lý
   ở vòng 51 bởi slice phụ trách tương ứng, không ghi thành
   đã xong trong slice tài liệu này; đồng thời ghi residual
   thật còn lại nguyên trạng (Web MVC chưa xóa, cột `Name`
   `varchar` GBK chờ quyết định `nvarchar`, ký tự CJK ở
   `/co-so` chờ tên bệnh viện thật, trình đọc màn hình thật
   BLOCKED trong máy ảo, phân trang `clientPaging` phía trình
   duyệt, 18 mục BLOCKED và 1 mục MISSING ngoài mẫu số hiệu
   lực, kiểm chứng live vòng 51 chưa chạy trong slice 6),
   không dùng số 112/112 để che residual.

## 3. Development (thực hiện)

- `docs/round51-s6-workflow.md` (tài liệu này): tách bạch
  112/112 mục PASS live từ vòng 24 với vòng review 51/100 đang
  thực hiện, số liệu đếm thật tại nền `1bef334f2` kèm lệnh
  đếm, residual tree-caller và dot3390 đang xử lý vòng này,
  cổng xóa Web MVC chưa mở, chưa xóa Web MVC, residual thật
  còn lại và quy trình sáu bước của slice 6.
- `docs/review100-matrix.md`: bổ sung mục vòng 51 vào cuối ma
  trận với cùng bộ trạng thái, số đếm tại nền `1bef334f2`, sổ
  vòng review 51/100, residual tree-caller và dot3390 đang xử
  lý vòng này và cổng xóa chưa mở; không sửa các mục lịch sử
  phía trên.
- `tests/unit/round51-s6-docs.test.ts`: guard chống số đếm cũ
  đối chiếu tài liệu và mục vòng 51 của ma trận với cây mã
  thật, khóa tách bạch số mục với số vòng, mục cuối ma trận
  là vòng 51, cổng xóa chưa mở, residual tree-caller và
  dot3390 đang xử lý, residual còn lại, thứ tự sáu bước và
  tiếng Việt đầy đủ dấu.
- Toàn bộ nội dung mới viết tiếng Việt đầy đủ dấu; tên branch,
  tên tệp, lệnh đếm và tên kỹ thuật giữ nguyên dạng định danh.

## 4. Testing (kiểm thử)

- Chạy targeted guard mới `tests/unit/round51-s6-docs.test.ts`
  bằng vitest trong worktree slice 6, dùng `node_modules` sẵn
  có qua symlink không commit nếu cần, không đăng nhập thật,
  không dựng bản dựng nặng và không chạy kiểm tra trực tiếp
  trong slice tài liệu này. Guard phải xanh; kết quả số lượng
  kiểm thử đạt ghi trong báo cáo của slice cho parent, không
  ghi trước kết quả chưa chạy vào tài liệu.
- Chạy kèm guard tài liệu vòng 47, vòng 48 và vòng 50 để bảo
  đảm mục vòng 51 bổ sung vào ma trận không làm đỏ guard cũ.
- Đối chiếu số đếm trực tiếp trên cây mã tại nền `1bef334f2`
  bằng các lệnh đã ghi ở mục 1: 38 trang, 35 tuyến API,
  **428 file** kiểm thử đơn vị, 7 tệp kiểm thử đầu-cuối,
  147 file tài liệu tại nền (148 file sau khi thêm tài liệu
  này) và 164 tệp mã nguồn trong `src`.
- Đọc lại diff để bảo đảm chỉ các tệp thuộc phạm vi thay đổi;
  quét nội dung mới để bảo đảm không có ký tự CJK và không có
  khoảng trắng thừa ở cuối dòng.

## 5. Review (rà soát sau thực hiện)

- Tài liệu ghi cùng một bộ trạng thái: ma trận **112/112 mục**
  PASS live từ vòng 24 tách bạch với vòng review **51/100**
  đang thực hiện, số đếm cây mã tại nền `1bef334f2`, mục cuối
  ma trận là vòng 51, residual tree-caller và dot3390 đang xử
  lý vòng này, cổng xóa Web MVC chưa mở, chưa xóa Web MVC,
  residual thật còn lại giữ nguyên.
- Slice 6 không sửa logic, không sửa mã nguồn trong `src`,
  không đăng nhập thật, không tự nâng PASS, không bịa kết quả
  chưa kiểm và không đụng cây HO71.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r51-baseweb-s6-docs` trong
  worktree duy nhất `~/workspace/wt-r51-s6-docs`; không tự hợp
  nhất, không tự đẩy mã. Parent kiểm chứng rồi mới hợp nhất,
  đẩy mã và xóa branch đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất: slice này thêm một tài liệu mới, một guard
  mới và bổ sung mục cuối ma trận; xung đột chỉ có thể xảy ra
  nếu slice song song cùng sửa cuối ma trận hoặc thêm tệp
  trùng tên. Guard dùng mức tối thiểu tại nền nên slice song
  song vòng 51 thêm tệp kiểm thử, tài liệu hoặc mã nguồn
  không làm guard này đỏ oan.
