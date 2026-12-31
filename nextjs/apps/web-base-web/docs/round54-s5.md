# Vòng 54 S5 — session/CSRF/logout hardening (web-base-web)

Nền: V2.2 `2aba93792`. Branch: `dot-r54-baseweb-s5`.
Phạm vi duy nhất: middleware và lib xác thực
(`src/middleware.ts`, `src/lib/csrf.ts`), kèm test khóa
`tests/unit/round54-s5-session.test.ts`. Không đổi kiến trúc
SSO, không merge/push (parent tích hợp).

## Quy trình

1. **Planning** — đọc middleware, `lib/csrf.ts`,
   `lib/session.ts`, route đăng nhập/đăng xuất/nhận phiên
   SSO/về trang chủ SSO và test khóa các vòng 29/30/39/48.
2. **Review** — senior tự duyệt: phiên BFF (ký HMAC, trượt
   30 phút, trần tuyệt đối 12 giờ, trần store, xoay id sau
   đổi mật khẩu), CSRF method ghi mọi path, cổng GET phá
   trạng thái và đăng xuất POST đều đã fail-closed ở các
   vòng trước; chỉ còn hai lỗ chuẩn hóa dưới đây có test đỏ.
3. **Development** — test đỏ trước (5/9 đỏ), sửa tối thiểu
   fail-closed, không đổi hợp đồng luồng hợp lệ.
4. **Testing** — targeted vòng 54: 9/9 xanh; hồi quy
   CSRF/session/middleware 13 tệp, 166/166 xanh;
   `tsc --noEmit` xanh. Không build, không đăng nhập thật,
   không gọi upstream.
5. **Review** — đọc lại diff, tiếng Việt có dấu, không echo
   header client khai vào response.
6. **Publishing** — chỉ commit branch slice, báo hash cho
   parent; không merge/push, không chạm HO71.

## Khuyết thật và cách sửa

### 1. Biến thể slash lặp lách cổng CSRF của GET phá trạng thái

Hai GET phá trạng thái của cổng là
`/api/auth/return-sso-home` (hủy phiên BFF, vòng 30 S1) và
`/api/auth/sso-adopt` (mint/đổi danh tính phiên, vòng 39
S3). Middleware so exact trên path đã giải mã phần trăm,
nhưng biến thể slash lặp `//api/auth/...` và
`/api//auth/...` không khớp exact nên bỏ qua kiểm
Sec-Fetch-Site, trong khi Next tự chuẩn hóa slash lặp và
gạch chéo ngược về route thật bằng redirect 308
(`normalizeRepeatedSlashes` ở base-server) và proxy cũng có
thể chuẩn hóa nội bộ về đúng handler. An toàn của đường
hủy/đổi phiên vì thế phụ thuộc vòng chuẩn hóa thứ hai có
qua lại middleware hay không.

Sửa: middleware chuẩn hóa path sau giải mã (gạch chéo ngược
thành gạch chéo xuôi, slash lặp thành một, đoạn chấm sau
giải mã qua bộ phân tích URL) trước khi so exact hai route
này. Biến thể chuẩn hóa về đúng hai route thì xét CSRF như
đường chuẩn; điều hướng cùng cổng tới biến thể vẫn qua như
cũ, img/điều hướng cross-site và same-site tới biến thể bị
403 kèm `Cache-Control: no-store` như đường chuẩn.

### 2. Dự phòng Origin/Referer của sso-adopt lỏng hơn checkSameOrigin

Khi browser cũ thiếu Sec-Fetch-Site, `checkSsoAdoptGet`
chỉ so hostname của Origin/Referer với host đích, không
xét userinfo và không xét Origin mang path/query/hash như
`checkSameOrigin` (vòng 29). Origin tự chế dạng
`http://ke-la@127.0.0.1:5208/duong-dan` vẫn qua cổng nhận
phiên dù Origin thật của browser là serialized origin,
không bao giờ mang userinfo/path. Kèm theo, host đích chỉ
bị loại khi chứa khoảng trắng/gạch chéo/@ nên
`127.0.0.1:abc`, `127.0.0.1:`, `:3538` hay `[::1]xyz` vẫn
cho hostname khớp ở đường adopt.

Sửa: dự phòng adopt xét userinfo ở cả Origin lẫn Referer
và Origin mang path/query/hash như `checkSameOrigin`
(Referer vẫn được mang path, khác cổng cùng hostname vẫn
là SSO hợp lệ, thiếu mọi header vẫn qua như điều hướng
trực tiếp). Host đích phải đúng dạng hostname/IP kèm cổng
số 1–65535 tùy chọn hoặc `[IPv6]` kèm cổng tùy chọn; ký tự
cấu trúc URL lạ trong hostname là header tự chế,
fail-closed. Host IPv6 đúng dạng và luồng SSO khác cổng
cùng hostname giữ nguyên.

## Kiểm chứng

- Test đỏ trước khi sửa: 5/9 đỏ đúng hai khuyết trên
  (slash lặp return-sso-home/sso-adopt, Origin userinfo/
  path, host đích hỏng dạng).
- Sau sửa: `round54-s5-session.test.ts` 9/9 xanh, gồm khóa
  đăng xuất POST cùng cổng qua và khác cổng cùng host bị
  chặn như cũ.
- Hồi quy 13 tệp CSRF/session/middleware (vòng 29/30/32/
  39/42/43/48/49/50/54, dot-517/3388/3395): 166/166 xanh.
- `tsc --noEmit -p tsconfig.json`: xanh.

## Residual

- Browser cũ không Sec-Fetch-Site và suppress Referer vẫn
  gọi được hai GET phá trạng thái như residual đã ghi ở
  vòng 30/39; browser hiện đại luôn gửi Sec-Fetch-Site.
- Đăng xuất vẫn chỉ hủy phiên BFF của cổng này; phiên SSO
  giữ nguyên theo kiến trúc SSO, về trang chủ SSO là đường
  riêng `return-sso-home`.
