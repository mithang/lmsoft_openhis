-- seed-zzfake149-isroot-grant.sql — dot-2825 review149 slice1
-- (IsRoot A111/A113, residual r148): ZZFAKE_ROOT login OK nhưng
-- 0 role/menu nên /to-chuc/nut-chuc-nang không có module/nút,
-- panel Ủy quyền cơ sở chưa exercised. Seed này cấp ĐẢO NGƯỢC
-- tối thiểu cho đúng tài khoản seed ZZFAKE_ROOT (zzfake142):
--   role riêng ZZFAKE_ROOT (org demo, KHÔNG Administrator)
--   + Sys_RoleAuthorize ItemType=1 cho chuỗi module chứa nút
--     test2 (ModuleId của nút + toàn bộ chuỗi cha; BaseAPI
--     không tự thêm cha, thiếu cha menu bị tỉa orphan)
--   + Sys_RoleAuthorize ItemType=2 cho chính nút test2.
-- Chỉ vậy: không cấp module/nút khác, không đụng Sys_UserLogOn
-- (không mở khóa, không đặt mật khẩu — kích hoạt vẫn qua flow
-- A346 + mở khóa có chủ đích của parent/web-checker), không tạo
-- user/staff/module/button mới. Nút test2 + module cha là dòng
-- demo có sẵn chỉ được CẤP QUYỀN, cleanup không xóa chúng.
-- CHỈ demo DB NewtouchHIS_Base qua ~/workspace/rs2-sql.sh
-- -i seed-zzfake149-isroot-grant.sql (parent/web-checker chạy;
-- slice này không ghi DB, không login). Trước khi chạy:
-- verify-zzfake149-isroot-grant.sql mục 1 phải cho đúng 1 nút
-- test2 zt='1' + chuỗi cha nguyên vẹn (guard THROW nếu khác).
-- Sau live-check: khóa lại ZZFAKE_ROOT + cleanup-zzfake149-
-- isroot-grant.sql. Production: không chạy, ZZFAKE = 0 go-live.
-- Idempotent: chạy lại không nhân đôi, không sửa dòng đã seed.
-- 1 transaction, lỗi rollback. Guard chống chiếm marker.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f'; -- org demo (Code DY)
DECLARE @account varchar(20) = 'ZZFAKE_ROOT';
DECLARE @userId varchar(50) = '14200000-0000-4000-8000-000000000001'; -- seed zzfake142
DECLARE @roleId varchar(50) = '14900000-0000-4000-8000-000000000001';
DECLARE @userRoleId varchar(50) = '14900000-0000-4000-8000-000000000002';
DECLARE @now datetime = GETDATE();

-- Guard demo + schema + tài khoản seed đúng marker.
IF (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Organize
    WHERE Id = @org AND Code = 'DY' AND zt = '1') <> 1
    THROW 51490, 'ZZFAKE149 guard: org demo DY khong khop, dung seed', 1;
IF COL_LENGTH('NewtouchHIS_Base.dbo.Sys_RoleAuthorize', 'ItemType') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_ModuleButton', 'ModuleId') IS NULL
   OR COL_LENGTH('NewtouchHIS_Base.dbo.Sys_Role', 'Code') IS NULL
    THROW 51491, 'ZZFAKE149 guard: schema thieu cot, dung seed', 1;
IF (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
    WHERE Id = @userId AND Account = @account
      AND CreatorCode = @account AND zt = '1') <> 1
    THROW 51492, 'ZZFAKE149 guard: ZZFAKE_ROOT seed zzfake142 khong khop, dung seed', 1;
IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Role
           WHERE (Code = @account AND OrganizeId = @org AND Id <> @roleId)
              OR (Id = @roleId AND Code <> @account))
    THROW 51493, 'ZZFAKE149 guard: role ZZFAKE_ROOT trung dong khac marker, dung seed', 1;

-- Phân giải nút test2: đúng 1 dòng zt='1' (driver r148 chọn nút
-- aria-label chứa (test2), authorize trước = 0). Khác 1 -> dừng,
-- parent rà verify, không seed đoán nút khác.
DECLARE @buttonId varchar(50), @moduleId varchar(50);
DECLARE @btnCnt int = (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_ModuleButton
    WHERE Code = 'test2' AND zt = '1');
IF @btnCnt <> 1
    THROW 51494, 'ZZFAKE149 guard: nut test2 zt=1 khong dung 1, chay verify', 1;
SELECT @buttonId = Id, @moduleId = ModuleId
FROM NewtouchHIS_Base.dbo.Sys_ModuleButton
WHERE Code = 'test2' AND zt = '1';

