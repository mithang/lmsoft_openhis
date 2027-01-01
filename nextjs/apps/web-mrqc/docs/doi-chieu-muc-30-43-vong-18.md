# Đối chiếu mục 30 và 43 — vòng review 18/100 (lát S6)

- **Nền mã nguồn:** `aa334a432`, nhánh `dot-mrqc-r18-s6`.
- **Phạm vi:** mục 30 `SysUser/PersonalInfo` và mục 43 `Home/Default`
  trong ma trận 48 mục. **48** là số **mục**, **18/100** là số **vòng
  review** — hai con số không liên quan nhau.
- **Mức kết luận của lát này:** PASS mức mã nguồn cho hai mục (có
  trang/chỉ số Next.js nối nguồn dữ liệu thật trong mã, test đỏ →
  xanh). Đây chưa phải PASS live: cần live-check riêng đăng nhập thật,
  mở `/thong-tin-ca-nhan` và `/` trên bản dựng thật, đối chiếu số liệu
  với hệ thống gốc, chụp màn hình máy tính + điện thoại. Không suy
  diễn PASS live từ tài liệu này.

## Quy trình sáu bước

1. **Planning:** đọc ma trận vòng 17 (mục 30 và 43 đều PARTIAL), đọc
   gốc `SysUserController.cs`, `HomeController.cs`,
   `Views/Home/Default.cshtml`, `_IndexHeaderNav.cshtml` và tổng quan
   Next.js hiện tại; xác định lát này chỉ chạm trang thông tin cá
   nhân mới, khối chỉ số trang tổng quan, lối vào ở Shell, tài liệu
   này và guard test.
2. **Review:** rà nguồn dữ liệu thật sẵn có trước khi thiết kế —
   `fetchSysUserPage` (hồ sơ người dùng), `callSsoAdmin` +
   `parseHeldRoles` (vai trò đang giữ), `getOrgList` (tên cơ sở),
   `getBlApplyList` (đơn xin theo trạng thái phê duyệt),
   `getNoticeUnReadProc` (thông báo chưa đọc), `getSysConfigList`
   (cấu hình hệ thống). Không nguồn nào trong số này cần dữ liệu bịa;
   nguồn lỗi phải hiện lỗi tường minh, không thành số 0.
3. **Development:** xây `/thong-tin-ca-nhan` và khối chỉ số QC dữ liệu
   thật trên `/` như mô tả dưới đây, giao diện mẫu 3 (thanh trên xanh
   biển đậm, menu ngang trắng, nội dung toàn màn hình), tiếng Việt có
   dấu đầy đủ.
4. **Testing:** guard `tests/unit/mrqc-r18-s6-personal-home.test.ts`
   viết trước, chạy đỏ (thiếu trang/thư viện), sửa tới xanh; chạy
   thêm test Shell mẫu 3 và kiểm tra kiểu.
5. **Review:** đối chiếu lại từng khối gốc ở bảng dưới, kiểm tra không
   chép chỉ số trình diễn cứng, không nhận tài khoản đích từ địa chỉ,
   không hiện hồ sơ người khác khi mã người dùng lệch phiên.
6. **Publishing:** một commit trên nhánh lát, không merge, không push,
   không chạm HO71; báo cáo bằng chứng live còn cần cho lát
   web-checker.

## Mục 30 — `SysUser/PersonalInfo`

### Gốc .NET

- Header gốc có liên kết "Thông tin cá nhân" tới
  `/SystemManage/SysUser/PersonalInfo`
  (`Views/Home/_IndexHeaderNav.cshtml:51`).
- Action `PersonalInfo()` (`SysUserController.cs:49-53`) chỉ đặt tiêu
  đề và trả trang thông báo `SysManageNotice` vì MRQC không có view
  SysUser của nhà cung cấp (D-NX28-AUDIT-003, ghi ngay trong tệp).
  Gốc không hiển thị bất kỳ trường thông tin cá nhân nào.
- Gốc cũng không có form đổi mật khẩu tại đây: `RevisePassword` chỉ
  có ở HOSP/PDS, không có trong Center/MRQC (ghi chú
  `SysUserController.cs:27-28`). Vì vậy đổi mật khẩu không thuộc mục
  30 của MRQC và không bịa form đổi mật khẩu trong lát này.

### Next.js sau lát này

- Trang mới `/thong-tin-ca-nhan`: danh tính lấy từ phiên máy chủ qua
  `requireOperator()`, không nhận tài khoản từ địa chỉ hay tham số
  truy vấn nên không xem được hồ sơ người khác qua trang này.
