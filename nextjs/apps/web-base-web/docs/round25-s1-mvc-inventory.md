# Vòng 25 slice S1 — kiểm kê Web MVC của web-base-web và kế hoạch xóa an toàn giữ API

- Nền: `6bd1c3c86` trên `V2.2`, branch mới
  `dot-r25-baseweb-s1-mvc-inventory`, worktree riêng `~/workspace/wt-r25-s1`.
- Phạm vi duy nhất: kiểm kê project .NET Web MVC tương ứng với cổng
  Next.js `web-base-web`, lập kế hoạch xóa an toàn giữ lại API, tài liệu
  này và một guard kiểm thử khóa số liệu
  (`tests/unit/round25-s1-mvc-inventory.test.ts`).
- **Slice này KHÔNG xóa Web MVC**, không sửa mã nguồn sản phẩm, không
  đăng nhập, không tự hợp nhất, không tự đẩy mã, không đụng cây HO71 và
  không sửa mã do người dùng tự thay đổi. Mọi số liệu dưới đây đo trực
  tiếp trên nền `6bd1c3c86` bằng `git ls-files` và đếm dòng trên tệp đã
  theo dõi (tracked), không tính `bin/`/`obj/`/`node_modules`.

## 1. Planning (kế hoạch)

- Xác định đúng project Web MVC gốc của `web-base-web`, phân biệt với
  project HOSP đã xóa Web MVC ở portal trước và với các project API
  phải giữ lại.
- Kiểm kê controllers, actions, views, jobs/schedules, số tệp và số
  dòng; rà soát tham chiếu project, solution, compose và các điểm chạm
  ngoài project (SSO, script chạy, kiểm thử Next.js đọc tệp gốc).
- Viết kế hoạch xóa theo từng bước kèm điều kiện cổng, kiểm chứng sau
  xóa và đường lui (rollback), để parent thực hiện khi đủ điều kiện.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt phạm vi: chỉ kiểm kê và lập kế hoạch, tuyệt
  đối không xóa trong slice này vì cổng xóa chưa mở — ma trận
  `docs/review100-matrix.md` hiện ghi PASS-code **112/112** trên mẫu số
  hiệu lực 112 nhưng PASS live mới **108/112**, còn 4 mục PARTIAL
  LC-090, LC-091, LC-092, LC-094, và chưa đủ 100 vòng review thật kèm
  parent kiểm chứng.
- Số action phải ghi tách hai lớp: action khai báo trực tiếp trong mã
  nguồn của project và action định tuyến được (routable) gồm action kế
  thừa từ lớp cơ sở framework, tránh trộn hai con số thành một.
- Kế hoạch xóa phải giữ nguyên API và thư viện dùng chung; mọi tham
  chiếu vào Web MVC từ bên ngoài đều phải có bước xử lý riêng, không
  xóa thư mục rồi để solution/compose/kiểm thử vỡ theo.

## 3. Development (thực hiện kiểm kê)

### 3.1. Project Web MVC tương ứng

- Project gốc: `Newtouch.HIS.Base/Newtouch.HIS.Base.Web`
  (`Newtouch.HIS.Base.Web.csproj`, SDK Web, `net6.0`), chạy cổng
  **5238** (`Program.cs` đặt `UseUrls("http://127.0.0.1:5238")`, route
  mặc định `{controller=Login}/{action=Index}/{id?}` cộng route areas).
- Định danh ứng dụng trong `appsettings.json`: `AppId` là `BASE.BASE`;
  tệp cấu hình có 102 dòng với 7 khóa cấp cao nhất `AccessConfig`,
  `AllowedHosts`, `BusinessConfig`, `BusinessDB`, `Logging`,
  `RedisConfig`, `Token_ApiManage` (chỉ ghi tên khóa, không ghi giá trị).
