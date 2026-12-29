# Rà soát kịch bản demo tối 30/12/2026 khớp trang thật hiện tại (dot-3107)

Tài liệu này rà lại kịch bản tập dượt dot-3101 và dot-3093 trên nền
V2.2 `4f1ae90da`, chỉ dành cho portal đầu tiên `web-base-hosp`.
Kết luận rà soát: mười sáu tuyến trong kịch bản vẫn khớp trang thật
hiện tại, lời thoại tiếng Việt có dấu giữ nguyên, sổ ZZFAKE từng
chặng giữ nguyên, hỏi đáp residual giữ nguyên; không sửa lời thoại,
chỉ thêm tài liệu rà soát này và một khóa kiểm thử để kịch bản không
lệch khỏi trang thật khi mã nguồn đổi tiếp.

Trạng thái trung thực không đổi theo chốt GO/NO-GO dot-3106: bảng
rà soát đạt 461/461 mục; sổ pilot đạt 99 vòng PASS, 1 vòng PASS* còn
tồn đọng phía nhà cung cấp ở vòng 11 và 0 vòng FAIL, viết gọn là
99+1+0, chưa đạt 100/100 sạch vì vòng PASS* không phải vòng PASS
sạch. Buổi giới thiệu tối 30/12/2026 chưa phải nghiệm thu vận hành
thật tại bệnh viện, chưa phải go-live.

Quy trình sáu bước của slice này: Planning là đối chiếu kịch bản
dot-3101 và dot-3093 với chốt dot-3106 trên nền mới; Review là senior
tự phê duyệt giữ nguyên mười sáu tuyến, sáu chặng và quy ước ZZFAKE,
bác mọi câu nâng khống; Development là chỉ thêm tài liệu rà soát này
và một khóa kiểm thử; Testing là chạy khóa kiểm thử đích danh, không
dựng bản mới, không đăng nhập, không gửi dữ liệu, không chạm môi
trường trình diễn; Review lại là đối chiếu từng tuyến với trang thật
và nhãn điều hướng thật, rà tiếng Việt có dấu và residual; Publishing
là commit trên nhánh riêng chờ parent, không hợp nhất, không đẩy lên,
không qua portal khác.

## Bảng đối chiếu tuyến, trang thật và nhãn điều hướng

Mỗi tuyến dưới đây có trang thật trong mã nguồn hiện tại, tiêu đề
trang tiếng Việt có dấu và nhãn điều hướng khớp lời thoại của chặng
tương ứng. Tuyến đăng nhập đứng ngoài điều hướng sau đăng nhập nên
không có nhãn menu; mười lăm tuyến còn lại đều có nhãn điều hướng
chuẩn có dấu.

| Tuyến | Tiêu đề trang thật | Nhãn điều hướng | Chặng | Ảnh dự phòng |
|---|---|---|---|---|
| `/login` | Đăng nhập | Không có nhãn menu | Chặng 1 | `01-dang-nhap` |
| `/` | Trang tổng quan | Trang chủ | Chặng 1 và Chặng 6 | `02-tong-quan` |
| `/gioi-thieu` | Giới thiệu nền tảng | Giới thiệu nền tảng | Chặng 1 | `03-gioi-thieu` |
| `/to-chuc` | Quản lý tổ chức | Quản lý tổ chức | Chặng 2 | `04-to-chuc` |
| `/to-chuc/khoa-phong` | Khoa / Phòng | Khoa / Phòng | Chặng 2 | `05-khoa-phong` |
| `/to-chuc/nhan-vien` | Nhân viên | Nhân viên | Chặng 2 | `06-nhan-vien` |
| `/to-chuc/nguoi-dung` | Người dùng hệ thống | Người dùng hệ thống | Chặng 2 | `07-nguoi-dung` |
| `/to-chuc/vai-tro` | Vai trò | Vai trò | Chặng 2 | `08-vai-tro` |
| `/to-chuc/phan-quyen` | Phân quyền vai trò | Phân quyền vai trò | Chặng 2 | `09-phan-quyen` |
| `/to-chuc/menu` | Menu chức năng | Menu chức năng | Chặng 2 | `10-menu` |
| `/du-lieu-co-ban/thuoc` | Thuốc (danh mục) | Thuốc (danh mục) | Chặng 3 | `11-thuoc` |
| `/du-lieu-co-ban/chan-doan` | Danh mục chẩn đoán | Danh mục chẩn đoán | Chặng 3 | `12-chan-doan` |
| `/thanh-toan/hang-muc-phi` | Hạng mục phí | Hạng mục phí | Chặng 4 | `13-hang-muc-phi` |
| `/thanh-toan/giuong-benh` | Giường bệnh | Giường bệnh | Chặng 4 | `14-giuong-benh` |
| `/thong-bao` | Thông báo hệ thống | Thông báo hệ thống | Chặng 5 | `15-thong-bao` |
| `/he-thong/tu-van` | Hội chẩn / Tư vấn | Hội chẩn / Tư vấn | Chặng 5 | `16-hoi-chan` |

