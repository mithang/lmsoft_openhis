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
| `shell-nav-groups` | 0 | `group:` trong `src/components/Shell.tsx` (NAV tĩnh đã bỏ dot-2770) |
| `shell-nav-items` | 0 | `href:` tĩnh trong Shell (đã bỏ dot-2770) |
| `shell-nav-unique-hrefs` | 0 | href tĩnh duy nhất trong Shell |
| `shell-nav-hrefs-with-page` | 0 | href tĩnh Shell có page tương ứng |
| `shell-menu-consumers` | 1 | Shell render `DynamicMenuNav` tiêu thụ `/api/menu` (dot-2770) |
| `known-next-hrefs` | 61 | `KNOWN_NEXT_HREFS` trong `src/lib/dynamic-menu.ts`, mỗi href có page thật |
| `fallback-menu-items` | 2 | `FALLBACK_MENU_ITEMS` tĩnh tối thiểu (trang chủ + thông báo) |

Trước dot-2770 sidebar là NAV tĩnh 8 nhóm/61 mục cho mọi vai trò; từ
dot-2770 sidebar là menu động theo quyền (§6), 61 href đã biết chỉ còn
là bảng nhận diện đích Next trong lib, không phải menu hiển thị.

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

1. ~~**Shell chưa tiêu thụ menu động**~~ — đã nối dot-2770 (§6):
   `shell-menu-consumers` = 1, NAV tĩnh đã bỏ, comment BLOCKED-JWT
   stale đã xóa. Residual còn lại của mục này: chưa live-check
   desktop/mobile 2 tài khoản fake khác quyền + fallback khi chặn
   `/api/menu` sau rebuild (parent/web-checker), nên X-03/A020 vẫn
   PARTIAL, không tự promote.
2. **quyền menu ≠ quyền action**: menu theo vai trò chỉ ẩn/hiện mục;
   phân quyền từng action ở BFF là X-07 (PARTIAL riêng) — đóng X-03
   không đóng X-07 và ngược lại.
3. Lệch `dataItems` vô hiệu (`zt="1"` Next vs kể cả vô hiệu ở gốc,
   §3) và `px` live toàn null đã quan sát r74: sort `px` đúng code
   nhưng dữ liệu demo không chứng minh thứ tự thật.
4. Bằng chứng live hiện có (r74): menu 44 node / cây 6 root / orphan
   0 + preload `dataItems` 72 loại PASS qua API; chưa có live proof
   sidebar hiển thị theo vai trò — web-check sau rebuild bản đã nối
   Shell (dot-2770) mới promote được X-03/A020.

## 5. dot-2768 review139 slice5 — lib/component menu động sẵn sàng nối

Theo quyết định VN nhóm 3/4 mục 5 (`decisions-vn-group34.md`):
`src/lib/dynamic-menu.ts` (thuần, client-safe) + `src/components/DynamicMenuNav.tsx`
giao sẵn sàng nối, **chưa nối Shell tại dot-2768** (nối ở dot-2770
§6; X-03/A020 vẫn PARTIAL tới live-check 2 tài khoản fake khác
quyền sau rebuild):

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

## 6. dot-2770 review140 slice1 — đã nối Shell DynamicMenuNav

Senior tự approve (quy trình 6 bước; quyết định VN nhóm 3/4 mục 5):
Shell không có slot nav và mọi page import Shell trực tiếp, nên sửa
Shell tối thiểu phần nav là bắt buộc — chỉ thay khối `<nav>` NAV tĩnh
61 mục bằng `<DynamicMenuNav userCode={userCode} />`, bỏ NAV +
comment BLOCKED-JWT stale; khung skip-link/aside/main/LogoutButton
giữ nguyên. Component riêng giữ toàn bộ logic hiển thị:

- Menu hiển thị đúng cây `authorizeMenu` được cấp qua `GET /api/menu`
  (least-privilege hiển thị); root `null` dựng từ `data` đã cấp.