- Hồ sơ tra qua `fetchSysUserPage` với từ khóa là tài khoản của
  phiên, quét tối đa 1000 dòng như chi tiết người dùng, và chỉ hiện
  khi khớp cả tài khoản lẫn mã người dùng của phiên
  (`src/lib/personal-info.ts` — `ownProfileOf`). Khớp tài khoản mà
  lệch mã người dùng thì báo không tìm thấy, không hiện hồ sơ người
  khác.
- Trường hiển thị, tất cả từ dữ liệu thật: tài khoản đăng nhập, tên
  nhân viên, mã nhân viên, khoa/phòng, cơ sở y tế (tên thật khớp mã
  tổ chức của phiên qua `getOrgList`, không lấy cơ sở đầu danh
  sách), ngôn ngữ, trạng thái khóa, trạng thái tài khoản.
- Vai trò đang giữ đọc thật qua `GetRoleList` + `parseHeldRoles`;
  lỗi vai trò hiện riêng, không làm hỏng cả trang và không thành
  "chưa được gán vai trò nào" giả.
- Khối phiên đăng nhập hiện tại: tài khoản, họ tên trong phiên, mã
  khoa trong phiên, quyền quản trị (chỉ khi cờ thật trong phiên),
  địa chỉ đăng nhập (chỉ khi phiên có ghi nhận).
- Lối vào: mục "Thông tin cá nhân" trong nhóm Hệ thống của menu
  ngang và liên kết tài khoản trên thanh trên (như header gốc).
- Chỉ đọc, ghi rõ trên trang: không sửa hồ sơ, không gán/đổi vai trò
  (mục 31, chờ quyết mở khóa ghi), không đổi mật khẩu (gốc MRQC
  không có).

**Kết luận mục 30:** đóng ở mức mã nguồn — trang thông tin cá nhân
của chính tài khoản đã có, dữ liệu thật, mẫu 3, có dấu. Residual:
live-check đăng nhập thật (hồ sơ/vai trò/cơ sở khớp hệ thống gốc,
màn hình máy tính + điện thoại); sửa hồ sơ và đổi mật khẩu không
thuộc gốc MRQC nên không tính thiếu; gán/đổi vai trò vẫn là mục 31.

## Mục 43 — `Home/Default`

### Đối chiếu từng khối gốc với tổng quan Next.js

`HomeController.Default()` chỉ `return View()`, không cấp dữ liệu máy
chủ nào. Toàn bộ nội dung `Default.cshtml` là trình diễn tĩnh của nhà
cung cấp, đối chiếu từng khối như sau:

| Khối gốc (Default.cshtml) | Nội dung gốc | Quyết định phía Next.js | Căn cứ |
|---|---|---|---|
| "Chỉ số thời gian thực của dữ liệu quan trọng" (dòng 96), 5 thẻ dòng 103–147 | Số cứng 8 / 12 / 2 / 6 / 268 cho đăng ký khám, thu phí, quyết toán, quản lý bệnh nhân | **Thay bằng chỉ số QC dữ liệu thật** trên `/`: đơn xin chưa phê duyệt, đơn xin đã phê duyệt, thông báo chưa đọc, cấu hình hệ thống; kèm thẻ cách dùng thuốc/dạng bào chế dữ liệu thật và bảng trạng thái kết nối sẵn có | Số cứng không có nguồn máy chủ, lại thuộc nghiệp vụ đăng ký/thu phí không phải kiểm soát chất lượng hồ sơ; chép sang là bịa số liệu bệnh viện. Chỉ số thay thế đếm trực tiếp khi tải trang, nguồn lỗi ghi "Chưa tải được", không thành 0 |
| Khung thời tiết nhúng (dòng 98, đã bị chú thích tắt ở gốc) | Iframe dịch vụ thời tiết bên ngoài, gốc đã tắt | **Loại trừ** | Gốc đã tắt; dịch vụ ngoài không liên quan nghiệp vụ, không nhúng lại |
| "Thống kê đăng ký khám" (dòng 155), biểu đồ đường 12 tháng | Hai chuỗi `Math.random()` 0–100 (dòng 18, 30, 40), nhãn chuỗi mẫu tiếng Anh | **Thay bằng thanh tỉ lệ chỉ số QC thật** trong cùng khối chỉ số ở trên (độ rộng tỉ lệ theo giá trị lớn nhất, số thật ghi cạnh thanh) | Dữ liệu ngẫu nhiên mỗi lần tải, không có chuỗi thời gian đăng ký khám nào trong phạm vi MRQC để vẽ trung thực; xu hướng bịa còn nguy hiểm hơn không có biểu đồ. Khi có nguồn chuỗi thời gian QC thật (ví dụ điểm theo tháng) sẽ vẽ biểu đồ xu hướng riêng |
| "Thống kê theo loại đăng ký khám" (dòng 170), biểu đồ vành khuyên 4 loại | Bốn giá trị `Math.random()` (dòng 51–55), số "người" ghi đè ngẫu nhiên | **Loại trừ dạng vành khuyên ngẫu nhiên**; tỉ trọng thật duy nhất hiện có (đơn chưa/đã phê duyệt) đã nằm trong thanh tỉ lệ chỉ số QC | Cùng căn cứ ngẫu nhiên như trên; không có phân loại đăng ký khám trong MRQC |
| "Cập nhật hệ thống" (dòng 206), 8 dòng phiên bản V1.0–V1.7 năm 2016 | Danh sách cứng, mọi liên kết là `#` chết | **Loại trừ danh sách cứng**; thay bằng lối vào thật sẵn có trên tổng quan: mô-đun QC, nhật ký hệ thống và cài đặt hệ thống trong menu | Phiên bản 2016 của nhà cung cấp không phải lịch sử cập nhật của bản triển khai này; giữ lại là thông tin sai. Nhật ký hệ thống thật đã có trang riêng |
| "Thông báo chung" (dòng 225), 8 dòng thông báo năm 2016 | Danh sách cứng, liên kết `#` chết | **Thay bằng thông báo thật**: chỉ số thông báo chưa đọc trong khối QC, huy hiệu chưa đọc trên menu, trang hộp tin nhắn và thông báo chưa đọc | Thông báo cứng 2016 không phải thông báo của bệnh viện; hệ thống đã có nguồn thông báo thật |
| "Văn hóa doanh nghiệp" (dòng 244), 8 dòng bài viết năm 2016 | Danh sách cứng, liên kết `#` chết | **Loại trừ** | Không thuộc nghiệp vụ kiểm soát chất lượng hồ sơ, không có nguồn nội dung thật; khi bệnh viện có trang tin nội bộ thật sẽ là tính năng mới, không phải đối chiếu gốc |
| Kiểu dáng thẻ màu đa sắc, biểu tượng trang trí | Năm màu nền khác nhau cho năm thẻ | **Không chép**; khối chỉ số dùng một xanh biển đậm mẫu 3 trên nền trắng | Hướng giao diện đã duyệt: trắng trong, nghiêm túc, một xanh duy nhất |

