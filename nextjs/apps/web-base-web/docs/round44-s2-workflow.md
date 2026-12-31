# Vòng 44 — S2 session/BFF web-base-web

- Nền: `46e4dcb29` trên `V2.2`, branch
  `dot-r44-baseweb-s2-session`, worktree riêng
  `~/workspace/wt-r44-s2-session`.
- Phạm vi duy nhất của slice S2: `src/lib/cookies.ts`,
  `src/lib/csrf.ts`, `src/lib/must-change-password.ts`,
  `src/app/api/auth/**`, `src/components/LogoutButton.tsx`,
  test mới `tests/unit/round44-s2-*.test.ts` và tài liệu
  này. Không sửa Shell/globals/form CRUD, không merge/push,
  không đụng HO71, không đăng nhập thật, không build, không
  commit `node_modules`/`.env.local`, không in secret.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.
- Hai con số báo cáo tách bạch: ma trận mục giữ nguyên
  **112/112 mục** PASS live (slice này không tự nâng mục
  nào); vòng review là **44/100**, không thay thế số mục.
  Cổng xóa Web MVC chưa mở (chưa đủ 100 vòng review thật và
  parent chưa kiểm chứng để phê duyệt).

## 1. Planning (kế hoạch)

Review session/BFF theo các trục được giao: cờ cookie
Secure/HttpOnly/SameSite/path/maxAge, trượt expiry, đăng
xuất xóa cookie + hủy phiên phía máy chủ, CSRF
same-site/đường mã hóa, cổng buộc đổi mật khẩu, đích
`?next=` không open-redirect, hình dạng 401 của session.
Chỉ sửa defect thật chứng minh được bằng test đỏ trước;
không defect thì guard test khóa hành vi.

## 2. Review (rà soát, senior tự duyệt)

Đọc toàn bộ phạm vi được sửa và đối chiếu chỉ-đọc
`lib/session.ts`, `lib/sso-adopt.ts`, `lib/safe-next.ts`,
`lib/sso-home.ts`, middleware. Kết luận từng trục:

- Cookie/trượt expiry: header cấp/phát lại/xóa dùng chung
  quyết định Secure (production hoặc địa chỉ công khai
  https, vòng 43 S5), HttpOnly/SameSite=Lax/Path=/,
  Max-Age kẹp [0, 1800]; trượt idle 30 phút, trần tuyệt
  đối 12 giờ. Không defect mới trong phạm vi.
- Đăng xuất: POST hủy phiên phía máy chủ + xóa cookie đủ
  cờ + no-store; phiên SSO giữ nguyên đúng kiến trúc SSO
  (quay lại cổng vẫn adopt được, như ReturnSSOHome gốc).
  Guard test khóa lại.
- CSRF: method ghi mọi path kiểm Origin/Sec-Fetch-Site
  fail-closed, GET phá trạng thái return-sso-home/sso-adopt
  có cổng riêng, Origin mang path (kể cả dạng mã hóa `%2f`)
  bị chặn. Guard test khóa ca path mã hóa + same-site khác
  cổng.
- `?next=`: luật chung `resolveSafeNextPath` chặn tuyệt
  đối/`//host`/backslash/đoạn chấm mã hóa/vùng cấm
  `/login`, `/api/...`. Guard test qua route adopt.
- Session 401: `{ok:false,user:null}` + no-store, không
  Set-Cookie. Guard test khóa hình dạng.
- **Defect thật ở cổng buộc đổi mật khẩu trong sso-adopt:**
  nhánh "cùng một người" (vòng 31 S5) giữ nguyên phiên BFF
  cũ mà không hợp nhất cờ MustChangePassword như nhánh
  mint — enrich authoritative từ DB (vòng 28 S2) chỉ chạy
  khi mint phiên mới. Quản trị đặt lại mật khẩu tạm (DB bật
  cờ) trong lúc phiên BFF cũ còn sống thì adopt cùng danh
  tính vẫn về đích với phiên không hạn chế, cổng bị bỏ qua
  tới hết trượt/trần 12 giờ; ngược lại đã tự đổi mật khẩu
  ở cổng khác (DB tắt cờ) vẫn bị đá về `/doi-mat-khau`
  hạn chế oan không tự lành.

