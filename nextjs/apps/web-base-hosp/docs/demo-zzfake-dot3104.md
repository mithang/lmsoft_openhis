# Rà soát cuối ZZFAKE: verify đếm về không, cleanup chạy khô mặc định — web-base-hosp (dot-3104)

Phạm vi: chỉ portal đầu tiên `web-base-hosp`, cơ sở V2.2
`599ccbdcf`. Slice dot-3104 rà lại toàn bộ `scripts/fake-seed/`
và tài liệu ZZFAKE sau dot-3095 (sổ sáu chặng) và dot-3098 (bổ
sung họ 137/`ZZFAKE_TOP`, cổng điều phối, kiểm tra về không toàn
bộ), đóng hai khoảng trống còn lại và khóa test. Slice này
**không chạy cơ sở dữ liệu thật, không đăng nhập, không ghi cơ
sở dữ liệu, không dựng bản Next.js hay staging**; mọi lệnh ghi
dưới đây chỉ ghi ra cho parent chạy sau buổi demo và trước
go-live.

Nguyên tắc không đổi: **dữ liệu giả mang dấu ZZFAKE nhìn thấy
được, không trình bày dữ liệu giả như dữ liệu thật, dữ liệu
thật của bệnh viện chỉ nhập khi triển khai thật, và toàn bộ
ZZFAKE phải dọn sạch, đếm về không trước go-live** (trừ nhật
ký kiểm toán `Sys_Log`, giữ dấu để truy vết).

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** rà sổ dot-3095, sổ dot-3098,
   tài liệu GO/NO-GO dot-3099 và toàn bộ hai mươi tám tệp trong
   `scripts/fake-seed/` (bảy seed, mười verify, chín cleanup,
   một cổng điều phối, một ghi chú vòng 147) trước khi sửa;
   không đoán trạng thái dữ liệu thật.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt
   hai quyết định. Một, mọi cleanup phải tự chạy khô mặc định
   ngay cả khi chạy trực tiếp từng tệp, không chỉ qua cổng
   điều phối: bảy cleanup họ cũ (must-change, 139, 142, 146,
   149, 153, 169) trước dot-3104 không có cờ `@DryRun` nội bộ
   nên chạy trực tiếp là ghi thật ngay — đây là rủi ro vận
   hành thật, phải đóng bằng guard `@DryRun = 1` trả về trước
   mọi lệnh ghi, giữ nguyên toàn bộ logic xóa phía sau. Hai,
   mọi verify từng họ phải có một cột tổng duy nhất dạng
   `*_left_must_be_0` để parent đọc một con số sau cleanup:
   trước dot-3104 sáu verify (3036, must-change, 139, 149,
   153, 169) chỉ có đếm từng bảng, còn 142/146 chỉ có cột
   `must_be_0` từng phần.
3. **Development (phát triển):** chỉ sửa `scripts/fake-seed/*`
   (thêm guard chạy khô, thêm cột tổng về không, cập nhật cổng
   điều phối để lật cờ cả chín cleanup khi parent chạy thật),
   tài liệu này và khóa test
   `tests/unit/dot3104-zzfake-verify-final.test.ts`; không sửa
   nghiệp vụ, không chạm portal khác, không đụng HO71.
4. **Testing (kiểm thử):** khóa test kiểm tra mọi seed có cặp
   verify/cleanup tồn tại thật, mọi cleanup mặc định
   `@DryRun = 1` và trả về trước lệnh ghi đầu tiên, mọi verify
   chỉ đọc và có cột tổng `*_left_must_be_0`, cổng điều phối
   chạy khô in kế hoạch mà không gọi cơ sở dữ liệu và từ chối
   chạy thật khi thiếu cờ xác nhận. Không chạy verify hay
   cleanup trên cơ sở dữ liệu thật trong slice này.
