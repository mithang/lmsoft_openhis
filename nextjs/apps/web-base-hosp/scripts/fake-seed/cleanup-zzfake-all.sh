#!/usr/bin/env bash
# cleanup-zzfake-all.sh — dieu phoi cleanup toan bo ZZFAKE
# web-base-hosp (dot-3098). MAC DINH CHAY KHO: khong doi so
# hoac --dry-run chi in ke hoach theo thu tu, KHONG goi
# rs2-sql.sh, KHONG ghi DB. Tu dot-3104 MOI cleanup trong danh
# sach deu co @DryRun = 1 noi bo (ke ca khi chay truc tiep tung
# file); wrapper la lop cong thu hai va khong goi script nao o
# che do kho.
#   --verify   chi chay verify CHI DOC tung ho + all-zero.
#   --execute  chay cleanup that theo thu tu roi verify;
#              bat buoc ZZFAKE_CLEANUP_EXECUTE=1 tuong minh,
#              thieu la tu choi (exit 2). Moi cleanup @DryRun
#              duoc sao sang file tam va doi dung mot dong
#              "@DryRun bit = 1" thanh 0; ban goc khong bi sua.
# Chi parent chay --execute sau demo, truoc go-live, khi da
# sao luu DB demo va tat co moi truong demo. Slice dot-3098
# khong chay --verify/--execute (khong ghi DB).
# dot-3110: chi nhan 0 hoac 1 doi so. Thua doi so (vi du
# "--execute extra" hay "--dry-run --execute") bi TU CHOI
# exit 2 truoc moi lenh goi DB, ke ca khi da co co xac nhan:
# doi so mo ho khong bao gio duoc hieu thanh chay that. Co
# ZZFAKE_CLEANUP_EXECUTE=1 mot minh (khong --execute) van la
# chay kho mac dinh.
# dot-3116: PREFLIGHT truoc moi lenh goi DB o ca ba che do.
# Truoc dot-3116, loi (thieu file, co kho sai, rs2-sql.sh
# khong chay duoc) chi lo ra GIUA --execute, sau khi vai
# cleanup da ghi that: cleanup nua voi. Nay kiem tra truoc:
# du 9 cleanup + 10 verify ton tai; moi cleanup co dung mot
# khai bao "DECLARE @DryRun bit = 1;" va khong co khai bao
# = 0; moi verify chi doc (khong lenh ghi trong dong code,
# EXEC chi la sp_executesql mang SELECT); rs2-sql.sh chay
# duoc (tru che do kho, khong can DB). --execute chuan bi va
# kiem chung CA 9 file tam da lat co TRUOC lenh goi DB dau
# tien; khong con nhanh chay cleanup khong lat co. Preflight
# loi la TU CHOI exit 2 voi 0 lenh goi DB.
# dot-3125: dong ba khe ho hinh thuc con lai. (1) Quet verify
# chi doc KHONG phan biet hoa thuong: T-SQL khong phan biet
# hoa thuong nen "delete ..." hay "exec sp_executesql
# N'delete ...'" chu thuong truoc day lot qua grep hoa.
# (2) Tu choi moi lenh gan lai @DryRun (SET @DryRun ... ke
# ca chu thuong/khong cach, va SELECT @DryRun = ...) trong
# cleanup: DECLARE = 1 dung mot dong chua du, SET = 0 sau do
# bien chay truc tiep thanh ghi that, SET = 1 vo hieu hoa
# --execute thanh thanh cong gia. (3) Kiem ke fake-seed la:
# moi tep *.sql (ke ca duoi .SQL hoa) trong thu muc nay phai
# nam trong so da biet 9 cleanup + 10 verify + 7 seed; tep
# SQL la (ho ZZFAKE moi chua vao so, chua co cleanup/verify/
# all-zero) la TU CHOI o ca ba che do, ke ca chay kho.
# dot-3133: bit khe hinh thuc da dong (SELECT INTO xuong
# dong/comment, SET/SELECT @DryRun compound va comment chen,
# FETCH INTO, OUTPUT). Preflight chuan hoa ma SQL truoc khi
# quet: bo comment dong va comment khoi (ke ca long nhau)
# nhung giu nguyen chuoi ky tu (dau comment trong chuoi khong
# an ma that sau chuoi), roi noi dong. Verify cam SELECT
# INTO / FETCH INTO / OUTPUT INTO o moi dang xuong dong hay
# comment chen; tham so OUTPUT cua sp_executesql (khong co
# INTO) van hop le. Cleanup cam gan lai @DryRun qua SET/
# SELECT compound (SET @x = 1, @DryRun = 0), comment chen
# quanh SET/@DryRun/dau =, FETCH ... INTO @DryRun, tham so
# @DryRun OUTPUT va OUTPUT ... INTO; DECLARE @DryRun phai
# dung mot lan. Can perl cho buoc chuan hoa; thieu perl la
# TU CHOI, khong quet thieu roi cho qua.
# dot-3138: bit khe EXEC cung dong, dau cham phay trong
# chuoi va lenh quan tri/rowset ngoai. (1) Truoc day quet
# EXEC cua verify xet tung dong va loai dong chua
# sp_executesql, nen "EXEC sp_executesql N'SELECT 1'; EXEC
# xp_cmdshell ..." cung dong lot qua, ke ca EXEC thu hai
# trong payload va EXECUTE(@sql). Nay ba so dem tren ban
# chuan hoa phai bang nhau: token EXEC/EXECUTE, token
# sp_executesql va dang hop le EXEC [sys.|dbo.]
# sp_executesql N'SELECT (verify) hay EXEC sp_executesql
# (cleanup, payload co the la @sql); chen chuoi/dinh danh
# gia mao khong can bang duoc vi moi dang gia deu tang ca
# ba so dem, EXEC that xau chi tang so dem thu nhat.
# (2) Dau cham phay trong chuoi/dinh danh duoc chuan hoa
# thanh khoang trang (chi trong ban quet, tep goc khong
# doi) nen khong con cat dut cac quet [^;]*: SELECT ';'
# INTO, SET @x = ';', @DryRun = 0 va DECLARE @x = ';',
# @DryRun bit = 0 deu bi tu choi. (3) Verify va cleanup
# cam SHUTDOWN/KILL/CHECKPOINT/OPENROWSET/OPENQUERY/
# OPENDATASOURCE (khong ghi nhung pha hoai/doc ngoai DB)
# va USE chi duoc toi NewtouchHIS_Base.
# dot-3152: bit bon khe con lai da chung minh tren ban sao
# tam o co so d9570ea55. (1) Gan compound @DryRun: quet cu
# chi bat "@DryRun =" nen "SET @DryRun -= 1;" va
# "SELECT @DryRun -= 1;" lat co kho 1 thanh 0 ma van qua
# preflight; nay moi toan tu gan compound (+= -= *= /= %=
# &= |= ^=) truc tiep va trong danh sach compound deu bi
# tu choi. (2) Ma hoa: tep verify nguyen ban UTF-16 co BOM
# chua DELETE lot qua moi quet byte ASCII (chu cai cach
# nhau bang byte NUL) trong khi sqlcmd doc tep Unicode;
# nay ca 26 tep SQL trong so khong duoc chua byte NUL hay
# BOM (UTF-8/UTF-16/UTF-32), chi UTF-8 khong BOM. (3) Kiem
# ke de quy: tep .sql an (.evil.sql), trong thu muc con,
# dang lien ket hay duoi kep (.sql.bak) truoc day khong bi
# thay vi glob chi xet cap tren cung; nay moi tep o bat ky
# dau duoi fake-seed ma ten chua ".sql" phai la dung mot
# trong 26 tep cap tren cung da biet, va tep an cap tren
# cung bi tu choi. (4) Verify cam them DENY, DISABLE/
# ENABLE TRIGGER, WAITFOR, RECONFIGURE, RAISERROR, SETUSER
# va goi y khoa UPDLOCK/XLOCK/TABLOCKX/HOLDLOCK (khong ghi
# dong nhung doi quyen/trigger, treo, doi cau hinh hay giu
# khoa ghi); cleanup cam them WAITFOR/RECONFIGURE.
# dot-3158: bit khe cong @DryRun, chi thi sqlcmd va pham vi
# DB, da chung minh tren ban sao tam o co so caed3b9df (moi
# pha hoai duoi day deu qua preflight cu). (1) Cong kho:
# truoc day chi kiem DECLARE @DryRun = 1 va cam gan lai, nen
# doi IF @DryRun = 1 thanh = 0, bo RETURN, chen lenh ghi
# truoc/trong cong, GOTO nhay qua cong hay them lenh ghi sau
# GO cuoi deu bien chay truc tiep thanh ghi that (RETURN chi
# thoat batch dau, sqlcmd van chay batch sau GO). Nay dung
# mot IF @DryRun = 1 BEGIN ... RETURN; END, vung truoc
# RETURN (truoc cong + trong cong) khong lenh ghi/EXEC/
# dieu khien IF/WHILE/GOTO/BEGIN/RETURN, cam GOTO.
# (2) Chi thi sqlcmd (rs2-sql.sh la sqlcmd): dong bat dau
# bang ':' (:!! chay shell, :r chen tep, :connect doi
# server), bien script $(...) ke ca trong comment, va GO
# co so dem (GO 2 lap batch) hay GO giua tep deu bi tu choi
# o cleanup/verify; GO chi duoc la dong cuoi khong so dem.
# (3) Verify cam NEXT VALUE FOR (tang sequence la ghi),
# BEGIN/COMMIT/ROLLBACK/SAVE TRANSACTION, CURSOR/
# SCROLL_LOCKS, goi y khoa SERIALIZABLE/REPEATABLEREAD/
# TABLOCK, REVERT va moi SET ngoai NOCOUNT/@bien (SET
# NOEXEC lam verify/cleanup thanh cong gia ma khong chay);
# cleanup cam SET NOEXEC/PARSEONLY/FMTONLY/ROWCOUNT/
# IDENTITY_INSERT/CONTEXT_INFO/TRANSACTION ISOLATION.
# (4) Pham vi DB: ten bon phan (linked server) va dang
# DB..bang bi cam; ten ba phan chi duoc bat dau
# NewtouchHIS_Base/NewtouchHIS_Sett. (5) Tep trong so
# khong duoc la lien ket (symlink) tro ra ngoai so.
# dot-3180: bit sau ho khe ho dot-3176 da chung minh tren
# ban sao tam. (1) ELSE/IF/BEGIN/WHILE trong cong kho va
# ELSE gan ngay sau END cua cong bi tu choi (ELSE long
# giau lenh ghi khoi vung quet, chay kho van ghi that).
# (2) Chi thi sqlcmd quet tren tep GOC theo dong nhu bien
# $(...): dong bat dau ':'/'!!'/'ED' ke ca trong comment
# khoi, GO tren tep goc chi duoc la dong cuoi khong so dem
# (GO trong comment tach batch, RETURN chi thoat batch
# dau). (3) Byte FF va CR khong di kem LF (CR/FF dau dong
# truoc chi thi) bi tu choi; CRLF cuoi dong van hop le.
# (4) Cleanup cam them SET SHOWPLAN_ALL/TEXT/XML (thanh
# cong gia nhu NOEXEC). (5) Cleanup/verify cam SQL dong
# dung bang CHAR()/NCHAR()/CONCAT()/CONCAT_WS() (tu khoa
# ghi khong xuat hien dang chu de quet); seed khong bi
# cong dieu phoi goi nen khong ap dung, kieu char(1) trong
# seed khong bi chan oan. (6) Ca thu muc fake-seed la
# symlink/duong dan qua symlink, tep trong so la hardlink
# (nlink > 1), script goi qua symlink va RS2_SQL la
# symlink deu bi tu choi. Con lai ghi thang: verify doc
# qua synonym/view/ham ngoai so va noi dung RS2_SQL van
# ngoai mo hinh hinh thuc, parent ra diff + doi chieu ma
# bam truoc --execute; kiem tra ve khong la cong cuoi.
# dot-3193: bit khe con lai da chung minh tren ban sao tam
# o co so 2dddfa644 (moi pha hoai duoi day deu qua
# preflight dot-3180 voi trang thai 0). (1) ELSE truoc
# cong: "IF 1 = 1 SELECT 1; ELSE IF @DryRun = 1 BEGIN
# ... RETURN; END" lam cong kho thanh nhanh ELSE khong
# bao gio chay, lenh ghi phia sau chay that ca khi chay
# kho truc tiep; nay ELSE ngoai CASE trong vung truoc
# cong bi tu choi (CASE ... ELSE hop le khong chan oan,
# dem ELSE truoc cong khong duoc vuot dem CASE).
# (2) Thoat som gia thanh cong: verify chua RETURN bat
# ky dau, dong sqlcmd EXIT/QUIT/RESET tren tep goc, hay
# cleanup chua RETURN sau cong (ngoai mau COL_LENGTH
# no-op cua ho must-change) deu bi tu choi, vi verify
# thoat truoc khi dem va cleanup thoat truoc khi xoa
# deu bao thanh cong gia ma so dem khong ve khong.
# (3) SQL dong dung chuoi ngoai CHAR/CONCAT: noi chuoi
# bang dau + quanh chuoi ('...' + N'...', += N'...') va
# REPLACE()/FORMATMESSAGE()/STUFF()/STRING_AGG()/
# TRANSLATE() dung tu khoa ghi khong xuat hien dang chu
# (DEL + ETE, DELXETE bo X) bi tu choi o cleanup/verify.
# (4) Byte VT (0x0B) nhu FF/CR la: VT dau dong truoc
# chi thi sqlcmd bi tu choi. (5) RS2_SQL dang ten tran
# qua PATH, qua symlink thu muc cha, hay hardlink deu
# bi tu choi nhu symlink truc tiep dot-3180; noi dung
# RS2_SQL dung ban van ngoai mo hinh hinh thuc.
# dot-3200: bit khe con lai da chung minh tren ban sao tam
# o co so bebe193d9 (moi pha hoai duoi day deu qua
# preflight dot-3193 voi trang thai 0). (1) TRY/CATCH nuot
# loi: verify BEGIN TRY ... dem ... END TRY BEGIN CATCH
# SELECT 0 END CATCH bao khong gia khi dem loi, cleanup
# TRY/CATCH nuot loi xoa bao thanh cong gia; WHILE 1 = 0
# boc phan dem va WHILE treo cung qua. Nay cleanup/verify
# cam BEGIN/END TRY/CATCH, WHILE/BREAK/CONTINUE va THROW
# (tep trong so khong dung; TRY_CAST hop le khong bi chan).
# (2) Giai ma SQL dong: CAST(0x... AS nvarchar),
# CONVERT/TRY_CONVERT, REVERSE(), SUBSTRING(), FORMAT(),
# LEFT()/RIGHT() dung tu khoa ghi khong xuat hien dang chu
# (hex/dao chuoi) roi EXEC sp_executesql @s o cleanup;
# nay cam ca ho giai ma va literal hex 0x... o
# cleanup/verify (TRY_CAST va LEFT JOIN hop le giu nguyen).
# (3) Byte dieu khien C0 khac (ESC/BS/BEL...) va DEL truoc
# chi thi sqlcmd qua preflight cu chi cam FF/VT/CR la; nay
# moi byte C0 ngoai tab/LF/CR va DEL deu bi tu choi.
# (4) Kiem ke: symlink thu muc con (find khong xuong theo
# lien ket nen evil.sql ben trong khong bi thay), FIFO/
# socket/device va thu muc ten *.sql deu lot find -type
# f/l cu; nay kiem ke moi loai muc, symlink bat ky ten nao
# trong fake-seed va muc khong phai tep thuong/thu muc
# deu bi tu choi (thu muc thuong van duoc duyet de bat
# evil.sql ben trong nhu dot-3152). (5) Cleanup cam them
# SET LOCK_TIMEOUT/DEADLOCK_PRIORITY/
# QUERY_GOVERNOR_COST_LIMIT (treo/doi hanh vi khoa).
# Con lai ghi thang: synonym/view/ham ngoai so, dieu kien
# IF 1 = 0 boc phan dem, so dem viet cung, noi dung
# RS2_SQL va PATH chua cong cu gia (perl/find/grep) van
# ngoai mo hinh hinh thuc, parent ra diff + doi chieu ma
# bam + PATH sach truoc --execute.
# dot-3225: bit khe con lai da chung minh tren ban sao tam
# o co so 54ca40746 (moi pha hoai duoi day deu qua
# preflight dot-3200 voi trang thai 0, rieng RS2_SQL FIFO
# treo qua timeout). (1) SQL dong noi bien: cleanup dung
# @a + @b hay @s += @b ghep tu khoa ghi khong xuat hien
# dang chu (dot-3193 chi cam noi quanh dau nhay); nay
# cleanup cam @bien + / + @bien / += (tep cleanup trong
# so khong dung; cong so @vendor + @c trong verify la hop
# le va verify chi EXEC sp_executesql N'SELECT nen khong
# ap dung cho verify). (2) SET doi ngu nghia cleanup:
# IMPLICIT_TRANSACTIONS ON de giao dich mo roi rollback
# khi ngat ket noi (thanh cong gia), ANSI_NULLS/
# QUOTED_IDENTIFIER/CONCAT_NULL_YIELDS_NULL/ARITHABORT/
# NUMERIC_ROUNDABORT/ANSI_WARNINGS/ANSI_PADDING/
# CURSOR_CLOSE_ON_COMMIT doi pham vi xoa/phan tich; nay
# vao danh sach SET nguy hiem cua cleanup (verify da cam
# moi SET ngoai NOCOUNT/@bien tu dot-3158). (3) Giao dich
# lech: cleanup them BEGIN TRANSACTION khong COMMIT thi
# xoa xong rollback khi ngat ket noi; nay so BEGIN TRAN
# phai bang so COMMIT va cam ROLLBACK/SAVE TRAN o cleanup
# (ca 9 cleanup trong so deu dung 1 BEGIN/1 COMMIT).
# (4) Dieu kien hang so: verify IF 1 = 0 boc phan dem,
# CASE WHEN 1 = 0 va WHERE/AND 1 = 0 lam so dem ve khong
# gia; nay cleanup/verify cam so sanh hang so so-so va
# chuoi-chuoi (tep trong so khong dung). So dem viet cung
# SELECT 0 tran van ngoai mo hinh, ghi thang ton dong.
# (5) Giai ma con lai: DECOMPRESS/COMPRESS/
# DECRYPTBYPASSPHRASE/ENCRYPTBYPASSPHRASE/OPENJSON/
# OPENXML dung SQL dong khong qua danh sach dot-3200; nay
# vao ho giai ma bi cam o cleanup/verify. (6) RS2_SQL la
# FIFO/socket/device qua kiem tra -x va treo wrapper; nay
# RS2_SQL phai la tep thuong. Con lai ghi thang: synonym/
# view/ham ngoai so, so dem viet cung, noi chuoi qua ket
# qua ham, noi dung RS2_SQL va PATH chua cong cu gia van
# ngoai mo hinh hinh thuc, parent ra diff + doi chieu ma
# bam + PATH sach truoc --execute.
# dot-3232: bit khe con lai da chung minh tren ban sao tam
# o co so 4b37c4faf (moi pha hoai duoi day deu qua
# preflight dot-3225 voi trang thai 0, verify gia lap goi
# du 10 lenh). (1) Dieu kien hang so dang khac: (1) = (0),
# 1.0 = 0.0, -1 = 1, 1 - 1 = 1, NOT (1 = 1), 'a' LIKE 'b',
# 1 IN (0, 2), 1 BETWEEN 2 AND 3, NULL IS NOT NULL va
# LEN('') = 1 deu lam so dem ve khong gia ma quet dot-3225
# chi bat so nguyen/chuoi tran; nay danh gia ca dang ngoac/
# thap phan/ky hieu khoa hoc/dau am/so hoc/NOT/LIKE/IN/
# BETWEEN/NULL va ham tren hang so (LEN/DATALENGTH/ASCII/
# UNICODE/CHARINDEX/PATINDEX/ABS/SIGN). CASE WHEN 1 = 1
# hop le va IN tren cot/bien giu nguyen. (2) TOP 0/FETCH
# NEXT 0 boc phan dem thanh khong dong; nay cam o
# cleanup/verify (tep trong so khong dung TOP). (3) Noi
# qua ket qua ham/ngoac bien: TRIM(@a) + TRIM(@b) va
# (@a) + (@b) dung SQL dong qua danh sach dot-3225; nay
# cam TRIM/LTRIM/RTRIM/UPPER/LOWER va noi (@bien) +/+
# (@bien)/END + o cleanup (cong (SELECT COUNT...) hop le
# cua ho 137 giu nguyen). (4) Giai ma con lai:
# JSON_VALUE/JSON_QUERY, phuong thuc XML .value()/.query()/
# .nodes()/.exist()/.modify(), STRING_SPLIT, QUOTENAME,
# PARSENAME dung SQL dong; nay vao ho giai ma bi cam.
# (5) Giao dich: BEGIN DISTRIBUTED TRANSACTION khong duoc
# dem va chuoi 'COMMIT' can bang gia BEGIN TRAN them (dem
# tren ban con chuoi); nay dem BEGIN [DISTRIBUTED] TRAN
# tren ban da bo chuoi, ROLLBACK/SAVE cung tren ban do.
# (6) SET XACT_ABORT OFF o cleanup: loi xoa khong rollback
# giao dich, COMMIT phan con lai thanh thanh cong gia; ca
# 9 cleanup trong so deu SET XACT_ABORT ON nen chi cam OFF.
# Con lai ghi thang: synonym/view/ham ngoai so, so dem
# viet cung, dieu kien qua OBJECT_ID/COL_LENGTH gia mao,
# noi dung RS2_SQL va PATH chua cong cu gia van ngoai mo
# hinh hinh thuc, parent ra diff + doi chieu ma bam + PATH
# sach truoc --execute.
# dot-3244: bit khe con lai da chung minh tren ban sao tam
# o co so 9b8077b78 (moi pha hoai duoi day deu qua
# preflight dot-3232 voi trang thai 0, verify gia lap goi
# du 10 lenh). (1) TOP bieu thuc/OFFSET/FETCH: TOP (1 - 1),
# TOP (@z), OFFSET 1 ROWS an dong tong hop va FETCH NEXT
# (2 - 2) boc phan dem ma dot-3232 chi cam TOP 0/FETCH
# NEXT 0 tran; nay cam moi TOP dang cu phap that (TOP
# theo sau la ngoac/so/bien), OFFSET va FETCH NEXT/FIRST
# o cleanup/verify (tep trong so khong dung; chuoi
# 'ZZFAKE137/TOP ZERO' va @topCode khong phai TOP cu phap).
# (2) Ham hang so: IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/YEAR
# va ISNULL(NULL, 0)/COALESCE(NULL, 0) dung gia tri khong
# gia/dieu kien sai ma dot-3232 chi cam ham chuoi/so hoc
# tren hang so; nay cam ho ham do (tep trong so khong
# dung) va ISNULL/COALESCE doi so dau hang so, giu
# ISNULL/COALESCE tren cot/bien va GETDATE() server_time.
# (3) Bitwise: COUNT(*) & 0, (1 ^ 1) = 1, ~0 = 0 triet
# tieu/loc dem; nay cam & | ^ ~ o cleanup/verify (tep
# trong so khong dung ke ca trong chuoi). (4) Subquery
# hang so: NOT EXISTS (SELECT 1), IN (SELECT N'...'),
# (SELECT 0) loc/dung so dem khong gia; nay cam subquery
# chon hang so khong FROM, giu EXISTS (SELECT 1 FROM ...)
# va (SELECT COUNT...) hop le. (5) Triet tieu COUNT:
# COUNT(*) - COUNT(*), COUNT(*) * 0 va subquery COUNT tru
# nhau lam tong ve khong gia; nay cam tru/nhan/chia/chia
# du quanh COUNT va @bien tru chinh no, giu cong don
# (SELECT COUNT...) va @vendor + @c. (6) COLLATE:
# Account COLLATE ..._CS_AS LIKE 'zzfake%' doi quy tac
# hoa thuong lam dem ve khong gia; nay cam COLLATE.
# (7) SET ANSI_DEFAULTS/DATEFORMAT (kem DATEFIRST/
# LANGUAGE) o cleanup doi ngu nghia so sanh/phan tich
# ngay; verify da cam moi SET ngoai NOCOUNT/@bien tu
# dot-3158. (8) Khoa cau truc alias must_be_0: doi ten,
# thieu, trung hay them alias must_be_0 la trong verify
# deu qua preflight cu; nay moi verify khoa dung da tap
# alias trong so (must-change 2, 142 co 2, 146 co 3, con
# lai 1) va tong token must_be_0. Con lai ghi thang:
# synonym/view/ham ngoai so, so dem viet cung SELECT 0
# tran khong alias trong so, dieu kien qua OBJECT_ID/
# COL_LENGTH gia mao, noi dung RS2_SQL va PATH chua cong
# cu gia van ngoai mo hinh hinh thuc, parent ra diff +
# doi chieu ma bam + PATH sach truoc --execute.
# dot-3251: bit khe con lai da chung minh tren ban sao tam
# o co so 7f3379bbf (47 dang pha hoai duoi day deu qua
# preflight dot-3244 voi trang thai 0, verify gia lap goi
# du 10 lenh). (1) Dinh dang tap dong: TABLESAMPLE (0
# PERCENT), FOR SYSTEM_TIME, PIVOT, FOR JSON/XML, EXCEPT/
# INTERSECT, UNION khong ALL, GROUP BY/HAVING, DISTINCT,
# CROSS/OUTER APPLY va OPTION hint boc/an/trung lap phan
# dem; tep trong so chi UNION ALL, khong cac dang nay.
# (2) Goi y bang doc ban/skipping: WITH (READPAST) va ho
# READUNCOMMITTED/NOWAIT/FORCESEEK; WITH (NOLOCK) hop le
# cua ho 139/153 giu nguyen. (3) So sanh cot/bien voi
# chinh no (Account <> Account, CASE WHEN Account =
# Account THEN 0) loc/dung so dem khong gia; gan
# SET @vendor = @vendor + @c hop le giu nguyen. (4) Gia
# tri hang so dung san: CASE THEN 0/NULL, SUM(0), MIN/
# MAX/AVG, ROW_NUMBER/OVER, VALUES (0)/('0'), SELECT 0/
# '0' tran khong FROM; SUM(CASE THEN 1 ELSE 0), VALUES
# ten bang ho 139 va SELECT 1 FROM EXISTS giu nguyen.
# (5) Nguon rong: bang bien DECLARE @t TABLE, bang tam
# #temp, FROM/JOIN @t dem ve khong gia. (6) Gan compound
# va triet tieu con lai: @t -= @t, @t * 0, -COUNT(*),
# 0 / COUNT(*) (dot-3244 chi cam COUNT - COUNT/COUNT * 0
# va @bien tru chinh no dang tru tran). (7) Ham moi
# truong/thoi gian/toan hoc: DATEADD, SQUARE(0), @@SPID,
# IS_SRVROLEMEMBER, TRY_CAST hang so; GETDATE(),
# OBJECT_ID/COL_LENGTH va TRY_CAST tren cot giu nguyen,
# cleanup chi @@ROWCOUNT. (8) CONTAINS/FREETEXT/MATCH va
# SEND/RECEIVE broker ngoai so. (9) Danh sach trang SET:
# chi SET NOCOUNT ON, SET XACT_ABORT ON, SET @bien va
# UPDATE SET cot; SET NOCOUNT OFF/TEXTSIZE/STATISTICS
# XML o cleanup/verify deu bi tu choi. (10) Cleanup cam
# lenh quan tri/DDL ngoai so DBCC/BACKUP/RESTORE/INSERT/
# CREATE/TRUNCATE/MERGE/GRANT/REVOKE/DENY/DISABLE-ENABLE
# TRIGGER/SELECT INTO/CURSOR/FETCH ABSOLUTE va ALTER/
# DROP ngoai ALTER TABLE ... DROP COLUMN, DROP TABLE/
# COLUMN hop le cua ho 139/153. (11) Ca 26 tep trong so
# phai la UTF-8 hop le (byte hong/overlong trong comment
# hay seed truoc day qua preflight vi chi cam NUL/BOM).
# Con lai ghi thang: synonym/view/ham ngoai so, so dem
# viet cung co FROM (SELECT 0 AS x FROM bang), doi ma/
# mau ZZFAKE/bang/cot tai cho, OBJECT_ID/COL_LENGTH gia
# mao, NOLOCK hop le ho 139/153, noi dung RS2_SQL va
# PATH chua cong cu gia van ngoai mo hinh hinh thuc,
# parent ra diff + doi chieu ma bam + PATH sach truoc
# --execute.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RS2_SQL="${RS2_SQL:-$HOME/workspace/rs2-sql.sh}"
DB="NewtouchHIS_Base"

