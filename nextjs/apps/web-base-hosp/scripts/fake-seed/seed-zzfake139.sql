-- seed-zzfake139.sql — dot-2766 review139 FAKE-SEED vendor/catalog (web-base-hosp)
-- Quyết định: docs/decisions-vn-group34.md mục 7 (ZZFAKE) + user 2026-12-26
-- (data fake được phép ở demo, production nhập thật).
-- CHỈ chạy trên demo DB NewtouchHIS_Base + NewtouchHIS_Sett qua
-- ~/workspace/rs2-sql.sh -i seed-zzfake139.sql
-- Mọi đối tượng giả chứa dấu ZZFAKE139: mã/tên dòng, CreatorCode, và
-- extended property ZZFAKE139 trên bảng/cột tạo mới (tên bảng/cột phải
-- giữ đúng tên vendor thì flow gốc mới đọc được — dấu giả nằm ở
-- extended property + dòng dữ liệu, xem docs/fake-seed-zzfake139.md).
-- Idempotent: chạy lại không nhân đôi dòng, không tạo lại bảng/cột.
-- 1 transaction xuyên 2 DB cùng instance; lỗi bất kỳ -> rollback toàn bộ
-- (sqlcmd -b dừng, phiên đóng, transaction chưa commit tự rollback).
-- KHÔNG đụng dòng thật, KHÔNG tạo/sửa tài khoản, KHÔNG đổi mật khẩu.
-- Dọn: cleanup-zzfake139.sql. Kiểm chứng đọc: verify-zzfake139.sql.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f'; -- org demo (Code DY)
DECLARE @mark varchar(20) = 'ZZFAKE139';

-- Guard demo: org demo phải tồn tại đúng 1 dòng zt='1', nếu không dừng.
IF (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Organize
    WHERE Id = @org AND Code = 'DY' AND zt = '1') <> 1
    THROW 51390, 'ZZFAKE139 guard: org demo DY khong khop, dung seed', 1;
IF OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output') IS NULL
    THROW 51391, 'ZZFAKE139 guard: Dzcf_CFYP_output khong ton tai, dung seed', 1;

-- Counts TRƯỚC (-1 = bảng vắng)
SELECT 'BEFORE' AS phase, v.name AS tbl,
       ISNULL((SELECT SUM(p.rows) FROM NewtouchHIS_Base.sys.partitions p
               WHERE p.object_id = t.object_id AND p.index_id IN (0,1)), -1) AS rows_before
FROM (VALUES ('xt_accessregistor'),('xt_sffl'),('sys_kmglzb'),('sys_kmglmx'),
             ('Sys_StaffConsult'),('xt_accesscenter'),('xt_ssm'),
             ('Gzyb_CodeContrast'),('Sys_StaffSignature')) v(name)
LEFT JOIN NewtouchHIS_Base.sys.tables t ON t.name = v.name;
SELECT 'BEFORE' AS phase, 'Dzcf_CFYP_output(Sett)' AS tbl, COUNT(*) AS rows_before,
       CASE WHEN EXISTS (SELECT 1 FROM NewtouchHIS_Sett.sys.columns
                         WHERE object_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                           AND name = 'zt') THEN 'zt exists' ELSE 'zt MISSING' END AS zt_state
FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output;

BEGIN TRANSACTION;

-- ============ 1. Bảng vendor vắng ở Base: tạo nếu thiếu + dấu ZZFAKE139 ====
-- Schema suy từ entity/repo gốc (xem docs/fake-seed-zzfake139.md):
-- AccessAuthEntity, SysChargeClassificationEntity, SysItemsDetailRepo
-- (thứ tự cột sys_kmglzb/mx khớp INSERT vị trí của repo), SysStaffConsultEntity,
-- AccesscenterEntity. Cột chuỗi varchar(50/500), zt char(1) (sys_kmgl: int
-- vì repo so zt=1 / insert zt=1 dạng số), khóa int identity như entity int PK.
IF OBJECT_ID('NewtouchHIS_Base.dbo.xt_accessregistor') IS NULL
BEGIN
    CREATE TABLE NewtouchHIS_Base.dbo.xt_accessregistor (
        Id varchar(50) NOT NULL PRIMARY KEY,
        OrganizeId varchar(50) NULL, RegCode varchar(50) NULL,
        RegName varchar(200) NULL, py varchar(50) NULL,
        AuthorizedLev int NULL, AuthorizedPeriod int NULL,
        Memo varchar(500) NULL, accesskey varchar(500) NULL,
        CreateTime datetime NOT NULL, CreatorCode varchar(50) NULL,
        LastModifyTime datetime NULL, LastModifierCode varchar(50) NULL,
        zt char(1) NULL, px int NULL);
    EXEC NewtouchHIS_Base.sys.sp_addextendedproperty
        @name = N'ZZFAKE139', @value = N'ZZFAKE139 fake vendor DDL dot-2766 review139, demo only, cleanup-zzfake139.sql',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE', @level1name = N'xt_accessregistor';
