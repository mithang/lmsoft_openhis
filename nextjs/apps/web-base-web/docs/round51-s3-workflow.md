# Vòng 51 — slice S3 accessibility web-base-web

- Nền: `1bef334f2` trên `V2.2`, branch
  `dot-r51-baseweb-s3-a11y`, worktree riêng `~/workspace/wt-r51-s3`.
- Phạm vi duy nhất: a11y (focus-visible outline thật, không
  ring-only; aria-label; đích chạm ≥44px; tương phản AA) trong
  `src/components/**` (không `Shell.tsx`, không `globals.css`),
  guard `tests/unit/round51-s3-a11y.test.ts` và tài liệu này.
  Không đổi nghiệp vụ/API/`data-testid`. Không merge/push,
  không build, không đụng HO71 hay khóa dot3390.
- Quy trình bắt buộc đủ sáu bước: Planning → Review →
  Development → Testing → Review → Publishing.

## 1. Planning

Rà toàn bộ 16 tệp `.tsx` trong `src/components` trừ
`Shell.tsx`: phần tử tương tác, `focus-visible`, `aria-label`,
màu chữ/nền, đích chạm, vùng live. Kết quả: viền tiêu điểm
đặc, nhãn và đích chạm ≥44px, chữ mẫu 3 đạt AA đã đạt ở nền;
họ lỗi thật còn lại là `role="alert"` (vùng live assertive)
bọc cả nút/liên kết hành động ở 7 hộp lỗi — AppOrgAuthClient
(lỗi tải ứng dụng, lỗi tải cơ sở, cảnh báo dữ liệu cũ),
BaseCrudClient (banner lỗi kèm nút tải lại), DiagnoseLookup,
OrgsClient, SystemAppsClient (lỗi kèm nút thử tải lại) và
VisitNumChart (hai liên kết hành động nằm trong Mau3Alert
`role="alert"`). Trình đọc màn hình công bố assertive toàn bộ
nội dung hộp kể cả nhãn nút như một thông báo, còn phần tử
tương tác trong vùng alert không được công bố/điều hướng ổn
định như nút/liên kết thường — cùng nguyên tắc vòng 30 S3 đã
sửa cho trang lỗi và vòng 48 S2 đã sửa cho `role="status"` bọc
nút. Kèm theo: dòng đếm AppOrgAuthClient có `role="status"`
lồng trong `role="status"` (công bố trùng), và hai ô tích
BaseDot160Tools là ô tích duy nhất trong components chưa tự
khai viền focus-visible đặc, chỉ dựa viền focus-within của
nhãn.

## 2. Review kế hoạch

Senior tự duyệt: chỉ chuyển `role="alert"` từ hộp chứa xuống
câu chữ lỗi/cảnh báo, nút và liên kết nằm ngoài vùng live
nhưng vẫn trong hộp hiển thị (riêng VisitNumChart hàng liên
kết ra ngay dưới hộp cảnh báo). Không đổi API/nghiệp vụ/
`data-testid`/nhãn/điều hướng; hộp AppOrgAuth giữ
`tabIndex -1` nhận tiêu điểm như cũ, nút giữ đích chạm ≥44px
và viền tiêu điểm đặc `#003087`. Ô tích BaseDot160Tools khai
outline đặc 2px `#003087` lệch ngoài 2px tại chính ô tích
như mọi ô tích khác. Khóa cũ `dot3403` (2 regex) và
`round20-s3` (1 chuỗi) còn khóa nguyên
`data-testid="...-error" role="alert"` trên hộp chứa nút —
ngoài phạm vi slice này, parent cập nhật khóa đó khi hợp
nhất như tiền lệ vòng 50 S3 với dot3390.

## 3. Development

Sửa 7 tệp component: `AppOrgAuthClient.tsx`,
`BaseCrudClient.tsx`, `BaseDot160Tools.tsx`,
`DiagnoseLookup.tsx`, `OrgsClient.tsx`,
`SystemAppsClient.tsx`, `VisitNumChart.tsx`, kèm chú thích
ngắn tại mỗi nơi sửa. Không tệp mã nào khác bị sửa.

## 4. Testing

- Guard mới đỏ trước khi sửa (4 fail / 2 pass), xanh sau:
  `round51-s3-a11y` 6/6 — hộp lỗi giữ `data-testid` nhưng
  không còn `role="alert"` trên hộp chứa nút, câu chữ là vùng
  alert, liên kết biểu đồ nằm ngoài Mau3Alert và giữ
  `min-h-[44px] min-w-[44px]` + outline đặc, không còn
  `role="status"` lồng nhau, mọi ô tích trong components tự
  khai outline đặc, tương phản chữ lỗi/nút đỏ và viền tiêu
  điểm đạt AA/ngưỡng phi văn bản, 0 CJK trong tệp đã sửa.
- Chạy kèm guard a11y vòng 40/42/44/45/46/47/48/49/50: tổng
  10 tệp, 81/81 pass.
- Chạy kèm guard liên quan (`dot3403`, `round14-s3`,
  `round20-s3`, `round20-s4`, `round32-s3`, `round46-s2`):
  53/55 pass; đúng 2 test khóa cũ nêu ở mục 2 fail
  (`dot3403` lỗi hộp role=alert, `round20-s3` trạng thái lỗi),
  chờ parent cập nhật khóa khi hợp nhất. Riêng
  `round35-s4-components-mau3` còn 3 fail bảng màu
  `#e5e9ec` có từ nền (vòng 50 S2), không do slice này.
- `tsc --noEmit` toàn app pass. Không build, không đăng nhập
  thật, không POST thật trong slice này.

## 5. Review kết quả

Đếm lại bằng chính guard: 7 hộp lỗi không còn phần tử tương
tác trong vùng `role="alert"`, dòng đếm ủy quyền còn một
vùng `role="status"`, toàn bộ ô tích trong components có
viền focus-visible đặc tại chính ô tích. Residual trung
thực: chưa kiểm bằng trình đọc màn hình thật hay
forced-colors thật (không có trong VM) và chưa kiểm live —
web-checker live của vòng cần gây lỗi tải (hoặc xem trạng
thái lỗi) xác nhận câu lỗi được công bố, nút thử tải lại tới
được bằng Tab với viền tiêu điểm rõ trên desktop và mobile,
và hàng liên kết biểu đồ dưới hộp cảnh báo không tràn ngang.

## 6. Publishing

Worker chỉ commit trên branch `dot-r51-baseweb-s3-a11y`;
parent verify, cập nhật khóa `dot3403`/`round20-s3`,
merge/push và xóa branch sau hợp nhất. Ma trận mục và số
vòng review báo cáo tách bạch như thường lệ, slice này không
tự nâng mục nào.
