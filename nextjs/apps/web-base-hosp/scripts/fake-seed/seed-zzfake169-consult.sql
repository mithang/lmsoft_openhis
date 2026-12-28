-- seed-zzfake169-consult.sql — dot-2966 review169 slice1 (web-base-hosp)
-- Seed ZZFAKE chuyen gia Consult de do checkbox chuyen gia
-- (Consult ExpertForm / ConsultClient data-testid
-- consult-expert-check-<gh>, 44px X-21).
-- Quyet dinh: docs/decisions-vn-group34.md muc 7 (ZZFAKE) + user
-- 2026-12-26 (data fake ro rang o demo, production nhap that,
-- zero-ZZFAKE truoc go-live). CHI demo DB NewtouchHIS_Base, chay qua
-- ~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i seed-zzfake169-consult.sql
--
-- Boi canh kiem chung read-only 2026-12-28 truoc seed:
-- GetExpertListByDept goc (SysConsultDmnService): Sys_StaffDuty a
-- JOIN Sys_Duty b (a.DutyId=b.Id, a.zt=b.zt) JOIN Sys_Staff c
-- (a.StaffId=c.Id, a.zt=c.zt) WHERE a.zt=1 AND c.OrganizeId=@orgId
-- AND b.Code IN ('zrys','fzrys') AND c.DepartmentCode=@ksCode.
-- Khoa KS01 (Khoa Noi, org demo DY) co 0 chuyen gia -> panel chuyen
-- gia rong, checkbox khong do duoc live. Sys_Duty zrys/fzrys da co
-- dung 1 dong zt='1' moi code (catalog that, CreatorCode root) nen
-- seed TAI DUNG, khong tao/sua duty. Sys_Staff 9 dong (3 ZZFAKE cu),
-- Sys_StaffDuty 11 dong, xt_zs 29 dong (0 ys ZZFAKE).
--
-- Seed nay chi them dung 4 dong, deu danh dau ZZFAKE169:
--  2 Sys_Staff: gh ZZFAKE169A (zrys) + ZZFAKE169B (fzrys), khoa
--    KS01, py=gh (CreateExpertConsult goc dat zsCode=py+'ZJZS' nen
--    phong checker tao se la ZZFAKE169AZJZS/ZZFAKE169BZJZS, cleanup
--    xoa dung), zc=duty code, px=9999, zt='1'.
--  2 Sys_StaffDuty noi staff fake voi duty zrys/fzrys that.
-- KHONG tao Sys_User/Sys_UserStaff/mat khau -> khong dang nhap duoc,
-- KHONG tao phong xt_zs (chi de do checkbox; checker tick+luu tren
-- dong fake thi phong fake sinh ra, cleanup don ca phong do).
-- Idempotent: chay lai = sua dong ZZFAKE169 cua minh ve chuan +
-- khong nhan doi. Trung gh/Id voi dong khong phai cua seed -> THROW
-- dung, khong ghi de du lieu that. 1 transaction, loi -> rollback
-- (sqlcmd -b). Don: cleanup-zzfake169-consult.sql.
-- Kiem chung: verify-zzfake169-consult.sql.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f'; -- org demo (Code DY)
DECLARE @mark varchar(20) = 'ZZFAKE169';
DECLARE @dept varchar(20) = 'KS01'; -- Khoa Noi
DECLARE @staffA varchar(50) = '16900000-0000-4000-8000-000000000001';
DECLARE @staffB varchar(50) = '16900000-0000-4000-8000-000000000002';
DECLARE @linkA varchar(50) = '16900000-0000-4000-8000-000000000011';
DECLARE @linkB varchar(50) = '16900000-0000-4000-8000-000000000012';
DECLARE @now datetime = GETDATE();

-- Guards: dung seed neu demo DB khong dung hinh dang da kiem chung.
IF (SELECT COUNT(*) FROM dbo.Sys_Organize
    WHERE Id = @org AND Code = 'DY' AND zt = '1') <> 1
    THROW 51690, 'ZZFAKE169 guard: org demo DY khong khop, dung seed', 1;
