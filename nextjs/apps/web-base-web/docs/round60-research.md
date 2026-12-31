# Nghiên cứu vòng 60 — web-base-web: quản trị hệ thống, cấu hình, phân quyền (bố cục, mật độ bảng, tìm kiếm, kiểm toán)

> Nghiên cứu thực tế hệ thống thông tin bệnh viện và hồ sơ bệnh án điện tử đang dùng thật
> trước khi đề xuất thiết kế, theo quy trình Planning → Review → Development → Testing →
> Review → Publishing. Tài liệu này chỉ ghi nghiên cứu, quyết định áp dụng hay không áp
> dụng cho mẫu 3 và phê duyệt cấu trúc của vai trò cấp cao (senior); vòng 60 không sửa mã
> nguồn trong `src`, không sửa cấu hình vận hành và không chạm dữ liệu thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: người dùng, cơ sở, ứng dụng, từ điển, cấu hình toàn cục, danh mục thuốc, danh mục thu phí |
| Nền mã nguồn | `V2.2` tại `b7d89f472` |
| Nhánh nghiên cứu | `dot-r60-baseweb-research` (worktree riêng `~/workspace/wt-r60-research`) |
| Ngày lập | 31/12/2026 |
| Phạm vi vòng 60 | Bố cục quản trị, mật độ bảng, tìm kiếm và lọc, nhật ký kiểm toán (audit); phân quyền và cấu hình là trục nghiệp vụ xuyên suốt |
| Tài liệu tiền nhiệm | `docs/round54-research.md` và `docs/round58-research.md` — vòng 60 không lặp lại phần mô hình vai trò đã chốt ở vòng 58, mà đào sâu bốn chủ đề vận hành hằng ngày và ra quyết định đo được cho các vòng triển khai sau |
| Hướng thị giác | Mẫu 3 người dùng đã chọn: thanh trên xanh biển đậm, menu ngang, không thanh bên, nội dung toàn màn hình, trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

1. **Chỉ dùng nguồn công khai, tra cứu trực tiếp trong vòng này.** Không đăng nhập được vào
   hệ thống thương mại của hãng nào, nên không mô tả màn hình nội bộ của Epic, Oracle
   Health, MEDITECH, TrakCare, VNPT, Viettel hay FPT như thể đã nhìn thấy trực tiếp. Nhận
   định rút từ tài liệu chính thức, trang sản phẩm công khai, hệ thống thiết kế công khai,
   tài liệu đối tác triển khai và văn bản pháp quy Việt Nam.
2. **Phân hạng nguồn.** Hạng A: tài liệu chính thức của hãng, cơ quan nhà nước, hệ thống
   thiết kế công khai (NHS, Oracle, InterSystems, VNPT). Hạng B: tài liệu đối tác triển
   khai, tổ chức chuyên môn mô tả sản phẩm thật (CereCore cho MEDITECH Expanse, hướng dẫn
   bảo mật nền tảng hồ sơ bệnh án điện tử). Hạng C: trang giới thiệu thương mại và bài tổng
   hợp thị trường — chỉ dùng để biết định vị, không kết luận chất lượng giao diện.
3. **Không sao chép giao diện có bản quyền.** Chỉ rút mẫu quản trị phổ quát — mẫu vai trò,
   phạm vi tổ chức, hiệu lực theo thời gian, bảng dày có tìm kiếm và lọc rõ trạng thái, nhật
   ký kiểm toán không sửa được — rồi áp vào mẫu 3.
4. **Ẩn menu không phải phân quyền.** Bài học lặp lại ở mọi hệ thống lớn: menu và nút chỉ là
   trình bày lối vào; quyền xem, nhập, sửa, hủy, khôi phục phải kiểm tra ở máy chủ trên
   từng hành động và từng phạm vi dữ liệu, kể cả khi gọi trực tiếp ngoài giao diện.

## 2. Epic — mẫu bảo mật, quyền cộng dồn và ba lớp kiểm toán

Nguồn hạng B mô tả mô hình bảo mật của Epic nhất quán: quyền cấp qua **mẫu bảo mật
(security template)** theo chức năng công việc, bổ sung bằng mẫu phụ (sub-template); quyền
hiệu dụng là **hợp (union) của mọi mẫu được gán** — tức quyền chỉ cộng thêm, không trừ đi.
Hệ quả quản trị rất quan trọng: gán thêm một mẫu phụ "cho tiện" là mở rộng quyền vĩnh viễn
cho tới khi gỡ, nên danh mục mẫu phải nhỏ, có chủ sở hữu, có ngày rà soát, và ngoại lệ phải
ghi lý do cùng thời hạn.

