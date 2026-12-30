# Vòng 26 slice S4 — a11y panel chọn/cây chọn (web-base-web)

- Nền: `8ff05d67d` trên `V2.2`, branch `dot-r26-baseweb-s4-a11y`,
  worktree riêng `~/workspace/wt-r26-s4`. Không merge, không push,
  không đụng cây HO71, không đổi nghiệp vụ/API/route/nhãn hiển thị.
- Chưa kiểm trình đọc màn hình thật: máy ảo không có
  NVDA/VoiceOver; bằng chứng là test khóa hành vi tiêu điểm,
  đích chạm 44px và tương phản tính theo công thức WCAG.

## 1. Planning (kế hoạch)

- Rà họ màn hình dùng `BaseCrudClient` có cây/danh sách chọn
  (loại từ điển ở Quản lý từ điển, cây cấp cha ở Chi tiết cơ sở,
  danh sách chọn theo mã ở Khoản thu phục hồi và các danh mục
  tương tự, panel checkbox liên hệ): các vòng trước đã làm nhãn
  nút theo dòng (vòng 21) và nhãn ủy quyền (vòng 22), chưa làm
  đường khôi phục khi tải lỗi và đóng panel.
- Defect thật tìm được: bốn nút "Tải lại…" tự gỡ khỏi DOM ngay
  khi bấm vì khối lỗi unmount khi trạng thái chuyển sang đang
  tải; đóng panel liên hệ bằng Hủy/Lưu cũng gỡ nút đang giữ
  tiêu điểm. Tiêu điểm bàn phím rơi về đầu trang. Hai nút cùng
  chữ "Tải lại danh sách chọn" không phân biệt được bằng nhãn.
- Mẫu áp dụng: ý định tiêu điểm chờ như vòng 22/24 — ghi ý định
  trước khi tải lại, xong trả về điều khiển đích, lỗi lại trả
  về chính nút tải lại; nhãn nút nêu ngữ cảnh danh mục/trường.

## 2. Review (rà soát kế hoạch)

- Senior tự phê duyệt: chỉ sửa `BaseCrudClient.tsx`, thêm test
  `round26-s4-a11y` và tài liệu này. Không sửa `Shell.tsx`,
  `globals.css`, backend hay hợp đồng API.
- Đích tiêu điểm: cây loại từ điển xong về ô chọn loại (rỗng về
  dòng trạng thái rỗng); cây cấp cha/danh sách chọn xong về
  trường tương ứng nếu biểu mẫu đang mở, không thì nút Thêm mới
  (đang vô hiệu thì vùng bảng); panel liên hệ tải lại xong về
  tiêu đề panel; Hủy panel về nút mở panel; Lưu thành công về
  dòng thông báo; lưu lỗi giữ panel và về tiêu đề panel.
- Tải lần đầu không đặt ý định nên không cướp tiêu điểm.

## 3. Development (thực hiện)

- Thêm ref/ý định chờ cho bốn đường tải lại và panel liên hệ;
  hiệu ứng áp tiêu điểm khi trạng thái tải kết thúc (danh sách
  chọn chờ mọi selector xong, còn lỗi thì về nút tải lại).
- Nhãn truy cập của bốn nút tải lại nêu danh mục, trường đang
  lỗi hoặc loại liên hệ kèm tên bản ghi.
- Mở panel liên hệ lần đầu ghi nút mở; Hủy trả tiêu điểm về nút
  mở còn trong DOM, không còn thì về vùng bảng. Lưu thành công
  đóng panel, tải lại bảng rồi về dòng thông báo thành công.
- Điểm tiêu điểm chương trình (tiêu đề panel, dòng rỗng loại từ
  điển, dòng thông báo) dùng `tabIndex={-1}` và viền
  focus-visible xanh nước biển; nút giữ đích chạm tối thiểu
  44×44px sẵn có.

## 4. Testing (kiểm thử)

- Viết test trước: đỏ 8/11 (3 khẳng định nền API/nhãn/tương
  phản đạt sẵn), sửa xong xanh 11/11.
- Chạy targeted test liên quan (a11y vòng 18–25, cây loại từ
  điển, cây cấp cha, danh sách chọn, CRUD) và `tsc --noEmit`;
  số liệu ghi trong báo cáo slice cho parent. Không chạy
  `next build`, không đăng nhập, không ghi dữ liệu thật.

## 5. Review (rà soát kết quả)

- Đối chiếu từng đường: ý định chỉ đặt khi bấm nút tải lại;
  lỗi lại về nút tải lại vừa hiện; thành công về điều khiển
  đích còn dùng được; nút Thêm mới đang vô hiệu không nhận
  tiêu điểm. Action API và số lần gọi `bffGet`/`bffPost` giữ
  nguyên, khóa bằng test.
- Residual: mở biểu mẫu Thêm mới/Sửa và đóng biểu mẫu vẫn chưa
  chuyển/trả tiêu điểm (họ biểu mẫu CRUD, để vòng sau); trong
  lúc đang tải lại, tiêu điểm tạm ở đầu trang cho tới khi có
  kết quả mới trả về đích; chưa kiểm trình đọc màn hình thật
  như ghi ở đầu tài liệu.

## 6. Publishing (phát hành)

- Worker chỉ commit trên branch `dot-r26-baseweb-s4-a11y`;
  parent kiểm chứng, merge và push. Không tự xóa Web MVC.
