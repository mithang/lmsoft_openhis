# Rà soát sổ ZZFAKE và bổ sung cleanup chạy khô — web-base-hosp (dot-3098)

Phạm vi: chỉ portal đầu tiên `web-base-hosp`, cơ sở V2.2
`b91e525f7`. Slice dot-3098 rà toàn bộ sổ dữ liệu giả ZZFAKE
trong `docs/` và `scripts/fake-seed/`, bổ sung script cho phần
còn thiếu, và khóa test. Slice này **không chạy cleanup thật,
không chạy verify trên cơ sở dữ liệu, không ghi cơ sở dữ liệu,
không đăng nhập, không dựng bản nặng**; mọi lệnh ghi dưới đây
chỉ ghi ra cho parent chạy sau buổi demo và trước go-live.

Nguyên tắc không đổi: **dữ liệu giả mang dấu ZZFAKE nhìn thấy
được, không trình bày dữ liệu giả như dữ liệu thật, dữ liệu
thật của bệnh viện chỉ nhập khi triển khai thật, và toàn bộ
ZZFAKE phải dọn sạch, đếm về không trước go-live** (trừ nhật
ký kiểm toán `Sys_Log`, giữ dấu để truy vết).

## Quy trình sáu bước và phê duyệt của senior

1. **Planning (lập kế hoạch):** rà sổ hiện có —
   `docs/demo-gonogo-zzfake-dot3095.md` (sổ sáu chặng và tồn
   đọng họ 137/`ZZFAKE_TOP` chưa có script),
   `docs/demo-data-flow-dot3036.md` (đếm hiện trạng mười sáu
   màn), `docs/fake-seed-zzfake139.md` (họ 137 gồm
   `kf_sffl`/`kf_sfxm`/`xt_zyzh`/`Sys_Organize`), nhật ký seed
   vòng 137 ngoài repo (khóa và giá trị đầy đủ bốn dòng họ
   137), script seed/cleanup tổ chức cấp trên vòng 147 ngoài
   repo (`r147-slice1`, định danh và người tạo `ZZFAKE147`),
   và toàn bộ mười bảy script seed/verify/cleanup trong
   `scripts/fake-seed/` — trước khi viết script mới, không
   đoán trạng thái dữ liệu.
2. **Review (rà soát, senior tự phê duyệt):** senior phê duyệt
   ba quyết định. Một, họ 137 được script hóa theo đúng khóa
   cố định của nhật ký vòng 137, còn `ZZFAKE_TOP` xóa theo
   đúng marker vòng 147 truy được ngoài repo (định danh
   `14700000-0000-4000-8000-000000000001`, người tạo
   `ZZFAKE147`) và chỉ khi không còn tham chiếu — dòng trùng
   mã khác marker giữ lại báo parent rà tay, không xóa theo
   mã đơn lẻ. Hai, không sửa
   logic bảy script cleanup họ cũ đã khóa test; thay vào đó
   thêm cổng điều phối `cleanup-zzfake-all.sh` mặc định chạy
   khô cho toàn bộ, vì họ cũ không có cờ chạy khô nội bộ. Ba,
   không tự xóa dòng ủy quyền explicit của tổ chức demo trên
   ứng dụng 3/4 và không tự xóa `Sys_OrganizeAuthorize` mang
   dấu ZZFAKE: hai phần này đếm vào kiểm tra về không nhưng
   parent xử lý tay theo snapshot, đúng cảnh báo của nhật ký
   vòng 137 và `cleanup-zzfake142-root.sql`.
3. **Development (phát triển):** chỉ thêm bốn script trong
   `scripts/fake-seed/` (`cleanup-zzfake137-top.sql`,
   `verify-zzfake137-top.sql`, `verify-zzfake-all-zero.sql`,
   `cleanup-zzfake-all.sh`), tài liệu này và khóa test
   `tests/unit/dot3098-zzfake-cleanup-audit.test.ts`; không
   sửa nghiệp vụ, không sửa script họ cũ, không chạm portal
   khác, không đụng HO71.
