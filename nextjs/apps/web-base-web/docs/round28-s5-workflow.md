# Vòng 28 S5 — typed guards họ catalog còn lỏng cuối (web-base-web)

Workflow 6 bước: Planning → Review → Development → Testing → Review → Publishing.

1. **Planning**: hai họ chưa siết cuối cùng trong `src/lib/catalog.ts`
   là từ điển hệ thống (`SysItemSchema`, route
   `GET /api/danh-muc/sys-items`) và mã lỗi
   (`FailedCodeMessageSchema`, route `GET /api/danh-muc/ma-loi`),
   còn lỏng optStr/optNum sau vòng 18–27. Siết cả hai trong một
   slice để đóng họ catalog. Làm trên branch/worktree riêng
   `dot-r28-baseweb-s5-typed` từ V2.2 `900269683`.
2. **Review (spec .NET)**: `SystemController.GetItemDetailsList`
   chặn OrganizeId trắng, SUCCESS vô điều kiện
   `List<SysItemExtendVO>`; `SysConfigDmnService.GetItemDetailsList`
   lọc `Sys_Items` zt == "1", Type = Code (`[Required]`,
   Nullable:False), Items dựng bằng `ToList()` từ
   `Sys_ItemsDetail` lọc zt == "1" và OrganizeId thuộc {"*", orgId}
   nên items luôn là mảng ([] khi nhóm rỗng), không null/thiếu dù
   VO khai nullable; mục con zt luôn "1" (khoảng trắng cuối SQL
   vẫn thật), Name/Code `string?` nên null thật giữ nguyên. Trùng
   type/code mục con không chặn (Code không chứng minh duy nhất;
   mục dùng chung "*" + mục riêng org có thể trùng mã).
   `OrgServiceController.GetSysFailedCodeMessageMapList` chặn
   OrganizeId trắng, SUCCESS vô điều kiện
   `List<SysFailedCodeMessageMappEntity>` (bảng trống là [] thật);
   service `FindAllWithAttr` toàn bộ bảng, không lọc zt/OrganizeId.
   Entity 7 field: Id `[Key]`/OrganizeId/TopOrganizeId/code/msg
   string, px `int?`, CreateTime `DateTime?`. Quyết định: giữ
   null thật ở cột chuỗi (nullability chưa chứng minh, tiền lệ
   vòng 21/23/24/25/26/27), chặn thiếu field/sai kiểu, type không
   trắng, mã danh tính chữ Infinity/NaN chặn, tên/msg giữ nguyên
   văn, passthrough field lạ; mảng thưa chốt cả hai cấp SysItem,
   trùng id (PK) + mảng thưa chốt tầng mảng mã lỗi.
3. **Development**: `SysItemSchema`/`SysItemDetailSchema`/
   `SysItemRowsSchema` + `FailedCodeMessageSchema`/
   `FailedCodeMessageRowsSchema` strict field-level (helper
   `catalogRowsSchema` vòng 27); hai route nối schema mảng qua
   `fetchCatalog`, lệch spec → `BAD_SCHEMA` → `catalogError` 502
   tiếng Việt có dấu. Gỡ hẳn guard lỏng
   looseStr/looseCode/optStr/optNum (không còn caller). Cập nhật
   fixture cũ catalog-dot55/dot1382/dot2120/dot2282 theo spec mới.
4. **Testing**: test mới
   `round28-s5-typed-sysitem-failedcode.test.ts` đỏ trên nền
   (13 fail/4 pass) → xanh 17/17 sau sửa; hồi quy catalog liên
   quan 13 file/160 test pass; `tsc --noEmit` toàn app pass.
   Test dot1717 placeholder đỏ sẵn trên nền `900269683` (đã verify
   ở cây chính, không liên quan slice này). Không build/login sống
   trong slice này (RAM-gated, thuộc web-checker).
5. **Review**: tự rà diff — chỉ chạm `catalog.ts`, 2 route
   danh-muc, 5 test file và doc này; không merge/push, không đụng
   HO71, không commit node_modules (symlink tạm để chạy test).
6. **Publishing**: commit trên branch `dot-r28-baseweb-s5-typed`
   chờ parent verify/merge.

Residual: trùng type SysItem và trùng code mục con không chốt
(không chứng minh duy nhất theo spec); nullability cột chuỗi chưa
chứng minh nên null thật vẫn qua; họ catalog trong `catalog.ts`
đã siết hết — guard lỏng còn ở `users.ts` (họ khác); chưa
live-check sau login.
