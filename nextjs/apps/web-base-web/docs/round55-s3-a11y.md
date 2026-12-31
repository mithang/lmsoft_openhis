# Vòng 55 S3 — accessibility/diacritics web-base-web

- Nền: `44bcaa9dc` trên `V2.2`, branch `dot-r55-baseweb-s3-a11y`,
  worktree riêng `~/workspace/wt-r55-s3`.
- Phạm vi duy nhất: focus, aria, đích chạm 44px, tương phản,
  tiếng Việt có dấu, 0 CJK. Không `Shell.tsx`, không
  `globals.css`, không merge/push, không đụng cây HO71.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing (commit branch
  để parent kiểm chứng; parent mới merge/push).

## 1. Planning (kế hoạch)

Rà toàn bộ `src/**/*.tsx` (trừ `Shell.tsx`) và chuỗi hiển thị
trong `src/**/*.ts` theo sáu trục: (a) focus-visible/outline,
tabIndex; (b) aria (role, nhãn, live region, trạng thái khóa);
(c) đích chạm ≥44px hai chiều; (d) tương phản chữ/nền và
placeholder theo WCAG AA; (e) tiếng Việt có dấu trong chữ
hiển thị/nhãn truy cập; (f) 0 ký tự CJK. Chỉ sửa khuyết thật,
không churn chỗ đã có quyết định trước (vd mức mờ khi khóa
vòng 39 S5 đã tính đạt AA).

## 2. Review (rà soát trước khi sửa)

- **Lỗi thật 1 — hộp alert trang chủ bọc liên kết hành động:**
  vòng 51 S3 đã đưa nút/liên kết ra ngoài `role="alert"` trong
  `src/components`, nhưng `src/app/page.tsx` còn 3 hộp
  `Mau3Alert` (banner nguồn dữ liệu, lỗi dạng bào chế, lỗi
  cách dùng thuốc) mỗi hộp bọc 2 liên kết hành động. Vùng live
  assertive chỉ nên bọc câu chữ lỗi; liên kết trong vùng live
  bị đọc dồn cùng thông báo và khó tới bằng điều hướng liên
  kết của trình đọc màn hình.
- **Lỗi thật 2 — nhãn ô tích khóa vẫn hiện bấm được:** ô tích
  khóa bằng `aria-disabled` nhưng nhãn bao quanh vẫn
  `cursor-pointer` + hover như bấm được ở `AppOrgAuthClient`
  (busy/staleAuth), khung ô tích biểu mẫu `BaseCrudClient`
  (saving) và hai nhãn ô tích xuất Excel `BaseDot160Tools`
  (busy). Nhãn cột xuất còn dùng selector theo `disabled` gốc
  trong khi ô tích chỉ có `aria-disabled` nên không bao giờ
  khớp. Nhãn chọn liên hệ `BaseCrudClient` đã đúng mẫu này.
- **Không thấy khuyết khác trong phạm vi:** 0 CJK trong `src`;
  chữ hiển thị/nhãn có dấu (cụm không dấu còn lại là route,
  testid, khóa tra cứu và tên dữ liệu gốc giữ nguyên văn);
  mọi màu chữ đang dùng đạt AA trên trắng/xám nhạt (thấp nhất
  `#5a6b76` trên trắng 5,53:1, placeholder thấp nhất 5,53:1);
  không `tabIndex` dương; tab dạng bào chế đủ
  tablist/tab/tabpanel + phím mũi tên/Home/End; liên kết mở
  thẻ mới có chữ sr-only; bảng có caption/region cuộn ngang
  nhận focus.
- **Giữ nguyên có chủ đích:** mức mờ `opacity-70` khi khóa ở
  nút đổi mật khẩu + 4 ô tích (vòng 39 S5 đã tính chữ trắng
  trên nền pha 5,09:1, đạt AA; khóa test vòng 39 giữ nguyên).
