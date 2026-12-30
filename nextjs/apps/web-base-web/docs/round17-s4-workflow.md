# Vòng 17 slice S4 — Premium ocean cho khung trang, trang chủ, đăng nhập, bảng và biểu mẫu dùng chung (web-base-web)

- **Nền:** `38451034c`, nhánh `dot-r17-baseweb-s4-premium`, cây làm việc
  riêng `~/workspace/wt-r17-s4-premium` (thay slice S4 vòng 16 bị chặn,
  không dùng cây làm việc cũ của vòng 16).
- **Phạm vi duy nhất:** `src/app/globals.css` và thành phần dùng chung
  của cổng `nextjs/apps/web-base-web` (khung trang, trang chủ, đăng
  nhập, bảng và biểu mẫu dùng chung, hộp thoại xác nhận dùng chung);
  kiểm thử mới `tests/unit/dot-r17-s4-premium-ocean.test.ts`; tài liệu
  này. Không đổi nghiệp vụ, không đổi giao diện lập trình, không đăng
  nhập trực tiếp, không dựng bản nặng, không hợp nhất, không đẩy mã,
  không đụng HO71.

## 1. Planning (lập kế hoạch)

Nghiên cứu mẫu hệ thống thông tin bệnh viện và hồ sơ bệnh án điện tử
tương tự đã ghi trong `docs/ux-redesign-senior-approve.md` và các lớp
premium vòng trước: khung điều hướng cố định xanh biển đậm, thẻ trắng
trên nền xanh rất nhạt, một hành động chính nổi bật, lưới dữ liệu dày
có đầu bảng đậm, trạng thái luôn kèm chữ chứ không chỉ dựa vào màu,
hộp thoại xác nhận phân biệt rõ thao tác phá hủy, điện thoại có thanh
điều hướng nhanh cố định và bảng cuộn ngang trong khung chứa.

Bảng màu giữ nguyên xanh biển và trắng sạch nghiêm túc: xanh biển đậm
`#073B5C`, xanh biển tiêu đề `#0A4D73`, xanh biển chính `#0A5C8C`,
xanh biển sáng `#1283C3` chỉ làm vạch trang trí, viền và vòng tiêu
điểm thành phần giao diện — không làm chữ nhỏ vì trắng trên `#1283C3`
chỉ đạt 4,15:1. Nền trắng và `#F4F9FC`, chữ `#102A3C`, chữ phụ
`#476274`. Tương phản đã đo: trắng trên `#073B5C` 11,74:1, trên
`#0A4D73` 9,04:1, trên `#0A5C8C` 7,19:1; `#476274` trên trắng
6,43:1; đỏ phá hủy `#B91C1C` trên nền `#FEF2F2` 5,91:1; xanh biển
tiêu đề trên nền tint `#EDF5FA` 8,20:1 — đều đạt AA cho chữ thường.

Hiện trạng đo trên nền `38451034c`: khung trang, trang chủ và đăng
nhập đã premium ocean từ các vòng trước, nhưng còn năm khoảng trống
nhìn thấy được và đo được:

1. Hộp thoại xác nhận dùng chung chưa có huy hiệu mức độ kèm chữ;
   người dùng phải đọc hết tiêu đề mới biết đây là thao tác phá hủy
   hay xác nhận thường, nền mờ chưa có lớp làm mờ hậu cảnh.
2. Thanh hành động của biểu mẫu dùng chung dính ở đáy với độ lệch
   bằng không; trên điện thoại thanh điều hướng nhanh cố định cao
   56px cộng vùng an toàn che mất nút Lưu và Hủy khi cuộn biểu mẫu
   dài.
3. Bảng dùng chung trên điện thoại cuộn ngang trong khung nhưng không
   có gợi ý nhìn thấy được; người dùng dễ tưởng bảng bị cắt mất cột.
