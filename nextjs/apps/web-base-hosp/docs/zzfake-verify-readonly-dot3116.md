# Rà soát ZZFAKE chỉ đọc, preflight trước mọi lệnh gọi cơ sở dữ liệu, checklist zero-ZZFAKE — web-base-hosp (dot-3116)

Phạm vi: chỉ portal đầu tiên `web-base-hosp`, cơ sở V2.2
`d5aba8605`. Slice dot-3116 rà soát lại lớp an toàn ZZFAKE
sau dot-3095, dot-3098, dot-3104 và dot-3110, và đóng khe
hở còn lại ở cổng điều phối: lỗi cấu hình chỉ lộ ra giữa
chừng khi cleanup thật đã ghi một phần. Slice này **không
chạy cleanup hay verify trên cơ sở dữ liệu thật, không seed
mới, không đăng nhập, không ghi cơ sở dữ liệu**; lệnh chạy
thật dưới đây chỉ ghi ra cho parent chạy sau buổi demo và
trước go-live. Kiểm chứng `--execute` trong slice dùng
chương trình giả lập thay `rs2-sql.sh`, không chạm cơ sở dữ
liệu nào.

Nguyên tắc không đổi: **dữ liệu giả mang dấu ZZFAKE nhìn
thấy được, không trình bày dữ liệu giả như dữ liệu thật,
dữ liệu thật của bệnh viện chỉ nhập khi triển khai thật,
và toàn bộ ZZFAKE phải dọn sạch, đếm về không trước
go-live** (trừ nhật ký kiểm toán `Sys_Log`, giữ dấu để truy
vết).

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** rà sổ dot-3095, rà soát
   dot-3098, rà soát cuối dot-3104, khóa chỉ đọc dot-3110
   và toàn bộ hai mươi tám tệp trong `scripts/fake-seed/`;
   kiểm tra hai vòng sau dot-3110 (dot-3111, dot-3112)
   không sinh họ ZZFAKE hay seed mới nào ngoài sổ chín họ.
   Không đoán trạng thái dữ liệu thật, không seed mới.
2. **Review (rà soát, senior tự phê duyệt):** senior phê
   duyệt quyết định preflight toàn bộ trước lệnh gọi cơ sở
   dữ liệu đầu tiên. Trước dot-3116, cổng điều phối kiểm
   tra lật cờ từng cleanup ngay trước khi chạy cleanup đó:
   nếu cleanup cuối danh sách mất cờ khô, thiếu tệp verify,
   hoặc `rs2-sql.sh` không chạy được, lỗi chỉ lộ ra sau khi
   các cleanup trước đã ghi thật, để lại trạng thái dọn nửa
   vời khó đối chiếu. Ngoài ra nhánh dự phòng chạy cleanup
   không lật cờ (khi tên tệp không nằm trong danh sách lật
   cờ) là đường ghi không cần thiết. Cả hai bị loại bỏ:
   mọi điều kiện kiểm tra được đều phải đạt trước, và
   không cleanup nào chạy mà không qua lật cờ đã kiểm
   chứng.
3. **Development (phát triển):** chỉ sửa cổng điều phối
   `scripts/fake-seed/cleanup-zzfake-all.sh` (thêm
   preflight, chuẩn bị cả chín tệp tạm trước lệnh gọi đầu
   tiên, bỏ nhánh chạy không lật cờ), tài liệu này và khóa
   test `tests/unit/dot3116-zzfake-verify-readonly.test.ts`;
   không sửa logic xóa của từng họ, không sửa nghiệp vụ,
   không chạm portal khác, không đụng HO71.
4. **Testing (kiểm thử):** khóa test chạy cổng điều phối
   với chương trình giả lập thay `rs2-sql.sh` để chứng minh
   thứ tự và cờ của mười chín lệnh gọi mà không ghi cơ sở
   dữ liệu thật, phá hoại bản sao trong thư mục tạm (cờ khô
   bị lật sẵn ở cleanup cuối, verify bị chèn lệnh xóa,
   thiếu tệp verify, khai báo cờ trùng) và khẳng định mọi
   trường hợp đều bị từ chối với không lệnh gọi nào, đồng
   thời đối chiếu đối xứng bảng đích của cleanup với phạm
   vi đếm của kiểm tra về không toàn bộ.
