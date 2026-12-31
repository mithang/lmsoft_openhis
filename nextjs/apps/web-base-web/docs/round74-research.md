# Nghiên cứu vòng 74 — web-base-web: quản lý thay đổi và thông báo bảo trì, ngừng hệ thống có kế hoạch

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 74 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không tự khởi động lại dịch vụ, không gửi thông báo thật tới nhân viên hay người bệnh và
> không thay đổi lịch vận hành thật của bệnh viện.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: cơ sở, từ điển, danh mục thuốc, danh mục thu phí, cấu hình toàn cục, quản trị người dùng |
| Nền mã nguồn | `f4aed0f63` |
| Nhánh nghiên cứu | `dot-r74-baseweb-research` (worktree `~/workspace/wt-r74-research`) |
| Chủ đề vòng này | Quản lý thay đổi hệ thống (thay đổi chuẩn, thay đổi thường, thay đổi khẩn), cửa sổ bảo trì, giai đoạn đóng băng thay đổi, thông báo bảo trì và ngừng hệ thống có kế hoạch tới đúng khoa phòng, quy trình giấy dự phòng và rà soát sau thay đổi |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–73. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm
Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục và tài khoản, nhập và xuất
Excel, rà soát quyền và tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn, phê duyệt hai người
(maker-checker), trùng bản ghi, hiệu năng và tìm không dấu, khóa API, phân cấp đa cơ sở,
mật khẩu và xác thực đa yếu tố, hỗ trợ người dùng và bàn hỗ trợ nội bộ HIS, lịch lưu trữ,
niêm phong pháp lý và xét hủy hồ sơ, truy cập khẩn cấp phá kính và rà soát sau truy cập.
Sao lưu cấu hình trả lời khôi phục thế nào khi hỏng; bàn hỗ trợ trả lời ai xử lý yêu cầu của
người dùng; nhật ký kiểm toán trả lời ai đã làm gì. Vòng 74 trả lời câu hỏi khác hẳn: trước
khi một thay đổi chạm tới hệ thống đang khám chữa bệnh thật, ai được phê duyệt, thay đổi được
xếp vào cửa sổ bảo trì nào, khoa phòng nào phải biết trước bao lâu, trong lúc ngừng hệ thống
thì làm việc bằng cách nào, và sau thay đổi ai xác nhận hệ thống đã trở lại bình thường.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — tài liệu chính thức của cơ quan nhà nước, nhà cung cấp hoặc văn bản pháp luật:
  NHS England, Oracle, InterSystems TrakCare, VNPT, Viettel, FPT và pháp luật Việt Nam.
  Dùng để khẳng định mô hình vận hành, thông báo bảo trì và nghĩa vụ pháp lý.
- **Hạng B** — bệnh viện và cơ sở y tế đang vận hành Epic, Oracle Health, MEDITECH và chính
  sách quản lý thay đổi đã công bố của bệnh viện. Dùng cho cách vận hành thực tế, không dùng
  để khẳng định nút bấm nội bộ của nhà cung cấp gốc.
- **Hạng C** — phân tích và so sánh thứ cấp về quản lý thay đổi theo ITIL, ngừng hệ thống và
  tính liên tục. Chỉ dùng làm gợi ý kiểm chứng, không thay văn bản gốc.

Giới hạn trung thực: Epic, Oracle Health, MEDITECH và TrakCare không công bố đầy đủ quy
trình phê duyệt thay đổi nội bộ trong tài liệu tìm được, nên phần của họ dựa trên thông báo
ngừng hệ thống của nơi đang vận hành các hệ đó, trang trạng thái dịch vụ và tài liệu dịch vụ
quản trị của nhà cung cấp, không khẳng định nút bấm nội bộ. VNPT, Viettel và FPT công bố
phân hệ, phạm vi triển khai và dịch vụ bảo trì cập nhật nhưng không công bố lịch cửa sổ bảo
trì, mẫu thông báo ngừng hệ thống hay hội đồng phê duyệt thay đổi; tài liệu này không bịa
tính năng của họ. Pháp luật Việt Nam chưa đặt tên riêng cho cửa sổ bảo trì HIS trong nguồn
tìm được, nên mục 4 ghi quyết định tự chọn để cụ thể hóa nghĩa vụ bảo đảm an toàn hệ thống
thông tin theo cấp độ và tính liên tục của hồ sơ bệnh án điện tử, không trình bày như điều
luật đã có sẵn cơ chế này.

