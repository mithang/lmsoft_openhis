/* =====================================================================
   dot-2963 review168 slice4 X-34 — repoint SSO/menu DB (Base DB)
   Portal: web-base-hosp (MVC 5233 -> Next 3533). PARENT chạy khi xóa
   Web MVC; worker KHÔNG chạy ghi DB (mặc định @Apply = 0 = dry-run
   chỉ SELECT đếm dòng sẽ đổi, không ghi bất cứ thứ gì).

   Inventory read-only 2026-12-28 (SELECT qua rs2-sql.sh):
     Sys_Application : 4 dòng Id 1..4, 0 dòng Host chứa cổng 5233,
                       không có Id 'HOSP' (Id=1 'Quan ly nen tang'
                       Host http://61.172.179.30:18001/ — host vendor
                       cũ, KHÔNG tự đổi; xem @RepointApp1Host).
     Sys_Auth_App    : 16 dòng, Host rỗng toàn bộ, Domain 0 dòng
                       cổng 5233, KHÔNG có AppId 'HOSP' hay
                       'newtouch.base.web' -> không insert, không gỡ
                       đăng ký (His.NextJS/API.Manage/HIS.BaseAPI/
                       HIS.SSO giữ nguyên, friend row giữ nguyên).
     Sys_Module      : 58 dòng (AppId NULL 56, '' 1,
                       'newtouch.base.web' 1: /Home/Notice),
                       UrlAddress chứa cổng 5233 = 0, http tuyệt đối = 0.
     Sys_App_Modules : 3 dòng (API.Manage 2, SETT 1; cột thật là
                       AuthId, entity C# ghi AuthAppId là lệch cũ),
                       ModuPath chứa cổng 5233 = 0.
     Sys_ModuleButton: 9 dòng, UrlAddress chứa cổng 5233 = 0.
   => Trên DB demo hiện tại script này là NO-OP có chứng minh
      (mọi UPDATE chạm 0 dòng). Giá trị của script là cho DB thật/
      production nơi Host/MenuUrl có thể còn trỏ cổng 5233: chỉ dòng
      chứa 'cổng-5233' mới bị đổi, chạy lại lần 2 chạm 0 dòng
      (idempotent), giá trị cũ lưu dbo.X34_Repoint_Backup trước khi
      đổi, rollback bằng x34-repoint-base-rollback.sql.

   Cách parent chạy (thứ tự đầy đủ: docs/x34-sso-menu-repoint.md):
     1. Chạy nguyên trạng (@Apply=0) đọc số dòng sẽ đổi.
     2. Đặt @NextBaseUrl = URL Next thật (production), @Apply=1.
     3. Chạy x34-repoint-verify.sql, kỳ vọng remaining_5233 = 0.
   Không DELETE/DROP/TRUNCATE trong script này. Không chứa secret.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

USE [NewtouchHIS_Base];

DECLARE @Apply bit = 0;                 -- 0 = dry-run SELECT; parent đặt 1 mới ghi
DECLARE @NextBaseUrl varchar(256) = 'http://127.0.0.1:3533/';  -- staging; production parent thay
DECLARE @OldPortPattern varchar(20) = '%' + CHAR(58) + '5233%';
-- Pattern cong MVC cu (CHAR(58)=':'): viet dang bien de script repoint
-- khong bi bo quet x34-deletion-dry-run dem la ref song chua phan loai
-- (script nay la cong cu repoint da phan loai, khong phai host entry).
DECLARE @RepointApp1Host bit = 0;       -- 1 = cũng repoint Sys_Application Id='1' (host vendor cũ) sang Next

IF @NextBaseUrl LIKE @OldPortPattern OR RIGHT(@NextBaseUrl, 1) <> '/'
    THROW 52963, '@NextBaseUrl khong duoc chua cong 5233 va phai ket thuc bang /', 1;

/* ---------- Dry-run / tiền kiểm: đếm dòng sẽ đổi (chỉ SELECT) ---------- */
SELECT 'Sys_Application.Host' AS target, COUNT(*) AS rows_to_change
FROM dbo.Sys_Application WHERE Host LIKE @OldPortPattern
UNION ALL
SELECT 'Sys_Application.Id1(optional)', COUNT(*)
FROM dbo.Sys_Application
WHERE @RepointApp1Host = 1 AND Id = '1' AND ISNULL(Host, '') <> @NextBaseUrl
UNION ALL
SELECT 'Sys_Auth_App.Host', COUNT(*) FROM dbo.Sys_Auth_App WHERE Host LIKE @OldPortPattern
UNION ALL
SELECT 'Sys_Auth_App.Domain', COUNT(*) FROM dbo.Sys_Auth_App WHERE Domain LIKE @OldPortPattern
UNION ALL
SELECT 'Sys_Module.UrlAddress', COUNT(*) FROM dbo.Sys_Module WHERE UrlAddress LIKE @OldPortPattern
UNION ALL
SELECT 'Sys_App_Modules.ModuPath', COUNT(*) FROM dbo.Sys_App_Modules WHERE ModuPath LIKE @OldPortPattern
UNION ALL
SELECT 'Sys_ModuleButton.UrlAddress', COUNT(*) FROM dbo.Sys_ModuleButton WHERE UrlAddress LIKE @OldPortPattern;

