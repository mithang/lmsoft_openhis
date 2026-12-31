# Vòng 70 S4 — typed fail-closed (web-base-web)

Nền: `f38561ccd`. Phạm vi đúng lib typed/envelope/client-paging/
int-param/json-body/baseapi/base-api/manage-api/catalog (không
session) + test + tài liệu này. Không đăng nhập, không ghi DB,
không build nặng, không merge/push (parent tích hợp).

## Planning → Review

Rà tiếp nối vòng 69 trên bốn client và các helper thuần còn
lỏng, giữ hợp đồng cũ: `[]`/`0`/`null`/`false` thật,
`Password` MD5 của CheckPwd, cờ `mustChangePassword`,
`tokenType` là nhãn loại, trang vượt cuối rỗng + total thật,
mã không khớp `null` thật, hai biến thể hoa-thường cùng tồn
tại hợp lệ ở response operator (`userId`/`UserId`).

Họ fail-open còn lại:

- Quét khóa bí mật/prototype ở `baseapi.ts`/`base-api.ts`/
  `manage-api.ts`/`catalog.ts`: khóa prototype chỉ exact-match
  (`Constructor`, `__defineGetter__`, đệm khoảng trắng lọt
  passthrough), khóa bí mật chỉ hậu tố (biến thể tiền tố
  `tokenValue`/`secretValue`/`authorizationHeader`/
  `accessKeyId`/`apiKeyValue`/`cookieValue`/`sessionKey`/
  `credentials`/`jwtValue` lọt), khóa symbol/không liệt kê bị
  bỏ lặng thành thiếu giả, nguyên vượt safe-integer mất chính
  xác thành mã/tổng giả.
- `envelope-strip`: chuẩn hóa khóa chưa bỏ khoảng trắng/dấu
  chấm (`"access token"`, `"identity.sig"`, `" organize id "`
  đi nguyên văn upstream), biến thể tiền tố bí mật và nguyên
  vượt safe-integer trong Data chưa chốt.
- `json-body`: khóa JSON trùng khác hoa-thường
  (`{"Name":..,"name":..}`) mơ hồ khi .NET bind không phân
  biệt hoa-thường (residual vòng 69), số thập phân tràn dưới
  `1e-999` thành `0` giả.
- Đường response HOSP.API (`base-api.ts` postBase) là đường
  JSON chưa quét: `res.json()` nuốt khóa trùng exact lặng
  (`{"code":10000,"code":40004}` khóa sau thắng). Các client
  qua ApiClient dùng chung (baseapi/manage/catalog) vẫn chưa
  quét được ở lớp này vì package ngoài phạm vi.
- `buildBaseEnvelope`: biến thể gạch dưới/khoảng trắng của
  khóa envelope (`organize_id`, `" token "`) và khóa
  prototype (`Constructor`) lọt spread nguyên văn upstream;
  mã từ điển ClientsData trùng khác hoa-thường/biến thể
  prototype chưa chốt.
- Helper thuần tổng/trùng mã: `paginateDiagnose` nhận
  NaN/Infinity/lẻ/mảng thưa thành lát/tổng giả,
  `filterDiagnoseByKeyword`/`filterByOrg` nhận sai shape,
  `pickMedicineByCode`/`pickChargeItemByCode` lấy dòng đầu
  lặng khi trùng mã (kể cả khác hoa-thường/đệm trắng),
  `catalogOk` để `extra` spread ghi đè `ok`/`data`/`total`/
  `source` và mảng thưa tính lỗ vào total.

## Development

- Bốn client: chuẩn hóa khóa prototype (bỏ gạch dưới/gạch
  nối/khoảng trắng/dấu chấm, thêm `defineGetter`/
  `defineSetter`/`lookupGetter`/`lookupSetter`), thêm tiền tố
  bí mật (trừ `tokenType` nhãn loại và `secretary`), quét
  khóa symbol/không liệt kê và nguyên vượt safe-integer
  thành lỗi tường minh. `[]`/`0`/`null` thật giữ nguyên.
- `envelope-strip`: chuẩn hóa thêm khoảng trắng/dấu chấm,
  cắt biến thể tiền tố bí mật, ném `TypeError` cho nguyên
  vượt safe-integer; họ password giữ nguyên theo thiết kế.
- `json-body`: khóa trùng khác hoa-thường và tràn dưới
  `1e-999` thành `invalid` (0 thật giữ); xuất
  `hasDuplicateJsonKeys` quét trùng exact sau giải escape
  cho đường response upstream, không áp luật số/sâu của body
  vào payload upstream và không chặn hai biến thể hoa-thường
  hợp lệ của operator.
- `base-api`: postBase đọc văn bản, quét khóa trùng exact
  trước parse (cùng `BAD_SCHEMA`/retry như JSON hỏng; response
  không có `text` mới lùi `res.json` như cũ),
  `buildBaseEnvelope` cắt biến thể khóa envelope/prototype,
  ClientsData chốt trùng mã từ điển khác hoa-thường và biến
  thể prototype.
- `manage-api`: `paginateDiagnose`/`filterDiagnoseByKeyword`
  ném `TypeError` khi sai shape/NaN/Infinity/lẻ/mảng thưa;
  `pick*ByCode` ném khi trùng mã, không khớp vẫn `null` thật.
- `catalog`: `catalogOk` bỏ khóa dự trữ trong `extra`, ném
  khi data sai shape/mảng thưa; `filterByOrg` ném khi sai
  shape, org rỗng giữ nguyên danh sách thật.
- `client-paging`/`int-param` đã rà, không còn họ lỏng trong
  phạm vi vòng này nên không sửa.

## Testing

- Test đỏ trước: `tests/unit/round70-s4-typed.test.ts` đỏ
  13/15 trên nền, xanh 15/15 sau sửa.
- Targeted liên quan: 142 file test import các lib đã sửa
  (gồm vòng 70) chạy 4 lô — 1190 test, 1171 xanh, 19 đỏ.
  Đối chiếu cùng 141 file trên worktree sạch cùng nền
  `f38561ccd`: 1175 test, đúng 19 đỏ đó có sẵn
  (diacritics/dispatch/source-assert cũ, không do vòng này;
  đã đối chiếu tên test đỏ từng lô, chênh lệch duy nhất là
  15 test vòng 70 xanh thêm).
- `tsc --noEmit -p tsconfig.json` PASS (heap 1024MB).
- Không build nặng, không đăng nhập, không ghi DB.

## Residual

- Đường response qua ApiClient dùng chung (baseapi/manage/
  catalog) vẫn chưa quét khóa JSON trùng ở lớp văn bản vì
  package `@his-next/api-client` ngoài phạm vi slice này;
  schema typed vẫn chốt shape/bí mật sau parse.
- Schema dòng trực tiếp (parse lẻ ngoài typedRows/callManage/
  parseBaseEnvelope) vẫn chỉ quét output nên khóa symbol/
  không liệt kê bị zod cắt trước; đường thật đều quét input
  ở tầng vào nên đã chốt ở đó.
- Họ khóa password trong Data vẫn đi upstream theo thiết kế
  (CheckPwd/change-password cần), như residual vòng 69.
- Trần sâu 64 của envelope-strip vẫn cắt rỗng theo hợp đồng
  vòng 24; số thập phân vượt độ chính xác double nhưng không
  tràn dưới (vd `0.12345678901234567890`) chưa chốt.