- **Fallback tĩnh tối thiểu khi lỗi/rỗng/đang tải lần đầu**: đúng
  trang chủ `/` + thông báo `/thong-bao` + thông báo trạng thái
  (role=alert; đang tải role=status + aria-busy) + đăng xuất Shell
  giữ sẵn — tuyệt đối không fallback full menu 61 mục. Menu rỗng
  (chưa cấp quyền) phân biệt lỗi API bằng thông báo riêng.
- ~~Cache SWR theo `userCode`~~ — đã bỏ dot-2784 (§7): cache cũ lộ
  menu không còn quyền khi `/api/menu` bị chặn/treo.
- Khóa bằng `tests/unit/dot2770-basehosp-review140-menu-shell.test.ts`
  + cập nhật khóa dot2551/dot2768 (gồm sửa khóa preload stale
  `parseMenuPreloadParam` từ dot-2595). X-03/A020 vẫn **PARTIAL**:
  promote cần parent merge + rebuild RAM-gated + live-check
  desktop/mobile 2 tài khoản fake khác quyền thấy menu khác nhau,
  fallback khi chặn `/api/menu`, 0 POST ghi ngoài ý muốn.

## 7. dot-2784 review142 slice3 — chặn /api/menu: fallback không lộ menu cũ

Senior tự approve (quy trình 6 bước; quyết định VN nhóm 3/4 mục 5
`decisions-vn-group34.md`: fallback tập tối thiểu, tuyệt đối không
full menu; least-privilege hiển thị). Lỗ hổng còn lại sau dot-2770:
cache SWR hiển thị menu authorized cũ trước khi revalidate xong —
quyền vừa thu hồi, đổi tài khoản cùng mount, hoặc `/api/menu` bị
chặn/treo đều lộ menu không còn quyền (treo thì vô hạn, fetch chưa
timeout); response menu authorized cũng chưa chắc `no-store`
(`applySessionCookie` chỉ ép khi gắn cookie, throttle thì không)
nên browser/proxy có thể phát lại menu phiên trước.

- `DynamicMenuNav`: bỏ cache SWR; mỗi mount/đổi `userCode` chỉ hiện
  tối thiểu trang chủ + thông báo + trạng thái tải tới khi fetch
  tươi xong, kết quả fetch của user trước bị hủy (`cancelled`).
- `fetchDynamicMenu`: timeout 8s (`MENU_FETCH_TIMEOUT_MS`, tiêm được
  khi test) + `cache: 'no-store'` + `redirect: 'error'`; mọi lỗi
  401/403/502/abort/HTML/timeout về fallback đúng `/` + `/thong-bao`.
- `GET /api/menu`: ép `Cache-Control: no-store` mọi response
  (401/400/403/200/502), không phụ thuộc throttle cookie.
- Khóa bằng `tests/unit/dot2784-basehosp-review142-menu-fallback.test.ts`
  (FAIL-on-base 5/6). X-03/A020 vẫn **PARTIAL**: promote cần parent
  merge + rebuild RAM-gated + live-check desktop/mobile chặn
  `/api/menu` (abort + treo) thấy fallback tối thiểu, 2 tài khoản
  fake khác quyền thấy menu khác nhau, 0 POST ghi ngoài ý muốn.

## 8. dot-2790 review143 slice1 — menu authorized ghim Trang chủ + Thông báo

Senior tự approve (quy trình 6 bước; residual X-03/A020 r142): menu
động normal thiếu link Trang chủ `/` vì cây Sys_Module được cấp
thường không chứa trang chủ/thông báo. Mẫu admin console
healthcare: mục ghim đầu nav luôn hiện, menu theo quyền nằm dưới.

