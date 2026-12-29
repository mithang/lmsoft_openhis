-- verify-zzfake169-consult.sql — kiem chung doc seed ZZFAKE169 Consult
-- (dot-2966 review169 slice1). Chi doc, chay SAU seed qua
-- ~/workspace/rs2-sql.sh -d NewtouchHIS_Base -i verify-zzfake169-consult.sql
-- Ky vong sau seed: query goc KS01 tra dung 2 dong ZZFAKE169A/B
-- (checkbox consult-expert-check-ZZFAKE169A/B), khoa khac 0 dong
-- fake, khong tai khoan Sys_UserStaff nao gan staff fake, phong
-- xt_zs fake = 0 truoc khi checker tick+luu (sau khi luu: 1-2 dong
-- ys ZZFAKE169A/B, zsCode ZZFAKE169AZJZS/ZZFAKE169BZJZS).
SET NOCOUNT ON;
DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @mark varchar(20) = 'ZZFAKE169';

-- 1. Dung query goc GetExpertListByDept(org, 'KS01')
-- (SysConsultDmnService, distinct gh/Name/DepartmentCode).
SELECT 'expert_KS01_goc' AS flow, c.gh, c.Name AS name, c.DepartmentCode,
       b.Code AS duty_code, c.zt AS staff_zt, a.zt AS link_zt,
       CASE WHEN c.gh IN ('ZZFAKE169A', 'ZZFAKE169B')
             AND c.Name LIKE 'ZZFAKE169%'
            THEN 'ZZFAKE169 OK' ELSE 'dong khac (that hoac fake cu)' END AS assert_note
FROM dbo.Sys_StaffDuty a
LEFT JOIN dbo.Sys_Duty b ON a.DutyId = b.Id AND a.zt = b.zt
LEFT JOIN dbo.Sys_Staff c ON a.StaffId = c.Id AND a.zt = c.zt
WHERE a.zt = 1 AND c.OrganizeId = @org
  AND (b.Code = 'zrys' OR b.Code = 'fzrys')
  AND c.DepartmentCode = 'KS01'
ORDER BY c.gh;

-- 2. Doi chung am: khoa khac khong duoc lo dong fake 169.
SELECT 'expert_fake169_ngoai_KS01' AS flow, COUNT(*) AS rows_total
FROM dbo.Sys_StaffDuty a
LEFT JOIN dbo.Sys_Duty b ON a.DutyId = b.Id AND a.zt = b.zt
LEFT JOIN dbo.Sys_Staff c ON a.StaffId = c.Id AND a.zt = c.zt
WHERE a.zt = 1 AND c.OrganizeId = @org
  AND (b.Code = 'zrys' OR b.Code = 'fzrys')
  AND c.gh LIKE 'ZZFAKE169%'
  AND ISNULL(c.DepartmentCode, '') <> 'KS01';

-- 3. Dong seed day du (staff + link + duty tai dung).
SELECT 'seed_rows' AS flow, s.Id AS staff_id, s.gh, s.Name, s.py,
       s.DepartmentCode, s.zc, s.OrganizeId, s.zt, s.CreatorCode,
       d.Id AS link_id, duty.Code AS duty_code, duty.CreatorCode AS duty_creator
FROM dbo.Sys_Staff s
LEFT JOIN dbo.Sys_StaffDuty d
  ON d.StaffId = s.Id AND d.CreatorCode = @mark
LEFT JOIN dbo.Sys_Duty duty ON duty.Id = d.DutyId
WHERE s.CreatorCode = @mark
ORDER BY s.gh;

-- 4. Khong tai khoan dang nhap cho staff fake.
SELECT 'user_staff_fake169' AS flow, COUNT(*) AS rows_total
FROM dbo.Sys_UserStaff us
JOIN dbo.Sys_Staff s ON s.Id = us.StaffId
WHERE s.CreatorCode = @mark;

-- 5. Phong chuyen gia fake (0 truoc tick+luu; cleanup don neu co).
SELECT 'xt_zs_fake169' AS flow, COUNT(*) AS rows_total
FROM dbo.xt_zs
WHERE ys IN ('ZZFAKE169A', 'ZZFAKE169B')
  AND zsCode IN ('ZZFAKE169AZJZS', 'ZZFAKE169BZJZS');

-- 6. Counts tong + fake (doi chieu truoc/sau seed va sau cleanup;
-- truoc go-live production zzfake169_rows phai ve 0 bang cleanup).
SELECT 'Sys_Staff' AS tbl, COUNT(*) AS rows_total,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_Staff;
SELECT 'Sys_StaffDuty' AS tbl, COUNT(*) AS rows_total,
       SUM(CASE WHEN CreatorCode = @mark THEN 1 ELSE 0 END) AS zzfake169_rows
FROM dbo.Sys_StaffDuty;

-- dot-3104: tong ho ZZFAKE169 sau cleanup phai ve 0 (tru Sys_Log).
SELECT 'ZZFAKE169 left after cleanup' AS note,
       (SELECT COUNT(*) FROM dbo.Sys_Staff WHERE CreatorCode = @mark)
       + (SELECT COUNT(*) FROM dbo.Sys_StaffDuty WHERE CreatorCode = @mark)
       + (SELECT COUNT(*) FROM dbo.xt_zs
          WHERE ys IN ('ZZFAKE169A', 'ZZFAKE169B')
            AND zsCode IN ('ZZFAKE169AZJZS', 'ZZFAKE169BZJZS'))
       AS zzfake169_left_must_be_0;
GO
