# Bịt khe hở ZZFAKE TRY/CATCH, WHILE, giải mã SQL động, byte điều khiển và kiểm kê liên kết — web-base-hosp (dot-3200)

Cơ sở V2.2 `bebe193d9`, cổng điều phối
`scripts/fake-seed/cleanup-zzfake-all.sh` sau dot-3193.
Slice này chứng minh chín dạng phá hoại còn qua
preflight dot-3193 trên bản sao tạm (trạng thái 0, verify
giả lập gọi đủ mười lần), rồi sửa cổng điều phối để bịt
chúng, thêm khóa test dot-3200 và giữ checklist
zero-ZZFAKE đầy đủ. Không seed mới, không sửa tệp SQL
trong sổ, không chạy cleanup hay verify trên cơ sở dữ
liệu thật, không trình bày dữ liệu giả như dữ liệu thật,
và mọi dòng giả vẫn phải dọn sạch đếm về không trước
go-live. Chạy khô mặc định vẫn không gọi `rs2-sql.sh`,
kể cả khi cờ xác nhận chạy thật đã đặt mà không có đối
số `--execute`.

## Quy trình sáu bước và phê duyệt của senior

- Planning (lập kế hoạch): đọc sổ dot-3095/3098/3104,
  preflight dot-3110/3116/3125/3133/3138/3152/3158/3180/
  3193 và tồn đọng ghi thẳng của dot-3193. Kiểm tra bản
  nguyên vẹn trước khi sửa: cleanup/verify không có
  `BEGIN TRY`/`BEGIN CATCH`/`WHILE`/`THROW` (chỉ có chữ
  `THROW` trong comment của hai verify), không
  `CAST()`/`CONVERT()`/`REVERSE()`/`SUBSTRING()`/
  `FORMAT()`/`LEFT()`/`RIGHT()` dạng hàm và không
  literal hex `0x...`, không byte điều khiển C0 ngoài
  tab/LF/CR và không byte DEL, thư mục `fake-seed` chỉ
  có tệp thường cấp trên cùng. `TRY_CAST` trong
  verify-zzfake139 và `LEFT JOIN` là dạng hợp lệ phải
  giữ. Chín dạng phá hoại dưới đây đều qua preflight cũ
  trên bản sao tạm bằng chương trình giả lập thay
  `rs2-sql.sh`.
- Review (rà soát, senior tự phê duyệt): senior tự phê
  duyệt thiết kế bịt khe hở trước khi viết: cấm hẳn
  `TRY/CATCH` và vòng lặp thay vì phân tích điều kiện,
  cấm họ hàm giải mã chuỗi và literal hex thay vì liệt
  kê từng cách dựng từ khóa ghi, từ chối mọi byte C0/DEL
  lạ như FF/VT/CR, và kiểm kê mọi loại mục trong
  `fake-seed` thay vì chỉ tệp thường/liên kết. Phần
  không bịt được bằng kiểm tra hình thức (synonym/view/
  hàm ngoài sổ, nội dung `RS2_SQL`, `PATH` chứa công cụ
  giả, điều kiện `IF 1 = 0` bọc phần đếm, số đếm viết
  cứng, đổi tệp giữa preflight và lệnh gọi) ghi thẳng
  là tồn đọng, không tuyên bố đã an toàn tuyệt đối.
- Development (phát triển): chỉ sửa cổng điều phối,
  tài liệu này và khóa test dot-3200. Không sửa tệp SQL
  trong sổ, không seed mới, không đổi thứ tự cleanup và
  verify, không đổi ba chế độ chạy khô/verify/chạy thật.
- Testing (kiểm thử): khóa test dot-3200 phá hoại bản
  sao tạm bằng chương trình giả lập thay `rs2-sql.sh`;
  bản nguyên vẹn qua chạy khô không cần `rs2-sql.sh`
  tồn tại, `TRY_CAST` và `LEFT JOIN` hợp lệ không bị
  chặn oan. Không đăng nhập, không dựng bản, không ghi
  cơ sở dữ liệu thật.
