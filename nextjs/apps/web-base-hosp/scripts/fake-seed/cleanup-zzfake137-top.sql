-- cleanup-zzfake137-top.sql — don ho ZZFAKE137 + ZZFAKE_TOP
-- (dot-3098, audit so ZZFAKE). Dao nguoc seed vong 137 theo
-- nhat ky verify-r137-seed-fake-data-log.md (kf_sffl/kf_sfxm/
-- xt_zyzh/Sys_Organize, Id ho 13700000-... + Code/CreatorCode
-- ZZFAKE137) va to chuc ZZFAKE_TOP seed vong 147 theo script
-- r147-slice1 ngoai repo (Id 14700000-...0001, CreatorCode
-- ZZFAKE147, ParentId NULL, TopOrganizeId = chinh no).
-- MAC DINH CHAY KHO: @DryRun = 1 chi SELECT dem ke hoach xoa,
-- khong ghi DB. Chay that moi doi @DryRun = 0 tuong minh (hoac
-- qua cleanup-zzfake-all.sh --execute), qua
-- ~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i cleanup-zzfake137-top.sql
-- Nguyen tac an toan:
--  1. Ho 137 chi xoa dung Id + Code + CreatorCode co dinh cua
--     seed; dong trung Id/Code khac marker khong bi xoa.
--  2. ZZFAKE_TOP chi xoa dung marker vong 147 (Id co dinh +
--     Code + CreatorCode ZZFAKE147). Dong trung Code khac
--     marker khong bi xoa, bao KEEP de parent ra tay. Dong
--     Sys_OrganizeAuthorize tro vao top gia va CreatorCode
--     ZZFAKE (web-check luu chua dao nguoc) xoa truoc to chuc,
--     dung cleanup-zzfake147-toporg.sql goc; authorize khac
--     marker van dem o verify-all-zero cho parent xu ly tay.
--  3. To chuc ZZ chi xoa khi khong con tham chieu: Sys_User
--     TopOrganizeId, Sys_Department/Sys_Staff OrganizeId (staff
--     ca TopOrganizeId), to chuc con ParentId. Con tham chieu
--     thi KEEP to chuc + dong uy quyen cua no, bao ro so dem.
--  4. Chi xoa Sys_OrganizeApplication cua dung to chuc ZZ bi
--     xoa. KHONG xoa dong '*' cua app 1/2, KHONG xoa dong
--     explicit cua org demo tren app 3/4 (khoi phuc 0 dong goc
--     app 3/4 la quyet dinh rieng cua parent, xem
--     docs/zzfake-cleanup-audit-dot3098.md), KHONG xoa Sys_Log
--     (nhat ky kiem toan giu dau truy vet), KHONG cham khoa/
--     phong ma ZZFAKE (thuoc ho 142, cleanup-zzfake142-root.sql).
--  5. Thu tu: uy quyen to chuc ZZ -> kf_sfxm -> kf_sffl ->
--     xt_zyzh -> Sys_Organize 137 -> Sys_Organize ZZFAKE_TOP.
--     1 transaction khi ghi, loi -> rollback. Chay lai = no-op.
-- Sau don kiem tra verify-zzfake137-top.sql (moi dem = 0) va
-- verify-zzfake-all-zero.sql truoc go-live.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @DryRun bit = 1; -- 1 = chi SELECT ke hoach; 0 = xoa that
DECLARE @orgDemo varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @mark137 varchar(20) = 'ZZFAKE137';
DECLARE @sfflId varchar(50) = '13700000-0000-4000-8000-000000000001';
DECLARE @sfxmId varchar(50) = '13700000-0000-4000-8000-000000000002';
DECLARE @org137Id varchar(50) = '13700000-0000-4000-8000-000000000003';
DECLARE @topCode varchar(20) = 'ZZFAKE_TOP';
DECLARE @topId varchar(50) = '14700000-0000-4000-8000-000000000001';
DECLARE @mark147 varchar(20) = 'ZZFAKE147';
DECLARE @topCandidates int = 0;
DECLARE @topEligible int = 0;
DECLARE @refs137 int = 0;
DECLARE @refsTop int = 0;

SELECT @topCandidates = COUNT(*) FROM dbo.Sys_Organize
WHERE Code = @topCode;
SELECT @topEligible = COUNT(*) FROM dbo.Sys_Organize
WHERE Id = @topId AND Code = @topCode AND CreatorCode = @mark147;

SELECT @refs137 =
    (SELECT COUNT(*) FROM dbo.Sys_User WHERE TopOrganizeId = @org137Id)
  + (SELECT COUNT(*) FROM dbo.Sys_Department WHERE OrganizeId = @org137Id)
  + (SELECT COUNT(*) FROM dbo.Sys_Staff
     WHERE OrganizeId = @org137Id OR TopOrganizeId = @org137Id)
  + (SELECT COUNT(*) FROM dbo.Sys_Organize
     WHERE ParentId = @org137Id AND Id <> @org137Id);
SELECT @refsTop =
    (SELECT COUNT(*) FROM dbo.Sys_User WHERE TopOrganizeId = @topId)
  + (SELECT COUNT(*) FROM dbo.Sys_Department WHERE OrganizeId = @topId)
  + (SELECT COUNT(*) FROM dbo.Sys_Staff
     WHERE OrganizeId = @topId OR TopOrganizeId = @topId)
  + (SELECT COUNT(*) FROM dbo.Sys_Organize
     WHERE ParentId = @topId AND Id <> @topId);

