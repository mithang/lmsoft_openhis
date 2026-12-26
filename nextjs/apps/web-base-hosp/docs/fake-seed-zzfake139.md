# FAKE-SEED ZZFAKE139 — vendor DDL / danh mục 0 dòng (vòng 139, dot-2766)

Base V2.2 `43f67a47e`. Căn cứ: `decisions-vn-group34.md` mục 7 (mọi
bảng/cột/tài khoản/dòng giả trong demo DB chứa dấu `ZZFAKE`, script seed
idempotent + script dọn + `SELECT` đếm ZZFAKE = 0 trước go-live
production; promote ghi "PASS (fake-flow, chờ vendor/production data
thật)") + seed log vòng 137
(`verify-r137-seed-fake-data-log.md`, ZZFAKE137: kf_sffl/kf_sfxm/xt_zyzh/
Sys_Organize — vòng này không đụng lại các dòng đó).

## Quy trình 6 bước + senior tự approve

1. **Planning:** rà entity/repo gốc của từng bảng vendor vắng + counts
   thật trên demo DB trước khi viết script (không đoán schema):
   `AccessAuthEntity`/`AccessAuthRepo` (xt_accessregistor, A163),
   `SysChargeClassificationEntity` (xt_sffl, A449),
   `SysItemsDetailRepo` (sys_kmglzb/sys_kmglmx, Project A153–A157 — thứ
   tự cột suy từ INSERT vị trí `InsertMl`/`InsertMx`, `zt` dạng số vì repo
   so `zt=1`), `SysStaffConsultEntity`/`SysStaffConsultRepo`
   (Sys_StaffConsult, panel phòng khám; xt_zs đã có 29 dòng org demo),
   `AccesscenterEntity` (xt_accesscenter),
   `SysMedicineElectronicPrescriptionDmnService` (Dzcf_CFYP_output ở
   NewtouchHIS_Sett lọc `zt like @zt` nhưng bảng demo thiếu cột zt,
   0 dòng; Dzcf_D001–D003 đã có zt, không đụng).
2. **Review (senior tự approve):** tên bảng/cột vendor phải giữ đúng tên
   gốc thì flow gốc mới đọc được, nên dấu ZZFAKE139 nằm ở (a) mã/tên/
   CreatorCode của dòng, (b) extended property `ZZFAKE139` trên
   bảng/cột tạo mới — cleanup chỉ drop đối tượng còn dấu này và không
   còn dòng thật. Không seed `Sys_GlobalConfig` (0 dòng nhưng khóa
   config lạ có thể đổi hành vi). Không gắn StaffConsult vào nhân viên
   thật (StaffId giả) để không đổi checkstate của người thật. Không tạo
   tài khoản trong slice này (xem residual IsRoot dưới).
3. **Development:** `scripts/fake-seed/seed-zzfake139.sql` (idempotent,
   1 transaction xuyên Base+Sett, guard org demo DY, counts trước/sau),
   `cleanup-zzfake139.sql` (đảo ngược, guard drop), 
   `verify-zzfake139.sql` (SELECT mô phỏng đúng query gốc từng flow).
4. **Testing:** lock test
   `tests/unit/dot2766-basehosp-review139-fake-seed-lock.test.ts` khóa
   script (dấu ZZFAKE139, idempotent guard, transaction, không
   UPDATE/DELETE dòng thật, không đụng Sys_User/mật khẩu, cleanup guard
   drop) + chạy seed thật trên demo DB + verify SELECT + chạy seed lần 2
   chứng minh idempotent (counts không đổi). Không chạy cleanup trên
   demo sau seed (web-checker vòng sau cần dữ liệu); cleanup đã rà tĩnh
   + khóa test, parent chạy khi gỡ seed.
5. **Review:** đối chiếu counts trước/sau, verify từng flow trả đúng
   1 dòng ZZFAKE139, residual ghi thẳng dưới đây; không tự promote.
6. **Publishing:** parent merge + web-check live desktop/mobile vòng sau
   (A163/A449/Project/Consult/Dzcf/X-36) mới xét promote fake-flow.

## Phạm vi seed

| Đối tượng | Trước | Seed ZZFAKE139 |
|---|---|---|
| `xt_accessregistor` (Base) | vắng | tạo bảng + dấu + 1 dòng RegCode ZZFAKE139 org demo |
| `xt_sffl` (Base) | vắng | tạo bảng + dấu + 1 dòng flCode ZZFAKE139 |
| `sys_kmglzb`/`sys_kmglmx` (Base) | vắng | tạo bảng + dấu + 1 dòng zb + 1 dòng mx kmdm/xmdm ZZFAKE139 |
| `Sys_StaffConsult` (Base) | vắng | tạo bảng + dấu + 1 dòng StaffId/zsCode ZZFAKE139 |
| `xt_accesscenter` (Base) | vắng | tạo bảng + dấu + 1 dòng ZZFAKE139 |
| `Dzcf_CFYP_output` (Sett) | 0 dòng, thiếu zt | thêm cột zt varchar(10) + dấu trên cột + 1 dòng ZZFAKE139 zt='1' |
| `xt_ssm`, `Gzyb_CodeContrast`, `Sys_StaffSignature` | 0 dòng | mỗi bảng 1 dòng ZZFAKE139 |
| `Sys_GlobalConfig` | 0 dòng | KHÔNG seed (config semantics) |

Org demo `6d5752a7-234a-403e-aa1c-df8b45d3469f` (DY) như vòng 137.
Id cố định họ `13900000-0000-4000-8000-…` cho dòng Id chuỗi.

## Residual trung thực

- **IsRoot (A111/A113):** `IsRoot=true` hiện không còn đường DB nào cấp
  được — backdoor root đã bị xóa ở giai đoạn 7-fix
  (`SysUserVDmnService.BuildLoginStatusOpr` chỉ đặt `IsAdministrator`
  cho account `admin` và `IsHospAdministrator` theo role
  HospAdministrator; IsRoot mặc định false). Tài khoản fake dù tạo cũng
  không mở được panel root-only của ModuleButton; slice này không tạo
  tài khoản/mật khẩu. Muốn live-check A111/A113 cần quyết định tiêu chí
  riêng (vd map bộ ba admin sang panel, hoặc cấp IsRoot tường minh trong
  code) — thuộc parent/nhóm 4, không tự quyết ở seed.
- Schema bảng vendor là suy từ entity/repo, không phải DDL vendor thật:
  khi vendor DDL về, cleanup (chỉ xóa dòng ZZFAKE139, giữ bảng có dòng
  thật) rồi chạy lại live-check; lệch schema thì mở lại PARTIAL theo
  mục 7.
- Seed chỉ chứng minh flow đọc qua SELECT mô phỏng query gốc; promote
  vẫn cần live web-check desktop+mobile sau merge/rebuild.
- Trước go-live production: chạy cleanup + verify đếm ZZFAKE139 = 0
  (kể cả ZZFAKE137 vòng 137 theo log của vòng đó).
