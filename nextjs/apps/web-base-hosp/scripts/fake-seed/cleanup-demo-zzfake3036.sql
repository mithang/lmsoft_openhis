-- cleanup-demo-zzfake3036.sql — don seed demo ZZFAKE3036
-- (dot-3036). Dao nguoc seed-demo-zzfake3036.sql: chi xoa dung
-- vai tro ZZFAKE3036_DEMO (Id/Code/CreatorCode co dinh cua seed)
-- cung dong cap quyen/gan nguoi dung gan dung vai tro do neu buoi
-- demo da tao ra. Khong cham ZZFAKE ho khac (137/139/142/146/149/
-- 153/169 co cleanup rieng), khong cham du lieu that, khong xoa
-- Sys_Log (nhat ky kiem toan giu dau truy vet).
-- MAC DINH CHAY KHO: @DryRun = 1 chi SELECT dem ke hoach xoa,
-- khong ghi DB. Chay that moi doi @DryRun = 0 tuong minh, qua
-- ~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i cleanup-demo-zzfake3036.sql
-- Thu tu: Sys_RoleAuthorize -> Sys_UserRole -> Sys_Role.
-- 1 transaction khi ghi, loi -> rollback. Chay lai = no-op.
-- Sau don kiem tra verify-demo-zzfake3036.sql (zzfake3036 = 0).
-- Truoc go-live production bat buoc chay cleanup nay kem cleanup
-- tung ho ZZFAKE khac va dem ZZFAKE = 0 (tru Sys_Log).
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @DryRun bit = 1; -- 1 = chi SELECT ke hoach; 0 = xoa that
DECLARE @mark varchar(20) = 'ZZFAKE3036';
DECLARE @roleCode varchar(20) = 'ZZFAKE3036_DEMO';
DECLARE @roleId varchar(50) = '30360000-0000-4000-8000-000000000001';

-- Counts TRUOC (luon chay, ke ca dry-run).
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END AS phase,
       'Sys_Role' AS tbl, COUNT(*) AS rows_total,
       SUM(CASE WHEN Code = @roleCode THEN 1 ELSE 0 END) AS zzfake3036_rows
FROM dbo.Sys_Role;
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END AS phase,
       'Sys_RoleAuthorize_of_demo_role' AS tbl, COUNT(*) AS rows_total
FROM dbo.Sys_RoleAuthorize WHERE RoleId = @roleId;
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END AS phase,
       'Sys_UserRole_of_demo_role' AS tbl, COUNT(*) AS rows_total
FROM dbo.Sys_UserRole WHERE RoleId = @roleId;

IF @DryRun = 1
BEGIN
    SELECT 'ZZFAKE3036 cleanup dry-run done (0 ghi DB)' AS result,
           GETDATE() AS server_time;
    RETURN;
END;

BEGIN TRANSACTION;

DELETE FROM dbo.Sys_RoleAuthorize WHERE RoleId = @roleId;
DELETE FROM dbo.Sys_UserRole WHERE RoleId = @roleId;
DELETE FROM dbo.Sys_Role
WHERE Id = @roleId AND Code = @roleCode AND CreatorCode = @mark;

COMMIT TRANSACTION;

-- Counts SAU (ky vong zzfake3036_rows = 0)
SELECT 'AFTER' AS phase, 'Sys_Role' AS tbl, COUNT(*) AS rows_total,
       SUM(CASE WHEN Code = @roleCode THEN 1 ELSE 0 END) AS zzfake3036_rows
FROM dbo.Sys_Role;
SELECT 'ZZFAKE3036 cleanup done' AS result, GETDATE() AS server_time;
GO
