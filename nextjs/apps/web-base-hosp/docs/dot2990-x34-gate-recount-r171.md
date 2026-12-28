# dot-2990 — X-34 gate recount vòng 171 (web-base-hosp)

**460/461 mục** (số mục), **vòng 171** (số vòng) — hai số riêng,
không đọc lẫn. Chỉ X-34 còn PARTIAL, delta 0 mục vòng này.
Tài liệu này chỉ recount + khóa gate list trước khi parent xóa
Web MVC; worker KHÔNG xóa MVC, không tự promote X-34, không
merge/push/deploy/login. Base V2.2 `512edaccb`. Respawn của
slice6 dot-2988 (blocked execution-risk, wt-2988 giữ nguyên).

## Quy trình 6 bước (senior tự approve)

1. Planning — recount độc lập từ mốc 421 PASS / 96 PARTIAL và
   danh sách promote sau mốc; gate list theo report slice6 r171
   đối chiếu pack Pha 0–6 / S1–S12 hiện hành tại base.
2. Review — senior tự approve: phạm vi chỉ docs/test mới
   dot2990; không sửa dry-run script, inventory, pack, Consult,
   UALogin, SSO; không khóa counts biến động của slice khác vào
   test, chỉ khóa số học recount + cấu trúc gate.
3. Development — tài liệu này + test khóa
   `tests/unit/dot2990-x34-gate-recount.test.ts`.
4. Testing — targeted vitest dot2990 + eslint file test.
5. Review — recount/gate đối chiếu pack/inventory/dot2957/
   dot2978 tại base; không mục nào lén PARTIAL ngoài X-34.
6. Publishing — commit local chờ parent merge/push; HO71
   không đụng.

## Recount 460/461 mục

- Tổng gốc: `538 = 460 + 1 + 77` — 460 PASS + 1 PARTIAL (chỉ
  X-34) + 77 SIGNED-OFF (56 route chết + 21 blocked, user ký
  bỏ 2026-12-25).
- Mẫu số hiệu lực: `538 - 77 = 461` → **460/461 mục**.
- Từ mốc 421 PASS / 96 PARTIAL: 39 promote sau mốc (X-02,
  A183, A014, X-07, A346, A401, A499, A163, A449, X-15, X-06,
  A021, A153, A154, A155, A157, X-03, A020, A211, X-16, A111,
  A113, A407, A081, A114, A115, A436, A442, A296, A426, A404,
  A403, X-26, X-23, X-22, X-04, X-09, X-36, X-21) →
  `421 + 39 = 460`.
- Đối chiếu phía PARTIAL: `96 = 39 + 56 + 1` — 39 promote +
  56 route chết ký bỏ + 1 còn lại (X-34). (21 blocked ký bỏ
  nằm ngoài 96 PARTIAL của mốc: STUB/MISSING/BLOCKED.)
- Không promote mới r168–r171: các slice chỉ sửa
  wiring/checkbox/counts/gate, delta 0 mục. Khóa recount
  dot2957 r167 vẫn đứng; vòng 171 không đổi số mục.

## Gate list trước parent xóa Web MVC

Kích hoạt ở 460/461 mục; xóa xong verify hậu-xóa PASS mới
chốt 461/461 mục — logic gate không vòng tròn. Trước đó
không chốt 461/461, X-34 giữ PARTIAL.

- GATE-1 Freeze (S3/Pha 1) — manifest 153 entry có sẵn nhưng
  freeze thật chưa chạy: 134 parity-read + count-inventory,
  thử vắng Web ENOENT=0, bằng chứng lưu theo app.
- GATE-2 Repoint (S5/S6/Pha 3) — URL production Next
  (host/TLS/cookie) chưa quyết; menu DB SELECT đối chiếu biên
  bản + backup + rollback SQL trước UPDATE, SELECT hậu-UPDATE;
  diff SSO/tile/mobile/nginx commit riêng. Tile/host SSO HOSP
  đã repoint sang Next 3533 ở code r170 (dot-2975) — phần code
  xong, chưa đóng gate live ở GATE-3.
- GATE-3 Tile/UALogin live (S4) — `legacyUaLoginWired=1` đã
  chốt r170 (dot-2978, blocker stale "chưa có route" đã bỏ);
  còn parent live-verify tile SSO sau repoint host không 404
  + luồng `/Login/UALogin` thật.
- GATE-4 API baseline (S7/Pha 2) — build API-only dotnet8
  dưới flock/RAM gate + `sln list` (không gate build toàn
  sln), probe hiệu chuẩn 404/400/401/405, sửa/verify launcher
  API stale net6.0 ở run-copy.
- GATE-5 Live (S8/S10) — live-check desktop+mobile sau login
  trước và sau xóa, session idle không timeout, 0 POST ghi
  ngoài ZZFAKE đảo ngược được; RAM ≥ gate, một build/lần.
- GATE-6 Rollback (Pha 6) — 3 lớp commit riêng
  (freeze+repoint → xóa cây+ref → chốt ma trận) để revert
  từng lớp; khôi phục menu DB từ backup bằng rollback SQL;
  khởi động lại Web 5233 bằng launcher đã khôi phục nếu fail;
  X-34 quay PARTIAL 460/461 mục, không chốt 461/461.
- GATE-7 Residual S12 — ZZFAKE=0 trước production;
  cron/watchdog/systemd ngoài repo còn trỏ 5233/
  `run-base-hosp.sh` phải rà xong trước xóa launcher Web.

## Ngoài phạm vi slice này

Không sửa dry-run script/inventory/pack (slice khác giữ),
không đụng Consult/UALogin/SSO, không xóa Web MVC/file nào,
không deploy/login/build. Parent là người duy nhất xóa MVC
sau khi GATE-1..GATE-7 đóng và verify hậu-xóa PASS.
