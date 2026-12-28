# UALogin /Login blocker khi xóa Web MVC HOSP (r168, dot-2962)

> Ma trận 460/461, còn X-34. Slice này KHÔNG xóa MVC, không sửa
> backend/SSO (chỉ đọc), không login/build nặng. Nó đóng phía Next
> của residual đã ghi ở `docs/test-deploy-matrix.md` ("Next chưa có
> route `/Login/UALogin` — tile HOSP từ SSO 404 sau repoint") và ghi
> plan chính xác file:dòng cho parent ở mục cuối.

## Quy trình 6 bước (senior tự approve)

1. **Planning** — rà mọi tham chiếu `/Login`, `UALogin`,
   `returnUrl`, host SSO 5233 trong Next web-base-hosp + HOSP
   Web/API + SSO config/code (chỉ đọc ngoài portal); truy luồng
   tile SSO đầu-cuối thay vì chỉ grep.
2. **Review (senior tự approve)** — quyết định: (a) nhận
   `access_token` như gốc vì cookie SSO host-only (không `Domain`,
   `HttpWebHelper.WriteCookie`) nên khác host thì token trên URL là
   kênh duy nhất, nhưng chặt hơn gốc: chỉ GUID canonical (token do
   `OperatorProvider.AddCurrent` sinh `Guid.NewGuid()`), sai dạng
   không chạm Redis/không rơi xuống cookie; (b) tái dùng nguyên
   sso-adopt (mint/tombstone/must-change/đổi danh tính/grace) qua
   middleware rewrite, không viết handler mint thứ hai; (c) không
   thêm dòng bảng legacy page (đích auth có token, không phải
   page); (d) action Login cũ còn lại map tường minh hoặc
   fail-closed, không để adopt nuốt thành 404 sau mint.
3. **Development** — `src/lib/legacy-route-redirects.ts` (nhận diện
   action + dạng token + map returnUrl), `src/lib/login-target.ts`
   (chặn đích `/login/<action>`), `src/middleware.ts` (rewrite),
   `src/app/api/auth/sso-adopt/route.ts` (token trình tường minh
   thắng cookie, returnUrl, Referrer-Policy),
   `src/app/api/auth/logout/route.ts` (GET legacy OutLogin),
   `src/app/api/legacy-redirect/route.ts` (`/login?next=`).
4. **Testing** — targeted vitest dot2962 + legacy/login/adopt cũ,
   eslint targeted. Không login thật, không build.
5. **Review** — đối chiếu từng action Login gốc với hành vi Next
   sau xóa (bảng dưới); phần ngoài allowed chỉ ghi plan.
6. **Publishing** — commit local chờ parent merge/push + live-check
   tile SSO sau repoint; worker không xóa MVC/merge/push.

## Luồng gốc (chứng cứ)

- Tile SSO: `Newtouch.HIS.SSO/HIS.SSO/Views/Home/WorkSpace.cshtml:605`
  POST `/Login/GetUALoginAddres` (trên host SSO 5208), `:612-613`
  cộng `&returnUrl=` + `encodeURIComponent("/Home/Index")` rồi điều
  hướng browser tới URL trả về.
- `Newtouch.HIS.SSO/NewtouchHIS.Framework.Web/Controllers/LoginBaseController.cs:170-218`
  `GetUALoginAddres(appId)`: reflection `AppAPIHostName` tìm property
  có giá trị == appId (`"HOSP"`), lấy host cùng tên property trong
  `AppAPIHost`, ghép `UALoginAddress`, cộng `?access_token=<token
  phiên SSO hiện tại>`; không token thì trả `data=null`.
- SSO config `Newtouch.HIS.SSO/HIS.SSO/appsettings.json:102`
  `SiteBaseHospWebHost=http://127.0.0.1:5233/`, `:133`
  `AppAPIHostName.SiteBaseHospWebHost="HOSP"`, `:144`
  `UALoginAddress="Login/UALogin"` (không slash đầu — host BẮT BUỘC
  giữ slash cuối khi repoint, nếu không thành `…3533Login/UALogin`).
- Đích gốc `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Controllers/LoginController.cs:67-110`
  `UALogin(access_token, returnUrl)`: token là khóa phiên SSO trong
  Redis dùng chung; hợp lệ (không `SIDELINED`, có UserId/UserCode)
  thì `AddCurrent` rồi `Redirect(returnUrl)` nếu `Url.IsLocalUrl`,
  còn lại Home/Index; token thiếu/hỏng về Login/Index.
- HOSP API không có Login controller và không đọc `UALoginAddress`
  (grep `UALogin|/Login|returnUrl` trên `*.cs` của HOSP.API = 0);
  khóa ở `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/appsettings.json:29`
  là config chết phía API. Property dùng chung
  `Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Conf/BusinessConfig.cs:67`
  (`UALoginAddress`) và `:103-106` (`SiteBaseHospWebHost`) phải giữ
  cho reflection + các portal còn lại.

## Cái gì vỡ khi xóa MVC nếu không sửa Next (trước dot này)

1. **Tile SSO chết sau repoint**: SSO dựng
   `<host Next>/Login/UALogin?access_token=…&returnUrl=/Home/Index`.
   Next chỉ có `/Login/Index`→`/login` trong bảng legacy. Có cookie
   SSO (cùng host 127.0.0.1): middleware rewrite sso-adopt với
   `next=/Login/UALogin?access_token=…` — mint xong 302 quay lại
   chính URL đó (404, token lọt vào `next`/history). Không cookie
   (khác host production): rewrite `/login`, token hợp lệ bị bỏ,
   người dùng phải đăng nhập trực tiếp dù SSO còn sống.
2. **returnUrl bị nuốt**: bảng legacy bỏ query, nên
   `/Login/Index?returnUrl=…` mất đích sau đăng nhập;
   `returnUrl=/Home/Index` của tile cũng không được map.
3. **Action Login cũ thành adopt-rồi-404**: `/Login/OutLogin`,
   `/Login/ReturnSSOHome`, `/Login/GetWebClientIp`,
   `/Login/GetAuthCode`, `/Login/GetUALoginAddres` khi có cookie SSO
   đều bị adopt đặt `next=<path gốc>` rồi 404 sau mint — OutLogin
   đặc biệt ngược nghiệp vụ (muốn thoát lại mint phiên mới).
4. **5233 còn ở nơi khác** (ngoài allowed, plan mục cuối): SSO
   config, web-sso tile `dotnetUrl`, mobile `dotNetPort`, DB
   `Sys_Application.Host`/`Sys_ShortcutMenu`, comment proxy.

## Hành vi Next sau dot-2962 (mọi action Login gốc)

| Action gốc | Sau xóa MVC (host Next) | Ghi chú |
|---|---|---|
| `GET /Login/UALogin?access_token=GUID&returnUrl=…` | Middleware rewrite sso-adopt; token validate Redis `OHIS:<token>` như cookie SSO; mint/đổi danh tính/tombstone/must-change nguyên logic adopt; 302 đích đã map (`/Home/Index`→`/`), `Referrer-Policy: no-referrer`, no-store | Không phân biệt hoa/thường, slash cuối tùy chọn; token thắng cookie SSO; đích không chứa token |
| UALogin token thiếu/sai dạng/hết hạn/SIDELINED | Không mint; session BFF còn sống giữ theo grace adopt, còn lại 302 `/login?next=<đích>` | Sai dạng GUID không chạm Redis, không rơi xuống cookie (gốc: về Login) |
| UALogin method khác GET/HEAD | 405 fail-closed (handler legacy), không mint | Gốc nhận mọi method; tile chỉ GET — lệch có chủ đích |
| `GET /Login/Index?returnUrl=…`, `/Login?returnUrl=…` | 307 `/login?next=<đích đã map, cắt access_token>` | Không returnUrl: giữ 307 `/login` cũ |
| `GET /Login/OutLogin` | Hủy session BFF + tombstone, xóa cookie, 302 `/login` | Phiên SSO không bị chạm (như logout Next hiện hành); GET hủy phiên có bề mặt logout-CSRF như gốc — residual |
| `GET /Login/ReturnSSOHome` | Rewrite `/api/auth/return-sso-home` (A096) | Như cũ |
| `GET /Login/GetWebClientIp` | Rewrite `/api/auth/client-ip` (A093) | Như cũ |
| `GET /Login/GetAuthCode` | 404 fail-closed, không adopt | Captcha tắt, gốc cũng 404 (A394 BLOCKED giữ nguyên) |
| `/Login/GetUALoginAddres` trên host HOSP | 404/405 fail-closed, không mint | Caller thật gọi trên host SSO; Next không cần tương đương inbound (A395 giữ nguyên phía ma trận) |
| `POST /Login/CheckLogin` (form AjaxResult cũ) | 405 fail-closed, không mint | Form Next dùng JSON `/api/auth/login`; không có caller ngoài nào được chứng minh còn dùng contract form cũ |
| Đích adopt/login `next=/Login/<action>…` | Ép về `/` | Chặn vòng + token lọt next |

Residual bảo mật (không tự quyết thay parent/vận hành):
`access_token` trên URL là thiết kế gốc của tile SSO — token vào
browser history và có thể vào access log của proxy/Next. Dot này
cắt token khỏi mọi redirect/next phía Next + `no-referrer`, nhưng
log phía hạ tầng phải redact query `access_token` khi repoint
production; đường dài nên đổi tile sang POST/one-time code phía
SSO (ngoài allowed, việc parent/SSO). Login-CSRF bằng token của
người khác có cùng bề mặt như UALogin gốc.

## Plan cho parent (ngoài allowed — không sửa trong slice này)

Theo thứ tự, cùng đợt repoint/xóa X-34 (checklist
`docs/x34-deletion-inventory.md`):

1. `Newtouch.HIS.SSO/HIS.SSO/appsettings.json:102` —
   `SiteBaseHospWebHost` `http://127.0.0.1:5233/` → URL Next thật
   **giữ slash cuối** (staging `http://127.0.0.1:3533/`); giữ
   nguyên `:133` `AppAPIHostName.SiteBaseHospWebHost="HOSP"` và
   `:144` `UALoginAddress="Login/UALogin"` (Next nay nhận đúng
   đường này — không đổi sang `api/auth/sso-adopt`).
2. Không sửa `LoginBaseController.cs:170-218` /
   `WorkSpace.cshtml:605,612-613` / `BusinessConfig.cs:67,103-106`
   (dùng chung mọi portal; `returnUrl=/Home/Index` đã được Next
   map về `/`).
3. `nextjs/apps/web-sso/src/app/page.tsx:55` — bỏ/đổi `dotnetUrl`
   `http://127.0.0.1:5233/Login/Index` của tile HOSP (chỉ còn
   `nextUrl`); `nextjs/apps/mobile/src/features/base/module.ts:14`
   `dotNetPort: 5233` + test modules theo plan REPOINT X-34;
   `proxy/nginx.conf:4` comment 5233 cập nhật.
4. DB (parent, backup/rollback riêng): `Sys_Application.Host` app
   HOSP + `Sys_ShortcutMenu` chứa `:5233` repoint sang host Next
   (giữ dòng app/menu/quyền); `Sys_Module.UrlAddress` giữ nguyên.
5. `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/appsettings.json:29`
   `UALoginAddress` là config chết phía API — giữ cũng vô hại, xóa
   thì cùng đợt dọn config API, không chặn xóa MVC. Khóa cùng tên ở
   HOSP.Web `appsettings.json:31` mất theo cây Web.
6. Hạ tầng production: redact `access_token` khỏi access log;
   quyết định host Next/SSO (khác host vẫn chạy nhờ access_token,
   cùng host thì cookie SSO cũng adopt được).
7. Live-check sau repoint (parent/web-checker, desktop+mobile):
   tile SSO HOSP → vào thẳng `/` không qua form; returnUrl legacy
   khác `/Home/Index`; token hỏng → `/login?next=` không mint;
   khác host/không cookie SSO vẫn vào được; `/Login/OutLogin`,
   `/Login/ReturnSSOHome`, `/Login/Index?returnUrl=/Home/Index`;
   URL đáp cuối không chứa `access_token`.

## Đính chính r170 (dot-2976): UALogin case-variant

Audit mọi mặt hoa/thường của luồng UALogin so gốc (routing,
model binding, Newtonsoft đều OrdinalIgnoreCase; token GUID
lowercase, khóa Redis/so `==` exact):

- Path controller/action ASCII case, slash cuối, khóa query
  `Access_Token`/`ReturnUrl` đã đúng từ dot-2962/dot-2967.
- Segment id thừa theo route gốc `{controller}/{action}/{id?}`,
  percent-encoded chữ ASCII trong segment, fold ſ->s/K->k:
  trước đây rơi xuống adopt-theo-cookie hoặc rewrite `/login`
  giữ `access_token` trên URL; nay nhận diện đúng action gốc
  (encoded separator/dot, double-encode, hai segment thừa vẫn
  fail-closed không nhận diện).
- GUID uppercase/mixed là token hỏng ở gốc (Redis exact miss):
  nay chặn ngay ở shape, không chạm Redis bằng khóa variant.
- Operator JSON field khác hoa/thường bind như Newtonsoft gốc;
  trùng field khác case khác giá trị hoặc cờ quyền variant sai
  kiểu thì reject cả operator, không chọn bừa/lờ đi.
- `access_token` mọi case/fold bị cắt khỏi đích returnUrl ở cả
  query, cặp ngăn `;` và fragment.
- `Index` gốc chỉ GET: method ghi tới mọi dạng variant của
  `/Login/Index` fail-closed 405; dạng id/encoded kèm
  `returnUrl` vẫn mang đích đã map sang `/login?next=`.
- Không đổi: tên cookie/header (header vốn case-insensitive,
  cookie exact như gốc), `SIDELINED` exact, method UALogin chỉ
  GET/HEAD (chặt hơn gốc có chủ đích từ dot-2962).

## Đính chính r172 (dot-2997): slash-cuối UALogin không còn 308 chứa token

Residual live r171: `GET /LoGiN/UaLoGiN/?Access_Token=…` trả 308
chuẩn hoá slash của router Next trước middleware, `Access_Token`
còn nguyên trong `Location` hop đầu (cùng host, chưa mint ở hop
này). Nay `next.config.ts` đặt `skipTrailingSlashRedirect: true`
và middleware tự xử lý mọi slash-cuối, không Location nào ở
middleware (dot-2555):

- UALogin/Login/legacy table slash-cuối: như cũ — rewrite nội bộ
  sso-adopt/handler tương đương, token chỉ qua header nội bộ
  `x-ua-login-token`, không vào Location/next.
- Page thường slash-cuối có session: qua legacy handler trả 307
  tương đối canonical, query giữ nguyên trừ `access_token` mọi
  case/fold/encoded bị cắt; `/login/?next=…` giữ `next`.
- `/api/*` + `/_next/*` slash-cuối: rewrite nội bộ canonical giữ
  method/body/query sạch token (POST `/api/auth/login/` không vỡ
  như redirect handler GET/HEAD-only), CSRF method ghi vẫn kiểm
  trước, exempt/session phân loại theo canonical
  (`/api/health/` không 401 oan, api không cookie vẫn 401, có
  cookie SSO vẫn guard lớp 2 quyết; riêng
  `/api/legacy-redirect/` giữ exempt exact-match dot-2555 —
  401 khi không cookie, không caller hợp lệ gọi dạng slash).
- Handler re-validate đích canonical từ chính pathname gốc:
  header giả chỉ tới được canonical của path tự khai, đích
  `/api/*`, `/_next/*`, `/login/<action>`, open-redirect đều
  404 fail-closed.
- Residual: asset matcher loại trừ (`_next/static`,
  `_next/image`, `favicon.ico`) slash-cuối nay 404 thay 308 —
  không token, không nghiệp vụ. Live-check sau rebuild (parent/
  web-checker): UALogin slash + token giả không còn 308 chứa
  token, page thường/api slash-cuối không hồi quy.
