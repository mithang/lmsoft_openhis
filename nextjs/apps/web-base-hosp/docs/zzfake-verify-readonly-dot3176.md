# Rà soát ZZFAKE chỉ đọc, khe hở còn lại ELSE/sqlcmd/SQL động/CR/SET/symlink, checklist zero-ZZFAKE — web-base-hosp (dot-3176)

Cơ sở V2.2 `e39095e47`, cổng điều phối
`scripts/fake-seed/cleanup-zzfake-all.sh` sau dot-3158.
Mục tiêu của slice nhỏ này: ghi thẳng các khe hở hình
thức còn lại đã chứng minh trên bản sao tạm bằng chương
trình giả lập thay `rs2-sql.sh`, khóa chúng bằng test
dot-3176 để vòng sau sửa script thì test phải lật có chủ
đích, và giữ checklist zero-ZZFAKE đầy đủ. Slice này
không sửa script vì sửa cổng `@DryRun`/chuẩn hóa có rủi
ro phá chín cleanup hợp lệ, không seed mới, không chạy
cleanup hay verify trên cơ sở dữ liệu thật, không trình
bày dữ liệu giả như dữ liệu thật, và mọi dòng giả vẫn
phải dọn sạch đếm về không trước go-live.

## Quy trình sáu bước và phê duyệt của senior

- Planning (lập kế hoạch): đọc sổ dot-3095/3098/3104 và
  preflight dot-3110/3116/3125/3133/3138/3152/3158. Sáu
  họ khe hở được giao rà lại: `ELSE`, chỉ thị sqlcmd,
  SQL động, ký tự CR, `SET` và symlink. Chứng minh từng
  họ trên bản sao tạm ở cơ sở `e39095e47` bằng chương
  trình giả lập, không chạm cơ sở dữ liệu: phá hoại bản
  sao rồi chạy khô/`--verify` giả lập và ghi trạng thái
  cùng số lệnh gọi chương trình giả lập.
- Review (rà soát, senior tự phê duyệt): senior tự phê
  duyệt phạm vi slice nhỏ trước khi viết: chỉ tài liệu
  này và khóa test dot-3176, không sửa script trong
  slice này. Lý do ghi thẳng: bịt `ELSE` lồng cổng cần
  đếm cân bằng `BEGIN`/`END` thật, bịt chỉ thị sqlcmd
  trong comment cần quét tệp gốc theo dòng như biến
  script `$(...)`, cả hai đều chạm chuẩn hóa dùng chung
  cho hai mươi sáu tệp và phải có vòng riêng với kiểm
  thử hồi quy đầy đủ. Khe hở chưa đóng thì ghi là chưa
  đóng, kèm biện pháp giảm thiểu thủ công cho parent
  trước khi chạy thật, không tuyên bố đã an toàn.
- Development (phát triển): chỉ tài liệu này và khóa
  test dot-3176. Không sửa tệp SQL trong sổ, không sửa
  cổng điều phối, không seed mới, không đổi thứ tự
  cleanup và verify.
- Testing (kiểm thử): khóa test dot-3176 phá hoại bản
  sao tạm từng dạng dưới đây và ghi nhận trạng thái
  hiện tại của preflight (qua hay bị từ chối) cùng số
  lệnh gọi chương trình giả lập; bản nguyên vẹn qua
  chạy khô không cần `rs2-sql.sh`. Không đăng nhập,
  không dựng bản, không ghi cơ sở dữ liệu thật.
- Review (rà soát lại): đối chiếu checklist
  zero-ZZFAKE, phân biệt chặn demo và chặn go-live ở
  dưới; khe hở còn lại chặn chạy `--execute` trên bản
  mã chưa được parent rà diff, không chặn demo khi tệp
  trong sổ đúng nguyên bản đã rà soát.
- Publishing (phát hành): commit cục bộ trên nhánh
  dot-3176 chờ parent rà soát, không merge, không push,
  không đụng portal khác, HO71 không đụng.