Kiểm toán của Epic không phải một báo cáo duy nhất mà gồm ba lớp tách bạch: **nhật ký truy
cập** (ai mở hồ sơ nào, lúc nào), **nhật ký hành động** (nhập, sửa, xóa từng mục, kèm người
thực hiện và mốc thời gian) và **lịch sử phiên bản ghi chú** (nội dung sửa đổi và bản đính
chính). Xuất trình bản tóm tắt hồ sơ thay cho nhật ký kiểm toán là sai lệch thường gặp khi
thanh tra. Bài học cho `web-base-web`:

1. Nhật ký kiểm toán phải tách ít nhất hai lớp: truy cập dữ liệu nhạy cảm và thay đổi dữ
   liệu hoặc cấu hình; không gộp thành một bảng "lịch sử thao tác" chung chung.
2. Vì quyền cộng dồn, màn hình tài khoản phải hiển thị **quyền hiệu dụng sau khi hợp nhất**
   mọi mẫu vai trò, không chỉ liệt kê tên mẫu đã gán; quản trị viên cần thấy kết quả cuối.
3. Cấp quyền từ nguồn nhân sự (tuyển dụng, luân chuyển, nghỉ việc) thay vì theo phiếu yêu
   cầu rời rạc; khóa tài khoản khi nghỉ việc là điểm yếu lớn nhất nếu làm thủ công.
4. Nhật ký chỉ có giá trị khi có người đọc: sự kiện đăng nhập, truy cập khẩn cấp
   (break-glass), thay đổi quản trị phải vào hàng đợi rà soát định kỳ và đo tỉ lệ đã rà soát.

## 3. Oracle Health EHR — vị trí, tổ chức, hồ sơ vai trò, hiệu lực và trạng thái không hoạt động

Tài liệu chính thức của Oracle (hạng A) về tích hợp quản trị truy cập với Oracle Health EHR
(liền trước là Cerner Millennium) liệt kê đúng các thực thể quản trị người dùng: bản ghi
người dùng có **ngày bắt đầu và ngày kết thúc hiệu lực** cùng **cờ không hoạt động
(inactive)**, **vị trí công tác (position)**, **tổ chức và nhóm tổ chức**, **hồ sơ vai trò
(role profile)** gắn với vị trí, quan hệ người bệnh — người điều trị (PPR) và phân loại
chuyên môn (taxonomy). Thao tác cấp quyền gồm tạo, cập nhật, kích hoạt, vô hiệu hóa tài
khoản và thêm hoặc gỡ tổ chức, nhóm tổ chức, hồ sơ vai trò.

Bài học áp dụng:

1. Quyền hiệu dụng = mẫu vai trò theo chức danh × phạm vi cơ sở và khoa × khoảng hiệu lực.
   Ba trục hiển thị tách bạch trên màn hình tài khoản; không nén thành một cột "vai trò".
2. Không xóa cứng tài khoản, vai trò hay quan hệ gán quyền đã từng có hiệu lực; chỉ khóa,
   hết hiệu lực hoặc chuyển không hoạt động kèm lý do, để trả lời được câu hỏi thanh tra:
   tại thời điểm đó, ai có quyền gì, ở khoa nào.
3. Cấu hình hệ thống dùng chung (tham số toàn cục, danh mục gốc) là thay đổi ảnh hưởng
   toàn viện: cần xem trước phạm vi ảnh hưởng, duyệt thay đổi và ghi nhật ký riêng, tách
   khỏi thao tác trên từng tài khoản.

## 4. MEDITECH Expanse — từ điển nhân sự, từ điển menu và đồng bộ thư mục định danh

Tài liệu đối tác triển khai CereCore (hạng B) mô tả cấu trúc quản trị của MEDITECH Expanse:
**từ điển nhân sự (Person Dictionary)** là bản ghi người duy nhất, đồng thời là người dùng
và người hành nghề, chứa thông tin cấp phép, quyền ký điện tử, đồng ký và phạm vi cơ sở;
**hồ sơ nhân sự (Person Profile)** kiểm soát truy cập dữ liệu bảo mật, địa điểm và quyền
xem hay sửa từng nhóm dữ liệu; **từ điển truy cập menu và thủ tục (Menu/Procedure Access)**
định nghĩa lối vào chức năng tập trung, gán theo vai trò để giảm số lần bấm khi đăng nhập.
Hội nghị người dùng MEDITECH năm 2026 tiếp tục nhấn mạnh mô hình cấp quyền gồm hồ sơ nhân
sự, truy cập menu, mẫu vai trò và nhóm truy cập theo phân hệ — thiết kế để tái sử dụng,
tránh cấp quyền lẻ từng người.

