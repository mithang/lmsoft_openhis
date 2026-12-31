# Vòng 43 — S5 session trang chủ web-base-web

- Nền: `a3111ee05` trên `V2.2`, branch
  `dot-r43-baseweb-s5-session`, worktree riêng
  `../lmsoft_openhis-wt-r43-s5` (sparse checkout phần
  `nextjs/apps/web-base-web` + `nextjs/packages` vì checkout
  đầy đủ chạm hạn ngạch đĩa; `node_modules` liên kết từ cây
  chính, không vào commit).
- Phạm vi duy nhất của slice S5: `src/lib/session.ts`,
  `tests/unit/round43-s5-session.test.ts` và tài liệu này.
  Không sửa middleware (review thấy hợp đồng hiện tại đúng),
  không đổi kiến trúc SSO, không đăng nhập thật, không dựng
  bản dựng, không tự hợp nhất (merge), không tự đẩy mã
  (push), không đụng cây HO71.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.
- Hai con số báo cáo tách bạch: ma trận mục giữ nguyên
  **112/112 mục** PASS live (slice này không tự nâng mục
  nào); vòng review là **43/100**, không thay thế số mục.
  Cổng xóa Web MVC chưa mở (chưa đủ 100 vòng review thật và
  parent chưa kiểm chứng để phê duyệt).

## 1. Planning (kế hoạch)

Review session trang chủ theo bốn trục được giao:

1. Trượt idle 30 phút, không đá cứng khi còn hoạt động
   (trần tuyệt đối 12 giờ giữ nguyên).
2. Đích `?next=` sau đăng nhập/nhận phiên SSO không
   open-redirect.
3. Cờ cookie phiên (HttpOnly, SameSite, Path, Secure,
   Max-Age) ở header cấp, phát lại và xóa.
4. CSRF same-site giữ nguyên (method ghi mọi path, GET phá
   trạng thái return-sso-home/sso-adopt).

Chỉ sửa lỗi thật chứng minh được bằng test đỏ trước; không
đổi kiến trúc SSO.

## 2. Review (rà soát, senior tự duyệt)

- Trục 1: `getSession` trượt idle 30 phút kẹp trần 12 giờ;
  `refreshSessionCookieHeader` phát lại cookie sau throttle
  60 giây với Max-Age trượt đầy đủ. Hoạt động ở phút 29 và
  58 giữ phiên, im lặng quá 30 phút mới hết hạn — khóa bằng
  test, không có defect ở tầng này.
- Trục 2: `resolveSafeNextPath` đưa đích lạ (`//host`,
  tuyệt đối, backslash, vùng cấm `/api/...`, `/login`, đoạn
  `..` lách) về `/`; middleware rewrite adopt cho khách có
  cookie SSO vào trang chủ mang `next=%2F` nội bộ, khách
  không cookie rewrite `/login` — khóa bằng test.
- Trục 4: POST same-site khác cổng bị chặn 403, cùng nguồn
  qua, GET trang chủ có phiên qua thẳng — khóa bằng test,
  không đổi.
- Trục 3 — **defect thật**: thuộc tính `Secure` chỉ gắn khi
  `NODE_ENV=production`. Triển khai https mà `NODE_ENV`
  không phải production (staging/custom server, đúng trường
  hợp web-base-hosp đã sửa ở dot-2792) cấp cookie phiên
  không `Secure`: trình duyệt được phép gửi id phiên qua
  http thường của cùng host, lộ id trên đường truyền không
  mã hóa nếu chạm bản http. Header xóa cookie cũng thiếu
  `Secure` tương ứng nên không khớp cookie đã cấp ở triển
  khai https đó.
- Residual ghi rõ, không sửa mù: trang chủ là RSC thuần
  (`requireOperator` trượt expiry phía máy chủ) và không gọi
  BFF phía client, nên Max-Age cookie chỉ phát lại qua các
  route BFF đã wiring `withSessionRefresh`. Refresh mù ở
  middleware đã bị loại từ dot-2390 vì gia hạn cả cookie
  chết/giả và chặn sso-adopt sau khi BFF restart mất store.
  Muốn cookie trượt theo điều hướng RSC thuần cần client
  poll `/api/auth/session` ở Shell/layout — ngoài phạm vi
  file của slice S5, đề xuất parent giao slice sở hữu Shell
  nếu muốn đóng residual này.

## 3. Development (phát triển)

Chỉ `src/lib/session.ts`:

- Thêm `sessionCookieSecureAttr()` (mẫu web-base-hosp
  dot-2792): `Secure` khi `NODE_ENV=production` **hoặc**
  `NEXT_PUBLIC_APP_URL` (địa chỉ công khai đã dùng cho
  metadataBase ở layout) bắt đầu `https://` không phân biệt
  hoa thường, sau khi cắt khoảng trắng hai đầu.
- Không có công tắc hạ `Secure` ở production; http nội
  bộ/demo `127.0.0.1`, URL trống/hỏng/không phải `https://`
  không bị ép `Secure` để không vỡ đăng nhập nội bộ.
- `sessionCookieHeader` và `clearSessionCookieHeader` dùng
  chung helper nên header xóa khớp cookie đã cấp;
  HttpOnly/SameSite=Lax/Path=/ và kẹp Max-Age giữ nguyên.

## 4. Testing (kiểm thử)

- Test đỏ trước khi sửa:
  `tests/unit/round43-s5-session.test.ts` chạy trên nền
  chưa sửa cho 2 test đỏ đúng defect (https công khai ngoài
  production thiếu `; Secure` ở header cấp và header xóa),
  6 test khóa hợp đồng còn lại xanh.
- Sau sửa, targeted:
  `vitest run tests/unit/round43-s5-session.test.ts` —
  8/8 test xanh.
- Hồi quy session/CSRF liên quan (round42/40/35/34/32/30
  S5, round29 S5 CSRF, round30 S1 CSRF, dot3395, dot-r39
  S3, cộng round43): 11 file, 100/100 test xanh.
- Không đăng nhập thật, không dựng bản dựng (build) ở slice
  này; kiểm chứng trực tiếp trên web thật thuộc web-checker
  của vòng.

## 5. Review (đọc lại diff)

- Diff mã nguồn chỉ chạm `src/lib/session.ts` (helper
  `Secure` + hai điểm dùng + chú thích), cộng test và tài
  liệu của slice. Không chạm middleware, Shell, globals,
  route hay kiến trúc SSO.
- Hành vi http nội bộ/demo không đổi (không `Secure`);
  production không đổi (luôn `Secure`); chỉ triển khai
  https ngoài production được siết thêm `Secure` ở cả cấp
  và xóa cookie.

## 6. Publishing (phát hành)

- Chỉ commit trên branch `dot-r43-baseweb-s5-session` để
  parent kiểm chứng, hợp nhất và đẩy mã. Slice không tự
  merge/push, không xóa Web MVC.
