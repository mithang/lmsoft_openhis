# Registry đường BFF → HOSP.API 5333 và chữ ký identity (X-04/X-09)

Cập nhật dot-2902 (review160 slice3): script + runbook diễn
tập rotation pha 2 thật `scripts/rotation-phase2-probe.mjs`
+ `docs/rotation-phase2-runbook.md` (dry-run không mạng/
--ephemeral, live probe ZZFAKE write-free phân biệt
sub_code, output khử secret). Trước đó dot-2897
(review159 slice4), sau backend verify
`identitySig` HMAC v2 dot-2866 + ký suppliers/notice dot-2875 +
khóa registry dot-2882 + dual-secret rotation/nonce Redis
multi-instance dot-2890. Dot-2897 audit residual unsigned còn lại
(Auth/GetToken + signalr/negotiate + health): GetToken ký
`bffSig`, negotiate ràng `hubticket` ngay ở bước negotiate,
health giữ unsigned có compensating control (mục audit
dot-2897 + checklist diễn tập rotation cho web-checker dưới).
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
  cũng dựng envelope mới. dot-2897: GetToken ký `bffNonce`/
  `bffSig` (domain `ohis-next-gettoken:base-hosp:v1`) nên
  `postBase` factory dựng body mới mỗi attempt, hosp-api dùng
  client ký `maxRetries: 0` như suppliers/notice.
- Giá trị secret không ghi vào repo/docs/log/report. Rotation
  dual-secret window (dot-2890): signer chỉ ký secret hiện tại
  `BFF_SESSION_SECRET`; verifier (BFF `verifyIdentitySignature`/
  `verifyNoticeHubTicket`/`verifyGetTokenSignature`, backend
  `IdentitySigVerifier` (identitySig + GetToken),
  `NoticeHubTicketVerifier` negotiate + hub) chấp nhận hiện
  tại + `BFF_SESSION_SECRET_PREVIOUS`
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
| `POST /api/Auth/GetToken` | `lib/base-api.ts` `getBaseToken`, `lib/hosp-api.ts` `getHospToken` | Credential tài khoản dịch vụ (`SVC_NEXTJS_*`, MD5 phía BFF) + `bffSig` HMAC domain `ohis-next-gettoken:base-hosp:v1` ràng TokenType + Account + Timestamp ICT ±5 phút + `bffNonce` + SHA-256(Password md5) (dot-2897); production thiếu secret BFF chặn trước token kể cả token cache; token GUID chỉ giữ bộ nhớ server, không trả browser | `AuthController.GetToken` verify `bffSig` (hiện tại + PREVIOUS, nonce dedupe Redis namespace `ohis:gettoken-nonce:base-hosp:v1:`) trước `CommonExecute`/CheckPwd khi secret đặt; sai/thiếu = `IDENTITY_SIG_INVALID` không chạm BaseAPI/DB; qua sig mới kiểm credential thật CheckPwd + khóa/org scope |
| `POST /signalr/negotiate?user&orgid&appid&hubticket` | `POST /api/thong-bao` (BFF) | Identity phiên canonical + `hubTicket` HMAC mint **trước** negotiate gửi kèm query `hubticket` (TTL 120s, ràng orgId+user+appId+exp+nonce, dot-2897); BFF chặn production thiếu secret trước upstream, không theo redirect, rate-limit negotiate theo org:user | Middleware `Program.cs` verify cùng `NoticeHubTicketVerifier` với hub trước khi SignalR cấp connectionToken: secret đặt mà thiếu/sai/hết hạn ticket, identity không canonical hoặc query trùng khóa = `401` generic không token; cấu hình secret hỏng = `503`; chưa đặt env = staged legacy (identity canonical vẫn fail-closed) |
| WebSocket `/signalr?id=…&user&orgid&appid&hubticket` | Browser theo `lib/notice-realtime.ts` | Cùng `hubTicket` đã ràng negotiate (còn ≥110s tuổi vì negotiate trần 10s); production thiếu secret BFF không cấp negotiate | `NoticeHub.OnConnected` verify ticket + identity canonical qua `NoticeHubTicketVerifier` khi `NOTICE_HUB_TICKET_SECRET` đặt; chưa đặt = staged legacy |
| `GET {HOSP_API_URL}/` (health probe) | `GET /api/connection-status` → `lib/health-probe.ts` | **Unsigned có lý do + compensating control** (dot-2897): không identity/dữ liệu/endpoint nghiệp vụ (gốc origin, thường 404), liveness phải trả lời cả khi cấu hình auth hỏng nên không ký; bù: chỉ sau guard phiên + must-change ở BFF, URL rút về origin (path/query cấu hình bị cắt), `redirect: manual` không theo redirect, timeout 3s, detail khử URL/host/secret chỉ còn HTTP status, kết quả chỉ khẳng định reachability không phải nghiệp vụ/token đúng | Không áp dụng (không endpoint health backend; thêm endpoint ký sẽ biến liveness thành phụ thuộc secret) |
| Print biểu mẫu/BHYT XML mẫu (`/api/print/*`) | Render HTML/XML local trong BFF sau guard phiên | Không gọi 5333 | Không áp dụng. Print/export dữ liệu thật đi qua action Base đã ký ở dòng đầu |