# Thu tu an toan theo phu thuoc: co must-change -> vai tro
# demo -> chuyen gia hoi chan -> cap quyen 149 -> menu 146 ->
# tai khoan root 142 (gom khoa/phong ma ZZFAKE) -> to chuc
# 137/TOP (sau khi user/staff/dept tham chieu da don) ->
# 153 truoc 139 (153 sua mien gia tri dong 139).
CLEANUPS=(
  cleanup-zzfake-must-change.sql
  cleanup-demo-zzfake3036.sql
  cleanup-zzfake169-consult.sql
  cleanup-zzfake149-isroot-grant.sql
  cleanup-zzfake146-menu.sql
  cleanup-zzfake142-root.sql
  cleanup-zzfake137-top.sql
  cleanup-zzfake153.sql
  cleanup-zzfake139.sql
)
VERIFIES=(
  verify-zzfake-must-change.sql
  verify-demo-zzfake3036.sql
  verify-zzfake169-consult.sql
  verify-zzfake149-isroot-grant.sql
  verify-zzfake146-menu.sql
  verify-zzfake142-root.sql
  verify-zzfake137-top.sql
  verify-zzfake153.sql
  verify-zzfake139.sql
  verify-zzfake-all-zero.sql
)
# dot-3104: ca 9 cleanup deu co @DryRun noi bo mac dinh 1.
DRYRUN_SCRIPTS=" cleanup-zzfake-must-change.sql cleanup-demo-zzfake3036.sql cleanup-zzfake169-consult.sql cleanup-zzfake149-isroot-grant.sql cleanup-zzfake146-menu.sql cleanup-zzfake142-root.sql cleanup-zzfake137-top.sql cleanup-zzfake153.sql cleanup-zzfake139.sql "
# dot-3125: so seed da biet (wrapper khong bao gio goi seed,
# nhung kiem ke de ho ZZFAKE moi khong lot ngoai so). Cung
# 9 cleanup + 10 verify o tren la toan bo 26 tep SQL hop le.
SEEDS=(
  seed-demo-zzfake3036.sql
  seed-zzfake139.sql
  seed-zzfake142-root.sql
  seed-zzfake146-menu.sql
  seed-zzfake149-isroot-grant.sql
  seed-zzfake153.sql
  seed-zzfake169-consult.sql
)

