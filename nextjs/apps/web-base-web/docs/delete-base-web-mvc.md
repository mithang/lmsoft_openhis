# Xóa Web MVC của web-base-web sau vòng review 100/100

- Nền: V2.2 `e6d0eefca`, ma trận **112/112 mục PASS live**, vòng review
  **100/100**, parent đã kiểm chứng và phê duyệt rõ ràng việc xóa.
- Branch riêng `dot-delete-baseweb-mvc`; worker không tự hợp nhất,
  không tự đẩy mã, không đụng cây HO71.

## 1. Planning (kế hoạch)

Thực hiện đúng kế hoạch vòng 25 trong
`docs/round25-s1-mvc-inventory.md`: chụp bản kê khai kèm mã băm, chuyển
kiểm thử đọc tệp gốc sang bản chụp, gỡ dịch vụ compose và project khỏi
solution, trỏ lại điều hướng SSO, xóa thư mục Web MVC, giữ nguyên
HOSP.API và Infrastructure, kiểm chứng sau xóa và giữ đường lui một
lệnh revert.

## 2. Review (rà soát kế hoạch)

Vai senior tự phê duyệt phạm vi: cổng xóa đã mở vì đủ 100 vòng review
thật, ma trận 112/112 mục PASS live và parent kiểm chứng. Chỉ xóa
project `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` cùng điểm chạm của
nó; không xóa thư viện dùng chung, không chạm API, không bịa dữ liệu,
không tự chế logo hay con dấu. Tài sản `wwwroot/` được giữ trong bản
chụp kiểm thử để đối chiếu, gồm logo và con dấu gốc.

## 3. Development (thực hiện)

- Bản chụp đầy đủ 138 tệp tại `fixtures/base-web-mvc-snapshot/`, bản kê
  khai mã băm SHA-256 của 138 tệp gốc tại
  `fixtures/base-web-mvc-manifest.sha256`. Riêng `appsettings.json`
  trong bản chụp chỉ giữ tên khóa cấp cao nhất, không nhân bản giá trị
  cấu hình hay bí mật sang vị trí mới.
- 22 kiểm thử đọc nội dung controller/view gốc chuyển sang đọc bản
  chụp; guard kiểm kê vòng 25 chuyển sang bản chụp và đảo kỳ vọng
  solution/compose sang trạng thái sau xóa; 58 guard tài liệu các vòng
  đảo kỳ vọng tồn tại của thư mục Web MVC thành không còn tồn tại.
- Gỡ dịch vụ `baseweb` cổng 5238 khỏi `docker-compose.yml`, gỡ project
  Web khỏi `Newtouch.HIS.Base/Newtouch.HIS.Base.sln`, gỡ hai script
  chạy `run-base-web.sh` và `run-base-web-stg.sh`, trỏ
  `SiteBaseWebHost` phía SSO từ cổng 5238 sang cổng Next.js 3538.
- Xóa thư mục `Newtouch.HIS.Base/Newtouch.HIS.Base.Web` bằng
  `git rm -r`. Sau xóa, thư mục `Newtouch.HIS.Base` chỉ còn HOSP.API,
  Infrastructure, project kiểm thử Infrastructure và solution.
- Hai script chuyển đổi lịch sử `apply-baseweb-vi.py` và
  `port-base-web2.py` giữ nguyên làm tài liệu cũ, không còn đường chạy
  sống nào trỏ về cổng 5238 trong compose, solution hay SSO.

## 4. Testing (kiểm thử)

- Guard `tests/unit/delete-base-web-mvc.test.ts` khóa trạng thái sau
  xóa: thư mục Web MVC không còn, bản chụp đủ 138 tệp, bản kê khai đủ
  138 dòng, compose không còn dịch vụ `baseweb` hay cổng 5238, solution
  còn đúng 2 project gồm HOSP.API và Infrastructure, SSO trỏ cổng
  3538, hai script chạy đã gỡ, API và Infrastructure còn nguyên.
- Kiểm thử targeted gồm guard xóa, guard kiểm kê vòng 25, các kiểm thử
  đã chuyển sang bản chụp và guard tài liệu vòng 100.
- Build kiểm tra `Newtouch.HIS.Base.HOSP.API` sau xóa để chứng minh API
  còn biên dịch được khi không còn Web MVC. Kết quả thật ghi trong báo
  cáo cho parent, không bịa kết quả.

## 5. Review (rà soát sau thực hiện)

Residual trung thực: tên tổ chức mẫu còn ký tự CJK chờ tên bệnh viện
thật, cột Name varchar GBK chờ quyết định chuyển nvarchar, trình đọc
màn hình thật chưa có trong máy ảo, triển khai web thường trực và cổng
Next.js sản xuất vẫn chờ quyết định vận hành riêng. Việc xóa này không
thay đổi các residual đó và không tự nâng trạng thái mục nào.

Đường lui: toàn bộ thay đổi nằm trong một commit trên branch riêng,
hoàn tác bằng một lệnh revert duy nhất; không xóa DLL dùng chung và
không chạm dữ liệu nên revert không cần khôi phục dữ liệu.

## 6. Publishing (xuất bản)

Chỉ commit trên branch `dot-delete-baseweb-mvc` trong worktree riêng.
Không tự hợp nhất, không tự đẩy mã. Parent kiểm chứng diff, kết quả
kiểm thử và build API rồi mới hợp nhất, đẩy mã và xóa branch đã hợp
nhất theo quy trình chung. Tiếng Việt đầy đủ dấu trong tài liệu này.
