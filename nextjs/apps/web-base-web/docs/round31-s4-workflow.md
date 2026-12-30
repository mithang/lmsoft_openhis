# Vòng 31 S4 — typed guards tầng mảng họ khu bệnh/quan hệ khoa–khu (web-base-web)

Workflow 6 bước: Planning → Review → Development → Testing → Review → Publishing.

1. **Planning**: field-level họ catalog đã siết hết ở vòng 28 S5;
   tầng mảng đã chốt CashPay (26), StaffDuty/DutyStaff (27),
   SysItem/FailedCodeMessage (28), Depart (29), MajorClass (30).
   Họ còn lỏng tiếp theo ở tầng mảng là khu bệnh/quan hệ
   khoa–khu (`PatiAreaSchema`/`WardDeptRelationSchema`, route
   `GET /api/danh-muc/khu-benh` và `GET /api/danh-muc/khu-theo-khoa`,
   residual vòng 30 S4 nêu tên) — hai route chỉ truyền schema
   dòng nên trùng bqId/mảng thưa vẫn qua. Làm trên
   branch/worktree riêng `dot-r31-baseweb-s4-typed` /
   `~/workspace/wt-r31-s4` từ V2.2 `585ab8888`.
2. **Review (spec .NET)**: `OrgServiceController.cs:90-99`
   `GetsysPatiAreaList` chặn OrganizeId trắng, SUCCESS vô điều
   kiện `List<SysWardVEntity>` (view `V_S_xt_bq`);
   `SysWardDmnService.GetbqList` lọc `zt == "1" &&
   OrganizeId == orgId`. Bảng gốc `xt_bq`:
   `SysWardEntity.bqId` `[SugarColumn(IsPrimaryKey = true)]`
   nên trùng bqId là payload lệch spec. Trùng bqCode khác bqId
   không chặn (bqCode không chứng minh duy nhất, JOIN gốc luôn
   kèm OrganizeId). `GetsysWardDeptRelation` (cs:154-163) SQL
   `GetWardbyDept` LEFT JOIN không DISTINCT nên trùng cặp
   (ks, bq) vẫn có thể là dữ liệu thật — họ quan hệ chỉ chốt
   mảng thưa, không xét trùng. Mảng thưa có lỗ là lệch spec
   (mẫu vòng 26–30).
3. **Development**: thêm `PatiAreaRowsSchema` (chốt mảng thưa +
   trùng bqId PK) và `WardDeptRelationRowsSchema` (chỉ chốt
   mảng thưa) qua helper `catalogRowsSchema` vòng 27, hai route
   khu-benh/khu-theo-khoa nối schema mảng qua `fetchCatalog`;
   lệch spec → `BAD_SCHEMA` → `catalogError` 502 tiếng Việt có
   dấu. Không đổi field-level vòng 23 S4: `[]` rỗng thật, bqId
   0/biên int32, null cột nullable, ks/ksmc null (LEFT JOIN),
   trùng cặp quan hệ, passthrough field lạ giữ nguyên; bqId
   NaN/Infinity/ngoài int32 vẫn bị field-level chặn.
4. **Testing**: test mới
   `round31-s4-typed-ward-rows.test.ts` đỏ trên nền
   `585ab8888` (12 fail/1 pass) → xanh 13/13 sau sửa; hồi quy
   catalog liên quan 12 file/165 test pass; `tsc --noEmit`
   toàn app pass. Không `next build`/login sống trong slice
   này (RAM-gated, thuộc web-checker).
5. **Review**: tự rà diff — chỉ chạm `catalog.ts`, hai route
   khu-benh/khu-theo-khoa, test mới và doc này; không
   merge/push, không đụng HO71/Shell.tsx, không commit
   node_modules (symlink tạm để chạy test, đã gỡ trước
   commit).
6. **Publishing**: commit trên branch `dot-r31-baseweb-s4-typed`
   chờ parent verify/merge/push.

Residual: các họ catalog còn thiếu chốt tầng mảng: dân tộc/quốc
tịch (mzId luôn 0 do service không select — không chốt trùng
id được; gjId cần đối chiếu riêng), tính chất bệnh nhân
(brxzbh là `[Key]` — chốt được ở vòng sau); guard lỏng
field-level còn ở `users.ts` (họ khác); chưa live-check sau
login.