## Khe hở còn lại đã chứng minh (chưa đóng trong slice này)

Mọi kết quả dưới đây đo trên bản sao tạm ở cơ sở
`e39095e47` với chương trình giả lập thay `rs2-sql.sh`:
trạng thái 0 nghĩa là preflight cho qua, số lệnh gọi là
số lần chương trình giả lập bị gọi (chạy khô đúng là 0,
`--verify` giả lập đúng là 10). Đây là bằng chứng
preflight hình thức cho qua, không phải bằng chứng câu
SQL đã chạy trên cơ sở dữ liệu thật; mức nguy hiểm thực
tế còn phụ thuộc cách `rs2-sql.sh`/sqlcmd và SQL Server
xử lý từng dạng, ghi rõ từng mục.

### ELSE lồng trong cổng khô (chưa đóng)

Cổng khô dot-3158 khớp biểu thức không tham lam
`IF @DryRun = 1 BEGIN ... RETURN; END`, nên `RETURN; END`
đầu tiên kết thúc vùng trong cổng được quét. Chèn vào
trong cổng dạng
`IF 1 = 0 BEGIN SELECT 1; RETURN; END ELSE DELETE ...;`
thì vùng được quét chỉ tới `RETURN; END` của nhánh
trong, lệnh ghi ở nhánh `ELSE` nằm ngoài vùng quét và
preflight cho qua (chạy khô trạng thái 0). Khi chạy trực
tiếp tệp cleanup với `@DryRun = 1`, nhánh `ELSE` đó là
nhánh thật sự chạy, tức chạy khô vẫn ghi thật. `ELSE`
gắn ngay sau `END` của cổng cũng qua preflight; dạng
này khi chạy khô bị `RETURN` chặn nên ít nguy hiểm hơn,
nhưng khi lật cờ chạy thật nó chạy thêm lệnh ngoài thân
cleanup đã rà soát. Biện pháp giảm thiểu: parent rà diff
mọi dòng `ELSE` trong chín cleanup trước `--execute`,
đặc biệt `ELSE` xuất hiện trước thân cleanup; vòng sửa
script sau phải đếm cân bằng `BEGIN`/`END` hoặc cấm
`ELSE` trong vùng cổng.

### Chỉ thị sqlcmd trong comment khối và dạng không dấu hai chấm (chưa đóng)

Chỉ thị sqlcmd dot-3158 quét trên bản đã chuẩn hóa bỏ
comment, nên chỉ thị đầu dòng nằm trong comment khối
`/* ... :!! ... */` bị chuẩn hóa xóa mất và preflight
cho qua (`--verify` giả lập trạng thái 0, 10 lệnh gọi).
Tương tự dòng `GO` nằm trong comment khối chèn giữa
cổng khô và thân cleanup cũng qua preflight (chạy khô
trạng thái 0). sqlcmd là trình xử lý theo dòng, không
hiểu comment T-SQL: nếu sqlcmd nhận diện `:!!`/`GO` đầu
dòng ngay cả trong comment khối thì `:!!` chạy lệnh
shell và `GO` tách batch làm `RETURN` của cổng khô chỉ
thoát batch đầu, thân cleanup ở batch sau chạy thật cả
khi chạy khô. Slice này không có sqlcmd thật để chứng
minh phía sqlcmd, nên ghi là khe hở chưa đóng cần vòng
sau quét tệp gốc theo dòng như đã làm với biến script
`$(...)`. Dạng `!!` không dấu hai chấm đầu dòng và lệnh
sqlcmd `ED` cũng qua preflight; ngược lại `GO` trong
chuỗi ký tự bị từ chối (chặn oan an toàn) và chỉ thị sau
`--` trên cùng dòng qua preflight nhưng không ở đầu dòng
nên sqlcmd không nhận diện. Biện pháp giảm thiểu: parent
quét tệp gốc chín cleanup và mười verify tìm dòng bắt
đầu bằng `:`, `!!`, `GO` kể cả trong comment trước khi
chạy thật.

