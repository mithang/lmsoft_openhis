# Vòng 17 slice S3 — sẵn sàng live L6 họ F6 nhập xuất/chứng hậu/cấu hình toàn cục (web-base-web)

- **Nền:** `38451034c`, branch `dot-r17-baseweb-s3-f6`,
  worktree riêng `~/workspace/wt-r17-s3-f6`.
- **Phạm vi duy nhất:** họ F6 trong `nextjs/apps/web-base-web` —
  phương thức nhập/xuất thuốc `SysMedicineStorageIOMode`
  (LC-085 đến LC-089, `/du-lieu-co-ban/phuong-thuc-nhap-xuat`),
  chứng hậu Đông y `SysTCMSyndrome` (LC-090 đến LC-094,
  `/du-lieu-co-ban/chung-hau-dong-y`) và cấu hình toàn cục
  `SysGlobalConfig` (LC-095 đến LC-099, `/cau-hinh-toan-cuc`):
  ba trang, dòng allowlist họ F6 trong `src/lib/base-actions.ts`,
  test mới và tài liệu này. Không merge/push/build/đăng nhập,
  không đụng HO71, họ khác, `Shell` hay `globals`. Giao diện giữ
  ocean xanh biển + trắng sạch, tiếng Việt đủ dấu.

## 1. Planning (kế hoạch)

Mục tiêu: đợt live L6 (15 mục LC-085 đến LC-099 trong
`docs/livecheck112-plan.md`) không vấp defect tránh được ở
route/schema/form/phân trang và không còn đường ghi phá hủy
ngoài gốc. DOD đo được:

1. Đủ 9 action họ F6 trong allowlist BFF đúng kind (6 đọc, 3
   ghi), schema form typed fail-closed, không action xóa nào
   của họ F6 gọi được qua BFF (gốc không có xóa).
2. Ba lưới phân trang đúng nguồn: lưới trả toàn bộ danh sách
   cắt 20 dòng/trang phía trình duyệt, lưới phân trang máy chủ
   không cắt hai lần; tổng khớp số dòng thật.
3. Tìm kiếm đúng trường repo lọc, placeholder đúng Index gốc;
   biểu mẫu bắt buộc đúng biểu mẫu gốc, probe không hợp lệ cho
   0 POST (kiểm tra phía client đã có, không đổi).
4. Test targeted mới + test liên quan cũ xanh; không sửa ngoài
   phạm vi.

Nghiên cứu mẫu HIS/EMR: danh mục quản trị phân trang nhất quán
với thanh phân trang đã hiện (tổng/trang) như vòng 16 S3 đã
approve cho họ F2; đường ghi phá hủy không có trong gốc phải
đóng ở tầng BFF chứ không chỉ giấu nút. Senior tự approve, ghi
tại đây.

## 2. Review (rà soát trước khi sửa)

Đối chiếu tại nền `38451034c` với controller/view/repo gốc
(`SysMedicineStorageIOModeController`, `SysTCMSyndromeController`,
`SysGlobalConfigController` và lớp bọc HOSP.API
`BaseController.Catalog.cs`):

- Route/action: ba trang nối đúng
  `*_GetGridJson/GetFormJson/SubmitForm`; allowlist đủ 6 đọc
  (`paged`/`row`) + 3 ghi (`ack`); schema
  `SysMedicineStorageIOModeFormSchema`/`SysTCMSyndromeFormSchema`/
  `SysGlobalConfigFormSchema` typed fail-closed. Không sửa các
  phần này.
- Form: mã/tên bắt buộc cả ba; cờ nhập/xuất `crkbz` bắt buộc
  chỉ `0` Nhập kho/`1` Xuất kho đúng biểu mẫu gốc; chứng hậu
  `py` bắt buộc tự sinh từ tên; cấu hình toàn cục mã/tên/giá trị
  bắt buộc; `px` nguyên không âm; `zt` mặc định tick kèm chữ
  đang dùng/ngừng dùng (vòng 16). Đã đúng, giữ nguyên.
- Defect thật còn lại:
  1. **Phân trang hai lưới trả toàn bộ (LC-085/LC-087,
     LC-095/LC-097):** `SysMedicineStorageIOMode_GetGridJson` và
     `SysGlobalConfig_GetGridJson` gọi repo `GetList(keyword)`
     trả toàn bộ danh sách, bỏ qua `page/rows`; BFF gói mảng
     thành tổng = số dòng; client hiện mọi dòng ở mọi trang,
     bấm trang 2 hiện lại cùng danh sách — cùng lớp defect D8
     vòng 16 S3 đã sửa cho họ F2 nhưng hai lưới F6 chưa bật
     `clientPaging`. Chứng hậu `GetCommonPagintionList` dùng
     `QueryWithPage` phân trang máy chủ thật, không thuộc defect
     này và không được bật cắt phía trình duyệt.
  2. **Placeholder tìm kiếm:** hai trang trên rơi mặc định chung
     "Tìm theo mã / tên", trong khi Index gốc cả hai ghi
     `Tên/Mã` và repo lọc đúng tên/mã (`crkfsmc/crkfsCode`,
     `Name/Code`). Chứng hậu đã đúng `Tên/Mã/Mã đầu chữ`.
  3. **Đường xóa cứng còn mở ở BFF (residual vòng 15 S4):**
     giao diện đã bỏ nút xóa phương thức nhập/xuất từ vòng 15,
     nhưng `SysMedicineStorageIOMode_DeleteForm` vẫn nằm trong
     `BASE_WRITE_ACTIONS` nên gọi thẳng BFF vẫn xóa cứng được
     phương thức đang được phiếu kho tham chiếu — thao tác không
     có trong controller gốc và ma trận LC-085 đến LC-089.

