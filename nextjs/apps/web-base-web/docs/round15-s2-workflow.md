# Vòng 15 — Slice S2: họ F4 thuốc, chuẩn bị kiểm tra trực tiếp đợt L4

Nền: V2.2 `e55bec24a`, branch `dot-r15-baseweb-s2-f4`, worktree riêng
`~/workspace/wt-r15-s2`. Phạm vi duy nhất: route/component họ thuốc
(đơn vị thuốc, dạng bào chế, cách dùng thuốc, phân loại thuốc) trong
`nextjs/apps/web-base-web/src`, test mới `tests/unit/dot-r15-s2*` và tài
liệu này. Không build nặng, không đăng nhập, không merge/push, không
đụng HO71, F2/F5/F6/F7, `Shell` hay `globals`.

## 1. Planning (lập kế hoạch)

Mục tiêu: rà soát họ F4 (LC-040 đến LC-064 trong
`docs/livecheck112-plan.md`, đợt L4) đối chiếu controller + view gốc
.NET Base, sửa defect thật trước khi web-checker chạy live L4, giữ
fail-closed, giao diện premium xanh nước biển/trắng, tiếng Việt đủ dấu.

Kế hoạch: đọc 4 controller gốc
(`SysMedicineUnit/Formulation/Usage/ClassificationController.cs`), 4 cặp
view Index/Form gốc, 4 trang Next.js tương ứng cùng
`DrugFormulationTabs`/`FormulationUsageLink`; lập bảng đối chiếu
action/trường bắt buộc/placeholder tìm kiếm; viết test đỏ trước, sửa tối
thiểu trong phạm vi, chạy test mục tiêu, rà diff, commit branch.

Tiêu chí hoàn thành: (a) không còn defect đã xác định trong phạm vi;
(b) test mới đỏ trên nền, xanh sau sửa; (c) không đổi contract BFF/API,
không đổi hành vi ghi; (d) diff chỉ gồm file họ F4 + test + tài liệu này.

## 2. Review (rà soát trước khi sửa — senior tự duyệt)

Đối chiếu gốc (controller + view) với Next.js hiện tại:

- Action khớp: Unit/Formulation/Classification dùng
  `GetGridJson/GetFormJson/submitForm`, Formulation thêm
  `CorrelationUsage/GetDosageTree/submitUsage`, Usage thêm
  `SubmitForm/DeleteForm`; trang Next.js khai đúng các action này.
- Trường bắt buộc khớp view gốc: mã + tên (cả 4 họ), `py` mã vần
  (Formulation/Usage/Classification), `bz` ghi chú (Classification,
  class `required` ở view gốc), `yplx` loại thuốc bắt buộc (quyết định
  dot-1808/dot-220, giữ nguyên), `px` thứ tự tùy chọn, `zt` hiệu lực
  dạng hộp chọn. Không sửa các khai báo này.
- Defect 1 — số dòng đóng cứng trong chữ hiển thị: trang cách dùng ghi
  "Danh sách 43 cách dùng thuốc" và "trang lấy hết 43 dòng", trang dạng
  bào chế ghi "Danh sách 36 dạng bào chế" và mã 34 trùng 2 lần. Đây là
  số của dữ liệu mẫu tại thời điểm thăm dò; khi L4 tạo hàng giả đánh
  dấu hoặc lên production số dòng đổi, trang sẽ nói sai số lượng thật.
  Phải bỏ số đóng cứng khỏi chữ hiển thị (số thật do bảng hiển thị).
- Defect 2 — tab liên hệ cách dùng chọn mã cũ sau khi tải lại:
  `FormulationUsageLink` chỉ chọn mã đầu tiên nếu có, không kiểm tra mã
  đang chọn còn tồn tại sau lần tải lại; mã đã bị xóa/đổi khiến ô chọn
  lệch danh sách, đếm "liên hệ 0 cách dùng" sai sự thật. Hàng trả về
  mà mọi `jxCode` rỗng/rác cũng rơi vào trạng thái chọn trống thay vì
  trạng thái rỗng trung thực.
- Defect 3 — nhãn liên hệ rỗng che mã thật: `yfLabels` là mảng rỗng
  hoặc toàn khoảng trắng thì chip trống và đếm 0, dù `yfCode` còn mã
  cách dùng thật; phải lùi về mã tách từ `yfCode` (không bịa tên).
- Defect 4 — tab dạng bào chế không theo điều hướng và thiếu ngữ nghĩa
  trợ năng: `DrugFormulationTabs` chỉ lấy `defaultTab` lúc khởi tạo,
  bấm mục nav "Liên hệ dạng bào chế – cách dùng" khi đang ở trang sẽ
  không chuyển tab; nút tab thiếu `id`/`aria-controls`, panel thiếu
  `role="tabpanel"`/`aria-labelledby`, chưa có phím mũi tên/Home/End
  theo mẫu tab chuẩn.