END;
IF OBJECT_ID('NewtouchHIS_Base.dbo.xt_sffl') IS NULL
BEGIN
    CREATE TABLE NewtouchHIS_Base.dbo.xt_sffl (
        flId int IDENTITY(1,1) NOT NULL PRIMARY KEY,
        flCode varchar(50) NULL, flmc varchar(200) NULL,
        OrganizeId varchar(50) NULL, py varchar(50) NULL, ParentId int NULL,
        CreatorCode varchar(50) NULL, CreateTime datetime NOT NULL,
        LastModifyTime datetime NULL, LastModifierCode varchar(50) NULL,
        zt char(1) NULL, px int NULL);
    EXEC NewtouchHIS_Base.sys.sp_addextendedproperty
        @name = N'ZZFAKE139', @value = N'ZZFAKE139 fake vendor DDL dot-2766 review139, demo only, cleanup-zzfake139.sql',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE', @level1name = N'xt_sffl';
END;
IF OBJECT_ID('NewtouchHIS_Base.dbo.sys_kmglzb') IS NULL
BEGIN
    -- Thứ tự cột sau id khớp INSERT vị trí InsertMl của SysItemsDetailRepo:
    -- (kmmc,kmdm,sjkmdm,xmlx,gmlbz,sl,CreateTime,CreatorCode,
    --  LastModifyTime,LastModifierCode,OrganizeId,zt)
    CREATE TABLE NewtouchHIS_Base.dbo.sys_kmglzb (
        id int IDENTITY(1,1) NOT NULL PRIMARY KEY,
        kmmc varchar(200) NULL, kmdm varchar(50) NULL, sjkmdm varchar(50) NULL,
        xmlx int NULL, gmlbz int NULL, sl decimal(18,4) NULL,
        CreateTime datetime NULL, CreatorCode varchar(50) NULL,
        LastModifyTime datetime NULL, LastModifierCode varchar(50) NULL,
        OrganizeId varchar(50) NULL, zt int NULL);
    EXEC NewtouchHIS_Base.sys.sp_addextendedproperty
        @name = N'ZZFAKE139', @value = N'ZZFAKE139 fake vendor DDL dot-2766 review139, demo only, cleanup-zzfake139.sql',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE', @level1name = N'sys_kmglzb';
END;
IF OBJECT_ID('NewtouchHIS_Base.dbo.sys_kmglmx') IS NULL
BEGIN
    -- Thứ tự cột sau id khớp INSERT vị trí InsertMx:
    -- (kmdm,xmdm,CreateTime,CreatorCode,LastModifyTime,LastModifierCode,OrganizeId,zt)
    CREATE TABLE NewtouchHIS_Base.dbo.sys_kmglmx (
        id int IDENTITY(1,1) NOT NULL PRIMARY KEY,
        kmdm varchar(50) NULL, xmdm varchar(50) NULL,
        CreateTime datetime NULL, CreatorCode varchar(50) NULL,
        LastModifyTime datetime NULL, LastModifierCode varchar(50) NULL,
        OrganizeId varchar(50) NULL, zt int NULL);
    EXEC NewtouchHIS_Base.sys.sp_addextendedproperty
        @name = N'ZZFAKE139', @value = N'ZZFAKE139 fake vendor DDL dot-2766 review139, demo only, cleanup-zzfake139.sql',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE', @level1name = N'sys_kmglmx';
END;
IF OBJECT_ID('NewtouchHIS_Base.dbo.Sys_StaffConsult') IS NULL
BEGIN
    CREATE TABLE NewtouchHIS_Base.dbo.Sys_StaffConsult (
        Id int IDENTITY(1,1) NOT NULL PRIMARY KEY,
        OrganizeId varchar(50) NULL, StaffId varchar(50) NULL,
        zsCode varchar(50) NULL, CreatorCode varchar(50) NULL,
        CreateTime datetime NOT NULL, LastModifyTime datetime NULL,
        LastModifierCode varchar(50) NULL, px int NULL, zt char(1) NULL);
    EXEC NewtouchHIS_Base.sys.sp_addextendedproperty
        @name = N'ZZFAKE139', @value = N'ZZFAKE139 fake vendor DDL dot-2766 review139, demo only, cleanup-zzfake139.sql',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE', @level1name = N'Sys_StaffConsult';