### SQL động dựng bằng CHAR() và synonym (chưa đóng một phần)

Kỷ luật ba số đếm EXEC dot-3138 vẫn giữ: SQL động lồng
nhau trong verify dạng `EXEC sp_executesql N'SELECT 1;
EXEC sp_executesql ...'` bị từ chối vì số đếm lệch, và
`EXECUTE AS` trong cleanup cũng bị từ chối. Phần chưa
đóng nằm ở cleanup sau cổng: `DECLARE @s = CHAR(...) +
CHAR(...); EXEC sp_executesql @s;` qua preflight (chạy
khô trạng thái 0) vì cleanup được phép `sp_executesql`
mang biến và từ khóa ghi dựng bằng `CHAR()` không xuất
hiện dạng chữ để quét. Đây là giới hạn đã biết của kiểm
tra hình thức: preflight không chứng minh logic xóa sau
cổng chỉ chạm dòng giả, SQL động che giấu càng làm rà
diff khó hơn. Verify đọc qua synonym
`SELECT * FROM dbo.zz_synonym;` cũng qua preflight vì
phạm vi cơ sở dữ liệu chỉ xét tên ba phần viết thẳng,
không xét đích của synonym/view/hàm. Biện pháp giảm
thiểu: parent rà mọi `sp_executesql`, `CHAR(`,
`CONCAT(` và tên đối tượng lạ trong chín cleanup và
mười verify trước `--execute`; kiểm tra về không vẫn là
cổng cuối, còn dòng giả ngoài sổ thì NO-GO.

### Ký tự CR và FF trước chỉ thị sqlcmd (chưa đóng, chưa chứng minh phía sqlcmd)

Chỉ thị sqlcmd dot-3158 chỉ nhận khoảng trắng và tab đầu
dòng. Dòng bắt đầu bằng ký tự CR rồi tới `:!!`, dòng bắt
đầu bằng ký tự FF (form feed) rồi tới `:!!`, và chỉ thị
nằm sau CR giữa dòng đều qua preflight (`--verify` giả
lập trạng thái 0, 10 lệnh gọi). Tệp CRLF bình thường
không sao vì CR nằm cuối dòng; khe hở chỉ mở nếu sqlcmd
coi CR/FF đầu dòng là khoảng trắng và vẫn nhận diện chỉ
thị, điều slice này chưa chứng minh được bằng sqlcmd
thật. Các dạng CR khác đã an toàn: `GO` kèm CR và lệnh
ghi cùng dòng bị kỷ luật `GO` từ chối, `SET` cách bằng
CR vẫn bị quét vì biểu thức dùng lớp khoảng trắng gồm
CR. Biện pháp giảm thiểu: parent kiểm tra chín cleanup
và mười verify không chứa byte CR/FF bất thường ngoài
CRLF cuối dòng trước khi chạy thật; vòng sửa script sau
nên mở rộng lớp khoảng trắng đầu dòng của chỉ thị sqlcmd
gồm CR/FF hoặc từ chối thẳng byte điều khiển lạ.

### SET SHOWPLAN trong cleanup (chưa đóng)

