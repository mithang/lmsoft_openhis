# Ma trận cấu hình X-32 — HOSP.Web (appsettings) → Next web-base-hosp (env)

> Dot-2525, review 76, base V2.2 `0d3217c8f`. Tài liệu này đối chiếu
> **chỉ tên key** trong `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/appsettings.json`
> với env của portal Next `web-base-hosp`; **không ghi giá trị** cấu hình
> nào, đặc biệt không ghi secret. Giá trị thật chỉ nằm ở env của môi
> trường chạy (server) / cấu hình backend .NET, không nằm trong repo/docs.
> Slice này **không tự promote** X-32 — parent verify + live-check rồi quyết.

## Quy trình + quyết định (senior tự approve, ghi để đọc lại)

Theo quy trình 6 bước Planning → Review → Development → Testing →
Review → Publishing (`~/workspace/project-workflow/WORKFLOW.md`):

1. **Planning**: chuẩn vận hành SaaS/y tế hiện hành (12-factor): cấu hình
   theo môi trường qua env, secret tách khỏi code và khỏi biến public
   phía client, một nguồn sự thật cho danh sách key. DOD đo được: mọi
   leaf key gốc có đúng 1 dòng disposition; mọi env Next có dòng ngược;
   secret ghi rõ chỉ env; lock test FAIL khi key/env đổi mà docs không đổi.
2. **Review (plan)**: controller giao slice docs + test + link README,
   không sửa code chạy, không đọc/in giá trị secret, không login/DB/deploy.
3. **Development**: trích tên key bằng script parse JSON (chỉ in tên key),
   quét tên env trong `src/`, `tests/`, config, `.env.local.example`,
   run-script; phân loại từng key theo 4 disposition dưới đây.
4. **Testing**: lock test targeted
   `tests/unit/dot2525-basehosp-config-matrix-review76.test.ts`
   (FAIL-on-base trước khi có docs, PASS sau) + eslint targeted.
5. **Review (kết quả)**: đối chiếu lại từng key với code đọc env
   (`src/lib/env.ts`, `src/lib/session.ts`, `src/lib/org-scope.ts`,
   `src/lib/sso-adopt.ts`, `src/lib/login-target.ts`); residual ghi ở cuối.
6. **Publishing**: parent merge/push sau verify; worker không merge/push.

**Disposition** dùng trong bảng:

- **ÁNH XẠ** — Next có env tương ứng (nêu tên env).
- **KHÔNG ÁP DỤNG** — Next không cần khái niệm này; nêu lý do.
- **GIỮ Ở BACKEND .NET** — cấu hình thuộc API/SSO/DB phía .NET, Next
  không đọc trực tiếp; nêu lý do.
- **HẰNG SỐ CODE** — hành vi cố định trong code Next, không phải env.

Tổng: **39 pattern leaf key** gốc (mảng `BusinessDB:DBConf` có
**7 mục DBConf**, gộp thành pattern `[*]`; mỗi mục cùng 5 key con) =
7 ÁNH XẠ + 12 KHÔNG ÁP DỤNG + 19 GIỮ Ở BACKEND .NET + 1 HẰNG SỐ CODE.
Phía Next có **18 tên env** hiện hành (bảng ngược ở §2).

## 1. Key gốc HOSP.Web → disposition phía Next

