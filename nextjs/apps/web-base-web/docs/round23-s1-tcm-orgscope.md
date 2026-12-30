# Vòng 23 S1 — Chứng hậu Đông y: lưới theo tổ chức phiên, bỏ AllowEdit (LC-090..094)

## Vấn đề (live vòng 22)

- Lưới chứng hậu Đông y trống "Tổng 0", che 1 hàng thật thuộc
  `OrganizeId` bệnh viện vì BFF ép `orgScope='*'` cho mọi
  `SysTCMSyndrome_*`: API đi nhánh `GetCommonPagintionList` chỉ lọc
  `OrganizeId='*'`.
- Nút Sửa khóa cả với hàng ZZFAKE (`OrganizeId='*'` do SubmitForm
  gốc ép) vì field `AllowEdit` suy từ `OrganizeId` (dot-1856) coi
  bản ghi dùng chung là "Không được sửa" — sửa/vô hiệu qua UI
  không chạy được.

## Đối chiếu gốc

- Chẩn đoán LC-070..072 đã sửa ở vòng 22 S2 cùng họ defect: lưới
  bỏ ép `orgScope='*'`, tổ chức lấy từ session fail-closed,
  SubmitForm giữ `'*'`.
- AllowEdit: vòng 20 S1 đã bỏ khỏi 4 trang ItemsData vì lưới gốc
  Base Web không có cột này; chứng hậu còn giữ là residual đã ghi.
  Kiểm lại: `Newtouch.HIS.Base.Web/Views/SysTCMSyndrome/Index.cshtml`
  không có `AllowEdit`, `btn_edit()` chỉ kiểm đã chọn bản ghi;
  controller gốc ép `entity.OrganizeId = "*"` khi ghi. Cột
  AllowEdit + chặn toggle-off chỉ có ở bản HOSP non-Areas
  (snapshot `web-base-hosp/fixtures/x34-web-snapshot/Views/SysTCMSyndrome/Index.cshtml`),
  nơi SubmitForm giữ `OrganizeId` cơ sở.

## Sửa (không nới quyền ngoài gốc)

1. `src/lib/base-bff.ts`: `SysTCMSyndrome_GetGridJson` không bị ép
   `orgScope='*'` nữa (cùng ngoại lệ lưới chẩn đoán). API đi nhánh
   tổ chức phiên: envelope `OrganizeId` từ session (client không
   khai được, sanitize bỏ mọi hoa-thường), không phải cơ sở y tế
   thì `EmptyPaged` fail-closed, đúng thì `GetPagintionList(org)`
   lọc `OrganizeId='*'` hoặc đúng tổ chức phiên. SubmitForm giữ
   `orgScope='*'` như gốc; mục từ điển giữ nguyên.
2. Trang `du-lieu-co-ban/chung-hau-dong-y`: bỏ field `AllowEdit`,
   sửa chữ giới thiệu/hướng dẫn không còn hứa cột "Cho phép sửa"
   hay "chỉ đọc". Chứng hậu dùng chung sửa/vô hiệu được đúng
   quyền gốc Base Web. AllowEdit của trang cơ sở giữ nguyên.

## Đường live-check ZZFAKE cho web-checker vòng sau

1. Mở `/du-lieu-co-ban/chung-hau-dong-y` sau đăng nhập: lưới phải
   hiện hàng thật của cơ sở (trước đây "Tổng 0"), desktop + mobile.
2. Thêm mới hàng giả đánh dấu rõ, ví dụ mã `ZZFAKE23...`, tên có
   chữ ZZFAKE, lưu (SubmitForm ghi `OrganizeId='*'`).
3. Tìm lại hàng ZZFAKE: nút Sửa không còn khóa; sửa tên/mã vần
   rồi lưu; mở Sửa đổi trạng thái sang vô hiệu rồi lưu, kiểm lưới
   hiện đúng trạng thái.
4. Khôi phục: đổi trạng thái lại hoặc để hàng ZZFAKE vô hiệu theo
   quy ước dọn dữ liệu giả của vòng; đếm bản ghi trước/sau, probe
   không hợp lệ trước khi lưu phải cho 0 lần ghi.
5. Không sửa hàng thật thuộc tổ chức bệnh viện qua UI này:
   SubmitForm gốc ép `OrganizeId='*'` nên sửa hàng thật sẽ chuyển
   nó thành bản ghi dùng chung (cùng residual đã biết của lưới
   chẩn đoán vòng 22). Chỉ kiểm hàng thật hiển thị/tìm kiếm.

## Residual

- Sửa hàng thật thuộc `OrganizeId` cơ sở qua SubmitForm `'*'` sẽ
  đổi `OrganizeId` thành `'*'` (hành vi gốc Base Web khi ghi,
  không đổi ở vòng này; web-checker chỉ ghi trên ZZFAKE).
- Cơ chế cột suy `allowEditByOrganizeId` trong
  `src/lib/derived-column.ts` không còn trang nào dùng nhưng giữ
  nguyên (ngoài phạm vi slice, test cơ chế vẫn khóa).
