# Vòng 10 slice 2/6 — Chuẩn bị bằng chứng LC-002: đăng nhập BFF thật

- **Nền:** V2.2 `6596f506d`, nhánh `dot-3400-baseweb-bff-login-live`,
  cây làm việc riêng. Phạm vi duy nhất của slice này: kiểm thử trong
  `tests/` và tài liệu này trong `nextjs/apps/web-base-web`. Không
  sửa mã nguồn, không tự hợp nhất, không tự đẩy mã, không đụng HO71.
- **Mục tiêu:** chuẩn bị bằng chứng cho mục **LC-002**
  (`Login/CheckLogin` gốc → BFF `POST /api/auth/login`) trong
  `docs/livecheck112-plan.md` bằng cách khóa hợp đồng đăng nhập BFF
  bằng kiểm thử và ghi quy trình chạy trực tiếp dùng đăng nhập BFF
  làm **đăng nhập duy nhất**.
- **Trạng thái trung thực:** slice này **không đăng nhập thật**,
  không chạy kiểm tra trực tiếp và không nâng mục nào lên trạng
  thái đạt trực tiếp. LC-002 vẫn là PASS-code, **chưa PASS live**;
  tổng số vẫn PASS live **0/112** cho tới khi web-checker chạy quy
  trình dưới đây trên bản dựng thật và parent kiểm chứng bằng chứng.

## Hợp đồng đăng nhập BFF đã khóa bằng kiểm thử

Kiểm thử `tests/unit/dot3400-baseweb-bff-login-live.test.ts` gọi
route thật `POST /api/auth/login` với `checkPwd` được giả lập
(không chạm BaseAPI, không chạm cơ sở dữ liệu, không dùng tài
khoản thật) và kho phiên thật của `src/lib/session.ts`:

| Trường hợp | Kết quả kỳ vọng |
| --- | --- |
| Thông tin đúng | `200`, thân `{ ok: true, user: { userCode, userId } }`, đúng một `Set-Cookie` phiên `ohis_next_session_base_web` với `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=1800`; thân phản hồi không chứa mật khẩu, giá trị cookie hay mã tổ chức |
| Phiên sau đăng nhập | Cookie vừa cấp mở đúng phiên của người vừa xác thực; hoạt động ở phút 29 cấp lại `Max-Age=1800` cho cùng cookie (trượt theo thao tác), qua mốc 30 phút vẫn sống, để yên quá 30 phút thì hết hạn thật và không hồi sinh |
| Môi trường production | Cookie dạng ký `id.sig` kèm `Secure`; id trần không chữ ký và chữ ký bị sửa đều bị từ chối |
| Trường thừa do trình duyệt chèn | Vai trò, cờ quản trị, mã tổ chức hay mã người dùng chèn trong thân yêu cầu không vào phiên; danh tính chỉ lấy từ kết quả `checkPwd` |
| Sai mật khẩu, tài khoản không tồn tại, bản ghi thiếu mã | Cùng một `401` với thông điệp chung “Tên đăng nhập hoặc mật khẩu không đúng”, không `Set-Cookie`, không lộ mật khẩu đã gửi và không phân biệt được tài khoản có tồn tại hay không |
| Lỗi mạng hoặc lỗi định dạng phía máy chủ xác thực | `502` với thông điệp thân thiện tiếng Việt, không lộ mật khẩu, cổng nội bộ hay chi tiết kỹ thuật |
| Thân yêu cầu không hợp lệ | `400` với thông điệp “Tên đăng nhập và mật khẩu là bắt buộc”, không `Set-Cookie` và **0 lần gọi `checkPwd`** — dữ liệu sai định dạng không tốn một lượt thử đăng nhập ở hệ thống gốc |

Các trường hợp `400` đã khóa gồm: thân rỗng, thiếu một trong hai
trường, trường rỗng, trường sai kiểu, thân là `null`, mảng, chuỗi,
JSON hỏng và thân trống.

## Quy trình chạy trực tiếp LC-002 — đăng nhập BFF là đăng nhập duy nhất

Quy trình này dành cho web-checker khi parent giao chạy trực tiếp.
Nguyên tắc xuyên suốt: **đăng nhập tối đa một lần** cho cổng này,
**sai một lần là dừng**, và đăng nhập BFF qua biểu mẫu tại `/login`
(gửi `POST /api/auth/login`) là **đăng nhập duy nhất** được tính
là bằng chứng LC-002.

### 1. Điều kiện tiên quyết, kiểm tra mà không đăng nhập