- Review (rà soát lại): đối chiếu checklist
  zero-ZZFAKE, phân biệt chặn demo và chặn go-live ở
  dưới; tồn đọng synonym/nội dung `RS2_SQL`/`PATH` chặn
  chạy `--execute` trên bản mã chưa được parent rà diff,
  không chặn demo khi tệp trong sổ đúng nguyên bản đã
  rà soát và dữ liệu giả được nói rõ.
- Publishing (phát hành): commit cục bộ trên nhánh
  dot-3200 chờ parent rà soát, không merge, không push,
  không đụng portal khác, HO71 không đụng.

## Chín dạng phá hoại nay đã bịt

Mọi dạng phá hoại dưới đây bị preflight từ chối với
trạng thái 2 và 0 lệnh gọi chương trình giả lập, ở cả
chạy khô mặc định lẫn `--verify` giả lập. Đây là bằng
chứng preflight hình thức, không phải bằng chứng câu
SQL đã chạy trên cơ sở dữ liệu thật.

### TRY/CATCH nuốt lỗi và WHILE bọc phần đếm (đã bịt)

Verify thêm `BEGIN TRY ... END TRY BEGIN CATCH SELECT
0 END CATCH` báo không giả khi phần đếm lỗi, cleanup
thêm `TRY/CATCH` nuốt lỗi xóa báo thành công giả, và
verify thêm `WHILE 1 = 0 BEGIN SELECT 0 END` bọc phần
đếm hoặc `WHILE` treo đều qua preflight cũ vì dot-3193
chỉ cấm `RETURN`/`GOTO` thoát sớm. Nay cleanup và
verify cấm `BEGIN/END TRY/CATCH`, `WHILE`, `BREAK`,
`CONTINUE` và `THROW`. `TRY_CAST` hợp lệ trong
verify-zzfake139 không bị chặn oan vì khóa chỉ bắt
`BEGIN/END TRY/CATCH`, và chữ `THROW` trong comment bị
chuẩn hóa loại bỏ trước khi quét như trước.

### SQL động giải mã bằng CAST hex và hàm biến đổi chuỗi (đã bịt một phần)

Cleanup dựng `@s` bằng `CAST(0x... AS nvarchar(max))`
hoặc `REVERSE(N'...')` rồi `EXEC sp_executesql @s` đều
qua preflight cũ vì từ khóa ghi không xuất hiện dạng
chữ để quét, dù dot-3180/3193 đã cấm `CHAR()`/`CONCAT()`,
nối chuỗi quanh dấu nháy và `REPLACE()`/`STUFF()`. Nay
cleanup và verify cấm `CAST()`, `CONVERT()`,
`TRY_CONVERT()`, `REVERSE()`, `SUBSTRING()`, `FORMAT()`,
`LEFT()`/`RIGHT()` dạng hàm và literal hex `0x...`.
`LEFT JOIN` hợp lệ không bị chặn oan vì khóa đòi dấu
ngoặc hàm. Phần chưa bịt được ghi thẳng: verify đọc
qua synonym, view hoặc hàm ngoài sổ, điều kiện
`IF 1 = 0` bọc phần đếm và số đếm viết cứng vẫn qua
preflight vì kiểm tra hình thức không xét đích của đối
tượng trong cơ sở dữ liệu và không chứng minh số đếm
đúng. Parent rà mọi tên đối tượng lạ và điều kiện bọc
phần đếm trong chín cleanup và mười verify trước
`--execute`; kiểm tra về không vẫn là cổng cuối, còn
dòng giả ngoài sổ thì NO-GO.

### Byte điều khiển C0 và DEL trước chỉ thị sqlcmd (đã bịt)

Byte ESC (0x1B) đầu dòng trước chỉ thị sqlcmd qua
preflight cũ vì dot-3180/3193 chỉ từ chối FF, VT và CR
không đi kèm LF. Nay tệp cleanup/verify chứa bất kỳ
byte điều khiển C0 nào ngoài tab, LF, CR, hoặc byte
DEL (0x7F), đều bị từ chối như FF/VT/CR lạ, bất kể
sqlcmd thật xử lý byte đó ra sao. Tệp CRLF bình thường
vẫn hợp lệ vì CR nằm cuối dòng đi kèm LF.

