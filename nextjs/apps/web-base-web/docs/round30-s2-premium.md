# Vòng 30 slice S2 — premium ocean họ danh sách người dùng

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r30-baseweb-s2-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `1983409d3`.
- Họ đã nâng premium vòng 13–29 (loại trừ, rà `docs/round13-*` đến `docs/round29-s2-premium.md`): trang chủ/đăng nhập/giới thiệu và khung trang, CRUD dùng chung, dữ liệu cơ bản/thuốc/thu phí (khung trang), quản trị/từ điển (khung trang), hộp thoại/thanh hành động, thẻ tra cứu ứng dụng, tra cứu chỉ đọc nhóm thu phí/chẩn đoán, ủy quyền cơ sở cho ứng dụng, công cụ phụ trợ tỉ lệ BHYT/xuất Excel nhân viên, liên hệ dạng bào chế – cách dùng, panel bác sĩ ngoại trú theo chức vụ, panel dữ liệu khởi tạo phía máy khách, nhóm chi tiết chỉ đọc, biểu đồ số người khám, hồ sơ chi tiết người dùng. Theo phân công cũng tránh đổi mật khẩu, `Shell`, CSRF, catalog, session và docs matrix.
- Họ được chọn: **danh sách người dùng trong `src/app/quan-tri/nguoi-dung/UsersClient.tsx`** (trang `/quan-tri/nguoi-dung`, đang dùng thật). Thẻ KPI/bộ lọc đã có từ dot-3363/3370 (trước vòng 13) nhưng họ này chưa có slice premium riêng: vòng 29 S2 chỉ nâng hồ sơ chi tiết `[account]`. Hiện trạng trước slice: vạch thẻ KPI, viền trên bộ lọc và vạch trái dòng đếm dùng hex cứng `#1283C3`, nền dòng đếm hex cứng `#F4F9FC`; huy hiệu trạng thái khóa cao 32px, vòng chữ cái đầu 36px; cột khoa/tổ chức là chữ trần một cấp; số KPI và dòng đếm chưa định dạng vi-VN; dòng nguồn cuối trang và ở nhánh lỗi là chữ trần; nhánh đang tải là thẻ phẳng một cấp.
- Không chọn `OrgsClient`: đã không còn trang nào dùng (ghi nhận từ vòng 22 S3) — nâng component chết không tạo giá trị trình diễn.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 3.3 (bảng điều khiển quản trị kiểu Okta/Azure AD: danh sách tìm kiếm + phân trang phía máy chủ, mã là danh tính, trạng thái khóa là vòng đời đọc bằng chữ), mục 4.8 (trung thực dữ liệu: rỗng/lỗi/đang tải phân biệt rõ, không hiện số giả), mục 5 (token ocean, thẻ trắng viền nhạt, nhãn trạng thái kèm chữ) và mẫu đã duyệt vòng 20–29 (thẻ trắng vạch gradient xanh biển, dòng phân loại + tiêu đề phân cấp, huy hiệu phạm vi bằng chữ, panel xanh rất nhạt, đỏ chỉ cho lỗi/trạng thái khóa).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` + trắng/`#F4F9FC` qua token `--his-ocean-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber trang trí, đỏ chỉ cho trạng thái khóa/lỗi như cũ; bỏ toàn bộ hex cứng `#1283C3`/`#F4F9FC` trong file.
2. Đầu bộ lọc thêm dòng phân loại chữ hoa nhỏ "Quản trị · Người dùng" và huy hiệu phạm vi "Dữ liệu thật · Chỉ đọc" có điểm nhấn gradient trang trí (`aria-hidden`), tối thiểu 44px; viền trên bộ lọc chuyển sang token xanh nhấn.
3. Ba thẻ KPI: vạch đỉnh chuyển sang gradient token, số định dạng vi-VN đều cột lấy từ dữ liệu thật đã tải (tổng từ BFF, dòng trang hiện tại, đã khóa trên trang này — không bịa số, giữ nguyên ý phạm vi từng thẻ), thẻ tối thiểu 44px.
4. Dòng đếm thành panel xanh rất nhạt token, số vi-VN, giữ nguyên `role="status"`/`aria-live="polite"`, `ref` tiêu điểm, `tabIndex={-1}` và câu chữ đếm/khớp từ khóa/khoa.
5. Bảng: vòng chữ cái đầu nâng 44px viền ocean; cột khoa thành tên đậm kèm chip mã mono viền ocean tối thiểu 44px khi có tên thật (không tên vẫn hiện mã như cũ), cột tổ chức thành chip viền ocean tối thiểu 44px (trống vẫn "—" tường minh); huy hiệu trạng thái khóa nâng tối thiểu 44px kèm điểm nhấn trang trí, giữ nguyên chữ trạng thái theo dữ liệu thật (đọc bằng chữ, không chỉ màu).
6. Nhánh đang tải thành thẻ trắng vạch gradient trên đỉnh thẻ kèm dòng phân loại "Quản trị · Người dùng" (giữ nguyên `LoadingState`, `data-testid`); nhánh lỗi giữ nguyên `ErrorState` và thử lại, dòng nguồn thành chip viền ocean tối thiểu 44px như cuối trang. Trạng thái rỗng giữ nguyên tiêu đề/mô tả phân biệt chưa có dữ liệu và không tìm thấy.
7. Tiếp cận: mọi huy hiệu/chip/thẻ tối thiểu 44px (bỏ toàn bộ 32px/36px cũ trong file), `focus-visible` vòng ocean rõ giữ nguyên trên mọi nút/liên kết/ô nhập, tương phản chữ/nền đạt AA (≥ 4,5:1, kiểm bằng test), tiếng Việt có dấu đầy đủ.
8. Không đổi API, nghiệp vụ, route, `data-testid`, nhãn truy cập hay payload; không POST mới (danh sách chỉ đọc `GET /api/nguoi-dung` như cũ). Chỉ trình bày.

## Development / Testing / Review / Publishing

- Development: chỉ sửa `src/app/quan-tri/nguoi-dung/UsersClient.tsx`, thêm test `tests/unit/dot-r30-s2-premium.test.ts` và tài liệu này; cập nhật assertion cũ nếu trình bày mới làm lệch (ghi rõ trong báo cáo bàn giao). Không chạm `Shell`, đổi mật khẩu, CSRF, catalog, session, docs matrix, file slice khác, không đụng HO71, không `git stash`.
- Testing: test targeted của slice + các test cũ liên quan họ này và `tsc --noEmit`. Kết quả và test đỏ sẵn trên nền (nếu có, đối chứng cây sạch) ghi trong báo cáo bàn giao; không `next build` (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean/đỏ khóa.
- Publishing: commit trên branch riêng, không merge/push.
