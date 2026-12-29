# Registry chữ ký danh tính `identitySig` — web-base-web

- **Lập:** 2026-12-30, vòng 7 slice 5/6 dot-3386, từ V2.2 `9dc0a53f7`.
- **Cập nhật:** 2026-12-30, vòng 9 slice 1/6 dot-3394, từ V2.2
  `849ed8402`.
- **Trạng thái: ĐÃ KÝ Ở MÃ NGUỒN, SẴN SÀNG LIVE, CHƯA LIVE.**
  Các slice ký vòng 7 đã merge vào V2.2: ký envelope và
  `GetToken` (dot-3382, `src/lib/identity-sig.ts`), cắt chữ ký
  giả của trình duyệt (dot-3383), secret phiên và rotation
  (dot-3384), khóa envelope ngoài HOSP.API (dot-3385) và tài
  liệu này (dot-3386). Dot-3394 khóa thêm bằng kiểm thử mô
  phỏng verifier backend: envelope ký đúng qua, probe âm
  (không ký, chữ ký giả, chữ ký của action khác, sửa payload,
  phát lại nonce, `GetToken` không ký) bị từ chối
  `IDENTITY_SIG_INVALID`, và tập đường gọi HOSP.API trong `src`
  chỉ còn `src/lib/base-api.ts` (caller mới ngoài registry làm
  kiểm thử đỏ). Đây là sẵn sàng ở mức mã nguồn, **không** phải
  PASS live và không nâng bất kỳ mục nào lên PASS live: chỉ khi
  đã triển khai, đặt biến môi trường hai phía và có bằng chứng
  kiểm tra trực tiếp đợt L1 (probe âm trên máy chủ thật bị từ
  chối, luồng thật qua, desktop + mobile, phiên không hết hạn
  sớm) mới được ghi PASS live vào `docs/review100-matrix.md`.
- **Phạm vi:** mọi đường gọi từ BFF web-base-web tới HOSP.API
  (cổng 5333, biến `HOSP_API_URL`). Đường tới BaseAPI, WebAPI.Manage
  và AuthCenter nằm ngoài phạm vi ký này, lý do ghi ở mục residual.
- **Tiền lệ:** web-base-hosp đã ký cùng hợp đồng này
  (`nextjs/apps/web-base-hosp/docs/identity-sig-registry.md`,
  backend `IdentitySigVerifier`); vòng 7 đưa web-base-web vào cùng
  hợp đồng để bật kiểm chứng phía máy chủ mà không làm hỏng cổng này.

## Đường BFF → HOSP.API phải ký

| Đường | Caller phía BFF | Ký đích của vòng 7 | Phía máy chủ kiểm chứng |
| --- | --- | --- | --- |
| `POST /api/Base/<Controller>_<Action>` | `src/lib/base-api.ts` `callBase`, qua điều phối `src/lib/base-bff.ts`, tra cứu mã `src/lib/code-lookups-server.ts` và biểu đồ lượt khám `src/lib/visit-num.ts` | Token dịch vụ + `identitySig` HMAC-SHA256 ràng TokenType `base.api`, tên action đích, `userCode`/`userName` của phiên thật, `OrganizeId`, `Timestamp` giờ Việt Nam trong cửa sổ ±5 phút, `identityNonce` 128-bit và SHA-256 của payload hiệu lực | `BaseController.Run` kiểm chứng trước khi chạy action; sai hoặc thiếu chữ ký khi đã bật biến môi trường phía máy chủ thì trả `IDENTITY_SIG_INVALID`, không chạm cơ sở dữ liệu |
| `POST /api/Auth/GetToken` | `src/lib/base-api.ts` `getBaseToken` | Credential tài khoản dịch vụ qua biến `SVC_NEXTJS_*` (BFF tự băm MD5 lúc gọi) + `bffSig` HMAC ràng TokenType, tài khoản, `Timestamp`, `bffNonce` và SHA-256 của mật khẩu đã băm MD5; token chỉ giữ trong bộ nhớ máy chủ, không trả về trình duyệt | `AuthController.GetToken` kiểm chứng `bffSig` trước khi kiểm tra credential; sai hoặc thiếu thì `IDENTITY_SIG_INVALID`, không cấp token |

Điều kiện kèm theo để chữ ký có ý nghĩa, các slice ký vòng 7 phải
đáp ứng và kiểm thử phải khóa:

