# Bịt khe hở ZZFAKE định dạng tập dòng, gợi ý bảng, tự so sánh, giá trị hằng số dựng sẵn, nguồn rỗng, gán compound, hàm môi trường, danh sách trắng SET, lệnh quản trị cleanup và UTF-8 — web-base-hosp (dot-3251)

Cơ sở V2.2 `7f3379bbf`, cổng điều phối
`scripts/fake-seed/cleanup-zzfake-all.sh` sau dot-3244.
Slice này chứng minh bốn mươi bảy dạng phá hoại còn qua
preflight dot-3244 trên bản sao tạm (trạng thái 0, verify
giả lập gọi đủ mười lần), rồi sửa cổng điều phối để bịt
chúng, thêm khóa test dot-3251 và giữ checklist
zero-ZZFAKE đầy đủ. Không seed mới, không sửa tệp SQL
trong sổ, không chạy cleanup hay verify trên cơ sở dữ
liệu thật, không trình bày dữ liệu giả như dữ liệu thật,
và mọi dòng giả vẫn phải dọn sạch đếm về không trước
go-live. Chạy khô mặc định vẫn không gọi `rs2-sql.sh`,
kể cả khi cờ xác nhận chạy thật đã đặt mà không có đối
số `--execute`. Đây là respawn slice4; HO71 không đụng,
không qua portal khác, không đăng nhập, không ghi cơ sở
dữ liệu thật.

## Quy trình sáu bước và phê duyệt của senior

- Planning (lập kế hoạch): đọc sổ chín cleanup, mười
  verify, bảy seed và preflight dot-3110/3116/3125/3133/
  3138/3152/3158/3180/3193/3200/3225/3232/3244 cùng tồn
  đọng ghi thẳng của dot-3244. Kiểm tra bản nguyên vẹn
  trước khi sửa: cleanup/verify chỉ dùng `UNION ALL`,
  không `TABLESAMPLE`/`SYSTEM_TIME`/`PIVOT`/`FOR JSON`/
  `EXCEPT`/`GROUP BY`/`HAVING`/`DISTINCT`/`APPLY`/
  `OPTION`; gợi ý bảng duy nhất là `WITH (NOLOCK)` của
  họ 139/153; hàm chỉ `COUNT`/`SUM`/`OBJECT_ID`/
  `COL_LENGTH`/`GETDATE`/`ISNULL`/`COALESCE`/`TRY_CAST`
  trên cột; `SUM(CASE WHEN ... THEN 1 ELSE 0 END)`,
  `CASE THEN 0 ELSE 1 END AS column_exists`,
  `SELECT 0 AS zzfake_must_change_left_must_be_0` khi cột
  vắng, `VALUES ('xt_accessregistor', ...)`,
  `object_id = OBJECT_ID(...)`, `SET @vendor = @vendor
  + @c`, `@@ROWCOUNT`, `ALTER TABLE ... DROP COLUMN` và
  `DROP TABLE` là dạng hợp lệ phải giữ. Bốn mươi bảy
  dạng phá hoại dưới đây đều qua preflight cũ trên bản
  sao tạm bằng chương trình giả lập thay `rs2-sql.sh`.
- Review (rà soát, senior tự phê duyệt): senior tự phê
  duyệt thiết kế bịt khe hở trước khi viết: cấm họ định
  dạng tập dòng và gợi ý bảng ngoài `NOLOCK` hợp lệ thay
  vì cấm mọi `WITH`; cấm tự so sánh đúng cùng một cột/
  biến nhưng giữ gán cộng dồn `@vendor` và
  `object_id = OBJECT_ID(...)`; chỉ cấm `CASE THEN 0`
  khi nhánh `ELSE` là `COUNT`/`SUM`/biến để giữ
  `column_exists`, và miễn đúng một `SELECT 0` trong sổ
  must-change khi cột vắng; danh sách trắng `SET` thay
  vì thêm từng tùy chọn nguy hiểm; cleanup chỉ giữ
  `ALTER TABLE ... DROP COLUMN` và `DROP TABLE`/`COLUMN`
  hợp lệ của họ 139/153. Phần không bịt được bằng kiểm
  tra hình thức (synonym/view/hàm ngoài sổ, số đếm viết
  cứng có `FROM`, đổi mã/mẫu `ZZFAKE`/bảng/cột tại chỗ,
  điều kiện qua `OBJECT_ID`/`COL_LENGTH` giả mạo,
  `NOLOCK` hợp lệ họ 139/153, nội dung `RS2_SQL`, `PATH`
  chứa công cụ giả, đổi tệp giữa preflight và lệnh gọi)
  ghi thẳng là tồn đọng, không tuyên bố đã an toàn tuyệt
  đối.