Sau dot-2897 không còn đường nghiệp vụ BFF → 5333 unsigned
nào; unsigned còn lại đúng health probe ở bảng trên (có lý do
+ compensating control). Controller HOSP.API khác
(`Ward/UpdateBedOccupy`,
`MedicineStorageIOMode/Query`, các controller scaffold
`Medicine`/`Items`/`ChargeCategory`/`MedicineFormulation`,
`Auth/GetTokenbyProxy`, `notice/getmsg` đã tắt 410) hiện không
có caller BFF web-base-hosp; thêm caller mới phải ký theo
registry này trước khi dùng. `GetTokenbyProxy` giữ unsigned
có lý do: caller .NET server-side `SitePdsAPIHelper` (F14),
cổng là `Authorized()` qua `xt_accessregistor`, không phải
credential BFF — ép `bffSig` sẽ gãy caller .NET mà không thêm
chứng minh nào (compensating: chỉ mạng nội bộ/HTTPS proxy ở
production, Authorized fail thì không cấp token, quirk
SUCCESS/sub_msg gốc giữ nguyên không tự sửa).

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
  `notice/sendNoticeToUser` (ký, client ký `maxRetries: 0`;
  dot-2897 GetToken cũng ký nên bỏ client retry 1).
- Route controller backend đúng 10 họ `api/Auth|Base|
  ChargeCategory|Items|Medicine|MedicineFormulation|
  MedicineStorageIOMode|MedicineSupplier|Ward|notice`;
  verify identitySig chỉ ở 3 họ đã ký (Base gọi thẳng
  `IdentitySigVerifier.Verify`, MedicineSupplier/notice qua
  helper `VerifyIdentitySig`); dot-2897 thêm họ Auth
  (`VerifyGetTokenSig` ở GetToken), 6 họ còn lại chưa verify
  và không có caller web-base-hosp.
- Negotiate (dot-2882, đã thay bởi dot-2897): query chỉ
  `user/orgid/appid`, ticket mint sau negotiate; nay mint
  trước + gửi `hubticket`, middleware verify trước cấp token.
- Hành vi: retry transport Base 5xx → thành công mang
  envelope/nonce mới, cả hai envelope verify đúng action;
  body GetToken dot-2882 đúng 4 khóa, dot-2897 thêm
  `bffNonce`/`bffSig` khi có secret (staged vẫn 4 khóa).
- Quyết định senior dot-2882: không ký tiếp GetToken/negotiate
  trong slice này. GetToken là bootstrap cấp token bằng
  credential dịch vụ (không identity người dùng; ký bằng cùng
  secret chỉ thêm chứng minh sở hữu secret, đổi lại phải sửa
  cả hai caller + `AuthController` và làm web-base-web/web-sett
  chưa ký gãy ngay ở bước xin token khi bật secret backend —
  cùng cổng rollout với Base, thuộc vòng ký của các portal đó).
  Ràng ticket ở negotiate cần sửa `thong-bao` route (mint
  trước + gửi kèm) + middleware backend trước SignalR
  negotiate, ngoài phạm vi disjoint của slice đó — dot-2897
  làm đúng việc này (mục audit dưới).

