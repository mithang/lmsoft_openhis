-- cleanup-zzfake-must-change.sql — dot-2865 review155 X-26.
-- Đảo ngược live-check: CHỈ xóa cờ MustChangePassword trên dòng
-- logon của tài khoản fake ZZFAKE% (mọi UPDATE lọc Account LIKE
-- 'ZZFAKE%'), không DELETE dòng, không chạm tài khoản/mật khẩu
-- thật, không DROP cột (cột là schema thật, xem
-- scripts/db/must-change-password-ddl.sql). Parent chạy khi
-- live-check ZZ để lại cờ 1 (vd đổi mật khẩu cá nhân chưa chạy);
-- đường đảo ngược chính vẫn là tự đổi mật khẩu trên tài khoản ZZ
-- rồi verify-zzfake-must-change.sql thấy cờ 0. Idempotent.
SET NOCOUNT ON;
SET XACT_ABORT ON;

USE NewtouchHIS_Base;

IF COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NULL
BEGIN
    PRINT 'MustChangePassword chua co cot, cleanup no-op';
    RETURN;
END

BEGIN TRANSACTION;

UPDATE logon
SET logon.MustChangePassword = 0
FROM dbo.Sys_UserLogOn logon
JOIN dbo.Sys_User u ON u.Id = logon.UserId
WHERE u.Account LIKE 'ZZFAKE%'
  AND logon.MustChangePassword = 1;

SELECT @@ROWCOUNT AS zzfake_flags_cleared;

COMMIT TRANSACTION;
