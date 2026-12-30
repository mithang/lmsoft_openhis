# Vòng 20 S1 — nút Sửa mục từ điển bị khóa "Không được sửa" (LC-016/LC-023)

Nền `54c209b75`, branch `dot-r20-baseweb-s1-dict-edit`. Phạm vi:
frontend `web-base-web` màn hình/test từ điển và tài liệu này.
Không sửa backend, `Shell.tsx`, `globals.css`, middleware, tài
liệu vòng chung. Không đăng nhập, không POST, không build Next
trong vòng này.

## 1. Planning

Vấn đề: LC-016 (`ItemsData/SubmitForm`, `/tu-dien`) và LC-023
(`ItemsType/SubmitForm`, `/du-lieu-co-ban/sys-items`) còn
PARTIAL vì nút Sửa mục từ điển bị disabled "Không được sửa"
(`AllowEdit` false, `OrganizeId` là `*`). Cần xác định đây là
đúng nghiệp vụ hay lỗi frontend, và đường kiểm sửa/vô hiệu đúng
nghiệp vụ mà không sửa dữ liệu thật.

Câu hỏi quyết định: portal Base Web quản trị mục từ điển dùng
chung (`OrganizeId='*'`) hay chỉ mục của tổ chức cụ thể? Nếu
dùng chung là đối tượng quản trị thì chặn sửa là lỗi; nếu gốc
chặn thì phải giữ và tìm đường kiểm bằng hàng giả thuộc tổ chức
được phép sửa.

## 2. Review (điều tra gốc)

Bằng chứng mã nguồn, đối chiếu hai bản gốc khác nhau:

| Nguồn | Hành vi |
| --- | --- |
| Base Web gốc `Views/ItemsData/Index.cshtml` | Lưới Tên/Mã/Thứ tự/Ghi chú/Hiệu lực/thời gian, **không cột AllowEdit**; `btn_edit()` chỉ kiểm đã chọn nhóm từ điển và một bản ghi |
| Base Web gốc `Views/ItemsType/Index.cshtml` | Tương tự, không AllowEdit, `btn_edit()` chỉ kiểm đã chọn bản ghi |
| Base Web gốc `Controllers/Sys/ItemsDataController.cs` | `SubmitForm` ép `TopOrganizeId='*'` và `OrganizeId='*'` — mục ghi qua portal này luôn là mục dùng chung và sửa được qua chính biểu mẫu đó; không có xóa, ngừng dùng bằng `zt` |
| Bản HOSP theo tổ chức (snapshot `web-base-hosp/fixtures/x34-web-snapshot/Views/ItemsData/Index.cshtml`) | Có cột "Cho phép sửa" `AllowEdit`, `btn_edit()` return lặng khi toggle-off; controller HOSP set `AllowEdit = OrganizeId != '*'` |
| API `BaseController.Sys2.cs` `ItemsData_GetGridJson` | Nhánh `ScopeOrg='*'` trả `GetCommonList` **không set AllowEdit**; chỉ nhánh theo tổ chức mới set `AllowEdit = OrganizeId != '*'`. Chú thích đầu file cũng ghi bản Areas/Base Web ép `'*'` |
| BFF `src/lib/base-bff.ts` | Ép `orgScope='*'` cho `ItemsData_*` (client không khai được), đúng bản Base Web dùng chung |
| Frontend trước vòng 20 | 4 trang ItemsData khai field `AllowEdit` (dot-1815, lấy từ grid HOSP) nên `rowAllowEdit` luôn false/rỗng ở portal này: cột hiện "Không được sửa" mọi dòng và nút Sửa bị khóa vĩnh viễn |

Kết luận: **lỗi hiển thị/quyền của frontend**, do áp semantics
bản HOSP theo tổ chức vào portal Base Web. Không phải đúng
nghiệp vụ của portal này. Hàng ZZFAKE tạo qua giao diện cũng
mang `OrganizeId='*'` nên không sửa/vô hiệu được — đó là lý do
LC-016 không thể hoàn thành phần sửa/vô hiệu, không phải do dữ
liệu thật.

