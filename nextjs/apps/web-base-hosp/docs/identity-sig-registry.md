# Registry đường BFF → HOSP.API 5333 và chữ ký identity (X-04/X-09)

Cập nhật dot-2890 (review158 slice4), sau backend verify
`identitySig` HMAC v2 dot-2866 + ký suppliers/notice dot-2875 +
khóa registry dot-2882. Dot-2890 chốt hai residual vận hành của
dot-2882: dual-secret window khi rotation secret và nonce
dedupe Redis multi-instance (mục audit dot-2890 dưới).
Phạm vi: mọi đường gọi từ BFF
web-base-hosp (và browser theo chỉ dẫn BFF) tới HOSP.API 5333.
Đường tới BaseAPI 7001 / WebAPI.Manage 8016 / AuthCenter 8015 /
Sett.API 7002 không thuộc registry này (xác thực bằng JWT/token
riêng của từng hệ, không mang identity envelope Base).

## Nguyên tắc chung

- Secret ký: `BFF_SESSION_SECRET` phía BFF (chỉ env server,
  trim, ≥32 ký tự, không dùng mặc định dev ở bất kỳ môi trường
  nào — dot-2801/2822). Production thiếu/không đủ điều kiện:
  BFF fail-closed trước token/fetch (`IDENTITY_CONFIG` ở
  dispatch/negotiate, lỗi cấu hình ở caller trực tiếp) và
  launcher từ chối khởi động (dot-2807/2813).
- Backend HOSP.API đọc cùng giá trị qua env `BFF_SESSION_SECRET`
  của tiến trình 5333 (trim, ≥32; đặt mà ngắn = từ chối hết).
  Chưa đặt + non-production = staged legacy (tương thích
  staging); Production thiếu secret = fail-closed mọi đường ký.
  Từ chối trả envelope FAIL `sub_code=IDENTITY_SIG_INVALID`
  (BFF không retry như `TOKEN_IS_EXPIRED`).
- Chữ ký v2: HMAC-SHA256 domain `ohis-next-identity:base-hosp:v2`,
  ràng TokenType `base.api` + action đích + userCode/userName
  phiên thật + OrganizeId + Timestamp ICT ±5 phút + nonce
  128-bit (backend dedupe trong cửa sổ) + SHA-256 payload hiệu
  lực. Envelope đã ký không retry transport cùng nonce:
  suppliers/notice client ký `maxRetries: 0`; Base `postBase`
  retry transport (mạng/5xx/JSON hỏng) dựng envelope/nonce mới
  mỗi attempt qua body factory (dot-2882 — trước đó retry gửi
  lại cùng nonce, attempt đầu đã tiêu nonce ở backend thì
  retry hợp lệ bị dedupe replay từ chối). Retry token-hết-hạn
  cũng dựng envelope mới. GetToken unsigned không nonce, giữ
  retry như cũ.
- Giá trị secret không ghi vào repo/docs/log/report. Rotation
  dual-secret window (dot-2890): signer chỉ ký secret hiện tại
  `BFF_SESSION_SECRET`; verifier (BFF `verifyIdentitySignature`/
  `verifyNoticeHubTicket`, backend `IdentitySigVerifier`,
  `NoticeHub`) chấp nhận hiện tại + `BFF_SESSION_SECRET_PREVIOUS`
  (backend/BFF) / `NOTICE_HUB_TICKET_SECRET_PREVIOUS` (hub) hợp
  lệ — trim, ≥32, khác hiện tại. `*_PREVIOUS` đặt mà hỏng/trùng
  hiện tại/thiếu hiện tại hợp lệ là lỗi cấu hình fail-closed
  (verifier từ chối hết, production BFF chặn trước upstream),
  không âm thầm bỏ qua. Không có env `*_OLD/*_NEXT` nào — khóa
  bằng test dot-2890 (thay khóa "chưa dual-secret" dot-2882).
  Quy trình 3 pha ở mục audit dot-2890.

## Bảng đường gọi