5. **Review (rà soát lại):** đối chiếu checklist dưới đây
   với sổ dot-3104 và khóa dot-3110; phân biệt rõ mục chặn
   demo và mục chỉ chặn go-live; tồn đọng ghi thẳng.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3116-zzfake-verify`, chờ parent kiểm tra, hợp nhất
   và đẩy; slice không tự hợp nhất, không tự đẩy, không
   chuyển portal.

## Phát hiện rà soát dot-3116

- **Cleanup nửa vời do lỗi lộ giữa chừng (đã đóng):**
  trước dot-3116, `--execute` lật cờ và chạy từng cleanup
  theo vòng lặp, kiểm tra `grep` sau khi sao tệp tạm của
  chính cleanup đó. Cleanup thứ chín hỏng cờ, tệp verify
  thiếu, hay `rs2-sql.sh` mất quyền chạy đều chỉ phát hiện
  sau khi tám cleanup đầu đã ghi thật. Nay preflight kiểm
  tra đủ chín cleanup và mười verify, đúng một khai báo
  `DECLARE @DryRun bit = 1;` và không khai báo bằng không
  trong mỗi cleanup, cụm lật cờ duy nhất toàn tệp, verify
  chỉ đọc, và `rs2-sql.sh` chạy được, rồi chuẩn bị và kiểm
  chứng cả chín tệp tạm đã lật cờ, tất cả trước lệnh gọi
  cơ sở dữ liệu đầu tiên. Lỗi preflight bị từ chối với mã
  thoát hai và không lệnh gọi nào.
- **Nhánh chạy cleanup không lật cờ (đã đóng):** nhánh dự
  phòng cũ chạy thẳng tệp cleanup khi tên không nằm trong
  danh sách lật cờ. Nay tên ngoài danh sách là lỗi
  preflight, và vòng lặp cleanup chỉ chạy tệp tạm đã lật
  cờ, đã kiểm chứng đúng một khai báo bằng không và không
  còn cụm cờ khô.
- **Verify chỉ đọc được cổng điều phối kiểm lại (lớp thứ
  hai):** ngoài khóa test tĩnh dot-3110, preflight đọc lại
  từng verify ở mọi chế độ: dòng code không chứa lệnh ghi
  hay định nghĩa dữ liệu, không `SELECT ... INTO`, mọi
  `EXEC` là `sp_executesql` mang payload mở đầu `SELECT`
  kể cả khi payload nằm ở dòng kế tiếp. Verify bị sửa chèn
  lệnh xóa bị từ chối trước lệnh gọi đầu tiên, kể cả ở chế
  độ chạy khô mặc định.
- **Đối xứng cleanup và kiểm tra về không (đạt, khóa
  lại):** mọi bảng đích ghi của chín cleanup đều nằm trong
  phạm vi đếm của `verify-zzfake-all-zero.sql`, không
  cleanup nào chạm `Sys_Log`, và tổng
  `total_zzfake_left_must_be_0` cộng đủ mười lăm thành
  phần đếm, verdict GO chỉ khi tổng bằng không. Bảng
  `Sys_Module` được đếm dù không cleanup nào xóa module
  thật, để dòng module mang dấu giả nếu xuất hiện vẫn chặn
  go-live thay vì lọt qua.
- **Không họ ZZFAKE mới sau dot-3110:** dot-3111 và
  dot-3112 chỉ ghi tài liệu tồn đọng và ảnh dự phòng, nhắc
  sổ ZZFAKE hiện hữu, không seed dòng giả mới; sổ chín họ
  và mười verify giữ nguyên.

Danh mục preflight kiểm tra, theo đúng thứ tự phụ thuộc:
chín cleanup `cleanup-zzfake-must-change.sql`,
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
`verify-zzfake139.sql` và `verify-zzfake-all-zero.sql`.

## Ba chế độ sau dot-3116

```bash
# Chạy khô mặc định (an toàn, không ghi): preflight rồi in kế hoạch
bash scripts/fake-seed/cleanup-zzfake-all.sh
# Verify chỉ đọc toàn bộ họ và kiểm tra về không
bash scripts/fake-seed/cleanup-zzfake-all.sh --verify
# Chỉ parent, sau demo và sao lưu: cleanup thật rồi verify
ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute
```

Chạy khô mặc định vẫn không cần `rs2-sql.sh` tồn tại, vì
không gọi cơ sở dữ liệu, nhưng nay nó cũng là một lần rà
soát thật: thiếu tệp, cờ khô sai hay verify không còn chỉ
đọc đều làm chạy khô thất bại thay vì in kế hoạch xanh giả.
Cờ xác nhận một mình không chạy thật, thừa đối số và đối số
không rõ vẫn bị từ chối như dot-3110, và cổng điều phối
không bao giờ gọi seed ở mọi chế độ.

## Checklist zero-ZZFAKE trước go-live

Chỉ go-live khi mọi mục dưới đây đạt. Mỗi lần chạy ghi lại
bằng chứng: thời gian máy chủ, người chạy, lệnh đã chạy,
chín cột tổng từng họ, `total_zzfake_left_must_be_0` và
verdict. Thiếu bằng chứng ghi lại thì coi như chưa đạt.

- [ ] Đã sao lưu cơ sở dữ liệu demo, tắt cờ môi trường demo
      và khóa lại mọi tài khoản giả trước khi chạy cleanup
      thật; ghi lại thời điểm sao lưu và người thực hiện.
- [ ] Chạy khô mặc định báo preflight đạt (đủ chín cleanup,
      mười verify, cờ khô đúng, verify chỉ đọc) trên đúng
      bản mã sẽ chạy thật; preflight lỗi thì dừng, sửa mã
      và rà soát lại, không chạy tay từng cleanup để né
      cổng điều phối.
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
| Preflight chạy khô thất bại (thiếu tệp, cờ khô sai, verify không còn chỉ đọc) | Có, tới khi mã được sửa và preflight đạt lại | Có | Đây là dấu hiệu bản mã dọn dẹp đã lệch khỏi sổ; sửa và rà soát lại, không né cổng điều phối |
| Verify thấy dòng giả ngoài sổ hoặc dòng giả mất dấu nhìn thấy được | Có, NO-GO tới khi sổ cập nhật và thuộc câu nói rõ | Có | Cập nhật sổ kèm bằng chứng verify chỉ đọc; không giấu dòng giả khỏi người xem |
| Cleanup chạy khô mặc định chưa được parent chạy thật | Không | Có | Đây là trạng thái đúng trước demo; chỉ chạy thật sau demo và sao lưu |
| Cột tổng `*_left_must_be_0` của bất kỳ họ nào khác không sau cleanup | Không còn là vấn đề demo | Có, NO-GO | Điều tra từng dòng còn lại, xử lý tay phần ủy quyền theo snapshot, chạy lại verify |
| Nhật ký `Sys_Log` còn dấu ZZFAKE | Không | Không | Ngoại lệ duy nhất, giữ để truy vết kiểm toán |
| Chưa nghiệm thu với nhân viên bệnh viện thật, chưa có dữ liệu và bảng giá thật | Không chặn demo giới thiệu sản phẩm | Có | Nghiệm thu và nhập dữ liệu thật là điều kiện triển khai thật, không trình bày dữ liệu giả thay thế |

## Tồn đọng trung thực còn lại

- Khóa dot-3116 dùng chương trình giả lập thay
  `rs2-sql.sh`: nó chứng minh thứ tự, cờ và từ chối trước
  lệnh gọi, nhưng không chứng minh câu SQL chạy đúng trên
  cơ sở dữ liệu thật. Slice này không chạy verify hay
  cleanup thật, nên số đếm thật và verdict zero-ZZFAKE vẫn
  chờ parent chạy `--verify` trước demo và chạy lại sau
  cleanup thật.
- Preflight kiểm tra hình thức mã nguồn, không kiểm tra
  trạng thái dữ liệu: nếu dấu dòng giả trên cơ sở dữ liệu
  thật đã lệch khỏi sổ, kiểm tra về không vẫn NO-GO cho
  tới khi parent rà tay xong.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt
  theo lệnh một portal; verify toàn bộ đếm cả phía Sett.
- Không chuyển sang portal tiếp theo cho tới khi người
  dùng đồng ý.
