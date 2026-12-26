-- seed-zzfake146-menu.sql — dot-2809 review146 slice2 (X-03/A020)
-- 2 tài khoản fake khác quyền ĐẢO NGƯỢC để web-checker chứng minh
-- menu động theo quyền (docs/menu-matrix.md §11):
--   ZZFAKE_MENU_A: role ZZFAKE_MENU_A chỉ cấp nhánh Người dùng
--                  (/User/Index -> /to-chuc/nguoi-dung)
--   ZZFAKE_MENU_B: role ZZFAKE_MENU_B chỉ cấp nhánh Quản lý từ điển
--                  (/ItemsData/Index -> /tu-dien)
-- dot-2820 review148: lá B gốc ItemsType/Index KHÔNG tồn tại
-- trong Sys_Module demo (r147 verify 0 ứng viên, guard THROW
-- 51463) nên đổi sang module thật /ItemsData/Index (Id demo
-- 1231231, chuỗi cha tới gốc) như variant r147 đã chạy seed
-- thành công; marker Id/account/role giữ nguyên họ 14600000/
-- ZZFAKE_MENU_A/B để cleanup-zzfake146-menu.sql đảo ngược đúng
-- cả dòng đã seed r147. Chain table thêm COLLATE
-- Chinese_PRC_CI_AS: varchar mặc định collation Latin xung đột
-- Sys_Module Chinese_PRC_CI_AS (Msg 468, rollback r147).
-- Mỗi role cấp lá + TOÀN BỘ chuỗi cha Sys_Module: BaseAPI GetMenuList
-- (SysConfigDmnService) chỉ giao Sys_Module zt='1'/org với
-- Sys_RoleAuthorize zt='1', KHÔNG tự thêm cha — thiếu cha thì BFF
-- buildAuthorizeMenu tỉa orphan, menu fake rỗng oan. Role phải
-- OrganizeId = org demo (GetUserRoleList lọc OrganizeId = org phiên)
-- và mỗi user đúng 1 role (RoleIdList rỗng -> GetMenuList FAIL).
-- KHÔNG cấp Administrator/HospAdministrator, không IsRoot.
-- CHỈ chạy trên demo DB NewtouchHIS_Base qua ~/workspace/rs2-sql.sh
-- -i seed-zzfake146-menu.sql (parent chạy; slice này không ghi DB,
-- không login). Trước khi chạy: verify-zzfake146-menu.sql phải cho
-- đúng 1 module lá ứng viên mỗi nhánh (guard THROW nếu 0 hoặc >1 —
-- parent rà UrlAddress thật, không seed đoán).
-- An toàn credential như zzfake142: seed KHÓA (Locked=1) + mật khẩu
-- placeholder ZZFAKE146-LOCKED-NO-LOGIN, UserPwdPlaintext NULL — repo
-- không chứa mật khẩu dùng được. Kích hoạt demo (parent/web-checker):
-- admin đặt lại mật khẩu từng fake qua flow A346 + mở khóa, login
-- từng tài khoản đúng 1 lần kiểm menu đảo ngược, xong khóa lại +
-- cleanup-zzfake146-menu.sql. Production: không chạy seed, đếm
-- ZZFAKE = 0 trước go-live (trừ Sys_Log audit).
-- Idempotent: chạy lại không nhân đôi, không sửa dòng đã seed (kể cả
-- mật khẩu/khóa sau kích hoạt). 1 transaction, lỗi rollback toàn bộ.
-- Guard chống chiếm: Account/gh/Id/Code trùng dòng khác marker THROW.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f'; -- org demo (Code DY)
DECLARE @now datetime = GETDATE();
-- Họ Id cố định 14600000-…: A = …0001-0005, B = …0011-0015.
DECLARE @userA varchar(50) = '14600000-0000-4000-8000-000000000001';
DECLARE @staffA varchar(50) = '14600000-0000-4000-8000-000000000002';
DECLARE @logOnA varchar(50) = '14600000-0000-4000-8000-000000000003';
DECLARE @userStaffA varchar(50) = '14600000-0000-4000-8000-000000000004';
DECLARE @roleA varchar(50) = '14600000-0000-4000-8000-000000000005';
DECLARE @userRoleA varchar(50) = '14600000-0000-4000-8000-000000000006';
DECLARE @userB varchar(50) = '14600000-0000-4000-8000-000000000011';
DECLARE @staffB varchar(50) = '14600000-0000-4000-8000-000000000012';
DECLARE @logOnB varchar(50) = '14600000-0000-4000-8000-000000000013';
DECLARE @userStaffB varchar(50) = '14600000-0000-4000-8000-000000000014';
DECLARE @roleB varchar(50) = '14600000-0000-4000-8000-000000000015';
DECLARE @userRoleB varchar(50) = '14600000-0000-4000-8000-000000000016';
DECLARE @acctA varchar(20) = 'ZZFAKE_MENU_A';
DECLARE @acctB varchar(20) = 'ZZFAKE_MENU_B';

