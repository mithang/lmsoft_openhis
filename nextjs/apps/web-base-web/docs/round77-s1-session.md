# Vòng 77 S1 web-base-web — fold phiên gấp đồng dạng/leet/dấu tổ hợp

Nền `30a2c33b1`, branch `dot-r77-baseweb-s1`, worktree
`~/workspace/wt-r77-s1`. Ma trận 112/112 mục; vòng 77/100 —
hai con số tách bạch, vòng này không đổi ma trận.

## Quy trình

Planning (phạm vi duy nhất `src/lib/session.ts`,
`src/lib/sso-adopt.ts`, `src/lib/must-change-password.ts` +
`tests/unit/round77-s1-session.test.ts` + tài liệu này;
không merge/push, không đụng HO71/`Shell.tsx`) → Review (đọc
fold vòng 73/75/76 và chuẩn hóa đầy đủ S4 vòng 74/76 ở
envelope-strip/baseapi) → Development (test đỏ trước, sửa
tối thiểu) → Testing (targeted vitest + hồi quy, tsc heap768)
→ Review (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing
(chỉ commit branch slice, parent tích hợp).

## Khuyết thật còn sót

Fold khóa ở ba chốt phiên (biên store session vòng 73, đầu
nhận/xóa cờ SSO vòng 75, lớp guard MustChangePassword vòng
76) mới gom NFKC/hoa-thường/ký tự vô hình/dấu phân cách
`_-` khoảng trắng `.`, chưa gấp ký tự đồng dạng
Cyrillic/Hy Lạp, dấu tổ hợp và chữ số/`@`/`$` thay chữ
(leet) như chuẩn hóa đầy đủ `foldSecretKey(normalizeScanKey)`
vòng 74/76 S4. Đầu đọc phía sau (`foldedFieldValues` ở
baseapi cho userid/roleidlist/isroot/isadministrator/
mustchangepassword) đã coi `mustChangePassw0rd`, `user1d`,
`isR00t`, `tоken` (о Cyrillic) là cùng trường, nhưng ba chốt
phiên chưa:

- `{mustChangePassword:false, 'mustChаngePassword':true}`
  (а Cyrillic) qua guard và biên store như phiên không hạn
  chế — fail-open.
- `{userId:'u1', user1d:'u2'}` danh tính mơ hồ vào store
  nguyên khối; `isR00t=true` đứng một mình không gom
  canonical nên đầu đọc canonical coi không quyền trong khi
  đầu đọc S4 thấy quyền root.
- `tоken` non-null là bí mật phiên SSO lưu nguyên trong
  store và `getSession` trả ra mọi caller.
- `withMustChangePassword`/`clearSsoMustChangePassword` chỉ
  xóa biến thể fold cũ nên biến thể đồng dạng/leet `true`
  sống sót sau tự đổi mật khẩu; ack `mustChangeEnf0rced`
  bị báo thành chưa ép.

## Cách sửa

Cả ba hàm fold (`foldOperatorKey` ở session/sso-adopt,
`foldKey` ở must-change-password) dùng cùng chuẩn hóa đầy
đủ S4: NFKC → hạ hoa-thường → bỏ ký tự vô hình/dấu phân
cách cũ → gấp đồng dạng Cyrillic/Hy Lạp về Latin → NFD bỏ
dấu tổ hợp → gấp leet `0/1/3/4/5/7/@/$` → bỏ mọi dấu phân
cách còn lại. Tên trường canonical không chứa chữ số/`@`/`$`
nên fold của chính nó không đổi; nhất quán thì gom
canonical, lệch nhau/sai kiểu/bí mật non-null thì
fail-closed như vòng 73/75/76. `[]`/`false`/`null`/`0` thật
giữ nguyên, không khóa oan; passthrough không gấp trùng
trường đã biết giữ nguyên.

## Kiểm chứng

- Test đỏ trước: `round77-s1-session.test.ts` 7/7 FAIL.
- Sau sửa: 7/7 PASS.
- Hồi quy vòng 65/67–76 S1 + `sso-adopt.test.ts`:
  13 tệp, 86/86 PASS.
- `tsc --noEmit` heap768: OOM (heap limit 768MB, tiến trình
  tsc tự hủy, không ảnh hưởng dịch vụ) — không ép heap lớn
  hơn theo chỉ định vòng; parent chạy lại khi tích hợp nếu
  RAM cho phép. Không build, không đăng nhập thật, không
  ghi DB.

## Residual trung thực

- `identity-sig.ts`/`base-bff.ts` cắt `identitySig`/
  `identityNonce` client vẫn chỉ fold hoa-thường thuần —
  biến thể dấu phân cách/đồng dạng của hai khóa này chưa
  được xét ở vòng S1 này (phạm vi phiên), để vòng sau rà
  soát riêng cùng họ.
- tsc chưa xanh ở heap768 như trên; bằng chứng hiện có là
  vitest targeted + hồi quy.