- `pinnedNavItems(state)` (`src/lib/dynamic-menu.ts`, thuần): kind
  `authorized` -> ghim Trang chủ `/` + Thông báo hệ thống
  `/thong-bao` đầu nav + cây được cấp đã khử trùng 2 đích đó (lá
  trùng bị bỏ, nút trùng có con giữ nhãn nhóm không bấm, nhóm rỗng
  sau khử bị tỉa). Cây authorized gốc không sửa — khóa
  dot-2768/2784 giữ nguyên.
- `fallback`/`empty`/đang tải: giữ nguyên tập tối thiểu dot-2784
  đúng 2 mục + message, không ghim thêm, không cache menu cũ.
- `DynamicMenuNav` render qua `pinnedNavItems(state)`; không sửa
  `Shell.tsx`.
- Khóa bằng `tests/unit/dot2790-basehosp-review143-menu-home.test.ts`
  (FAIL-on-base 6/6). X-03/A020 vẫn **PARTIAL**: promote cần parent
  merge + rebuild RAM-gated + live-check desktop/mobile menu normal
  thấy Trang chủ/Thông báo đầu nav, fallback khi chặn `/api/menu`,
  0 POST ghi ngoài ý muốn.

## 9. dot-2797 review144 slice2 — active trang chi tiết + href "/" cuối

Senior tự approve (quy trình 6 bước; residual X-03/A020 sau
dot-2790 ghim Trang chủ/Thông báo). Audit tìm 2 defect thật:

- `DynamicMenuNav` so khớp tuyệt đối `pathname === href`: trang
  chi tiết lồng dưới mục menu (`/to-chuc/nguoi-dung/[account]`,
  `/du-lieu-co-ban/danh-muc-thuoc/[ypCode]` — page thật) mất
  highlight + `aria-current`; cha/con trùng đích (Index/Form cùng
  trang Next) lại cùng `aria-current="page"`. Mẫu admin console
  healthcare: sidebar giữ ngữ cảnh mục cha, đúng 1 mục current.
  `activeMenuItem(items, pathname)` (`src/lib/dynamic-menu.ts`,
  thuần) chọn href khớp dài nhất theo biên segment, Trang chủ `/`
  chỉ khớp đúng `/`, trả chính node để component so tham chiếu —
  đúng 1 current kể cả trùng id/href. Không sửa `Shell.tsx`, ghim
  dot-2790 + fallback dot-2784 giữ nguyên.
- `resolveMenuHref`: urlAddress MVC có `/` cuối được legacy
  resolver chuẩn hóa nhưng href Next đã biết có `/` cuối
  (`/to-chuc/nguoi-dung/`) bị loại + đếm `unmappedCount` — mục đã
  cấp biến mất chỉ vì dấu `/` cuối quản trị nhập. Nay bỏ đúng 1
  dấu `/` cuối rồi vẫn phải khớp `KNOWN_NEXT_HREFS`; route lạ,
  external, `//`, `/login/` vẫn fail-closed như cũ.
- Khóa bằng `tests/unit/dot2797-basehosp-review144-menu-active.test.ts`
  (FAIL-on-base 8/8). X-03/A020 vẫn **PARTIAL**: promote cần parent
  merge + rebuild RAM-gated + live-check desktop/mobile menu normal
  (Trang chủ/Thông báo đầu nav, vào trang chi tiết thấy đúng 1 mục
  active/`aria-current`), fallback khi chặn `/api/menu`, 2 tài
  khoản fake khác quyền thấy menu khác nhau, 0 POST ghi ngoài ý muốn.

## 10. dot-2803 review145 slice2 — menu gắn danh tính phiên + trùng id fail-closed

Senior tự approve (quy trình 6 bước; residual X-03/A020 sau
dot-2770/2784/2790/2797, mẫu admin console healthcare
Epic/Cerner/Oracle Health: nav gắn danh tính phiên, payload lệch
danh tính bị loại tường minh). Audit tìm 2 defect thật:

