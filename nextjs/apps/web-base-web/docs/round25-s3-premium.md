# Vòng 25 slice S3 — premium ocean họ panel bác sĩ ngoại trú theo chức vụ

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r25-baseweb-s3-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `6bd1c3c86`.
- Họ đã nâng premium vòng 13–24 (loại trừ, rà `docs/round13-*` đến `docs/round24-s2-premium.md`): trang chủ/đăng nhập/giới thiệu và khung trang, CRUD dùng chung, dữ liệu cơ bản/thuốc/thu phí, quản trị/từ điển, hộp thoại/thanh hành động, thẻ tra cứu ứng dụng, tra cứu chỉ đọc nhóm thu phí/chẩn đoán, ủy quyền cơ sở cho ứng dụng, công cụ phụ trợ tỉ lệ BHYT/xuất Excel nhân viên, liên hệ dạng bào chế – cách dùng.
- Họ được chọn: **panel "Bác sĩ ngoại trú theo chức vụ" trong `src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx`** (trang chức vụ, hiện khi chọn một chức vụ) — đang dùng thật. Đây là họ còn phẳng nhất chưa có slice premium riêng: vòng 18 S3 chỉ chạm 4 dòng đổi token trong file này, vòng 23 S3 là a11y tiêu điểm, vòng 17 S2 sửa nhãn dự phòng. Hiện trạng trước slice: thẻ trắng viền trên cứng `#1283C3`, tiêu đề một cấp không eyebrow/huy hiệu phạm vi, trạng thái rỗng một khối chữ trên nền tint, dòng nguồn trần, số đếm pill phẳng nền hex cứng, bảng trần không panel.
- Không chọn `OrgsClient`: đã không còn trang nào dùng (ghi nhận từ vòng 22 S3) — nâng component chết không tạo giá trị trình diễn.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 3.3 (bảng điều khiển quản trị dữ liệu nền: mã là danh tính, trạng thái là vòng đời), mục 5 (token ocean, thẻ trắng viền nhạt, nhãn trạng thái kèm chữ) và mẫu đã duyệt vòng 20–24 (thẻ trắng vạch gradient xanh biển, eyebrow + tiêu đề phân cấp, huy hiệu phạm vi/trạng thái bằng chữ, panel xanh rất nhạt, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` + trắng sạch qua token `--his-ocean-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber trang trí, đỏ chỉ cho lỗi (trạng thái lỗi giữ nguyên `ErrorState` dùng chung); bỏ hex cứng `#1283C3`/`#F4F9FC` trong file.
2. Toàn panel thành thẻ trắng vạch gradient xanh biển trên đỉnh thẻ, dòng phân loại chữ hoa nhỏ "Dữ liệu cơ bản · Nhân sự", tiêu đề đậm phân cấp (giữ nguyên câu tiêu đề nghiệp vụ, `id`, `ref` tiêu điểm và `tabIndex={-1}` của vòng 23 S3), câu mô tả ngắn "Danh sách chỉ đọc theo chức vụ đã chọn ở bảng trên." và huy hiệu phạm vi "Chỉ đọc · Theo chức vụ" ở góc phải.
3. Trạng thái đang tải và bảng bác sĩ đặt trong panel xanh rất nhạt viền ocean; số đếm thành huy hiệu vạch trái xanh biển, số định dạng vi-VN đều cột, giữ nguyên câu đếm và thêm `role="status"`/`aria-live="polite"` như mẫu vòng 24.
4. Trạng thái rỗng (hệ thống gốc hiện trả rỗng do lỗi nhà cung cấp) thành khung viền đứt ocean căn giữa có chiều cao tối thiểu, giữ nguyên câu chữ trung thực và `data-testid`; dòng nguồn thành chip viền ocean có điểm nhấn gradient trang trí (`aria-hidden`), trạng thái đọc bằng chữ không chỉ màu.
5. Tiếp cận: mọi huy hiệu/chip/số đếm tối thiểu 44px, `focus-visible` vòng ocean rõ trên tiêu đề, tương phản chữ/nền đạt AA (≥ 4.5:1, kiểm bằng test), tiếng Việt có dấu đầy đủ.
6. Không đổi API, nghiệp vụ, route, `data-testid`, nhãn truy cập hay payload; không POST mới (panel này chỉ đọc `GET /api/danh-muc/bac-si-theo-chuc-vu` như cũ). Chỉ trình bày.

## Development / Testing / Review / Publishing

- Development: chỉ sửa `src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx`, cập nhật 1 assertion cũ trong `tests/unit/dot3368-baseweb-premium-dulieu.test.ts` theo lớp panel bảng mới, thêm test `tests/unit/dot-r25-s3-premium.test.ts` và tài liệu này. Không chạm file slice khác, không đụng HO71, không `git stash`.
- Testing: test targeted của slice + các test cũ liên quan họ này (dot-r23-s3-a11y, dot-r17-s2-f5, round13-s4, dot3368) và `tsc --noEmit`. Lưu ý trung thực: round13-s4 (1 test, `Nhóm thu phí (57 nhóm)`) đã đỏ sẵn trên nền sạch `6bd1c3c86` trước slice này (đã chạy đối chiếu trên cây chính), không do thay đổi của slice; test của slice và các test liên quan còn lại phải xanh. Kết quả ghi trong báo cáo bàn giao; không build (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean/đỏ lỗi.
- Publishing: commit trên branch riêng, không merge/push.
