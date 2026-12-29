-- verify-zzfake-must-change.sql — dot-2865 review155 X-26,
-- dot-2881 review157 sửa lớp Msg207.
-- CHỈ ĐỌC (không UPDATE/INSERT/DELETE): trạng thái cờ
-- MustChangePassword của tài khoản fake (Account LIKE 'ZZFAKE%')
-- cho live-check đảo ngược của parent/web-checker
-- (admin reset ZZ -> cờ 1 -> login ZZ phiên hạn chế -> tự đổi
-- -> cờ 0). Tài khoản thật không bị liệt kê ngoài counts tổng.
-- Chạy qua ~/workspace/rs2-sql.sh -i sau DDL
-- scripts/db/must-change-password-ddl.sql; chưa có cột thì báo
-- column_exists=0 thay vì lỗi.
-- dot-2881: bản dot-2865 tham chiếu cột trần trong cùng batch
-- với guard COL_LENGTH — cột vắng thì SQL Server biên dịch cả
-- batch lỗi Msg207 (đúng defect DDL live r156, parent đã thêm
-- GO cho DDL), guard IF không cứu được và column_exists cũng
-- không chạy. Câu chạm cột nay nằm trong sp_executesql, chỉ
-- biên dịch khi guard khẳng định cột tồn tại; mẫu ZZFAKE% qua
-- tham số @pattern, không ghép chuỗi.
SET NOCOUNT ON;

USE NewtouchHIS_Base;

SELECT CASE WHEN COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NULL
            THEN 0 ELSE 1 END AS column_exists;

IF COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT u.Account,
                 logon.Locked,
                 logon.MustChangePassword,
                 logon.zt
          FROM dbo.Sys_User u
          JOIN dbo.Sys_UserLogOn logon ON logon.UserId = u.Id
          WHERE u.Account LIKE @pattern
          ORDER BY u.Account;

          SELECT COUNT(*) AS zzfake_accounts,
                 SUM(CASE WHEN logon.MustChangePassword = 1 THEN 1 ELSE 0 END) AS zzfake_must_change
          FROM dbo.Sys_User u
          JOIN dbo.Sys_UserLogOn logon ON logon.UserId = u.Id
          WHERE u.Account LIKE @pattern;',
        N'@pattern nvarchar(20)',
        @pattern = 'ZZFAKE%';
END

-- dot-3104: tong co must-change tren tai khoan ZZFAKE sau cleanup
-- phai ve 0; cot vang thi 0 (dynamic, tranh Msg207 nhu tren).
IF COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NULL
    SELECT 0 AS zzfake_must_change_left_must_be_0;
ELSE
    EXEC sp_executesql
        N'SELECT COUNT(*) AS zzfake_must_change_left_must_be_0
          FROM dbo.Sys_User u
          JOIN dbo.Sys_UserLogOn logon ON logon.UserId = u.Id
          WHERE u.Account LIKE @pattern
            AND logon.MustChangePassword = 1;',
        N'@pattern nvarchar(20)',
        @pattern = 'ZZFAKE%';
