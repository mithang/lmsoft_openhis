# dot-3002 — X-34 freeze thật vòng 173 slice3 (web-base-hosp)

**460/461 mục** (số mục), **vòng 173** (số vòng) — hai số riêng,
không đọc lẫn. Chỉ X-34 còn PARTIAL, delta kỳ vọng 0 mục vòng
này: freeze thật là điều kiện chuẩn bị trước xóa, không tự đóng
X-34. Base V2.2 `56b6f4ed8`. Worker KHÔNG xóa MVC, không tự
promote X-34, không merge/push/deploy/login/build, HO71 không
đụng, không đụng mobile/nginx/dry-run chính/evaluator/launcher/
Shell.

## Quy trình 6 bước (senior tự approve)

1. **Planning** — đọc manifest freeze + dry-run chính (chỉ đọc)
   + lock test dot2910/dot2971/dot2992 tại base. Phát hiện lỗ
   hổng: hash trong manifest chỉ là canonical metadata
   `file|cls|mode|refs` — file entry đổi nội dung mà giữ nguyên
   refs, hoặc file gốc bị ref đổi nội dung, đều không bị phát
   hiện; template ref cũng chưa được kiểm prefix. Nghiên cứu
   mẫu tương tự: lockfile của pnpm/npm khóa integrity hash theo
   nội dung từng package, và `git hash-object`/merkle tree khóa
   nội dung từng file — áp dụng cùng nguyên tắc: hash bytes thật
   từng entry + hash sâu từng ref target, aggregate một hash.
2. **Review (senior tự approve)** — phạm vi chỉ
   `scripts/x34-freeze-verify.mjs` mới (read-only, độc lập, không
   sửa dry-run chính để tránh chồng slice sở hữu dry-run) + tài
   liệu này + test dot3002. KHÔNG sửa manifest: thêm field vào
   entries sẽ làm dry-run chính báo manifest lệch (nó so
   `JSON.stringify(entries)` nguyên trạng); số chốt content/ref
   hash nằm trong script verify + tài liệu này, đổi nội dung là
   script đỏ buộc regen manifest + cập nhật số chốt cùng lúc.
   Tên cây Web gốc viết tách chuỗi trong script/test/doc để
   chính slice này không thành entry freeze/historical mới.
3. **Development** — script verify: suy lại freeze entries từ
   filesystem/git theo cùng luật phân loại của dry-run, so
   nguyên trạng với manifest (drift từng file); hash bytes thật
   153 file entry; literal ref kiểm tồn tại + hash sâu (file:
   bytes; thư mục: danh sách đường dẫn tương đối đã sort + hash
   từng file); template ref kiểm prefix tĩnh; exit 1 khi
   drift/missing/hash lệch với `--check`, `--json` cho máy đọc.
4. **Testing** — script `--check` exit 0 tại base; probe âm:
   thêm tạm 1 file test nhắc cây Web → script exit 1,
   `drift=[filesystem-only: ...]`, xóa probe khôi phục sạch;
   dry-run chính `--json --check` exit 0 drift/missing rỗng
   (đối chiếu độc lập, không sửa); targeted vitest dot3002 +
   eslint file test/script.
5. **Review** — hash content/ref tính lại độc lập bằng Python
   (thuật toán khác, cùng định nghĩa canonical) khớp script
   Node; số đếm đối chiếu manifest + dry-run + dot2992.
6. **Publishing** — commit local chờ parent merge/push; xóa MVC
   thật vẫn chỉ parent khi gate đủ, worker không xóa.

## Bằng chứng tại base `56b6f4ed8`

- Manifest: **153 entry** duy nhất, đã sort theo file, tồn tại
  thật **153/153** trên đĩa; **134 parity-read** (base-hosp 95 /
  base-web 37 / pds 2; direct 13 / indirect 121) + **19
  comment-only**; entries base-hosp 114; trường `base` giữ mốc
  đóng băng gốc `986cb168e` (không phải drift).
- Hash canonical metadata tính lại khớp trường `sha256`:
  `514d543af761d05853accda257cd0c269832dc8fffd78fab315ede722d90383c`.
- **Hash nội dung thật** 153 file entry (tổng 1.286.112 byte,
  canonical `file|sha256(bytes)` từng dòng, sort theo file):
  `befbf99190e610a55c93506908e01e0a328c9aaa9d33d81939dc925b1e8aeb71`
  — Python độc lập cho cùng kết quả.
