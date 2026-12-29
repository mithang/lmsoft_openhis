# Rà soát ZZFAKE chỉ đọc, bịt khe cổng `@DryRun`, chỉ thị sqlcmd và phạm vi cơ sở dữ liệu, checklist zero-ZZFAKE — web-base-hosp (dot-3158)

Cơ sở V2.2 `caed3b9df`, cổng điều phối
`scripts/fake-seed/cleanup-zzfake-all.sh` sau dot-3152.
Mục tiêu: cleanup chạy khô mặc định và verify chỉ đọc
không còn khe ghi thật nào qua được preflight hình thức,
kể cả khi chạy trực tiếp từng tệp cleanup. Không seed
mới, không chạy cleanup hay verify trên cơ sở dữ liệu
thật trong slice này, không trình bày dữ liệu giả như
dữ liệu thật, và mọi dòng giả vẫn phải dọn sạch đếm về
không trước go-live.

## Quy trình sáu bước và phê duyệt của senior

- Planning (lập kế hoạch): đọc sổ dot-3095/3098/3104,
  khóa dot-3110 và preflight
  dot-3116/3125/3133/3138/3152. Tồn đọng trung thực của
  dot-3152 ghi thẳng preflight chưa chứng minh mọi lệnh
  ghi trong cleanup đều nằm sau cổng `@DryRun`. Chứng
  minh khe hở trên bản sao tạm ở cơ sở `caed3b9df` bằng
  chương trình giả lập thay `rs2-sql.sh`, không chạm cơ
  sở dữ liệu: đổi `IF @DryRun = 1` thành `= 0`, bỏ
  `RETURN`, chèn lệnh ghi trước và trong cổng, thêm lệnh
  ghi sau `GO` cuối, `GO 2`, `GOTO` nhảy qua cổng, chỉ
  thị sqlcmd `:!!` và `:r`, biến script `$(...)`,
  `NEXT VALUE FOR`, `BEGIN TRANSACTION`, con trỏ
  `SCROLL_LOCKS`, gợi ý khóa `SERIALIZABLE`, `SET NOEXEC`,
  tên bốn phần và tên ba phần sang cơ sở dữ liệu khác
  trong verify lẫn cleanup đều qua preflight cũ.
- Review (rà soát, senior tự phê duyệt): senior tự phê
  duyệt thiết kế bịt khe trước khi viết mã. Cổng khô phải
  đúng một `IF @DryRun = 1 BEGIN ... RETURN; END`, vùng
  trước `RETURN` không lệnh ghi, không `EXEC`, không
  điều khiển rẽ nhánh nuốt cổng; `IF` trước cổng chỉ
  được là ghi chú `IF ... SELECT ...;` như họ 137. Vì
  `rs2-sql.sh` là sqlcmd, chỉ thị đầu dòng bắt đầu bằng
  dấu hai chấm, biến script `$(...)` kể cả trong
  comment, và `GO` có số đếm hay `GO` giữa tệp đều bị từ
  chối ở cleanup và verify. Verify cấm thêm lệnh tăng
  sequence, giao dịch, con trỏ, gợi ý khóa giữ khóa và
  mọi `SET` ngoài `NOCOUNT` và gán biến. Tên ba phần chỉ
  được bắt đầu `NewtouchHIS_Base` hoặc `NewtouchHIS_Sett`,
  cấm tên bốn phần của linked server và dạng `DB..bang`.
  Tệp trong sổ không được là liên kết trỏ ra ngoài sổ.
  Seed không bị cổng điều phối gọi ở mọi chế độ nên giữ
  nguyên kỷ luật `GO` giữa tệp của seed.
- Development (phát triển): chỉ cổng điều phối, tài
  liệu này và khóa test dot-3158. Cờ hình thức mới do
  cùng một lần gọi perl chuẩn hóa tính trên bản đã bỏ
  comment, không thêm lần quét riêng cho từng dạng.
  Không sửa tệp SQL trong sổ, không seed mới, không đổi
  thứ tự cleanup và verify.
- Testing (kiểm thử): khóa test dot-3158 phá hoại bản
  sao tạm từng dạng trên và đòi từ chối ở preflight với
  không lệnh gọi chương trình giả lập nào; bản nguyên
  vẹn qua chạy khô không cần `rs2-sql.sh`, `--execute`
  giả lập đúng mười chín lệnh gọi gồm chín cleanup đã
  lật cờ và mười verify, dạng hợp lệ như ghi chú
  `IF ... SELECT ...;` trước cổng, tên ba phần
  `NewtouchHIS_Sett` và `NOLOCK` vẫn qua. Không đăng
  nhập, không dựng bản, không ghi cơ sở dữ liệu thật.
