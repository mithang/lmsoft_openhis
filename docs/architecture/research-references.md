# §10.1 — Nghiên cứu app tương tự trước khi thiết kế

Đã nghiên cứu trước khi chốt design tokens + component mẫu (2026-12-11).
**Chỉ học pattern + flow + chuẩn UX, KHÔNG copy y nguyên thiết kế có bản quyền,
KHÔNG bịa dữ liệu.**

## Nguồn đã đọc

1. Skill `healthcare-emr-patterns` (Health1 Super Speciality Hospitals,
   Dr. Keyur Patel) — encounter 1 trang, sticky patient header, medication
   safety, locked encounter, a11y y tế.
2. So sánh Epic vs Cerner vs Meditech (ResidencyAdvisor) — Epic “cockpit”
   theo provider, Cerner 3-pane (menu trái / dữ liệu giữa / trao đổi phải),
   Meditech nhanh nhưng modal/rigid.
3. Tổng quan nền tảng EHR (Council on Pharmacy Standards) — EHR là kho dữ
   liệu dọc theo bệnh nhân, không phải công cụ giao dịch.
4. Nghiên cứu usability EHR (PMC 2025, s12913-024-12060-2) — search tốt,
   timestamp “new since last review” tốt; quá nhiều click/cuộn, filter mặc
   định xấu, mất ngữ cảnh là điểm trừ.

## Pattern áp dụng vào design system Phase 0

| Pattern | Áp dụng ở đâu |
|---|---|
| Encounter 1 trang + sticky patient header (dị ứng/thuốc đang dùng luôn thấy) | Quy tắc cho portal CIS/EMR ở P1+; app mẫu giữ header phiên + trạng thái luôn thấy |
| An toàn lâm sàng: red flag = alert cố định, KHÔNG toast dismiss được; tương tác thuốc nghiêm trọng BLOCK + yêu cầu lý do override + audit | `AppAlert` (tone danger, `dismissible=false` mặc định); quy tắc cho form thuốc P4 |
| Cockpit / 3-pane: menu — dữ liệu — trao đổi trên 1 màn, giảm mất ngữ cảnh | Layout dashboard portal (P1+): sidebar + content + panel phụ |
| Search + “mới từ lần xem trước” + timestamp kết quả | `AppTable` + BFF phân trang server-side; trang mẫu có tìm kiếm + phân trang |
| Ít click, ít cuộn dọc; filter mặc định phải đúng | DOD từng portal: đo số click cho luồng chính |
| A11y y tế: tương phản >= 4.5:1, touch target 44px, màu luôn kèm text/icon, nhãn screen-reader | `design-tokens` (có unit test tương phản) + `ui-web` |
| Lab/vitals: highlight ngoài khoảng tham chiếu, so sánh giá trị trước, giá trị nguy kịch = alert cố định | Quy tắc component `LabResult`/`Vitals` (P1+) |
| Encounter đã ký thì khóa, sửa sau = addendum liên kết | Quy tắc nghiệp vụ EMR (P4), không phải UI |

## Luồng nghiệp vụ chuẩn (để đối chiếu khi migrate từng portal)

- Khám bệnh: đăng ký → khám → chỉ định → thuốc → viện phí → ra viện.
- Dược: nhập → xuất → tồn → kiểm kê; phát thuốc kiểm tra dị ứng/liều.
- Kho: nhập/xuất/chuyển kho, tồn kho theo lô/hạn dùng.
- Lịch hẹn, dashboard, tìm kiếm/lọc/phân trang, form phức tạp, empty/error/loading.