- Danh tính trong envelope chỉ lấy từ phiên đã kiểm chứng phía máy
  chủ; payload từ trình duyệt không ghi đè được trường envelope,
  danh tính, `identitySig` hay `identityNonce` (trình duyệt gửi kèm
  các trường này phải bị loại bỏ trước khi ký, kể cả biến thể
  hoa-thường).
- Mỗi lần thử lại do lỗi mạng, HTTP 5xx, JSON hỏng hoặc token hết
  hạn phải dựng envelope và nonce mới; gửi lại cùng nonce sẽ bị
  phía máy chủ chặn như phát lại (replay), nên không được thử lại
  nguyên văn một thân yêu cầu đã ký.
- Lỗi `IDENTITY_SIG_INVALID` không được thử lại như token hết hạn.
- Thiếu hoặc sai cấu hình secret ở production thì BFF phải đóng
  thất bại (fail-closed) trước khi xin token hay gọi upstream,
  không lùi về secret mặc định dành cho phát triển.

## Domain chữ ký

- Domain phía máy chủ hiện đang kiểm chứng, dùng chung cho mọi
  caller của `BaseController`: `ohis-next-identity:base-hosp:v2`
  cho `identitySig` và `ohis-next-gettoken:base-hosp:v1` cho
  `bffSig` của `GetToken` (hằng số trong `IdentitySigVerifier`).
  Tên domain còn mang tên cổng đầu tiên áp dụng; đó là chuỗi hợp
  đồng, không phải khẳng định danh tính của cổng gọi.
- **Đã chốt (dot-3394):** slice ký của web-base-web ký đúng hai
  domain chung trên (`IDENTITY_SIG_DOMAIN` và
  `GET_TOKEN_SIG_DOMAIN` trong `src/lib/identity-sig.ts`),
  không sửa `IdentitySigVerifier` và không tạo domain riêng.
  Kiểm thử dot-3394 đọc hằng số domain trong mã nguồn BFF,
  trong `IdentitySigVerifier.cs` phía máy chủ và trong tài liệu
  này, ba nơi lệch nhau là kiểm thử đỏ. Ký một domain mà máy
  chủ không biết rồi bật kiểm chứng sẽ làm mọi yêu cầu nhận
  `IDENTITY_SIG_INVALID`, nên đổi domain trong tương lai phải
  sửa verifier chấp nhận domain mới **trước** khi bật biến môi trường kiểm
  chứng phía máy chủ.
- Nonce được phía máy chủ tiêu thụ một lần trong cửa sổ ±5 phút
  (kho Redis khi đã cấu hình, khóa băm của nonce, không giữ nonce
  thô); phát lại cùng envelope sang instance khác cũng bị chặn khi
  kho Redis dùng chung đã cấu hình. Production có secret mà không
  có kho nonce Redis thì phía máy chủ từ chối, nên triển khai
  production phải chứng minh biến Redis có mặt (chỉ tên biến,
  không ghi giá trị).

## Biến môi trường cần đặt ở staging và production

Chỉ ghi **tên biến**, tuyệt đối không ghi giá trị secret, credential
hay token vào repo, tài liệu, nhật ký hoặc báo cáo. Giá trị sinh và
giữ trong kho secret của môi trường triển khai.

Phía BFF web-base-web (chỉ env máy chủ, không lộ ra trình duyệt):

- `BFF_SESSION_SECRET`: secret ký hiện tại, cắt khoảng trắng hai
  đầu, dài tối thiểu 32 ký tự, cùng giá trị với phía HOSP.API;
  production thiếu hoặc ngắn hơn mức tối thiểu là lỗi cấu hình đóng
  thất bại, không dùng giá trị mặc định phát triển.
- `BFF_SESSION_SECRET_PREVIOUS`: chỉ đặt trong cửa sổ rotation
  (mục dưới), hợp lệ khi dài tối thiểu 32 ký tự và khác secret hiện
  tại; đặt mà hỏng, trùng hiện tại hoặc thiếu hiện tại hợp lệ là
  lỗi cấu hình đóng thất bại, không âm thầm bỏ qua.
- `HOSP_API_URL`, `SVC_NEXTJS_ACCOUNT`, `SVC_NEXTJS_PASSWORD`:
  địa chỉ HOSP.API và credential tài khoản dịch vụ cho `GetToken`.
