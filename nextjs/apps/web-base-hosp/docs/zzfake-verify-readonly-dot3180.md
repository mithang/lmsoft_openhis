# Bịt khe hở ZZFAKE ELSE/sqlcmd/SQL động/CR/SET/symlink, checklist zero-ZZFAKE — web-base-hosp (dot-3180)

Cơ sở V2.2 `bef37a360`, cổng điều phối
`scripts/fake-seed/cleanup-zzfake-all.sh` sau dot-3176.
Dot-3176 đã chứng minh sáu họ khe hở trên bản sao tạm và
ghi thẳng là chưa đóng; slice này sửa cổng điều phối để
bịt các họ đó, lật kỳ vọng khóa test dot-3176 có chủ
đích, thêm khóa test dot-3180 và giữ checklist
zero-ZZFAKE đầy đủ. Không seed mới, không sửa tệp SQL
trong sổ, không chạy cleanup hay verify trên cơ sở dữ
liệu thật, không trình bày dữ liệu giả như dữ liệu thật,
và mọi dòng giả vẫn phải dọn sạch đếm về không trước
go-live. Chạy khô mặc định vẫn không gọi `rs2-sql.sh`,
kể cả khi cờ xác nhận chạy thật đã đặt mà không có đối
số `--execute`.

## Quy trình sáu bước và phê duyệt của senior

- Planning (lập kế hoạch): đọc sổ dot-3095/3098/3104,
  preflight dot-3110/3116/3125/3133/3138/3152/3158 và
  sáu họ khe hở dot-3176. Kiểm tra bản nguyên vẹn trước
  khi sửa: chín cleanup không có `CHAR(`/`CONCAT(`/
  `SHOWPLAN`, thân cổng khô chỉ có câu `SELECT` in kế
  hoạch và `RETURN`, hai mươi sáu tệp không byte CR/FF,
  không dòng chỉ thị sqlcmd trên tệp gốc ngoài `GO` cuối
  của cleanup/verify, seed có `GO` giữa tệp và kiểu
  `char(1)` hợp lệ nên quy tắc mới chỉ áp dụng cho
  cleanup/verify mà cổng điều phối thật sự gọi.
- Review (rà soát, senior tự phê duyệt): senior tự phê
  duyệt thiết kế bịt khe hở trước khi viết: cấm điều
  khiển trong thân cổng thay vì đếm cân bằng
  `BEGIN`/`END` đầy đủ, quét tệp gốc theo dòng cho chỉ
  thị sqlcmd như đã làm với biến script `$(...)`, từ
  chối byte điều khiển lạ thay vì đoán cách sqlcmd xử
  lý, và từ chối liên kết ở cấp thư mục/script/`RS2_SQL`
  cùng hardlink. Phần không bịt được bằng kiểm tra hình
  thức (synonym/view/hàm ngoài sổ, nội dung `RS2_SQL`,
  đổi tệp giữa preflight và lệnh gọi) ghi thẳng là tồn
  đọng, không tuyên bố đã an toàn tuyệt đối.
- Development (phát triển): chỉ sửa cổng điều phối,
  tài liệu này, khóa test dot-3180 và lật kỳ vọng khóa
  test dot-3176. Không sửa tệp SQL trong sổ, không seed
  mới, không đổi thứ tự cleanup và verify, không đổi
  ba chế độ chạy khô/verify/chạy thật.
- Testing (kiểm thử): khóa test dot-3176 sau khi lật và
  khóa test dot-3180 phá hoại bản sao tạm bằng chương
  trình giả lập thay `rs2-sql.sh`; bản nguyên vẹn qua
  chạy khô không cần `rs2-sql.sh` tồn tại. Không đăng
  nhập, không dựng bản, không ghi cơ sở dữ liệu thật.
- Review (rà soát lại): đối chiếu checklist
  zero-ZZFAKE, phân biệt chặn demo và chặn go-live ở
  dưới; tồn đọng synonym/nội dung `RS2_SQL` chặn chạy
  `--execute` trên bản mã chưa được parent rà diff,
  không chặn demo khi tệp trong sổ đúng nguyên bản đã
  rà soát và dữ liệu giả được nói rõ.
- Publishing (phát hành): commit cục bộ trên nhánh
  dot-3180 chờ parent rà soát, không merge, không push,
  không đụng portal khác, HO71 không đụng.

## Sáu họ khe hở dot-3176 nay đã bịt

Mọi dạng phá hoại dưới đây bị preflight từ chối với
trạng thái 2 và 0 lệnh gọi chương trình giả lập, ở cả
chạy khô mặc định lẫn `--verify` giả lập. Đây là bằng
chứng preflight hình thức, không phải bằng chứng câu
SQL đã chạy trên cơ sở dữ liệu thật.

### ELSE lồng trong cổng khô (đã bịt)