### Next.js sau lát này

- Khối "Chỉ số kiểm soát chất lượng (dữ liệu thật)" ở đầu trang tổng
  quan: bốn chỉ số đếm trực tiếp khi tải trang
  (`getBlApplyList` theo trạng thái phê duyệt với khoảng ngày mặc
  định như trang đơn xin, `getNoticeUnReadProc`, `getSysConfigList`),
  thanh tỉ lệ một màu xanh biển, liên kết tới trang nghiệp vụ tương
  ứng, ghi chú phạm vi đếm ngay dưới khối.
- Nguồn lỗi là `null` trong `src/lib/home-default.ts`
  (`qcIndicatorBars`): hiện "Chưa tải được từ hệ thống gốc", không
  có thanh, không thành số 0; số 0 thật giữ nguyên 0.
- Các khối sẵn có giữ nguyên: thẻ tham chiếu cách dùng thuốc/dạng
  bào chế dữ liệu thật, danh sách mô-đun QC (nay thêm lối vào thông
  tin cá nhân), bảng trạng thái kết nối kiểm tra trực tiếp, bảng
  cách dùng thuốc tìm kiếm/phân trang.

**Kết luận mục 43:** đóng ở mức mã nguồn — mọi khối của trang gốc đã
đối chiếu; khối có nghiệp vụ tương ứng được thay bằng dữ liệu thật,
khối trình diễn cứng/ngẫu nhiên/chết bị loại trừ có căn cứ ghi ở
bảng trên, không chép chỉ số trình diễn cứng nào. Residual:
live-check số chỉ số khớp hệ thống gốc tại thời điểm tải, màn hình
máy tính + điện thoại; biểu đồ xu hướng theo thời gian chờ nguồn
chuỗi thời gian QC thật, không vẽ từ số ngẫu nhiên.

## Residual chuyển vòng sau

- Live-check vòng 18 cho hai mục này (đăng nhập thật, đối chiếu số,
  ảnh màn hình) thuộc lát web-checker, chưa có trong lát S6.
- Mục 31 gán/đổi vai trò, mục 32/34 chọn người dùng theo cây, mục 35
  cập nhật vai trò và mục 44/45 chuyển cơ sở giữ nguyên trạng thái
  vòng 17, ngoài phạm vi lát này.
- Chưa đạt điều kiện xóa Web MVC: ma trận còn mục PARTIAL/MISSING/
  BLOCKED khác và vòng review chưa đủ 100.
