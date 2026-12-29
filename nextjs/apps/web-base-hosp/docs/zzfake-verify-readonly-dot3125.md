# Rà soát ZZFAKE chỉ đọc, preflight không phân biệt hoa thường, checklist zero-ZZFAKE — web-base-hosp (dot-3125)

Phạm vi: chỉ portal đầu tiên `web-base-hosp`, cơ sở V2.2
`a6b777cf2`. Slice dot-3125 là bản chạy lại của dot-3122
(bị chặn vì rủi ro thực thi; cây làm việc của dot-3122 giữ
nguyên, không đụng). Slice này đóng ba khe hở hình thức
còn lại của cổng điều phối `cleanup-zzfake-all.sh` sau
dot-3095, dot-3098, dot-3104, dot-3110 và dot-3116. Slice
**không đăng nhập, không dựng bản, không chạy cleanup hay
verify trên cơ sở dữ liệu thật, không seed mới, không ghi
cơ sở dữ liệu**; kiểm chứng `--execute` và `--verify`
trong khóa test dùng chương trình giả lập thay
`rs2-sql.sh` trên bản sao tạm bị phá hoại có chủ đích,
không chạm cơ sở dữ liệu nào. Lệnh chạy thật dưới đây chỉ
ghi ra cho parent chạy sau buổi demo và trước go-live.

Nguyên tắc không đổi: **dữ liệu giả mang dấu ZZFAKE nhìn
thấy được, không trình bày dữ liệu giả như dữ liệu thật,
dữ liệu thật của bệnh viện chỉ nhập khi triển khai thật,
và toàn bộ ZZFAKE phải dọn sạch, đếm về không trước
go-live** (trừ nhật ký kiểm toán `Sys_Log`, giữ dấu để truy
vết).

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** rà sổ dot-3095, rà soát
   dot-3098, rà soát cuối dot-3104, khóa chỉ đọc dot-3110,
   preflight dot-3116 và toàn bộ hai mươi tám tệp trong
   `scripts/fake-seed/` (chín cleanup, mười verify, bảy
   seed, cổng điều phối và một ghi chú vá). Không đoán
   trạng thái dữ liệu thật, không seed mới, không họ
   ZZFAKE mới.
2. **Review (rà soát, senior tự phê duyệt):** senior phê
   duyệt quyết định đóng ba khe hở hình thức ở preflight
   thay vì dựa vào thói quen viết hoa của người sửa tệp
   sau này. T-SQL không phân biệt hoa thường, nên mọi
   kiểm tra hình thức trên mã SQL cũng phải không phân
   biệt hoa thường; cờ chạy khô chỉ đáng tin khi không
   lệnh nào gán lại được nó sau khai báo; và sổ họ giả
   chỉ đáng tin khi một tệp SQL lạ xuất hiện trong thư
   mục fake-seed làm cổng điều phối từ chối chạy thay vì
   lặng lẽ bỏ qua. Cả ba đều kiểm tra được trước lệnh gọi
   cơ sở dữ liệu đầu tiên, nên cả ba thuộc về preflight,
   ở cả ba chế độ kể cả chạy khô mặc định.
3. **Development (phát triển):** chỉ sửa cổng điều phối
   `scripts/fake-seed/cleanup-zzfake-all.sh` (quét verify
   không phân biệt hoa thường, từ chối gán lại `@DryRun`,
   kiểm kê tệp fake-seed lạ), tài liệu này và khóa test
   `tests/unit/dot3125-zzfake-verify-readonly.test.ts`;
   không sửa logic xóa của từng họ, không sửa nghiệp vụ,
   không chạm portal khác, không đụng HO71, không đụng
   cây làm việc dot-3122.