## Audit dot-2890 (review158): rotation dual-secret + nonce Redis

Quyết định senior dot-2890 (thay hai residual rotation/nonce
dot-2882; các residual còn lại giữ nguyên):

- **Quy trình rotation ≤90 ngày, 3 pha** (secret mới sinh trong
  secret store, không ghi giá trị vào repo/log/report).
  **Đính chính dot-2909 (review161, defect r160)**: bản gốc
  dot-2890 bảo pha 1 đặt PREVIOUS trùng secret hiện tại, nhưng
  PREVIOUS trùng hiện tại bị code từ chối fail-closed
  (`identityVerificationSecrets`, backend verifier, probe) nên
  làm đúng bản cũ là tự gây lỗi cấu hình production. Quy trình
  đúng: pha 1 không đặt `*_PREVIOUS`; giá trị khác hiện tại chỉ
  xuất hiện ở pha 2. Không nới code cho PREVIOUS trùng hiện
  tại — trùng là dấu hiệu cấu hình sai.
  1. Pha chuẩn bị: giữ secret hiện tại = cũ ở BFF + 5333,
     pha 1 không đặt `*_PREVIOUS` (unset/rỗng cả
     `BFF_SESSION_SECRET_PREVIOUS` lẫn
     `NOTICE_HUB_TICKET_SECRET_PREVIOUS`), không đặt trước
     secret mới vào PREVIOUS (hủy rotation giữa chừng sẽ để
     lại secret thứ hai thường trực, sai ngữ nghĩa PREVIOUS);
     sinh secret mới trong secret store, kiểm tra luồng thật
     còn qua và cookie phiên cũ còn sống. Không restart chỉ
     để "chuẩn bị PREVIOUS" — không có gì để nạp ở pha này.
  2. Pha chuyển: hiện tại = mới, `*_PREVIOUS` = cũ, theo thứ
     tự verifier trước, signer sau — 5333 trước, BFF sau: deploy
     5333 (`BFF_SESSION_SECRET` + `NOTICE_HUB_TICKET_SECRET` =
     mới, hai `*_PREVIOUS` = cũ) để verifier chấp nhận cả hai,
     rồi deploy BFF (cùng cặp) để signer bắt đầu ký mới. BFF
     trước thì ký mới trong khi 5333 còn chỉ nhận cũ, bị từ
     chối lệch pha. Envelope/ticket ký secret cũ đang bay (tối
     đa ±5 phút/120s) vẫn verify qua PREVIOUS, envelope/ticket
     mới ký secret mới.
  3. Pha đóng: sau khi mọi instance đã ở secret mới và qua ít
     nhất 15 phút từ pha 2 (dư so với cửa sổ envelope/ticket),
     gỡ `*_PREVIOUS` ở mọi nơi + restart/redeploy; hoàn tất
     trong vòng 24 giờ, không để PREVIOUS sống lâu thành secret
     thứ hai thường trực. Rollback về pha 1: hiện tại = cũ, gỡ
     `*_PREVIOUS`, theo thứ tự signer trước, verifier sau —
     BFF trước, 5333 sau (5333 còn cửa sổ dual-secret nên vẫn
     nhận chữ ký cũ của BFF trong lúc chờ). Nghi lộ secret: bỏ
     qua pha 1, đổi thẳng secret hiện tại + gỡ PREVIOUS ngay
     (chấp nhận envelope/ticket đang bay bị từ chối) vì
     PREVIOUS khi đó chính là secret đã lộ.
- **Phạm vi cửa sổ**: `identitySig` + hub ticket + (dot-2897)
  `bffSig` GetToken. Session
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

## Audit dot-2897 (review159): unsigned còn lại từng route

Quyết định senior dot-2897 (Planning → Review → Development →
Testing → Review → Publishing; FAIL-on-base 8/8 test
`dot2897-basehosp-review159-x04x09-unsigned.test.ts` trước khi
code):

