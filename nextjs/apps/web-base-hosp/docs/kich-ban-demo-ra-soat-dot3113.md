# Rà soát tập dượt demo tối 30/12/2026 trên cơ sở hiện hành (dot-3113)

Tài liệu này rà lại toàn bộ họ tài liệu kịch bản `kich-ban-demo*`
trên cơ sở V2.2 `d5aba8605`, chỉ dành cho portal đầu tiên
`web-base-hosp`, sau khi các chốt dot-3110, dot-3111 và dot-3112 đã
vào cơ sở. Kết luận rà soát: kịch bản đọc trong buổi giới thiệu vẫn
là bản tập dượt dot-3101 gồm sáu chặng, mười phút, mười sáu tuyến
thật và mười sáu slug ảnh dự phòng; lời thoại tiếng Việt có dấu giữ
nguyên; sổ ZZFAKE từng chặng khớp sổ dot-3095, dot-3104 và lớp khóa
chỉ đọc dot-3110; số trung thực giữ nguyên bảng rà soát 461/461 mục
và sổ pilot 99+1+0. Không khẳng định nào trong bản dot-3101 bị bác
bỏ ở lần rà này, trừ một điểm thiếu sót đã bổ sung ngay trong bản
đó: câu trả lời về bảo mật nay nói thêm residual hub thông báo chưa
có xác thực ở phía máy chủ theo dot-3111, để người giới thiệu không
trả lời thiếu khi bị hỏi sâu. Buổi giới thiệu tối 30/12/2026 chưa
phải nghiệm thu vận hành thật tại bệnh viện, chưa phải go-live.

Quy trình sáu bước của slice này: Planning là đối chiếu sáu tài
liệu kịch bản với chốt GO/NO-GO dot-3112, residual pilot dot-3111 và
sổ ZZFAKE dot-3110 trên cơ sở mới; Review là senior tự phê duyệt
giữ nguyên mười sáu tuyến, sáu chặng, lời thoại và quy ước ZZFAKE,
chỉ bổ sung residual hub còn thiếu và bác mọi câu nâng khống;
Development là thêm tài liệu rà soát này, một đoạn bổ sung trong bản
tập dượt dot-3101 và một khóa kiểm thử; Testing là chạy khóa kiểm
thử đích danh cùng các khóa kịch bản liên quan, không dựng bản mới,
không đăng nhập, không gửi dữ liệu ghi; Review lại là đối chiếu
từng tuyến với trang thật, tiêu đề trang và nhãn điều hướng thật,
rà lời thoại có dấu từng chặng, ZZFAKE từng chặng và residual;
Publishing là commit trên nhánh riêng chờ parent, không hợp nhất,
không đẩy lên, không qua portal khác, không đụng `HO71`.

## Bản nào đọc tối 30/12, bản nào đã bị thay thế

- **Bản đọc chính thức:** `docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md`
  với điều phối từng phút từ 0:00 tới 10:00, lời thoại đọc nguyên
  văn từng chặng, ZZFAKE phải nói rõ từng chặng, đường lui khi lỗi
  và hỏi đáp residual. Chốt sát giờ đi kèm là
  `docs/demo-gonogo-screenshots-dot3112.md` gồm kiểm kê bộ ảnh dự
  phòng 32/32 và điều kiện GO có điều kiện.
- **Bản rà soát trước:** `docs/kich-ban-demo-ra-soat-dot3107.md` vẫn
  đúng về mười sáu tuyến và nhãn điều hướng, nhưng cơ sở của nó là
  `4f1ae90da`; từ đó tới `d5aba8605` mã nguồn giao diện chỉ đổi
  khai báo biểu tượng trang trong `src/app/layout.tsx` ở dot-3109,
  không đổi tuyến, tiêu đề trang hay nhãn điều hướng của mười sáu
  màn trong kịch bản. Bộ ảnh dự phòng chụp ở bản dựng cũ vì vậy
  vẫn khớp giao diện mười sáu màn, nhưng không thay cho kiểm tra
  trực tiếp sát giờ trên bản sẽ trình diễn; chưa có bằng chứng
  trực tiếp trên chính cơ sở `d5aba8605` trong slice này.
