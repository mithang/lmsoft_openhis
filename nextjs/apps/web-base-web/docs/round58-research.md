# Nghiên cứu sản phẩm tương tự vòng 58 — web-base-web (phân quyền, danh mục, quản trị)

> Nghiên cứu liên tục theo nguyên tắc đã chốt: trước khi thiết kế giao diện, trải nghiệm và
> luồng nghiệp vụ phải nghiên cứu hệ thống thật tương tự, đối chiếu bối cảnh Việt Nam, rồi
> mới đề xuất cải tiến. Tài liệu này chỉ ghi nghiên cứu và đề xuất có thứ tự ưu tiên cho các
> vòng sau; vòng 58 không sửa mã nguồn, không sửa cấu hình và không chạm dữ liệu vận hành.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền dùng chung, danh mục, cấu hình và phân quyền người dùng |
| Nền mã nguồn | `V2.2` tại `0e6de25e3` |
| Nhánh nghiên cứu | `dot-r58-baseweb-researchb` (worktree `~/workspace/wt-r58-researchb`, sparse chỉ thư mục tài liệu) |
| Ngày lập | 31/12/2026 |
| Phạm vi đối chiếu | Mô hình phân quyền, vòng đời tài khoản, quản trị danh mục dùng chung, lưu vết kiểm toán, ký điện tử và hướng thị giác mẫu 3 |
| Hệ thống đối chiếu | Epic, Oracle Health EHR, MEDITECH Expanse, InterSystems TrakCare, hệ thống thiết kế NHS, VNPT, Viettel và FPT tại Việt Nam |

## 1. Phương pháp và giới hạn trung thực

1. **Chỉ dùng nguồn công khai.** Không đăng nhập được vào hệ thống thương mại của hãng nào,
   nên tài liệu này không mô tả màn hình nội bộ của Epic, Oracle Health, MEDITECH, TrakCare,
   VNPT, Viettel hay FPT như thể đã nhìn thấy trực tiếp. Nhận định được rút từ tài liệu chính
   thức, trang sản phẩm công khai, hệ thống thiết kế công khai và văn bản pháp quy Việt Nam.
2. **Phân hạng nguồn.** Hạng A là tài liệu chính thức của hãng, cơ quan nhà nước hoặc hệ
   thống thiết kế công khai. Hạng B là nghiên cứu, hồ sơ triển khai hoặc tài liệu đối tác
   mô tả sản phẩm thật. Hạng C là trang giới thiệu thương mại, chỉ dùng để biết định vị sản
   phẩm, không dùng để kết luận chất lượng giao diện hay mức độ hoàn thiện chức năng.
3. **Không sao chép giao diện có bản quyền.** Chỉ rút mẫu thiết kế và mẫu quản trị phổ quát
   — mẫu vai trò, phạm vi tổ chức, hiệu lực theo thời gian, lưu vết, bảng dày — rồi áp vào
   hướng thị giác người dùng đã chọn là mẫu 3.
4. **Phân biệt ẩn menu với phân quyền thật.** Bài học lặp lại ở mọi hệ thống lớn: menu chỉ là
   cách trình bày lối vào; quyền xem, nhập, sửa, hủy và khôi phục phải được kiểm tra ở phía
   máy chủ trên từng hành động và từng phạm vi dữ liệu. Ẩn nút mà không chặn hành động tương
   ứng ở máy chủ không phải là phân quyền.

## 2. Epic — tách quyền, bố cục và cấu hình; mẫu bảo mật (security template)

Epic là ví dụ rõ nhất cho nguyên tắc **tách ba lớp thường bị trộn lẫn** trong các cổng quản
trị tự phát triển:

- **Lớp quyền:** người dùng được gán lớp bảo mật và mẫu bảo mật (security template) theo
  chức danh, khoa phòng và nhiệm vụ. Mẫu bảo mật gom sẵn một bộ quyền đã được duyệt; quản trị
  viên gán mẫu cho người dùng thay vì tích từng quyền lẻ cho từng tài khoản. Ngoại lệ ngoài
  mẫu phải là ngoại lệ có chủ đích, có lý do và có thời hạn, không trở thành cách cấp quyền
  thường ngày.
