# Bịt khe hở ZZFAKE điều kiện hằng số dạng khác, TOP 0, nối qua hàm/ngoặc biến, JSON/XML và giao dịch phân tán — web-base-hosp (dot-3232)

Cơ sở V2.2 `4b37c4faf`, cổng điều phối
`scripts/fake-seed/cleanup-zzfake-all.sh` sau dot-3225.
Slice này chứng minh mười chín dạng phá hoại còn qua
preflight dot-3225 trên bản sao tạm (trạng thái 0, verify
giả lập gọi đủ mười lần), rồi sửa cổng điều phối để bịt
chúng, thêm khóa test dot-3232 và giữ checklist
zero-ZZFAKE đầy đủ. Không seed mới, không sửa tệp SQL
trong sổ, không chạy cleanup hay verify trên cơ sở dữ
liệu thật, không trình bày dữ liệu giả như dữ liệu thật,
và mọi dòng giả vẫn phải dọn sạch đếm về không trước
go-live. Chạy khô mặc định vẫn không gọi `rs2-sql.sh`,
kể cả khi cờ xác nhận chạy thật đã đặt mà không có đối
số `--execute`. Đây là respawn của slice dot-3229;
worktree wt-3229 giữ nguyên không đụng, HO71 không đụng.

## Quy trình sáu bước và phê duyệt của senior

- Planning (lập kế hoạch): đọc sổ dot-3095/3098/3104,
  preflight dot-3110/3116/3125/3133/3138/3152/3158/3180/
  3193/3200/3225 và tồn đọng ghi thẳng của dot-3225.
  Kiểm tra bản nguyên vẹn trước khi sửa: cleanup/verify
  không dùng `TOP`, không `TRIM`/`UPPER`/`JSON_VALUE`,
  cả chín cleanup đều `SET XACT_ABORT ON`, cộng
  `(SELECT COUNT...)` của họ 137 và `IN` trên cột/biến là
  dạng hợp lệ phải giữ. Mười chín dạng phá hoại dưới đây
  đều qua preflight cũ trên bản sao tạm bằng chương
  trình giả lập thay `rs2-sql.sh`.
- Review (rà soát, senior tự phê duyệt): senior tự phê
  duyệt thiết kế bịt khe hở trước khi viết: đánh giá điều
  kiện hằng số thay vì cấm mọi hằng số (`CASE WHEN 1 = 1`
  và `IN` trên cột hợp lệ giữ nguyên), cấm `TOP 0` thay
  vì cấm mọi `TOP`, cấm họ hàm biến đổi chuỗi và nối
  ngoặc biến ở cleanup thay vì phân tích kiểu biến, đếm
  giao dịch trên bản đã bỏ chuỗi thay vì cấm chuỗi chứa
  từ khóa, và chỉ cấm `SET XACT_ABORT OFF` thay vì cấm
  mọi `SET XACT_ABORT` (cả chín cleanup hợp lệ đều `ON`).
  Phần không bịt được bằng kiểm tra hình thức
  (synonym/view/hàm ngoài sổ, số đếm viết cứng
  `SELECT 0`, điều kiện qua `OBJECT_ID`/`COL_LENGTH` giả
  mạo, nội dung `RS2_SQL`, `PATH` chứa công cụ giả, đổi
  tệp giữa preflight và lệnh gọi) ghi thẳng là tồn đọng,
  không tuyên bố đã an toàn tuyệt đối.
- Development (phát triển): chỉ sửa cổng điều phối,
  tài liệu này và khóa test dot-3232. Không sửa tệp SQL
  trong sổ, không seed mới, không đổi thứ tự cleanup và
  verify, không đổi ba chế độ chạy khô/verify/chạy thật.
- Testing (kiểm thử): khóa test dot-3232 phá hoại bản
  sao tạm bằng chương trình giả lập thay `rs2-sql.sh`;
  bản nguyên vẹn qua chạy khô không cần `rs2-sql.sh`
  tồn tại, cộng số `@vendor + @c` và cộng
  `(SELECT COUNT...)` không bị chặn oan. Không đăng
  nhập, không dựng bản, không ghi cơ sở dữ liệu thật.
- Review (rà soát lại): đối chiếu checklist
  zero-ZZFAKE, phân biệt chặn demo và chặn go-live ở
  dưới; tồn đọng synonym/số đếm viết cứng/nội dung
  `RS2_SQL`/`PATH` chặn chạy `--execute` trên bản mã
  chưa được parent rà diff, không chặn demo khi tệp
  trong sổ đúng nguyên bản đã rà soát và dữ liệu giả
  được nói rõ.