4. Gợi ý dưới hai ô đăng nhập đã hiển thị nhưng chưa nối vào
   `aria-describedby`, trình đọc màn hình chỉ nghe gợi ý khi duyệt
   tới, không nghe cùng lúc với nhãn ô nhập.
5. Nhóm trường `fieldset` và `legend`, nút chọn tệp và tiêu đề bảng
   hiển thị chưa có lớp trình bày ocean đồng nhất với phần còn lại.

Tiêu chí hoàn thành đo được: hộp thoại có huy hiệu mức độ kèm chữ và
biểu tượng trang trí, nền mờ làm mờ hậu cảnh, chuyển động xuất hiện
tắt theo tùy chọn giảm chuyển động; thanh hành động biểu mẫu trên
điện thoại nằm trên thanh điều hướng nhanh, máy tính vẫn dính đáy;
bảng dùng chung có gợi ý vuốt ngang chỉ hiện trên điện thoại hẹp;
gợi ý đăng nhập nối vào `aria-describedby` cùng lỗi khi có lỗi; nhóm
trường, nút chọn tệp và tiêu đề bảng theo tông ocean; mọi cặp chữ và
nền mới đạt AA tối thiểu 4,5:1; điện thoại không tràn ngang; kiểm thử
mới và kiểm thử liên quan xanh; kiểm tra kiểu toàn ứng dụng thoát 0.

## 2. Review (rà soát kế hoạch — senior tự phê duyệt)

Quyết định của senior, tự phê duyệt và ghi tại đây:

1. **Chỉ nâng trình bày và khả năng tiếp cận.** Không thêm nút, ô tìm
   kiếm hay chức năng giả; không đổi menu, đường dẫn, logic phiên,
   đăng nhập, dữ liệu hay lời gọi hệ thống gốc. Huy hiệu hộp thoại chỉ
   diễn đạt lại đúng cờ phá hủy sẵn có thành chữ.
2. **Trạng thái đọc thành chữ.** Huy hiệu ghi rõ “Thao tác phá hủy —
   cần xác nhận” hoặc “Cần xác nhận trước khi tiếp tục”, biểu tượng
   chỉ trang trí và ẩn khỏi trình đọc màn hình, đúng nguyên tắc chữ
   đi cùng màu của hồ sơ thiết kế.
3. **Thanh hành động không bị che.** Trên bề rộng dưới 1024px thanh
   hành động biểu mẫu lệch lên trên thanh điều hướng nhanh đúng chiều
   cao của thanh đó cộng vùng an toàn thiết bị; từ 1024px trở lên giữ
   dính đáy như cũ vì không còn thanh điều hướng nhanh.
4. **Gợi ý vuốt ngang chỉ trên điện thoại hẹp.** Từ 640px trở lên gợi
   ý ẩn hẳn vì bảng thường vừa khung; gợi ý là chữ thật, không phải
   biểu tượng đơn độc, và không thay đổi vùng cuộn hay dữ liệu bảng.
5. **Tiếng Việt có dấu đầy đủ** cho mọi chuỗi hiển thị mới; tên riêng
   “Viet HIS”, “Base Web” và mã kỹ thuật trong chú thích giữ nguyên.

## 3. Development (phát triển)

- `src/app/globals.css`: lớp vòng 17 ở cuối tệp — huy hiệu và nền mờ
  hộp thoại, thanh hành động biểu mẫu tránh thanh điều hướng nhanh,
  gợi ý vuốt ngang bảng, nhóm trường và chú thích nhóm, nút chọn tệp,
  tiêu đề bảng hiển thị, liên kết truy cập nhanh trang chủ nổi bóng
  khi di chuột; kèm điện thoại hẹp, giảm chuyển động, tương phản
  cưỡng bức và in ấn (hộp thoại và gợi ý không in).