-- Guard demo + schema bắt buộc.
IF (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Organize
    WHERE Id = @org AND Code = 'DY' AND zt = '1') <> 1
    THROW 51460, 'ZZFAKE146 guard: org demo DY khong khop, dung seed', 1;
IF COL_LENGTH('NewtouchHIS_Base.dbo.Sys_User', 'Account') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_UserLogOn', 'Locked') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_Role', 'Code') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_RoleAuthorize', 'ItemId') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_Module', 'UrlAddress') IS NULL
    THROW 51461, 'ZZFAKE146 guard: schema thieu cot, dung seed', 1;

-- Guard chống chiếm tài khoản/nhân viên/role thật.
IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User
           WHERE (Account = @acctA AND Id <> @userA)
              OR (Account = @acctB AND Id <> @userB)
              OR (Id = @userA AND Account <> @acctA)
              OR (Id = @userB AND Account <> @acctB))
   OR EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Staff
              WHERE (gh IN (@acctA, @acctB) AND OrganizeId = @org
                     AND Id NOT IN (@staffA, @staffB))
                 OR (Id = @staffA AND gh <> @acctA)
                 OR (Id = @staffB AND gh <> @acctB))
   OR EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Role
              WHERE (Code IN (@acctA, @acctB) AND OrganizeId = @org
                     AND Id NOT IN (@roleA, @roleB))
                 OR (Id = @roleA AND Code <> @acctA)
                 OR (Id = @roleB AND Code <> @acctB))
    THROW 51462, 'ZZFAKE146 guard: ZZFAKE_MENU trung dong khac marker, dung seed', 1;

-- Phân giải module lá theo UrlAddress (MVC gốc hoặc href Next đã
-- biết), đúng phạm vi BaseAPI: zt='1', Target <> subpage,
-- OrganizeId NULL (dùng chung) hoặc org demo. Đúng 1 mỗi nhánh.
DECLARE @leafA varchar(50), @leafB varchar(50);
DECLARE @cntA int = (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Module
    WHERE UrlAddress IN ('/User/Index', '/User/Index/',
                         '/to-chuc/nguoi-dung', '/to-chuc/nguoi-dung/')
      AND zt = '1' AND (Target IS NULL OR Target <> 'subpage')
      AND (OrganizeId IS NULL OR OrganizeId = @org));
DECLARE @cntB int = (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Module
    WHERE UrlAddress IN ('/ItemsData/Index', '/ItemsData/Index/',
                         '/Sys/ItemsData/Index', '/Sys/ItemsData/Index/',
                         '/tu-dien', '/tu-dien/')
      AND zt = '1' AND (Target IS NULL OR Target <> 'subpage')
      AND (OrganizeId IS NULL OR OrganizeId = @org));