## 2. Hiện trạng cổng và khoảng trống thật

Đối chiếu phạm vi màn hình quản trị của cổng tại nền `f4aed0f63`: cổng có màn hình cơ sở,
từ điển, danh mục thuốc, danh mục thu phí, cấu hình toàn cục, ứng dụng và quản trị người
dùng, nhưng chưa có sổ đăng ký thay đổi, lịch cửa sổ bảo trì, thông báo bảo trì trong cổng
hay biên bản rà soát sau thay đổi. Kiểm tra mã nguồn trong `src` tại nền này không thấy màn
hình hay thuật ngữ bảo trì, ngừng hệ thống có kế hoạch hoặc yêu cầu thay đổi. Hệ quả thật:

1. **Thay đổi cấu hình nền đi thẳng vào giờ khám.** Đổi danh mục thu phí, tham số toàn cục
   hay phân quyền trong giờ cao điểm có thể làm sai giá, sai quyền hoặc khóa phiên đang làm
   việc, mà khoa phòng không hề được báo trước để tránh nhập liệu dở dang.
2. **Ngừng hệ thống có kế hoạch bị hiểu là sự cố.** Không có thông báo chính thức trong
   cổng, nhân viên gọi bàn hỗ trợ, mượn máy khác hoặc ghi giấy tự phát không thống nhất;
   khi hệ thống trở lại, dữ liệu giấy nhập bù dễ trùng, thiếu hoặc sai thứ tự thời gian.
3. **Không ai chịu trách nhiệm xác nhận khôi phục.** Sau bảo trì, không có danh sách kiểm tra
   đăng nhập, tra cứu danh mục, in phiếu và kết nối bảo hiểm y tế, nên lỗi chỉ lộ ra khi
   người bệnh đầu tiên đã ngồi trước quầy.
4. **Thay đổi khẩn không để lại hồ sơ.** Vá lỗi gấp trong đêm không có bản ghi ai phê duyệt,
   đã đổi gì và có cần rà soát lại không, khiến sự cố hôm sau không truy được nguyên nhân.

## 3. Đối chiếu sản phẩm thật tương tự

| Hệ thống | Cách làm đã công bố | Bài học cho web-base-web |
| --- | --- | --- |
| Epic (nơi vận hành) | Nâng cấp theo chu kỳ quý, mô phỏng kỹ thuật để ước lượng thời gian ngừng, thông báo ngừng hệ thống ghi rõ dịch vụ bị ảnh hưởng, chức năng bị khóa trước giờ ngừng, chế độ chỉ đọc dự phòng và cách xử lý từng hệ tích hợp | Thông báo phải ghi ảnh hưởng theo từng chức năng và hệ tích hợp, không chỉ ghi giờ ngừng; có chế độ chỉ đọc hoặc giấy dự phòng được nêu tên |
| Oracle Health | Trang trạng thái dịch vụ cho xem bảo trì có kế hoạch và gián đoạn, đăng ký nhận thông báo theo dịch vụ quan tâm; nơi vận hành công bố thông báo ngừng kèm bộ công cụ giấy và trình xem dự phòng 724Access | Người dùng đăng ký nhận tin theo phạm vi của mình; thông báo gắn với một trang trạng thái duy nhất thay vì nhiều tin nhắn rời |
| MEDITECH | Nâng cấp Expanse theo dự án nhiều tháng, kiểm thử tích hợp và trung tâm điều hành sau go-live; bản sao dữ liệu dự phòng để xem hồ sơ trong lúc ngừng | Thay đổi lớn là dự án có kiểm thử và đội trực sau triển khai, không phải một lần bấm cập nhật; số lỗi phát hiện trước go-live là chỉ số chất lượng |
| InterSystems TrakCare | Dịch vụ quản trị cam kết mức sẵn sàng, giám sát liên tục, sao lưu và chuyển đổi dự phòng, quản lý cấu hình với kiểm soát thay đổi kỷ luật và bản vá định kỳ | Kiểm soát thay đổi và quản lý cấu hình là một phần của cam kết sẵn sàng, có chỉ số đo được chứ không phải lời hứa chung |
| NHS England | Công bố lịch bảo trì và ngừng có kế hoạch theo ngày giờ và lý do, phân biệt thời gian thay đổi với thời gian ngừng thật, ghi kết quả sau khi xong; chuẩn dịch vụ yêu cầu giảm ngừng, triển khai không gián đoạn đáng kể, kiểm thử trong môi trường gần giống thật | Lịch công khai trước, tách giờ thi công khỏi giờ ngừng, đóng vòng bằng kết quả thật; chọn giờ ít ảnh hưởng nhất tới người dùng |
| VNPT | VNPT HIS và dịch vụ bảo trì, cập nhật hệ thống phần mềm khám chữa bệnh được thuê theo gói để duy trì tương thích, đồng bộ dữ liệu và hoạt động liên tục | Bảo trì là dịch vụ có phạm vi và thời hạn rõ ràng trong hợp đồng; cổng cần ghi được phạm vi bảo trì của nhà cung cấp |
| Viettel | Viettel HIS triển khai rộng tại bệnh viện, kiến trúc web và dịch vụ, đáp ứng quy định Bộ Y tế và bảo hiểm xã hội | Thay đổi phải tính tới kết nối bảo hiểm y tế và cổng thanh toán, giám định khi xếp lịch |
| FPT | FPT.eHospital nâng cấp và gia hạn theo chu kỳ vận hành nhiều năm, triển khai thêm EMR trên nền HIS đang chạy | Nâng cấp lớn đi kèm đào tạo và hỗ trợ tại chỗ; lịch thay đổi phải chừa thời gian làm quen cho khoa phòng |

