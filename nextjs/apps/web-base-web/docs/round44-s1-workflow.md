# Vòng 44 slice S1 web-base-web — biểu mẫu CRUD dùng chung

Quy trình sáu bước theo lệnh thường trực: Planning → Review →
Development → Testing → Review → Publishing. Phạm vi duy nhất:
`src/components/BaseCrudClient.tsx`, `src/lib/crud-form-state.ts`,
test mới `tests/unit/round44-s1-form.test.ts` và tài liệu này.
Không sửa Shell.tsx, globals.css, phiên đăng nhập hay API route;
không đăng nhập, không build (cổng RAM dành web-checker), worker
không merge/push.

## 1. Planning

Rà biểu mẫu CRUD thật trong `BaseCrudClient` theo các trục được
giao: validation tiếng Việt có dấu, trường bắt buộc, trim,
số/thập phân, khóa liên động ô tích, lỗi máy chủ hiển thị, chống
bấm Lưu hai lần, focus trường lỗi đầu tiên, aria-invalid và
aria-describedby. Kết quả rà phần đã đúng, giữ nguyên: bắt buộc
kiểm sau trim (mật khẩu không trim nhưng toàn khoảng trắng vẫn
bị chặn), số kiểm hữu hạn/không âm/số nguyên/trần Int32/trần
decimal/mất chính xác thập phân, email mới sai định dạng bị chặn
còn email cũ chưa sửa được giữ, lỗi validation gắn theo trường
kèm aria-invalid, aria-describedby và focus về trường lỗi, nút
Lưu khóa đồng bộ bằng `savingRef` trước await nên bấm hai lần
không POST hai lần, lỗi máy chủ hiện ở banner `role="alert"` và
biểu mẫu không đóng, mật khẩu bị xóa khỏi state sau khi lưu lỗi.

Hai lỗi thật còn lại:

1. **Banner lỗi cũ không tắt khi đã sửa trường.** `failField`
   đặt cùng một thông điệp vào lỗi theo trường và banner chung,
   nhưng `updateForm` chỉ xóa lỗi theo trường. Sửa đúng trường
   rồi banner đỏ vẫn báo lỗi cũ tới lần bấm Lưu kế tiếp, người
   dùng không phân biệt được lỗi đã xử lý với lỗi còn tồn.
2. **Trường vẫn sửa được trong lúc đang lưu.** Nút Lưu/Hủy và
   panel ô tích liên hệ đã khóa khi đang ghi, nhưng ô nhập,
   textarea, ô tích và ô chọn của biểu mẫu chính không khóa.
   Gõ thêm trong lúc POST đang chạy thì lưu thành công sẽ đóng
   biểu mẫu và phần vừa gõ mất lặng lẽ vì chưa từng được gửi;
   lưu thất bại thì giá trị trên màn hình lệch giá trị đã gửi.
   Riêng định dạng thập phân khi rời ô còn `setForm` trần, bỏ
   qua cả đường xóa lỗi trường.

Quyết định senior tự duyệt: sửa tại điểm chung duy nhất thay vì
vá từng ô. Thêm helper thuần `clearCrudFieldError` trong
`crud-form-state.ts` (xóa lỗi của trường được sửa, chỉ tắt
banner khi banner đang là đúng thông điệp của trường đó để
không xóa mất lỗi tải danh sách/lỗi máy chủ khác), `updateForm`
dùng helper đó và chặn đổi giá trị khi `savingRef` đang khóa,
định dạng thập phân khi rời ô đi qua `updateForm`, ô nhập/
textarea/ô tích mang `aria-disabled` trong lúc lưu theo đúng
mẫu vòng 34 (không dùng `disabled` gốc để vẫn tới được bằng
Tab và nghe lý do). Không đổi API, payload, nghiệp vụ hay
nhãn hiển thị; mọi thông điệp giữ tiếng Việt có dấu như cũ.

## 2. Review kế hoạch

