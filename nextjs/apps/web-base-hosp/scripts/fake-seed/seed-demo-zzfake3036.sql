-- seed-demo-zzfake3036.sql — dot-3036 demo data/flow (web-base-hosp)
-- Seed toi thieu cho kich ban demo 10 phut 16 man
-- (docs/demo-data-flow-dot3036.md): dung 1 vai tro gia
-- ZZFAKE3036_DEMO de man Vai tro / Phan quyen co dong gia ro rang
-- ma nguoi gioi thieu duoc phep mo/sua minh hoa roi hoan lai,
-- khong cham vai tro that. Khong cap quyen, khong gan nguoi dung,
-- khong tao tai khoan/mat khau/nhan vien/benh nhan/so lieu gia.
-- Danh muc demo da du day (SELECT ra 2026-12-29: thuoc 308,
-- chan doan 37781, hang muc phi 5854, giuong 20) nen KHONG seed
-- them du lieu nghiep vu gia; ZZFAKE hien huu (137/139/142/146/
-- 149/153/169) giu nguyen script don rieng, seed nay khong dung.
--
-- MAC DINH CHAY KHO: @DryRun = 1 chi SELECT dem + in ke hoach,
-- khong ghi DB. Parent quyet dinh chay that moi doi @DryRun = 0
-- tuong minh. CHI demo DB NewtouchHIS_Base qua
-- ~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i seed-demo-zzfake3036.sql
-- Idempotent: chay lai khong nhan doi, khong sua dong da seed.
-- 1 transaction khi ghi, loi -> rollback (sqlcmd -b).
-- Guard chong chiem: Code/Id trung dong khong phai cua seed -> THROW.
-- Ten vai tro ASCII co dau ZZFAKE: cot Sys_Role.Name varchar
-- Chinese_PRC lam hong dau tieng Viet (da thay dong that hong dau
-- trong bang), nen khong ghi dau vao cot se bi hong; nguoi gioi
-- thieu noi ro day la du lieu gia, khong trinh bay nhu du lieu that.
-- Don: cleanup-demo-zzfake3036.sql. Kiem chung:
-- verify-demo-zzfake3036.sql (chi doc). Truoc go-live production:
-- cleanup + dem ZZFAKE3036 = 0 (kem moi ho ZZFAKE khac, tru Sys_Log).
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @DryRun bit = 1; -- 1 = chi SELECT ke hoach; 0 = ghi that
DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f'; -- org demo (Code DY)
DECLARE @mark varchar(20) = 'ZZFAKE3036';
DECLARE @roleCode varchar(20) = 'ZZFAKE3036_DEMO';
DECLARE @roleId varchar(50) = '30360000-0000-4000-8000-000000000001';
DECLARE @now datetime = GETDATE();

-- Guards: dung seed neu demo DB khong dung hinh dang da kiem chung.
IF (SELECT COUNT(*) FROM dbo.Sys_Organize
    WHERE Id = @org AND Code = 'DY' AND zt = '1') <> 1
    THROW 53036, 'ZZFAKE3036 guard: org demo DY khong khop, dung seed', 1;
IF COL_LENGTH('dbo.Sys_Role', 'Code') IS NULL
   OR COL_LENGTH('dbo.Sys_Role', 'OrganizeId') IS NULL
   OR COL_LENGTH('dbo.Sys_Role', 'CreatorCode') IS NULL
    THROW 53037, 'ZZFAKE3036 guard: Sys_Role thieu cot, dung seed', 1;
IF EXISTS (SELECT 1 FROM dbo.Sys_Role
           WHERE (Code = @roleCode AND Id <> @roleId)
              OR (Id = @roleId AND Code <> @roleCode)
              OR (Id = @roleId AND CreatorCode <> @mark))
    THROW 53038, 'ZZFAKE3036 guard: Code/Id trung dong khong phai cua seed, dung seed', 1;

-- Counts TRUOC + ke hoach (luon chay, ke ca dry-run).
SELECT CASE WHEN @DryRun = 1 THEN 'DRY-RUN' ELSE 'BEFORE' END AS phase,
       'Sys_Role' AS tbl, COUNT(*) AS rows_total,
       SUM(CASE WHEN Code = @roleCode THEN 1 ELSE 0 END) AS zzfake3036_rows
FROM dbo.Sys_Role;
SELECT 'KE HOACH: chen 1 vai tro ZZFAKE3036_DEMO (khong quyen, khong nguoi dung) neu chua co'
       AS plan_note, @DryRun AS dry_run;

IF @DryRun = 1
BEGIN
    SELECT 'ZZFAKE3036 seed dry-run done (0 ghi DB)' AS result,
           GETDATE() AS server_time;
    RETURN;
END;

BEGIN TRANSACTION;

IF NOT EXISTS (SELECT 1 FROM dbo.Sys_Role WHERE Id = @roleId)
    INSERT INTO dbo.Sys_Role
        (Id, OrganizeId, Name, Code, Description,
         CreateTime, CreatorCode, zt, px)
    VALUES (@roleId, @org, 'ZZFAKE3036 Vai tro demo (du lieu gia)',
            @roleCode,
            'ZZFAKE3036 vai tro gia de trinh dien demo, khong cap quyen, don bang cleanup-demo-zzfake3036.sql truoc go-live',
            @now, @mark, '1', 9999);

COMMIT TRANSACTION;

-- Counts SAU (ky vong zzfake3036_rows = 1; chay lai van = 1)
SELECT 'AFTER' AS phase, 'Sys_Role' AS tbl, COUNT(*) AS rows_total,
       SUM(CASE WHEN Code = @roleCode THEN 1 ELSE 0 END) AS zzfake3036_rows
FROM dbo.Sys_Role;
SELECT 'ZZFAKE3036 seed done' AS result, GETDATE() AS server_time;
GO
