# Vòng 14 — Slice S2: đường ghi/xóa ủy quyền ứng dụng (LC-037/038/039)

Nền: V2.2 `5eeac579f`, branch `dot-r14-baseweb-s2-authall`, worktree riêng.
Phạm vi: chỉ file backend ghi/xóa
`Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysApplicationDmnService.cs`
+ test + tài liệu này. Không merge/push, không đăng nhập trực tiếp,
không ghi cơ sở dữ liệu thật, không đụng HO71.

## 1. Planning (lập kế hoạch)

Bằng chứng vòng 13 (parent cung cấp): `AuthCancelAllOrganize` báo thành
công nhưng hàng ủy quyền ZZFAKE vẫn còn 1; tổng `Sys_OrganizeApplication`
bằng 7 ở mọi mốc dù hàng ZZFAKE được tạo rồi dọn — nghi `UpdateAuthOrganizeList`
xóa hàng ủy quyền của ứng dụng khác.

Kế hoạch: đọc toàn bộ đường ghi/xóa backend của ba thao tác
`Application_UpdateAuthOrganizeList` (LC-037), `Application_AuthAllOrganize`
(LC-038), `Application_AuthCancelAllOrganize` (LC-039): controller HOSP.API
`BaseController.Sys.cs` → `ISysApplicationDmnService` →
`SysApplicationDmnService`, kèm `DbTrans`/`Sql.ExecuteCommand`/`BaseDb`
(cùng một kết nối `BaseDb`) và đường đọc SSO
(`GetAuthedOrgListByAppId`, `GetAuthedAppListByTopOrgId`). Xác định điều
kiện `WHERE` khi xóa và điều kiện khi chèn, chứng minh bằng mã nguồn +
test mô phỏng (mock) ngữ nghĩa `WHERE`, sửa tối thiểu, giữ nguyên SSO.

Tiêu chí hoàn thành: (a) kết luận rõ `WHERE` có thiếu lọc
`ApplicationId`/`OrganizeId` hay không, kèm vị trí mã; (b) mọi đường
ghi/xóa không còn báo thành công giả khi số dòng bị ảnh hưởng lệch kỳ
vọng; (c) hàng wildcard `ApplicationId = '*'` (cấp cho mọi ứng dụng,
SSO dựa vào) không bị ba thao tác này xóa; (d) test đỏ trên nền trước
sửa, xanh sau sửa; (e) build Infrastructure Release 0 lỗi nếu RAM cho phép.

## 2. Review (rà soát trước khi sửa — senior tự duyệt)

Kết luận rà soát mã trên nền `5eeac579f`:

- Cả ba câu xóa đều đã lọc đúng ứng dụng:
  `delete from Sys_OrganizeApplication where ApplicationId = @appId`
  (UpdateAuth dòng 90, AuthAll dòng 123, AuthCancelAll dòng 149).
  Không lọc `OrganizeId` là đúng ngữ nghĩa gốc "thay toàn bộ / hủy tất
  cả" của từng ứng dụng, không phải thiếu sót.
- Câu chèn đều ghi `ApplicationId = @appId`; `OrganizeId` lấy từ
  `Sys_Organize.Id` thuộc danh sách đã chọn (UpdateAuth) hoặc `'*'`
  (AuthAll — mọi tổ chức). Không có đường nào chèn/xóa theo tổ chức
  của ứng dụng khác. Vậy nghi ngờ "UpdateAuth xóa hàng của ứng dụng
  khác" không đứng được nếu `keyValue` đúng là `Id` của ứng dụng đích:
  xóa chỉ chạm hàng có `ApplicationId` bằng đúng `keyValue`, và
  AuthCancelAll không thể để lại hàng nào có `ApplicationId` bằng
  `keyValue` đã gửi (kiểm tra tồn tại ứng dụng và câu xóa dùng cùng
  một tham số `@appId`, cùng kết nối `BaseDb`).
- Hệ quả: hàng ZZFAKE còn lại sau AuthCancelAll chỉ có thể là hàng có
  `ApplicationId` khác `keyValue` đã gửi (hàng seed trực tiếp bằng SQL
  với mã giả, hoặc `keyValue` lệch `Id` thật), hoặc DLL đang chạy/cơ sở
  dữ liệu đang chạy khác mã nguồn này. Slice này không đăng nhập trực
  tiếp và không ghi cơ sở dữ liệu thật nên không tự kết luận mốc nào;
  parent/web-checker cần đối chiếu `ApplicationId` của hàng còn lại với
  `keyValue` đã gửi ở lần kiểm tra trực tiếp kế tiếp.
- Lỗ hổng thật trong mã, sửa được ở backend: cả ba thao tác **không
  kiểm tra số dòng bị ảnh hưởng**. Controller trả "Thao tác thành công."
  ngay khi domain không ném lỗi, kể cả khi: chèn của UpdateAuth ra số
  dòng khác số tổ chức đã chọn (tổ chức bị xóa giữa lúc kiểm tra và lúc
  chèn, hoặc `Sys_Organize` có `Id` trùng khiến chèn trùng hàng ủy
  quyền — câu chèn chưa `DISTINCT` theo `Id` tổ chức); chèn của AuthAll
  không ra đúng 1 dòng; xóa của AuthCancelAll xóa ít hơn số hàng đang có
  của ứng dụng. Đây là dạng "báo thành công nhưng trạng thái không đổi
  như kỳ vọng" khớp triệu chứng vòng 13 và phải fail rõ thay vì thành
  công giả (đúng hướng dot-478/dot-491/dot-3069 đã làm cho kiểm tra tồn
  tại).
