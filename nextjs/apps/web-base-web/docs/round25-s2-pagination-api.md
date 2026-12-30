# Vòng 25 S2 — Quyết định hợp đồng phân trang API lưới danh mục

Nền: V2.2 `6bd1c3c86`. Nhánh: `dot-r25-baseweb-s2-pagination-api`.
Phạm vi: residual "backend grid bỏ qua `page`/`rows`, giao diện
`clientPaging` cắt đúng" của web-base-web; không đăng nhập, không
POST thật, không merge/push, không xóa Web MVC (parent quyết).

## 1. Planning (kế hoạch)

Câu hỏi của slice: có sửa backend để các lưới đang trả toàn bộ danh
sách phân trang phía máy chủ theo `page`/`rows` hay không, với điều
kiện không phá client khác; nếu rủi ro thì ghi quyết định và khóa
hành vi hiện tại bằng guard test. Kế hoạch: kiểm kê mọi `listAction`
của `BaseCrudClient` trong web-base-web, đối chiếu controller gốc
.NET Base Web và `BaseController` của HOSP.API (backend dùng chung
với web-base-hosp), rà caller của cùng action ở cả hai cổng, rồi
quyết định dựa trên bằng chứng đó. Mẫu HIS/EMR quản trị danh mục:
lưới nhỏ dùng phân trang nhất quán 20 dòng/trang với tổng thật;
danh mục cây và ô chọn ủy quyền cần toàn bộ danh sách để giữ quan
hệ cha/con và trạng thái chọn.

## 2. Review (rà soát trước khi quyết định)

Kiểm kê 30 cấu hình lưới `BaseCrudClient`, 24 `listAction` phân biệt:

- **10 action phân trang máy chủ thật** (gốc nhận `Pagination`, repo
  `QueryWithPage`/`GetPagintionList`, HOSP.API trả
  `Paged(rows, Page(...))`): `Organize_GetGridJson`,
  `SysDiagnosis_GetGridJson`, `SysTCMSyndrome_GetGridJson`,
  `SysMedicineClassification_GetGridJson`,
  `SysMedicineFormulation_GetGridJson`, `SysMedicineUsage_GetGridJson`,
  `Ward_GetGridJson`, `User_GetGridJson`, `SysMedicine_GetGridJson`,
  `SysChargeItem_GetGridJson`. Các lưới này không bật `clientPaging`
  (tránh cắt hai lần) — đúng.
- **14 action trả toàn bộ danh sách, bỏ qua `page`/`rows`** đúng như
  gốc .NET Base Web (controller gốc không nhận `Pagination`, repo
  `GetList`/`GetCommonList` trả mọi hàng khớp từ khóa; HOSP.API bọc
  nguyên văn, không gọi `Page`/`Paged`):
  `Application_GetGridJson`, `Duty_GetGridJson`,
  `ItemsData_GetGridJson`, `ItemsType_GetTreeGridJson`,
  `Organize_GetTreeGridJson`, `Department_GetTreeGridJson`,
  `ChargeCategory_GetTreeGridJson`, `SysGlobalConfig_GetGridJson`,
  `SysMedicineStorageIOMode_GetGridJson`,
  `SysMedicineUnit_GetGridJson`, `SysNation_GetGridJson`,
  `SysNationality_GetGridJson`,
  `RehabChargeClassification_GetRehabChargeClassificationList`,
  `RehabChargeItem_GetRehabChargeItemList`.
  BFF khai các action này là `paged` và gói mảng trần thành
  `{rows, total: số dòng, page: 1, records: số dòng}`
  (`BasePagedSchema` trong `src/lib/base-api.ts`) nên tổng hiển thị
  là số dòng thật; chỉ lát trang phải cắt phía trình duyệt.
- **8 trang đã bật `clientPaging: true`** và cắt đúng 20 dòng/trang
  bằng `pageClientRows` (vòng 16/17/21/22): cấu hình toàn cục, dân
  tộc, đơn vị thuốc, phương thức nhập/xuất, quốc tịch, loại từ điển,
  vị trí hệ thống, mục từ điển.

Rà caller khác của cùng 14 action cho thấy hợp đồng "trả toàn bộ"
đang được dựa vào thật, không chỉ là thói quen:

- web-base-hosp dùng chung HOSP.API `BaseController` cho cùng các
  action (lưới quản trị chưa có `clientPaging`, cây khoa/phòng, tab
  thư viện dùng chung nhóm thu phí, mục từ điển theo loại). Đổi
  backend là đổi hành vi của cổng đã demo, ngoài phạm vi slice này.