- Bản dựng cổng Next.js tại `127.0.0.1:3538` đã qua cổng RAM của
  cổng này (một bản dựng tại một thời điểm); chưa qua cổng thì ghi
  bị chặn bởi RAM, không lấy bằng chứng cũ thay thế.
- Dịch vụ nền thật đang chạy: cơ sở dữ liệu, Redis và BaseAPI.
  Chỉ kiểm tra tiến trình/cổng đang nghe và `GET /api/health` của
  cổng Next.js trả `200`; tuyệt đối không thăm dò `CheckPwd` bằng
  thông tin giả hay sai để “thử xem dịch vụ sống không”, vì lượt
  thử sai có thể bị tính vào khóa tài khoản phía hệ thống gốc.
- Dùng ngữ cảnh trình duyệt sạch, mới hoàn toàn: chưa có cookie
  phiên BFF và chưa có cookie phiên đăng nhập chung. Chỉ kiểm tra
  **tên** cookie có mặt hay không, không đọc hay ghi lại giá trị.
  `GET /api/auth/session` trước khi đăng nhập phải trả `401` và
  trang `/login` phải hiện biểu mẫu. Nếu đã có phiên sẵn hoặc bị
  tự nhận phiên đăng nhập chung thì bằng chứng LC-002 không sạch:
  dừng, dọn ngữ cảnh và bắt đầu lại quy trình — lúc này chưa tốn
  lượt đăng nhập nào.
- Được phép đúng một thăm dò thân rỗng `{}` tới
  `POST /api/auth/login` trước khi đăng nhập để lấy bằng chứng
  `400` trực tiếp: thăm dò này không chứa tên đăng nhập hay mật
  khẩu và theo hợp đồng đã khóa thì không gọi `checkPwd`. Kết quả
  khác `400` thì dừng và ghi defect, không đăng nhập tiếp.

### 2. Chuẩn bị thông tin đăng nhập, kiểm tra trước khi gửi

- Tài khoản trình diễn lấy từ nguồn bí mật do parent cấp, không
  ghi mật khẩu vào tài liệu, báo cáo, ảnh chụp hay nhật ký.
- Đọc lại kịch bản/biểu mẫu trước khi gửi và xác nhận ba điều:
  đúng tên đăng nhập, trường mật khẩu chứa **mật khẩu gốc** lấy từ
  nguồn bí mật, và không phải chuỗi giữ chỗ hay chuỗi đã che.
- **Không gửi bản băm MD5** vào `POST /api/auth/login`. BFF tự băm
  MD5 bên trong `checkPwd` trước khi gọi BaseAPI `CheckPwd`; gửi
  sẵn bản băm sẽ bị băm hai lần, thành sai mật khẩu và bị tính
  một lượt thử sai. Quy tắc “gửi bản băm đã tính” chỉ áp dụng cho
  kịch bản đăng nhập thẳng vào hệ thống đăng nhập chung, không áp
  dụng cho đường BFF này.
- Kiểm tra phím viết hoa và bộ gõ trước khi nhập; che trường mật
  khẩu trong mọi ảnh chụp.

### 3. Một lượt đăng nhập duy nhất

- Gửi biểu mẫu tại `/login` đúng một lần. Nhật ký mạng của lượt
  chạy phải cho thấy đúng một yêu cầu `POST /api/auth/login`.
  Trong lúc chờ phản hồi không tải lại trang, không bấm gửi lần
  hai, không mở thêm thẻ trình duyệt để thử song song.
- Không đăng nhập dự phòng bằng bất kỳ đường nào khác: không đăng
  nhập hệ thống chung để tự nhận phiên, không gọi thẳng BaseAPI
  `CheckPwd`, không dùng cookie cũ. Các đường đó, kể cả thành
  công, đều không phải bằng chứng LC-002 và làm hỏng tính duy
  nhất của lượt chạy.
- Không cố tình sai mật khẩu trên tài khoản trình diễn thật để
  lấy bằng chứng `401`: hợp đồng sai mật khẩu đã được khóa bằng
  kiểm thử giả lập ở trên, còn lượt sai thật có nguy cơ khóa tài
  khoản. Muốn bằng chứng sai mật khẩu trực tiếp phải có tài khoản
  dùng một lần riêng do parent quyết định.

### 4. Tiêu chí đạt của lượt chạy trực tiếp

- Phản hồi đăng nhập là `200` với `ok: true` và `userCode` khớp
  tài khoản trình diễn (chỉ ghi “khớp kỳ vọng”, không ghi mật
  khẩu).
