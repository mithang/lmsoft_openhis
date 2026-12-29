-- cleanup-zzfake142-root.sql — đảo ngược seed-zzfake142-root.sql
-- (dot-2782 review142 slice1). CHỈ demo DB, qua ~/workspace/rs2-sql.sh.
-- Nguyên tắc an toàn:
--  1. Chỉ xóa đúng các dòng seed marker cố định (Id họ 14200000-…
--     + Account/gh ZZFAKE_ROOT + CreatorCode = 'ZZFAKE_ROOT'),
--     gồm khoa/chức danh/StaffDuty ZZFAKE của dot-2808.
--     Dòng trùng Id/Account nhưng khác marker không bị xóa;
--     script báo KEEP để parent rà tay.
--  2. Xóa Sys_UserRole của đúng seed userId (seed không cấp role;
--     role parent gán tay khi demo cũng phải biến mất cùng tài
--     khoản fake trước go-live).
--  3. KHÔNG xóa Sys_Log (audit đăng nhập/ghi của ZZFAKE_ROOT là
--     vết kiểm toán, giữ lại; đếm ZZFAKE=0 trước go-live loại trừ
--     Sys_Log) và KHÔNG đụng Sys_OrganizeAuthorize (ủy quyền nút
--     fake đã ghi khi live-check là thay đổi nghiệp vụ demo —
--     verify-zzfake142-root.sql đếm CreatorCode ZZFAKE_ROOT để
--     parent snapshot/khôi phục theo nút đã test, không xóa mù).
--  4. 1 transaction; lỗi -> rollback. Idempotent: đã dọn = no-op.
-- Trước/sau cleanup: tắt env HIS_DEMO_FAKE_ISROOT ở deployment
-- demo (production không bao giờ đặt env này).
SET NOCOUNT ON;
SET XACT_ABORT ON;
-- dot-3104: MAC DINH CHAY KHO noi bo. @DryRun = 1 chi in ke
-- hoach va RETURN truoc moi lenh ghi (0 ghi DB), ke ca khi chay
-- truc tiep file nay khong qua cleanup-zzfake-all.sh. Chi parent
-- doi @DryRun = 0 tuong minh (hoac wrapper --execute sao file tam
-- va doi dung dong nay) sau demo + sao luu DB moi chay that.
DECLARE @DryRun bit = 1; -- 1 = chay kho mac dinh; 0 = chay that
IF @DryRun = 1
BEGIN
    SELECT 'DRY-RUN dot-3104: cleanup-zzfake142-root.sql chi in ke hoach, 0 ghi DB; doi @DryRun = 0 moi chay that' AS dry_run_plan;
    RETURN;
END

DECLARE @userId varchar(50) = '14200000-0000-4000-8000-000000000001';
DECLARE @staffId varchar(50) = '14200000-0000-4000-8000-000000000002';
DECLARE @logOnId varchar(50) = '14200000-0000-4000-8000-000000000003';
DECLARE @userStaffId varchar(50) = '14200000-0000-4000-8000-000000000004';
DECLARE @deptId varchar(50) = '14200000-0000-4000-8000-000000000005';
DECLARE @dutyId varchar(50) = '14200000-0000-4000-8000-000000000006';
DECLARE @staffDutyId varchar(50) = '14200000-0000-4000-8000-000000000007';
DECLARE @account varchar(20) = 'ZZFAKE_ROOT';

BEGIN TRANSACTION;

-- Role link của seed user (chỉ khi user đúng marker hoặc user đã
-- bị xóa ở lần dọn trước mà role còn sót theo Id seed cố định).
IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User
           WHERE Id = @userId AND Account = @account
             AND CreatorCode = 'ZZFAKE_ROOT')
   OR NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_User WHERE Id = @userId)
    DELETE FROM NewtouchHIS_Base.dbo.Sys_UserRole WHERE UserId = @userId;
ELSE
    SELECT 'KEEP Sys_UserRole (user Id seed khac marker)' AS cleanup_note;

DELETE FROM NewtouchHIS_Base.dbo.Sys_UserStaff
WHERE Id = @userStaffId AND UserId = @userId AND StaffId = @staffId
  AND CreatorCode = 'ZZFAKE_ROOT';

DELETE FROM NewtouchHIS_Base.dbo.Sys_UserLogOn
WHERE Id = @logOnId AND UserId = @userId
  AND CreatorCode = 'ZZFAKE_ROOT';

DELETE FROM NewtouchHIS_Base.dbo.Sys_User
WHERE Id = @userId AND Account = @account
  AND CreatorCode = 'ZZFAKE_ROOT';

-- dot-2808: StaffDuty trước staff/duty; chỉ dòng marker cố định.
DELETE FROM NewtouchHIS_Base.dbo.Sys_StaffDuty
WHERE Id = @staffDutyId AND StaffId = @staffId AND DutyId = @dutyId
  AND CreatorCode = 'ZZFAKE_ROOT';

DELETE FROM NewtouchHIS_Base.dbo.Sys_Staff
WHERE Id = @staffId AND gh = @account
  AND Name LIKE '%ZZFAKE%'
  AND CreatorCode = 'ZZFAKE_ROOT';

DELETE FROM NewtouchHIS_Base.dbo.Sys_Duty
WHERE Id = @dutyId AND Code = 'ZZFAKE'
  AND CreatorCode = 'ZZFAKE_ROOT';

DELETE FROM NewtouchHIS_Base.dbo.Sys_Department
WHERE Id = @deptId AND Code = 'ZZFAKE'
  AND CreatorCode = 'ZZFAKE_ROOT';

COMMIT TRANSACTION;

-- Còn sót dòng trùng Id/Account khác marker -> báo KEEP, parent rà.
SELECT 'AFTER' AS phase,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_User
        WHERE Id = @userId OR Account = @account) AS user_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Staff
        WHERE Id = @staffId OR gh = @account) AS staff_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserLogOn
        WHERE Id = @logOnId OR UserId = @userId) AS logon_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserStaff
        WHERE Id = @userStaffId OR UserId = @userId) AS user_staff_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_UserRole
        WHERE UserId = @userId) AS roles_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Department
        WHERE Id = @deptId OR Code = 'ZZFAKE') AS dept_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_Duty
        WHERE Id = @dutyId OR Code = 'ZZFAKE') AS duty_left_must_be_0,
       (SELECT COUNT(*) FROM NewtouchHIS_Base.dbo.Sys_StaffDuty
        WHERE Id = @staffDutyId OR StaffId = @staffId) AS staff_duty_left_must_be_0;
SELECT 'ZZFAKE142 cleanup done' AS result, GETDATE() AS server_time;
GO
