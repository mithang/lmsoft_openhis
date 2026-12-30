# Vòng 12 — Slice 1: sửa test đỏ còn lại của web-base-web

Branch: `dot-3417-baseweb-red-tests` (từ `26670d244`), worktree `wt-baseweb-r12-s1`.
Phạm vi cứng: chỉ `tests/` của `nextjs/apps/web-base-web` + tài liệu này.
Không sửa `src/`; nếu chứng minh được defect thật trong src thì báo controller, không tự sửa.
Không merge/push, không spawn, không đụng HO71, không commit `node_modules`/`.env.local`.

## 1. Planning

- Chạy toàn bộ unit test (`vitest run`, `tests/unit/**/*.test.ts`, 217 file) trên nền
  `26670d244` để lấy danh sách test đỏ hiện tại — không dựa vào báo cáo vòng trước.
- Với từng test đỏ: đọc assertion, đối chiếu sự thật hiện tại trong `src/` (và lịch sử
  merge gần đây: ocean components, round11 matrix, worktree cleanup) để phân loại:
  1. Assertion cũ/hết hạn (src đã đổi đúng theo vòng trước, test chưa theo kịp)
     → sửa assertion theo sự thật hiện tại, giữ nguyên độ chặt tương đương.
  2. Defect thật trong src → không sửa src, ghi rõ bằng chứng để báo controller.
- Cấm: xóa test, nới lỏng assertion vô căn cứ (vd đổi `toBe` thành `toBeTruthy`,
  bỏ kiểm tra nội dung), skip test để xanh.
- `node_modules` trong worktree là symlink tới repo chính để chạy vitest; gỡ trước
  khi commit, chỉ `git add` các file thuộc phạm vi.

## 2. Review (trước khi sửa)

- Senior tự duyệt kế hoạch: phạm vi tests-only là đúng chỉ đạo controller; tiêu chí
  chấp nhận là targeted PASS cho các file đã sửa + không làm đỏ thêm file nào khác
  (chạy lại toàn bộ suite nếu RAM/thời gian cho phép, tối thiểu chạy các file liên quan).
- Rủi ro chính: sửa assertion theo "sự thật" mà sự thật đó lại là regression chưa ai
  phát hiện. Giảm thiểu bằng cách đối chiếu từng thay đổi với commit vòng 10–11 đã
  được merge (ocean palette/components, diacritics, matrix) thay vì tin mù vào src.

## 3. Development

Nền `26670d244`: **41 test đỏ / 32 file** (1273 pass / 1314). Phân loại từng đỏ
đối chiếu src + lịch sử merge:

- **35 test assertion cũ** (31 file) — src đã đổi đúng ở vòng trước, test chưa
  theo kịp. Nhóm chính:
  - `setError(...)` → `failField(f.name/'ItemId', ...)` lỗi tại trường + focus
    (dot-3351): dot1444/1745/1886/1896/1906/1914, giữ nguyên văn thông điệp.
  - `window.confirm` → `OceanConfirmDialog` (dot-3365): dot1410, thêm khóa
    không còn `window.confirm`, vẫn cấm lộ GUID.
  - Placeholder tiếng Việt có dấu thêm vào field (dot-3374):
    dot455/1571/1655; `co-so/ung-dung` rời danh sách không-placeholder của
    dot1717 và được khóa đúng placeholder hiện tại, 5 trang còn lại giữ guard.
  - Placeholder ví dụ có dấu đầy đủ (dot-3398/3409): dot2059/3380.
  - Hex cứng → token ocean / ring rgb nhấn + outline đặc (dot-3412):
    dot3355/3359/3368/3375/3380/3390/3398 (DiagnoseLookup).
  - `globals.css` nhiều khối `@media print`/forced-colors xếp chồng; test cũ
    slice từ khối cuối (lớp dot-3410) nên không thấy rule vòng mình:
    dot3344/3357/3379/3396 trích mọi khối cân bằng ngoặc (`mediaBlocks`).
  - dot3391: quét teal/slate trên rule thật sau khi bỏ comment CSS (comment
    lớp dot-3410 nhắc "không teal" không phải màu dùng).
  - dot3367: 3 trang chuyển `PremiumCatalogHero` dùng chung, 2 trang hero
    inline; khóa cả hai dạng + tiêu đề nguyên văn.
  - dot1999: route 503 `clients-data` vẫn không tồn tại; chuỗi duy nhất còn
    lại là `data-testid="clients-data-panel"` của panel thật dot-3355, khóa
    đúng allowlist 1 file + caller `/api/base`, cấm `/api/clients-data`.
  - dot2099: `visit-num` fail-closed dot-3366 thay luật nén 0 — chuỗi
    hex/mũ/số nay phải ném lỗi tiếng Việt; số nguyên/null giữ nguyên.
  - dot2082 `postBase` body factory (dot-3382), dot2097 guard
    `n < 1 || n > 2147483647`, dot2110 fallback `describeOperationalError`
    (dot-3387), dot1953 `disabled={writeBusy}` 4→5 (nút Thêm mới trạng thái
    rỗng dot-3351), dot3398 scanner đích chạm nhận `min-h` ≥44px (LoginForm
    48px đạt chuẩn, không nới).
- **6 test defect thật trong src — GIỮ ĐỎ, không sửa src, báo controller:**
  `dot3403-baseweb-ocean-f3.test.ts` (cả 6). Bằng chứng: dot-3403 đã merge
  (`42ac9a571`, merge `967c3e60e`) với `SystemAppsClient`/`AppOrgAuthClient`
  có nút xóa từ khóa `apps-clear-search`, phân biệt rỗng thật/rỗng do lọc,
  vùng bảng `tabIndex={0}` + aria-label, `[overflow-wrap:anywhere]`,
  `.his-input`, nhãn "Thử tải lại danh sách", basis chống tràn 390px; bản
  hiện tại trên `26670d244` mất các phần này (dot-3407 khôi phục một phần
  retry/spinner). Đây là regression mất khi merge, sửa assertion theo hiện
  trạng sẽ là nới lỏng che defect nên không làm. Cần slice src khôi phục F3
  như dot-3416 đã khôi phục LoginForm.

## 4. Testing

- Trước: 41 đỏ / 32 file, 1273 pass / 1314 (vitest JSON).
- Targeted 31 file đã sửa: **178/178 PASS**.
- Toàn bộ suite sau sửa: **1308 pass, 6 đỏ** — đúng 6 test dot3403 defect src
  nêu trên, không đỏ mới. Tổng test giữ nguyên 1314 (không xóa test nào).

## 5. Review (sau khi sửa)

- Diff chỉ `tests/unit/` (31 file) + tài liệu này; 0 dòng `src/` bị chạm.
- Không xóa/skip test; mọi assertion mới khóa đúng chuỗi/giá trị hiện tại với
  độ chặt tương đương hoặc chặt hơn (thêm khóa phủ định ở dot1410/1999/2110/
  3355). Hai chỗ đổi luật có căn cứ ghi rõ trong test: dot2099 (fail-closed
  dot-3366) và dot3398 (48px ≥ 44px).
- Symlink `node_modules` dùng để chạy vitest đã gỡ trước commit.

## 6. Publishing

- Commit trên branch `dot-3417-baseweb-red-tests`, không merge/push
  (controller/parent verify rồi mới merge). Việc còn lại cho controller:
  slice khôi phục src F3 để 6 test dot3403 xanh lại.