- Payload `GET /api/menu` không mang danh tính, client nhận mọi
  payload `ok`: cookie đổi giữa chừng (tab khác đăng xuất/đăng nhập
  tài khoản khác, session adopt) thì menu tài khoản B hiện dưới
  Shell của A — lộ cấu trúc chức năng không thuộc phiên đang hiển
  thị. BFF nay echo `userCode: operator.userCode`; `DynamicMenuNav`
  fetch kèm `expectedUserCode: userCode`, `parseMenuResponse` chỉ
  nhận khi khớp đúng — lệch/thiếu echo -> fallback tối thiểu
  (Trang chủ/Thông báo + message), không menu người khác, không
  full menu. Ghim dot-2790, active dot-2797, no-cache dot-2784 giữ
  nguyên; không sửa `Shell.tsx`.
- Trùng `id` node: cây `authorizeMenu` chấp nhận 2 node cùng id
  (key React trùng, render/active mơ hồ), data phẳng root ghi đè
  lặng node trước trong Map. Nay trùng id ở bất kỳ tầng nào ->
  fallback fail-closed, nhất quán trùng-id của `normalizeMenuRows`
  ở BFF (dot-2516).
- Chứng minh targeted thuần dữ liệu (không login/DB/ghi): 2 tài
  khoản fake khác quyền (tổ chức vs từ điển) cho 2 menu khác nhau
  không lẫn, payload chéo danh tính/thiếu echo/trùng id -> tối
  thiểu, rỗng -> empty tối thiểu, href lạ/external/javascript bị
  loại + đếm unmapped. Khóa bằng
  `tests/unit/dot2803-basehosp-review145-menu-identity.test.ts`
  (FAIL-on-base 7/10). X-03/A020 vẫn **PARTIAL** tới parent merge +
  rebuild RAM-gated + live-check 2 tài khoản fake khác quyền thấy
  menu khác nhau, fallback khi chặn `/api/menu`, active chi tiết,
  desktop/mobile, 0 POST ghi ngoài ý muốn — không tự promote.

## 11. dot-2809 review146 slice2 — danh tính rỗng + bfcache + seed 2 fake đảo ngược

Senior tự approve (quy trình 6 bước; residual X-03/A020 sau
dot-2803 identity echo, mẫu admin console healthcare: nav gắn danh
tính phiên, khôi phục trang phải revalidate quyền). Audit tìm 2 lỗ
còn lại + chuẩn bị bằng chứng live 2 tài khoản:

- **Danh tính rỗng tắt kiểm identity**: `parseMenuResponse` chỉ kiểm
  echo khi `expectedUserCode` non-empty — Shell mất danh tính
  (`userCode=''`) thì payload menu của bất kỳ tài khoản nào cookie
  đang giữ cũng hiện. Nay caller đã truyền expected mà rỗng/trắng
  -> fallback tối thiểu; BFF `GET /api/menu` cũng 401 khi operator
  thiếu `userCode` (không trả menu kèm echo rỗng). Caller thuần dữ
  liệu không truyền expected giữ nguyên (test/lib).
- **bfcache phát lại menu phiên trước**: back/forward khôi phục DOM
  menu authorized cũ không refetch — đăng xuất/đăng nhập tài khoản
  khác ở tab khác rồi quay lại vẫn thấy menu cũ, `no-store`
  dot-2784 không chặn bfcache. `DynamicMenuNav` nghe `pageshow`
  persisted -> reset tối thiểu + fetch tươi (`reloadNonce`).
