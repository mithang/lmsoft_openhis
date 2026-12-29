# Rà soát ZZFAKE chỉ đọc, bịt khe gán compound `@DryRun`, mã hóa UTF-16, kiểm kê đệ quy và lệnh không chỉ đọc, checklist zero-ZZFAKE — web-base-hosp (dot-3152)

Phạm vi: chỉ portal đầu tiên `web-base-hosp`, cơ sở V2.2
`d9570ea55`, nhánh `dot-3152-zzfake-verify`, cây làm việc
`wt-3152`. Slice này bịt các khe hở hình thức còn lại của
cổng điều phối `cleanup-zzfake-all.sh` sau dot-3095,
dot-3098, dot-3104, dot-3110, dot-3116, dot-3125,
dot-3133 và dot-3138: gán compound lật cờ khô, tệp
UTF-16 lọt qua quét byte, tệp SQL ẩn hay trong thư mục
con ngoài sổ, và các lệnh không ghi dòng nhưng không
phải chỉ đọc. Slice **không đăng nhập, không dựng bản,
không chạy cleanup hay verify trên cơ sở dữ liệu thật,
không seed mới, không ghi cơ sở dữ liệu**; kiểm chứng
`--execute` và `--verify` trong khóa test dùng chương
trình giả lập thay `rs2-sql.sh` trên bản sao tạm bị phá
hoại có chủ đích, không chạm cơ sở dữ liệu nào. Lệnh
chạy thật dưới đây chỉ ghi ra cho parent chạy sau buổi
demo và trước go-live.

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
   biệt hoa thường dot-3125, chuẩn hóa comment dot-3133,
   kỷ luật `EXEC` dot-3138 và toàn bộ hai mươi tám tệp
   trong `scripts/fake-seed/` (chín cleanup, mười verify,
   bảy seed, cổng điều phối và một ghi chú vá). Trước
   khi sửa, chứng minh từng khe hở trên bản sao tạm bằng
   chương trình giả lập ở cơ sở `d9570ea55`:
   `SET @DryRun -= 1;` và `SELECT @DryRun -= 1;` qua
   preflight chạy khô, tệp `.evil.sql` ẩn và
   `sub/evil.sql` trong thư mục con qua kiểm kê, tệp
   verify nguyên bản UTF-16 có BOM chứa `DELETE` qua
   verify với đủ mười lệnh gọi chương trình giả lập, và
   `DENY`, `DISABLE TRIGGER`, `WAITFOR`, gợi ý khóa
   `UPDLOCK` trong verify đều qua với mười lệnh gọi.
   Không đoán trạng thái dữ liệu thật, không seed mới,
   không họ ZZFAKE mới.
2. **Review (rà soát, senior tự phê duyệt):** senior phê
   duyệt bốn quyết định. Thứ nhất, mọi toán tử gán
   compound của T-SQL (`+=`, `-=`, `*=`, `/=`, `%=`,
   `&=`, `|=`, `^=`) áp lên `@DryRun`, trực tiếp hay
   trong danh sách compound sau dấu phẩy, đều là gán lại
   cờ khô và bị từ chối như gán thường; biến khác vẫn
   dùng compound bình thường. Thứ hai, hai mươi sáu tệp
   SQL trong sổ chỉ được là UTF-8 không BOM và không
   byte NUL: quét hình thức xét byte ASCII nên tệp
   UTF-16, nơi chữ cái cách nhau bằng NUL, phải bị từ
   chối thay vì được quét thiếu rồi cho qua, kể cả tệp
   seed dù cổng điều phối không bao giờ gọi seed. Thứ
   ba, kiểm kê xét đệ quy toàn bộ thư mục fake-seed gồm
   tệp ẩn, thư mục con và liên kết: mọi tệp mà tên chứa
   `.sql` phải là đúng một trong hai mươi sáu tệp cấp
   trên cùng đã biết, và tệp ẩn cấp trên cùng bị từ
   chối; tệp không phải SQL trong thư mục con không nằm
   trong kiểm kê này vì chương trình giả lập của khóa
   test đặt ở đó và cổng điều phối không bao giờ gọi
   chúng, giới hạn này ghi thẳng ở mục tồn đọng. Thứ
   tư, verify cấm thêm các lệnh không ghi dòng nhưng
   đổi quyền, đổi trigger, treo, đổi cấu hình, ghi nhật
   ký, đổi ngữ cảnh hay giữ khóa ghi.
3. **Development (phát triển):** chỉ sửa cổng điều phối
   `scripts/fake-seed/cleanup-zzfake-all.sh` (gán
   compound `@DryRun`, từ chối NUL và BOM ở cả hai mươi
   sáu tệp SQL, kiểm kê đệ quy, cấm lệnh không chỉ đọc
   ở verify và `WAITFOR` cùng `RECONFIGURE` ở cleanup),
   tài liệu này và khóa test
   `tests/unit/dot3152-zzfake-verify-readonly.test.ts`;
   không sửa logic xóa của từng họ, không sửa nghiệp
   vụ, không chạm portal khác, không đụng HO71.