- **Residual ngoài phạm vi slice:** `ErrorState` của gói dùng
  chung `packages/ui-web` vẫn bọc nút "Thử lại" trong
  `role="alert"` (cùng họ lỗi 1) và dùng biểu tượng cảm xúc;
  sửa tại gói dùng chung ảnh hưởng mọi cổng nên để controller
  quyết định slice riêng, không sửa trong slice này. Kiểm
  chứng trình đọc màn hình thật vẫn BLOCKED trong VM (không
  NVDA/VoiceOver/Orca).

## 3. Development (phát triển)

- `src/app/page.tsx`: 6 liên kết hành động chuyển ra ngoài 3
  hộp `AppAlert`, nằm ngay dưới hộp trong cùng hộp chứa giữ
  nguyên `data-testid` (`jwt-blocked-banner`,
  `formulations-error`, `drug-usage-error`), giữ nguyên href
  và chữ; thêm `min-w-[44px]` + căn giữa cho đủ đích chạm
  44px hai chiều như mẫu `VisitNumChart` vòng 51.
- `AppOrgAuthClient`, `BaseCrudClient`, `BaseDot160Tools`:
  con trỏ/hover của nhãn ô tích theo đúng điều kiện khóa
  (`cursor-not-allowed` khi khóa, `cursor-pointer` + hover
  khi dùng được); bỏ selector chết theo `disabled` gốc. Không
  đổi guard chặn đổi lựa chọn, logic, API, nhãn hay testid.

## 4. Testing (kiểm thử)

- Guard mới `tests/unit/round55-s3-a11y.test.ts` (8 test):
  viết trước, đỏ 6/8 trên nền `44bcaa9dc`, xanh 8/8 sau sửa.
  Khóa: 3 hộp alert trang chủ không bọc Link/nút, 6 liên kết
  ngoài hộp giữ href/chữ/testid, đích chạm 44px + focus đặc
  2px + tương phản AA, nhãn ô tích khóa đúng điều kiện, quét
  0 CJK + không tabIndex dương toàn `src` (trừ Shell).
- Test liên quan chạy cùng: vòng 51 S3, vòng 34 S3, vòng 39
  S5, vòng 53 S4, dot3387, vòng 43 S1 — 54/54 xanh. Ba khóa
  cũ ghim chuỗi lớp nhãn ô tích (dot-r22 S4, dot3359, vòng 49
  S3) cập nhật theo con trỏ điều kiện vòng 55.
- Chạy rộng 55 file test a11y/diacritics/home: 484/494 xanh;
  10 fail gồm 4 khóa cũ đã cập nhật ở trên và 6 fail có sẵn
  trên nền `44bcaa9dc` (kiểm chứng lại ở cây chính: tài liệu
  vòng 54 research bị quét dấu, `src/lib/csrf.ts` bị quét từ
  mượn, khóa trang chủ vòng 35) — không do slice này.
- `tsc --noEmit` phạm vi app: sạch, 0 lỗi.
- Không build/login/POST thật trong slice này (RAM dùng
  chung, web-checker live của vòng kiểm chứng sau merge).

## 5. Review (rà soát sau sửa)

- Đối chiếu diff: chỉ `src/app/page.tsx`, 3 component nhãn ô
  tích, guard test và tài liệu này; không `Shell.tsx`/
  `globals.css`, không đổi logic/API/route/nhãn/testid.
- Liên kết ngoài hộp alert vẫn kề hộp lỗi theo thứ tự đọc và
  thứ tự Tab; hộp chứa giữ nguyên nên e2e/live-check theo
  testid không đổi.

## 6. Publishing (xuất bản)

Commit trên branch `dot-r55-baseweb-s3-a11y` để parent kiểm
chứng, merge và push; worker không tự merge/push. Web-checker
live cần xác nhận sau merge: trang chủ khi có nguồn lỗi —
liên kết hành động Tab tới được ngay sau hộp cảnh báo, đích
chạm ≥44px desktop + mobile; nhãn ô tích khi đang lưu/xuất
hiện con trỏ cấm, hết bận trở lại con trỏ bấm được.
