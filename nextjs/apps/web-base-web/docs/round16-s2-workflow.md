# Vòng 16 slice S2 — AuthCancelAll LC-039 và số đếm ủy quyền (web-base-web)

- Nền: V2.2 `146084352`, branch `dot-r16-baseweb-s2-authcancel-counts`,
  worktree `~/workspace/wt-r16-s2`.
- Phạm vi duy nhất: `Application_AuthCancelAllOrganize` (LC-039) và
  số đếm ủy quyền (`checkstate`/`count`) ở tầng BFF route/schema,
  gồm `src/lib/base-bff.ts`, `src/lib/base-api.ts`, kiểm thử
  `tests/unit/round16-s2-authcancel-counts.test.ts` và tài liệu này.
- Ngoài phạm vi: không đụng tệp của slice S1 (trạng thái tích chọn ở
  giao diện), không sửa giao diện/màu ocean (giữ nguyên), không sửa
  backend .NET, không đăng nhập, không chạy bản dựng, không tự hợp
  nhất/đẩy mã, không đụng cây HO71.

## 1. Planning (kế hoạch)

- Đối chiếu gốc: trang `Application/Organizes` gốc chỉ gửi
  `keyValue` khi hủy tất cả; controller HOSP.API đọc khóa bằng
  `Key()` = `P("keyValue", "id")` — khóa `id` là đường dự phòng,
  giá trị số/mảng/bool bị ép chuỗi, khóa trùng khác hoa-thường lấy
  khóa đầu tiên theo thứ tự JSON. Domain đã đếm trước/sau trong giao
  dịch và chặn `appId = "*"` từ vòng 14, nhưng BFF chưa chốt hợp
  đồng đầu vào nên yêu cầu mơ hồ vẫn tới được thao tác xóa toàn bộ
  ủy quyền của một ứng dụng.
- Số đếm ủy quyền: `Organize_GetAuthOrganizeList` trả `Node` với
  `checkstate` là số nguyên đếm cơ sở đã ủy quyền, nhưng schema BFF
  kind `rows` chỉ kiểm mỗi dòng là đối tượng — `checkstate` chuỗi/
  lẻ/âm, trùng mã cơ sở, `parentId` khác rỗng hay `showcheck` sai
  vẫn qua BFF và chỉ bị parser giao diện chặn sau. Ack của
  AuthCancelAll cũng chỉ kiểm có `message` chuỗi, thông điệp lạ hay
  trường số đếm bịa kèm theo vẫn thành công.
- Mẫu tham chiếu: các màn quản trị phân quyền doanh nghiệp/HIS
  (Keycloak, Microsoft Entra, Epic/Cerner admin) đều chốt thao tác
  thu hồi toàn bộ quyền theo đúng một định danh đích, xác nhận rõ
  và hiện số lượng lấy từ lần đọc lại sau ghi, không suy số đã xóa
  từ ack. Slice này áp đúng mẫu đó ở tầng BFF/schema; giao diện
  ocean hiện tại đã có hộp xác nhận và đọc lại trạng thái thật nên
  không sửa giao diện.
- Tiêu chí đạt đo được: (a) AuthCancelAll chỉ nhận đúng một
  `keyValue` chuỗi không trắng, khác `*`, không khóa `id` dự phòng,
  không khóa trùng khác hoa-thường, không trường lạ — sai thì 400
  tiếng Việt có dấu và không gọi upstream; hợp lệ thì chuẩn hóa
  `keyValue` đã cắt khoảng trắng. (b) Schema danh sách ủy quyền
  kiểm đúng hình `Node` gốc, `checkstate` nguyên không âm, mã cơ sở
  không trắng/trùng/`*`; số cơ sở đã tích suy từ `checkstate > 0`
  không vượt tổng số dòng và `count` BFF bằng số dòng. (c) Ack
  AuthCancelAll đúng `{message: "Thao tác thành công."}` không
  trường lạ. (d) Kiểm thử đích đỏ trên nền, xanh sau sửa; kiểm thử
  hồi quy họ ủy quyền vòng 14 vẫn xanh.

## 2. Review (rà soát kế hoạch)

- Vai senior tự phê duyệt: chốt chặt ở BFF/schema thay vì sửa giao
  diện, vì defect nằm ở hợp đồng đầu vào/đầu ra và giao diện thuộc
  slice khác; giữ nguyên ocean, tiếng Việt có dấu ở mọi thông điệp
  mới. Không tự suy số dòng đã xóa từ ack (backend không trả số
  này) — bằng chứng số đếm sau hủy là lần đọc lại `checkstate`,
  đúng mẫu tham chiếu và đúng hành vi giao diện hiện tại.
- Rủi ro tương thích: hai caller thật (`AppOrgAuthClient`, nút hàng
  `BaseCrudClient`) đều chỉ gửi `{keyValue}` nên chốt trường lạ
  không phá luồng thật; hình `Node` khóa theo đúng mã nguồn
  `BaseController.Node()` và nhánh Areas của
  `Organize_GetAuthOrganizeList` (`parentId = null`,
  `showcheck = true`).

## 3. Development (thực hiện)

- `src/lib/base-bff.ts`: thêm bộ kiểm `validateAuthCancelAllPayload`
  và gọi trong dispatch cho đúng action LC-039 trước khi gọi
  upstream; sai hợp đồng trả 400, không gọi upstream.
- `src/lib/base-api.ts`: thêm schema typed cho dòng ủy quyền
  (`AuthOrgNodeSchema`/`AuthOrgNodesSchema`, chọn theo action ở
  kind `rows`) và schema ack riêng cho AuthCancelAll
  (`baseAckSchemaForAction`); action khác giữ nguyên schema cũ.

## 4. Testing (kiểm thử)

- Kiểm thử đích `round16-s2-authcancel-counts.test.ts` với upstream
  giả lập hoàn toàn: không mạng, không cơ sở dữ liệu, không đăng
  nhập. Kết quả thật: đỏ 12/13 trên nền `146084352` trước khi sửa,
  xanh 13/13 sau sửa; hồi quy 8 tệp họ ủy quyền/BFF liên quan
  (`round14-s1` đến `s4`, `round13-s3`, `dot3353`, `dot3366`,
  `dot3347`) xanh 98/98; kiểm tra kiểu `tsc --noEmit` của ứng dụng
  đạt, kiểm tra mã nguồn (eslint) trên ba tệp mã/kiểm thử đạt.
  Không chạy bản dựng theo đúng phạm vi đã giao.

## 5. Review (rà soát sau thực hiện)

- Đối chiếu lại diff chỉ gồm tệp thuộc phạm vi, không tệp S1, không
  dấu xung đột, thông điệp mới đủ dấu tiếng Việt; số đếm trong
  kiểm thử khớp số dòng thật của dữ liệu giả lập, không bịa số đã
  xóa. Kết quả kiểm thử và phần còn lại ghi ở báo cáo bàn giao;
  LC-039 vẫn cần kiểm tra trực tiếp của web-checker mới nâng trạng
  thái, slice này không tự nâng.

## 6. Publishing (bàn giao)

- Commit trên branch `dot-r16-baseweb-s2-authcancel-counts` và báo
  mã băm, danh sách tệp, bằng chứng kiểm thử cho parent; không tự
  hợp nhất, không tự đẩy mã. Parent kiểm chứng, hợp nhất và giao
  web-checker kiểm LC-039 trực tiếp (ứng dụng giả đánh dấu rõ, số
  đếm trước/sau, khôi phục nguyên trạng).
