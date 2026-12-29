-- verify-zzfake137-top.sql — kiem chung CHI DOC ho ZZFAKE137 +
-- ZZFAKE_TOP (dot-3098). Chi SELECT: khong ghi DB, khong dang
-- nhap. Chay qua ~/workspace/rs2-sql.sh -d NewtouchHIS_Base
-- -i verify-zzfake137-top.sql truoc demo (biet dong gia se
-- xuat hien) va sau cleanup-zzfake137-top.sql (moi dem ve 0).
-- Khong dem Sys_Log (nhat ky kiem toan giu dau truy vet).
SET NOCOUNT ON;

DECLARE @orgDemo varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @mark137 varchar(20) = 'ZZFAKE137';
DECLARE @org137Id varchar(50) = '13700000-0000-4000-8000-000000000003';
DECLARE @topCode varchar(20) = 'ZZFAKE_TOP';

-- 1. Dong gia ho 137/TOP con ton tai (theo marker seed).
SELECT 'kf_sfxm' AS tbl, COUNT(*) AS zzfake137_rows FROM dbo.kf_sfxm
WHERE Code LIKE 'ZZFAKE137%' OR CreatorCode = @mark137
UNION ALL
SELECT 'kf_sffl', COUNT(*) FROM dbo.kf_sffl
WHERE Code LIKE 'ZZFAKE137%' OR CreatorCode = @mark137
UNION ALL
SELECT 'xt_zyzh', COUNT(*) FROM dbo.xt_zyzh
WHERE zhCode LIKE 'ZZFAKE137%' OR CreatorCode = @mark137
UNION ALL
SELECT 'Sys_Organize_137', COUNT(*) FROM dbo.Sys_Organize
WHERE Code = @mark137 OR CreatorCode = @mark137
UNION ALL
SELECT 'Sys_Organize_TOP', COUNT(*) FROM dbo.Sys_Organize
WHERE Code = @topCode;

-- 2. Dong ZZFAKE_TOP chi tiet de parent doi chieu marker
--    vong 147 (Id 14700000-...0001, CreatorCode ZZFAKE147).
SELECT 'zzfake_top_candidate' AS flow, Id, Code, Name, CreatorCode, zt
FROM dbo.Sys_Organize WHERE Code = @topCode;
SELECT 'zzfake137_org' AS flow, Id, Code, Name, CreatorCode, zt
FROM dbo.Sys_Organize WHERE Id = @org137Id OR Code = @mark137;

-- 3. Tham chieu toi to chuc ZZ (phai = 0 moi xoa duoc to chuc)
--    va dong uy quyen cua to chuc ZZ.
SELECT 'refs_and_auth' AS flow,
       (SELECT COUNT(*) FROM dbo.Sys_User u
        JOIN dbo.Sys_Organize o ON o.Id = u.TopOrganizeId
        WHERE o.Code IN (@mark137, @topCode)) AS user_refs,
       (SELECT COUNT(*) FROM dbo.Sys_Department d
        JOIN dbo.Sys_Organize o ON o.Id = d.OrganizeId
        WHERE o.Code IN (@mark137, @topCode)) AS department_refs,
       (SELECT COUNT(*) FROM dbo.Sys_Staff s
        JOIN dbo.Sys_Organize o
          ON o.Id = s.OrganizeId OR o.Id = s.TopOrganizeId
        WHERE o.Code IN (@mark137, @topCode)) AS staff_refs,
       (SELECT COUNT(*) FROM dbo.Sys_OrganizeApplication a
        JOIN dbo.Sys_Organize o ON o.Id = a.OrganizeId
        WHERE o.Code IN (@mark137, @topCode)) AS organize_application_rows,
       (SELECT COUNT(*) FROM dbo.Sys_OrganizeAuthorize
        WHERE TopOrganizeId = '14700000-0000-4000-8000-000000000001')
         AS organize_authorize_for_top,
       (SELECT COUNT(*) FROM dbo.Sys_OrganizeApplication
        WHERE ApplicationId IN ('3', '4')
          AND OrganizeId = @orgDemo) AS app34_demo_explicit_rows_manual_review;

-- 4. Kiem tra ve khong cua ho nay sau cleanup.
SELECT 'ZZFAKE137/TOP ZERO CHECK (tru Sys_Log)' AS note,
       (SELECT COUNT(*) FROM dbo.kf_sfxm
        WHERE Code LIKE 'ZZFAKE137%' OR CreatorCode = @mark137)
     + (SELECT COUNT(*) FROM dbo.kf_sffl
        WHERE Code LIKE 'ZZFAKE137%' OR CreatorCode = @mark137)
     + (SELECT COUNT(*) FROM dbo.xt_zyzh
        WHERE zhCode LIKE 'ZZFAKE137%' OR CreatorCode = @mark137)
     + (SELECT COUNT(*) FROM dbo.Sys_Organize
        WHERE Code IN (@mark137, @topCode) OR CreatorCode IN (@mark137, 'ZZFAKE147'))
       AS zzfake137_top_left_must_be_0;
GO
