# Vòng 43 S2 web-base-web — khung Shell mẫu 3

Phạm vi được giao: chỉ `src/components/Shell.tsx`,
`tests/unit/round43-s2-shell.test.ts` và tài liệu này. Không sửa
`page.tsx`, `globals.css`, không chạm HO71, không merge/push.

## 1. Planning

Rà soát khung trang theo mẫu 3 người dùng đã chọn: thanh trên xanh
biển đậm phẳng, menu ngang không thanh bên, nội dung full màn
hình, nền trắng nghiêm túc, điện thoại không tràn ngang, nhãn
tiếng Việt có dấu, trạng thái đang xem và vòng tiêu điểm rõ.

## 2. Review (trước khi sửa)

- Thanh trên `#003087` phẳng một màu, menu ngang trắng dính khi
  cuộn, không thanh bên, nội dung chính không `max-width`/`mx-auto`
  gom giữa — đúng mẫu 3, giữ nguyên.
- Danh mục thả xuống đã có lật neo khi tràn mép phải, đóng khi bấm
  ngoài/nhấn Escape/qua ngưỡng máy tính–điện thoại, chặn cuộn lan
  (vòng 36/40) — không thấy defect mới ở phần này.
- Defect thật: trang đổi mật khẩu (`/doi-mat-khau`) dùng Shell
  nhưng cố ý không nằm trong menu tĩnh. Đường dẫn phân cấp vì vậy
  chỉ còn liên kết Trang chủ, không có mục hiện tại; chân trang
  ghi sai "Đang xem: Trang chủ". Mọi route ngoài menu đều bị gán
  thành Trang chủ ở chân trang.
- Danh mục điện thoại khi đóng chỉ ghi "Danh mục điều hướng" kèm
  số mục, không cho biết mục đang xem như nhóm đang chọn trên máy
  tính (gạch chân xanh đậm), nên trạng thái đang xem trên điện
  thoại chưa rõ.

## 3. Development

- Thêm `shellAccountPageCrumb`: riêng trang đổi mật khẩu có nhóm
  "Tài khoản", mục "Đổi mật khẩu" cho đường dẫn phân cấp.
- Gộp mục hiện tại thành `crumb` (mục menu tĩnh, hoặc mục tài
  khoản) và `currentPageLabel`: trang chủ ghi "Trang chủ", route
  lạ ghi "Trang hiện tại" thay vì gán sai thành Trang chủ.
- Nút mở danh mục điện thoại hiện thêm dòng "Đang xem: …" chữ
  xanh biển đậm, nhãn dài xuống dòng trong khung co giãn
  (`min-w-0 flex-1`, `break-words`) nên không tràn ngang.
- Không đổi menu, chức năng, phiên, đăng xuất, đổi mật khẩu hay
  bất kỳ màu/bố cục mẫu 3 nào khác.

## 4. Testing

Kiểm tra đích danh `tests/unit/round43-s2-shell.test.ts`: hàm mục
tài khoản đúng/sai route, đường dẫn phân cấp và chân trang dùng
mục đã gộp, danh mục điện thoại hiện mục đang xem không tràn
ngang, mẫu 3 giữ nguyên (không thanh bên/gradient/gom giữa),
trạng thái đang xem/vòng tiêu điểm và dấu tiếng Việt. Kết quả ghi
ở báo cáo vòng; kiểm tra trực tiếp trên web thật do web-checker
của vòng đảm nhiệm.

## 5. Review (sau khi sửa)

- Chỉ ba tệp trong phạm vi thay đổi; không đụng trang nghiệp vụ
  hay CSS toàn cục.
- Nhãn mới đều có dấu đầy đủ: "Tài khoản", "Đổi mật khẩu",
  "Trang hiện tại", "Đang xem".
- Còn lại: kiểm tra trực tiếp desktop/điện thoại sau khi parent
  merge và dựng lại; route lạ trong Shell (nếu có) nay ghi trung
  tính "Trang hiện tại" thay vì tên trang cụ thể.

## 6. Publishing

Commit trên branch riêng `dot-r43-baseweb-s2-shell` từ nền
`a3111ee05`, không merge/push — parent kiểm chứng, merge và đẩy.
