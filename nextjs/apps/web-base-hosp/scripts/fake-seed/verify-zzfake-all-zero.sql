-- verify-zzfake-all-zero.sql — kiem tra ve khong TOAN BO
-- ZZFAKE truoc go-live (dot-3098). CHI DOC: chi SELECT, khong
-- ghi DB, khong dang nhap. Chay qua ~/workspace/rs2-sql.sh
-- -d NewtouchHIS_Base -i verify-zzfake-all-zero.sql sau khi
-- da chay cleanup tung ho (cleanup-zzfake-all.sh --execute
-- cua parent) va verify rieng tung ho.
-- Pham vi dem: moi bang/ho da ghi trong so ZZFAKE
-- (docs/zzfake-cleanup-audit-dot3098.md): 137/TOP, 139, 142,
-- 146, 149, 153, 169, 3036, must-change, bang vendor gia
-- (chi khi ton tai, dynamic de khong loi bien dich khi bang
-- vang), Dzcf phia Sett, extended property dau ZZFAKE,
-- sentinel xmdm 139139139. LOAI TRU duy nhat: Sys_Log (nhat
-- ky kiem toan giu dau ZZFAKE de truy vet).
-- Sys_OrganizeAuthorize CreatorCode ZZFAKE duoc dem vao tong
-- nhung cleanup tu dong KHONG xoa (cleanup-zzfake142-root.sql
-- ghi ro parent snapshot/khoi phuc theo nut da test): con
-- dong nay thi verdict NO-GO cho toi khi parent xu ly tay.
-- Bang ngoai so (chua tung seed ZZFAKE) khong duoc dem o day;
-- con dong ZZFAKE khong ro ho thi dung go-live dieu tra.
SET NOCOUNT ON;

DECLARE @organize int = (SELECT COUNT(*) FROM dbo.Sys_Organize
    WHERE Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%'
       OR CreatorCode LIKE 'ZZFAKE%');
DECLARE @department int = (SELECT COUNT(*) FROM dbo.Sys_Department
    WHERE Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%'
       OR CreatorCode LIKE 'ZZFAKE%');
DECLARE @duty int = (SELECT COUNT(*) FROM dbo.Sys_Duty
    WHERE Code LIKE 'ZZFAKE%' OR CreatorCode LIKE 'ZZFAKE%');
DECLARE @staff int = (SELECT COUNT(*) FROM dbo.Sys_Staff
    WHERE gh LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%'
       OR CreatorCode LIKE 'ZZFAKE%');
DECLARE @user int = (SELECT COUNT(*) FROM dbo.Sys_User
    WHERE Account LIKE 'ZZFAKE%' OR CreatorCode LIKE 'ZZFAKE%');
DECLARE @role int = (SELECT COUNT(*) FROM dbo.Sys_Role
    WHERE Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%'
       OR CreatorCode LIKE 'ZZFAKE%');
DECLARE @module int = (SELECT COUNT(*) FROM dbo.Sys_Module
    WHERE Name LIKE '%ZZFAKE%');
DECLARE @links int =
    (SELECT COUNT(*) FROM dbo.Sys_UserRole WHERE CreatorCode LIKE 'ZZFAKE%')
  + (SELECT COUNT(*) FROM dbo.Sys_UserStaff WHERE CreatorCode LIKE 'ZZFAKE%')
  + (SELECT COUNT(*) FROM dbo.Sys_UserLogOn WHERE CreatorCode LIKE 'ZZFAKE%')
  + (SELECT COUNT(*) FROM dbo.Sys_RoleAuthorize WHERE CreatorCode LIKE 'ZZFAKE%')
  + (SELECT COUNT(*) FROM dbo.Sys_StaffDuty WHERE CreatorCode LIKE 'ZZFAKE%');
DECLARE @organizeApplication int = (SELECT COUNT(*)
    FROM dbo.Sys_OrganizeApplication a
    JOIN dbo.Sys_Organize o ON o.Id = a.OrganizeId
    WHERE o.Code LIKE 'ZZFAKE%');
DECLARE @organizeAuthorizeManual int = (SELECT COUNT(*)
    FROM dbo.Sys_OrganizeAuthorize WHERE CreatorCode LIKE 'ZZFAKE%');
DECLARE @kf int =
    (SELECT COUNT(*) FROM dbo.kf_sfxm
     WHERE Code LIKE 'ZZFAKE%' OR CreatorCode LIKE 'ZZFAKE%')
  + (SELECT COUNT(*) FROM dbo.kf_sffl
     WHERE Code LIKE 'ZZFAKE%' OR CreatorCode LIKE 'ZZFAKE%')
  + (SELECT COUNT(*) FROM dbo.xt_zyzh
     WHERE zhCode LIKE 'ZZFAKE%' OR CreatorCode LIKE 'ZZFAKE%');
DECLARE @consultRoom int = (SELECT COUNT(*) FROM dbo.xt_zs
    WHERE zsCode LIKE 'ZZFAKE%' OR ys LIKE 'ZZFAKE%');