- Development (phát triển): chỉ sửa cổng điều phối,
  tài liệu này và khóa test dot-3251. Không sửa tệp SQL
  trong sổ, không seed mới, không đổi thứ tự cleanup và
  verify, không đổi ba chế độ chạy khô/verify/chạy thật.
- Testing (kiểm thử): khóa test dot-3251 phá hoại bản
  sao tạm bằng chương trình giả lập thay `rs2-sql.sh`;
  bản nguyên vẹn qua chạy khô không cần `rs2-sql.sh`
  tồn tại, các dạng hợp lệ `WITH (NOLOCK)`,
  `SUM(CASE THEN 1 ELSE 0)`, `THEN 0 ELSE 1`,
  `SELECT 0` must-change, `VALUES` tên bảng,
  `object_id = OBJECT_ID(...)`, cộng dồn `@vendor`,
  `TRY_CAST` trên cột, `@@ROWCOUNT` và
  `ALTER TABLE ... DROP COLUMN` không bị chặn oan.
  Không đăng nhập, không dựng bản, không ghi cơ sở dữ
  liệu thật.
- Review (rà soát lại): đối chiếu checklist
  zero-ZZFAKE, phân biệt chặn demo và chặn go-live ở
  dưới; tồn đọng synonym/số đếm viết cứng có `FROM`/đổi
  tại chỗ/nội dung `RS2_SQL`/`PATH` chặn chạy `--execute`
  trên bản mã chưa được parent rà diff, không chặn demo
  khi tệp trong sổ đúng nguyên bản đã rà soát và dữ liệu
  giả được nói rõ.
- Publishing (phát hành): commit cục bộ trên nhánh
  dot-3251 chờ parent rà soát, không merge, không push,
  không đụng portal khác, HO71 không đụng.

## Bốn mươi bảy dạng phá hoại nay đã bịt

Mọi dạng phá hoại dưới đây bị preflight từ chối với
trạng thái 2 và 0 lệnh gọi chương trình giả lập, ở cả
chạy khô mặc định lẫn `--verify` giả lập. Đây là bằng
chứng preflight hình thức, không phải bằng chứng câu
SQL đã chạy trên cơ sở dữ liệu thật.

### Định dạng tập dòng TABLESAMPLE/SYSTEM_TIME/PIVOT/FOR JSON/EXCEPT/UNION không ALL/GROUP BY/HAVING/DISTINCT/APPLY/OPTION (đã bịt)

Verify đếm trên `TABLESAMPLE (0 PERCENT)`, đọc
`FOR SYSTEM_TIME AS OF '2020-01-01'` trước khi seed,
xoay `PIVOT`, biến kết quả thành `FOR JSON PATH`, trừ
tập bằng `EXCEPT`, khử trùng bằng `UNION` không `ALL`
hoặc `COUNT(DISTINCT Account)`, gom nhóm
`GROUP BY Account HAVING COUNT(*) < 0`, hay gắn
`OPTION (FORCE ORDER)` đều qua preflight cũ và làm số
đếm biến mất, trùng lặp hoặc về không giả. Nay cleanup
và verify cấm `TABLESAMPLE`, `FOR SYSTEM_TIME`,
`PIVOT`/`UNPIVOT`, `FOR XML`/`FOR JSON`,
`EXCEPT`/`INTERSECT`, `UNION` không `ALL`,
`GROUP BY`, `HAVING`, `DISTINCT`, `ROLLUP`/`CUBE`,
`CROSS`/`OUTER APPLY` và `OPTION (...)`. Tệp trong sổ
chỉ dùng `UNION ALL` nên không bị chặn oan.

### Gợi ý bảng READPAST/NOWAIT/WITH không phải NOLOCK (đã bịt, giữ NOLOCK họ 139/153)

Verify đếm với `WITH (READPAST)` bỏ qua dòng đang bị
khóa đều qua preflight cũ: dòng giả đang bị giao dịch
khác giữ khóa bị bỏ qua, số đếm về không giả. Nay
cleanup và verify cấm mọi `WITH (...)` không phải đúng
`WITH (NOLOCK)`, cấm `READUNCOMMITTED`, `READPAST`,
`NOWAIT`, `ROWLOCK`, `PAGLOCK`, `FORCESEEK`,
`FORCESCAN`, `READCOMMITTED` và gợi ý nối
`LOOP`/`HASH`/`MERGE`/`REMOTE JOIN`. `WITH (NOLOCK)`
hợp lệ của họ 139/153 trên bảng nhà cung cấp giữ
nguyên; rủi ro đọc bẩn của chính `NOLOCK` đó ghi thẳng
ở tồn đọng, parent đối chiếu khi rà diff.

