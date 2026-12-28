# dot-3016 — X-34 freeze snapshot parity base-hosp

**460/461 mục** (số mục), X-34 còn PARTIAL, delta 0 mục.
Base V2.2 `2cd7ce9de`. Worker KHÔNG xóa MVC, không merge/push,
HO71 không đụng, chỉ `nextjs/apps/web-base-hosp`.

## Quy trình 6 bước (senior tự approve)

1. **Planning** — freeze manifest tại base: 154 entry =
   135 parity-read (base-hosp 96 / base-web 37 / pds 2) +
   19 comment-only. Slice này chỉ base-hosp: 96 parity-read +
   `scripts/count-inventory.mjs` phải thôi đọc cây Web gốc để
   sau xóa MVC không ENOENT. 37 base-web + 2 pds ngoài phạm vi,
   freeze theo app ở slice sau.
2. **Review (senior tự approve)** — phương án snapshot fixture
   toàn cây (309 file tracked, 2.218.834 byte) tại
   `fixtures/x34-web-snapshot/` (ngoài `tests/`, `src/`,
   `public/`: không thành freeze entry, không ship/serve).
   Bác bỏ shim monkey-patch `fs` trong vitest setup (named
   import ESM + subprocess không chặn chắc, che drift) và bác
   bỏ copy nguyên binary/appsettings: 19 file binary
   (png/jpg/gif) là placeholder rỗng giữ tên (test chỉ đếm tên
   wwwroot; không copy logo/seal vendor), `appsettings.json`
   chỉ giữ cấu trúc/tên key + độ dài mảng, giá trị redact
   (test dot2525 chỉ đọc tên key). 289 file text verbatim.
   Hash từng file (origin + snapshot) khóa ở
   `fixtures/x34-web-snapshot-manifest.json`.
3. **Development** — rewrite 96 parity test sang snapshot
   (helper `hosp()` + path literal + segment join + csproj;
   doc-string lịch sử tách chuỗi), `count-inventory.mjs` đếm
   trên snapshot; regen freeze manifest 115 entry =
   39 parity-read (base-web 37 + pds 2, base-hosp **0**) +
   76 comment-only, sha canonical
   `2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a`;
   cập nhật EXPECTED/strings của `x34-freeze-verify.mjs`,
   `x34-deletion-dry-run.mjs` (kèm exclusion snapshot khỏi
   scan ref sống/HintPath/consumer — snapshot không phải
   consumer thật) và evaluator `x34-parent-verify-r169.mjs`
   (gate `G1-freeze-manifest` + detail `G1-freeze` còn 39).
4. **Testing** — targeted vitest 96 parity test + lock test
   dot3016 + các lock freeze liên quan; thử vắng cây Web
   trong worktree này (dời cây Web đi, chạy lại 96 test +
   count-inventory, khôi phục bằng git) chứng minh
   ENOENT=0 phía base-hosp; `x34-freeze-verify.mjs --check`
   exit 0 drift 0.
5. **Review** — diff chỉ trong portal; 0 dòng code test
   base-hosp còn literal cây Web (chỉ comment lịch sử =
   comment-only); snapshot verbatim khớp origin từng hash
   khi origin còn tồn tại (lock dot3016 kiểm, vắng origin
   thì kiểm hash snapshot nội bộ).
6. **Publishing** — commit local chờ parent merge/push;
   xóa MVC vẫn chỉ parent khi mọi gate PASS thật.

## Residual / việc parent

- Còn 39 parity-read (base-web 37 + pds 2) đọc cây Web —
  freeze theo app trước xóa; `G1-freeze` giữ PENDING tới khi
  39 đó xong + thử vắng Web unit 3 app.
- Drift có sẵn tại base, ngoài slice: dry-run launcher net6
  (apiLauncherStaleNet6/Files/Net8Refs), `count:inventory`
  pages 69 vs chốt 68. Không sửa riêng cho khớp trong slice
  freeze.
- X-34 giữ PARTIAL 460/461; chốt 461/461 chỉ sau xóa +
  verify hậu-xóa do parent.

## Đính chính dot-3021 (freeze 39 hậu-xóa)

Residual "còn 39 parity-read base-web/pds" ở trên đã đóng
tại base `3345d69db` hậu-xóa: 39 file rewrite sang snapshot
này, derived parity-read 0, unit 39/39 PASS ENOENT=0,
evaluator G1-freeze PASS. Manifest 115 giữ archive lịch sử.
Chi tiết `docs/dot3021-x34-freeze39-postdelete.md`.
