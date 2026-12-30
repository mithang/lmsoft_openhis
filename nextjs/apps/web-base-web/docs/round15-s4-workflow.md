# Vòng 15 slice S4 — họ F6 nhập xuất/chứng hậu/cấu hình toàn cục + F7 phục hồi phân loại phí/khoản thu

- **Nền:** V2.2 `e55bec24a`, branch `dot-r15-baseweb-s4-f6f7`,
  worktree riêng `~/workspace/wt-r15-s4`.
- **Phạm vi duy nhất:** họ F6 (LC-085 đến LC-099, đợt L6) và F7
  (LC-100 đến LC-112, đợt L7) trong `docs/livecheck112-plan.md`,
  gồm `cau-hinh-toan-cuc`, `phuc-hoi/phan-loai-phi`,
  `phuc-hoi/khoan-thu`, `du-lieu-co-ban/phuong-thuc-nhap-xuat`,
  `du-lieu-co-ban/chung-hau-dong-y`, `danh-muc-thu-phi` và
  `ChargeFeeBrowse` liên quan, test mới
  `tests/unit/dot-r15-s4-f6f7.test.ts` và tài liệu này. Không
  dựng nặng, không đăng nhập, không hợp nhất, không đẩy mã,
  không đụng HO71, không đụng họ khác.

## 1. Planning (kế hoạch)

Mục tiêu: audit an toàn ghi của hai họ rủi ro nhất còn lại —
cấu hình toàn cục ghi sai ảnh hưởng toàn hệ thống, khoản thu
phục hồi và hạng mục thu phí chạm mã/số tiền — đối chiếu từng
trang Next.js với controller và biểu mẫu gốc .NET, sửa defect
thật trong phạm vi file của họ, giữ premium ocean xanh biển +
trắng và tiếng Việt đủ dấu.

Đối chiếu gốc trước khi sửa:

- `SysMedicineStorageIOModeController` gốc chỉ có Index, Form,
  GetGridJson, GetFormJson, submitForm. Ma trận 112 mục
  LC-085 đến LC-089 cũng không có mục xóa. Nhưng trang Next.js
  khai `deleteAction: 'SysMedicineStorageIOMode_DeleteForm'`
  gọi action do lớp bọc HOSP.API tự thêm
  (`BaseController.Catalog.cs`), xóa cứng bản ghi
  (`repo.Delete(entity)`) mà gốc không cho phép — phương thức
  đang được phiếu kho tham chiếu có thể bị xóa mất dấu vết,
  trong khi gốc chỉ cho tắt trạng thái `zt`.
- Giao diện danh mục thu phí ghi cứng "57 nhóm" và "23949 hạng
  mục" — số liệu tổ chức mẫu tại thời điểm thăm dò dot-62,
  hiện như sự thật hiện tại kể cả khi dữ liệu thật đã đổi,
  trong khi trang đã có số đếm thật từ dữ liệu tải về.
- Hai trang F6 nhập xuất và chứng hậu là trang duy nhất trong
  họ còn hero trống (không intro, không note), thiếu thẻ
  premium và dải hướng dẫn như các trang anh em cấu hình toàn
  cục và phục hồi — giao diện đơn giản hơn mặt bằng premium
  ocean đã chốt.
- Các điểm tưởng là defect nhưng kiểm chứng gốc thì đúng, giữ
  nguyên: cờ `crkbz` rỗng hiện "Xuất kho" đúng formatter gốc
  `cellvalue == "0" ? "Nhập kho" : "Xuất kho"`;
  `CollectionMethod` 0 hiện "Thời lượng" đúng quy ước dot-1601
  (enum Service=1, Time=2, 0 là mặc định cũ); tỷ lệ tự trả
  `zfbl` âm là tự trả định mức hợp lệ (dot-1644) nên không
  chặn âm; `cxjje` chỉ giữ chữ số đúng handler gốc (dot-1773);
  giá trị cấu hình toàn cục bắt buộc đúng biểu mẫu gốc.

## 2. Review (senior tự approve)

Senior tự approve các quyết định sau, ghi tại đây:

1. Bỏ nút xóa phương thức nhập/xuất khỏi trang, khôi phục đúng
   thao tác gốc; ngừng dùng thì tắt Trạng thái. Không sửa lớp
   bọc API và allowlist BFF ở slice này vì đó là file dùng
   chung nhiều họ — ghi residual cho parent/tích hợp: action
   `SysMedicineStorageIOMode_DeleteForm` vẫn còn ở
   `BaseController.Catalog.cs` và `src/lib/base-actions.ts`,
   nên gỡ ở vòng tích hợp để đóng hẳn đường xóa cứng.
2. Bỏ số đếm cứng khỏi giao diện danh mục thu phí; số đếm hiển
   thị chỉ lấy từ dữ liệu thật. Không đổi API, phân trang hay
   `data-testid`.
3. Nâng hai trang F6 lên cùng mặt bằng premium ocean: hero có
   intro/note, thẻ premium, dải hướng dẫn ba bước và gợi ý khi
   bảng trống, nội dung đủ dấu, không thêm nút hay action mới.