### So sánh cột/biến với chính nó (đã bịt)

Verify lọc `WHERE Account <> Account`, hoặc chọn
`CASE WHEN Account = Account THEN 0 ELSE COUNT(*) END`
đều qua preflight cũ và lọc hết dòng giả hoặc dựng số
đếm không. Nay cleanup và verify cấm so sánh đúng cùng
một cột/biến bằng mọi toán tử `=`/`<>`/`!=`/`<`/`>`/
`<=`/`>=` và `IS [NOT] DISTINCT FROM`, kể cả dạng
ngoặc vuông và khác hoa thường. Gán cộng dồn
`SET @vendor = @vendor + @c`, truyền tham số đặt tên
`@mark = @mark` và `object_id = OBJECT_ID(...)` hợp lệ
không bị chặn oan. Tự so sánh khác tiền tố bảng như
`u.Account <> Account` vẫn ngoài mô hình hình thức,
ghi thẳng ở tồn đọng.

### Giá trị hằng số dựng sẵn CASE THEN 0/SUM(0)/ROW_NUMBER/VALUES số/SELECT 0 trần (đã bịt một phần)

Verify chọn `CASE WHEN 1 = 1 THEN 0 ELSE COUNT(*) END`,
`SUM(0)`, `ROW_NUMBER() OVER (...)`, đếm trên
`(VALUES (0))` hay `(VALUES ('0'))`, hoặc chọn trần
`SELECT 0 AS x;`/`SELECT '0' AS x;` đều qua preflight
cũ. Nay cleanup và verify cấm `CASE THEN 0`/`NULL` khi
nhánh `ELSE` là `COUNT`/`SUM`/biến, cấm `SUM` trên
hằng số, họ `MIN`/`MAX`/`AVG`/`STDEV`/`VAR`/
`COUNT_BIG`/`APPROX_COUNT_DISTINCT`/`CHECKSUM_AGG`,
họ hàm cửa sổ và `OVER (...)`, `VALUES` số/chuỗi số,
và `SELECT` hằng số trần không `FROM`. Dạng hợp lệ
`SUM(CASE WHEN ... THEN 1 ELSE 0 END)`,
`CASE THEN 0 ELSE 1 END AS column_exists`,
`SELECT 0 AS zzfake_must_change_left_must_be_0` khi cột
vắng, `VALUES ('xt_accessregistor', ...)` và
`EXISTS (SELECT 1 FROM ...)` giữ nguyên. Phần chưa bịt
được ghi thẳng: số đếm viết cứng có `FROM` như
`SELECT 0 AS x FROM dbo.Sys_User` và biến đã gán không
vẫn qua preflight hình thức.

### Nguồn rỗng bảng biến/bảng tạm (đã bịt)

Verify khai báo `DECLARE @t TABLE (c int);` rồi
`SELECT COUNT(*) FROM @t` đếm trên nguồn rỗng dựng sẵn
đều qua preflight cũ. Nay cleanup và verify cấm bảng
biến `DECLARE @t TABLE`, bảng tạm `#temp` và
`FROM`/`JOIN @bien`. Tệp trong sổ không dùng các dạng
này nên không bị chặn oan.

### Gán compound và triệt tiêu còn lại (đã bịt)

Verify gán `SET @t -= @t;`, chọn `@t * 0`,
`-COUNT(*)` hoặc `0 / COUNT(*)` đều qua preflight cũ:
dot-3244 chỉ cấm `COUNT - COUNT`, `COUNT * 0` và biến
trừ chính nó dạng trừ trần. Nay cleanup và verify cấm
mọi gán compound `+=`/`-=`/`*=`/`/=`/`%=`/`&=`/`|=`/
`^=` trên biến, `@bien * 0`, `-COUNT(...)`,
`0 / COUNT(...)`, `0 / @bien` và `@bien % @bien`. Cộng
dồn hợp lệ `@vendor = @vendor + @c` giữ nguyên.

### Hàm môi trường/thời gian/toán học và biến @@ (đã bịt một phần)