- Review (rà soát lại): đối chiếu checklist
  zero-ZZFAKE, phân biệt chặn demo và chặn go-live ở
  dưới; giới hạn hình thức ghi thẳng, không tuyên bố
  khóa test tĩnh là bằng chứng đếm về không.
- Publishing (phát hành): commit cục bộ trên nhánh
  dot-3158 chờ parent rà soát, không merge, không push,
  không đụng portal khác, HO71 không đụng.

## Phát hiện rà soát dot-3158

### Cổng khô chỉ kiểm khai báo, không kiểm cổng (đã đóng)

Trước dot-3158 preflight chỉ đòi đúng một
`DECLARE @DryRun bit = 1;` và cấm gán lại `@DryRun`.
Điều kiện cổng, `RETURN` và vị trí lệnh ghi không hề
được kiểm: đổi `IF @DryRun = 1` thành `= 0` làm chạy
trực tiếp ghi thật còn `--execute` lật cờ thành không
làm gì mà báo thành công giả; bỏ `RETURN` làm vùng ghi
chạy ngay sau khi in kế hoạch; chèn lệnh ghi trước hoặc
trong cổng chạy cả khi chạy khô; `GOTO` nhảy qua cổng,
`IF 1 = 0` ngay trước cổng nuốt đúng một lệnh cổng, và
`WHILE 1 = 0` bọc cổng đều bỏ qua `RETURN`. Nay đúng một
`IF @DryRun`, đúng dạng
`IF @DryRun = 1 BEGIN ... RETURN; END`, vùng trước
`RETURN` gồm trước cổng và trong cổng không chứa lệnh
ghi, `EXEC`, `SELECT INTO`, `FETCH INTO`,
`OUTPUT INTO` hay `NEXT VALUE FOR`, trước cổng không
`WHILE`, `GOTO`, `BEGIN`, `RETURN` và `IF` chỉ được là
ghi chú `IF ... SELECT ...;`. `GOTO` bị cấm ở cả
cleanup và verify.

### Batch sau `GO` và chỉ thị sqlcmd (đã đóng)

`RETURN` chỉ thoát batch đầu; sqlcmd vẫn chạy batch sau
`GO`, nên lệnh ghi thêm sau `GO` cuối của cleanup chạy
thật cả khi chạy khô trực tiếp, và `GO 2` lặp toàn bộ
batch. Nay ở cleanup và verify, `GO` chỉ được là dòng
cuối không số đếm, không `GO` giữa tệp. Vì
`rs2-sql.sh` gọi sqlcmd, dòng bắt đầu bằng dấu hai chấm
là chỉ thị của sqlcmd chứ không phải SQL: `:!!` chạy
lệnh shell, `:r` chèn tệp ngoài sổ, `:connect` đổi
server, và biến script `$(...)` được thay trước khi gửi
kể cả trong comment và chuỗi. Cả hai dạng đều bị từ
chối ở cleanup và verify, biến script quét trên tệp gốc
chứ không chỉ bản chuẩn hóa đã bỏ comment.

### Verify còn lệnh không chỉ đọc (đã đóng)

`SELECT NEXT VALUE FOR` tăng sequence là ghi thật dù
không có từ khóa ghi nào. `BEGIN TRANSACTION` giữ khóa
chia sẻ, con trỏ `SCROLL_LOCKS` giữ khóa cập nhật, gợi
ý khóa `SERIALIZABLE`, `REPEATABLEREAD` và `TABLOCK`
giữ khóa trên bảng thật, `REVERT` đổi ngữ cảnh, và
`SET NOEXEC ON` làm verify không chạy câu nào mà vẫn
thành công giả. Nay verify cấm `NEXT VALUE FOR`, giao
dịch `BEGIN`, `COMMIT`, `ROLLBACK`, `SAVE`, `CURSOR`,
`SCROLL_LOCKS`, `REVERT`, ba gợi ý khóa trên và mọi
`SET` ngoài `SET NOCOUNT` và gán biến `SET @bien`.
Cleanup cấm `SET NOEXEC`, `PARSEONLY`, `FMTONLY`,
`ROWCOUNT`, `IDENTITY_INSERT`, `CONTEXT_INFO` và
`SET TRANSACTION ISOLATION`.

### Phạm vi cơ sở dữ liệu và liên kết ngoài sổ (đã đóng)