- Publishing (phát hành): commit cục bộ trên nhánh
  dot-3232 chờ parent rà soát, không merge, không push,
  không đụng portal khác, HO71 không đụng, wt-3229 giữ
  nguyên.

## Mười chín dạng phá hoại nay đã bịt

Mọi dạng phá hoại dưới đây bị preflight từ chối với
trạng thái 2 và 0 lệnh gọi chương trình giả lập, ở cả
chạy khô mặc định lẫn `--verify` giả lập. Đây là bằng
chứng preflight hình thức, không phải bằng chứng câu
SQL đã chạy trên cơ sở dữ liệu thật.

### Điều kiện hằng số dạng ngoặc, thập phân, dấu âm và số học (đã bịt một phần)

Verify lọc phần đếm bằng `(1) = (0)`, `1.0 = 0.0`,
`-1 = 1` hoặc `1 - 1 = 1` đều qua preflight cũ vì
dot-3225 chỉ đánh giá số nguyên và chuỗi trần, và làm
số đếm về không giả. Nay cleanup và verify đánh giá cả
hằng số số có ngoặc, thập phân, ký hiệu khoa học, dấu
âm/dương và biểu thức số học hằng số hai toán hạng
trước phép so sánh. `CASE WHEN 1 = 1` đúng hợp lệ của
khóa dot-3193 không bị chặn oan. Phần chưa bịt được ghi
thẳng: số đếm viết cứng `SELECT 0` trần, điều kiện qua
`OBJECT_ID`/`COL_LENGTH` giả mạo và synonym/view/hàm
ngoài sổ vẫn ngoài mô hình hình thức.

### NOT, LIKE, IN, BETWEEN, NULL và hàm trên hằng số (đã bịt một phần)

Verify thêm `NOT (1 = 1)`, `'a' LIKE 'b'`,
`1 IN (0, 2)`, `1 BETWEEN 2 AND 3`, `NULL IS NOT NULL`
hoặc `LEN('') = 1` đều qua preflight cũ và lọc phần
đếm về không giả. Nay cleanup và verify đánh giá
`NOT` trên so sánh hằng số đúng, `LIKE`/`NOT LIKE`
chuỗi-chuỗi, `IN`/`NOT IN` hằng số trong danh sách hằng
số, `BETWEEN`/`NOT BETWEEN` hằng số, `NULL IS NOT
NULL`, hằng số `IS NULL`, và cấm hàm trên hằng số
`LEN`/`DATALENGTH`/`ASCII`/`UNICODE`/`CHARINDEX`/
`PATINDEX`/`ABS`/`SIGN` với đối số hằng số. `IN` trên
cột/biến như `AuthorizedPeriod IN (0, 1, 2, 3)`,
`Code LIKE 'ZZFAKE%'` và `COL_LENGTH`/`OBJECT_ID` trên
tên đối tượng hợp lệ giữ nguyên không chặn oan.

### TOP 0 và FETCH NEXT 0 bọc phần đếm (đã bịt)

Verify đếm trên `(SELECT TOP 0 * FROM ...)` qua
preflight cũ và cho số đếm không giả dù dòng giả còn
nguyên. Nay cleanup và verify cấm `TOP 0` (kể cả
`TOP (0)`) và `FETCH NEXT 0`. Tệp trong sổ không dùng
`TOP`; định danh `ZZFAKE_TOP` không phải `TOP` vì không
có ranh giới từ nên không bị chặn oan.

### Nối qua kết quả hàm và ngoặc biến ở cleanup (đã bịt một phần)

Cleanup dựng `@s` bằng `TRIM(@a) + TRIM(@b)` hoặc
`(@a) + (@b)` rồi `EXEC sp_executesql @s` đều qua
preflight cũ, đúng tồn đọng nối qua kết quả hàm của
dot-3225. Nay cleanup cấm `TRIM`/`LTRIM`/`RTRIM`/
`UPPER`/`LOWER` ở cả cleanup và verify, và cấm nối
`(@biến) +`, `+ (@biến)` và `END +` ở cleanup. Cộng
`(SELECT COUNT...)` hợp lệ của họ 137 và cộng số
`@vendor + @c` trong verify giữ nguyên. Phần chưa bịt
được ghi thẳng: synonym/view/hàm ngoài sổ và số đếm
viết cứng vẫn qua preflight hình thức; parent rà mọi
tên đối tượng lạ trong chín cleanup và mười verify
trước `--execute`.

### Giải mã JSON, XML và họ còn lại (đã bịt một phần)

