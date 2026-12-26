# Checklist A081/A114/A115 — Notice/Home Notice gốc ↔ Next (dot-2845 review152)

Senior tự approve (quy trình 6 bước), sau X-16 promote r151
(hub ticket 2 phiên live PASS, ticket giả/không ticket bị từ
chối, 0 notice thật gửi). Mục tiêu: đóng 3 action còn lại của
họ Notice để parent xét promote; worker không tự promote,
không xóa Web MVC.

## A081 — Home/Notice (GET, view)

| Gốc (`HOSP.Web`) | Next (`/thong-bao`) | Kết luận |
|---|---|---|
| `HomeController.Notice`: chưa đăng nhập → redirect `/Login/Index`; `ViewBag.UserCode/OrganizeId` từ operator | `requireOperator()` + Shell hiện tài khoản; identity negotiate lấy từ session phía server, ticket HMAC ràng org+user+app (dot-2833/2838) | Tương đương, chặt hơn (không khai identity phía client) |
| View `Notice.cshtml`: phòng trò chuyện ẩn danh, cổng biệt danh (alert nếu trống/placeholder), nối jQuery SignalR 2.4.3 tới `http://localhost:55144/signalr` (host chết, protocol không nói được với hub Core), qs `user/orgid` | NoticeCenter (nhóm + hộp tin MsgQueue thật, chỉ đọc) + NoticeRealtime (hub Core `/signalr`, ticket) + NoticeSendForm (gửi thật) | Superset nghiệp vụ thật; biệt danh ẩn danh không giữ — thông báo hệ thống bệnh viện phải truy vết người gửi/nhận (quyết định least-privilege/audit, `decisions-vn-group34.md`) |
| Nút gửi/Enter: POST hardcode user/org/message mẫu, bỏ qua textarea + biệt danh; render `showMessage` bằng innerHTML (XSS) | Form nhập mã nhận + nội dung thật, validate client+BFF, render text React (không innerHTML), ack trung thực không khẳng định đã nhận | Gốc hỏng ở origin (hardcode); Next đúng nghiệp vụ |
| URL `/Home/Notice` (bookmark/menu Sys_Module) | **dot-2845:** thêm mapping legacy redirect `/Home/Notice` → `/thong-bao` (127 mapping; 4 action Home khác đã có từ dot-2537, A081 sót). GET/HEAD, không phân biệt hoa/thường, POST/segment thừa fail-closed; menu động Sys_Module cũng map qua bảng này | Thiếu sót cuối của A081, đã vá |

## A114 — Notice/Get `GET api/notice/getmsg/{nick}/{id}`

| Gốc | Hiện hành | Kết luận |
|---|---|---|
| Broadcast `showMessage` `"nick,id,UTC"` tới **mọi** client, trả `"value"`, **không auth** — ai biết URL cũng đẩy tin giả cho toàn hệ thống; caller duy nhất trong repo là đoạn code đã comment trong `Notice.cshtml` | HOSP.API trả **410**, không broadcast (dot-2833); BFF `GET /api/hosp/notice` 405 + `Allow: POST` (không giả vờ có API đọc); đọc thật ở `/api/thong-bao` (MsgQueue) | Retired có chủ đích vì an toàn, không phải thiếu chức năng: kênh broadcast hợp lệ thay bằng A115 có auth |
| Client gốc render mọi `showMessage` | **dot-2845:** client chỉ render `sendToUser` qua `toVerifiedNoticeRealtimeMessage`; `showMessage`/`addNewMessageToPage`/`addContosoChatMessageToPage`/`broadcastMessage`/`addChatMessage` bị bỏ hẳn (trước còn hiện kèm nhãn "chưa xác thực nguồn" — bề mặt giả mạo còn sót sau khi backend đã đóng hub method + getmsg) | Đóng nốt phía client |

## A115 — Notice/SendNoticeToUser `POST api/notice/sendNoticeToUser`

| Gốc | Hiện hành | Kết luận |
|---|---|---|
| Body `{appid,orgid,user,message}`; chặn orgid/user trắng bằng throw Exception (500); `Split(',')` không trim/lọc rỗng/trùng; tìm connection theo `orgid:user`, đẩy `sendToUser(message)` từng connection; trả nguyên `message`; không auth ở bản Web | HOSP.API `[DefaultAuthorize]` token dịch vụ, envelope chuẩn, thiếu field → mã lỗi typed không stack trace; BFF lấy org từ session (client khai orgid/appid/field lạ → 400), validator csv mã nhận (trim/NFC/dedupe/caps, segment rỗng/trắng/`:`/ký tự ẩn → 400), rate-limit theo org:người gửi, ack chỉ `recipientCount`+sender echo, lỗi upstream generic 502 | Tương đương đích đẩy + chặt hơn auth/validate; không echo nội dung |
| Người nhận offline/không tồn tại: bỏ qua lặng, vẫn trả message (ack giả nếu hiểu là đã nhận) | UI ghi rõ chỉ phiên đang kết nối mới nhận ngay, mã không tồn tại/chưa đăng nhập sẽ không nhận; backend không ghi DB (push thuần như gốc) | Trung thực, giữ nguyên semantics gốc |
| Hub identity tự khai qs `user/orgid` (mạo danh nhận tin người khác) | Ticket HMAC TTL 120s ràng org+user+app, hub verify `FixedTimeEquals`, identity canonical fail-closed, trần 10 connection/user; live 2 phiên r151 PASS (X-16) | Đã đóng r150–151 |

## Bằng chứng + việc parent còn làm khi promote

- Targeted dot2845 (FAIL-on-base 4/6 → PASS) + cụm notice/
  legacy liên quan + eslint; probe truly-invalid
  `ZZFAKE-NOT-EXIST` chỉ ở validator thuần, không whitespace
  quanh mã thật, không login/gửi notice thật ở slice này.
- Live r151 (web-checker): negotiate 2 phiên 200, WS ticket
  thật handshake OK, ticket giả/không ticket đóng 1006,
  nhóm thông báo 3/hộp tin 0, probe 413/415, 0 gửi thật.
- Parent sau merge + rebuild: live-check desktop/mobile
  `/Home/Notice` → 307 `/thong-bao` (kèm hoa/thường), trang
  thông báo 3 khối, probe invalid-only (oversize/content-type/
  segment rỗng `ZZFAKE-NOT-EXIST,`), 0 POST ghi DB, rồi xét
  promote A081/A114/A115 (441 → 444/461 nếu đủ) và cập nhật
  views-matrix PARTIAL-ROUTE → PASS-REDIRECT cùng denominators
  trong cùng commit promote (worker không tự đổi bucket).
- Residual chấp nhận: rate-limit trong process BFF; hộp tin
  MsgQueue phụ thuộc AppId/RecipientType phía Manage (ngoài
  3 action này, đã ghi ở validation-audit-matrix); ticket
  replay trong TTL chỉ dùng được đúng identity người giữ.