Thân cổng `IF @DryRun = 1 BEGIN ... RETURN; END` nay
không được chứa `ELSE`, `IF`, `BEGIN` hay `WHILE`, và
`ELSE` gắn ngay sau `END` của cổng cũng bị từ chối.
Dạng `IF 1 = 0 BEGIN SELECT 1; RETURN; END ELSE DELETE`
lồng trong cổng và dạng `ELSE` sau cổng đều bị chặn
trước mọi lệnh gọi cơ sở dữ liệu, nên chạy khô mặc định
và chạy trực tiếp từng cleanup không còn nhánh ghi thật
giấu khỏi vùng quét. `CASE ... ELSE` hợp lệ trước cổng
và trong thân cleanup không bị chặn oan.

### Chỉ thị sqlcmd trong comment khối và dạng không dấu hai chấm (đã bịt)

Chỉ thị sqlcmd nay quét trên tệp gốc theo dòng, không
chỉ trên bản đã chuẩn hóa bỏ comment: dòng bắt đầu bằng
`:`, `!!` hoặc đúng lệnh `ED` bị từ chối kể cả nằm
trong comment khối, và `GO` trên tệp gốc chỉ được là
dòng cuối không số đếm kể cả nằm trong comment khối.
`GO` trong chuỗi ký tự vẫn bị từ chối như trước (chặn
oan an toàn). Quy tắc chỉ áp dụng cho chín cleanup và
mười verify; seed có `GO` giữa tệp hợp lệ vì cổng điều
phối không bao giờ gọi seed.

### SQL động dựng bằng CHAR() và synonym (đã bịt một phần)

Cleanup và verify nay cấm `CHAR()`, `NCHAR()`,
`CONCAT()` và `CONCAT_WS()` nên từ khóa ghi dựng bằng
mã ký tự qua `sp_executesql` bị từ chối; kỷ luật ba số
đếm EXEC dot-3138 vẫn giữ cho SQL động lồng nhau và
`EXECUTE AS`. Kiểu `char(1)` trong seed không bị chặn
oan vì seed ngoài phạm vi gọi của cổng điều phối. Phần
chưa bịt được ghi thẳng: verify đọc qua synonym, view
hoặc hàm ngoài sổ vẫn qua preflight vì kiểm tra hình
thức chỉ xét tên viết thẳng, không xét đích của đối
tượng trong cơ sở dữ liệu. Parent rà mọi tên đối tượng
lạ trong chín cleanup và mười verify trước `--execute`;
kiểm tra về không vẫn là cổng cuối, còn dòng giả ngoài
sổ thì NO-GO.

### Ký tự CR và FF trước chỉ thị sqlcmd (đã bịt)

Tệp cleanup/verify chứa byte FF hoặc byte CR không đi
kèm LF đều bị từ chối, nên CR/FF đầu dòng trước chỉ thị
sqlcmd và chỉ thị nằm sau CR giữa dòng không còn qua
preflight, bất kể sqlcmd thật xử lý các byte đó ra sao.
Tệp CRLF bình thường vẫn hợp lệ vì CR nằm cuối dòng đi
kèm LF.

### SET SHOWPLAN trong cleanup (đã bịt)

Danh sách `SET` nguy hiểm của cleanup nay gồm thêm
`SHOWPLAN_ALL`, `SHOWPLAN_TEXT` và `SHOWPLAN_XML` bên
cạnh `NOEXEC`/`PARSEONLY`/`FMTONLY`/`ROWCOUNT`/
`IDENTITY_INSERT`/`CONTEXT_INFO` và
`SET TRANSACTION ISOLATION`, nên cleanup thành công giả
mà không xóa dòng nào bị từ chối trước lệnh gọi cơ sở
dữ liệu. Verify vẫn cấm mọi `SET` ngoài `NOCOUNT` và
gán biến như dot-3158.

### Symlink thư mục, hardlink và đích rs2-sql.sh (đã bịt một phần)

Cả thư mục `fake-seed` là symlink hoặc đường dẫn đi qua
symlink đều bị từ chối bằng cách đối chiếu đường dẫn
vật lý, script được gọi qua symlink bị từ chối, từng
tệp trong sổ là hardlink (`nlink` lớn hơn 1) bị từ
chối, và `RS2_SQL` là symlink bị từ chối trước khi chạy
verify hay cleanup thật. Phần chưa bịt được ghi thẳng:
nội dung của `RS2_SQL` đúng bản và việc đổi tệp giữa
preflight và lệnh gọi bởi cùng một người dùng hệ điều
hành vẫn ngoài mô hình hình thức. Parent chạy đúng bản
mã đã rà soát trên máy đã khóa và đối chiếu mã băm hai
mươi sáu tệp với commit đã rà soát trước `--execute`.

### Giới hạn hình thức ghi thẳng

