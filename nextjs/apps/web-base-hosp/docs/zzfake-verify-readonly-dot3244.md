# Bịt khe hở ZZFAKE OFFSET/TOP biểu thức, hằng số hàm, bitwise, subquery hằng, triệt tiêu COUNT, collation, SET ANSI_DEFAULTS/DATEFORMAT và khóa cấu trúc alias must_be_0 — web-base-hosp (dot-3244)

Cơ sở V2.2 `9b8077b78`, cổng điều phối
`scripts/fake-seed/cleanup-zzfake-all.sh` sau dot-3232.
Slice này chứng minh hai mươi bốn dạng phá hoại còn qua
preflight dot-3232 trên bản sao tạm (trạng thái 0, verify
giả lập gọi đủ mười lần), rồi sửa cổng điều phối để bịt
chúng, thêm khóa test dot-3244 và giữ checklist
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
  3138/3152/3158/3180/3193/3200/3225/3232 cùng tồn đọng
  ghi thẳng của dot-3232. Kiểm tra bản nguyên vẹn trước
  khi sửa: cleanup/verify không dùng `TOP` cú pháp thật,
  `OFFSET`, `FETCH NEXT`, `COLLATE`, toán tử bitwise,
  `IIF`/`NULLIF`/`FLOOR`/`DATEDIFF`, không trừ/nhân/chia
  quanh `COUNT`; `ISNULL`/`COALESCE` chỉ trên cột/biến,
  `EXISTS (SELECT 1 FROM ...)` và cộng
  `(SELECT COUNT...)` là dạng hợp lệ phải giữ, chuỗi
  `'ZZFAKE137/TOP ZERO'` và `@topCode` không phải `TOP`
  cú pháp. Hai mươi bốn dạng phá hoại dưới đây đều qua
  preflight cũ trên bản sao tạm bằng chương trình giả
  lập thay `rs2-sql.sh`.
- Review (rà soát, senior tự phê duyệt): senior tự phê
  duyệt thiết kế bịt khe hở trước khi viết: cấm `TOP`
  theo cú pháp thật (`TOP` theo sau là ngoặc/số/biến)
  thay vì cấm mọi chữ `TOP` để không chặn oan chuỗi
  `ZZFAKE137/TOP` và `@topCode`; cấm họ hàm hằng số
  không có trong sổ và chỉ cấm `ISNULL`/`COALESCE` khi
  đối số đầu là hằng số, giữ dạng trên cột/biến; cấm
  bitwise vì sổ không dùng kể cả trong chuỗi; cấm
  subquery chọn hằng số không `FROM`, giữ
  `EXISTS (SELECT 1 FROM ...)`; cấm triệt tiêu quanh
  `COUNT` nhưng giữ cộng dồn số đếm; khóa đa tập alias
  `must_be_0` từng verify thay vì chỉ đếm tổng. Phần
  không bịt được bằng kiểm tra hình thức
  (synonym/view/hàm ngoài sổ, số đếm viết cứng
  `SELECT 0` trần không alias trong sổ, điều kiện qua
  `OBJECT_ID`/`COL_LENGTH` giả mạo, nội dung `RS2_SQL`,
  `PATH` chứa công cụ giả, đổi tệp giữa preflight và
  lệnh gọi) ghi thẳng là tồn đọng, không tuyên bố đã an
  toàn tuyệt đối.
- Development (phát triển): chỉ sửa cổng điều phối,
  tài liệu này và khóa test dot-3244. Không sửa tệp SQL
  trong sổ, không seed mới, không đổi thứ tự cleanup và
  verify, không đổi ba chế độ chạy khô/verify/chạy thật.
- Testing (kiểm thử): khóa test dot-3244 phá hoại bản
  sao tạm bằng chương trình giả lập thay `rs2-sql.sh`;
  bản nguyên vẹn qua chạy khô không cần `rs2-sql.sh`
  tồn tại, cộng số `@vendor + @c`, `COALESCE` trên cột
  và alias `must_be_0` đúng sổ không bị chặn oan. Không
  đăng nhập, không dựng bản, không ghi cơ sở dữ liệu
  thật.
- Review (rà soát lại): đối chiếu checklist
  zero-ZZFAKE, phân biệt chặn demo và chặn go-live ở
  dưới; tồn đọng synonym/số đếm viết cứng/nội dung
  `RS2_SQL`/`PATH` chặn chạy `--execute` trên bản mã
  chưa được parent rà diff, không chặn demo khi tệp
  trong sổ đúng nguyên bản đã rà soát và dữ liệu giả
  được nói rõ.
- Publishing (phát hành): commit cục bộ trên nhánh
  dot-3244 chờ parent rà soát, không merge, không push,
  không đụng portal khác, HO71 không đụng.