| Key gốc (chỉ tên key) | Disposition | Env Next / lý do |
| --- | --- | --- |
| `AccessConfig:AccessDomain` | KHÔNG ÁP DỤNG | BFF Next same-origin với portal, không cấu hình domain truy cập/CORS riêng; nếu sau này cần domain riêng thì thêm env server mới kèm review. |
| `AccessConfig:Document_Domain` | KHÔNG ÁP DỤNG | Portal hiện không dựng link tài liệu theo domain cấu hình; tính năng tài liệu theo domain xuất hiện thì phải bổ sung env + dòng ma trận. |
| `AllowedHosts` | KHÔNG ÁP DỤNG | Next bind hostname lúc start và reverse proxy chịu trách nhiệm lọc host; không có env tương đương trong portal. |
| `BusinessConfig:AppAPIHost:HisAppBaseAPIHost` | ÁNH XẠ | `BASE_API_URL` — host BaseAPI dùng cho login CheckPwd/menu qua BFF. |
| `BusinessConfig:AppAPIHost:SiteApiManageHost` | ÁNH XẠ | `MANAGE_API_URL` — host WebAPI.Manage cho danh mục/thông báo qua BFF. |
| `BusinessConfig:AppAPIHost:SiteAuthCenterHost` | ÁNH XẠ | `AUTHCENTER_URL` — host AuthCenter cấp app-token cho BFF. |
| `BusinessConfig:AppAPIHost:SiteBaseAPIHost` | ÁNH XẠ | `HOSP_API_URL` — API của chính site Base HOSP sau khi tách Web/API; đối chiếu giá trị vận hành do parent/ops làm ngoài docs. |
| `BusinessConfig:AppAPIHost:SiteStaticHost` | KHÔNG ÁP DỤNG | Next tự phục vụ static bundle của portal; static host của web .NET không còn dùng phía Next. |
| `BusinessConfig:AppAPIHostName:HisAppBaseAPIHost` | KHÔNG ÁP DỤNG | Biến thể hostname hiển thị phía .NET; Next chỉ dùng một URL env duy nhất cho BaseAPI nên không cần key thứ hai. |
| `BusinessConfig:AppAPIHostName:SiteAuthCenterHost` | KHÔNG ÁP DỤNG | Biến thể hostname hiển thị phía .NET; Next chỉ dùng một URL env duy nhất cho AuthCenter nên không cần key thứ hai. |
| `BusinessConfig:AppAPIHostName:SiteMrqcWebHost` | KHÔNG ÁP DỤNG | Portal Base HOSP không link sang web MRQC theo host cấu hình; nhu cầu cross-portal nếu có sẽ là env mới riêng. |
| `BusinessConfig:AppId` | ÁNH XẠ | `BASE_API_APP_ID` — định danh ứng dụng gửi kèm CheckPwd; không phải secret, code có mặc định và env ghi đè khi vận hành cần. |
| `BusinessConfig:AppName` | KHÔNG ÁP DỤNG | Tên hiển thị của portal cố định trong UI/README, không cấu hình theo môi trường bằng env. |
| `BusinessConfig:EnableLoggingMonitorAttr` | GIỮ Ở BACKEND .NET | Toggle giám sát log thuộc tính phía Web/API .NET; Next chưa có toggle observability tương đương, cần thì mở slice riêng. |
| `BusinessConfig:EnableLoggingMonitorWithHeaderAttr` | GIỮ Ở BACKEND .NET | Toggle giám sát log kèm header phía .NET; Next không đọc key này và không tự thêm cơ chế tương đương trong slice docs. |
| `BusinessConfig:Is_CheckChkCode` | GIỮ Ở BACKEND .NET | Check-code/captcha do SSO/backend quyết định; Next không tự bật captcha và nhóm quyết định captcha vẫn chờ user, không tự quyết tại đây. |
| `BusinessConfig:LoginFailedTimesLimit_Count` | GIỮ Ở BACKEND .NET | Giới hạn số lần đăng nhập sai và khóa tài khoản nằm ở BaseAPI/SSO; BFF Next không đếm riêng để tránh hai nguồn sự thật. |
| `BusinessConfig:LoginFailedTimesLimit_Minutes` | GIỮ Ở BACKEND .NET | Thời gian khóa sau đăng nhập sai thuộc BaseAPI/SSO; Next chỉ hiển thị kết quả backend trả về. |
| `BusinessConfig:LoginStatusKeepMinute` | HẰNG SỐ CODE | Phiên BFF sliding 30 phút cố định trong `src/lib/session.ts` khớp SSO; đổi thời lượng phải sửa code + test, không đổi bằng env. |
| `BusinessConfig:EnableMultipleLoginLimit` | GIỮ Ở BACKEND .NET | Giới hạn đăng nhập đồng thời do SSO/Redis phía .NET thực thi; Next nhận phiên qua sso-adopt, không tự quản chính sách này. |
| `BusinessConfig:MultipleLoginLimit_Count` | GIỮ Ở BACKEND .NET | Số phiên đồng thời tối đa thuộc chính sách SSO .NET; BFF Next không cấu hình lại. |
| `BusinessConfig:Top_OrganizeId` | KHÔNG ÁP DỤNG | Phía Next tổ chức lấy từ phiên/operator và fail-closed khi thiếu (`src/lib/org-scope.ts`), không có env tổ chức mặc định để tránh lẫn dữ liệu đa cơ sở. |
| `BusinessConfig:UALoginAddress` | ÁNH XẠ | `SSO_URL` phía server và `NEXT_PUBLIC_SSO_URL` phía client hiển thị — địa chỉ SSO/UA login; bản public chỉ chứa URL trang đăng nhập, không chứa secret. |
| `BusinessConfig:LoginUser_Default_Password` | GIỮ Ở BACKEND .NET — SECRET, chỉ env phía .NET | Mật khẩu mặc định thuộc backend .NET, Next không có env tương đương và tuyệt đối không đưa vào biến public phía client hay docs. |
| `BusinessConfig:SitePdsAPIHost` | GIỮ Ở BACKEND .NET | Host PDS API được helper phía HOSP.API/Infrastructure đọc; Next không gọi thẳng PDS API nên không có env PDS riêng hiện nay. |
| `BusinessDB:DBConf[*]:ConnId` | GIỮ Ở BACKEND .NET | Định danh kết nối DB thuộc backend .NET; Next không kết nối DB trực tiếp, mọi dữ liệu đi qua API. |
| `BusinessDB:DBConf[*]:DBConn` | GIỮ Ở BACKEND .NET — SECRET, chỉ env phía .NET | Chuỗi kết nối DB chỉ ở backend .NET; Next không có env chuỗi kết nối và không ghi giá trị vào bất kỳ tài liệu nào. |
| `BusinessDB:DBConf[*]:DBName` | GIỮ Ở BACKEND .NET | Tên DB thuộc cấu hình backend .NET; portal Next không chọn DB theo env. |
| `BusinessDB:DBConf[*]:DBType` | GIỮ Ở BACKEND .NET | Loại DB thuộc tầng dữ liệu .NET; Next chỉ gọi API nên không cần key này. |
| `BusinessDB:DBConf[*]:Enabled` | GIỮ Ở BACKEND .NET | Bật/tắt từng kết nối DB là quyết định vận hành backend .NET; Next không đọc trực tiếp. |
| `BusinessDB:DefaultConn` | GIỮ Ở BACKEND .NET | Kết nối mặc định thuộc backend .NET; BFF Next không mở kết nối DB. |
| `BusinessDB:EnabledMutiDB` | GIỮ Ở BACKEND .NET | Cờ đa DB (giữ nguyên chính tả key gốc) thuộc tầng dữ liệu .NET; Next không cấu hình. |
| `BusinessDB:MainDB` | GIỮ Ở BACKEND .NET | DB chính thuộc backend .NET; portal Next không chọn DB. |
| `BusinessDB:MainDBFirstMode` | GIỮ Ở BACKEND .NET | Chế độ ưu tiên DB chính thuộc backend .NET; Next chỉ gọi API. |
| `Logging:LogLevel:Default` | KHÔNG ÁP DỤNG | Next ghi log ra stdout của process, mức chi tiết do runtime/vận hành quản; portal không có env mức log riêng. |
| `Logging:LogLevel:Microsoft.AspNetCore` | KHÔNG ÁP DỤNG | Category log riêng của ASP.NET Core, không tồn tại phía Next. |
| `RedisConfig:Connection` | ÁNH XẠ — SECRET, chỉ env server | Tách thành `REDIS_URL` (phần địa chỉ) + `REDIS_PASSWORD` (phần mật khẩu) vì chuỗi gốc có thể chứa mật khẩu; cả hai chỉ env server cho sso-adopt, không đưa vào biến public phía client. |
| `RedisConfig:Db` | KHÔNG ÁP DỤNG | Client Redis phía Next không cấu hình index DB riêng (dùng mặc định của client); nếu SSO đổi index DB thì phải thêm env mới và cập nhật ma trận. |
| `Token_ApiManage` | GIỮ Ở BACKEND .NET — SECRET, chỉ env phía .NET | Token tĩnh phía .NET không mang sang Next; BFF lấy token qua AuthCenter bằng tài khoản dịch vụ, không có env token tĩnh phía Next. |