- **Auth/GetToken — ký được, đã ký.** BFF đã giữ secret ký nên
  chứng minh sở hữu secret không cần identity người dùng:
  `bffSig` ràng credential + timestamp + nonce như bảng trên.
  Rò credential dịch vụ một mình không xin được token từ host
  lạ; rò secret một mình không có credential; chụp body replay
  bị nonce dedupe + cửa sổ ±5 phút chặn. Đánh đổi đã cân nhắc:
  cổng rollout cùng identitySig Base (web-base-web/web-sett
  chưa ký gãy ở GetToken thay vì ở Base khi bật env backend —
  cùng một cổng, không thêm cổng mới; hai portal đang dừng
  theo lệnh một-portal, ký cho chúng thuộc vòng của chúng).
  Staged: BFF gửi sig ngay khi có secret, backend cũ/chưa đặt
  secret bỏ qua trường lạ nên deploy BFF trước an toàn; bật
  env backend là bật verify cả Base/suppliers/notice/GetToken
  cùng lúc. Retry: `postBase` factory nonce mới; hosp-api bỏ
  client retry-1, dùng client ký `maxRetries: 0` (xin token
  lỗi thì lần gọi sau dựng body mới, không gửi lại nonce).
- **signalr/negotiate — ràng ticket được, đã ràng.** Mint
  trước + query `hubticket` + middleware backend dùng chung
  `NoticeHubTicketVerifier` với `OnConnected` (một hợp đồng,
  dual-secret PREVIOUS áp cả hai bước). Ai biết identity mà
  không có ticket BFF cấp nhận `401` ngay ở negotiate, không
  còn connectionToken để thử nối. Ticket dùng lại cho
  WebSocket, không mint hai lần. Caller negotiate khác của
  5333: không có (chỉ web-base-hosp; client SignalR 2 cũ
  không nói protocol Core) nên không gãy caller nào ngoài
  staged legacy khi chưa đặt secret.
- **Health probe — phải unsigned, compensating control ở
  bảng trên.** Ký health cần endpoint backend mới + secret
  trên mọi probe, biến liveness thành phụ thuộc cấu hình auth
  (đúng lúc auth hỏng lại cần health nhất) mà không bảo vệ dữ
  liệu nào vì response không mang dữ liệu/identity. Residual
  chấp nhận: `/api/connection-status` chưa rate-limit riêng
  (mỗi lần gọi fan-out probe BaseAPI/HOSP/Redis sau guard
  phiên) — ghi cho vòng X-18/rate-limit, ngoài slice này;
  `/api/health` liveness hằng số unauthenticated không chạm
  phụ thuộc, không lộ chi tiết.
- **GetTokenbyProxy — giữ unsigned** như ghi ở bảng/ghi chú
  trên (caller .NET `SitePdsAPIHelper`, cổng `Authorized()`).
- Test dot-2897 khóa: body ký 6 khóa verify + tamper từng
  trường/hết cửa sổ/thiếu sig bị từ chối, PREVIOUS verify rồi
  gỡ thì từ chối, staged 4 khóa, callBase xin token đã ký,
  hosp-api không còn `maxRetries: 1`, backend verify trước
  CheckPwd + proxy không ép sig, negotiate mint-trước +
  `hubticket` + middleware trước `MapHub`, registry/checklist
  này. Test dot-2882 cập nhật kỳ vọng theo trạng thái mới,
  tập đóng call site/route giữ nguyên.

## Checklist diễn tập rotation cho web-checker (khóa dot-2897)

Diễn tập trên staging, parent deploy; web-checker chỉ probe
write-free (ghi duy nhất trên hàng ZZFAKE đảo ngược được),
không in giá trị secret/credential/token vào report/log/ảnh,
login demo tối đa 1 lần/portal đúng hash đã kiểm tra, sai 1
lần là dừng. Mỗi pha ghi bằng chứng: thời gian ICT, mã HTTP/
sub_code, ảnh desktop+mobile sau login, số POST ghi (phải 0
ngoài ZZFAKE), session/idle còn sống.

