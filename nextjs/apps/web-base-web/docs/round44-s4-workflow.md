# Vòng 44 slice S4 web-base-web — typed guards fail-closed

Phạm vi duy nhất: `src/lib/envelope-strip.ts`,
`src/lib/int-param.ts`, `src/lib/decimal-precision.ts`,
`src/lib/client-paging.ts`, test mới
`tests/unit/round44-s4-typed.test.ts`, tài liệu này. Nền V2.2
`46e4dcb29`, nhánh `dot-r44-baseweb-s4-typed`, worktree riêng
`~/workspace/wt-r44-s4-typed`. Không đụng api routes,
components, session, HO71; không merge/push/đăng nhập/build.

## 1. Planning

Rà bốn helper thuần theo tiêu chí: envelope sai shape phải lỗi
rõ không rỗng/tổng giả, tham số nguyên biên (âm, thập phân,
tràn, chuỗi lạ), độ chính xác decimal, cắt trang client đúng
tổng/trang cuối/rỗng thật. Probe trực tiếp bằng node trên mã
nguồn trước khi sửa, đối chiếu test cũ của từng helper
(dot3385, vòng 24/30 envelope, dot2086 int-param, dot1914/
dot1966 decimal, vòng 16/17/21/22/25/26 client-paging).

## 2. Review (trước sửa)

Defect thật ở `envelope-strip.ts`, probe tái hiện được:

- Giá trị hàm được sao nguyên vào object kết quả nên khóa
  `toJSON` hàm sống sót qua bước cắt; `JSON.stringify` gọi nó
  lúc serialize và tái chèn `Token`/`OrganizeId` upstream —
  bypass fail-open đúng khóa dự trữ helper phải cắt.
- Object không phải plain object (Date/Map/Set/class) bị
  `Object.entries` biến thành `{}` rỗng giả lặng lẽ (Date mất
  chuỗi ISO), `NaN`/`Infinity` serialize thành `null` giả,
  `BigInt` chỉ lộ lỗi khó hiểu ở bước serialize.
- Tham chiếu dùng chung đã cắt ở cấp nông, gặp lại quá trần
  sâu 64, bị trả `{}` rỗng giả vì kiểm tra trần sâu chạy
  trước kiểm tra đã-gặp.

Ba helper còn lại không có defect qua probe biên:
`intParamOf` chặn thập phân/mũ/hex/dấu cộng/chữ số Unicode và
tràn safe-integer hai phía; `isDecimalPrecisionLost` chặn làm
tròn double, tràn exponent `1e999`/`1e-999`, subnormal
`4e-324`; `pageClientRows` giữ tổng thật, trang cuối lẻ,
trang vượt cuối rỗng, rỗng thật tổng 0, trang/kích thước
khổng lồ không tràn tổng giả.

Quyết định giữ hợp đồng cũ: trần sâu 64 vẫn cắt rỗng
fail-closed như vòng 24 đã khóa test (khóa dự trữ ở sâu 200
cấp không rò), không đổi thành ném lỗi ngoài phạm vi test
được sửa vòng này.

## 3. Development

Chỉ sửa `src/lib/envelope-strip.ts`:

- Hàm/symbol/BigInt/số không hữu hạn ném `TypeError` tiếng
  Việt rõ ràng, kể cả lồng trong object/mảng con.
- Object không plain (prototype khác `Object.prototype` và
  khác `null`) ném `TypeError`, không thành `{}` giả.
- Kiểm tra đã-gặp (WeakMap) chạy trước trần sâu nên tham
  chiếu vòng/dùng chung trả bản đã cắt ở mọi cấp.
- Dữ liệu JSON hợp lệ giữ nguyên: plain object kể cả không
  prototype, mảng, vô hướng hữu hạn, `undefined`, khóa dự trữ
  lồng mọi cấp vẫn bị cắt, `__proto__`/
  `constructor.prototype` không ô nhiễm prototype, input
  không bị sửa tại chỗ.

`int-param.ts`, `decimal-precision.ts`, `client-paging.ts`
không đổi mã; chỉ bổ sung guard test ca biên chưa phủ.

## 4. Testing

Test mới `round44-s4-typed.test.ts`: 14 test.

- Trước sửa (mã gốc, test cuối): 4 failed | 10 passed — đúng
  bốn nhóm defect envelope ở trên.
- Sau sửa: 14/14 passed.
- Hồi quy liên quan chạy cùng đợt: dot3385 envelope guard,
  vòng 24 S5, vòng 30 S5, dot2086 int-param, client-paging
  vòng 16/17/21/22/25/26 — tổng 11 file, 143/143 passed.
- Hai test cũ dot1914/dot1966 fail sẵn trên nền sạch
  `46e4dcb29` (đếm needle `formFields(config.fields)` trong
  BaseCrudClient lệch 9 so với 8), đã xác minh bằng cách chạy
  lại khi stash toàn bộ thay đổi vòng này; ngoài phạm vi S4,
  không sửa.

Không build, không đăng nhập, không live-check (ngoài phạm
vi worker; parent/controller quyết định khi merge).

## 5. Review (sau sửa)

Diff chỉ gồm `envelope-strip.ts` + test mới + tài liệu này.
Caller hiện tại (baseapi/catalog/manage-api) đều truyền dữ
liệu JSON plain/vô hướng/mảng nên không đổi hành vi hợp lệ;
payload sai shape từ nay lỗi tường minh ở BFF thay vì gửi
rỗng/null giả hoặc khóa dự trữ tái chèn upstream. Rủi ro còn
lại: caller nội bộ nào truyền Date/class instance sẽ nhận
`TypeError` — đúng chủ đích fail-closed, trước đây dữ liệu đó
vốn đã bị biến thành `{}` sai lặng lẽ.

## 6. Publishing

Một commit duy nhất trên nhánh `dot-r44-baseweb-s4-typed`,
không merge/push; parent verify rồi merge theo quy trình
chung. Không commit `node_modules`/`.env.local` (node_modules
chỉ là symlink cục bộ để chạy vitest, đã gitignore).
