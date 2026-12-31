# Vòng 50 — S1 session/BFF/CSRF web-base-web

- Nền: `6c9583fc8` trên `V2.2`, branch
  `dot-r50-baseweb-s1-session`, worktree riêng
  `~/workspace/wt-r50-s1`.
- Phạm vi duy nhất của slice S1: `src/lib/**` liên quan
  session/auth của `nextjs/apps/web-base-web`, test
  `tests/unit/round50-s1*.test.ts` và tài liệu này. Không
  merge/push, không đụng HO71, không sửa `Shell.tsx` hay
  `globals.css`, không đăng nhập thật, không build (RAM
  thấp), không commit `node_modules` (symlink cục bộ từ
  repo chính chỉ để chạy test targeted) hay secret.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.
- Hai con số báo cáo tách bạch: ma trận mục giữ nguyên
  **112/112 mục** PASS live (slice này không tự nâng mục
  nào); vòng review là **50/100**, không thay thế số mục.
  Cổng xóa Web MVC chưa mở (chưa đủ 100 vòng review thật
  và parent chưa kiểm chứng để phê duyệt).

## 1. Planning (kế hoạch)

Review session/BFF/CSRF sau vòng 49 (response sau guard
vẫn `no-store` khi phiên chết giữa handler): đọc
`lib/session.ts`, `lib/csrf.ts`, `lib/base-bff.ts`,
`lib/cookies.ts`, `lib/safe-next.ts`,
`lib/require-operator.ts`, `lib/identity-sig.ts`,
`lib/json-body.ts`, `lib/env.ts`, `lib/sso-adopt.ts`,
`lib/must-change-password.ts`, `lib/user-token.ts`,
`lib/security-headers.ts`, `lib/sso-home.ts`,
`lib/baseapi.ts`, `lib/base-api.ts` (phần danh tính/token),
middleware và các route `api/auth/*` (chỉ đọc, không sửa
ngoài `src/lib`). Chỉ sửa defect thật chứng minh được
bằng test đỏ trước, sửa tối thiểu trong `src/lib`.

## 2. Review (rà soát, senior tự duyệt)

- Cookie ký HMAC/trượt 30 phút/trần tuyệt đối 12
  giờ/trần store LRU, CSRF Origin/Sec-Fetch, đích `next`
  an toàn, nhận phiên SSO, header bảo mật, trần body
  JSON: không defect mới trong phạm vi (các vòng 27–49
  đã đóng, hồi quy ở mục Testing giữ xanh).
- **Defect thật ở đường xóa cờ buộc đổi mật khẩu:**
  `clearMustChangeSession` (`lib/must-change-password.ts`)
  sau khi người dùng tự đổi mật khẩu thành công thì xóa
  cờ `MustChangePassword` trên bản operator SSO trong
  Redis theo cookie SSO trình kèm, nhưng không đối chiếu
  bản Redis đó có thuộc đúng người vừa đổi mật khẩu hay
  không. Cookie phiên BFF và cookie SSO độc lập: trên
  máy dùng chung cookie SSO có thể đã thuộc người khác
  (đúng tình huống vòng 31 S5 đã xử lý ở sso-adopt bằng
  đối chiếu cùng danh tính) trong khi phiên BFF vẫn là
  người cũ. Khi đó cờ hạn chế của người kia bị xóa oan
  trong snapshot Redis dù cột DB của họ vẫn bật; lần
  nhận phiên kế tiếp chỉ được cứu khi enrich
  authoritative từ DB còn hoạt động, enrich lỗi/thiếu
  thì snapshot `false` được tin và phiên hạn chế bị bỏ
  qua.

