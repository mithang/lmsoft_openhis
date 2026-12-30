# Vòng 31 S3 web-base-web — a11y/biểu mẫu: công cụ tỉ lệ BHYT và xuất Excel chưa có biểu mẫu thật, ô nhập tự vô hiệu mất tiêu điểm

Nền V2.2 `585ab8888`, nhánh `dot-r31-baseweb-s3-a11y`, worktree
`~/workspace/wt-r31-s3`. Không merge/push, không đụng HO71,
tránh Shell.tsx, middleware/CSRF, catalog typed, session,
premium, docs matrix.

## 1. Planning

Họ disjoint vòng này: `src/components/BaseDot160Tools.tsx`
(tỉ lệ BHYT theo tính chất + xuất Excel nhân viên). Vòng 25
S4b đã xử nút tự vô hiệu mất tiêu điểm trong tệp này nhưng
chưa chạm ngữ nghĩa biểu mẫu và ô nhập/ô tích; vòng 21–30
đã xử lưới CRUD, phân trang, tab, hộp thoại xác nhận, panel
chọn/cây chọn, nút tải lại/đăng xuất/đăng nhập, biểu mẫu đổi
mật khẩu, trang hệ thống — không trùng. Rà WCAG 2.2 AA
(2.1.1 bàn phím, 2.4.3 thứ tự tiêu điểm, 3.2.2 khi nhập
liệu, 4.1.2 tên/vai trò/trạng thái, 4.1.3 thông báo trạng
thái, 1.4.3 tương phản, 2.5.8 đích chạm) tìm được lỗi thật:

- Hai công cụ không có thẻ `form` nào: nhấn Enter trong ô
  mã/tên hạng mục, ô tỉ lệ trong bảng hay ô từ khóa xuất
  Excel không làm gì cả, người dùng bàn phím buộc phải Tab
  tới nút bấm dù đây là biểu mẫu nhập liệu kinh điển.
- Ô nhập/ô tích dùng `disabled` gốc khi busy: một khi Enter
  kích hoạt được thao tác từ chính ô đang giữ tiêu điểm, ô
  tự vô hiệu sẽ gỡ tiêu điểm về body suốt lúc tải/lưu/xuất
  và kết quả hiện ra mà không ai nhận.
- Trạng thái bận không báo qua `aria-busy`, trình đọc màn
  hình không biết thao tác đang chạy khi nút đang
  `aria-disabled`.

Senior tự duyệt: biểu mẫu thật tách hai ý định — Enter ở ô
mã/tên là Tải tỉ lệ, Enter ở ô tỉ lệ là Lưu (nút Lưu gắn
biểu mẫu sửa bằng thuộc tính `form`, giữ nguyên vị trí/giao
diện; Enter ở ô tỉ lệ tuyệt đối không tải lại làm mất sửa
đổi chưa lưu), Enter ở ô từ khóa là Xuất Excel. Ô
chữ/số/tìm kiếm `readOnly` khi busy thay `disabled` gốc
(tiêu điểm ở lại ô, kết quả `role="status"`/`role="alert"`
vẫn thông báo), ô tích `aria-disabled` + guard `onChange`
đúng điều kiện busy cũ, `aria-busy` trên biểu mẫu và nút
gửi. Không đổi API/nghiệp vụ/nhãn/data-testid, đích chạm
≥44px và tương phản AA giữ nguyên. DOD: test đỏ trước,
targeted xanh, tsc phạm vi xanh, tiếng Việt có dấu.

## 2. Review (kế hoạch)

Phạm vi 1 file mã (`src/components/BaseDot160Tools.tsx`) +
test mới `round31-s3-a11y.test.ts` + tài liệu này + cập nhật
tương đương hai khóa cũ (`round25-s4b-a11y` khóa chuỗi
`onClick` của nút gửi, `dot1966` khóa số `disabled={busy}`
của ô nhập), không nới điều kiện chặn. Không chồng slice
khác vòng 31, không Shell/globals/gói dùng chung.

## 3. Development

- Biểu mẫu tải tỉ lệ bọc lưới mã/tên/nút: `onSubmit` chặn
  mặc định, guard `!busy` rồi `load()`; nút Tải tỉ lệ thành
  nút gửi `aria-disabled`/`aria-busy` theo busy.
- Biểu mẫu sửa tỉ lệ bọc vùng bảng: `onSubmit` guard
  `!saveUnavailable` rồi `save()`; nút Lưu tỉ lệ BHYT là nút
  gửi gắn biểu mẫu này bằng thuộc tính `form` (giữ nguyên vị
  trí cạnh nút Tải), `aria-disabled` theo `saveUnavailable`
  như cũ. Chưa có dòng tỉ lệ thì biểu mẫu sửa chưa hiện và
  nút Lưu vẫn `aria-disabled` như trước.
- Biểu mẫu xuất Excel bọc nhóm cột + lưới từ khóa: `onSubmit`
  guard `!busy` rồi `exportExcel()`; nút Xuất Excel thành
  nút gửi. Nút chọn/bỏ chọn tất cả cột vẫn là nút thường.
- Ô mã, tên, tỉ lệ trong bảng, từ khóa: `readOnly={busy}`
  thay `disabled={busy}`, lớp `read-only:` thay `disabled:`
  tương đương. Ô tích cột xuất và ô ghi từ khóa lọc:
  `aria-disabled={busy}` + guard đầu `onChange`.
- `aria-busy` trên cả ba biểu mẫu và ba nút gửi; guard
  `busyRef` trong `load`/`save`/`exportExcel` giữ nguyên
  làm lớp chặn thứ hai.

## 4. Testing

- Test đỏ trước: `round31-s3-a11y.test.ts` 6 đỏ / 4 xanh trên
  nền chưa sửa.
- Sau sửa: targeted xanh (ghi số thật ở báo cáo commit), kèm
  `round25-s4b-a11y`, `dot1966-baseweb-residual`,
  `dot3359-baseweb-forms-a11y`, tsc phạm vi app. Không build,
  không login, không POST thật. Bốn tệp test cũ
  (`dot-r24-s2-premium`, `dot3375`, `dot3412`, `dot3418`) đỏ
  10 mục ngay trên nền chưa sửa (đã đối chiếu bằng stash),
  không phải do slice này.

## 5. Review (kết quả)

Đối chiếu: Enter đúng ý định từng ô (mã/tên → tải, tỉ lệ →
lưu không tải lại, từ khóa → xuất); tiêu điểm ở lại ô trong
lúc busy thay vì rơi về body; điều kiện chặn bằng đúng điều
kiện cũ (`busy`, `saveUnavailable`, guard `busyRef`); nhãn,
API, đích chạm ≥44px, tương phản AA không đổi (khóa bằng
test); không tabIndex dương; tiếng Việt có dấu.

## 6. Publishing

Worker chỉ commit trên nhánh `dot-r31-baseweb-s3-a11y`, không
merge/push — parent merge/push sau review.

Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
(NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live
trong slice này. Web-checker live của vòng cần xác nhận bằng
bàn phím thật: Enter trong ô mã tải tỉ lệ, Enter trong ô tỉ
lệ lưu (không tải lại), Enter trong ô từ khóa xuất Excel,
tiêu điểm ở lại ô trong lúc busy và kết quả được thông báo.
