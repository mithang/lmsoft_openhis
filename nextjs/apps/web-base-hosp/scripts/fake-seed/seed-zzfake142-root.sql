-- seed-zzfake142-root.sql — dot-2782 review142 slice1 (IsRoot fake wiring BFF)
-- Tài khoản seed ZZFAKE_ROOT (IsRoot=1 logic, dấu ZZFAKE rõ, CHỈ demo):
-- Sys_User không có cột IsRoot và BuildLoginStatusOpr không cấp IsRoot
-- (backdoor root đã xóa 7-fix) nên IsRoot=1 là marker logic ghi ở
-- Sys_Staff.Description + CreatorCode ZZFAKE_ROOT mọi dòng; quyền
-- root-demo do BFF công nhận qua marker seed cố định + env demo
-- HIS_DEMO_FAKE_ISROOT='1', chỉ 3 action ủy quyền Organizes
-- (docs/isroot-fake-zzfake141.md mục dot-2782). KHÔNG thêm cột
-- IsRoot vào schema production, KHÔNG cấp role/admin.
-- CHỈ chạy trên demo DB NewtouchHIS_Base qua ~/workspace/rs2-sql.sh
-- -i seed-zzfake142-root.sql (parent chạy, slice này không ghi DB).
-- An toàn credential: tài khoản seed KHÓA (Locked=1) + mật khẩu
-- placeholder ZZFAKE142-LOCKED-NO-LOGIN không đăng nhập được,
-- UserPwdPlaintext NULL — repo không chứa mật khẩu dùng được.
-- Kích hoạt demo (parent): admin đặt lại mật khẩu ZZFAKE_ROOT qua
-- flow A346 + mở khóa tài khoản (User_EnabledAccount), bật env
-- HIS_DEMO_FAKE_ISROOT=1 ở deployment demo, live-check, xong tắt
-- env + chạy cleanup-zzfake142-root.sql. Production thật: không
-- chạy seed, không đặt env, đếm ZZFAKE = 0 trước go-live.
-- dot-2808 (review146): thêm khoa ZZFAKE + chức danh ZZFAKE +
-- Sys_StaffDuty nối staff seed. Lý do chẩn đoán r145: login SSO
-- chết ở BuildLoginStatusOpr trong process SSO 5208 (DLL cũ
-- GetNameByCode NRE khi DepartmentCode NULL; bản sửa dot-2802 mới
-- deploy 5333/7001, deploy 5208 là residual parent) nên staff
-- phải có khoa thật để qua được cả DLL cũ; grid nhân viên A211
-- (proc wj_xtrycx, WHERE c.zt/d.zt) loại staff không chức danh
-- nên phải có Sys_StaffDuty. Backfill DepartmentCode chỉ cho
-- dòng seed đúng marker khi đang NULL, không ghi đè khoa khác.
-- Idempotent: chạy lại không nhân đôi, không sửa dòng đã seed
-- (kể cả mật khẩu/khóa sau kích hoạt). 1 transaction, lỗi rollback.
-- Guard chống chiếm: Account/gh/Id trùng dòng khác marker -> THROW.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f'; -- org demo (Code DY)
DECLARE @userId varchar(50) = '14200000-0000-4000-8000-000000000001';
DECLARE @staffId varchar(50) = '14200000-0000-4000-8000-000000000002';
DECLARE @logOnId varchar(50) = '14200000-0000-4000-8000-000000000003';
DECLARE @userStaffId varchar(50) = '14200000-0000-4000-8000-000000000004';
DECLARE @deptId varchar(50) = '14200000-0000-4000-8000-000000000005';
DECLARE @dutyId varchar(50) = '14200000-0000-4000-8000-000000000006';
DECLARE @staffDutyId varchar(50) = '14200000-0000-4000-8000-000000000007';
DECLARE @account varchar(20) = 'ZZFAKE_ROOT';
DECLARE @now datetime = GETDATE();

