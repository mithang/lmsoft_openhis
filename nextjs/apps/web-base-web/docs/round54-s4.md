# Vòng 54 S4 — typed fail-closed bốn lưới danh mục (web-base-web)

Nền: V2.2 `2aba93792`, nhánh `dot-r54-baseweb-s4`, worktree
`~/workspace/wt-r54-s4`. Phạm vi duy nhất: payload BFF/API còn
lỏng trong `src/lib` (không Shell/globals), thêm guard + test,
giữ `[]`/`0`/`null` thật. Không merge/push, không chạm HO71.

## Planning

Rà grep họ còn lỏng: action kind `paged` mới typed 7/25 (cách
dùng thuốc vòng 40 + sáu lưới từ điển vòng 53 S5), còn lại qua
`BasePagedSchema` record lỏng — chỉ kiểm dòng là đối tượng nên
dòng `{}`/sai kiểu/thiếu trường, trùng khóa chính/mã và mảng
thưa có lỗ đều qua thành lưới giả. Chọn bốn lưới còn lại trong
vùng Catalog của `BaseController` mà form `row` của chính chúng
đã typed (phẫu thuật dot-2375; chứng hậu Đông y/chẩn đoán/cấu
hình toàn cục dot-2377), cùng mẫu vòng 53 S5:

- `SysTCMSyndrome_GetGridJson` (chứng hậu Đông y)
- `SysDiagnosis_GetGridJson` (chẩn đoán)
- `SysDiagnosis_SurgeryGetGridJson` (phẫu thuật)
- `SysGlobalConfig_GetGridJson` (cấu hình toàn cục)

## Review (spec gốc, đối chiếu trực tiếp mã .NET)

`Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs`
+ repo tương ứng:

- Chứng hậu/chẩn đoán: luôn `Paged(...)` hoặc `EmptyPaged(...)`
  nên mảng trần là lệch spec; repo `QueryWithPage` lọc
  `OrganizeId = '*'` hoặc `OrganizeId = @orgId` nên `OrganizeId`
  mỗi dòng không trắng (null/trắng không bao giờ khớp điều kiện
  gốc); không lọc `zt` nên `zt` `'0'`/null thật giữ nguyên.
  Khóa chính `zhId`/`zdId` int identity dương. Repo ghi chặn
  trùng mã trong phạm vi cơ sở/`'*'` nên trùng mã không trắng
  trong một lưới (`'*'` + một cơ sở) là lệch spec.
- Phẫu thuật: luôn `Paged(SurgeryGetGridJson(...))`, `select *`
  không lọc `zt`; `id` khóa chính int không identity (`0` giữ
  như form), `ssjb` int non-nullable (`0` giữ), `zt` bool
  non-nullable; repo ghi chặn trùng `ssm` toàn cục.
- Cấu hình toàn cục: `GetList` trả `IList<entity>` mảng trần,
  không lọc `zt` (đối tượng phân trang là lệch spec, `zt`
  `'0'`/null giữ); `Id` khóa chính chuỗi không trắng; repo ghi
  chặn trùng `Code` toàn cục.
- Trường còn lại cùng spec form: chuỗi null/trắng thật,
  `CreateTime` không trắng, `LastModifyTime`/`px` nullable
  (`px` `0` giữ), mọi trường luôn có mặt, trường lạ passthrough.
  Trùng khóa chính/mã so bỏ khoảng trắng bao + không phân biệt
  hoa-thường theo SQL Server như vòng 53; mã null/trắng lặp lại
  vẫn qua (không phải mã thật).

Senior tự phê duyệt: siết đúng spec gốc, không siết enum `zt`,
không chốt trùng tên; `[]` rỗng thật, trang vượt cuối (rows
rỗng, records > 0), `0`/`null` thật và trường lạ giữ nguyên.

## Development

`src/lib/base-api.ts`: thêm factory `catalogGridRowsSchema`
(kiểm mảng thưa có lỗ, trùng khóa chính/mã), bốn schema dòng
`SysTCMSyndromeGridRowsSchema`, `SysDiagnosisGridRowsSchema`,
`SurgeryGridRowsSchema`, `SysGlobalConfigGridRowsSchema`, bốn
schema lưới tương ứng (ba họ `makeBasePagedSchema(..., false)`,
cấu hình toàn cục `bareListPagedSchema`) và đăng ký vào
`TYPED_PAGED_SCHEMAS` (11/25 action `paged` đã typed). Action
`paged` khác giữ `BasePagedSchema` dùng chung như cũ.

## Testing

- Mới `tests/unit/round54-s4-typed.test.ts` (5 test): định
  tuyến theo action + khóa `BASE_TYPED_PAGED_ACTIONS` dài 11;
  dữ liệu thật/`[]`/`0`/`null`/passthrough giữ nguyên; mảng
  trần ↔ đối tượng phân trang lệch họ bị chặn; dòng rác/sai
  kiểu/thiếu trường/khóa chính identity 0/âm/lẻ/`OrganizeId`
  null-trắng/`ssjb`/`zt` sai kiểu fail-closed; trùng khóa
  chính/mã (kể cả khác hoa-thường/khoảng trắng bao) và mảng
  thưa có lỗ fail-closed; mã null/trắng lặp lại vẫn qua.
- Cập nhật khóa cũ: `round53-s5-typed.test.ts` (độ dài 7 → 11,
  action dùng chung chuyển sang `Application_GetGridJson`) và
  `round40-s2-drugusage-typed.test.ts` (cùng lý do).
- Chạy thật trong worktree (symlink `node_modules` từ cây chính,
  đã gỡ sau khi chạy): vitest ba file trên 18/18 PASS;
  `tsc --noEmit -p tsconfig.json` PASS (exit 0). Không build
  (RAM khả dụng ~1,2GB, không ép cổng build), không đăng nhập,
  không gọi live.

## Review sau sửa / residual

- Còn 14/25 action `paged` qua record lỏng (Application, Duty,
  ItemsData, ItemsType/Organize/Department/ChargeCategory cây,
  Organize, hai lưới Rehab, Ward, User, SysMedicine,
  SysChargeItem) — residual vòng sau, từng họ đối chiếu spec
  riêng; action `rows` còn lỏng ngoài bảng cây/selector cũng vậy.
- Chưa kiểm live: nếu dữ liệu vendor cũ có trùng mã chẩn đoán/
  chứng hậu trong cùng phạm vi `'*'` + cơ sở (repo ghi chặn
  nhưng dữ liệu nạp ngoài repo có thể lệch), lưới sẽ trả lỗi
  502 tường minh thay vì lưới giả — web-checker vòng này cần
  mở thật bốn lưới để xác nhận dữ liệu demo không dính.
- Không đổi allowlist/kind, không đổi giao diện, không ghi dữ
  liệu.

## Publishing

Commit trên nhánh `dot-r54-baseweb-s4` để parent verify/merge;
worker không merge/push.
