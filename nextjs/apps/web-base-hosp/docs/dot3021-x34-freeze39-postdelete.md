# dot-3021 — X-34 freeze 39 parity base-web/pds hậu-xóa (slice1)

Base V2.2 `3345d69db`, branch `dot-3021-basehosp-x34post-freeze39`,
worktree riêng (sparse: text + 3 app + packages, full checkout
vượt disk quota). Chỉ portal web-base-hosp + 39 test parity
base-web/pds thuộc X-34 của portal này. Không merge/push,
không xóa thêm, HO71 không đụng, không cap SQL, không login.

## Quy trình 6 bước (senior tự approve)

1. **Planning** — hậu-xóa cây Web MVC đã vắng, nhưng manifest
   archive 115 còn 39 parity-read (base-web 37 + pds 2) đọc
   cây đã xóa: baseline evaluator chỉ còn G1-freeze PENDING,
   mẫu dot1949 FAIL ENOENT thật. Freeze-verify/dry-run exit 0
   nhờ bỏ qua drift hậu-xóa — PASS giả nếu chỉ nhìn exit code.
2. **Review (senior tự approve)** — rewrite 64 literal code
   trong 39 file sang snapshot `fixtures/x34-web-snapshot`
   (dot-3016, verbatim hash khóa), giữ comment lịch sử.
   Manifest 115 giữ archive, không regen/xóa lịch sử.
   Sửa stale lock: evaluator đòi parity 39 mới PASS manifest
   (freeze xong thành PENDING giả); dry-run hậu-xóa chốt
   parity/direct/indirect/ref = 0; freeze-verify hậu-xóa
   FAIL nếu derived parity > 0 hoặc ref thiếu trong snapshot.
   Bác bỏ sửa hàng loạt lock lịch sử r160–r174 (đỏ sẵn
   hậu-xóa vì webFiles/blocker cũ, ngoài phạm vi slice1,
   dễ chồng slice anh em) — ghi residual cho parent.
3. **Development** — 39 file (64 dòng), 3 script `x34-*`,
   lock dot3002/dot3007/dot3017 cập nhật hậu-xóa, lock mới
   dot3021, docs đính chính. Counts: unit-files 768 → 769,
   unit-test-decls 5016 → 5021, family-domain-early
   112 → 113 (parent fix counts khi merge nếu lệch).
4. **Testing** — targeted: 39 file base-web/pds PASS
   (37 file/191 test + 2 file/6 test, ENOENT=0), lock
   dot2548/dot3002/dot3007/dot3016/dot3017/dot3019/dot3021,
   dry-run/freeze-verify/evaluator `--check` exit 0,
   evaluator READY (G1-freeze PASS), eslint file sửa.
5. **Review** — diff chỉ 39 test parity + scripts/docs/test
   freeze của web-base-hosp; derived entries 83 comment-only
   (base-hosp 76 + base-web 7 + pds 0), parity-read 0;
   manifest archive sha `2dbdc66e…` không đổi, content hash
   regen `054a233a…` (899998 byte).
6. **Publishing** — commit local chờ parent merge/push;
   worker không merge/push/xóa thêm.

## Residual / việc parent

- Lock lịch sử X-34 r160–r174 (dot2903…dot3012) đỏ sẵn
  hậu-xóa tại base (webFiles 309, blocker 4, freeze 39 cũ):
  cần sweep riêng cập nhật hậu-xóa, slice1 chỉ sửa lock
  freeze-specific dot3002/dot3007/dot3017 + lock mới.
- Snapshot là bản đóng băng: sửa assert parity sau này phải
  đối chiếu snapshot, không còn gốc sống.
- Verify API build/probe + live Next + ZZFAKE=0 vẫn là
  việc parent/slice khác trước chốt cuối.
