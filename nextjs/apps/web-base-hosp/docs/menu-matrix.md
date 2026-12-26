# Ma trận menu X-03 / A020 — ClientsData gốc vs Next web-base-hosp

> dot-2551 review84 slice3 (base V2.2 `95fcf2f65`). Inventory khóa bằng
> `tests/unit/dot2551-basehosp-review84-menu-inventory.test.ts`: đổi NAV
> tĩnh, route `/api/menu`, `lib/clients-data`, nguồn menu BaseAPI hay
> controller gốc mà không cập nhật ma trận này thì test FAIL có chủ đích.
> X-03/A020 vẫn **PARTIAL** — tài liệu này không tự promote; promote cần
> checklist + parent merge + rebuild + web-check live theo quy trình
> review-100 (verify386).

## 1. Số máy-đọc (lock test đếm lại từ code thật)

| Key | Số | Nguồn đếm |
| --- | ---: | --- |
| `shell-nav-groups` | 8 | `group:` trong `src/components/Shell.tsx` (NAV tĩnh) |
| `shell-nav-items` | 61 | `href:` trong NAV tĩnh của Shell |
| `shell-nav-unique-hrefs` | 61 | href duy nhất (không trùng) |
| `shell-nav-hrefs-with-page` | 61 | href có `src/app/**/page.tsx` tương ứng |
| `shell-menu-consumers` | 0 | chỗ Shell fetch/tiêu thụ `/api/menu`/`authorizeMenu` |

8 nhóm NAV tĩnh: Trang chủ, Tổ chức, Từ điển, Dữ liệu cơ bản, Thanh
toán, Phục hồi chức năng, Sản phẩm, Hệ thống. Mọi href tĩnh đều trỏ tới
page thật (61/61) — không link chết trong sidebar, nhưng đây là menu
tĩnh biên dịch sẵn, không phải menu theo vai trò.

## 2. Gốc .NET (HOSP.Web)

`Newtouch.HIS.Base.HOSP.Web/Controllers/ClientsDataController.cs`,
action duy nhất `GetClientsDataJson` (`[HttpGet] [HandlerAjaxOnly]`,
không còn `[HandlerLogin]` skip-auth — filter toàn cục chặn anon,
guard `OperatorProvider.GetCurrent() == null` là defense-in-depth trả
`{dataItems:{}, authorizeMenu:null}`):

- Payload preload: `{ dataItems, authorizeMenu }` (organize/department/
  authorizeButton đã comment ở gốc, không phải hợp đồng sống).
- `dataItems`: từ điển `SysItems.Code -> {detail Code: Name}`; root lấy
  `GetDataItemListRoot` (mục chung `OrganizeId="*"`, kể cả vô hiệu),
  non-root `GetDataItemList` (org của operator trừ admin/root).
- `authorizeMenu`: `GetMenuList()` — root trả `null`; còn lại
  `ISysModuleDmnService.GetMenuListByTopOrg(OrganizeId, RoleIdList,
  IsRoot, IsAdministrator)` trên Base DB (`Sys_Module`): lọc `zt="1"`,
  `Target != subpage`, `OrderBy(px)`; admin theo role `Administrator`
  org `"*"` + danh sách tên menu hệ thống cứng; non-admin giao của
  module mở cho org và module được role cấp (`Sys_RoleAuthorize`
  `zt="1"`). Menu rỗng → fallback **BHOSP-001**: re-resolve role trên
  chính Base DB (`GetUserRoleList`) rồi thử lại (RoleIdList session từ
  UnionDb không khớp GUID Base). `null` → `"[]"`; cây JSON lồng
  `ChildNodes` từ `ParentId == null` (`ToMenuJson` đệ quy).

## 3. Next hiện tại

- `GET /api/menu` (`src/app/api/menu/route.ts`): session BFF bắt buộc
  (adopt/sliding, anon 401), thiếu org fail-closed 403 `NO_ORGANIZE`
  (dot-2540, không menu cơ sở demo), upstream lỗi 502 tường minh.
  Trả `{ok, data, authorizeMenu, orphanCount}`; `authorizeMenu` là cây
  `ChildNodes`, root → `null` như gốc; `?preload=1` trả thêm
  `dataItems` để đủ payload preload gốc (không hồi sinh route
  clients-data đã prune dot-1998), org từ điển chỉ từ session,
  admin/root truyền `"*"`.