-- Guard demo: org demo phải tồn tại đúng 1 dòng zt='1'.
IF (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Organize
    WHERE Id = @org AND Code = 'DY' AND zt = '1') <> 1
    THROW 51420, 'ZZFAKE142 guard: org demo DY khong khop, dung seed', 1;

-- Guard schema: cột bắt buộc phải có (entity SysUser/SysStaff/
-- SysUserLogOn/SysUserStaff), thiếu -> dừng thay vì seed nửa vời.
IF COL_LENGTH('NewtouchHIS_Base.dbo.Sys_User', 'Account') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_Staff', 'Description') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_UserLogOn', 'Locked') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_UserLogOn', 'UserPwdPlaintext') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_UserStaff', 'StaffId') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_Department', 'Code') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_Duty', 'Code') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_StaffDuty', 'DutyId') IS NULL
    THROW 51421, 'ZZFAKE142 guard: schema Sys_User/Staff/LogOn/UserStaff thieu cot, dung seed', 1;

-- Guard chống chiếm tài khoản/nhân viên thật: Account/gh/Id đã
-- tồn tại nhưng không đúng marker seed -> dừng, không ghi đè.
IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User
           WHERE Account = @account AND Id <> @userId)
   OR EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User
              WHERE Id = @userId AND Account <> @account)
   OR EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Staff
              WHERE gh = @account AND OrganizeId = @org AND Id <> @staffId)
   OR EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Staff
              WHERE Id = @staffId AND gh <> @account)
   OR EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Department
              WHERE OrganizeId = @org AND Code = 'ZZFAKE' AND Id <> @deptId)
   OR EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Department
              WHERE Id = @deptId AND Code <> 'ZZFAKE')
   OR EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Duty
              WHERE Code = 'ZZFAKE' AND Id <> @dutyId)
   OR EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Duty
              WHERE Id = @dutyId AND Code <> 'ZZFAKE')
    THROW 51422, 'ZZFAKE142 guard: ZZFAKE_ROOT trung dong khac marker, dung seed', 1;

SELECT 'BEFORE' AS phase,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Id = @userId AND Account = @account) AS seed_user,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Staff
        WHERE Id = @staffId AND gh = @account) AS seed_staff;

BEGIN TRANSACTION;

-- 1. Nhân viên fake: Name chứa ZZFAKE (operator userName), gh =
-- ZZFAKE_ROOT, Description ghi IsRoot=1 logic + demo only.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Staff WHERE Id = @staffId)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_Staff
        (Id, OrganizeId, TopOrganizeId, DepartmentCode, gh, Name, py,
         Description, CreateTime, CreatorCode, zt, px)
    VALUES (@staffId, @org, @org, 'ZZFAKE', @account,
            'ZZFAKE Quan tri goc demo (IsRoot=1)', 'ZZFAKE_ROOT',
            'ZZFAKE142 IsRoot=1 demo only, khong dung production, cleanup-zzfake142-root.sql',
            @now, @account, '1', 9999);

-- 2. Tài khoản đăng nhập fake (TopOrganizeId = org demo như
-- BusinessConfig Top_OrganizeId demo; parent verify trước chạy).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User WHERE Id = @userId)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_User
        (Id, TopOrganizeId, Account, LanguageType,
         CreateTime, CreatorCode, zt, px)
    VALUES (@userId, @org, @account, 'vi',
            @now, @account, '1', 9999);

-- 3. LogOn khóa + placeholder: không đăng nhập được cho tới khi
-- admin đặt lại mật khẩu + mở khóa (kích hoạt demo có chủ đích).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_UserLogOn WHERE Id = @logOnId)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_UserLogOn
        (Id, UserId, UserPassword, UserSecretkey, LogOnCount,
         CreateTime, CreatorCode, zt, Locked, UserPwdPlaintext)
    VALUES (@logOnId, @userId, 'ZZFAKE142-LOCKED-NO-LOGIN', 'ZZFAKE142', 0,
            @now, @account, '1', 1, NULL);