Điểm chung rút ra: mọi hệ lớn đều coi thay đổi là việc có chủ, có lịch, có thông báo trước và
có xác nhận sau; khác biệt nằm ở mức tự động hóa, không nằm ở việc có hay không có quy trình.

## 4. Pháp lý và quy định Việt Nam liên quan

- **Thông tư 13/2025/TT-BYT** hướng dẫn triển khai hồ sơ bệnh án điện tử: hệ thống phải có hạ
  tầng, lưu trữ dự phòng, bảo mật và sẵn sàng phục hồi thông tin, dữ liệu và khả năng truy
  xuất khi cần cho điều trị, kiểm tra, thanh tra. Một cửa sổ bảo trì làm mất khả năng truy
  xuất mà không có phương án dự phòng là đi ngược yêu cầu này.
- **Bảo đảm an toàn hệ thống thông tin theo cấp độ** (Nghị định 85/2016/NĐ-CP và khung pháp
  luật an ninh mạng chuyển tiếp): hệ thống được phân cấp độ an toàn, chủ hệ thống phải áp
  dụng biện pháp quản lý và kỹ thuật tương ứng, trong đó quản lý vận hành gồm kiểm soát truy
  cập, thay đổi cấu hình, sao lưu và nhật ký hệ thống. Thay đổi cấu hình không qua phê duyệt
  và không ghi vết là khoảng trống tuân thủ trực tiếp.
- **Luật Khám bệnh, chữa bệnh số 15/2023/QH15** và quy định hồ sơ bệnh án: hồ sơ phải đầy đủ,
  liên tục phản ánh quá trình khám, chẩn đoán, điều trị. Dữ liệu ghi giấy trong lúc ngừng hệ
  thống phải được nhập bù đầy đủ, đúng thứ tự và truy được nguồn giấy, nếu không hồ sơ điện
  tử bị đứt đoạn về mặt pháp lý.
- **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15**: dữ liệu sức khỏe là dữ liệu cá nhân nhạy
  cảm; thông báo bảo trì và bản sao dự phòng trong lúc ngừng không được làm lộ dữ liệu người
  bệnh ra kênh không kiểm soát như nhóm chat cá nhân hay bản in không quản lý.

Quyết định tự chọn để cụ thể hóa các nghĩa vụ trên, ghi rõ là quyết định vận hành của bệnh
viện chứ không phải điều luật có sẵn: mọi thay đổi chạm cấu hình nền, danh mục dùng chung
hoặc phân quyền đều phải có bản ghi thay đổi trước khi thi công, trừ thay đổi khẩn được ghi
bù trong một ngày làm việc; thông báo bảo trì không chứa dữ liệu người bệnh; bản in dự phòng
phải được thu hồi và hủy theo quy trình sau khi nhập bù xong.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Sổ đăng ký thay đổi ba loại