- Parity-read refs: **184 lượt / 78 subpath duy nhất** =
  **71 literal** (tồn tại **71/71**, missing 0; trong đó 4 ref
  thư mục bao 284 file con) + **7 template** (4 có prefix tĩnh,
  prefix tồn tại 4/4; 3 không prefix là residual trung thực —
  đường dẫn dựng lúc chạy, không kiểm tĩnh được, chỉ khóa được
  qua hash nội dung của chính file test chứa nó).
- **Hash sâu ref target** 71 literal (canonical
  `ref|file|sha256` hoặc `ref|dir|sha256(danh sách con đã sort)`):
  `b4485fe5644912f8d7259c6c9a6284b575fd2784c17b8e4d3b081639042ece49`
  — Python độc lập khớp sau khi chuẩn hóa sort danh sách con
  (bản đầu lệch do thứ tự duyệt thư mục khác nhau giữa hai
  ngôn ngữ; đã sửa định nghĩa canonical thành sort toàn bộ,
  không sửa số cho khớp).
- **45/134 parity-read không có literal ref** (đường dẫn dựng
  bằng join/biến) — vẫn được khóa bằng hash nội dung entry,
  nhưng target của chúng không liệt kê tĩnh được; ghi rõ để
  parent freeze thật không tưởng đã phủ 134/134 target.
- **Drift = 0**: inventory suy lại từ filesystem khớp manifest
  nguyên trạng từng entry; dry-run chính `--check` exit 0,
  `drift=[]`, `missing=[]`, `freezeManifestMatches=true`.
- Probe âm phân biệt được: file test tạm nhắc cây Web làm
  script exit 1 với drift `filesystem-only` đúng file đó;
  gỡ probe xong `--check` exit 0 trở lại, cây làm việc sạch.

## Residual / việc parent

- Freeze thật theo nghĩa fixture/rewrite 134 parity-read +
  `count-inventory.mjs` để vắng cây Web vẫn ENOENT=0 vẫn là
  việc parent trước lệnh xóa; slice này khóa bằng chứng hash/
  drift để parent biết chính xác tập file phải freeze và phát
  hiện mọi thay đổi sau mốc này.
- 3 template ref không prefix + 45 parity-read không literal
  ref: target chỉ lộ lúc chạy test; parent freeze cần chạy
  thử vắng cây Web trong worktree thử để bắt ENOENT còn lại.
- X-34 giữ PARTIAL; chốt 461/461 chỉ sau xóa + verify hậu-xóa
  do parent thực thi.

## Đính chính r174 (dot-3007, base `6dac41850`)

Số 153/134/114 và hash `514d543a…`/`befbf991…` ở trên là
mốc r173. Sau merge dot-3003, manifest regen
154/135/115: sha canonical
`6a179ddb5577de67412c61f82d67ac80e7edee135d83c427c4fcaf9d9fcd9659`,
content hash
`f7434bf7b1465a319db5417833837f857dae7ec3bd3e97d96496b0b609399a85`,
ref-target không đổi. Chi tiết
`docs/dot3007-x34-freeze-r174.md`.

## Đính chính dot-3016 (freeze snapshot base-hosp)

96 parity-read base-hosp + count-inventory đã freeze sang
snapshot; manifest 115 = 39 parity-read (base-web 37 + pds 2)
+ 76 comment-only, sha canonical
`2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a`,
content hash `6afffc47b256cd5759d14268a89be9b7d60f718de18fd557e3d6d8aa7943155f` (899550 byte),
ref-target `f7536d437e6b7662cb8e2c3efb8c29bc819eba3a7c0613b1709ca6bba654b82c`.
Chi tiết `docs/dot3016-x34-freeze-snapshot.md`.

## Đính chính dot-3021 (freeze 39 hậu-xóa, base `3345d69db`)

39 parity-read base-web 37 + pds 2 đã freeze sang snapshot
`fixtures/x34-web-snapshot` (64 literal code), derived
parity-read còn **0** cả 3 app, derived entries 83
comment-only. Manifest 115 giữ làm archive lịch sử, sha
canonical không đổi. Content hash regen
`054a233aedb5e6729e3269b62a9e48513ed00a88c8a16ae2e229d39c6280fbd6`
(899998 byte, +448 do rewrite path). Cây gốc đã xóa nên
ref-target hash rỗng
`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`;
literal ref archive 29/29 + template prefix 1/1 tồn tại
trong snapshot, freeze-verify `--check` exit 0. Chi tiết
`docs/dot3021-x34-freeze39-postdelete.md`.