Về định danh doanh nghiệp, giải pháp đồng bộ thư mục định danh (Active Directory) với từ
điển người dùng của Expanse cho thấy chuẩn vận hành: tài khoản bị vô hiệu hóa ở thư mục
định danh thì tự động không hoạt động trong hệ thống y tế. Bài học:

1. Một định danh nhân sự gốc duy nhất xuyên các cổng; mỗi cổng không tự sinh tài khoản rời
   rạc cho cùng một người.
2. Menu theo vai trò là dữ liệu cấu hình tập trung, có phiên bản và lưu vết; nhưng menu
   không thay thế kiểm tra quyền ở máy chủ.
3. Lộ trình định danh tính sẵn đồng bộ thư mục một chiều (tạo mới, khóa, mở khóa, đổi khoa)
   kèm báo cáo tài khoản mồ côi: còn hoạt động nhưng không còn nhân sự tương ứng.

## 5. TrakCare — một lần đăng nhập, một mô hình dữ liệu, dữ liệu gốc và kiểm toán nền tảng

Tài liệu InterSystems (hạng A) khẳng định TrakCare gồm các phân hệ lâm sàng, hành chính và
chuyên khoa dùng chung **một mô hình dữ liệu**, **một lần đăng nhập** với truy cập theo vai
trò tới mọi khu vực. Nền tảng InterSystems IRIS đi kèm cơ chế kiểm toán ở tầng hệ thống:
sự kiện kiểm toán có cấu trúc, nhật ký lưu trong cơ sở dữ liệu kiểm toán riêng được bảo vệ
bằng quyền tài nguyên — mặc định chỉ vai trò quản trị hệ thống đọc được, không vai trò nào
ghi trực tiếp được — và có công cụ sao chép, xuất, thanh lọc theo chính sách lưu trữ. Đáng
chú ý, nền tảng không tự ghi mọi thao tác thêm, sửa, xóa ở tầng bảng vì khối lượng sẽ làm
nhật ký vô dụng và ảnh hưởng hiệu năng: ứng dụng phải định nghĩa sự kiện nghiệp vụ đáng
ghi.

Bài học áp dụng:

1. Cổng dữ liệu nền là nơi quản trị **dữ liệu gốc (master data)** của toàn hệ thống: mỗi
   danh mục có chủ sở hữu nghiệp vụ, quy trình duyệt sửa đổi, lịch sử phiên bản và phân
   phối xuống các cổng chuyên môn.
2. Nhật ký kiểm toán lưu tách khỏi dữ liệu nghiệp vụ, quyền đọc giới hạn cho vai trò kiểm
   toán và quản trị, không sửa hay xóa qua giao diện; thanh lọc chỉ theo chính sách lưu trữ
   đã phê duyệt và bản thân việc thanh lọc cũng được ghi vết.
3. Ghi sự kiện nghiệp vụ có ý nghĩa (cấp quyền, khóa tài khoản, sửa cấu hình, hủy, khôi
   phục, xuất dữ liệu) thay vì ghi mọi truy vấn đọc thường; xem dữ liệu nhạy cảm thì ghi
   lớp truy cập riêng như mục 2.

## 6. NHS — kỷ luật màu, tương phản và không dựa riêng vào màu

Hệ thống thiết kế NHS (hạng A, cập nhật tháng 12/2026) là chuẩn tham chiếu công khai cho
mẫu 3: xanh đậm `#003087`, xanh chính `#005eb8`, chữ `#212b32`, chữ phụ `#4c6272`, viền
`#d8dde0`, nền xám nhạt `#f0f4f5`, trắng `#ffffff`; vàng chỉ cho trạng thái tiêu điểm và
cảnh báo, đỏ cho lỗi và việc khẩn. Tương phản đạt WCAG 2.2 AA: tối thiểu 4.5:1 cho chữ nhỏ,
3:1 cho chữ lớn và thành phần giao diện, hướng tới AAA khi có thể. Nguyên tắc bắt buộc:
**không dựa riêng vào màu hay vị trí** — trạng thái, lỗi, cảnh báo phải kèm chữ rõ ràng để
người mù màu và bản in đen trắng vẫn đọc đủ.

Áp cho `web-base-web`: khóa bảng màu vào hai xanh trên nền trắng và xám, trạng thái tài
khoản ghi bằng chữ "Đang hoạt động", "Đã khóa", "Hết hiệu lực" kèm màu phụ trợ, lỗi biểu
mẫu có dòng chữ mô tả, trạng thái tiêu điểm bàn phím nhìn thấy rõ trên mọi điều khiển.

