-- cleanup-zzfake149-isroot-grant.sql — đảo ngược
-- seed-zzfake149-isroot-grant.sql (dot-2825 review149 slice1).
-- CHỈ demo DB, qua ~/workspace/rs2-sql.sh
-- -i cleanup-zzfake149-isroot-grant.sql, sau khi đã khóa lại
-- ZZFAKE_ROOT. Nguyên tắc an toàn (như cleanup-zzfake146-menu):
--  1. Chỉ xóa dòng seed marker họ Id 14900000-… + Code/CreatorCode
--     ZZFAKE_ROOT; dòng trùng Id khác marker không bị xóa, báo KEEP.
--  2. Chỉ xóa grant (Sys_RoleAuthorize của role seed), link
--     Sys_UserRole seed và role seed. KHÔNG xóa Sys_User/Sys_Staff
--     ZZFAKE_ROOT (thuộc seed zzfake142, cleanup riêng), KHÔNG xóa
--     Sys_Module/Sys_ModuleButton demo (chỉ được cấp quyền),
--     KHÔNG xóa Sys_Log (audit ZZFAKE giữ lại; đếm ZZFAKE=0
--     trước go-live loại trừ Sys_Log), KHÔNG đụng khóa/mật khẩu.
--  3. 1 transaction; lỗi -> rollback. Idempotent: đã dọn = no-op.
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
    SELECT 'DRY-RUN dot-3104: cleanup-zzfake149-isroot-grant.sql chi in ke hoach, 0 ghi DB; doi @DryRun = 0 moi chay that' AS dry_run_plan;
    RETURN;
END

DECLARE @account varchar(20) = 'ZZFAKE_ROOT';
DECLARE @userId varchar(50) = '14200000-0000-4000-8000-000000000001';
DECLARE @roleId varchar(50) = '14900000-0000-4000-8000-000000000001';
DECLARE @userRoleId varchar(50) = '14900000-0000-4000-8000-000000000002';

BEGIN TRANSACTION;

-- Grant của role seed (chỉ khi role đúng marker hoặc role đã bị
-- xóa ở lần dọn trước mà grant còn sót theo Id seed cố định).
IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Role
           WHERE Id = @roleId AND Code = @account AND CreatorCode = @account)
   OR NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Role WHERE Id = @roleId)
    DELETE FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
    WHERE RoleId = @roleId AND CreatorCode = @account;
ELSE
    SELECT 'KEEP Sys_RoleAuthorize (role Id seed khac marker)' AS cleanup_note;

-- Link user-role seed đúng marker.
DELETE FROM NewtouchHIS_Base.dbo.Sys_UserRole
WHERE Id = @userRoleId AND UserId = @userId AND RoleId = @roleId
  AND CreatorCode = @account;

-- Role seed đúng marker.
DELETE FROM NewtouchHIS_Base.dbo.Sys_Role
WHERE Id = @roleId AND Code = @account AND CreatorCode = @account;

COMMIT TRANSACTION;

SELECT 'AFTER' AS phase,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Role
        WHERE Id = @roleId) AS roles_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId = @roleId) AS grants_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
        WHERE Id = @userRoleId) AS user_role_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_ModuleButton
        WHERE Code = 'test2' AND zt = '1') AS test2_button_kept_must_be_1;
SELECT 'ZZFAKE149 cleanup done' AS result, GETDATE() AS server_time;
GO
