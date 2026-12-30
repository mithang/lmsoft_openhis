# Vòng 34 S3 web-base-web — a11y/focus/form: lưới CRUD dùng chung còn disabled gốc

Nền V2.2 `efeccfbee`, nhánh `dot-r34-baseweb-s3-a11y`, worktree
`~/workspace/wt-r34-s3`. Không merge/push, không đụng HO71,
không đụng Shell.tsx và globals.css.

## 1. Planning

Họ disjoint vòng này: lưới CRUD dùng chung `BaseCrudClient`
— mọi danh mục dữ liệu cơ bản dùng chung một lưới/biểu mẫu
này. Vòng 33 S2 đã bỏ disabled gốc ở nút phân trang biên của
năm danh sách chỉ-đọc và để họ CRUD này cho slice sau; vòng
21/23/26 đã gắn nhãn theo dòng và cứu tiêu điểm khi tải
lại/đóng panel, nhưng chính các nút/ô của lưới vẫn dùng
disabled gốc — đây là họ disabled gốc cuối cùng còn lại
trong portal.

Rà WCAG 2.2 AA (2.1.1 bàn phím, 2.4.3 thứ tự tiêu điểm,
2.4.6 tiêu đề/nhãn, 2.4.7 tiêu điểm nhìn thấy, 4.1.2
tên/vai trò/trạng thái, 1.4.3 tương phản, 2.5.8 đích chạm)
tìm được lỗi thật: bấm Tìm kiếm/Tải lại/Thêm mới/Sửa/Xóa/
Lưu… rồi nút tự vô hiệu bằng disabled gốc ngay khi đang giữ
tiêu điểm nên tiêu điểm rơi về body suốt lúc tải/ghi; nút
phân trang biên và nút Sửa bản ghi không được sửa bị loại
khỏi thứ tự Tab nên trình đọc màn hình không nghe được
trạng thái khóa cùng lý do; ô chọn loại từ điển/cấp cha/mã
chọn và ô tích panel liên hệ khóa bằng disabled gốc cũng
mất tiêu điểm khi trạng thái tải đổi; ô mật khẩu tạo-mới
khi sửa disabled nên nhãn "(không đổi khi sửa)" không tới
được bằng Tab.

Senior tự duyệt: chuyển đúng từng điều kiện khóa cũ sang
aria-disabled (điều khiển vẫn nhận tiêu điểm, trạng thái
khóa đọc được tại chỗ), guard đầu handler/ô chọn/ô tích
chặn đúng điều kiện cũ — bấm/Enter/đổi giá trị khi
aria-disabled là no-op, tiêu điểm ở lại; nhãn phân trang
biên nói rõ đã ở trang đầu tiên/cuối cùng kèm ngữ cảnh danh
mục thay vì nêu trang đích không tồn tại; ô mật khẩu
readOnly + aria-disabled giữ mặt nạ `******` và vẫn không
gửi khi sửa như cũ; điểm lùi tiêu điểm Thêm mới/bảng đọc
aria-disabled thay thuộc tính disabled; kiểu khóa dùng chữ
phụ `#476274` trên nền ocean nhạt (5,39:1 trên tint-strong,
6,06:1 trên ocean-bg — đạt AA) thay mờ opacity làm tụt
tương phản; đích chạm ≥44px và focus-visible ocean giữ
nguyên. Không đổi API/nghiệp vụ/data-testid, tiếng Việt có
dấu.

## 2. Review kế hoạch

1 file mã (`BaseCrudClient.tsx`) + test `round34-s3-a11y` +
tài liệu này; cập nhật tương đương chín khóa cũ khóa chuỗi
disabled/nhãn phân trang/điểm lùi tiêu điểm (`round21-s4`,
`round26-s4`, `dot221`, `dot1525`, `dot1533`, `dot1856`,
`dot1938`, `dot1945`, `dot1953`) — cùng điều kiện khóa,
chỉ thêm tiền tố aria-/nhãn biên, không nới điều kiện chặn
nào.

## 3. Development

Như mục 1. Guard đặt tại: nút Tải lại/Tìm kiếm/Xóa lọc
(`loading`), phân trang (biên hoặc `loading`), `openEdit`
(bản ghi không được sửa), `chooseType` (cây loại chưa sẵn
sàng), ô chọn biểu mẫu (cây cấp cha/danh sách mã chưa sẵn
sàng), ô tích + Hủy panel (`checkSaving`), Hủy biểu mẫu
(`saving`); các đường ghi còn lại đã có guard ref đồng bộ
(`savingRef`/`actionBusyRef`/`checkSavingRef`/
`editLoadingRef`) giữ nguyên. `aria-busy` bổ sung cho nút
Tải lại và Lưu liên hệ khi đang chạy.

## 4. Testing

- Test đỏ trước: `round34-s3-a11y` 6/6 đỏ trên nền
  `efeccfbee`.
- Sau sửa: `round34-s3-a11y` + 8/9 khóa cũ đã cập nhật xanh
  (64/65 mục); `dot1953` còn 1 đỏ có sẵn trên nền ở mục
  `FormulationUsageLink`/`identityText` — không thuộc họ
  này, đã đối chiếu `git show HEAD` xác nhận chuỗi khóa cũ
  lệch từ trước, riêng các mục khóa disabled của file đó
  nay xanh với aria-disabled. Thêm `round33-s2-a11y` +
  `round33-s5-diacritics4` xanh (14/14).
- `tsc --noEmit -p tsconfig.json` phạm vi app: xanh.
- Không build/login/POST thật trong slice này.

## 5. Review kết quả

Mọi điều kiện `aria-disabled` bằng đúng điều kiện
`disabled` cũ (đếm đủ số chỗ trong test: loading 4,
writeBusy 5, checkSaving 2…); mọi đường bấm/đổi giá trị đều
qua guard đúng điều kiện; nhãn biên bắt đầu đúng chữ nhìn
thấy ("Trang trước"/"Trang sau") kèm lý do và ngữ cảnh danh
mục; cứu tiêu điểm vòng 21/26 giữ nguyên. Residual trung
thực: chưa kiểm bằng trình đọc màn hình thật
(NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live;
web-checker live của vòng cần xác nhận bằng bàn phím thật:
bấm Tìm kiếm/Lưu tiêu điểm ở lại nút suốt lúc bận, Tab tới
nút phân trang biên và nút Sửa bị khóa nghe trạng thái khóa
+ lý do, Enter tại đó không đổi trang/không mở biểu mẫu và
không mất tiêu điểm, ô chọn/ô tích đang khóa không đổi
được giá trị.

## 6. Publishing

Worker chỉ commit trên nhánh `dot-r34-baseweb-s3-a11y`;
parent verify/merge/push và xóa nhánh sau merge.