Quyết định senior: sửa đúng 3 defect trên trong phạm vi app.
Phân trang cắt phía trình duyệt bằng cờ `clientPaging` sẵn có
(backend giữ nguyên hợp đồng trả toàn bộ cho nơi gọi khác; họ
khác không đổi hành vi). Không đổi action/schema/trường bắt
buộc.

## 3. Development (thực hiện)

- `src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx`,
  `src/app/cau-hinh-toan-cuc/page.tsx`: bật `clientPaging: true`,
  `keywordPlaceholder: 'Tên/Mã'`, ghi chú vòng 17 trong comment
  đầu trang. Trang chứng hậu không đổi.
- `src/lib/base-actions.ts`: gỡ
  `SysMedicineStorageIOMode_DeleteForm` khỏi allowlist ghi, kèm
  ghi chú lý do tại chỗ; BFF trả 403 cho action ngoài allowlist.
- `tests/unit/dot-r17-s3-f6.test.ts`: khóa allowlist 9 action và
  vắng mặt 3 action xóa, nguồn phân trang từng repo, cờ
  `clientPaging` đúng hai lưới, cắt lát 20 dòng/trang, placeholder
  + trường lọc repo, trường bắt buộc/cờ 0-1, đủ dấu.

## 4. Testing (kiểm thử)

Targeted vitest (không build, không đăng nhập): test mới cùng
test liên quan cũ vòng 15 S4 và vòng 16 S3. Kết quả ghi ở mục 5
sau khi chạy. Live L6 do web-checker/parent chạy sau hợp nhất
theo `docs/livecheck112-plan.md` (ghi cấu hình toàn cục chỉ trên
hàng giả đánh dấu rõ rồi khôi phục ngay).

## 5. Review (kết quả)

Xem mục "Kết quả chạy test" cuối tài liệu. Residual giao parent,
không tự sửa ngoài phạm vi app này:

1. Lớp bọc HOSP.API `BaseController.Catalog.cs` vẫn còn action
   `SysMedicineStorageIOMode_DeleteForm`; BFF của cổng này đã
   đóng đường gọi, nhưng gỡ hẳn ở backend cần slice có phạm vi
   file .NET dùng chung (cổng khác có thể còn khai action này
   trong allowlist riêng của chúng — parent đối chiếu khi hợp
   nhất).
2. Backend `SysGlobalConfig_SubmitForm` (và
   `SysTCMSyndrome_SubmitForm`) chưa tự kiểm tra bắt buộc
   mã/tên/giá trị (chỉ biểu mẫu client + kiểm tra trùng mã ở
   repo); gọi thẳng BFF vẫn ghi được giá trị rỗng — residual cũ
   vòng 15 S4, cần slice backend riêng. Riêng cấu hình toàn cục
   ghi sai ảnh hưởng toàn hệ thống nên live L6 phải khôi phục
   ngay sau khi ghi hàng giả.
3. Trang cấu hình toàn cục chưa có cổng vai trò quản trị riêng
   ngoài đăng nhập; ghi chú hiện tại chỉ là cảnh báo giao diện.

## 6. Publishing (phát hành)

Worker chỉ commit trên branch `dot-r17-baseweb-s3-f6` và báo
hash + kết quả test cho parent. Parent kiểm chứng, hợp nhất,
đẩy mã; cổng xóa Web MVC vẫn đóng tới khi ma trận/live đạt đủ.
Không nâng PASS live mục nào trong slice này.

## Kết quả chạy test

Targeted vitest xanh 86/86 (10 file: test mới dot-r17-s3 8 test,
dot-r15-s4 10 test, dot-r16-s3 8 test, base-dot147 8 test,
dot517 30 test, dot523 9 test, dot2374 4 test, dot2376 3 test,
dot2377 3 test, dot1710 3 test); `tsc --noEmit` toàn app exit 0.
Ba khóa số lượng allowlist cập nhật có ý thức theo defect 3
(ghi 47 xuống 46, ack 46 xuống 45: dot517/dot523/dot2374) và
dot1710 bỏ `cau-hinh-toan-cuc`/`tu-dien` khỏi danh sách giữ
placeholder mặc định (hai trang đã khai `Tên/Mã` tường minh ở
vòng 17/vòng 16; dot1710 đã đỏ sẵn ở nền vì `tu-dien`).
Chưa build, chưa đăng nhập, chưa live — live L6 chờ
parent/web-checker sau hợp nhất, ghi cấu hình toàn cục chỉ trên
hàng giả đánh dấu rõ rồi khôi phục ngay.