- `src/components/OceanConfirmDialog.tsx`: huy hiệu mức độ kèm chữ và
  biểu tượng trang trí theo cờ phá hủy sẵn có, lớp nền mờ và thẻ hộp
  thoại của lớp vòng 17; giữ nguyên bẫy tiêu điểm, phím Esc, bấm nền
  để hủy và trả tiêu điểm về nút đã mở.
- `src/components/BaseCrudClient.tsx`: gợi ý vuốt ngang trên điện
  thoại trước vùng bảng và lớp thanh hành động cho thanh nút dính
  đáy của biểu mẫu; không đổi logic tải, lưu, xóa hay phân trang.
- `src/components/ServerPagedBrowse.tsx`: cùng gợi ý vuốt ngang trên
  điện thoại trước bảng phân trang phía máy chủ; không đổi điều kiện
  tìm, phân trang hay liên kết chi tiết.
- `src/components/LoginForm.tsx`: nối gợi ý dưới ô nhập vào
  `aria-describedby` cùng mã lỗi khi có lỗi; không đổi logic đăng
  nhập, khóa gửi lặp hay đích chuyển hướng an toàn.
- Khung trang và trang chủ giữ nguyên cấu trúc đã đạt chuẩn; chỉ nhận
  lớp trình bày bổ sung trong `globals.css` như ghi ở trên.

## 4. Testing (kiểm thử)

Kiểm thử mới `tests/unit/dot-r17-s4-premium-ocean.test.ts` khóa: bảng
màu ocean và tương phản AA tính trực tiếp từ mã màu, huy hiệu mức độ
hộp thoại kèm chữ, thanh hành động tránh thanh điều hướng nhanh trên
điện thoại, gợi ý vuốt ngang chỉ hiện trên điện thoại hẹp, gợi ý đăng
nhập nối `aria-describedby`, cân bằng ngoặc của `globals.css`, lớp
điện thoại hẹp, giảm chuyển động, tương phản cưỡng bức và in ấn, không
ký tự CJK trong phạm vi. Chạy kiểm thử mới cùng kiểm thử liên quan
khung trang, trang chủ, đăng nhập, hộp thoại và bảng biểu mẫu của các
vòng trước, và kiểm tra kiểu toàn ứng dụng. Không dựng bản nặng, không
đăng nhập trực tiếp theo đúng phạm vi được giao; kiểm chứng trực tiếp
trên web thật thuộc về người kiểm tra web sau khi hợp nhất.

## 5. Review (rà soát sau kiểm thử)

Kết quả chạy thật trên cây làm việc này: kiểm thử mới vòng 17 S4
10/10 xanh; đợt kiểm thử liên quan 12 tệp (kiểm thử mới, vòng 15 S5,
dot-3344, dot-3357, dot-3358, dot-3359, dot-3365, dot-3379, dot-3391,
dot-3396, dot-3410, vòng 13 S6) 107/107 xanh; kiểm tra kiểu toàn ứng
dụng thoát 0. Một kiểm thử vòng trước quét chuỗi màu xám trong khối
bảng và biểu mẫu nên hiệu ứng xuất hiện hộp thoại dùng phóng nhẹ và
liên kết truy cập nhanh dùng bóng đổ thay dịch chuyển dọc, tránh
chuỗi con bị quét nhầm mà vẫn giữ cảm giác nổi. Quét phạm vi: 0 ký
tự CJK, chuỗi hiển thị mới có dấu đầy đủ. Chưa dựng bản nặng, chưa
đăng nhập trực tiếp và chưa chụp ảnh theo đúng phạm vi được giao;
bằng chứng trực tiếp trên web thật (máy tính và điện thoại 390px)
thuộc về người kiểm tra web sau khi parent hợp nhất, slice không tự
nâng kết quả trực tiếp nào.

## 6. Publishing (phát hành)

Commit cục bộ trên nhánh `dot-r17-baseweb-s4-premium` cho parent kiểm
chứng, hợp nhất và đẩy mã. Slice không tự hợp nhất, không đẩy mã,
không xóa Web MVC.
