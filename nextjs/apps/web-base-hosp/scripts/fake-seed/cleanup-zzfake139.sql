-- cleanup-zzfake139.sql — dọn toàn bộ ZZFAKE139 (dot-2766 review139)
-- Đảo ngược seed-zzfake139.sql. CHỈ demo DB, qua ~/workspace/rs2-sql.sh.
-- Nguyên tắc an toàn:
--  1. Chỉ xóa dòng chứa dấu ZZFAKE139 (mã/CreatorCode/Id seed cố định).
--  2. Chỉ DROP bảng khi bảng còn extended property ZZFAKE139 (do seed tạo)
--     VÀ không còn dòng nào ngoài ZZFAKE139. Bảng vendor thật về sau
--     (không dấu, hoặc có dòng thật) không bao giờ bị drop; khi đó chỉ
--     dòng ZZFAKE139 bị xóa và script báo KEEP.
--  3. Chỉ DROP cột zt của Dzcf_CFYP_output khi còn dấu ZZFAKE139 trên cột
--     VÀ không dòng thật nào đang có zt khác NULL.
--  4. 1 transaction; lỗi -> rollback. Idempotent: chạy khi đã dọn = no-op.
-- Sau dọn, kiểm tra ZZFAKE139 còn 0 bằng verify-zzfake139.sql (mục counts)
-- trước go-live production (decisions-vn-group34.md mục 7).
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
    SELECT 'DRY-RUN dot-3104: cleanup-zzfake139.sql chi in ke hoach, 0 ghi DB; doi @DryRun = 0 moi chay that' AS dry_run_plan;
    RETURN;
END
DECLARE @org varchar(50) = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
DECLARE @mark varchar(20) = 'ZZFAKE139';

BEGIN TRANSACTION;

-- 1. Xóa dòng ZZFAKE139 ở bảng có sẵn từ trước (không drop các bảng này)
IF OBJECT_ID('NewtouchHIS_Base.dbo.xt_ssm') IS NOT NULL
    DELETE FROM NewtouchHIS_Base.dbo.xt_ssm WHERE ssm = @mark;
IF OBJECT_ID('NewtouchHIS_Base.dbo.Gzyb_CodeContrast') IS NOT NULL
    DELETE FROM NewtouchHIS_Base.dbo.Gzyb_CodeContrast
    WHERE id = 139139 AND aaa100 = @mark;
IF OBJECT_ID('NewtouchHIS_Base.dbo.Sys_StaffSignature') IS NOT NULL
    DELETE FROM NewtouchHIS_Base.dbo.Sys_StaffSignature
    WHERE Id = '13900000-0000-4000-8000-000000000003' AND StaffId = @mark;

-- 2. Bảng vendor seed tạo: xóa dòng ZZFAKE139 trước, drop nếu đủ điều kiện.
--    Dùng dynamic SQL vì bảng có thể đã bị drop ở lần dọn trước (compile).
DECLARE @sql nvarchar(max);

IF OBJECT_ID('NewtouchHIS_Base.dbo.xt_accessregistor') IS NOT NULL
BEGIN
    DELETE FROM NewtouchHIS_Base.dbo.xt_accessregistor
    WHERE RegCode = @mark AND CreatorCode = @mark;
    IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.sys.extended_properties
               WHERE name = 'ZZFAKE139'
                 AND major_id = OBJECT_ID('NewtouchHIS_Base.dbo.xt_accessregistor')
                 AND minor_id = 0)
       AND NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.xt_accessregistor)
        DROP TABLE NewtouchHIS_Base.dbo.xt_accessregistor;
    ELSE SELECT 'KEEP xt_accessregistor (khong dau ZZFAKE139 hoac con dong that)' AS cleanup_note;
END;

IF OBJECT_ID('NewtouchHIS_Base.dbo.xt_sffl') IS NOT NULL
BEGIN
    DELETE FROM NewtouchHIS_Base.dbo.xt_sffl
    WHERE flCode = @mark AND CreatorCode = @mark;
    IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.sys.extended_properties
               WHERE name = 'ZZFAKE139'
                 AND major_id = OBJECT_ID('NewtouchHIS_Base.dbo.xt_sffl')
                 AND minor_id = 0)
       AND NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.xt_sffl)
        DROP TABLE NewtouchHIS_Base.dbo.xt_sffl;
    ELSE SELECT 'KEEP xt_sffl (khong dau ZZFAKE139 hoac con dong that)' AS cleanup_note;
END;