- Defect 5 — placeholder tìm kiếm quản trị lệch gốc: Index gốc của
  Unit/Formulation/Usage ghi "Tên/Mã", Classification ghi
  "Tên/Mã/Mã đầu chữ" (đã khai đúng); ba trang còn lại đang dùng mặc
  định chung "Tìm theo mã / tên". Khai tường minh "Tên/Mã" cho ba họ.

Quyết định tự duyệt: sửa đúng 5 defect trên trong file họ F4; trích
hàm thuần `resolveSelectedJxCode`/`linkedUsageLabels` để test trực
tiếp; không đụng `BaseCrudClient`/`CatalogClient` dùng chung, không đổi
luồng ghi, không thêm nút giả.

## 3. Development (phát triển)

- `FormulationUsageLink.tsx`: thêm hai hàm thuần xuất khẩu; tải dữ liệu
  xong thì giữ mã đang chọn nếu còn trong danh sách, không thì chọn mã
  hợp lệ đầu tiên; không có mã hợp lệ nào thì hiện trạng thái rỗng;
  nhãn rỗng/toàn trắng lùi về mã `yfCode`.
- `DrugFormulationTabs.tsx`: đồng bộ tab khi `defaultTab` đổi (điều
  hướng qua `?tab=lien-he-cach-dung`), bổ sung `id`, `aria-controls`,
  `role="tabpanel"`, `aria-labelledby`, tabIndex luân phiên và phím
  ArrowLeft/ArrowRight/Home/End; giữ nguyên màu ocean và kích thước
  chạm tối thiểu 44px.
- `cach-dung-thuoc/page.tsx`, `dang-bao-che/page.tsx`: bỏ số dòng đóng
  cứng khỏi chữ hiển thị, ghi trung thực dữ liệu tham chiếu và mã trùng
  hiển thị đúng dữ liệu trả về.
- `don-vi-thuoc/page.tsx`, `dang-bao-che/page.tsx`,
  `cach-dung-thuoc/page.tsx`: khai `keywordPlaceholder: 'Tên/Mã'` đúng
  Index gốc.

## 4. Testing (kiểm thử)

Test mới `tests/unit/dot-r15-s2-f4.test.ts`: hàm thuần chọn mã (giữ mã
còn tồn tại, mã cũ mất thì chọn mã hợp lệ đầu tiên, toàn mã rác thì
rỗng), nhãn liên hệ (nhãn thật giữ nguyên đã cắt khoảng trắng/khử
trùng, nhãn rỗng/toàn trắng lùi về mã, mã rỗng thì rỗng), khẳng định
mã nguồn về tab trợ năng/đồng bộ điều hướng, không còn số dòng đóng
cứng trong chữ hiển thị, placeholder "Tên/Mã" đủ ba họ và
"Tên/Mã/Mã đầu chữ" ở phân loại. Chạy đỏ trên nền trước sửa, xanh sau
sửa; chạy thêm test liên quan họ F4 hiện có. Không build nặng, không
đăng nhập, không ghi dữ liệu thật.

Kết quả chạy ghi ở mục 6 sau khi thực thi.

## 5. Review (rà soát sau sửa)

Rà diff trước commit: chỉ file họ F4 + test mới + tài liệu này; không
đổi contract BFF, không đổi action/trường bắt buộc, không đụng
`Shell`/`globals`/họ khác; chữ hiển thị tiếng Việt đủ dấu; trạng thái
rỗng/lỗi trung thực, không báo thành công giả. Giới hạn còn lại: chưa
kiểm tra trực tiếp L4 (web-checker chạy sau khi parent hợp nhất và qua
cổng RAM), số dòng thật và ảnh desktop/mobile thuộc đợt L4.

## 6. Publishing (kết quả bàn giao)

Kết quả: test mới đỏ 9/10 trên nền `e55bec24a` (1 test đối chiếu action
đã đúng từ nền), xanh 10/10 sau sửa. Chạy kèm 9 file test liên quan họ
F4 hiện có: 70/71 đạt; 1 test cũ `dot1953` còn khẳng định chuỗi mã
nguồn cũ `if (first) setJxCode(identityText(first['jxCode']));` — chính
là logic chọn mã đầu tiên gây defect 2, nay thay bằng
`resolveSelectedJxCode` có test hành vi trực tiếp; parent cập nhật
needle này khi tích hợp (phạm vi slice chỉ gồm test mới, không sửa test
cũ). Không build nặng/đăng nhập theo phạm vi. Parent quyết định hợp
nhất, slice này không merge/push; đợt live L4 chạy sau hợp nhất.
