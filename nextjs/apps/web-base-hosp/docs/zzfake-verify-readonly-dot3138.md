# Rà soát ZZFAKE chỉ đọc, bịt khe EXEC cùng dòng, dấu chấm phẩy trong chuỗi, lệnh quản trị và rowset ngoài, checklist zero-ZZFAKE — web-base-hosp (dot-3138)

Phạm vi: chỉ portal đầu tiên `web-base-hosp`, cơ sở V2.2
`257b68b74`, nhánh `dot-3138-zzfake-verify`, cây làm việc
`wt-3138`. Slice này bịt các khe hở hình thức còn lại của
cổng điều phối `cleanup-zzfake-all.sh` sau dot-3095,
dot-3098, dot-3104, dot-3110, dot-3116, dot-3125 và
dot-3133: `EXEC` xấu đứng cùng dòng với `sp_executesql`
hợp lệ, `EXEC` thứ hai trong payload, `EXECUTE(@sql)`,
dấu chấm phẩy trong chuỗi cắt đứt các quét dạng
`[^;]*`, và lệnh quản trị hay rowset ngoài không ghi
nhưng phá hoại hoặc đọc ngoài cơ sở dữ liệu. Slice
**không đăng nhập, không dựng bản, không chạy cleanup
hay verify trên cơ sở dữ liệu thật, không seed mới,
không ghi cơ sở dữ liệu**; kiểm chứng `--execute` và
`--verify` trong khóa test dùng chương trình giả lập
thay `rs2-sql.sh` trên bản sao tạm bị phá hoại có chủ
đích, không chạm cơ sở dữ liệu nào. Lệnh chạy thật dưới
đây chỉ ghi ra cho parent chạy sau buổi demo và trước
go-live.

Nguyên tắc không đổi: **dữ liệu giả mang dấu ZZFAKE nhìn
thấy được, không trình bày dữ liệu giả như dữ liệu thật,
dữ liệu thật của bệnh viện chỉ nhập khi triển khai thật,
và toàn bộ ZZFAKE phải dọn sạch, đếm về không trước
go-live** (trừ nhật ký kiểm toán `Sys_Log`, giữ dấu để
truy vết).

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** rà sổ dot-3095, rà soát
   dot-3098, rà soát cuối dot-3104, khóa chỉ đọc
   dot-3110, preflight dot-3116, preflight không phân
   biệt hoa thường dot-3125, chuẩn hóa comment dot-3133
   và toàn bộ hai mươi tám tệp trong `scripts/fake-seed/`
   (chín cleanup, mười verify, bảy seed, cổng điều phối
   và một ghi chú vá). Trước khi sửa, chứng minh từng
   khe hở trên bản sao tạm bằng chương trình giả lập:
   mọi trường hợp phá hoại ở mục phát hiện đều qua
   preflight ở cơ sở `257b68b74` và chương trình giả lập
   nhận đủ mười lệnh gọi verify hoặc mười chín lệnh gọi
   execute. Không đoán trạng thái dữ liệu thật, không
   seed mới, không họ ZZFAKE mới.
2. **Review (rà soát, senior tự phê duyệt):** senior phê
   duyệt hai quyết định. Thứ nhất, kỷ luật `EXEC` xét
   bằng ba số đếm phải bằng nhau trên bản mã đã chuẩn
   hóa — token `EXEC` và `EXECUTE`, token
   `sp_executesql`, và dạng hợp lệ `EXEC` kèm tiền tố
   `sys.` hoặc `dbo.` tùy chọn rồi `sp_executesql` mang
   `N'SELECT` ở verify, hoặc `EXEC sp_executesql` với
   payload tùy ý ở cleanup vì cleanup hợp lệ đang dùng
   biến `@sql`. Chèn chuỗi hay định danh giả mạo dạng
   hợp lệ không cân bằng được, vì mỗi dạng giả tăng cả
   ba số đếm trong khi `EXEC` thật xấu chỉ tăng số đếm
   thứ nhất. Thứ hai, dấu chấm phẩy nằm trong chuỗi ký
   tự và định danh đóng ngoặc được chuẩn hóa thành
   khoảng trắng trong bản quét, vì nó không phải ranh
   giới lệnh; tệp gốc và payload thực thi không bị đổi.
3. **Development (phát triển):** chỉ sửa cổng điều phối
   `scripts/fake-seed/cleanup-zzfake-all.sh` (chuẩn hóa
   dấu chấm phẩy trong chuỗi, kỷ luật `EXEC` ba số đếm
   cho cả verify và cleanup, cấm lệnh quản trị và
   rowset ngoài, `USE` chỉ tới `NewtouchHIS_Base`), tài
   liệu này và khóa test
   `tests/unit/dot3138-zzfake-verify-readonly.test.ts`;
   không sửa logic xóa của từng họ, không sửa nghiệp
   vụ, không chạm portal khác, không đụng HO71.
