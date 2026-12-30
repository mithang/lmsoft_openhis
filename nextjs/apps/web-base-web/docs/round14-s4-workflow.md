# Vòng 14 slice S4 — test hồi quy họ ủy quyền F3 (LC-030/036 đến LC-039)

- **Nền:** V2.2 `5eeac579f`, branch `dot-r14-baseweb-s4-auth-tests`,
  worktree riêng `~/workspace/wt-r14-s4`.
- **Phạm vi duy nhất:** một tệp test mới
  `tests/unit/round14-s4-auth-regression.test.ts` và tài liệu này.
  Không sửa mã sản phẩm, không hợp nhất, không đẩy mã, không đăng
  nhập, không đụng HO71. Test đỏ trên nền hiện tại là bằng chứng
  defect cho S1/S2 sửa, không sửa kỳ vọng cho khớp defect.

## 1. Planning (kế hoạch)

Mục tiêu: chốt ở mức code hợp đồng đúng của họ ủy quyền cơ sở cho
ứng dụng — LC-030 `Organize/GetAuthOrganizeList`, LC-036
`Application/Organizes`, LC-037 `Application/UpdateAuthOrganizeList`,
LC-038 `Application/AuthAllOrganize`, LC-039
`Application/AuthCancelAllOrganize` — gồm bốn yêu cầu: khóa đọc =
ghi = xóa; cấp tất cả và hủy tất cả chỉ tác động đúng
`ApplicationId`; lưu từng cơ sở không xóa hàng của ứng dụng khác;
`checkstate` ánh xạ đúng mọi kiểu và fail-closed khi bất thường.
Đồng thời chứng minh ba defect vòng 13: `checkstate` bằng 0 sau
khi ghi, hủy tất cả không chứng minh được đã xóa, số đếm bất
thường.

Rà soát mã trước khi viết test cho thấy chuỗi nguyên nhân gốc:
client đọc bằng khóa `appid` (`AppOrgAuthClient` gọi
`Organize_GetAuthOrganizeList` với `{ appid: id }`), nhưng
`appid` là khóa identity của BFF nên bị cắt ở cả
`sanitizeBasePayload` (`BASE_FORBIDDEN_FIELDS`) và
`buildBaseEnvelope` (`BASE_ENVELOPE_FIELDS`). Backend
`Organize_GetAuthOrganizeList` chỉ nhận `appid`/`appId` cho nhánh
ứng dụng, không nhận được nên rơi sang nhánh module: danh sách chỉ
còn cơ sở cấp cao nhất và `checkstate` tính theo ủy quyền module
của khóa trống, tức luôn bằng 0. Trong khi đó ghi, cấp tất cả và
hủy tất cả đều dùng khóa `keyValue` nên vẫn tác động đúng ứng
dụng — ghi xong đọc lại vẫn thấy 0, hủy xong cũng không đọc lại
được để chứng minh đã xóa, mẫu số cơ sở cũng sai. Hai điểm phụ:
SQL đọc `GetAuthedOrgListByAppId` còn gộp hàng
`ApplicationId='*'` nên trạng thái tích do hàng dùng chung gây ra
không mất sau hủy/lưu của một ứng dụng; parser ánh xạ mọi
`checkstate > 0` thành đã ủy quyền nên số đếm bất thường lớn hơn 1
bị che mất. Dấu `'*'` cũng chưa bị chặn ở phía client: ứng dụng
hoặc cơ sở có `Id='*'` vẫn chọn được và payload lưu vẫn nhận khóa
`'*'`, tức có thể tạo hoặc xóa hàng dùng chung qua đường lưu từng
cơ sở thay vì nút cấp tất cả tường minh.

## 2. Review (senior tự approve)

Senior tự approve các quyết định sau, ghi tại đây:

1. Hợp đồng đúng là **một tên khóa duy nhất** cho đọc, ghi, cấp tất
   cả và hủy tất cả, và khóa đó phải sống sót qua sanitize +
   envelope tới backend. Không chấp nhận cách sửa mở lại `appid`
   cho client, vì `appid` là khóa identity của BFF; test chống sửa
   sai chốt `appid` mọi hoa-thường vẫn bị cắt. Hướng sửa gợi ý cho
   S1/S2: client đọc bằng `keyValue` như ghi/xóa và backend nhánh
   ứng dụng nhận `keyValue` (vẫn giữ tương thích `appid` phía
   backend nếu cần, nhưng client không gửi nữa).
2. Đọc chỉ tính hàng của đúng ứng dụng: hàng `ApplicationId='*'`
   không tính vào `checkstate` của một ứng dụng cụ thể, vì hủy/lưu
   của ứng dụng đó không xóa được hàng dùng chung nên trạng thái
   hiển thị sẽ không bao giờ khớp thao tác vừa làm. Nhánh cấp tất
   cả `OrganizeId='*'` của chính ứng dụng vẫn giữ nguyên.
3. `checkstate` hợp lệ chỉ là số đếm 0 hoặc 1 của đúng ứng dụng;
   lớn hơn 1 là số đếm bất thường phải fail-closed thành lỗi hiển
   thị, không ánh xạ thành đã ủy quyền. Mọi kiểu khác (chuỗi, bool,
   null, thiếu trường, số lẻ, số âm, NaN, vô cực, mảng, đối tượng)
   cũng fail-closed như hiện tại.
4. Dấu `'*'` không phải ứng dụng hay cơ sở chọn được: danh sách
   chọn, node cơ sở và payload lưu đều phải chặn `Id`/khóa `'*'`
   sau trim, để đường lưu từng cơ sở không tạo/xóa hàng dùng chung.
