# Vòng 34 S4 — typed guards tầng mảng họ ứng dụng hệ thống (web-base-web)

Workflow 6 bước: Planning → Review → Development → Testing → Review → Publishing.

1. **Planning**: field-level họ catalog đã siết hết ở vòng 28 S5;
   tầng mảng đã chốt CashPay (26), StaffDuty/DutyStaff (27),
   SysItem/FailedCodeMessage (28), Depart (29), MajorClass (30),
   PatiArea/WardDeptRelation (31), Nation/Nationality/
   PatientNature (32). Họ catalog qua `fetchCatalog` còn lỏng duy
   nhất là ứng dụng hệ thống (`GET /api/applications`,
   `AuthAppRowSchema` ở `baseapi.ts`, GetRegAppList — residual
   vòng 32/33 S4 nêu tên): route chỉ truyền schema dòng nên trùng
   khóa chính/mảng thưa qua thành tổng ứng dụng giả 200. Làm trên
   branch/worktree riêng `dot-r34-baseweb-s4-typed` /
   `~/workspace/wt-r34-s4` từ V2.2 `efeccfbee`.
2. **Review (spec .NET)**: `SystemController.cs`
   `GetRegAppListAsync` SUCCESS vô điều kiện
   `BusResult<List<AuthAppVO>>`; `AppManageDmnService.GetRegAppList`
   `GetByWhere(zt == "1").Adapt<List<AuthAppVO>>()` nên `[]` là
   rỗng thật, `Data=null` không phải rỗng thật.
   `SysAuthAppEntity` (bảng `Sys_Auth_App`): `AuthId`
   `[SugarColumn(IsPrimaryKey = true)]` nên trùng authId là payload
   lệch spec; `AppId` `[Required]`, `GetAppInfo`/`GetAppFriend`
   tra cứu `GetFirstOrDefault` theo AppId nên trùng appId làm danh
   tính mơ hồ — đường svc (`BaseApiRegAppRowsSchema` vòng 18/19
   S1) và client (`regAppRowsState`) đã chốt trùng appId, vòng này
   đồng bộ đường catalog chứ không nới. So trùng bỏ khoảng trắng
   bao + không phân biệt hoa/thường theo so sánh SQL Server (tiền
   lệ khóa chuỗi catalog vòng 28/29 S4); mảng thưa có lỗ chốt
   tường minh như các họ catalog vòng 26–32.
3. **Development**: `BaseApiRegAppRowsSchema` thêm chốt mảng thưa
   tường minh + so trùng authId/appId chuẩn hóa trim/hoa-thường,
   route `GET /api/applications` nối schema mảng này qua
   `fetchCatalog` (đồng bộ đường svc cùng endpoint); lệch spec →
   `BAD_SCHEMA` → `catalogError` 502 tiếng Việt có dấu ("Không tải
   được danh sách ứng dụng hệ thống"). Không đổi field-level
   dot-2352/vòng 18 S1: `[]` rỗng thật, authType 0/null/biên
   int32, domain/host trắng thật, host thiếu, passthrough field
   lạ giữ nguyên; trùng appName/domain/host/authType khác
   authId+appId không chặn. Sau vòng này cả 13 caller
   `fetchCatalog` đều truyền rowsSchema.
4. **Testing**: test mới
   `round34-s4-typed-regapp-rows.test.ts` đỏ trên nền `efeccfbee`
   (3 fail/7 pass: trùng authId/appId khác hoa-thường, route chưa
   nối rowsSchema) → xanh 10/10 sau sửa; hồi quy catalog/ứng dụng
   liên quan 27 file/284 test pass (loại
   `round20-s3-premium.test.ts` 8 fail có sẵn trên nền
   `efeccfbee`, không liên quan diff này — đã verify chạy riêng
   trên cây chính); `tsc --noEmit` toàn app pass. Không
   `next build`/login sống trong slice này (RAM-gated, thuộc
   web-checker).
5. **Review**: tự rà diff — chỉ chạm `src/lib/baseapi.ts`, route
   `src/app/api/applications/route.ts`, test mới và doc này;
   không merge/push, không đụng HO71/Shell.tsx, không commit
   node_modules (symlink tạm để chạy test, đã gỡ trước commit).
6. **Publishing**: commit trên branch `dot-r34-baseweb-s4-typed`
   chờ parent verify/merge/push.

Residual: họ catalog qua `fetchCatalog` đã chốt tầng mảng toàn bộ
13/13 caller; guard lỏng còn ở các họ ngoài catalog (vd tầng mảng
người dùng trùng id/account trong một trang — residual vòng 33
S3, menu/cách dùng thuốc ở `baseapi.ts`); chưa live-check sau
login.
