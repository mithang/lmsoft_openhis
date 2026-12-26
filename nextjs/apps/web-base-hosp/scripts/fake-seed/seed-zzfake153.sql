-- seed-zzfake153.sql — dot-2853 review153 slice4 FAKE-SEED A296/A426
-- (web-base-hosp). Quyết định: docs/decisions-vn-group34.md mục 7
-- (ZZFAKE) + user 2026-12-26 (data fake ở demo, production nhập thật).
-- CHỈ demo DB NewtouchHIS_Base + NewtouchHIS_Sett, chạy qua
-- ~/workspace/rs2-sql.sh -i seed-zzfake153.sql (parent/web-checker chạy,
-- slice này không tự chạy khi web-checker đang chạy).
--
-- Bối cảnh đã kiểm chứng read-only 2026-12-27 (trước seed này):
-- xt_accessregistor ĐÃ tồn tại (seed ZZFAKE139 vòng 139), 1 dòng
-- ZZFAKE139 AuthorizedLev=1/AuthorizedPeriod=3/zt='1' đúng miền gốc;
-- Dzcf_CFYP_output ĐÃ có cột zt (ZZFAKE139), 1 dòng ZZFAKE139 zt='1'
-- nhưng listType='ZZFAKE139' NGOÀI miền select gốc 101/102
-- (SysMedicineElectronicPrescription Index) nên lọc Loại thuốc
-- 101/102 không bao giờ trả dòng fake — cùng lớp defect D1 vòng 141
-- (AuthorizedPeriod=12). Residual r152 ghi "bảng/cột vắng" là stale.
--
-- Script này hẹp đúng A296/A426, không seed lại toàn bộ ZZFAKE139
-- (không phá khóa đếm INSERT/UPDATE của seed139):
--  1. Tạo xt_accessregistor / cột Dzcf.zt CHỈ khi vắng (DB demo mới
--     chưa chạy seed139), dấu extended property ZZFAKE153.
--  2. Sửa giá trị sai miền CHỈ trên dòng fake ZZFAKE% đúng org demo
--     (Registor Lev 0-2/Period 0-3/zt='1'; Dzcf listType->'101',
--     zt='1'). Dòng thật không bao giờ bị chạm: mọi UPDATE lọc
--     RegCode/medListCodg LIKE 'ZZFAKE%' (+CreatorCode ZZFAKE% cho
--     Registor). Chạy lại = no-op.
--  3. Chỉ INSERT dòng ZZFAKE153 khi chưa có dòng ZZFAKE% nào cho họ
--     đó (DB đã có ZZFAKE139 thì không nhân đôi dòng fake ở lưới).
-- 1 transaction xuyên 2 DB; lỗi -> rollback (sqlcmd -b).
-- KHÔNG tạo/sửa tài khoản, KHÔNG mật khẩu, KHÔNG accesskey thật
-- (dòng fake accesskey='' như seed139, Safe gốc cắt accesskey).
-- Dọn phần 153: cleanup-zzfake153.sql. Kiểm chứng: verify-zzfake153.sql.
-- A403 ModuleButton/Form KHÔNG thuộc họ này (IsRoot, không vendor seed).
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f'; -- org demo (Code DY)
DECLARE @mark varchar(20) = 'ZZFAKE153';

IF (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Organize
    WHERE Id = @org AND Code = 'DY' AND zt = '1') <> 1
    THROW 51530, 'ZZFAKE153 guard: org demo DY khong khop, dung seed', 1;
IF OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output') IS NULL
    THROW 51531, 'ZZFAKE153 guard: Dzcf_CFYP_output khong ton tai, dung seed', 1;

-- Counts TRƯỚC (-1 = bảng vắng)
SELECT 'BEFORE' AS phase, 'xt_accessregistor' AS tbl,
       ISNULL((SELECT SUM(p.rows) FROM NewtouchHIS_Base.sys.partitions p
               WHERE p.object_id = t.object_id AND p.index_id IN (0,1)), -1) AS rows_before
FROM (SELECT OBJECT_ID('NewtouchHIS_Base.dbo.xt_accessregistor') AS object_id) t;
SELECT 'BEFORE' AS phase, 'Dzcf_CFYP_output(Sett)' AS tbl, COUNT(*) AS rows_before,
       CASE WHEN EXISTS (SELECT 1 FROM NewtouchHIS_Sett.sys.columns
                         WHERE object_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                           AND name = 'zt') THEN 'zt exists' ELSE 'zt MISSING' END AS zt_state
FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output;

BEGIN TRANSACTION;

-- 1a. A426: bảng vendor vắng (chỉ DB chưa seed139) — schema đúng
-- AccessAuthEntity (15 property) như seed139, dấu ZZFAKE153.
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
        @name = N'ZZFAKE153', @value = N'ZZFAKE153 fake vendor DDL dot-2853 review153 A426, demo only, cleanup-zzfake153.sql',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE', @level1name = N'xt_accessregistor';
END;

-- 1b. A296: cột zt Dzcf chỉ thêm khi thiếu, dấu ZZFAKE153 trên cột.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Sett.sys.columns
               WHERE object_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                 AND name = 'zt')
BEGIN
    ALTER TABLE NewtouchHIS_Sett.dbo.Dzcf_CFYP_output ADD zt varchar(10) NULL;
    EXEC NewtouchHIS_Sett.sys.sp_addextendedproperty
        @name = N'ZZFAKE153', @value = N'ZZFAKE153 fake zt column dot-2853 review153 A296, demo only, cleanup-zzfake153.sql',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE', @level1name = N'Dzcf_CFYP_output',
        @level2type = N'COLUMN', @level2name = N'zt';
