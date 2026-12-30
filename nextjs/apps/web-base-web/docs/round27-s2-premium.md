# Vòng 27 slice S2 — premium ocean họ nhóm chi tiết chỉ đọc

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r27-baseweb-s2-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `88bd8c97c`.
- Họ đã nâng premium vòng 13–26 (loại trừ, rà `docs/round13-*` đến `docs/round26-s3-premium.md`): trang chủ/đăng nhập/giới thiệu và khung trang, CRUD dùng chung, dữ liệu cơ bản/thuốc/thu phí (khung trang), quản trị/từ điển (khung trang), hộp thoại/thanh hành động, thẻ tra cứu ứng dụng, tra cứu chỉ đọc nhóm thu phí/chẩn đoán, ủy quyền cơ sở cho ứng dụng, công cụ phụ trợ tỉ lệ BHYT/xuất Excel nhân viên, liên hệ dạng bào chế – cách dùng, panel bác sĩ ngoại trú theo chức vụ, panel dữ liệu khởi tạo phía máy khách.
- Họ được chọn: **nhóm chi tiết chỉ đọc trong `src/components/DetailGroups.tsx`** (trang chi tiết thuốc `/danh-muc-thuoc/[ypCode]` và chi tiết hạng mục thu phí `/danh-muc-thu-phi/[sfxmCode]`, đang dùng thật). Đây là họ còn phẳng nhất chưa có slice premium riêng: vòng 13 S6 chỉ thêm vạch trái đầu nhóm + số mục, dot-3412 đổi token/trạng thái rỗng, vòng 18 S2 là a11y nhãn nhóm. Hiện trạng trước slice: thẻ trắng một cấp tiêu đề không vạch gradient/dòng phân loại, huy hiệu đếm mục phẳng không viền/điểm nhấn, dòng thông tin trần chia vạch dưới không thẻ/panel, trạng thái rỗng một dòng chữ trên nền tint.
- Không chọn `OrgsClient`: đã không còn trang nào dùng (ghi nhận từ vòng 22 S3) — nâng component chết không tạo giá trị trình diễn.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 3.3 (bảng điều khiển quản trị dữ liệu nền: mã là danh tính, trạng thái là vòng đời), mục 5 (token ocean, thẻ trắng viền nhạt, nhãn trạng thái kèm chữ) và mẫu đã duyệt vòng 20–26 (thẻ trắng vạch gradient xanh biển, dòng phân loại + tiêu đề phân cấp, huy hiệu phạm vi/đếm bằng chữ, panel xanh rất nhạt, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` + trắng/`#F4F9FC` qua token `--his-ocean-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber trang trí, đỏ không dùng (không có trạng thái lỗi trong họ này).
2. Mỗi nhóm thành thẻ trắng vạch gradient xanh biển trên đỉnh thẻ, dòng phân loại chữ hoa nhỏ "Chi tiết · Chỉ đọc", tiêu đề đậm phân cấp (giữ nguyên tiêu đề nghiệp vụ, `id` và `aria-labelledby` của vòng 18 S2) và huy hiệu đếm mục viền ocean có điểm nhấn gradient trang trí (`aria-hidden`), số định dạng vi-VN đều cột lấy từ dữ liệu thật đã tải — không bịa số.
3. Các dòng thông tin đặt trong panel xanh rất nhạt viền ocean; mỗi dòng thành thẻ nhỏ trắng vạch trái xanh biển, nhãn kèm điểm nhấn trang trí (`aria-hidden`), giá trị đậm đều cột; giá trị trắng vẫn hiện "—" tường minh như cũ, nhãn giữ dấu tiếng Việt không ép chữ hoa.
4. Trạng thái rỗng (không nhóm nào, nhóm chưa có dòng) thành khung viền đứt ocean căn giữa có chiều cao tối thiểu, giữ nguyên câu chữ trung thực và `data-testid`.
5. Tiếp cận: huy hiệu đếm mục và thẻ dòng tối thiểu 44px (component chỉ đọc, không phần tử tương tác nên không áp vòng tiêu điểm), tương phản chữ/nền đạt AA (≥ 4,5:1, kiểm bằng test), tiếng Việt có dấu đầy đủ.
6. Không đổi API, nghiệp vụ, route, `data-testid`, nhãn truy cập hay payload; không POST mới (component này không gọi API, chỉ trình bày dữ liệu trang đã tải). Chỉ trình bày.

## Development / Testing / Review / Publishing

- Development: chỉ sửa `src/components/DetailGroups.tsx`, thêm test `tests/unit/dot-r27-s2-premium.test.ts` và tài liệu này. Không chạm file slice khác, không đụng HO71, không `git stash`.
- Testing: test targeted của slice + các test cũ liên quan họ này (dot2054, dot3380, dot3412, r13-s6, round18-s2) và `tsc --noEmit`. Kết quả và test đỏ sẵn trên nền (nếu có, đối chứng cây sạch) ghi trong báo cáo bàn giao; không build (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean.
- Publishing: commit trên branch riêng, không merge/push.
