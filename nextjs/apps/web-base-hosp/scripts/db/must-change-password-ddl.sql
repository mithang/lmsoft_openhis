-- must-change-password-ddl.sql — dot-2865 review155 X-26 (web-base-hosp)
-- Cột Sys_UserLogOn.MustChangePassword: buộc đổi mật khẩu lần đăng
-- nhập kế sau khi quản trị đặt lại mật khẩu tạm
-- (docs/decisions-vn-group34.md mục 2).
--
-- Đây là DDL schema THẬT (không phải seed ZZFAKE): production chạy
-- cùng script này. Idempotent: chạy lại là no-op, không DROP, không
-- sửa dữ liệu tài khoản nào (dòng cũ nhận DEFAULT 0 = không bị ép
-- đổi oan). Parent/controller chạy qua ~/workspace/rs2-sql.sh -i
-- TRƯỚC khi deploy backend mới (code có guard COL_LENGTH nên deploy
-- code trước DDL cũng không vỡ login/reset, nhưng ack
-- mustChangeEnforced=false và cờ chưa ép được tới khi script này
-- chạy xong + verify dưới đây PASS).
--
-- Rollback (chỉ khi parent quyết, mất trạng thái cờ đang bật):
--   ALTER TABLE dbo.Sys_UserLogOn DROP CONSTRAINT DF_Sys_UserLogOn_MustChangePassword;
--   ALTER TABLE dbo.Sys_UserLogOn DROP COLUMN MustChangePassword;
SET NOCOUNT ON;
SET XACT_ABORT ON;

USE NewtouchHIS_Base;

IF OBJECT_ID('dbo.Sys_UserLogOn', 'U') IS NULL
    THROW 52865, 'MustChangePassword DDL guard: Sys_UserLogOn khong ton tai, dung DDL', 1;

BEGIN TRANSACTION;

IF COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NULL
BEGIN
    ALTER TABLE dbo.Sys_UserLogOn
        ADD MustChangePassword bit NOT NULL
            CONSTRAINT DF_Sys_UserLogOn_MustChangePassword DEFAULT (0);
    PRINT 'MustChangePassword: da them cot bit NOT NULL DEFAULT (0)';
END
ELSE
    PRINT 'MustChangePassword: cot da ton tai, no-op (idempotent)';

COMMIT TRANSACTION;
GO

-- Verify đọc lại: đúng 1 cột bit NOT NULL + default (0) + counts cờ.
SELECT c.name AS column_name,
       t.name AS type_name,
       c.is_nullable,
       dc.name AS default_constraint,
       dc.definition AS default_definition
FROM sys.columns c
JOIN sys.types t ON t.user_type_id = c.user_type_id
LEFT JOIN sys.default_constraints dc
       ON dc.parent_object_id = c.object_id
      AND dc.parent_column_id = c.column_id
WHERE c.object_id = OBJECT_ID('dbo.Sys_UserLogOn')
  AND c.name = 'MustChangePassword';

SELECT COUNT(*) AS logon_rows,
       SUM(CASE WHEN MustChangePassword = 1 THEN 1 ELSE 0 END) AS must_change_rows,
       SUM(CASE WHEN u.Account LIKE 'ZZFAKE%' AND logon.MustChangePassword = 1 THEN 1 ELSE 0 END) AS zzfake_must_change_rows
FROM dbo.Sys_UserLogOn logon
LEFT JOIN dbo.Sys_User u ON u.Id = logon.UserId;
