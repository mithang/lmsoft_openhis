# Vòng 63 S4 — typed fail-closed menu trùng id + operator secret (web-base-web)

Nền: V2.2 `72e228fbf`, nhánh `dot-r63-baseweb-s4-typed`, worktree
`~/workspace/wt-r63-s4`. Phạm vi duy nhất: `src/lib/baseapi.ts`,
test `tests/unit/round63-s4*.test.ts`, tài liệu này. Không
merge/push, không chạm HO71.

## Planning

Rà residual vòng 54–62: họ `paged` 25/25, `rows` 23/23, `any`,
`row` đã đóng ở `base-api.ts`; `baseapi.ts` còn hai chỗ lỏng:

- `BaseApiMenuRowsSchema` (dot-2337) chỉ typed từng dòng, trùng
  id menu vẫn qua thành tổng menu giả ở trang chủ/
  connection-status (caller chỉ đọc `.length`), `/api/menu` mới
  dedupe lặng.
- `BaseApiOperatorModelSchema` (vòng 61) khai `token`/
  `access_token` chuỗi nullable + passthrough nên secret
  non-null (kể cả `userPassword`/`userSecretkey` biến thể
  hoa-thường) lọt nguyên văn vào object BFF.

## Review (spec gốc, đối chiếu trực tiếp mã .NET)

- Menu: `SysConfigDmnService.GetMenuList` overload tổ chức,
  nhánh vai trò dựng `list` từ `roleIdList` phiên rồi
  `list.AddRange(dbModules)` theo vai trò DB của `userId` — hai
  tập chồng nhau nên trùng id giống hệt là dữ liệu thật, không
  được fail oan. Nhưng `Sys_Module.Id` là khóa chính nên trùng
  id khác nội dung là payload mơ hồ/lệch spec. Senior tự phê
  duyệt mẫu cây lựa chọn vòng 50: giống hệt gộp còn một, khác
  nội dung fail; so id bỏ khoảng trắng bao + không phân biệt
  hoa-thường theo SQL Server.
- Operator: `SysUserVDmnService.BuildLoginStatusOpr` dựng
  `OperatorModel` không bao giờ gán `token`/`access_token` hay
  mật khẩu/secret, nên non-null là lệch spec/rò secret (mẫu
  `GetSysUserPage` vòng 62), không phải dữ liệu thật cần giữ.

## Development

`src/lib/baseapi.ts` duy nhất:

- Menu: mảng thưa có lỗ fail tường minh; trùng id giống hệt
  (so canonical mọi trường kể cả passthrough) gộp còn một;
  trùng id khác nội dung fail. `null` rỗng thật -> `[]`, `[]`,
  `px` 0/null, `zt` `'0'` và trường lạ passthrough giữ nguyên.
- Operator: `token`/`Token`/`access_token`/`AccessToken` chỉ
  null/thiếu; superRefine quét mọi khóa secret biến thể
  hoa-thường (`token`, `access_token`, `accesstoken`,
  `userpassword`, `usersecretkey`, `password`, `secretkey`,
  `secret`) non-null thì fail. Null/thiếu thật và trường lạ
  khác passthrough giữ nguyên; `Data=null` thật giữ nguyên.

## Testing

- Mới `tests/unit/round63-s4-typed.test.ts` (7 test): đỏ trước
  4 failed/3 passed, xanh sau. Phủ null/`[]`/px 0/null thật,
  trùng giống hệt gộp, trùng khác nội dung/hoa-thường/khoảng
  trắng bao/trường lạ fail, mảng thưa fail, token/secret
  non-null mọi biến thể fail, null thật giữ.
- Test cũ khóa trực tiếp: round61/62 S4 + dot2337 (22/22 PASS
  cùng test mới), dot-r28 must-change + dot2116/2239/2282 +
  round55 S1 (34/34 PASS). Chạy trong worktree bằng symlink
  `node_modules` từ cây chính, đã gỡ sau khi chạy.
- `tsc --noEmit -p tsconfig.json` PASS (exit 0). Không build
  (RAM khả dụng thấp), không đăng nhập, không gọi live.

## Review sau sửa / residual

- `DrugFormulationUsage` trùng cặp (jxCode, yfCode) vẫn chưa
  chốt: khóa chính `Id` identity không nằm trong VO, chưa có
  chứng cứ ràng buộc duy nhất của cặp — giữ residual như vòng
  61 đã ghi, không tự bịa khóa.
- Chưa kiểm live: menu thật của tài khoản demo nếu có trùng id
  khác nội dung do dữ liệu vendor nạp ngoài repo sẽ trả lỗi
  tường minh thay tổng giả — web-checker vòng này mở thật trang
  chủ/menu để xác nhận.
- Không đổi allowlist/kind/giao diện, không ghi dữ liệu.

## Publishing

Commit trên nhánh `dot-r63-baseweb-s4-typed` để parent
verify/merge; worker không merge/push.