| Đường | Caller BFF | Xác thực / ký | Backend verify |
| --- | --- | --- | --- |
| `POST /api/Base/<Action>` (282 action, gồm print/export như `Staff_OutpatientExport` và các action xuất file qua dispatch `/api/base`; caller trực tiếp `doi-mat-khau`, `visit-num`) | `lib/base-api.ts` `callBase` | svc token + `identitySig` v2, action = tên action Base | `BaseController.Run` verify trước `CommonExecute`/seed (dot-2866) |
| `POST /api/MedicineSupplier/Query` | `lib/hosp-api.ts` `getSuppliers` qua `GET /api/hosp/suppliers` | svc token + `identitySig` v2, action ràng `MedicineSupplier.Query`, identity phiên (dot-2875) | `MedicineSupplierController.Query` verify trước `CommonExecute`/DB, OrganizeId khớp envelope |
| `POST /api/notice/sendNoticeToUser` | `lib/hosp-api.ts` `sendNoticeToUser` qua `POST /api/hosp/notice` | svc token + `identitySig` v2, action ràng `notice.sendNoticeToUser`, identity = người gửi canonical của phiên; `orgid`/`user`/`message`/`msgid` trong payload hash (dot-2875) | `NoticeController.SendNoticeToUser` verify trước `CommonExecute`/hub; verified thì `notice.orgid` phải khớp OrganizeId đã ký |
| `POST /api/Auth/GetToken` | `lib/base-api.ts` `getBaseToken`, `lib/hosp-api.ts` `getHospToken` | **Unsigned có lý do**: đây là đường cấp token bằng credential tài khoản dịch vụ (`SVC_NEXTJS_*`, MD5 phía BFF), không có identity người dùng để ký. Credential sai bị backend từ chối; token GUID giữ trong bộ nhớ server, không trả browser | Kiểm tra credential thật qua BaseAPI CheckPwd |
| `POST /signalr/negotiate?user&orgid&appid` | `POST /api/thong-bao` (BFF) | **Unsigned ở bước negotiate (residual)**: identity phiên trong query, BFF chặn production thiếu secret trước upstream và không theo redirect; BFF mint `hubTicket` HMAC (TTL 120s, ràng orgId+user+appId+exp) trả kèm connectionToken | Negotiate của SignalR không kiểm ticket; ticket được kiểm ở `NoticeHub.OnConnected` khi env `NOTICE_HUB_TICKET_SECRET` đặt (cùng giá trị `BFF_SESSION_SECRET`, ≥32; đặt mà ngắn từ chối hết — dot-2833). Ai biết identity vẫn xin được connectionToken ở negotiate nhưng không nối hub được khi ticket bật. Ràng ticket ngay ở negotiate cần backend auth riêng — residual |
| WebSocket `/signalr?id=…&user&orgid&appid&hubTicket` | Browser theo `lib/notice-realtime.ts` | `hubTicket` ký như trên; production thiếu secret BFF không cấp negotiate | `NoticeHub` verify ticket + identity canonical khi `NOTICE_HUB_TICKET_SECRET` đặt; chưa đặt = staged legacy |
| `GET {HOSP_API_URL}/` (health probe) | `GET /api/connection-status` → `lib/health-probe.ts` | Unsigned, không identity, không dữ liệu: chỉ chứng minh tiến trình trả lời HTTP, sau guard phiên BFF | Không áp dụng |
| Print biểu mẫu/BHYT XML mẫu (`/api/print/*`) | Render HTML/XML local trong BFF sau guard phiên | Không gọi 5333 | Không áp dụng. Print/export dữ liệu thật đi qua action Base đã ký ở dòng đầu |

Không còn đường nghiệp vụ BFF → 5333 unsigned nào ngoài
`Auth/GetToken` (cấp token) và `signalr/negotiate` (residual
trên). Controller HOSP.API khác (`Ward/UpdateBedOccupy`,
`MedicineStorageIOMode/Query`, các controller scaffold
`Medicine`/`Items`/`ChargeCategory`/`MedicineFormulation`,
`Auth/GetTokenbyProxy`, `notice/getmsg` đã tắt 410) hiện không
có caller BFF web-base-hosp; thêm caller mới phải ký theo
registry này trước khi dùng.

## Audit dot-2882 (review157): tập đóng khóa bằng test quét máy

`tests/unit/dot2882-basehosp-review157-x04x09-registry-lock.test.ts`
quét toàn `src/` + `Controllers/` của HOSP.API và khóa đúng
tập đã đăng ký — thêm call site/route mới ngoài registry là
test đỏ, không lén mở đường unsigned:

- `hospApiUrl()` chỉ ở `lib/base-api.ts`, `lib/hosp-api.ts`,
  `app/api/thong-bao/route.ts` (negotiate) + định nghĩa
  `lib/env.ts`; `process.env.HOSP_API_URL` trực tiếp chỉ ở
  `app/api/connection-status/route.ts` (health probe).
- Path upstream literal của hai client 5333 đúng tập đóng:
  base-api = `Auth/GetToken` + `/api/Base/${action}` (ký);
  hosp-api = `Auth/GetToken` + `MedicineSupplier/Query` +
  `notice/sendNoticeToUser` (ký, client ký `maxRetries: 0`,
  client GetToken unsigned `maxRetries: 1`).
