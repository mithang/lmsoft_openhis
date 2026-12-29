# Rà soát ZZFAKE chỉ đọc, bịt khe đa dòng, compound, comment, FETCH INTO và OUTPUT, checklist zero-ZZFAKE — web-base-hosp (dot-3133)

Phạm vi: chỉ portal đầu tiên `web-base-hosp`, cơ sở V2.2
`30791e4e1`, nhánh `dot-3133-zzfake-verify`, cây làm việc
`wt-3133`. Slice dot-3133 là bản chạy lại của dot-3129
(bị chặn vì rủi ro thực thi; cây làm việc `wt-3129` giữ
nguyên, không đụng). Slice này bịt các khe hở hình thức
còn lại của cổng điều phối `cleanup-zzfake-all.sh` sau
dot-3095, dot-3098, dot-3104, dot-3110, dot-3116 và
dot-3125: `SELECT INTO` đa dòng, `SET @DryRun` compound
và comment chen, `FETCH INTO`, `OUTPUT`. Slice **không
đăng nhập, không dựng bản, không chạy cleanup hay verify
trên cơ sở dữ liệu thật, không seed mới, không ghi cơ sở
dữ liệu**; kiểm chứng `--execute` và `--verify` trong
khóa test dùng chương trình giả lập thay `rs2-sql.sh`
trên bản sao tạm bị phá hoại có chủ đích, không chạm cơ
sở dữ liệu nào. Lệnh chạy thật dưới đây chỉ ghi ra cho
parent chạy sau buổi demo và trước go-live.

Nguyên tắc không đổi: **dữ liệu giả mang dấu ZZFAKE nhìn
thấy được, không trình bày dữ liệu giả như dữ liệu thật,
dữ liệu thật của bệnh viện chỉ nhập khi triển khai thật,
và toàn bộ ZZFAKE phải dọn sạch, đếm về không trước
go-live** (trừ nhật ký kiểm toán `Sys_Log`, giữ dấu để
truy vết).

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** rà sổ dot-3095, rà soát
   dot-3098, rà soát cuối dot-3104, khóa chỉ đọc dot-3110,
   preflight dot-3116, preflight không phân biệt hoa
   thường dot-3125 và toàn bộ hai mươi tám tệp trong
   `scripts/fake-seed/` (chín cleanup, mười verify, bảy
   seed, cổng điều phối và một ghi chú vá). Trước khi
   sửa, chứng minh từng khe hở trên bản sao tạm: mọi
   trường hợp phá hoại ở mục phát hiện đều qua preflight
   ở cơ sở `30791e4e1`. Không đoán trạng thái dữ liệu
   thật, không seed mới, không họ ZZFAKE mới.
2. **Review (rà soát, senior tự phê duyệt):** senior phê
   duyệt quyết định chuẩn hóa mã SQL trước khi quét hình
   thức thay vì thêm từng biểu thức vá khe. T-SQL coi
   xuống dòng và comment là khoảng trắng, nên mọi kiểm
   tra hình thức trên mã SQL cũng phải coi như vậy: bỏ
   comment dòng và comment khối kể cả lồng nhau, nối
   dòng, rồi mới quét. Chuẩn hóa phải giữ nguyên chuỗi
   ký tự và định danh đóng ngoặc, để dấu comment nằm
   trong chuỗi không ẩn mã thật phía sau và từ khóa nằm
   trong chuỗi vẫn bị quét như trước. Tham số `OUTPUT`
   của `sp_executesql` là cách verify hợp lệ đang dùng
   nên chỉ cấm `OUTPUT ... INTO` và tham số
   `@DryRun OUTPUT`, không cấm `OUTPUT` nói chung.
3. **Development (phát triển):** chỉ sửa cổng điều phối
   `scripts/fake-seed/cleanup-zzfake-all.sh` (chuẩn hóa
   comment và nối dòng bằng `perl`, quét verify và quét
   gán lại `@DryRun` trên bản đã chuẩn hóa), tài liệu này
   và khóa test
   `tests/unit/dot3133-zzfake-verify-readonly.test.ts`;
   không sửa logic xóa của từng họ, không sửa nghiệp vụ,
   không chạm portal khác, không đụng HO71, không đụng
   cây làm việc `wt-3129`. Thiếu `perl` thì preflight từ
   chối, không quét thiếu rồi cho qua.