## 2. Env Next hiện hành → nguồn gốc

| Env Next (chỉ tên) | Nguồn gốc | Ghi chú vận hành |
| --- | --- | --- |
| `AUTHCENTER_URL` | `BusinessConfig:AppAPIHost:SiteAuthCenterHost` | Server-only, bắt buộc khi BFF cần app-token; thiếu thì lỗi rõ ràng trong `src/lib/env.ts`. |
| `BASE_API_APP_ID` | `BusinessConfig:AppId` | Không secret; có mặc định trong code, env ghi đè khi cần. |
| `BASE_API_URL` | `BusinessConfig:AppAPIHost:HisAppBaseAPIHost` | Server-only, bắt buộc cho login/menu qua BaseAPI. |
| `BASEHOSP_E2E_BASE_URL` | Mới phía Next | Chỉ dùng cho E2E test, không phải cấu hình chạy portal. |
| `BASEHOSP_E2E_PASSWORD` | Mới phía Next — SECRET, chỉ env test | Mật khẩu tài khoản demo cho E2E, chỉ env lúc chạy test, không ghi vào file/test/docs. |
| `BFF_SESSION_SECRET` | Mới phía Next — SECRET, chỉ env server | Ký identity envelope Base (`identitySig`, dot-2792) khi đặt tường minh; production bắt buộc đặt env riêng >=32 ký tự sau trim (dot-2801), mặc định dev trong code không được dùng để ký ở bất kỳ môi trường nào. dot-2807: production thiếu/không đủ điều kiện thì launcher `run-next-portal.sh` từ chối khởi động web-base-hosp và dispatch `/api/base` trả 502 `IDENTITY_CONFIG` trước upstream (fail-closed hai lớp; parent đặt secret thật qua env/secret store trước deploy/rebuild). Backend C# verify `identitySig` + replay ±5 phút từ dot-2866 (Base) và dot-2875 (MedicineSupplier/Query + notice/sendNoticeToUser); cùng giá trị phải đặt ở env tiến trình HOSP.API 5333 để bật verify (chưa đặt non-production = staged, Production thiếu = fail-closed). dot-2833: cùng secret ký hub ticket Notice (TTL 120s); production negotiate thiếu secret trả 502 `IDENTITY_CONFIG` trước upstream. Registry mọi đường BFF → 5333: `docs/identity-sig-registry.md`. |
| `HOSP_API_URL` | `BusinessConfig:AppAPIHost:SiteBaseAPIHost` | Server-only, bắt buộc cho BFF gọi HOSP.API. |
| `NOTICE_HUB_TICKET_SECRET` | Mới phía HOSP.API — SECRET, chỉ env server | dot-2833: đặt cùng giá trị `BFF_SESSION_SECRET` (≥32) ở tiến trình 5333 để NoticeHub bắt buộc hub ticket BFF cấp ràng orgId+user+appId+exp; chưa đặt thì hub staged legacy (identity canonical fail-closed), đặt mà ngắn thì từ chối hết. Parent đặt hai phía khi deploy, không ghi giá trị vào repo/docs. Xem `docs/identity-sig-registry.md`. |
| `MANAGE_API_URL` | `BusinessConfig:AppAPIHost:SiteApiManageHost` | Server-only, bắt buộc cho các luồng WebAPI.Manage. |
| `NEXT_PUBLIC_APP_URL` | Mới phía Next | dot-2792: `src/lib/session.ts` đọc để bật Secure cookie khi là https; không chứa secret. |
| `NEXT_PUBLIC_SSO_URL` | `BusinessConfig:UALoginAddress` | Public, chỉ URL trang đăng nhập SSO để client hiển thị/điều hướng; fail-closed về mặc định local khi sai/thiếu. |
| `NODE_ENV` | Runtime Next/Node | Phân biệt dev/production, do runtime đặt, không phải cấu hình nghiệp vụ. |
| `NODE_OPTIONS` | Runtime Node | Tùy chọn process Node trong run-script vận hành, không phải cấu hình nghiệp vụ. |
| `REDIS_PASSWORD` | Tách từ `RedisConfig:Connection` — SECRET, chỉ env server | Mật khẩu Redis cho sso-adopt; tùy chọn trong code nhưng môi trường bắt buộc auth thì phải đặt. |
| `REDIS_URL` | `RedisConfig:Connection` | Server-only, địa chỉ Redis chứa phiên SSO + session BFF bền (dot-2767 X-06, key `OHIS:BFFSESS:base-hosp:*`); bắt buộc cho sso-adopt và production session store — production thiếu là fail-closed không mint session, ngoài production thiếu là chế độ memory dev/test. |
| `SETT_API_URL` | Mới phía Next | Host Sett.API cho truy vấn bệnh nhân nội trú; không tương đương `BusinessConfig:SitePdsAPIHost` (hai hệ khác nhau, không gộp). |
| `SSO_URL` | `BusinessConfig:UALoginAddress` | Server-only, địa chỉ SSO cho BFF điều hướng/nhận phiên. |
| `SVC_NEXTJS_ACCOUNT` | Mới phía Next | Tài khoản dịch vụ BFF xin token; nhạy cảm vận hành, chỉ env server, không đưa vào biến public. |
| `SVC_NEXTJS_PASSWORD` | Mới phía Next — SECRET, chỉ env server | Mật khẩu tài khoản dịch vụ BFF; bắt buộc qua env, không ghi vào repo/docs. |