- SSO: đường đọc coi `ApplicationId = '*'` là cấp cho mọi ứng dụng và
  `OrganizeId = '*'` là mọi tổ chức. Ba thao tác ghi không được xóa
  hàng `ApplicationId = '*'`; hiện tại chỉ an toàn nhờ không có ứng
  dụng `Id = '*'` (kiểm tra tồn tại chặn). Thêm chốt tường minh
  `appId = '*'` bị từ chối ở cả ba thao tác để giữ SSO kể cả khi dữ
  liệu ứng dụng bất thường.

Quyết định tự duyệt: sửa tối thiểu trong đúng một file domain — chốt
wildcard, `DISTINCT` khi chèn theo danh sách, kiểm tra số dòng
chèn/xóa trong cùng giao dịch `DbTrans` (lệch kỳ vọng thì ném lỗi,
rollback cả phần xóa, không mất ủy quyền cũ, không thành công giả).
Không đổi contract API, không đổi đường đọc, không đổi UI/BFF.

## 3. Development (phát triển)

- `UpdateAuthOrganizeList`: chèn từ tập `Id` tổ chức phân biệt
  (`select distinct Id ...`); số dòng chèn phải bằng đúng số tổ chức
  phân biệt đã yêu cầu, ngược lại ném `FailedException` trong giao dịch
  để rollback.
- `AuthAllOrganize`: số dòng chèn phải đúng 1, ngược lại ném lỗi,
  rollback.
- `AuthCancelAllOrganize`: đếm hàng hiện có của ứng dụng trong giao
  dịch, xóa, số dòng xóa phải bằng số đếm trước và số hàng còn lại của
  ứng dụng phải bằng 0, ngược lại ném lỗi, rollback.
- Cả ba: từ chối `appId = '*'` tường minh trước mọi ghi/xóa.
- Thông điệp lỗi tiếng Việt có dấu đầy đủ.

## 4. Testing (kiểm thử)

Test đơn vị/mô phỏng mới
`tests/unit/round14-s2-authall.test.ts` (mẫu test đọc mã nguồn C# như
dot-3069): khẳng định trên mã nguồn cả ba câu xóa lọc
`ApplicationId = @appId`, không câu xóa nào thiếu lọc, chốt wildcard,
kiểm tra số dòng trước `Commit`, chèn `DISTINCT`, đường đọc SSO giữ
nguyên; kèm mô phỏng mock bảng `Sys_OrganizeApplication` (hàng của ứng
dụng A, ứng dụng B và hàng wildcard `ApplicationId = '*'`) chạy đúng
ngữ nghĩa `WHERE` đã khẳng định để chứng minh UpdateAuth/AuthAll/
AuthCancelAll trên A không chạm hàng của B và hàng wildcard, tổng số
dòng biến thiên đúng kỳ vọng từng mốc. Chạy đỏ trên nền trước sửa, xanh
sau sửa. Build Infrastructure Release kiểm tra biên dịch. Không đăng
nhập trực tiếp, không ghi cơ sở dữ liệu thật trong slice này.

Kết quả chạy ghi ở mục 6 sau khi thực thi.

## 5. Review (rà soát sau sửa)

Rà lại diff: chỉ một file backend ghi/xóa + test + tài liệu này; không
đổi chữ ký interface/controller; `WHERE` xóa giữ nguyên phạm vi ứng
dụng; wildcard SSO được chốt; lỗi lệch số dòng rollback thay vì thành
công giả. Giới hạn còn lại ghi rõ: nếu hàng ZZFAKE còn lại có
`ApplicationId` khác `keyValue`, backend nay vẫn báo thành công đúng
cho ứng dụng đích (hàng kia thuộc ứng dụng khác, xóa nó mới là sai);
web-checker phải ghi lại `ApplicationId` của hàng còn lại để khép
LC-039, và kiểm tra DLL/cơ sở dữ liệu đang chạy có khớp mã nguồn này
không trước khi nâng PASS trực tiếp.

## 6. Publishing (bàn giao)

Commit trên branch `dot-r14-baseweb-s2-authall`, không merge, không
push (parent kiểm chứng và hợp nhất). Kết quả thực thi: test mới đỏ
5/11 trên nền trước sửa (6 mục phạm vi `WHERE`/SSO/mô phỏng đã xanh,
đúng chẩn đoán), xanh 11/11 sau sửa, kèm test vòng 13 S3 xanh 8/8;
build `Newtouch.HIS.Base.Infrastructure` Release bằng SDK .NET 8 tại
`~/workspace/dotnet8/dotnet`: 0 lỗi, 18 cảnh báo có từ trước. Hash
commit ghi trong báo cáo bàn giao cho parent.
