# dot-3007 — X-34 freeze vòng 174 slice2 (web-base-hosp)

**460/461 mục** (số mục), **vòng 174** (số vòng) — hai số riêng,
không đọc lẫn. Chỉ X-34 còn PARTIAL, delta 0 mục vòng này.
Base V2.2 `6dac41850`. Worker KHÔNG xóa MVC, không tự promote
X-34, không merge/push/deploy/login/build, HO71 không đụng,
không ghi DB, chỉ portal web-base-hosp.

## Quy trình 6 bước (senior tự approve)

1. **Planning** — nhiệm vụ: xác minh freeze manifest
   153/19/114 khớp sha thật trên V2.2 hiện tại, đóng PENDING
   evaluator freeze nếu bằng chứng đủ. Chạy thật tại base:
   `x34-freeze-verify.mjs --check` **exit 1**, drift
   `filesystem-only: dot3003-...-launcher-net6.test.ts`;
   dry-run drift freeze 5 dòng + manifest lệch. Manifest
   153 **không** khớp inventory thật nữa.
2. **Review (senior tự approve)** — nguyên nhân: dot-3003
   (merge r173, sau mốc freeze dot-3002) đọc thật csproj cây
   Web gốc + launcher Web, là parity-read indirect thứ 135,
   không phải comment-only. Hai phương án: (a) tách chuỗi
   literal trong dot3003 để giấu entry, giữ 153 — bác bỏ vì
   test vẫn vỡ ENOENT sau xóa mà manifest không ghi, đúng
   kiểu PASS giả freeze phải chống; (b) regen manifest
   154/19/115 + cập nhật mọi số chốt freeze đồng bộ theo
   tiền lệ dot-2969/dot-2980 và quy tắc dot-3002 (đổi nội
   dung là script đỏ, regen + cập nhật số chốt cùng lúc) —
   chọn (b). Gate evaluator tách hai tầng trung thực:
   `G1-freeze-manifest` PASS bằng hash thật, `G1-freeze`
   (fixture/rewrite 135 parity-read + count-inventory +
   vắng Web ENOENT=0, gồm 37 base-web + 2 pds ngoài portal
   này) vẫn PENDING vì chưa chạy và không thuộc một slice
   một portal. Không định nghĩa lại gate để PASS giả.
3. **Development** — manifest regen thêm entry dot3003
   (parity-read/indirect/refs rỗng, sort đúng vị trí);
   `x34-freeze-verify.mjs` EXPECTED 154/135/96/115/122,
   parity không literal ref 46, byte + hash mới;
   `x34-deletion-dry-run.mjs` EXPECTED freeze + sha manifest
   + chuỗi FREEZE 154/135 + điều kiện present 154;
   evaluator `APPLIED_BASE_SHA=6dac41850`, gate
   `G1-freeze-manifest` máy-đọc từ inventory dry-run
   (manifest khớp + 154/135/19/115), detail tile/api cập
   nhật sự thật r173 đã merge; docs này + mục r174 trong
   parent-verify docs; test khóa dot3007. Tên cây Web gốc
   viết tách chuỗi trong test mới để không thành entry 155.
4. **Testing** — freeze-verify `--check` exit 0 drift 0;
   dry-run `--check` còn đúng 3 drift launcher net6/net8
   (EXPECTED stale sau dot-3003, thuộc slice api-baseline,
   slice này không sửa ngoài phạm vi freeze); evaluator
   NOT_READY 8 PASS / 3 PENDING / 1 FAIL (FAIL là G0-dry-run
   do 3 drift launcher đó); targeted vitest dot3007 +
   dot3002/dot3004 đã cập nhật số chốt; eslint file sửa.
5. **Review** — hash tính độc lập Python khớp script Node;
   diff chỉ file freeze/evaluator/docs/test của portal này.
6. **Publishing** — commit local chờ parent merge/push;
   xóa MVC vẫn chỉ parent khi mọi gate PASS thật.

## Bằng chứng tại base `6dac41850` sau regen

- Manifest **154 entry** duy nhất, đã sort, tồn tại thật
  154/154 = **135 parity-read** (base-hosp 96 / base-web 37
  / pds 2; direct 13 / indirect 122) + **19 comment-only**;
  entries base-hosp **115** (154/19/115 thay 153/19/114).
- Sha canonical metadata:
  `6a179ddb5577de67412c61f82d67ac80e7edee135d83c427c4fcaf9d9fcd9659`
  khớp trường manifest (trước regen inventory thật đã cho
  đúng sha này, manifest cũ 514d543a… lệch).
- Hash nội dung thật 154 file (1.289.687 byte):
  `f7434bf7b1465a319db5417833837f857dae7ec3bd3e97d96496b0b609399a85`.
- Hash sâu ref target không đổi (dot3003 refs rỗng):
  `b4485fe5644912f8d7259c6c9a6284b575fd2784c17b8e4d3b081639042ece49`;
  refs 184 lượt/78 subpath, literal 71/71 missing 0,
  template 7 (4 prefix tồn tại, 3 prefixless residual),
  46/135 parity-read không literal ref.
- Drift freeze = 0: freeze-verify `--check` exit 0;
  dry-run `freezeManifestMatches=true`, entries 154,
  keepFreezeMissing=0, missing rỗng; drift còn lại chỉ
  launcher (apiLauncherStaleNet6 1→0, Files 1→0,
  Net8Refs 0→1) do EXPECTED chưa cập nhật sau dot-3003.
- Evaluator: `G1-freeze-manifest` **PASS**, `G1-freeze`
  **PENDING** (fixture/ENOENT chưa chạy), verdict
  NOT_READY — không đủ bằng chứng PASS toàn gate freeze,
  ghi rõ thay vì đóng giả.

## Residual / việc parent

- Fixture/rewrite 135 parity-read + count-inventory + thử
  vắng Web unit 3 app ENOENT=0 vẫn là Pha 1 parent trước
  xóa; 37 base-web + 2 pds ngoài phạm vi portal này.
- Lock lịch sử assert 153/134/114 (dot2903…dot2992,
  dot2971, test-deploy-matrix) cần cập nhật 154/135/115
  như dot-2980 đã làm cho 153 — parent/slice lock kế tiếp,
  slice này chỉ cập nhật lock hiện hành dot3002/dot3004 +
  khóa mới dot3007.
- Drift launcher 3 trong dry-run EXPECTED: slice
  api-baseline cập nhật cùng baseline build/run.
- X-34 giữ PARTIAL 460/461; chốt 461/461 chỉ sau xóa +
  verify hậu-xóa do parent.