- **Lớp bố cục:** không gian làm việc, hoạt động và thanh điều hướng được cá nhân hóa theo
  vai trò và sở thích người dùng. Bố cục quyết định người dùng *nhìn thấy lối vào nào trước*,
  nhưng không quyết định người dùng *được phép làm gì*. Đổi bố cục không được làm thay đổi
  quyền, và mất quyền thì bố cục còn sót lối vào cũng không mở được chức năng.
- **Lớp cấu hình:** định nghĩa hệ thống, danh mục gốc và tham số vận hành nằm ở tầng cấu
  hình dùng chung, có quy trình duyệt thay đổi riêng, tách khỏi hồ sơ từng người dùng. Sửa
  cấu hình dùng chung là thay đổi có ảnh hưởng toàn viện, không phải thao tác tiện tay trên
  một tài khoản.

Bài học áp dụng cho `web-base-web`:

1. Xây **mẫu vai trò theo chức danh Việt Nam** (xem mục 9) làm đơn vị cấp quyền chính; cấp
   quyền lẻ trực tiếp cho tài khoản chỉ là ngoại lệ có hạn và có lưu vết.
2. Tách rõ ba màn hình quản trị: gán quyền (mẫu vai trò, phạm vi), bố cục menu theo vai trò,
   và cấu hình hệ thống dùng chung — không gộp thành một biểu mẫu dài khó kiểm soát.
3. Mọi thay đổi mẫu bảo mật phải xem trước được danh sách tài khoản bị ảnh hưởng, vì sửa một
   mẫu là sửa quyền của hàng loạt người cùng lúc.

## 3. Oracle Health EHR — Position, Organization, Role Profile; hiệu lực và trạng thái không hoạt động

Mô hình quản trị người dùng của Oracle Health EHR (dòng Millennium, nay thuộc Oracle Health)
gắn quyền với ba trục độc lập thay vì một vai trò phẳng duy nhất:

- **Position (vị trí công tác):** chức danh và nhiệm vụ chuyên môn của nhân viên, là căn cứ
  để suy ra nhóm quyền mặc định.
- **Organization (tổ chức):** cơ sở, khoa, phòng và cây tổ chức mà nhân viên thuộc về; đây là
  trục giới hạn *phạm vi dữ liệu* được xem và thao tác, không chỉ là thông tin hành chính.
- **Role Profile (hồ sơ vai trò):** bộ quyền và cấu hình làm việc gắn với tổ hợp vị trí và
  tổ chức, cho phép cùng một chức danh ở hai cơ sở có phạm vi khác nhau mà không phải nhân
  bản tài khoản.

Hai cơ chế đi kèm đặc biệt quan trọng với bệnh viện:

- **Hiệu lực theo thời gian (effective dating):** quan hệ người dùng — vị trí — tổ chức —
  vai trò có ngày bắt đầu và ngày kết thúc hiệu lực. Luân chuyển khoa, kiêm nhiệm có thời
  hạn, nghỉ thai sản, hợp đồng ngắn hạn đều biểu diễn bằng khoảng hiệu lực, không bằng cách
  sửa đè hồ sơ cũ.
- **Trạng thái không hoạt động (inactive) thay cho xóa cứng:** bản ghi hết hiệu lực được
  chuyển sang không hoạt động và vẫn truy vết được. Xóa cứng phá vỡ chuỗi kiểm toán: không
  còn trả lời được câu hỏi "tại thời điểm đó, ai có quyền gì, ở khoa nào".

Bài học áp dụng cho `web-base-web`:

1. Quyền hiệu dụng của một tài khoản = mẫu vai trò theo chức danh × phạm vi cơ sở/khoa ×
   khoảng hiệu lực. Ba trục này phải hiển thị tách bạch trên màn hình tài khoản.
2. Không xóa cứng tài khoản, vai trò hay quan hệ gán quyền đã từng có hiệu lực; chỉ khóa,
   hết hiệu lực hoặc chuyển không hoạt động, kèm lý do và người thực hiện.
3. Màn hình kiểm tra quyền cần trả lời được theo thời điểm: chọn một ngày trong quá khứ và
   xem quyền hiệu dụng tại ngày đó, phục vụ thanh tra và giải trình sự cố.

## 4. MEDITECH Expanse — từ điển Person/Menu và đồng bộ Active Directory

MEDITECH Expanse quản trị người dùng qua hệ thống **từ điển (dictionary)** dùng chung, trong
đó hai từ điển đáng học nhất với cổng dữ liệu nền là:

- **Person dictionary (từ điển nhân sự/người dùng):** một bản ghi người duy nhất là gốc cho
  tài khoản đăng nhập, chữ ký, quyền truy cập và thông tin liên hệ trên toàn hệ thống. Một
  người, một định danh gốc; các phân hệ tham chiếu về cùng bản ghi thay vì tự tạo bản sao.
- **Menu dictionary (từ điển menu):** cấu trúc menu và lối vào chức năng được định nghĩa tập
  trung trong từ điển, gán cho nhóm người dùng theo vai trò. Menu là dữ liệu cấu hình có
  quản trị, không phải mã cứng rải rác trong từng màn hình.

Về định danh doanh nghiệp, MEDITECH hỗ trợ **đồng bộ với Active Directory (AD sync)** và đăng
nhập một lần: tài khoản, trạng thái kích hoạt và thuộc tính cơ bản được đồng bộ từ thư mục
định danh của bệnh viện, để khi nhân viên nghỉ việc hoặc chuyển bộ phận, việc khóa tài khoản
ở AD kéo theo khóa quyền truy cập hệ thống y tế, thay vì chờ quản trị viên nhớ khóa thủ công
ở từng ứng dụng.

Bài học áp dụng cho `web-base-web`:

1. Giữ một **định danh nhân sự gốc duy nhất** xuyên các cổng; tránh để mỗi cổng tự sinh tài
   khoản rời rạc cho cùng một người.
2. Menu theo vai trò là dữ liệu cấu hình tập trung, sửa một nơi, có phiên bản và lưu vết;
   nhưng như đã nêu ở mục 1, menu không thay thế kiểm tra quyền ở máy chủ.
3. Lộ trình định danh nên tính sẵn đồng bộ AD/LDAP một chiều từ thư mục bệnh viện về hệ
   thống (tạo mới, khóa, mở khóa, đổi khoa), kèm báo cáo đối soát tài khoản mồ côi — tài
   khoản còn hoạt động nhưng không còn nhân sự tương ứng.

## 5. TrakCare — vai trò, dữ liệu gốc (master data) và lưu vết kiểm toán (audit)

InterSystems TrakCare nhấn mạnh ba trụ cột quản trị phù hợp trực tiếp với cổng dữ liệu nền:

- **Phân quyền theo vai trò trên một mô hình dữ liệu chung:** các phân hệ lâm sàng, hành
  chính và chuyên khoa dùng chung một mô hình dữ liệu và một lần đăng nhập; vai trò quyết
  định chức năng và phạm vi dữ liệu, thay vì mỗi phân hệ tự quản một bộ tài khoản riêng.
- **Quản trị dữ liệu gốc (master data):** danh mục dùng chung — cơ cấu tổ chức, nhân sự,
  thuốc, dịch vụ, bảng giá — được quản trị tập trung như dữ liệu gốc có chủ sở hữu rõ ràng,
  quy trình duyệt thay đổi và phân phối xuống các phân hệ, tránh tình trạng mỗi nơi một bản
  danh mục lệch nhau.
- **Lưu vết kiểm toán (audit trail):** thao tác trên dữ liệu quan trọng được ghi vết ai làm,
  lúc nào, từ đâu, giá trị trước và sau. Lưu vết là chức năng của nền tảng, áp dụng đồng
  nhất, không phải tính năng tùy chọn từng màn hình tự cài.

Bài học áp dụng cho `web-base-web`:

1. Cổng dữ liệu nền phải tự coi mình là **nơi quản trị dữ liệu gốc** của toàn hệ thống: mỗi
   danh mục cần chủ sở hữu nghiệp vụ, quy trình duyệt sửa đổi và lịch sử phiên bản.
2. Lưu vết phải là dịch vụ nền dùng chung cho mọi thao tác ghi của cổng, ghi cả giá trị
   trước/sau và lý do thay đổi đối với dữ liệu nhạy cảm.
3. Một lần đăng nhập, một định danh, nhiều cổng: quyền ở cổng này và các cổng chuyên môn
   phải suy ra từ cùng một mô hình vai trò và phạm vi, không cấp rời rạc từng nơi.

## 6. NHS — màu sắc, WCAG AA và nguyên tắc không dựa riêng vào màu

