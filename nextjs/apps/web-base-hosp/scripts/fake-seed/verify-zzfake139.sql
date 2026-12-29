-- verify-zzfake139.sql — SELECT kiểm chứng flow đọc được sau seed ZZFAKE139
-- (dot-2766 review139). Chỉ đọc, không ghi. Mỗi mục mô phỏng đúng query
-- gốc của repo/service tương ứng; kỳ vọng mỗi mục trả đúng 1 dòng ZZFAKE139
-- (trừ counts). Chạy qua ~/workspace/rs2-sql.sh -i verify-zzfake139.sql
SET NOCOUNT ON;
DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @mark varchar(20) = 'ZZFAKE139';

-- A163 Registor: AccessAuthRepo.FindList (zt='1' + OrganizeId + keyword)
SELECT 'A163 Registor' AS flow, Id, RegCode, RegName, AuthorizedLev, AuthorizedPeriod, OrganizeId, zt,
       CASE WHEN AuthorizedPeriod IN (0, 1, 2, 3) THEN 'period OK 0-3'
            ELSE 'period SAI ngoai 0-3 (dot-2776 D1)' END AS period_assert
FROM NewtouchHIS_Base.dbo.xt_accessregistor WITH (NOLOCK)
WHERE zt = '1' AND OrganizeId = @org
  AND (RegName LIKE '%ZZFAKE%' OR RegCode LIKE '%ZZFAKE%' OR py LIKE '%ZZFAKE%');

-- A449 SysChargeClassification: xt_sffl theo org + zt
SELECT 'A449 ChargeClassification' AS flow, flId, flCode, flmc, OrganizeId, zt
FROM NewtouchHIS_Base.dbo.xt_sffl WITH (NOLOCK)
WHERE zt = '1' AND OrganizeId = @org;

-- A153-157 Project: SysItemsDetailRepo.GetTreeViewdata + GetProjectMxVO
SELECT 'Project Zb' AS flow, id, kmmc, kmdm, sjkmdm, xmlx, OrganizeId, zt
FROM NewtouchHIS_Base.dbo.sys_kmglzb WHERE OrganizeId = @org;
SELECT 'Project Zb child' AS flow, kmdm, sjkmdm, xmlx, zt,
       CASE WHEN sjkmdm = @mark AND xmlx = 1 AND zt = 1
            THEN 'child OK sjkmdm=ZZFAKE139'
            ELSE 'child SAI lien ket cha (dot-2795)' END AS child_assert
FROM NewtouchHIS_Base.dbo.sys_kmglzb
WHERE OrganizeId = @org AND kmdm = 'ZZFAKE139C';
SELECT 'Project Mx' AS flow, id, kmdm, xmdm, OrganizeId, zt,
       CASE WHEN TRY_CAST(xmdm AS int) IS NOT NULL
             AND TRY_CAST(xmdm AS int) > 0 THEN 'xmdm OK nguyen duong'
            ELSE 'xmdm SAI khong nguyen duong (dot-2776 D2)' END AS xmdm_assert
FROM NewtouchHIS_Base.dbo.sys_kmglmx WHERE OrganizeId = @org AND zt = 1;

-- Consult: SysStaffConsultRepo.GetStaffConsultList (zt=1 + StaffId)
SELECT 'StaffConsult' AS flow, Id, OrganizeId, StaffId, zsCode, zt
FROM NewtouchHIS_Base.dbo.Sys_StaffConsult WITH (NOLOCK)
WHERE zt = 1 AND StaffId = @mark;

-- AccessCenter
SELECT 'AccessCenter' AS flow, Id, AccessType, AccessName, AppId, zt
FROM NewtouchHIS_Base.dbo.xt_accesscenter WITH (NOLOCK) WHERE zt = '1';

-- Danh mục 0 dòng X-36
SELECT 'xt_ssm' AS flow, id, ssm, ssmc, zt
FROM NewtouchHIS_Base.dbo.xt_ssm WHERE zt = 1;
SELECT 'Gzyb_CodeContrast' AS flow, id, aaa100, aaa102, zt
FROM NewtouchHIS_Base.dbo.Gzyb_CodeContrast WHERE zt = '1';
SELECT 'Sys_StaffSignature' AS flow, Id, OrganizeId, StaffId, ImageName, zt
FROM NewtouchHIS_Base.dbo.Sys_StaffSignature
WHERE zt = '1' AND OrganizeId = @org;

-- Dzcf đơn thuốc điện tử: SysMedicineElectronicPrescriptionDmnService
-- (genname/medListCodg/listType/zt đều LIKE %param%)
SELECT 'Dzcf zt=1' AS flow, cfypcode, medListCodg, genname, listType, zt
FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
WHERE (genname LIKE '%ZZFAKE%' OR regName LIKE '%ZZFAKE%')
  AND medListCodg LIKE '%ZZFAKE%' AND zt LIKE '%1%';

-- Dấu ZZFAKE139 trên đối tượng DDL tạo mới (bảng/cột vendor giữ tên gốc)
SELECT 'DDL marker Base' AS flow, o.name AS obj, ep.minor_id, ep.name
FROM NewtouchHIS_Base.sys.extended_properties ep
JOIN NewtouchHIS_Base.sys.objects o ON o.object_id = ep.major_id
WHERE ep.name = 'ZZFAKE139';
SELECT 'DDL marker Sett' AS flow, o.name AS obj, ep.minor_id, ep.name
FROM NewtouchHIS_Sett.sys.extended_properties ep
JOIN NewtouchHIS_Sett.sys.objects o ON o.object_id = ep.major_id
WHERE ep.name = 'ZZFAKE139';

-- Counts tổng (đối chiếu trước/sau seed và sau cleanup)
SELECT v.name AS tbl,
       ISNULL((SELECT SUM(p.rows) FROM NewtouchHIS_Base.sys.partitions p
               WHERE p.object_id = t.object_id AND p.index_id IN (0,1)), -1) AS rows_total
FROM (VALUES ('xt_accessregistor'),('xt_sffl'),('sys_kmglzb'),('sys_kmglmx'),
             ('Sys_StaffConsult'),('xt_accesscenter'),('xt_ssm'),
             ('Gzyb_CodeContrast'),('Sys_StaffSignature'),
             ('Sys_User'),('Sys_Staff'),('Sys_Role')) v(name)
LEFT JOIN NewtouchHIS_Base.sys.tables t ON t.name = v.name;
SELECT 'Dzcf_CFYP_output(Sett)' AS tbl, COUNT(*) AS rows_total
FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output;

-- dot-3104: tong dau ZZFAKE139 sau cleanup phai ve 0 (tru Sys_Log):
-- extended property Base+Sett, dong du an ZZFAKE139C, Dzcf fake.
-- Bang vendor con lai khong dau/khong dong fake thi khong tinh.
SELECT 'ZZFAKE139 left after cleanup' AS note,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.sys.extended_properties
        WHERE name = @mark)
       + (SELECT COUNT(*) FROM NewtouchHIS_Sett.sys.extended_properties
          WHERE name = @mark)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.sys_kmglzb
          WHERE kmdm LIKE 'ZZFAKE139%')
       + (SELECT COUNT(*) FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output
          WHERE medListCodg LIKE 'ZZFAKE139%')
       AS zzfake139_left_must_be_0;
GO
