-- verify-zzfake142-root.sql — SELECT kiểm chứng seed ZZFAKE_ROOT
-- (dot-2782 review142 slice1). Chỉ đọc, không ghi, không hiện mật
-- khẩu/hash/secret. Chạy qua ~/workspace/rs2-sql.sh
-- -i verify-zzfake142-root.sql sau seed (kỳ vọng mỗi dòng seed = 1,
-- Locked = 1 trước kích hoạt, roles = 0) và sau cleanup (mọi
-- count seed = 0 trước go-live, trừ Sys_Log audit giữ lại).
SET NOCOUNT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @userId varchar(50) = '14200000-0000-4000-8000-000000000001';
DECLARE @staffId varchar(50) = '14200000-0000-4000-8000-000000000002';
DECLARE @logOnId varchar(50) = '14200000-0000-4000-8000-000000000003';
DECLARE @userStaffId varchar(50) = '14200000-0000-4000-8000-000000000004';
DECLARE @deptId varchar(50) = '14200000-0000-4000-8000-000000000005';
DECLARE @dutyId varchar(50) = '14200000-0000-4000-8000-000000000006';
DECLARE @staffDutyId varchar(50) = '14200000-0000-4000-8000-000000000007';
DECLARE @account varchar(20) = 'ZZFAKE_ROOT';

-- Operator dựng từ seed (mô phỏng BuildLoginStatusOpr: user +
-- đúng 1 staff link zt='1' -> UserCode/UserName/OrganizeId).
SELECT 'ZZFAKE142 operator' AS flow, u.Id AS userId, u.Account AS userCode,
       s.Name AS userName, s.OrganizeId, s.gh, s.DepartmentCode,
       s.Description,
       CASE WHEN u.Account = @account AND s.Name LIKE '%ZZFAKE%'
                 AND s.OrganizeId = @org
            THEN 'marker OK (IsRoot=1 logic, cho env demo)'
            ELSE 'marker SAI' END AS marker_assert
FROM NewtouchHIS_Base.dbo.Sys_User u
JOIN NewtouchHIS_Base.dbo.Sys_UserStaff us
  ON us.UserId = u.Id AND us.zt = '1'
JOIN NewtouchHIS_Base.dbo.Sys_Staff s
  ON s.Id = us.StaffId AND s.zt = '1'
WHERE u.Id = @userId AND u.zt = '1';

-- Trạng thái khóa (không select UserPassword/UserSecretkey).
SELECT 'ZZFAKE142 logon' AS flow, Id, UserId, Locked, LogOnCount, zt,
       CASE WHEN Locked = 1 THEN 'LOCKED (chua kich hoat demo)'
            ELSE 'UNLOCKED (da kich hoat, nho cleanup sau live-check)'
       END AS locked_assert
FROM NewtouchHIS_Base.dbo.Sys_UserLogOn
WHERE Id = @logOnId AND UserId = @userId;

-- Counts seed + role phải 0 + ủy quyền nút fake đã ghi (parent
-- snapshot/khôi phục Sys_OrganizeAuthorize theo nút đã test).
SELECT 'ZZFAKE142 counts' AS flow,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Id = @userId AND Account = @account) AS seed_user,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Staff
        WHERE Id = @staffId AND gh = @account) AS seed_staff,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserLogOn
        WHERE Id = @logOnId) AS seed_logon,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserStaff
        WHERE Id = @userStaffId) AS seed_user_staff,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
        WHERE UserId = @userId) AS seed_roles_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_OrganizeAuthorize
        WHERE CreatorCode = @account) AS fake_organize_authorize_rows,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Log
        WHERE Account = @account) AS fake_audit_log_rows_kept,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Department
        WHERE Id = @deptId AND Code = 'ZZFAKE'
          AND OrganizeId = @org AND zt = '1') AS seed_department,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Duty
        WHERE Id = @dutyId AND Code = 'ZZFAKE' AND zt = '1') AS seed_duty,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_StaffDuty
        WHERE Id = @staffDutyId AND StaffId = @staffId
          AND DutyId = @dutyId AND zt = '1') AS seed_staff_duty;

-- dot-2808: mô phỏng điều kiện hiện grid nhân viên A211
-- (proc wj_xtrycx: staff zt='1' cùng org + StaffDuty/Duty zt='1'
-- do WHERE c.zt/d.zt; khoa LEFT JOIN) và GetNameByCode login
-- (Sys_Department Code=DepartmentCode + OrganizeId). Kỳ vọng
-- grid_visible_rows = 1 và department_name không NULL sau seed.
SELECT 'ZZFAKE142 grid+login dept' AS flow,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Staff staff
        JOIN NewtouchHIS_Base.dbo.Sys_StaffDuty c
          ON c.StaffId = staff.Id AND c.zt = '1'
        JOIN NewtouchHIS_Base.dbo.Sys_Duty d
          ON d.Id = c.DutyId AND d.zt = '1'
        WHERE staff.Id = @staffId AND staff.zt = '1'
          AND staff.OrganizeId = @org) AS grid_visible_rows,
       (SELECT dept.Name FROM NewtouchHIS_Base.dbo.Sys_Staff staff
        JOIN NewtouchHIS_Base.dbo.Sys_Department dept
          ON dept.Code = staff.DepartmentCode
         AND dept.OrganizeId = staff.OrganizeId
        WHERE staff.Id = @staffId) AS department_name;

-- dot-3104: tong ho ZZFAKE142 sau cleanup phai ve 0 (tru Sys_Log;
-- Sys_OrganizeAuthorize CreatorCode ZZFAKE_ROOT tinh vao tong nay
-- de parent xu ly tay theo snapshot, khong xoa mu).
SELECT 'ZZFAKE142 left after cleanup' AS note,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Id = @userId OR Account = @account)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Staff
          WHERE Id = @staffId OR gh = @account)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserLogOn
          WHERE Id = @logOnId OR UserId = @userId)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserStaff
          WHERE Id = @userStaffId OR UserId = @userId)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
          WHERE UserId = @userId)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Department
          WHERE Id = @deptId)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Duty
          WHERE Id = @dutyId)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_StaffDuty
          WHERE Id = @staffDutyId)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_OrganizeAuthorize
          WHERE CreatorCode = @account)
       AS zzfake142_left_must_be_0;
GO