4. **Testing (kiểm thử):** khóa test phá hoại bản sao
   trong thư mục tạm (lệnh xóa chữ thường và lẫn hoa
   thường trong verify, `exec sp_executesql` chữ thường
   mang payload xóa, `exec` thủ tục lạ chữ thường,
   `SET @DryRun` gán bằng không và bằng một ở nhiều dạng
   hoa thường và khoảng cách, tệp seed lạ kể cả đuôi
   `.SQL` viết hoa) và khẳng định mọi trường hợp đều bị
   từ chối ở preflight với không lệnh gọi nào tới chương
   trình giả lập; đồng thời khẳng định bản sao nguyên vẹn
   vẫn qua preflight, payload `select` chữ thường hợp lệ
   vẫn được chấp nhận, và `--execute` giả lập vẫn đúng
   mười chín lệnh gọi theo thứ tự với cờ đã lật.
5. **Review (rà soát lại):** đối chiếu checklist dưới đây
   với sổ dot-3104 và khóa dot-3116; phân biệt rõ mục
   chặn demo và mục chỉ chặn go-live; tồn đọng ghi thẳng,
   không tuyên bố zero-ZZFAKE bằng khóa test tĩnh.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3125-zzfake-verify`, chờ parent kiểm tra, hợp nhất
   và đẩy; slice không tự hợp nhất, không tự đẩy, không
   chuyển portal.

## Phát hiện rà soát dot-3125

- **Lệnh ghi chữ thường lọt qua preflight verify (đã
  đóng):** trước dot-3125, preflight quét lệnh ghi và
  `EXEC` bằng biểu thức phân biệt hoa thường, trong khi
  T-SQL thì không. Một dòng `delete from ...` chữ thường,
  hay `exec sp_executesql N'delete ...'` chữ thường, chèn
  vào tệp verify sẽ qua preflight và chạy thật ở chế độ
  `--verify` vốn được tin là chỉ đọc. Nay mọi quét của
  preflight verify đều không phân biệt hoa thường: từ
  khóa ghi và định nghĩa dữ liệu, `SELECT ... INTO`, mọi
  `EXEC`/`EXECUTE` ở mọi dạng hoa thường phải là
  `sp_executesql`, và mỗi `sp_executesql` phải mang
  payload mở đầu `SELECT` ở mọi dạng hoa thường, kể cả
  khi payload nằm ở dòng kế tiếp. Payload `select` chữ
  thường hợp lệ vẫn qua, để kiểm tra không biến thành
  cấm chữ thường nói chung.
- **Gán lại `@DryRun` sau khai báo (đã đóng):** trước
  dot-3125, preflight chỉ đếm đúng một khai báo
  `DECLARE @DryRun bit = 1;`. Thêm một dòng
  `SET @DryRun = 0;` sau khai báo vẫn qua mọi kiểm tra,
  nhưng biến lần chạy trực tiếp tệp cleanup thành ghi
  thật; ngược lại `SET @DryRun = 1;` vô hiệu hóa cả
  `--execute` của cổng điều phối thành thành công giả
  trong khi dòng giả còn nguyên. Nay preflight từ chối
  mọi lệnh gán lại `@DryRun` trong dòng code của cleanup
  ở mọi dạng hoa thường và khoảng cách, gồm
  `SET @DryRun = ...`, `set @dryrun=...`, dạng xuống dòng
  giữa `SET` và `@DryRun`, và dạng gán qua
  `SELECT @DryRun = ...`. Dòng chú thích SQL nguyên dòng
  vẫn được bỏ qua như trước.
- **Tệp fake-seed lạ ngoài sổ (đã đóng):** trước
  dot-3125, preflight chỉ kiểm tra các tệp đã biết có tồn
  tại; một tệp seed của họ ZZFAKE mới đặt vào
  `scripts/fake-seed/` sẽ không bị ai để ý, tạo dòng giả
  mà cleanup không dọn và kiểm tra về không toàn bộ
  không đếm. Nay preflight kiểm kê toàn bộ thư mục: mọi
  tệp `*.sql` ở cấp thư mục này, kể cả đuôi `.SQL` viết
  hoa, phải nằm trong sổ hai mươi sáu tệp đã biết gồm
  chín cleanup, mười verify và bảy seed; tệp SQL lạ bị
  từ chối ở cả ba chế độ, kể cả chạy khô mặc định, và
  bảy seed đã biết cũng phải còn đủ để sổ không lặng lẽ
  mất một họ. Họ ZZFAKE mới chỉ được chạy khi đã vào sổ
  đầy đủ: seed, cleanup, verify họ, phạm vi đếm của kiểm
  tra về không toàn bộ và tài liệu.
- **Giới hạn hình thức ghi thẳng:** preflight là kiểm tra
  hình thức mã nguồn, không phải trình phân tích T-SQL.
  Nó bỏ qua dòng chú thích nguyên dòng nhưng không phân
  tích chú thích cuối dòng hay chuỗi ký tự, nên từ khóa
  ghi nằm trong chú thích cuối dòng hoặc trong chuỗi sẽ
  bị từ chối oan theo hướng an toàn (chặn nhầm còn hơn
  lọt). Kiểm kê chỉ xét tệp SQL ở cấp thư mục fake-seed;
  tệp không phải SQL và thư mục con không được cổng điều
  phối gọi nên không thuộc phạm vi kiểm kê này. Cả hai
  giới hạn đều không mở đường ghi nào qua cổng điều
  phối, nhưng người sửa tệp sau này cần biết để không
  né preflight bằng cách viết lại cho qua.

Sổ hai mươi sáu tệp SQL đã biết: chín cleanup
`cleanup-zzfake-must-change.sql`,
`cleanup-demo-zzfake3036.sql`,
`cleanup-zzfake169-consult.sql`,
`cleanup-zzfake149-isroot-grant.sql`,
`cleanup-zzfake146-menu.sql`, `cleanup-zzfake142-root.sql`,
`cleanup-zzfake137-top.sql`, `cleanup-zzfake153.sql`,
`cleanup-zzfake139.sql`; mười verify
`verify-zzfake-must-change.sql`,
`verify-demo-zzfake3036.sql`, `verify-zzfake169-consult.sql`,
`verify-zzfake149-isroot-grant.sql`,
`verify-zzfake146-menu.sql`, `verify-zzfake142-root.sql`,
`verify-zzfake137-top.sql`, `verify-zzfake153.sql`,
`verify-zzfake139.sql` và `verify-zzfake-all-zero.sql`;
bảy seed `seed-demo-zzfake3036.sql`, `seed-zzfake139.sql`,
`seed-zzfake142-root.sql`, `seed-zzfake146-menu.sql`,
`seed-zzfake149-isroot-grant.sql`, `seed-zzfake153.sql` và
`seed-zzfake169-consult.sql`.

## Ba chế độ sau dot-3125

```bash
# Chạy khô mặc định (an toàn, không ghi): preflight rồi in kế hoạch
bash scripts/fake-seed/cleanup-zzfake-all.sh
# Verify chỉ đọc toàn bộ họ và kiểm tra về không
bash scripts/fake-seed/cleanup-zzfake-all.sh --verify
# Chỉ parent, sau demo và sao lưu: cleanup thật rồi verify
ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute
```

Chạy khô mặc định vẫn không cần `rs2-sql.sh` tồn tại, vì
không gọi cơ sở dữ liệu, nhưng nay nó cũng rà soát cả ba
khe hở trên: verify chứa lệnh ghi chữ thường, cleanup bị
gán lại cờ chạy khô, hay tệp fake-seed lạ đều làm chạy
khô thất bại thay vì in kế hoạch xanh giả. Cờ xác nhận
một mình không chạy thật, thừa đối số và đối số không rõ
vẫn bị từ chối như dot-3110, và cổng điều phối không bao
giờ gọi seed ở mọi chế độ.

## Checklist zero-ZZFAKE trước go-live

Chỉ go-live khi mọi mục dưới đây đạt. Mỗi lần chạy ghi lại
bằng chứng: thời gian máy chủ, người chạy, lệnh đã chạy,
chín cột tổng từng họ, `total_zzfake_left_must_be_0` và
verdict. Thiếu bằng chứng ghi lại thì coi như chưa đạt.

- [ ] Đã sao lưu cơ sở dữ liệu demo, tắt cờ môi trường demo
      và khóa lại mọi tài khoản giả trước khi chạy cleanup
      thật; ghi lại thời điểm sao lưu và người thực hiện.
- [ ] Chạy khô mặc định báo preflight đạt trên đúng bản mã
      sẽ chạy thật, gồm kiểm kê dot-3125: đủ chín cleanup,
      mười verify, bảy seed, không tệp SQL lạ ngoài sổ hai
      mươi sáu tệp, không lệnh gán lại `@DryRun`, verify
      chỉ đọc ở mọi dạng hoa thường. Preflight lỗi thì
      dừng, sửa mã và rà soát lại, không chạy tay từng
      cleanup để né cổng điều phối, không xóa tệp lạ cho
      qua mà chưa điều tra họ giả đó đã seed dòng nào chưa.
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
      `zzfake139_left_must_be_0`, `zzfake142_left_must_be_0`,
      `zzfake146_left_must_be_0`, `zzfake149_left_must_be_0`,
      `zzfake153_left_must_be_0`, `zzfake169_left_must_be_0`,
      `zzfake3036_left_must_be_0` và
      `zzfake_must_change_left_must_be_0` đều bằng không.
- [ ] `verify-zzfake-all-zero.sql` báo
      `total_zzfake_left_must_be_0` bằng không và verdict
      GO; ngoại lệ duy nhất là nhật ký kiểm toán `Sys_Log`,
      giữ dấu để truy vết.
- [ ] Hai phần cleanup tự động không xóa đã được parent xử
      lý tay theo snapshot: dòng `Sys_OrganizeAuthorize`
      người tạo mang dấu ZZFAKE ngoài phạm vi tổ chức đỉnh
      giả và dòng ủy quyền explicit của tổ chức demo trên
      ứng dụng 3/4 nếu buổi kiểm tra đã tạo; tuyệt đối
      không đụng dòng `*` của ứng dụng 1/2; xử lý xong chạy
      lại verify toàn bộ và ghi bằng chứng mới.
- [ ] Schema bảng nhà cung cấp giả họ 139/153 đã được thay
      bằng DDL thật của nhà cung cấp hoặc đã cleanup và
      kiểm tra trực tiếp lại; dữ liệu bệnh viện thật chỉ
      nhập sau khi checklist này đạt toàn bộ.
- [ ] Bằng chứng lần chạy verify cuối (thời gian máy chủ,
      người chạy, chín cột tổng, tổng toàn bộ, verdict GO)
      đã được lưu kèm hồ sơ go-live; không tuyên bố
      zero-ZZFAKE chỉ bằng khóa test tĩnh hay chương trình
      giả lập.

## Phân biệt chặn demo và chặn go-live

| Tình trạng | Chặn demo? | Chặn go-live? | Cách xử lý đúng |
|---|---|---|---|
| Dòng ZZFAKE trong sổ còn hiện diện, dấu nhìn thấy được, người giới thiệu nói rõ là dữ liệu giả | Không | Có, cho tới khi dọn sạch đếm về không | Giữ nguyên cho buổi demo, không cleanup sát giờ; dọn sau demo theo checklist trên |
| Preflight chạy khô thất bại (thiếu tệp, cờ khô sai, verify không còn chỉ đọc, gán lại `@DryRun`, tệp fake-seed lạ) | Có, tới khi mã được sửa và preflight đạt lại | Có | Đây là dấu hiệu bản mã dọn dẹp đã lệch khỏi sổ; sửa và rà soát lại, không né cổng điều phối |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Đây là trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Khóa dot-3125 dùng chương trình giả lập thay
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