## 7. Việt Nam — VNPT, Viettel, FPT và Thông tư 13/2025/TT-BYT

Trang chính thức của VNPT (hạng A) về lộ trình hồ sơ bệnh án điện tử nêu rõ yêu cầu của
Thông tư 13/2025/TT-BYT (hiệu lực 21/7/2025): hệ thống phải có xác thực người dùng, **phân
quyền truy cập và lưu lịch sử thao tác**, ký hoặc xác nhận điện tử hợp pháp, quy chế quản
lý và an toàn thông tin ban hành tại cơ sở; đồng thời khuyến nghị thường xuyên kiểm tra
nhật ký truy cập, rà soát và thu hồi quyền của tài khoản không còn sử dụng. VNPT EMR định
vị quản lý bệnh án tập trung, cấp quyền truy cập và ký số từ xa; Viettel HIS và FPT
eHospital định vị quản lý bệnh viện tổng thể, liên thông bảo hiểm y tế, chữ ký số và quản
trị nhiều cơ sở (nguồn hạng C, chỉ biết định vị).

Điểm chung của thị trường Việt Nam đặt ra cho cổng quản trị: tuân thủ văn bản Bộ Y tế, liên
thông bảo hiểm y tế, ký điện tử hợp lệ và vận hành được bởi đội quản trị mỏng của bệnh
viện. Hệ quả thiết kế đã chốt ở vòng 58 và giữ nguyên: quyền **xem, nhập, sửa, hủy, khôi
phục** là các quyền riêng; hủy và khôi phục là quyền nhạy cảm cấp riêng kèm lý do; dữ liệu
đã chốt hoặc đã ký không sửa đè mà hủy, khôi phục hoặc đính chính có lưu vết; danh mục
dùng chung bảo hiểm y tế quản trị theo phiên bản và ngày hiệu lực, có ánh xạ mã nội bộ với
mã dùng chung và báo cáo mã chưa ánh xạ.

## 8. Bố cục quản trị cho mẫu 3 — cấu trúc trang chuẩn

Tổng hợp các hệ thống trên, màn hình quản trị hiệu quả đều theo một cấu trúc lặp lại: tiêu
đề và phạm vi đang xem ở trên cùng, thanh tìm kiếm và lọc luôn nhìn thấy, bảng là trung tâm
làm việc, chi tiết mở theo dòng hoặc trang riêng, thao tác nguy hiểm tách khỏi thao tác
thường. Senior phê duyệt cấu trúc trang chuẩn cho `web-base-web` như sau:

1. **Thanh trên xanh đậm `#003087`** chứa tên cổng, cơ sở đang làm việc, tài khoản và đăng
   xuất; **menu ngang** ngay dưới, mục đang chọn thể hiện bằng chữ đậm và gạch chân, không
   chỉ bằng màu nền; không thanh bên, nội dung dùng toàn bộ chiều ngang khả dụng.
2. **Đầu trang:** tiêu đề tiếng Việt có dấu, một dòng mô tả phạm vi và số liệu tổng theo bộ
   lọc hiện tại; nút hành động chính duy nhất ở góc phải (ví dụ "Thêm người dùng"), các
   hành động phụ gom vào menu "Thao tác khác".
3. **Thanh tìm kiếm và lọc** cố định phía trên bảng, không ẩn trong hộp thoại; bộ lọc đang
   áp dụng hiển thị thành nhãn có nút gỡ từng điều kiện và một nút "Xóa bộ lọc".
4. **Bảng toàn màn hình** là vùng làm việc chính; thẻ tổng quan chỉ dùng khi con số giúp
   ra quyết định ngay, tối đa một hàng, không biến trang quản trị thành trang trình diễn.
5. **Chi tiết và biểu mẫu:** sửa một bản ghi mở trang riêng hoặc ngăn kéo phải rộng; biểu
   mẫu dài chia nhóm có tiêu đề (thông tin chung, phạm vi, hiệu lực, quyền), nút lưu cố
   định ở cuối vùng nhìn thấy, lỗi tóm tắt ở đầu biểu mẫu và tại từng trường bằng chữ.
6. **Hành động nguy hiểm** (khóa tài khoản, hủy, khôi phục, sửa cấu hình toàn cục) yêu cầu
   hộp xác nhận ghi rõ đối tượng, hậu quả và ô lý do bắt buộc; không đặt cạnh nút lưu
   thường để tránh bấm nhầm.

## 9. Mật độ bảng — thông số đo được

