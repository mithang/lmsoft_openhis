# Vòng 34 slice S5 — session/no-store route danh mục inline (web-base-web)

Nền V2.2 `efeccfbee`, branch `dot-r34-baseweb-s5-session`.
Quy trình 6 bước: Planning → Review → Development → Testing →
Review → Publishing. Không merge/push (parent tích hợp), không
chạm HO71, không đăng nhập/ghi thật, không build Next.

## 1. Planning

Rà lại họ session/security (CSRF vòng 29/30, no-store vòng
27/30/32/33, xoay id vòng 30–32) tìm một lỗ fail-open còn
lại. Residual vòng 33 S4 ghi rõ chưa đóng: các route danh mục
inline `chan-doan`, `thuoc` (+`[ypCode]`),
`hang-muc-thu-phi` (+`[sfxmCode]`), `nhom-thu-phi-manage`,
`drug-formulations`, `drug-usage` và nhánh 400 validation
inline (`bac-si-theo-chuc-vu`, `nguoi-dung`) chưa có
`Cache-Control: no-store`, chưa qua `withSessionRefresh`. Rà
lại vòng này thấy thêm 401 guard của `visit-num` cùng họ
(nhánh sau guard của route này đã qua helper từ dot-3395).

Lỗ: response dữ liệu đã xác thực (200) lẫn lỗi sau guard
(400/404/502) và 401 guard không khai no-store nên cache
trung gian/trình duyệt được phép giữ và phát lại sau đăng
xuất/đổi tài khoản trên máy dùng chung; cookie phiên cũng
không trượt theo hoạt động ở các route này.

## 2. Review (senior tự duyệt trước khi sửa)

- Áp đúng mẫu đã chốt vòng 27–33, không đổi shape/status/body:
  401 guard gắn no-store tường minh, không qua
  `withSessionRefresh` (không phát cookie cho phiên chết);
  mọi nhánh sau guard bọc `withSessionRefresh` (no-store khi
  phiên sống + Set-Cookie trượt throttle 60 giây) kèm header
  no-store tường minh trong response để phiên chết giữa lúc
  chờ upstream cũng không để dữ liệu đã xác thực vào cache.
- Không mở lại quyết định residual vòng 30 về GET
  `sso-adopt` (luồng điều hướng hợp lệ từ cổng SSO khác cổng;
  rủi ro login CSRF vào chính danh tính nạn nhân đã ghi rõ).
- Ngoài phạm vi, ghi residual: hai nhánh 400 parse body của
  `baseBffPost` (`src/lib/base-bff.ts`, sau guard nhưng chưa
  no-store/chưa trượt cookie) và builder catalog/users chưa
  trượt cookie (không có `req`, residual vòng 33).

## 3. Development

Test đỏ trước: `tests/unit/round34-s5-session.test.ts` 11/11
đỏ trên nền (`cache-control` null mọi nhánh, status đúng),
upstream giả lập hoàn toàn (mock `manage-api`/`baseapi`/
`code-lookups-server`, giữ nguyên hàm lọc/phân trang thật).
Sau đó sửa 11 file route theo mẫu ở mục 2, chú thích tiếng
Việt có dấu tại guard/nhánh validation.

## 4. Testing

- Targeted: `vitest run tests/unit/round34-s5-session.test.ts`
  11/11 PASS — từng route phủ 401/400/404/200/502 theo nhánh
  thật của route (nhom-thu-phi-manage không có nhánh 400 tới
  được), 400 validation bac-si/nguoi-dung, 401 visit-num
  không Set-Cookie, và ca qua throttle 60 giây phát lại
  Set-Cookie trượt.
- Hồi quy liên quan 14 file/161 test PASS: vòng 27/30/31/32
  S5 session, vòng 29 S5 + 30 S1 CSRF, vòng 33 S4 session,
  vòng 33 S5 guard tiếng Việt có dấu toàn src, dot3395,
  dot3348, dot3353, visit-num-dot161, users-dot56.
- `tsc --noEmit -p tsconfig.json` toàn app PASS (exit 0).
- Không `next build`, không đăng nhập thật, không gọi
  upstream thật.

## 5. Review (sau khi sửa)

- Diff chỉ thêm header/bọc helper + chú thích; không đổi
  logic nghiệp vụ, shape, status hay thông điệp lỗi.
- Quét lại `NextResponse.json` trong `src/app/api`: các
  response còn lại đều đã có no-store tường minh, qua builder
  catalog/users (vòng 33) hoặc qua `withSessionRefresh`;
  ngoại lệ duy nhất là `/api/health` hằng số công khai không
  đọc phiên (cố ý) và hai nhánh parse 400 của `baseBffPost`
  ghi residual ở mục 2.

## 6. Publishing

Chỉ commit branch slice, không merge/push, không chạm HO71.
Parent tích hợp và kiểm live sau merge (kỳ vọng: các route
trên trả `Cache-Control: no-store` mọi nhánh, cookie trượt
sau 60 giây hoạt động).

## Residual

- `baseBffPost` 400 parse body (JSON hỏng/không phải đối
  tượng) sau guard chưa no-store/chưa qua
  `withSessionRefresh` — vòng sau, tránh chồng slice song
  song chạm `lib/base-bff.ts`.
- Builder catalog/users chưa trượt cookie (residual vòng 33,
  cần đổi chữ ký + nhiều call site).
- GET `sso-adopt` giữ nguyên theo quyết định vòng 30 (mục 2).
- Chưa kiểm chứng live theo giới hạn slice; parent kiểm khi
  tích hợp.
