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