Verify đã an toàn: mọi `SET` ngoài `NOCOUNT` và gán biến
đều bị từ chối, gồm `SET SHOWPLAN_ALL ON;` và
`SET SHOWPLAN_TEXT ON;` (trạng thái 2, 0 lệnh gọi).
Cleanup chỉ cấm danh sách `NOEXEC`, `PARSEONLY`,
`FMTONLY`, `ROWCOUNT`, `IDENTITY_INSERT`,
`CONTEXT_INFO` và `SET TRANSACTION ISOLATION`, nên
`SET SHOWPLAN_ALL ON;` chèn vào cleanup qua preflight
(chạy khô trạng thái 0). `SHOWPLAN_ALL`/`SHOWPLAN_TEXT`/
`SHOWPLAN_XML` làm các câu lệnh sau đó không thực thi
thật mà chỉ trả kế hoạch, cùng họ nguy hiểm thành công
giả như `SET NOEXEC` đã cấm: cleanup báo xong nhưng
không xóa dòng nào, chỉ verify về không mới phát hiện.
`SET ANSI_NULLS ON;` trong cleanup cũng qua nhưng là
dạng lành tính thường gặp. Biện pháp giảm thiểu: parent
quét `SHOWPLAN` trong chín cleanup trước `--execute`;
vòng sửa script sau thêm ba dạng `SHOWPLAN_*` vào danh
sách `SET` nguy hiểm của cleanup là sửa nhỏ, ít rủi ro
nhất trong sáu họ này.

### Symlink thư mục, hardlink và đích rs2-sql.sh (chưa đóng)

Dot-3158 đã từ chối từng tệp trong sổ là symlink và
symlink lạ trong thư mục con. Phần chưa đóng: cả thư
mục `fake-seed` là symlink trỏ ra ngoài vẫn qua
preflight (chạy khô trạng thái 0) vì kiểm tra symlink
xét từng tệp dưới đường dẫn thư mục đã đi qua liên kết;
tệp verify là hardlink tới tệp ngoài sổ cũng qua
preflight vì hardlink không phải symlink, sửa tệp ngoài
là sửa nội dung trong sổ mà không đổi tên; và
`RS2_SQL` chỉ được kiểm tra tồn tại và chạy được, không
kiểm tra đích symlink hay nội dung, nên chương trình
thực thi thật nằm ngoài sổ. Đổi tệp giữa preflight và
lệnh gọi cơ sở dữ liệu bởi cùng một người dùng hệ điều
hành vẫn nằm ngoài mô hình hình thức như dot-3158 đã
ghi. Biện pháp giảm thiểu: parent chạy đúng bản mã đã
rà soát trên máy đã khóa, kiểm tra thư mục `fake-seed`
không phải symlink, đối chiếu mã băm hai mươi sáu tệp
với commit đã rà soát và xác nhận `rs2-sql.sh` đúng bản
trước `--execute`.

### Giới hạn hình thức ghi thẳng

Preflight là kiểm tra hình thức trên mã nguồn đã chuẩn
hóa comment, không phải trình phân tích T-SQL đầy đủ và
không chứng minh câu SQL chạy đúng trên dữ liệu thật.
Khóa test dot-3176 khóa trạng thái hiện tại, gồm cả các
dạng khe hở đang qua preflight, để vòng sửa script sau
phải lật từng kỳ vọng có chủ đích kèm bằng chứng; khóa
test xanh không có nghĩa khe hở đã đóng và không phải
bằng chứng đếm về không. Seed không được cổng điều phối
gọi nên chỉ chịu kiểm kê, mã hóa và cấm liên kết từng
tệp. Sổ vẫn đúng chín cleanup, mười verify và bảy seed:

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

## Ba chế độ giữ nguyên sau dot-3176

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
`--execute`, parent áp thêm biện pháp giảm thiểu thủ
công của sáu họ khe hở ở trên: rà `ELSE` trước thân
cleanup, quét tệp gốc tìm chỉ thị sqlcmd/`GO` trong
comment, rà SQL động `CHAR()`/`sp_executesql` và synonym
lạ, kiểm tra byte CR/FF bất thường, quét `SHOWPLAN`
trong cleanup, và đối chiếu thư mục không symlink cùng
mã băm hai mươi sáu tệp với commit đã rà soát.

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
      dot-3133, kỷ luật dot-3138, bịt khe dot-3152 và
      dot-3158: đủ chín cleanup, mười verify, bảy seed,
      không tệp SQL lạ ngoài sổ hai mươi sáu tệp, cả hai
      mươi sáu tệp là UTF-8 không BOM và không byte NUL,
      không tệp trong sổ là liên kết, mỗi cleanup đúng
      một cổng `IF @DryRun = 1 BEGIN ... RETURN; END`
      với vùng trước `RETURN` không ghi và không điều
      khiển nuốt cổng, không `GOTO`, không chỉ thị
      sqlcmd, không biến script `$(...)`, `GO` chỉ dòng
      cuối không số đếm, verify chỉ đọc gồm không
      `NEXT VALUE FOR`, giao dịch, con trỏ, gợi ý khóa
      giữ khóa và `SET` ngoài `NOCOUNT`, cleanup không
      `SET NOEXEC`, tên ba phần chỉ
      `NewtouchHIS_Base` và `NewtouchHIS_Sett`, không tên
      bốn phần và không dạng `DB..bang`. Preflight lỗi
      thì dừng, sửa mã và rà soát lại, không chạy tay
      từng cleanup để né cổng điều phối.