END;
GO
-- Batch mới để cột zt vừa thêm compile được; transaction vẫn mở.
SET NOCOUNT ON;
DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @mark varchar(20) = 'ZZFAKE153';
DECLARE @now datetime = GETDATE();

-- 2a. A426 sửa dòng fake sai miền (chỉ ZZFAKE% + org demo +
-- CreatorCode ZZFAKE%): Lev thuộc 0-2, Period thuộc 0-3, zt='1'
-- thì lưới AccessAuthRepo.FindList (zt='1'+OrganizeId+keyword) mới
-- trả dòng và form sửa-lưu qua validator BFF.
UPDATE NewtouchHIS_Base.dbo.xt_accessregistor
    SET AuthorizedLev = CASE WHEN AuthorizedLev IN (0, 1, 2)
                             THEN AuthorizedLev ELSE 1 END,
        AuthorizedPeriod = CASE WHEN AuthorizedPeriod IN (0, 1, 2, 3)
                                THEN AuthorizedPeriod ELSE 3 END,
        zt = '1'
    WHERE RegCode LIKE 'ZZFAKE%' AND OrganizeId = @org
      AND CreatorCode LIKE 'ZZFAKE%'
      AND (AuthorizedLev IS NULL OR AuthorizedLev NOT IN (0, 1, 2)
           OR AuthorizedPeriod IS NULL OR AuthorizedPeriod NOT IN (0, 1, 2, 3)
           OR zt IS NULL OR zt <> '1');

-- 2b. A296 sửa dòng fake sai miền (chỉ medListCodg ZZFAKE%):
-- listType gốc chỉ 101/102, zt chỉ 0/1 (select Index + validator
-- BFF dot-2488). listTypeName ghi rõ dấu fake, không giả danh mục
-- quốc gia thật.
UPDATE NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
    SET listType = CASE WHEN listType IN ('101', '102')
                        THEN listType ELSE '101' END,
        listTypeName = CASE WHEN listType IN ('101', '102')
                            THEN listTypeName
                            ELSE 'ZZFAKE153 Thuoc Tay y (demo)' END,
        zt = '1'
    WHERE medListCodg LIKE 'ZZFAKE%'
      AND (listType IS NULL OR listType NOT IN ('101', '102')
           OR zt IS NULL OR zt <> '1');

-- 3a. A426 dòng ZZFAKE153 chỉ khi chưa có dòng fake nào ở org demo
-- (đã có ZZFAKE139 thì giữ nguyên 1 dòng, không nhân đôi lưới).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.xt_accessregistor
               WHERE RegCode LIKE 'ZZFAKE%' AND OrganizeId = @org)
    INSERT INTO NewtouchHIS_Base.dbo.xt_accessregistor
        (Id, OrganizeId, RegCode, RegName, py, AuthorizedLev, AuthorizedPeriod,
         Memo, accesskey, CreateTime, CreatorCode, zt, px)
    VALUES ('15300000-0000-4000-8000-000000000001', @org, @mark,
            'ZZFAKE153 Dang ky truy cap gia (demo)', @mark, 1, 3,
            'ZZFAKE153 seed vong153 demo, production khong dung', '',
            @now, @mark, '1', 9999);

-- 3b. A296 dòng ZZFAKE153 chỉ khi chưa có dòng fake nào; listType
-- '101' + zt '1' đúng miền select gốc ngay từ đầu.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
               WHERE medListCodg LIKE 'ZZFAKE%')
    INSERT INTO NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
        (medListCodg, natDrugNo, genname, prodname, regName, listType,
         listTypeName, specName, prdrName, aprvno, dosformName, minPacunt,
         minPacCnt, minPrepunt, poolareaNo, poolareaName, dualchnlFlag,
         oppoolFlag, begntime, endtime, dj, py, zt)
    VALUES (@mark, @mark, 'ZZFAKE153 Thuoc gia (demo)',
            'ZZFAKE153 Thuoc gia (demo)', 'ZZFAKE153', '101',
            'ZZFAKE153 Thuoc Tay y (demo)', 'ZZFAKE153', 'ZZFAKE153 NSX gia',
            'ZZFAKE153', 'ZZFAKE153', 'ZZFAKE153', '1', 'ZZFAKE153',
            'ZZFAKE153', 'ZZFAKE153 Khu vuc gia', '0', '0',
            '2026-01-01', '2027-01-01', 0, @mark, '1');

COMMIT TRANSACTION;

-- Counts SAU
SELECT 'AFTER' AS phase, 'xt_accessregistor' AS tbl,
       COUNT(*) AS rows_after,
       SUM(CASE WHEN RegCode LIKE 'ZZFAKE%' AND OrganizeId = @org
                THEN 1 ELSE 0 END) AS zzfake_rows
FROM NewtouchHIS_Base.dbo.xt_accessregistor;
SELECT 'AFTER' AS phase, 'Dzcf_CFYP_output(Sett)' AS tbl,
       COUNT(*) AS rows_after,
       SUM(CASE WHEN medListCodg LIKE 'ZZFAKE%' AND listType = '101'
                 AND zt = '1' THEN 1 ELSE 0 END) AS zzfake_101_zt1_rows
FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output;
SELECT 'ZZFAKE153 seed done' AS result, GETDATE() AS server_time;
GO
