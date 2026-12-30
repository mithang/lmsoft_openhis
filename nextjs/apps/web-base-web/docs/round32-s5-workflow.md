# Vòng 32 S5 web-base-web — xoay id phiên sau tự đổi mật khẩu

Nền: V2.2 `1724b0198`. Branch slice: `dot-r32-baseweb-s5-session`
(worktree `../wt-r32-s5`). Phạm vi residual vòng 30, chọn phần chứng
minh được bằng test: **xoay session id sau tự đổi mật khẩu thành
công**, kèm `Cache-Control: no-store` tường minh cho response xác
thực chưa qua `withSessionRefresh` trong các file slice chạm
(middleware 401, guard `/api/base` 401). Không đăng nhập thật,
không build Next, không POST thật; upstream giả lập hoàn toàn.

## 1. Planning

- Rà `src/lib/session.ts`, `src/lib/must-change-password.ts`,
  `src/app/api/doi-mat-khau/route.ts`, dispatch `/api/base`
  (`src/lib/base-bff.ts`), `src/middleware.ts`, đối chiếu vòng
  27–31 S5 (no-store, trần tuyệt đối 12 giờ, sso-adopt đối chiếu
  danh tính) và vòng 28 S2 (MustChangePassword).
- Lỗ hổng: đổi mật khẩu xong chỉ xóa cờ tại chỗ trên chính id phiên
  cũ (`updateSessionOperator`), response qua `withSessionRefresh`
  theo cookie cũ nên thường không phát cookie mới (throttle 60
  giây). Id đã lộ trong lúc dùng mật khẩu tạm (log/cache/máy dùng
  chung) sống tiếp theo trượt 30 phút/trần 12 giờ sau khi mật khẩu
  đã đổi — đúng lúc lẽ ra phải cắt.
- Cả hai đường tự đổi mật khẩu đều phải xoay: `POST
  /api/doi-mat-khau` (UI chính) và action
  `User_SubmitPersonalPassword` qua dispatch `/api/base` (đường
  exempt của phiên hạn chế) — chỉ sửa một đường là cửa sau giữ id
  cũ sống.
- Auth route (`login/logout/session/sso-adopt/return-sso-home`) đã
  có no-store từ vòng 27; phần còn thiếu trong phạm vi slice là
  401 của middleware và guard `/api/base`.

## 2. Review (senior tự duyệt)

- Xoay tại store, không mint phiên mới qua `createSession`: giữ
  nguyên mốc mint nên trần tuyệt đối 12 giờ không bị gia hạn lén
  qua mỗi lần đổi mật khẩu; idle trượt như `getSession`.
- Id cũ bị xóa và id mới được ghi trong cùng thao tác đồng bộ —
  không cửa sổ hai id cùng sống. Request song song còn cầm cookie
  cũ sẽ 401: đánh đổi chấp nhận được của xoay phiên bảo mật,
  client nhận cookie mới ngay trong response đổi mật khẩu.
- Fail-closed: phiên chết trong lúc chờ upstream (mật khẩu đã đổi
  thật ở DB) thì không báo thành công trên phiên không còn sống —
  401 + xóa cookie + thông điệp "Mật khẩu đã đổi nhưng phiên đăng
  nhập đã hết hạn. Vui lòng đăng nhập lại bằng mật khẩu mới.",
  `mustChangePassword: false`. Không hồi sinh phiên.
- Không phá MustChangePassword (cờ xóa trên operator của id mới,
  cờ SSO Redis vẫn xóa CAS như cũ, action khác của phiên hạn chế
  vẫn 403), CSRF (middleware same-origin giữ nguyên, chỉ thêm
  header vào 401 sẵn có), sso-adopt (không chạm; phiên mint từ SSO
  đổi mật khẩu cũng xoay như phiên trực tiếp).
- Validate/upstream lỗi: không xoay, phiên cũ + cờ giữ nguyên.

## 3. Development

- Test đỏ trước: `tests/unit/round32-s5-session.test.ts` (12 test)
  — trước sửa 9 đỏ / 3 xanh (3 xanh là hồi quy sẵn có: upstream
  lỗi, validate hỏng, 403 phiên hạn chế).
