# Vòng 23 slice S2 — premium ocean họ công cụ phụ trợ (tỉ lệ BHYT + xuất Excel nhân viên)

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r23-baseweb-s2-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `V2.2` tại `be58277e9` (PASS live 88/112 theo phân công).
- Họ đã nâng premium vòng 13–22 (loại trừ): trang chủ/đăng nhập/giới thiệu và khung trang (13/15/17/19), CRUD dùng chung và dữ liệu cơ bản/thuốc/thu phí (13/18), quản trị/từ điển (13/18), hộp thoại/thanh hành động (17), thẻ tra cứu ứng dụng (20), tra cứu chỉ đọc nhóm thu phí/chẩn đoán (21), ủy quyền cơ sở cho ứng dụng (22). Theo phân công cũng tránh `AppOrgAuthClient`, `SystemAppsClient`, shell/home/login/cơ sở và trang chứng hậu Đông y của slice khác.
- Họ được chọn: **công cụ phụ trợ trong `src/components/BaseDot160Tools.tsx`** — biểu mẫu "Tỉ lệ BHYT theo tính chất" (trang danh mục thu phí) và "Xuất Excel nhân viên" (trang quản trị người dùng). Đây là họ còn phẳng nhất đang dùng thật mà chưa có slice premium riêng trong vòng 13–22: lần chạm premium gần nhất là dot-3412 (trước vòng 13, đổi token/bảng), vòng 13 S5 chỉ thêm hai nút chọn/bỏ chọn cột xuất, không nâng thẻ/tiêu đề/huy hiệu. Hiện trạng: thẻ trắng trơn không vạch nhấn, tiêu đề một cấp, trạng thái "có thay đổi chưa lưu" và số cột đã chọn là chữ thường, ô tích cột xuất viền trong suốt khi chưa chọn, vùng nhập không phân tầng.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` mục 3.3 (bảng điều khiển quản trị dữ liệu nền kiểu Okta/Azure AD: mã là danh tính, trạng thái hiệu lực là vòng đời, thao tác nguy hiểm nêu rõ đối tượng), mục 5 (token ocean, thẻ trắng viền nhạt, nhãn trạng thái kèm chữ), mục 6.5 (giá/tỉ lệ thu phí số đều cột kèm đơn vị) và mẫu đã duyệt vòng 20–22 S3 (thẻ trắng vạch gradient xanh biển, chip mã, huy hiệu trạng thái bằng chữ, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển `#073B5C`/`#0A4D73`/`#0A5C8C`/`#1283C3` + trắng sạch qua token `--his-ocean-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber trang trí, đỏ chỉ cho lỗi.
2. Cả hai thẻ: vạch gradient xanh biển trên đỉnh thẻ, dòng phân loại chữ hoa nhỏ (eyebrow) + tiêu đề đậm phân cấp + huy hiệu phạm vi ở góc phải ("BHYT · Theo tính chất", "Excel · Dữ liệu nhân viên"), mô tả giữ nguyên câu chữ nghiệp vụ.
3. Tỉ lệ BHYT: vùng nhập mã/tên/hành động thành panel xanh rất nhạt viền ocean; huy hiệu trạng thái bằng chữ theo dữ liệu thật đã tải ("Đã tải mã … · N dòng tỉ lệ", chỉ hiện khi mã ô nhập còn khớp mã đã tải — không mạo danh dữ liệu của mã khác); "Có thay đổi chưa lưu" thành huy hiệu vạch trái; ô số trong bảng căn phải, chữ số đều cột (`tabular-nums`); tên tính chất đậm xanh biển sâu.
4. Xuất Excel: số cột đã chọn thành huy hiệu vạch trái (giữ nguyên câu đếm và `aria-live`); ô tích cột thành chip viền ocean, đã chọn thì nền xanh nhạt + viền đậm + chữ đậm (trạng thái đọc bằng chữ và dấu tích, không chỉ màu); vùng từ khóa/lọc/nút xuất thành panel xanh rất nhạt như thẻ BHYT để hai công cụ cùng một họ thị giác.
5. Thông báo lỗi/thành công dùng chung: vạch trái nhấn, lỗi đỏ nhạt/chữ đỏ đậm, thành công nền xanh nhạt/chữ xanh biển — luôn kèm chữ, không chỉ màu.
6. Tiếp cận: mọi vùng bấm giữ tối thiểu 44px, `focus-visible` vòng ocean rõ, tương phản chữ/nền đạt AA (≥ 4.5:1, kiểm bằng test), tiếng Việt có dấu đầy đủ.
7. Không đổi API, nghiệp vụ, route, `data-testid`, nhãn truy cập hay payload; không POST mới (giữ đúng ba action ghi cũ: lưu tỉ lệ BHYT, xuất Excel — đọc tỉ lệ là GET). Chỉ trình bày.

## Development / Testing / Review / Publishing

- Development: chỉ sửa `src/components/BaseDot160Tools.tsx`, thêm test `tests/unit/dot-r23-s2-premium.test.ts` và tài liệu này. Không chạm file slice khác, không đụng HO71, không `git stash`.
- Testing: test targeted của slice + các test cũ liên quan họ này (dot3351/dot3359/round13-s5/dot3412) và `tsc --noEmit`. Kết quả ghi trong báo cáo bàn giao; không build (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean/đỏ lỗi.
- Publishing: commit trên branch riêng, không merge/push.