Hệ thống thiết kế NHS (Anh) là chuẩn tham chiếu công khai tốt nhất cho hướng thị giác mẫu 3
vì nó được xây cho môi trường y tế công, ưu tiên rõ ràng và nghiêm túc hơn trang trí:

- **Một màu xanh chủ đạo có kỷ luật:** xanh NHS `#005eb8` là màu nhận diện chính; xanh đậm
  `#003087` dùng cho thanh trên, tiêu đề và điểm nhấn trang trọng. Nền chủ yếu là trắng và
  xám nhạt; màu chỉ xuất hiện ở nơi cần dẫn hướng hoặc báo trạng thái, không rải khắp màn
  hình thành nhiều mảng màu cạnh tranh nhau.
- **Tương phản đạt WCAG AA:** văn bản thường đạt tỉ lệ tương phản tối thiểu 4.5:1, văn bản
  lớn và thành phần giao diện đạt tối thiểu 3:1. Đây là ngưỡng kiểm chứng được bằng công
  cụ, không phải cảm nhận chủ quan "nhìn rõ".
- **Không dựa riêng vào màu (do not rely on colour alone):** trạng thái, lỗi và cảnh báo
  phải kèm chữ, biểu tượng hoặc vị trí rõ ràng. Ví dụ: không chỉ tô đỏ ô lỗi mà phải có dòng
  chữ mô tả lỗi; không chỉ chấm xanh/đỏ cho trạng thái tài khoản mà phải ghi "Đang hoạt
  động" hoặc "Đã khóa" bằng chữ. Người mù màu và bản in đen trắng vẫn đọc được đầy đủ.
- **Trạng thái tập trung (focus) nhìn thấy rõ:** người dùng bàn phím luôn biết mình đang ở
  đâu; đây là yêu cầu khả dụng bắt buộc trong môi trường bệnh viện, nơi nhiều thao tác nhập
  liệu thực hiện hoàn toàn bằng bàn phím.

Bài học áp dụng cho `web-base-web`: khóa bảng màu vào hai xanh `#003087` và `#005eb8` trên
nền trắng/xám, kiểm tra tương phản tự động trong quy trình kiểm thử, và rà soát mọi trạng
thái chỉ-bằng-màu để bổ sung nhãn chữ đi kèm.

## 7. Bối cảnh Việt Nam — VNPT, Viettel, FPT; Thông tư 13/2025/TT-BYT; danh mục BHYT; ký điện tử

### 7.1. Định vị của các nhà cung cấp trong nước

- **VNPT** (VNPT HIS, VNPT EMR) nhấn mạnh hồ sơ bệnh án điện tử đạt chuẩn Bộ Y tế, liên thông
  dữ liệu và tuân thủ văn bản pháp quy về bệnh án điện tử, trong đó có yêu cầu phân quyền
  chi tiết theo Thông tư 13/2025/TT-BYT.
- **Viettel** (Viettel HIS) định vị hệ thống quản lý bệnh viện tổng thể, quản trị tập trung
  cho bệnh viện và chuỗi cơ sở, gắn với hạ tầng và bảo mật của tập đoàn viễn thông.
- **FPT** (FPT eHospital 2.0) định vị nền tảng bệnh viện điện tử với quản trị vận hành, dữ
  liệu và trải nghiệm người dùng hiện đại, hướng tới bệnh viện số toàn diện.

Điểm chung đáng học không nằm ở khẩu hiệu mà ở yêu cầu thị trường Việt Nam đặt ra cho mọi
nhà cung cấp: tuân thủ văn bản Bộ Y tế, liên thông bảo hiểm y tế (BHYT), ký điện tử hợp lệ
và triển khai được tại bệnh viện thật với đội ngũ quản trị mỏng. Cổng quản trị vì vậy phải
dễ vận hành bởi quản trị viên bệnh viện, không đòi hỏi chuyên gia của hãng cho thao tác
thường ngày như cấp tài khoản hay cập nhật danh mục.

### 7.2. Phân quyền theo Thông tư 13/2025/TT-BYT

Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử đặt yêu cầu phân quyền chi tiết, tách bạch
từng loại thao tác trên hồ sơ và dữ liệu: **xem, nhập, sửa, hủy và khôi phục** là các quyền
riêng, cấp riêng theo vai trò và phạm vi, kèm lưu vết đầy đủ. Hệ quả thiết kế:

1. Mô hình quyền không được dừng ở hai mức "đọc" và "ghi". Hủy và khôi phục là quyền nhạy
   cảm riêng, thường chỉ cấp cho vai trò quản trị hoặc trưởng bộ phận, và luôn kèm lý do.
2. Sửa dữ liệu đã chốt hoặc đã ký không phải là sửa đè: phải đi qua quy trình hủy/khôi phục
   hoặc lập bản đính chính, giữ nguyên bản gốc để đối chiếu.
3. Mọi thao tác xem dữ liệu nhạy cảm cũng có thể cần lưu vết, không chỉ thao tác ghi, phục
   vụ kiểm tra truy cập trái thẩm quyền.

### 7.3. Danh mục dùng chung BHYT

Danh mục dùng chung phục vụ giám định và thanh toán BHYT — thuốc, vật tư y tế, dịch vụ kỹ
thuật, chẩn đoán, cơ sở khám chữa bệnh và các bảng mã liên quan — do cơ quan bảo hiểm xã
hội và Bộ Y tế ban hành, cập nhật theo đợt, có hiệu lực theo thời gian. Quản trị danh mục
trong cổng dữ liệu nền vì vậy phải hỗ trợ:

- **Phiên bản và hiệu lực:** mỗi đợt cập nhật là một phiên bản có ngày hiệu lực; dữ liệu cũ
  vẫn tra được theo phiên bản tại thời điểm phát sinh, không bị ghi đè mất dấu.
- **Ánh xạ mã nội bộ với mã dùng chung:** mã nội bộ bệnh viện và mã BHYT là hai không gian
  mã khác nhau; quan hệ ánh xạ phải quản trị được, báo cáo được mã chưa ánh xạ.
- **Kiểm tra trước khi áp dụng:** nhập danh mục mới phải có bước kiểm tra trùng, thiếu, sai
  định dạng và báo cáo chênh lệch so với phiên bản hiện hành trước khi kích hoạt.

### 7.4. Ký điện tử

Ký điện tử trong bệnh án điện tử và văn bản quản trị phải bảo đảm: xác thực người ký bằng
chứng thư số, ghi thời gian ký tin cậy, toàn vẹn nội dung sau ký (phát hiện mọi sửa đổi),
lưu trữ chữ ký cùng tài liệu để kiểm chứng lâu dài và hiển thị rõ trạng thái đã ký/chưa ký
bằng chữ, không chỉ bằng màu. Tài liệu đã ký không sửa trực tiếp; muốn thay đổi phải hủy
theo quy trình có lưu vết và lập bản mới, hoặc đính chính theo quy định.

## 8. Kết luận hướng thị giác — mẫu 3: trắng, một xanh, menu ngang, toàn màn hình, bảng dày

Tổng hợp đối chiếu quốc tế và trong nước củng cố hướng mẫu 3 người dùng đã chọn, đồng thời
làm rõ các ràng buộc đi kèm để mẫu 3 không chỉ là đổi màu:

1. **Trắng trong, nghiêm túc, một xanh duy nhất:** nền trắng và xám nhạt chiếm phần lớn diện
   tích; xanh đậm `#003087` cho thanh trên và tiêu đề, xanh `#005eb8` cho liên kết, nút
   chính và điểm nhấn. Không dải màu trang trí, không thẻ nhiều màu, không hiệu ứng gây
   nhiễu trong màn hình nghiệp vụ.
2. **Menu ngang, không thanh bên:** điều hướng chính nằm ngang dưới thanh trên, nhường toàn
   bộ chiều ngang còn lại cho nội dung. Nhóm chức năng nhiều cấp dùng menu xổ xuống rõ ràng,
   trạng thái mục đang chọn thể hiện bằng chữ đậm và gạch chân, không chỉ bằng màu nền.
3. **Nội dung toàn màn hình:** bảng và biểu mẫu dùng hết chiều ngang khả dụng, không gom
   cụm vào giữa trang. Màn hình quản trị là nơi làm việc với hàng trăm dòng danh mục; khoảng
   trống trang trí hai bên là lãng phí trực tiếp.
4. **Bảng dày, đọc nhanh:** mật độ dòng cao nhưng vẫn phân biệt được từng dòng bằng đường kẻ
   mảnh và nền xen kẽ rất nhạt; tiêu đề cột cố định khi cuộn; mã số căn trái với phông đơn
   cách, số lượng và tiền căn phải; trạng thái ghi bằng chữ kèm màu phụ trợ; thao tác theo
   dòng gom vào một cột cuối, không rải nút khắp bảng.
