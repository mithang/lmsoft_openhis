# Vòng 21 slice S2 — lỗi cắt cụt tên cách dùng thuốc (LC-055)

Nền: V2.2 `c6294d298`. Nhánh `dot-r21-baseweb-s2-truncate`, worktree riêng.
Không merge/push/HO71/đăng nhập/POST thật; parent merge/push và live-check.

## 1. Planning

- Bằng chứng live vòng 20 (LC-055 PARTIAL): tạo cách dùng thuốc qua UI
  thất bại với alert "Không kết nối được cơ sở dữ liệu, vui lòng liên
  hệ quản trị viên", SQL 0 hàng. Nguyên nhân đã kiểm chứng: cột
  `xt_ypyf.yfmc` là `varchar(50)` tính theo byte, tên giả 47 ký tự có
  dấu vượt 50 byte khi ghi → lỗi cắt cụt (truncation) ở backend bị
  `DbErrorSanitizer` báo sai thành mất kết nối cơ sở dữ liệu.
- Mục tiêu: chặn trước khi ghi ở UI + BFF (không đổi nghiệp vụ, không
  đổi backend), lỗi validation tiếng Việt có dấu nêu rõ giới hạn
  50 byte và số byte hiện tại. Giá trị trong giới hạn giữ nguyên
  payload/đường ghi cũ.
- Cách đếm byte: UTF-8 (`TextEncoder`) — ASCII 1 byte, chữ có dấu
  2–3 byte; khớp bằng chứng live (47 ký tự có dấu > 50 byte) và
  không cho qua tên chắc chắn bị cắt cụt.
- Senior tự duyệt: lỗi tại ô nhập (form dùng chung `BaseCrudClient`
  thêm khai báo tùy chọn `maxBytes`, chỉ khai cho `yfmc`) + chốt BFF
  cho caller gọi thẳng `SysMedicineUsage_SubmitForm`, cùng một thông
  điệp qua helper chung `src/lib/utf8-byte-length.ts`. Không khai
  giới hạn cho trường khác khi chưa biết chắc độ dài cột.

## 2. Review kế hoạch

- Phạm vi file: `src/lib/utf8-byte-length.ts` (mới),
  `src/lib/base-bff.ts` (validator + nối dispatch đúng một action),
  `src/components/BaseCrudClient.tsx` (`BaseField.maxBytes` + kiểm
  trong vòng validate trước `bffPost`),
  `src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx` (`maxBytes: 50`),
  test `tests/unit/round21-s2-truncate.test.ts`, tài liệu này.
- Không chạm Shell/globals/backend/.NET/HO71; không sửa
  `DbErrorSanitizer` (chặn sớm đúng nguyên nhân thay vì map lỗi DB
  chung cho mọi action).
- Backend `Ent<T>` chỉ đọc `entity`, overlay không phân biệt
  hoa-thường và khóa trùng ghi đè nhau → validator BFF kiểm mọi khóa
  `yfmc` mọi hoa-thường trong `entity`; entity thiếu/không phải đối
  tượng/`yfmc` không phải chuỗi giữ nguyên lỗi cũ của backend.

## 3. Development

- `byteLimitError(label, value, maxBytes)`: null khi trong giới hạn;
  vượt thì "Tên cách dùng quá dài: tối đa 50 byte (hiện tại N byte;
  chữ có dấu tính nhiều byte hơn một ký tự). Vui lòng rút ngắn tên
  cách dùng rồi lưu lại."
- BFF: `validateDrugUsageNameByteLimit` + dispatch trả 400 trước
  `callBase` chỉ cho `SysMedicineUsage_SubmitForm`.
- UI: field `yfmc` khai `maxBytes: 50`; `submitForm` kiểm giá trị đã
  trim (đúng giá trị gửi đi) và `failField` tại ô, không POST.

## 4. Testing

- `tests/unit/round21-s2-truncate.test.ts` (12 test): đếm byte
  ASCII/có dấu, đúng 50 byte qua (kể cả 25 ký tự "á"), 51 byte và
  tên 46 ký tự/56 byte bị chặn kèm giới hạn + số byte, không còn
  thông điệp mất kết nối; validator mọi hoa-thường/khóa trùng;
  dispatch BFF 400 + `callBase` không được gọi (mock hoàn toàn,
  không POST thật), tên hợp lệ vẫn 200, action khác không bị chặn
  nhầm; khóa nguồn UI/BFF nối đúng thứ tự trước POST/upstream.
- Hồi quy targeted: 17 file test liên quan cách dùng thuốc/BFF/form
  — 16 file PASS, 1 test fail sẵn trên nền (`dot1717` placeholder
  trang ứng dụng, đã chạy lại trên repo nền `c6294d298` vẫn fail,
  không thuộc slice này).
- `tsc --noEmit -p tsconfig.json`: PASS.

## 5. Review kết quả

- Đối chiếu defect: tên vượt byte không còn tới DB nên không còn
  lỗi cắt cụt bị báo sai mất kết nối; người dùng thấy ngay giới hạn
  50 byte, số byte hiện tại và cách sửa (rút ngắn tên).
- Không đổi nghiệp vụ: tên ≤50 byte (kể cả đúng 50) đi nguyên đường
  cũ; không tự cắt ngắn tên, không đổi mã/trạng thái/loại thuốc.
- Giới hạn còn lại: chỉ `yfmc` có trần đã biết chắc; các cột
  varchar khác của form cách dùng thuốc (`yfCode`, `py`) chưa khai
  vì chưa có bằng chứng độ dài cột — không suy đoán.

## 6. Publishing

- Worker chỉ commit trên nhánh `dot-r21-baseweb-s2-truncate`, báo
  hash cho parent. Parent verify/merge/push, rồi live-check LC-055
  bằng tên giả ngắn (<50 byte) cho tạo→sửa→vô hiệu→xóa và một probe
  tên vượt byte để xác nhận lỗi validation mới trên web thật.