Nghiên cứu bảng dữ liệu doanh nghiệp (hạng B) thống nhất: bảng quản trị phục vụ bốn việc —
tìm bản ghi, so sánh dòng, xem hoặc sửa một bản ghi, thao tác hàng loạt — và mật độ phải
chọn theo nội dung rồi cho người dùng đổi. Hệ thống thiết kế Carbon của IBM cung cấp năm
chiều cao dòng từ 24 đến 64 điểm ảnh, mặc định 40; WCAG 2.2 yêu cầu đích bấm tối thiểu
24×24 điểm ảnh. Hiện trạng cổng: bảng người dùng chỉ cho chọn 5 hoặc 10 dòng mỗi trang
(`PAGE_SIZES = [5, 10]`, mặc định 5) — quá thưa cho công việc quản trị, buộc lật trang
liên tục và không so sánh được nhiều tài khoản cùng lúc.

Senior phê duyệt thông số mật độ cho mẫu 3:

| Thông số | Giá trị phê duyệt | Lý do |
| --- | --- | --- |
| Chiều cao dòng mặc định (máy tính) | 40 điểm ảnh, chế độ gọn 36 điểm ảnh do người dùng chọn | Khớp mặc định Carbon; đủ dày để quét hàng trăm dòng, vẫn trên sàn đích bấm WCAG 2.2 |
| Đích bấm trong bảng | Tối thiểu 24×24 điểm ảnh trên máy tính; điều khiển chính và trên thiết bị cảm ứng tối thiểu 44 điểm ảnh | WCAG 2.2 mục 2.5.8 và thực hành cảm ứng hiện tại của cổng |
| Số dòng mỗi trang | Mặc định 20; lựa chọn 10, 20, 50, 100; phân trang phía máy chủ | Thay mức 5 và 10 hiện tại; danh mục lớn không tải toàn bộ về trình duyệt |
| Tiêu đề cột | Cố định khi cuộn dọc; cột định danh đầu tiên cố định khi cuộn ngang | Không mất ngữ cảnh khi bảng dài và rộng |
| Căn lề | Chữ và mã căn trái, mã dùng phông đơn cách; số lượng và tiền căn phải, chữ số đều bề rộng (tabular) | So sánh số nhanh, mã không nhảy cột |
| Trạng thái | Ghi bằng chữ kèm màu phụ trợ, ví dụ "Đang hoạt động", "Đã khóa" | Nguyên tắc NHS không dựa riêng vào màu |
| Cột thao tác | Một cột cuối duy nhất; thao tác thường hiện chữ, thao tác nguy hiểm trong menu và có xác nhận | Không rải nút khắp bảng, giảm bấm nhầm |
| Giá trị trống và dài | Ô trống ghi dấu gạch ngang kèm nhãn truy cập; nội dung dài cắt ngắn và xem đủ khi tiêu điểm hoặc mở chi tiết | Phân biệt "không có dữ liệu" với lỗi tải; một ô dài không phá chiều cao mọi dòng |
| Ngữ nghĩa bảng | Có chú thích bảng, tiêu đề cột đúng thẻ và phạm vi, cột sắp xếp báo rõ chiều sắp xếp | Trình đọc màn hình và bàn phím dùng được, theo hướng dẫn GOV.UK và NHS |

## 10. Tìm kiếm và lọc — hành vi chuẩn

Nguyên tắc rút từ nghiên cứu bảng doanh nghiệp: **người dùng gõ thì là tìm kiếm, chọn thì
là lọc, tạo lại nhiều lần thì là chế độ xem đã lưu**. Trạng thái tìm kiếm và lọc phải nhìn
thấy được, nếu không người dùng không tin kết quả. Senior phê duyệt hành vi sau cho mọi
danh sách quản trị của cổng:

1. **Một ô tìm kiếm luôn nhìn thấy** phía trên bảng, nhãn ghi rõ tìm theo trường nào (ví dụ
   "Tìm theo tên nhân viên hoặc mã tài khoản"), bấm Enter hoặc nút "Tìm kiếm" để áp dụng;
   không tự lọc theo từng phím gõ trên danh mục lớn để tránh truy vấn dồn dập và kết quả
   nhảy liên tục — ngoại lệ duy nhất là danh mục nhỏ đã tải sẵn tại trình duyệt.
2. **Tìm kiếm không phân biệt dấu tiếng Việt và hoa thường** ở phía máy chủ (gõ "nguyen van"
   ra "Nguyễn Văn"), đồng thời khớp mã chính xác được xếp trước khớp một phần; đây là yêu
   cầu bắt buộc của môi trường Việt Nam, không phải tiện ích thêm.
