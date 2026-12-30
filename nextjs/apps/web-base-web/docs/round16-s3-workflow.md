# Vòng 16 slice S3 — sẵn sàng live L3 từ điển/loại dữ liệu LC-011..023 (web-base-web)

- **Nền:** V2.2 `146084352`, branch `dot-r16-baseweb-s3-l3-dictionary`,
  worktree riêng `~/workspace/wt-baseweb-r16-s3`.
- **Phạm vi duy nhất:** họ F2 từ điển dữ liệu `ItemsData`
  (LC-011..016, `/tu-dien`) và loại dữ liệu `ItemsType`
  (LC-017..023, `/du-lieu-co-ban/sys-items`): hai trang, phần
  `BaseCrudClient` phục vụ hai lưới/biểu mẫu này, helper phân trang
  mới, repo backend `SysItemsDetailRepo.GetCommonList`, test mới và
  tài liệu này. Không merge/push/build/đăng nhập, không đụng HO71,
  họ khác, `Shell` hay `globals`. Giao diện giữ ocean xanh biển +
  trắng sạch, tiếng Việt đủ dấu.

## 1. Planning (kế hoạch)

Mục tiêu: đợt live L3 (13 mục LC-011..023 trong
`docs/livecheck112-plan.md`, checklist `docs/round14-l3-f2-checklist.md`)
không vấp defect tránh được ở route/schema/form. DOD đo được:

1. Đủ 9 action họ F2 trong allowlist BFF đúng kind (7 đọc, 2 ghi),
   schema form typed fail-closed, không bịa xóa (gốc không có xóa).
2. Lưới LC-014/LC-021 phân trang đúng 20 dòng/trang, tổng khớp số
   dòng thật; tìm kiếm trong loại đã chọn không lọt mục loại khác.
3. Biểu mẫu: tên/mã bắt buộc, loại từ điển bắt buộc thuộc cây thật,
   loại cha chặn tự chọn/cấp dưới, thứ tự nguyên không âm, trạng
   thái đọc rõ đang dùng/ngừng dùng; probe không hợp lệ cho 0 POST.
4. Test targeted mới + test liên quan cũ xanh; không sửa ngoài phạm vi.

Nghiên cứu mẫu HIS/EMR: danh mục quản trị phân trang nhất quán với
thanh phân trang đã hiện (tổng/trang), hộp kiểm trạng thái kèm chữ
trạng thái hiện tại thay vì chỉ dấu tích. Senior tự approve, ghi tại đây.

## 2. Review (rà soát trước khi sửa)

Đối chiếu tại nền `146084352`:

- Route/action: hai trang nối đúng `ItemsData_GetGridJson/
  GetFormJson/SubmitForm` (+ cây `ItemsType_GetTreeJson` LC-020) và
  `ItemsType_GetTreeGridJson/GetTreeSelectJson/GetFormJson/SubmitForm`;
  `ItemsData_GetSelectJson` (LC-013) ở trang chứa thật. Allowlist
  `base-actions.ts` đủ 7 đọc + 2 ghi; schema `ItemsDataFormSchema`/
  `ItemsTypeFormSchema` typed từ dot-2380. Không sửa các phần này.
- Form: tên/mã bắt buộc, `ItemId` select cây bắt buộc, loại cha
  loại chính mình + cấp dưới và chặn khi lưu, `px` nguyên không âm
  (chặn `-1`/`1.5`), `zt` mặc định tick. Đã đúng, giữ nguyên.
