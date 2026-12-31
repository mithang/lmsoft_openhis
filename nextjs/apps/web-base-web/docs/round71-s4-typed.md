# Vòng 71 S4 — typed fail-closed (web-base-web)

Nền: `01b95e5d2`. Phạm vi đúng bốn helper thuần
`envelope-strip`/`client-paging`/`int-param`/`json-body` +
test + tài liệu này. Không đăng nhập, không ghi DB, không
build nặng, không merge/push (Publishing thuộc parent).

## Planning → Review

Rà tiếp nối vòng 68–70 trên bốn helper còn trong phạm vi,
giữ hợp đồng cũ: `[]`/`0`/`null`/`false` thật, `Password`
MD5 của CheckPwd, cờ `mustChangePassword`, `sortKey`/`rowKey`
là định danh thật, khóa map có khoảng trắng trong, số thập
phân biểu diễn đúng (`1.50`, `1e2`, `15e-1`, `5e-324`),
trang vượt cuối rỗng + tổng thật, hai biến thể hoa-thường
cùng tồn tại hợp lệ ở response operator (`userId`/`UserId`).

Họ fail-open còn lại:

- `envelope-strip`: khóa trùng mới chốt khác hoa-thường nên
  `{user_name,userName}` trùng sau chuẩn hóa dấu phân cách
  (như chính sách cắt khóa dự trữ vòng 69–70) vẫn đi upstream
  mơ hồ; khóa đệm trắng/rỗng/ký tự điều khiển (`{" name ":..}`)
  bị .NET bind bỏ lặng thành trường thiếu giả mà BFF tưởng đã
  gửi; chuỗi/khóa surrogate lẻ đi nguyên văn thành ký tự thay
  thế giả phía upstream; `-0` khác `0` thật khi so
  `Object.is` (int-param đã chuẩn hóa từ vòng 69); khóa
  `masterKey`/`sshKey`/`gpgKey`/`pgpKey` chưa thuộc họ bí mật
  bị cắt.
- `client-paging`: thuộc tính lạ/symbol trên mảng `rows` bị
  bỏ lặng, `slice` bị ghi đè (own property hoặc prototype lớp
  con) trả lát giả lệch tổng thật.
- `int-param`: `trim()` gỡ cả đệm BOM/NBSP/khoảng trắng
  Unicode nên `"\u00a07"` được nhận thành trang 7 trong khi
  đệm zero-width bị loại — không nhất quán.
- `json-body`: số thập phân mất chính xác nhưng không tràn
  dưới/trên (`0.12345678901234567890`, `2.5e-324` làm tròn
  thành số subnormal nhỏ nhất, `123.456000000000001` thành
  `123.456`) vẫn thành giá trị giả — residual vòng 70; khóa
  trùng sau chuẩn hóa dấu phân cách chưa `invalid` như trùng
  hoa-thường; `-0` trả nguyên; `Content-Length` đệm NBSP
  được `trim()` nhận lặng.

Quyết định ghi lại: họ password và mã xác thực một lần
(OTP/authCode/verificationCode) không cắt khỏi Data vì là
payload gửi upstream để kiểm tra như `Password` của CheckPwd,
khác bí mật phiên/chữ ký; hậu tố `key` nói chung không cắt
vì `sortKey`/`rowKey` là định danh thật, chỉ cắt họ khóa bí
mật cụ thể.

## Development

- `envelope-strip`: trùng khóa xét theo khóa đã chuẩn hóa
  (hoa-thường + dấu phân cách), khóa đệm trắng/rỗng/ký tự
  điều khiển/surrogate lẻ ném `TypeError` (khóa dự trữ đệm
  trắng vẫn cắt lặng như vòng 70), surrogate lẻ trong giá trị
  chuỗi ném, `-0` chuẩn hóa thành `0`, cắt thêm
  `masterKey`/`sshKey`/`gpgKey`/`pgpKey` và biến thể tiền tố.
- `client-paging`: thuộc tính lạ/symbol trên `rows` ném
  `TypeError` như `envelope-strip`, lát cắt bằng
  `Array.prototype.slice` gốc.
- `int-param`: chỉ gỡ đệm ASCII (space/tab/CR/LF); đệm
  BOM/NBSP/khoảng trắng Unicode về fallback.
- `json-body`: số body phải khớp dạng thập phân ngắn nhất
  round-trip của double (so canonical bỏ số 0 thừa/dạng mũ
  nên `1.50`/`1e2`/`15e-1`/`5e-324` thật vẫn qua, số mất
  chính xác `invalid`), khóa trùng sau chuẩn hóa dấu phân
  cách `invalid`, `-0` chuẩn hóa thành `0` qua reviver,
  `Content-Length` chỉ gỡ đệm space/tab. Đường response
  upstream (`hasDuplicateJsonKeys`, duplicate-only) không áp
  luật số/trùng chuẩn hóa của body như hợp đồng vòng 70.

## Testing

- Test đỏ trước: `tests/unit/round71-s4-typed.test.ts` đỏ
  11/12 trên nền, xanh 12/12 sau sửa.
- Targeted trực tiếp: 13 file test import bốn helper đã sửa
  (gồm vòng 69/70/71) — 174 test xanh hết.
- Targeted gián tiếp: 109 file test import
  baseapi/base-api/manage-api/catalog/base-bff chạy 3 lô —
  911 test, 899 xanh, 12 đỏ. Đối chiếu đúng 12 file đỏ đó
  trên worktree sạch cùng nền `01b95e5d2`: đúng 12 đỏ đó có
  sẵn (2 source-assert cũ trên `manage-api.ts`, 10 dispatch
  schema cũ), không do vòng này; worktree đối chiếu đã gỡ.
- `tsc --noEmit -p tsconfig.json` PASS (heap 1024MB).
- Không build nặng, không đăng nhập, không ghi DB.

## Residual

- Trần sâu 64 của `envelope-strip` vẫn cắt rỗng theo hợp
  đồng vòng 24 (nội dung sâu hơn, kể cả surrogate lẻ, bị cắt
  cùng container nên không rò, nhưng vẫn là rỗng cắt chứ
  không phải lỗi rõ).
- Số body thập phân dài hơn dạng ngắn nhất round-trip (vd
  client ngoài gửi decimal 28 chữ số của .NET) nay `invalid`;
  giao diện cổng gửi bằng `JSON.stringify` dạng ngắn nhất nên
  không ảnh hưởng, client tích hợp ngoài cần biết.
- Khóa từ điển chỉ khác nhau dấu phân cách (`a-b`/`ab`) nay
  bị coi trùng ở cả Data lẫn body — chủ đích fail-closed,
  payload hợp lệ hiện tại không có dạng này (targeted gián
  tiếp không đỏ thêm).
- Họ password/OTP trong Data vẫn đi upstream theo thiết kế
  (CheckPwd/đổi mật khẩu/xác thực cần), như residual vòng 69.
- Đường response qua ApiClient dùng chung vẫn chưa quét khóa
  JSON trùng ở lớp văn bản vì package ngoài phạm vi, như
  residual vòng 70; schema typed vẫn chốt sau parse.
- Chunk body chưa sao chụp snapshot: producer sửa byte của
  chunk sau khi đọc (trước khi ghép) vẫn đổi được nội dung
  cùng độ dài; fetch thật cấp chunk mới mỗi lần đọc và bộ
  quét vẫn chốt trên văn bản cuối, nên để vòng sau nếu cần.