## Hai mươi bốn dạng phá hoại nay đã bịt

Mọi dạng phá hoại dưới đây bị preflight từ chối với
trạng thái 2 và 0 lệnh gọi chương trình giả lập, ở cả
chạy khô mặc định lẫn `--verify` giả lập. Đây là bằng
chứng preflight hình thức, không phải bằng chứng câu
SQL đã chạy trên cơ sở dữ liệu thật.

### OFFSET, TOP biểu thức và FETCH biểu thức (đã bịt)

Verify thêm `ORDER BY Account OFFSET 1 ROWS` ẩn dòng
tổng hợp, đếm trên `(SELECT TOP (1 - 1) * FROM ...)`
hoặc `TOP (@z)` với `@z = 0`, hay
`FETCH NEXT (2 - 2) ROWS ONLY` đều qua preflight cũ vì
dot-3232 chỉ cấm `TOP 0`/`FETCH NEXT 0` trần, và làm số
đếm biến mất hoặc về không giả. Nay cleanup và verify
cấm mọi `TOP` cú pháp thật (`TOP` theo sau là ngoặc, số
hoặc biến), mọi `OFFSET` và `FETCH NEXT`/`FETCH FIRST`.
Tệp trong sổ không dùng các dạng này; chuỗi
`'ZZFAKE137/TOP ZERO CHECK'`, `'ZZFAKE137/TOP cleanup
done'` và biến `@topCode` không phải `TOP` cú pháp nên
không bị chặn oan.

### Hằng số hàm IIF/NULLIF/FLOOR/DATEDIFF và ISNULL/COALESCE hằng số (đã bịt một phần)

Verify lọc hoặc dựng số đếm bằng
`IIF(1 = 1, 0, 1) = 1`, `NULLIF(1, 1) IS NOT NULL`,
`DATEDIFF(day, GETDATE(), GETDATE()) = 1`, hoặc chọn
`ISNULL(NULL, 0)`, `COALESCE(NULL, 0)`, `FLOOR(0.5)`
làm giá trị đều qua preflight cũ vì dot-3232 chỉ cấm
hàm chuỗi/số học trên hằng số `LEN`/`ABS`/`SIGN`. Nay
cleanup và verify cấm họ `IIF`/`CHOOSE`/`NULLIF`/
`FLOOR`/`CEILING`/`ROUND`/`POWER`/`SQRT`/`ISNUMERIC`/
`DATEDIFF`/`DATEPART`/`YEAR`/`MONTH`/`DAY` (tệp trong
sổ không dùng) và cấm `ISNULL`/`COALESCE` khi đối số
đầu là hằng số `NULL`/số/chuỗi. `ISNULL` trên cột/biến
như `ISNULL(c.DepartmentCode, '')`,
`ISNULL(@realZt, 0)`, `COALESCE(m.Name, b.Name)` và
`GETDATE() AS server_time` giữ nguyên không chặn oan.
Phần chưa bịt được ghi thẳng: số đếm viết cứng
`SELECT 0` trần không alias trong sổ, điều kiện qua
`OBJECT_ID`/`COL_LENGTH` giả mạo và synonym/view/hàm
ngoài sổ vẫn ngoài mô hình hình thức.

### Toán tử bitwise triệt tiêu và lọc đếm (đã bịt)

Verify chọn `COUNT(*) & 0`, lọc bằng `(1 ^ 1) = 1`
hoặc `~0 = 0` đều qua preflight cũ và làm số đếm về
không giả hoặc lọc hết dòng giả. Nay cleanup và verify
cấm toán tử bitwise `&`, `|`, `^`, `~`; tệp trong sổ
không dùng các ký tự này kể cả trong chuỗi (dấu `~` chỉ
nằm trong comment đường dẫn đã bị chuẩn hóa bỏ), nên
không chặn oan bản nguyên vẹn.

### Subquery hằng số không FROM (đã bịt một phần)

Verify lọc bằng `NOT EXISTS (SELECT 1)`,
`Account IN (SELECT N'ZZFAKE_NOPE')` hoặc chọn
`(SELECT 0)` làm số đếm đều qua preflight cũ. Nay
cleanup và verify cấm subquery chọn hằng số
số/`NULL`/chuỗi mà không có `FROM`, kể cả dạng có alias
trong ngoặc. `EXISTS (SELECT 1 FROM ...)` và
`(SELECT COUNT(*) FROM ...)` hợp lệ trong sổ giữ
nguyên. Phần chưa bịt được ghi thẳng như trên:
synonym/view/hàm ngoài sổ và số đếm viết cứng trần vẫn
qua preflight hình thức; parent rà mọi tên đối tượng lạ
trong chín cleanup và mười verify trước `--execute`.

### Triệt tiêu COUNT bằng trừ, nhân, chia (đã bịt)

