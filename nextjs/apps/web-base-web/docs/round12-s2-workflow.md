# Quy trình vòng 12 slice 2 — component dùng chung premium ocean (web-base-web)

- **Nhiệm vụ:** dot-3418, nhánh `dot-3418-baseweb-ocean-components`,
  cây làm việc `wt-baseweb-r12-s2`, nền `26670d244`. Chỉ sửa
  `src/components/` của `nextjs/apps/web-base-web` (trừ `Shell.tsx`
  và điều hướng — để slice 6), kiểm thử liên quan và tài liệu này.
  Không tự hợp nhất, không tự đẩy mã, không tạo agent con, không
  đụng cây HO71. Parent kiểm chứng rồi mới hợp nhất và đẩy mã.
- **Màu sắc chốt:** xanh biển `#073B5C` / `#0A4D73` / `#0A5C8C` /
  `#1283C3` và trắng sạch, trang trọng, nghiêm túc cho hệ thống
  thông tin bệnh viện; bỏ teal và màu cầu vồng còn sót; tương phản
  đạt AA; vòng focus rõ; đích chạm tối thiểu 44px; mọi nội dung
  tiếng Việt hiển thị đủ dấu.

## 1. Planning (lập kế hoạch)

- Nghiên cứu ứng dụng tương tự cùng lĩnh vực (hồ sơ bệnh án điện tử
  và hệ thống thông tin bệnh viện như Epic/Oracle Health, athena,
  OpenMRS, cùng chuẩn quản trị SaaS như Okta/Azure AD cho đăng
  nhập): bảng dữ liệu dày có đầu bảng nổi, thẻ trạng thái
  tải/rỗng/lỗi/cảnh báo phân biệt bằng vạch nhấn và vai trò cho
  trình đọc màn hình chứ không chỉ bằng màu, chỉ báo focus bàn
  phím đặc và rõ, đích chạm lớn cho thao tác nhanh ở khoa phòng,
  chữ lỗi theo trường đủ lớn để đọc khi nhập liệu gấp.
- Rà soát hiện trạng trên nền `26670d244`: component dùng chung đã
  lên premium ocean từ các vòng trước (bảng/biểu mẫu/trạng thái,
  đích chạm 44px, token `--his-ocean-*`), nên vòng 12 không làm
  lại bề mặt mà đóng khoảng trống thật đo được:
  1. Ring focus trong suốt `rgb(18 131 195 / 0,35–0,55)` chỉ đạt
     1,57–2,09:1 trên trắng, dưới ngưỡng 3:1 của chỉ báo focus;
     ring danger trong suốt chỉ 1,70–2,08:1.
  2. Hộp cảnh báo amber còn sót trong `BaseCrudClient`,
     `BaseDot160Tools` và dòng "chưa lưu" của `AppOrgAuthClient`,
     ngoài bảng màu xanh biển và trắng đã chốt.
  3. `LoginForm` còn hex cứng, viền ô nhập `#A9C6D8` nhạt, thiếu
     outline khi focus bằng bàn phím; ghi chú phiên chữ nhỏ.
  4. Ô nhập họ F3 (`AppOrgAuthClient`, `OrgsClient`,
     `SystemAppsClient`) chỉ có ring, chưa có outline bàn phím;
     nhãn hộp kiểm ủy quyền thiếu outline khi focus bên trong.
  5. Lỗi theo trường cỡ `text-xs` nhỏ, khó đọc.
- Tiêu chí hoàn thành đo được: 0 ring focus trong suốt, 0 amber/
  teal/cầu vồng trong component (trừ Shell), ring đặc accent
  `#1283C3` đạt 4,15:1 và danger đặc `#B91C1C` đạt 6,47:1 trên
  trắng, chữ deep trên tint đạt 10,64:1, đích chạm giữ tối thiểu
  44px (đăng nhập 48px), kiểm thử targeted xanh, 0 dấu xung đột
  hợp nhất, diff chỉ trong phạm vi được giao.

## 2. Review (rà soát kế hoạch)

