# Registry đường BFF → HOSP.API 5333 và chữ ký identity (X-04/X-09)

Cập nhật dot-2882 (review157 slice3), sau backend verify
`identitySig` HMAC v2 dot-2866 + ký suppliers/notice dot-2875.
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
- Giá trị secret không ghi vào repo/docs/log/report. Rotation:
  đổi đồng bộ BFF + backend 5333 + `NOTICE_HUB_TICKET_SECRET`
  (xem dưới); dual-secret/rotation không downtime là residual
  vận hành chưa làm (không có env `*_PREVIOUS/*_OLD/*_NEXT`
  nào trong code ký/verify — khóa bằng test dot-2882).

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
- Nonce dedupe trong process (`ConcurrentDictionary`, trần
  100000, chỉ chữ ký đúng mới tiêu nonce, hết hạn cuối cửa sổ
  ±5 phút; đầy trần sau khi dọn hết hạn thì fail-closed từ
  chối): multi-instance chưa share Redis, nên replay cùng
  envelope sang instance khác trong cửa sổ chưa bị dedupe
  chặn (vẫn bị ràng action/payload/timestamp). Ticket hub
  không dedupe nonce: replay trong TTL 120s chỉ nối lại đúng
  identity đã ký, trần connection/user ở hub.
- Rotation đơn-secret: đổi secret phải đồng bộ BFF +
  backend 5333 (`BFF_SESSION_SECRET`) + `NOTICE_HUB_TICKET_SECRET`
  và restart/redeploy các tiến trình liên quan; trong lúc lệch
  nhau envelope/ticket cũ bị từ chối (cửa sổ ảnh hưởng tối đa
  ±5 phút envelope, 120s ticket). Dual-secret/dual-credential
  + quy trình ≤90 ngày: residual vận hành chưa làm.
- Negotiate chưa ràng ticket + GetToken unsigned: residual
  chính xác ở bảng/audit dot-2882 trên; đóng chúng cần vòng
  riêng chạm caller/route/backend tương ứng và cổng rollout
  web-base-web/web-sett, không tự promote từ registry này.