1. **Chuẩn bị**: xác nhận env có mặt (chỉ tên biến, không giá
   trị) ở BFF + 5333: `BFF_SESSION_SECRET`,
   `NOTICE_HUB_TICKET_SECRET` cùng giá trị (hiện tại = cũ),
   `*_PREVIOUS` chưa đặt (pha 1 không đặt `*_PREVIOUS`;
   PREVIOUS trùng hiện tại bị code từ chối fail-closed, giá
   trị khác hiện tại chỉ xuất hiện ở pha 2), Redis nonce
   (`IDENTITY_NONCE_REDIS_CONNECTION` hoặc
   `RedisConfig__Connection`) tới được từ mọi instance 5333;
   web-base-web/web-sett đang dừng hoặc đã ký (nếu đang chạy
   chưa ký thì dừng diễn tập — bật env sẽ làm chúng nhận
   `IDENTITY_SIG_INVALID`). Probe nền: Base/suppliers/notice
   thật qua, negotiate + WebSocket nối, GetToken qua luồng
   thật (không gọi tay bằng credential), health
   connection-status hiển thị đúng.
2. **Probe âm trước rotation** (không chạm DB): envelope
   unsigned/sig giả ở Base + MedicineSupplier + notice →
   `IDENTITY_SIG_INVALID`; GetToken unsigned/sig giả →
   `IDENTITY_SIG_INVALID` (không cấp token, không oracle
   credential — sai credential kèm sig đúng mới là
   `AUTH_FAILED`, probe này chỉ khi parent cho phép và dùng
   account ZZFAKE, không thử mật khẩu tài khoản thật);
   negotiate không ticket/ticket giả/ticket của identity khác
   → `401` không connectionToken; WebSocket ticket giả bị hub
   từ chối; replay cùng envelope/GetToken body lần hai →
   `IDENTITY_SIG_INVALID` (nonce dedupe, thử chéo instance
   nếu có ≥2 instance 5333).
3. **Pha 1 chuẩn bị rotation** (đính chính dot-2909): giữ
   hiện tại = cũ ở BFF + 5333, pha 1 không đặt `*_PREVIOUS`
   (unset/rỗng cả `BFF_SESSION_SECRET_PREVIOUS` lẫn
   `NOTICE_HUB_TICKET_SECRET_PREVIOUS`); sinh secret mới trong
   secret store, lên lịch ngoài giờ cao điểm, lặp probe nền
   bước 1 — tất cả còn qua, cookie phiên cũ còn sống. Không
   đặt PREVIOUS trùng hiện tại và không đặt trước secret mới
   vào PREVIOUS.
4. **Pha 2 chuyển**: hiện tại = mới, `*_PREVIOUS` = cũ, thứ tự
   verifier trước, signer sau — 5333 trước, BFF sau (5333
   deploy cặp mới/cũ trước để chấp nhận cả hai, BFF deploy
   cùng cặp sau để bắt đầu ký mới; BFF trước sẽ ký mới trong
   khi 5333 còn chỉ nhận cũ); kỳ vọng: luồng thật
   (envelope/ticket/GetToken ký secret mới) qua; envelope/ticket ký secret cũ còn trong
   cửa sổ (±5 phút/120s, chỉ probe parent dựng sẵn không chứa
   secret trong report) vẫn qua nhờ PREVIOUS; cookie phiên ký
   cũ mất hiệu lực → đăng nhập/SSO-adopt lại mint cookie mới
   (đây là hành vi đúng, không phải lỗi); negotiate mới nhận
   ticket mới và nối hub được. dot-2902 khóa bước này bằng
   script `scripts/rotation-phase2-probe.mjs` +
   `docs/rotation-phase2-runbook.md`: dry-run env trước,
   rồi `--live --confirm-phase2` probe ZZFAKE write-free
   (unsigned/sig giả `IDENTITY_SIG_INVALID`/negotiate 401,
   ký PREVIOUS/hiện tại qua cổng sig dừng ở
   `AUTH_FAILED`/`TOKEN_IS_EXPIRED`/negotiate 200 không in
   token, replay bị nonce dedupe), output chỉ HTTP/sub_code.