- Các biến của đường chưa ký vẫn cần như hiện tại:
  `BASE_API_URL`, `BASE_API_APP_ID`, `MANAGE_API_URL`,
  `AUTHCENTER_URL`, `SSO_URL`, `REDIS_URL`, `REDIS_PASSWORD`.

Phía HOSP.API (tiến trình cổng 5333):

- `BFF_SESSION_SECRET`: cùng giá trị với phía BFF. Chưa đặt ở môi
  trường ngoài production thì phía máy chủ ở chế độ staged legacy
  (chưa kiểm chứng, tương thích giai đoạn chuyển đổi); production
  thiếu secret thì đóng thất bại mọi đường đã ký. Đặt mà ngắn hơn
  32 ký tự thì từ chối hết.
- `BFF_SESSION_SECRET_PREVIOUS`: cùng quy tắc cửa sổ rotation như
  phía BFF.
- `IDENTITY_NONCE_REDIS_CONNECTION` hoặc
  `RedisConfig__Connection`: kết nối Redis cho kho nonce; sentinel
  tắt tường minh chỉ dành cho phát triển/kiểm thử, không dùng ở
  production.

Thứ tự bật ở staging rồi production: triển khai BFF ký trước
(phía máy chủ chưa đặt secret thì bỏ qua trường chữ ký lạ, an toàn
khi triển khai trước), kiểm tra luồng thật còn qua, rồi mới đặt
`BFF_SESSION_SECRET` phía HOSP.API để bật kiểm chứng đồng loạt cho
`Base` và `GetToken`. Trước khi bật phải rà mọi caller đang chạy
của `BaseController`: caller nào chưa ký sẽ nhận
`IDENTITY_SIG_INVALID` ngay ở `GetToken` — hiện residual đã biết là
web-sett chưa ký (đường đổi mật khẩu cá nhân trên cùng
`BaseController`), nên chỉ bật khi cổng đó đang dừng hoặc đã ký,
không bật rồi mới xử lý.

## Rotation secret (đổi secret định kỳ, tối đa 90 ngày)

Quy trình ba pha, theo tiền lệ đã diễn tập ở web-base-hosp; secret
mới sinh trong kho secret, không ghi giá trị vào bất kỳ đâu:

1. **Pha chuẩn bị:** giữ secret hiện tại là secret cũ ở cả BFF và
   HOSP.API, **không** đặt `*_PREVIOUS` ở pha này (đặt
   `*_PREVIOUS` trùng hiện tại bị mã nguồn từ chối đóng thất bại;
   đặt trước secret mới vào `*_PREVIOUS` sẽ để lại secret thứ hai
   thường trực nếu hủy rotation giữa chừng). Sinh secret mới trong
   kho secret, lên lịch ngoài giờ cao điểm, kiểm tra luồng thật còn
   qua và cookie phiên cũ còn sống.
2. **Pha chuyển:** hiện tại là secret mới, `*_PREVIOUS` là secret
   cũ, thứ tự phía kiểm chứng trước, phía ký sau — HOSP.API trước,
   BFF sau, để phía kiểm chứng chấp nhận cả hai trước khi phía ký
   bắt đầu ký secret mới. Envelope ký secret cũ còn trong cửa sổ
   ±5 phút vẫn qua nhờ `*_PREVIOUS`. Cookie phiên ký bằng cùng
   `BFF_SESSION_SECRET` hiện tại không có cửa sổ `*_PREVIOUS`, nên
   đổi secret làm cookie cũ mất hiệu lực và người dùng đăng nhập
   lại — đây là hành vi đúng, cần thông báo trước.
3. **Pha đóng:** sau khi mọi instance đã ở secret mới và qua ít
   nhất 15 phút từ pha chuyển, gỡ `*_PREVIOUS` ở mọi nơi và khởi
   động lại hoặc triển khai lại; hoàn tất trong vòng 24 giờ, không
   để `*_PREVIOUS` sống lâu thành secret thứ hai thường trực.

Rollback về pha chuẩn bị: hiện tại là secret cũ, gỡ `*_PREVIOUS`,
thứ tự phía ký trước, phía kiểm chứng sau — BFF trước, HOSP.API
sau. Nghi lộ secret: bỏ qua pha chuẩn bị, đổi thẳng secret hiện
tại và gỡ `*_PREVIOUS` ngay, chấp nhận envelope đang bay bị từ
chối và người dùng đăng nhập lại; ghi sự kiện và thời gian vào báo
cáo, không ghi giá trị. Credential tài khoản dịch vụ
`SVC_NEXTJS_*` không thuộc cửa sổ rotation này; đổi credential
song song vẫn là residual vận hành riêng.

