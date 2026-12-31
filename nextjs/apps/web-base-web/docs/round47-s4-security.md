# Vòng 47 slice S4 web-base-web — trần body JSON cho đường POST

Phạm vi duy nhất: `src/lib/json-body.ts` (mới), wiring ba đường
POST đọc JSON (`src/app/api/auth/login/route.ts`,
`src/app/api/doi-mat-khau/route.ts`, `src/lib/base-bff.ts`), test
mới `tests/unit/round47-s4-security.test.ts`, tài liệu này. Nền
V2.2 `00ea8cbcc`, nhánh `dot-r47-baseweb-s4-security`, worktree
riêng `~/workspace/wt-r47-baseweb-s4`. Không merge/push, không
HO71, không đăng nhập thật, không build nặng.

## 1. Planning

Rà toàn bộ mặt security của cổng theo bốn họ được giao:
security headers (`lib/security-headers.ts` vòng 40 S5 gắn ở
mọi nhánh middleware), CSRF (`lib/csrf.ts` vòng 29/30/39:
method ghi mọi path, GET phá trạng thái return-sso-home và
sso-adopt), redirect (`lib/safe-next.ts`, `lib/sso-home.ts`,
Location tương đối ở sso-adopt), input validation (mọi route
POST/GET trong `src/app/api`, sanitize/validator ở
`lib/base-actions.ts` + `lib/base-bff.ts`). Ba họ đầu đã
fail-closed và có test khóa qua nhiều vòng; defect thật còn
lại nằm ở input validation phía body.

## 2. Review (trước sửa)

Cả ba đường POST đọc JSON đều `await req.json()` không trần
kích thước: login (chưa xác thực), đổi mật khẩu, `/api/base`.
Next route handler không tự kẹp body như server action (mặc
định 1MB), nên một request JSON hàng trăm MB bị đệm + parse
nguyên khối trong tiến trình cổng — VM vận hành 8GB dùng
chung SQL/Redis/API, một request login chưa xác thực đủ ép bộ
nhớ mọi dịch vụ. Chuỗi username/mật khẩu khổng lồ còn đi
thẳng lên CheckPwd upstream vì schema login không có max;
sanitize `/api/base` kẹp từng chuỗi 200.000 ký tự và mảng 1000
phần tử nhưng chỉ chạy sau khi body đã đệm/parse xong, tổng
body vẫn vô hạn. Kiểm Origin CSRF không chặn được đường này:
client không phải browser tự khai Origin khớp Host là qua
cổng CSRF, và login vốn không cần phiên.

Quyết định trần theo payload thật của giao diện: auth
(login/đổi mật khẩu, hai chuỗi ngắn) 16KiB — vẫn dư hàng
nghìn ký tự cho mật khẩu dài bất thường, không thêm max vào
schema để không khóa mật khẩu legacy dài; `/api/base` 1MiB —
biểu mẫu danh mục vài KB, danh sách ủy quyền/vai trò bị kẹp
mảng 1000 phần tử nên payload hợp lệ lớn nhất chỉ vài chục
KB, 1MiB khớp mặc định server action của Next và dư một bậc
độ lớn. Logout không đọc body nên không cần trần; GET bị
giới hạn sẵn bởi trần header của Node.

## 3. Development

`lib/json-body.ts` — `readJsonBody(req, maxBytes)` fail-closed:

- Content-Length khai vượt trần: trả `too-large` ngay, không
  mở reader; Content-Length có mặt mà không phải số nguyên
  thập phân: `invalid` (header hỏng, không đoán).
- Content-Length khai nhỏ hơn thật hoặc chunked không khai:
  đếm byte theo stream, vượt trần giữa chừng là hủy nguồn
  (`reader.cancel`) — bộ nhớ đệm không vượt trần + một chunk.
- Body vắng/rỗng, UTF-8 hỏng (TextDecoder `fatal`), JSON
  hỏng: `invalid`, caller giữ nguyên thông điệp 400 cũ.
- `too-large` trả 413 tường minh "Dữ liệu gửi lên quá lớn",
  không echo kích thước client khai; login kèm no-store như
  mọi response auth, hai đường sau guard qua
  withSessionRefresh/reply như nhánh 400 cũ. Thứ tự guard
  không đổi: `/api/base` và đổi mật khẩu vẫn 401 trước khi
  đọc body.

## 4. Testing

Test mới 11/11 PASS: trần khai báo, JSON hợp lệ kể cả UTF-8
cắt giữa chunk, đúng trần qua/trần+1 chặn, Content-Length
vượt trần không mở reader, Content-Length khai nhỏ vẫn bị
trần stream chặn + hủy nguồn, năm dạng invalid, wiring ba
đường (login/base/đổi mật khẩu quá trần 413 không gọi
upstream mock, chưa phiên vẫn 401, JSON hỏng login vẫn 400)
và guard không còn `req.json()` không trần ở ba file wiring.
Hồi quy 72/72 PASS: CSRF vòng 29/30, security-headers vòng
40, safe-next dot-3415, base dot-3353, must-change vòng 28,
login trim vòng 45. Không build, không đăng nhập thật
(upstream mock hoàn toàn).

## 5. Review (sau sửa)

Đọc lại diff: chỉ thêm helper + ba điểm wiring, không đổi
nghiệp vụ/hợp đồng response ngoài nhánh 413 mới; thông điệp
tiếng Việt có dấu; residual ghi nhận: trần áp ở lớp BFF,
reverse proxy vận hành thật vẫn nên kẹp body ở tầng proxy
như lớp phòng thủ thứ hai, và GET query dài bất thường vẫn
dựa vào trần header Node (đủ cho keyword lọc danh mục).

## 6. Publishing

Chỉ commit trên nhánh `dot-r47-baseweb-s4-security`; parent
verify/merge/push và xóa nhánh sau gộp theo quy trình.