- `src/lib/session.ts`: thêm `rotateSessionId(presentedId,
  operator?)` — resolve giá trị trình kèm (kể cả cookie ký HMAC,
  signed-only giữ nguyên), operator trắng danh tính -> `null`
  không đụng phiên cũ, id lạ/hết hạn/chữ ký sai -> `null` không
  hồi sinh. Tách `hasOperatorIdentity` dùng chung với
  `createSession`.
- `src/lib/must-change-password.ts`: `clearMustChangeSession` nay
  xoay id và trả `{id, expiresAt} | null` (trước trả boolean);
  xoay không được thì hủy id trình kèm; thêm hằng thông điệp
  đăng nhập lại.
- `src/app/api/doi-mat-khau/route.ts` + `src/lib/base-bff.ts`:
  nhánh thành công phát `Set-Cookie` id mới + no-store tường minh,
  không qua `withSessionRefresh` theo cookie cũ đã chết; nhánh
  xoay không được trả 401 fail-closed như mục 2. Guard 401 của
  `/api/base` thêm no-store.
- `src/middleware.ts`: 401 API không cookie thêm no-store.
- `tests/unit/dot-r28-s2-mustchange.test.ts`: hai khẳng định "cờ
  xóa trên id cũ" cập nhật theo hành vi mới (id cũ chết, cờ xóa
  trên id mới trong Set-Cookie) — thay đổi hành vi có chủ đích của
  vòng này, ghi rõ tại chỗ.

## 4. Testing

- Targeted: `round32-s5-session` 12/12 xanh (xoay cả hai đường,
  phiên thường không cờ cũng xoay, upstream/validate lỗi không
  xoay, phiên chết giữa chừng 401 + xóa cookie, trần 12 giờ không
  gia hạn, cookie ký HMAC signed-only, middleware/guard 401
  no-store).
- Hồi quy session/security/middleware/CSRF/sso/must-change: 23
  file, 315/315 xanh (gồm vòng 14/18/19/20/24/27/29/30/31,
  dot-221/285/517/540, dot-3352/3382/3384/3388/3395, sso-adopt).
- `tsc --noEmit -p tsconfig.json`: exit 0.
- Không login thật/build Next/POST thật; `node_modules` symlink
  từ cây chính, không commit symlink/`.env.local`, không in secret
  (khóa trong test ký cookie là giá trị kiểm thử tự chế).

## 5. Review (đọc lại diff)

- Tiếng Việt hiển thị có dấu đầy đủ; thông điệp mới có dấu.
- Response thành công không còn qua `withSessionRefresh` theo
  cookie cũ ở cả hai đường đổi mật khẩu; nhánh lỗi/validate giữ
  nguyên đường cũ khi phiên còn sống.
- `updateSessionOperator` không còn caller trong `src` (chỉ test) —
  giữ làm helper cập nhật operator không kèm sự kiện bảo mật,
  chú thích đã cập nhật, không xóa để tránh vỡ hợp đồng test cũ.

## 6. Publishing

- Chỉ commit branch slice `dot-r32-baseweb-s5-session`, không
  merge/push (parent tích hợp), không chạm HO71.

## Residual

- Phiên BFF khác của cùng tài khoản (thiết bị/trình duyệt khác)
  chưa bị thu hồi khi đổi mật khẩu — store chưa có chỉ mục theo
  người dùng; cần quyết định sản phẩm (đăng xuất mọi thiết bị hay
  không) trước khi làm.
- Token phiên SSO .NET (Redis) không xoay theo: cookie SSO còn
  sống vẫn adopt được phiên BFF mới sau đổi mật khẩu; muốn cắt cả
  SSO phải đổi hợp đồng phía SSO, ngoài phạm vi slice.
- 401 guard của các route dữ liệu riêng lẻ (menu, danh-muc/*,
  visit-num, connection-status...) chưa có no-store tường minh —
  ngoài file slice này để tránh chồng slice song song; response
  sau guard của chúng đã no-store qua `withSessionRefresh` từ
  vòng 30, còn lại là thân 401 không chứa dữ liệu.
- Chưa kiểm chứng live (đăng nhập thật/đổi mật khẩu thật) theo
  giới hạn slice; parent kiểm khi tích hợp.
