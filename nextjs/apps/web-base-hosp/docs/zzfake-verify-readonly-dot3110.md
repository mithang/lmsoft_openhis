# Verify ZZFAKE chỉ đọc, cleanup chạy khô mặc định, checklist zero-ZZFAKE — web-base-hosp (dot-3110)

Phạm vi: chỉ portal đầu tiên `web-base-hosp`, cơ sở V2.2
`4f1ae90da`. Slice dot-3110 hoàn thiện lớp khóa an toàn quanh
sổ ZZFAKE đã có ở dot-3095, dot-3098 và dot-3104: verify chỉ
đọc được khóa cả ở câu SQL động, cleanup chạy khô mặc định ở
mọi đường gọi, và checklist zero-ZZFAKE trước go-live có đủ
trường bằng chứng để parent ghi lại. Slice này **không chạy
cleanup trên cơ sở dữ liệu thật, không seed mới, không đăng
nhập, không ghi cơ sở dữ liệu**; mọi lệnh ghi dưới đây chỉ ghi
ra cho parent chạy sau buổi demo và trước go-live.

Nguyên tắc không đổi: **dữ liệu giả mang dấu ZZFAKE nhìn thấy
được, không trình bày dữ liệu giả như dữ liệu thật, dữ liệu
thật của bệnh viện chỉ nhập khi triển khai thật, và toàn bộ
ZZFAKE phải dọn sạch, đếm về không trước go-live** (trừ nhật
ký kiểm toán `Sys_Log`, giữ dấu để truy vết).

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** rà sổ dot-3095, rà soát
   dot-3098, rà soát cuối dot-3104 và toàn bộ hai mươi tám tệp
   trong `scripts/fake-seed/` (bảy seed, mười verify, chín
   cleanup, một cổng điều phối, một ghi chú vòng 147) trước
   khi sửa; không đoán trạng thái dữ liệu thật, không seed mới.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt
   hai quyết định. Một, verify chỉ đọc phải đúng cả với SQL
   động: ba verify dùng `sp_executesql` (must-change, demo
   3036, all-zero) chỉ được phép mang câu `SELECT` trong chuỗi
   động, không gọi thủ tục khác, không `SELECT ... INTO`,
   không tạo hay sửa đối tượng. Hai, cổng điều phối chỉ nhận
   không hoặc một đối số: trước dot-3110, gọi
   `--execute extra` kèm cờ xác nhận vẫn chạy thật vì đối số
   thừa bị bỏ qua lặng lẽ — đối số mơ hồ không bao giờ được
   hiểu thành chạy thật, nên thừa đối số bị từ chối trước mọi
   lệnh gọi cơ sở dữ liệu.
3. **Development (phát triển):** chỉ sửa cổng điều phối
   `scripts/fake-seed/cleanup-zzfake-all.sh` (thêm guard số
   đối số), tài liệu này và khóa test
   `tests/unit/dot3110-zzfake-verify-readonly.test.ts`; không
   sửa logic xóa của từng họ, không sửa nghiệp vụ, không chạm
   portal khác, không đụng HO71.
4. **Testing (kiểm thử):** khóa test kiểm tra mọi verify chỉ
   đọc kể cả payload SQL động, mọi cleanup có đúng một dòng
   `@DryRun bit = 1` và trả về trước lệnh ghi hay lệnh thực thi
   đầu tiên, cổng điều phối chạy khô mặc định kể cả khi cờ xác
   nhận đã bật mà không có `--execute`, và từ chối chạy thật
   khi thiếu cờ, khi thừa đối số hoặc khi đối số không rõ.
   Không chạy verify hay cleanup trên cơ sở dữ liệu thật trong
   slice này, không đăng nhập.
