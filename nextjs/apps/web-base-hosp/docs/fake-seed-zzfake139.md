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
| `sys_kmglzb`/`sys_kmglmx` (Base) | vắng | tạo bảng + dấu + 1 dòng zb + 1 dòng mx kmdm ZZFAKE139, xmdm sentinel 139139139 (dot-2776 D2) |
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

## dot-2776 (vòng 141 slice1, respawn dot-2773 r140) — sửa D1/D2 giá trị seed

Audit r140 slice4 đối chiếu seed với flow thật tìm 2 defect **giá trị
seed**, không phải logic flow: validator/parser fail-closed đúng thiết
kế nên **không nới validator** để nuốt dữ liệu fake — sửa seed cho
khớp miền giá trị gốc (senior tự approve, mẫu HIS gốc:
`EnumAuthorizedPeriod` longtime=0/month=1/partyear=2/year=3, form/lưới
Registor gốc chỉ map 0–3; `SysItemsDetailRepo.GetXmandYp` so `sfxmId`
nguyên với `sys_kmglmx.xmdm`).

- **D1 A163 Registor:** seed `AuthorizedPeriod = 12` ngoài miền 0–3 →
  nhãn thời hạn trống ở lưới, mở Sửa select không có option 12 nên
  required/BFF 400 chặn sửa-lưu. Sửa INSERT thành `AuthorizedPeriod
  = 3` (Năm, nhãn phân biệt được khi web-check) + UPDATE scoped
  `RegCode=@mark AND OrganizeId=@org AND AuthorizedPeriod NOT IN
  (0,1,2,3)` sửa dòng đã seed trong demo DB.
- **D2 Project Mx:** seed `xmdm = 'ZZFAKE139'` không phải id nguyên
  dương sfxmId/ypId → GetXmandYp lỗi convert 245 toàn query ứng viên,
  `mxFromRows` ném MALFORMED, xóa Mx chắc chắn 400. Sửa thành sentinel
  nguyên dương int32 `139139139` (kỳ vọng không trùng sfxmId/ypId
  thật; dấu fake giữ ở kmdm + CreatorCode ZZFAKE139 + extended
  property bảng) + UPDATE scoped `kmdm=@mark AND xmdm=@mark AND
  OrganizeId=@org` đổi dòng cũ. Guard idempotent đổi theo sentinel.
- Cả 2 UPDATE chỉ chạm dòng ZZFAKE139 đúng org demo, nằm trong cùng
  transaction seed, chạy lại no-op. Cleanup không cần sửa: DELETE Mx
  lọc `kmdm=@mark AND CreatorCode=@mark` (không lọc xmdm) dọn được
  dòng sentinel; DELETE Registor không phụ thuộc period. Verify thêm
  cột AuthorizedLev/AuthorizedPeriod + assert đọc `period OK 0-3` /
  `xmdm OK nguyen duong` (vẫn chỉ SELECT).
- **Không defect:** A449 SysChargeClassification seed khớp entity/repo
  + schema/validator; Consult `Sys_StaffConsult` StaffId/zsCode
  ZZFAKE139 cố ý không gắn nhân viên thật nên dòng fake **không hiển
  thị** trong panel phòng khám — tác dụng duy nhất là bảng tồn tại gỡ
  502, residual thiết kế giữ nguyên, ghi-lưu consult ngoài phạm vi
  fake-flow không-ghi.
- Slice dot-2776 không tự chạy seed (DB ghi của parent/web-checker):
  parent merge → chạy seed đã sửa → verify thấy period=3,
  xmdm='139139139' → rebuild → web-check live desktop/mobile 4 flow
  mới xét promote "PASS (fake-flow, chờ vendor/production data thật)".
  Vendor DDL thật về: cleanup + live-check lại; sentinel 139139139
  phải biến mất cùng cleanup (đếm ZZFAKE139 = 0 trước go-live, kèm
  kiểm tra xmdm sentinel).

## dot-2795 (vòng 143 slice6) — Project A153–A157 + Consult fake-flow

Audit UI/BFF/seed: BFF Project/Consult đã fail-closed (dot-2467…
2700, 2568/2662/2688), seed gốc/Mx/StaffConsult khớp flow đọc
live r142. Lỗ thật còn lại phía ghi + seed con:

- **Consult ghi-lưu** báo thành công theo ack rồi reload, không
  verify phòng mới xuất hiện (expert trùng zsCode bị gốc
  `continue` lặng = 0 phòng mới vẫn success; normal tạo thiếu
  vẫn ack). Nay `consultWriteReflected` (tiền lệ Mx dot-2625):
  chụp rooms trước ghi, tải lại sau ghi, expert phải có ≥1
  zsId mới (≤ số đã tick), normal đúng zssl zsId mới, không
  mất phòng cũ; verify fail đóng panel (tránh tạo trùng
  normal) + báo lỗi trung thực, không notice thành công.
- **Project xóa dự án** báo "Xóa thành công!" trước khi tải lại
  catalog. Nay `projectDeleteReflected`: catalog tươi không
  còn kmdm mới báo thành công.
- **Seed nút con `ZZFAKE139C`** (`sjkmdm=ZZFAKE139`, xmlx=1,
  zt=1): trước đây chỉ nút gốc nên A154 ProjectTypeChildForm
  chưa có dòng fake để live-check; cùng 1 INSERT guard từng
  dòng (DB đã có gốc vẫn seed được con, khóa đếm cũ giữ
  nguyên), cleanup xóa gốc+con
  theo CreatorCode, verify assert `child OK`.

Promote đề xuất parent xét sau merge + chạy seed đã sửa +
rebuild + web-check live desktop/mobile (Project gốc/con/Mx
hiện ZZ, Consult panel + ghi đảo ngược ZZ nếu parent cho phép
ghi fake): **A153/A154/A155/A157 + Consult ghi-lưu PASS
(fake-flow, chờ vendor/production data thật)** — schema
sys_kmglzb/mx + Sys_StaffConsult vẫn là DDL suy từ entity,
vendor DDL thật về phải cleanup ZZFAKE139 (gồm nút con
ZZFAKE139C + sentinel xmdm 139139139) rồi live-check lại;
dòng StaffConsult fake cố ý không gắn nhân viên thật nên
không hiện trong panel (chỉ gỡ 502), ghi Consult thật vẫn
chờ production data/UAT.