## 3. Nguyên tắc secret + residual trung thực

- **Secret chỉ env**: mọi dòng ghi SECRET ở trên chỉ được cấp qua env
  của môi trường chạy (hoặc secret manager), không commit giá trị,
  không đưa vào biến public phía client, không in ra log/docs/test.
- **Residual 1 — example chưa đủ**: `.env.local.example` hiện thiếu
  nhiều env bắt buộc ở §2 (nhóm AuthCenter/HOSP/Sett/Manage/tài khoản
  dịch vụ/Redis password). Slice này chỉ được sửa docs + test + link
  README nên chưa sửa example; cần slice vận hành riêng bổ sung tên env
  (không giá trị thật) vào example.
- **Residual 2 — mặc định dev của session secret**: `BFF_SESSION_SECRET`
  có mặc định dev trong `src/lib/env.ts`; production bắt buộc đặt env
  riêng. Việc bỏ mặc định/fail-closed là thay đổi code, ngoài phạm vi
  slice docs này, ghi lại để parent xếp slice.
- **Residual 3 — đối chiếu giá trị**: ma trận này chứng minh đủ tên key
  và disposition, không chứng minh giá trị env staging/production khớp
  giá trị appsettings gốc; đối chiếu giá trị do parent/ops làm trong
  môi trường chạy, không ghi giá trị vào docs.
- **Residual 4 — Redis Db + Document_Domain**: hai key KHÔNG ÁP DỤNG
  phụ thuộc giả định hiện hành (client Redis mặc định, chưa có link tài
  liệu theo domain); giả định đổi thì ma trận + code phải đổi cùng lúc,
  lock test sẽ FAIL khi key/env thay đổi mà docs chưa cập nhật.
- X-32 chưa được promote bởi slice này; chờ parent verify + live-check.