- **Bản đã bị thay thế về con số:** `docs/kich-ban-demo-toi-30-12-dot3093.md`
  còn ghi sổ pilot cũ 96 vòng PASS, 1 vòng PASS* và 3 vòng FAIL.
  Số đó đã cũ: ba vòng FAIL đã kiểm lại trực tiếp đạt, sổ hiện
  hành là 99 vòng PASS, 1 vòng PASS* ở vòng 11 và 0 vòng FAIL,
  viết gọn 99+1+0, chưa đạt 100/100 sạch vì vòng PASS* không phải
  vòng PASS sạch. Không đọc số cũ của dot-3093 trong buổi giới
  thiệu; tài liệu đó giữ lại làm lịch sử tập dượt.
- **Bản tiền thân:** `docs/kich-ban-demo-6-chang-dot3067.md` và
  `docs/kich-ban-demo-6-chang-dot3088.md` là hai bản sáu chặng đi
  trước, cùng mười sáu tuyến; bản dot-3101 đã gộp và cập nhật sổ
  pilot mới nhất nên hai bản này không còn là bản đọc chính thức.
- **Bản giới thiệu dài:** `docs/kich-ban-demo-gioi-thieu-san-pham.md`
  đi qua hai mươi mốt tuyến trong khung mười ba phút, gồm các màn
  hệ thống ngoài mười sáu màn đã khóa cho tối 30/12. Mọi tuyến
  trong bản dài đều có trang thật, nhưng đó không phải kịch bản
  mười phút tối 30/12; không tự mở thêm màn ngoài kịch bản khi
  chưa kiểm tra trực tiếp và chưa có quyết định của parent.

## Mười sáu tuyến, sáu chặng và ảnh dự phòng khớp trang thật

Mỗi tuyến dưới đây có trang thật trong mã nguồn hiện tại, tiêu đề
trang tiếng Việt có dấu và nhãn điều hướng khớp lời thoại của chặng
tương ứng. Tuyến đăng nhập đứng ngoài điều hướng sau đăng nhập nên
không có nhãn menu; mười lăm tuyến còn lại đều có nhãn điều hướng
chuẩn có dấu. Trang chủ có tiêu đề trang là “Trang tổng quan” còn
nhãn điều hướng là “Trang chủ”, lời thoại chặng một và chặng sáu
gọi cả hai cách đều khớp màn hình.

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

Mười sáu slug ảnh dự phòng nhân hai kích thước máy tính 1440×900
và điện thoại 390×844 thành ba mươi hai ảnh dự phòng, đã kiểm kê
32/32 trên đĩa ở dot-3112 kèm dung lượng và băm từng tệp. Ảnh nằm
ngoài kho mã nên parent vẫn phải sao lưu ngoại tuyến và mở thử
trước giờ giới thiệu; thiếu bộ ảnh mở được thì đường lui bằng ảnh
coi như chưa đạt. Địa chỉ trình diễn giữ nguyên
`http://127.0.0.1:3533` đúng địa chỉ số vì cookie gắn theo máy chủ,
đăng nhập đúng một lần sát giờ, sai một lần là dừng và điều tra,
không thử lại liên tục.

## Lời thoại có dấu và ZZFAKE từng chặng sau rà soát

- Sáu chặng giữ nguyên mốc phút và lời thoại đọc nguyên văn trong
  kịch bản dot-3101; mỗi chặng đủ lời thoại tiếng Việt có dấu,
  dòng ZZFAKE phải nói rõ và đường lui khi lỗi. Khóa kiểm thử
  dot-3113 trích riêng phần lời thoại trong dấu ngoặc kép của từng
  chặng để quét thiếu dấu, thay vì chỉ quét toàn tài liệu.