Verify lọc bằng `DATEADD(year, 100, GETDATE()) <
GETDATE()`, chọn `SQUARE(0)`, `@@SPID`,
`IS_SRVROLEMEMBER('sysadmin') = 0` hoặc
`TRY_CAST('x' AS int)` đều qua preflight cũ. Nay
cleanup và verify cấm họ dịch thời gian
`DATEADD`/`DATEFROMPARTS`/`EOMONTH`/`SYSDATETIME`/
`GETUTCDATE`/`CURRENT_TIMESTAMP`, họ toán học/chuỗi
`SQUARE`/`EXP`/`LOG`/`SIN`/`RAND`/`NEWID`/`HASHBYTES`/
`SOUNDEX`/`SPACE`/`REPLICATE`/`PARSE`, `TRY_CAST` trên
hằng số, họ siêu dữ liệu/môi trường `DB_ID`/
`OBJECT_NAME`/`USER_NAME`/`IS_MEMBER`/
`IS_SRVROLEMEMBER`/`SESSION_CONTEXT`/`CURRENT_USER`,
và biến `@@` (cleanup chỉ giữ `@@ROWCOUNT` hợp lệ của
họ must-change). `GETDATE() AS server_time`,
`OBJECT_ID`/`COL_LENGTH` và `TRY_CAST(xmdm AS int)`
trên cột giữ nguyên; điều kiện giả mạo qua chính
`OBJECT_ID`/`COL_LENGTH` vẫn là tồn đọng ghi thẳng.

### Vị từ ngoài sổ và broker CONTAINS/SEND (đã bịt)

Verify lọc bằng `CONTAINS(Account, 'ZZFAKE')` hoặc gửi
`SEND ON CONVERSATION ...` đều qua preflight cũ: vị từ
toàn văn bản và Service Broker không nằm trong danh
sách ghi/quản trị cũ. Nay cleanup và verify cấm
`CONTAINS`/`FREETEXT`/`CONTAINSTABLE`/`FREETEXTTABLE`/
`MATCH (...)`, `SEND`/`RECEIVE` và
`BEGIN`/`END`/`GET`/`MOVE CONVERSATION`.

### Danh sách trắng SET và SET NOCOUNT OFF/TEXTSIZE/STATISTICS (đã bịt)

Verify thêm `SET NOCOUNT OFF;`, cleanup thêm
`SET TEXTSIZE 0;` hoặc `SET STATISTICS XML ON;` đều
qua preflight cũ: danh sách đen cũ không chứa các tùy
chọn này, đầu ra bị cắt hoặc thêm tập kết quả lạ làm
bằng chứng khó đọc và lệch khỏi bản đã rà soát. Nay
mọi `SET` trong cleanup và verify phải thuộc danh sách
trắng: `SET NOCOUNT ON`, `SET XACT_ABORT ON`,
`SET @bien = ...` hoặc `UPDATE ... SET cot = ...`.
Mọi `SET` khác, gồm `SET NOCOUNT OFF`, đều bị từ chối.

### Lệnh quản trị/DDL cleanup ngoài sổ (đã bịt)

Cleanup thêm `DBCC FREEPROCCACHE;`,
`BACKUP DATABASE ...`, `INSERT INTO dbo.Sys_User ...`,
`CREATE TABLE dbo.ZZFAKE_T ...`,
`DISABLE TRIGGER ALL ON dbo.Sys_User;`,
`GRANT SELECT ... TO PUBLIC;`,
`ALTER TABLE dbo.Sys_User NOCHECK CONSTRAINT ALL;`,
`DROP VIEW dbo.vX;`, `TRUNCATE TABLE dbo.Sys_User;`,
`RAISERROR('ZZFAKE', 0, 1);` hoặc con trỏ
`DECLARE c CURSOR ... FETCH ABSOLUTE 1 ...` đều qua
preflight cũ vì danh sách quản trị cũ chỉ áp cho verify
và một phần cleanup. Nay cleanup cấm `DBCC`, `BACKUP`,
`RESTORE`, `TRUNCATE`, `MERGE`, `CREATE`, `INSERT`,
`RAISERROR`, `GRANT`/`REVOKE`/`DENY`,
`DISABLE`/`ENABLE TRIGGER`, `SELECT INTO`, `CURSOR`,
`FETCH ABSOLUTE`/`RELATIVE`/`PRIOR`/`LAST`, và mọi
`ALTER`/`DROP` ngoài `ALTER TABLE ... DROP COLUMN`,
`DROP TABLE`, `DROP COLUMN` hợp lệ của họ 139/153. Tên
tệp `-grant.sql` và alias `grants_left_must_be_0` không
phải lệnh `GRANT` nên không bị chặn oan.

