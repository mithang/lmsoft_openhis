# Quy trình vòng 13 slice S4 — dữ liệu cơ bản / thuốc / thu phí (web-base-web)

- **Nhiệm vụ:** vòng 13, slice S4, nhánh `r13-baseweb-s4-du-lieu`,
  cây làm việc `wt-r13-s4`, nền V2.2 `fcb9e9ebb`. Chỉ sửa
  `src/app/du-lieu-co-ban/**`, `src/app/danh-muc-thuoc/**`,
  `src/app/danh-muc-thu-phi/**`, `src/components/ChargeFeeBrowse.tsx`,
  `src/components/DiagnoseLookup.tsx`, kiểm thử riêng và tài liệu này.
  Không tự hợp nhất, không tự đẩy mã, không đụng cây HO71, không dựng
  bản (`next build`). Parent kiểm chứng rồi mới hợp nhất và đẩy mã.
- **Màu sắc chốt:** xanh biển `#073B5C` / `#0A4D73` / `#0A5C8C` /
  `#1283C3` và trắng sạch, trang trọng, nghiêm túc cho hệ thống thông
  tin bệnh viện; đích chạm tối thiểu 44px; mọi nội dung tiếng Việt
  hiển thị đủ dấu.

## 1. Planning (lập kế hoạch)

- Nghiên cứu ứng dụng tương tự (hồ sơ bệnh án điện tử và hệ thống
  thông tin bệnh viện như Epic/Oracle Health, OpenMRS; danh mục thuốc
  và biểu phí của các hệ thống quản trị bệnh viện): bảng danh mục dày
  có tìm kiếm nổi bật, đếm kết quả dạng viên trạng thái đọc được bằng
  trình đọc màn hình, nút xóa từ khóa để quay lại toàn bộ danh sách
  trong một chạm, chỉ báo focus bàn phím đặc và rõ, trạng thái
  lỗi/rỗng có hành động thử lại tại chỗ thay vì bắt tải lại trang.
- Rà soát hiện trạng trên nền `fcb9e9ebb`: bề mặt đã premium ocean từ
  các vòng trước, khoảng trống thật đo được trong phạm vi S4:
  1. Ring focus trong suốt `rgb(18 131 195 / 0,4–0,55)` còn 7 vị trí
     (`CatalogClient`, `DrugFormulationTabs`, `FormulationUsageLink`)
     chỉ đạt 1,57–2,09:1 trên trắng, dưới ngưỡng 3:1 của chỉ báo
     focus — vòng 12 S2 đã sửa ở component dùng chung nhưng sót ở đây.
  2. Nhãn eyebrow hero và "Cách dùng nhanh" cỡ `text-xs`, giới thiệu
     hero `text-sm`, chip cách dùng 13px — nhỏ so với mặt bằng chữ
     của cổng.
  3. Ô tìm kiếm danh mục/thu phí/chẩn đoán chưa `type="search"`,
     chưa tắt tự điền; thu phí và chẩn đoán chưa có nút xóa từ khóa
     (danh mục dùng chung đã có từ vòng trước).
  4. Đếm kết quả thu phí/chẩn đoán là chữ trần, chưa đồng bộ viên
     trạng thái của `CatalogClient`; nút "Xem hạng mục" chưa báo
     trạng thái đang chọn cho trình đọc màn hình (`aria-pressed`).
  5. Lỗi bác sĩ theo chức vụ (`DutyDoctors`) chưa có thử lại tại chỗ
     như mẫu dot-3397; hộp lỗi chẩn đoán thiếu vạch nhấn trái.
- Tiêu chí hoàn thành đo được: 0 ring focus trong suốt và 0
  teal/amber/cầu vồng trong phạm vi, ring đặc accent `#1283C3` đạt
  4,15:1 trên trắng, outline chính `#0A4D73` đạt 9,04:1, eyebrow và
  hướng dẫn lên `text-sm`, giới thiệu hero `text-base`, nút xóa từ
  khóa ở thu phí/chẩn đoán, thử lại tại chỗ ở bác sĩ theo chức vụ,
  kiểm thử targeted xanh, kiểm tra kiểu xanh, diff chỉ trong phạm vi.

## 2. Review (rà soát kế hoạch)

