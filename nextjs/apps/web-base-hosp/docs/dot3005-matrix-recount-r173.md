# dot-3005 — Recount ma trận + inventory counts vòng 173 (web-base-hosp)

**460/461 mục** (số mục), **vòng 173** (số vòng) — hai số riêng,
không đọc lẫn. Chỉ X-34 còn PARTIAL, delta kỳ vọng 0 mục vòng
này. Base V2.2 `56b6f4ed8`. Worker KHÔNG xóa MVC, không tự
promote X-34, không merge/push/deploy/login/build. Ma trận nguồn
`verify386-basehosp-review100-matrix.md` (goal hidden_files) chỉ
đọc, không sửa.

## Quy trình 6 bước (senior tự approve)

1. Planning — recount độc lập từ hàng ma trận gốc + danh sách
   promote sau mốc; đếm lại inventory trên filesystem tại base;
   đối chiếu counts trong `docs/test-deploy-matrix.md`.
2. Review — senior tự approve: phạm vi chỉ `docs/dot3005-*.md` +
   test dot3005 mới + counts trong `docs/test-deploy-matrix.md`
   (cập nhật gồm chính test dot3005 để lock dot2548 targeted
   PASS tại worktree này; slice song song r173 cũng thêm test
   nên parent fix counts sau merge vòng như các vòng trước).
   Không đụng code mobile/nginx/dry-run/evaluator/freeze/
   launcher/Shell/HO71, không sửa src/script.
3. Development — tài liệu này + test khóa
   `tests/unit/dot3005-basehosp-review173-matrix-recount.test.ts`
   (5 decl, họ family-review-parity vì tên chứa `review173`) +
   counts 753/501/4942 trong inventory doc.
4. Testing — targeted vitest dot3005 + dot2548 + eslint file test.
5. Review — recount đối chiếu header ma trận + dot2996 r172;
   counts đối chiếu filesystem base và sau test này.
6. Publishing — commit local chờ parent merge/push; HO71
   không đụng.

## Recount 460/461 mục

Đếm trực tiếp hàng gốc trong ma trận verify386 (cột trạng thái
gốc, không tin header): 538 hàng A/X (502 A + 36 X), 0 trùng id.

- Hàng gốc: `538 = 421 + 96 + 21` — 421 PASS + 96 PARTIAL +
  21 gồm 16 BLOCKED + 4 MISSING + 1 STUB.
- Ký bỏ user 2026-12-25: `77 = 56 + 21` — 56 route chết (nằm
  trong 96 PARTIAL gốc) + 21 BLOCKED/MISSING/STUB.
- Promote sau mốc 421/96: 39 mục, cả 39 đều là PARTIAL ở hàng
  gốc (kiểm từng id): X-02, A183, A014, X-07, A346, A401,
  A499, A163, A449, X-15, X-06, A021, A153, A154, A155, A157,
  X-03, A020, A211, X-16, A111, A113, A407, A081, A114, A115,
  A436, A442, A296, A426, A404, A403, X-26, X-23, X-22, X-04,
  X-09, X-36, X-21 → `421 + 39 = 460`.
- Đối chiếu phía PARTIAL: `96 = 39 + 56 + 1` — 39 promote +
  56 route chết ký bỏ + 1 còn lại (chỉ X-34, hàng gốc PARTIAL).
- Tổng hiện hành: `538 = 460 + 1 + 77`, mẫu số hiệu lực
  `538 - 77 = 461` → **460/461 mục**. Không promote mới vòng
  173 trong recount này; delta 0 mục, X-34 giữ PARTIAL, chưa
  chốt 461/461, chưa xóa Web MVC.

## Inventory counts tại base 56b6f4ed8

Đếm lại filesystem tại base (trước slice này) khớp nguyên
`docs/test-deploy-matrix.md` sau parent fix r172 — không lệch
ở base. Test dot3005 thêm đúng 1 file / 5 decl / họ
review-parity nên counts cập nhật gồm chính nó:

| Khóa đếm | Base | Sau test dot3005 |
|---|---:|---:|
| `unit-files` | 752 | 753 |
| `family-review-parity` | 500 | 501 |
| `unit-test-decls` | 4937 | 4942 |

Cách đếm như lock dot2548: `tests/unit/*.test.ts`; decl là
dòng `it(`/`test(` gồm `.each` chưa nhân hệ số; họ
family-review-parity là tên chứa `reviewNN` trừ lock
review83. Tổng 7 họ sau cập nhật = 753 = `unit-files`.
Slice song song r173 cũng thêm test nên tổng sau merge vòng
sẽ cao hơn cột phải — parent fix `test-deploy-matrix.md` sau
merge, lock dot2548 vẫn là cổng exact-match. Test dot3005
khóa: số base 752/500/4937 ghi ở đây, inventory doc không
thấp hơn base và không cao hơn filesystem thật, tổng thật
không thấp hơn 753/501/4942.

Lưu ý: dòng lịch sử dot-2971 ở cuối `test-deploy-matrix.md`
chứa cùng chuỗi số 752/4937/500 do parent fix r172 thay hàng
loạt — slice này không sửa dòng lịch sử đó, chỉ sửa bảng đếm
hiện hành + dòng tổng 7 họ.

## Ngoài phạm vi slice này

Không sửa src/script/mobile/nginx/dry-run/evaluator/freeze/
launcher/Shell, không xóa Web MVC, không deploy/login/build.
Parent là người duy nhất xóa MVC khi X-34 đóng và verify
hậu-xóa PASS.
