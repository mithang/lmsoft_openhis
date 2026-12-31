# Vòng 70 S1 — session web-base-web

Nền: V2.2 `f38561ccd`. Branch slice:
`dot-r70-baseweb-s1-session` (worktree
`~/workspace/wt-r70-s1-session`). Không merge/push, không
đăng nhập thật, không ghi cơ sở dữ liệu, không đụng HO71,
không build Next.js.

## Quy trình

Planning → Review → Development → Testing → Review →
Publishing (chỉ commit branch slice, parent tích hợp).

- Planning: phạm vi chỉ `src/lib/session.ts`,
  `tests/unit/round70-s1-session.test.ts` và tài liệu này
  (trong nhóm tệp session/must-change-password/cookies
  được phép; vòng này chỉ cần sửa `session.ts`).
- Review: đọc `session.ts`, `must-change-password.ts`,
  `cookies.ts`, đường adopt/logout/rotate/update và test S1
  vòng 62/67/69 để tránh trùng (vòng 62 chứng minh cùng
  người, vòng 67 từ chối biến thể fold lệch nhau tại biên
  store, vòng 69 giữ hạn chế MustChangePassword khi cập
  nhật/xoay thiếu cờ).
- Development: viết test đỏ trước, sửa tối thiểu
  fail-closed.
- Testing: vitest targeted + hồi quy, `tsc --noEmit`.
- Review: đọc lại diff, tiếng Việt đầy đủ dấu trong nội
  dung hiển thị/tài liệu.

## Lỗ fail-open còn lại

Biến thể fold của danh tính đứng một mình (chỉ
`UserId`/`UserCode`, không có khóa canonical) qua được
chốt nhất quán vòng 67 vì một giá trị duy nhất không tự
lệch, nhưng chốt chứng minh cùng người vòng 62 và kiểm tra
danh tính chỉ đọc khóa canonical. Cập nhật/xoay trình một
trường canonical khớp của người cũ kèm biến thể của người
khác (ví dụ `{userCode:'NV01', UserId:'u2'}` trên phiên
`u1`/`NV01`) được chấp nhận, rồi `preserveKnownIdentity`
ghi canonical `userId` của người cũ cạnh biến thể `UserId`
của người kia — bản lưu mơ hồ hai danh tính đúng dạng vòng
67 đã từ chối: đầu đọc canonical hiểu một người, đầu đọc
fold và phía .NET bind JSON không phân biệt hoa-thường
hiểu người kia. Đường adopt `normalizeOperator` vòng 56 đã
gom biến thể về canonical trước khi mint, biên store chưa
gom nên chốt cùng người bị mù trước biến thể; ngược lại
biến thể cùng người đứng một mình bị coi trắng danh tính
dù đầu đọc fold thấy rõ danh tính.

## Sửa

Trong `snapshotOperator` (`src/lib/session.ts`), sau chốt
nhất quán vòng 67/68: gom biến thể fold của hai trường
danh tính `userId`/`userCode` về khóa canonical duy nhất
trong bản sao sẽ lưu và bỏ khóa biến thể. Giá trị đã nhất
quán nên không tự đoán khi lệch (lệch vẫn bị từ chối như
cũ); null/trắng thật của biến thể duy nhất giữ nguyên giá
trị, `[]`/false/0 thật và passthrough lạ không đổi, hạn
chế MustChangePassword vòng 69 giữ nguyên. Nhờ đó chốt
cùng người đối chiếu được cả biến thể — biến thể người
khác bị từ chối như mâu thuẫn canonical ở cập nhật/xoay,
phiên cũ không bị đụng — và bản lưu không còn khóa biến
thể danh tính mơ hồ ở cả mint/cập nhật/xoay.

## Kiểm chứng

- Test đỏ trước sửa: `round70-s1-session.test.ts` 5 failed
  / 0 passed (cập nhật kèm `UserId` người khác được chấp
  nhận, xoay kèm `UserCode` người khác xoay thành công,
  biến thể cùng người bị coi trắng danh tính, mint chỉ có
  biến thể bị từ chối, biến thể trắng sống cạnh canonical
  được giữ lại).
- Sau sửa: vòng 70 + 62/63/65/67/68/69 — 7 tệp, 37 test
  passed.
- Hồi quy thêm: vòng 60/61/64, `dot-r28-s2-mustchange`,
  `sso-adopt` — 5 tệp, 48 test passed.
- `tsc --noEmit -p tsconfig.json`: exit 0.
- Chạy test bằng `node_modules` symlink từ cây chính
  (worktree không có sẵn), symlink đã gỡ trước khi commit,
  không nằm trong diff.

## Residual trung thực

- Chỉ kiểm chứng targeted bằng unit test, không đăng nhập
  thật, không kiểm tra trực tiếp trên web đang chạy, không
  build.
- Biến thể nhất quán của trường đã biết ngoài danh tính
  (cờ quyền/cơ sở/danh sách vai trò) vẫn giữ nguyên như
  vòng 67/68; vòng này chỉ gom hai trường danh tính vì
  chốt cùng người và `preserveKnownIdentity` phụ thuộc
  trực tiếp vào chúng.
- Biến thể danh tính không liệt kê được vẫn bị
  `copyOperator` bỏ qua theo hướng fail-closed như cũ.
