-- cleanup-zzfake-must-change.sql — dot-2865 review155 X-26,
-- dot-2881 review157 sửa lớp Msg207.
-- Đảo ngược live-check: CHỈ xóa cờ MustChangePassword trên dòng
-- logon của tài khoản fake (mọi UPDATE lọc Account LIKE 'ZZFAKE%'),
-- không DELETE dòng, không chạm tài khoản/mật khẩu
-- thật, không DROP cột (cột là schema thật, xem
-- scripts/db/must-change-password-ddl.sql). Parent chạy khi
-- live-check ZZ để lại cờ 1 (vd đổi mật khẩu cá nhân chưa chạy);
-- đường đảo ngược chính vẫn là tự đổi mật khẩu trên tài khoản ZZ
-- rồi verify-zzfake-must-change.sql thấy cờ 0. Idempotent.
-- dot-2881: bản dot-2865 UPDATE tham chiếu cột trần trong cùng
-- batch với guard COL_LENGTH/RETURN — cột vắng thì cả batch lỗi
-- biên dịch Msg207 (lớp defect DDL live r156), no-op không xảy
-- ra. UPDATE nay nằm trong sp_executesql chỉ chạy sau guard;
-- mẫu ZZFAKE% + số dòng đã xóa qua tham số, không ghép chuỗi.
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
    SELECT 'DRY-RUN dot-3104: cleanup-zzfake-must-change.sql chi in ke hoach, 0 ghi DB; doi @DryRun = 0 moi chay that' AS dry_run_plan;
    RETURN;
END

USE NewtouchHIS_Base;

IF COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NULL
BEGIN
    PRINT 'MustChangePassword chua co cot, cleanup no-op';
    RETURN;
END

BEGIN TRANSACTION;

DECLARE @zzfake_flags_cleared int;

EXEC sp_executesql
    N'UPDATE logon
      SET logon.MustChangePassword = 0
      FROM dbo.Sys_UserLogOn logon
      JOIN dbo.Sys_User u ON u.Id = logon.UserId
      WHERE u.Account LIKE @pattern
        AND logon.MustChangePassword = 1;
      SET @cleared = @@ROWCOUNT;',
    N'@pattern nvarchar(20), @cleared int OUTPUT',
    @pattern = 'ZZFAKE%',
    @cleared = @zzfake_flags_cleared OUTPUT;

SELECT @zzfake_flags_cleared AS zzfake_flags_cleared;

COMMIT TRANSACTION;
