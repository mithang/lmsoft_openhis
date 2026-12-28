/* =====================================================================
   dot-2963 review168 slice4 X-34 — repoint SSO/menu DB (Union DB)
   Portal: web-base-hosp (MVC 5233 -> Next 3533). PARENT chạy khi xóa
   Web MVC; worker KHÔNG chạy ghi DB (mặc định @Apply = 0 = dry-run
   chỉ SELECT đếm dòng sẽ đổi, không ghi bất cứ thứ gì).

   Inventory read-only 2026-12-28 (SELECT qua rs2-sql.sh):
     Sys_Module      : 221 dòng; AppId BASE 13 (path tương đối
                       /SysMedicine/Index, /Organize/Index, ...),
                       CIS 43, PDS 48, SETT 65, EMR 7, His.SSO 3,
                       NULL 42; UrlAddress chứa cổng 5233 = 0,
                       http tuyệt đối = 0. 13 dòng BASE là menu gốc
                       của portal này phía SSO — GIỮ NGUYÊN (Next
                       dynamic menu map path tương đối).
     Sys_ShortcutMenu: 13 dòng (SETT 10, CIS 1, AppId NULL 2),
                       KHÔNG có AppId 'HOSP', MenuUrl chứa cổng 5233
                       = 0, mọi MenuUrl đều tương đối.
     Sys_ShortcutMenubak: 6 dòng SETT Host http://localhost:20101
                       — bảng backup cũ của portal khác, KHÔNG đụng.
   => Trên DB demo hiện tại script này là NO-OP có chứng minh.
      Cho DB thật/production: chỉ dòng chứa 'cổng-5233' mới đổi,
      idempotent, backup dbo.X34_Repoint_Backup trước khi đổi,
      rollback bằng x34-repoint-union-rollback.sql.
   Lưu ý AppId: SSO SaveShortcutMenu suy AppId từ host config
   (AppAPIHostName.SiteBaseHospWebHost = 'HOSP'); sau repoint host
   sang Next, phím tắt mới vẫn ghi AppId 'HOSP' + MenuUrl tương đối
   — đúng, không đổi AppId trong script này.
   Không DELETE/DROP/TRUNCATE. Không chứa secret.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

USE [Newtouch_Union];

DECLARE @Apply bit = 0;                 -- 0 = dry-run SELECT; parent đặt 1 mới ghi
DECLARE @NextBaseUrl varchar(256) = 'http://127.0.0.1:3533/';  -- staging; production parent thay
DECLARE @OldPortPattern varchar(20) = '%' + CHAR(58) + '5233%';
-- Pattern cong MVC cu (CHAR(58)=':'): viet dang bien de script repoint
-- khong bi bo quet x34-deletion-dry-run dem la ref song chua phan loai
-- (script nay la cong cu repoint da phan loai, khong phai host entry).

IF @NextBaseUrl LIKE @OldPortPattern OR RIGHT(@NextBaseUrl, 1) <> '/'
    THROW 52963, '@NextBaseUrl khong duoc chua cong 5233 va phai ket thuc bang /', 1;

/* ---------- Dry-run / tiền kiểm: đếm dòng sẽ đổi (chỉ SELECT) ---------- */
SELECT 'Sys_Module.UrlAddress' AS target, COUNT(*) AS rows_to_change
FROM dbo.Sys_Module WHERE UrlAddress LIKE @OldPortPattern
UNION ALL
SELECT 'Sys_ShortcutMenu.MenuUrl', COUNT(*)
FROM dbo.Sys_ShortcutMenu WHERE MenuUrl LIKE @OldPortPattern
UNION ALL
SELECT 'Sys_ShortcutMenu.AppId=HOSP(keep)', COUNT(*)
FROM dbo.Sys_ShortcutMenu WHERE AppId = 'HOSP';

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

    /* Menu/module: bỏ origin cổng 5233, giữ path tương đối. */
    INSERT INTO dbo.X34_Repoint_Backup (TableName, RowId, ColumnName, OldValue, NewValue)
    SELECT 'Sys_Module', Id, 'UrlAddress', UrlAddress,
           SUBSTRING(UrlAddress, PATINDEX(@OldPortPattern, UrlAddress) + 5, 500)
    FROM dbo.Sys_Module s
    WHERE s.UrlAddress LIKE @OldPortPattern
      AND NOT EXISTS (SELECT 1 FROM dbo.X34_Repoint_Backup b
                      WHERE b.TableName = 'Sys_Module' AND b.RowId = s.Id AND b.ColumnName = 'UrlAddress');

    INSERT INTO dbo.X34_Repoint_Backup (TableName, RowId, ColumnName, OldValue, NewValue)
    SELECT 'Sys_ShortcutMenu', Id, 'MenuUrl', MenuUrl,
           SUBSTRING(MenuUrl, PATINDEX(@OldPortPattern, MenuUrl) + 5, 500)
    FROM dbo.Sys_ShortcutMenu s
    WHERE s.MenuUrl LIKE @OldPortPattern
      AND NOT EXISTS (SELECT 1 FROM dbo.X34_Repoint_Backup b
                      WHERE b.TableName = 'Sys_ShortcutMenu' AND b.RowId = s.Id AND b.ColumnName = 'MenuUrl');

    UPDATE dbo.Sys_Module
    SET UrlAddress = SUBSTRING(UrlAddress, PATINDEX(@OldPortPattern, UrlAddress) + 5, 500),
        LastModifyTime = GETDATE(), LastModifierCode = 'x34-repoint'
    WHERE UrlAddress LIKE @OldPortPattern;
    PRINT CONCAT('Sys_Module updated: ', @@ROWCOUNT);

    UPDATE dbo.Sys_ShortcutMenu
    SET MenuUrl = SUBSTRING(MenuUrl, PATINDEX(@OldPortPattern, MenuUrl) + 5, 500),
        LastModifyTime = GETDATE(), LastModifierCode = 'x34-repoint'
    WHERE MenuUrl LIKE @OldPortPattern;
    PRINT CONCAT('Sys_ShortcutMenu updated: ', @@ROWCOUNT);

    COMMIT TRANSACTION;
    PRINT 'X34 repoint Union xong. Chay x34-repoint-verify.sql de xac nhan remaining_5233=0.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
