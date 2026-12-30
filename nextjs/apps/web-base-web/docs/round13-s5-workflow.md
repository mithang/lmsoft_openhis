# Vòng 13 — Lát 5 (S5): Quản trị / cấu hình toàn cục / phục hồi / từ điển

- Nhánh: `r13-baseweb-s5-quan-tri`, tách từ `fcb9e9ebb` (V2.2), cây làm việc `~/workspace/wt-r13-s5`.
- Phạm vi ghi duy nhất: `src/app/quan-tri/**`, `src/app/cau-hinh-toan-cuc/**`,
  `src/app/phuc-hoi/**`, `src/app/tu-dien/**`, `src/components/ClientsDataPanel.tsx`,
  `src/components/BaseDot160Tools.tsx`, test riêng
  `tests/unit/round13-s5-quan-tri.test.ts` và tài liệu này.
- Không hợp nhất, không đẩy lên máy chủ, không đụng HO71, không `next build`.

## 1. Lập kế hoạch (Planning)

- Kiểm kê phạm vi: quản trị người dùng (danh sách + chi tiết), cấu hình toàn cục,
  hai trang phục hồi, trang từ điển, `ClientsDataPanel` (LC-010
  `ClientsData/GetClientsDataJson`) và `BaseDot160Tools`.
- Đối chiếu hiện trạng trên nền `fcb9e9ebb`: các trang đã có hero premium ocean
  + tiếng Việt có dấu từ vòng trước; quét hex cứng/teal/emerald trong phạm vi
  không còn màu cũ (chỉ còn hex trong chú thích lịch sử).
- Chạy trước các test liên quan (dot3355 LC-010, dot3370 premium quản trị,
  tu-dien-dot132, users-dot56, dot3411/dot3419/dot3345 dấu tiếng Việt,
  dot3360/dot3367/dot3375/dot3380/dot3412/dot3418 ocean, dot1613 phục hồi,
  dot1399/dot1444 từ điển): **không có test đỏ trong phạm vi lát này** nên
  không sửa assertion nào; phần việc là nâng trải nghiệm thật còn thiếu.
- Điểm thiếu thật tìm được: tìm kiếm LC-010 chỉ khớp đúng dấu (gõ không dấu tên
  bệnh viện thì không khớp "Bệnh viện"), không có nút xóa từ khóa/bộ lọc, chú thích cột Tổ
  chức ở danh sách người dùng nói sai sự thật ("hiển thị mã rút gọn" trong khi
  mã hiển thị dấu gạch ngang), xuất Excel nhân viên không có chọn/bỏ chọn tất
  cả cột, trang từ điển thiếu dải hướng dẫn premium như các trang danh mục khác.

## 2. Rà soát kế hoạch (Review)

- Senior tự duyệt: chỉ sửa trình bày/trải nghiệm trong phạm vi, không đổi
  API, route, form-binding hay logic nghiệp vụ; chữ hiển thị giữ dấu đầy đủ,
  chỉ khóa so khớp tìm kiếm mới bỏ dấu. Mẫu tham chiếu là các HIS/EMR hiện đại:
  tìm không dấu, nút xóa bộ lọc rõ ràng, chip mã, đếm kết quả cho trình đọc
  màn hình, đích chạm tối thiểu 44px, xanh nước biển + trắng sạch.
- Rủi ro: bỏ dấu khi tìm có thể khớp rộng hơn — chấp nhận được vì chỉ lọc
  hiển thị phía máy khách trên dữ liệu đã tải, không ghi dữ liệu.

## 3. Phát triển (Development)

- `ClientsDataPanel.tsx` (LC-010): thêm `clientsSearchKey` (NFD bỏ dấu kết hợp,
  đ/Đ → d, thường hóa) dùng cho lọc loại/mã/tên mục; sắp xếp `localeCompare`
  locale `vi`; gợi ý "gõ không dấu vẫn khớp tên có dấu" gắn `aria-describedby`;
  nút "Xóa từ khóa" (44px) khi có từ khóa; dòng đếm kết quả `aria-live`;
  huy hiệu đếm mục và thẻ mục từ điển dạng chip mã gradient ocean + tên,
  chống tràn `[overflow-wrap:anywhere]`.
- `quan-tri/nguoi-dung/UsersClient.tsx`: nút "Xóa bộ lọc" thật (xóa từ khóa,
  khoa, về trang 1) khi đang lọc; sửa chú thích cột Tổ chức đúng sự thật;
  chú thích mã dot-1410 viết lại có dấu.
- `BaseDot160Tools.tsx`: đếm "Đã chọn X / Y cột xuất" (`aria-live`) cùng nút
  "Chọn tất cả cột" / "Bỏ chọn tất cả" cho xuất Excel nhân viên, trạng thái
  vô hiệu đúng khi đã chọn hết/chưa chọn cột nào.
- `tu-dien/page.tsx`: thêm `PremiumGuideStrip` dùng chung như cấu hình toàn
  cục/phục hồi, giữ nguyên `ClientsDataPanel` và bảng quản trị mục từ điển.
- Cấu hình toàn cục và hai trang phục hồi: kiểm tra giữ nguyên hero premium +
  hướng dẫn có dấu, khóa bằng test riêng; không sửa mã vì đã đạt.

## 4. Kiểm thử (Testing)

- Test riêng mới `tests/unit/round13-s5-quan-tri.test.ts`: 5 test.
- Đợt 1 (test riêng + dot3355 + dot3370 + tu-dien-dot132 + users-dot56 +
  dot3419 + dot3411 + dot3345): **8 file, 61/61 PASS**.
- Đợt 2 (dot3360 + dot3367 + dot3375 + dot3380 + dot3412 + dot3418 +
  dot1613 + dot1999): **8 file, 46/46 PASS**.
- Kiểm tra cú pháp 4 tệp đã sửa bằng TypeScript transpile: OK cả 4.
- Không chạy `next build` theo chỉ đạo lát; `node_modules` là liên kết tượng
  trưng tới kho chính để chạy vitest và đã gỡ trước khi commit.

## 5. Rà soát lại (Review)

- Diff chỉ nằm trong phạm vi được giao; không đổi API/route/logic nghiệp vụ,
  không dữ liệu giả, không nút giả (mọi nút mới đều có hành động thật).
- Giới hạn trung thực: chưa kiểm tra trực tiếp trên web thật và chưa chụp ảnh
  trong lát này (việc của web-checker/điều phối viên); kết quả trên là kiểm
  thử targeted mức mã. Tìm không dấu chỉ áp dụng cho dữ liệu khởi tạo phía
  máy khách đã tải, không thay đổi tìm kiếm phía máy chủ ở trang khác.

## 6. Công bố (Publishing)

- Một commit trên nhánh `r13-baseweb-s5-quan-tri`; không tự hợp nhất, không
  tự đẩy — điều phối viên cấp trên rà soát rồi hợp nhất/đẩy.
