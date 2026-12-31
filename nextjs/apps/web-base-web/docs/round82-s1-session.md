# Vòng 82 S1 — ack mustChangeEnforced mơ hồ fail-closed (web-base-web)

Nền V2.2 `6c4ab5a5d`, branch `dot-r82-baseweb-s1`, worktree
`~/workspace/wt-r82-s1`. Quy trình Planning → Review →
Development → Testing → Review → Publishing (Publishing do
parent tích hợp; slice không merge/push). Ma trận 112/112 mục
PASS live, vòng review 82/100, Web MVC chưa xóa — slice này
không đổi các con số đó.

## Planning / Review

Phạm vi duy nhất: session/auth/CSRF. Đã rà `src/lib/session.ts`,
`csrf.ts`, `must-change-password.ts`, `sso-adopt.ts`,
`identity-sig.ts`, `identity-text.ts`, `app-org-auth.ts` và
`src/app/api/auth/**` đối chiếu các chốt vòng trước (fold
MustChangePassword/identitySig mở rộng, trùng khóa query GET
`/api/base` vòng 81, session store biên, CSRF
slash/backslash/Origin). Lỗ thật còn lại nằm ở ack
`mustChangeEnforced`:

- Cờ hạn chế gom biến thể fold theo luật "một true là bật"
  (vòng 65/76/77) vì true ở đó là hạn chế — fail-closed.
- Ack bị áp cùng luật "một true là đã ép", nhưng cực tính
  ngược: true ở ack là khẳng định cột DB đã ép thật. Payload
  mơ hồ `{mustChangeEnforced:false, biến thể fold:true}` (cấp
  ngoài lẫn trong `result`, hoặc hai biến thể `result` lệch
  nhau) bị báo thành đã ép dù một phía tường minh nói chưa
  ép — bảo đảm giả, đúng dạng payload cờ lệch nhau mà
  `normalizeOperator` vòng 56 và `clearSsoMustChangePassword`
  vòng 28 đã từ chối.
- Backend thật (`BaseController.UserStaff.cs`) chỉ phát một
  khóa canonical duy nhất trong `result`; biến thể lệch nhau
  không phải luồng hợp lệ nào.

## Development

- `src/lib/must-change-password.ts`: `ackMustChangeEnforced`
  gom mọi giá trị ack (cấp ngoài + mọi biến thể `result` qua
  fold đầy đủ vòng 77) và chỉ trả `true` khi có ít nhất một
  giá trị và mọi giá trị đều đúng boolean `true`. Lệch nhau
  (kể cả `null`/`0`/`'true'`/`[]` cạnh `true`) → `false`
  trung thực như thiếu ack. Ack `true` nhất quán mọi biến
  thể, `false`/`0`/`null`/`[]` thật và thiếu ack giữ nguyên.
- `tests/unit/round82-s1-session.test.ts` (mới): khóa hành vi
  trên. Test đỏ trước khi sửa: 2 failed / 2 passed (hai ca
  mơ hồ trả `true` thay vì `false`).
- `tests/unit/round76-s1-session.test.ts`: sửa đúng một kỳ
  vọng stale khóa hành vi cũ ("một biến thể true vẫn là đã
  ép" → `false`), ghi rõ vòng 82 tại chỗ.

## Testing

- Targeted + hồi quy must-change (heap 768):
  `round82` + `round76` + `round65` + `round77` +
  `dot-r28-s2-mustchange` — 5 file, 40/40 test PASS.
- `tsc --noEmit` (heap 768, RAM available ~1344MB lúc chạy):
  OOM heap ở ~768MB sau ~163 giây, không ra kết quả kiểu —
  ghi thật là chưa chạy xong, không suy từ targeted test.
  Thay đổi chỉ gom mảng `unknown[]` trong một hàm, targeted
  vitest transform/collect đã qua.

## Review / residual

- Không đổi nghiệp vụ, route, UI, mẫu 3 hay tiếng Việt hiển
  thị; chỉ siết một hàm ack phía server.
- Residual trung thực: ack vẫn chỉ là báo cáo trạng thái ép
  cờ, không tự nó ép/xóa cờ; nguồn thật vẫn là cột DB +
  enrich authoritative. Payload ack `result` không phải
  object (mảng/chuỗi) không đóng góp giá trị ack như cũ —
  ack cấp ngoài `true` tường minh vẫn được tin. Các residual
  đã ghi ở vòng trước (browser cũ không Sec-Fetch-Site,
  cookie tossing cần `__Host-` khi có domain thật) ngoài
  phạm vi slice này, không bịa sửa.
