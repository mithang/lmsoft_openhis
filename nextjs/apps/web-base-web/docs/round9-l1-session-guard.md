# Vòng 9 slice 2/6 — Họ F1 (L1): đăng nhập, phiên, trang chủ, từ điển khách

- **Nền:** V2.2 `849ed8402`, nhánh `dot-3395-baseweb-l1-session-guard`,
  cây làm việc riêng. Không tự hợp nhất, không tự đẩy mã, không đụng
  HO71, không sửa `Shell.tsx`, `globals.css`, ma trận review100 hay
  `identitySig`.
- **Phạm vi duy nhất:** 10 mục L1 (LC-001 → LC-010) trong
  `docs/livecheck112-plan.md`. Slice này rà mã đối chiếu kế hoạch và
  sửa defect thật; **không chạy live-check, không nâng mục nào lên
  PASS live** — trạng thái vẫn PASS-code 112/112, PASS live 0/112.

## Sáu bước quy trình

### 1. Planning (lập kế hoạch)

Đọc 10 mục L1 và tiêu chí promote riêng: phiên/cookie đúng, không lộ
khóa phiên, đăng xuất/chuyển hướng đúng, khách chưa đăng nhập bị
chuyển về đăng nhập, trang chủ/giới thiệu khớp dữ liệu thật, từ điển
khách parser chặn dữ liệu sai định dạng. Kế hoạch kiểm: đọc mã từng
route/trang của 10 mục, đối chiếu tiền lệ web-base-hosp (phiên trượt
dot-2390, cookie injection dot-2670), sửa defect thật nếu có, khóa
bằng kiểm thử targeted; giao diện giữ ocean xanh biển + trắng, tiếng
Việt đủ dấu (slice này không đổi giao diện).

### 2. Review (rà soát, senior tự phê duyệt)

Kết quả rà từng mục:

| Mã | Mục | Kết luận rà mã |
| --- | --- | --- |
| LC-001 | `Login/Index` → `/login` | **Defect:** `LoginForm` đẩy thẳng `?next=` vào `router.push` — open-redirect sau đăng nhập |
| LC-002 | `Login/CheckLogin` → `POST /api/auth/login` | Đạt ở mức mã; cookie mint đúng nhưng xem defect trượt ở LC-004 |
| LC-003 | `Login/OutLogin` → `POST /api/auth/logout` | Đạt ở mức mã: hủy phiên + xóa cookie khớp Secure |
| LC-004 | `Login/UALogin` → sso-adopt | **Defect:** phiên trượt phía server nhưng cookie `Max-Age` cố định, không route nào phát lại |
| LC-005 | `Login/ReturnSSOHome` | Đạt ở mức mã: fail-closed thiếu/sai `SSO_URL` về `/login`, token cookie an toàn mới phát header xóa flag |
| LC-006 | `Home/Index` → `/` | Đạt ở mức mã: `requireOperator` lớp 2, khách bị middleware rewrite `/login` |
| LC-007 | `Home/Default` → `/` | Đạt ở mức mã như LC-006 |
| LC-008 | `Home/About` → `/gioi-thieu` | Đạt ở mức mã: `requireOperator` |
| LC-009 | `Home/GetVisitNum` → `/api/visit-num` | Đạt ở mức mã; nối thêm refresh cookie trượt |
| LC-010 | `ClientsData/GetClientsDataJson` | Đạt ở mức mã: parser fail-closed (dot-3355); đường `/api/base` nối refresh cookie trượt |

Senior tự phê duyệt phạm vi sửa: hai defect thật dưới đây, sửa theo
tiền lệ đã chốt ở web-base-hosp, không mở thêm bề mặt mới.

**Defect 1 — phiên bị đá cứng ở phút 30 dù đang thao tác.**
`getSession` trượt `expiresAt` phía server, nhưng cookie
`Max-Age=1800` cố định từ lúc mint và không nơi nào phát lại
`Set-Cookie`, nên trình duyệt xóa cookie đúng 30 phút sau đăng nhập.
Phiên có cookie SSO còn tự adopt lại được; phiên đăng nhập trực tiếp
thì bị chuyển về đăng nhập giữa chừng — trái cam kết "trượt theo thao
tác" trên trang đăng nhập và tiêu chí L1 "phiên không hết hạn sớm".
Kèm residual cùng họ: `sessionCookieHeader` chưa kẹp `Max-Age`
(NaN/âm/mốc xa) và chưa chặn id không an toàn cho cookie echo vào
header.

