-- verify-demo-zzfake3036.sql — kiem chung CHI DOC du lieu demo
-- 16 man (dot-3036, docs/demo-data-flow-dot3036.md). Chi SELECT:
-- khong INSERT/UPDATE/DELETE, khong dang nhap. Chay qua
-- ~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i verify-demo-zzfake3036.sql
-- truoc buoi demo de biet chinh xac dong ZZFAKE nao se xuat hien,
-- va sau cleanup de chung minh phan ZZFAKE3036 ve 0.
-- Phan cuoi la kiem tra ve khong truoc go-live cho cac bang chinh;
-- moi ho ZZFAKE con phai qua verify rieng cua ho do (139/142/146/
-- 149/153/169) va tru Sys_Log (nhat ky kiem toan giu dau truy vet).
SET NOCOUNT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f'; -- org demo (Code DY)
DECLARE @roleCode varchar(20) = 'ZZFAKE3036_DEMO';

-- 1. Dem tong + ZZFAKE theo bang cua 16 man demo.
SELECT 'Sys_Organize' AS tbl, COUNT(*) AS rows_total,
       SUM(CASE WHEN Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%' THEN 1 ELSE 0 END) AS zzfake_rows
FROM dbo.Sys_Organize
UNION ALL
SELECT 'Sys_Department', COUNT(*),
       SUM(CASE WHEN Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%' THEN 1 ELSE 0 END)
FROM dbo.Sys_Department
UNION ALL
SELECT 'Sys_Staff', COUNT(*),
       SUM(CASE WHEN gh LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%'
                  OR CreatorCode LIKE 'ZZFAKE%' THEN 1 ELSE 0 END)
FROM dbo.Sys_Staff
UNION ALL
SELECT 'Sys_User', COUNT(*),
       SUM(CASE WHEN Account LIKE 'ZZFAKE%' THEN 1 ELSE 0 END)
FROM dbo.Sys_User
UNION ALL
SELECT 'Sys_Role', COUNT(*),
       SUM(CASE WHEN Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%' THEN 1 ELSE 0 END)
FROM dbo.Sys_Role
UNION ALL
SELECT 'Sys_Module', COUNT(*),
       SUM(CASE WHEN Name LIKE '%ZZFAKE%' THEN 1 ELSE 0 END)
FROM dbo.Sys_Module
UNION ALL
SELECT 'xt_yp_thuoc', COUNT(*), 0 FROM dbo.xt_yp
UNION ALL
SELECT 'xt_zd_chan_doan', COUNT(*), 0 FROM dbo.xt_zd
UNION ALL
SELECT 'xt_sfxm_hang_muc_phi', COUNT(*), 0 FROM dbo.xt_sfxm
UNION ALL
SELECT 'xt_cw_giuong_benh', COUNT(*), 0 FROM dbo.xt_cw
UNION ALL
SELECT 'xt_zs_hoi_chan', COUNT(*),
       SUM(CASE WHEN zsCode LIKE 'ZZFAKE%' OR ys LIKE 'ZZFAKE%' THEN 1 ELSE 0 END)
FROM dbo.xt_zs;

-- 2. Dong ZZFAKE se xuat hien trong flow (noi ro la du lieu gia).
SELECT 'to_chuc' AS man, Code, zt FROM dbo.Sys_Organize
WHERE Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%' ORDER BY Code;
SELECT 'khoa_phong' AS man, Code, zt FROM dbo.Sys_Department
WHERE Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%' ORDER BY Code;
SELECT 'nhan_vien' AS man, gh, DepartmentCode, zt FROM dbo.Sys_Staff
WHERE gh LIKE 'ZZFAKE%' ORDER BY gh;
SELECT 'nguoi_dung' AS man, Account FROM dbo.Sys_User
WHERE Account LIKE 'ZZFAKE%' ORDER BY Account;
SELECT 'vai_tro' AS man, Code, zt FROM dbo.Sys_Role
WHERE Code LIKE 'ZZFAKE%' ORDER BY Code;

-- 3. Vai tro demo cua slice nay: 0 truoc seed that / sau cleanup,
-- dung 1 sau seed that; khong quyen cap san, khong nguoi dung gan.
SELECT 'zzfake3036_role' AS flow, COUNT(*) AS rows_total
FROM dbo.Sys_Role WHERE Code = @roleCode AND OrganizeId = @org;
SELECT 'zzfake3036_grants' AS flow, COUNT(*) AS rows_total
FROM dbo.Sys_RoleAuthorize ra
JOIN dbo.Sys_Role r ON r.Id = ra.RoleId
WHERE r.Code = @roleCode;
SELECT 'zzfake3036_users' AS flow, COUNT(*) AS rows_total
FROM dbo.Sys_UserRole ur
JOIN dbo.Sys_Role r ON r.Id = ur.RoleId
WHERE r.Code = @roleCode;

-- 4. Bang nha cung cap gia (chi khi ton tai; dynamic de khong loi
-- bien dich khi bang vang tren DB moi).
IF OBJECT_ID('dbo.xt_accessregistor') IS NOT NULL
    EXEC sp_executesql
        N'SELECT ''xt_accessregistor'' AS tbl, COUNT(*) AS rows_total,
                 SUM(CASE WHEN RegCode LIKE ''ZZFAKE%'' THEN 1 ELSE 0 END) AS zzfake_rows
          FROM dbo.xt_accessregistor';
IF OBJECT_ID('dbo.Sys_StaffConsult') IS NOT NULL
    EXEC sp_executesql
        N'SELECT ''Sys_StaffConsult'' AS tbl, COUNT(*) AS rows_total,
                 SUM(CASE WHEN StaffId LIKE ''ZZFAKE%'' OR zsCode LIKE ''ZZFAKE%'' THEN 1 ELSE 0 END) AS zzfake_rows
          FROM dbo.Sys_StaffConsult';

-- 5. Kiem tra ve khong truoc go-live (bang chinh): moi zzfake_rows
-- phai = 0 sau cleanup tung ho; con dong la dung go-live dieu tra.
SELECT 'GO-LIVE ZERO CHECK (tru Sys_Log)' AS note,
       (SELECT COUNT(*) FROM dbo.Sys_Organize
        WHERE Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%') AS organize_zz,
       (SELECT COUNT(*) FROM dbo.Sys_Department
        WHERE Code LIKE 'ZZFAKE%' OR Name LIKE '%ZZFAKE%') AS department_zz,
       (SELECT COUNT(*) FROM dbo.Sys_Staff
        WHERE gh LIKE 'ZZFAKE%' OR CreatorCode LIKE 'ZZFAKE%') AS staff_zz,
       (SELECT COUNT(*) FROM dbo.Sys_User
        WHERE Account LIKE 'ZZFAKE%') AS user_zz,
       (SELECT COUNT(*) FROM dbo.Sys_Role
        WHERE Code LIKE 'ZZFAKE%') AS role_zz,
       (SELECT COUNT(*) FROM dbo.xt_zs
        WHERE zsCode LIKE 'ZZFAKE%' OR ys LIKE 'ZZFAKE%') AS consult_room_zz;

-- dot-3104: tong ho ZZFAKE3036 sau cleanup phai ve 0 (tru Sys_Log).
SELECT 'ZZFAKE3036 left after cleanup' AS note,
       (SELECT COUNT(*) FROM dbo.Sys_Role WHERE Code = @roleCode)
       + (SELECT COUNT(*) FROM dbo.Sys_RoleAuthorize ra
          JOIN dbo.Sys_Role r ON r.Id = ra.RoleId WHERE r.Code = @roleCode)
       + (SELECT COUNT(*) FROM dbo.Sys_UserRole ur
          JOIN dbo.Sys_Role r ON r.Id = ur.RoleId WHERE r.Code = @roleCode)
       AS zzfake3036_left_must_be_0;
GO