fail_preflight() {
  echo "TU CHOI (preflight dot-3116): $1; 0 lenh goi DB." >&2
  exit 2
}

# Dem so lan xuat hien cua mot chuoi co dinh trong file.
count_fixed() {
  # Dem bang bash thuan, khong spawn grep/wc cho tung tep:
  # preflight chay o ca ba che do nen phai nhanh duoi tai.
  local content n=0
  content="$(<"$1")"
  while [[ "$content" == *"$2"* ]]; do
    content="${content#*"$2"}"
    n=$((n + 1))
  done
  echo "$n"
}

# dot-3133: chuan hoa ma SQL de quet hinh thuc khong bi
# xuong dong/comment danh lua. Bo comment -- den cuoi dong
# va comment khoi /* */ (long nhau), thay bang khoang trang;
# giu nguyen chuoi '...' (ke ca '' thoat), dinh danh [...]
# va "..." nen dau comment trong chuoi/dinh danh khong an
# ma that phia sau, va tu khoa trong chuoi van bi quet nhu
# truoc. Khong phai trinh phan tich T-SQL day du.
# Dem so khop cua mot bieu thuc grep -E khong phan biet hoa
# thuong trong chuoi da noi dong (dot-3138).
count_matches() {
  local n
  n="$(printf '%s' "$1" | grep -oiE "$2" | wc -l || true)"
  echo "${n//[[:space:]]/}"
}

