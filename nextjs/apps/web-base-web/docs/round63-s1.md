# Vòng 63 S1 — session: kiểm chứng đúng bản sao operator sẽ lưu

Nền V2.2 `72e228fbf`, branch `dot-r63-baseweb-s1-session`, worktree riêng.
Phạm vi chỉ gồm `src/lib/session.ts`, `tests/unit/round63-s1-session.test.ts`
và tài liệu này. Không merge, không push, không đăng nhập thật, không ghi DB.

## Quy trình

- **Planning:** một worker S1 họ session/CSRF/identity, worktree/branch riêng
  từ nền trên, không chạm file ngoài phạm vi.
- **Review:** đọc `src/lib/session.ts` và test S1 vòng 54–62 để không trùng.
  Vòng 60 đã chốt trường danh tính sai kiểu và không đổi sang người khác;
  vòng 62 đã chốt cập nhật/xoay phải chứng minh cùng người. Khuyết dưới đây
  lách được cả hai chốt đó.
- **Development:** viết test đỏ trước (3/4 test đỏ trên nền), sửa tối thiểu
  fail-closed trong `session.ts`.
- **Testing:** targeted vitest vòng 63 kèm hồi quy vòng 57/59/60/62 và
  `tsc --noEmit` trong worktree.
- **Review:** đọc lại diff, tiếng Việt đủ dấu trong test/docs/chú thích,
  giữ nguyên `[]`/`0`/`null` thật của operator hợp lệ.
- **Publishing:** chỉ commit một commit trên branch slice, parent tích hợp.

## Khuyết thật

Chốt danh tính đọc operator sống một lần, bản sao lưu vào store đọc lại lần
nữa (`hasOperatorIdentity`/`identityProvesSamePerson` đọc trực tiếp, sau đó
`copyOperator` mới chép để lưu):

- Danh tính chỉ nằm trên prototype (kế thừa, không phải thuộc tính riêng)
  qua được chốt mint, nhưng bản sao chỉ chép thuộc tính riêng nên record
  trong store trắng danh tính mà phiên vẫn mint — trái chốt vòng 27
  "phiên trắng danh tính không được mint"; guard trang chỉ xét phiên khác
  `null` nên phiên trắng vẫn qua.
- Getter danh tính đổi giá trị giữa hai lần đọc: chốt thấy một người, store
  giữ người khác. Ở đường cập nhật/xoay, getter khớp ở lần đọc của chốt
  chứng minh cùng người (vòng 62) rồi đổi sang mã người khác ở lần đọc lưu,
  phiên bị thay danh tính tại chỗ dù đã "chứng minh cùng người".

## Cách sửa

`snapshotOperator` chụp bản sao operator đúng một lần (thuộc tính riêng,
bỏ `__proto__` như vòng 20, sao mảng như vòng 19); `createSession`,
`updateSessionOperator` và `rotateSessionId` kiểm chứng và lưu trên chính
bản sao đó, nên giá trị đã qua chốt và giá trị trong store là một. Operator
không phải object trả `null` fail-closed như trắng danh tính; mảng chụp
thành object không danh tính nên bị từ chối như cũ. Operator hợp lệ từ
đăng nhập/nhận phiên SSO (object phẳng thuộc tính riêng) không đổi hành
vi; `[]`/`0`/`null` thật giữ nguyên, đã khóa bằng test.

## Kiểm chứng

- Test đỏ trên nền: `round63-s1-session` 3 đỏ / 1 xanh (khóa hành vi đúng).
- Sau sửa: vòng 63 (4 test) + hồi quy vòng 57/59/60/62 — 5 file, 39/39 xanh.
- `tsc --noEmit -p tsconfig.json`: thoát 0, không lỗi.

## Residual

- Trường lồng sâu (passthrough) vẫn dùng chung tham chiếu như quyết định
  vòng 19 — bản sao nông đủ cho trường danh tính/quyền vô hướng và mảng mã;
  sao chép sâu là thay đổi riêng, không làm trong vòng này.
- Getter ném lỗi khi chụp bản sao vẫn lan ra caller như trước (không mint,
  không đụng phiên cũ) — fail-closed, không nuốt lỗi thành phiên giả.
- Chưa kiểm chứng live trên web thật và chưa build; parent tích hợp mới
  rebuild/kiểm tra live theo quy trình chung.