-- Ke hoach xoa (luon in, ke ca dry-run).
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END AS phase,
       'kf_sfxm_zzfake137' AS tbl, COUNT(*) AS rows_planned
FROM dbo.kf_sfxm
WHERE sfxmId = @sfxmId AND Code = @mark137 AND CreatorCode = @mark137
UNION ALL
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END,
       'kf_sffl_zzfake137', COUNT(*) FROM dbo.kf_sffl
WHERE sfflId = @sfflId AND Code = @mark137 AND CreatorCode = @mark137
UNION ALL
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END,
       'xt_zyzh_zzfake137', COUNT(*) FROM dbo.xt_zyzh
WHERE zhId = 1 AND zhCode = @mark137 AND CreatorCode = @mark137
  AND OrganizeId = @orgDemo
UNION ALL
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END,
       'Sys_Organize_zzfake137', COUNT(*) FROM dbo.Sys_Organize
WHERE Id = @org137Id AND Code = @mark137 AND CreatorCode = @mark137
UNION ALL
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END,
       'Sys_Organize_zzfake_top_candidates', @topCandidates
UNION ALL
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END,
       'Sys_Organize_zzfake_top_marker147', @topEligible
UNION ALL
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END,
       'refs_to_org137_must_be_0_to_delete', @refs137
UNION ALL
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END,
       'refs_to_org_top_must_be_0_to_delete', @refsTop
UNION ALL
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END,
       'Sys_OrganizeApplication_of_zz_orgs', COUNT(*)
FROM dbo.Sys_OrganizeApplication
WHERE OrganizeId = @org137Id OR OrganizeId = @topId
UNION ALL
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END,
       'Sys_OrganizeAuthorize_for_top_zzfake_creator', COUNT(*)
FROM dbo.Sys_OrganizeAuthorize
WHERE TopOrganizeId = @topId AND CreatorCode LIKE 'ZZFAKE%';

IF @topCandidates > @topEligible
    SELECT 'KEEP ZZFAKE_TOP trung Code khac marker ZZFAKE147 (parent ra tay)' AS cleanup_note;
IF @refs137 > 0
    SELECT 'KEEP Sys_Organize ZZFAKE137 (con tham chieu, don tham chieu truoc)' AS cleanup_note;
IF @topEligible > 0 AND @refsTop > 0
    SELECT 'KEEP Sys_Organize ZZFAKE_TOP (con tham chieu, don tham chieu truoc)' AS cleanup_note;

IF @DryRun = 1
BEGIN
    SELECT 'ZZFAKE137/TOP cleanup dry-run done (0 ghi DB)' AS result,
           GETDATE() AS server_time;
    RETURN;
END;

BEGIN TRANSACTION;

IF @refs137 = 0
    DELETE FROM dbo.Sys_OrganizeApplication WHERE OrganizeId = @org137Id;
IF @topEligible > 0 AND @refsTop = 0
BEGIN
    DELETE FROM dbo.Sys_OrganizeAuthorize
    WHERE TopOrganizeId = @topId AND CreatorCode LIKE 'ZZFAKE%';
    DELETE FROM dbo.Sys_OrganizeApplication WHERE OrganizeId = @topId;
END;

DELETE FROM dbo.kf_sfxm
WHERE sfxmId = @sfxmId AND Code = @mark137 AND CreatorCode = @mark137;
DELETE FROM dbo.kf_sffl
WHERE sfflId = @sfflId AND Code = @mark137 AND CreatorCode = @mark137;
DELETE FROM dbo.xt_zyzh
WHERE zhId = 1 AND zhCode = @mark137 AND CreatorCode = @mark137
  AND OrganizeId = @orgDemo;

IF @refs137 = 0
    DELETE FROM dbo.Sys_Organize
    WHERE Id = @org137Id AND Code = @mark137 AND CreatorCode = @mark137;
IF @topEligible > 0 AND @refsTop = 0
    DELETE FROM dbo.Sys_Organize
    WHERE Id = @topId AND Code = @topCode AND CreatorCode = @mark147;

COMMIT TRANSACTION;

-- Sau don: moi dem duoi phai = 0, tru KEEP da bao o tren.
SELECT 'AFTER' AS phase,
       (SELECT COUNT(*) FROM dbo.kf_sfxm
        WHERE Code LIKE 'ZZFAKE137%' OR CreatorCode = @mark137) AS kf_sfxm_left_must_be_0,
       (SELECT COUNT(*) FROM dbo.kf_sffl
        WHERE Code LIKE 'ZZFAKE137%' OR CreatorCode = @mark137) AS kf_sffl_left_must_be_0,
       (SELECT COUNT(*) FROM dbo.xt_zyzh
        WHERE zhCode LIKE 'ZZFAKE137%' OR CreatorCode = @mark137) AS xt_zyzh_left_must_be_0,
       (SELECT COUNT(*) FROM dbo.Sys_Organize
        WHERE Code IN (@mark137, @topCode) OR CreatorCode IN (@mark137, @mark147)) AS organize_left_must_be_0;
SELECT 'ZZFAKE137/TOP cleanup done' AS result, GETDATE() AS server_time;
GO
