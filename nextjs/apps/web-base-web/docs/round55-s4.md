# Vòng 55 S4 — typed fail-closed bốn lưới mảng trần (web-base-web)

Nền: V2.2 `44bcaa9dc`, nhánh `dot-r55-baseweb-s4-typed`,
worktree `~/workspace/wt-r55-s4`. Phạm vi duy nhất: payload
BFF/API còn lỏng trong `src/lib` (trừ session), thêm guard +
test, giữ `[]`/`0`/`null` thật. Không merge/push, không chạm
HO71.

## Planning

Rà họ còn lỏng theo residual vòng 54 S4: còn 14/25 action
`paged` qua `BasePagedSchema` record lỏng — chỉ kiểm dòng là
đối tượng nên dòng `{}`/sai kiểu/thiếu trường, trùng khóa
chính/mã và mảng thưa có lỗ đều qua thành lưới giả, đối tượng
phân trang cũng qua dù gốc trả mảng trần. Chọn bốn lưới mảng
trần mà form `row` của chính chúng đã typed (ứng dụng/chức vụ
dot-2380/2381, hai lưới phục hồi chức năng dot-2378), cùng mẫu
vòng 53 S5/54 S4:

- `Application_GetGridJson` (ứng dụng hệ thống)
- `Duty_GetGridJson` (chức vụ)
- `RehabChargeClassification_GetRehabChargeClassificationList`
  (phân loại phí phục hồi chức năng)
- `RehabChargeItem_GetRehabChargeItemList` (hạng mục phí phục
  hồi chức năng)

## Review (spec gốc, đối chiếu trực tiếp mã .NET)

HOSP.API `BaseController.Sys.cs`/`BaseController.RehabProduct.cs`
+ repo tương ứng:

- Cả bốn đều `List`/`IList` mảng trần, không lọc `zt` (ứng
  dụng `GetList()` ghi rõ "bao gồm cả vô hiệu", chức vụ
  `select * Sys_Duty`, hai lưới phục hồi không điều kiện `zt`)
  nên `zt` `'0'`/null thật giữ nguyên; đối tượng phân trang
  là lệch spec.
- Ứng dụng: entity 8 property không có `px`, `Id` không
  trắng/không `Infinity`/`NaN` như form, không trường mã nên
  chỉ chặn trùng `Id`, không chốt trùng `Name` (repo không
  chặn).
- Chức vụ: repo ghi chặn trùng `Code` toàn cục.
- Phân loại phục hồi: repo lọc `OrganizeId == @orgId` đẳng
  thức nên mọi dòng cùng một cơ sở, `OrganizeId` không trắng;
  repo ghi chặn trùng `Code`.
- Hạng mục phục hồi: SQL `kf_sfxm.* + sfflName LEFT JOIN
  kf_sffl WHERE sfxm.OrganizeId=@orgId` (cùng cơ sở,
  `sfflName` null khi join miss giữ), `CollectionMethod` int
  non-nullable (`0` giữ), `duration` int? (`0`/null giữ);
  repo ghi chặn trùng `Code`.
- Trường còn lại cùng spec form: chuỗi null/trắng thật,
  `CreateTime` không trắng, `LastModifyTime`/`px` nullable
  (`px` `0` giữ), mọi trường luôn có mặt, trường lạ
  passthrough. Trùng khóa chính/mã/cơ sở so bỏ khoảng trắng
  bao + không phân biệt hoa-thường theo SQL Server như vòng
  53/54; mã null/trắng lặp lại vẫn qua.

Senior tự phê duyệt: siết đúng spec gốc, không siết enum `zt`,
không chốt trùng tên ứng dụng; `[]` rỗng thật, `0`/`null` thật
và trường lạ giữ nguyên.

## Development

`src/lib/base-api.ts`: mở rộng factory `catalogGridRowsSchema`
(`code=null` cho họ không trường mã, `orgField` kiểm mọi dòng
cùng cơ sở), bốn schema dòng `ApplicationGridRowsSchema`,
`DutyGridRowsSchema`, `RehabChargeClassificationGridRowsSchema`,
`RehabChargeItemGridRowsSchema`, bốn schema lưới mảng trần
tương ứng (`bareListPagedSchema`) và đăng ký vào
`TYPED_PAGED_SCHEMAS` (15/25 action `paged` đã typed). Action
`paged` khác giữ `BasePagedSchema` dùng chung như cũ.

## Testing

- Mới `tests/unit/round55-s4-typed.test.ts` (4 test): định
  tuyến theo action + khóa `BASE_TYPED_PAGED_ACTIONS` dài 15;
  dữ liệu thật/`[]`/`0`/`null`/passthrough giữ nguyên, đối
  tượng phân trang lệch họ bị chặn; dòng rác/sai kiểu/thiếu
  trường/khóa trắng/`Id` ứng dụng `Infinity`/`NaN`/
  `CollectionMethod`/`duration` sai kiểu/`OrganizeId`
  null-trắng fail-closed; trùng khóa chính/mã (kể cả khác
  hoa-thường/khoảng trắng bao), lẫn cơ sở và mảng thưa có lỗ
  fail-closed; mã null/trắng lặp lại, tên ứng dụng trùng khác
  `Id` và cùng cơ sở khác hoa-thường vẫn qua.
- Cập nhật khóa cũ: `round53-s5-typed.test.ts` +
  `round54-s4-typed.test.ts` (độ dài 11 → 15, action dùng
  chung chuyển sang `Ward_GetGridJson`) và
  `round40-s2-drugusage-typed.test.ts` (cùng lý do).
- Chạy thật trong worktree (symlink `node_modules` từ cây
  chính, đã gỡ sau khi chạy): vitest bốn file trên 22/22
  PASS; `tsc --noEmit -p tsconfig.json` PASS (exit 0). Không
  build, không đăng nhập, không gọi live.

## Review sau sửa / residual

- Còn 10/25 action `paged` qua record lỏng (ItemsData,
  ItemsType/Organize/Department/ChargeCategory cây, Organize,
  Ward, User, SysMedicine, SysChargeItem) — residual vòng
  sau, từng họ đối chiếu spec riêng; action `rows` còn lỏng
  ngoài bảng cây/selector cũng vậy.
- Chưa kiểm live: nếu dữ liệu vendor cũ có trùng `Code` chức
  vụ/phục hồi (repo ghi chặn nhưng dữ liệu nạp ngoài repo có
  thể lệch), lưới sẽ trả lỗi 502 tường minh thay vì lưới giả
  — web-checker vòng này cần mở thật bốn lưới để xác nhận dữ
  liệu demo không dính.
- Không đổi allowlist/kind, không đổi giao diện, không ghi dữ
  liệu.

## Publishing

Commit trên nhánh `dot-r55-baseweb-s4-typed` để parent
verify/merge; worker không merge/push.
