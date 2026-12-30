# Vòng 13 slice S3 (thay thế S3b) — họ F3 cơ sở và ứng dụng

- **Nền:** V2.2 `fcb9e9ebb`, branch `r13-baseweb-s3b-co-so-ung-dung`,
  worktree `~/workspace/wt-r13-s3b`. Worktree/branch S3 trước
  (`wt-r13-s3`) bị chặn cảnh báo rủi ro thực thi nên không đụng tới.
- **Phạm vi duy nhất:** `src/app/co-so/**`, `src/app/ung-dung/**`,
  `src/components/OrgsClient.tsx`, `TopOrgsClient.tsx`,
  `SystemAppsClient.tsx`, `AppOrgAuthClient.tsx`, test riêng
  `tests/unit/round13-s3-co-so-ung-dung.test.ts` và tài liệu này.
  Không hợp nhất, không đẩy mã, không đụng HO71, không dựng bản
  dựng Next.js trong slice này.

## 1. Planning (kế hoạch)

Mục tiêu: giao diện premium xanh biển và trắng sạch, tiếng Việt có
dấu đầy đủ cho họ F3, hỗ trợ đợt kiểm tra trực tiếp L2 gồm 16 mục
LC-024 đến LC-039 (cơ sở, ứng dụng, ủy quyền cơ sở cho ứng dụng),
và sửa test đỏ liên quan.

Rà soát trước khi sửa cho thấy hero, thẻ hướng dẫn và bảng quản trị
đã ocean từ các vòng trước, nhưng test `dot-3403-baseweb-ocean-f3`
(vòng 10) **đỏ 6/9 trên nền `fcb9e9ebb`**: các cải tiến F3 của
vòng 10 (nút xóa từ khóa, phân biệt rỗng thật với rỗng do lọc,
vùng bảng cuộn ngang focus được bằng bàn phím, nhãn `basis` chống
tràn màn hình 390px, `.his-input`, ring focus ocean cho mọi nút)
đã mất khi hợp nhất các vòng sau, trong khi test vẫn còn. Các test
liên quan khác (dot-3363, dot-3370, dot-3387, dot-3391, dot-3397,
dot-3412, dot-3418, dot-3419, dot-3347, dot-3350) đều xanh trước
khi sửa. Khoảng trống phụ: hero hai trang ứng dụng thiếu
`aria-labelledby`, hai trang cơ sở con thiếu thẻ hướng dẫn,
trường tên/địa chỉ máy chủ ở trang ứng dụng thiếu placeholder có
dấu, nút "Xem" chưa khai `aria-expanded`/`aria-controls`.

## 2. Review (senior tự approve)

Mẫu giao diện quản trị HIS/EMR đã được senior duyệt ở các vòng
trước và giữ nguyên: hero gradient xanh biển nghiêm túc, thẻ
hướng dẫn trắng viền ocean vạch gradient, mục đánh số tra cứu
trước quản trị sau, bảng trắng cuộn ngang, đỏ chỉ dành cho lỗi và
thao tác phá hủy. Senior tự approve các quyết định sau, ghi tại
đây:

1. Khôi phục đúng các cải tiến F3 vòng 10 đã mất thay vì sửa test
   dot-3403 cho khớp mã hiện tại, vì chúng phục vụ trực tiếp tiêu
   chí L2 (tìm kiếm đúng, trạng thái rỗng trung thực, không lỗi
   giao diện trên máy tính và điện thoại).
2. Hòa giải với dot-3418 vòng 12: ô nhập giữ ring accent kèm
   outline primary khi focus bằng bàn phím; mọi nút dùng ring
   focus `ocean-primary` đặc (đạt tương phản chỉ báo focus), kể cả
   nút thử tải lại và nút hủy tất cả — viền/chữ đỏ vẫn giữ để nhận
   diện lỗi và phá hủy.
3. Áp cùng chuẩn cho `OrgsClient` (cùng họ F3, hiện không còn
   trang nào dùng trực tiếp nhưng vẫn thuộc phạm vi slice) để
   không lệch chuẩn giữa các component.
4. Không đổi logic, API, route, form-binding, testid cũ; chỉ thêm
   testid mới cho nút xóa từ khóa. `TopOrgsClient` giữ nguyên
   placeholder gốc "Tên/Mã" đúng màn hình gốc (dot-3350) nên không
   cần sửa tệp này.

## 3. Development (phát triển)

