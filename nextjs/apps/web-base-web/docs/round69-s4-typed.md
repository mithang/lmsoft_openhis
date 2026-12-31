# Vòng 69 S4 — typed fail-closed (web-base-web)

Nền: V2.2 `b069a0668`. Phạm vi đúng bốn helper dùng chung
`src/lib/envelope-strip.ts`, `client-paging.ts`, `int-param.ts`,
`json-body.ts` + test + tài liệu này. Không đăng nhập, không ghi
DB, không merge/push (parent tích hợp).

## Planning → Review

Rà bốn helper sau vòng 44 (envelope sai shape) và vòng 47 (trần
body JSON), đối chiếu chính sách khóa bí mật vòng 64–68 ở các
client và hợp đồng cũ phải giữ: `[]`/`0`/`null`/`false` thật,
trang âm/NaN lùi trang 1, fallback `NaN` làm sentinel của
caller, trần sâu 64 cắt rỗng của envelope-strip (vòng 24),
`Password` MD5 của CheckPwd đi qua chính envelope-strip nên họ
password không được cắt.

Lỗ fail-open còn lại:

- `envelope-strip`: khóa dự trữ chỉ exact-match nên biến thể bí
  mật (`accessToken`, `refresh_token`, `sessionId`, `cookie`,
  `authorization`, `x-api-key`, `appSecret`, `jwtSecret`,
  `userSecretkey`, `privateKey`, kể cả `identity_sig`/
  `organize_id`) và khóa prototype (`constructor`, `prototype`,
  `__defineGetter__`) đi nguyên văn trong Data upstream; mảng
  thưa thành `null` giả sau JSON, thuộc tính lạ trên mảng và
  khóa symbol/không liệt kê bị bỏ lặng, khóa trùng khác
  hoa-thường (`{Name, name}`) mơ hồ khi .NET bind.
- `client-paging`: `rows` là chuỗi/object giống mảng cho tổng
  giả, mảng thưa tính lỗ vào tổng.
- `int-param`: `-0` khác `0` thật, chuỗi số dài vô hạn vẫn
  parse, fallback sai của caller (`1.5`/`Infinity`/vượt
  safe-integer) thành trang giả, `Infinity` serialize thành
  `null` giả.
- `json-body`: trần `NaN`/`Infinity` làm mất trần hoàn toàn,
  `Content-Length` lệch số byte thật vẫn qua, khóa JSON trùng
  bị `JSON.parse` nuốt lặng (kể cả dạng escape), `1e999` thành
  `Infinity`, nguyên vượt safe-integer mất chính xác, lồng quá
  sâu và surrogate lẻ qua nguyên văn, chunk không phải
  `Uint8Array` làm tổng `NaN`, chunk rỗng vô hạn quay vòng
  không chạm trần.

## Development

- `envelope-strip`: chuẩn hóa khóa (bỏ gạch dưới/gạch nối) rồi
  cắt họ bí mật theo hậu tố như vòng 64–68 và khóa prototype;
  ném `TypeError` cho mảng thưa/thuộc tính lạ trên mảng/khóa
  symbol/không liệt kê/khóa trùng khác hoa-thường còn lại sau
  khi cắt. Giữ họ password và cờ `mustChangePassword`.
- `client-paging`: `rows` không phải mảng hoặc mảng thưa ném
  `TypeError`; hợp đồng trang/kích thước cũ giữ nguyên.
- `int-param`: `-0` thành `0`, chuỗi dài quá 32 ký tự về
  fallback, fallback không phải nguyên an toàn (trừ sentinel
  `NaN`) ném `TypeError`.
- `json-body`: trần phải là nguyên dương hữu hạn (ném
  `TypeError` nếu sai), `Content-Length` phải khớp đúng số
  byte đọc được, bộ quét văn bản JSON chốt khóa trùng sau giải
  escape/số không hữu hạn/nguyên vượt safe-integer/lồng quá 64
  cấp/surrogate lẻ thành `invalid`; chunk sai kiểu hoặc quá
  1024 chunk rỗng liên tiếp `invalid` và hủy nguồn.

## Testing

- Test đỏ trước: `tests/unit/round69-s4-typed.test.ts` 13/14 đỏ
  trên nền, xanh 14/14 sau sửa.
- Targeted liên quan: vòng 24/30/44/47/61, dot-2086, dot-2097,
  dot-3385, phân trang r16/r17/r21/r22/r25/r26 — tổng 16 file,
  178 test PASS (chạy hai lượt: 13 file/162 test và 3 file/16
  test).
- `tsc --noEmit -p tsconfig.json` PASS (heap 1024MB).
- Không build nặng, không đăng nhập, không ghi DB.

## Residual

- Họ khóa password trong Data vẫn đi upstream theo thiết kế
  (CheckPwd/change-password cần); allowlist của caller chịu
  trách nhiệm, envelope-strip chỉ cắt họ bí mật còn lại.
- Trần sâu 64 của envelope-strip vẫn cắt rỗng theo hợp đồng
  vòng 24 (test vòng 44 chốt), chưa đổi thành ném lỗi.
- Khóa JSON trùng khác hoa-thường (`{"Name":..,"name":..}`) ở
  body vào chưa bị `json-body` chặn (chỉ trùng exact sau giải
  escape); đường Data ra đã chặn ở envelope-strip, body vào
  qua schema/allowlist của từng route.
- Số thập phân rất nhỏ/vượt độ chính xác double (vd `1e-999`
  thành `0`) chưa chốt; nguyên vượt safe-integer đã chốt.