### Kiểm kê symlink thư mục con, FIFO và thư mục tên .sql (đã bịt)

Symlink thư mục con trong `fake-seed` trỏ ra ngoài chứa
`evil.sql`, một FIFO tên thường, và một thư mục mang
tên `evil.sql` đều qua preflight cũ vì kiểm kê đệ quy
dot-3152 chỉ xét tệp thường và liên kết, và `find`
không đi xuống theo symlink thư mục nên nội dung bên
trong không bị thấy. Nay kiểm kê xét mọi loại mục:
symlink bất kỳ tên nào trong `fake-seed` bị từ chối,
mục không phải tệp thường hay thư mục thường (FIFO,
socket, device) bị từ chối, và thư mục tên chứa `.sql`
bị từ chối như tệp SQL lạ ngoài sổ. Thư mục thường vẫn
được duyệt đệ quy để bắt `evil.sql` bên trong như
dot-3152; tệp thường không phải SQL trong thư mục con
vẫn ngoài kiểm kê và cổng điều phối không bao giờ gọi
chúng, giới hạn này ghi thẳng như dot-3152.

### SET khóa và treo trong cleanup (đã bịt một phần)

Cleanup thêm `SET LOCK_TIMEOUT 0` qua preflight cũ vì
danh sách `SET` nguy hiểm dot-3158/3180 chỉ gồm
`NOEXEC`/`SHOWPLAN_*` và họ hàng. Nay cleanup cấm thêm
`SET LOCK_TIMEOUT`, `SET DEADLOCK_PRIORITY` và
`SET QUERY_GOVERNOR_COST_LIMIT`. Verify đã cấm mọi
`SET` ngoài `NOCOUNT` và biến từ dot-3158 nên không
đổi. Phần chưa bịt được ghi thẳng: nội dung của
`RS2_SQL` đúng bản, `PATH` chứa công cụ giả thay
`perl`/`find`/`grep` và việc đổi tệp giữa preflight và
lệnh gọi bởi cùng một người dùng hệ điều hành vẫn
ngoài mô hình hình thức. Parent chạy đúng bản mã đã rà
soát trên máy đã khóa, với `PATH` sạch, và đối chiếu mã
băm hai mươi sáu tệp với commit đã rà soát trước
`--execute`.

### Giới hạn hình thức ghi thẳng

Preflight là kiểm tra hình thức trên mã nguồn, không
phải trình phân tích T-SQL đầy đủ và không chứng minh
câu SQL chạy đúng trên dữ liệu thật. Khóa test dot-3200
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