Điểm cần nói đúng khi tập dượt: trang chủ có tiêu đề trang là
“Trang tổng quan” còn nhãn điều hướng là “Trang chủ”; lời thoại chặng
một và chặng sáu gọi cả hai cách đều khớp màn hình, không sửa kịch
bản. Mười sáu slug ảnh dự phòng nhân hai kích thước máy tính
1440×900 và điện thoại 390×844 thành ba mươi hai ảnh dự phòng, giữ
nguyên thứ tự chặng.

## Lời thoại, ZZFAKE từng chặng và residual sau rà soát

- Sáu chặng giữ nguyên mốc phút và lời thoại đọc nguyên văn trong
  kịch bản dot-3101; mỗi chặng vẫn đủ lời thoại, dòng ZZFAKE phải nói
  rõ và đường lui khi lỗi. Rà soát này không thêm tuyến mới, không
  thêm hứa hẹn ngoài phạm vi portal đầu tiên.
- ZZFAKE từng chặng giữ nguyên: chặng một không có dòng ZZFAKE và nói
  trước quy ước; chặng hai nói rõ `ZZFAKE137`, `ZZFAKE_TOP`, khoa/phòng
  mã `ZZFAKE`, `ZZFAKE169A/B`, `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` và
  `ZZFAKE3036_DEMO` nếu đã seed, màn menu không có dòng ZZFAKE; chặng
  ba không có dòng ZZFAKE ở thuốc và chẩn đoán; chặng bốn không có
  dòng ZZFAKE ở hạng mục phí và giường bệnh; chặng năm thông báo không
  có dòng ZZFAKE, hội chẩn có `ZZFAKE169A/B` ở khoa `KS01` và
  `ZZFAKE139`; chặng sáu không có dòng ZZFAKE mới và nhắc lại kế hoạch
  dọn sạch đếm về không trước go-live. Dòng nào mang dấu ZZFAKE là dữ
  liệu mẫu giả có đánh dấu, dữ liệu thật của bệnh viện chỉ nhập khi
  triển khai thật.
- Hỏi đáp residual giữ nguyên và phải nói thẳng: tên tổ chức mẫu còn
  sáu ký tự Trung Quốc chờ tên bệnh viện thật; banner ba mục menu chưa
  hiển thị được không bấm ẩn để che; đường đẩy thông báo thời gian
  thực chưa chứng minh lại trên bản trình diễn hiện hành; đồng bộ bảo
  hiểm y tế ra ngoài đang chặn có chủ đích và cấu trúc bảng của nhà
  cung cấp chưa có thật; toàn bộ ZZFAKE dọn sạch đếm về không trước
  go-live; chưa nghiệm thu với nhân viên bệnh viện thật, chưa đào tạo
  vận hành thật. Không tuyên bố đạt tuyệt đối, không tuyên bố
  dùng thật ngay.
- An toàn buổi giới thiệu giữ nguyên: đăng nhập đúng một lần sát giờ
  tại địa chỉ trình diễn, sai một lần là dừng và điều tra, không thử
  lại liên tục; không bấm lưu trên biểu mẫu dữ liệu thật, không gửi
  thông báo thật; các portal và dịch vụ ngoài phạm vi giữ tắt để dành
  bộ nhớ cho đúng portal đầu tiên.