5. Phần đã đúng được chốt thành test xanh chống hồi quy: mọi lệnh
   xóa trong domain đều có phạm vi `ApplicationId = @appId`, kiểm
   tra ứng dụng tồn tại và đủ tổ chức khớp trước khi xóa, controller
   lấy khóa từ `keyValue` và bắt buộc có khóa, allowlist BFF đủ bốn
   action, nút dòng ở ba trang gửi `keyValue` từ `Id`.

Lưu ý cho S1/S2 khi sửa: test cũ `dot3347-baseweb-parity-a` đang
chốt hai kỳ vọng thuộc defect — `checkstate: 2` ánh xạ thành đã ủy
quyền và client đọc bằng `{ appid: id }` — cần cập nhật cùng lúc
với mã sửa, không giữ lại.

## 3. Development (phát triển)

Chỉ thêm `tests/unit/round14-s4-auth-regression.test.ts` gồm 23
test trong bốn nhóm, chạy hoàn toàn ở mức code, không đăng nhập,
không gọi mạng, không ghi dữ liệu:

- **Khóa đọc = ghi = xóa (8 test):** trích tên khóa thật từ
  `AppOrgAuthClient` và payload builder rồi so sánh; mô phỏng
  đường đi client -> `sanitizeBasePayload` -> `buildBaseEnvelope`
  cho từng action; test chống sửa sai với `appid`; kiểm tra backend
  đọc bằng cùng khóa; mô phỏng đọc lại sau ghi và sau hủy.
- **Chỉ tác động đúng ApplicationId (5 test):** cắt từng phương
  thức C# trong `SysApplicationDmnService` và `BaseController.Sys`
  để chốt phạm vi SQL, thứ tự kiểm tra trước khi xóa, khóa
  controller và allowlist BFF.
- **checkstate mapping mọi kiểu (6 test):** 0/1 hợp lệ, bảng đầy đủ
  kiểu hỏng, số đếm lớn hơn 1, số lượng BFF bất thường, node lệch
  spec, cơ sở `Id='*'`.
- **Payload ghi fail-closed (4 test):** rỗng/trùng/trắng/sai kiểu,
  khóa hoặc cơ sở `'*'`, trim `Id` nhất quán, ứng dụng `Id='*'`.

## 4. Testing (kiểm thử)

Chạy targeted bằng vitest của ứng dụng trên worktree này (liên kết
`node_modules` từ cây chính chỉ để chạy test, không đưa vào commit;
không dựng Next.js, không đăng nhập):

- `round14-s4-auth-regression.test.ts`: **13 xanh, 10 đỏ** trên nền
  `5eeac579f` — đúng dự kiến, mười test đỏ là bằng chứng defect
  liệt kê ở mục 5.
- Test liên quan sẵn có `dot3347-baseweb-parity-a.test.ts` và
  `round13-s3-co-so-ung-dung.test.ts`: **15/15 xanh**, không hồi
  quy do slice này (slice không sửa mã sản phẩm).

## 5. Review (rà soát sau kiểm thử)

Mười test đỏ trên nền `5eeac579f`, gom theo nguyên nhân gốc, giao
S1/S2 sửa mã sản phẩm rồi chạy lại tới xanh toàn bộ:

| # | Test đỏ | Nguyên nhân |
|---|---|---|
| 1 | Client dùng cùng một tên khóa cho đọc, ghi, cấp tất cả, hủy tất cả | Đọc dùng `appid`, ghi/xóa dùng `keyValue` |
| 2 | Khóa đọc sống sót qua sanitize + envelope | `appid` bị cắt ở cả hai lớp BFF |
| 3 | Backend đọc nhánh ứng dụng bằng cùng khóa ghi/xóa | Backend chỉ nhận `appid`/`appId` |
| 4 | Đọc lại sau UpdateAuth mang đúng ApplicationId vừa ghi (checkstate 0 sau ghi) | Cùng nguyên nhân 1–3 |
| 5 | Đọc lại sau CancelAll mang đúng ApplicationId vừa hủy (hủy không chứng minh được đã xóa) | Cùng nguyên nhân 1–3 |
| 6 | SQL đọc chỉ tính hàng của đúng ứng dụng | Còn gộp `a.ApplicationId = '*'` |
| 7 | `checkstate > 1` fail-closed (số đếm bất thường) | Parser ánh xạ mọi số dương thành đã ủy quyền |
| 8 | Cơ sở `Id='*'` bị chặn | Parser node chưa chặn dấu dùng chung |
| 9 | Khóa ứng dụng/cơ sở `'*'` trong payload lưu bị chặn | Payload builder chưa chặn dấu dùng chung |
| 10 | Ứng dụng `Id='*'` bị chặn | Parser danh sách ứng dụng chưa chặn dấu dùng chung |

Mười ba test xanh còn lại chốt phần đã đúng: khóa ghi/cấp/hủy sống
sót qua envelope, `appid` identity vẫn bị cắt, SQL xóa/ghi đúng
phạm vi `ApplicationId` kèm kiểm tra trước khi xóa, controller bắt
buộc `keyValue`, allowlist đủ bốn action, `checkstate` 0/1 và mọi
kiểu hỏng, số lượng BFF bất thường, node lệch spec, payload rỗng/
trùng/trắng/sai kiểu, trim `Id` nhất quán. Diff của slice chỉ gồm
tệp test mới và tài liệu này; không tự nâng PASS live cho mục nào —
đợt kiểm tra trực tiếp L2 vẫn do người kiểm tra web chạy sau khi
S1/S2 sửa và parent hợp nhất.

## 6. Publishing (phát hành)

Commit local trên branch `dot-r14-baseweb-s4-auth-tests` cho parent
kiểm chứng và hợp nhất cùng các slice vòng 14. Slice không tự hợp
nhất, không đẩy mã, không xóa Web MVC.