`USE` chỉ tới `NewtouchHIS_Base` chưa đủ: tên ba phần
`OtherDB.dbo.Sys_User` đọc và xóa xuyên cơ sở dữ liệu,
dạng `master..sysdatabases` bỏ qua schema, và tên bốn
phần của linked server đọc ra ngoài máy chủ đều qua
preflight cũ. Nay tên ba phần trong cleanup và verify
chỉ được bắt đầu `NewtouchHIS_Base` hoặc
`NewtouchHIS_Sett`, cấm dạng `DB..bang` và tên bốn
phần. Tệp trong sổ là liên kết trỏ ra ngoài sổ cũng bị
từ chối, vì nội dung thực thi nằm ngoài kiểm kê và đổi
đích liên kết sau preflight là đổi mã không qua rà soát.

### Giới hạn hình thức ghi thẳng

Preflight là kiểm tra hình thức trên mã nguồn đã chuẩn
hóa comment, không phải trình phân tích T-SQL đầy đủ và
không chứng minh câu SQL chạy đúng trên dữ liệu thật.
Từ khóa trong chuỗi vẫn bị quét như các vòng trước, nên
chuỗi chứa dạng bị cấm bị từ chối dù vô hại; đổi lại
không dạng bị cấm nào nấp được trong chuỗi. Seed không
được cổng điều phối gọi nên chỉ chịu kiểm kê, mã hóa và
cấm liên kết, không chịu kỷ luật cổng, `GO` và phạm vi
cơ sở dữ liệu của cleanup và verify. Kiểm kê vẫn không
thấy seed viết bằng ngôn ngữ khác trong thư mục con hay
seed chạy từ nơi khác. Đổi tệp giữa preflight và lệnh
gọi cơ sở dữ liệu bởi cùng một người dùng hệ điều hành
nằm ngoài mô hình hình thức này; parent chạy đúng bản
mã đã rà soát trên máy đã khóa.

## Ba chế độ sau dot-3158

```bash
# Chạy khô mặc định (an toàn, không ghi): preflight rồi in kế hoạch
bash scripts/fake-seed/cleanup-zzfake-all.sh
# Verify chỉ đọc toàn bộ họ và kiểm tra về không
bash scripts/fake-seed/cleanup-zzfake-all.sh --verify
# Chỉ parent, sau demo và sao lưu: cleanup thật rồi verify
ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute
```

Chạy khô mặc định vẫn không cần `rs2-sql.sh` tồn tại,
nhưng nay nó rà soát cả cổng khô, chỉ thị sqlcmd, kỷ
luật `GO`, phạm vi cơ sở dữ liệu và liên kết ngoài sổ:
mọi pha hoại trên đều làm chạy khô thất bại thay vì in
kế hoạch xanh giả. Cờ xác nhận một mình không chạy
thật, thừa đối số và đối số không rõ vẫn bị từ chối như
dot-3110, và cổng điều phối không bao giờ gọi seed ở mọi
chế độ. Sổ vẫn đúng chín cleanup, mười verify và bảy
seed:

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
| Preflight chạy khô thất bại, gồm cổng `@DryRun` sai dạng, lệnh ghi trước `RETURN`, chỉ thị sqlcmd, `GO` có số đếm, verify không còn chỉ đọc, tên ba phần lạc cơ sở dữ liệu, tệp trong sổ là liên kết | Có, tới khi mã được sửa và preflight đạt lại | Có | Bản mã dọn dẹp đã lệch khỏi sổ; sửa và rà soát lại, không né cổng điều phối |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Khóa dot-3158 dùng chương trình giả lập thay
  `rs2-sql.sh` trên bản sao tạm: nó chứng minh preflight
  từ chối trước lệnh gọi và thứ tự mười chín lệnh gọi,
  nhưng không chứng minh câu SQL chạy đúng trên cơ sở
  dữ liệu thật. Slice này không chạy verify hay cleanup
  thật, nên số đếm thật và verdict zero-ZZFAKE vẫn chờ
  parent chạy `--verify` trước demo và chạy lại sau
  cleanup thật.
- Preflight hình thức nay chứng minh vùng trước
  `RETURN` của mỗi cleanup không chứa lệnh ghi ở dạng
  hình thức đã liệt kê, nhưng không chứng minh logic xóa
  sau cổng chỉ chạm dòng giả: dấu dòng giả trên cơ sở dữ
  liệu thật lệch khỏi sổ thì kiểm tra về không vẫn
  NO-GO cho tới khi parent rà tay xong, và sửa logic xóa
  vẫn phải qua rà soát diff.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt
  theo lệnh một portal; verify toàn bộ đếm cả phía
  Sett.
- Không chuyển sang portal tiếp theo cho tới khi người
  dùng đồng ý.