- `SystemAppsClient.tsx` và `OrgsClient.tsx`: gốc `min-w-0
  max-w-full`, nhãn tìm kiếm `basis-64`, ô nhập `type="search"` +
  `.his-input`, nút "Xóa từ khóa" khi đang lọc, vùng bảng
  `tabIndex={0}` kèm nhãn cuộn ngang, tên dài tự ngắt
  `[overflow-wrap:anywhere]`, nút "Xem" khai
  `aria-expanded`/`aria-controls`, panel chi tiết gắn
  `aria-labelledby` tới tiêu đề, rỗng thật ("Chưa có ứng dụng nào
  đang hoạt động" / "Chưa có cơ sở nào") khác rỗng do lọc, nút lỗi
  đổi thành "Thử tải lại danh sách".
- `AppOrgAuthClient.tsx`: bỏ `min-w-64` cứng, nhãn ứng dụng
  `basis-64` và nhãn tìm kiếm `basis-56`, select/ô nhập
  `.his-input`, danh sách cơ sở `overflow-x-hidden`, tên cơ sở tự
  ngắt, trạng thái không khớp từ khóa có nút "Xóa từ khóa", mọi
  nút ring focus ocean-primary.
- `src/app/ung-dung/page.tsx` và `src/app/ung-dung/co-so/page.tsx`:
  hero gắn `aria-labelledby` tới `h1`, bổ sung placeholder tiếng
  Việt có dấu cho tên ứng dụng và địa chỉ máy chủ.
- `src/app/co-so/chi-tiet/page.tsx` và
  `src/app/co-so/ung-dung/page.tsx`: thêm thẻ hướng dẫn premium
  ocean (tra cứu trước, kiểm tra trước khi lưu, phân biệt trạng
  thái rỗng; phạm vi, cấp quyền toàn bộ, thu quyền toàn bộ) cùng
  mẫu với trang ứng dụng.
- Test riêng `tests/unit/round13-s3-co-so-ung-dung.test.ts` chốt
  ánh xạ LC-024 đến LC-039, hero/thẻ hướng dẫn, không
  teal/amber/CJK, và các trạng thái F3 đã khôi phục.

Ánh xạ L2 họ F3 (PASS-code, chưa phải bằng chứng trực tiếp):
LC-024/027 lưới cơ sở cấp cao nhất chỉ đọc (`Organize_GetGridJson`
qua `TopOrgsClient`); LC-025/028/029 biểu mẫu cơ sở
(`Organize_GetFormJson`/`Organize_SubmitForm` ở cây quản trị);
LC-026 chi tiết cơ sở; LC-030/036/037 ủy quyền từng cơ sở
(`Organize_GetAuthOrganizeList`,
`Application_UpdateAuthOrganizeList` qua `AppOrgAuthClient`);
LC-031 đến LC-035 ứng dụng (`Application_GetGridJson`/
`GetFormJson`/`SubmitForm`); LC-038/039 cấp và thu quyền mọi cơ
sở (`Application_AuthAllOrganize`/
`Application_AuthCancelAllOrganize`).

## 4. Testing (kiểm thử)

Test targeted nhẹ bằng vitest của ứng dụng (không dựng Next.js):
test riêng của slice, dot-3403 (trước đỏ 6/9), và các test liên
quan dot-3347, dot-3350, dot-3363, dot-3370, dot-3387, dot-3391,
dot-3397, dot-3412, dot-3418, dot-3419, orgs-dot124,
reg-apps-dot123, dot-3374, dot-3398, dot-3411. Kiểm tra cú pháp
TSX bằng bộ chuyển đổi TypeScript cho 8 tệp đã sửa/thêm.

## 5. Review (rà soát sau kiểm thử)

Kết quả chạy thật trên worktree này: đợt một 7 tệp 46/46 xanh
(test riêng 8/8, dot-3403 từ đỏ 6/9 thành 9/9); đợt hai 10 tệp
76/77 xanh, 1 đỏ còn lại thuộc `dot-3398` kỳ vọng chuỗi ring cũ
trong `DiagnoseLookup.tsx` — tệp ngoài phạm vi slice, đã đỏ sẵn
trên nền `fcb9e9ebb` (dot-3418 đổi ring sang accent nhưng chưa
cập nhật kỳ vọng dot-3398), slice này không sửa ngoài phạm vi và
báo parent xử lý ở slice sở hữu component đó. Cú pháp TSX 8/8 tệp
đạt. Diff chỉ trong phạm vi đã khai, không đổi logic/API/route.
Đợt L2 trực tiếp LC-024 đến LC-039 vẫn
chờ L1 đạt và người kiểm tra web trực tiếp chạy trên bản dựng đã
hợp nhất; slice này không tự nâng PASS live cho mục nào.

## 6. Publishing (phát hành)

Commit local trên branch `r13-baseweb-s3b-co-so-ung-dung` cho
parent kiểm chứng, hợp nhất và đẩy mã. Slice không tự hợp nhất,
không đẩy mã, không xóa Web MVC.
