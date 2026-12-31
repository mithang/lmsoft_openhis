# Vòng 47 S2 web-base-web — accessibility phân trang

Quy trình: Planning → Review → Development → Testing → Review → Publishing
(parent merge/push; worker chỉ commit trên nhánh `dot-r47-baseweb-s2-a11y`).

## Planning / Review

- Rà soát toàn bộ `src/**/*.tsx` (trừ `Shell.tsx`) theo mẫu vòng 45–46:
  vùng cuộn ngang, đích chạm ≥44px, viền tiêu điểm, nhãn ô nhập,
  `aria-describedby`/`aria-labelledby` trỏ tới id thật, `th scope`,
  tương phản `aria-disabled:opacity-70` (đạt AA trên nền trắng).
- Phát hiện còn sót: vòng 43 S1 đã bỏ `aria-current="page"` khỏi nhãn
  trạng thái phân trang dạng chữ ở trang chủ (không phải liên kết),
  nhưng sáu nơi khác vẫn gắn. Thuộc tính này dành cho mục hiện tại
  trong tập liên kết điều hướng (menu/breadcrumb ở Shell); gắn lên
  dòng chữ "Trang x / y" khiến trình đọc màn hình công bố thừa và
  không nhất quán trong cùng cổng.
- Landmark phân trang của lưới dùng chung tên chung chung
  "Phân trang danh sách", không nêu danh mục như các lưới khác.

## Development

- Bỏ `aria-current="page"` khỏi nhãn trạng thái phân trang ở
  CatalogClient, UsersClient, BaseCrudClient, ChargeFeeBrowse,
  DiagnoseLookup, ServerPagedBrowse. Giữ nguyên `role="status"`,
  chữ "Trang x / y", đích chạm ≥44px, viền tiêu điểm khi tới biên
  và mọi handler phân trang — không đổi nghiệp vụ.
- `BaseCrudClient`: landmark đổi thành "Phân trang <tên danh mục>".
- Cập nhật các test cũ khóa hành vi cũ (dot-r23, round18, round19,
  r13-s6, round35-s3, round36-s5) và thêm guard
  `tests/unit/round47-s2-a11y.test.ts` quét toàn `src` trừ Shell.

## Testing

- Targeted vitest: test vòng 47 S2 + các test cũ đã cập nhật.
- Không login thật, không build nặng. Kiểm chứng trình đọc màn hình
  thật (NVDA/VoiceOver/Orca) vẫn BLOCKED trong VM này.