- Đây là Web MVC của Base Web, khác với Web MVC HOSP
  (`Newtouch.HIS.Base.HOSP.Web`) đã bị xóa ở portal `web-base-hosp`;
  hai portal dùng chung thư mục `Newtouch.HIS.Base` nhưng là hai project
  Web riêng. Cổng Next.js thay thế là `nextjs/apps/web-base-web`
  (cổng 3538), gọi API qua BFF tới HOSP.API cổng 5333 và BaseAPI cổng
  7001, không gọi Web MVC 5238.

### 3.2. Số tệp và số dòng của Web MVC

Tổng cộng **138 tệp** đã theo dõi, **13935 dòng**, 1181125 byte:

| Thư mục | Tệp | Dòng | Ghi chú |
| --- | ---: | ---: | --- |
| `Controllers/` | 21 | 1807 | xem mục 3.3 |
| `Views/` | 52 | 5619 | 51 tệp `.cshtml` + 1 tệp không đuôi `Views/Login/XXcf5Y9E` |
| `wwwroot/` | 53 | 5333 | `Content/` 48, `css/` 2, `js/` 3 |
| `Shims/` | 5 | 554 | lớp đệm tương thích chỉ dùng trong Web |
| `Helpers/` | 2 | 155 | `DecimalModelBinder.cs`, `DecimalParseHelper.cs` |
| `Models/` | 1 | 110 | `BottomButtonViewModel.cs` |
| `Configs/` | 1 | 61 | `Log4Net.config` |
| Gốc project | 3 | 296 | `Program.cs`, `appsettings.json`, tệp `.csproj` |

Theo đuôi tệp: `.cshtml` 51, `.cs` 30, `.png` 26, `.jpg` 14, `.js` 7,
`.css` 3, `.gif` 3, `.config` 1, `.csproj` 1, `.json` 1 và 1 tệp không
đuôi. Tổng kiểm tra chéo: 21 + 52 + 53 + 5 + 2 + 1 + 1 + 3 = 138 tệp.

### 3.3. Controllers và actions

Có **21 tệp controller**: 20 controller cụ thể và 1 lớp cơ sở
`ControllerBase` (kế thừa `OrgControllerBase` của framework, khai báo
action ảo `Details`). Trong 20 controller cụ thể, 17 controller miền
nghiệp vụ kế thừa `ControllerBase`, `ClientsDataController` và
`HomeController` kế thừa thẳng `Controller`, `LoginController` kế thừa
`LoginBaseController`.

Action khai báo trực tiếp trong mã nguồn project: **84 action** (đếm
phương thức `public` không phải hàm dựng; guard kiểm thử đếm lại đúng
cách này). Cộng action kế thừa `Index`/`Form`/`Details` và các action
của lớp cơ sở đăng nhập, tổng số action định tuyến được là **131**,
khớp mẫu số lịch sử của ma trận review100 (131 = 112 hiệu lực + 18
BLOCKED chết/hard-ban + 1 MISSING đã loại theo quyết định vòng 6).

| Controller | Dòng | Action khai báo | Nhóm |
| --- | ---: | ---: | --- |
| `ClientsDataController` | 75 | 1 | gốc |
| `ControllerBase` | 20 | 1 | gốc (lớp cơ sở) |
| `HomeController` | 141 | 5 | gốc |
| `LoginController` | 131 | 4 | gốc |
| `SysMedicineClassificationController` | 83 | 4 | PharmacyDrugStorage |
| `SysMedicineFormulationController` | 124 | 6 | PharmacyDrugStorage |
| `SysMedicineStorageIOModeController` | 68 | 3 | PharmacyDrugStorage |
| `SysMedicineUnitController` | 62 | 3 | PharmacyDrugStorage |
| `SysMedicineUsageController` | 77 | 6 | PharmacyDrugStorage |
| `RehabChargeClassificationController` | 79 | 6 | Rehabilitation |
| `RehabChargeItemController` | 100 | 7 | Rehabilitation |
| `SysDiagnosisController` | 85 | 3 | Settlement |
| `SysTCMSyndromeController` | 83 | 3 | Settlement |
| `ApplicationController` | 115 | 7 | Sys |
| `DutyController` | 58 | 3 | Sys |
| `ItemsDataController` | 74 | 4 | Sys |
| `ItemsTypeController` | 117 | 5 | Sys |
| `OrganizeController` | 133 | 4 | Sys |
| `SysGlobalConfigController` | 61 | 3 | Sys |
| `SysNationController` | 60 | 3 | Sys |
| `SysNationalityController` | 61 | 3 | Sys |

