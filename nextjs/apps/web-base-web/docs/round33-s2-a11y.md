# Vòng 33 S2 web-base-web — a11y/focus/form: nút phân trang biên còn disabled gốc

Nền V2.2 `da3790666`, nhánh `dot-r33-baseweb-s2-a11y`, worktree
`~/workspace/wt-r33-s2`. Không merge/push, không đụng HO71,
không đụng Shell.tsx và globals.css.

## 1. Planning

Họ disjoint vòng này: nút phân trang biên của năm danh sách
chỉ-đọc — `CatalogClient` (danh mục dùng chung), `UsersClient`
(người dùng), `DiagnoseLookup` (chẩn đoán), `ChargeFeeBrowse`
(nhóm thu phí), `ServerPagedBrowse` (khung duyệt phân trang
máy chủ). Vòng 22 S4/23 S3 đã nêu trang đích trong nhãn và cứu
tiêu điểm về dòng trạng thái khi chuyển tới biên; vòng 25–32
đã bỏ disabled gốc ở các biểu mẫu ghi (tỉ lệ BHYT/xuất Excel,
đổi mật khẩu, ủy quyền cơ sở…), nhưng chính nút phân trang
biên vẫn dùng disabled gốc. Họ CRUD dùng chung
(`BaseCrudClient`) để slice khác, không chạm ở vòng này.

Rà WCAG 2.2 AA (2.1.1 bàn phím, 2.4.3 thứ tự tiêu điểm, 2.4.6
tiêu đề/nhãn, 2.4.7 tiêu điểm nhìn thấy, 4.1.2
tên/vai trò/trạng thái, 1.4.3 tương phản, 2.5.8 đích chạm)
tìm được lỗi thật: ở trang đầu nút "Trang trước" và ở trang
cuối nút "Trang sau" dùng `disabled` gốc nên bị loại khỏi thứ
tự Tab và trình đọc màn hình bỏ qua — người dùng bàn phím
không tới được nút để nghe vì sao không chuyển tiếp được;
nhãn cũ còn nói "tới trang 1" ngay khi đang ở trang 1.

Senior tự duyệt: chuyển đúng điều kiện biên cũ sang
`aria-disabled` (nút vẫn nhận tiêu điểm, trạng thái khóa đọc
được tại chỗ), guard ở đầu handler chặn chuyển trang ngoài
biên (bấm/Enter khi aria-disabled là no-op, tiêu điểm ở lại
nút), nhãn biên nói rõ "đã ở trang đầu tiên/cuối cùng, không
có trang trước/sau" kèm ngữ cảnh danh mục thay vì nêu trang
đích không tồn tại (`browsePageLabel` thêm tham số biên tùy
chọn, nhãn thường giữ nguyên), kiểu `aria-disabled:` mờ +
cursor-not-allowed, cứu tiêu điểm về dòng trạng thái sau khi
chuyển tới biên giữ nguyên như vòng 22/23. Không đổi
API/nghiệp vụ/data-testid/đích chạm ≥44px, tiếng Việt có dấu.

## 2. Review kế hoạch

5 file mã + test `round33-s2-a11y` + tài liệu này; cập nhật
tương đương ba khóa cũ khóa chuỗi nhãn phân trang
(`dot-r22-s4-a11y`, `dot-r23-s3-a11y`, `round19-s2-a11y2`),
không nới điều kiện chặn.

## 3. Development

Như mục 1. Guard đặt trong `gotoPage`/`gotoCatPage` (Catalog,
ServerPaged, ChargeFee) và đầu onClick (Diagnose, Users) đúng
điều kiện biên của từng nút.

## 4. Testing

- Test đỏ trước: `round33-s2-a11y` 4/5 đỏ trên nền
  `da3790666` (nhãn biên, disabled gốc, nhãn ngữ cảnh, guard).
- Sau sửa: `round33-s2-a11y` + `dot-r22-s4-a11y` +
  `dot-r23-s3-a11y` xanh; `round19-s2-a11y2` còn 3 đỏ có sẵn
  trên nền (nút chọn dòng danh mục, nút sắp xếp, vùng trạng
  thái tổng người dùng — không thuộc họ này, đã đối chiếu
  `git show HEAD` xác nhận có trước), riêng mục phân trang
  của file đó nay xanh nhờ khóa nhãn cập nhật tương đương.
- `tsc --noEmit -p tsconfig.json` phạm vi app: xanh.
- Không build/login/POST thật trong slice này.

## 5. Review kết quả

Điều kiện `aria-disabled` bằng đúng điều kiện `disabled` cũ
ở cả mười nút; mọi đường chuyển trang đều qua guard biên;
nhãn biên bắt đầu đúng chữ nhìn thấy ("Trang trước"/"Trang
sau") kèm lý do và ngữ cảnh; cứu tiêu điểm vòng 22/23 giữ
nguyên. Residual trung thực: chưa kiểm bằng trình đọc màn
hình thật (NVDA/VoiceOver/Orca không có trong VM) và chưa
kiểm live; web-checker live của vòng cần xác nhận bằng bàn
phím thật: Tab tới nút biên nghe trạng thái khóa + lý do
biên, Enter tại nút biên không đổi trang và không mất tiêu
điểm, chuyển tới biên tiêu điểm về dòng trạng thái trang.

## 6. Publishing

Worker chỉ commit trên nhánh `dot-r33-baseweb-s2-a11y`;
parent verify/merge/push và xóa nhánh sau merge.