Verify chọn `COUNT(*) - COUNT(*)`, `COUNT(*) * 0` hoặc
subquery đếm trừ subquery đếm
`(SELECT COUNT(*) ...) - (SELECT COUNT(*) ...)` đều
qua preflight cũ và cho tổng về không giả dù dòng giả
còn nguyên. Nay cleanup và verify cấm trừ/nhân/chia/
chia dư quanh `COUNT(...)`, dạng trừ/nhân/chia trước
`(SELECT COUNT`, subquery đếm trừ nhau, biến trừ chính
nó và nhân với không quanh biến/ngoặc. Cộng dồn hợp lệ
`(SELECT COUNT...) + (SELECT COUNT...)` và cộng số
`@vendor + @c` giữ nguyên không chặn oan.

### Collation đổi quy tắc so sánh chuỗi (đã bịt)

Verify lọc bằng
`Account COLLATE Latin1_General_CS_AS LIKE 'zzfake%'`
qua preflight cũ: collation phân biệt hoa thường làm
mẫu chữ thường không khớp mã `ZZFAKE` chữ hoa, số đếm
về không giả. Nay cleanup và verify cấm `COLLATE`; tệp
trong sổ không dùng collation tường minh nên không chặn
oan.

### SET ANSI_DEFAULTS, DATEFORMAT, DATEFIRST, LANGUAGE ở cleanup (đã bịt)

Cleanup thêm `SET ANSI_DEFAULTS OFF;` hoặc
`SET DATEFORMAT dmy;` qua preflight cũ: gói
`ANSI_DEFAULTS` đổi một loạt ngữ nghĩa so sánh/`NULL`
cùng lúc, `DATEFORMAT`/`DATEFIRST`/`LANGUAGE` đổi cách
phân tích ngày, phạm vi xóa lệch khỏi bản đã rà soát mà
vẫn báo thành công. Nay cleanup cấm thêm
`ANSI_DEFAULTS`, `DATEFORMAT`, `DATEFIRST` và
`LANGUAGE` trong danh sách `SET` nguy hiểm; verify đã
cấm mọi `SET` ngoài `NOCOUNT` và biến từ dot-3158 nên
không đổi. Cả chín cleanup trong sổ chỉ
`SET NOCOUNT ON`, `SET XACT_ABORT ON` và gán biến nên
không bị chặn oan.

### Khóa cấu trúc verify alias must_be_0 (đã bịt)

Verify đổi tên alias `zzfake139_left_must_be_0` thành
tên không còn dấu `must_be_0`, thêm
`SELECT 0 AS zzfake139_left_must_be_0;` trùng alias
viết cứng, hoặc thêm alias lạ
`SELECT 0 AS other_left_must_be_0;` đều qua preflight
cũ vì cổng chưa từng kiểm tra alias: người đọc bằng
chứng có thể đọc nhầm dòng không giả là cột tổng của
họ. Nay mỗi verify khóa đúng đa tập alias trong sổ
trên bản đã chuẩn hóa (comment đã bỏ, chuỗi payload
`sp_executesql` vẫn đếm): must-change đúng hai lần
`zzfake_must_change_left_must_be_0` (một trong chuỗi
động, một ở nhánh `ELSE`), 142 gồm
`seed_roles_must_be_0` và `zzfake142_left_must_be_0`,
146 gồm `a_has_b_leaf_must_be_0`,
`b_has_a_leaf_must_be_0` và `zzfake146_left_must_be_0`,
các họ còn lại đúng một alias tổng của họ và all-zero
đúng một `total_zzfake_left_must_be_0`; đồng thời tổng
token `must_be_0` phải khớp, nên đổi tên, thiếu, trùng
hay thêm alias lạ đều bị từ chối. Khóa này không chứng
minh giá trị đếm thật; số đếm viết cứng trần không
alias trong sổ vẫn là tồn đọng ghi thẳng.

### Giới hạn hình thức ghi thẳng

Preflight là kiểm tra hình thức trên mã nguồn, không
phải trình phân tích T-SQL đầy đủ và không chứng minh
câu SQL chạy đúng trên dữ liệu thật. Khóa test dot-3244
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

