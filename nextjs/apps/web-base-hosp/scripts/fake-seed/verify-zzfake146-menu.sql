-- verify-zzfake146-menu.sql — SELECT kiểm chứng seed ZZFAKE_MENU_A/B
-- (dot-2809 review146 slice2, X-03/A020; dot-2820 review148 lá B
-- /ItemsData/Index Quản lý từ điển -> /tu-dien như seed đã sửa).
-- Chỉ đọc, không ghi, không
-- hiện mật khẩu/hash/secret. Chạy qua ~/workspace/rs2-sql.sh
-- -i verify-zzfake146-menu.sql TRƯỚC seed (mục 1: đúng 1 module lá
-- ứng viên mỗi nhánh + chuỗi cha nguyên vẹn), SAU seed (mục 2-4:
-- seed đủ, Locked=1 trước kích hoạt, cấp đảo ngược disjoint) và
-- SAU cleanup (mọi count seed = 0, trừ Sys_Log audit giữ lại).
SET NOCOUNT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @acctA varchar(20) = 'ZZFAKE_MENU_A';
DECLARE @acctB varchar(20) = 'ZZFAKE_MENU_B';
DECLARE @roleA varchar(50) = '14600000-0000-4000-8000-000000000005';
DECLARE @roleB varchar(50) = '14600000-0000-4000-8000-000000000015';

-- 1. Module lá ứng viên mỗi nhánh (seed THROW nếu khác 1/nhánh).
SELECT 'ZZFAKE146 leaf candidates' AS flow,
       CASE WHEN UrlAddress IN ('/User/Index', '/User/Index/',
                                '/to-chuc/nguoi-dung', '/to-chuc/nguoi-dung/')
            THEN 'A Nguoi dung' ELSE 'B Quan ly tu dien' END AS branch,
       Id, ParentId, Name, UrlAddress, Target, OrganizeId, zt, px
FROM NewtouchHIS_Base.dbo.Sys_Module
WHERE UrlAddress IN ('/User/Index', '/User/Index/',
                     '/to-chuc/nguoi-dung', '/to-chuc/nguoi-dung/',
                     '/ItemsData/Index', '/ItemsData/Index/',
                     '/Sys/ItemsData/Index', '/Sys/ItemsData/Index/',
                     '/tu-dien', '/tu-dien/')
ORDER BY branch, px;

-- 2. Operator dựng từ seed (mô phỏng BuildLoginStatusOpr).
SELECT 'ZZFAKE146 operator' AS flow, u.Account AS userCode,
       s.Name AS userName, s.OrganizeId, s.gh,
       CASE WHEN s.Name LIKE '%ZZFAKE%' AND s.OrganizeId = @org
            THEN 'marker OK' ELSE 'marker SAI' END AS marker_assert
FROM NewtouchHIS_Base.dbo.Sys_User u
JOIN NewtouchHIS_Base.dbo.Sys_UserStaff us
  ON us.UserId = u.Id AND us.zt = '1'
JOIN NewtouchHIS_Base.dbo.Sys_Staff s
  ON s.Id = us.StaffId AND s.zt = '1'
WHERE u.Account IN (@acctA, @acctB) AND u.zt = '1'
ORDER BY u.Account;

-- 3. Khóa + role mỗi fake (không select UserPassword/UserSecretkey).
SELECT 'ZZFAKE146 logon+role' AS flow, u.Account AS userCode,
       lo.Locked,
       CASE WHEN lo.Locked = 1 THEN 'LOCKED (chua kich hoat)'
            ELSE 'UNLOCKED (da kich hoat, nho cleanup sau live-check)'
       END AS locked_assert,
       r.Code AS role_code, r.OrganizeId AS role_org, r.zt AS role_zt
FROM NewtouchHIS_Base.dbo.Sys_User u
LEFT JOIN NewtouchHIS_Base.dbo.Sys_UserLogOn lo ON lo.UserId = u.Id
LEFT JOIN NewtouchHIS_Base.dbo.Sys_UserRole ur
  ON ur.UserId = u.Id AND ur.zt = '1'
LEFT JOIN NewtouchHIS_Base.dbo.Sys_Role r ON r.Id = ur.RoleId
WHERE u.Account IN (@acctA, @acctB)
ORDER BY u.Account;

-- 4. Cấp module từng role: lá đích phải đảo ngược, chuỗi cha đủ
-- (mọi ParentId của node được cấp cũng được cấp -> orphanCount 0).
SELECT 'ZZFAKE146 grants' AS flow,
       CASE WHEN ra.RoleId = @roleA THEN @acctA ELSE @acctB END AS userCode,
       m.Id AS module_id, m.ParentId, m.Name, m.UrlAddress, m.zt,
       CASE WHEN m.ParentId IS NULL THEN 'root'
            WHEN EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize p
                         WHERE p.RoleId = ra.RoleId AND p.ItemId = m.ParentId
                           AND p.zt = '1')
            THEN 'parent granted'
            ELSE 'ORPHAN - parent chua cap' END AS chain_assert
FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize ra
JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = ra.ItemId
WHERE ra.RoleId IN (@roleA, @roleB) AND ra.zt = '1'
ORDER BY userCode, m.px;

-- 5. Counts seed + disjoint lá + audit giữ lại.
SELECT 'ZZFAKE146 counts' AS flow,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Account IN (@acctA, @acctB)) AS seed_users,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Role
        WHERE Id IN (@roleA, @roleB)) AS seed_roles,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId = @roleA AND zt = '1') AS grants_a,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId = @roleB AND zt = '1') AS grants_b,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize ra
        JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = ra.ItemId
        WHERE ra.RoleId = @roleA AND ra.zt = '1'
          AND m.UrlAddress IN ('/ItemsData/Index', '/ItemsData/Index/',
                               '/Sys/ItemsData/Index', '/Sys/ItemsData/Index/',
                               '/tu-dien', '/tu-dien/'))
           AS a_has_b_leaf_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize ra
        JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = ra.ItemId
        WHERE ra.RoleId = @roleB AND ra.zt = '1'
          AND m.UrlAddress IN ('/User/Index', '/User/Index/',
                               '/to-chuc/nguoi-dung', '/to-chuc/nguoi-dung/'))
           AS b_has_a_leaf_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Log
        WHERE Account IN (@acctA, @acctB)) AS fake_audit_log_rows_kept;

-- dot-3104: tong ho ZZFAKE146 sau cleanup phai ve 0 (tru Sys_Log).
SELECT 'ZZFAKE146 left after cleanup' AS note,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Account IN (@acctA, @acctB))
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Staff
          WHERE gh IN (@acctA, @acctB))
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Role
          WHERE Id IN (@roleA, @roleB))
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
          WHERE RoleId IN (@roleA, @roleB))
       + (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
          WHERE RoleId IN (@roleA, @roleB))
       AS zzfake146_left_must_be_0;
GO