Cleanup dựng SQL động bằng `JSON_VALUE(@j, '$.x')`,
phương thức XML `@x.value(...)` hoặc
`STRING_SPLIT(@s, ',')` qua preflight cũ vì danh sách
giải mã dot-3225 chưa gồm họ JSON/XML dạng hàm/phương
thức và tách chuỗi. Nay cleanup và verify cấm thêm
`JSON_VALUE()`, `JSON_QUERY()`, phương thức
`.value()`/`.query()`/`.nodes()`/`.exist()`/
`.modify()`, `STRING_SPLIT()`, `QUOTENAME()` và
`PARSENAME()`. Phần chưa bịt được ghi thẳng như trên:
nội dung `RS2_SQL` đúng bản, `PATH` chứa công cụ giả
thay `perl`/`find`/`grep` và việc đổi tệp giữa
preflight và lệnh gọi bởi cùng một người dùng hệ điều
hành vẫn ngoài mô hình hình thức.

### Giao dịch phân tán và COMMIT trong chuỗi (đã bịt)

Cleanup thêm `BEGIN DISTRIBUTED TRANSACTION;` qua
preflight cũ vì dot-3225 chỉ đếm `BEGIN TRAN`/
`BEGIN TRANSACTION`, và thêm `BEGIN TRANSACTION;
SELECT 'COMMIT';` cũng qua vì chuỗi `'COMMIT'` được
đếm cân bằng giả trên bản còn chuỗi; cả hai đều để giao
dịch mở rồi rollback khi ngắt kết nối, thành công giả.
Nay số `BEGIN [DISTRIBUTED] TRAN` và `COMMIT` được đếm
trên bản đã bỏ chuỗi ký tự, `ROLLBACK`/`SAVE TRAN` cũng
xét trên bản đó, và verify cũng cấm giao dịch phân tán.
Cả chín cleanup trong sổ đều đúng một
`BEGIN TRANSACTION` và một `COMMIT TRANSACTION` nên
không bị chặn oan.

### SET XACT_ABORT OFF ở cleanup (đã bịt)

Cleanup thêm `SET XACT_ABORT OFF;` qua preflight cũ:
lỗi xóa không rollback giao dịch, phần còn lại vẫn
`COMMIT` thành thành công giả mà dòng giả còn một phần.
Nay cleanup cấm `SET XACT_ABORT OFF`; cả chín cleanup
trong sổ đều `SET XACT_ABORT ON` nên không bị chặn oan,
và verify đã cấm mọi `SET` ngoài `NOCOUNT` và biến từ
dot-3158 nên không đổi.

### Giới hạn hình thức ghi thẳng

Preflight là kiểm tra hình thức trên mã nguồn, không
phải trình phân tích T-SQL đầy đủ và không chứng minh
câu SQL chạy đúng trên dữ liệu thật. Khóa test dot-3232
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

## Ba chế độ giữ nguyên sau dot-3232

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
viết cứng và điều kiện qua `OBJECT_ID`/`COL_LENGTH`,
đối chiếu mã băm với commit đã rà soát, xác nhận `PATH`
sạch và `rs2-sql.sh` đúng bản là tệp thường.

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
      dot-3158, dot-3180, dot-3193, dot-3200, dot-3225
      và dot-3232: đủ chín cleanup, mười verify, bảy
      seed, không tệp SQL lạ ngoài sổ hai mươi sáu tệp,
      không symlink bất kỳ tên nào, FIFO, socket, device
      hay thư mục tên `.sql` trong `fake-seed`, cả hai
      mươi sáu tệp là UTF-8 không BOM và không byte NUL,
      không tệp trong sổ là liên kết hay hardlink, thư
      mục `fake-seed` và script không qua symlink, mỗi
      cleanup đúng một cổng `IF @DryRun = 1 BEGIN ...
      RETURN; END` với thân cổng không
      `ELSE`/`IF`/`BEGIN`/`WHILE`, không `ELSE` gắn sau
      cổng, không `ELSE` ngoài `CASE` trước cổng, không
      `RETURN` sau cổng ngoài mẫu `COL_LENGTH` no-op,
      verify không `RETURN`, cleanup/verify không
      `TRY/CATCH`/`WHILE`/`BREAK`/`CONTINUE`/`THROW`,
      không `GOTO`, không chỉ thị sqlcmd trên tệp gốc
      kể cả trong comment gồm dòng `EXIT`/`QUIT`/`RESET`,
      không biến script `$(...)`, `GO` trên tệp gốc chỉ
      dòng cuối không số đếm, không byte FF/VT/CR lạ và
      không byte C0/DEL lạ, verify chỉ đọc gồm không
      `NEXT VALUE FOR`, giao dịch kể cả phân tán, con
      trỏ, gợi ý khóa giữ khóa và `SET` ngoài `NOCOUNT`,
      cleanup không `SET NOEXEC`/`SHOWPLAN_*`/
      `LOCK_TIMEOUT`/`IMPLICIT_TRANSACTIONS`/
      `ANSI_NULLS`/`QUOTED_IDENTIFIER`/`XACT_ABORT
      OFF`, cleanup không nối biến `@a + @b`/`@s += @b`/
      `(@a) + (@b)`, giao dịch cleanup cân bằng
      `BEGIN [DISTRIBUTED] TRAN`/`COMMIT` đếm trên bản
      đã bỏ chuỗi không `ROLLBACK`, cleanup/verify không
      `CHAR()`/`CONCAT()`/nối chuỗi quanh dấu nháy/
      `REPLACE()`/`FORMATMESSAGE()`/`STUFF()`/`CAST()`/
      `CONVERT()`/`REVERSE()`/`SUBSTRING()`/`FORMAT()`/
      `DECOMPRESS()`/`OPENJSON()`/`JSON_VALUE()`/
      `.value()`/`STRING_SPLIT()`/`TRIM()`/`UPPER()`/
      hex `0x`, không điều kiện hằng số sai mọi dạng
      `1 = 0`/`(1) = (0)`/`NOT (1 = 1)`/`'a' LIKE 'b'`/
      `1 IN (0)`/`NULL IS NOT NULL`/`LEN('') = 1`,
      không `TOP 0`/`FETCH NEXT 0`, tên ba phần chỉ
      `NewtouchHIS_Base` và `NewtouchHIS_Sett`, không
      tên bốn phần và không dạng `DB..bang`, `RS2_SQL`
      là tệp thường không FIFO/socket/device. Preflight
      lỗi thì dừng, sửa mã và rà soát lại, không chạy
      tay từng cleanup để né cổng điều phối.