4. **Testing (kiểm thử):** khóa test kiểm tra script mới mặc
   định chạy khô và trả về trước mọi lệnh xóa, verify chỉ đọc,
   cổng điều phối chạy khô thật sự in kế hoạch mà không gọi
   cơ sở dữ liệu và từ chối chạy thật khi thiếu cờ xác nhận,
   sổ đủ mọi họ và mọi script nhắc tới tồn tại thật.
5. **Review (rà soát lại):** đối chiếu sổ dưới đây với sổ sáu
   chặng dot-3095; hai tồn đọng của dot-3095 được truy vết ở
   mục riêng, phần còn chặn go-live ghi thẳng, không giấu.
6. **Publishing (phát hành):** commit cục bộ trên nhánh
   `dot-3098-zzfake-cleanup-audit`, chờ parent kiểm tra, hợp
   nhất và đẩy; slice không tự hợp nhất, không tự đẩy, không
   chuyển portal.

## Sổ ZZFAKE đầy đủ sau rà soát

| Họ | Nội dung giả | Seed | Verify chỉ đọc | Cleanup | Chạy khô mặc định |
|---|---|---|---|---|---|
| ZZFAKE137 | Phân loại/hạng mục phục hồi chức năng, chứng hậu đông y, tổ chức giả vòng 137 | Nhật ký vòng 137 ngoài repo, không có script seed trong repo | `verify-zzfake137-top.sql` (mới, dot-3098) | `cleanup-zzfake137-top.sql` (mới, dot-3098) | Có, `@DryRun = 1` |
| `ZZFAKE_TOP` | Tổ chức cấp trên giả vòng 147, người tạo `ZZFAKE147` | Script vòng 147 ngoài repo, không có trong repo | `verify-zzfake137-top.sql` (mới) | `cleanup-zzfake137-top.sql` (mới, guard ứng viên) | Có, `@DryRun = 1` |
| ZZFAKE139 | Bảng nhà cung cấp giả, dòng danh mục giả, cột `zt` phía Sett, nút con `ZZFAKE139C`, sentinel `139139139` | `seed-zzfake139.sql` | `verify-zzfake139.sql` | `cleanup-zzfake139.sql` | Qua cổng `cleanup-zzfake-all.sh` |
| ZZFAKE142 (`ZZFAKE_ROOT`) | Tài khoản gốc giả đang khóa, nhân viên, khoa/phòng mã `ZZFAKE`, chức danh mã `ZZFAKE` | `seed-zzfake142-root.sql` | `verify-zzfake142-root.sql` | `cleanup-zzfake142-root.sql` | Qua cổng điều phối |
| ZZFAKE146 | Hai tài khoản/vai trò `ZZFAKE_MENU_A/B` kiểm thử menu | `seed-zzfake146-menu.sql` | `verify-zzfake146-menu.sql` | `cleanup-zzfake146-menu.sql` | Qua cổng điều phối |
| ZZFAKE149 | Cấp quyền đảo ngược cho `ZZFAKE_ROOT` | `seed-zzfake149-isroot-grant.sql` | `verify-zzfake149-isroot-grant.sql` | `cleanup-zzfake149-isroot-grant.sql` | Qua cổng điều phối |
| ZZFAKE153 | Bổ sung đăng ký truy cập và đơn thuốc điện tử | `seed-zzfake153.sql` | `verify-zzfake153.sql` | `cleanup-zzfake153.sql` | Qua cổng điều phối |
| ZZFAKE169 | Hai chuyên gia hội chẩn giả `ZZFAKE169A/B` và phòng giả nếu đã tạo | `seed-zzfake169-consult.sql` | `verify-zzfake169-consult.sql` | `cleanup-zzfake169-consult.sql` | Qua cổng điều phối |
| ZZFAKE3036 | Vai trò demo `ZZFAKE3036_DEMO` | `seed-demo-zzfake3036.sql` | `verify-demo-zzfake3036.sql` | `cleanup-demo-zzfake3036.sql` | Có, `@DryRun = 1` |
| Must-change | Cờ bắt đổi mật khẩu trên tài khoản giả | Kiểm tra trực tiếp để lại cờ | `verify-zzfake-must-change.sql` | `cleanup-zzfake-must-change.sql` | Qua cổng điều phối |
| Toàn bộ | Mọi họ trên cộng bảng nhà cung cấp, Dzcf phía Sett, extended property dấu ZZFAKE | — | `verify-zzfake-all-zero.sql` (mới) | `cleanup-zzfake-all.sh` (mới) | Có, mặc định chỉ in kế hoạch |