- **Seed 2 fake khác quyền đảo ngược** (`scripts/fake-seed/`):
  `seed-zzfake146-menu.sql` tạo `ZZFAKE_MENU_A` (role org demo chỉ
  cấp nhánh Người dùng `/User/Index`) và `ZZFAKE_MENU_B` (chỉ Loại
  từ điển `/ItemsType/Index`), mỗi role cấp lá + toàn bộ chuỗi cha
  `Sys_Module` (BaseAPI `GetMenuList` giao module zt='1'/org với
  `Sys_RoleAuthorize` zt='1', không tự thêm cha — thiếu cha là
  orphan bị BFF tỉa), đúng 1 role/user (RoleIdList rỗng bị
  GetMenuList FAIL), không Administrator/HospAdministrator/IsRoot.
  Seed khóa `Locked=1` + placeholder `ZZFAKE146-LOCKED-NO-LOGIN`
  (không mật khẩu dùng được trong repo), idempotent, 1 transaction,
  guard org demo/schema/chống chiếm/đúng-1-lá/chuỗi cha/disjoint lá;
  `cleanup-zzfake146-menu.sql` đảo ngược chỉ dòng marker,
  `verify-zzfake146-menu.sql` SELECT-only (ứng viên lá, operator,
  khóa/role, cấp + chain_assert, disjoint, counts). Slice này
  KHÔNG chạy seed, KHÔNG login.
- Cách web-checker vòng sau chứng minh (parent chạy seed trên demo
  DB sau verify ứng viên lá đúng 1/nhánh): admin đặt lại mật khẩu
  từng fake qua A346 + mở khóa; login `ZZFAKE_MENU_A` đúng 1 lần ->
  nav ghim Trang chủ/Thông báo + Người dùng, KHÔNG Loại từ điển,
  active chi tiết đúng 1 `aria-current`; đăng xuất, login
  `ZZFAKE_MENU_B` đúng 1 lần -> đảo ngược; chặn `/api/menu` ->
  fallback tối thiểu; desktop/mobile, 0 POST ghi ngoài ý muốn,
  session không timeout; xong khóa lại + cleanup + verify counts 0.
  Menu ẩn/hiện không thay gate action X-07.
- Khóa bằng `tests/unit/dot2809-basehosp-review146-menu-fake-seed.test.ts`
  (FAIL-on-base 8/11). X-03/A020 vẫn **PARTIAL** tới parent merge +
  rebuild RAM-gated + live-check 2 fake trên — không tự promote.

## 12. dot-2815 review147 slice3 — 0-role rỗng trung thực thay 502

Senior tự approve (quy trình 6 bước; residual r146: phiên fake
0-role nav tối thiểu 2 link + alert đúng fail-closed nhưng
`GET /api/menu` **502** upstream, chưa phải menu rỗng trung thực):

- **Gốc rễ**: BaseAPI `SystemController.GetMenuList` FAIL mã 40004
  msg "Id cơ sở và thông tin vai trò không được để trống" khi
  `OrganizeId` trống / `Data` null / `RoleIdList.Count==0`. BFF đã
  fail-closed org từ session (`NO_ORGANIZE` 403 trước upstream,
  dot-2540) và `Data` luôn dựng non-null, nên FAIL đúng cả mã lẫn
  msg chỉ còn nghĩa user chưa được cấp vai trò nào (0-role) —
  không phải lỗi tạm thời, thông báo fallback "thử lại" là không
  trung thực. Nay `GET /api/menu` map đúng trường hợp đó thành
  **200 rỗng trung thực** `{ok, userCode echo, data: [],
  authorizeMenu: [], orphanCount: 0}` + `no-store` (preload=1 vẫn
  kèm `dataItems`); client hiện `empty` tối thiểu
  `[/, /thong-bao]` + thông báo chưa được cấp menu, phân biệt rõ
  với fallback lỗi. Lệch mã/msg, thiếu org phiên, lỗi từ điển
  preload vẫn 502 như cũ.
- **Root/Administrator 0-role giữ 502 + fallback alert**: nhánh
  service `isRoot/isAdministrator` của `GetMenuList` không cần
  role (menu hệ thống), map rỗng sẽ che lỗi cấu hình/seed (vd fake
  IsRoot chưa seed role ở r146). Residual này cần seed role cho
  fake root hoặc sửa controller backend ngoài slice menu — không
  tự fake rỗng cho root. Kèm sửa client: root
  `authorizeMenu=null` + `data=[]` tường minh là rỗng thật
  (SUCCESS null->[] dot-2188) -> `empty`, trước rơi fallback
  "không tải được"; `data` thiếu/hỏng vẫn fallback.