3. **Bộ lọc theo thuộc tính chọn được:** khoa và phòng, cơ sở, trạng thái, vai trò, khoảng
   ngày hiệu lực; mỗi điều kiện đang áp dụng hiện thành nhãn gỡ được, có nút "Xóa bộ lọc"
   và dòng đếm kết quả "Hiển thị X trên tổng Y theo điều kiện hiện tại" cập nhật qua vùng
   thông báo cho trình đọc màn hình.
4. **Trạng thái nằm trên địa chỉ trang (URL):** từ khóa, bộ lọc, sắp xếp, trang và số dòng
   ghi vào tham số địa chỉ để tải lại trang, chia sẻ liên kết và nút quay lại giữ đúng chế
   độ xem; đổi bộ lọc thì về trang một.
5. **Sắp xếp rõ ràng:** bấm tiêu đề cột để đổi chiều, cột đang sắp xếp có mũi tên và thuộc
   tính truy cập tương ứng; sắp xếp mặc định theo mã hoặc tên tăng dần, ổn định giữa các
   lần tải.
6. **Kết quả rỗng và lỗi tách bạch:** không có bản ghi khớp thì ghi rõ điều kiện đang lọc
   và lối xóa bộ lọc; lỗi tải dữ liệu hiện thông báo lỗi kèm nút thử lại, tuyệt đối không
   hiển thị bảng rỗng giả như thể không có dữ liệu.
7. **Chế độ xem đã lưu** (ví dụ "Tài khoản sắp hết hiệu lực", "Tài khoản đã khóa") là giai
   đoạn sau, chỉ làm khi có nhật ký kiểm toán và phân quyền phạm vi hoàn chỉnh, tránh lưu
   chế độ xem vượt phạm vi quyền của người tạo.

## 11. Nhật ký kiểm toán — mô hình sự kiện và vận hành rà soát

Tổng hợp Epic (ba lớp), TrakCare và IRIS (lưu tách, quyền đọc giới hạn, sự kiện nghiệp vụ),
Oracle (hiệu lực và không hoạt động) cùng Thông tư 13/2025/TT-BYT (phân quyền và lưu lịch
sử thao tác), senior phê duyệt mô hình nhật ký kiểm toán tối thiểu cho `web-base-web`:

| Trường sự kiện | Nội dung bắt buộc |
| --- | --- |
| Thời điểm | Mốc thời gian máy chủ theo múi giờ Việt Nam, kèm mã sự kiện duy nhất không đoán được |
| Người thực hiện | Mã tài khoản, họ tên, vai trò hiệu dụng và phạm vi cơ sở, khoa tại thời điểm thao tác |
| Nguồn | Địa chỉ mạng, phiên đăng nhập, cổng và màn hình hoặc hành động máy chủ đã gọi |
| Hành động | Loại sự kiện trong danh mục cố định: đăng nhập, đăng xuất, xem dữ liệu nhạy cảm, tạo, sửa, hủy, khôi phục, khóa và mở khóa tài khoản, cấp và thu hồi quyền, sửa cấu hình, xuất dữ liệu, truy cập khẩn cấp |
| Đối tượng | Loại đối tượng, mã đối tượng, tên hiển thị tại thời điểm thao tác |
| Giá trị trước và sau | Từng trường thay đổi ghi giá trị cũ và mới; trường bí mật chỉ ghi "đã thay đổi", không ghi giá trị |
| Lý do | Bắt buộc với hủy, khôi phục, khóa tài khoản, cấp quyền ngoại lệ và truy cập khẩn cấp |
| Kết quả | Thành công hay bị từ chối kèm mã lỗi; lần gọi bị chặn vì ngoài phạm vi quyền cũng phải ghi |

Quy tắc vận hành đi kèm:

1. **Không sửa, không xóa nhật ký qua giao diện hay hành động nghiệp vụ;** lưu tách khỏi
   bảng nghiệp vụ, chỉ vai trò kiểm toán và quản trị hệ thống đọc được, xuất nhật ký cũng
   là sự kiện được ghi vết.
2. **Tra cứu theo bốn trục:** tài khoản, đối tượng, loại hành động và khoảng thời gian;
   kết quả phân trang phía máy chủ, lọc và nhãn điều kiện theo đúng chuẩn mục 10.
3. **Hàng đợi rà soát:** sự kiện nhạy cảm (truy cập khẩn cấp, cấp quyền hủy và khôi phục,
   sửa cấu hình toàn cục, xuất dữ liệu hàng loạt) vào danh sách chờ rà soát; quản trị xác
   nhận đã xem kèm ghi chú, báo cáo tỉ lệ đã rà soát theo tuần.