5. **Review (rà soát lại):** đối chiếu checklist dưới đây với
   sổ dot-3104; phân biệt rõ mục chặn demo và mục chỉ chặn
   go-live; tồn đọng ghi thẳng, không giấu.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3110-zzfake-verify-readonly`, chờ parent kiểm tra, hợp
   nhất và đẩy; slice không tự hợp nhất, không tự đẩy, không
   chuyển portal.

## Verify chỉ đọc: mười verify, khóa cả SQL động

Mười verify trong `scripts/fake-seed/` đều chỉ đọc: chín
verify từng họ (`verify-zzfake137-top.sql`,
`verify-zzfake139.sql`, `verify-zzfake142-root.sql`,
`verify-zzfake146-menu.sql`,
`verify-zzfake149-isroot-grant.sql`, `verify-zzfake153.sql`,
`verify-zzfake169-consult.sql`, `verify-demo-zzfake3036.sql`,
`verify-zzfake-must-change.sql`) và kiểm tra toàn bộ
`verify-zzfake-all-zero.sql`. Khóa dot-3110 khẳng định trên
mã SQL thật (đã bỏ comment giải thích):

- Không lệnh ghi hay lệnh định nghĩa dữ liệu nào xuất hiện:
  không `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`,
  `CREATE`, `TRUNCATE`, `MERGE`, `GRANT`, `REVOKE`,
  `BACKUP`, `RESTORE` hay `DBCC`, và không `SELECT ... INTO`
  tạo bảng mới.
- Mọi `EXEC` đều là `sp_executesql` và chuỗi động luôn bắt
  đầu bằng `SELECT`: SQL động chỉ để đếm khi bảng hay cột nhà
  cung cấp có thể vắng mặt, không phải đường vòng để ghi.
- Mỗi verify từng họ có đúng cột tổng về không của họ:
  `zzfake137_top_left_must_be_0`, `zzfake139_left_must_be_0`,
  `zzfake142_left_must_be_0`, `zzfake146_left_must_be_0`,
  `zzfake149_left_must_be_0`, `zzfake153_left_must_be_0`,
  `zzfake169_left_must_be_0`, `zzfake3036_left_must_be_0`,
  `zzfake_must_change_left_must_be_0`; kiểm tra toàn bộ báo
  `total_zzfake_left_must_be_0` kèm verdict GO hoặc NO-GO,
  ngoại lệ duy nhất là `Sys_Log`.

Chạy verify chỉ đọc là an toàn trước demo để đối chiếu số đếm
thật với sổ, nhưng slice này không chạy: parent chạy
`bash scripts/fake-seed/cleanup-zzfake-all.sh --verify` khi
cần bằng chứng số đếm thật.

## Cleanup chạy khô mặc định ở mọi đường gọi

Ba lớp chạy khô độc lập, lớp nào cũng cho 0 ghi cơ sở dữ liệu:

1. **Cổng điều phối không đối số hoặc `--dry-run`** chỉ in kế
   hoạch theo thứ tự phụ thuộc, không gọi `rs2-sql.sh`.
2. **Mỗi cleanup tự chạy khô**: cả chín cleanup
   (`cleanup-zzfake-must-change.sql`,
   `cleanup-demo-zzfake3036.sql`,
   `cleanup-zzfake169-consult.sql`,
   `cleanup-zzfake149-isroot-grant.sql`,
   `cleanup-zzfake146-menu.sql`, `cleanup-zzfake142-root.sql`,
   `cleanup-zzfake137-top.sql`, `cleanup-zzfake153.sql`,
   `cleanup-zzfake139.sql`) khai báo đúng một dòng
   `DECLARE @DryRun bit = 1` và `RETURN` trước lệnh ghi hay
   lệnh thực thi đầu tiên, nên chạy trực tiếp từng tệp cũng
   chỉ in kế hoạch. Đúng một dòng cờ cũng bảo đảm khi parent
   chạy thật, cổng điều phối sao tệp tạm và lật đúng dòng đó
   thành `@DryRun bit = 0`, bản gốc không bị sửa, không còn
   cờ khô thứ hai sót lại làm cleanup chạy nửa vời.
3. **Cờ xác nhận một mình không chạy thật**:
   `ZZFAKE_CLEANUP_EXECUTE=1` mà không có `--execute` vẫn là
   chạy khô mặc định; `--execute` thiếu cờ bị từ chối; thừa
   đối số như `--execute extra` hay `--dry-run --execute` bị
   từ chối kể cả khi cờ đã bật (mới, dot-3110); đối số không
   rõ cũng bị từ chối. Mọi từ chối đều xảy ra trước lệnh gọi
   cơ sở dữ liệu đầu tiên. Cổng điều phối không bao giờ gọi
   seed: không seed mới trong mọi chế độ.

```bash
# Chạy khô mặc định (an toàn, không ghi): in kế hoạch
bash scripts/fake-seed/cleanup-zzfake-all.sh
# Verify chỉ đọc toàn bộ họ và kiểm tra về không
bash scripts/fake-seed/cleanup-zzfake-all.sh --verify
# Chỉ parent, sau demo và sao lưu: cleanup thật rồi verify
ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute
```

## Checklist zero-ZZFAKE trước go-live

Chỉ go-live khi mọi mục dưới đây đạt. Mỗi lần chạy ghi lại
bằng chứng: thời gian máy chủ, người chạy, lệnh đã chạy, chín
cột tổng từng họ, `total_zzfake_left_must_be_0` và verdict.
Thiếu bằng chứng ghi lại thì coi như chưa đạt.

- [ ] Đã sao lưu cơ sở dữ liệu demo, tắt cờ môi trường demo và
      khóa lại mọi tài khoản giả trước khi chạy cleanup thật;
      ghi lại thời điểm sao lưu và người thực hiện.
- [ ] Đã chạy verify chỉ đọc trước cleanup và số đếm khớp sổ
      dot-3104; còn dòng ZZFAKE không rõ họ thì dừng go-live,
      điều tra và bổ sung sổ trước, không xóa tay không truy
      vết.
- [ ] Parent chạy đúng một lệnh
      `ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute`,
      không thêm đối số, không chạy sát giờ demo và không chạy
      trên cơ sở dữ liệu production có dữ liệu thật chưa đối
      chiếu.
- [ ] Từng verify họ báo cột tổng về không:
      `zzfake137_top_left_must_be_0`,
      `zzfake139_left_must_be_0`, `zzfake142_left_must_be_0`,
      `zzfake146_left_must_be_0`, `zzfake149_left_must_be_0`,
      `zzfake153_left_must_be_0`, `zzfake169_left_must_be_0`,
      `zzfake3036_left_must_be_0` và
      `zzfake_must_change_left_must_be_0` đều bằng không.
- [ ] `verify-zzfake-all-zero.sql` báo
      `total_zzfake_left_must_be_0` bằng không và verdict GO;
      ngoại lệ duy nhất là nhật ký kiểm toán `Sys_Log`, giữ
      dấu để truy vết.
- [ ] Hai phần cleanup tự động không xóa đã được parent xử lý
      tay theo snapshot: dòng `Sys_OrganizeAuthorize` người
      tạo mang dấu ZZFAKE và dòng ủy quyền explicit của tổ
      chức demo trên ứng dụng 3/4 nếu buổi kiểm tra đã tạo;
      tuyệt đối không đụng dòng `*` của ứng dụng 1/2; xử lý
      xong chạy lại verify toàn bộ và ghi bằng chứng mới.
- [ ] Schema bảng nhà cung cấp giả họ 139/153 đã được thay
      bằng DDL thật của nhà cung cấp hoặc đã cleanup và kiểm
      tra trực tiếp lại; dữ liệu bệnh viện thật chỉ nhập sau
      khi checklist này đạt toàn bộ.
- [ ] Bằng chứng lần chạy verify cuối (thời gian máy chủ,
      người chạy, chín cột tổng, tổng toàn bộ, verdict GO) đã
      được lưu kèm hồ sơ go-live; không tuyên bố zero-ZZFAKE
      chỉ bằng khóa test tĩnh.

## Phân biệt chặn demo và chặn go-live

| Tình trạng | Chặn demo? | Chặn go-live? | Cách xử lý đúng |
|---|---|---|---|
| Dòng ZZFAKE trong sổ còn hiện diện, dấu nhìn thấy được, người giới thiệu nói rõ là dữ liệu giả | Không | Có, cho tới khi dọn sạch đếm về không | Giữ nguyên cho buổi demo, không cleanup sát giờ; dọn sau demo theo checklist trên |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Đây là trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Khóa dot-3110 là bằng chứng tĩnh và chạy cổng khô in kế
  hoạch; slice này không chạy verify hay cleanup trên cơ sở
  dữ liệu thật, nên số đếm thật và verdict zero-ZZFAKE vẫn
  chờ parent chạy `--verify` trước demo và chạy lại sau
  cleanup thật.
- Thứ tự cleanup và logic xóa từng họ giữ nguyên từ các vòng
  trước; nếu marker dòng giả trên cơ sở dữ liệu thật đã lệch
  khỏi sổ, kiểm tra về không vẫn NO-GO cho tới khi parent rà
  tay xong.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt theo
  lệnh một portal; verify toàn bộ đếm cả phía Sett.
- Không chuyển sang portal tiếp theo cho tới khi người dùng
  đồng ý.