LC-023 (`ItemsType`): trang `/du-lieu-co-ban/sys-items` vốn
không khai `AllowEdit` nên nút Sửa loại từ điển không bị khóa
bởi cơ chế này; phần còn thiếu của LC-023 là bằng chứng trực
tiếp sửa tên/vô hiệu loại giả, không phải defect khóa nút.
Sau sửa vòng 20, cả hai đường kiểm ZZFAKE đều mở.

Quyết định tự duyệt (senior): bỏ field `AllowEdit` khỏi 4 trang
ItemsData của `web-base-web`. Đây không phải nới quyền tùy
tiện: quyền sửa mục dùng chung là nghiệp vụ gốc Base Web, API
`ItemsData_SubmitForm` đã chấp nhận ghi với `orgScope='*'` do
BFF ép, phiên/allowlist BFF giữ nguyên. Không đụng
`AllowEdit` của Organize (cơ sở cấp cao nhất không sửa được,
dot-1842) và SysTCMSyndrome (suy từ `OrganizeId`, dot-1856) —
hai nơi đó chặn đúng gốc của chúng. Portal HOSP giữ nguyên
hành vi theo tổ chức của nó.

Ghi nhận ngoài phạm vi: trang chứng hậu Đông y
(`SysTCMSyndrome`) cũng bị BFF ép `orgScope='*'` trong khi cột
AllowEdit suy từ `OrganizeId` nên nút Sửa ở đó cũng có thể bị
khóa mọi dòng; đó là màn hình khác, cần vòng riêng đối chiếu
gốc Base Web của SysTCMSyndrome trước khi quyết, không sửa
trong vòng này.

## 3. Development

- Bỏ field `AllowEdit` khỏi config `BaseCrudClient` ở 4 trang:
  `src/app/tu-dien/page.tsx`,
  `src/app/du-lieu-co-ban/ma-loi/page.tsx`,
  `src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx`,
  `src/app/du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx`.
  Cột "Cho phép sửa" biến mất khỏi lưới (đúng lưới gốc Base
  Web), nút Sửa hết bị khóa; biểu mẫu/payload không đổi vì
  field cũ vốn `hideInForm`.
- Chú thích quyết định trong đầu trang `/tu-dien`.
- Test mới `tests/unit/dot-r20-s1-dict-edit.test.ts` khóa
  provenance gốc, BFF/API và trạng thái frontend, gồm guard
  không nới lan sang Organize/SysTCMSyndrome.
- Cập nhật các pin cũ khóa trạng thái dot-1815:
  `dot1815-baseweb-residual.test.ts` (đảo quyết định, giữ
  provenance HOSP để đối chiếu),
  `dot1450-baseweb-itemsdata-parentid.test.ts` (danh sách
  field), `dot1417`/`dot1433` (trang trả tiền mặt hết
  `valueLabels`), `dot1355` (đếm `hideInForm` 134 → 130),
  `dot1366` (danh sách field `valueLabels`).

Không chạm UI premium/ocean ngoài việc bỏ một cột sai: bố cục,
màu, tiếng Việt có dấu của các trang giữ nguyên.

## 4. Testing

Targeted tests 11 file liên quan (test mới vòng 20, dot-1815,
dot-1450, dot-1417, dot-1433, dot-1355, dot-1366, vòng 16 S3,
vòng 15 S1, dot-1856, dot-1842): 65/65 PASS.
`tsc --noEmit -p tsconfig.json`: PASS (exit 0).
Chạy thêm 4 file còn nhắc AllowEdit (vòng 15 S4, dot-1953,
dot-1966, dot-2054): 35/36 PASS; 1 FAIL ở dot-1953 là pin cũ
lệch `FormulationUsageLink.tsx`, tái hiện y hệt trên nền
`54c209b75` ở cây chính và không liên quan thay đổi này.
Không build Next, không đăng nhập, không POST theo phân công.