## Hai tồn đọng dot-3095 đã truy vết

- **Họ ZZFAKE137 và `ZZFAKE_TOP` chưa có script:** đã bổ sung
  `cleanup-zzfake137-top.sql` (mặc định chạy khô) và
  `verify-zzfake137-top.sql` (chỉ đọc). Họ 137 xóa theo đúng
  khóa cố định của nhật ký vòng 137: `kf_sfxm`
  `13700000-0000-4000-8000-000000000002`, `kf_sffl`
  `13700000-0000-4000-8000-000000000001`, `xt_zyzh` khóa
  `zhId = 1` đúng tổ chức demo, `Sys_Organize`
  `13700000-0000-4000-8000-000000000003`, luôn kèm mã và
  người tạo `ZZFAKE137`. `ZZFAKE_TOP` đã truy được marker
  vòng 147 ngoài repo nên script xóa đúng định danh
  `14700000-0000-4000-8000-000000000001`, mã `ZZFAKE_TOP`,
  người tạo `ZZFAKE147`, kèm dòng `Sys_OrganizeAuthorize`
  trỏ vào tổ chức cấp trên giả với người tạo mang dấu ZZFAKE
  như script cleanup vòng 147 gốc, và chỉ khi không còn
  người dùng, khoa/phòng, nhân viên hay tổ chức con tham
  chiếu; dòng trùng mã khác marker script báo giữ lại và
  kiểm tra về không vẫn báo NO-GO cho tới khi parent rà tay.
  Không tuyên bố đã dọn được khi chưa chạy verify thật.
- **Khoa/phòng mã `ZZFAKE` chưa rõ họ:** đã truy vết, đây là
  họ 142 — `cleanup-zzfake142-root.sql` xóa đúng khoa/phòng
  định danh `14200000-0000-4000-8000-000000000005`, mã
  `ZZFAKE`, người tạo `ZZFAKE_ROOT`, cùng chức danh mã
  `ZZFAKE` của cùng họ. Không còn dòng khoa/phòng không rõ
  họ trong sổ; kiểm tra toàn bộ vẫn đếm `Sys_Department` và
  `Sys_Duty` mang dấu ZZFAKE để bắt dòng lạ ngoài sổ.

## Cổng điều phối chạy khô và thứ tự cleanup

`cleanup-zzfake-all.sh` không đối số hoặc `--dry-run` chỉ in
kế hoạch theo thứ tự và không gọi `rs2-sql.sh`, không ghi cơ
sở dữ liệu. `--verify` chỉ chạy verify chỉ đọc từng họ và
`verify-zzfake-all-zero.sql` cuối cùng. `--execute` là lệnh
ghi thật của parent sau buổi demo: bắt buộc cờ xác nhận
tường minh `ZZFAKE_CLEANUP_EXECUTE=1`, thiếu là từ chối;
hai script có `@DryRun` nội bộ được sao sang tệp tạm và đổi
đúng một dòng cờ sang chạy thật, bản gốc không bị sửa.

