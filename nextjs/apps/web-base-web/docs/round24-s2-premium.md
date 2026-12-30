# Vòng 24 slice S2 — premium ocean họ liên hệ dạng bào chế – cách dùng

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r24-baseweb-s2-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `fe5f4c6db`.
- Họ đã nâng premium vòng 13–23 (loại trừ): trang chủ/đăng nhập/giới thiệu và khung trang, CRUD dùng chung, quản trị/từ điển, hộp thoại/thanh hành động, thẻ tra cứu ứng dụng, tra cứu chỉ đọc thu phí/chẩn đoán, ủy quyền cơ sở cho ứng dụng, công cụ phụ trợ tỉ lệ BHYT/xuất Excel. Theo phân công cũng tránh `SystemAppsClient`, `AppOrgAuthClient`, `BaseDot160Tools`.
- Họ được chọn: **tab "Liên hệ cách dùng" trong `src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx`** (trang dạng bào chế thuốc) — màn hình chọn một dạng bào chế để xem các cách dùng đã liên hệ, đang dùng thật. Đây là họ còn phẳng nhất chưa có slice premium riêng: vòng 18 S3 chỉ chạm 2 dòng đổi token trong file này, vòng 15/17 là sửa logic chọn mã/nhãn, vòng 19 S2 là a11y nhãn danh sách. Hiện trạng: nội dung trần không thẻ, không tiêu đề phân cấp, vùng chọn dạng bào chế không panel, số đếm liên hệ là pill phẳng, chip cách dùng trắng trơn không điểm nhấn, trạng thái rỗng một dòng chữ trên nền tint, dòng nguồn trần kèm đường dẫn kỹ thuật.
- Không chọn `OrgsClient`: đã không còn trang nào dùng (trang cơ sở dùng `TopOrgsClient`, ghi nhận từ vòng 22 S3) — nâng component chết không tạo giá trị trình diễn.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 3.3 (bảng điều khiển quản trị dữ liệu nền: mã là danh tính, trạng thái là vòng đời), mục 5 (token ocean, thẻ trắng viền nhạt, nhãn trạng thái kèm chữ), mục 6.4 (cụm dược: liên hệ dạng bào chế – cách dùng trình bày rõ phần chọn và phần đã liên hệ, không bắt người dùng nhớ mã) và mẫu đã duyệt vòng 20–23 (thẻ trắng vạch gradient xanh biển, eyebrow + tiêu đề phân cấp, huy hiệu phạm vi/trạng thái bằng chữ, panel xanh rất nhạt, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` + trắng sạch qua token `--his-ocean-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber trang trí, đỏ chỉ cho lỗi (trạng thái lỗi giữ nguyên `ErrorState` dùng chung).
2. Toàn tab thành thẻ trắng vạch gradient xanh biển trên đỉnh thẻ, dòng phân loại chữ hoa nhỏ "Dữ liệu cơ bản · Dược", tiêu đề đậm phân cấp "Liên hệ dạng bào chế – cách dùng" và huy hiệu phạm vi "Chỉ đọc · Theo dạng bào chế" ở góc phải; câu giới thiệu nghiệp vụ giữ nguyên.
3. Vùng chọn dạng bào chế thành panel xanh rất nhạt viền ocean; huy hiệu tổng số dạng bào chế lấy từ dữ liệu thật đã tải (`jxOptions.length`, số vi-VN đều cột) — không bịa số.
4. Số đếm liên hệ thành huy hiệu vạch trái xanh biển, giữ nguyên câu đếm, `aria-live` và ghi chú trạng thái ngừng dùng/lẫn trạng thái trong ngoặc như cũ; chip cách dùng thêm điểm nhấn xanh biển trang trí (`aria-hidden`), nhãn "Tên (mã)" giữ nguyên, trạng thái đọc bằng chữ không chỉ màu.
5. Trạng thái rỗng (chưa có dữ liệu liên hệ, dạng bào chế chưa liên hệ cách dùng nào) thành khung viền đứt ocean căn giữa có chiều cao tối thiểu, giữ nguyên câu chữ và `data-testid`.
6. Tiếp cận: mọi vùng bấm/chip/huy hiệu tối thiểu 44px, `focus-visible` vòng ocean rõ trên ô chọn, tương phản chữ/nền đạt AA (≥ 4.5:1, kiểm bằng test), tiếng Việt có dấu đầy đủ.
7. Không đổi API, nghiệp vụ, route, `data-testid`, nhãn truy cập hay payload; không POST mới (tab này chỉ đọc `GET /api/drug-formulations` như cũ). Chỉ trình bày.

## Development / Testing / Review / Publishing

- Development: chỉ sửa `src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx`, thêm test `tests/unit/dot-r24-s2-premium.test.ts` và tài liệu này. Không chạm file slice khác, không đụng HO71, không `git stash`.
- Testing: test targeted của slice + các test cũ liên quan họ này (dot-r15-s2-f4, dot-r17-s1-f4, round13-s4, round19-s2) và `tsc --noEmit`. Lưu ý trung thực: round13-s4 (1 test) và round19-s2 (4 test) đã đỏ sẵn trên nền sạch `fe5f4c6db` trước slice này (đã chạy đối chiếu trên cây chính), không do thay đổi của slice; test của slice và hai test F4 phải xanh. Kết quả ghi trong báo cáo bàn giao; không build (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean/đỏ lỗi.
- Publishing: commit trên branch riêng, không merge/push.