IF @cntA <> 1 OR @cntB <> 1
    THROW 51463, 'ZZFAKE146 guard: module la A/B khong dung 1 ung vien, chay verify de ra UrlAddress that', 1;
SELECT @leafA = Id FROM NewtouchHIS_Base.dbo.Sys_Module
WHERE UrlAddress IN ('/User/Index', '/User/Index/',
                     '/to-chuc/nguoi-dung', '/to-chuc/nguoi-dung/')
  AND zt = '1' AND (Target IS NULL OR Target <> 'subpage')
  AND (OrganizeId IS NULL OR OrganizeId = @org);
SELECT @leafB = Id FROM NewtouchHIS_Base.dbo.Sys_Module
WHERE UrlAddress IN ('/ItemsData/Index', '/ItemsData/Index/',
                     '/Sys/ItemsData/Index', '/Sys/ItemsData/Index/',
                     '/tu-dien', '/tu-dien/')
  AND zt = '1' AND (Target IS NULL OR Target <> 'subpage')
  AND (OrganizeId IS NULL OR OrganizeId = @org);
IF @leafA = @leafB
    THROW 51464, 'ZZFAKE146 guard: la A trung la B, dung seed', 1;

-- Chuỗi cha từng lá (đệ quy ParentId). Mọi node chuỗi phải zt='1' +
-- org-scope như lá và đỉnh chuỗi ParentId NULL (gốc cây BFF); cha
-- thiếu/vô hiệu/vòng -> THROW thay vì seed menu orphan bị tỉa lặng.
DECLARE @chainA TABLE (Id varchar(50) COLLATE Chinese_PRC_CI_AS NOT NULL PRIMARY KEY); -- dot-2820: khớp collation Sys_Module, tránh Msg 468
DECLARE @chainB TABLE (Id varchar(50) COLLATE Chinese_PRC_CI_AS NOT NULL PRIMARY KEY);
;WITH chain AS (
    SELECT Id, ParentId, 1 AS depth FROM NewtouchHIS_Base.dbo.Sys_Module
    WHERE Id = @leafA
    UNION ALL
    SELECT m.Id, m.ParentId, c.depth + 1
    FROM NewtouchHIS_Base.dbo.Sys_Module m
    JOIN chain c ON m.Id = c.ParentId
    WHERE c.depth < 64
)
INSERT INTO @chainA (Id) SELECT DISTINCT Id FROM chain;
;WITH chain AS (
    SELECT Id, ParentId, 1 AS depth FROM NewtouchHIS_Base.dbo.Sys_Module
    WHERE Id = @leafB
    UNION ALL
    SELECT m.Id, m.ParentId, c.depth + 1
    FROM NewtouchHIS_Base.dbo.Sys_Module m
    JOIN chain c ON m.Id = c.ParentId
    WHERE c.depth < 64
)
INSERT INTO @chainB (Id) SELECT DISTINCT Id FROM chain;
IF NOT EXISTS (SELECT 1 FROM @chainA c
               JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = c.Id
               WHERE m.ParentId IS NULL)
   OR NOT EXISTS (SELECT 1 FROM @chainB c
               JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = c.Id
               WHERE m.ParentId IS NULL)
   OR EXISTS (SELECT 1 FROM @chainA c
           JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = c.Id
           WHERE m.zt <> '1'
              OR (m.Target IS NOT NULL AND m.Target = 'subpage')
              OR (m.OrganizeId IS NOT NULL AND m.OrganizeId <> @org)
              OR (m.ParentId IS NOT NULL AND NOT EXISTS
                    (SELECT 1 FROM @chainA p WHERE p.Id = m.ParentId)))
   OR EXISTS (SELECT 1 FROM @chainB c
           JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = c.Id
           WHERE m.zt <> '1'
              OR (m.Target IS NOT NULL AND m.Target = 'subpage')
              OR (m.OrganizeId IS NOT NULL AND m.OrganizeId <> @org)
              OR (m.ParentId IS NOT NULL AND NOT EXISTS
                    (SELECT 1 FROM @chainB p WHERE p.Id = m.ParentId)))
    THROW 51465, 'ZZFAKE146 guard: chuoi cha A/B hong (cha thieu/zt/subpage/org khac), dung seed', 1;