Senior tự duyệt: sửa tối thiểu ngay trong route sso-adopt
(thuộc phạm vi), không đổi kiến trúc SSO, không thêm
revalidate định kỳ ngoài đường adopt.

## 3. Development (phát triển)

Test `tests/unit/round44-s2-session.test.ts` (9 ca) viết
trước: 3 ca defect đỏ đúng kỳ vọng (authoritative true bị
bỏ qua, authoritative false bị giữ hạn chế oan, snapshot
SSO bật cờ bị bỏ qua), 6 ca guard xanh.

Sửa `src/app/api/auth/sso-adopt/route.ts`: hợp nhất cờ
(authoritative thắng → snapshot SSO → thiếu cả hai mới giữ
cờ phiên cũ khi cùng danh tính, khác danh tính vẫn false
tường minh) TRƯỚC lối tắt cùng danh tính. Cờ hợp nhất
trùng cờ cũ và record còn sống sau await thì giữ nguyên
phiên/id như vòng 31; cờ lệch thì hủy phiên cũ, mint phiên
mới đúng cờ kèm operator SSO mới nhất. Enrich lỗi/thiếu
bằng chứng không tự tắt hạn chế đang có và không tự bật cờ.

## 4. Testing (kiểm thử)

- Trước sửa: test vòng 44 đỏ 3/9, xanh 6/9 (đúng 3 ca
  defect).
- Sau sửa, targeted + hồi quy liên quan: vòng 44 S2 (9),
  vòng 31 S5 (10), dot-r28-s2 must-change (17), vòng 43 S5
  (8), vòng 42 S5 (8), vòng 29 S5 CSRF (11), vòng 30 S1
  CSRF (7), dot-r39-s3 (8), sso-adopt (17) — **9 file,
  95/95 xanh**. Upstream giả lập hoàn toàn, không đăng
  nhập thật, không POST ghi thật.
- `tsc --noEmit` toàn app: 5 lỗi có sẵn ở
  `tests/unit/round42-s1-tree-selector-schema.test.ts`
  (import schema chưa có trong `lib/base-api`, ngoài phạm
  vi slice), không lỗi nào ở file vòng 44 S2. Không build
  theo lệnh giao việc.

## 5. Review (rà soát lại diff)

Diff chỉ chạm route sso-adopt + test mới + tài liệu này.
Nhánh khác danh tính/chưa có phiên giữ nguyên hợp đồng
vòng 28/31 (cờ người cũ không lây, hủy phiên cũ trước
mint). Tiếng Việt có dấu trong comment/test/tài liệu. Mỗi
lần adopt cùng danh tính nay gọi enrich authoritative một
lần (cache 60 giây theo userId@tổ chức ở `lib/baseapi`),
adopt không phải đường nóng nên chấp nhận được.

Residual ghi rõ, không sửa mù ở slice này:

- Phiên BFF đang dùng liên tục mà không qua adopt vẫn giữ
  cờ/operator chụp lúc mint tới hết trượt/trần 12 giờ;
  muốn ép tức thì khi quản trị đặt lại mật khẩu cần
  revalidate định kỳ hoặc tín hiệu từ backend — ngoài phạm
  vi file của slice, để parent quyết định giao slice sở
  hữu cơ chế đó.
- 5 lỗi tsc có sẵn ở test vòng 42 S1 (mục Testing) cần
  slice sở hữu `lib/base-api` đóng.

## 6. Publishing (phát hành)

Một commit duy nhất trên branch `dot-r44-baseweb-s2-session`
gồm route sso-adopt, test vòng 44 S2 và tài liệu này.
Không merge, không push — parent kiểm chứng và tích hợp.