5. **Khả dụng kiểm chứng được:** tương phản WCAG AA, trạng thái tập trung rõ, nhãn chữ cho
   mọi trạng thái, thao tác chính làm được bằng bàn phím. Đây là tiêu chí nghiệm thu, không
   phải khẩu hiệu.

## 9. Đề xuất ưu tiên cho các vòng sau

Thứ tự dưới đây xếp theo rủi ro pháp lý và vận hành giảm được trên mỗi đơn vị công sức, không
xếp theo độ dễ trình diễn.

| Ưu tiên | Hạng mục | Phạm vi tối thiểu | Tiêu chí nghiệm thu đo được |
| --- | --- | --- | --- |
| P0 | **Nhật ký kiểm toán (audit log)** | Ghi mọi thao tác ghi và thao tác xem nhạy cảm: ai, lúc nào, từ địa chỉ nào, hành động gì, đối tượng nào, giá trị trước/sau, lý do với hủy/khôi phục; tra cứu theo tài khoản, đối tượng và khoảng thời gian; không sửa/xóa nhật ký qua giao diện | Thử một thao tác sửa, một thao tác hủy, một thao tác khôi phục trên dữ liệu mẫu đánh dấu rõ; cả ba xuất hiện trong nhật ký với đủ trường và giá trị trước/sau đúng |
| P0 | **Vòng đời tài khoản** | Tạo mới, kích hoạt, khóa, mở khóa, hết hiệu lực, chuyển không hoạt động; ngày hiệu lực bắt đầu/kết thúc; lý do bắt buộc khi khóa và khi hết hiệu lực; không xóa cứng tài khoản đã có lịch sử | Tài khoản hết hiệu lực không đăng nhập được nhưng lịch sử thao tác cũ vẫn tra được; báo cáo liệt kê đúng tài khoản sắp hết hiệu lực trong 30 ngày |
| P0 | **Mẫu vai trò theo chức danh Việt Nam** | Bộ mẫu sẵn: quản trị hệ thống, quản trị danh mục, trưởng khoa, bác sĩ, điều dưỡng, dược sĩ, kế toán BHYT, nhân viên tiếp đón, kiểm toán chỉ xem; mỗi mẫu gồm quyền xem/nhập/sửa/hủy/khôi phục theo nhóm chức năng; xem trước tài khoản bị ảnh hưởng khi sửa mẫu | Cấp tài khoản mới bằng mẫu hoàn thành trong một màn hình; sửa mẫu hiển thị đúng danh sách tài khoản bị ảnh hưởng trước khi lưu |
| P0 | **Phạm vi khoa/cơ sở và truy cập khẩn cấp (break-glass)** | Quyền gắn phạm vi cơ sở và khoa/phòng; ngoài phạm vi mặc định bị chặn ở máy chủ; break-glass cho tình huống cấp cứu: bắt buộc nhập lý do, quyền mở tạm thời có thời hạn, cảnh báo ngay cho quản trị và ghi nhật ký riêng để hậu kiểm | Tài khoản khoa A không xem được dữ liệu khoa B khi gọi trực tiếp hành động ở máy chủ; mỗi lần break-glass sinh một bản ghi hậu kiểm chưa đóng cho tới khi quản trị xác nhận |
| P1 | **Danh mục BHYT theo phiên bản** | Nhập danh mục dùng chung theo đợt, phiên bản và ngày hiệu lực, báo cáo chênh lệch trước kích hoạt, ánh xạ mã nội bộ — mã BHYT, báo cáo mã chưa ánh xạ, tra cứu theo phiên bản tại thời điểm | Nạp một đợt danh mục mẫu: báo cáo chênh lệch đúng số dòng thêm/sửa/ngừng; dữ liệu cũ vẫn tra ra theo phiên bản cũ sau khi kích hoạt phiên bản mới |
| P1 | **Nhập/xuất Excel có kiểm soát** | Mẫu tệp nhập chuẩn cho từng danh mục, kiểm tra toàn bộ tệp trước khi ghi, báo cáo lỗi theo dòng/cột, không ghi dở dang; xuất Excel đúng phạm vi quyền và bộ lọc đang xem, ghi nhật ký xuất dữ liệu | Tệp nhập có dòng lỗi bị từ chối toàn bộ kèm báo cáo chỉ đúng dòng lỗi; tệp xuất khớp bộ lọc và xuất hiện trong nhật ký kiểm toán |
| P1 | **Ký điện tử** | Ký văn bản và hồ sơ quản trị bằng chứng thư số, thời gian ký, kiểm chứng toàn vẹn, hiển thị trạng thái ký bằng chữ, quy trình hủy/đính chính sau ký có lưu vết | Sửa nội dung sau ký bị phát hiện khi kiểm chứng; tài liệu đã ký không sửa trực tiếp được qua giao diện lẫn hành động máy chủ |
| P2 | **Báo cáo quản trị** | Báo cáo tài khoản theo trạng thái và phạm vi, quyền hiệu dụng theo thời điểm, nhật ký thao tác nhạy cảm, danh mục chưa ánh xạ BHYT, tài khoản mồ côi; xuất Excel/PDF đúng phạm vi quyền | Mỗi báo cáo đối chiếu khớp số liệu truy vấn trực tiếp trên dữ liệu mẫu; tài khoản ngoài phạm vi không xuất được báo cáo của cơ sở khác |