4. **Lưu trữ theo chính sách:** thời hạn lưu và thanh lọc do bệnh viện phê duyệt bằng văn
   bản; thanh lọc ghi vết riêng và giữ bản sao lưu trữ lạnh phục vụ thanh tra dài hạn.
5. **Không ghi dữ liệu thừa:** nhật ký không chứa mật khẩu, mã thông báo phiên hay nội
   dung bệnh án; chỉ ghi định danh và thay đổi quản trị cần thiết cho truy vết.

## 12. Quyết định áp dụng và không áp dụng cho mẫu 3

### 12.1. Áp dụng

| Quyết định | Nguồn đối chiếu | Vòng triển khai đề xuất |
| --- | --- | --- |
| Cấu trúc trang chuẩn mục 8 cho mọi màn hình quản trị | Epic, MEDITECH, NHS | Áp dần theo màn hình, bắt đầu từ người dùng và cấu hình toàn cục |
| Mật độ bảng mục 9: dòng 40 điểm ảnh, mặc định 20 dòng mỗi trang, lựa chọn 10, 20, 50, 100 | Carbon, WCAG 2.2, nghiên cứu bảng doanh nghiệp | Vòng giao diện kế tiếp, kèm kiểm thử trực tiếp máy tính và di động |
| Tìm kiếm không dấu phía máy chủ, nhãn điều kiện lọc, trạng thái trên địa chỉ trang | Nghiên cứu bảng doanh nghiệp, bối cảnh Việt Nam | Cùng vòng với mật độ bảng để một lần kiểm chứng |
| Quyền hiệu dụng sau hợp nhất hiển thị trên màn hình tài khoản | Epic (quyền cộng dồn) | Vòng phân quyền, trước khi thêm mẫu vai trò mới |
| Ba trục vai trò, phạm vi, hiệu lực tách bạch; không xóa cứng | Oracle Health | Vòng vòng đời tài khoản |
| Nhật ký kiểm toán hai lớp, mô hình sự kiện mục 11, hàng đợi rà soát | Epic, TrakCare, Thông tư 13/2025/TT-BYT | Ưu tiên cao nhất vì là nền cho truy cập khẩn cấp và báo cáo |
| Một định danh nhân sự gốc, menu là cấu hình tập trung, báo cáo tài khoản mồ côi | MEDITECH Expanse | Lộ trình định danh, đồng bộ thư mục ở giai đoạn sau |
| Danh mục gốc có chủ sở hữu, phiên bản và hiệu lực; danh mục bảo hiểm y tế có ánh xạ mã | TrakCare, bối cảnh Việt Nam | Vòng danh mục, dùng chung bộ máy nhập tệp kiểm soát |

### 12.2. Không áp dụng

1. Không sao chép bố cục, biểu tượng hay tên gọi độc quyền của hãng nào; chỉ áp mẫu phổ
   quát vào mẫu 3 trắng, một xanh, menu ngang, toàn màn hình.
2. Không thêm thanh bên, thẻ nhiều màu, dải màu trang trí hay hiệu ứng chuyển động vào màn
   hình nghiệp vụ; tính trang trọng đến từ khoảng trắng, chữ rõ và bảng dày có kỷ luật.
3. Không tự lọc theo từng phím gõ trên danh mục lớn, không tải toàn bộ danh mục về trình
   duyệt để phân trang tại chỗ, không ẩn bộ lọc đang áp dụng.
4. Không coi ẩn menu hay ẩn nút là phân quyền; mọi hành động kiểm tra quyền và phạm vi ở
   máy chủ, lần bị chặn cũng ghi nhật ký.
5. Không xóa cứng tài khoản, vai trò, danh mục hay nhật ký đã có lịch sử; không cấp quyền
   hủy và khôi phục rộng rãi theo mặc định.
6. Không ghi mọi truy vấn đọc thường vào nhật ký kiểm toán và không ghi bí mật vào nhật ký;
   ghi sự kiện nghiệp vụ và truy cập nhạy cảm theo mục 11.
7. Không trình bày dữ liệu mẫu đánh dấu rõ là dữ liệu thật trong báo cáo hay giới thiệu.

## 13. Phê duyệt cấu trúc của senior và thứ tự ưu tiên

Senior tự duyệt cấu trúc nghiên cứu và đề xuất của vòng 60 như sau: bố cục trang chuẩn
(mục 8), thông số mật độ bảng (mục 9), hành vi tìm kiếm và lọc (mục 10) cùng mô hình nhật
ký kiểm toán (mục 11) đủ rõ để các vòng triển khai làm theo mà không phải quyết lại; quyết
định áp dụng và không áp dụng (mục 12) là ràng buộc, vòng triển khai muốn lệch phải ghi lý
do và được duyệt lại. Thứ tự ưu tiên theo rủi ro pháp lý và vận hành giảm được trên mỗi đơn
vị công sức:

