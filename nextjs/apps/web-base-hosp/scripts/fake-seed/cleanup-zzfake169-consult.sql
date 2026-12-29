-- cleanup-zzfake169-consult.sql — don seed ZZFAKE169 Consult
-- (dot-2966 review169 slice1). Dao nguoc seed-zzfake169-consult.sql.
-- CHI demo DB NewtouchHIS_Base, qua ~/workspace/rs2-sql.sh.
-- Nguyen tac an toan:
--  1. Chi xoa dong danh dau ZZFAKE169 (CreatorCode + Id/gh co dinh
--     cua seed). Sys_Duty zrys/fzrys la catalog that tai dung,
--     KHONG bao gio xoa/sua o day. Dong ZZFAKE cu vong khac khong cham.
--  2. Xoa ca phong chuyen gia fake checker co the da tao bang
--     tick+luu (xt_zs ys ZZFAKE169A/B + zsCode ZZFAKE169AZJZS/
--     ZZFAKE169BZJZS dung cong thuc goc py+'ZJZS'), truoc khi xoa
--     staff. Phong that (ys/zsCode khac) khong cham.
--  3. Thu tu: xt_zs fake -> Sys_StaffDuty fake -> Sys_Staff fake.
--     1 transaction; loi -> rollback. Chay khi da don = no-op.
-- Sau don kiem tra bang verify-zzfake169-consult.sql
-- (zzfake169_rows = 0, expert KS01 fake = 0).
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
    SELECT 'DRY-RUN dot-3104: cleanup-zzfake169-consult.sql chi in ke hoach, 0 ghi DB; doi @DryRun = 0 moi chay that' AS dry_run_plan;
    RETURN;
END
DECLARE @mark varchar(20) = 'ZZFAKE169';
DECLARE @staffA varchar(50) = '16900000-0000-4000-8000-000000000001';
DECLARE @staffB varchar(50) = '16900000-0000-4000-8000-000000000002';
DECLARE @linkA varchar(50) = '16900000-0000-4000-8000-000000000011';
DECLARE @linkB varchar(50) = '16900000-0000-4000-8000-000000000012';

-- Counts TRUOC
SELECT 'BEFORE' AS phase, 'Sys_Staff' AS tbl, COUNT(*) AS rows_before,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_Staff;
SELECT 'BEFORE' AS phase, 'Sys_StaffDuty' AS tbl, COUNT(*) AS rows_before,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_StaffDuty;
SELECT 'BEFORE' AS phase, 'xt_zs_fake169' AS tbl, COUNT(*) AS rows_before
FROM dbo.xt_zs
WHERE ys IN ('ZZFAKE169A', 'ZZFAKE169B')
  AND zsCode IN ('ZZFAKE169AZJZS', 'ZZFAKE169BZJZS');

BEGIN TRANSACTION;

DELETE FROM dbo.xt_zs
WHERE ys IN ('ZZFAKE169A', 'ZZFAKE169B')
  AND zsCode IN ('ZZFAKE169AZJZS', 'ZZFAKE169BZJZS');

DELETE FROM dbo.Sys_StaffDuty
WHERE Id IN (@linkA, @linkB) AND CreatorCode = @mark;

DELETE FROM dbo.Sys_Staff
WHERE Id IN (@staffA, @staffB) AND CreatorCode = @mark
  AND gh IN ('ZZFAKE169A', 'ZZFAKE169B');

COMMIT TRANSACTION;

-- Counts SAU (ky vong zzfake169_rows = 0 ca 3 bang)
SELECT 'AFTER' AS phase, 'Sys_Staff' AS tbl, COUNT(*) AS rows_after,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_Staff;
SELECT 'AFTER' AS phase, 'Sys_StaffDuty' AS tbl, COUNT(*) AS rows_after,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_StaffDuty;
SELECT 'AFTER' AS phase, 'xt_zs_fake169' AS tbl, COUNT(*) AS rows_after
FROM dbo.xt_zs
WHERE ys IN ('ZZFAKE169A', 'ZZFAKE169B')
  AND zsCode IN ('ZZFAKE169AZJZS', 'ZZFAKE169BZJZS');
SELECT 'ZZFAKE169 consult cleanup done' AS result, GETDATE() AS server_time;
GO