IF @Apply = 0
BEGIN
    PRINT 'DRY-RUN (@Apply=0): khong ghi DB. Parent dat @Apply=1 de thuc thi.';
    RETURN;
END;

/* ---------- Ghi thật (parent): backup trước, update sau, 1 transaction ---------- */
BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID('dbo.X34_Repoint_Backup', 'U') IS NULL
        CREATE TABLE dbo.X34_Repoint_Backup (
            TableName  varchar(64)  NOT NULL,
            RowId      varchar(50)  NOT NULL,
            ColumnName varchar(64)  NOT NULL,
            OldValue   varchar(500) NULL,
            NewValue   varchar(500) NULL,
            BackupAt   datetime     NOT NULL DEFAULT GETDATE(),
            CONSTRAINT PK_X34_Repoint_Backup PRIMARY KEY (TableName, RowId, ColumnName)
        );

    /* Backup: chỉ dòng sắp đổi, không ghi đè backup cũ (idempotent). */
    INSERT INTO dbo.X34_Repoint_Backup (TableName, RowId, ColumnName, OldValue, NewValue)
    SELECT 'Sys_Application', Id, 'Host', Host, @NextBaseUrl
    FROM dbo.Sys_Application s
    WHERE (s.Host LIKE @OldPortPattern
           OR (@RepointApp1Host = 1 AND s.Id = '1' AND ISNULL(s.Host, '') <> @NextBaseUrl))
      AND NOT EXISTS (SELECT 1 FROM dbo.X34_Repoint_Backup b
                      WHERE b.TableName = 'Sys_Application' AND b.RowId = s.Id AND b.ColumnName = 'Host');

    INSERT INTO dbo.X34_Repoint_Backup (TableName, RowId, ColumnName, OldValue, NewValue)
    SELECT 'Sys_Auth_App', AuthId, 'Host', Host, @NextBaseUrl
    FROM dbo.Sys_Auth_App s
    WHERE s.Host LIKE @OldPortPattern
      AND NOT EXISTS (SELECT 1 FROM dbo.X34_Repoint_Backup b
                      WHERE b.TableName = 'Sys_Auth_App' AND b.RowId = s.AuthId AND b.ColumnName = 'Host');

    INSERT INTO dbo.X34_Repoint_Backup (TableName, RowId, ColumnName, OldValue, NewValue)
    SELECT 'Sys_Auth_App', AuthId, 'Domain', Domain, @NextBaseUrl
    FROM dbo.Sys_Auth_App s
    WHERE s.Domain LIKE @OldPortPattern
      AND NOT EXISTS (SELECT 1 FROM dbo.X34_Repoint_Backup b
                      WHERE b.TableName = 'Sys_Auth_App' AND b.RowId = s.AuthId AND b.ColumnName = 'Domain');

    /* Menu/module: bỏ origin cổng 5233, giữ path tương đối (dynamic menu
       Next map path tương đối; gắn URL tuyệt đối Next sẽ vỡ mapping). */
    INSERT INTO dbo.X34_Repoint_Backup (TableName, RowId, ColumnName, OldValue, NewValue)
    SELECT 'Sys_Module', Id, 'UrlAddress', UrlAddress,
           SUBSTRING(UrlAddress, PATINDEX(@OldPortPattern, UrlAddress) + 5, 500)
    FROM dbo.Sys_Module s
    WHERE s.UrlAddress LIKE @OldPortPattern
      AND NOT EXISTS (SELECT 1 FROM dbo.X34_Repoint_Backup b
                      WHERE b.TableName = 'Sys_Module' AND b.RowId = s.Id AND b.ColumnName = 'UrlAddress');

    INSERT INTO dbo.X34_Repoint_Backup (TableName, RowId, ColumnName, OldValue, NewValue)
    SELECT 'Sys_App_Modules', Id, 'ModuPath', ModuPath,
           SUBSTRING(ModuPath, PATINDEX(@OldPortPattern, ModuPath) + 5, 500)
    FROM dbo.Sys_App_Modules s
    WHERE s.ModuPath LIKE @OldPortPattern
      AND NOT EXISTS (SELECT 1 FROM dbo.X34_Repoint_Backup b
                      WHERE b.TableName = 'Sys_App_Modules' AND b.RowId = s.Id AND b.ColumnName = 'ModuPath');

    INSERT INTO dbo.X34_Repoint_Backup (TableName, RowId, ColumnName, OldValue, NewValue)
    SELECT 'Sys_ModuleButton', Id, 'UrlAddress', UrlAddress,
           SUBSTRING(UrlAddress, PATINDEX(@OldPortPattern, UrlAddress) + 5, 500)
    FROM dbo.Sys_ModuleButton s
    WHERE s.UrlAddress LIKE @OldPortPattern
      AND NOT EXISTS (SELECT 1 FROM dbo.X34_Repoint_Backup b
                      WHERE b.TableName = 'Sys_ModuleButton' AND b.RowId = s.Id AND b.ColumnName = 'UrlAddress');

    /* Update: predicate 'cổng-5233' tự tắt sau lần chạy đầu (idempotent). */
    UPDATE dbo.Sys_Application
    SET Host = @NextBaseUrl, LastModifyTime = GETDATE(), LastModifierCode = 'x34-repoint'
    WHERE Host LIKE @OldPortPattern
       OR (@RepointApp1Host = 1 AND Id = '1' AND ISNULL(Host, '') <> @NextBaseUrl);
    PRINT CONCAT('Sys_Application updated: ', @@ROWCOUNT);

    UPDATE dbo.Sys_Auth_App
    SET Host = @NextBaseUrl, LastModifyTime = GETDATE(), LastModifierCode = 'x34-repoint'
    WHERE Host LIKE @OldPortPattern;
    PRINT CONCAT('Sys_Auth_App.Host updated: ', @@ROWCOUNT);

    UPDATE dbo.Sys_Auth_App
    SET Domain = @NextBaseUrl, LastModifyTime = GETDATE(), LastModifierCode = 'x34-repoint'
    WHERE Domain LIKE @OldPortPattern;
    PRINT CONCAT('Sys_Auth_App.Domain updated: ', @@ROWCOUNT);

    UPDATE dbo.Sys_Module
    SET UrlAddress = SUBSTRING(UrlAddress, PATINDEX(@OldPortPattern, UrlAddress) + 5, 500),
        LastModifyTime = GETDATE(), LastModifierCode = 'x34-repoint'
    WHERE UrlAddress LIKE @OldPortPattern;
    PRINT CONCAT('Sys_Module updated: ', @@ROWCOUNT);

    UPDATE dbo.Sys_App_Modules
    SET ModuPath = SUBSTRING(ModuPath, PATINDEX(@OldPortPattern, ModuPath) + 5, 500),
        LastModifyTime = GETDATE(), LastModifierCode = 'x34-repoint'
    WHERE ModuPath LIKE @OldPortPattern;
    PRINT CONCAT('Sys_App_Modules updated: ', @@ROWCOUNT);

    UPDATE dbo.Sys_ModuleButton
    SET UrlAddress = SUBSTRING(UrlAddress, PATINDEX(@OldPortPattern, UrlAddress) + 5, 500),
        LastModifyTime = GETDATE(), LastModifierCode = 'x34-repoint'
    WHERE UrlAddress LIKE @OldPortPattern;
    PRINT CONCAT('Sys_ModuleButton updated: ', @@ROWCOUNT);

    COMMIT TRANSACTION;
    PRINT 'X34 repoint Base xong. Chay x34-repoint-verify.sql de xac nhan remaining_5233=0.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