declare -A NORMALIZED_CODE=()
declare -A PREFLIGHT_FLAGS=()
# dot-3158: co hinh thuc do perl tinh tren ban chuan hoa
# (cong @DryRun, chi thi sqlcmd, GO, pham vi DB, SET nguy
# hiem, lenh verify khong chi doc). Bash chi doc co, khong
# spawn grep rieng cho tung dang.
has_flag() {
  case ",${PREFLIGHT_FLAGS[$1]:-}," in
    *",$2,"*) return 0 ;;
    *) return 1 ;;
  esac
}
load_normalized_code() {
  # Mot lan goi perl duy nhat chuan hoa ca 26 tep SQL trong
  # so (9 cleanup + 10 verify + 7 seed, seed chi kiem ma
  # hoa dot-3152); ban ghi cach nhau bang RS/US, hai ky tu dieu
  # khien nay bi thay bang khoang trang trong ban chuan hoa
  # nen khong the gia mao ranh gioi ban ghi.
  command -v perl >/dev/null 2>&1 || fail_preflight "thieu perl cho chuan hoa preflight dot-3133"
  local record name rest
  while IFS= read -r -d $'\x1e' record; do
    name="${record%%$'\x1f'*}"
    rest="${record#*$'\x1f'}"
    NORMALIZED_CODE["$name"]="${rest%$'\x1f'*}"
    PREFLIGHT_FLAGS["$name"]="${rest##*$'\x1f'}"
  done < <(perl - "$@" <<'PERL'
use strict;
use warnings;
use Encode qw(decode FB_CROAK);
for my $file (@ARGV) {
  open(my $fh, '<', $file) or die "open $file: $!";
  local $/;
  my $src = <$fh>;
  close($fh);
  $src = '' unless defined $src;
  # dot-3152: tu choi byte NUL va BOM moi dang. Tep UTF-16
  # chua DELETE lot qua quet ASCII vi chu cai cach nhau
  # bang NUL, nhung sqlcmd van doc tep Unicode co BOM; tep
  # trong so chi duoc la UTF-8 khong BOM, khong NUL.
  die "tep $file chua byte NUL (ma hoa la, dot-3152)"
    if index($src, "\0") >= 0;
  die "tep $file chua BOM (ma hoa la, dot-3152)"
    if $src =~ /\A(?:\xEF\xBB\xBF|\xFF\xFE|\xFE\xFF)/;
  # dot-3251: ca 26 tep phai la UTF-8 hop le; byte hong/
  # overlong/surrogate trong comment hay seed truoc day
  # qua preflight vi dot-3152 chi cam NUL/BOM.
  my $utf8_bad = 0;
  my $utf8_copy = $src;
  eval { decode('UTF-8', $utf8_copy, FB_CROAK); 1 }
    or $utf8_bad = 1;
  my $out = '';
  my $i = 0;
  my $len = length($src);
  while ($i < $len) {
    my $two = substr($src, $i, 2);
    if ($two eq '--') {
      my $nl = index($src, "\n", $i);
      if ($nl < 0) { $out .= ' '; last; }
      $out .= " \n";
      $i = $nl + 1;
      next;
    }
    if ($two eq '/*') {
      my $depth = 1;
      $i += 2;
      while ($i < $len && $depth > 0) {
        my $pair = substr($src, $i, 2);
        if ($pair eq '/*') { $depth++; $i += 2; }
        elsif ($pair eq '*/') { $depth--; $i += 2; }
        else { $i++; }
      }
      $out .= ' ';
      next;
    }
    my $ch = substr($src, $i, 1);
    if ($ch eq "'" || $ch eq '"' || $ch eq '[') {
      my $close = $ch eq '[' ? ']' : $ch;
      $out .= $ch;
      $i++;
      while ($i < $len) {
        my $c = substr($src, $i, 1);
        # dot-3138: ';' trong chuoi/dinh danh khong phai
        # ranh gioi lenh; thay bang khoang trang trong ban
        # quet de khong cat dut cac quet [^;]* (SELECT ';'
        # INTO, SET @x = ';', @DryRun = 0). Tep goc va
        # payload thuc thi khong bi doi.
        $out .= $c eq ';' ? ' ' : $c;
        $i++;
        if ($c eq $close) {
          if ($i < $len && substr($src, $i, 1) eq $close) {
            $out .= $close;
            $i++;
            next;
          }
          last;
        }
      }
      next;
    }
    $out .= $ch;
    $i++;
  }
  $out =~ tr/\x1e\x1f/  /;
  # dot-3158: co hinh thuc tren ban chuan hoa. Chuoi ky tu
  # van duoc quet nhu cac quet truoc (hinh thuc, khong phai
  # phan tich T-SQL day du); tep trong so khong chua cac
  # dang bi cam ke ca trong chuoi.
  my @flags;
  my $joined = $out;
  $joined =~ tr/\n/ /;
  my @lines = grep { /\S/ } split(/\n/, $out);
  my @go_at = grep { $lines[$_] =~ /^\s*GO\b/i } 0 .. $#lines;
  if (@go_at > 1
      || (@go_at && ($go_at[0] != $#lines
                     || $lines[$go_at[0]] !~ /^\s*GO\s*;?\s*$/i))) {
    push @flags, 'go_bad';
  }
  push @flags, 'sqlcmd_directive' if $out =~ /^[ \t]*:/m;
  push @flags, 'sqlcmd_var' if index($joined, '$(') >= 0;
  # dot-3180: quet tep goc theo dong (sqlcmd la trinh xu
  # ly theo dong, khong hieu comment T-SQL) va byte dieu
  # khien la. Chi ap dung o bash cho cleanup/verify; seed
  # co GO giua tep va kieu char(1) hop le vi wrapper
  # khong bao gio goi seed.
  # dot-3200: moi byte C0 ngoai tab/LF/CR va DEL (ESC/BS/
  # BEL truoc chi thi sqlcmd) cung bi tu choi nhu FF/VT.
  push @flags, 'ctrl_bad'
    if $src =~ /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/
    || $src =~ /\r(?!\n)/;
  my @raw_lines = split(/\n/, $src, -1);
  my $last_nonempty = -1;
  for my $idx (0 .. $#raw_lines) {
    $last_nonempty = $idx if $raw_lines[$idx] =~ /\S/;
  }
  for my $idx (0 .. $#raw_lines) {
    my $line = $raw_lines[$idx];
    $line =~ s/\r\z//;
    if ($line =~ /^[ \t]*(?::|!!)/
        || $line =~ /^[ \t]*(?:ED|EXIT|QUIT|RESET)[ \t]*;?[ \t]*$/i) {
      push @flags, 'raw_sqlcmd';
      last;
    }
    if ($line =~ /^[ \t]*GO\b/i
        && !($idx == $last_nonempty
             && $line =~ /^[ \t]*GO[ \t]*;?[ \t]*$/i)) {
      push @flags, 'raw_go_bad';
      last;
    }
  }
  push @flags, 'dynamic_char'
    if $joined =~ /\b(?:N?CHAR|CONCAT|CONCAT_WS)\s*\(/i;
  # dot-3193: dung SQL dong bang noi chuoi/ham bien doi
  # chuoi (tu khoa ghi khong xuat hien dang chu de quet).
  push @flags, 'dynamic_build'
    if $joined =~ /\b(?:REPLACE|FORMATMESSAGE|STUFF|STRING_AGG|TRANSLATE)\s*\(/i
    || $joined =~ /'\s*\+|\+\s*N?'|\+=\s*N?'/;
  # dot-3200: giai ma SQL dong (hex/dao/cat/dinh dang chuoi)
  # va dieu khien nuot loi/boc dem (TRY/CATCH, WHILE, THROW).
  # TRY_CAST va LEFT JOIN hop le: CAST can ranh gioi tu va
  # LEFT/RIGHT can dau ngoac ham.
  push @flags, 'dynamic_decode'
    if $joined =~ /\b(?:CAST|CONVERT|TRY_CONVERT|REVERSE|SUBSTRING|FORMAT|LEFT|RIGHT|DECOMPRESS|COMPRESS|DECRYPTBYPASSPHRASE|ENCRYPTBYPASSPHRASE|OPENJSON|OPENXML|JSON_VALUE|JSON_QUERY|STRING_SPLIT|QUOTENAME|PARSENAME|TRIM|LTRIM|RTRIM|UPPER|LOWER)\s*\(/i
    || $joined =~ /\.\s*(?:value|query|nodes|exist|modify)\s*\(/i
    || $joined =~ /\b0x[0-9A-Fa-f]{2,}\b/;
  # dot-3232: TOP 0/FETCH NEXT 0 boc phan dem thanh khong
  # dong (so dem ve khong gia); tep trong so khong dung TOP,
  # ZZFAKE_TOP khong phai TOP vi khong co ranh gioi tu.
  push @flags, 'top_zero'
    if $joined =~ /\bTOP\s*\(?\s*0\s*\)?\b/i
    || $joined =~ /\bFETCH\s+NEXT\s+0\b/i;
  # dot-3244: TOP bieu thuc/OFFSET/FETCH bieu thuc boc/an
  # phan dem (TOP (1 - 1), TOP (@z), OFFSET 1 ROWS,
  # FETCH NEXT (2 - 2)); chuoi 'ZZFAKE137/TOP ZERO' va
  # @topCode khong phai TOP cu phap nen khong chan oan.
  push @flags, 'top_offset_expr'
    if $joined =~ /\bTOP\s*(?:\(|\d|\@)/i
    || $joined =~ /\bOFFSET\b/i
    || $joined =~ /\bFETCH\s+(?:NEXT|FIRST)\b/i;
  # dot-3244: ham hang so dung gia tri/dieu kien gia
  # (IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/YEAR, ISNULL(NULL, 0));
  # ISNULL/COALESCE tren cot/bien va GETDATE() giu nguyen.
  push @flags, 'const_function'
    if $joined =~ /\b(?:IIF|CHOOSE|NULLIF|FLOOR|CEILING|ROUND|POWER|SQRT|ISNUMERIC|DATEDIFF|DATEPART|YEAR|MONTH|DAY)\s*\(/i
    || $joined =~ /\b(?:ISNULL|COALESCE)\s*\(\s*(?:NULL\b|[-+]?(?:\d+(?:\.\d+)?|\.\d+)|N?')/i;
  # dot-3244: bitwise triet tieu/loc dem (COUNT(*) & 0,
  # (1 ^ 1) = 1, ~0 = 0); tep trong so khong dung & | ^ ~
  # ke ca trong chuoi (dau ~ chi o comment da bi bo).
  push @flags, 'bitwise_op' if $joined =~ /[&|^~]/;
  # dot-3244: subquery hang so khong FROM loc/dung so dem
  # khong gia (NOT EXISTS (SELECT 1), IN (SELECT N'...'),
  # (SELECT 0)); EXISTS (SELECT 1 FROM ...) giu nguyen.
  push @flags, 'const_subquery'
    if $joined =~ /\(\s*SELECT\s+(?:[-+]?(?:\d+(?:\.\d+)?|\.\d+)|NULL|N?'(?:[^']|'')*')\s*(?:AS\s+\[?\w+\]?\s*)?\)/i;
  # dot-3244: triet tieu COUNT (COUNT(*) - COUNT(*),
  # COUNT(*) * 0, subquery COUNT tru nhau, @bien tru
  # chinh no); cong don (SELECT COUNT...) giu nguyen.
  push @flags, 'count_cancel'
    if $joined =~ /\bCOUNT\s*\([^)]*\)\s*[-*\/%]/i
    || $joined =~ /[-*\/%]\s*\(?\s*SELECT\s+COUNT\b/i
    || $joined =~ /\)\s*-\s*\(\s*SELECT\s+COUNT\b/i
    || $joined =~ /(\@\w+)\s*-\s*\1\b/
    || $joined =~ /\b0\s*\*\s*[\@\(]/
    || $joined =~ /\)\s*\*\s*0\b/;
  # dot-3244: COLLATE doi quy tac hoa thuong/dau lam dem
  # ve khong gia (COLLATE ..._CS_AS LIKE 'zzfake%').
  push @flags, 'collate_bad' if $joined =~ /\bCOLLATE\b/i;
  # dot-3251: dinh dang tap dong boc/an/trung lap phan dem
  # (TABLESAMPLE 0, SYSTEM_TIME, PIVOT, FOR JSON, EXCEPT,
  # UNION khong ALL, GROUP BY/HAVING, DISTINCT, APPLY,
  # OPTION); tep trong so chi UNION ALL.
  push @flags, 'rowset_shape'
    if $joined =~ /\bTABLESAMPLE\b/i
    || $joined =~ /\bFOR\s+SYSTEM_TIME\b/i
    || $joined =~ /\b(?:PIVOT|UNPIVOT)\b/i
    || $joined =~ /\bFOR\s+(?:XML|JSON)\b/i
    || $joined =~ /\b(?:EXCEPT|INTERSECT)\b/i
    || $joined =~ /\bUNION\s+(?!ALL\b)/i
    || $joined =~ /\bGROUP\s+BY\b/i
    || $joined =~ /\bHAVING\b/i
    || $joined =~ /\bDISTINCT\b/i
    || $joined =~ /\b(?:ROLLUP|CUBE)\b/i
    || $joined =~ /\b(?:CROSS|OUTER)\s+APPLY\b/i
    || $joined =~ /\bOPTION\s*\(/i;
  # dot-3251: goi y bang doc ban/bo qua dong (READPAST,
  # NOWAIT, READUNCOMMITTED, FORCESEEK, WITH (INDEX...));
  # WITH (NOLOCK) hop le cua ho 139/153 giu nguyen.
  push @flags, 'table_hint_bad'
    if $joined =~ /\bWITH\s*\(\s*(?!NOLOCK\s*\))/i
    || $joined =~ /\b(?:READUNCOMMITTED|READPAST|NOWAIT|ROWLOCK|PAGLOCK|FORCESEEK|FORCESCAN|READCOMMITTED)\b/i
    || $joined =~ /\b(?:LOOP|HASH|MERGE|REMOTE)\s+JOIN\b/i;
  # dot-3251: so sanh cot/bien voi chinh no loc/dung so
  # dem khong gia (Account <> Account, CASE WHEN Account
  # = Account THEN 0); gan SET/SELECT @bien = @bien + ...
  # hop le (cong don @vendor) va object_id = OBJECT_ID(...)
  # khong chan oan.
  my $self = $joined;
  $self =~ s/[\[\]"]//g;
  $self =~ s/\s*\.\s*/./g;
  my $self_bad = 0;
  while ($self =~ /(?<![\w.@])((?:@\w+|[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?))\s*(=|<>|!=|<=|>=|<|>)\s*\1(?![\w.])(?!\s*\()/gi) {
    my ($lhs, $op) = ($1, $2);
    my $before = substr($self, 0, $-[0]);
    next if $lhs =~ /\A@/ && $op eq '='
      && $before =~ /(?:\bSET|\bSELECT|,)\s*\z/i;
    $self_bad = 1;
    last;
  }
  if (!$self_bad) {
    while ($self =~ /(?<![\w.@])((?:@\w+|[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?))\s+IS\s+(?:NOT\s+)?DISTINCT\s+FROM\s+\1(?![\w.])(?!\s*\()/gi) {
      $self_bad = 1;
      last;
    }
  }
  push @flags, 'self_compare' if $self_bad;
  # dot-3251: gia tri hang so dung san (CASE THEN 0 ELSE
  # COUNT/@bien, SUM(0), MIN/MAX/AVG, ROW_NUMBER/OVER,
  # VALUES so, SELECT 0/'0' tran khong FROM); SUM(CASE
  # THEN 1 ELSE 0), CASE THEN 0 ELSE 1 column_exists va
  # SELECT 0 AS zzfake_must_change_left_must_be_0 khi cot
  # vang cua ho must-change, VALUES ten bang va SELECT 1
  # FROM giu nguyen.
  my $const_joined = $joined;
  if ($file =~ /verify-zzfake-must-change\.sql\z/) {
    $const_joined =~ s/\bSELECT\s+0\s+AS\s+zzfake_must_change_left_must_be_0\s*;//i;
  }
  push @flags, 'const_value_shape'
    if $joined =~ /\bTHEN\s+(?:0|NULL)\s+ELSE\s+\(?\s*(?:SELECT\s+)?(?:COUNT|SUM)\b/i
    || $joined =~ /\bTHEN\s+(?:0|NULL)\s+ELSE\s+@\w+/i
    || $joined =~ /\bSUM\s*\(\s*[-+]?\d/i
    || $joined =~ /\b(?:MIN|MAX|AVG|STDEV|STDEVP|VAR|VARP|COUNT_BIG|APPROX_COUNT_DISTINCT|CHECKSUM_AGG|GROUPING|GROUPING_ID)\s*\(/i
    || $joined =~ /\b(?:ROW_NUMBER|RANK|DENSE_RANK|NTILE|LAG|LEAD|FIRST_VALUE|LAST_VALUE|PERCENT_RANK|CUME_DIST|PERCENTILE_CONT|PERCENTILE_DISC)\s*\(/i
    || $joined =~ /\bOVER\s*\(/i
    || $joined =~ /\bVALUES\s*\(\s*\(?\s*(?:[-+]?\d|N?'[-+]?\d)/i
    || $const_joined =~ /\bSELECT\s+(?:[-+]?(?:\d+(?:\.\d+)?)|NULL|N?'[-+]?\d+(?:\.\d+)?')\s*(?:AS\s+\[?\w+\]?\s*)?(?:;|\)|,)/i;
  # dot-3251: nguon rong dem ve khong gia (bang bien,
  # bang tam, FROM/JOIN @bien).
  push @flags, 'empty_source'
    if $joined =~ /\bDECLARE\s+@\w+\s+TABLE\b/i
    || $joined =~ /#[A-Za-z_]/
    || $joined =~ /\b(?:FROM|JOIN)\s+@\w+/i;
  # dot-3251: gan compound va triet tieu con lai (@t -=
  # @t, @t * 0, -COUNT(*), 0 / COUNT(*), @t % @t).
  push @flags, 'compound_cancel'
    if $joined =~ /@\w+\s*(?:\+=|-=|\*=|\/=|%=|&=|\|=|\^=)/
    || $joined =~ /@\w+\s*\*\s*0\b/
    || $joined =~ /(?<![\w)])-\s*COUNT\s*\(/i
    || $joined =~ /\b0\s*\/\s*\(?\s*(?:SELECT\s+)?COUNT\b/i
    || $joined =~ /\b0\s*\/\s*@\w+/
    || $joined =~ /(@\w+)\s*%\s*\1\b/;
  # dot-3251: ham moi truong/thoi gian/toan hoc dung dieu
  # kien/gia tri gia (DATEADD, SQUARE(0), IS_SRVROLEMEMBER,
  # TRY_CAST hang so); GETDATE/OBJECT_ID/COL_LENGTH va
  # TRY_CAST tren cot giu nguyen.
  push @flags, 'env_function'
    if $joined =~ /\b(?:DATEADD|DATEFROMPARTS|DATETIMEFROMPARTS|DATETIME2FROMPARTS|SMALLDATETIMEFROMPARTS|TIMEFROMPARTS|EOMONTH|DATE_BUCKET|DATETRUNC|SYSDATETIME|SYSDATETIMEOFFSET|SYSUTCDATETIME|GETUTCDATE|CURRENT_TIMESTAMP|CURRENT_DATE|CURRENT_TIME)\b/i
    || $joined =~ /\b(?:SQUARE|EXP|LOG|LOG10|SIN|COS|TAN|COT|ASIN|ACOS|ATAN|ATN2|DEGREES|RADIANS|PI|RAND|NEWID|NEWSEQUENTIALID|CRYPT_GEN_RANDOM|HASHBYTES|CHECKSUM|BINARY_CHECKSUM|SOUNDEX|DIFFERENCE|SPACE|REPLICATE|STRING_ESCAPE|ISJSON|JSON_PATH_EXISTS|PARSE|TRY_PARSE)\s*\(/i
    || $joined =~ /\bTRY_CAST\s*\(\s*(?:[-+]?\d|NULL\b|N?')/i
    || $joined =~ /\b(?:DB_ID|SCHEMA_ID|TYPE_ID|OBJECT_NAME|COL_NAME|DB_NAME|SCHEMA_NAME|USER_NAME|SUSER_NAME|SUSER_SNAME|SUSER_ID|ORIGINAL_LOGIN|IS_MEMBER|IS_ROLEMEMBER|IS_SRVROLEMEMBER|HAS_PERMS_BY_NAME|SESSION_CONTEXT|CONTEXT_INFO|APPLOCK_MODE|APPLOCK_TEST|DATABASEPROPERTYEX|SERVERPROPERTY|CONNECTIONPROPERTY|SESSIONPROPERTY|INDEXPROPERTY|COLUMNPROPERTY|OBJECTPROPERTY|TYPEPROPERTY|FILE_ID|FILE_NAME|FILEGROUP_ID|FILEGROUP_NAME)\s*\(/i
    || $joined =~ /\b(?:SESSION_USER|SYSTEM_USER|CURRENT_USER)\b/i;
  # dot-3251: vi tu ngoai so va broker (CONTAINS/FREETEXT/
  # MATCH, SEND/RECEIVE) khong phai chi doc/don dep.
  push @flags, 'external_broker'
    if $joined =~ /\b(?:CONTAINS|FREETEXT|CONTAINSTABLE|FREETEXTTABLE|MATCH)\s*\(/i
    || $joined =~ /\b(?:SEND|RECEIVE)\b/i
    || $joined =~ /\b(?:BEGIN|END|GET|MOVE)\s+CONVERSATION\b/i;
  # dot-3251: danh sach trang SET (chi NOCOUNT ON,
  # XACT_ABORT ON, @bien, UPDATE SET cot); SET NOCOUNT
  # OFF/TEXTSIZE/STATISTICS XML deu bi tu choi.
  push @flags, 'set_whitelist_bad'
    if $joined =~ /\bSET\s+(?!NOCOUNT\s+ON\b|XACT_ABORT\s+ON\b|@\w+\s*(?:=|\+=|-=|\*=|\/=|%=|&=|\|=|\^=)|[A-Za-z_]\w*(?:\s*\.\s*[A-Za-z_]\w*)?\s*=)/i;
  push @flags, 'atat_any' if $joined =~ /@@\w+/;
  push @flags, 'atat_bad' if $joined =~ /@@(?!ROWCOUNT\b)\w+/i;
  push @flags, 'utf8_bad' if $utf8_bad;
  # dot-3251: lenh quan tri/DDL cleanup ngoai so; ALTER
  # TABLE ... DROP COLUMN va DROP TABLE/COLUMN hop le cua
  # ho 139/153, ten tep -grant.sql va grants_left khong
  # phai lenh GRANT.
  my $alter = $joined;
  $alter =~ s/\bALTER\s+TABLE\s+(?:\[?\w+\]?\s*\.\s*){0,2}\[?\w+\]?\s+DROP\s+COLUMN\b//gi;
  my $drop = $joined;
  $drop =~ s/\bDROP\s+(?:TABLE|COLUMN)\b//gi;
  push @flags, 'cleanup_admin_ddl'
    if $joined =~ /\b(?:DBCC|BACKUP|RESTORE|TRUNCATE|MERGE|CREATE|INSERT|RAISERROR)\b/i
    || $joined =~ /(?<![-\w])GRANT\b(?!\.sql\b)/i
    || $joined =~ /\b(?:REVOKE|DENY)\b/i
    || $joined =~ /\b(?:DISABLE|ENABLE)\s+TRIGGER\b/i
    || $joined =~ /\bSELECT\b[^;]*\bINTO\b/i
    || $joined =~ /\bCURSOR\b/i
    || $joined =~ /\bFETCH\s+(?:ABSOLUTE|RELATIVE|PRIOR|LAST)\b/i
    || $alter =~ /\bALTER\b/i
    || $drop =~ /\bDROP\b/i;
  # dot-3225: noi bien dung SQL dong o cleanup (chi kiem o
  # cleanup; cong so @vendor + @c trong verify hop le),
  # dieu kien hang so sai lam so dem ve khong gia, va giao dich
  # lech BEGIN/COMMIT o cleanup (rollback khi ngat ket noi).
  push @flags, 'dynamic_var_concat'
    if $joined =~ /\@[A-Za-z_]\w*\s*\+|\+\s*\@[A-Za-z_]\w*|\+=/
    || $joined =~ /\(\s*\@[A-Za-z_]\w*\s*\)\s*\+|\+\s*\(\s*\@[A-Za-z_]\w*\s*\)/
    || $joined =~ /\bEND\s*\+/i;
  # Chi so sanh hang so SAI moi lam so dem ve khong gia
  # (1 = 0, 1 <> 1, 'a' = 'b'); CASE WHEN 1 = 1 hop le cua
  # khoa dot-3193 giu nguyen khong chan oan.
  my $const_false = 0;
  # dot-3232: hang so so dang ngoac/thap phan/ky hieu khoa
  # hoc/dau am ((1) = (0), 1.0 = 0.0, -1 = 1) va so hoc
  # hang so (1 - 1 = 1) cung danh gia nhu so nguyen tran.
  my $num = qr/\(?\s*([-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?)\s*\)?/i;
  my $cmp = sub {
    my ($a, $op, $b) = @_;
    return $op eq '=' ? $a == $b
      : ($op eq '<>' || $op eq '!=') ? $a != $b
      : $op eq '<=' ? $a <= $b
      : $op eq '>=' ? $a >= $b
      : $op eq '<' ? $a < $b
      : $a > $b;
  };
  while ($joined =~ /(?<![\w.])$num\s*(=|<>|!=|<=|>=|<|>)\s*$num(?![\w.])/g) {
    $const_false = 1 unless $cmp->($1, $2, $3);
  }
  while ($joined =~ /(?<![\w.])([-+]?(?:\d+(?:\.\d+)?|\.\d+))\s*([-+*\/%])\s*([-+]?(?:\d+(?:\.\d+)?|\.\d+))\s*(=|<>|!=|<=|>=|<|>)\s*$num(?![\w.])/g) {
    my ($a, $arith, $b, $op, $c) = ($1, $2, $3, $4, $5);
    next if ($arith eq '/' || $arith eq '%') && $b == 0;
    my $v = $arith eq '+' ? $a + $b
      : $arith eq '-' ? $a - $b
      : $arith eq '*' ? $a * $b
      : $arith eq '/' ? $a / $b
      : $a % $b;
    $const_false = 1 unless $cmp->($v, $op, $c);
  }
  # NOT (hang so dung) la dieu kien sai: NOT (1 = 1),
  # NOT ('a' = 'a'); NOT tren cot/bien khong bi bat.
  while ($joined =~ /\bNOT\s*\(?\s*$num\s*(=|<>|!=|<=|>=|<|>)\s*$num\s*\)?/gi) {
    $const_false = 1 if $cmp->($1, $2, $3);
  }
  while ($joined =~ /\bNOT\s*\(?\s*N?'((?:[^']|'')*)'\s*(=|<>|!=)\s*N?'((?:[^']|'')*)'\s*\)?/gi) {
    my ($a, $op, $b) = ($1, $2, $3);
    $const_false = 1 if $op eq '=' ? $a eq $b : $a ne $b;
  }
  while ($joined =~ /'((?:[^']|'')*)'\s*(=|<>|!=)\s*N?'((?:[^']|'')*)'/g) {
    my ($a, $op, $b) = ($1, $2, $3);
    my $truth = $op eq '=' ? $a eq $b : $a ne $b;
    $const_false = 1 unless $truth;
  }
  # LIKE/IN/BETWEEN/NULL tren hang so: 'a' LIKE 'b',
  # 1 IN (0, 2), 'a' IN ('b'), 1 BETWEEN 2 AND 3,
  # NULL IS NOT NULL, 1 IS NULL. IN/BETWEEN/LIKE tren cot
  # hay bien (AuthorizedPeriod IN (0, 1), Code LIKE
  # 'ZZFAKE%') khong bi bat vi ve trai khong phai hang so.
  while ($joined =~ /'((?:[^']|'')*)'\s+(NOT\s+)?LIKE\s+N?'((?:[^']|'')*)'/gi) {
    my ($a, $not, $pat) = ($1, $2, $3);
    $a =~ s/''/'/g; $pat =~ s/''/'/g;
    my $re = quotemeta($pat);
    $re =~ s/\\%/.*/g; $re =~ s/\\_/./g;
    my $truth = $a =~ /\A$re\z/is ? 1 : 0;
    $truth = !$truth if $not;
    $const_false = 1 unless $truth;
  }
  while ($joined =~ /(?<![\w.])([-+]?(?:\d+(?:\.\d+)?|\.\d+))\s+(NOT\s+)?IN\s*\(([^()]*)\)/gi) {
    my ($a, $not, $list) = ($1, $2, $3);
    next unless $list =~ /\A\s*[-+]?[\d.,\s]+\z/;
    my $truth = grep { $_ == $a } split(/\s*,\s*/, $list);
    $truth = !$truth if $not;
    $const_false = 1 unless $truth;
  }
  while ($joined =~ /'((?:[^']|'')*)'\s+(NOT\s+)?IN\s*\(([^()]*)\)/gi) {
    my ($a, $not, $list) = ($1, $2, $3);
    next unless $list =~ /\A\s*(?:N?'(?:[^']|'')*'\s*(?:,\s*N?'(?:[^']|'')*'\s*)*)\z/;
    my @items = $list =~ /N?'((?:[^']|'')*)'/g;
    my $truth = grep { $_ eq $a } @items;
    $truth = !$truth if $not;
    $const_false = 1 unless $truth;
  }
  while ($joined =~ /(?<![\w.])([-+]?(?:\d+(?:\.\d+)?|\.\d+))\s+(NOT\s+)?BETWEEN\s+([-+]?(?:\d+(?:\.\d+)?|\.\d+))\s+AND\s+([-+]?(?:\d+(?:\.\d+)?|\.\d+))/gi) {
    my ($a, $not, $lo, $hi) = ($1, $2, $3, $4);
    my $truth = ($a >= $lo && $a <= $hi) ? 1 : 0;
    $truth = !$truth if $not;
    $const_false = 1 unless $truth;
  }
  $const_false = 1
    if $joined =~ /\bNULL\s+IS\s+NOT\s+NULL\b/i
    || $joined =~ /(?<![\w.])[-+]?(?:\d+(?:\.\d+)?|\.\d+)\s+IS\s+NULL\b/i
    || $joined =~ /'(?:[^']|'')*'\s+IS\s+NULL\b/i;
  # Ham tren hang so dung lam dieu kien sai: LEN('') = 1,
  # CHARINDEX('a', 'b') = 1, ABS(-1) = 0. Tep trong so
  # khong dung cac ham nay; COL_LENGTH/OBJECT_ID tren ten
  # doi tuong hop le giu nguyen.
  $const_false = 1
    if $joined =~ /\b(?:LEN|DATALENGTH|ASCII|UNICODE)\s*\(\s*N?'(?:[^']|'')*'\s*\)/i
    || $joined =~ /\b(?:CHARINDEX|PATINDEX)\s*\(\s*N?'(?:[^']|'')*'\s*,\s*N?'(?:[^']|'')*'\s*\)/i
    || $joined =~ /\b(?:ABS|SIGN)\s*\(\s*[-+]?(?:\d+(?:\.\d+)?|\.\d+)\s*\)/i;
  push @flags, 'const_compare' if $const_false;
  # dot-3232: dem giao dich tren ban da bo chuoi (chuoi
  # 'COMMIT' khong can bang gia BEGIN TRAN them) va dem ca
  # BEGIN DISTRIBUTED TRANSACTION.
  my $nostr = $joined;
  $nostr =~ s/N?'(?:[^']|'')*'/' '/g;
  my $n_begin_tran = () = $nostr =~ /\bBEGIN\s+(?:DISTRIBUTED\s+)?(?:TRAN|TRANSACTION)\b/gi;
  my $n_commit = () = $nostr =~ /\bCOMMIT\b/gi;
  push @flags, 'tran_unbalanced'
    if $n_begin_tran != $n_commit
    || $nostr =~ /\bROLLBACK\b/i
    || $nostr =~ /\bSAVE\s+(?:TRAN|TRANSACTION)\b/i;
  push @flags, 'control_loop_try'
    if $joined =~ /\b(?:WHILE|BREAK|CONTINUE|THROW)\b/i
    || $joined =~ /\b(?:BEGIN|END)\s+(?:TRY|CATCH)\b/i;
  push @flags, 'return_bad' if $joined =~ /\bRETURN\b/i;
  push @flags, 'goto' if $joined =~ /\bGOTO\b/i;
  push @flags, 'set_danger'
    if $joined =~ /\bSET\s+(?:NOEXEC|PARSEONLY|FMTONLY|ROWCOUNT|IDENTITY_INSERT|CONTEXT_INFO|SHOWPLAN_ALL|SHOWPLAN_TEXT|SHOWPLAN_XML|LOCK_TIMEOUT|DEADLOCK_PRIORITY|QUERY_GOVERNOR_COST_LIMIT|IMPLICIT_TRANSACTIONS|ANSI_NULLS|QUOTED_IDENTIFIER|CONCAT_NULL_YIELDS_NULL|ARITHABORT|NUMERIC_ROUNDABORT|ANSI_WARNINGS|ANSI_PADDING|CURSOR_CLOSE_ON_COMMIT|ANSI_DEFAULTS|DATEFORMAT|DATEFIRST|LANGUAGE)\b/i
    || $joined =~ /\bSET\s+TRANSACTION\s+ISOLATION\b/i
    || $joined =~ /\bSET\s+XACT_ABORT\s+OFF\b/i;
  push @flags, 'verify_set_bad'
    if $joined =~ /\bSET\s+(?!@|NOCOUNT\b)[A-Za-z_]/i;
  push @flags, 'verify_extra'
    if $joined =~ /\bNEXT\s+VALUE\s+FOR\b/i
    || $joined =~ /\b(?:BEGIN|COMMIT|ROLLBACK|SAVE)\s+(?:DISTRIBUTED\s+)?(?:TRAN|TRANSACTION)\b/i
    || $joined =~ /\b(?:CURSOR|SCROLL_LOCKS|REVERT)\b/i
    || $joined =~ /\b(?:SERIALIZABLE|REPEATABLEREAD|TABLOCK)\b/i;
  my $ident = qr/\[?[A-Za-z_][A-Za-z0-9_]*\]?/;
  push @flags, 'four_part'
    if $joined =~ /\b$ident\s*\.\s*$ident\s*\.\s*$ident\s*\.\s*$ident\b/;
  push @flags, 'dotdot_name'
    if $joined =~ /\b$ident\s*\.\.\s*$ident\b/;
  while ($joined =~ /\b($ident)\s*\.\s*$ident\s*\.\s*$ident\b/g) {
    my $db = $1;
    $db =~ s/^\[//;
    $db =~ s/\]$//;
    if ($db !~ /\ANewtouchHIS_(?:Base|Sett)\z/i) {
      push @flags, 'three_part_bad';
      last;
    }
  }
  # Cong kho cleanup: dung mot IF @DryRun, dung dang
  # IF @DryRun = 1 BEGIN ... RETURN; END, vung truoc
  # RETURN khong lenh ghi/EXEC va khong dieu khien re
  # nhanh (IF/WHILE/GOTO/BEGIN/RETURN truoc cong).
  pos($joined) = 0;
  my @if_dry = $joined =~ /\bIF\s*\(?\s*\@DryRun\b/gi;
  push @flags, 'guard_if_count' if @if_dry != 1;
  pos($joined) = 0;
  if ($joined =~ /\bIF\s+\@DryRun\s*=\s*1\s+BEGIN\b(.*?)\bRETURN\s*;\s*END\b/is) {
    my $interior = $1;
    my $prefix = substr($joined, 0, $-[0]);
    my $suffix = substr($joined, $+[0]);
    # dot-3180: ELSE long trong cong giau lenh ghi khoi
    # vung quet (RETURN; END dau tien ket thuc vung quet),
    # ELSE gan sau END cua cong chay them lenh ngoai than
    # cleanup da ra soat khi lat co. Than cong hop le chi
    # co SELECT in ke hoach + RETURN.
    push @flags, 'guard_else'
      if $interior =~ /\b(?:ELSE|IF|BEGIN|WHILE)\b/i
      || $suffix =~ /\A\s*ELSE\b/i;
    # dot-3193: ELSE truoc cong bien cong kho thanh nhanh
    # ELSE; ELSE cua CASE ... ELSE hop le dem bang CASE.
    my @prefix_else = $prefix =~ /\bELSE\b/gi;
    my @prefix_case = $prefix =~ /\bCASE\b/gi;
    push @flags, 'guard_prefix_else' if @prefix_else > @prefix_case;
    # dot-3193: RETURN sau cong la thoat som gia thanh
    # cong, tru mau COL_LENGTH no-op cua ho must-change.
    my $suffix_no_return = $suffix;
    $suffix_no_return =~ s/\bIF\s+COL_LENGTH\s*\([^;]*?\)\s+IS\s+NULL\s+BEGIN\s+PRINT\s+'[^']*'\s*;\s*RETURN\s*;\s*END\b//is;
    push @flags, 'guard_suffix_return'
      if $suffix_no_return =~ /\bRETURN\b/i;
    my $write = qr/\b(?:INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|MERGE|GRANT(?!\.sql\b)|REVOKE|DENY|BACKUP|RESTORE|DBCC|EXEC|EXECUTE|SHUTDOWN|KILL|CHECKPOINT|OPENROWSET|OPENQUERY|OPENDATASOURCE|WAITFOR|RECONFIGURE|RAISERROR|SETUSER)\b|\bSELECT\b[^;]*\bINTO\b|\bFETCH\b[^;]*\bINTO\b|\bOUTPUT\b[^;]*\bINTO\b|\bNEXT\s+VALUE\s+FOR\b/i;
    push @flags, 'guard_prefix_write' if $prefix =~ $write;
    push @flags, 'guard_interior_write' if $interior =~ $write;
    push @flags, 'guard_prefix_control'
      if $prefix =~ /\b(?:WHILE|GOTO|BEGIN|RETURN)\b/i;
    # IF truoc cong chi duoc la IF <dieu kien> SELECT ...;
    # (ghi chu KEEP cua ho 137). IF khong BEGIN dieu khien
    # dung lenh ke tiep, nen "IF 1 = 0" ngay truoc cong se
    # nuot ca cong kho va lenh ghi phia sau chay that.
    while ($prefix =~ /\bIF\b/gi) {
      my $rest = substr($prefix, pos($prefix));
      if ($rest !~ /\A[^;]*\bSELECT\b[^;]*;/is) {
        push @flags, 'guard_prefix_control';
        last;
      }
    }
  } else {
    push @flags, 'guard_shape';
  }
  my $base = $file;
  $base =~ s{.*/}{};
  print $base . "\x1f" . $out . "\x1f" . join(',', @flags) . "\x1e";
}
PERL
  )
  [ "${#NORMALIZED_CODE[@]}" = "$#" ] || fail_preflight "chuan hoa dot-3133 thieu tep (${#NORMALIZED_CODE[@]}/$#)"
}

preflight_inventory() {
  local f n1 n0 path rel base lower known code physical_dir nlink
  # dot-3180: ca thu muc fake-seed la symlink (hoac duong
  # dan di qua symlink) thi noi dung thuc thi nam ngoai
  # kiem ke du tung tep khong phai lien ket.
  physical_dir="$(cd "$SCRIPT_DIR" && pwd -P)"
  [ "$physical_dir" = "$SCRIPT_DIR" ] || fail_preflight "thu muc fake-seed la lien ket (symlink) hoac duong dan qua lien ket dot-3180: $SCRIPT_DIR -> $physical_dir, tu choi"
  [ ! -L "${BASH_SOURCE[0]}" ] || fail_preflight "cleanup-zzfake-all.sh duoc goi qua lien ket (symlink) dot-3180, tu choi"
  for f in "${CLEANUPS[@]}" "${VERIFIES[@]}" "${SEEDS[@]}"; do
    [ -f "$SCRIPT_DIR/$f" ] || fail_preflight "thieu file $f"
    # dot-3158: tep trong so khong duoc la lien ket tro ra
    # ngoai so (noi dung thuc thi nam ngoai kiem ke, doi
    # dich lien ket sau preflight la doi ma khong qua ra).
    [ ! -L "$SCRIPT_DIR/$f" ] || fail_preflight "$f la lien ket (symlink) ngoai so dot-3158, tu choi"
    # dot-3180: hardlink khong phai symlink nhung sua tep
    # ngoai so la sua noi dung trong so khong doi ten.
    nlink="$(stat -c %h "$SCRIPT_DIR/$f" 2>/dev/null || stat -f %l "$SCRIPT_DIR/$f" 2>/dev/null || echo 1)"
    [ "$nlink" = "1" ] || fail_preflight "$f la hardlink (nlink=$nlink) ngoai so dot-3180, tu choi"
  done
  [ ! -L "$SCRIPT_DIR/cleanup-zzfake-all.sh" ] || fail_preflight "cleanup-zzfake-all.sh la lien ket (symlink) ngoai so dot-3158, tu choi"
  nlink="$(stat -c %h "$SCRIPT_DIR/cleanup-zzfake-all.sh" 2>/dev/null || stat -f %l "$SCRIPT_DIR/cleanup-zzfake-all.sh" 2>/dev/null || echo 1)"
  [ "$nlink" = "1" ] || fail_preflight "cleanup-zzfake-all.sh la hardlink (nlink=$nlink) ngoai so dot-3180, tu choi"
  # dot-3125 kiem ke fake-seed la: tep SQL nao trong thu muc
  # nay khong nam trong so 26 tep da biet deu bi tu choi.
  # Ho ZZFAKE moi phai vao so (cleanup + verify + all-zero +
  # tai lieu) truoc khi bat ky che do nao duoc chay; khong
  # de seed la tao dong gia ma cleanup khong don, all-zero
  # khong dem. Duoi tep xet khong phan biet hoa thuong.
  known=" ${CLEANUPS[*]} ${VERIFIES[*]} ${SEEDS[*]} "
  # dot-3152: kiem ke de quy ke ca tep an, thu muc con va
  # lien ket. Moi tep ma ten chua ".sql" (ke ca .sql.bak,
  # .SQL hoa, .evil.sql an, sub/evil.sql) phai la dung mot
  # trong 26 tep cap tren cung da biet; tep an cap tren
  # cung duoi nao cung bi tu choi. Tep khong phai SQL trong
  # thu muc con (vi du chuong trinh gia lap cua khoa test)
  # khong nam trong kiem ke nay va wrapper khong bao gio
  # goi chung; gioi han ghi thang trong tai lieu dot-3152.
  command -v find >/dev/null 2>&1 || fail_preflight "thieu find cho kiem ke de quy dot-3152"
  while IFS= read -r -d '' path; do
    rel="${path#"$SCRIPT_DIR"/}"
    base="${path##*/}"
    lower="${base,,}"
    case "$rel" in
      .*) fail_preflight "file fake-seed an ngoai so dot-3152: $rel" ;;
    esac
    case "$lower" in
      *.sql*)
        case "$known" in
          *" $rel "*) ;;
          *) fail_preflight "file fake-seed la ngoai so dot-3125: $rel (kiem ke de quy dot-3152)" ;;
        esac
        ;;
    esac
    # dot-3200: symlink bat ky ten nao trong fake-seed (ke
    # ca thu muc con, find khong xuong theo lien ket nen
    # evil.sql ben trong khong bi thay) va muc khong phai
    # tep thuong/thu muc thuong (FIFO/socket/device, thu
    # muc ten *.sql da bi nhanh tren bat) deu bi tu choi.
    # Thu muc thuong van duoc duyet de bat evil.sql ben
    # trong nhu dot-3152; tep thuong ngoai SQL trong thu
    # muc con van ngoai kiem ke, wrapper khong goi chung.
    [ ! -L "$path" ] || fail_preflight "muc fake-seed la lien ket (symlink) dot-3200: $rel, tu choi"
    if [ ! -f "$path" ] && [ ! -d "$path" ]; then
      fail_preflight "muc fake-seed khong phai tep thuong dot-3200: $rel, tu choi"
    fi
  done < <(find "$SCRIPT_DIR" -mindepth 1 \( -type f -o -type l -o -type d -o -type p -o -type s -o -type b -o -type c \) -print0)
  load_normalized_code "${CLEANUPS[@]/#/$SCRIPT_DIR/}" "${VERIFIES[@]/#/$SCRIPT_DIR/}" "${SEEDS[@]/#/$SCRIPT_DIR/}"
  # dot-3251: seed trong so 26 tep cung phai la UTF-8 hop
  # le du wrapper khong bao gio goi seed.
  for f in "${SEEDS[@]}"; do
    has_flag "$f" utf8_bad && fail_preflight "$f khong phai UTF-8 hop le dot-3251 (seed trong so 26 tep), tu choi"
  done
  for f in "${CLEANUPS[@]}"; do
    # Moi cleanup phai nam trong danh sach lat co; ngoai danh
    # sach thi khong bao gio chay thang khong lat co.
    case "$DRYRUN_SCRIPTS" in
      *" $f "*) ;;
      *) fail_preflight "$f khong nam trong DRYRUN_SCRIPTS" ;;
    esac
    n1="$(count_fixed "$SCRIPT_DIR/$f" 'DECLARE @DryRun bit = 1;')"
    n0="$(count_fixed "$SCRIPT_DIR/$f" 'DECLARE @DryRun bit = 0;')"
    [ "$n1" = "1" ] || fail_preflight "$f co $n1 khai bao @DryRun bit = 1, can dung 1"
    [ "$n0" = "0" ] || fail_preflight "$f da co khai bao @DryRun bit = 0, khong con chay kho mac dinh"
    # Cum lat co phai duy nhat toan file de sed lat dung dong
    # khai bao, khong lat nham dong chu thich hay chuoi.
    n1="$(count_fixed "$SCRIPT_DIR/$f" '@DryRun bit = 1')"
    [ "$n1" = "1" ] || fail_preflight "$f co $n1 cum '@DryRun bit = 1', can dung 1"
    # dot-3125 + dot-3133: cam gan lai @DryRun sau khai bao
    # o moi dang: SET/SELECT truc tiep, compound sau dau
    # phay (SET @x = 1, @DryRun = 0 ke ca bieu thuc chua dau
    # phay), comment chen quanh SET/@DryRun/dau =, FETCH
    # ... INTO @DryRun (ke ca danh sach compound), tham so
    # @DryRun OUTPUT cua sp_executesql/thu tuc, OUTPUT ...
    # INTO, va DECLARE @DryRun lan thu hai (compound hay
    # comment chen). Quet tren ban da chuan hoa comment va
    # noi dong; so sanh CASE WHEN @DryRun = 1 hop le khong
    # bi cam vi khong dung sau SET/SELECT truc tiep hay sau
    # dau phay trong lenh SET/SELECT.
    code="${NORMALIZED_CODE[$f]//$'\n'/ }"
    # Quet nhanh mot grep hop nhat; chi khi trung moi quet
    # tung dang de bao ly do cu the o duoi.
    # dot-3152: toan tu gan compound cung la gan lai:
    # SET @DryRun -= 1 lat 1 thanh 0, SELECT @DryRun += 1
    # vo hieu hoa --execute; ca hai dang truc tiep va trong
    # danh sach compound sau dau phay deu bi tu choi.
    if printf '%s' "$code" | grep -Eqi '\b(SET|SELECT)[[:space:]]+@DryRun[[:space:]]*(\+=|-=|\*=|/=|%=|&=|\|=|\^=|=)|\b(SET|SELECT)\b[^;]*,[[:space:]]*@DryRun[[:space:]]*(\+=|-=|\*=|/=|%=|&=|\|=|\^=|=)|\bFETCH\b[^;]*\bINTO\b[^;]*@DryRun\b|@DryRun[[:space:]]+OUTPUT\b|\bOUTPUT\b[^;]*\bINTO\b'; then
    if printf '%s' "$code" | grep -Eqi '\b(SET|SELECT)[[:space:]]+@DryRun[[:space:]]*(\+=|-=|\*=|/=|%=|&=|\|=|\^=)'; then
      fail_preflight "$f chua lenh gan compound @DryRun (SET/SELECT @DryRun -= ...), dot-3152 tu choi"
    fi
    if printf '%s' "$code" | grep -Eqi '\b(SET|SELECT)[[:space:]]+@DryRun[[:space:]]*='; then
      fail_preflight "$f chua lenh gan lai @DryRun (SET/SELECT @DryRun =), dot-3125 tu choi"
    fi
    if printf '%s' "$code" | grep -Eqi '\b(SET|SELECT)\b[^;]*,[[:space:]]*@DryRun[[:space:]]*(\+=|-=|\*=|/=|%=|&=|\|=|\^=|=)'; then
      fail_preflight "$f chua lenh gan lai @DryRun compound (SET/SELECT ..., @DryRun =), dot-3133 tu choi (dot-3152 gom ca gan compound)"
    fi
    if printf '%s' "$code" | grep -Eqi '\bFETCH\b[^;]*\bINTO\b[^;]*@DryRun\b'; then
      fail_preflight "$f chua FETCH INTO @DryRun gan lai co kho, dot-3133 tu choi"
    fi
    if printf '%s' "$code" | grep -Eqi '@DryRun[[:space:]]+OUTPUT\b'; then
      fail_preflight "$f chua tham so @DryRun OUTPUT gan lai co kho, dot-3133 tu choi"
    fi
    if printf '%s' "$code" | grep -Eqi '\bOUTPUT\b[^;]*\bINTO\b'; then
      fail_preflight "$f chua OUTPUT INTO, dot-3133 tu choi"
    fi
    fail_preflight "$f chua lenh gan lai @DryRun, dot-3133 tu choi"
    fi
    n1="$(printf '%s' "$code" | grep -oiE '\bDECLARE\b[^;]*@DryRun\b' | wc -l || true)"
    [ "${n1//[[:space:]]/}" = "1" ] || fail_preflight "$f co ${n1//[[:space:]]/} khai bao DECLARE @DryRun sau chuan hoa dot-3133, can dung 1"
    # dot-3138: ky luat EXEC cho cleanup nhu verify (payload
    # sp_executesql co the la @sql hoac N'...'): ba so dem
    # token EXEC/EXECUTE, token sp_executesql va dang hop le
    # phai bang nhau, nen EXEC xp_cmdshell/thu tuc la,
    # EXECUTE(@sql) va EXEC thu hai trong payload deu bi tu
    # choi truoc moi lenh goi DB.
    local n_exec n_sp n_legit n_admin n_use n_use_ok
    n_exec="$(count_matches "$code" '\bEXEC(UTE)?\b')"
    n_sp="$(count_matches "$code" 'sp_executesql')"
    n_legit="$(count_matches "$code" "\bEXEC(UTE)?[[:space:]]+(\[?(sys|dbo)\]?[[:space:]]*\.[[:space:]]*)?\[?sp_executesql\]?\b")"
    { [ "$n_exec" = "$n_sp" ] && [ "$n_exec" = "$n_legit" ]; } || fail_preflight "$f chua EXEC khong phai sp_executesql (dot-3138: EXEC=$n_exec sp_executesql=$n_sp hop le=$n_legit)"
    n_admin="$(count_matches "$code" '\b(SHUTDOWN|KILL|CHECKPOINT|OPENROWSET|OPENQUERY|OPENDATASOURCE|WAITFOR|RECONFIGURE)\b')"
    [ "$n_admin" = "0" ] || fail_preflight "$f chua lenh quan tri/rowset ngoai (dot-3138), cleanup khong duoc dung"
    n_use="$(count_matches "$code" '\bUSE\b')"
    n_use_ok="$(count_matches "$code" '\bUSE[[:space:]]+\[?NewtouchHIS_Base\]?\b')"
    [ "$n_use" = "$n_use_ok" ] || fail_preflight "$f chua USE toi DB khac NewtouchHIS_Base (dot-3138)"
    # dot-3158: cong kho, chi thi sqlcmd, GO, pham vi DB.
    has_flag "$f" guard_if_count && fail_preflight "$f khong dung mot IF @DryRun (dot-3158 cong kho), tu choi"
    has_flag "$f" guard_shape && fail_preflight "$f thieu cong kho IF @DryRun = 1 BEGIN ... RETURN; END (dot-3158), tu choi"
    has_flag "$f" guard_prefix_write && fail_preflight "$f chua lenh ghi/EXEC truoc cong @DryRun (dot-3158), chay kho van ghi that"
    has_flag "$f" guard_interior_write && fail_preflight "$f chua lenh ghi/EXEC trong cong @DryRun truoc RETURN (dot-3158), chay kho van ghi that"
    has_flag "$f" guard_prefix_control && fail_preflight "$f chua dieu khien IF/WHILE/GOTO/BEGIN/RETURN truoc cong @DryRun (dot-3158), tu choi"
    has_flag "$f" goto && fail_preflight "$f chua GOTO nhay qua cong @DryRun (dot-3158), tu choi"
    has_flag "$f" sqlcmd_directive && fail_preflight "$f chua chi thi sqlcmd dau dong ':' (:!!/:r/:connect) dot-3158, tu choi"
    has_flag "$f" go_bad && fail_preflight "$f chua GO khong phai dong cuoi khong so dem (dot-3158), batch sau GO chay ca khi chay kho"
    has_flag "$f" set_danger && fail_preflight "$f chua SET nguy hiem NOEXEC/PARSEONLY/FMTONLY/ROWCOUNT/IDENTITY_INSERT/CONTEXT_INFO/SHOWPLAN_ALL/SHOWPLAN_TEXT/SHOWPLAN_XML/LOCK_TIMEOUT/DEADLOCK_PRIORITY/QUERY_GOVERNOR_COST_LIMIT/IMPLICIT_TRANSACTIONS/ANSI_NULLS/QUOTED_IDENTIFIER/TRANSACTION ISOLATION (dot-3158, dot-3180 gom SHOWPLAN, dot-3200 gom LOCK_TIMEOUT, dot-3225 gom IMPLICIT_TRANSACTIONS/ANSI_NULLS, dot-3232 gom XACT_ABORT OFF, dot-3244 gom ANSI_DEFAULTS/DATEFORMAT), tu choi"
    has_flag "$f" guard_else && fail_preflight "$f chua ELSE/IF/BEGIN/WHILE trong cong @DryRun hoac ELSE gan sau END cua cong (dot-3180), chay kho van ghi that"
    has_flag "$f" four_part && fail_preflight "$f chua ten bon phan linked server ngoai pham vi DB (dot-3158), tu choi"
    has_flag "$f" dotdot_name && fail_preflight "$f chua ten dang DB..bang ngoai pham vi DB (dot-3158), tu choi"
    has_flag "$f" three_part_bad && fail_preflight "$f chua ten ba phan ngoai NewtouchHIS_Base/NewtouchHIS_Sett (dot-3158), tu choi"
    # Bien script sqlcmd $(...) bi thay ca trong comment
    # nen quet tep goc, khong chi ban chuan hoa.
    local raw
    raw="$(<"$SCRIPT_DIR/$f")"
    case "$raw" in
      *'$('*) fail_preflight "$f chua bien script sqlcmd \$(...) dot-3158, tu choi" ;;
    esac
    has_flag "$f" raw_sqlcmd && fail_preflight "$f chua chi thi sqlcmd dau dong tren tep goc ':'/'!!'/'ED' ke ca trong comment (dot-3180), tu choi"
    has_flag "$f" raw_go_bad && fail_preflight "$f chua GO tren tep goc khong phai dong cuoi khong so dem ke ca trong comment (dot-3180), batch sau GO chay ca khi chay kho"
    has_flag "$f" ctrl_bad && fail_preflight "$f chua byte FF hoac CR khong di kem LF (dot-3180) dot-3200 mo rong moi byte C0/DEL, tu choi"
    has_flag "$f" dynamic_char && fail_preflight "$f chua SQL dong dung bang CHAR()/NCHAR()/CONCAT() (dot-3180), tu choi"
    has_flag "$f" guard_prefix_else && fail_preflight "$f chua ELSE ngoai CASE truoc cong @DryRun (dot-3193), cong kho thanh nhanh ELSE khong chay, chay kho van ghi that"
    has_flag "$f" guard_suffix_return && fail_preflight "$f chua RETURN sau cong @DryRun ngoai mau COL_LENGTH no-op (dot-3193), cleanup thoat som gia thanh cong"
    has_flag "$f" dynamic_build && fail_preflight "$f chua SQL dong dung bang noi chuoi/REPLACE()/FORMATMESSAGE()/STUFF() (dot-3193), tu choi"
    has_flag "$f" dynamic_decode && fail_preflight "$f chua SQL dong giai ma bang CAST()/CONVERT()/REVERSE()/SUBSTRING()/FORMAT()/hex 0x (dot-3200) DECOMPRESS()/OPENJSON (dot-3225) JSON_VALUE/XML .value()/STRING_SPLIT/TRIM/UPPER (dot-3232), tu choi"
    has_flag "$f" top_zero && fail_preflight "$f chua TOP 0/FETCH NEXT 0 boc phan dem (dot-3232), tu choi"
    has_flag "$f" top_offset_expr && fail_preflight "$f chua TOP bieu thuc/OFFSET/FETCH NEXT bieu thuc boc/an phan dem (dot-3244), tu choi"
    has_flag "$f" const_function && fail_preflight "$f chua ham hang so IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/ISNULL-COALESCE hang so (dot-3244), tu choi"
    has_flag "$f" bitwise_op && fail_preflight "$f chua toan tu bitwise triet tieu dem (dot-3244), tu choi"
    has_flag "$f" const_subquery && fail_preflight "$f chua subquery hang so (SELECT 0)/EXISTS (SELECT 1)/IN (SELECT hang so) (dot-3244), tu choi"
    has_flag "$f" count_cancel && fail_preflight "$f chua triet tieu COUNT COUNT - COUNT/COUNT * 0/subquery COUNT tru nhau (dot-3244), tu choi"
    has_flag "$f" collate_bad && fail_preflight "$f chua COLLATE doi quy tac so sanh chuoi (dot-3244), tu choi"
    has_flag "$f" control_loop_try && fail_preflight "$f chua TRY/CATCH nuot loi hoac WHILE/BREAK/CONTINUE/THROW (dot-3200), tu choi"
    has_flag "$f" dynamic_var_concat && fail_preflight "$f chua SQL dong noi bien @a + @b/@s += @b (dot-3225) (@a) + (@b)/END + (dot-3232), tu choi"
    has_flag "$f" const_compare && fail_preflight "$f chua dieu kien hang so 1 = 0 (dot-3225) (1) = (0)/NOT/LIKE/IN/BETWEEN/NULL/LEN hang so (dot-3232), tu choi"
    has_flag "$f" tran_unbalanced && fail_preflight "$f chua giao dich lech BEGIN TRAN/COMMIT hoac ROLLBACK/SAVE TRAN (dot-3225) BEGIN DISTRIBUTED/COMMIT trong chuoi (dot-3232), tu choi"
    has_flag "$f" rowset_shape && fail_preflight "$f chua TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251), tu choi"
    has_flag "$f" table_hint_bad && fail_preflight "$f chua goi y bang READPAST/NOWAIT/READUNCOMMITTED/FORCESEEK/WITH khong phai NOLOCK (dot-3251), tu choi"
    has_flag "$f" self_compare && fail_preflight "$f chua so sanh cot/bien voi chinh no Account <> Account (dot-3251), tu choi"
    has_flag "$f" const_value_shape && fail_preflight "$f chua CASE THEN 0/SUM(0)/MIN-MAX-AVG/ROW_NUMBER/VALUES so/SELECT 0 tran dung so dem gia (dot-3251), tu choi"
    has_flag "$f" empty_source && fail_preflight "$f chua bang bien/bang tam rong DECLARE @t TABLE/#temp/FROM @t (dot-3251), tu choi"
    has_flag "$f" compound_cancel && fail_preflight "$f chua gan compound @t -= @t/@t * 0/-COUNT/0/COUNT triet tieu dem (dot-3251), tu choi"
    has_flag "$f" env_function && fail_preflight "$f chua ham moi truong/thoi gian/toan hoc DATEADD/SQUARE/IS_SRVROLEMEMBER/TRY_CAST hang so (dot-3251), tu choi"
    has_flag "$f" external_broker && fail_preflight "$f chua CONTAINS/FREETEXT/MATCH/SEND-RECEIVE broker ngoai so (dot-3251), tu choi"
    has_flag "$f" set_whitelist_bad && fail_preflight "$f chua SET ngoai danh sach NOCOUNT ON/XACT_ABORT ON/@bien/cot UPDATE (dot-3251, gom SET NOCOUNT OFF/TEXTSIZE/STATISTICS), tu choi"
    has_flag "$f" utf8_bad && fail_preflight "$f khong phai UTF-8 hop le dot-3251 (byte UTF-8 hong/overlong), tu choi"
    has_flag "$f" atat_bad && fail_preflight "$f chua bien @@ ngoai @@ROWCOUNT (dot-3251), tu choi"
    has_flag "$f" cleanup_admin_ddl && fail_preflight "$f chua lenh quan tri/DDL cleanup DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR (dot-3251), tu choi"
    : # has_flag cuoi vong lap tra 1 khi sach, khong de set -e thoat
  done
}

preflight_verify_readonly() {
  local f code joined
  for f in "${VERIFIES[@]}"; do
    # dot-3133: chuan hoa comment (dong + khoi long nhau,
    # giu chuoi) roi noi dong truoc khi quet, nen SELECT
    # INTO / FETCH INTO / OUTPUT INTO xuong dong hay co
    # comment chen khong con lot; tu khoa trong comment
    # that khong con bi chan oan, tu khoa trong chuoi van
    # bi quet. Tham so OUTPUT cua sp_executesql khong co
    # INTO nen van hop le.
    code="${NORMALIZED_CODE[$f]}"
    joined="${code//$'\n'/ }"
    # dot-3125: moi quet duoi day KHONG phan biet hoa thuong
    # (T-SQL cung vay): delete/DeLeTe/exec chu thuong khong
    # con lot qua nhu truoc dot-3125.
    # dot-3152: DENY cung doi quyen nhu GRANT/REVOKE;
    # DISABLE/ENABLE TRIGGER khong can ALTER; WAITFOR treo
    # verify, RECONFIGURE doi cau hinh, RAISERROR WITH LOG
    # ghi nhat ky, SETUSER doi ngu canh, goi y khoa ghi
    # UPDLOCK/XLOCK/TABLOCKX/HOLDLOCK giu khoa tren bang
    # that: tat ca khong phai chi doc.
    if printf '%s' "$joined" | grep -Eqi '\bFETCH\b[^;]*\bINTO\b|\bOUTPUT\b[^;]*\bINTO\b|\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|MERGE|GRANT|REVOKE|DENY|BACKUP|RESTORE|DBCC|SHUTDOWN|KILL|CHECKPOINT|OPENROWSET|OPENQUERY|OPENDATASOURCE|WAITFOR|RECONFIGURE|RAISERROR|SETUSER|UPDLOCK|XLOCK|TABLOCKX|HOLDLOCK)\b|\b(DISABLE|ENABLE)[[:space:]]+TRIGGER\b|\bSELECT\b[^;]*\bINTO\b'; then
    if printf '%s' "$joined" | grep -Eqi '\b(SHUTDOWN|KILL|CHECKPOINT|OPENROWSET|OPENQUERY|OPENDATASOURCE|WAITFOR|RECONFIGURE|RAISERROR|SETUSER)\b|\b(DISABLE|ENABLE)[[:space:]]+TRIGGER\b'; then
      fail_preflight "$f chua lenh quan tri/rowset ngoai (dot-3138), verify phai chi doc (dot-3152 mo rong danh sach)"
    fi
    if printf '%s' "$joined" | grep -Eqi '\b(UPDLOCK|XLOCK|TABLOCKX|HOLDLOCK)\b'; then
      fail_preflight "$f chua goi y khoa ghi (dot-3152), verify phai chi doc"
    fi
    if printf '%s' "$joined" | grep -Eqi '\bFETCH\b[^;]*\bINTO\b'; then
      fail_preflight "$f chua FETCH INTO, verify phai chi doc (dot-3133)"
    fi
    if printf '%s' "$joined" | grep -Eqi '\bOUTPUT\b[^;]*\bINTO\b'; then
      fail_preflight "$f chua OUTPUT INTO, verify phai chi doc (dot-3133)"
    fi
    if printf '%s' "$joined" | grep -Eqi '\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|MERGE|GRANT|REVOKE|DENY|BACKUP|RESTORE|DBCC)\b'; then
      fail_preflight "$f chua lenh ghi/DDL, verify phai chi doc"
    fi
    if printf '%s' "$joined" | grep -Eqi '\bSELECT\b[^;]*\bINTO\b'; then
      fail_preflight "$f chua SELECT INTO tao bang, verify phai chi doc"
    fi
    fail_preflight "$f chua lenh ghi/DDL, verify phai chi doc"
    fi
    # dot-3138: moi EXEC phai la sp_executesql mang SELECT,
    # xet bang ba so dem tren ban da noi dong thay vi loai
    # dong chua sp_executesql nhu truoc dot-3138 (EXEC xau
    # cung dong, EXEC thu hai trong payload, EXECUTE(@sql)
    # va sp_executesql tran khong EXEC deu lam lech so dem).
    local n_exec n_sp n_legit n_use n_use_ok
    n_exec="$(count_matches "$joined" '\bEXEC(UTE)?\b')"
    n_sp="$(count_matches "$joined" 'sp_executesql')"
    n_legit="$(count_matches "$joined" "\bEXEC(UTE)?[[:space:]]+(\[?(sys|dbo)\]?[[:space:]]*\.[[:space:]]*)?\[?sp_executesql\]?[[:space:]]+N'SELECT")"
    { [ "$n_exec" = "$n_sp" ] && [ "$n_exec" = "$n_legit" ]; } || fail_preflight "$f chua EXEC khong phai sp_executesql mang SELECT (dot-3138: EXEC=$n_exec sp_executesql=$n_sp hop le=$n_legit)"
    n_use="$(count_matches "$joined" '\bUSE\b')"
    n_use_ok="$(count_matches "$joined" '\bUSE[[:space:]]+\[?NewtouchHIS_Base\]?\b')"
    [ "$n_use" = "$n_use_ok" ] || fail_preflight "$f chua USE toi DB khac NewtouchHIS_Base (dot-3138)"
    # dot-3158: chi thi sqlcmd, GO, pham vi DB va lenh
    # khong chi doc con lai (sequence, giao dich, con tro,
    # goi y khoa, SET ngoai NOCOUNT/@bien nhu SET NOEXEC
    # lam verify thanh cong gia ma khong chay).
    has_flag "$f" goto && fail_preflight "$f chua GOTO (dot-3158), verify phai chi doc"
    has_flag "$f" sqlcmd_directive && fail_preflight "$f chua chi thi sqlcmd dau dong ':' (:!!/:r/:connect) dot-3158, verify phai chi doc"
    has_flag "$f" go_bad && fail_preflight "$f chua GO khong phai dong cuoi khong so dem (dot-3158), verify phai chi doc"
    has_flag "$f" verify_extra && fail_preflight "$f chua NEXT VALUE FOR/giao dich/CURSOR/goi y khoa SERIALIZABLE-REPEATABLEREAD-TABLOCK/REVERT (dot-3158), verify phai chi doc"
    has_flag "$f" verify_set_bad && fail_preflight "$f chua SET ngoai NOCOUNT/@bien (dot-3158, gom SET NOEXEC), verify phai chi doc"
    has_flag "$f" four_part && fail_preflight "$f chua ten bon phan linked server ngoai pham vi DB (dot-3158), verify phai chi doc"
    has_flag "$f" dotdot_name && fail_preflight "$f chua ten dang DB..bang ngoai pham vi DB (dot-3158), verify phai chi doc"
    has_flag "$f" three_part_bad && fail_preflight "$f chua ten ba phan ngoai NewtouchHIS_Base/NewtouchHIS_Sett (dot-3158), verify phai chi doc"
    local raw
    raw="$(<"$SCRIPT_DIR/$f")"
    case "$raw" in
      *'$('*) fail_preflight "$f chua bien script sqlcmd \$(...) dot-3158, verify phai chi doc" ;;
    esac
    has_flag "$f" raw_sqlcmd && fail_preflight "$f chua chi thi sqlcmd dau dong tren tep goc ':'/'!!'/'ED' ke ca trong comment (dot-3180), verify phai chi doc"
    has_flag "$f" raw_go_bad && fail_preflight "$f chua GO tren tep goc khong phai dong cuoi khong so dem ke ca trong comment (dot-3180), verify phai chi doc"
    has_flag "$f" ctrl_bad && fail_preflight "$f chua byte FF hoac CR khong di kem LF (dot-3180) dot-3200 mo rong moi byte C0/DEL, verify phai chi doc"
    has_flag "$f" dynamic_char && fail_preflight "$f chua SQL dong dung bang CHAR()/NCHAR()/CONCAT() (dot-3180), verify phai chi doc"
    has_flag "$f" return_bad && fail_preflight "$f chua RETURN thoat som truoc khi dem (dot-3193), verify phai dem du roi moi ket thuc"
    has_flag "$f" dynamic_build && fail_preflight "$f chua SQL dong dung bang noi chuoi/REPLACE()/FORMATMESSAGE()/STUFF() (dot-3193), verify phai chi doc"
    has_flag "$f" dynamic_decode && fail_preflight "$f chua SQL dong giai ma bang CAST()/CONVERT()/REVERSE()/SUBSTRING()/FORMAT()/hex 0x (dot-3200) DECOMPRESS()/OPENJSON (dot-3225) JSON_VALUE/XML .value()/STRING_SPLIT/TRIM/UPPER (dot-3232), verify phai chi doc"
    has_flag "$f" top_zero && fail_preflight "$f chua TOP 0/FETCH NEXT 0 boc phan dem (dot-3232), verify phai chi doc"
    has_flag "$f" top_offset_expr && fail_preflight "$f chua TOP bieu thuc/OFFSET/FETCH NEXT bieu thuc boc/an phan dem (dot-3244), verify phai chi doc"
    has_flag "$f" const_function && fail_preflight "$f chua ham hang so IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/ISNULL-COALESCE hang so (dot-3244), verify phai chi doc"
    has_flag "$f" bitwise_op && fail_preflight "$f chua toan tu bitwise triet tieu dem (dot-3244), verify phai chi doc"
    has_flag "$f" const_subquery && fail_preflight "$f chua subquery hang so (SELECT 0)/EXISTS (SELECT 1)/IN (SELECT hang so) (dot-3244), verify phai chi doc"
    has_flag "$f" count_cancel && fail_preflight "$f chua triet tieu COUNT COUNT - COUNT/COUNT * 0/subquery COUNT tru nhau (dot-3244), verify phai chi doc"
    has_flag "$f" collate_bad && fail_preflight "$f chua COLLATE doi quy tac so sanh chuoi (dot-3244), verify phai chi doc"
    has_flag "$f" control_loop_try && fail_preflight "$f chua TRY/CATCH nuot loi hoac WHILE/BREAK/CONTINUE/THROW boc phan dem (dot-3200), verify phai chi doc"
    has_flag "$f" const_compare && fail_preflight "$f chua dieu kien hang so 1 = 0 boc/loc phan dem (dot-3225) (1) = (0)/NOT/LIKE/IN/BETWEEN/NULL/LEN hang so (dot-3232), verify phai chi doc"
    # dot-3244: khoa cau truc alias must_be_0 tung verify:
    # doi ten/thieu/trung/them alias la deu bi tu choi.
    # Dem tren ban chuan hoa (comment da bo, chuoi payload
    # sp_executesql van dem: must-change co 1 alias trong
    # chuoi dong + 1 o nhanh ELSE). 142 co them
    # seed_roles_must_be_0, 146 co them a/b_has_leaf.
    local expected_aliases="" total_expected=0 alias_spec alias_name alias_count actual_count total_actual
    case "$f" in
      verify-zzfake-must-change.sql) expected_aliases="zzfake_must_change_left_must_be_0:2" ;;
      verify-demo-zzfake3036.sql) expected_aliases="zzfake3036_left_must_be_0:1" ;;
      verify-zzfake169-consult.sql) expected_aliases="zzfake169_left_must_be_0:1" ;;
      verify-zzfake149-isroot-grant.sql) expected_aliases="zzfake149_left_must_be_0:1" ;;
      verify-zzfake146-menu.sql) expected_aliases="a_has_b_leaf_must_be_0:1 b_has_a_leaf_must_be_0:1 zzfake146_left_must_be_0:1" ;;
      verify-zzfake142-root.sql) expected_aliases="seed_roles_must_be_0:1 zzfake142_left_must_be_0:1" ;;
      verify-zzfake137-top.sql) expected_aliases="zzfake137_top_left_must_be_0:1" ;;
      verify-zzfake153.sql) expected_aliases="zzfake153_left_must_be_0:1" ;;
      verify-zzfake139.sql) expected_aliases="zzfake139_left_must_be_0:1" ;;
      verify-zzfake-all-zero.sql) expected_aliases="total_zzfake_left_must_be_0:1" ;;
      *) fail_preflight "$f khong co khoa alias must_be_0 dot-3244, tu choi" ;;
    esac
    for alias_spec in $expected_aliases; do
      alias_name="${alias_spec%:*}"
      alias_count="${alias_spec##*:}"
      total_expected=$((total_expected + alias_count))
      actual_count="$(count_matches "$joined" "\\b${alias_name}\\b")"
      [ "$actual_count" = "$alias_count" ] || fail_preflight "$f alias $alias_name xuat hien $actual_count lan, khoa cau truc must_be_0 dot-3244 can dung $alias_count (doi ten/thieu/trung alias), tu choi"
    done
    total_actual="$(count_matches "$joined" '\b[A-Za-z0-9_]*must_be_0\b')"
    [ "$total_actual" = "$total_expected" ] || fail_preflight "$f co $total_actual token must_be_0, khoa cau truc dot-3244 can dung $total_expected (alias la/trung), tu choi"
    has_flag "$f" rowset_shape && fail_preflight "$f chua TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION boc/an phan dem (dot-3251), verify phai chi doc"
    has_flag "$f" table_hint_bad && fail_preflight "$f chua goi y bang READPAST/NOWAIT/READUNCOMMITTED/FORCESEEK/WITH khong phai NOLOCK (dot-3251), verify phai chi doc"
    has_flag "$f" self_compare && fail_preflight "$f chua so sanh cot/bien voi chinh no Account <> Account (dot-3251), verify phai chi doc"
    has_flag "$f" const_value_shape && fail_preflight "$f chua CASE THEN 0/SUM(0)/MIN-MAX-AVG/ROW_NUMBER/VALUES so/SELECT 0 tran dung so dem gia (dot-3251), verify phai chi doc"
    has_flag "$f" empty_source && fail_preflight "$f chua bang bien/bang tam rong DECLARE @t TABLE/#temp/FROM @t (dot-3251), verify phai chi doc"
    has_flag "$f" compound_cancel && fail_preflight "$f chua gan compound @t -= @t/@t * 0/-COUNT/0/COUNT triet tieu dem (dot-3251), verify phai chi doc"
    has_flag "$f" env_function && fail_preflight "$f chua ham moi truong/thoi gian/toan hoc DATEADD/SQUARE/IS_SRVROLEMEMBER/TRY_CAST hang so (dot-3251), verify phai chi doc"
    has_flag "$f" external_broker && fail_preflight "$f chua CONTAINS/FREETEXT/MATCH/SEND-RECEIVE broker ngoai so (dot-3251), verify phai chi doc"
    has_flag "$f" set_whitelist_bad && fail_preflight "$f chua SET ngoai danh sach NOCOUNT ON/XACT_ABORT ON/@bien/cot UPDATE (dot-3251, gom SET NOCOUNT OFF/TEXTSIZE/STATISTICS), verify phai chi doc"
    has_flag "$f" utf8_bad && fail_preflight "$f khong phai UTF-8 hop le dot-3251 (byte UTF-8 hong/overlong), verify phai chi doc"
    has_flag "$f" atat_any && fail_preflight "$f chua bien @@ (dot-3251), verify phai chi doc"
    : # has_flag cuoi vong lap tra 1 khi sach, khong de set -e thoat
  done
}