- Route controller backend đúng 10 họ `api/Auth|Base|
  ChargeCategory|Items|Medicine|MedicineFormulation|
  MedicineStorageIOMode|MedicineSupplier|Ward|notice`;
  verify identitySig chỉ ở 3 họ đã ký (Base gọi thẳng
  `IdentitySigVerifier.Verify`, MedicineSupplier/notice qua
  helper `VerifyIdentitySig`), 7 họ còn lại chưa verify và
  không có caller web-base-hosp (trừ Auth/GetToken ở dòng
  unsigned có lý do).
- Negotiate: query chỉ `user/orgid/appid`, không `hubticket`;
  ticket mint sau negotiate thành công; production thiếu
  secret chặn trước upstream; `NoticeHub` verify ticket ở
  `OnConnected` khi `NOTICE_HUB_TICKET_SECRET` đặt.
- Hành vi: retry transport Base 5xx → thành công mang
  envelope/nonce mới, cả hai envelope verify đúng action;
  body GetToken đúng 4 khóa `Account/Password/TokenType/
  Timestamp`, không identity/sig.
- Quyết định senior dot-2882: không ký tiếp GetToken/negotiate
  trong slice này. GetToken là bootstrap cấp token bằng
  credential dịch vụ (không identity người dùng; ký bằng cùng
  secret chỉ thêm chứng minh sở hữu secret, đổi lại phải sửa
  cả hai caller + `AuthController` và làm web-base-web/web-sett
  chưa ký gãy ngay ở bước xin token khi bật secret backend —
  cùng cổng rollout với Base, thuộc vòng ký của các portal đó).
  Ràng ticket ở negotiate cần sửa `thong-bao` route (mint
  trước + gửi kèm) + middleware backend trước SignalR
  negotiate, ngoài phạm vi disjoint của slice; residual giữ
  nguyên như bảng trên, không tuyên bố đã đóng.

## Audit dot-2890 (review158): rotation dual-secret + nonce Redis

Quyết định senior dot-2890 (thay hai residual rotation/nonce
dot-2882; các residual còn lại giữ nguyên):

- **Quy trình rotation ≤90 ngày, 3 pha** (secret mới sinh trong
  secret store, không ghi giá trị vào repo/log/report):
  1. Pha chuẩn bị: đặt `BFF_SESSION_SECRET_PREVIOUS` = secret
     đang dùng ở mọi verifier (BFF web-base-hosp + HOSP.API
     5333) và `NOTICE_HUB_TICKET_SECRET_PREVIOUS` = cùng giá trị
     ở 5333, giữ secret hiện tại cũ; restart/redeploy các tiến
     trình để env có hiệu lực, kiểm tra luồng thật còn qua.
  2. Pha chuyển: đổi secret hiện tại sang giá trị mới đồng bộ
     BFF (`BFF_SESSION_SECRET`) + 5333 (`BFF_SESSION_SECRET` +
     `NOTICE_HUB_TICKET_SECRET`), giữ nguyên `*_PREVIOUS` = cũ;
     restart/redeploy. Envelope/ticket ký secret cũ đang bay
     (tối đa ±5 phút/120s) vẫn verify qua PREVIOUS, envelope/
     ticket mới ký secret mới — không còn cửa sổ lệch pha bị
     từ chối như rotation đơn-secret dot-2882.
  3. Pha đóng: sau khi mọi instance đã ở secret mới và qua ít
     nhất 15 phút từ pha 2 (dư so với cửa sổ envelope/ticket),
     gỡ `*_PREVIOUS` ở mọi nơi + restart/redeploy; hoàn tất
     trong vòng 24 giờ, không để PREVIOUS sống lâu thành secret
     thứ hai thường trực. Nghi lộ secret: bỏ qua pha 1, đổi
     thẳng secret hiện tại + gỡ PREVIOUS ngay (chấp nhận
     envelope/ticket đang bay bị từ chối) vì PREVIOUS khi đó
     chính là secret đã lộ.
- **Phạm vi cửa sổ**: chỉ `identitySig` + hub ticket. Session
  cookie BFF ký cùng `BFF_SESSION_SECRET` hiện tại
  (`session.ts`, ngoài slice dot-2890) không có PREVIOUS: đổi
  secret ở pha 2 làm cookie ký cũ mất hiệu lực, người dùng
  đăng nhập/SSO-adopt lại để mint cookie mới — lên lịch
  rotation ngoài giờ cao điểm và thông báo trước. Credential
  tài khoản dịch vụ `SVC_NEXTJS_*` (GetToken) cũng không thuộc
  cửa sổ này; dual-credential vẫn residual vận hành riêng.