DECLARE @extProps int =
    (SELECT COUNT(*) FROM sys.extended_properties
     WHERE name LIKE 'ZZFAKE%')
  + (SELECT COUNT(*) FROM NewtouchHIS_Sett.sys.extended_properties
     WHERE name LIKE 'ZZFAKE%');

-- Bang vendor/danh muc gia chi dem khi ton tai (dynamic).
DECLARE @vendor int = 0;
DECLARE @c int = 0;
IF OBJECT_ID('dbo.xt_accessregistor') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.xt_accessregistor
          WHERE RegCode LIKE ''ZZFAKE%'' OR CreatorCode LIKE ''ZZFAKE%''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;
IF OBJECT_ID('dbo.xt_sffl') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.xt_sffl
          WHERE flCode LIKE ''ZZFAKE%'' OR CreatorCode LIKE ''ZZFAKE%''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;
IF OBJECT_ID('dbo.sys_kmglzb') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.sys_kmglzb
          WHERE kmdm LIKE ''ZZFAKE%'' OR CreatorCode LIKE ''ZZFAKE%''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;
IF OBJECT_ID('dbo.sys_kmglmx') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.sys_kmglmx
          WHERE kmdm LIKE ''ZZFAKE%'' OR CreatorCode LIKE ''ZZFAKE%''
             OR xmdm = ''139139139''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;
IF OBJECT_ID('dbo.Sys_StaffConsult') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.Sys_StaffConsult
          WHERE StaffId LIKE ''ZZFAKE%'' OR zsCode LIKE ''ZZFAKE%''
             OR CreatorCode LIKE ''ZZFAKE%''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;
IF OBJECT_ID('dbo.xt_accesscenter') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.xt_accesscenter
          WHERE CreatorCode LIKE ''ZZFAKE%''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;
IF OBJECT_ID('dbo.xt_ssm') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.xt_ssm WHERE ssm LIKE ''ZZFAKE%''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;
IF OBJECT_ID('dbo.Gzyb_CodeContrast') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.Gzyb_CodeContrast
          WHERE aaa100 LIKE ''ZZFAKE%''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;
IF OBJECT_ID('dbo.Sys_StaffSignature') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.Sys_StaffSignature
          WHERE StaffId LIKE ''ZZFAKE%''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;
IF OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output') IS NOT NULL
BEGIN
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
          WHERE medListCodg LIKE ''ZZFAKE%''',
        N'@c int OUTPUT', @c = @c OUTPUT;
    SET @vendor = @vendor + @c;
END;

-- Co bat doi mat khau tren tai khoan gia (chi khi cot ton tai).
DECLARE @mustChange int = 0;
IF COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NOT NULL
    EXEC sp_executesql
        N'SELECT @c = COUNT(*) FROM dbo.Sys_UserLogOn logon
          JOIN dbo.Sys_User u ON u.Id = logon.UserId
          WHERE u.Account LIKE ''ZZFAKE%''
            AND logon.MustChangePassword = 1',
        N'@c int OUTPUT', @c = @mustChange OUTPUT;

SELECT 'Sys_Organize' AS tbl, @organize AS zzfake_rows
UNION ALL SELECT 'Sys_Department', @department
UNION ALL SELECT 'Sys_Duty', @duty
UNION ALL SELECT 'Sys_Staff', @staff
UNION ALL SELECT 'Sys_User', @user
UNION ALL SELECT 'Sys_Role', @role
UNION ALL SELECT 'Sys_Module', @module
UNION ALL SELECT 'links_UserRole_UserStaff_UserLogOn_RoleAuthorize_StaffDuty', @links
UNION ALL SELECT 'Sys_OrganizeApplication_of_zz_orgs', @organizeApplication
UNION ALL SELECT 'Sys_OrganizeAuthorize_MANUAL_REVIEW', @organizeAuthorizeManual
UNION ALL SELECT 'kf_sfxm_kf_sffl_xt_zyzh', @kf
UNION ALL SELECT 'xt_zs_consult_room', @consultRoom
UNION ALL SELECT 'vendor_tables_and_Dzcf_Sett', @vendor
UNION ALL SELECT 'extended_properties_zzfake', @extProps
UNION ALL SELECT 'must_change_flag_on_zzfake_accounts', @mustChange;

DECLARE @total int = @organize + @department + @duty + @staff
    + @user + @role + @module + @links + @organizeApplication
    + @organizeAuthorizeManual + @kf + @consultRoom + @vendor
    + @extProps + @mustChange;

SELECT 'GO-LIVE ZERO CHECK TOAN BO ZZFAKE (tru Sys_Log)' AS note,
       @total AS total_zzfake_left_must_be_0,
       CASE WHEN @total = 0
            THEN 'GO ve ZZFAKE: moi dem trong so da ve 0'
            ELSE 'NO-GO: con ZZFAKE, dung go-live va dieu tra tung dong'
       END AS verdict,
       GETDATE() AS server_time;
GO