- [ ] Parent đã rà phần tồn đọng dot-3232: không tên
      đối tượng lạ có thể là synonym/view/hàm ngoài sổ
      trong chín cleanup và mười verify, không số đếm
      viết cứng `SELECT 0`, điều kiện qua
      `OBJECT_ID`/`COL_LENGTH` giả mạo, mã băm hai mươi
      sáu tệp khớp commit đã rà soát, `PATH` sạch không
      công cụ giả, `RS2_SQL` là tệp thường không phải
      symlink/hardlink, không qua symlink thư mục cha,
      tên trần qua PATH đã giải đúng tệp và đúng bản đã
      rà soát. Chưa rà xong thì không chạy `--execute`.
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
| Tồn đọng synonym/số đếm viết cứng/nội dung `RS2_SQL`/`PATH` dot-3232 còn ngoài mô hình hình thức, nhưng hai mươi sáu tệp đúng nguyên bản commit đã rà soát và parent chưa chạy `--execute` | Không | Có, cho tới khi parent rà diff theo checklist | Demo bình thường trên dữ liệu giả đã khai rõ; không chạy cleanup thật trên bản mã chưa rà |
| Tệp trong sổ lệch khỏi commit đã rà soát, thư mục `fake-seed` là symlink, tệp trong sổ là hardlink, hoặc mã băm không khớp | Có, tới khi khôi phục đúng bản đã rà soát | Có | Bản mã dọn dẹp đã lệch khỏi sổ; khôi phục và rà soát lại, không né cổng điều phối |
| Preflight chạy khô thất bại, gồm cổng `@DryRun` sai dạng, `ELSE` trong/trước/sau cổng, `RETURN` thoát sớm, `TRY/CATCH`/`WHILE` bọc phần đếm, điều kiện hằng số mọi dạng, `TOP 0`, giao dịch lệch kể cả phân tán và `COMMIT` trong chuỗi, `SET XACT_ABORT OFF`/`IMPLICIT_TRANSACTIONS`/`ANSI_NULLS` trong cleanup, nối biến và nối ngoặc biến, chỉ thị sqlcmd trên tệp gốc gồm `EXIT`/`QUIT`/`RESET`, `GO` không phải dòng cuối, byte FF/VT/CR/C0/DEL lạ, `CHAR()`/`CONCAT()`/nối chuỗi/`REPLACE()`/`CAST()` hex/`DECOMPRESS()`/`JSON_VALUE()`/`TRIM()`, symlink/FIFO trong `fake-seed`, `RS2_SQL` không phải tệp thường, verify không còn chỉ đọc, tên ba phần lạc cơ sở dữ liệu | Có, tới khi mã được sửa và preflight đạt lại | Có | Sửa và rà soát lại, không chạy tay từng cleanup |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Verify đọc qua synonym, view hoặc hàm ngoài sổ, số
  đếm viết cứng `SELECT 0`, điều kiện qua
  `OBJECT_ID`/`COL_LENGTH` giả mạo, nội dung `RS2_SQL`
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