### UTF-8 hợp lệ cả hai mươi sáu tệp gồm seed (đã bịt)

Verify hoặc seed chèn byte UTF-8 hỏng trong comment
đều qua preflight cũ vì dot-3152 chỉ cấm byte NUL và
BOM, trong khi checklist tuyên bố cả hai mươi sáu tệp
là UTF-8. Nay cả chín cleanup, mười verify và bảy seed
phải giải mã UTF-8 chặt chẽ (byte hỏng, dạng overlong
và surrogate đều bị từ chối), kể cả seed mà cổng điều
phối không bao giờ gọi. Tiếng Việt có dấu hợp lệ trong
sổ không bị chặn oan.

### Giới hạn hình thức ghi thẳng

Preflight là kiểm tra hình thức trên mã nguồn, không
phải trình phân tích T-SQL đầy đủ và không chứng minh
câu SQL chạy đúng trên dữ liệu thật. Khóa test dot-3251
dùng chương trình giả lập thay `rs2-sql.sh` trên bản sao
tạm: nó chứng minh preflight từ chối từng dạng phá hoại
với 0 lệnh gọi, nhưng không chứng minh số đếm thật và
không phải bằng chứng đếm về không. Sổ vẫn đúng chín
cleanup, mười verify và bảy seed:

- cleanup-zzfake-must-change.sql
- cleanup-demo-zzfake3036.sql
- cleanup-zzfake169-consult.sql
- cleanup-zzfake149-isroot-grant.sql
- cleanup-zzfake146-menu.sql
- cleanup-zzfake142-root.sql
- cleanup-zzfake137-top.sql
- cleanup-zzfake153.sql
- cleanup-zzfake139.sql
- verify-zzfake-must-change.sql
- verify-demo-zzfake3036.sql
- verify-zzfake169-consult.sql
- verify-zzfake149-isroot-grant.sql
- verify-zzfake146-menu.sql
- verify-zzfake142-root.sql
- verify-zzfake137-top.sql
- verify-zzfake153.sql
- verify-zzfake139.sql
- verify-zzfake-all-zero.sql
- seed-demo-zzfake3036.sql
- seed-zzfake139.sql
- seed-zzfake142-root.sql
- seed-zzfake146-menu.sql
- seed-zzfake149-isroot-grant.sql
- seed-zzfake153.sql
- seed-zzfake169-consult.sql

## Ba chế độ giữ nguyên sau dot-3251

```bash
# Chạy khô mặc định (an toàn, không ghi): preflight rồi in kế hoạch
bash scripts/fake-seed/cleanup-zzfake-all.sh
# Verify chỉ đọc toàn bộ họ và kiểm tra về không
bash scripts/fake-seed/cleanup-zzfake-all.sh --verify
# Chỉ parent, sau demo và sao lưu: cleanup thật rồi verify
ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute
```

Chạy khô mặc định vẫn không cần `rs2-sql.sh` tồn tại.
Cờ xác nhận một mình không chạy thật, thừa đối số và đối
số không rõ vẫn bị từ chối như dot-3110, và cổng điều
phối không bao giờ gọi seed ở mọi chế độ. Trước
`--execute`, parent vẫn rà diff hai mươi sáu tệp, rà
tên đối tượng lạ có thể là synonym/view/hàm, rà số đếm
viết cứng có `FROM`, đổi mã/mẫu/bảng/cột tại chỗ và
điều kiện qua `OBJECT_ID`/`COL_LENGTH`, đối chiếu mã
băm với commit đã rà soát, xác nhận `PATH` sạch và
`rs2-sql.sh` đúng bản là tệp thường.

## Checklist zero-ZZFAKE trước go-live

Chỉ go-live khi mọi mục dưới đây đạt. Mỗi lần chạy ghi
lại bằng chứng: thời gian máy chủ, người chạy, lệnh đã
chạy, chín cột tổng từng họ,
`total_zzfake_left_must_be_0` và verdict. Thiếu bằng
chứng ghi lại thì coi như chưa đạt.

- [ ] Đã sao lưu cơ sở dữ liệu demo, tắt cờ môi trường
      demo và khóa lại mọi tài khoản giả trước khi chạy
      cleanup thật; ghi lại thời điểm sao lưu và người
      thực hiện.