IF OBJECT_ID('NewtouchHIS_Base.dbo.sys_kmglmx') IS NOT NULL
BEGIN
    DELETE FROM NewtouchHIS_Base.dbo.sys_kmglmx
    WHERE kmdm = @mark AND CreatorCode = @mark;
    IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.sys.extended_properties
               WHERE name = 'ZZFAKE139'
                 AND major_id = OBJECT_ID('NewtouchHIS_Base.dbo.sys_kmglmx')
                 AND minor_id = 0)
       AND NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.sys_kmglmx)
        DROP TABLE NewtouchHIS_Base.dbo.sys_kmglmx;
    ELSE SELECT 'KEEP sys_kmglmx (khong dau ZZFAKE139 hoac con dong that)' AS cleanup_note;
END;

IF OBJECT_ID('NewtouchHIS_Base.dbo.sys_kmglzb') IS NOT NULL
BEGIN
    DELETE FROM NewtouchHIS_Base.dbo.sys_kmglzb
    WHERE kmdm IN (@mark, 'ZZFAKE139C') AND CreatorCode = @mark;
    IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.sys.extended_properties
               WHERE name = 'ZZFAKE139'
                 AND major_id = OBJECT_ID('NewtouchHIS_Base.dbo.sys_kmglzb')
                 AND minor_id = 0)
       AND NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.sys_kmglzb)
        DROP TABLE NewtouchHIS_Base.dbo.sys_kmglzb;
    ELSE SELECT 'KEEP sys_kmglzb (khong dau ZZFAKE139 hoac con dong that)' AS cleanup_note;
END;

IF OBJECT_ID('NewtouchHIS_Base.dbo.Sys_StaffConsult') IS NOT NULL
BEGIN
    DELETE FROM NewtouchHIS_Base.dbo.Sys_StaffConsult
    WHERE StaffId = @mark AND CreatorCode = @mark;
    IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.sys.extended_properties
               WHERE name = 'ZZFAKE139'
                 AND major_id = OBJECT_ID('NewtouchHIS_Base.dbo.Sys_StaffConsult')
                 AND minor_id = 0)
       AND NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.Sys_StaffConsult)
        DROP TABLE NewtouchHIS_Base.dbo.Sys_StaffConsult;
    ELSE SELECT 'KEEP Sys_StaffConsult (khong dau ZZFAKE139 hoac con dong that)' AS cleanup_note;
END;

IF OBJECT_ID('NewtouchHIS_Base.dbo.xt_accesscenter') IS NOT NULL
BEGIN
    DELETE FROM NewtouchHIS_Base.dbo.xt_accesscenter
    WHERE Id = '13900000-0000-4000-8000-000000000002' AND CreatorCode = @mark;
    IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.sys.extended_properties
               WHERE name = 'ZZFAKE139'
                 AND major_id = OBJECT_ID('NewtouchHIS_Base.dbo.xt_accesscenter')
                 AND minor_id = 0)
       AND NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.xt_accesscenter)
        DROP TABLE NewtouchHIS_Base.dbo.xt_accesscenter;
    ELSE SELECT 'KEEP xt_accesscenter (khong dau ZZFAKE139 hoac con dong that)' AS cleanup_note;
END;

-- 3. Dzcf_CFYP_output: xóa dòng ZZFAKE139; drop cột zt chỉ khi còn dấu
--    ZZFAKE139 trên cột và không dòng thật nào dùng zt.
IF OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output') IS NOT NULL
   AND EXISTS (SELECT 1 FROM NewtouchHIS_Sett.sys.columns
               WHERE object_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                 AND name = 'zt')
BEGIN
    SET @sql = N'DELETE FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output WHERE medListCodg = @mark;';
    EXEC sys.sp_executesql @sql, N'@mark varchar(20)', @mark = @mark;
    DECLARE @ztColId int = (SELECT column_id FROM NewtouchHIS_Sett.sys.columns
                            WHERE object_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                              AND name = 'zt');
    DECLARE @realZt int;
    SET @sql = N'SELECT @c = COUNT(*) FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output WHERE zt IS NOT NULL;';
    EXEC sys.sp_executesql @sql, N'@c int OUTPUT', @c = @realZt OUTPUT;
    IF EXISTS (SELECT 1 FROM NewtouchHIS_Sett.sys.extended_properties
               WHERE name = 'ZZFAKE139'
                 AND major_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                 AND minor_id = @ztColId)
       AND ISNULL(@realZt, 0) = 0
        ALTER TABLE NewtouchHIS_Sett.dbo.Dzcf_CFYP_output DROP COLUMN zt;
    ELSE SELECT 'KEEP Dzcf zt (khong dau ZZFAKE139 hoac dong that dang dung zt)' AS cleanup_note;
END;

COMMIT TRANSACTION;
SELECT 'ZZFAKE139 cleanup done' AS result, GETDATE() AS server_time;
GO
