-- verify-zzfake149-isroot-grant.sql — SELECT kiểm chứng seed grant
-- ZZFAKE_ROOT (dot-2825 review149 slice1, IsRoot A111/A113).
-- Chỉ đọc, không ghi, không hiện mật khẩu/hash/secret. Chạy qua
-- ~/workspace/rs2-sql.sh -i verify-zzfake149-isroot-grant.sql
-- TRƯỚC seed (mục 1: đúng 1 nút test2 + chuỗi module nguyên vẹn),
-- SAU seed (mục 2-4: role/grant đủ tối thiểu, Locked giữ nguyên
-- trước kích hoạt) và SAU cleanup (count seed = 0, nút/module
-- demo còn nguyên, trừ Sys_Log audit giữ lại).
SET NOCOUNT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @account varchar(20) = 'ZZFAKE_ROOT';
DECLARE @userId varchar(50) = '14200000-0000-4000-8000-000000000001';
DECLARE @roleId varchar(50) = '14900000-0000-4000-8000-000000000001';

-- 1. Nút test2 ứng viên + module chứa nút (seed THROW nếu khác 1).
SELECT 'ZZFAKE149 button candidate' AS flow,
       b.Id AS button_id, b.ModuleId, b.Code, b.Name, b.zt,
       m.Name AS module_name, m.ParentId AS module_parent,
       m.UrlAddress AS module_url, m.zt AS module_zt
FROM NewtouchHIS_Base.dbo.Sys_ModuleButton b
LEFT JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = b.ModuleId
WHERE b.Code = 'test2'
ORDER BY b.zt DESC;

-- 2. Tài khoản seed + khóa (không select UserPassword/secret).
SELECT 'ZZFAKE149 root logon' AS flow, u.Account AS userCode,
       lo.Locked,
       CASE WHEN lo.Locked = 1 THEN 'LOCKED (chua kich hoat)'
            ELSE 'UNLOCKED (da kich hoat, nho khoa lai + cleanup)'
       END AS locked_assert
FROM NewtouchHIS_Base.dbo.Sys_User u
LEFT JOIN NewtouchHIS_Base.dbo.Sys_UserLogOn lo ON lo.UserId = u.Id
WHERE u.Id = @userId AND u.Account = @account;

-- 3. Role gán cho ZZFAKE_ROOT: chỉ role seed, không admin.
SELECT 'ZZFAKE149 root roles' AS flow, r.Id AS role_id, r.Code,
       r.Name, r.OrganizeId, r.zt,
       CASE WHEN r.Id = @roleId AND r.Code = @account
                 AND r.OrganizeId = @org
            THEN 'seed role OK' ELSE 'ROLE LA - ra lai truoc live-check'
       END AS role_assert
FROM NewtouchHIS_Base.dbo.Sys_UserRole ur
JOIN NewtouchHIS_Base.dbo.Sys_Role r ON r.Id = ur.RoleId
WHERE ur.UserId = @userId AND ur.zt = '1'
ORDER BY r.px;

-- 4. Grant của role seed: module ItemType=1 đủ chuỗi cha
-- (orphanCount 0) + đúng 1 nút test2 ItemType=2.
SELECT 'ZZFAKE149 grants' AS flow, ra.ItemType, ra.ItemId,
       COALESCE(m.Name, b.Name) AS item_name,
       COALESCE(m.UrlAddress, b.Code) AS item_url_or_code,
       CASE WHEN ra.ItemType = 2 THEN 'button test2'
            WHEN m.ParentId IS NULL THEN 'module root'
            WHEN EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize p
                         WHERE p.RoleId = ra.RoleId AND p.ItemId = m.ParentId
                           AND p.ItemType = 1 AND p.zt = '1')
            THEN 'parent granted'
            ELSE 'ORPHAN - parent chua cap' END AS chain_assert
FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize ra
LEFT JOIN NewtouchHIS_Base.dbo.Sys_Module m
  ON ra.ItemType = 1 AND m.Id = ra.ItemId
LEFT JOIN NewtouchHIS_Base.dbo.Sys_ModuleButton b
  ON ra.ItemType = 2 AND b.Id = ra.ItemId
WHERE ra.RoleId = @roleId AND ra.zt = '1'
ORDER BY ra.ItemType, item_name;

-- 5. Counts seed + authorize cơ sở của nút test2 (trước live-check
-- phải như baseline driver ghi; sau AuthAll/CancelAll đảo ngược
-- trở về baseline) + audit giữ lại.
SELECT 'ZZFAKE149 counts' AS flow,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Role
        WHERE Id = @roleId) AS seed_roles,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId = @roleId AND ItemType = 1 AND zt = '1') AS module_grants,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId = @roleId AND ItemType = 2 AND zt = '1') AS button_grants,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_OrganizeAuthorize a
        JOIN NewtouchHIS_Base.dbo.Sys_ModuleButton b ON b.Id = a.ItemId
        WHERE b.Code = 'test2' AND b.zt = '1') AS test2_org_authorize,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Log
        WHERE Account = @account) AS fake_audit_log_rows_kept;

-- dot-3104: tong ho ZZFAKE149 sau cleanup phai ve 0 (tru Sys_Log;
-- tai khoan ZZFAKE_ROOT thuoc ho 142, khong tinh o day).
SELECT 'ZZFAKE149 left after cleanup' AS note,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Role
        WHERE Id = @roleId)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
          WHERE RoleId = @roleId)
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
          WHERE RoleId = @roleId)
       AS zzfake149_left_must_be_0;
GO