Tổng kiểm tra chéo: cột action cộng lại đúng 84, cột dòng cộng lại
đúng 1807.

### 3.4. Views và tài sản tĩnh

- `Views/` có **52 tệp** trong 19 thư mục con cộng 2 tệp gốc
  (`_ViewImports.cshtml`, `_ViewStart.cshtml`): `Shared/` 7,
  `Organize/` 4, `Application/` 3, `Home/` 3,
  `SysMedicineFormulation/` 3, còn lại mỗi miền nghiệp vụ 2 tệp
  (`Index` + `Form`), riêng `Login/` có `Index.cshtml` và tệp không
  đuôi `XXcf5Y9E`.
- `wwwroot/` có **53 tệp**: ảnh trong `Content/img/` (gồm logo, ảnh nền
  đăng nhập, con dấu `signet.gif` và ảnh mẫu), 4 tệp JavaScript phía
  client trong `Content/js/`, 2 tệp CSS redesign và 3 tệp JavaScript
  trong `js/` (gồm `baseweb-vi.js`). Trước khi xóa phải đối chiếu từng
  tài sản còn cần với bản đã đưa sang cổng Next.js, đặc biệt logo và
  con dấu không được tự chế lại.

### 3.5. Jobs và schedules

**Không có job hay lịch chạy nền nào trong Web MVC**: quét toàn bộ mã
nguồn và cấu hình của project không thấy `BackgroundService`,
`IHostedService`, `AddHostedService`, Quartz, Hangfire, `Timer` hay
cron; `Program.cs` chỉ đăng ký dịch vụ web, bộ lọc và route. Quét tương
tự trên `Newtouch.HIS.Base.Infrastructure` và
`Newtouch.HIS.Base.HOSP.API` cũng cho kết quả 0, nên xóa Web MVC không
làm mất tác vụ nền nào và không cần chuyển lịch chạy sang nơi khác.

### 3.6. Tham chiếu project, solution và compose

- `Newtouch.HIS.Base.Web.csproj` có đúng **1 `ProjectReference`** tới
  `..\Newtouch.HIS.Base.Infrastructure\Newtouch.HIS.Base.Infrastructure.csproj`,
  **10 `PackageReference`** và **11 tham chiếu DLL** tới
  `his-dll-common/Net6` (Framework.Web, Lib.Framework, Lib.Base,
  Lib.Redis, Lib.Services, Base.Domain, Base.DomainService,
  Base.Repository, Lib.DataBaseSvr, DrgGroup chs_drg_11 và
  wuhan_2022). Các DLL trong `his-dll-common` là tài sản dùng chung,
  xóa Web MVC chỉ bỏ tham chiếu của project này, không xóa tệp DLL.
- **Không project nào tham chiếu ngược vào Web MVC**: quét mọi tệp
  `.csproj` trong repo không có `ProjectReference` nào trỏ tới
  `Newtouch.HIS.Base.Web.csproj`. Ngược lại,
  `Newtouch.HIS.Base.Infrastructure` được tham chiếu bởi HOSP.API,
  project kiểm thử Infrastructure, chính Web MVC và 7 API khác (CIS,
  EMR, Herp, MRMS, OR, PDS, MRQC) nên phải giữ tuyệt đối.
- Solution `Newtouch.HIS.Base/Newtouch.HIS.Base.sln` chứa đúng 3
  project: `Newtouch.HIS.Base.Infrastructure`,
  `Newtouch.HIS.Base.Web` và `Newtouch.HIS.Base.HOSP.API` (project
  kiểm thử Infrastructure không nằm trong solution). Khi xóa phải gỡ
  dòng project Web cùng các dòng cấu hình build của nó khỏi solution.