END;
IF OBJECT_ID('NewtouchHIS_Base.dbo.xt_accesscenter') IS NULL
BEGIN
    CREATE TABLE NewtouchHIS_Base.dbo.xt_accesscenter (
        Id varchar(50) NOT NULL PRIMARY KEY,
        AccessType varchar(50) NULL, AccessRoute varchar(500) NULL,
        AppId varchar(50) NULL, AccessName varchar(200) NULL,
        AccessDesc varchar(500) NULL, AccessMode varchar(50) NULL,
        enablelog int NULL, tags varchar(200) NULL, Memo varchar(500) NULL,
        parentId varchar(50) NULL, CreateTime datetime NOT NULL,
        CreatorCode varchar(50) NULL, LastModifyTime datetime NULL,
        LastModifierCode varchar(50) NULL, zt char(1) NULL, px int NULL);
    EXEC NewtouchHIS_Base.sys.sp_addextendedproperty
        @name = N'ZZFAKE139', @value = N'ZZFAKE139 fake vendor DDL dot-2766 review139, demo only, cleanup-zzfake139.sql',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE', @level1name = N'xt_accesscenter';
END;

-- ============ 2. Cột zt giả cho Dzcf_CFYP_output (Sett) nếu thiếu ==========
-- Service gốc lọc zt like @zt (SysMedicineElectronicPrescriptionDmnService)
-- nhưng bảng demo thiếu cột zt -> 502 khi lọc zt='1'. Thêm zt varchar(10)
-- NULL (dòng vendor thật sau này tự mang zt của vendor; cleanup chỉ drop
-- cột khi còn dấu ZZFAKE139 và không dòng thật nào đang dùng zt).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Sett.sys.columns
               WHERE object_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                 AND name = 'zt')
BEGIN
    ALTER TABLE NewtouchHIS_Sett.dbo.Dzcf_CFYP_output ADD zt varchar(10) NULL;
    EXEC NewtouchHIS_Sett.sys.sp_addextendedproperty
        @name = N'ZZFAKE139', @value = N'ZZFAKE139 fake zt column dot-2766 review139, demo only, cleanup-zzfake139.sql',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE', @level1name = N'Dzcf_CFYP_output',
        @level2type = N'COLUMN', @level2name = N'zt';
END;
GO
-- Batch mới để cột zt vừa thêm compile được; transaction vẫn mở.
SET NOCOUNT ON;
DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @mark varchar(20) = 'ZZFAKE139';
DECLARE @now datetime = GETDATE();

-- ============ 3. Sửa dòng fake đã seed sai giá trị (dot-2776 D1/D2) =======
-- Seed idempotent EXISTS không tự sửa giá trị cũ đã nằm trong demo DB:
-- AuthorizedPeriod=12 ngoài miền EnumAuthorizedPeriod gốc 0-3 (D1),
-- xmdm='ZZFAKE139' không phải id nguyên dương (D2). 2 UPDATE dưới chỉ
-- chạm dòng ZZFAKE139 đúng org demo, không dòng thật; chạy lại no-op.
-- PHẢI chạy TRƯỚC INSERT mục 4 (dot-2788 review142): nếu INSERT sentinel
-- sys_kmglmx chạy trước, dòng cũ xmdm='ZZFAKE139' không khớp guard
-- sentinel nên bị INSERT thêm dòng sentinel mới, rồi UPDATE đổi dòng cũ
-- thành sentinel -> 2 dòng trùng xmdm='139139139' (log r142 seed).
UPDATE NewtouchHIS_Base.dbo.xt_accessregistor
    SET AuthorizedPeriod = 3
    WHERE RegCode = @mark AND OrganizeId = @org
      AND AuthorizedPeriod NOT IN (0, 1, 2, 3);
UPDATE NewtouchHIS_Base.dbo.sys_kmglmx
    SET xmdm = '139139139'
    WHERE kmdm = @mark AND xmdm = @mark AND OrganizeId = @org;

