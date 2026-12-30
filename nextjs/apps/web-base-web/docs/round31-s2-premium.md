# Vòng 31 slice S2 — premium ocean họ đầu trang quản lý từ điển

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r31-baseweb-s2-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `585ab8888`, worktree riêng `~/workspace/wt-r31-s2`.
- Họ đã nâng premium vòng 13–30 (loại trừ, rà `docs/round13-*` đến `docs/round30-s2-premium.md`): trang chủ/đăng nhập/giới thiệu và khung trang, CRUD dùng chung, dữ liệu cơ bản/thuốc/thu phí (khung trang), quản trị/từ điển (khung trang vòng 13 S5), hộp thoại/thanh hành động, thẻ tra cứu ứng dụng, tra cứu chỉ đọc nhóm thu phí/chẩn đoán, ủy quyền cơ sở cho ứng dụng, công cụ phụ trợ tỉ lệ BHYT/xuất Excel nhân viên, liên hệ dạng bào chế – cách dùng, panel bác sĩ ngoại trú theo chức vụ, panel dữ liệu khởi tạo phía máy khách, nhóm chi tiết chỉ đọc, biểu đồ số người khám, hồ sơ chi tiết người dùng, danh sách người dùng. Theo phân công cũng tránh S1/S3 vòng 31, đổi mật khẩu, `Shell`, CSRF, catalog, session và docs matrix.
- Họ được chọn: **đầu trang quản lý từ điển và thẻ xem từ điển dùng chung trong `src/app/tu-dien/page.tsx`** (trang `/tu-dien`, đang dùng thật). Khung trang vòng 13 S5 chỉ đưa hero/thẻ vào token ocean; họ này chưa có slice premium riêng: vòng 26 S3 chỉ nâng panel dữ liệu khởi tạo phía máy khách ở cuối trang, vòng 15/16/20 là logic từ điển. Hiện trạng trước slice: hero một cấp tiêu đề, eyebrow chữ thường giãn hẹp, ba chip điểm chính cao 32px không điểm nhấn; thẻ xem từ điển dùng chung viền trên hex cứng `#1283C3`, huy hiệu "Dữ liệu dùng chung" cao 32px một cấp, không vạch gradient, không huy hiệu phạm vi, liên kết mở từ điển không mũi tên phân cấp.
- Không chọn `OrgsClient`/`TopOrgsClient` chết hoặc chỉ bọc CRUD dùng chung: nâng component không có bề mặt trình diễn riêng không tạo giá trị.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 4.8 (trung thực dữ liệu: phần đọc chỉ đọc, phần ghi tách rõ, không hiện số giả), mục 5 (token ocean, thẻ trắng viền nhạt, nhãn phạm vi kèm chữ) và mẫu đã duyệt vòng 20–30 (hero xanh biển, vạch gradient xanh biển, dòng phân loại chữ hoa + tiêu đề phân cấp, huy hiệu phạm vi bằng chữ, chip tối thiểu 44px, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` + trắng/`#F4F9FC` qua token `--his-ocean-*`/`--his-gradient-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber trang trí, bỏ hex cứng `#1283C3` trong file.
2. Hero thành họ premium như trang người dùng: vạch gradient đáy hero, eyebrow chữ hoa `text-sm` giãn rộng màu nhóm thanh bên (giữ quyết định vòng 18 S3: phạm vi quản trị/từ điển không `text-xs`, không vòng tròn trang trí), tiêu đề đậm phân cấp `sm:text-3xl`, đoạn giới thiệu giữ nguyên câu chữ và cỡ chữ.
3. Ba chip điểm chính nâng tối thiểu 44px, thêm điểm nhấn gradient trang trí (`aria-hidden`), giữ nguyên chữ và `aria-label="Điểm chính"`.
4. Thẻ xem từ điển dùng chung: bỏ viền trên hex cứng, thêm vạch gradient đỉnh thẻ, hàng huy hiệu gồm "Dữ liệu dùng chung" và huy hiệu phạm vi "Dữ liệu thật · Chỉ đọc" (đúng bản chất phần đọc, không bịa số), cả hai tối thiểu 44px kèm điểm nhấn trang trí; tiêu đề/mô tả giữ nguyên, `data-testid`, `aria-labelledby`, `aria-describedby` giữ nguyên.
5. Liên kết "Mở từ điển dùng chung" giữ nguyên đích `SYS_ITEMS_HREF`, nhãn và vòng tiêu điểm ocean; thêm mũi tên trang trí `aria-hidden` và khoảng đệm phân cấp, tối thiểu 44px như cũ.
6. Tiếp cận: mọi chip/huy hiệu/liên kết tối thiểu 44px (bỏ toàn bộ 32px cũ trong file), `focus-visible` vòng ocean rõ giữ nguyên, tương phản chữ/nền đạt AA (≥ 4,5:1, kiểm bằng test), tiếng Việt có dấu đầy đủ.
7. Không đổi API, nghiệp vụ, route, `data-testid`, nhãn truy cập hay cấu hình `BaseCrudClient`/`ClientsDataPanel`/`PremiumGuideStrip` phía dưới. Chỉ trình bày phần đầu trang.

## Development / Testing / Review / Publishing

- Development: chỉ sửa `src/app/tu-dien/page.tsx`, thêm test `tests/unit/dot-r31-s2-premium.test.ts` và tài liệu này; cập nhật assertion cũ nếu trình bày mới làm lệch (ghi rõ trong báo cáo bàn giao). Không chạm `Shell`, đổi mật khẩu, CSRF, catalog, session, docs matrix, file slice khác, không đụng HO71, không `git stash`.
- Testing: test targeted của slice + các test cũ liên quan họ từ điển và `tsc --noEmit`. Kết quả và test đỏ sẵn trên nền (nếu có, đối chứng cây sạch) ghi trong báo cáo bàn giao; không `next build` (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean.
- Publishing: commit trên branch riêng, không merge/push.