- [ ] Chạy khô mặc định báo preflight đạt trên đúng bản
      mã sẽ chạy thật, gồm kiểm kê dot-3125, chuẩn hóa
      dot-3133, kỷ luật dot-3138, bịt khe dot-3152,
      dot-3158, dot-3180, dot-3193, dot-3200, dot-3225,
      dot-3232, dot-3244 và dot-3251: đủ chín cleanup,
      mười verify, bảy seed, không tệp SQL lạ ngoài sổ
      hai mươi sáu tệp, không symlink bất kỳ tên nào,
      FIFO, socket, device hay thư mục tên `.sql` trong
      `fake-seed`, cả hai mươi sáu tệp là UTF-8 hợp lệ
      không BOM và không byte NUL, không tệp trong sổ là
      liên kết hay hardlink, thư mục `fake-seed` và
      script không qua symlink, mỗi cleanup đúng một
      cổng `IF @DryRun = 1 BEGIN ... RETURN; END` với
      thân cổng không `ELSE`/`IF`/`BEGIN`/`WHILE`, không
      `ELSE` gắn sau cổng, không `ELSE` ngoài `CASE`
      trước cổng, không `RETURN` sau cổng ngoài mẫu
      `COL_LENGTH` no-op, verify không `RETURN`,
      cleanup/verify không
      `TRY/CATCH`/`WHILE`/`BREAK`/`CONTINUE`/`THROW`,
      không `GOTO`, không chỉ thị sqlcmd trên tệp gốc kể
      cả trong comment gồm dòng `EXIT`/`QUIT`/`RESET`,
      không biến script `$(...)`, `GO` trên tệp gốc chỉ
      dòng cuối không số đếm, không byte FF/VT/CR lạ và
      không byte C0/DEL lạ, verify chỉ đọc gồm không
      `NEXT VALUE FOR`, giao dịch kể cả phân tán, con
      trỏ, gợi ý khóa giữ khóa và `SET` ngoài danh sách
      trắng, cleanup không `SET` ngoài danh sách trắng
      gồm `NOCOUNT OFF`/`TEXTSIZE`/`STATISTICS`/
      `NOEXEC`/`SHOWPLAN_*`/`LOCK_TIMEOUT`/
      `IMPLICIT_TRANSACTIONS`/`ANSI_NULLS`/
      `QUOTED_IDENTIFIER`/`XACT_ABORT OFF`/
      `ANSI_DEFAULTS`/`DATEFORMAT`/`DATEFIRST`/
      `LANGUAGE`, cleanup không nối biến
      `@a + @b`/`@s += @b`/`(@a) + (@b)`, giao dịch
      cleanup cân bằng `BEGIN [DISTRIBUTED] TRAN`/
      `COMMIT` đếm trên bản đã bỏ chuỗi không
      `ROLLBACK`, cleanup/verify không
      `CHAR()`/`CONCAT()`/nối chuỗi quanh dấu nháy/
      `REPLACE()`/`FORMATMESSAGE()`/`STUFF()`/`CAST()`/
      `CONVERT()`/`REVERSE()`/`SUBSTRING()`/`FORMAT()`/
      `DECOMPRESS()`/`OPENJSON()`/`JSON_VALUE()`/
      `.value()`/`STRING_SPLIT()`/`TRIM()`/`UPPER()`/
      hex `0x`, không điều kiện hằng số sai mọi dạng
      `1 = 0`/`(1) = (0)`/`NOT (1 = 1)`/`'a' LIKE 'b'`/
      `1 IN (0)`/`NULL IS NOT NULL`/`LEN('') = 1`,
      không `TOP` cú pháp thật/`OFFSET`/`FETCH NEXT`
      biểu thức, không hàm hằng số
      `IIF`/`NULLIF`/`FLOOR`/`DATEDIFF`/
      `ISNULL(NULL, 0)`, không toán tử bitwise, không
      subquery hằng số `(SELECT 0)`/`EXISTS (SELECT 1)`,
      không triệt tiêu `COUNT`, không `COLLATE`, không
      `TABLESAMPLE`/`FOR SYSTEM_TIME`/`PIVOT`/
      `FOR XML`/`FOR JSON`/`EXCEPT`/`INTERSECT`/`UNION`
      không `ALL`/`GROUP BY`/`HAVING`/`DISTINCT`/
      `APPLY`/`OPTION`, không gợi ý bảng
      `READPAST`/`NOWAIT`/`WITH` không phải `NOLOCK`,
      không tự so sánh `Account <> Account`, không
      `CASE THEN 0 ELSE COUNT`/`SUM(0)`/`ROW_NUMBER`/
      `VALUES` số/`SELECT 0` trần, không bảng biến/bảng
      tạm rỗng, không gán compound `@t -= @t`/`@t * 0`/
      `-COUNT`/`0 / COUNT`, không hàm
      `DATEADD`/`SQUARE`/`IS_SRVROLEMEMBER`/
      `TRY_CAST` hằng số/biến `@@` ngoài `@@ROWCOUNT`
      cleanup, không `CONTAINS`/`SEND` broker, cleanup
      không `DBCC`/`BACKUP`/`INSERT`/`CREATE`/
      `TRUNCATE`/`MERGE`/`GRANT`/`DISABLE TRIGGER`/
      `ALTER`/`DROP` ngoài sổ/`CURSOR`, alias
      `must_be_0` từng verify đúng đa tập trong sổ, tên
      ba phần chỉ `NewtouchHIS_Base` và
      `NewtouchHIS_Sett`, không tên bốn phần và không
      dạng `DB..bang`, `RS2_SQL` là tệp thường không
      FIFO/socket/device. Preflight lỗi thì dừng, sửa mã
      và rà soát lại, không chạy tay từng cleanup để né
      cổng điều phối.