Mỗi thay đổi là một bản ghi có mã, tiêu đề tiếng Việt có dấu đầy đủ, loại thay đổi, phạm vi
ảnh hưởng theo cơ sở và phân hệ, người đề xuất, người phê duyệt, kế hoạch thi công,
kế hoạch quay lui, cửa sổ bảo trì dự kiến và trạng thái. Ba loại theo thực hành ITIL:

- **Thay đổi chuẩn**: rủi ro thấp, lặp lại, có quy trình đã phê duyệt sẵn như cập nhật danh
  mục theo văn bản đã ban hành; chỉ ghi sổ, không họp phê duyệt từng lần.
- **Thay đổi thường**: đánh giá và phê duyệt từng lần bởi người có thẩm quyền tương xứng rủi
  ro; thay đổi chạm nhiều cơ sở hoặc giờ khám phải qua hội đồng thay đổi gồm công nghệ thông
  tin, kế hoạch tổng hợp, tài chính bảo hiểm và đại diện khoa phòng bị ảnh hưởng.
- **Thay đổi khẩn**: khôi phục dịch vụ hoặc vá lỗ hổng đang bị khai thác; phê duyệt rút gọn
  bởi người trực có thẩm quyền, ghi bù hồ sơ và rà soát hồi tố trong một ngày làm việc.
  Thay đổi khẩn không phải lối tắt bỏ qua quy trình.

### 5.2. Cửa sổ bảo trì và giai đoạn đóng băng

Lịch cửa sổ bảo trì mặc định ngoài giờ khám cao điểm, công bố trước trong cổng; hệ thống
cảnh báo xung đột khi hai thay đổi cùng chạm một phân hệ trong một đêm, hoặc thay đổi rơi vào
giai đoạn đóng băng như chốt quyết toán bảo hiểm y tế cuối tháng, kiểm kê dược hoặc ngày
khám đông theo mùa. Phân biệt rõ ba mốc trong mọi thông báo: giờ bắt đầu thi công, giờ ngừng
thật và giờ dự kiến khôi phục, kèm mốc quyết định quay lui nếu quá giờ.

### 5.3. Thông báo bảo trì tới đúng người

Thông báo hiển thị ngay trong cổng theo cơ sở và vai trò của người đăng nhập, không dựa
riêng vào màu mà có chữ trạng thái rõ ràng: sắp bảo trì, đang bảo trì, đã khôi phục. Nội dung
bắt buộc gồm: dịch vụ và chức năng bị ảnh hưởng, việc khoa phòng cần làm trước giờ ngừng
(hoàn tất nhập liệu dở, in danh sách dự phòng), cách làm việc trong lúc ngừng, đầu mối liên
hệ và thời điểm cập nhật tiếp theo. Người dùng đăng ký nhận tin theo phân hệ mình phụ trách,
theo mẫu trang trạng thái của Oracle Health và NHS England.

### 5.4. Quy trình giấy dự phòng và nhập bù

Mỗi cửa sổ bảo trì có ngừng thật phải gắn bộ biểu mẫu giấy đã phê duyệt, số thứ tự biểu mẫu
và người chịu trách nhiệm nhập bù. Sau khôi phục, danh sách nhập bù được đối chiếu đủ số
biểu mẫu đã phát, đã nhập, đã hủy; chênh lệch phải có giải trình trước khi đóng thay đổi.
Bản in chứa dữ liệu người bệnh được thu hồi, không để tại quầy sau ca trực.

### 5.5. Rà soát sau thay đổi và xác nhận khôi phục

Đóng thay đổi cần danh sách kiểm tra khôi phục: đăng nhập được, tra cứu danh mục đúng, in
phiếu được, kết nối bảo hiểm y tế và thanh toán hoạt động, nhật ký ghi vết bình thường.
Rà soát sau thay đổi ghi thời gian ngừng thật so với kế hoạch, sự cố phát sinh, có quay lui
hay không và bài học; thay đổi gây sự cố phải liên kết tới bản ghi sự cố của bàn hỗ trợ.

### 5.6. Bố cục màn hình mẫu 3

