# Vòng 30 S4 — typed guards tầng mảng họ nhóm thu phí (web-base-web)

Workflow 6 bước: Planning → Review → Development → Testing → Review → Publishing.

1. **Planning**: field-level họ catalog đã siết hết ở vòng 28 S5;
   tầng mảng đã chốt CashPay (26), StaffDuty/DutyStaff (27),
   SysItem/FailedCodeMessage (28), Depart (29). Họ còn lỏng tiếp
   theo ở tầng mảng là nhóm thu phí (`MajorClassSchema`, route
   `GET /api/danh-muc/nhom-thu-phi`, residual vòng 29 S4 nêu
   tên) — route chỉ truyền schema dòng nên trùng dlId/mảng thưa
   vẫn qua. Làm trên branch/worktree riêng
   `dot-r30-baseweb-s4-typed` / `~/workspace/wt-r30-s4` từ V2.2
   `1983409d3`.
2. **Review (spec .NET)**: `OrgServiceController.cs:106-115`
   `GetsysMajorClassList` chặn OrganizeId trắng, SUCCESS vô điều
   kiện `List<SysChargeCategoryVEntity>` (view `V_S_xt_sfdl`);
   `SysChargeCategoryDmnService.GetList` lọc `zt == "1" &&
   OrganizeId == orgId`. Bảng gốc `xt_sfdl`:
   `SysChargeCategoryEntity.dlId`
   `[SugarColumn(IsPrimaryKey = true, IsIdentity = true)]` nên
   trùng dlId là payload lệch spec. Trùng dlCode khác dlId không
   chặn (dlCode không chứng minh duy nhất, JOIN gốc luôn kèm
   OrganizeId). Mảng thưa có lỗ là lệch spec (mẫu vòng
   26/27/28/29).
3. **Development**: thêm `MajorClassRowsSchema` qua helper
   `catalogRowsSchema` vòng 27 (chốt mảng thưa + trùng dlId PK
   identity), route nhom-thu-phi nối schema mảng qua
   `fetchCatalog`; lệch spec → `BAD_SCHEMA` → `catalogError` 502
   tiếng Việt có dấu. Không đổi field-level `MajorClassSchema`
   (vòng 24 S4): `[]` rỗng thật, dlId 0/biên int32, null cột
   nullable, passthrough field lạ giữ nguyên; dlId
   NaN/Infinity/ngoài int32 vẫn bị field-level chặn.
4. **Testing**: test mới
   `round30-s4-typed-majorclass-rows.test.ts` đỏ trên nền
   `1983409d3` (7 fail/1 pass) → xanh 8/8 sau sửa; hồi quy
   catalog liên quan 6 file/82 test pass; `tsc --noEmit` toàn
   app pass. Không `next build`/login sống trong slice này
   (RAM-gated, thuộc web-checker).
5. **Review**: tự rà diff — chỉ chạm `catalog.ts`, route
   nhom-thu-phi, test mới và doc này; không merge/push, không
   đụng HO71/Shell.tsx, không commit node_modules (symlink tạm
   để chạy test, đã gỡ trước commit).
6. **Publishing**: commit trên branch `dot-r30-baseweb-s4-typed`
   chờ parent verify/merge/push.

Residual: các họ catalog còn thiếu chốt tầng mảng: dân tộc/quốc
tịch (mzId/gjId luôn 0 do service không select — không chốt
trùng id được), khu bệnh (bqId)/quan hệ khoa–khu, tính chất bệnh
nhân (brxzbh); guard lỏng field-level còn ở `users.ts` (họ
khác); chưa live-check sau login.