4. **Testing (kiểm thử):** khóa test phá hoại bản sao
   trong thư mục tạm (`SELECT INTO` đa dòng và comment
   chen, `FETCH INTO` và `OUTPUT INTO` trong verify,
   `SET` và `SELECT @DryRun` compound kể cả biểu thức
   chứa dấu phẩy, comment khối, comment dòng, comment
   lồng nhau chen quanh `SET`, `@DryRun` và dấu bằng,
   `FETCH INTO @DryRun` kể cả danh sách compound, tham
   số `@DryRun OUTPUT`, `OUTPUT INTO` trong cleanup,
   khai báo `@DryRun` lần thứ hai dạng compound và
   comment chen, dấu comment trong chuỗi ẩn mã thật) và
   khẳng định mọi trường hợp đều bị từ chối ở preflight
   với không lệnh gọi nào tới chương trình giả lập; đồng
   thời khẳng định bản sao nguyên vẹn vẫn qua preflight,
   tham số `OUTPUT` hợp lệ của verify, so sánh
   `CASE WHEN @DryRun = 1` hợp lệ và từ khóa nằm trong
   comment thật vẫn qua, và `--execute` giả lập vẫn đúng
   mười chín lệnh gọi theo thứ tự với cờ đã lật.
5. **Review (rà soát lại):** đối chiếu checklist dưới
   đây với sổ dot-3104 và khóa dot-3125; phân biệt rõ
   mục chặn demo và mục chỉ chặn go-live; tồn đọng ghi
   thẳng, không tuyên bố zero-ZZFAKE bằng khóa test tĩnh.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3133-zzfake-verify`, chờ parent kiểm tra, hợp
   nhất và đẩy; slice không tự hợp nhất, không tự đẩy,
   không chuyển portal.

## Phát hiện rà soát dot-3133

- **`SELECT INTO` đa dòng lọt qua preflight verify (đã
  đóng):** trước dot-3133, quét `SELECT ... INTO` xét
  từng dòng, nên `SELECT 1 AS x` xuống dòng rồi
  `INTO dbo...` qua preflight và tạo bảng thật ở chế độ
  `--verify` vốn được tin là chỉ đọc; comment chen giữa
  hai dòng cũng vậy. Nay mã verify được chuẩn hóa comment
  và nối dòng trước khi quét, nên `SELECT INTO` ở mọi
  dạng xuống dòng, comment chen và hoa thường đều bị từ
  chối.
- **`SET @DryRun` compound và comment chen (đã đóng):**
  trước dot-3133, quét gán lại cờ chỉ bắt
  `SET @DryRun =` và `SELECT @DryRun =` trực tiếp. Dạng
  compound `SET @x = 1, @DryRun = 0;` và
  `SELECT @x = 1, @DryRun = 0;` lọt qua, kể cả khi biểu
  thức trước dấu phẩy chứa dấu phẩy của hàm; dạng comment
  chen `SET /*c*/ @DryRun = 0;`, comment dòng giữa `SET`
  và `@DryRun`, comment trước dấu bằng và comment lồng
  nhau cũng lọt qua. Nay quét trên bản đã chuẩn hóa và
  cấm cả dạng trực tiếp lẫn dạng compound sau dấu phẩy
  trong lệnh `SET` và `SELECT`. So sánh hợp lệ
  `CASE WHEN @DryRun = 1` không bị cấm vì không đứng
  trực tiếp sau `SET` hay `SELECT` và không đứng sau dấu
  phẩy trong lệnh gán.
- **`FETCH INTO` gán lại cờ và trong verify (đã đóng):**
  trước dot-3133, `FETCH NEXT FROM c INTO @DryRun;` trong
  cleanup gán lại cờ chạy khô mà không qua `SET` hay
  `SELECT`, kể cả dạng danh sách compound
  `INTO @x, @DryRun`; trong verify, `FETCH ... INTO`
  cũng không bị quét. Nay cleanup cấm mọi
  `FETCH ... INTO ... @DryRun`, verify cấm mọi
  `FETCH ... INTO` ở mọi dạng xuống dòng và comment
  chen. Verify hợp lệ hiện tại không dùng con trỏ, nên
  cấm hẳn dạng này trong verify là hướng an toàn.
- **`OUTPUT` gán lại cờ và `OUTPUT INTO` (đã đóng):**
  trước dot-3133, tham số ra
  `EXEC sys.sp_executesql N'SELECT @x = 0', N'@x bit OUTPUT', @x = @DryRun OUTPUT;`
  gán lại cờ chạy khô mà preflight không thấy, kể cả
  comment chen và xuống dòng trước `OUTPUT`; mệnh đề
  `OUTPUT ... INTO` đa dòng trong verify và cleanup
  cũng không bị quét riêng. Nay cleanup cấm tham số
  `@DryRun OUTPUT` và mọi `OUTPUT ... INTO`, verify cấm
  mọi `OUTPUT ... INTO`. Tham số `OUTPUT` hợp lệ của
  verify, dạng `N'@c int OUTPUT', @c = @c OUTPUT;`
  không có `INTO`, vẫn qua preflight như cũ.
- **Khai báo `@DryRun` lần thứ hai dạng compound và
  comment chen (đã đóng kèm):** trước dot-3133, đếm khai
  báo chỉ xét chuỗi cố định `DECLARE @DryRun bit = 1;`,
  nên thêm `DECLARE /*c*/ @DryRun bit = 0;` hay
  `DECLARE @x int, @DryRun bit = 0;` ở đợt lệnh sau vẫn
  qua. Nay sau chuẩn hóa, số khai báo `DECLARE ... @DryRun`
  phải đúng một lần.
- **Chuẩn hóa giữ chuỗi, không ẩn mã thật:** dấu comment
  nằm trong chuỗi, ví dụ `SELECT '/*';` rồi
  `SELECT 1 INTO ...` đa dòng, hay `SELECT '--';` rồi
  lệnh xóa, vẫn bị từ chối vì chuỗi được giữ nguyên khi
  chuẩn hóa. Ngược lại từ khóa nằm trong comment thật,
  kể cả comment khối, không còn bị chặn oan như giới hạn
  đã ghi ở dot-3125.
- **Giới hạn hình thức ghi thẳng:** preflight là kiểm tra
  hình thức mã nguồn, không phải trình phân tích T-SQL
  đầy đủ. Chuẩn hóa xử lý comment dòng, comment khối
  lồng nhau, chuỗi ký tự với dấu nháy thoát, định danh
  đóng ngoặc vuông và dấu nháy kép; nó không hiểu ngữ
  nghĩa câu lệnh, nên từ khóa ghi nằm trong chuỗi vẫn bị
  từ chối oan theo hướng an toàn, và một câu `SELECT`
  không có dấu chấm phẩy đứng trước `INTO` của câu sau
  cũng bị từ chối oan. Kiểm kê tệp lạ vẫn chỉ xét tệp
  SQL ở cấp thư mục fake-seed như dot-3125. Các giới hạn
  này không mở đường ghi nào qua cổng điều phối, nhưng
  người sửa tệp sau này cần biết để không né preflight
  bằng cách viết lại cho qua, và máy chạy cổng điều phối
  phải có `perl` cho bước chuẩn hóa.

Sổ hai mươi sáu tệp SQL đã biết giữ nguyên như dot-3125:
chín cleanup `cleanup-zzfake-must-change.sql`,
`cleanup-demo-zzfake3036.sql`,
`cleanup-zzfake169-consult.sql`,
`cleanup-zzfake149-isroot-grant.sql`,
`cleanup-zzfake146-menu.sql`, `cleanup-zzfake142-root.sql`,
`cleanup-zzfake137-top.sql`, `cleanup-zzfake153.sql`,
`cleanup-zzfake139.sql`; mười verify
`verify-zzfake-must-change.sql`,
`verify-demo-zzfake3036.sql`,
`verify-zzfake169-consult.sql`,
`verify-zzfake149-isroot-grant.sql`,
`verify-zzfake146-menu.sql`, `verify-zzfake142-root.sql`,
`verify-zzfake137-top.sql`, `verify-zzfake153.sql`,
`verify-zzfake139.sql` và `verify-zzfake-all-zero.sql`;
bảy seed `seed-demo-zzfake3036.sql`, `seed-zzfake139.sql`,
`seed-zzfake142-root.sql`, `seed-zzfake146-menu.sql`,
`seed-zzfake149-isroot-grant.sql`, `seed-zzfake153.sql` và
`seed-zzfake169-consult.sql`.

## Ba chế độ sau dot-3133

```bash
# Chạy khô mặc định (an toàn, không ghi): preflight rồi in kế hoạch
bash scripts/fake-seed/cleanup-zzfake-all.sh
# Verify chỉ đọc toàn bộ họ và kiểm tra về không
bash scripts/fake-seed/cleanup-zzfake-all.sh --verify
# Chỉ parent, sau demo và sao lưu: cleanup thật rồi verify
ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute
```

Chạy khô mặc định vẫn không cần `rs2-sql.sh` tồn tại, vì
không gọi cơ sở dữ liệu, nhưng nay nó rà soát cả các khe
hở trên trên bản mã đã chuẩn hóa comment và nối dòng:
verify chứa `SELECT INTO`, `FETCH INTO` hay
`OUTPUT INTO` đa dòng, cleanup bị gán lại cờ chạy khô
qua compound, comment, `FETCH INTO` hay tham số
`OUTPUT`, hay tệp fake-seed lạ đều làm chạy khô thất bại
thay vì in kế hoạch xanh giả. Cờ xác nhận một mình không
chạy thật, thừa đối số và đối số không rõ vẫn bị từ chối
như dot-3110, và cổng điều phối không bao giờ gọi seed ở
mọi chế độ.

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
      mã sẽ chạy thật, gồm kiểm kê dot-3125 và chuẩn hóa
      dot-3133: đủ chín cleanup, mười verify, bảy seed,
      không tệp SQL lạ ngoài sổ hai mươi sáu tệp, không
      lệnh gán lại `@DryRun` ở mọi dạng trực tiếp,
      compound, comment chen, `FETCH INTO` và tham số
      `OUTPUT`, verify chỉ đọc gồm không `SELECT INTO`,
      `FETCH INTO`, `OUTPUT INTO` đa dòng, và máy chạy có
      `perl`. Preflight lỗi thì dừng, sửa mã và rà soát
      lại, không chạy tay từng cleanup để né cổng điều
      phối, không xóa tệp lạ cho qua mà chưa điều tra họ
      giả đó đã seed dòng nào chưa.
- [ ] Đã chạy verify chỉ đọc trước cleanup và số đếm khớp
      sổ dot-3104; còn dòng ZZFAKE không rõ họ thì dừng
      go-live, điều tra và bổ sung sổ trước, không xóa tay
      không truy vết.
- [ ] Parent chạy đúng một lệnh
      `ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute`,
      không thêm đối số, không chạy sát giờ demo và không
      chạy trên cơ sở dữ liệu production có dữ liệu thật
      chưa đối chiếu.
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
      buổi kiểm tra đã tạo; tuyệt đối không đụng dòng `*`
      của ứng dụng 1/2; xử lý xong chạy lại verify toàn bộ
      và ghi bằng chứng mới.
- [ ] Schema bảng nhà cung cấp giả họ 139/153 đã được
      thay bằng DDL thật của nhà cung cấp hoặc đã cleanup
      và kiểm tra trực tiếp lại; dữ liệu bệnh viện thật
      chỉ nhập sau khi checklist này đạt toàn bộ.
- [ ] Bằng chứng lần chạy verify cuối (thời gian máy chủ,
      người chạy, chín cột tổng, tổng toàn bộ, verdict
      GO) đã được lưu kèm hồ sơ go-live; không tuyên bố
      zero-ZZFAKE chỉ bằng khóa test tĩnh hay chương trình
      giả lập.

## Phân biệt chặn demo và chặn go-live

| Tình trạng | Chặn demo? | Chặn go-live? | Cách xử lý đúng |
|---|---|---|---|
| Dòng ZZFAKE trong sổ còn hiện diện, dấu nhìn thấy được, người giới thiệu nói rõ là dữ liệu giả | Không | Có, cho tới khi dọn sạch đếm về không | Giữ nguyên cho buổi demo, không cleanup sát giờ; dọn sau demo theo checklist trên |
| Preflight chạy khô thất bại (thiếu tệp, cờ khô sai, verify không còn chỉ đọc gồm `SELECT INTO`, `FETCH INTO`, `OUTPUT INTO` đa dòng, gán lại `@DryRun` mọi dạng, tệp fake-seed lạ, thiếu `perl`) | Có, tới khi mã được sửa và preflight đạt lại | Có | Đây là dấu hiệu bản mã dọn dẹp đã lệch khỏi sổ; sửa và rà soát lại, không né cổng điều phối |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Đây là trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Khóa dot-3133 dùng chương trình giả lập thay
  `rs2-sql.sh` trên bản sao tạm: nó chứng minh preflight
  từ chối trước lệnh gọi và thứ tự mười chín lệnh gọi,
  nhưng không chứng minh câu SQL chạy đúng trên cơ sở dữ
  liệu thật. Slice này không chạy verify hay cleanup
  thật, nên số đếm thật và verdict zero-ZZFAKE vẫn chờ
  parent chạy `--verify` trước demo và chạy lại sau
  cleanup thật.
- Preflight kiểm tra hình thức mã nguồn, không kiểm tra
  trạng thái dữ liệu: nếu dấu dòng giả trên cơ sở dữ liệu
  thật đã lệch khỏi sổ, kiểm tra về không vẫn NO-GO cho
  tới khi parent rà tay xong. Kiểm kê tệp lạ cũng chỉ
  thấy tệp trong thư mục fake-seed, không thấy seed chạy
  từ nơi khác.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt
  theo lệnh một portal; verify toàn bộ đếm cả phía Sett.
- Không chuyển sang portal tiếp theo cho tới khi người
  dùng đồng ý.