4. Cấu hình toàn cục bổ sung cảnh báo không đổi mã của cấu hình
   đang dùng (các cổng tra tham số theo mã) vào dải hướng dẫn;
   không tự thêm cổng vai trò hay hộp xác nhận vì đó là thay
   đổi dùng chung ngoài phạm vi họ.
5. Test cũ `round13-s4-du-lieu.test.ts` đang chốt chuỗi giao
   diện cũ "Nhóm thu phí (57 nhóm)" thuộc defect số đếm cứng;
   slice này không sửa test cũ theo phạm vi được giao, tích
   hợp cập nhật một assert đó cùng lúc hợp nhất.

## 3. Development (phát triển)

- `src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx`: bỏ
  `deleteAction`, thêm hero intro/note, thẻ premium, dải hướng
  dẫn và ghi chú không xóa cứng trong cấu hình.
- `src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx`: thêm hero
  intro/note, thẻ premium và dải hướng dẫn; cấu hình dữ liệu
  giữ nguyên.
- `src/components/ChargeFeeBrowse.tsx` và
  `src/app/danh-muc-thu-phi/page.tsx`: bỏ số đếm cứng 57/23949
  khỏi tiêu đề, trạng thái rỗng, đoạn giới thiệu và chú thích.
- `src/app/cau-hinh-toan-cuc/page.tsx`: bổ sung cảnh báo không
  đổi mã cấu hình đang dùng vào dải hướng dẫn.
- `tests/unit/dot-r15-s4-f6f7.test.ts`: 10 test khóa các sửa
  trên và chốt phần đã đúng — cấu hình toàn cục bắt buộc
  mã/tên/giá trị và không nút xóa, chứng hậu AllowEdit rỗng là
  Không được sửa, phân loại phí/khoản thu bắt buộc mã/tên/mã
  vần, phương thức tính phí chỉ 1/2, phân loại phí bắt buộc,
  xóa phục hồi đúng gốc LC-105/LC-112, đơn giá bắt buộc hiện
  2 số lẻ, tỷ lệ tự trả âm giữ nguyên, nội dung đủ dấu.

## 4. Testing (kiểm thử)

Chạy targeted bằng vitest của ứng dụng trên worktree này (liên
kết `node_modules` từ cây chính chỉ để chạy test, không đưa
vào commit; không dựng Next.js, không đăng nhập):

- `dot-r15-s4-f6f7.test.ts`: **10/10 xanh**.
- Test liên quan sẵn có `dot3368` (premium dữ liệu cơ bản),
  `dot1626`, `dot1635`: **25/25 xanh** cùng lượt với test mới
  (tổng 35/35).
- Nhóm test chạm các trang họ này (dot1324, dot1343, dot1366,
  dot1391, dot1669, dot1710, dot1717, dot1722, dot1808,
  dot1856, dot225, manage-dot62, round13-s4): **90/92 xanh**.
  Hai test đỏ: `round13-s4-du-lieu` chốt chuỗi số đếm cứng cũ
  thuộc defect đã sửa (mục 2.5, tích hợp cập nhật);
  `dot1717` đỏ ở trang `ung-dung` ngoài phạm vi họ này, không
  do diff của slice (diff không chạm trang đó).

## 5. Review (rà soát sau kiểm thử)

Diff chỉ gồm năm file thuộc họ F6/F7/danh mục thu phí, một
test mới và tài liệu này. Không tự nâng PASS live cho mục
nào: đợt L6/L7 vẫn do người kiểm tra web chạy trực tiếp sau
khi parent hợp nhất, ghi cấu hình toàn cục và khoản thu chỉ
trên hàng giả đánh dấu rõ rồi khôi phục như kế hoạch 112 mục.

Residual giao parent/tích hợp, không tự sửa ngoài phạm vi:

1. Gỡ action `SysMedicineStorageIOMode_DeleteForm` khỏi lớp
   bọc HOSP.API và allowlist `src/lib/base-actions.ts` để đóng
   hẳn đường xóa cứng ngoài gốc (file dùng chung nhiều họ).
2. Cập nhật assert số đếm cứng trong
   `tests/unit/round13-s4-du-lieu.test.ts` khi hợp nhất.
3. Backend `SysGlobalConfig_SubmitForm` chưa tự kiểm tra bắt
   buộc mã/tên/giá trị (chỉ biểu mẫu client và kiểm tra trùng
   mã ở repo); gọi thẳng BFF vẫn ghi được giá trị rỗng. Cần
   slice backend riêng có phạm vi file dùng chung được giao.
4. Trang cấu hình toàn cục chưa có cổng vai trò quản trị riêng
   ngoài đăng nhập; ghi chú hiện tại chỉ là cảnh báo giao diện.

## 6. Publishing (phát hành)

Commit local trên branch `dot-r15-baseweb-s4-f6f7` cho parent
kiểm chứng và hợp nhất cùng các slice vòng 15. Slice không tự
hợp nhất, không đẩy mã, không xóa Web MVC.
