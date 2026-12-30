# Vòng 33 S3 — typed guards field-level họ người dùng (web-base-web)

Workflow 6 bước: Planning → Review → Development → Testing → Review → Publishing.

1. **Planning**: họ dân tộc/quốc tịch + tính chất bệnh nhân tầng
   mảng đã chốt ở vòng 32 S4 (`NationRowsSchema`/
   `NationalityRowsSchema`/`PatientNatureRowsSchema` trên nền
   `da3790666`), nên slice này chốt họ còn lỏng tiếp theo được
   residual vòng 32 S4 nêu tên: field-level `users.ts`
   (`SysUserRowSchema`, route `GET /api/nguoi-dung` và
   `/api/nguoi-dung/[account]`). Làm trên branch/worktree riêng
   `dot-r33-baseweb-s3-typed` / `~/workspace/wt-r33-s3` từ V2.2
   `da3790666`.
2. **Review (spec .NET)**: `SysUserController.
   GetPagintionUserListAsync` trả `PageResponseRow<List<
   SysUserVO>>`; `SysUserDmnService.GetPagintionUserList` dựng
   `new SysUserVO` với Account/Id/TopOrganizeId/LanguageType/
   Locked/zt từ `a=SysUserVEntity`, gh/Name/DepartmentCode/
   OrganizeId từ `c` (LEFT JOIN staff), DepartmentName từ `d`
   (LEFT JOIN khoa), OrganizeName gán orgName (có thể null),
   UserPassword/UserSecretkey gán null tường minh. `SysUserVO`:
   gh/Name/DepartmentCode/DepartmentName/OrganizeId/OrganizeName
   string; `SysUserVEntity`: Id/TopOrganizeId/Account
   `[Required]` string, LanguageType `string?`, Locked `bool?`,
   zt `[Required]` string nhưng live có thể null (dot-2254) nên
   giữ null thật. Newtonsoft serialize mọi property kể cả null
   nên thiếu field là lệch hợp đồng.
3. **Development**: gỡ guard lỏng dot-2075/2076 khỏi `users.ts`;
   `SysUserRowSchema` nay chuỗi nullable bắt buộc có mặt cho
   gh/name/departmentCode/departmentName/organizeId/
   organizeName/languageType/zt, chuỗi không trắng cho danh
   tính id/topOrganizeId/account, `locked` chỉ bool/null thật.
   `SysUserPageDataSchema` dùng thẳng schema dòng đã strict
   (bỏ lớp extend danh tính trùng). Lệch spec → `BAD_SCHEMA` →
   `usersError` 502 tiếng Việt có dấu. Không đổi hợp đồng
   client: `[]` rỗng thật, dòng LEFT JOIN null, zt/locked/
   languageType null, passthrough field lạ (vd
   mustChangePassword) và loại userPassword/userSecretkey ở
   `toPublicUser` giữ nguyên. Ba test cũ khẳng định hành vi lỏng
   (users-dot56 zt số, dot2075, dot2076) cập nhật theo spec.
4. **Testing**: test mới `round33-s3-typed-users-field.test.ts`
   đỏ trên nền `da3790666` (6 fail/3 pass) → xanh 9/9 sau sửa;
   hồi quy users/catalog liên quan 14 file/143 test pass;
   `tsc --noEmit` toàn app pass. Không `next build`/login sống
   trong slice này (RAM-gated, thuộc web-checker).
5. **Review**: tự rà diff — chỉ chạm `src/lib/users.ts`, test mới,
   ba test cũ nêu trên và doc này; không merge/push, không đụng
   HO71/Shell.tsx, không commit node_modules (symlink tạm để chạy
   test, đã gỡ trước commit).
6. **Publishing**: commit trên branch `dot-r33-baseweb-s3-typed`
   chờ parent verify/merge/push.

Residual: họ catalog qua `fetchCatalog` còn thiếu chốt tầng
mảng duy nhất là ứng dụng hệ thống (`GET /api/applications`,
`AuthAppRowSchema` ở `baseapi.ts`, GetRegAppList — danh tính
AppId cần đối chiếu spec riêng trước khi chốt trùng, residual
vòng 32 S4); tầng mảng người dùng (trùng id/account trong một
trang) chưa chốt; chưa live-check sau login.
