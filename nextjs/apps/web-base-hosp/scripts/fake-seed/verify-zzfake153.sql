-- verify-zzfake153.sql — kiểm chứng đọc A296/A426 sau seed ZZFAKE153
-- (dot-2853 review153 slice4). Chỉ đọc, chạy SAU seed qua
-- ~/workspace/rs2-sql.sh -i verify-zzfake153.sql
-- Mỗi mục mô phỏng đúng query gốc; kỳ vọng: A426 đúng 1 dòng ZZFAKE
-- lev/period OK, A296 đúng 1 dòng ZZFAKE listType 101 + zt 1.
SET NOCOUNT ON;
DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

-- A426 Registor/Index: AccessAuthRepo.FindList
-- (zt='1' + OrganizeId phiên + keyword RegName/RegCode/py).
-- Không chọn khóa truy cập (Safe gốc cắt khóa, BFF chặn khóa).
SELECT 'A426 Registor grid' AS flow, Id, RegCode, RegName, py,
       AuthorizedLev, AuthorizedPeriod, Memo, OrganizeId, zt, px,
       CreatorCode, CreateTime,
       CASE WHEN AuthorizedLev IN (0, 1, 2)
             AND AuthorizedPeriod IN (0, 1, 2, 3)
            THEN 'lev/period OK'
            ELSE 'lev/period SAI ngoai mien goc' END AS domain_assert
FROM NewtouchHIS_Base.dbo.xt_accessregistor WITH (NOLOCK)
WHERE zt = '1' AND OrganizeId = @org
  AND (RegName LIKE '%ZZFAKE%' OR RegCode LIKE '%ZZFAKE%'
       OR py LIKE '%ZZFAKE%');

-- A296 SysMedicineElectronicPrescription/Index:
-- SysMedicineElectronicPrescriptionDmnService.GetPaginationList
-- (genname/regName + medListCodg + listType + zt đều LIKE %param%),
-- lọc đúng select gốc listType='101', zt='1'.
SELECT 'A296 Dzcf grid 101/zt1' AS flow, medListCodg, natDrugNo,
       genname, prodname, regName, listType, listTypeName, specName,
       prdrName, aprvno, dosformName, minPacunt, minPacCnt,
       minPrepunt, poolareaNo, poolareaName, dualchnlFlag,
       oppoolFlag, begntime, endtime, zt,
       CASE WHEN listType IN ('101', '102') AND zt IN ('0', '1')
            THEN 'listType/zt OK'
            ELSE 'listType/zt SAI ngoai mien goc' END AS domain_assert
FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
WHERE (genname LIKE '%ZZFAKE%' OR regName LIKE '%ZZFAKE%')
  AND medListCodg LIKE '%ZZFAKE%'
  AND listType LIKE '%101%' AND zt LIKE '%1%';

-- Đối chứng âm: lọc zt='0' không được trả dòng fake hiệu lực.
SELECT 'A296 Dzcf zt0 fake count' AS flow, COUNT(*) AS rows_total
FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
WHERE medListCodg LIKE 'ZZFAKE%' AND zt LIKE '%0%';

-- Dấu DDL giả (139 vòng trước + 153 vòng này) trên bảng/cột vendor.
SELECT 'DDL marker Base' AS flow, o.name AS obj, ep.minor_id, ep.name
FROM NewtouchHIS_Base.sys.extended_properties ep
JOIN NewtouchHIS_Base.sys.objects o ON o.object_id = ep.major_id
WHERE ep.name IN ('ZZFAKE139', 'ZZFAKE153');
SELECT 'DDL marker Sett' AS flow, o.name AS obj, ep.minor_id, ep.name
FROM NewtouchHIS_Sett.sys.extended_properties ep
JOIN NewtouchHIS_Sett.sys.objects o ON o.object_id = ep.major_id
WHERE ep.name IN ('ZZFAKE139', 'ZZFAKE153');

-- Counts tổng + fake (đối chiếu trước/sau seed và sau cleanup;
-- trước go-live production ZZFAKE139 + ZZFAKE153 đều phải về 0
-- bằng cleanup tương ứng).
SELECT 'xt_accessregistor' AS tbl, COUNT(*) AS rows_total,
       SUM(CASE WHEN RegCode LIKE 'ZZFAKE%' THEN 1 ELSE 0 END) AS zzfake_rows,
       SUM(CASE WHEN RegCode = 'ZZFAKE153' THEN 1 ELSE 0 END) AS zzfake153_rows
FROM NewtouchHIS_Base.dbo.xt_accessregistor;
SELECT 'Dzcf_CFYP_output(Sett)' AS tbl, COUNT(*) AS rows_total,
       SUM(CASE WHEN medListCodg LIKE 'ZZFAKE%' THEN 1 ELSE 0 END) AS zzfake_rows,
       SUM(CASE WHEN medListCodg = 'ZZFAKE153' THEN 1 ELSE 0 END) AS zzfake153_rows
FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output;

-- dot-3104: tong ho ZZFAKE153 sau cleanup phai ve 0 (tru Sys_Log).
SELECT 'ZZFAKE153 left after cleanup' AS note,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.xt_accessregistor
        WHERE RegCode = 'ZZFAKE153')
       + (SELECT COUNT(*) FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
          WHERE medListCodg = 'ZZFAKE153')
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.sys.extended_properties
          WHERE name = 'ZZFAKE153')
       + (SELECT COUNT(*) FROM NewtouchHIS_Sett.sys.extended_properties
          WHERE name = 'ZZFAKE153')
       AS zzfake153_left_must_be_0;
GO
