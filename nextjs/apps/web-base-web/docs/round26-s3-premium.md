# Vòng 26 slice S3 — premium ocean họ panel dữ liệu khởi tạo phía máy khách

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r26-baseweb-s3-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `8ff05d67d`.
- Họ đã nâng premium vòng 13–25 (loại trừ, rà `docs/round13-*` đến `docs/round25-s3-premium.md`): trang chủ/đăng nhập/giới thiệu và khung trang, CRUD dùng chung, dữ liệu cơ bản/thuốc/thu phí, quản trị/từ điển (khung trang), hộp thoại/thanh hành động, thẻ tra cứu ứng dụng, tra cứu chỉ đọc nhóm thu phí/chẩn đoán, ủy quyền cơ sở cho ứng dụng, công cụ phụ trợ tỉ lệ BHYT/xuất Excel nhân viên, liên hệ dạng bào chế – cách dùng, panel bác sĩ ngoại trú theo chức vụ.
- Họ được chọn: **panel "Dữ liệu khởi tạo phía máy khách" trong `src/components/ClientsDataPanel.tsx`** (cuối trang từ điển `/tu-dien`, đang dùng thật, chỉ đọc). Đây là họ còn phẳng nhất chưa có slice premium riêng: vòng 13 S5 chỉ thêm tìm không dấu/xóa từ khóa, vòng 18 S2 và vòng 22 S4 là a11y tiêu điểm, dot-3412 đổi token. Hiện trạng trước slice: đầu panel là dải xanh đậm một cấp tiêu đề, không eyebrow/huy hiệu phạm vi, thẻ số liệu phẳng số thô không định dạng vi-VN, trạng thái cơ sở là chữ trần trong bảng, danh sách loại từ điển là hàng chia vạch trần, huy hiệu số mục cao 24px.
- Không chọn `OrgsClient`: đã không còn trang nào dùng (ghi nhận từ vòng 22 S3) — nâng component chết không tạo giá trị trình diễn.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 3.3 (bảng điều khiển quản trị dữ liệu nền: mã là danh tính, trạng thái là vòng đời), mục 5 (token ocean, thẻ trắng viền nhạt, nhãn trạng thái kèm chữ) và mẫu đã duyệt vòng 20–25 (thẻ trắng vạch gradient xanh biển, eyebrow + tiêu đề phân cấp, huy hiệu phạm vi/trạng thái bằng chữ, panel xanh rất nhạt, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` + trắng/`#F4F9FC` qua token `--his-ocean-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber trang trí, đỏ chỉ cho lỗi (khung lỗi giữ nguyên).
2. Toàn panel thành thẻ trắng vạch gradient xanh biển trên đỉnh thẻ; đầu panel nền xanh rất nhạt với dòng phân loại chữ hoa nhỏ "Từ điển · Dữ liệu khởi tạo", tiêu đề đậm phân cấp (giữ nguyên câu tiêu đề nghiệp vụ và nhãn truy cập), câu mô tả giữ nguyên và huy hiệu phạm vi "Chỉ đọc · Gồm mục vô hiệu"; nút Tải lại thành nút gradient xanh biển chữ trắng (giữ nguyên nhãn, trạng thái vô hiệu và cơ chế trả tiêu điểm vòng 22 S4).
3. Ba thẻ số liệu (loại từ điển, mục từ điển, cơ sở cấp cao nhất) thêm vạch trái xanh biển, số định dạng vi-VN đều cột lấy từ dữ liệu thật đã tải — không bịa số. Hai tiêu đề mục "Cơ sở cấp cao nhất" và "Từ điển dùng chung" nâng một cấp; cạnh tiêu đề cơ sở có huy hiệu đếm số cơ sở thật kèm `role="status"`/`aria-live="polite"`.
4. Trạng thái cơ sở trong bảng thành huy hiệu viền ocean có điểm nhấn gradient trang trí (`aria-hidden`), chữ trạng thái theo dữ liệu thật như cũ (Hiệu lực/Vô hiệu/Chưa rõ hoặc mã thô khi hệ thống gốc trả khác) — đọc bằng chữ, không chỉ màu.
5. Mỗi loại từ điển thành thẻ trắng viền ocean, đầu thẻ vạch trái xanh biển trên nền xanh rất nhạt, huy hiệu số mục tối thiểu 44px số vi-VN; chip mã mục tối thiểu 44px; trạng thái rỗng (chưa có cơ sở, chưa có loại/mục, loại chưa có mục) thành khung viền đứt ocean căn giữa, giữ nguyên câu chữ trung thực.
6. Tiếp cận: mọi vùng bấm/huy hiệu/chip tối thiểu 44px (bỏ huy hiệu 24px cũ), `focus-visible` vòng ocean rõ trên nút/ô tìm/mục mở rộng/vùng bảng, tương phản chữ/nền đạt AA (≥ 4,5:1, kiểm bằng test), tiếng Việt có dấu đầy đủ.
7. Không đổi API, nghiệp vụ, route, `data-testid`, nhãn truy cập hay payload; không POST mới (panel này chỉ đọc `GET /api/base?action=ClientsData_GetClientsDataJson` như cũ). Chỉ trình bày.

## Development / Testing / Review / Publishing

- Development: chỉ sửa `src/components/ClientsDataPanel.tsx`, cập nhật 2 assertion cũ theo đầu panel trắng mới: `tests/unit/dot3380-baseweb-premium-tables-forms.test.ts` (vòng tiêu điểm ocean của nút Tải lại, trước là vòng trắng trên dải xanh đậm) và `tests/unit/dot3355-baseweb-clientsdata.test.ts` (vạch gradient thay nền xanh đậm của đầu panel), thêm test `tests/unit/dot-r26-s3-premium.test.ts` và tài liệu này. Không chạm file slice khác, không đụng HO71, không `git stash`.
- Testing: test targeted của slice + các test cũ liên quan họ này (dot3355, round13-s5, dot-r22-s4, dot3412, dot3380) và `tsc --noEmit`. Kết quả và test đỏ sẵn trên nền (nếu có, đối chứng cây sạch) ghi trong báo cáo bàn giao; không build (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean/đỏ lỗi.
- Publishing: commit trên branch riêng, không merge/push.
