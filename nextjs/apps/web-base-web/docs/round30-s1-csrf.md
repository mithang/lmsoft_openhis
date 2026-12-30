# Vòng 30 S1 — CSRF: đóng lỗ path mã hóa và GET hủy phiên

Nền V2.2 `1983409d3`, branch `dot-r30-baseweb-s1-csrf`. Phạm vi:
`src/middleware.ts`, `src/lib/csrf.ts`, test/docs riêng vòng 30 S1.
Không đụng `Shell.tsx`, không merge/push (parent Publishing).

## Quy trình

1. **Planning** — rà soát CSRF same-site vòng 29 S5 theo các trục
   method/path/origin parsing/host/port/proxy và request ghi ngoài
   `/api`. Kiểm kê: mọi route handler đều dưới `/api/*`, không
   server action, không webhook/callback; method ghi duy nhất là
   POST (login/logout/đổi mật khẩu/`/api/base`); GET phá trạng
   thái duy nhất là `/api/auth/return-sso-home` (hủy phiên BFF +
   xóa cookie), còn lại GET đọc hoặc sso-adopt (mint phiên theo
   danh tính SSO của chính người dùng, luồng điều hướng hợp lệ từ
   cổng SSO khác cổng — giữ nguyên, ghi residual).
2. **Review (senior tự duyệt)** — hai lỗ thật còn lại, sửa tối
   thiểu fail-closed, không đổi hợp đồng Origin/Referer/host/proxy
   vòng 29 đã khóa:
   - **Lỗ path:** vòng 29 chỉ kiểm method ghi khi pathname bắt
     đầu đúng `/api/`. `/api` thiếu slash, path mã hóa
     (`/%61pi/base`, `/api%2fbase`), `//api/base` và POST ngoài
     `/api` (server action/page handler tương lai) bỏ qua kiểm
     Origin; an toàn phụ thuộc cách Next chuẩn hóa/giải mã path
     khi định tuyến. Cổng không có hợp đồng ghi cross-origin hợp
     lệ nên method ghi **mọi path** phải cùng nguồn.
   - **Lỗ method:** GET/HEAD `return-sso-home` hủy phiên nhưng
     vòng 29 chỉ kiểm method ghi. `<img>` same-site cổng khác
     (cookie Lax vẫn đi kèm subresource same-site) hoặc điều
     hướng top-level cross-site (Lax vẫn đi kèm GET điều hướng)
     là logout CSRF. Liên kết hợp lệ duy nhất nằm trong chính
     cổng này hoặc gõ/bookmark trực tiếp.
3. **Development** — test đỏ trước
   (`tests/unit/round30-s1-csrf.test.ts`: 4 đỏ/3 xanh trên nền),
   rồi sửa:
   - `middleware.ts`: bỏ điều kiện tiền tố `/api/` cho method
     ghi; thêm cổng GET/HEAD cho `return-sso-home` so path sau
     `decodeURIComponent` (kèm biến thể slash cuối), dùng chung
     response 403 `CSRF_ORIGIN_FORBIDDEN`, lỗi tiếng Việt có
     dấu, `no-store`, không echo header client khai.
   - `lib/csrf.ts`: thêm `checkDestructiveGet` — Sec-Fetch-Site
     có mặt thì chỉ `same-origin`/`none` qua; thiếu Sec-Fetch-Site
     mà có Origin/Referer thì xét như `checkSameOrigin`; thiếu cả
     ba cho qua như điều hướng trực tiếp.
4. **Testing** — targeted vòng 30 + hồi quy vòng 29: 18/18 PASS;
   hồi quy middleware/session/security liên quan (dot3388,
   dot3395, dot517, sso-adopt, round20-s5, dot3349, dot3352):
   133/133 PASS; `tsc --noEmit` toàn app PASS. Không `next
   build`, không đăng nhập thật, không gọi upstream.
5. **Review** — đọc lại diff: chỉ 2 file nguồn + test + docs này;
   luồng hợp lệ giữ nguyên (POST cùng cổng mọi path qua,
   return-sso-home same-origin/none/không header/Referer cùng
   cổng qua, GET thường khác không bị cổng mới).
6. **Publishing** — chỉ commit branch slice; parent merge/push và
   kiểm tra live sau tích hợp.

## Residual (ghi rõ, không tự quyết ngoài phạm vi)

- Browser cũ không gửi Sec-Fetch-Site + trang tấn công suppress
  Referer vẫn gọi được `return-sso-home`; browser hiện đại luôn
  gửi Sec-Fetch-Site khi điều hướng/subresource nên đường chính
  đã đóng. Đóng triệt để cần đổi route sang POST (đổi hợp đồng
  gốc ReturnSSOHome + nút bấm) — việc của vòng riêng nếu parent
  duyệt.
- GET `sso-adopt` mint phiên theo danh tính SSO của chính người
  dùng: chặn same-site/cross-site sẽ vỡ luồng điều hướng hợp lệ
  từ cổng SSO khác cổng; rủi ro còn lại là login CSRF vào chính
  danh tính nạn nhân, mức thấp, giữ nguyên như vòng 29.
- Hợp đồng proxy vòng 29 giữ nguyên: `X-Forwarded-Host` phần tử
  đầu được tin khi có mặt (đúng khi reverse proxy vận hành thật
  ghi đè header; trang tấn công trong browser không tự gắn được
  header này trên request đơn giản cross-origin). Scheme không so
  (chỉ host:cổng) như đã ghi ở `lib/csrf.ts` vòng 29.
- Chưa kiểm chứng live trên cổng thật sau merge (parent/web-checker):
  cần thử POST nguồn lạ path mã hóa và GET return-sso-home
  same-site trên bản build tích hợp.
