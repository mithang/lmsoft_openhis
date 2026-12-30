# Vòng 27 S4 — typed guards họ chức vụ (web-base-web)

Workflow 6 bước: Planning → Review → Development → Testing → Review → Publishing.

1. **Planning**: họ chưa siết tiếp theo là chức vụ + bác sĩ theo
   chức vụ (`StaffDutySchema`/`DutyStaffSchema` trong
   `src/lib/catalog.ts`, route `GET /api/danh-muc/chuc-vu` và
   `GET /api/danh-muc/bac-si-theo-chuc-vu`), còn lỏng
   optStr/looseStr sau vòng 18–26. Làm trên branch/worktree riêng
   `dot-r27-baseweb-s4-typed` từ V2.2 `88bd8c97c`.
2. **Review (spec .NET)**: `OrgServiceController.GetsysStaffDutyList`
   chặn OrganizeId trắng, SUCCESS vô điều kiện
   `List<SysStaffDutyComplexVEntity>`;
   `SysUserStaffDutyDmnService.GetStaffDutyListByOrganizeId` lọc
   `zt == "1" && OrganizeId == orgId`; entity (view
   `V_C_Sys_StaffDuty`) mọi field string — họ này không có field
   int32, số ở field chuỗi là sai kiểu. `GetStaffByDutyCode`
   SUCCESS `List<SysDutyStaffVO>`; SQL `SELECT DISTINCT`
   StaffName/StaffPY/StaffGh/ks/kspy/ksmc — `DutyCode` không
   được select nên luôn null. Quyết định: giữ null thật ở cột
   chuỗi (nullability chưa chứng minh, tiền lệ vòng
   21/23/24/25/26), chặn thiếu field/sai kiểu, zt phải "1"
   (khoảng trắng cuối SQL vẫn thật), organizeId không trắng, mã
   staffId/staffGh/dutyCode/ks chữ Infinity/NaN chặn, tên giữ
   nguyên văn, passthrough field lạ; trùng danh tính
   (staffId, dutyCode) + mảng thưa chốt tầng mảng, bác sĩ trùng
   nguyên bộ cột DISTINCT + mảng thưa chốt tầng mảng.
3. **Development**: `StaffDutySchema`/`DutyStaffSchema` strict
   field-level + `StaffDutyRowsSchema`/`DutyStaffRowsSchema`
   (helper `catalogRowsSchema`); hai route nối schema mảng qua
   `fetchCatalog`, lệch spec → `BAD_SCHEMA` → `catalogError` 502
   tiếng Việt có dấu. Cập nhật danh sách schema dot2120 và
   fixture dot1308 (dutyCode null đúng spec).
4. **Testing**: test mới `round27-s4-typed-staff-duty.test.ts` đỏ
   trên nền (15 fail/4 pass) → xanh 19/19 sau sửa; hồi quy
   catalog liên quan 11 file/124 test pass; `tsc --noEmit` pass.
   Không build/login sống trong slice này (RAM-gated, thuộc
   web-checker).
5. **Review**: tự rà diff — chỉ chạm `catalog.ts`, 2 route
   danh-muc, 3 test file và doc này; không merge/push, không
   đụng HO71.
6. **Publishing**: commit trên branch `dot-r27-baseweb-s4-typed`
   chờ parent verify/merge.

Residual: trùng danh tính khi staffId/dutyCode null chưa chốt
(null thật giữ nguyên, không bịa khóa); nullability cột chuỗi
chưa chứng minh nên null thật vẫn qua; họ catalog còn lỏng:
SysItem (từ điển hệ thống), FailedCodeMessage (mã lỗi); chưa
live-check sau login.