| Ưu tiên | Hạng mục | Tiêu chí nghiệm thu đo được |
| --- | --- | --- |
| P0 | Nhật ký kiểm toán hai lớp và hàng đợi rà soát | Một thao tác sửa, một thao tác hủy, một thao tác khôi phục trên dữ liệu mẫu đánh dấu rõ đều xuất hiện trong nhật ký đủ trường mục 11; sự kiện nhạy cảm nằm trong hàng đợi chờ rà soát tới khi quản trị xác nhận |
| P0 | Mật độ bảng và tìm kiếm chuẩn trên màn hình người dùng | Mặc định 20 dòng mỗi trang, dòng cao 40 điểm ảnh trên máy tính; gõ không dấu ra đúng người có dấu; nhãn điều kiện lọc gỡ được; tải lại trang giữ nguyên chế độ xem qua địa chỉ trang |
| P0 | Quyền hiệu dụng và ba trục vai trò, phạm vi, hiệu lực | Tài khoản gán hai mẫu vai trò hiển thị đúng hợp quyền; tài khoản hết hiệu lực không đăng nhập được nhưng lịch sử cũ vẫn tra được |
| P1 | Cấu trúc trang chuẩn cho cấu hình toàn cục và danh mục | Sửa cấu hình toàn cục xem trước được phạm vi ảnh hưởng và ghi nhật ký riêng; danh mục nhập theo phiên bản có báo cáo chênh lệch trước kích hoạt |
| P1 | Báo cáo tài khoản mồ côi và sắp hết hiệu lực | Báo cáo khớp truy vấn trực tiếp trên dữ liệu mẫu; tài khoản ngoài phạm vi cơ sở không xuất được báo cáo của cơ sở khác |
| P2 | Chế độ xem đã lưu và đồng bộ thư mục định danh | Chỉ mở khi P0 xong; chế độ xem không vượt phạm vi quyền người tạo; tài khoản bị khóa ở thư mục thì khóa theo trong hệ thống |

## 14. Nguồn tham khảo

1. NHS Design System — Colour, xanh đậm `#003087`, xanh chính `#005eb8`, tương phản WCAG
   2.2 AA và nguyên tắc không dựa riêng vào màu (hạng A):
   https://service-manual.nhs.uk/design-system/styles/colour
2. Oracle — Oracle Health EHR Integration Reference, thực thể người dùng, vị trí, tổ chức,
   hồ sơ vai trò, hiệu lực và cờ không hoạt động (hạng A):
   https://docs.oracle.com/en-us/iaas/Content/access-governance/oracle-health-ehr-formerly-cerner-millennium-integration-reference.htm
3. CereCore — 5 Key Steps to Building Provider Access in MEDITECH Expanse, từ điển nhân sự,
   hồ sơ nhân sự và truy cập menu (hạng B):
   https://cerecore.net/resources/5-key-steps-to-building-provider-access-in-meditech-expanse
4. InterSystems — TrakCare, một mô hình dữ liệu và truy cập theo vai trò (hạng A):
   https://assets.intersystems.com/54/6e/53e127c9738100c1f0192c06ccb2/intersystems-trakcare-world-most-proven-emr-system.pdf
5. InterSystems IRIS — Auditing, nhật ký kiểm toán lưu tách và quyền đọc giới hạn (hạng A):
   https://docs.intersystems.com/iris20263/csp/docbook/pdfs/pdfs/AAUDIT.pdf
6. VNPT — Lộ trình triển khai EMR và yêu cầu phân quyền, lưu lịch sử thao tác theo Thông tư
   13/2025/TT-BYT (hạng A):
   https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
7. Hướng dẫn bảo mật nền tảng hồ sơ bệnh án điện tử Epic và Oracle Health — mẫu bảo mật,
   quyền cộng dồn, cấp quyền từ nguồn nhân sự, rà soát nhật ký (hạng B):
   https://nhimg.org/epic-cerner-and-ehr-platform-security-guide
8. Nghiên cứu bảng dữ liệu doanh nghiệp — mật độ dòng, tìm kiếm, lọc và nhãn điều kiện
   (hạng B): https://www.tcules.com/insights/data-table-design-for-b2b-saas
9. Tổng hợp thị trường HIS Việt Nam — định vị VNPT HIS, Viettel HIS, FPT eHospital (hạng C,
   chỉ dùng cho định vị): https://amis.misa.vn/312841/his-la-gi/