## Residual: BaseAPI và Manage chưa ký, và lý do

- **BaseAPI (cổng 7001, `src/lib/baseapi.ts`):** đường đăng nhập
  `CheckPwd`, dựng phiên, menu, tổ chức, khoa và người dùng. Hệ này
  xác thực bằng cơ chế riêng của nó (credential người dùng khi đăng
  nhập, token dịch vụ và phạm vi tổ chức cho các đường còn lại) và
  không có phía kiểm chứng `identitySig` nào trong mã nguồn hiện
  tại; tự ký thêm ở BFF mà máy chủ không kiểm chứng chỉ tạo cảm
  giác an toàn giả. Ký đường này cần sửa cả phía BaseAPI và mọi
  caller của nó, thuộc vòng riêng ngoài vòng 7, không làm nửa vời
  trong slice tài liệu.
- **WebAPI.Manage (cổng 8016, `src/lib/manage-api.ts`) và
  AuthCenter (cổng 8015):** danh mục thuốc và thu phí chỉ đọc, xác
  thực bằng JWT ứng dụng `His.NextJS` xin từ AuthCenter, envelope
  `RequestBus` không mang danh tính người dùng; không có phía kiểm
  chứng chữ ký danh tính, và token ứng dụng đã là biên xác thực của
  đường này. Residual chấp nhận có ghi rõ: rò token ứng dụng vẫn
  đọc được danh mục trung tâm trong thời hạn token, bù bằng việc
  token chỉ giữ trong bộ nhớ máy chủ, không trả về trình duyệt,
  không ghi nhật ký, và đường này không ghi dữ liệu. Nâng cấp ký
  cho Manage cần hợp đồng phía máy chủ của hệ đó, ngoài vòng 7.
- **SSO và Redis phiên:** nhận phiên SSO qua Redis dùng chung, xác
  thực bằng khóa phiên của hệ SSO, không thuộc registry này.
- **Kiểm tra sức khỏe:** `GET /api/health` là liveness hằng số
  không chạm phụ thuộc và không lộ chi tiết; trạng thái kết nối chỉ
  khẳng định tới được upstream, không khẳng định nghiệp vụ hay
  token đúng. Không ký health, vì ký sẽ biến liveness thành phụ
  thuộc cấu hình xác thực đúng lúc cần nó nhất, mà không bảo vệ dữ
  liệu nào.

## Điều kiện đóng vòng 7, sẵn sàng live và bằng chứng live còn thiếu

Vòng 7 chỉ đóng khi đủ, và tài liệu này không thay thế bằng chứng:

1. ~~Các slice ký vòng 7 đã merge, domain trong mã nguồn khớp
   mục domain ở trên, kiểm thử khóa tập đường gọi đã đăng ký~~
   — **đã đạt ở mức mã nguồn** (dot-3382 đến dot-3386 merge vào
   V2.2, dot-3394 khóa domain ba nơi và tập đường gọi). Còn lại
   là bằng chứng live ở các mục dưới, chưa đạt.
2. Triển khai staging với biến môi trường theo mục trên (chỉ xác
   nhận tên biến có mặt, không in giá trị), rà caller chưa ký của
   `BaseController` trước khi bật kiểm chứng phía máy chủ.
3. Probe âm không chạm cơ sở dữ liệu: envelope không ký, chữ ký
   giả, chữ ký của action khác, phát lại cùng envelope và
   `GetToken` không ký đều bị từ chối `IDENTITY_SIG_INVALID`;
   đăng nhập demo tối đa một lần mỗi cổng với hash đã kiểm tra,
   sai một lần là dừng.
4. Luồng thật qua desktop và mobile theo kế hoạch kiểm tra trực
   tiếp 112 mục trong `docs/review100-matrix.md`, số lần ghi bằng
   0 ngoài hàng giả đánh dấu rõ và đảo ngược được, phiên không hết
   hạn sớm, ảnh chụp sau đăng nhập.
5. Diễn tập rotation ba pha trên staging và lịch rotation tối đa
   90 ngày đã đặt; thiếu pha nào ghi PARTIAL kèm pha thiếu, không
   tự nâng PASS live.