- Ô chọn trong biểu mẫu giữ nguyên biểu thức `aria-disabled`
  cũ vì test vòng 34 khóa nguyên chuỗi đó và tệp test cũ nằm
  ngoài phạm vi slice; giá trị ô chọn vẫn bị chặn đổi trong
  lúc lưu qua `updateForm`. Đây là residual trình bày nhỏ,
  ghi ở mục Review kết quả.
- Chặn đổi giá trị khi đang lưu không ảnh hưởng đường nội bộ:
  xóa mật khẩu sau lưu lỗi và xóa ô số nguyên dương khi
  validation sai đều `setForm` trực tiếp, không qua
  `updateForm`.
- Helper trả nguyên tham chiếu khi trường được sửa không có
  lỗi, nên gõ phím thường không gây render thừa và không đụng
  banner lỗi máy chủ/tải danh sách.

## 3. Development

- `src/lib/crud-form-state.ts`: thêm `clearCrudFieldError`.
- `src/components/BaseCrudClient.tsx`: `updateForm` chặn khi
  đang lưu và dùng helper; `aria-disabled` lúc lưu cho
  textarea, ô tích, ô nhập; rời ô định dạng thập phân qua
  `updateForm`.
- `tests/unit/round44-s1-form.test.ts`: test phân biệt, đỏ
  trước khi sửa (helper chưa tồn tại, chưa có khóa lưu ở
  trường, banner không tắt), xanh sau khi sửa.

## 4. Testing

Chạy targeted vitest cho test mới cùng các test cũ liên quan
trực tiếp (dot-3351 biểu mẫu, vòng 34 S3 aria-disabled/guard,
dot-1938/1945/1953 khóa ghi) bằng vitest sẵn có, symlink
`node_modules` từ kho chính nếu cần và không commit symlink.
Không build, không đăng nhập, không POST thật trong slice.
Số liệu kết quả ghi trong báo cáo của worker và cập nhật ở
mục Review kết quả sau khi chạy.

## 5. Review kết quả

Test mới đỏ trước khi sửa: 7 đỏ, 1 xanh trên 8 test (helper
chưa tồn tại, chưa có khóa đổi giá trị lúc lưu, chưa có
aria-disabled lúc lưu ở trường). Sau khi sửa: test mới 8/8
xanh; test cũ liên quan trực tiếp dot-3351 (8/8) và vòng 34
S3 (6/6) vẫn xanh. Ba test cũ dot-1938/1945/1953 mỗi tệp đỏ
1 test ghim số lần xuất hiện `formFields(config.fields)` bằng
8 trong khi mã ở nền `46e4dcb29` đã có 9 lần — đỏ sẵn trước
slice này, không do thay đổi của slice (đếm nguyên văn ở nền
và sau sửa đều 9), ghi residual để parent xử lý cùng khóa cũ
ngoài phạm vi. Không chạy typecheck/build trong slice vì
RAM khả dụng thấp và cổng build dành web-checker; vitest đã
biến đổi và chạy thật mã TypeScript/TSX đã sửa.

Residual còn lại: ô chọn chưa báo aria-disabled riêng cho
trạng thái đang lưu (giữ nguyên biểu thức cũ bị khóa bởi test
vòng 34, giá trị vẫn bị chặn đổi qua `updateForm`); chưa kiểm
live bằng trình duyệt thật — web-checker của vòng cần xác
nhận: bấm Lưu rồi gõ ngay vào ô nhập/ô tích thấy giá trị
không đổi và nghe được trạng thái vô hiệu, sửa trường đang
lỗi thấy banner đỏ tắt ngay, lưu lỗi máy chủ vẫn hiện banner
và giữ biểu mẫu.

## 6. Publishing

Worker commit một commit trên nhánh `dot-r44-baseweb-s1-form`,
không merge, không push, không commit `node_modules` hay
`.env.local`. Parent verify, merge và push; web-checker kiểm
live sau khi rebuild qua cổng RAM.
