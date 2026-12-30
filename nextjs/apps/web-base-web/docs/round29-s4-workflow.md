# Vòng 29 S4 — typed guards tầng mảng họ khoa (web-base-web)

Workflow 6 bước: Planning → Review → Development → Testing → Review → Publishing.

1. **Planning**: field-level họ catalog trong `src/lib/catalog.ts` đã
   siết hết ở vòng 28 S5; họ còn lỏng tiếp theo ở tầng mảng là khoa
   (`DepartSchema`, route `GET /api/danh-muc/khoa`) — route chỉ
   truyền schema dòng nên trùng id/mảng thưa vẫn qua. Làm trên
   branch/worktree riêng `dot-r29-baseweb-s4-typed` từ V2.2
   `3886acac5`.
2. **Review (spec .NET)**: `OrgServiceController.GetsysDepartList`
   (cs:74-83) chặn OrganizeId trắng, SUCCESS vô điều kiện
   `List<SysDepartmentEntity>`; `SysDepartmentDmnService.GetList`
   `FindAllWithAttr` toàn bộ bảng `Sys_Department`, không lọc
   zt/OrganizeId. Entity (Center) Id
   `[SugarColumn(IsPrimaryKey = true)]` nên trùng id là payload
   lệch spec; so trùng không phân biệt hoa/thường + bỏ khoảng
   trắng cuối theo SQL Server (tiền lệ mã lỗi vòng 28 S5). Trùng
   code khác id/cơ sở không chặn (Code không chứng minh duy nhất,
   service trả khoa mọi org). Mảng thưa có lỗ là lệch spec (mẫu
   vòng 26/27/28).
3. **Development**: thêm `DepartRowsSchema` qua helper
   `catalogRowsSchema` vòng 27 (chốt mảng thưa + trùng id PK),
   route khoa nối schema mảng qua `fetchCatalog`; lệch spec →
   `BAD_SCHEMA` → `catalogError` 502 tiếng Việt có dấu. Không đổi
   field-level `DepartSchema` (dot-2315), `[]` rỗng thật, zt='0',
   null cột nullable, passthrough field lạ giữ nguyên.
4. **Testing**: test mới `round29-s4-typed-depart-rows.test.ts` đỏ
   trên nền `3886acac5` (7 fail/1 pass) → xanh 8/8 sau sửa; hồi
   quy catalog liên quan 9 file/90 test pass; `tsc --noEmit` toàn
   app pass. Không build/login sống trong slice này (RAM-gated,
   thuộc web-checker).
5. **Review**: tự rà diff — chỉ chạm `catalog.ts`, route khoa, test
   mới và doc này; không merge/push, không đụng HO71, không commit
   node_modules (symlink tạm để chạy test).
6. **Publishing**: commit trên branch `dot-r29-baseweb-s4-typed`
   chờ parent verify/merge.

Residual: các họ catalog còn thiếu chốt tầng mảng: dân tộc/quốc
tịch (mzId luôn 0 do service không select — không chốt trùng id
được), khu bệnh/quan hệ khoa–khu, nhóm thu phí, tính chất bệnh
nhân; guard lỏng field-level còn ở `users.ts` (họ khác); chưa
live-check sau login.
