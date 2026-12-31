# Vòng 82 S4 — typed fail-closed web-base-web

Nền `6c4ab5a5d`, nhánh `dot-r82-baseweb-s4`. Quy trình
Planning → Review → Development → Testing → Review;
Publishing (merge/push) thuộc parent. Phạm vi duy nhất:
typed clients `src/lib/baseapi.ts`, `src/lib/base-api.ts`,
`src/lib/manage-api.ts`, `src/lib/catalog.ts`,
`src/lib/envelope-strip.ts`, `src/lib/client-paging.ts`,
`src/lib/json-body.ts`, `src/lib/int-param.ts`, tài liệu
này và `tests/unit/round82-s4-typed.test.ts`. Không chạm
session/auth/csrf, components, app pages, globals.css,
docs khác; không HO71.

## Planning / Review

Rà soát các chốt fail-closed vòng 54–81 (secret fold
NFKC/Cf/leet/homoglyph, trùng khóa, mảng thưa,
accessor/Proxy descriptor, chu trình/trần sâu, envelope
rỗng giả/tổng giả, audit time thật, exemption password
thu hẹp vòng 81). Một lỗ fail-open thật còn lại, bất đối
xứng giữa các lớp đã chốt:

**Surrogate lẻ phía response bốn client.**
`envelope-strip` vòng 71 ném TypeError cho chuỗi/khóa
surrogate lẻ trong Data gửi đi, quét văn bản upstream
`json-body` vòng 74 chốt surrogate lẻ ở đường `postBase`
(base-api), nhưng quét dữ liệu dùng chung
`scanUnsafeData` của bốn client
(baseapi/base-api/manage-api/catalog) không xét chuỗi.
JSON upstream dạng `"\ud800"` qua ApiClient `res.json`
(ba client baseapi/catalog/manage không có lớp quét văn
bản nào đỡ) parse thành chuỗi surrogate lẻ, qua schema
typed/passthrough ra trình duyệt và hiển thị thành ký tự
thay thế giả thay vì lỗi tường minh — đúng dạng dữ liệu
giả các vòng 71/74 đã chốt ở hai đường kia. Trường văn
bản gốc .NET là văn bản Unicode thật; surrogate lẻ không
phải payload hợp lệ của spec gốc.

Chứng minh đỏ trước: test vòng 82 trên nền đỏ 1/2 —
`NationSchema` nhận `mzmc: 'Kinh\ud800'` thành dữ liệu
sạch (`expected true to be false`).

## Development

- Thêm `hasLoneSurrogate` (cùng thuật toán
  envelope-strip) vào bốn bản sao quét dùng chung:
  - `scanNode`: giá trị chuỗi surrogate lẻ mọi cấp
    (trường khai báo, trường lạ lồng, phần tử mảng) là
    issue fail-closed.
  - `scanEntry`: khóa surrogate lẻ là issue fail-closed,
    vẫn quét tiếp giá trị để không che khóa bí mật lồng
    trong.
- Không nới guard nào, không allowlist mới; exemption
  `mustChangePassword`/`tokenType`/`secretary` vòng
  70–81 giữ nguyên.
- Cặp surrogate thật (emoji), tiếng Việt có dấu và
  `[]`/`0`/`null`/`false` thật giữ nguyên; payload hợp
  lệ spec gốc không đổi.

## Testing

- Đỏ trước: `round82-s4-typed.test.ts` 1 failed/1 passed
  trên nền (heap768).
- Xanh sau: cùng file 2/2 PASS — surrogate lẻ ở trường
  khai báo bốn client, trường lạ/mảng/khóa lồng và cổng
  `parseBaseEnvelope` đều fail; emoji/tiếng Việt/`[]`/
  `0`/`null`/`false` giữ nguyên.
- Hồi quy typed: toàn bộ `tests/unit/round*-s4-typed`
  (vòng 44–82, 35 file) 251/251 PASS, heap768.
- ESLint các file chạm: sạch. `tsc --noEmit` toàn app:
  OK (heap1024, RAM available ~2,1GB lúc chạy).

## Review / Residual

- Diff đúng 4 file lib trong phạm vi + test + tài liệu
  này, 1 commit, không merge/push (parent), không
  node_modules/.env.local.
- Residual trung thực: quét response vẫn là chốt theo
  tên khóa cho họ bí mật (giá trị bí mật giấu dưới tên
  trường thường không phân biệt được với dữ liệu thật —
  ngoài khả năng chốt cấu trúc); `client-paging` chạy
  phía trình duyệt nên không dùng `types.isProxy` của
  Node như các client server vòng 79. Chưa live-check
  (worker S4 chỉ targeted test; web-checker của controller
  kiểm live riêng).