preflight_rs2() {
  # dot-3193: ten tran qua PATH, symlink thu muc cha va
  # hardlink deu la duong vong qua kiem tra symlink truc
  # tiep dot-3180; giai ten tran thanh duong dan roi kiem
  # tra ca tep lan thu muc cha nhu fake-seed.
  local rs2="$RS2_SQL" dir physical nlink
  case "$rs2" in
    */*) ;;
    *)
      rs2="$(command -v "$rs2" 2>/dev/null)" || fail_preflight "khong tim thay lenh $RS2_SQL"
      case "$rs2" in
        */*) ;;
        *) fail_preflight "RS2_SQL dang ten tran khong giai duoc duong dan dot-3193, tu choi: $RS2_SQL" ;;
      esac
      ;;
  esac
  [ ! -L "$rs2" ] || fail_preflight "rs2-sql.sh la lien ket (symlink) dot-3180, tu choi: $rs2"
  # dot-3225: FIFO/socket/device qua kiem tra -x nhung treo
  # wrapper khi goi; RS2_SQL phai la tep thuong.
  [ -f "$rs2" ] || fail_preflight "rs2-sql.sh khong phai tep thuong dot-3225 (FIFO/socket/device), tu choi: $rs2"
  [ -x "$rs2" ] || fail_preflight "rs2-sql.sh khong chay duoc: $rs2"
  dir="$(cd "$(dirname "$rs2")" && pwd)"
  physical="$(cd "$(dirname "$rs2")" && pwd -P)"
  [ "$dir" = "$physical" ] || fail_preflight "rs2-sql.sh qua lien ket (symlink) thu muc dot-3193, tu choi: $rs2"
  nlink="$(stat -c %h "$rs2" 2>/dev/null || stat -f %l "$rs2" 2>/dev/null || echo 1)"
  [ "$nlink" = "1" ] || fail_preflight "rs2-sql.sh la hardlink (nlink=$nlink) dot-3193, tu choi: $rs2"
  RS2_SQL="$rs2"
}

