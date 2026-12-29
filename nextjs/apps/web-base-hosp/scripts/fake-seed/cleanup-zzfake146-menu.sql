-- cleanup-zzfake146-menu.sql — đảo ngược seed-zzfake146-menu.sql
-- (dot-2809 review146 slice2, X-03/A020). CHỈ demo DB, qua
-- ~/workspace/rs2-sql.sh -i cleanup-zzfake146-menu.sql.
-- Nguyên tắc an toàn (như cleanup-zzfake142-root.sql):
--  1. Chỉ xóa dòng seed marker cố định họ Id 14600000-… +
--     Account/gh/Code ZZFAKE_MENU_A/B + CreatorCode tương ứng;
--     dòng trùng Id/Account khác marker không bị xóa, báo KEEP.
--  2. Xóa Sys_RoleAuthorize của đúng 2 role seed (CreatorCode
--     ZZFAKE_MENU_A/B) + Sys_UserRole của đúng 2 user seed trước
--     khi xóa role/user (role parent gán thêm tay khi demo cũng
--     phải biến mất cùng tài khoản fake trước go-live).
--  3. KHÔNG xóa Sys_Module (module thật chỉ được cấp quyền, không
--     tạo mới), KHÔNG xóa Sys_Log (audit ZZFAKE giữ lại; đếm
--     ZZFAKE=0 trước go-live loại trừ Sys_Log).
--  4. 1 transaction; lỗi -> rollback. Idempotent: đã dọn = no-op.
SET NOCOUNT ON;
SET XACT_ABORT ON;
-- dot-3104: MAC DINH CHAY KHO noi bo. @DryRun = 1 chi in ke
-- hoach va RETURN truoc moi lenh ghi (0 ghi DB), ke ca khi chay
-- truc tiep file nay khong qua cleanup-zzfake-all.sh. Chi parent
-- doi @DryRun = 0 tuong minh (hoac wrapper --execute sao file tam
-- va doi dung dong nay) sau demo + sao luu DB moi chay that.
DECLARE @DryRun bit = 1; -- 1 = chay kho mac dinh; 0 = chay that
IF @DryRun = 1
BEGIN
    SELECT 'DRY-RUN dot-3104: cleanup-zzfake146-menu.sql chi in ke hoach, 0 ghi DB; doi @DryRun = 0 moi chay that' AS dry_run_plan;
    RETURN;
END

DECLARE @userA varchar(50) = '14600000-0000-4000-8000-000000000001';
DECLARE @staffA varchar(50) = '14600000-0000-4000-8000-000000000002';
DECLARE @logOnA varchar(50) = '14600000-0000-4000-8000-000000000003';
DECLARE @userStaffA varchar(50) = '14600000-0000-4000-8000-000000000004';
DECLARE @roleA varchar(50) = '14600000-0000-4000-8000-000000000005';
DECLARE @userB varchar(50) = '14600000-0000-4000-8000-000000000011';
DECLARE @staffB varchar(50) = '14600000-0000-4000-8000-000000000012';
DECLARE @logOnB varchar(50) = '14600000-0000-4000-8000-000000000013';
DECLARE @userStaffB varchar(50) = '14600000-0000-4000-8000-000000000014';
DECLARE @roleB varchar(50) = '14600000-0000-4000-8000-000000000015';
DECLARE @acctA varchar(20) = 'ZZFAKE_MENU_A';
DECLARE @acctB varchar(20) = 'ZZFAKE_MENU_B';

BEGIN TRANSACTION;

-- Cấp module của role seed (chỉ dòng CreatorCode marker).
DELETE FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
WHERE (RoleId = @roleA AND CreatorCode = @acctA)
   OR (RoleId = @roleB AND CreatorCode = @acctB);

-- Role link của user seed (chỉ khi user đúng marker hoặc user đã
-- bị xóa ở lần dọn trước mà link còn sót theo Id seed cố định).
IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User
           WHERE Id = @userA AND Account = @acctA AND CreatorCode = @acctA)
   OR NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User WHERE Id = @userA)
    DELETE FROM NewtouchHIS_Base.dbo.Sys_UserRole WHERE UserId = @userA;
ELSE
    SELECT 'KEEP Sys_UserRole A (user Id seed khac marker)' AS cleanup_note;
IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User
           WHERE Id = @userB AND Account = @acctB AND CreatorCode = @acctB)
   OR NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User WHERE Id = @userB)
    DELETE FROM NewtouchHIS_Base.dbo.Sys_UserRole WHERE UserId = @userB;
ELSE
    SELECT 'KEEP Sys_UserRole B (user Id seed khac marker)' AS cleanup_note;

DELETE FROM NewtouchHIS_Base.dbo.Sys_UserStaff
WHERE (Id = @userStaffA AND UserId = @userA AND StaffId = @staffA
       AND CreatorCode = @acctA)
   OR (Id = @userStaffB AND UserId = @userB AND StaffId = @staffB
       AND CreatorCode = @acctB);

DELETE FROM NewtouchHIS_Base.dbo.Sys_UserLogOn
WHERE (Id = @logOnA AND UserId = @userA AND CreatorCode = @acctA)
   OR (Id = @logOnB AND UserId = @userB AND CreatorCode = @acctB);

DELETE FROM NewtouchHIS_Base.dbo.Sys_User
WHERE (Id = @userA AND Account = @acctA AND CreatorCode = @acctA)
   OR (Id = @userB AND Account = @acctB AND CreatorCode = @acctB);

DELETE FROM NewtouchHIS_Base.dbo.Sys_Staff
WHERE (Id = @staffA AND gh = @acctA AND Name LIKE '%ZZFAKE%'
       AND CreatorCode = @acctA)
   OR (Id = @staffB AND gh = @acctB AND Name LIKE '%ZZFAKE%'
       AND CreatorCode = @acctB);

DELETE FROM NewtouchHIS_Base.dbo.Sys_Role
WHERE (Id = @roleA AND Code = @acctA AND CreatorCode = @acctA)
   OR (Id = @roleB AND Code = @acctB AND CreatorCode = @acctB);

COMMIT TRANSACTION;

SELECT 'AFTER' AS phase,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Id IN (@userA, @userB) OR Account IN (@acctA, @acctB)) AS users_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Staff
        WHERE Id IN (@staffA, @staffB) OR gh IN (@acctA, @acctB)) AS staff_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Role
        WHERE Id IN (@roleA, @roleB) OR Code IN (@acctA, @acctB)) AS roles_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId IN (@roleA, @roleB)) AS grants_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
        WHERE UserId IN (@userA, @userB)) AS user_roles_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserLogOn
        WHERE Id IN (@logOnA, @logOnB) OR UserId IN (@userA, @userB)) AS logon_left_must_be_0;
SELECT 'ZZFAKE146 cleanup done' AS result, GETDATE() AS server_time;
GO