- ZZFAKE từng chặng giữ nguyên và khớp sổ: chặng một không có
  dòng ZZFAKE và nói trước quy ước; chặng hai nói rõ `ZZFAKE137`,
  `ZZFAKE_TOP`, khoa/phòng mã `ZZFAKE`, `ZZFAKE169A/B`,
  `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B` và `ZZFAKE3036_DEMO` nếu đã
  seed, màn menu không có dòng ZZFAKE; chặng ba không có dòng
  ZZFAKE ở thuốc và chẩn đoán; chặng bốn không có dòng ZZFAKE ở
  hạng mục phí và giường bệnh; chặng năm thông báo không có dòng
  ZZFAKE, hội chẩn có `ZZFAKE169A/B` ở khoa `KS01` và `ZZFAKE139`;
  chặng sáu không có dòng ZZFAKE mới và nhắc lại kế hoạch dọn sạch
  đếm về không trước go-live. Dòng nào mang dấu ZZFAKE là dữ liệu
  mẫu giả có đánh dấu, dữ liệu thật của bệnh viện chỉ nhập khi
  triển khai thật.
- Lớp khóa dot-3110 không đổi lời thoại nhưng đổi cách chuẩn bị:
  kiểm tra ZZFAKE chỉ đọc được phép chạy trước buổi giới thiệu để
  đối chiếu số đếm thật với sổ, còn dọn sạch chạy khô mặc định và
  không chạy thật sát giờ giới thiệu. Người giới thiệu không tự
  chạy lệnh dọn dữ liệu trong buổi giới thiệu.

## Residual phải nói thẳng, gồm điểm bổ sung dot-3113

- Tên tổ chức mẫu còn sáu ký tự Trung Quốc chờ tên bệnh viện thật;
  không tuyên bố toàn bộ chữ hiển thị đã hết ký tự Trung Quốc, và
  tên một số dòng giả có thể không có dấu do cột mã hóa cũ.
- Banner ba mục menu chưa hiển thị được không bấm ẩn để che; nói
  rõ hệ thống báo thiếu nhóm cha hoặc chưa có trang tương ứng.
- Đường đẩy thông báo thời gian thực chưa chứng minh lại trên bản
  trình diễn hiện hành; chặng năm chỉ đọc danh sách, không gửi
  thông báo thật và không hứa tin đẩy tức thì. Bổ sung dot-3113:
  hub thông báo ở phía máy chủ chưa có xác thực, ai biết địa chỉ
  hub cũng tự khai người dùng và tổ chức được khi nối thẳng, nên
  đây là residual bảo mật phải đóng ở phía máy chủ trước khi vận
  hành thật, không che bằng giao diện.
- Vòng pilot PASS* ở vòng 11 còn tồn đọng bảng nhà cung cấp
  `xt_mldz` vắng; lưới rỗng kèm ghi chú tiếng Việt không phải dữ
  liệu bảo hiểm y tế thật, đồng bộ bảo hiểm y tế ra ngoài đang
  chặn có chủ đích chờ phê duyệt riêng.
- Dịch vụ thu phí và nội trú của portal nghiệp vụ đang tắt theo
  lệnh tập trung một portal; số pilot 99+1+0 không chứng minh dữ
  liệu nội trú thật đã nối, không trình diễn màn phụ thuộc dịch
  vụ đó như dữ liệu thật.
- Toàn bộ ZZFAKE dọn sạch đếm về không trước go-live, trừ nhật ký
  kiểm toán giữ dấu để truy vết; chưa nghiệm thu với nhân viên
  bệnh viện thật, chưa đào tạo vận hành thật, kiểm tra trình đọc
  màn hình thật chưa làm được trong máy ảo hiện tại. Không tuyên
  bố đạt tuyệt đối, không tuyên bố dùng thật ngay.