## Ba chế độ giữ nguyên sau dot-3200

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
tên đối tượng lạ có thể là synonym/view/hàm, rà điều
kiện bọc phần đếm, đối chiếu mã băm với commit đã rà
soát, xác nhận `PATH` sạch và `rs2-sql.sh` đúng bản.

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
      dot-3158, dot-3180, dot-3193 và dot-3200: đủ chín
      cleanup, mười verify, bảy seed, không tệp SQL lạ
      ngoài sổ hai mươi sáu tệp, không symlink bất kỳ
      tên nào, FIFO, socket, device hay thư mục tên
      `.sql` trong `fake-seed`, cả hai mươi sáu tệp là
      UTF-8 không BOM và không byte NUL, không tệp trong
      sổ là liên kết hay hardlink, thư mục `fake-seed`
      và script không qua symlink, mỗi cleanup đúng một
      cổng `IF @DryRun = 1 BEGIN ... RETURN; END` với
      thân cổng không `ELSE`/`IF`/`BEGIN`/`WHILE`,
      không `ELSE` gắn sau cổng, không `ELSE` ngoài
      `CASE` trước cổng, không `RETURN` sau cổng ngoài
      mẫu `COL_LENGTH` no-op, verify không `RETURN`,
      cleanup/verify không `TRY/CATCH`/`WHILE`/`BREAK`/
      `CONTINUE`/`THROW`, không `GOTO`, không chỉ thị
      sqlcmd trên tệp gốc kể cả trong comment gồm dòng
      `EXIT`/`QUIT`/`RESET`, không biến script `$(...)`,
      `GO` trên tệp gốc chỉ dòng cuối không số đếm,
      không byte FF/VT/CR lạ và không byte C0/DEL lạ,
      verify chỉ đọc gồm không `NEXT VALUE FOR`, giao
      dịch, con trỏ, gợi ý khóa giữ khóa và `SET` ngoài
      `NOCOUNT`, cleanup không `SET NOEXEC`/`SHOWPLAN_*`/
      `LOCK_TIMEOUT`, cleanup/verify không `CHAR()`/
      `CONCAT()`/nối chuỗi quanh dấu nháy/`REPLACE()`/
      `FORMATMESSAGE()`/`STUFF()`/`CAST()`/`CONVERT()`/
      `REVERSE()`/`SUBSTRING()`/`FORMAT()`/hex `0x`,
      tên ba phần chỉ `NewtouchHIS_Base` và
      `NewtouchHIS_Sett`, không tên bốn phần và không
      dạng `DB..bang`. Preflight lỗi thì dừng, sửa mã và
      rà soát lại, không chạy tay từng cleanup để né
      cổng điều phối.
- [ ] Parent đã rà phần tồn đọng dot-3200: không tên
      đối tượng lạ có thể là synonym/view/hàm ngoài sổ
      trong chín cleanup và mười verify, không điều
      kiện `IF 1 = 0` bọc phần đếm hay số đếm viết cứng,
      mã băm hai mươi sáu tệp khớp commit đã rà soát,
      `PATH` sạch không công cụ giả, `RS2_SQL` không
      phải symlink/hardlink, không qua symlink thư mục
      cha, tên trần qua PATH đã giải đúng tệp và đúng
      bản đã rà soát. Chưa rà xong thì không chạy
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
| Tồn đọng synonym/nội dung `RS2_SQL`/`PATH`/điều kiện bọc phần đếm dot-3200 còn ngoài mô hình hình thức, nhưng hai mươi sáu tệp đúng nguyên bản commit đã rà soát và parent chưa chạy `--execute` | Không | Có, cho tới khi parent rà diff theo checklist | Demo bình thường trên dữ liệu giả đã khai rõ; không chạy cleanup thật trên bản mã chưa rà |
| Tệp trong sổ lệch khỏi commit đã rà soát, thư mục `fake-seed` là symlink, tệp trong sổ là hardlink, hoặc mã băm không khớp | Có, tới khi khôi phục đúng bản đã rà soát | Có | Bản mã dọn dẹp đã lệch khỏi sổ; khôi phục và rà soát lại, không né cổng điều phối |
| Preflight chạy khô thất bại, gồm cổng `@DryRun` sai dạng, `ELSE` trong/trước/sau cổng, `RETURN` thoát sớm, `TRY/CATCH`/`WHILE` bọc phần đếm, chỉ thị sqlcmd trên tệp gốc gồm `EXIT`/`QUIT`/`RESET`, `GO` không phải dòng cuối, byte FF/VT/CR/C0/DEL lạ, `SET SHOWPLAN_*`/`LOCK_TIMEOUT` trong cleanup, `CHAR()`/`CONCAT()`/nối chuỗi/`REPLACE()`/`CAST()` hex, symlink/FIFO trong `fake-seed`, verify không còn chỉ đọc, tên ba phần lạc cơ sở dữ liệu | Có, tới khi mã được sửa và preflight đạt lại | Có | Sửa và rà soát lại, không chạy tay từng cleanup |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Verify đọc qua synonym, view hoặc hàm ngoài sổ, điều
  kiện `IF 1 = 0` bọc phần đếm, số đếm viết cứng, nội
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