-- Chuỗi cha module chứa nút (đệ quy ParentId, collation khớp
-- Sys_Module tránh Msg 468 như dot-2820). Mọi node zt='1',
-- org-scope dùng chung/org demo, đỉnh ParentId NULL.
DECLARE @chain TABLE (Id varchar(50) COLLATE Chinese_PRC_CI_AS NOT NULL PRIMARY KEY);
;WITH chain AS (
    SELECT Id, ParentId, 1 AS depth FROM NewtouchHIS_Base.dbo.Sys_Module
    WHERE Id = @moduleId
    UNION ALL
    SELECT m.Id, m.ParentId, c.depth + 1
    FROM NewtouchHIS_Base.dbo.Sys_Module m
    JOIN chain c ON m.Id = c.ParentId
    WHERE c.depth < 64
)
INSERT INTO @chain (Id) SELECT DISTINCT Id FROM chain;
IF NOT EXISTS (SELECT 1 FROM @chain)
   OR NOT EXISTS (SELECT 1 FROM @chain c
                  JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = c.Id
                  WHERE m.ParentId IS NULL)
   OR EXISTS (SELECT 1 FROM @chain c
              JOIN NewtouchHIS_Base.dbo.Sys_Module m ON m.Id = c.Id
              WHERE m.zt <> '1'
                 OR (m.OrganizeId IS NOT NULL AND m.OrganizeId <> @org)
                 OR (m.ParentId IS NOT NULL AND NOT EXISTS
                       (SELECT 1 FROM @chain p WHERE p.Id = m.ParentId)))
    THROW 51495, 'ZZFAKE149 guard: chuoi module nut test2 hong, dung seed', 1;
IF EXISTS (SELECT 1 FROM @chain WHERE LEN(Id) > 45) OR LEN(@buttonId) > 45
    THROW 51496, 'ZZFAKE149 guard: ItemId qua dai cho Id authorize marker, dung seed', 1;

SELECT 'BEFORE' AS phase, @buttonId AS button_id, @moduleId AS module_id,
       (SELECT COUNT(*) FROM @chain) AS chain_nodes,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
        WHERE UserId = @userId AND zt = '1') AS root_roles_before;

BEGIN TRANSACTION;

-- 1. Role riêng org demo (Code = account, không admin).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_Role WHERE Id = @roleId)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_Role
        (Id, OrganizeId, Name, Code, Description,
         CreateTime, CreatorCode, zt, px)
    VALUES (@roleId, @org, 'ZZFAKE Root grant (chi nut test2)', @account,
            'ZZFAKE149 grant menu/button demo only, cleanup-zzfake149-isroot-grant.sql',
            @now, @account, '1', 9999);

-- 2. Gán role cho đúng user seed (không gán thêm ai khác).
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_UserRole WHERE Id = @userRoleId)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_UserRole
        (Id, UserId, RoleId, CreateTime, CreatorCode, zt, px)
    VALUES (@userRoleId, @userId, @roleId, @now, @account, '1', 9999);

-- 3. Cấp module chuỗi cha+lá (ItemType=1). Id marker '149M-'+ItemId.
INSERT INTO NewtouchHIS_Base.dbo.Sys_RoleAuthorize
    (Id, ItemId, RoleId, ItemType, CreateTime, CreatorCode, zt, px)
SELECT '149M-' + c.Id, c.Id, @roleId, 1, @now, @account, '1', 9999
FROM @chain c
WHERE NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize ra
                  WHERE ra.RoleId = @roleId AND ra.ItemId = c.Id
                    AND ra.ItemType = 1);

-- 4. Cấp chính nút test2 (ItemType=2). Id marker '149B-'+ItemId.
IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
               WHERE RoleId = @roleId AND ItemId = @buttonId AND ItemType = 2)
    INSERT INTO NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        (Id, ItemId, RoleId, ItemType, CreateTime, CreatorCode, zt, px)
    VALUES ('149B-' + @buttonId, @buttonId, @roleId, 2,
            @now, @account, '1', 9999);

COMMIT TRANSACTION;

SELECT 'AFTER' AS phase,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Role
        WHERE Id = @roleId AND Code = @account AND OrganizeId = @org) AS seed_role_must_be_1,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
        WHERE Id = @userRoleId AND UserId = @userId AND RoleId = @roleId) AS user_role_must_be_1,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId = @roleId AND ItemType = 1 AND zt = '1') AS module_grants,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_RoleAuthorize
        WHERE RoleId = @roleId AND ItemType = 2 AND zt = '1') AS button_grants_must_be_1;
SELECT 'ZZFAKE149 seed done (grant toi thieu, tai khoan van khoa nhu cu)' AS result,
       GETDATE() AS server_time;
GO