-- ============ 4. Dòng ZZFAKE139 (idempotent theo mã + org) =================
-- AuthorizedPeriod=3 (Năm) thuộc miền EnumAuthorizedPeriod gốc 0-3
-- (dot-2776 D1; giá trị 12 cũ làm nhãn lưới trống + sửa-lưu bị chặn).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.xt_accessregistor
               WHERE RegCode = @mark AND OrganizeId = @org)
    INSERT INTO NewtouchHIS_Base.dbo.xt_accessregistor
        (Id, OrganizeId, RegCode, RegName, py, AuthorizedLev, AuthorizedPeriod,
         Memo, accesskey, CreateTime, CreatorCode, zt, px)
    VALUES ('13900000-0000-4000-8000-000000000001', @org, @mark,
            'ZZFAKE139 Dang ky truy cap gia (demo)', @mark, 1, 3,
            'ZZFAKE139 seed vong139 demo, production khong dung', '',
            @now, @mark, '1', 9999);

IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.xt_sffl
               WHERE flCode = @mark AND OrganizeId = @org)
    INSERT INTO NewtouchHIS_Base.dbo.xt_sffl
        (flCode, flmc, OrganizeId, py, ParentId, CreatorCode, CreateTime, zt, px)
    VALUES (@mark, 'ZZFAKE139 Phan loai phi gia (demo)', @org, @mark, NULL,
            @mark, @now, '1', 9999);

-- dot-2795 review143 (A154 ProjectTypeChildForm): thêm nút con
-- ZZFAKE139C sjkmdm=@mark trong cùng 1 INSERT (guard từng dòng:
-- DB đã có gốc vẫn seed được con, chạy lại no-op cả hai).
INSERT INTO NewtouchHIS_Base.dbo.sys_kmglzb
    (kmmc, kmdm, sjkmdm, xmlx, gmlbz, sl, CreateTime, CreatorCode,
     OrganizeId, zt)
SELECT 'ZZFAKE139 Muc du an gia (demo)', @mark, '', 1, 0, 1,
       @now, @mark, @org, 1
WHERE NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.sys_kmglzb
                  WHERE kmdm = @mark AND OrganizeId = @org)
UNION ALL
SELECT 'ZZFAKE139C Muc con du an gia (demo)', 'ZZFAKE139C', @mark, 1, 0, 1,
       @now, @mark, @org, 1
WHERE NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.sys_kmglzb
                  WHERE kmdm = 'ZZFAKE139C' AND OrganizeId = @org);

-- xmdm gốc là id nguyên dương sfxmId/ypId, không phải mã: sentinel
-- 139139139 (dot-2776 D2); dấu fake giữ ở kmdm/CreatorCode/extended
-- property. xmdm chữ ZZFAKE139 làm GetXmandYp lỗi convert 245.
-- Guard chỉ theo kmdm + org (dot-2788): bất kỳ dòng fake Mx nào của org
-- (kể cả còn xmdm cũ chưa sửa) cũng chặn INSERT trùng; UPDATE mục 3 đã
-- đổi dòng cũ thành sentinel trước nên không cần lọc xmdm ở guard.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.sys_kmglmx
               WHERE kmdm = @mark AND OrganizeId = @org)
    INSERT INTO NewtouchHIS_Base.dbo.sys_kmglmx
        (kmdm, xmdm, CreateTime, CreatorCode, OrganizeId, zt)
    VALUES (@mark, '139139139', @now, @mark, @org, 1);

-- StaffId giả ZZFAKE139: không gắn vào nhân viên thật (không đổi
-- checkstate phòng khám của người thật); bảng tồn tại là đủ gỡ 502 panel.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_StaffConsult
               WHERE StaffId = @mark AND zsCode = @mark AND OrganizeId = @org)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_StaffConsult
        (OrganizeId, StaffId, zsCode, CreatorCode, CreateTime, px, zt)
    VALUES (@org, @mark, @mark, @mark, @now, 9999, '1');

IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.xt_accesscenter
               WHERE Id = '13900000-0000-4000-8000-000000000002')
    INSERT INTO NewtouchHIS_Base.dbo.xt_accesscenter
        (Id, AccessType, AccessRoute, AppId, AccessName, AccessDesc,
         AccessMode, enablelog, tags, Memo, parentId, CreateTime,
         CreatorCode, zt, px)
    VALUES ('13900000-0000-4000-8000-000000000002', @mark, 'ZZFAKE139', @mark,
            'ZZFAKE139 Trung tam truy cap gia (demo)',
            'ZZFAKE139 seed vong139 demo, production khong dung',
            @mark, 0, @mark, 'ZZFAKE139 seed vong139 demo', NULL,
            @now, @mark, '1', 9999);

