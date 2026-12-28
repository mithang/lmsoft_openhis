/* =====================================================================
   dot-2963 review168 slice4 X-34 — ROLLBACK repoint (Base DB)
   Khôi phục giá trị cũ từ dbo.X34_Repoint_Backup (do
   x34-repoint-base.sql ghi trước khi đổi). Mặc định @Apply = 0 =
   dry-run chỉ SELECT; parent đặt @Apply = 1 mới ghi. Idempotent:
   chỉ dòng còn khác OldValue mới update, chạy lại chạm 0 dòng.
   Backup table GIỮ LẠI sau rollback (không DROP) để đối chiếu;
   parent tự dọn khi đã chốt 461/461 + qua thời gian theo dõi.
   Không DELETE/DROP/TRUNCATE. Không chứa secret.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

USE [NewtouchHIS_Base];

DECLARE @Apply bit = 0;                 -- 0 = dry-run SELECT; parent đặt 1 mới ghi

IF OBJECT_ID('dbo.X34_Repoint_Backup', 'U') IS NULL
BEGIN
    PRINT 'Khong co dbo.X34_Repoint_Backup: chua tung repoint, rollback la no-op.';
    RETURN;
END;

SELECT TableName, ColumnName, COUNT(*) AS backed_up_rows
FROM dbo.X34_Repoint_Backup
GROUP BY TableName, ColumnName
ORDER BY TableName, ColumnName;

IF @Apply = 0
BEGIN
    PRINT 'DRY-RUN (@Apply=0): khong ghi DB. Parent dat @Apply=1 de thuc thi.';
    RETURN;
END;

BEGIN TRY
    BEGIN TRANSACTION;

    UPDATE s SET s.Host = b.OldValue,
                 s.LastModifyTime = GETDATE(), s.LastModifierCode = 'x34-rollback'
    FROM dbo.Sys_Application s
    JOIN dbo.X34_Repoint_Backup b
      ON b.TableName = 'Sys_Application' AND b.ColumnName = 'Host' AND b.RowId = s.Id
    WHERE ISNULL(s.Host, '') <> ISNULL(b.OldValue, '');
    PRINT CONCAT('Sys_Application restored: ', @@ROWCOUNT);

    UPDATE s SET s.Host = b.OldValue,
                 s.LastModifyTime = GETDATE(), s.LastModifierCode = 'x34-rollback'
    FROM dbo.Sys_Auth_App s
    JOIN dbo.X34_Repoint_Backup b
      ON b.TableName = 'Sys_Auth_App' AND b.ColumnName = 'Host' AND b.RowId = s.AuthId
    WHERE ISNULL(s.Host, '') <> ISNULL(b.OldValue, '');
    PRINT CONCAT('Sys_Auth_App.Host restored: ', @@ROWCOUNT);

    UPDATE s SET s.Domain = b.OldValue,
                 s.LastModifyTime = GETDATE(), s.LastModifierCode = 'x34-rollback'
    FROM dbo.Sys_Auth_App s
    JOIN dbo.X34_Repoint_Backup b
      ON b.TableName = 'Sys_Auth_App' AND b.ColumnName = 'Domain' AND b.RowId = s.AuthId
    WHERE ISNULL(s.Domain, '') <> ISNULL(b.OldValue, '');
    PRINT CONCAT('Sys_Auth_App.Domain restored: ', @@ROWCOUNT);

    UPDATE s SET s.UrlAddress = b.OldValue,
                 s.LastModifyTime = GETDATE(), s.LastModifierCode = 'x34-rollback'
    FROM dbo.Sys_Module s
    JOIN dbo.X34_Repoint_Backup b
      ON b.TableName = 'Sys_Module' AND b.ColumnName = 'UrlAddress' AND b.RowId = s.Id
    WHERE ISNULL(s.UrlAddress, '') <> ISNULL(b.OldValue, '');
    PRINT CONCAT('Sys_Module restored: ', @@ROWCOUNT);

    UPDATE s SET s.ModuPath = b.OldValue,
                 s.LastModifyTime = GETDATE(), s.LastModifierCode = 'x34-rollback'
    FROM dbo.Sys_App_Modules s
    JOIN dbo.X34_Repoint_Backup b
      ON b.TableName = 'Sys_App_Modules' AND b.ColumnName = 'ModuPath' AND b.RowId = s.Id
    WHERE ISNULL(s.ModuPath, '') <> ISNULL(b.OldValue, '');
    PRINT CONCAT('Sys_App_Modules restored: ', @@ROWCOUNT);

    UPDATE s SET s.UrlAddress = b.OldValue,
                 s.LastModifyTime = GETDATE(), s.LastModifierCode = 'x34-rollback'
    FROM dbo.Sys_ModuleButton s
    JOIN dbo.X34_Repoint_Backup b
      ON b.TableName = 'Sys_ModuleButton' AND b.ColumnName = 'UrlAddress' AND b.RowId = s.Id
    WHERE ISNULL(s.UrlAddress, '') <> ISNULL(b.OldValue, '');
    PRINT CONCAT('Sys_ModuleButton restored: ', @@ROWCOUNT);

    COMMIT TRANSACTION;
    PRINT 'X34 rollback Base xong.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