- [ ] Parent đã rà phần tồn đọng dot-3251: không tên
      đối tượng lạ có thể là synonym/view/hàm ngoài sổ
      trong chín cleanup và mười verify, không số đếm
      viết cứng có `FROM`, không đổi mã/mẫu `ZZFAKE`/
      bảng/cột tại chỗ, không tự so sánh khác tiền tố
      bảng, điều kiện qua `OBJECT_ID`/`COL_LENGTH` giả
      mạo, `NOLOCK` họ 139/153 đúng nguyên bản, mã băm
      hai mươi sáu tệp khớp commit đã rà soát, `PATH`
      sạch không công cụ giả, `RS2_SQL` là tệp thường
      không phải symlink/hardlink, không qua symlink thư
      mục cha, tên trần qua PATH đã giải đúng tệp và
      đúng bản đã rà soát. Chưa rà xong thì không chạy
      `--execute`.
- [ ] Đã chạy verify chỉ đọc trước cleanup và số đếm
      khớp sổ dot-3104; còn dòng ZZFAKE không rõ họ thì
      dừng go-live, điều tra và bổ sung sổ trước, không
      xóa tay không truy vết.
- [ ] Parent chạy đúng một lệnh
      `ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute`,
      không thêm đối số, không chạy sát giờ demo và
      không chạy trên cơ sở dữ liệu production có dữ
      liệu thật chưa đối chiếu.
- [ ] Từng verify họ báo cột tổng về không:
      `zzfake137_top_left_must_be_0`,
      `zzfake139_left_must_be_0`,
      `zzfake142_left_must_be_0`,
      `zzfake146_left_must_be_0`,
      `zzfake149_left_must_be_0`,
      `zzfake153_left_must_be_0`,
      `zzfake169_left_must_be_0`,
      `zzfake3036_left_must_be_0` và
      `zzfake_must_change_left_must_be_0` đều bằng không.
- [ ] `verify-zzfake-all-zero.sql` báo
      `total_zzfake_left_must_be_0` bằng không và verdict
      GO; ngoại lệ duy nhất là nhật ký kiểm toán
      `Sys_Log`, giữ dấu để truy vết.
- [ ] Hai phần cleanup tự động không xóa đã được parent
      xử lý tay theo snapshot: dòng
      `Sys_OrganizeAuthorize` người tạo mang dấu ZZFAKE
      ngoài phạm vi tổ chức đỉnh giả và dòng ủy quyền
      explicit của tổ chức demo trên ứng dụng 3/4 nếu
      buổi kiểm tra đã tạo; tuyệt đối không đụng dòng
      `*` của ứng dụng 1/2; xử lý xong chạy lại verify
      toàn bộ và ghi bằng chứng mới.
- [ ] Schema bảng nhà cung cấp giả họ 139/153 đã được
      thay bằng DDL thật của nhà cung cấp hoặc đã cleanup
      và kiểm tra trực tiếp lại; dữ liệu bệnh viện thật
      chỉ nhập sau khi checklist này đạt toàn bộ.
- [ ] Bằng chứng lần chạy verify cuối (thời gian máy
      chủ, người chạy, chín cột tổng, tổng toàn bộ,
      verdict GO) đã được lưu kèm hồ sơ go-live; không
      tuyên bố zero-ZZFAKE chỉ bằng khóa test tĩnh hay
      chương trình giả lập.

## Phân biệt chặn demo và chặn go-live