Senior tự duyệt: sửa tối thiểu trong `src/lib`, không
đổi kiến trúc SSO, không chạm route đổi mật khẩu hay
dispatch `/api/base` (hai caller giữ nguyên hợp đồng).
Đường sản xuất truyền danh tính kỳ vọng của người vừa
đổi mật khẩu; `clearSsoMustChangePassword` đối chiếu
danh tính trong bản Redis theo cùng luật sso-adopt
(userId quyết định khi cả hai phía có, thiếu một phía
mới đối chiếu userCode), không khớp/không chứng minh
được cùng người thì không ghi compare-and-set. Caller
trực tiếp không truyền danh tính kỳ vọng giữ hợp đồng
vòng 28 S2.

## 3. Development (phát triển)

- `src/lib/sso-adopt.ts`: thêm kiểu
  `SsoOperatorIdentity`, đối chiếu danh tính fail-closed
  (gom biến thể hoa-thường của `UserId`/`UserCode`, lệch
  nhau hoặc sai kiểu là mơ hồ, danh tính kỳ vọng trắng
  thì từ chối) trước khi xét cờ/ghi CAS trong
  `clearSsoMustChangePassword`.
- `src/lib/must-change-password.ts`:
  `clearMustChangeSession` truyền `userId`/`userCode`
  của operator vừa đổi mật khẩu xuống đường xóa cờ Redis.
- Test mới: `tests/unit/round50-s1-session.test.ts`
  (5 ca: lệch người không xóa/không ghi CAS, đúng userId
  xóa như cũ, thiếu userId đối chiếu userCode, danh tính
  trắng/mơ hồ fail-closed, không truyền danh tính giữ
  hợp đồng cũ) và
  `tests/unit/round50-s1-must-change-wiring.test.ts`
  (2 ca: caller sản xuất truyền đúng danh tính kèm xoay
  id phiên, không cookie SSO thì không gọi xóa cờ).
- Mọi nội dung tiếng Việt hiển thị/chú thích có đầy đủ
  dấu; không thêm chuỗi giao diện mới.

## 4. Testing (kiểm thử)

- Trước sửa: test vòng 50 đỏ đúng khuyết — 3 FAIL /
  2 PASS (tham số danh tính bị bỏ qua, cờ của người kia
  vẫn bị xóa).
- Sau sửa, targeted (heap 512MB, không build):
  `round50-s1-session` + `round50-s1-must-change-wiring`
  **7/7 PASS**.
- Hồi quy targeted: `dot-r28-s2-mustchange` +
  `round32-s5-session` + `round49-s1-session`
  **36/36 PASS**.
- Không đăng nhập thật, không ghi dữ liệu thật, Redis
  giả lập hoàn toàn trong test.

## 5. Review (rà soát lại)

- Phạm vi file sửa chỉ gồm hai file `src/lib` liên quan
  session/auth, hai file test vòng 50 S1 và tài liệu
  này; không `Shell.tsx`, không `globals.css`, không
  HO71, không merge/push.
- Lưu ý vận hành: ngay sau khi tạo worktree, index của
  worktree rỗng (toàn bộ file hiện staged-deleted dù
  file còn nguyên trên đĩa); đã khôi phục bằng
  `git reset --mixed HEAD` trong worktree, không đổi nội
  dung file nào, các đường trong phạm vi sạch trước khi
  sửa.
- Residual giữ nguyên, không tự quyết: phiên BFF không
  tái xác thực với SSO trong lúc sống (chỉ kẹp trần
  tuyệt đối 12 giờ như vòng 27 S5); caller trực tiếp của
  `clearSsoMustChangePassword` không truyền danh tính kỳ
  vọng vẫn theo hợp đồng vòng 28 S2 — đường sản xuất duy
  nhất đã truyền danh tính từ vòng này.

## 6. Publishing (bàn giao)

Commit trên branch `dot-r50-baseweb-s1-session` trong
worktree `~/workspace/wt-r50-s1`, báo cáo parent hash
commit + danh sách file + kết quả test. Parent kiểm
chứng, merge, push và xóa branch sau merge theo quy
trình; worker không tự merge/push.