- Vai senior tự rà soát và tự phê duyệt thiết kế: ring đặc accent đi
  kèm outline đặc xanh biển chính, không đổi bố cục; đỏ chỉ còn cho
  lỗi (vạch trái đỏ đậm ở hộp lỗi chẩn đoán) để giữ nghiêm túc; đếm
  kết quả chuyển sang viên nền tint chữ deep như danh mục dùng
  chung, vẫn giữ `role="status"` và `data-testid` cũ. Nút xóa từ
  khóa chỉ hiện khi có từ khóa, tải lại đúng điều kiện rỗng qua cùng
  đường tải hiện có — không thêm API, không đổi logic nghiệp vụ,
  không đổi action hay gắn kết biểu mẫu quản trị.
- Phạm vi không chồng slice khác: không chạm `Shell.tsx`, CSS toàn
  cục, thư viện dùng chung hay trang ngoài ba họ danh mục trên.

## 3. Development (phát triển)

- Thay 7 ring focus trong suốt bằng ring đặc token accent kèm
  outline đặc xanh biển chính (`CatalogClient` 5 vị trí,
  `DrugFormulationTabs`, `FormulationUsageLink`).
- Eyebrow hero và "Cách dùng nhanh" lên `text-sm`, giới thiệu hero
  lên `text-base`, chip cách dùng liên hệ lên `text-sm`.
- Ô tìm kiếm ba nơi thêm `type="search"`, `autoComplete="off"`,
  `enterKeyHint="search"`; thêm nút "Xóa từ khóa" ở
  `ChargeFeeBrowse` (tải lại toàn bộ nhóm) và `DiagnoseLookup` (đặt
  lại từ khóa và trang 1).
- Đếm kết quả thu phí/chẩn đoán thành viên trạng thái ocean; nút
  "Xem hạng mục" thêm `aria-pressed`; hộp lỗi chẩn đoán thêm vạch
  trái đỏ đậm; `DutyDoctors` thêm thử lại tại chỗ (`reloadSeq`).
- Cập nhật 3 neo kiểm thử cũ dot-3368 đang khóa chuỗi ring trong
  suốt và thêm kiểm thử `round13-s4-du-lieu` khóa chuẩn mới kèm tính
  tương phản thật.

## 4. Testing (kiểm thử)

- Kiểm thử targeted nhẹ (không `next build`): 5 tệp
  `round13-s4-du-lieu` (8), `dot3368` (11), `dot3371` (9),
  `catalog-dot55` (22), `diagnose-dot119` (9) — **59/59 đạt**; thêm
  3 tệp liên quan `dot3397`/`dot3412`/`dot3418` — **19/19 đạt**.
- Kiểm tra kiểu toàn ứng dụng `tsc --noEmit` (heap 768MB): xanh,
  không lỗi.
- Quét phạm vi: 0 ring trong suốt, 0 teal/amber/cầu vồng, 0 chữ
  Hán trong mã phạm vi; nội dung hiển thị tiếng Việt đủ dấu.
- Chưa kiểm tra trực tiếp trên web thật ở slice này (không đăng
  nhập, không dựng bản theo chỉ đạo); web-checker của vòng kiểm
  chứng sau khi parent hợp nhất và dựng bản qua cổng bộ nhớ.

## 5. Review (rà soát sau phát triển)

- Tự rà soát diff: chỉ 8 tệp mã trong phạm vi, 1 tệp kiểm thử cũ
  cập nhật neo, 1 tệp kiểm thử mới và tài liệu này; không dấu xung
  đột hợp nhất, không liên kết tượng trưng `node_modules` lọt vào
  diff (đã gỡ trước khi ghi nhận), không đổi API/action/data-testid
  cũ, không nút ghi mới — nút xóa từ khóa chỉ đọc lại danh sách.
- Rủi ro còn lại: thay đổi trình bày cần ảnh máy tính/điện thoại sau
  đăng nhập ở lượt web-checker của vòng để xác nhận trực quan; slice
  này không tự nâng mục ma trận nào lên PASS live.

## 6. Publishing (phát hành)

- Ghi nhận (commit) trên nhánh `r13-baseweb-s4-du-lieu` và báo hash,
  kết quả kiểm thử, danh sách tệp cho parent. Không tự hợp nhất,
  không tự đẩy mã, không xóa Web MVC; parent kiểm chứng, hợp nhất,
  đẩy mã và giao web-checker kiểm tra trực tiếp.
