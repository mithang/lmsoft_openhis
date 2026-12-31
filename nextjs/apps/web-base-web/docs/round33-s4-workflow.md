# Vòng 33 slice S4 — session/no-store route dữ liệu (web-base-web)

Nền V2.2 `da3790666`, branch `dot-r33-baseweb-s4-session`.
Quy trình 6 bước: Planning → Review → Development → Testing →
Review → Publishing. Không merge/push (parent tích hợp), không
chạm HO71, không đăng nhập/ghi thật, không build Next.

## 1. Planning

Residual vòng 32 S5: 401 guard của các route dữ liệu riêng lẻ
chưa có `Cache-Control: no-store`. Rà lại thấy rộng hơn ghi chú
cũ: nhiều route sau guard cũng chưa qua `withSessionRefresh` nên
response dữ liệu đã xác thực không có no-store và cookie phiên
không trượt theo hoạt động ở các route đó. Cache trung
gian/trình duyệt có thể giữ menu theo vai trò, danh sách người
dùng/danh mục và phát lại sau đăng xuất/đổi tài khoản trên máy
dùng chung.

Phạm vi slice (một lỗ, họ builder/route dùng chung):

- Builder dùng chung `catalogOk/catalogError/catalogUnauthorized`
  (`src/lib/catalog.ts`) và `usersOk/usersError/usersUnauthorized`
  (`src/lib/users.ts`): phủ 17 route danh mục/cơ sở/ứng
  dụng/người dùng. Builder không nhận `req` nên gắn no-store
  tường minh mọi nhánh (200/401/502), không đổi shape/status.
- `/api/menu` và `/api/connection-status`: nhánh sau guard bọc
  `withSessionRefresh` (no-store + cookie trượt throttle 60
  giây), 401 guard no-store tường minh.
- `/api/nguoi-dung/[account]`: response thành công inline (hồ sơ
  người dùng) bọc `withSessionRefresh`; 400/404 sau guard
  no-store tường minh.

## 2. Review (trước khi sửa)

- Mẫu đã chốt vòng 27–32 S5: response xác thực qua
  `withSessionRefresh` (no-store khi phiên sống) hoặc no-store
  tường minh khi không qua helper (middleware/base 401, login,
  logout, sso-adopt). Slice này áp đúng mẫu, không mint/hồi sinh
  phiên, không đổi hợp đồng body/status.
- Ngoài phạm vi: các route `danh-muc` inline còn lại
  (`chan-doan`, `thuoc`, `hang-muc-thu-phi`, `nhom-thu-phi-manage`,
  `drug-*`, `bac-si` 400, `nguoi-dung` 400 validation) vẫn chưa
  no-store — ghi residual để vòng sau xử lý tiếp, tránh chồng
  slice song song.

## 3. Development

Test đỏ trước: `tests/unit/round33-s4-session.test.ts` 8/8 đỏ
(`cache-control` null mọi nhánh), sau khi thêm ca
`nguoi-dung/[account]` thì 2 ca mới đỏ tiếp trước khi vá route
đó. Upstream giả lập hoàn toàn (mock `baseapi`/`fetchSysUserPage`).

## 4. Testing

- `vitest run tests/unit/round33-s4-session.test.ts`: 10/10 PASS
  (builder catalog/users 200/401/502 no-store; menu 401/200/502
  no-store + Set-Cookie trượt sau throttle 60 giây;
  connection-status 401/200 no-store; chi tiết người dùng
  200/400/404 no-store).
- Hồi quy liên quan + typecheck: xem báo cáo slice/parent tích
  hợp kiểm live sau merge.

## 5. Review (sau khi sửa)

- Diff chỉ thêm header/bọc helper, không đổi logic nghiệp vụ,
  không đổi shape response; 401 guard không phát cookie.
- `withSessionRefresh` chỉ gắn no-store khi phiên còn sống và
  chỉ phát Set-Cookie khi qua throttle — đúng hợp đồng vòng 30.

## 6. Publishing

Chỉ commit branch slice, không merge/push, không chạm HO71.

## Residual

- Route `danh-muc` inline (`chan-doan`, `thuoc/[ypCode]`,
  `hang-muc-thu-phi(+[sfxmCode])`, `nhom-thu-phi-manage`,
  `drug-formulations`, `drug-usage`) và nhánh 400 validation
  inline (`bac-si-theo-chuc-vu`, `nguoi-dung`) chưa
  no-store/chưa qua
  `withSessionRefresh` — vòng sau.
- Builder catalog/users chưa trượt cookie (không có `req`);
  muốn trượt phải đổi chữ ký + ~45 call site, để vòng riêng.
- Chưa kiểm chứng live theo giới hạn slice; parent kiểm khi
  tích hợp.