- Echo `userCode` dot-2803, bfcache dot-2809, ghim Trang
  chủ/Thông báo dot-2790, active href dài nhất dot-2797 giữ
  nguyên; 502 còn lại vẫn fallback tối thiểu + `role=alert`,
  không lộ menu cũ/chéo user, không full menu tĩnh.
- Khóa bằng
  `tests/unit/dot2815-basehosp-review147-menu-zero-role.test.ts`
  (FAIL-on-base 4/8). X-03/A020 vẫn **PARTIAL** tới parent merge +
  rebuild RAM-gated + live-check 2 fake khác quyền
  (`ZZFAKE_MENU_A/B` dot-2809) và phiên 0-role thường thấy empty
  trung thực — không tự promote.

## 13. dot-2820 review148 slice2 — seed lá B thật + mục cấp bị ẩn tường minh

Senior tự approve (quy trình 6 bước; residual r147 rebuild
GATE_FAIL RAM nên menu A/B + fallback chưa live, seed dot-2809
lộ 2 defect khi slice1 r147 chạy thật trên demo DB):

- **Seed port variant r147 vào repo**: lá B `/ItemsType/Index`
  (§11) không tồn tại trong `Sys_Module` demo (0 ứng viên, guard
  THROW 51463) — `seed-zzfake146-menu.sql` +
  `verify-zzfake146-menu.sql` đổi sang module thật
  `/ItemsData/Index` Quản lý từ điển -> `/tu-dien` (chuỗi cha
  Quản lý hệ thống -> gốc, grants B=2 như đã seed r147); chain
  table thêm `COLLATE Chinese_PRC_CI_AS` khớp `Sys_Module`
  (thiếu là Msg 468 collation Latin xung đột, rollback toàn bộ).
  Marker Id/account/role giữ nguyên họ `14600000`/
  `ZZFAKE_MENU_A/B`, Locked=1 + placeholder giữ nguyên nên
  `cleanup-zzfake146-menu.sql` đảo ngược đúng cả dòng đã seed
  r147. Slice này không chạy seed/login/ghi DB.
- **Mục cấp mà ẩn không còn nuốt lặng**: `unmappedCount`
  (urlAddress không đích Next) + `orphanCount` BFF dot-2516
  (thiếu nhóm cha) trước đây không hiện ở đâu — authorized một
  phần trông trọn vẹn, cây toàn ẩn báo "chưa được cấp menu nào"
  sai sự thật. Nay `DynamicMenuState.orphanCount` được tiêu thụ:
  authorized kèm cảnh báo đếm mục ẩn, empty-toàn-ẩn có thông báo
  "đã được cấp N mục menu nhưng chưa hiển thị được" phân biệt
  chưa cấp/0-role thật (§12 giữ nguyên); root data phẳng tự đếm
  orphan/vòng cha (không cộng đôi orphanCount payload);
  orphanCount hỏng kiểu/trần -> fallback fail-closed. Ẩn vì
  thiếu cấu hình/đích khác ẩn vì thiếu quyền — admin sửa
  Sys_Module/grant cha thay vì cấp lại quyền đã có.
- Khóa bằng
  `tests/unit/dot2820-basehosp-review148-menu-ab-fallback.test.ts`
  (FAIL-on-base 9/11) + cập nhật payload B dot-2809 theo lá thật.
  X-03/A020 vẫn **PARTIAL** tới parent merge + rebuild RAM-gated
  + live-check 2 fake A (chỉ Người dùng) / B (chỉ Quản lý từ
  điển) desktop/mobile, chặn `/api/menu` fallback tối thiểu,
  0-role empty, session không timeout, 0 POST ghi ngoài ý muốn
  — không tự promote.