- Có đúng một `Set-Cookie` tên `ohis_next_session_base_web` với
  các thuộc tính `HttpOnly`, `SameSite=Lax`, `Path=/`,
  `Max-Age` xấp xỉ `1800`. Chỉ ghi tên và thuộc tính cookie,
  **không ghi giá trị cookie** vào bằng chứng.
- Sau đăng nhập vào được trang chủ; `GET /api/auth/session` trả
  `200` cùng `userCode` và `Cache-Control: no-store`.
- Ảnh chụp desktop và mobile sau đăng nhập, giao diện xanh biển
  và trắng, nội dung tiếng Việt đủ dấu, trường mật khẩu không
  xuất hiện trong ảnh.
- Nếu kiểm tra trượt phiên trong cùng lượt: sau hơn 60 giây hoạt
  động, gọi lại `GET /api/auth/session` và ghi nhận `Set-Cookie`
  cấp lại `Max-Age` (chỉ thuộc tính, không giá trị). Không đăng
  nhập lại để kiểm tra trượt; kiểm tra để yên quá 30 phút thuộc
  đợt L1 riêng.
- Số lần ghi cơ sở dữ liệu ngoài việc tạo phiên bằng 0; mọi ghi
  ngoài ý muốn phải công khai ngay kèm cách dọn.

### 5. Khi lượt đăng nhập không thành công

- `401`, `400`, `502` hay lỗi mạng: **sai một lần là dừng**.
  Không thử lại, không đổi mật khẩu đoán tiếp, không chuyển sang
  đăng nhập hệ thống chung. Ghi lại thời gian, mã HTTP, thông
  điệp lỗi nguyên văn đã lọc bỏ mọi thông tin nhạy cảm và số lần
  `POST /api/auth/login` đã gửi (phải là một).
- `401` có thể nghĩa là tài khoản đã bị khóa từ trước: báo parent
  kiểm tra qua kênh quản trị; web-checker không tự mở khóa bằng
  câu lệnh cập nhật trực tiếp.
- `400` nghĩa là kịch bản/biểu mẫu gửi sai định dạng: sửa và kiểm
  chứng bằng kiểm thử giả lập trước, lượt đăng nhập trực tiếp
  tiếp theo phải được parent giao lại rõ ràng.
- `502` nghĩa là phía máy chủ xác thực có vấn đề: ghi defect nền,
  dừng các mục phụ thuộc phiên cho tới khi sửa và kiểm lại họ
  chứa defect.

### 6. Mẫu ghi bằng chứng gửi parent

| Trường | Nội dung ghi |
| --- | --- |
| Thời gian chạy (giờ Việt Nam) | Ngày giờ bắt đầu và kết thúc lượt chạy |
| Bản dựng | Mã commit đã dựng và cổng `127.0.0.1:3538` |
| Tiền điều kiện | `GET /api/health` và `GET /api/auth/session` trước đăng nhập, ngữ cảnh sạch, thăm dò thân rỗng nếu có |
| Lượt đăng nhập | Số lần `POST /api/auth/login` (kỳ vọng đúng một), mã HTTP, `userCode` khớp kỳ vọng hay không |
| Cookie phiên | Tên cookie và thuộc tính `HttpOnly`/`SameSite`/`Path`/`Max-Age`, không có giá trị |
| Sau đăng nhập | `GET /api/auth/session`, đường dẫn ảnh desktop và mobile, kết quả trượt phiên nếu có kiểm tra |
| Số lần ghi | Số lần ghi ngoài tạo phiên và số bản ghi trước/sau nếu có |
| Kết luận đề nghị | Đề nghị nâng LC-002 lên đạt trực tiếp, hoặc defect kèm mã lỗi; parent là người quyết định nâng trạng thái |

Giữ phiên sau LC-002 để chạy tiếp các mục L1 còn lại trong cùng
đợt; đăng xuất thuộc mục LC-003 và thực hiện ở cuối đợt, không
đăng nhập lại giữa đợt. Nếu tiến trình cổng khởi động lại làm mất
phiên trong bộ nhớ, lượt đăng nhập tiếp theo là một lượt mới và
cần parent giao lại, không tự đăng nhập bù.

## Residual ghi nhận trung thực

