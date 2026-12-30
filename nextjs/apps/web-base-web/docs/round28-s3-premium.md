# Vòng 28 slice S3 — premium ocean họ biểu đồ số người khám trang chủ

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r28-baseweb-s3-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `900269683`.
- Họ đã nâng premium vòng 13–27 (loại trừ, rà `docs/round13-*` đến `docs/round27-s2-premium.md`): trang chủ/đăng nhập/giới thiệu và khung trang, CRUD dùng chung, dữ liệu cơ bản/thuốc/thu phí (khung trang), quản trị/từ điển (khung trang), hộp thoại/thanh hành động, thẻ tra cứu ứng dụng, tra cứu chỉ đọc nhóm thu phí/chẩn đoán, ủy quyền cơ sở cho ứng dụng, công cụ phụ trợ tỉ lệ BHYT/xuất Excel nhân viên, liên hệ dạng bào chế – cách dùng, panel bác sĩ ngoại trú theo chức vụ, panel dữ liệu khởi tạo phía máy khách, nhóm chi tiết chỉ đọc.
- Họ được chọn: **biểu đồ số lượng người khám 12 tháng trong `src/components/VisitNumChart.tsx`** (mục biểu đồ trên trang chủ `/`, đang dùng thật, chỉ đọc). Họ này chưa có slice premium riêng: vòng 13 S2 chỉ thêm lưới ngang/nhãn trục/chú thích điểm, dot-3387 diễn giải lỗi, dot-3412 đổi token. Hiện trạng trước slice: tổng ngoại trú/nội trú là một dòng chữ trần trong đoạn văn, chú giải là hai mẫu màu trần không khung, khung biểu đồ và khung bảng là panel phẳng một cấp viền, không dòng phân loại, không huy hiệu phạm vi, không phân cấp số liệu.
- Không chọn `OrgsClient`: đã không còn trang nào dùng (ghi nhận từ vòng 22 S3) — nâng component chết không tạo giá trị trình diễn. Không chọn trang lỗi/không tìm thấy: đã nâng cùng họ bố cục ở vòng 15 S5.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 3.1 (bảng tóm tắt: thông tin quan trọng nhất luôn ở cùng một vị trí), mục 4.8 (trung thực dữ liệu: chưa có dữ liệu thì hiện trạng thái rỗng có hướng dẫn, không vẽ số minh họa; lỗi không hiện thành số 0), mục 5 (token ocean, thẻ trắng viền nhạt, trạng thái kèm chữ) và mẫu đã duyệt vòng 20–27 (thẻ trắng vạch gradient xanh biển, dòng phân loại + tiêu đề phân cấp, huy hiệu phạm vi bằng chữ, panel xanh rất nhạt, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` + trắng/`#F4F9FC` qua token `--his-ocean-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber trang trí, đỏ không dùng (nhánh lỗi giữ nguyên cảnh báo cũ).
2. Đầu họ biểu đồ thêm dòng phân loại chữ hoa nhỏ "Thống kê · 12 tháng" và huy hiệu phạm vi viền ocean có điểm nhấn gradient trang trí (`aria-hidden`) ghi "Theo tài khoản đăng nhập" — giữ nguyên ý phạm vi của câu tóm tắt cũ, đọc bằng chữ.
3. Tổng ngoại trú và tổng nội trú thành hai thẻ số liệu trắng vạch gradient xanh biển trên đỉnh thẻ, vạch trái phân biệt hai đường (ngoại trú nét liền xanh đậm, nội trú nét đứt xanh nhấn — khớp đường vẽ SVG), nhãn kèm kiểu nét bằng chữ, số định dạng vi-VN đều cột lấy từ dữ liệu thật đã tải — không bịa số, không cộng thêm chỉ số mới.
4. Khung biểu đồ và khung bảng tháng thêm viền trên xanh nhấn và bóng ocean nhẹ để phân cấp bề mặt; chú giải thành chip viền ocean nền trắng tối thiểu 44px, ghi rõ "Ngoại trú — nét liền" và "Nội trú — nét đứt" (chữ đi cùng mẫu nét, không chỉ dựa vào màu).
5. Tiếp cận: huy hiệu phạm vi và chip chú giải tối thiểu 44px, thẻ số liệu tối thiểu 44px (họ chỉ đọc, không phần tử tương tác mới; vùng cuộn biểu đồ/bảng giữ nguyên `tabIndex` và vòng tiêu điểm ocean), tương phản chữ/nền đạt AA (≥ 4,5:1, kiểm bằng test), tiếng Việt có dấu đầy đủ, giữ nguyên `aria-label` biểu đồ và chú thích từng tháng.
6. Không đổi API, nghiệp vụ, route, `data-testid`, nhãn truy cập hay payload; không POST mới (component chỉ trình bày dữ liệu trang chủ đã tải, nhánh lỗi/không số liệu giữ nguyên không vẽ số 0 giả). Chỉ trình bày.

## Development / Testing / Review / Publishing

- Development: chỉ sửa `src/components/VisitNumChart.tsx`, cập nhật assertion cũ theo chip chú giải mới: `tests/unit/round13-s2-home-login.test.ts` (nét đứt ocean thay mẫu `border-dashed border-white` cũ) và `tests/unit/dot3390-baseweb-ocean-shell-home.test.ts` (mẫu nét liền/nét đứt trong thẻ và chip chú giải), thêm test `tests/unit/dot-r28-s3-premium.test.ts` và tài liệu này. Không chạm file slice khác, không đụng HO71, không `git stash`.
- Testing: test targeted của slice + các test cũ liên quan họ này (round13-s2, dot3387, dot3390, dot3412, visit-num-dot161) và `tsc --noEmit`. Kết quả và test đỏ sẵn trên nền (nếu có, đối chứng cây sạch) ghi trong báo cáo bàn giao; không build (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean.
- Publishing: commit trên branch riêng, không merge/push.
