# Vòng 29 slice S2 — premium ocean họ hồ sơ chi tiết người dùng

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r29-baseweb-s2-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `3886acac5`.
- Họ đã nâng premium vòng 13–28 (loại trừ, rà `docs/round13-*` đến `docs/round28-s3-premium.md`): trang chủ/đăng nhập/giới thiệu và khung trang, CRUD dùng chung, dữ liệu cơ bản/thuốc/thu phí (khung trang), quản trị/từ điển (khung trang), hộp thoại/thanh hành động, thẻ tra cứu ứng dụng, tra cứu chỉ đọc nhóm thu phí/chẩn đoán, ủy quyền cơ sở cho ứng dụng, công cụ phụ trợ tỉ lệ BHYT/xuất Excel nhân viên, liên hệ dạng bào chế – cách dùng, panel bác sĩ ngoại trú theo chức vụ, panel dữ liệu khởi tạo phía máy khách, nhóm chi tiết chỉ đọc, biểu đồ số người khám. Theo phân công cũng tránh `Shell` và `doi-mat-khau`.
- Họ được chọn: **hồ sơ chi tiết người dùng trong `src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx`** (trang `/quan-tri/nguoi-dung/[account]`, đang dùng thật, chỉ đọc). Thẻ định danh đã có từ dot-3370 (trước vòng 13) nhưng phần còn lại chưa có slice premium riêng: vòng 18 S3 là khung trang quản trị, vòng 24 S3 là a11y tiêu điểm thử lại. Hiện trạng trước slice: danh sách trường là hàng chia vạch trần trong thẻ trắng một cấp, huy hiệu trạng thái khóa và chip vai trò cao 32px, hai mục vai trò/phiên là tiêu đề trần trên panel phẳng, dòng nguồn là chữ trần, vạch đỉnh thẻ định danh dùng hex cứng `#1283C3`.
- Không chọn `OrgsClient`: đã không còn trang nào dùng (ghi nhận từ vòng 22 S3) — nâng component chết không tạo giá trị trình diễn.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 3.3 (bảng điều khiển quản trị dữ liệu nền kiểu Okta/Azure AD: mã là danh tính, trạng thái là vòng đời, thao tác nguy hiểm nêu rõ đối tượng), mục 5 (token ocean, thẻ trắng viền nhạt, nhãn trạng thái kèm chữ) và mẫu đã duyệt vòng 20–28 (thẻ trắng vạch gradient xanh biển, dòng phân loại + tiêu đề phân cấp, huy hiệu phạm vi/đếm bằng chữ, panel xanh rất nhạt, đỏ chỉ cho lỗi/trạng thái khóa).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` + trắng/`#F4F9FC` qua token `--his-ocean-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber trang trí, đỏ chỉ cho trạng thái khóa/lỗi như cũ; bỏ hex cứng `#1283C3` trong file.
2. Thẻ định danh: vạch đỉnh chuyển sang gradient token, thêm dòng phân loại chữ hoa nhỏ "Quản trị · Hồ sơ người dùng" và huy hiệu phạm vi "Chỉ đọc · Dữ liệu thật" có điểm nhấn gradient trang trí (`aria-hidden`); huy hiệu trạng thái khóa nâng tối thiểu 44px, giữ nguyên chữ trạng thái theo dữ liệu thật (đọc bằng chữ, không chỉ màu), giữ nguyên `ref` tiêu điểm và `tabIndex={-1}` của vòng 24 S3.
3. Danh sách trường thành panel xanh rất nhạt viền ocean, lưới 1 cột trên di động/2 cột từ `sm`, thêm nhãn truy cập "Thông tin hồ sơ người dùng"; mỗi trường thành thẻ nhỏ trắng vạch trái xanh biển tối thiểu 44px, nhãn kèm điểm nhấn trang trí, giá trị đậm đều cột — giữ nguyên 7 trường, thứ tự và câu chữ giá trị, giá trị trắng vẫn hiện "—" tường minh như cũ.
4. Mục vai trò và phiên thành thẻ trắng vạch gradient trên đỉnh thẻ, dòng phân loại "Phân quyền · Chỉ đọc"/"Đăng nhập · Chỉ đọc", tiêu đề phân cấp giữ nguyên `id`/`aria-labelledby`; câu mô tả vai trò nêu đúng mã nguồn hiện tại (chỉ đọc, không gán/bỏ tại đây — không hứa thao tác ở trang khác). Số vai trò thành huy hiệu viền ocean tối thiểu 44px, số định dạng vi-VN đều cột lấy từ dữ liệu thật đã tải, thêm `role="status"`/`aria-live="polite"` như mẫu vòng 25–26 — không bịa số.
5. Chip vai trò nâng tối thiểu 44px, thêm điểm nhấn gradient trang trí, nhãn "Tên (mã)" giữ nguyên; trạng thái lỗi/đang tải/rỗng của vai trò và câu trung thực về phiên thành khung viền đứt ocean tối thiểu 44px, giữ nguyên câu chữ và `data-testid` (không bịa phiên đăng nhập). Dòng nguồn thành chip viền ocean tối thiểu 44px.
6. Tiếp cận: mọi huy hiệu/chip/thẻ trường tối thiểu 44px (bỏ toàn bộ 32px cũ trong file), `focus-visible` vòng ocean rõ giữ nguyên trên thẻ định danh và liên kết quay lại, tương phản chữ/nền đạt AA (≥ 4,5:1, kiểm bằng test), tiếng Việt có dấu đầy đủ.
7. Không đổi API, nghiệp vụ, route, `data-testid`, nhãn truy cập hay payload; không POST mới (hồ sơ chỉ đọc `GET /api/nguoi-dung/[account]` và `GET /api/base?action=Role_GetRoleList` như cũ). Chỉ trình bày.

## Development / Testing / Review / Publishing

- Development: chỉ sửa `src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx`, cập nhật 3 assertion cũ theo trình bày mới (`dot3363` lớp panel trường, `dot3370` đếm vai trò vi-VN, `round19-s2` role trạng thái vai trò), thêm test `tests/unit/dot-r29-s2-premium.test.ts` và tài liệu này. Không chạm `Shell`, `doi-mat-khau`, file slice khác, không đụng HO71, không `git stash`.
- Testing: test targeted của slice + các test cũ liên quan họ này (dot3363, dot3370, dot-r24-s3, dot2025, round19-s2) và `tsc --noEmit`. Kết quả và test đỏ sẵn trên nền (nếu có, đối chứng cây sạch) ghi trong báo cáo bàn giao; không build (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean/đỏ khóa.
- Publishing: commit trên branch riêng, không merge/push.