if [ "$#" -gt 1 ]; then
  echo "TU CHOI: chi nhan 0 hoac 1 doi so [--dry-run|--verify|--execute]; thua doi so khong chay gi ca." >&2
  exit 2
fi
mode="${1:---dry-run}"
case "$mode" in
  --dry-run)
    preflight_inventory
    preflight_verify_readonly
    echo "DRY-RUN (mac dinh): chi in ke hoach, 0 ghi DB, khong goi rs2-sql.sh"
    echo "PREFLIGHT OK (dot-3116): du 9 cleanup + 10 verify, moi cleanup dung mot co kho @DryRun = 1, verify chi doc."
    echo "PREFLIGHT dot-3125: kiem ke du 7 seed, khong file SQL la ngoai so 26 tep, khong SET @DryRun, quet verify khong phan biet hoa thuong."
    echo "PREFLIGHT dot-3133: chuan hoa comment/noi dong; cam SELECT INTO, FETCH INTO, OUTPUT INTO da dong; cam SET/SELECT @DryRun compound/comment, FETCH INTO @DryRun, @DryRun OUTPUT."
    echo "PREFLIGHT dot-3138: ky luat EXEC ba so dem (khong EXEC cung dong/payload/EXECUTE(@sql) lot qua), dau cham phay trong chuoi khong cat quet, cam SHUTDOWN/KILL/CHECKPOINT/OPENROWSET/OPENQUERY/OPENDATASOURCE, USE chi toi NewtouchHIS_Base."
    echo "PREFLIGHT dot-3152: cam gan compound @DryRun (+= -= *= /= %= &= |= ^=), ca 26 tep SQL khong byte NUL/BOM (UTF-16 khong lot quet), kiem ke de quy tep .sql an/thu muc con/duoi kep, verify cam DENY/DISABLE-ENABLE TRIGGER/WAITFOR/RECONFIGURE/RAISERROR/SETUSER/goi y khoa ghi."
    echo "PREFLIGHT dot-3158: dung mot cong kho IF @DryRun = 1 BEGIN ... RETURN; END, vung truoc RETURN khong ghi/EXEC/dieu khien, cam GOTO, chi thi sqlcmd ':' va bien \$(...), GO chi dong cuoi khong so dem, verify cam NEXT VALUE FOR/giao dich/CURSOR/goi y khoa SERIALIZABLE-REPEATABLEREAD-TABLOCK/SET ngoai NOCOUNT, cleanup cam SET NOEXEC, ten ba phan chi NewtouchHIS_Base/NewtouchHIS_Sett, khong ten bon phan/DB..bang, tep trong so khong lien ket."
    echo "PREFLIGHT dot-3180: cam ELSE/IF/BEGIN/WHILE trong cong @DryRun va ELSE gan sau END cua cong, chi thi sqlcmd ':'/'!!'/'ED' va GO quet tren tep goc ke ca trong comment (GO chi dong cuoi), cam byte FF/CR khong di kem LF, cleanup cam SET SHOWPLAN_ALL/TEXT/XML, cleanup/verify cam CHAR()/NCHAR()/CONCAT(), thu muc fake-seed/script/RS2_SQL khong symlink, tep trong so khong hardlink."
    echo "PREFLIGHT dot-3193: cam ELSE ngoai CASE truoc cong @DryRun, RETURN thoat som trong verify va sau cong cleanup (tru mau COL_LENGTH no-op), dong sqlcmd EXIT/QUIT/RESET tren tep goc, SQL dong dung bang noi chuoi/REPLACE()/FORMATMESSAGE()/STUFF()/STRING_AGG()/TRANSLATE(), byte VT, RS2_SQL ten tran qua PATH/symlink thu muc cha/hardlink."
    echo "PREFLIGHT dot-3200: cam TRY/CATCH nuot loi va WHILE/BREAK/CONTINUE/THROW boc phan dem o cleanup/verify, SQL dong giai ma CAST()/CONVERT()/TRY_CONVERT()/REVERSE()/SUBSTRING()/FORMAT()/LEFT()/RIGHT()/hex 0x, moi byte C0 ngoai tab/LF/CR va DEL, symlink bat ky ten nao/FIFO/socket/device/thu muc ten .sql trong fake-seed, cleanup cam SET LOCK_TIMEOUT/DEADLOCK_PRIORITY/QUERY_GOVERNOR_COST_LIMIT."
    echo "PREFLIGHT dot-3232: cleanup/verify cam dieu kien hang so dang ngoac/thap phan/dau am/so hoc/NOT/LIKE/IN/BETWEEN/NULL/ham hang so va TOP 0/FETCH NEXT 0, giai ma JSON_VALUE/XML .value()/STRING_SPLIT/QUOTENAME/PARSENAME/TRIM/UPPER; cleanup cam noi (@a) + (@b)/END +, giao dich BEGIN DISTRIBUTED va COMMIT trong chuoi khong can bang, SET XACT_ABORT OFF."
    echo "PREFLIGHT dot-3244: cleanup/verify cam TOP bieu thuc/OFFSET/FETCH NEXT bieu thuc, ham hang so IIF/CHOOSE/NULLIF/FLOOR/DATEDIFF/ISNULL-COALESCE hang so, toan tu bitwise, subquery hang so (SELECT 0)/EXISTS (SELECT 1), triet tieu COUNT, COLLATE; cleanup cam SET ANSI_DEFAULTS/DATEFORMAT/DATEFIRST/LANGUAGE; khoa cau truc alias must_be_0 tung verify (doi ten/thieu/trung/them alias la bi tu choi)."
    echo "PREFLIGHT dot-3251: cleanup/verify cam TABLESAMPLE/FOR SYSTEM_TIME/PIVOT/FOR XML-JSON/EXCEPT/UNION khong ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION, goi y bang READPAST/NOWAIT/WITH khong phai NOLOCK, so sanh cot/bien voi chinh no, CASE THEN 0/SUM(0)/ROW_NUMBER/VALUES so/SELECT 0 tran, bang bien/bang tam rong, gan compound @t -= @t/@t * 0/-COUNT/0/COUNT, ham DATEADD/SQUARE/IS_SRVROLEMEMBER/TRY_CAST hang so/@@, CONTAINS/SEND broker, SET ngoai danh sach trang (gom NOCOUNT OFF/TEXTSIZE/STATISTICS), UTF-8 hong ca seed; cleanup cam DBCC/BACKUP/INSERT/CREATE/TRUNCATE/MERGE/GRANT/DISABLE TRIGGER/ALTER-DROP ngoai so/CURSOR."
    echo "PREFLIGHT dot-3225: cleanup cam SQL dong noi bien @a + @b/@s += @b, SET IMPLICIT_TRANSACTIONS/ANSI_NULLS/QUOTED_IDENTIFIER va ho doi ngu nghia, giao dich lech BEGIN TRAN/COMMIT/ROLLBACK; cleanup/verify cam dieu kien hang so 1 = 0 va giai ma DECOMPRESS/COMPRESS/DECRYPTBYPASSPHRASE/OPENJSON/OPENXML; RS2_SQL phai la tep thuong (khong FIFO/socket/device)."
    echo "Thu tu cleanup khi parent chay --execute:"
    i=1
    for f in "${CLEANUPS[@]}"; do echo "  $i. $f"; i=$((i + 1)); done
    echo "Sau cleanup chay verify chi doc:"
    for f in "${VERIFIES[@]}"; do echo "  - $f"; done
    echo "Moi cleanup mac dinh @DryRun = 1 noi bo (dot-3104), chay truc tiep cung 0 ghi DB."
    echo "Chi go-live khi verify-zzfake-all-zero.sql bao total = 0 (tru Sys_Log)."
    ;;
  --verify)
    preflight_inventory
    preflight_verify_readonly
    preflight_rs2
    for f in "${VERIFIES[@]}"; do
      echo "== verify (chi doc): $f"
      "$RS2_SQL" -d "$DB" -i "$SCRIPT_DIR/$f"
    done
    ;;
  --execute)
    if [ "${ZZFAKE_CLEANUP_EXECUTE:-}" != "1" ]; then
      echo "TU CHOI: --execute can ZZFAKE_CLEANUP_EXECUTE=1 tuong minh (parent, sau sao luu DB demo)." >&2
      exit 2
    fi
    preflight_inventory
    preflight_verify_readonly
    preflight_rs2
    # Chuan bi va kiem chung CA 9 file tam truoc lenh goi DB
    # dau tien: loi o file cuoi cung cung khong de lai cleanup
    # nua voi. Ban goc khong bi sua, khong nhanh nao chay
    # cleanup ma khong lat co.
    tmp_files=()
    cleanup_tmp() {
      if [ "${#tmp_files[@]}" -gt 0 ]; then rm -f "${tmp_files[@]}"; fi
    }
    trap cleanup_tmp EXIT
    for f in "${CLEANUPS[@]}"; do
      tmp="$(mktemp)"
      tmp_files+=("$tmp")
      sed 's/@DryRun bit = 1/@DryRun bit = 0/' "$SCRIPT_DIR/$f" > "$tmp"
      n0="$(count_fixed "$tmp" 'DECLARE @DryRun bit = 0;')"
      n1="$(count_fixed "$tmp" '@DryRun bit = 1')"
      [ "$n0" = "1" ] || fail_preflight "file tam cua $f co $n0 khai bao @DryRun bit = 0 sau khi lat, can dung 1"
      [ "$n1" = "0" ] || fail_preflight "file tam cua $f con cum '@DryRun bit = 1' sau khi lat"
    done
    echo "PREFLIGHT OK (dot-3116): 9 file tam da lat co va kiem chung truoc lenh goi DB dau tien."
    idx=0
    for f in "${CLEANUPS[@]}"; do
      echo "== cleanup that: $f"
      "$RS2_SQL" -d "$DB" -i "${tmp_files[$idx]}"
      idx=$((idx + 1))
    done
    for f in "${VERIFIES[@]}"; do
      echo "== verify sau cleanup (chi doc): $f"
      "$RS2_SQL" -d "$DB" -i "$SCRIPT_DIR/$f"
    done
    ;;
  *)
    echo "Cach dung: $0 [--dry-run|--verify|--execute]" >&2
    exit 2
    ;;
esac