-- 4. Liên kết user-staff duy nhất (BuildLoginStatusOpr cần đúng
-- 1 staff để dựng operator OrganizeId/UserName ZZFAKE).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_UserStaff WHERE Id = @userStaffId)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_UserStaff
        (Id, UserId, StaffId, CreateTime, CreatorCode, zt, px)
    VALUES (@userStaffId, @userId, @staffId, @now, @account, '1', 9999);

-- 5. Khoa ZZFAKE (dot-2808): DepartmentCode của staff seed trỏ
-- vào đây để GetNameByCode (kể cả DLL SSO cũ) tìm thấy tên khoa,
-- operator DepartmentName có giá trị. mzzybz=0/yjbz=0: không phải
-- khoa khám/chữa thật, chỉ dấu demo.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Department WHERE Id = @deptId)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_Department
        (Id, OrganizeId, TopOrganizeId, ParentId, Name, Code, py,
         mzzybz, yjbz, CreatorCode, CreateTime, px, zt)
    VALUES (@deptId, @org, @org, NULL,
            'ZZFAKE Khoa quan tri goc demo', 'ZZFAKE', 'ZZFAKE',
            0, 0, @account, @now, 9999, '1');

-- 6. Chức danh ZZFAKE + liên kết staff-duty (dot-2808): grid
-- nhân viên wj_xtrycx loại staff không chức danh (WHERE c.zt='1'
-- AND d.zt='1' trên LEFT JOIN) nên thiếu 2 dòng này A211 không
-- thấy dòng ZZFAKE_ROOT để lưu chữ ký.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Duty WHERE Id = @dutyId)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_Duty
        (Id, Name, Code, Description, px, CreateTime, CreatorCode, zt)
    VALUES (@dutyId, 'ZZFAKE Quan tri goc demo', 'ZZFAKE',
            'ZZFAKE142 demo only, khong dung production', 9999,
            @now, @account, '1');

IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_StaffDuty WHERE Id = @staffDutyId)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_StaffDuty
        (Id, StaffId, DutyId, px, CreateTime, CreatorCode, zt)
    VALUES (@staffDutyId, @staffId, @dutyId, 9999, @now, @account, '1');

-- 7. Backfill khoa cho staff seed đã tồn tại từ trước dot-2808
-- (DepartmentCode NULL): chỉ đúng dòng marker, không ghi đè
-- khoa khác, không đụng mật khẩu/khóa/role.
UPDATE NewtouchHIS_Base.dbo.Sys_Staff
SET DepartmentCode = 'ZZFAKE'
WHERE Id = @staffId AND gh = @account AND CreatorCode = @account
  AND DepartmentCode IS NULL;

COMMIT TRANSACTION;

SELECT 'AFTER' AS phase,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Id = @userId AND Account = @account AND CreatorCode = @account) AS seed_user,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Staff
        WHERE Id = @staffId AND Name LIKE '%ZZFAKE%') AS seed_staff,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserLogOn
        WHERE Id = @logOnId AND UserId = @userId) AS seed_logon,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserStaff
        WHERE Id = @userStaffId AND UserId = @userId AND StaffId = @staffId) AS seed_user_staff,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
        WHERE UserId = @userId) AS seed_roles_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Department
        WHERE Id = @deptId AND Code = 'ZZFAKE'
          AND CreatorCode = @account) AS seed_department,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Duty
        WHERE Id = @dutyId AND Code = 'ZZFAKE'
          AND CreatorCode = @account) AS seed_duty,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_StaffDuty
        WHERE Id = @staffDutyId AND StaffId = @staffId
          AND DutyId = @dutyId) AS seed_staff_duty,
       (SELECT DepartmentCode FROM NewtouchHIS_Base.dbo.Sys_Staff
        WHERE Id = @staffId) AS staff_department_code;
SELECT 'ZZFAKE142 seed done (LOCKED, cho admin dat mat khau + mo khoa)' AS result,
       GETDATE() AS server_time;
GO