4. **Testing (kiểm thử):** khóa test phá hoại bản sao
   trong thư mục tạm (`EXEC` xấu cùng dòng, `EXEC` thứ
   hai trong payload, `EXECUTE(@sql)`, `sp_executesql`
   trần không `EXEC`, định danh giả mạo cân bằng,
   `SELECT ';' INTO`, `SELECT [;] INTO`, `SET` compound
   và khai báo `@DryRun` lần hai với dấu chấm phẩy
   trong chuỗi, `SHUTDOWN`, `KILL`, `OPENROWSET`,
   `USE` tới cơ sở dữ liệu khác ở cả verify và cleanup,
   `EXEC xp_cmdshell` trong cleanup) và khẳng định mọi
   trường hợp đều bị từ chối ở preflight với không lệnh
   gọi nào tới chương trình giả lập; đồng thời khẳng
   định bản sao nguyên vẹn vẫn qua preflight, dạng hợp
   lệ `EXEC sys.sp_executesql N'SELECT'`,
   `EXECUTE dbo.sp_executesql`, `SELECT ';'` không
   `INTO`, `SET @x = ';'` riêng lẻ và
   `USE NewtouchHIS_Base` vẫn qua, và `--execute` giả
   lập vẫn đúng mười chín lệnh gọi theo thứ tự với cờ
   đã lật.
5. **Review (rà soát lại):** đối chiếu checklist dưới
   đây với sổ dot-3104 và khóa dot-3133; phân biệt rõ
   mục chặn demo và mục chỉ chặn go-live; tồn đọng ghi
   thẳng, không tuyên bố zero-ZZFAKE bằng khóa test
   tĩnh.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3138-zzfake-verify`, chờ parent kiểm tra, hợp
   nhất và đẩy; slice không tự hợp nhất, không tự đẩy,
   không chuyển portal.

## Phát hiện rà soát dot-3138

- **`EXEC` xấu cùng dòng với `sp_executesql` hợp lệ
  (đã đóng):** trước dot-3138, quét `EXEC` của verify
  xét từng dòng và loại mọi dòng chứa `sp_executesql`,
  nên
  `EXEC sp_executesql N'SELECT 1'; EXEC xp_cmdshell 'dir';`
  trên một dòng qua preflight và verify vốn được tin là
  chỉ đọc lại thực thi thủ tục tùy ý. Nay ba số đếm
  token `EXEC` và `EXECUTE`, token `sp_executesql` và
  dạng hợp lệ mang `N'SELECT` phải bằng nhau trên toàn
  tệp đã chuẩn hóa và nối dòng, nên `EXEC` xấu ở bất kỳ
  vị trí nào cũng làm lệch số đếm.
- **`EXEC` thứ hai trong payload và `EXECUTE(@sql)`
  (đã đóng):** payload
  `N'SELECT 1; EXEC xp_cmdshell ''dir'''` mở đầu bằng
  `SELECT` nên qua kiểm tra cũ, và `EXECUTE(@sql)` đứng
  cùng dòng với `sp_executesql` hợp lệ cũng lọt. Nay
  token `EXEC` trong chuỗi payload vẫn được đếm, nên
  cả hai dạng đều bị từ chối; `sp_executesql` trần
  không có `EXEC` và định danh giả mạo chứa nguyên
  dạng hợp lệ để cân bằng cũng bị từ chối theo cùng
  nguyên tắc ba số đếm.
- **Kỷ luật `EXEC` cho cleanup (đã đóng):** trước
  dot-3138 cleanup không bị quét `EXEC`, nên thêm
  `EXEC xp_cmdshell` vào cuối một cleanup qua preflight
  và chạy cả khi chạy trực tiếp với `@DryRun = 1`. Nay
  cleanup chịu cùng kỷ luật ba số đếm, chỉ khác payload
  `sp_executesql` được phép là biến `@sql` hoặc chuỗi
  bất kỳ vì cleanup hợp lệ của họ 139, 153 và
  must-change đang dùng cả hai dạng đó.
- **Dấu chấm phẩy trong chuỗi cắt đứt quét (đã đóng):**
  các quét dạng `[^;]*` của dot-3133 dừng ở dấu chấm
  phẩy đầu tiên, kể cả dấu nằm trong chuỗi, nên
  `SELECT ';' AS x INTO dbo...`,
  `SET @x = ';', @DryRun = 0;` và khai báo
  `DECLARE @x varchar(1) = ';', @DryRun bit = 0;` đều
  lọt qua. Nay bước chuẩn hóa thay dấu chấm phẩy trong
  chuỗi ký tự và định danh đóng ngoặc bằng khoảng
  trắng trong bản quét, nên các dạng trên và
  `SELECT [;] INTO` đều bị từ chối, trong khi
  `SELECT ';'` không `INTO` và `SET @x = ';'` riêng lẻ
  vẫn hợp lệ. Tệp gốc không bị đổi, chỉ bản quét thay
  đổi.
- **Lệnh quản trị, rowset ngoài và `USE` lạc cơ sở dữ
  liệu (đã đóng):** `SHUTDOWN`, `KILL`, `CHECKPOINT`
  không ghi dòng nào nhưng phá hoại máy chủ;
  `OPENROWSET`, `OPENQUERY`, `OPENDATASOURCE` đọc
  ngoài cơ sở dữ liệu; `USE master` làm verify đếm sai
  cơ sở dữ liệu mà vẫn báo xanh. Nay cả verify và
  cleanup đều cấm sáu lệnh quản trị và rowset ngoài
  trên, và mọi `USE` chỉ được tới `NewtouchHIS_Base`
  như tệp must-change hợp lệ đang dùng.