**Defect 2 — open-redirect qua `?next=` ở biểu mẫu đăng nhập.**
Luật đích an toàn chỉ áp ở route sso-adopt; `LoginForm` dùng thẳng
query: `/login?next=https://host-la` hoặc `next=//host-la` đăng nhập
xong rời cổng, `next=/api/auth/return-sso-home` tự hủy phiên vừa
mint, `next` chứa CRLF đã giải mã lọt tới router/header. Luật cũ ở
sso-adopt cũng chưa loại ký tự điều khiển, `/login` vòng lặp và
`/api/...`.

### 3. Development (phát triển)

- `src/lib/safe-next.ts` (mới, thuần): một luật đích dùng chung cho
  client lẫn server — chỉ path tương đối cùng origin; loại tuyệt
  đối/`//host`/backslash, ký tự điều khiển/khoảng trắng, `/login`
  vòng lặp, `/api/...`; còn lại về `/`.
- `src/lib/sso-adopt.ts`: `resolveAdoptTarget` trỏ về helper chung
  (giữ tên xuất để không vỡ caller/test cũ).
- `src/components/LoginForm.tsx`: đích sau đăng nhập qua
  `resolveSafeNextPath`.
- `src/lib/session.ts`: `cookieIssuedAt` theo record,
  `refreshSessionCookieHeader` (throttle 60 giây, phiên chết/lạ/hết
  hạn trả null không hồi sinh), `withSessionRefresh` (append
  `Set-Cookie` + `Cache-Control: no-store` khi thật sự gắn cookie),
  kẹp `Max-Age` trong `[0, 1800]`, id không an toàn cho cookie trả
  header xóa thay vì echo.
- Nối refresh sau guard ở: `GET /api/auth/session`,
  `GET /api/visit-num` (200 và 502 sau guard), nhánh đã-có-phiên của
  sso-adopt, và dispatch `/api/base` (403/400/200/502 sau guard —
  đường của ClientsData LC-010). Response 401 của guard không bọc
  refresh. Không refresh ở middleware (edge không đọc được store,
  refresh mù gia hạn cookie chết/giả và chặn sso-adopt) và không ở
  RSC `requireOperator` (không `Set-Cookie` khi render được).

### 4. Testing (kiểm thử)

`tests/unit/dot3395-baseweb-l1-session-guard.test.ts` targeted:
trượt cookie qua mốc 30 phút khi có hoạt động, throttle 60 giây,
phiên để yên quá 30 phút hết hạn thật (refresh trả null, không hồi
sinh), id lạ/chữ ký sai không refresh, kẹp `Max-Age`, id injection
trả header xóa, bảng đích `next` an toàn/bẩn, khách chưa đăng nhập
(middleware rewrite `/login`, API 401, có cookie SSO thì rewrite
sso-adopt kèm đích), `return-sso-home` fail-closed, và khóa nguồn
nối dây refresh + LoginForm không đẩy thẳng query. Kết quả ghi ở
báo cáo slice; không chạy bản dựng (cổng RAM) và không live-check
trong slice này.

### 5. Review (rà soát lại)

- Không đổi nghiệp vụ, không đổi hình dạng response ngoài thêm
  `Set-Cookie` refresh khi tới hạn throttle và `no-store` kèm theo.
- Refresh không kéo dài phiên hơn server: `Max-Age` kẹp theo TTL
  trượt, phiên hết hạn phía server vẫn chết dù cookie còn.
- Residual ghi nhận, không giấu: các route API ngoài dispatch
  `/api/base`, `/api/auth/session`, `/api/visit-num` (ví dụ danh mục
  riêng) chưa nối refresh — hoạt động chỉ qua các route đó vẫn dựa
  vào lần gọi route đã nối gần nhất trong 30 phút; nối nốt thuộc
  slice họ tương ứng hoặc vòng sau. Trang RSC không phát được
  cookie khi render nên điều hướng trang thuần không tự refresh.
- Live L1 vẫn chưa chạy: cần bản dựng qua cổng RAM, dịch vụ nền thật
  và đăng nhập demo tối đa một lần theo kế hoạch; slice này không
  tuyên bố PASS live cho mục nào.

### 6. Publishing (phát hành)

Commit local trên nhánh `dot-3395-baseweb-l1-session-guard` cho
parent kiểm chứng, hợp nhất và đẩy mã; worker không tự hợp nhất,
không tự đẩy, không xóa Web MVC.