Ghi chú phụ thuộc: nhật ký kiểm toán (P0) là nền cho break-glass hậu kiểm, ký điện tử và báo
cáo quản trị, nên làm trước. Mẫu vai trò và phạm vi khoa/cơ sở cần chốt cùng nhau vì quyền
hiệu dụng là tích của hai trục. Danh mục BHYT theo phiên bản và nhập/xuất Excel dùng chung
một bộ máy kiểm tra tệp nhập, nên thiết kế một lần cho cả hai.

## 10. Điều không làm

1. Không sao chép giao diện, biểu tượng hay bố cục độc quyền của hãng nào; chỉ áp mẫu quản
   trị và mẫu thiết kế phổ quát vào mẫu 3.
2. Không coi ẩn menu, ẩn nút là phân quyền; mọi hành động đều kiểm tra quyền và phạm vi ở
   máy chủ, kể cả khi gọi trực tiếp ngoài giao diện.
3. Không xóa cứng tài khoản, vai trò, danh mục hay nhật ký đã có lịch sử; chỉ hết hiệu lực,
   không hoạt động hoặc hủy có lưu vết.
4. Không cấp quyền hủy/khôi phục rộng rãi theo mặc định; đây là quyền nhạy cảm theo tinh
   thần Thông tư 13/2025/TT-BYT, cấp riêng và hậu kiểm được.
5. Không trình bày dữ liệu mẫu, dữ liệu giả lập đánh dấu rõ là dữ liệu thật trong bất kỳ
   báo cáo hay buổi giới thiệu nào.

## 11. Nguồn tham khảo

1. NHS Design System — Colour (màu `#003087`, `#005eb8`, tương phản và nguyên tắc không dựa
   riêng vào màu): https://service-manual.nhs.uk/design-system/styles/colour
2. Oracle Health — tài liệu Oracle Health EHR trên cổng tài liệu Oracle (mô hình vị trí, tổ
   chức, hồ sơ vai trò, hiệu lực và trạng thái không hoạt động): https://docs.oracle.com —
   tìm theo "Oracle Health EHR".
3. CereCore — giới thiệu và triển khai MEDITECH Expanse (từ điển nhân sự/menu, đồng bộ thư
   mục định danh): https://cerecore.net — tìm theo "MEDITECH Expanse".
4. FPT Information System — FPT eHospital 2.0: https://fpt-is.com/en/ehospital-2-0/
5. VNPT — hồ sơ bệnh án điện tử VNPT EMR và yêu cầu phân quyền theo Thông tư 13/2025/TT-BYT:
   https://vnpt.vn — tìm theo "EMR" và "Thông tư 13".
6. Epic, InterSystems TrakCare và Viettel HIS — trang sản phẩm và tài liệu công khai của
   hãng (mẫu bảo mật và tách lớp quyền/bố cục/cấu hình của Epic; vai trò, dữ liệu gốc và
   lưu vết của TrakCare; định vị quản trị tập trung của Viettel). Nguồn hạng B/C, chỉ dùng
   cho mẫu quản trị phổ quát như đã nêu ở mục 1.