Màn hình lịch thay đổi dùng bảng toàn màn hình: cột mã thay đổi, tiêu đề, loại, phạm vi, cửa
sổ bảo trì, trạng thái, người phê duyệt; bộ lọc theo cơ sở, phân hệ, trạng thái và khoảng
ngày. Dải thông báo bảo trì nằm dưới thanh trên xanh `#003087`, nền trắng, chữ đen, một màu
xanh duy nhất cho liên kết và trạng thái chính, không thẻ nhiều màu, không hiệu ứng trang
trí. Mọi nhãn tiếng Việt có dấu đầy đủ, trạng thái đọc được bằng chữ khi in đen trắng và khi
dùng trình đọc màn hình.

### 5.7. Phân quyền và kiểm soát

Người đề xuất không tự phê duyệt thay đổi thường của mình; người thi công không tự đóng rà
soát sau thay đổi. Quyền xem lịch thay đổi mở cho mọi nhân viên đã đăng nhập, quyền tạo và
phê duyệt giới hạn theo vai trò quản trị; mọi chuyển trạng thái ghi nhật ký kiểm toán. Thông
báo bảo trì không chứa dữ liệu người bệnh và không gửi ra kênh ngoài cổng khi chưa có quyết
định riêng về kênh liên lạc.

## 6. Mẫu áp dụng và loại bỏ

### 6.1. Áp dụng

- Ba loại thay đổi chuẩn, thường, khẩn với thẩm quyền phê duyệt tương xứng rủi ro, theo thực
  hành ITIL và chính sách bệnh viện đã công bố.
- Lịch bảo trì công khai trước, tách giờ thi công khỏi giờ ngừng thật và ghi kết quả sau khi
  xong, theo NHS England.
- Trang trạng thái và đăng ký nhận thông báo theo phạm vi, theo Oracle Health.
- Thông báo ảnh hưởng theo từng chức năng và hệ tích hợp, chế độ dự phòng được nêu tên,
  theo thông báo ngừng hệ thống của nơi vận hành Epic và Oracle Health.
- Kiểm thử trong môi trường gần giống thật và đội trực sau triển khai cho thay đổi lớn, theo
  MEDITECH và chuẩn dịch vụ NHS.
- Kiểm soát thay đổi gắn với cam kết sẵn sàng đo được, theo TrakCare Managed Service.

### 6.2. Loại bỏ

- Không phê duyệt thay đổi bằng tin nhắn rời ngoài hệ thống; quyết định phải nằm trong bản
  ghi thay đổi.
- Không thông báo bảo trì chỉ bằng một dòng chữ chạy không ghi phạm vi ảnh hưởng và việc cần
  làm.
- Không dùng thay đổi khẩn cho việc đã biết trước nhưng để dồn tới hạn; tỷ lệ thay đổi khẩn
  cao là dấu hiệu quy trình hỏng, phải báo cáo.
- Không in danh sách người bệnh dự phòng không kiểm soát số lượng và không thu hồi.
- Không đóng thay đổi khi chưa xác nhận khôi phục và chưa đối chiếu nhập bù giấy.

## 7. Đề xuất P0–P2 đo được

### P0 — không thay đổi nào chạm giờ khám mà khoa phòng không biết

- Sổ đăng ký thay đổi với ba loại, trạng thái và người phê duyệt; đo bằng tỷ lệ thay đổi
  thường có phê duyệt trước giờ thi công đạt 100% trong báo cáo tháng.
- Dải thông báo bảo trì trong cổng theo cơ sở và vai trò, hiển thị tối thiểu ba ngày làm việc
  trước cửa sổ bảo trì thường; đo bằng kiểm tra hiển thị đúng phạm vi trên tài khoản mẫu của
  từng cơ sở.
- Cảnh báo xung đột cửa sổ bảo trì và giai đoạn đóng băng; đo bằng kịch bản kiểm thử hai
  thay đổi cùng phân hệ một đêm bị cảnh báo trước khi phê duyệt.

### P1 — ngừng có kế hoạch không làm đứt hồ sơ

- Bộ biểu mẫu giấy dự phòng gắn với từng cửa sổ bảo trì và đối chiếu nhập bù đủ 100% biểu mẫu
  đã phát trước khi đóng thay đổi.
- Danh sách kiểm tra khôi phục năm mục bắt buộc; đo bằng tỷ lệ thay đổi đóng có đủ xác nhận
  khôi phục đạt 100%.
- Thay đổi khẩn ghi bù và rà soát hồi tố trong một ngày làm việc; đo bằng báo cáo quá hạn
  bằng không mỗi tháng.

### P2 — học từ mỗi lần thay đổi