- `docker-compose.yml` có dịch vụ `baseweb` (profile `all`, build bằng
  `docker/Dockerfile.app` với `PROJECT` trỏ tới tệp `.csproj` của Web,
  cổng `5238:5238`, healthcheck `GET /Login/Index`). Khi xóa phải gỡ
  cả dịch vụ này; đây là điểm chạm compose duy nhất trỏ vào Web MVC.
- Điểm chạm ngoài project cần xử lý khi xóa: `SiteBaseWebHost` trong
  `Newtouch.HIS.SSO/HIS.SSO/appsettings.json` đang trỏ
  `http://127.0.0.1:5238/` (menu/điều hướng SSO), hai script chạy
  `run-base-web.sh` và `run-base-web-stg.sh` ở gốc repo, hai script
  chuyển đổi lịch sử `apply-baseweb-vi.py` và `port-base-web2.py`, và
  **21 tệp kiểm thử đơn vị** của `web-base-web` đang đọc trực tiếp tệp
  trong thư mục Web MVC để đối chiếu gốc — các kiểm thử này phải
  chuyển sang bản chụp (snapshot/fixture) hoặc gỡ cùng lúc, nếu không
  bộ kiểm thử sẽ vỡ ngay sau khi xóa thư mục.

### 3.7. API và thư viện giữ lại sau khi xóa

| Project giữ lại | Tệp | Dòng | Vai trò |
| --- | ---: | ---: | --- |
| `Newtouch.HIS.Base.HOSP.API` (`net8.0`) | 39 | 8597 | API cổng 5333, 19 tệp controller gồm `BaseController` nhiều phần phục vụ cả hai cổng Base |
| `Newtouch.HIS.Base.Infrastructure` (`net8.0`) | 349 | 27267 | miền nghiệp vụ và kho dữ liệu dùng chung cho 9 project |
| `Newtouch.HIS.Base.Infrastructure.Tests` (`net8.0`) | 2 | 145 | kiểm thử Infrastructure, tham chiếu Infrastructure |
| `Newtouch.HIS.SSO/HIS.BaseAPI` | 17 | 2026 | BaseAPI cổng 7001, 6 tệp controller, BFF của cổng Next.js đang gọi |

HOSP.API tự tham chiếu Infrastructure và không tham chiếu Web MVC,
nên về mặt biên dịch, xóa Web MVC không chạm vào API. Cấu hình
`AppId` `BASE.BASE` và các khóa trong `appsettings.json` của Web phải
được đối chiếu với cấu hình phía Next.js/BFF trước khi xóa để không
mất thông tin định danh ứng dụng.

## 4. Testing (kiểm thử)

- Guard `tests/unit/round25-s1-mvc-inventory.test.ts` đếm lại trực
  tiếp trên hệ thống tệp: tổng 138 tệp, từng thư mục con, 21 tệp
  controller, 84 action khai báo, 52 tệp view, 53 tệp `wwwroot`, 0 dấu
  hiệu job/schedule, đúng 1 `ProjectReference` của Web, solution còn đủ
  3 project, compose còn dịch vụ `baseweb` cổng 5238, và số liệu của
  các project API giữ lại. Guard cũng khóa các con số then chốt trong
  chính tài liệu này và kiểm tra tài liệu không chứa ký tự CJK.
- Khi tới bước xóa thật, guard này phải được cập nhật trong cùng commit
  xóa (đảo kỳ vọng thành trạng thái sau xóa), nếu không nó sẽ báo đỏ —
  đó là chủ đích khóa số liệu, không phải lỗi.
- Kết quả chạy kiểm thử targeted của slice ghi trong báo cáo cho
  parent; slice không chạy build Next.js, không đăng nhập và không
  kiểm tra trực tiếp vì không thay đổi mã sản phẩm.

## 5. Review (rà soát sau thực hiện) — kế hoạch xóa an toàn