-- Đảo ngược thật: lá A không nằm chuỗi B và ngược lại (cha chung
-- nhãn nhóm thì được, lá đích phải disjoint).
IF EXISTS (SELECT 1 FROM @chainB WHERE Id = @leafA)
   OR EXISTS (SELECT 1 FROM @chainA WHERE Id = @leafB)
    THROW 51466, 'ZZFAKE146 guard: la A/B lan chuoi nhau, khong dao nguoc, dung seed', 1;

SELECT 'BEFORE' AS phase, @leafA AS leaf_a, @leafB AS leaf_b,
       (SELECT COUNT(*) FROM @chainA) AS chain_a_nodes,
       (SELECT COUNT(*) FROM @chainB) AS chain_b_nodes,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Account IN (@acctA, @acctB)) AS seed_users_before;

BEGIN TRANSACTION;

-- 1. Nhân viên fake A/B (Name chứa ZZFAKE, gh = account).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Staff WHERE Id = @staffA)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_Staff
        (Id, OrganizeId, TopOrganizeId, gh, Name, py, Description,
         CreateTime, CreatorCode, zt, px)
    VALUES (@staffA, @org, @org, @acctA,
            'ZZFAKE Menu A demo (chi Nguoi dung)', @acctA,
            'ZZFAKE146 menu fake A demo only, cleanup-zzfake146-menu.sql',
            @now, @acctA, '1', 9999);
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Staff WHERE Id = @staffB)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_Staff
        (Id, OrganizeId, TopOrganizeId, gh, Name, py, Description,
         CreateTime, CreatorCode, zt, px)
    VALUES (@staffB, @org, @org, @acctB,
            'ZZFAKE Menu B demo (chi Quan ly tu dien)', @acctB,
            'ZZFAKE146 menu fake B demo only, cleanup-zzfake146-menu.sql',
            @now, @acctB, '1', 9999);

-- 2. Tài khoản đăng nhập fake A/B.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User WHERE Id = @userA)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_User
        (Id, TopOrganizeId, Account, LanguageType,
         CreateTime, CreatorCode, zt, px)
    VALUES (@userA, @org, @acctA, 'vi', @now, @acctA, '1', 9999);
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User WHERE Id = @userB)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_User
        (Id, TopOrganizeId, Account, LanguageType,
         CreateTime, CreatorCode, zt, px)
    VALUES (@userB, @org, @acctB, 'vi', @now, @acctB, '1', 9999);

-- 3. LogOn khóa + placeholder (không đăng nhập được tới khi admin
-- đặt lại mật khẩu + mở khóa có chủ đích).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_UserLogOn WHERE Id = @logOnA)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_UserLogOn
        (Id, UserId, UserPassword, UserSecretkey, LogOnCount,
         CreateTime, CreatorCode, zt, Locked, UserPwdPlaintext)
    VALUES (@logOnA, @userA, 'ZZFAKE146-LOCKED-NO-LOGIN', 'ZZFAKE146', 0,
            @now, @acctA, '1', 1, NULL);
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_UserLogOn WHERE Id = @logOnB)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_UserLogOn
        (Id, UserId, UserPassword, UserSecretkey, LogOnCount,
         CreateTime, CreatorCode, zt, Locked, UserPwdPlaintext)
    VALUES (@logOnB, @userB, 'ZZFAKE146-LOCKED-NO-LOGIN', 'ZZFAKE146', 0,
            @now, @acctB, '1', 1, NULL);

