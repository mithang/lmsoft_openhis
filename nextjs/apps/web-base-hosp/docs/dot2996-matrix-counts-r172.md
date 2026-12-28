# dot-2996 — Recount ma trận + inventory counts vòng 172 (web-base-hosp)

**460/461 mục** (số mục), **vòng 172** (số vòng) — hai số riêng,
không đọc lẫn. Chỉ X-34 còn PARTIAL, delta kỳ vọng 0 mục vòng
này. Base V2.2 `3211aeb54`. Worker KHÔNG xóa MVC, không tự
promote X-34, không merge/push/deploy/login. Ma trận nguồn
`verify386-basehosp-review100-matrix.md` (goal hidden_files) chỉ
đọc, không sửa.

## Quy trình 6 bước (senior tự approve)

1. Planning — recount độc lập từ hàng ma trận gốc + danh sách
   promote sau mốc; đếm lại inventory trên filesystem tại base;
   cleanup 6 worktree r171 đã merge, giữ 2 blocked.
2. Review — senior tự approve: phạm vi chỉ `docs/dot2996-*.md` +
   test dot2996 mới; không sửa `test-deploy-matrix.md` (parent
   fix counts sau merge như r171), không sửa src/script/pack;
   test khóa số base + sàn base+chính nó, không khóa cứng tổng
   biến động khi slice song song cùng thêm test (tránh vỡ merge).
3. Development — tài liệu này + test khóa
   `tests/unit/dot2996-basehosp-review172-matrix-counts.test.ts`
   (5 decl, họ family-review-parity vì tên chứa `review172`);
   cleanup wt-2983/2984/2985/2986/2989/2990.
4. Testing — targeted vitest dot2996 + eslint file test.
5. Review — recount đối chiếu header ma trận + dot2990 r171;
   counts đối chiếu filesystem base; cleanup verify từng wt.
6. Publishing — commit local chờ parent merge/push; HO71
   không đụng.

## Recount 460/461 mục

- Hàng gốc trong ma trận: `538 = 421 + 96 + 21` — 421 PASS +
  96 PARTIAL + 21 gồm 16 BLOCKED + 4 MISSING + 1 STUB
  (đếm trực tiếp 538 hàng A/X, 0 trùng id).
- Ký bỏ user 2026-12-25: `77 = 56 + 21` — 56 route chết (nằm
  trong 96 PARTIAL gốc) + 21 BLOCKED/MISSING/STUB.
- Promote sau mốc 421/96: 39 mục (X-02, A183, A014, X-07,
  A346, A401, A499, A163, A449, X-15, X-06, A021, A153, A154,
  A155, A157, X-03, A020, A211, X-16, A111, A113, A407, A081,
  A114, A115, A436, A442, A296, A426, A404, A403, X-26, X-23,
  X-22, X-04, X-09, X-36, X-21) → `421 + 39 = 460`.
- Đối chiếu phía PARTIAL: `96 = 39 + 56 + 1` — 39 promote +
  56 route chết ký bỏ + 1 còn lại (chỉ X-34).
- Tổng hiện hành: `538 = 460 + 1 + 77`, mẫu số hiệu lực
  `538 - 77 = 461` → **460/461 mục**. Không promote mới
  r168–r172 trong recount này; delta 0 mục, X-34 giữ PARTIAL,
  chưa chốt 461/461, chưa xóa Web MVC.

## Inventory counts tại base 3211aeb54

Đếm lại filesystem tại base (trước slice này), khớp
`docs/test-deploy-matrix.md` sau parent fix r171:

| Khóa đếm | Base | Sau test dot2996 (nếu merge một mình) |
|---|---:|---:|
| `unit-files` | 746 | 747 |
| `family-review-parity` | 494 | 495 |
| `unit-test-decls` | 4897 | 4902 |

Cách đếm như lock dot2548: `tests/unit/*.test.ts`; decl là
dòng `it(`/`test(` gồm `.each` chưa nhân hệ số; họ
family-review-parity là tên chứa `reviewNN` trừ lock
review83. Test dot2996 thêm đúng 1 file / 5 decl / họ
review-parity. Slice song song r172 cũng thêm test nên tổng
sau merge vòng sẽ cao hơn cột phải — parent fix
`test-deploy-matrix.md` sau merge (ngoài allowed paths của
slice này), lock dot2548 vẫn là cổng exact-match. Test
dot2996 khóa: số base 746/494/4897 ghi ở đây, inventory doc
không thấp hơn base và không cao hơn filesystem thật, tổng
thật không thấp hơn 747/495/4902.

## Cleanup worktree r171

Điều kiện từng wt: HEAD là ancestor của V2.2 + clean (chỉ
symlink node_modules untracked mới được unlink, không
`rm -rf` qua target); `git worktree remove` + `git branch -d`,
KHÔNG `--force`/`-D`. Kết quả:

- wt-2983 `699f6fb10` dot-2983-basehosp-review171-staging-pack:
  ancestor YES, clean, không symlink — removed, branch deleted.
- wt-2984 `8ad691bbf` dot-2984-basehosp-review171-dryrun-wired:
  ancestor YES, clean, không symlink — removed, branch deleted.
- wt-2985 `3eab59fbe` dot-2985-basehosp-review171-sso-tile-live:
  ancestor YES, clean, không symlink — removed, branch deleted.
- wt-2986 `580156d7e` dot-2986-basehosp-review171-ualogin-residual:
  ancestor YES, chỉ 2 symlink untracked
  (`nextjs/node_modules`, `nextjs/apps/web-base-hosp/node_modules`
  trỏ về main tree) — đã unlink từng symlink, target nguyên vẹn,
  removed, branch deleted.
- wt-2989 `cb8432c16` dot-2989-basehosp-review171-consult-saving-guard:
  ancestor YES, clean, không symlink — removed, branch deleted.
- wt-2990 `f4cb7424c` dot-2990-basehosp-review171-x34-gate-recount:
  ancestor YES, clean, không symlink — removed, branch deleted.
- wt-2987 `512edaccb` + wt-2988 `512edaccb`: blocked, giữ
  nguyên cả worktree lẫn branch, không đụng.

## Ngoài phạm vi slice này

Không sửa inventory doc/src/script/pack, không xóa Web MVC,
không deploy/login/build nặng. Parent là người duy nhất xóa
MVC khi X-34 đóng và verify hậu-xóa PASS.
