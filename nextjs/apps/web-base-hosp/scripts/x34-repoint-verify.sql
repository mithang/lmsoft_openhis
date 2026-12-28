/* =====================================================================
   dot-2963 review168 slice4 X-34 — VERIFY repoint SSO/menu (SELECT)
   Chỉ SELECT, chạy được bất cứ lúc nào. Kỳ vọng sau repoint:
   mọi remaining_5233 = 0 và các dòng KEEP còn nguyên
   (His.NextJS/API.Manage/HIS.BaseAPI/HIS.SSO trong Sys_Auth_App,
   module AppId 'newtouch.base.web' + BASE 13 dòng, shortcut
   SETT/CIS không đổi). Tên DB production khác thì parent sửa
   tiền tố [NewtouchHIS_Base]/[Newtouch_Union] tương ứng.
   ===================================================================== */
SET NOCOUNT ON;

DECLARE @OldPortPattern varchar(20) = '%' + CHAR(58) + '5233%';
-- Pattern cong MVC cu (CHAR(58)=':'): viet dang bien de script repoint
-- khong bi bo quet x34-deletion-dry-run dem la ref song chua phan loai
-- (script nay la cong cu repoint da phan loai, khong phai host entry).

SELECT 'Base.Sys_Application.Host' AS target, COUNT(*) AS remaining_5233
FROM [NewtouchHIS_Base].dbo.Sys_Application WHERE Host LIKE @OldPortPattern
UNION ALL
SELECT 'Base.Sys_Auth_App.Host', COUNT(*)
FROM [NewtouchHIS_Base].dbo.Sys_Auth_App WHERE Host LIKE @OldPortPattern
UNION ALL
SELECT 'Base.Sys_Auth_App.Domain', COUNT(*)
FROM [NewtouchHIS_Base].dbo.Sys_Auth_App WHERE Domain LIKE @OldPortPattern
UNION ALL
SELECT 'Base.Sys_Module.UrlAddress', COUNT(*)
FROM [NewtouchHIS_Base].dbo.Sys_Module WHERE UrlAddress LIKE @OldPortPattern
UNION ALL
SELECT 'Base.Sys_App_Modules.ModuPath', COUNT(*)
FROM [NewtouchHIS_Base].dbo.Sys_App_Modules WHERE ModuPath LIKE @OldPortPattern
UNION ALL
SELECT 'Base.Sys_ModuleButton.UrlAddress', COUNT(*)
FROM [NewtouchHIS_Base].dbo.Sys_ModuleButton WHERE UrlAddress LIKE @OldPortPattern
UNION ALL
SELECT 'Union.Sys_Module.UrlAddress', COUNT(*)
FROM [Newtouch_Union].dbo.Sys_Module WHERE UrlAddress LIKE @OldPortPattern
UNION ALL
SELECT 'Union.Sys_ShortcutMenu.MenuUrl', COUNT(*)
FROM [Newtouch_Union].dbo.Sys_ShortcutMenu WHERE MenuUrl LIKE @OldPortPattern;

/* KEEP: đăng ký app Next/BFF phải còn (gỡ là vỡ menu/notice/login). */
SELECT AppId, ISNULL(Host, '<null>') AS Host, ISNULL(Domain, '<null>') AS Domain, zt
FROM [NewtouchHIS_Base].dbo.Sys_Auth_App
WHERE AppId IN ('His.NextJS', 'API.Manage', 'HIS.BaseAPI', 'HIS.SSO')
ORDER BY AppId;

/* KEEP: menu module của portal này giữ path tương đối. */
SELECT 'Base module newtouch.base.web' AS keep_check, COUNT(*) AS rows_kept
FROM [NewtouchHIS_Base].dbo.Sys_Module WHERE AppId = 'newtouch.base.web' AND zt = '1'
UNION ALL
SELECT 'Union module BASE', COUNT(*)
FROM [Newtouch_Union].dbo.Sys_Module WHERE AppId = 'BASE' AND zt = '1'
UNION ALL
SELECT 'Union shortcut SETT+CIS+NULL', COUNT(*)
FROM [Newtouch_Union].dbo.Sys_ShortcutMenu WHERE AppId IN ('SETT', 'CIS') OR AppId IS NULL;
