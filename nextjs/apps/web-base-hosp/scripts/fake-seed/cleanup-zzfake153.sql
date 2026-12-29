-- cleanup-zzfake153.sql — dọn phần ZZFAKE153 (dot-2853 review153)
-- Đảo ngược seed-zzfake153.sql. CHỈ demo DB, qua ~/workspace/rs2-sql.sh.
-- Nguyên tắc an toàn:
--  1. Chỉ xóa dòng ZZFAKE153 (RegCode/medListCodg + CreatorCode dấu).
--     Dòng ZZFAKE139 vòng trước KHÔNG bị xóa ở đây — dọn bằng
--     cleanup-zzfake139.sql. Việc seed153 sửa listType/lev/period của
--     dòng fake 139 về đúng miền gốc không đảo ngược (đảo lại là tái
--     tạo defect); dòng đó biến mất cùng cleanup139.
--  2. Chỉ DROP bảng xt_accessregistor khi còn dấu ZZFAKE153 (seed153
--     tạo) VÀ không còn dòng nào. Bảng do seed139/vendor tạo (dấu
--     khác hoặc có dòng thật) không bao giờ bị drop; báo KEEP.
--  3. Chỉ DROP cột zt Dzcf khi còn dấu ZZFAKE153 trên cột VÀ không
--     dòng nào đang có zt khác NULL.
--  4. 1 transaction; lỗi -> rollback. Chạy khi đã dọn = no-op.
-- Sau dọn kiểm tra bằng verify-zzfake153.sql (zzfake153_rows = 0);
-- trước go-live production cả ZZFAKE139 lẫn ZZFAKE153 phải về 0.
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
    SELECT 'DRY-RUN dot-3104: cleanup-zzfake153.sql chi in ke hoach, 0 ghi DB; doi @DryRun = 0 moi chay that' AS dry_run_plan;
    RETURN;
END
DECLARE @mark varchar(20) = 'ZZFAKE153';

BEGIN TRANSACTION;

IF OBJECT_ID('NewtouchHIS_Base.dbo.xt_accessregistor') IS NOT NULL
BEGIN
    DELETE FROM NewtouchHIS_Base.dbo.xt_accessregistor
    WHERE RegCode = @mark AND CreatorCode = @mark;
    IF EXISTS (SELECT 1 FROM NewtouchHIS_Base.sys.extended_properties
               WHERE name = 'ZZFAKE153'
                 AND major_id = OBJECT_ID('NewtouchHIS_Base.dbo.xt_accessregistor')
                 AND minor_id = 0)
       AND NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.xt_accessregistor)
        DROP TABLE NewtouchHIS_Base.dbo.xt_accessregistor;
    ELSE SELECT 'KEEP xt_accessregistor (khong dau ZZFAKE153 hoac con dong khac)' AS cleanup_note;
END;

IF OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output') IS NOT NULL
   AND EXISTS (SELECT 1 FROM NewtouchHIS_Sett.sys.columns
               WHERE object_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                 AND name = 'zt')
BEGIN
    DECLARE @sql nvarchar(max);
    SET @sql = N'DELETE FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output WHERE medListCodg = @mark;';
    EXEC sys.sp_executesql @sql, N'@mark varchar(20)', @mark = @mark;
    DECLARE @ztColId int = (SELECT column_id FROM NewtouchHIS_Sett.sys.columns
                            WHERE object_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                              AND name = 'zt');
    DECLARE @realZt int;
    SET @sql = N'SELECT @c = COUNT(*) FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output WHERE zt IS NOT NULL;';
    EXEC sys.sp_executesql @sql, N'@c int OUTPUT', @c = @realZt OUTPUT;
    IF EXISTS (SELECT 1 FROM NewtouchHIS_Sett.sys.extended_properties
               WHERE name = 'ZZFAKE153'
                 AND major_id = OBJECT_ID('NewtouchHIS_Sett.dbo.Dzcf_CFYP_output')
                 AND minor_id = @ztColId)
       AND ISNULL(@realZt, 0) = 0
        ALTER TABLE NewtouchHIS_Sett.dbo.Dzcf_CFYP_output DROP COLUMN zt;
    ELSE SELECT 'KEEP Dzcf zt (khong dau ZZFAKE153 hoac dong khac dang dung zt)' AS cleanup_note;
END;

COMMIT TRANSACTION;
SELECT 'ZZFAKE153 cleanup done' AS result, GETDATE() AS server_time;
GO
