# Vòng 32 S4 — typed guards tầng mảng họ dân tộc/quốc tịch + tính chất bệnh nhân (web-base-web)

Workflow 6 bước: Planning → Review → Development → Testing → Review → Publishing.

1. **Planning**: field-level họ catalog đã siết hết ở vòng 28 S5;
   tầng mảng đã chốt CashPay (26), StaffDuty/DutyStaff (27),
   SysItem/FailedCodeMessage (28), Depart (29), MajorClass (30),
   PatiArea/WardDeptRelation (31). Họ còn lỏng tiếp theo ở tầng
   mảng là dân tộc/quốc tịch + tính chất bệnh nhân
   (`NationSchema`/`NationalitySchema`/`PatientNatureSchema`,
   route `GET /api/danh-muc/dan-toc`, `/quoc-tich`,
   `/tinh-chat-benh-nhan`, residual vòng 30/31 S4 nêu tên) — ba
   route chỉ truyền schema dòng nên trùng gjId/brxzbh/mảng thưa
   vẫn qua. Làm trên branch/worktree riêng
   `dot-r32-baseweb-s4-typed` / `~/workspace/wt-r32-s4` từ V2.2
   `1724b0198`.
2. **Review (spec .NET)**: `SystemController.cs`
   `GetsysNationList`/`GetsysNationalityList` SUCCESS vô điều
   kiện `List<SysNationVEntity/SysNationalityVEntity>` (view
   `V_S_xt_mz`/`V_S_xt_gj`). `SysNationDmnService.GetmzList` chỉ
   select `mzCode, mzmc, py` (`zt = '1'`), không select `mzId`
   nên `mzId` luôn 0 ở mọi dòng thật dù bảng gốc `xt_mz`
   `SysNationEntity.mzId`
   `[SugarColumn(IsPrimaryKey = true, IsIdentity = true)]` —
   không chốt trùng mzId được; `mzCode` không chứng minh duy
   nhất (không unique constraint trong entity, SQL gốc không
   DISTINCT) nên dân tộc chỉ chốt mảng thưa.
   `SysNationalityDmnService.GetgjList` select
   `gjId, gjCode, py, gjmc` (`zt = '1'`); bảng gốc `xt_gj`
   `SysNationalityEntity.gjId`
   `[SugarColumn(IsPrimaryKey = true, IsIdentity = true)]` nên
   trùng gjId là payload lệch spec (đối chiếu riêng residual
   vòng 31 yêu cầu: gjId có select thật, chốt được). Trùng
   gjCode khác gjId không chặn. `OrgServiceController.cs`
   `GetsysPatientNatureList` chặn OrganizeId trắng, còn lại
   SUCCESS vô điều kiện `List<SysPatientNatureEntity>`;
   `SysPatBasicInfoAppDmnService.GetBRXZListAsync` lọc
   `zt == "1" && OrganizeId == orgId`; bảng `xt_brxz`
   `brxzbh` `[Key]`
   `[DatabaseGenerated(DatabaseGeneratedOption.None)]` nên trùng
   brxzbh là payload lệch spec. Trùng brxz khác brxzbh không
   chặn. Mảng thưa có lỗ là lệch spec (mẫu vòng 26–31).
3. **Development**: thêm `NationRowsSchema` (chỉ chốt mảng
   thưa), `NationalityRowsSchema` (mảng thưa + trùng gjId PK
   identity) và `PatientNatureRowsSchema` (mảng thưa + trùng
   brxzbh `[Key]`) qua helper `catalogRowsSchema` vòng 27, ba
   route dan-toc/quoc-tich/tinh-chat-benh-nhan nối schema mảng
   qua `fetchCatalog`; lệch spec → `BAD_SCHEMA` →
   `catalogError` 502 tiếng Việt có dấu. Không đổi field-level
   vòng 21/25 S5: `[]` rỗng thật, mzId trùng 0 thật, gjId/
   brxzbh 0 đơn lẻ/biên int32, null cột nullable/audit,
   passthrough field lạ giữ nguyên; id NaN/Infinity/ngoài int32
   vẫn bị field-level chặn.
4. **Testing**: test mới
   `round32-s4-typed-nation-patientnature-rows.test.ts` đỏ trên
   nền `1724b0198` (21 fail/1 pass) → xanh 22/22 sau sửa; hồi
   quy catalog liên quan 12 file/183 test pass; `tsc --noEmit`
   toàn app pass. Không `next build`/login sống trong slice này
   (RAM-gated, thuộc web-checker).
5. **Review**: tự rà diff — chỉ chạm `catalog.ts`, ba route
   dan-toc/quoc-tich/tinh-chat-benh-nhan, test mới và doc này;
   không merge/push, không đụng HO71/Shell.tsx, không commit
   node_modules (symlink tạm để chạy test, đã gỡ trước commit).
6. **Publishing**: commit trên branch `dot-r32-baseweb-s4-typed`
   chờ parent verify/merge/push.

Residual: họ catalog qua `fetchCatalog` còn thiếu chốt tầng
mảng duy nhất là ứng dụng hệ thống (`GET /api/applications`,
`AuthAppRowSchema` ở `baseapi.ts`, GetRegAppList — danh tính
AppId cần đối chiếu spec riêng trước khi chốt trùng); guard
lỏng field-level còn ở `users.ts` (họ khác); chưa live-check
sau login.