5. **Pha 3 đóng**: chờ ≥15 phút từ pha 2 và mọi instance đã ở
   secret mới, gỡ `*_PREVIOUS` mọi nơi + restart/redeploy,
   hoàn tất trong 24 giờ; kỳ vọng: luồng thật còn qua;
   envelope/ticket/GetToken ký secret cũ bị từ chối
   (`IDENTITY_SIG_INVALID` / negotiate `401` / hub từ chối);
   probe âm bước 2 lặp lại đều bị từ chối; health vẫn trả lời
   (unsigned có chủ đích); session/idle desktop+mobile PASS.
6. **Rollback**: bất kỳ pha nào luồng thật gãy ngoài kỳ vọng
   cookie ở pha 2 thì dừng; rollback về pha 1: hiện tại = cũ,
   gỡ `*_PREVIOUS`, thứ tự signer trước, verifier sau — BFF
   trước, 5333 sau + restart/redeploy từng nơi theo thứ tự đó,
   lặp probe nền; không thử secret/credential đoán. (Đang ở
   pha 2 mà chỉ lệch một nơi thì sửa nơi lệch về đúng cặp
   hiện tại = mới, `*_PREVIOUS` = cũ thay vì rollback vội.)
   Nghi lộ secret: bỏ qua pha 1, đổi thẳng hiện tại + gỡ PREVIOUS ngay, chấp nhận
   envelope/ticket đang bay bị từ chối, người dùng đăng nhập
   lại; ghi sự kiện + thời gian vào report, không ghi giá trị.
7. **Kết luận diễn tập**: chỉ tuyên bố rotation/nonce đóng ở
   production khi đủ bằng chứng pha 1–3 + probe âm + replay
   chéo instance (hoặc ghi rõ một instance) + lịch rotation
   ≤90 ngày đã đặt; thiếu pha nào ghi PARTIAL kèm pha thiếu.

## Residual ghi rõ (không tự promote X-04/X-09)

- **web-base-web và web-sett chưa ký** `identitySig`/`bffSig`
  (web-sett gọi `User_SubmitPersonalPassword` trên cùng
  BaseController): đặt `BFF_SESSION_SECRET` phía 5333 khi hai
  portal đó đang chạy sẽ làm chúng nhận `IDENTITY_SIG_INVALID`
  ngay ở GetToken. Chỉ bật env backend khi mọi caller đang
  chạy đã ký (hiện tập trung web-base-hosp, portal khác đang
  dừng) hoặc chấp nhận chúng dừng; ký cho hai portal đó thuộc
  vòng của chúng, slice này không đụng code portal khác.
- Deploy + live proof thuộc parent/web-checker: deploy
  HOSP.API (DLL mới gồm middleware negotiate + verify
  GetToken, env `BFF_SESSION_SECRET` và
  `NOTICE_HUB_TICKET_SECRET` cùng giá trị phía BFF, không in
  giá trị), probe âm theo checklist trên (Base/MedicineSupplier/
  notice/GetToken unsigned-sig giả → `IDENTITY_SIG_INVALID`
  không chạm DB; negotiate không ticket → `401`), rồi
  live-check suppliers + gửi thông báo + Base desktop/mobile
  và session/idle. Chưa có bằng chứng live thì X-04/X-09 vẫn
  PARTIAL.
- Nonce/rotation: code dual-secret + nonce Redis (identity +
  GetToken namespace riêng) đã có; dot-2902 thêm script +
  runbook diễn tập pha 2 khóa bằng test; dot-2909 đính chính
  checklist pha 1 (không đặt PREVIOUS trùng hiện tại) đồng bộ
  registry/runbook/probe, residual còn là
  deploy/env + diễn tập live pha 1–3 theo checklist/runbook
  + lịch rotation ≤90 ngày. Dual-credential `SVC_NEXTJS_*` vẫn chưa làm
  (rotation credential dịch vụ cần backend/AuthCenter chấp
  nhận song song — ngoài portal).
- Unsigned còn lại có chủ đích: health probe + GetTokenbyProxy
  (lý do + compensating control ở trên) và staged legacy khi
  chưa đặt secret ngoài production. Không tự promote từ
  registry này.