4. **Testing (kiểm thử):** khóa test phá hoại bản sao
   trong thư mục tạm (gán compound trực tiếp, qua
   `SELECT` và trong danh sách compound, tệp SQL ẩn,
   trong thư mục con, đuôi kép `.sql.bak` và dạng liên
   kết, verify UTF-16 chứa `DELETE`, seed mang BOM,
   `DENY`, `DISABLE TRIGGER`, `ENABLE TRIGGER`,
   `WAITFOR`, `RECONFIGURE`, `RAISERROR`, `SETUSER`,
   gợi ý khóa ghi) và khẳng định mọi trường hợp đều bị
   từ chối ở preflight với không lệnh gọi nào tới chương
   trình giả lập; đồng thời khẳng định bản sao nguyên
   vẹn vẫn qua preflight, gán compound lên biến khác và
   `WITH (NOLOCK)` vẫn hợp lệ, chạy khô không cần
   `rs2-sql.sh`, và `--execute` giả lập vẫn đúng mười
   chín lệnh gọi theo thứ tự với cờ đã lật.
5. **Review (rà soát lại):** đối chiếu checklist dưới
   đây với sổ dot-3104 và khóa dot-3138; phân biệt rõ
   mục chặn demo và mục chỉ chặn go-live; tồn đọng ghi
   thẳng, không tuyên bố zero-ZZFAKE bằng khóa test
   tĩnh.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3152-zzfake-verify`, chờ parent kiểm tra, hợp
   nhất và đẩy; slice không tự hợp nhất, không tự đẩy,
   không chuyển portal.

## Phát hiện rà soát dot-3152

- **Gán compound lật cờ khô (đã đóng):** trước
  dot-3152, quét gán lại `@DryRun` chỉ bắt dạng
  `@DryRun =`, nên `SET @DryRun -= 1;` biến cờ khô từ
  một thành không và cleanup chạy trực tiếp tưởng là
  chạy khô lại ghi thật, còn `SELECT @DryRun += 1;`
  vô hiệu hóa `--execute` thành thành công giả. Cả hai
  đều qua preflight ở cơ sở. Nay mọi toán tử gán
  compound áp lên `@DryRun`, trực tiếp qua `SET` hay
  `SELECT` và trong danh sách compound sau dấu phẩy,
  đều bị từ chối trước mọi lệnh gọi cơ sở dữ liệu,
  trong khi gán compound lên biến khác vẫn hợp lệ.
- **Tệp UTF-16 lọt qua quét byte (đã đóng):** mọi quét
  preflight xét byte ASCII trên bản đã chuẩn hóa, nên
  tệp verify nguyên bản UTF-16 có BOM chứa `DELETE`
  không chứa chuỗi byte `DELETE` nào để quét bắt, trong
  khi `sqlcmd` đọc được tệp Unicode có BOM. Ở cơ sở,
  tệp như vậy qua verify với đủ mười lệnh gọi chương
  trình giả lập. Nay bước chuẩn hóa bằng `perl` từ chối
  mọi tệp trong hai mươi sáu tệp SQL của sổ có byte
  NUL hoặc BOM UTF-8, UTF-16 hay UTF-32; tệp trong sổ
  chỉ được là UTF-8 không BOM, đúng dạng hiện tại của
  toàn bộ hai mươi sáu tệp. Tệp seed cũng chịu kiểm tra
  mã hóa này dù cổng điều phối không bao giờ gọi seed,
  để một họ giả mã hóa lạ không nằm ngoài sổ.
- **Kiểm kê chỉ xét cấp trên cùng (đã đóng):** trước
  dot-3152, kiểm kê dùng glob cấp trên cùng nên tệp ẩn
  `.evil.sql`, tệp `sub/evil.sql` trong thư mục con,
  tệp đuôi kép `evil.sql.bak` và liên kết mang tên SQL
  đều không bị thấy, dù một họ ZZFAKE mới có thể nằm ở
  đó mà cleanup không dọn và kiểm tra về không không
  đếm. Nay kiểm kê đệ quy bằng `find` gồm tệp ẩn, thư
  mục con và liên kết: mọi tệp mà tên chứa `.sql` phải
  là đúng một trong hai mươi sáu tệp cấp trên cùng đã
  biết, và tệp ẩn cấp trên cùng bị từ chối bất kể đuôi.
  Thiếu `find` cũng là từ chối, như thiếu `perl`.
- **Lệnh không ghi dòng nhưng không chỉ đọc (đã
  đóng):** `DENY` đổi quyền như `GRANT` và `REVOKE`
  nhưng chưa bị cấm; `DISABLE TRIGGER` và
  `ENABLE TRIGGER` đổi trigger mà không cần `ALTER`;
  `WAITFOR` treo verify, `RECONFIGURE` đổi cấu hình máy
  chủ, `RAISERROR` kèm `WITH LOG` ghi nhật ký,
  `SETUSER` đổi ngữ cảnh, và gợi ý khóa `UPDLOCK`,
  `XLOCK`, `TABLOCKX`, `HOLDLOCK` giữ khóa ghi trên
  bảng thật. Tất cả đều qua verify ở cơ sở với mười
  lệnh gọi chương trình giả lập. Nay verify cấm toàn
  bộ các dạng trên, cleanup cấm thêm `WAITFOR` và
  `RECONFIGURE`, trong khi `WITH (NOLOCK)` mà verify
  hợp lệ đang dùng vẫn qua.
- **Giới hạn hình thức ghi thẳng:** preflight là kiểm
  tra hình thức mã nguồn, không phải trình phân tích
  T-SQL đầy đủ và không chứng minh mọi lệnh ghi trong
  cleanup đều nằm sau cổng `@DryRun`; một lệnh xóa
  thường thêm vào cuối cleanup vẫn là sửa logic xóa và
  phải bị bắt ở rà soát diff của parent, không phải ở
  preflight. Từ khóa nằm trong chuỗi vẫn bị từ chối oan
  theo hướng an toàn. Kiểm kê đệ quy chỉ xét tệp mà tên
  chứa `.sql` và tệp ẩn cấp trên cùng: tệp không phải
  SQL trong thư mục con, chẳng hạn chương trình giả lập
  của khóa test, không bị kiểm kê và cổng điều phối
  không bao giờ gọi chúng, nhưng một seed viết bằng
  ngôn ngữ khác đặt trong thư mục con vẫn phải bị bắt ở
  rà soát diff. Máy chạy cổng điều phối phải có `perl`
  và `find`.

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

## Ba chế độ sau dot-3152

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
hở trên: gán compound `@DryRun`, tệp SQL chứa byte NUL
hay BOM, tệp SQL ẩn, trong thư mục con, đuôi kép hay
dạng liên kết ngoài sổ, và lệnh không chỉ đọc trong
verify đều làm chạy khô thất bại thay vì in kế hoạch
xanh giả. Cờ xác nhận một mình không chạy thật, thừa đối
số và đối số không rõ vẫn bị từ chối như dot-3110, và
cổng điều phối không bao giờ gọi seed ở mọi chế độ.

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
      dot-3133, kỷ luật dot-3138 và bịt khe dot-3152: đủ
      chín cleanup, mười verify, bảy seed, không tệp
      SQL lạ ngoài sổ hai mươi sáu tệp kể cả tệp ẩn,
      trong thư mục con, đuôi kép và dạng liên kết,
      không tệp ẩn cấp trên cùng, cả hai mươi sáu tệp
      SQL là UTF-8 không BOM và không byte NUL, không
      lệnh gán lại `@DryRun` ở mọi dạng trực tiếp,
      compound, gán compound, comment chèn, `FETCH INTO`,
      tham số `OUTPUT` và dấu chấm phẩy trong chuỗi,
      verify chỉ đọc gồm không `SELECT INTO`,
      `FETCH INTO`, `OUTPUT INTO` đa dòng, không `EXEC`
      nào ngoài `sp_executesql` mang `SELECT` theo ba
      số đếm, không `DENY`, `DISABLE` hay
      `ENABLE TRIGGER`, `WAITFOR`, `RECONFIGURE`,
      `RAISERROR`, `SETUSER` và gợi ý khóa ghi, cleanup
      không `EXEC` nào ngoài `sp_executesql` và không
      `WAITFOR` hay `RECONFIGURE`, không lệnh quản trị
      và rowset ngoài, `USE` chỉ tới `NewtouchHIS_Base`,
      và máy chạy có `perl` cùng `find`. Preflight lỗi
      thì dừng, sửa mã và rà soát lại, không chạy tay
      từng cleanup để né cổng điều phối, không xóa tệp
      lạ cho qua mà chưa điều tra họ giả đó đã seed dòng
      nào chưa.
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
| Preflight chạy khô thất bại (thiếu tệp, cờ khô sai, gán compound `@DryRun`, tệp SQL chứa NUL hay BOM, tệp SQL ẩn, trong thư mục con, đuôi kép hay dạng liên kết ngoài sổ, verify không còn chỉ đọc gồm `DENY`, `DISABLE TRIGGER`, `WAITFOR`, gợi ý khóa ghi và `EXEC` ngoài `sp_executesql` mang `SELECT`, dấu chấm phẩy trong chuỗi che lệnh ghi, lệnh quản trị và rowset ngoài, `USE` lạc cơ sở dữ liệu, gán lại `@DryRun` mọi dạng, tệp fake-seed lạ, thiếu `perl` hay `find`) | Có, tới khi mã được sửa và preflight đạt lại | Có | Đây là dấu hiệu bản mã dọn dẹp đã lệch khỏi sổ; sửa và rà soát lại, không né cổng điều phối |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Đây là trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Khóa dot-3152 dùng chương trình giả lập thay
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
  Kiểm kê đệ quy chỉ thấy tệp mà tên chứa `.sql` và tệp
  ẩn cấp trên cùng trong thư mục fake-seed, không thấy
  seed viết bằng ngôn ngữ khác trong thư mục con hay
  seed chạy từ nơi khác.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt
  theo lệnh một portal; verify toàn bộ đếm cả phía
  Sett.
- Không chuyển sang portal tiếp theo cho tới khi người
  dùng đồng ý.