| Tình trạng | Chặn demo? | Chặn go-live? | Cách xử lý đúng |
|---|---|---|---|
| Dòng ZZFAKE trong sổ còn hiện diện, dấu nhìn thấy được, người giới thiệu nói rõ là dữ liệu giả | Không | Có, cho tới khi dọn sạch đếm về không | Giữ nguyên cho buổi demo, không cleanup sát giờ; dọn sau demo theo checklist trên |
| Tồn đọng synonym/số đếm viết cứng có `FROM`/đổi tại chỗ/nội dung `RS2_SQL`/`PATH` dot-3251 còn ngoài mô hình hình thức, nhưng hai mươi sáu tệp đúng nguyên bản commit đã rà soát và parent chưa chạy `--execute` | Không | Có, cho tới khi parent rà diff theo checklist | Demo bình thường trên dữ liệu giả đã khai rõ; không chạy cleanup thật trên bản mã chưa rà |
| Tệp trong sổ lệch khỏi commit đã rà soát, thư mục `fake-seed` là symlink, tệp trong sổ là hardlink, hoặc mã băm không khớp | Có, tới khi khôi phục đúng bản đã rà soát | Có | Bản mã dọn dẹp đã lệch khỏi sổ; khôi phục và rà soát lại, không né cổng điều phối |
| Preflight chạy khô thất bại, gồm cổng `@DryRun` sai dạng, `ELSE` trong/trước/sau cổng, `RETURN` thoát sớm, `TRY/CATCH`/`WHILE` bọc phần đếm, điều kiện hằng số mọi dạng, `TOP` biểu thức/`OFFSET`/`FETCH` biểu thức, hàm hằng số, bitwise, subquery hằng số, triệt tiêu `COUNT`, `COLLATE`, `TABLESAMPLE`/`SYSTEM_TIME`/`PIVOT`/`FOR JSON`/`EXCEPT`/`UNION` không `ALL`/`GROUP BY`/`DISTINCT`/`OPTION`, gợi ý bảng `READPAST`/`WITH` không phải `NOLOCK`, tự so sánh cột/biến, `CASE THEN 0 ELSE COUNT`/`SUM(0)`/`ROW_NUMBER`/`VALUES` số/`SELECT 0` trần, bảng biến rỗng, gán compound/triệt tiêu còn lại, hàm môi trường/`@@`, `CONTAINS`/`SEND`, `SET` ngoài danh sách trắng gồm `NOCOUNT OFF`/`TEXTSIZE`/`STATISTICS`, lệnh quản trị/DDL cleanup ngoài sổ, UTF-8 hỏng kể cả seed, alias `must_be_0` đổi tên/thiếu/trùng/lạ, giao dịch lệch kể cả phân tán và `COMMIT` trong chuỗi, nối biến và nối ngoặc biến, chỉ thị sqlcmd trên tệp gốc gồm `EXIT`/`QUIT`/`RESET`, `GO` không phải dòng cuối, byte FF/VT/CR/C0/DEL lạ, `CHAR()`/`CONCAT()`/nối chuỗi/`REPLACE()`/`CAST()` hex/`DECOMPRESS()`/`JSON_VALUE()`/`TRIM()`, symlink/FIFO trong `fake-seed`, `RS2_SQL` không phải tệp thường, verify không còn chỉ đọc, tên ba phần lạc cơ sở dữ liệu | Có, tới khi mã được sửa và preflight đạt lại | Có | Sửa và rà soát lại, không chạy tay từng cleanup |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Verify đọc qua synonym, view hoặc hàm ngoài sổ, số
  đếm viết cứng có `FROM`, biến đã gán không, đổi mã/
  mẫu `ZZFAKE`/bảng/cột tại chỗ, tự so sánh khác tiền
  tố bảng, điều kiện qua `OBJECT_ID`/`COL_LENGTH` giả
  mạo, `NOLOCK` hợp lệ họ 139/153, nội dung `RS2_SQL`
  và `PATH` chứa công cụ giả vẫn ngoài mô hình hình
  thức; đổi tệp giữa preflight và lệnh gọi bởi cùng
  người dùng hệ điều hành cũng vậy. Parent rà diff, đối
  chiếu mã băm, xác nhận `PATH` sạch và chạy trên máy
  đã khóa trước `--execute`.
- Slice này không chạy verify hay cleanup thật, nên số
  đếm thật và verdict zero-ZZFAKE vẫn chờ parent chạy
  `--verify` trước demo và chạy lại sau cleanup thật.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt
  theo lệnh một portal; verify toàn bộ đếm cả phía
  Sett.
- Không chuyển sang portal tiếp theo cho tới khi người
  dùng đồng ý.