Preflight là kiểm tra hình thức trên mã nguồn, không
phải trình phân tích T-SQL đầy đủ và không chứng minh
câu SQL chạy đúng trên dữ liệu thật. Khóa test dot-3176
sau khi lật và khóa test dot-3180 dùng chương trình giả
lập thay `rs2-sql.sh` trên bản sao tạm: chúng chứng
minh preflight từ chối từng dạng phá hoại với 0 lệnh
gọi, nhưng không chứng minh số đếm thật và không phải
bằng chứng đếm về không. Sổ vẫn đúng chín cleanup, mười
verify và bảy seed:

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

## Ba chế độ giữ nguyên sau dot-3180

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
tên đối tượng lạ có thể là synonym/view/hàm, đối chiếu
mã băm với commit đã rà soát và xác nhận `rs2-sql.sh`
đúng bản.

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
      dot-3158 và dot-3180: đủ chín cleanup, mười
      verify, bảy seed, không tệp SQL lạ ngoài sổ hai
      mươi sáu tệp, cả hai mươi sáu tệp là UTF-8 không
      BOM và không byte NUL, không tệp trong sổ là liên
      kết hay hardlink, thư mục `fake-seed` và script
      không qua symlink, mỗi cleanup đúng một cổng
      `IF @DryRun = 1 BEGIN ... RETURN; END` với thân
      cổng không `ELSE`/`IF`/`BEGIN`/`WHILE` và không
      `ELSE` gắn sau cổng, không `GOTO`, không chỉ thị
      sqlcmd trên tệp gốc kể cả trong comment, không
      biến script `$(...)`, `GO` trên tệp gốc chỉ dòng
      cuối không số đếm, không byte FF/CR lạ, verify
      chỉ đọc gồm không `NEXT VALUE FOR`, giao dịch,
      con trỏ, gợi ý khóa giữ khóa và `SET` ngoài
      `NOCOUNT`, cleanup không `SET NOEXEC`/
      `SHOWPLAN_*`, cleanup/verify không `CHAR()`/
      `CONCAT()`, tên ba phần chỉ `NewtouchHIS_Base`
      và `NewtouchHIS_Sett`, không tên bốn phần và
      không dạng `DB..bang`. Preflight lỗi thì dừng,
      sửa mã và rà soát lại, không chạy tay từng cleanup
      để né cổng điều phối.
- [ ] Parent đã rà phần tồn đọng dot-3180: không tên
      đối tượng lạ có thể là synonym/view/hàm ngoài sổ
      trong chín cleanup và mười verify, mã băm hai
      mươi sáu tệp khớp commit đã rà soát, `RS2_SQL`
      không phải symlink và đúng bản đã rà soát. Chưa
      rà xong thì không chạy `--execute`.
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
| Tồn đọng synonym/nội dung `RS2_SQL` dot-3180 còn ngoài mô hình hình thức, nhưng hai mươi sáu tệp đúng nguyên bản commit đã rà soát và parent chưa chạy `--execute` | Không | Có, cho tới khi parent rà diff theo checklist | Demo bình thường trên dữ liệu giả đã khai rõ; không chạy cleanup thật trên bản mã chưa rà |
| Tệp trong sổ lệch khỏi commit đã rà soát, thư mục `fake-seed` là symlink, tệp trong sổ là hardlink, hoặc mã băm không khớp | Có, tới khi khôi phục đúng bản đã rà soát | Có | Bản mã dọn dẹp đã lệch khỏi sổ; khôi phục và rà soát lại, không né cổng điều phối |
| Preflight chạy khô thất bại, gồm cổng `@DryRun` sai dạng, `ELSE` trong/sau cổng, chỉ thị sqlcmd trên tệp gốc, `GO` không phải dòng cuối, byte CR/FF lạ, `SET SHOWPLAN_*` trong cleanup, `CHAR()`/`CONCAT()`, verify không còn chỉ đọc, tên ba phần lạc cơ sở dữ liệu | Có, tới khi mã được sửa và preflight đạt lại | Có | Sửa và rà soát lại, không chạy tay từng cleanup |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Verify đọc qua synonym, view hoặc hàm ngoài sổ và nội
  dung `RS2_SQL` vẫn ngoài mô hình hình thức; đổi tệp
  giữa preflight và lệnh gọi bởi cùng người dùng hệ điều
  hành cũng vậy. Parent rà diff, đối chiếu mã băm và
  chạy trên máy đã khóa trước `--execute`.
- Slice này không chạy verify hay cleanup thật, nên số
  đếm thật và verdict zero-ZZFAKE vẫn chờ parent chạy
  `--verify` trước demo và chạy lại sau cleanup thật.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt
  theo lệnh một portal; verify toàn bộ đếm cả phía
  Sett.
- Không chuyển sang portal tiếp theo cho tới khi người
  dùng đồng ý.
