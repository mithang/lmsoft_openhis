-- verify-zzfake-must-change.sql — dot-2865 review155 X-26.
-- CHỈ ĐỌC (không UPDATE/INSERT/DELETE): trạng thái cờ
-- MustChangePassword của tài khoản fake ZZFAKE% cho live-check
-- đảo ngược của parent/web-checker (admin reset ZZ -> cờ 1 ->
-- login ZZ phiên hạn chế -> tự đổi -> cờ 0). Tài khoản thật không
-- bị liệt kê ngoài counts tổng. Chạy qua ~/workspace/rs2-sql.sh -i
-- sau DDL scripts/db/must-change-password-ddl.sql; chưa có cột thì
-- báo column_exists=0 thay vì lỗi (truy vấn riêng, không tham
-- chiếu cột khi cột vắng).
SET NOCOUNT ON;

USE NewtouchHIS_Base;

SELECT CASE WHEN COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NULL
            THEN 0 ELSE 1 END AS column_exists;

IF COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NOT NULL
BEGIN
    SELECT u.Account,
           logon.Locked,
           logon.MustChangePassword,
           logon.zt
    FROM dbo.Sys_User u
    JOIN dbo.Sys_UserLogOn logon ON logon.UserId = u.Id
    WHERE u.Account LIKE 'ZZFAKE%'
    ORDER BY u.Account;

    SELECT COUNT(*) AS zzfake_accounts,
           SUM(CASE WHEN logon.MustChangePassword = 1 THEN 1 ELSE 0 END) AS zzfake_must_change
    FROM dbo.Sys_User u
    JOIN dbo.Sys_UserLogOn logon ON logon.UserId = u.Id
    WHERE u.Account LIKE 'ZZFAKE%';
END