Thứ tự cleanup theo phụ thuộc: cờ must-change, vai trò demo
3036, chuyên gia 169, cấp quyền 149, menu 146, tài khoản gốc
142, tổ chức 137/`ZZFAKE_TOP` (sau khi người dùng, nhân viên
và khoa/phòng tham chiếu đã dọn), rồi 153 trước 139 vì họ
153 sửa miền giá trị trên dòng họ 139. Điều kiện trước khi
chạy thật: đã sao lưu cơ sở dữ liệu demo, tắt cờ môi trường
demo, khóa lại tài khoản giả, đọc đầu mỗi script xác nhận
phạm vi, và tuyệt đối không chạy sát giờ demo.

```bash
# Chạy khô mặc định (an toàn, không ghi): in kế hoạch
bash scripts/fake-seed/cleanup-zzfake-all.sh
# Verify chỉ đọc toàn bộ họ và kiểm tra về không
bash scripts/fake-seed/cleanup-zzfake-all.sh --verify
# Chỉ parent, sau demo và sao lưu: cleanup thật rồi verify
ZZFAKE_CLEANUP_EXECUTE=1 bash scripts/fake-seed/cleanup-zzfake-all.sh --execute
```

## Kiểm tra về không trước go-live

`verify-zzfake-all-zero.sql` chỉ đọc, đếm ZZFAKE trên mọi
bảng trong sổ: tổ chức, khoa/phòng, chức danh, nhân viên,
người dùng, vai trò, menu, các bảng liên kết và cấp quyền,
ủy quyền tổ chức của tổ chức giả, `kf_sfxm`/`kf_sffl`/
`xt_zyzh`, phòng hội chẩn, bảng nhà cung cấp giả khi tồn tại,
dòng Dzcf phía Sett, extended property mang dấu ZZFAKE,
sentinel `139139139` và cờ must-change trên tài khoản giả.
Loại trừ duy nhất là `Sys_Log`. Chỉ go-live khi tổng
`total_zzfake_left_must_be_0` bằng không và kết quả được ghi
lại; còn dòng ZZFAKE không rõ họ thì dừng go-live và điều
tra, không xóa tay không truy vết.

Hai phần đếm vào tổng nhưng cleanup tự động không xóa, parent
xử lý tay: dòng `Sys_OrganizeAuthorize` người tạo mang dấu
ZZFAKE (snapshot và khôi phục theo nút đã kiểm tra, theo
`cleanup-zzfake142-root.sql`) và dòng ủy quyền explicit của
tổ chức demo trên ứng dụng 3/4 nếu buổi kiểm tra A014 đã tạo
(khôi phục không dòng gốc là quyết định riêng; tuyệt đối
không đụng dòng `*` của ứng dụng 1/2).

## Tồn đọng trung thực còn lại

- Script mới chưa chạy trên cơ sở dữ liệu thật trong slice
  này: bằng chứng hiện có là khóa test tĩnh và cổng chạy khô
  in kế hoạch. Parent chạy `--verify` chỉ đọc trước demo để
  xác nhận số đếm thật, đặc biệt dòng `ZZFAKE_TOP` còn đúng
  marker vòng 147 và không còn tham chiếu hay không; nếu
  lệch marker, họ này vẫn chặn go-live cho tới khi rà tay
  xong.
- Schema bảng nhà cung cấp giả vẫn là suy từ thực thể và dịch
  vụ gốc, không phải DDL thật của nhà cung cấp; khi DDL thật
  về phải cleanup họ 139 và 153 rồi kiểm tra trực tiếp lại.
- Dòng giả phía Sett vẫn trong sổ dù Sett.API đang tắt theo
  lệnh một portal; verify toàn bộ đếm cả phía Sett.
- Tên dòng giả trong cơ sở dữ liệu có thể không có dấu tiếng
  Việt do cột mã hóa cũ; không tuyên bố các tên đó đạt chuẩn
  hiển thị có dấu.
- Chưa nghiệm thu với nhân viên bệnh viện thật và chưa có dữ
  liệu bệnh viện thật; không chuyển sang portal tiếp theo cho
  tới khi người dùng đồng ý.
