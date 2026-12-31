# Vòng 47 — S1 session/auth/BFF web-base-web

- Nền: `00ea8cbcc` trên `V2.2`, branch
  `dot-r47-baseweb-s1-session`, worktree riêng
  `~/workspace/wt-r47-s1-session`.
- Phạm vi duy nhất của slice S1: session/auth/BFF của
  `nextjs/apps/web-base-web` + test + tài liệu vòng 47 của
  mình. Không merge/push, không đụng HO71, không đăng nhập
  thật, không build nặng, không commit `node_modules`
  (symlink cục bộ để chạy test) hay secret.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.
- Hai con số báo cáo tách bạch: ma trận mục giữ nguyên
  **112/112 mục** PASS live (slice này không tự nâng mục
  nào); vòng review là **47/100**, không thay thế số mục.
  Cổng xóa Web MVC chưa mở (chưa đủ 100 vòng review thật
  và parent chưa kiểm chứng để phê duyệt).

## 1. Planning (kế hoạch)

Review session/auth/BFF sau vòng 46 (nhận lại phiên SSO
khi cookie BFF chết còn đó): đọc `lib/session.ts`,
`lib/require-operator.ts`, `lib/cookies.ts`, `lib/csrf.ts`,
`lib/safe-next.ts`, `lib/sso-adopt.ts`,
`lib/must-change-password.ts`, middleware, năm route
`api/auth/*`, `api/doi-mat-khau`, dispatch `lib/base-bff.ts`
và đối chiếu mẫu đã đóng ở cổng khác. Chỉ sửa defect thật
chứng minh được bằng test đỏ trước.

## 2. Review (rà soát, senior tự duyệt)

- Cookie/trượt/trần tuyệt đối/store, CSRF, `?next=`, cổng
  buộc đổi mật khẩu, đăng xuất/ReturnSSOHome: không defect
  mới trong phạm vi (các vòng 27–46 đã đóng, hồi quy ở
  mục Testing giữ xanh).
- **Defect thật ở `validateSsoToken` (`lib/sso-adopt.ts`),
  họ đã đóng ở web-base-hosp dot-2515/2691/2701/2707 và
  web-cis dot-1640/1662 nhưng base-web còn sót:** sau khi
  đọc operator từ Redis, `expire()` gia hạn TTL (1) không
  có timeout như lệnh `get` — Redis treo ở `expire` là
  treo adopt/return-sso-home vô hạn; (2) không xét
  `expire` trả 0 — khóa bị xóa giữa `get` và `expire`
  (đăng xuất/đá phiên SSO song song) vẫn mint phiên BFF
  từ phiên SSO đã chết; (3) không đọc lại xác nhận — khóa
  bị ghi đè `SIDELINED`/operator khác giữa `get` và
  `expire` thì `expire` vẫn trả 1 và danh tính cũ đã
  chết/bị thay vẫn được mint. Kèm theo khởi tạo client
  Redis (`redisUrl` throw khi thiếu `REDIS_URL`) nằm ngoài
  try nên hàm ném lỗi thay vì trả null đúng hợp đồng
  "null khi lỗi" của chính nó.

Senior tự duyệt: sửa tối thiểu trong `validateSsoToken`
theo đúng mẫu hosp, không đổi kiến trúc SSO, không chạm
route adopt/return-sso-home (hai caller giữ nguyên hợp
đồng: null = giữ phiên BFF còn sống hoặc về form đăng
nhập).

## 3. Development (phát triển)

Test `tests/unit/round47-s1-session.test.ts` (8 ca) viết
trước: đỏ 7/8 đúng kỳ vọng (phiên nguyên vẹn, expire=0,
ghi đè SIDELINED, ghi đè operator khác, đọc lại mất/lỗi,
expire treo, thiếu REDIS_URL), xanh 1 ca guard
expire-throw best-effort.

Sửa `src/lib/sso-adopt.ts`: khởi tạo client trong try
(lỗi cấu hình -> null); `expire` qua `withTimeout` 5 giây
như `get`; `expire` trả 0 -> null; đọc lại sau `expire`
và raw phải nguyên vẹn mới trả operator (đổi/mất/lỗi đọc
lại -> null fail-closed). `expire` throw/timeout vẫn
best-effort nếu raw còn nguyên ở lần đọc lại, giữ hành vi
cũ cho Redis chớp tắt.

## 4. Testing (kiểm thử)

- Trước sửa: test vòng 47 đỏ 7/8, xanh 1/8.
- Sau sửa, targeted: vòng 47 S1 (8), sso-adopt (17),
  vòng 46 S1 (10), vòng 30 S5 (6), vòng 20 S5 (15) —
  **5 file, 56/56 xanh**.
- Hồi quy session/auth/CSRF/must-change liên quan thêm
  23 file (vòng 18/19/24/27/29/30-S1/31/32/33/34/35/40/
  42/43/44/45, dot-r28-s2, dot-r39-s3, dot3352, dot3384,
  dot3395, dot3400) — **259/259 xanh**. Tổng targeted +
  hồi quy không trùng: **28 file, 315/315 xanh**. Redis
  giả lập hoàn toàn, không đăng nhập thật, không ghi thật.
- `tsc --noEmit` toàn app: chỉ 6 lỗi cú pháp có sẵn trên
  nền ở `src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx`
  (ngoài phạm vi session, không sửa ở slice này), không
  lỗi nào ở file vòng 47 S1. Không build theo lệnh giao
  việc.

## 5. Review (rà soát lại diff)

Diff chỉ chạm `src/lib/sso-adopt.ts` + test mới + tài
liệu này. Mỗi lần validate nay thêm một lệnh `get` xác
nhận (adopt/return-sso-home không phải đường nóng, mẫu
hosp đã chấp nhận). Tiếng Việt có dấu trong
comment/test/tài liệu.

Residual ghi rõ, không sửa mù ở slice này:

- 6 lỗi cú pháp tsc có sẵn ở `DutyDoctors.tsx` trên nền
  `00ea8cbcc` cần slice sở hữu trang chức vụ đóng; build
  nặng không chạy ở slice này nên chưa kết luận build.
- Builder catalog/users vẫn không nhận `req` nên response
  của các route đó không phát lại cookie trượt (no-store
  đã có từ vòng 33 S4); sửa cần chạm nhiều route danh mục
  ngoài phạm vi session thuần của slice này, để parent
  giao slice riêng nếu muốn đóng.

## 6. Publishing (phát hành)

Một commit duy nhất trên branch
`dot-r47-baseweb-s1-session` gồm `src/lib/sso-adopt.ts`,
test vòng 47 S1 và tài liệu này. Không merge, không push
— parent kiểm chứng và tích hợp.