- **Giới hạn hình thức ghi thẳng:** preflight là kiểm
  tra hình thức mã nguồn, không phải trình phân tích
  T-SQL đầy đủ và không chứng minh mọi lệnh ghi trong
  cleanup đều nằm sau cổng `@DryRun`; một lệnh xóa
  thường thêm vào cuối cleanup vẫn là sửa logic xóa và
  phải bị bắt ở rà soát diff của parent, không phải ở
  preflight. Từ khóa nằm trong chuỗi vẫn bị từ chối oan
  theo hướng an toàn. Kiểm kê tệp lạ vẫn chỉ xét tệp
  SQL ở cấp thư mục fake-seed như dot-3125, và máy chạy
  cổng điều phối phải có `perl` cho bước chuẩn hóa.

Sổ hai mươi sáu tệp SQL đã biết giữ nguyên như
dot-3125: chín cleanup `cleanup-zzfake-must-change.sql`,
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

## Ba chế độ sau dot-3138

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
hở trên: `EXEC` không phải `sp_executesql` mang
`SELECT` ở verify hay `sp_executesql` ở cleanup, dấu
chấm phẩy trong chuỗi che `SELECT INTO`, gán lại
`@DryRun` hay khai báo lần hai, lệnh quản trị và rowset
ngoài, `USE` lạc cơ sở dữ liệu, hay tệp fake-seed lạ đều
làm chạy khô thất bại thay vì in kế hoạch xanh giả. Cờ
xác nhận một mình không chạy thật, thừa đối số và đối số
không rõ vẫn bị từ chối như dot-3110, và cổng điều phối
không bao giờ gọi seed ở mọi chế độ.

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
      dot-3133 và kỷ luật dot-3138: đủ chín cleanup,
      mười verify, bảy seed, không tệp SQL lạ ngoài sổ
      hai mươi sáu tệp, không lệnh gán lại `@DryRun` ở
      mọi dạng trực tiếp, compound, comment chèn,
      `FETCH INTO`, tham số `OUTPUT` và dấu chấm phẩy
      trong chuỗi, verify chỉ đọc gồm không
      `SELECT INTO`, `FETCH INTO`, `OUTPUT INTO` đa
      dòng và không `EXEC` nào ngoài `sp_executesql`
      mang `SELECT` theo ba số đếm, cleanup không
      `EXEC` nào ngoài `sp_executesql`, không lệnh quản
      trị và rowset ngoài, `USE` chỉ tới
      `NewtouchHIS_Base`, và máy chạy có `perl`.
      Preflight lỗi thì dừng, sửa mã và rà soát lại,
      không chạy tay từng cleanup để né cổng điều phối,
      không xóa tệp lạ cho qua mà chưa điều tra họ giả
      đó đã seed dòng nào chưa.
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
| Preflight chạy khô thất bại (thiếu tệp, cờ khô sai, verify không còn chỉ đọc gồm `EXEC` ngoài `sp_executesql` mang `SELECT`, dấu chấm phẩy trong chuỗi che lệnh ghi, lệnh quản trị và rowset ngoài, `USE` lạc cơ sở dữ liệu, gán lại `@DryRun` mọi dạng, tệp fake-seed lạ, thiếu `perl`) | Có, tới khi mã được sửa và preflight đạt lại | Có | Đây là dấu hiệu bản mã dọn dẹp đã lệch khỏi sổ; sửa và rà soát lại, không né cổng điều phối |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Đây là trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Khóa dot-3138 dùng chương trình giả lập thay
  `rs2-sql.sh` trên bản sao tạm: nó chứng minh preflight
  từ chối trước lệnh gọi và thứ tự mười chín lệnh gọi,
  nhưng không chứng minh câu SQL chạy đúng trên cơ sở
  dữ liệu thật. Slice này không chạy verify hay cleanup
  thật, nên số đếm thật và verdict zero-ZZFAKE vẫn chờ
  parent chạy `--verify` trước demo và chạy lại sau
  cleanup thật.
- Preflight kiểm tra hình thức mã nguồn, không kiểm tra
  trạng thái dữ liệu và không chứng minh mọi lệnh ghi
  trong cleanup đều nằm sau cổng `@DryRun`: nếu dấu
  dòng giả trên cơ sở dữ liệu thật đã lệch khỏi sổ,
  kiểm tra về không vẫn NO-GO cho tới khi parent rà tay
  xong, và sửa logic xóa vẫn phải qua rà soát diff.
  Kiểm kê tệp lạ cũng chỉ thấy tệp trong thư mục
  fake-seed, không thấy seed chạy từ nơi khác.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt
  theo lệnh một portal; verify toàn bộ đếm cả phía
  Sett.
- Không chuyển sang portal tiếp theo cho tới khi người
  dùng đồng ý.