- Báo cáo tháng: số thay đổi theo loại, tỷ lệ thay đổi khẩn, thời gian ngừng thật so với kế
  hoạch, thay đổi gây sự cố và thay đổi phải quay lui; mục tiêu tỷ lệ thay đổi khẩn dưới 10%
  tổng số thay đổi sau hai quý vận hành.
- Đăng ký nhận thông báo theo phân hệ và xuất lịch bảo trì cho khoa phòng; đo bằng tỷ lệ
  khoa phòng có người đăng ký nhận tin đạt tối thiểu một người mỗi khoa.
- Đánh giá sau thay đổi lớn trong năm ngày làm việc, liên kết bài học vào quy trình thay đổi
  chuẩn tương ứng.

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- Vòng 74 không sửa mã nguồn, không tạo bảng dữ liệu, không gửi thông báo thật và không đổi
  lịch vận hành thật; đây là nghiên cứu và phê duyệt cấu trúc trước khi phát triển.
- Chưa có quyết định về kênh thông báo ngoài cổng như thư điện tử hay tin nhắn; mặc định chỉ
  thông báo trong cổng để tránh lộ dữ liệu và tránh phụ thuộc nhà cung cấp nhắn tin.
- Mốc thông báo ba ngày làm việc và tỷ lệ thay đổi khẩn dưới 10% là quyết định vận hành tự
  chọn để đo, cần bệnh viện xác nhận khi triển khai thật theo quy mô và lịch khám của mình.
- Chế độ chỉ đọc dự phòng như Epic hay 724Access cần hạ tầng sao chép dữ liệu riêng, ngoài
  phạm vi cổng quản trị dữ liệu nền; vòng này chỉ nêu tên nhu cầu và quy trình giấy thay thế.
- Nguồn về VNPT, Viettel và FPT chỉ đủ để khẳng định phạm vi sản phẩm và dịch vụ bảo trì, cập
  nhật; không suy diễn quy trình phê duyệt thay đổi nội bộ của họ.

## 9. Phê duyệt cấu trúc của senior

Theo vai trò senior tự phê duyệt, cấu trúc nghiên cứu vòng 74 theo mẫu 3 gồm: một sổ đăng ký thay đổi ba loại,
một lịch cửa sổ bảo trì có đóng băng và cảnh báo xung đột, một dải thông báo trong cổng theo
cơ sở và vai trò, quy trình giấy dự phòng có đối chiếu nhập bù và rà soát sau thay đổi bắt
buộc trước khi đóng. Lý do: đây là khoảng trống thật của cổng tại nền `f4aed0f63`, khớp thực
hành đã công bố của Epic, Oracle Health, MEDITECH, TrakCare và NHS England, cụ thể hóa nghĩa
vụ an toàn hệ thống thông tin theo cấp độ và tính liên tục hồ sơ bệnh án điện tử tại Việt
Nam, và đo được bằng tỷ lệ phê duyệt trước, đối chiếu nhập bù và quá hạn rà soát hồi tố.
Điều kiện khi phát triển: giữ nền trắng trong, một xanh `#003087`, menu ngang, không thanh
bên, nội dung toàn màn hình, tiếng Việt có dấu đầy đủ, trạng thái không dựa riêng vào màu,
người đề xuất không tự phê duyệt và thông báo không chứa dữ liệu người bệnh.

## 10. Nguồn tham khảo

### Hạng A — chính thức

- NHS England Digital, lịch bảo trì và ngừng có kế hoạch của dịch vụ xử lý dữ liệu:
  https://digital.nhs.uk/data-and-information/data-tools-and-services/data-services/improving-our-data-processing-services/release-notes
- NHS England Digital, bảo trì dịch vụ và ngừng có kế hoạch:
  https://digital.nhs.uk/services/access-and-store-digital-patient-documents/help-and-guidance/service-maintenance-and-planned-downtime
- NHS England Digital, thông tin dịch vụ trực tiếp và cảnh báo e-Referral Service:
  https://digital.nhs.uk/services/e-referral-service/live-service-information-and-alerts
- NHS Digital Service Manual, vận hành dịch vụ tin cậy:
  https://service-manual.nhs.uk/standards-and-technology/service-standard-points/14-operate-a-reliable-service