- **Nonce replay store Redis**: backend tiêu nonce bằng Redis
  atomic `SET NX` + TTL tới cuối cửa sổ ±5 phút (khóa
  `ohis:identity-nonce:base-hosp:v2:<sha256(nonce)>`, không giữ
  nonce thô), nên replay cùng envelope sang instance khác bị
  chặn như cùng instance. Connection: env riêng
  `IDENTITY_NONCE_REDIS_CONNECTION` nếu đặt, không thì fallback
  `RedisConfig__Connection` (launcher 5333 đã đặt cho
  TokenStore/RedisHelper); sentinel `off`/`none` ở env riêng
  tắt tường minh cho dev/test. Redis đã cấu hình mà lỗi/không
  tới được = từ chối envelope, không lùi dedupe in-process
  (chết Redis không mở lại replay chéo instance); timeout nối/
  lệnh trần 2s, multiplexer tự nối lại khi Redis hồi, đổi env
  cần restart. Production có secret mà không có Redis nonce
  store (thiếu cả hai env hoặc sentinel off) = từ chối hết —
  deploy production phải chứng minh env Redis có mặt. Ngoài
  production không Redis giữ dedupe in-process
  (`ConcurrentDictionary`, trần 100000) staged/dev như
  dot-2866. Chỉ chữ ký đúng (hiện tại hoặc PREVIOUS) mới tiêu
  nonce. Ticket hub vẫn không dedupe nonce: replay trong TTL
  120s chỉ nối lại đúng identity đã ký, trần connection/user
  ở hub.
- Test dot-2890 khóa: envelope/ticket ký cũ verify trong cửa
  sổ, hết cửa sổ bị từ chối, PREVIOUS hỏng/trùng/thiếu hiện
  tại fail-closed, chỉ env `*_PREVIOUS` tường minh, backend
  `SET NX` (`When.NotExists`) + hai env Redis, hub PREVIOUS.
  Harness C# + Redis ephemeral hai process ghi trong report
  verify-r158 slice4; chưa deploy/live thì chưa promote.

## Residual ghi rõ (không tự promote X-04/X-09)

- **web-base-web và web-sett chưa ký** `identitySig` (web-sett
  gọi `User_SubmitPersonalPassword` trên cùng BaseController):
  đặt `BFF_SESSION_SECRET` phía 5333 khi hai portal đó đang chạy
  sẽ làm chúng nhận `IDENTITY_SIG_INVALID`. Chỉ bật env backend
  khi mọi caller đang chạy đã ký (hiện tập trung web-base-hosp,
  portal khác đang dừng) hoặc chấp nhận chúng dừng; ký cho hai
  portal đó thuộc vòng của chúng, slice này không đụng code
  portal khác.
- Deploy + live proof thuộc parent/web-checker: deploy HOSP.API
  (DLL mới + env `BFF_SESSION_SECRET` và
  `NOTICE_HUB_TICKET_SECRET` cùng giá trị phía BFF, không in giá
  trị), probe unsigned/sig giả phải nhận `IDENTITY_SIG_INVALID`
  ở cả ba họ Base/MedicineSupplier/notice mà không chạm DB,
  rồi live-check suppliers + gửi thông báo + Base desktop/mobile
  và session/idle. Chưa có bằng chứng live thì X-04/X-09 vẫn
  PARTIAL.
- Nonce/rotation sau dot-2890: code dual-secret + nonce Redis
  đã có (mục audit trên), residual còn là vận hành/deploy —
  parent deploy 5333 + xác nhận env Redis nonce
  (`IDENTITY_NONCE_REDIS_CONNECTION` hoặc
  `RedisConfig__Connection` launcher) tới được từ mọi instance
  5333, diễn tập rotation 3 pha trên staging (envelope/ticket
  cũ qua trong cửa sổ, gỡ PREVIOUS xong bị từ chối, cookie
  đăng nhập lại như ghi ở audit), và lịch rotation ≤90 ngày.
  Chưa diễn tập live thì không tuyên bố rotation/nonce đã đóng
  ở production. Dual-credential `SVC_NEXTJS_*` vẫn chưa làm.
- Negotiate chưa ràng ticket + GetToken unsigned: residual
  chính xác ở bảng/audit dot-2882 trên; đóng chúng cần vòng
  riêng chạm caller/route/backend tương ứng và cổng rollout
  web-base-web/web-sett, không tự promote từ registry này.