Điều kiện cổng trước khi xóa (chưa đạt tại vòng 25):

1. Ma trận đạt 112/112 PASS live, đóng nốt 4 mục PARTIAL LC-090,
   LC-091, LC-092, LC-094 bằng kiểm tra trực tiếp thật.
2. Đủ 100 vòng review thật bao phủ controllers/actions/views/jobs của
   Web MVC so với cổng Next.js, mọi defect phát hiện đã sửa và kiểm
   lại.
3. Parent kiểm chứng độc lập và người dùng đồng ý chuyển bước, theo
   đúng quy tắc một cổng xong hoàn toàn mới xóa Web MVC của cổng đó.

Các bước xóa khi cổng mở (parent thực hiện, một commit riêng):

1. Chụp bản kê khai (manifest) toàn bộ 138 tệp kèm mã băm, giống tiền
   lệ x34 của `web-base-hosp`, và chuyển 21 kiểm thử đang đọc tệp gốc
   sang fixture/bản chụp để bộ kiểm thử vẫn xanh sau xóa.
2. Đối chiếu tài sản `wwwroot/` còn cần (logo, con dấu, ảnh đăng nhập)
   với bản trong cổng Next.js; thiếu tài sản nào thì bổ sung trước,
   không tự chế logo/con dấu thay thế.
3. Trỏ lại `SiteBaseWebHost` phía SSO sang cổng Next.js 3538 hoặc gỡ
   khóa theo thiết kế điều hướng đã duyệt; kiểm tra menu SSO không còn
   đường nào trỏ về 5238.
4. Gỡ dịch vụ `baseweb` khỏi `docker-compose.yml`, gỡ project Web khỏi
   `Newtouch.HIS.Base.sln`, gỡ hoặc lưu trữ hai script chạy
   `run-base-web.sh`/`run-base-web-stg.sh` và ghi chú hai script
   chuyển đổi lịch sử là tài liệu cũ.
5. Xóa thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` bằng
   `git rm -r`, cập nhật guard vòng 25 sang trạng thái sau xóa và cập
   nhật ma trận/tài liệu liên quan trong cùng commit.
6. Kiểm chứng sau xóa: build `Newtouch.HIS.Base.HOSP.API` và
   `Newtouch.HIS.Base.Infrastructure.Tests` thành công, chạy kiểm thử
   targeted của `web-base-web`, kiểm tra trực tiếp đăng nhập và các
   luồng chính trên cổng Next.js với phiên không hết hạn sớm, và quét
   toàn repo không còn tham chiếu sống nào tới cổng 5238.
7. Đường lui: toàn bộ thay đổi nằm trong một commit xóa, hoàn tác bằng
   một lệnh revert duy nhất; không xóa DLL dùng chung trong
   `his-dll-common` và không chạm Infrastructure/API nên revert không
   cần khôi phục dữ liệu.

Rủi ro còn lại đã ghi nhận: điều hướng SSO/UALogin chiều ra vẫn là mục
MISSING đã loại khỏi mẫu số hiệu lực theo quyết định fail-closed, việc
xóa Web MVC không làm thay đổi trạng thái đó; nếu sau này cần chiều ra
thì thiết kế chuyển hướng phía máy chủ không lộ token và mở mục mới.

## 6. Publishing (xuất bản)

- Chỉ commit trên branch `dot-r25-baseweb-s1-mvc-inventory` trong
  worktree riêng, gồm tài liệu này và guard kiểm thử; liên kết tượng
  trưng `node_modules` và tệp môi trường cục bộ không được commit.
- Không tự hợp nhất, không tự đẩy mã. Parent kiểm chứng số liệu rồi
  mới hợp nhất, đẩy mã và xóa branch đã hợp nhất theo quy trình chung.
- Rủi ro hợp nhất thấp: slice chỉ thêm hai tệp mới, không sửa tệp sẵn
  có nào, nên chỉ xung đột nếu slice song song tạo cùng tên tệp.