- [ ] Parent đã áp biện pháp giảm thiểu dot-3176 cho
      sáu họ khe hở chưa đóng: không `ELSE` lạ trước
      thân cleanup, không chỉ thị sqlcmd/`GO` đầu dòng
      trong comment khối ở tệp gốc, không SQL động
      `CHAR()` hay synonym lạ ngoài rà soát, không byte
      CR/FF bất thường ngoài CRLF cuối dòng, không
      `SET SHOWPLAN_*` trong cleanup, thư mục
      `fake-seed` không phải symlink, không hardlink
      ngoài sổ, mã băm hai mươi sáu tệp khớp commit đã
      rà soát và `rs2-sql.sh` đúng bản. Chưa rà xong
      thì không chạy `--execute`.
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
| Sáu họ khe hở dot-3176 còn chưa đóng trong script, nhưng hai mươi sáu tệp đúng nguyên bản commit đã rà soát và parent chưa chạy `--execute` | Không | Có, cho tới khi parent rà diff theo biện pháp giảm thiểu hoặc vòng sau đóng khe hở | Demo bình thường trên dữ liệu giả đã khai rõ; không chạy cleanup thật trên bản mã chưa rà |
| Tệp trong sổ lệch khỏi commit đã rà soát, thư mục `fake-seed` là symlink, hoặc mã băm không khớp | Có, tới khi khôi phục đúng bản đã rà soát | Có | Bản mã dọn dẹp đã lệch khỏi sổ; khôi phục và rà soát lại, không né cổng điều phối |
| Preflight chạy khô thất bại, gồm cổng `@DryRun` sai dạng, lệnh ghi trước `RETURN`, chỉ thị sqlcmd, `GO` có số đếm, verify không còn chỉ đọc, tên ba phần lạc cơ sở dữ liệu, tệp trong sổ là liên kết | Có, tới khi mã được sửa và preflight đạt lại | Có | Sửa và rà soát lại, không chạy tay từng cleanup |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Sáu họ khe hở ELSE/sqlcmd/SQL động/CR/SET/symlink ở
  trên chưa đóng trong slice này theo đúng phạm vi giao:
  không sửa script khi rủi ro chưa được vòng riêng kiểm
  chứng. Khóa dot-3176 dùng chương trình giả lập thay
  `rs2-sql.sh` trên bản sao tạm: nó chứng minh preflight
  hiện tại cho qua hay từ chối từng dạng, nhưng không
  chứng minh sqlcmd thật xử lý chỉ thị trong comment hay
  CR/FF đầu dòng ra sao, và không chứng minh câu SQL
  chạy đúng trên cơ sở dữ liệu thật.
- Slice này không chạy verify hay cleanup thật, nên số
  đếm thật và verdict zero-ZZFAKE vẫn chờ parent chạy
  `--verify` trước demo và chạy lại sau cleanup thật.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt
  theo lệnh một portal; verify toàn bộ đếm cả phía
  Sett.
- Không chuyển sang portal tiếp theo cho tới khi người
  dùng đồng ý.