- Defect thật còn lại:
  1. **D8 phân trang (LC-014/LC-021):** backend
     `ItemsData_GetGridJson`/`ItemsType_GetTreeGridJson` trả toàn bộ
     danh sách, bỏ qua `page/rows`; BFF gói mảng thành tổng = số
     dòng; client hiện mọi dòng ở mọi trang, bấm trang 2 hiện lại
     cùng danh sách. Thanh phân trang hứa 20 dòng/trang nên đây là
     defect hiển thị thật khi live.
  2. **Tìm kiếm lọt loại (LC-014):** `SysItemsDetailRepo.GetCommonList`
     ghép biểu thức `And(itemId).And(Name chứa).Or(Code chứa)` nên
     thành `(loại đúng VÀ tên khớp) HOẶC mã khớp` — tìm theo mã trả
     cả mục của loại khác (cùng phạm vi dùng chung), lưới không còn
     đúng loại đang chọn.
  3. **D7 hộp kiểm trạng thái:** chỉ dấu tích cạnh nhãn "Trạng thái",
     không chữ đang dùng/ngừng dùng; trên điện thoại khó đọc trạng
     thái hiện tại của biểu mẫu.
  4. Placeholder tìm kiếm hai trang rơi mặc định chung, trong khi
     Index gốc cả hai ghi `Tên/Mã` và repo lọc đúng tên/mã.

Quyết định senior: sửa đúng 4 defect trên. Phân trang cắt phía trình
duyệt bằng cờ cấu hình riêng cho hai lưới từ điển (backend giữ nguyên
hợp đồng trả toàn bộ cho nơi gọi khác; họ khác không đổi hành vi).
Không đổi action/schema/trường bắt buộc.

## 3. Development (thực hiện)

- `src/lib/client-paging.ts` (mới): `pageClientRows` cắt lát trang
  thuần, tổng = số dòng thật, trang vượt cuối cho lát rỗng trung thực.
- `src/components/BaseCrudClient.tsx`: cờ `clientPaging` trong
  `BaseCrudConfig`, `load()` cắt lát khi cờ bật; hộp kiểm `zt` kèm
  chữ "Đang dùng"/"Ngừng dùng" theo trạng thái hiện tại.
- `src/app/tu-dien/page.tsx`, `src/app/du-lieu-co-ban/sys-items/page.tsx`:
  bật `clientPaging`, `keywordPlaceholder: 'Tên/Mã'` đúng Index gốc.
- `SysItemsDetailRepo.GetCommonList`: nhóm điều kiện từ khóa
  `(Name chứa HOẶC Code chứa)` trong một `And`, giữ nguyên lọc loại
  và phạm vi dùng chung.
- `tests/unit/dot-r16-s3-l3-dictionary.test.ts`: khóa hành vi phân
  trang, allowlist/schema 9 action, cờ + placeholder hai trang, chữ
  trạng thái, nhóm điều kiện backend.

## 4. Testing (kiểm thử)

Targeted vitest (không build, không đăng nhập): test mới cùng test
liên quan cũ vòng 15 S1 và dot-2380. Kết quả ghi ở mục 5 sau khi chạy.
Live L3 do web-checker/parent chạy sau hợp nhất theo checklist vòng 14
(ghi chỉ trên hàng giả đánh dấu rõ, lớp xóa cứng do parent duyệt — D1).

## 5. Review (kết quả)

Xem mục "Kết quả chạy test" cuối tài liệu. Lưu ý live L3: lưới loại
là danh sách phẳng phân trang 20 dòng/trang (cha/con có thể khác
trang khi tìm kiếm giữ cây); tổng vẫn là số loại thật kể cả ngừng
dùng. Tìm kiếm lưới mục chỉ trong loại đang chọn, theo tên hoặc mã.

## 6. Publishing (phát hành)

Worker chỉ commit trên branch `dot-r16-baseweb-s3-l3-dictionary` và
báo hash + kết quả test cho parent. Parent kiểm chứng, hợp nhất, đẩy
mã; cổng xóa Web MVC vẫn đóng tới khi ma trận/live đạt đủ. Không nâng
PASS live mục nào trong slice này.

## Kết quả chạy test

Targeted vitest xanh 20/20 (3 file: test mới dot-r16-s3 8 test,
dot-r15-s1 9 test, dot2380 3 test); `tsc --noEmit` toàn app exit 0.
Chưa build, chưa đăng nhập, chưa live — live L3 chờ parent/web-checker
sau hợp nhất, ghi chỉ trên hàng giả theo checklist vòng 14.