-- ============ 5. Danh mục 0 dòng có sẵn (X-36) ==============================
-- xt_ssm (phẫu thuật) 0 dòng, Gzyb_CodeContrast 0 dòng,
-- Sys_StaffSignature 0 dòng. Sys_GlobalConfig 0 dòng nhưng KHÔNG seed:
-- khóa config lạ có thể đổi hành vi hệ thống (xem docs).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.xt_ssm WHERE ssm = @mark)
    INSERT INTO NewtouchHIS_Base.dbo.xt_ssm
        (ssm, ssmc, ssjb, sslx, sslxmc, pym, zt, ssm_yb, ssmc_yb)
    VALUES (@mark, 'ZZFAKE139 Phau thuat gia (demo)', 1, @mark,
            'ZZFAKE139 Loai gia', @mark, 1, @mark,
            'ZZFAKE139 Phau thuat BHYT gia (demo)');

IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Gzyb_CodeContrast
               WHERE aaa100 = @mark)
    INSERT INTO NewtouchHIS_Base.dbo.Gzyb_CodeContrast
        (id, aaa100, aaa101, aaa102, aaa103, zt, jdry, jdrq)
    VALUES (139139, @mark, @mark, 'ZZFAKE139 Doi chieu ma gia (demo)',
            'ZZFAKE139 seed vong139 demo', '1', @mark, @now);

IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_StaffSignature
               WHERE Id = '13900000-0000-4000-8000-000000000003')
    INSERT INTO NewtouchHIS_Base.dbo.Sys_StaffSignature
        (Id, OrganizeId, StaffId, ImageName, ImageTpye, ImageUrl, ImageData,
         CreateTime, CreatorCode, zt, ImagePrefix)
    VALUES ('13900000-0000-4000-8000-000000000003', @org, @mark,
            'ZZFAKE139.png', 'png', 'ZZFAKE139', NULL,
            @now, @mark, '1', @mark);

-- Dzcf: 1 dòng ZZFAKE139 zt='1' để lưới đơn thuốc điện tử lọc zt đọc được.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
               WHERE medListCodg = @mark)
    INSERT INTO NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
        (medListCodg, natDrugNo, genname, prodname, regName, listType,
         listTypeName, specName, prdrName, aprvno, dosformName, minPacunt,
         minPacCnt, minPrepunt, poolareaNo, poolareaName, dualchnlFlag,
         oppoolFlag, begntime, endtime, dj, py, zt)
    VALUES (@mark, @mark, 'ZZFAKE139 Thuoc gia (demo)',
            'ZZFAKE139 Thuoc gia (demo)', 'ZZFAKE139', 'ZZFAKE139',
            'ZZFAKE139 Danh muc gia', 'ZZFAKE139', 'ZZFAKE139 NSX gia',
            'ZZFAKE139', 'ZZFAKE139', 'ZZFAKE139', '1', 'ZZFAKE139',
            'ZZFAKE139', 'ZZFAKE139 Khu vuc gia', '0', '0',
            '2026-01-01', '2027-01-01', 0, @mark, '1');

COMMIT TRANSACTION;

-- Counts SAU
SELECT 'AFTER' AS phase, v.name AS tbl,
       ISNULL((SELECT SUM(p.rows) FROM NewtouchHIS_Base.sys.partitions p
               WHERE p.object_id = t.object_id AND p.index_id IN (0,1)), -1) AS rows_after
FROM (VALUES ('xt_accessregistor'),('xt_sffl'),('sys_kmglzb'),('sys_kmglmx'),
             ('Sys_StaffConsult'),('xt_accesscenter'),('xt_ssm'),
             ('Gzyb_CodeContrast'),('Sys_StaffSignature')) v(name)
LEFT JOIN NewtouchHIS_Base.sys.tables t ON t.name = v.name;
SELECT 'AFTER' AS phase, 'Dzcf_CFYP_output(Sett)' AS tbl, COUNT(*) AS rows_after,
       SUM(CASE WHEN zt = '1' THEN 1 ELSE 0 END) AS zt1_rows
FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output;
SELECT 'ZZFAKE139 seed done' AS result, GETDATE() AS server_time;
GO