5. **Review (rà soát lại):** đối chiếu sổ dưới đây với sổ
   dot-3098; phân biệt rõ mục chặn demo và mục chỉ chặn
   go-live; tồn đọng ghi thẳng, không giấu. Lưu ý tài liệu
   dot-3099 còn ghi họ 137/`ZZFAKE_TOP` chưa có script — ghi
   chú đó đã lỗi thời từ dot-3098 và sổ dưới đây là bản hiện
   hành.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3104-zzfake-verify-final`, chờ parent kiểm tra, hợp
   nhất và đẩy; slice không tự hợp nhất, không tự đẩy, không
   chuyển portal.

## Sổ ZZFAKE đầy đủ sau rà soát cuối

| Họ | Seed | Verify chỉ đọc và cột tổng về không | Cleanup chạy khô mặc định |
|---|---|---|---|
| ZZFAKE137 + `ZZFAKE_TOP` | Nhật ký vòng 137 và script vòng 147 ngoài repo, không có seed trong repo | `verify-zzfake137-top.sql`, `zzfake137_top_left_must_be_0` | `cleanup-zzfake137-top.sql`, `@DryRun = 1` từ dot-3098 |
| ZZFAKE139 | `seed-zzfake139.sql` | `verify-zzfake139.sql`, `zzfake139_left_must_be_0` (mới, dot-3104) | `cleanup-zzfake139.sql`, `@DryRun = 1` (mới, dot-3104) |
| ZZFAKE142 (`ZZFAKE_ROOT`) | `seed-zzfake142-root.sql` | `verify-zzfake142-root.sql`, `zzfake142_left_must_be_0` (mới, dot-3104) | `cleanup-zzfake142-root.sql`, `@DryRun = 1` (mới, dot-3104) |
| ZZFAKE146 | `seed-zzfake146-menu.sql` | `verify-zzfake146-menu.sql`, `zzfake146_left_must_be_0` (mới, dot-3104) | `cleanup-zzfake146-menu.sql`, `@DryRun = 1` (mới, dot-3104) |
| ZZFAKE149 | `seed-zzfake149-isroot-grant.sql` | `verify-zzfake149-isroot-grant.sql`, `zzfake149_left_must_be_0` (mới, dot-3104) | `cleanup-zzfake149-isroot-grant.sql`, `@DryRun = 1` (mới, dot-3104) |
| ZZFAKE153 | `seed-zzfake153.sql` | `verify-zzfake153.sql`, `zzfake153_left_must_be_0` (mới, dot-3104) | `cleanup-zzfake153.sql`, `@DryRun = 1` (mới, dot-3104) |
| ZZFAKE169 | `seed-zzfake169-consult.sql` | `verify-zzfake169-consult.sql`, `zzfake169_left_must_be_0` (mới, dot-3104) | `cleanup-zzfake169-consult.sql`, `@DryRun = 1` (mới, dot-3104) |
| ZZFAKE3036 | `seed-demo-zzfake3036.sql` | `verify-demo-zzfake3036.sql`, `zzfake3036_left_must_be_0` (mới, dot-3104) | `cleanup-demo-zzfake3036.sql`, `@DryRun = 1` từ dot-3036 |
| Must-change | Không có seed; cờ do kiểm tra trực tiếp để lại trên tài khoản giả | `verify-zzfake-must-change.sql`, `zzfake_must_change_left_must_be_0` (mới, dot-3104) | `cleanup-zzfake-must-change.sql`, `@DryRun = 1` (mới, dot-3104) |
| Toàn bộ | — | `verify-zzfake-all-zero.sql`, `total_zzfake_left_must_be_0` | `cleanup-zzfake-all.sh`, mặc định chỉ in kế hoạch |

Hai dấu ZZFAKE ngoài sổ seed, đã rà và không tạo dòng cơ sở dữ
liệu qua `scripts/fake-seed/`: `ZZFAKE141` là tên gọi của cơ chế
operator giả ở tầng Next.js/BFF (tài liệu
`docs/isroot-fake-zzfake141.md`, không tạo người dùng cơ sở dữ
liệu), và `ZZFAKE_ROTATION_PROBE` là hằng số trong script thăm
dò xoay khóa ngoài phạm vi slice này. Nếu bất kỳ dòng nào mang
dấu ZZFAKE lọt vào cơ sở dữ liệu ngoài sổ, kiểm tra toàn bộ
`verify-zzfake-all-zero.sql` vẫn đếm theo mẫu `ZZFAKE%` trên các
bảng chính và báo NO-GO.

Cách guard chạy khô hoạt động: mỗi cleanup khai báo
`DECLARE @DryRun bit = 1` rồi `RETURN` trước mọi lệnh
`DELETE`/`UPDATE`/`DROP`/`ALTER`, chỉ in một dòng kế hoạch.
Chạy trực tiếp từng tệp vì vậy là an toàn, 0 ghi cơ sở dữ
liệu. Cổng `cleanup-zzfake-all.sh` không đối số hoặc
`--dry-run` chỉ in kế hoạch theo thứ tự phụ thuộc và không gọi
cơ sở dữ liệu; `--verify` chỉ chạy verify chỉ đọc từng họ và
kiểm tra toàn bộ cuối cùng; `--execute` là lệnh ghi thật của
parent sau buổi demo, bắt buộc cờ xác nhận tường minh
`ZZFAKE_CLEANUP_EXECUTE=1`, thiếu là từ chối, và cả chín
cleanup được sao sang tệp tạm rồi đổi đúng dòng
`@DryRun bit = 1` thành `0`, bản gốc không bị sửa.

```bash
# Chạy khô mặc định (an toàn, không ghi): in kế hoạch
bash scripts/fake-seed/cleanup-zzfake-all.sh
# Verify chỉ đọc toàn bộ họ và kiểm tra về không
bash scripts/fake-seed/cleanup-zzfake-all.sh --verify
# Chỉ parent, sau demo và sao lưu: cleanup thật rồi verify
ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute
```

## Checklist zero-ZZFAKE trước go-live

Chỉ go-live khi mọi mục dưới đây đạt và kết quả được ghi lại
kèm thời gian máy chủ của lần chạy verify cuối:

- [ ] Đã sao lưu cơ sở dữ liệu demo, tắt cờ môi trường demo và
      khóa lại mọi tài khoản giả trước khi chạy cleanup thật.
- [ ] Parent chạy `cleanup-zzfake-all.sh --execute` với cờ xác
      nhận tường minh, đúng thứ tự phụ thuộc, không chạy sát
      giờ demo và không chạy trên cơ sở dữ liệu production có
      dữ liệu thật chưa đối chiếu.
- [ ] Từng verify họ báo cột tổng về không: 
      `zzfake137_top_left_must_be_0`,
      `zzfake139_left_must_be_0`, `zzfake142_left_must_be_0`,
      `zzfake146_left_must_be_0`, `zzfake149_left_must_be_0`,
      `zzfake153_left_must_be_0`, `zzfake169_left_must_be_0`,
      `zzfake3036_left_must_be_0` và
      `zzfake_must_change_left_must_be_0` đều bằng không.
- [ ] `verify-zzfake-all-zero.sql` báo
      `total_zzfake_left_must_be_0` bằng không và verdict GO;
      ngoại lệ duy nhất là nhật ký kiểm toán `Sys_Log`.
- [ ] Hai phần cleanup tự động không xóa đã được parent xử lý
      tay theo snapshot: dòng `Sys_OrganizeAuthorize` người tạo
      mang dấu ZZFAKE (tính vào tổng họ 142 và tổng toàn bộ) và
      dòng ủy quyền explicit của tổ chức demo trên ứng dụng
      3/4 nếu buổi kiểm tra đã tạo; tuyệt đối không đụng dòng
      `*` của ứng dụng 1/2.
- [ ] Không còn dòng ZZFAKE không rõ họ: còn dòng lạ thì dừng
      go-live, điều tra và bổ sung sổ trước, không xóa tay
      không truy vết.
- [ ] Schema bảng nhà cung cấp giả họ 139/153 đã được thay bằng
      DDL thật của nhà cung cấp hoặc đã cleanup và kiểm tra
      trực tiếp lại; dữ liệu bệnh viện thật chỉ nhập sau khi
      checklist này đạt.

## Phân biệt chặn demo và chặn go-live

| Tình trạng | Chặn demo? | Chặn go-live? | Cách xử lý đúng |
|---|---|---|---|
| Dòng ZZFAKE trong sổ còn hiện diện, dấu nhìn thấy được, người giới thiệu nói rõ là dữ liệu giả | Không | Có, cho tới khi dọn sạch đếm về không | Giữ nguyên cho buổi demo, không cleanup sát giờ; dọn sau demo theo checklist trên |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Đây là trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Dòng `Sys_OrganizeAuthorize` mang dấu ZZFAKE chưa xử lý tay | Không, nếu đã nói rõ là giả | Có | Parent khôi phục theo snapshot nút đã kiểm tra, không xóa mù |
| Schema bảng nhà cung cấp giả chưa có DDL thật | Không, nếu nói rõ là dữ liệu giả minh họa | Có | Chờ DDL thật của nhà cung cấp, cleanup họ 139/153 rồi kiểm tra lại |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Tên dòng giả trong cơ sở dữ liệu không có dấu tiếng Việt do cột mã hóa cũ | Không, nếu nói rõ là dữ liệu giả | Có, nếu còn dòng giả | Không tuyên bố các tên đó đạt chuẩn hiển thị có dấu; dọn sạch trước go-live |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Guard chạy khô và cột tổng về không mới chỉ có bằng chứng
  khóa test tĩnh và cổng chạy khô in kế hoạch; slice này không
  chạy chúng trên cơ sở dữ liệu thật. Parent chạy `--verify`
  chỉ đọc trước demo để xác nhận số đếm thật khớp sổ, và chạy
  lại sau cleanup để chứng minh mọi cột tổng về không.
- Thứ tự cleanup và logic xóa từng họ giữ nguyên từ các vòng
  trước, dot-3104 chỉ thêm guard phía trước và cột tổng phía
  sau; nếu marker dòng giả trên cơ sở dữ liệu thật đã lệch khỏi
  sổ (ví dụ `ZZFAKE_TOP` khác marker vòng 147), script giữ lại
  báo KEEP và kiểm tra về không vẫn NO-GO cho tới khi parent
  rà tay xong.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt theo
  lệnh một portal; verify toàn bộ đếm cả phía Sett.
- Không chuyển sang portal tiếp theo cho tới khi người dùng
  đồng ý.
