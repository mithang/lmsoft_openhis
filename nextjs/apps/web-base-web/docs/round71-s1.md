# Vòng 71 S1 — session web-base-web

Nền: V2.2 `01b95e5d2`. Branch slice:
`dot-r71-baseweb-s1-session` (worktree
`~/workspace/wt-r71-s1-session`). Không merge/push, không
đăng nhập thật, không ghi cơ sở dữ liệu, không đụng HO71,
không sửa Shell.tsx, không build Next.js. Ma trận
112/112 mục PASS live và vòng review 71/100 là hai con số
tách bạch; vòng này không đổi ma trận.

## Quy trình

Planning → Review → Development → Testing → Review →
Publishing (chỉ commit branch slice, parent tích hợp).

- Planning: phạm vi chỉ `src/lib/session.ts`,
  `tests/unit/round71-s1-session.test.ts` và tài liệu này
  (trong nhóm tệp session/must-change-password/cookies/env
  được phép; vòng này chỉ cần sửa `session.ts`).
- Review: đọc `session.ts`, `must-change-password.ts`,
  `cookies.ts`, `env.ts`, OperatorModel.cs gốc và test S1
  vòng 67–70 để tránh trùng (vòng 67 từ chối biến thể fold
  lệch nhau tại biên store, vòng 68 xét đủ trường gồm bí
  mật token/access_token, vòng 69 giữ hạn chế
  MustChangePassword khi cập nhật/xoay thiếu cờ, vòng 70
  gom biến thể hai trường danh tính về canonical và ghi
  residual trường đã biết ngoài danh tính).
- Development: viết test đỏ trước, sửa tối thiểu
  fail-closed.
- Testing: vitest targeted + hồi quy, `tsc --noEmit`.
- Review: đọc lại diff, tiếng Việt đầy đủ dấu trong nội
  dung hiển thị/tài liệu.

## Lỗ fail-open còn lại

Biến thể fold của trường đã biết ngoài danh tính (cơ sở
`TopOrganizeId`, cờ quyền `IsAdministrator`/`IsRoot`,
`RoleIdList`, `NeedChooseOrgFlag`, trường phụ `UserName`)
đứng một mình qua được chốt nhất quán vòng 67/68 vì một
giá trị duy nhất không tự lệch, nhưng vẫn vào store nguyên
khóa biến thể. Đầu đọc canonical của BFF
(`operator.topOrganizeId`/`isAdministrator`/`roleIdList`)
không thấy giá trị thật: cơ sở bị coi thiếu nên nhiều
đường lùi về cơ sở demo, quyền/vai trò bị coi không có ở
đầu canonical trong khi đầu đọc fold và phía .NET bind
JSON không phân biệt hoa-thường lại thấy — bản lưu mơ hồ
đúng họ vòng 67/70. Biến thể trùng nhất quán cạnh
canonical cũng sống sót trong bản lưu: caller lấy bản sao
`getSession`, sửa trường canonical (enrich cơ sở/quyền)
rồi cập nhật lại thì biến thể cũ lệch giá trị mới và chốt
vòng 67 từ chối cập nhật hợp lệ. Cờ `MustChangePassword`
dạng biến thể false đứng một mình cũng lưu nguyên biến
thể, khóa canonical vắng mặt.

## Sửa

Trong `snapshotOperator` (`src/lib/session.ts`), sau chốt
nhất quán vòng 67/68: gom biến thể fold của mọi trường
OperatorModel đã biết (chuỗi/cờ boolean/danh sách/bí mật
null) về khóa canonical duy nhất trong bản sao sẽ lưu và
bỏ khóa biến thể, mở rộng đúng cơ chế danh tính vòng 70.
Giá trị đã nhất quán nên không tự đoán khi lệch (lệch vẫn
bị từ chối như cũ); null/false/`[]`/0 thật và passthrough
lạ giữ nguyên giá trị. Cờ hạn chế có boolean thì gom theo
ngữ nghĩa hợp nhất vòng 65 — một biến thể true (kể cả
không liệt kê được) là canonical `mustChangePassword:
true` duy nhất, chỉ false tường minh là canonical false
duy nhất — còn thiếu/null/rác giữ nguyên để chốt giữ hạn
chế vòng 69 còn phân biệt absent với false tường minh.

## Kiểm chứng

- Test đỏ trước sửa: `round71-s1-session.test.ts` 6 failed
  / 0 passed (mint biến thể cơ sở/quyền/vai trò đứng một
  mình lưu nguyên biến thể, bản sao sửa canonical bị biến
  thể cũ chặn khi cập nhật lại, cập nhật biến thể đứng một
  mình không đổi canonical, xoay cờ biến thể false không
  lưu canonical false, cờ biến thể true sống cạnh
  canonical, biến thể null sống cạnh canonical).
- Sau sửa: vòng 71 + 65/67/68/69/70 — 6 tệp, 33 test
  passed.
- Hồi quy thêm: vòng 60/61/62/63/64,
  `dot-r28-s2-mustchange`, `sso-adopt`,
  `dot3384-baseweb-session-secret` — 8 tệp, 71 test
  passed.
- `tsc --noEmit -p tsconfig.json`: exit 0.
- Chạy test bằng `node_modules` symlink sẵn trong
  worktree, không nằm trong diff/commit.

## Residual trung thực

- Chỉ kiểm chứng targeted bằng unit test, không đăng nhập
  thật, không kiểm tra trực tiếp trên web đang chạy,
  không build.
- Trường passthrough lạ ngoài OperatorModel đã biết (ví dụ
  `menuAppId`) vẫn giữ nguyên khóa như cũ; biến thể của
  chúng không được gom ở vòng này.
- Cờ hạn chế thiếu/null/rác vẫn giữ nguyên dạng trình kèm
  khi mint phiên thường (ngữ nghĩa vòng 65/69); chỉ khi có
  boolean mới gom về canonical duy nhất.
- Biến thể danh tính/trường đã biết không liệt kê được vẫn
  bị `copyOperator` bỏ qua theo hướng fail-closed như cũ,
  trừ cờ hạn chế true được quét giữ lại.