- Biểu mẫu đăng nhập trên nền này vẫn đẩy thẳng tham số đích sau
  đăng nhập vào điều hướng thay vì qua helper đích an toàn của
  dot-3395, nên một ca kiểm thử cũ của dot-3395 đang đỏ sẵn trên
  nền, ngoài phạm vi slice này. Quy trình trực tiếp ở trên mở
  `/login` không kèm tham số đích; parent cần giao slice sửa mã
  nguồn khôi phục helper đích an toàn trước khi coi họ đăng nhập
  là sạch.
- Kiểm tra định dạng ở BFF hiện chỉ yêu cầu chuỗi dài tối thiểu
  một ký tự: tên đăng nhập toàn khoảng trắng chưa bị chặn ở BFF
  mà sẽ đi tới `checkPwd`. Quy trình trực tiếp ở trên cấm gửi
  thăm dò khoảng trắng; việc siết kiểm tra này cần sửa mã nguồn
  nên nằm ngoài phạm vi slice chỉ chạm kiểm thử và tài liệu, đề
  nghị parent giao slice riêng nếu muốn đóng.
- Thông điệp lỗi nghiệp vụ lạ từ phía máy chủ xác thực có thể
  được chuyển nguyên văn ra phản hồi qua hàm thông điệp thân
  thiện. Web-checker phải ghi nguyên văn đã lọc trong bằng chứng;
  nếu thông điệp chứa chi tiết nhạy cảm thì đó là defect, mục
  LC-002 không được nâng trạng thái trong lượt đó.
- Kho phiên hiện nằm trong bộ nhớ của một tiến trình: khởi động
  lại cổng là mất phiên. Môi trường production cần kho phiên bền,
  HTTPS và bí mật ký cookie đủ mạnh theo ghi chú trong
  `src/lib/session.ts`; slice này không tuyên bố sẵn sàng
  production.

## Sáu bước quy trình của slice này

### 1. Planning (lập kế hoạch)

Đọc mục LC-002 và tiêu chí nâng trạng thái trong
`docs/livecheck112-plan.md`, route đăng nhập thật, `checkPwd`,
kho phiên và biểu mẫu đăng nhập. Kế hoạch: khóa hợp đồng bằng
kiểm thử giả lập phía xác thực nhưng dùng kho phiên thật, và viết
quy trình trực tiếp một lượt đăng nhập duy nhất; không đổi giao
diện nên không cần thiết kế lại trải nghiệm, màu xanh biển và
trắng cùng tiếng Việt đủ dấu giữ nguyên.

### 2. Review (rà soát, senior tự phê duyệt)

Senior tự phê duyệt phạm vi và cách khóa hợp đồng: lỗi đăng nhập
phải chung chung theo chuẩn thực hành xác thực hiện đại (không lộ
tài khoản có tồn tại hay không), cookie phiên `HttpOnly` và trượt
30 phút khớp hệ thống gốc, dữ liệu sai định dạng bị chặn trước
khi chạm hệ thống xác thực để không tốn lượt thử. Điểm nguy hiểm
nhất của lượt chạy trực tiếp là gửi nhầm bản băm MD5 vào BFF hoặc
thử lại sau khi sai, nên quy trình ghi rõ hai cấm kỵ này. Hai
residual ở trên được ghi nhận thay vì giấu.

### 3. Development (phát triển)

Thêm kiểm thử `tests/unit/dot3400-baseweb-bff-login-live.test.ts`
và tài liệu này. Không sửa mã nguồn, không sửa ma trận, không
chạm `Shell.tsx` hay `globals.css`.

### 4. Testing (kiểm thử)

Kiểm thử targeted của tệp mới đạt 24/24 ca. Bốn tệp guard liên
quan (tiếng Việt có dấu, guard tài liệu và kế hoạch kiểm tra trực
tiếp 112 mục) cũng đạt; riêng một ca cũ của dot-3395 đỏ sẵn trên
nền như residual đã ghi ở trên, không do slice này gây ra. Không
chạy bản dựng (cổng RAM), không đăng nhập thật, không gọi BaseAPI
thật.

### 5. Review (rà soát lại)

Đối chiếu diff chỉ gồm kiểm thử và tài liệu trong
`nextjs/apps/web-base-web`; kiểm thử không chứa thông tin đăng
nhập thật và tài liệu không chứa giá trị cookie hay bí mật. Trạng
thái LC-002 giữ nguyên PASS-code, chưa PASS live; không mục nào
được nâng trạng thái bởi slice này.

### 6. Publishing (phát hành)

Commit local trên nhánh `dot-3400-baseweb-bff-login-live` cho
parent kiểm chứng, hợp nhất và đẩy mã; worker không tự hợp nhất,
không tự đẩy, không xóa Web MVC.