IF (SELECT COUNT(*) FROM dbo.Sys_Department
    WHERE Code = @dept AND OrganizeId = @org AND zt = '1') <> 1
    THROW 51691, 'ZZFAKE169 guard: khoa KS01 org demo khong dung 1 dong zt=1, dung seed', 1;
IF (SELECT COUNT(*) FROM dbo.Sys_Duty WHERE Code = 'zrys' AND zt = '1') <> 1
   OR (SELECT COUNT(*) FROM dbo.Sys_Duty WHERE Code = 'fzrys' AND zt = '1') <> 1
    THROW 51692, 'ZZFAKE169 guard: Sys_Duty zrys/fzrys khong dung 1 dong zt=1 moi code, dung seed', 1;
IF EXISTS (SELECT 1 FROM dbo.Sys_Staff
           WHERE (gh IN ('ZZFAKE169A', 'ZZFAKE169B')
                  AND CreatorCode <> @mark)
              OR (Id IN (@staffA, @staffB) AND CreatorCode <> @mark))
    THROW 51693, 'ZZFAKE169 guard: gh/Id trung dong khong phai cua seed, dung seed', 1;
IF EXISTS (SELECT 1 FROM dbo.Sys_StaffDuty
           WHERE Id IN (@linkA, @linkB) AND CreatorCode <> @mark)
    THROW 51694, 'ZZFAKE169 guard: Id StaffDuty trung dong khong phai cua seed, dung seed', 1;

DECLARE @dutyZrys varchar(50) = (SELECT Id FROM dbo.Sys_Duty WHERE Code = 'zrys' AND zt = '1');
DECLARE @dutyFzrys varchar(50) = (SELECT Id FROM dbo.Sys_Duty WHERE Code = 'fzrys' AND zt = '1');

-- Counts TRUOC
SELECT 'BEFORE' AS phase, 'Sys_Staff' AS tbl, COUNT(*) AS rows_before,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_Staff;
SELECT 'BEFORE' AS phase, 'Sys_StaffDuty' AS tbl, COUNT(*) AS rows_before,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_StaffDuty;
SELECT 'BEFORE' AS phase, 'expert_KS01_goc' AS tbl, COUNT(*) AS rows_before,
       COALESCE(SUM(CASE WHEN c.gh LIKE 'ZZFAKE169%' THEN 1 ELSE 0 END), 0) AS zzfake169_rows
FROM dbo.Sys_StaffDuty a
LEFT JOIN dbo.Sys_Duty b ON a.DutyId = b.Id AND a.zt = b.zt
LEFT JOIN dbo.Sys_Staff c ON a.StaffId = c.Id AND a.zt = c.zt
WHERE a.zt = 1 AND c.OrganizeId = @org
  AND (b.Code = 'zrys' OR b.Code = 'fzrys')
  AND c.DepartmentCode = @dept;

BEGIN TRANSACTION;

-- 1. Staff fake (chi insert khi chua co; dong cua minh thi sua ve
-- chuan o buoc 2). Khong cham dong that nao: moi dieu kien loc
-- CreatorCode=@mark hoac Id/gh co dinh cua seed (guard tren da chan
-- trung dong la).
IF NOT EXISTS (SELECT 1 FROM dbo.Sys_Staff WHERE Id = @staffA)
    INSERT INTO dbo.Sys_Staff
        (Id, OrganizeId, TopOrganizeId, gh, Name, py, DepartmentCode,
         zc, px, Description, CreateTime, CreatorCode, zt)
    VALUES (@staffA, @org, @org, 'ZZFAKE169A',
            'ZZFAKE169 Bac si tu van A (demo)', 'ZZFAKE169A', @dept,
            'zrys', 9999,
            'ZZFAKE169 seed vong169 Consult demo, khong tai khoan, production khong dung',
            @now, @mark, '1');
IF NOT EXISTS (SELECT 1 FROM dbo.Sys_Staff WHERE Id = @staffB)
    INSERT INTO dbo.Sys_Staff
        (Id, OrganizeId, TopOrganizeId, gh, Name, py, DepartmentCode,
         zc, px, Description, CreateTime, CreatorCode, zt)
    VALUES (@staffB, @org, @org, 'ZZFAKE169B',
            'ZZFAKE169 Bac si tu van B (demo)', 'ZZFAKE169B', @dept,
            'fzrys', 9999,
            'ZZFAKE169 seed vong169 Consult demo, khong tai khoan, production khong dung',
            @now, @mark, '1');

