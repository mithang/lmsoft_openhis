# Vòng 69 S1 — session web-base-web

Nền: V2.2 `b069a0668`. Branch slice: `dot-r69-baseweb-s1-session`
(worktree `~/workspace/wt-r69-s1`). Không merge/push, không đăng
nhập thật, không ghi cơ sở dữ liệu, không đụng HO71.

## Quy trình

Planning → Review → Development → Testing → Review → Publishing
(chỉ commit branch slice, parent tích hợp).

- Planning: phạm vi chỉ `src/lib/session.ts`,
  `tests/unit/round69-s1-session.test.ts` và tài liệu này.
- Review: đọc `session.ts`, `must-change-password.ts`, `csrf.ts`,
  `cookies.ts` và test S1 vòng 65/67/68 để tránh trùng (vòng 65
  gom biến thể cờ ở lớp guard; vòng 67/68 chốt bản sao operator
  mơ hồ/sai kiểu tại biên store).
- Development: viết test đỏ trước, sửa tối thiểu fail-closed.
- Testing: vitest targeted + hồi quy, `tsc --noEmit`.
- Review: đọc lại diff, tiếng Việt đầy đủ dấu trong nội dung
  hiển thị/tài liệu.

## Lỗ fail-open còn lại

`preserveKnownIdentity` (vòng 62) giữ trường danh tính đã biết
khi operator mới chỉ trình một trường, nhưng cờ hạn chế
`MustChangePassword` không được giữ tương tự. Phiên đang hạn
chế (mật khẩu tạm) mà `updateSessionOperator`/`rotateSessionId`
nhận operator cùng người nhưng thiếu cờ (snapshot enrich/menu
không mang cờ) hoặc cờ null/rác thì hạn chế bị xóa tại chỗ như
thể đã tự đổi mật khẩu. Absent không phải bằng chứng không ép
(vòng 28 phải enrich authoritative vì vậy), và
`updateSessionOperator` chỉ dành cho cập nhật operator không
kèm sự kiện bảo mật; đường xóa hạn chế hợp lệ là tự đổi mật
khẩu (`clearMustChangeSession` ghi cờ false tường minh rồi xoay
id) hoặc cờ false authoritative tường minh.

## Sửa

Trong `preserveKnownIdentity` (`src/lib/session.ts`): nếu phiên
đang sống bị hạn chế (một biến thể fold của cờ là `true`) và
operator mới không trình cờ boolean tường minh nào
(thiếu/null/rác) thì giữ hạn chế — ghi canonical
`mustChangePassword: true`, xóa biến thể rác để bản lưu không
mơ hồ. Cờ false tường minh vẫn xóa hạn chế, cờ true tường minh
vẫn hạn chế, phiên thường thiếu cờ vẫn thường; `[]`/false/null
thật của trường khác giữ nguyên.

## Kiểm chứng

- Test đỏ trước sửa: `round69-s1-session.test.ts` 3 failed /
  2 passed (cập nhật thiếu cờ, cờ null/rác, xoay thiếu cờ đều
  xóa hạn chế).
- Sau sửa: vòng 69 + 65/67/68 — 4 tệp, 22 test passed.
- Hồi quy thêm: vòng 60/62/63, vòng 32/35 và
  `dot-r28-s2-mustchange` — 6 tệp, 48 test passed.
- `tsc --noEmit -p tsconfig.json` (pnpm từ `nextjs/`): exit 0.

## Residual trung thực

- Chỉ kiểm chứng targeted bằng unit test, không đăng nhập thật,
  không kiểm tra trực tiếp trên web đang chạy, không build.
- Cờ false tường minh kèm biến thể rác vẫn xóa hạn chế theo
  ngữ nghĩa vòng 65 (false tường minh là bằng chứng
  authoritative); không siết thêm ở vòng này.
- `createSession` mint mới thiếu cờ vẫn là phiên thường theo
  hợp đồng hiện hành (đường login/sso-adopt tự hợp nhất cờ
  trước khi mint); vòng này chỉ chốt cập nhật/xoay trên phiên
  đang sống.