- Vai senior tự rà soát và tự phê duyệt thiết kế: cảnh báo chuyển
  thành thẻ ocean nền tint, vạch trái xanh biển chính 4px, chữ
  deep đậm vừa — phân biệt bằng vạch nhấn, vai trò `alert`/`status`
  và nội dung, không dựa riêng vào màu vàng; đỏ chỉ còn cho lỗi và
  hành động phá hủy để giữ nghiêm túc và tránh báo động giả. Ring
  focus đặc accent đi kèm outline đặc xanh biển chính sẵn có,
  không đổi bố cục. Không đổi logic, API, gắn kết biểu mẫu, mã
  kiểm thử hay hành vi đăng nhập/phiên.
- Controller đã chốt phạm vi không chồng slice: slice này không
  chạm `Shell.tsx`, trang, CSS toàn cục hay thư viện dùng chung.

## 3. Development (phát triển)

- Thay toàn bộ ring focus trong suốt bằng ring đặc token accent,
  ring danger trong suốt bằng ring đặc `red-700` (36 vị trí).
- Chuyển 8 hộp cảnh báo amber và 2 dòng trạng thái amber sang thẻ
  ocean vạch trái; thêm outline focus cho ô nhập F3, nhãn hộp
  kiểm ủy quyền và ô nhập đăng nhập.
- `LoginForm` chuyển hex cứng sang token ocean, viền ô nhập dùng
  `--his-control-border` (3,57:1), ghi chú nâng lên `text-sm`;
  gradient đỉnh thẻ giữ đúng bảng màu đã chốt. Lỗi theo trường
  nâng `text-xs` lên `text-sm`. Trục biểu đồ `VisitNumChart` đậm
  hơn theo tông viền điều khiển; hai đường biểu đồ giữ đúng hex
  bảng màu vì thuộc tính trình bày SVG không nhận biến CSS ổn định.
- Cập nhật neo kiểm thử cũ đang khóa chuỗi ring tint
  (dot-3358/dot-3380/dot-3375, trong đó dot-3375 đã stale từ vòng
  11 ở neo chú giải biểu đồ) và thêm kiểm thử dot-3418 khóa chuẩn
  mới kèm tính tương phản thật.

## 4. Testing (kiểm thử)

- Kiểm thử targeted đã chạy xanh: dot-3418 (7 kiểm thử) cùng
  dot-3412, dot-3375, dot-3358, dot-3380, dot-3397, dot-3407 —
  7 tệp, 43/43 đạt; kiểm tra kiểu `tsc --noEmit` đạt.
- Hai tệp dot-3396 (CSS toàn cục) và dot-3403 (neo F3 cũ) đỏ sẵn
  trên nền `26670d244` ngoài phạm vi slice này: nền không có chuỗi
  dot-3403 khóa và slice không chạm CSS toàn cục; ghi nhận trung
  thực, không sửa chéo phạm vi, để controller phân công.
- Quét dấu xung đột hợp nhất cho kết quả 0, quét amber/teal/ring
  trong suốt còn sót cho kết quả 0 trong component (trừ Shell),
  diff đúng phạm vi trước khi commit.
- Kiểm tra trực tiếp trên web thật (ảnh máy tính/điện thoại, phiên)
  thuộc web-checker của vòng 12 sau khi parent hợp nhất; slice này
  không tự tuyên bố PASS live.

## 5. Review (rà soát kết quả)

- Đối chiếu diff từng tệp: chỉ lớp trình bày và chú thích, không
  đổi lời gọi API, điều kiện, gắn kết biểu mẫu hay nội dung hiển
  thị; tiếng Việt giữ đủ dấu, không thêm chữ không dấu.
- Nếu kiểm thử targeted đỏ, sửa trong vòng và chạy lại, không báo
  hoàn thành trên kiểm chứng đỏ.

## 6. Publishing (phát hành)

- Worker commit trên nhánh riêng và báo hash kèm bằng chứng cho
  parent; parent kiểm chứng, hợp nhất, đẩy mã và xác minh từ xa,
  xóa nhánh/cây đã hợp nhất. Worker không tự hợp nhất hay đẩy mã,
  không xóa Web MVC.
