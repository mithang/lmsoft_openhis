# Registry đường BFF → HOSP.API 5333 và chữ ký identity (X-04/X-09)

Cập nhật dot-2875 (review156 slice5), sau backend verify
`identitySig` HMAC v2 dot-2866. Phạm vi: mọi đường gọi từ BFF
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
  lực. Envelope đã ký không retry transport cùng nonce.
- Giá trị secret không ghi vào repo/docs/log/report. Rotation:
  đổi đồng bộ BFF + backend 5333 + `NOTICE_HUB_TICKET_SECRET`
  (xem dưới); dual-secret/rotation không downtime là residual
  vận hành chưa làm.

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
- Nonce dedupe trong process: multi-instance chưa share Redis.
- Rotation dual-secret/dual-credential + quy trình ≤90 ngày:
  residual vận hành.
- Negotiate chưa ràng ticket (bảng trên).
