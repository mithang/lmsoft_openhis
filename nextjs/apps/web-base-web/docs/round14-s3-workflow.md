# Vòng 14 slice S3 — UI/BFF ủy quyền cơ sở trang /ung-dung/co-so (LC-036 đến LC-039)

- **Nền:** V2.2 `5eeac579f`, branch `dot-r14-baseweb-s3-ui-auth`,
  worktree `~/workspace/wt-r14-s3`.
- **Phạm vi duy nhất:** phía Next UI/BFF ủy quyền của trang
  `/ung-dung/co-so` — `src/components/AppOrgAuthClient.tsx`,
  `src/lib/app-org-auth.ts`, BFF `src/lib/base-actions.ts`,
  `src/lib/base-api.ts`, `src/lib/base-bff.ts`, nút hàng trong
  `src/app/ung-dung/co-so/page.tsx` và điểm phát sự kiện tối thiểu
  trong `src/components/BaseCrudClient.tsx`, kèm test. Không hợp
  nhất, không đẩy mã, không đăng nhập trực tiếp, không đụng HO71,
  không sửa backend .NET.

## 1. Planning (kế hoạch)

Mục tiêu: kiểm tra mapping `checkstate` (kiểu dữ liệu, tên field),
trạng thái tích sau lưu, nút "Ủy quyền tất cả"/"Hủy tất cả", nút
hàng ở lưới quản trị, refetch sau ghi và probe rỗng group-error
cho bốn mục LC-036 `Application/Organizes`, LC-037
`Application/UpdateAuthOrganizeList`, LC-038
`Application/AuthAllOrganize`, LC-039
`Application/AuthCancelAllOrganize`. Giao diện giữ premium ocean
xanh biển và trắng sạch, tiếng Việt có dấu, điện thoại không tràn.

Đối chiếu hợp đồng thật trước khi sửa:

- Backend HOSP.API `Organize_GetAuthOrganizeList` đọc
  `P(r,"appid","appId")`: có `appid` đi nhánh gốc Areas (mọi tổ
  chức `zt='1'`, `checkstate` = số tổ chức đã ủy quyền cho ứng
  dụng), thiếu `appid` rơi nhánh non-Areas (chỉ tổ chức cấp cao
  nhất, trạng thái theo module). Node trả về là object ẩn danh
  `{id, text, value, parentId, isexpand, complete, showcheck,
  checkstate, hasChildren, img, ex1, code, ex3}` với
  `checkstate` kiểu `int`, tên field chữ thường.
- `Application_UpdateAuthOrganizeList` nhận `{keyValue, orgList[]}`,
  danh sách rỗng bị backend chặn; `AuthAllOrganize` ghi dòng
  wildcard `OrganizeId='*'` nên lần đọc sau mọi cơ sở đang hoạt
  động đều `checkstate=1`; `AuthCancelAllOrganize` xóa mọi dòng
  của ứng dụng (dòng `ApplicationId='*'` toàn cục nếu có vẫn làm
  `checkstate > 0` theo SQL gốc).

## 2. Review (senior tự approve)

Phát hiện và quyết định, ghi tại đây:

1. **Gốc lỗi chính phía Next BFF, không phải backend:**
   `appid` là tham số nghiệp vụ của `Organize_GetAuthOrganizeList`
   nhưng nằm trong danh sách khóa identity cấm, bị cắt ở cả
   `sanitizeBasePayload` lẫn `buildBaseEnvelope`. Backend không
   bao giờ nhận mã ứng dụng nên `checkstate` luôn 0, trạng thái
   tích luôn rỗng giả; lưu tiếp sẽ ghi đè ủy quyền thật bằng lựa
   chọn thiếu, cấp tất cả xong đọc lại vẫn 0. Sửa hẹp theo mẫu
   web-base-hosp dot-2398: chỉ đúng action này được giữ
   `appid`/`appId` chuỗi ở cấp cao nhất ở cả hai lớp; action
   khác, `appid` lồng entity/mảng và mọi khóa cấm còn lại vẫn bị
   cắt. Thiếu/trắng/trùng `appid` thì BFF trả 400 tường minh,
   không gọi upstream để nhận trạng thái rỗng giả.
2. **Mapping `checkstate` đã đúng và giữ nguyên:** parser
   `parseAuthOrgNodes` chỉ nhận số nguyên `>= 0` ở đúng field
   `checkstate`; chuỗi `"1"`, boolean, số lẻ, số âm, thiếu field
   hoặc sai tên field (`checkState`, `Checked`) đều trả `null`
   để UI hiện lỗi, không đoán trạng thái đã ủy quyền.
3. **Trạng thái tích sau ghi lấy từ lần đọc lại thật**, không tự
   suy từ nút vừa bấm. Đọc lại lỗi thì thông báo ghi thành công
   kèm cảnh báo chưa xác nhận được trạng thái mới và có nút tải
   lại danh sách cơ sở tại chỗ, thay vì kẹt trang như trước.