## 5. Review (sau sửa)

- Đối chiếu lại: 4 trang ItemsData và trang ItemsType không
  còn `name: 'AllowEdit'`; `rowAllowEdit` với config không
  khai AllowEdit trả `undefined` (không chặn) kể cả dòng
  `OrganizeId='*'`, `AllowEdit=false`.
- Guard không nới lan: config còn khai AllowEdit (Organize,
  SysTCMSyndrome) vẫn chặn như cũ, có test khóa.
- Rủi ro khi merge: các slice vòng 20 khác nếu sửa cùng 4
  trang hoặc các file test pin trên sẽ xung đột văn bản; giải
  quyết theo quyết định này (không đưa AllowEdit trở lại trang
  ItemsData). Ma trận/tài liệu vòng chung do slice tài liệu
  cập nhật, vòng này không sửa.
- Chưa có bằng chứng trực tiếp sau sửa: LC-016/LC-023 chỉ
  được nâng PASS live khi web-checker chạy đường ZZFAKE dưới
  đây trên bản đã merge/build; vòng này không tự nâng.

## 6. Đường kiểm ZZFAKE cho LC-016/LC-023 (không sửa dữ liệu thật)

Theo giao thức mục 5 của `docs/round14-l3-f2-checklist.md`,
bổ sung điểm vòng 20: hàng giả mục từ điển mang
`OrganizeId='*'` là **đúng và sửa/vô hiệu được** ở portal này
sau sửa; không cần và không được tạo hàng giả thuộc tổ chức
khác để lách chặn, vì chặn đó không thuộc nghiệp vụ Base Web.

1. Đếm trước, tìm `ZZFAKE` trên hai lưới phải 0 kết quả; còn
   hàng giả sót thì dừng báo parent.
2. LC-023 phần thêm: tạo loại giả ở
   `/du-lieu-co-ban/sys-items` (tên/mã `ZZFAKE` rõ ràng, trạng
   thái đang dùng), ghi mã bản ghi, tổng dòng tăng đúng 1.
3. LC-016 phần thêm: ở `/tu-dien` chọn loại giả trong cây,
   tạo mục giả dưới loại giả (không tạo dưới loại thật), ghi
   mã bản ghi, lưới tăng đúng 1. Thăm dò không hợp lệ chạy
   trước trên biểu mẫu thêm, 0 POST.
4. Sửa: đổi tên mục giả thêm hậu tố "(đã sửa)" qua nút Sửa ở
   `/tu-dien` — bước này trước vòng 20 bị khóa, nay phải mở
   được biểu mẫu; đổi tên loại giả tương tự ở trang loại.
   Tổng dòng không đổi, tên mới hiện đúng.
5. Vô hiệu: bỏ tích trạng thái mục giả rồi loại giả, lưu từng
   bước; lưới loại vẫn thấy loại giả ngừng dùng, cây chọn hết
   thấy loại giả, danh sách chọn theo mã giả rỗng. Chụp ảnh
   máy tính + điện thoại trước/sau vô hiệu.
6. Dọn cứng chỉ theo xác nhận parent, xóa đúng hai mã bản ghi
   đã ghi (mục trước, loại sau), tìm `ZZFAKE` về 0, tổng dòng
   về số đếm bước 1. Chưa duyệt xóa cứng thì báo rõ hàng giả
   còn ở trạng thái ngừng dùng, chưa về 0.
7. Không sửa/vô hiệu bất kỳ mục/loại thật nào trong lượt kiểm;
   mở sửa mục thật chỉ để xem rồi hủy nếu cần đối chiếu.

## 7. Publishing

Chỉ commit trên branch `dot-r20-baseweb-s1-dict-edit`, không
merge/push. Parent verify, merge, build và giao web-checker
chạy đường ZZFAKE mục 6 để quyết nâng LC-016/LC-023.