-- 2. Sua dong cua minh ve chuan (chay lai sau khi bi sua lech o demo
-- van hoi tu; LastModify ghi dau seed).
UPDATE dbo.Sys_Staff
SET OrganizeId = @org, TopOrganizeId = @org,
    gh = CASE Id WHEN @staffA THEN 'ZZFAKE169A' ELSE 'ZZFAKE169B' END,
    Name = CASE Id WHEN @staffA THEN 'ZZFAKE169 Bac si tu van A (demo)'
                   ELSE 'ZZFAKE169 Bac si tu van B (demo)' END,
    py = CASE Id WHEN @staffA THEN 'ZZFAKE169A' ELSE 'ZZFAKE169B' END,
    DepartmentCode = @dept,
    zc = CASE Id WHEN @staffA THEN 'zrys' ELSE 'fzrys' END,
    px = 9999, zt = '1',
    LastModifyTime = @now, LastModifierCode = @mark
WHERE Id IN (@staffA, @staffB) AND CreatorCode = @mark;

-- 3. Link duty. Neu da co link staff+duty do nguoi khac tao (Id khac)
-- thi dung: quyen so huu mo ho, cleanup se khong don duoc.
IF EXISTS (SELECT 1 FROM dbo.Sys_StaffDuty
           WHERE StaffId = @staffA AND DutyId = @dutyZrys AND Id <> @linkA)
   OR EXISTS (SELECT 1 FROM dbo.Sys_StaffDuty
              WHERE StaffId = @staffB AND DutyId = @dutyFzrys AND Id <> @linkB)
    THROW 51695, 'ZZFAKE169 guard: link staff-duty da co Id khac, dung seed', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.Sys_StaffDuty WHERE Id = @linkA)
    INSERT INTO dbo.Sys_StaffDuty
        (Id, StaffId, DutyId, px, CreateTime, CreatorCode, zt)
    VALUES (@linkA, @staffA, @dutyZrys, 9999, @now, @mark, '1');
IF NOT EXISTS (SELECT 1 FROM dbo.Sys_StaffDuty WHERE Id = @linkB)
    INSERT INTO dbo.Sys_StaffDuty
        (Id, StaffId, DutyId, px, CreateTime, CreatorCode, zt)
    VALUES (@linkB, @staffB, @dutyFzrys, 9999, @now, @mark, '1');
UPDATE dbo.Sys_StaffDuty
SET StaffId = CASE Id WHEN @linkA THEN @staffA ELSE @staffB END,
    DutyId = CASE Id WHEN @linkA THEN @dutyZrys ELSE @dutyFzrys END,
    px = 9999, zt = '1',
    LastModifyTime = @now, LastModifierCode = @mark
WHERE Id IN (@linkA, @linkB) AND CreatorCode = @mark;

COMMIT TRANSACTION;

-- Counts SAU
SELECT 'AFTER' AS phase, 'Sys_Staff' AS tbl, COUNT(*) AS rows_after,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_Staff;
SELECT 'AFTER' AS phase, 'Sys_StaffDuty' AS tbl, COUNT(*) AS rows_after,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_StaffDuty;
SELECT 'AFTER' AS phase, 'expert_KS01_goc' AS tbl, COUNT(*) AS rows_after,
       COALESCE(SUM(CASE WHEN c.gh LIKE 'ZZFAKE169%' THEN 1 ELSE 0 END), 0) AS zzfake169_rows
FROM dbo.Sys_StaffDuty a
LEFT JOIN dbo.Sys_Duty b ON a.DutyId = b.Id AND a.zt = b.zt
LEFT JOIN dbo.Sys_Staff c ON a.StaffId = c.Id AND a.zt = c.zt
WHERE a.zt = 1 AND c.OrganizeId = @org
  AND (b.Code = 'zrys' OR b.Code = 'fzrys')
  AND c.DepartmentCode = @dept;
SELECT 'ZZFAKE169 consult seed done' AS result, GETDATE() AS server_time;
GO