## Ba chế độ giữ nguyên sau dot-3244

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
      dot-3158, dot-3180, dot-3193, dot-3200, dot-3225,
      dot-3232 và dot-3244: đủ chín cleanup, mười verify,
      bảy seed, không tệp SQL lạ ngoài sổ hai mươi sáu
      tệp, không symlink bất kỳ tên nào, FIFO, socket,
      device hay thư mục tên `.sql` trong `fake-seed`,
      cả hai mươi sáu tệp là UTF-8 không BOM và không
      byte NUL, không tệp trong sổ là liên kết hay
      hardlink, thư mục `fake-seed` và script không qua
      symlink, mỗi cleanup đúng một cổng
      `IF @DryRun = 1 BEGIN ... RETURN; END` với thân
      cổng không `ELSE`/`IF`/`BEGIN`/`WHILE`, không
      `ELSE` gắn sau cổng, không `ELSE` ngoài `CASE`
      trước cổng, không `RETURN` sau cổng ngoài mẫu
      `COL_LENGTH` no-op, verify không `RETURN`,
      cleanup/verify không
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
      OFF`/`ANSI_DEFAULTS`/`DATEFORMAT`/`DATEFIRST`/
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
      không triệt tiêu `COUNT`, không `COLLATE`, alias
      `must_be_0` từng verify đúng đa tập trong sổ, tên
      ba phần chỉ `NewtouchHIS_Base` và
      `NewtouchHIS_Sett`, không tên bốn phần và không
      dạng `DB..bang`, `RS2_SQL` là tệp thường không
      FIFO/socket/device. Preflight lỗi thì dừng, sửa mã
      và rà soát lại, không chạy tay từng cleanup để né
      cổng điều phối.
- [ ] Parent đã rà phần tồn đọng dot-3244: không tên
      đối tượng lạ có thể là synonym/view/hàm ngoài sổ
      trong chín cleanup và mười verify, không số đếm
      viết cứng `SELECT 0` trần, điều kiện qua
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
| Tồn đọng synonym/số đếm viết cứng/nội dung `RS2_SQL`/`PATH` dot-3244 còn ngoài mô hình hình thức, nhưng hai mươi sáu tệp đúng nguyên bản commit đã rà soát và parent chưa chạy `--execute` | Không | Có, cho tới khi parent rà diff theo checklist | Demo bình thường trên dữ liệu giả đã khai rõ; không chạy cleanup thật trên bản mã chưa rà |
| Tệp trong sổ lệch khỏi commit đã rà soát, thư mục `fake-seed` là symlink, tệp trong sổ là hardlink, hoặc mã băm không khớp | Có, tới khi khôi phục đúng bản đã rà soát | Có | Bản mã dọn dẹp đã lệch khỏi sổ; khôi phục và rà soát lại, không né cổng điều phối |
| Preflight chạy khô thất bại, gồm cổng `@DryRun` sai dạng, `ELSE` trong/trước/sau cổng, `RETURN` thoát sớm, `TRY/CATCH`/`WHILE` bọc phần đếm, điều kiện hằng số mọi dạng, `TOP` biểu thức/`OFFSET`/`FETCH` biểu thức, hàm hằng số, bitwise, subquery hằng số, triệt tiêu `COUNT`, `COLLATE`, alias `must_be_0` đổi tên/thiếu/trùng/lạ, giao dịch lệch kể cả phân tán và `COMMIT` trong chuỗi, `SET XACT_ABORT OFF`/`IMPLICIT_TRANSACTIONS`/`ANSI_NULLS`/`ANSI_DEFAULTS`/`DATEFORMAT` trong cleanup, nối biến và nối ngoặc biến, chỉ thị sqlcmd trên tệp gốc gồm `EXIT`/`QUIT`/`RESET`, `GO` không phải dòng cuối, byte FF/VT/CR/C0/DEL lạ, `CHAR()`/`CONCAT()`/nối chuỗi/`REPLACE()`/`CAST()` hex/`DECOMPRESS()`/`JSON_VALUE()`/`TRIM()`, symlink/FIFO trong `fake-seed`, `RS2_SQL` không phải tệp thường, verify không còn chỉ đọc, tên ba phần lạc cơ sở dữ liệu | Có, tới khi mã được sửa và preflight đạt lại | Có | Sửa và rà soát lại, không chạy tay từng cleanup |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Verify đọc qua synonym, view hoặc hàm ngoài sổ, số
  đếm viết cứng `SELECT 0` trần không alias trong sổ,
  điều kiện qua `OBJECT_ID`/`COL_LENGTH` giả mạo, nội
  dung `RS2_SQL` và `PATH` chứa công cụ giả vẫn ngoài
  mô hình hình thức; đổi tệp giữa preflight và lệnh gọi
  bởi cùng người dùng hệ điều hành cũng vậy. Parent rà
  diff, đối chiếu mã băm, xác nhận `PATH` sạch và chạy
  trên máy đã khóa trước `--execute`.
- Slice này không chạy verify hay cleanup thật, nên số
  đếm thật và verdict zero-ZZFAKE vẫn chờ parent chạy
  `--verify` trước demo và chạy lại sau cleanup thật.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt
  theo lệnh một portal; verify toàn bộ đếm cả phía
  Sett.
- Không chuyển sang portal tiếp theo cho tới khi người
  dùng đồng ý.