- Nguồn menu: BaseAPI `POST /api/system/GetMenuList` qua JWT dịch vụ
  His.NextJS, enrich vai trò bằng `BuildLoginStatusOpr` khi session
  thiếu `roleIdList`, `ValidLimit: true` (`src/lib/baseapi.ts`
  `getMenuList`). Khác nguồn gốc `GetMenuListByTopOrg` trực tiếp trên
  Base DB: BaseAPI non-admin không sort `px` và cộng hai đường quyền
  (tương đương BHOSP-001) nên trùng node 2×.
- `src/lib/clients-data.ts` (dot-2516) bù đúng chỗ lệch đó:
  `normalizeMenuRows` dedupe theo `id` + sort `px` (null trước như
  `OrderBy` .NET), trùng id khác danh tính → `ClientsDataConflictError`
  fail-closed (không first-wins lặng); `buildAuthorizeMenu` dựng cây
  `ChildNodes`, node không chạm gốc bị loại + đếm `orphanCount` (gốc
  loại lặng, vòng cha gốc đệ quy vô hạn); `buildDataItems` trùng khóa
  loại/mục → fail-closed như `Dictionary.Add` gốc.
- `dataItems` Next qua `GetItemDetailsList` chỉ `zt="1"` cho cả loại
  lẫn mục, trong khi gốc lấy loại kể cả vô hiệu và root lấy mục chung
  kể cả vô hiệu — lệch nguồn còn lại, ghi residual §4.

## 4. Residual giữ PARTIAL (không tự đóng)

1. **Shell chưa tiêu thụ menu động**: sidebar là NAV tĩnh 61 mục cho
   mọi vai trò; Shell không fetch `/api/menu`, không đọc
   `authorizeMenu` (`shell-menu-consumers` = 0). Comment trong Shell
   vẫn ghi "BLOCKED-JWT" dù JWT mở từ dot-160 — stale, nhưng sửa
   Shell.tsx là việc parent (coordinators/workers không chạm), cần
   quyết định thiết kế: thay NAV tĩnh bằng cây `authorizeMenu` thật
   (map `urlAddress` gốc → route Next, root `null` → hiện toàn bộ?)
   kèm screenshot desktop/mobile sau login. Đây là residual chính
   của X-03.
2. **quyền menu ≠ quyền action**: menu theo vai trò chỉ ẩn/hiện mục;
   phân quyền từng action ở BFF là X-07 (PARTIAL riêng) — đóng X-03
   không đóng X-07 và ngược lại.
3. Lệch `dataItems` vô hiệu (`zt="1"` Next vs kể cả vô hiệu ở gốc,
   §3) và `px` live toàn null đã quan sát r74: sort `px` đúng code
   nhưng dữ liệu demo không chứng minh thứ tự thật.
4. Bằng chứng live hiện có (r74): menu 44 node / cây 6 root / orphan
   0 + preload `dataItems` 72 loại PASS qua API; chưa có live proof
   sidebar hiển thị theo vai trò (vì residual 1) — web-check sau khi
   parent nối Shell mới promote được X-03/A020.

## 5. dot-2768 review139 slice5 — lib/component menu động sẵn sàng nối

Theo quyết định VN nhóm 3/4 mục 5 (`decisions-vn-group34.md`):
`src/lib/dynamic-menu.ts` (thuần, client-safe) + `src/components/DynamicMenuNav.tsx`
giao sẵn sàng nối, **chưa nối Shell** (`shell-menu-consumers` vẫn 0,
Shell.tsx parent-only, X-03/A020 vẫn PARTIAL tới live-check 2 tài
khoản fake khác quyền sau khi parent nối):

- `fetchDynamicMenu`/`parseMenuResponse`/`buildDynamicMenu`: cây
  `authorizeMenu` từ `GET /api/menu` -> mục hiển thị theo đúng
  quyền cấp; `urlAddress` MVC gốc map qua bảng legacy đã chứng
  minh hoặc href Next đã biết (61 href khóa recount NAV Shell),
  external/javascript/route lạ loại + `unmappedCount`, nhóm rỗng
  tỉa, trùng đích cùng cấp hiện một mục.
- Lỗi API/payload hỏng/root `null` thiếu `data` -> fallback tối
  thiểu trang chủ + thông báo (+ đăng xuất Shell giữ sẵn), tuyệt
  đối không full menu tĩnh; menu rỗng -> `empty` tối thiểu kèm
  thông báo chưa được cấp quyền; root dựng cây từ `data` phẳng đã
  cấp theo IsRoot.
- Khóa bằng `tests/unit/dot2768-basehosp-review139-menu-dynamic.test.ts`:
  2 tập quyền khác nhau ra menu khác nhau, fallback không full menu.