-- 4. Liên kết user-staff duy nhất mỗi fake.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_UserStaff WHERE Id = @userStaffA)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_UserStaff
        (Id, UserId, StaffId, CreateTime, CreatorCode, zt, px)
    VALUES (@userStaffA, @userA, @staffA, @now, @acctA, '1', 9999);
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_UserStaff WHERE Id = @userStaffB)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_UserStaff
        (Id, UserId, StaffId, CreateTime, CreatorCode, zt, px)
    VALUES (@userStaffB, @userB, @staffB, @now, @acctB, '1', 9999);

-- 5. Role org demo riêng mỗi fake (Code = account, không admin).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Role WHERE Id = @roleA)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_Role
        (Id, OrganizeId, Name, Code, Description,
         CreateTime, CreatorCode, zt, px)
    VALUES (@roleA, @org, 'ZZFAKE Menu A (chi Nguoi dung)', @acctA,
            'ZZFAKE146 role menu fake A demo only',
            @now, @acctA, '1', 9999);
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Role WHERE Id = @roleB)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_Role
        (Id, OrganizeId, Name, Code, Description,
         CreateTime, CreatorCode, zt, px)
    VALUES (@roleB, @org, 'ZZFAKE Menu B (chi Quan ly tu dien)', @acctB,
            'ZZFAKE146 role menu fake B demo only',
            @now, @acctB, '1', 9999);

-- 6. Gán đúng 1 role mỗi user.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_UserRole WHERE Id = @userRoleA)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_UserRole
        (Id, UserId, RoleId, CreateTime, CreatorCode, zt, px)
    VALUES (@userRoleA, @userA, @roleA, @now, @acctA, '1', 9999);
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_UserRole WHERE Id = @userRoleB)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_UserRole
        (Id, UserId, RoleId, CreateTime, CreatorCode, zt, px)
    VALUES (@userRoleB, @userB, @roleB, @now, @acctB, '1', 9999);

-- 7. Cấp module chuỗi cha+lá đảo ngược. Id authorize suy từ ItemId
-- ('146A-'/'146B-' + ItemId) để idempotent + cleanup đúng marker;
-- guard LEN ItemId để Id không tràn cột varchar(50) thường gặp.
IF EXISTS (SELECT 1 FROM @chainA WHERE LEN(Id) > 45)
   OR EXISTS (SELECT 1 FROM @chainB WHERE LEN(Id) > 45)
    THROW 51467, 'ZZFAKE146 guard: ItemId module qua dai cho Id authorize marker, dung seed', 1;
INSERT INTO NewtouchHIS_Base.dbo.Sys_RoleAuthorize
    (Id, ItemId, RoleId, CreateTime, CreatorCode, zt, px)
SELECT '146A-' + c.Id, c.Id, @roleA, @now, @acctA, '1', 9999
FROM @chainA c
WHERE NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize ra
                  WHERE ra.RoleId = @roleA AND ra.ItemId = c.Id);
INSERT INTO NewtouchHIS_Base.dbo.Sys_RoleAuthorize
    (Id, ItemId, RoleId, CreateTime, CreatorCode, zt, px)
SELECT '146B-' + c.Id, c.Id, @roleB, @now, @acctB, '1', 9999
FROM @chainB c
WHERE NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize ra
                  WHERE ra.RoleId = @roleB AND ra.ItemId = c.Id);

COMMIT TRANSACTION;

SELECT 'AFTER' AS phase,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Account IN (@acctA, @acctB) AND CreatorCode IN (@acctA, @acctB)) AS seed_users_must_be_2,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Role
        WHERE Id IN (@roleA, @roleB) AND OrganizeId = @org) AS seed_roles_must_be_2,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId = @roleA AND zt = '1') AS grants_a,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId = @roleB AND zt = '1') AS grants_b,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserLogOn
        WHERE Id IN (@logOnA, @logOnB) AND Locked = 1) AS locked_must_be_2;
SELECT 'ZZFAKE146 seed done (LOCKED, cho admin dat mat khau + mo khoa tung fake)' AS result,
       GETDATE() AS server_time;
GO