- Oracle, hỗ trợ Oracle Health và trang trạng thái dịch vụ gồm bảo trì có kế hoạch:
  https://www.oracle.com/corporate/acquisitions/cerner/support/
- InterSystems, TrakCare Managed Service và kiểm soát thay đổi:
  https://prod.intersystems.psdops.com/resources/trakcare-managed-service-datasheet/
- InterSystems, TrakCare hosted services tại NHS Borders:
  https://www.intersystems.com/uk/success-stories/trakcare-hosted-services-solution-offers-world-class-reliability-cost-savings-and-peace-of-mind-to-nhs-borders/
- VNPT, hệ sinh thái y tế số và VNPT HIS:
  https://vnptit.vn/en/products/health
- Viettel Solutions, phần mềm quản lý bệnh viện Viettel HIS:
  https://solutions.viettel.vn/vi/search
- FPT, đồng hành Bệnh viện Quân y 105 với hệ sinh thái FPT.eHospital:
  https://fpt.com/vi/tin-tuc/fpt-dong-hanh-benh-vien-quan-y-105-day-manh-chuyen-doi-so-voi-he-sinh-thai-fpt-ehospital
- Thông tư 13/2025/TT-BYT hướng dẫn triển khai hồ sơ bệnh án điện tử (bản PDF):
  https://medic.com.vn/storage/2026/07/ThongTu13_2025_TT-BYT-1.pdf

### Hạng B — nơi vận hành hệ thống thật và chính sách bệnh viện

- University of Virginia Health System, thông báo ngừng Epic có kế hoạch:
  https://sites.healthsystem.virginia.edu/status/scheduled-downtime-notification-epic-sunday-11-1-100am-edt-100am-est-1-hour/
- Northern Light Health, thông báo ngừng Oracle Cerner Millennium có kế hoạch:
  https://hi.northernlighthealth.org/EHR-Updates/Oracle-Health-(Cerner)-EHR-Updates-(1)/Previous-Month(s)/February-2026/February-5-February-11,-2026.aspx
- CereCore, nâng cấp MEDITECH Expanse 2.1 lên 2.2 tại Decatur County Memorial Hospital:
  https://cerecore.net/results/meditech-expanse-2.1-to-2.2-upgrade-decatur-county-memorial-hospital
- Hendrick Health Center, chính sách quản lý thay đổi theo ITIL:
  https://hendrickhealth.policystat.com/policy/20559202/print/Hendrick%20Health%20Center%20Change%20Management%20Policy.pdf
- West Suffolk NHS Foundation Trust, thông báo gián đoạn công nghệ thông tin có kế hoạch:
  https://systemalerts.wsh.nhs.uk/notices/miknxg2cl0kp43fe-planned-interruption-to-it-services-between-3-00am-4-30am-on-wednesday-4-march-2026
- Trung tâm Y tế khu vực Đức Linh, yêu cầu báo giá bảo trì và cập nhật VNPT-HIS:
  https://trungtamyteduclinh.vn/Download.aspx?File=/Uploads/files/Y%C3%AAu%20c%E1%BA%A7u%20b%C3%A1o%20gi%C3%A1%20VNPT.pdf

### Hạng C — phân tích và so sánh thứ cấp

- Becker's Hospital Review, nâng cấp Epic tại Children's Hospital of Philadelphia:
  https://www.beckershospitalreview.com/healthcare-information-technology/ehrs/epic-success-how-children-s-hospital-of-philadelphia-mastered-its-ehr-update/
- Phân tích chu kỳ nâng cấp và quản lý thay đổi Epic:
  https://pharmacystandards.org/cpia/section-21-5-epic-upgrade-cycle-change-management/
- Phân tích ngừng hệ thống Oracle Health và trình xem dự phòng 724Access:
  https://sparetire.io/oracle-health-downtime/
- Phân tích giải pháp ngừng hệ thống cho bệnh viện MEDITECH:
  https://sparetire.io/meditech-downtime-solutions/
- Tổng quan quản lý thay đổi theo ITIL, cửa sổ bảo trì và đóng băng:
  https://treehouseintheforest.nl/fundamentals/itsm/change-enablement.html
- Phân tích cấp độ an toàn hệ thống thông tin theo Nghị định 85/2016/NĐ-CP:
  https://cloud.vnpt.vn/en/blog/an-toan-thong-tin-cap-do-3-theo-quy-dinh-cua-chinh-phu-1669