4. **Nút hàng mục 02** trước đây cấp/thu quyền mọi cơ sở không
   hộp xác nhận (gốc có `modalConfirm`) và ghi xong danh sách
   tích mục 01 giữ trạng thái cũ. Nay nút hàng có xác nhận tiếng
   Việt có dấu; ghi thành công phát sự kiện cùng trang để mục 01
   tải lại `checkstate` thật. Đang sửa dở mà nút hàng ghi cho
   chính ứng dụng đang mở thì đánh dấu trạng thái cũ, khóa nút
   Lưu và ô tích, hiện nút "Tải lại trạng thái ủy quyền" — không
   tự hủy lựa chọn đang tích, cũng không cho lưu đè kết quả mới.
5. **Probe rỗng group-error:** bỏ tích hết rồi lưu vẫn bị chặn
   tại UI, lỗi gắn vào nhóm danh sách bằng `aria-describedby`,
   hướng sang nút "Hủy tất cả" và focus ô tích đầu tiên; từ khóa
   tìm kiếm đang ẩn mọi ô tích thì xóa từ khóa trước khi focus.
   Lỗi nhóm của lần lưu rỗng trước bị xóa khi bắt đầu ghi mới,
   không ở lại sau khi cấp/hủy tất cả thành công.
6. Không đổi route, testid cũ, màu ocean hay bố cục; chỉ thêm
   testid cho nút tải lại và banner trạng thái cũ.

## 3. Development (phát triển)

- `src/lib/base-actions.ts`: `sanitizeBasePayload(input, action?)`
  mở ngoại lệ `appid` cấp cao nhất cho đúng
  `Organize_GetAuthOrganizeList`.
- `src/lib/base-api.ts`: `buildBaseEnvelope` giữ `appid` chuỗi
  chỉ cho đúng action đó; identity/envelope của server vẫn ghi đè.
- `src/lib/base-bff.ts`: dispatch truyền action vào sanitize,
  chuẩn hóa `appid` đã trim và chặn 400 khi thiếu/trắng/trùng.
- `src/lib/app-org-auth.ts`: ghi hợp đồng thật vòng 14, thêm hằng
  sự kiện `APP_ORG_AUTH_CHANGED_EVENT` và
  `isAppOrgAuthAllAction`.
- `src/components/AppOrgAuthClient.tsx`: refetch sau ghi kèm
  cảnh báo khi đọc lại lỗi, nút tải lại danh sách cơ sở khi đọc
  lỗi, nghe sự kiện nút hàng, banner trạng thái cũ khóa Lưu,
  xóa lỗi nhóm cũ, probe rỗng xóa từ khóa trước khi focus.
- `src/components/BaseCrudClient.tsx`: sau khi nút hàng cấp/thu
  quyền mọi cơ sở ghi thành công, phát sự kiện kèm `keyValue`.
- `src/app/ung-dung/co-so/page.tsx`: nút hàng thêm hộp xác nhận.
- Test mới `tests/unit/round14-s3-ui-auth.test.ts`; cập nhật hai
  kỳ vọng chuỗi nguồn ở dot-3383 và dot-517 theo chữ ký sanitize
  mới (hành vi bảo mật không đổi).

## 4. Testing (kiểm thử)

Test targeted bằng vitest của ứng dụng (không dựng Next.js, không
đăng nhập trực tiếp): test riêng vòng 14 S3 cùng dot-3347,
dot-3383, dot-517, dot-523, vòng 13 S3, base-dot147, dot-285,
dot-3372, dot-3365, dot-1945, dot-1391, dot-3382; kiểm tra kiểu
bằng `tsc --noEmit` toàn ứng dụng. Kết quả ghi ở mục 5 sau khi
chạy thật.

## 5. Review (rà soát sau kiểm thử)

Kết quả chạy thật trên worktree này: đợt một 6 tệp 79/79 xanh
(test riêng vòng 14 S3 13/13); đợt hai 7 tệp 62/62 xanh;
`tsc --noEmit` thoát 0. Diff chỉ trong phạm vi đã khai. Bốn mục
LC-036 đến LC-039 vẫn là PASS-code sau slice này — bằng chứng
trực tiếp cần người kiểm tra web chạy trên bản dựng đã hợp nhất
với ứng dụng giả đánh dấu rõ, chụp trạng thái ủy quyền trước và
sau từng thao tác rồi khôi phục nguyên trạng; slice này không tự
nâng PASS live cho mục nào.

Lưu ý cho đợt kiểm tra trực tiếp: sau "Ủy quyền tất cả", lần đọc
lại phải thấy mọi cơ sở đang hoạt động được tích (wildcard
`'*'`); sau "Hủy tất cả" phải thấy không cơ sở nào được tích,
trừ khi dữ liệu có dòng `ApplicationId='*'` toàn cục — trường
hợp đó trạng thái tích còn lại là đúng SQL gốc, cần ghi nhận
thay vì coi là lỗi UI.

## 6. Publishing (phát hành)

Commit local trên branch `dot-r14-baseweb-s3-ui-auth` cho parent
kiểm chứng, hợp nhất và đẩy mã. Slice không tự hợp nhất, không
đẩy mã, không xóa Web MVC.