- Caller cần toàn bộ danh sách vẫn gửi `page`/`rows`: web-base-hosp
  xin `Application_GetGridJson&page=1&rows=500` để lấy mọi ứng dụng
  cho ủy quyền; `BaseCrudClient` luôn gửi `page`/`rows=20` kể cả cho
  lưới cây tổ chức/khoa/nhóm thu phí — cắt phẳng phía máy chủ sẽ
  tách con khỏi cha và phá trạng thái chọn đồng bộ thư viện.
- Parser đã khóa fail-closed theo hợp đồng hiện tại:
  `parseApplicationOptions` (`src/lib/app-org-auth.ts`, vòng 18) từ
  chối metadata `total`/`records` khác số dòng trả về, vì danh sách
  ứng dụng thiếu dòng sẽ thành ủy quyền thiếu giả.
- Nếu backend bắt đầu cắt lát mà giao diện giữ `clientPaging`, trang
  2 sẽ rỗng do cắt hai lần (backend trả hàng 21–40, trình duyệt cắt
  tiếp lát 20–40 của mảng 20 hàng). Sửa backend an toàn bắt buộc gỡ
  cờ đồng bộ ở cả hai cổng và rà lại mọi caller — một thay đổi liên
  cổng, không phải sửa tối thiểu trong một slice.

## 3. Development (quyết định)

**Không sửa backend trong slice này.** Lý do: hợp đồng trả toàn bộ
là đúng gốc .NET, giao diện `clientPaging` đã cắt đúng với tổng
thật, còn sửa backend dùng chung có rủi ro phá client khác đã chứng
minh ở mục 2 và không kiểm chứng live được cả hai cổng trong slice
này. Thay vào đó:

- Tài liệu này ghi quyết định và điều kiện mở lại (mục 5).
- `tests/unit/dot-r25-s2-pagination-api.test.ts`: guard test khóa
  (a) 14 action toàn bộ vẫn không gọi `Page`/`Paged` trong HOSP.API
  và controller gốc tương ứng vẫn không nhận `Pagination`;
  (b) 10 action máy chủ vẫn `Paged(Page(...))`;
  (c) 8 trang `clientPaging` vẫn bật cờ và `pageClientRows` cắt đúng
  lát/trang vượt cuối rỗng trung thực qua `normalizeRows`;
  (d) bằng chứng client khác dựa vào hợp đồng (parser ủy quyền ứng
  dụng và caller `rows=500` của web-base-hosp). Ai sửa backend phân
  trang sau này phải sửa test này cùng lúc với gỡ `clientPaging` và
  rà caller — guard đỏ là tín hiệu bắt buộc rà soát, không phải rào
  cản vĩnh viễn.

Residual giao diện riêng, không thuộc quyết định backend và không
sửa trong slice này để tránh chồng phạm vi: một số lưới phẳng dùng
action trả toàn bộ nhưng chưa bật `clientPaging` (ứng dụng, phục hồi
chức năng, chức vụ dùng chung `Duty_GetGridJson`, mục từ điển theo
loại cố định) và lưới cây tổ chức/khoa/nhóm thu phí giữ toàn bộ cây
nên thanh phân trang chưa khớp lát hiển thị. Đề xuất parent mở slice
giao diện riêng: bật `clientPaging` cho lưới phẳng còn thiếu; lưới
cây quyết định riêng (giữ toàn bộ cây và bỏ/đổi thanh phân trang,
không cắt phẳng).

## 4. Testing (kiểm thử)

- Guard test targeted vòng 25 S2 chạy bằng vitest trong ứng dụng
  (số liệu thật ở báo cáo slice).
- Không đăng nhập, không POST thật, không dựng lại .NET/Next.js
  trong slice tài liệu + guard test này; kiểm chứng live sau merge
  thuộc web-checker của parent.

## 5. Review (rà soát sau quyết định) và điều kiện mở lại

Chỉ thêm tài liệu + guard test; không đổi mã chạy, backend, BFF,
route hay nghiệp vụ ghi. Mở lại sửa backend khi đồng thời có: kế
hoạch liên cổng gỡ `clientPaging` ở web-base-web và web-base-hosp,
rà xong caller cần toàn bộ danh sách (ủy quyền ứng dụng, cây, thư
viện dùng chung, web-sett parity), quyết định riêng cho lưới cây,
và kiểm chứng live cả hai cổng sau khi dựng lại HOSP.API. Khi đó
hợp đồng mới nên là: chỉ cắt lát khi `page`/`rows` có mặt tường
minh, vắng mặt trả toàn bộ như gốc, trả `{rows, total, page,
records}` đúng `Pagination` gốc.

## 6. Publishing (bàn giao)

Commit trên nhánh `dot-r25-baseweb-s2-pagination-api`, không
merge/push. Parent rà soát, merge và quyết định slice giao diện
residual ở mục 3.
