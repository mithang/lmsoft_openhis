# Nghiên cứu vòng 61 — web-base-web: nhập/xuất Excel an toàn cho danh mục nền

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 61 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không sửa cấu hình vận hành, không chạm dữ liệu thật.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: người dùng, cơ sở, ứng dụng, từ điển, cấu hình toàn cục, danh mục thuốc, danh mục thu phí |
| Nền mã nguồn | `45e64ca5b` |
| Nhánh nghiên cứu | `dot-r61-baseweb-research` (worktree `~/workspace/wt-r61-research`) |
| Ngày lập | 31/12/2026 |
| Chủ đề đào sâu | **Nhập/xuất Excel an toàn cho danh mục nền** — chủ đề chưa đào sâu ở vòng 54 (0 lần nhắc Excel), vòng 58 (chỉ nhắc 3 lần) và vòng 60 (0 lần nhắc); vòng 54/58/60 đã chốt mô hình vai trò, bố cục, mật độ bảng, tìm kiếm và kiểm toán nên vòng 61 không lặp lại các phần đó |
| Hướng thị giác | Mẫu 3 người dùng đã chọn: thanh trên xanh biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, trắng trong và nghiêm túc, một màu xanh duy nhất |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

1. **Chỉ dùng nguồn công khai, tra cứu trực tiếp trong vòng này** bằng tìm kiếm và mở trang
   nguồn. Không đăng nhập được vào hệ thống thương mại của hãng nào, nên không mô tả màn hình
   nội bộ của Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel hay FPT như thể đã nhìn
   thấy trực tiếp.
2. **Phân hạng nguồn.** Hạng A: tài liệu chính thức của hãng, cơ quan nhà nước, hệ thống thiết
   kế công khai (NHS, GOV.UK, Oracle, OWASP). Hạng B: tài liệu đối tác triển khai, cộng đồng
   kỹ thuật của hãng, phân tích pháp lý thứ cấp mô tả sản phẩm hoặc văn bản thật. Hạng C: trang
   giới thiệu thương mại — chỉ dùng để biết định vị, không kết luận chất lượng giao diện.
3. **Nói rõ giới hạn của từng nguồn.** Tài liệu nhập hàng loạt của Oracle trích ở đây là tài
   liệu doanh nghiệp của Oracle, không phải tài liệu riêng của Oracle Health EHR; nó được dùng
   vì mẫu "tệp lỗi sửa rồi nhập lại" là mẫu quản trị phổ quát của chính hãng, không phải bằng
   chứng về màn hình Oracle Health. Tương tự, bài cộng đồng InterSystems là kinh nghiệm triển
   khai TrakCare của một kỹ sư, không phải tài liệu chính thức của InterSystems.
4. **Không sao chép giao diện có bản quyền.** Chỉ rút mẫu quản trị phổ quát — tệp mẫu có phiên
   bản, kiểm tra thử không ghi, tệp lỗi sửa rồi nhập lại, đối soát sau nhập, nhật ký theo lô —
   rồi áp vào mẫu 3.
5. **Hiện trạng cổng đọc từ mã nguồn tại nền `45e64ca5b`:** cổng đã có xuất Excel nhân viên
   thật qua API gốc (`src/components/BaseDot160Tools.tsx`, chọn cột như bản gốc, nhận nội dung
   tệp dạng base64 rồi tải xuống); chưa thấy giao diện nhập danh mục từ tệp Excel/CSV trong
   `src` (tìm "Excel/xlsx/csv/nhập từ tệp" chỉ ra chức năng xuất nêu trên và các trường nghiệp
   vụ trùng chữ). Vì vậy vòng 61 thiết kế phía nhập và chuẩn hoá phía xuất, không giả định đã có.

## 2. Vì sao nhập/xuất Excel là nghiệp vụ lõi của cổng này

Danh mục nền (thuốc, thu phí, khoa phòng, từ điển) ở bệnh viện Việt Nam luôn đến từ tệp:
danh mục dùng chung bảo hiểm y tế, bảng giá viện phí, danh mục thuốc thầu. Người quản trị
không gõ tay hàng nghìn dòng; họ nhận tệp, sửa trong Excel, rồi nạp vào. Hai rủi ro đối xứng:

- **Phía nhập:** một tệp sai có thể ghi đè hàng loạt mã đang dùng cho khám chữa bệnh và thanh
  toán bảo hiểm y tế trong vài giây, nhanh hơn mọi thao tác sửa tay.
- **Phía xuất:** tệp xuất mang dữ liệu ra khỏi hệ thống (nhân viên, giá, danh mục); quyền xem
  trên màn hình không đồng nghĩa quyền mang cả bảng đi, và ô dữ liệu bắt đầu bằng ký tự công
  thức có thể chạy như công thức khi đồng nghiệp mở tệp.

Chuẩn dữ liệu đầu ra bảo hiểm y tế hiện hành là Quyết định 130/QĐ-BYT ngày 18/01/2023 (sửa đổi
bởi Quyết định 4750/QĐ-BYT và 3176/QĐ-BYT), thay Quyết định 4210/QĐ-BYT đã hết hiệu lực từ
01/7/2024 (hạng B) [16]. Hệ quả cho cổng này: mã danh mục nạp sai không chỉ sai nội bộ mà còn
làm hồ sơ giám định bị từ chối, nên nhập danh mục phải kiểm tra mã dùng chung ngay tại điểm
nhập, không đợi tới lúc kết xuất XML mới phát hiện.

## 3. Epic — nhập là thay đổi có phê duyệt, có đường lui

Tài liệu đối tác triển khai Epic (hạng B) mô tả tiện ích nhập (Import) nạp dữ liệu theo định
dạng chính xác vào tệp gốc (master file) hoặc danh sách hằng số (category list); tiện ích chỉ
kiểm tra lỗi cơ bản, ngoài ra nó tạo mới hoặc **ghi đè đúng những gì tệp chỉ định** [1]. Khuyến
nghị vận hành rút ra rất cụ thể:

1. Chỉ kéo phần dữ liệu thêm hoặc sửa, kèm đủ thông tin nhận diện bản ghi để người khác phân
   tích và phê duyệt; xuất toàn bảng ra Excel (Jxport) là lựa chọn có sẵn nhưng không phải
   mặc định an toàn nhất.
2. Xác định ai bị ảnh hưởng, xin phê duyệt và nhờ họ kiểm chứng tác động trước khi nhập, vì
   tệp gốc dùng chung cho nhiều phân hệ — sửa một chỗ lan xuống nhiều nơi.
3. Luôn thử nhập ở môi trường không phải vận hành thật trước.
4. Chuẩn bị sẵn **tệp nhập ngược (back-out)** để đưa dữ liệu về trạng thái gốc nếu sai.
5. Excel là công cụ phân tích chính (sắp xếp, lọc, nối các tệp gốc liên kết theo mã), nên tệp
   mẫu phải thân thiện với việc rà soát trong Excel chứ không chống lại nó.

Bài học cho `web-base-web`: nhập danh mục là một **thay đổi quản trị có phê duyệt và có đường
lui**, không phải nút "tải lên" tiện tay. Tối thiểu phải có xem trước chênh lệch (thêm/sửa/
không đổi), người phê duyệt khác người nạp đối với danh mục nhạy cảm, và khả năng hoàn tác
theo lô.

## 4. Oracle — tệp lỗi sửa rồi nhập lại, quyền riêng cho nhập hàng loạt

Tài liệu chính thức của Oracle về nhập cập nhật hàng loạt (hạng A) cho mẫu xử lý lỗi hoàn
chỉnh nhất trong các nguồn công khai [2][3]:

- Khi quá trình kết thúc "hoàn thành có lỗi", hệ thống sinh **tệp lỗi dạng bảng tính** tải được
  từ lịch sử nhập hoặc từ thư thông báo.
- Tệp lỗi có trang hướng dẫn, trang chính và trang cho từng nhóm dòng; **cột đầu tiên ghi lỗi
  của từng bản ghi**, các cột nhận diện và cột công thức là chỉ đọc, không được đổi tên, đổi
  thứ tự hay xoá.
- Người dùng sửa ngay trong tệp lỗi, chọn hành động cập nhật cho từng dòng, xoá cột lỗi rồi
  **nhập lại chính tệp đó** — không phải gõ lại từ đầu hay đoán dòng nào đã vào.
- Nhập hàng loạt cần **quyền riêng** (cho phép tạo hàng loạt / cho phép sửa hàng loạt), tách
  khỏi quyền sửa từng bản ghi; lịch sử nhập lưu mọi tệp đã nạp và kết quả của nó.

Bài học: lỗi nhập phải trả về **đúng định dạng người dùng đã gửi, kèm lỗi theo từng dòng và
từng cột**, sửa xong nạp lại được ngay; đồng thời quyền nhập hàng loạt là quyền độc lập, có
lịch sử lô để truy vết.

## 5. MEDITECH Expanse — từ điển là dữ liệu ánh xạ, không phải bảng chép tay

Tài liệu đối tác về chuyển đổi sang MEDITECH Expanse (hạng B) nhấn mạnh chuyển dữ liệu không
phải xuất/nhập đơn thuần mà là trích xuất — biến đổi — nạp (ETL): các bộ dữ liệu như mã chỉ
định, mã kết quả, nhóm chẩn đoán và các từ điển khác được **ánh xạ** từ giá trị hệ thống cũ
sang giá trị hệ thống mới, và khâu quản trị ngữ nghĩa (semantic management) thường là chỗ nhà
cung cấp yếu nhất nên cần tự động hoá một phần [9].

Bài học: tệp nhập danh mục phải mang **cả mã nguồn và mã đích** khi có ánh xạ (mã nội bộ ↔ mã
dùng chung bảo hiểm y tế), và màn hình kiểm tra thử phải báo rõ dòng nào chưa ánh xạ được thay
vì âm thầm tạo mã mới trùng nghĩa.

## 6. TrakCare/IRIS — kiểm tra thử không ghi, nhật ký theo lô, đối soát sau nạp

Kinh nghiệm triển khai dữ liệu vào hệ thống thông tin bệnh viện chạy trên IRIS (TrakCare) của
cộng đồng InterSystems (hạng B) [4]:

1. Định nghĩa định dạng tệp và tệp mẫu từ sớm; định dạng ngày tháng phải nhất quán toàn tệp vì
   tệp thường sinh từ Excel và người dùng phổ thông dễ sai định dạng ngày.
2. **Luôn có cờ kiểm tra thử**: một chế độ chỉ kiểm tra, không ghi; một chế độ ghi thật. Không
   bao giờ bỏ qua kiểm tra trước khi nạp, và nhật ký lỗi phải chỉ đúng bản ghi lỗi.
3. Nhật ký chi tiết, tra cứu được: mốc thời gian, tên tệp, bản ghi, trạng thái.
4. Khi ghi: đủ trường bắt buộc, ghi thời điểm tạo/sửa, dùng **tài khoản hệ thống riêng cho
   tác vụ tự động/nhập dữ liệu** để tách hành động máy khỏi hành động người trong nhật ký.
5. **Đối soát sau nạp**: so số lượng bản ghi, kiểm tra tổng kiểm (checksum) từng trường, kiểm
   tra toàn vẹn tham chiếu giữa nguồn và đích.

Trang sản phẩm TrakCare (hạng C) định vị một mô hình dữ liệu duy nhất và khả năng nhập/xuất dữ
liệu qua chuẩn mở [5] — chỉ dùng để biết định vị, không kết luận chất lượng.

## 7. NHS và GOV.UK — tải tệp rõ ràng, tóm tắt lỗi có liên kết

Hệ thống thiết kế NHS (hạng A) quy định thành phần tải tệp: chỉ yêu cầu tải lên khi thật cần
cho dịch vụ; cho phép chọn tệp bằng nút hoặc kéo thả; nếu giới hạn loại tệp hay dung lượng thì
phải nói rõ trong chữ gợi ý ngay tại ô chọn tệp, và thông báo lỗi phải cụ thể theo từng trạng
thái lỗi [6]. GOV.UK (hạng A) yêu cầu khi có lỗi kiểm tra phải hiện **tóm tắt lỗi ở đầu trang
kèm liên kết tới từng trường lỗi**, đồng thời hiện lỗi cạnh trường, và chuyển tiêu điểm bàn
phím tới tóm tắt lỗi [7].

Áp vào nhập danh mục: giới hạn định dạng/dung lượng/số dòng viết ngay dưới ô chọn tệp; sau
kiểm tra thử, tóm tắt lỗi ở đầu vùng kết quả với số dòng lỗi theo nhóm, mỗi nhóm liên kết tới
bảng chi tiết dòng lỗi; không dựa riêng vào màu để báo trạng thái dòng.

## 8. An toàn phía xuất — chèn công thức bảng tính (CSV/formula injection)

OWASP (hạng A) cảnh báo: ô dữ liệu bắt đầu bằng `=`, `+`, `-`, `@`, ký tự tab hoặc xuống dòng
sẽ bị phần mềm bảng tính hiểu là công thức khi mở tệp xuất; dữ liệu do người dùng nhập mà xuất
ra không trung hoà có thể chạy công thức trên máy đồng nghiệp mở tệp, kể cả rò rỉ nội dung
bảng tính khác [8]. Cách xử lý chuẩn: trung hoà tại điểm ghi tệp xuất (không cắt ký tự ở đầu
vào, vì tên/mã hợp lệ có thể bắt đầu bằng các ký tự đó), và kiểm tra lại sau vòng lưu/mở lại
bằng Excel vì một số cách thoát bị Excel gỡ khi lưu.

Với cổng này, xuất Excel nhân viên đã có thật nên đây là việc kiểm chứng ngay được: tên nhân
viên, ghi chú hay mã bắt đầu bằng các ký tự trên phải xuất ra dạng chữ thuần, và tệp xuất phải
ghi nhật ký ai xuất, lúc nào, bao nhiêu dòng, theo điều kiện lọc nào.

## 9. Việt Nam — VNPT, Viettel, FPT và pháp lý liên quan

- **VNPT** (hạng C): trang sản phẩm VNPT Home & Clinic nêu xuất báo cáo PDF/Excel, quản trị dữ
  liệu gốc (cơ cấu tổ chức, tài khoản theo vai trò, danh mục dịch vụ, thuốc, giá) [10]. Chỉ
  biết định vị: xuất Excel và quản trị danh mục là kỳ vọng mặc định của khách hàng trong nước.
- **Viettel** (hạng B/C): danh mục chức năng Viettel HIS công khai liệt kê đầy đủ phân hệ quản
  lý bệnh viện gồm bảo hiểm y tế, dược, viện phí [12] — bằng chứng yêu cầu mua sắm thật, không
  phải bằng chứng về chất lượng màn hình nhập tệp.
- **FPT** (hạng C): FPT eHospital định vị kết nối dữ liệu bảo hiểm y tế, dược quốc gia, thanh
  toán điện tử [11] — danh mục nền phải khớp các cổng ngoài, củng cố yêu cầu kiểm tra mã dùng
  chung tại điểm nhập ở mục 2.
- **Thông tư 13/2025/TT-BYT** (hiệu lực 21/7/2025): cơ sở khám chữa bệnh phải có giải pháp bảo
  mật, khả năng phục hồi và truy xuất dữ liệu; phân tích thứ cấp (hạng B) cụ thể hoá thành
  phân quyền theo vai trò/khoa phòng, tách quyền xem — sửa — ký, và ghi vết mọi thao tác truy
  cập kể cả chỉ xem [13][14]. Nhập/xuất hàng loạt là thao tác truy cập và thay đổi dữ liệu, nên
  thuộc phạm vi ghi vết này.
- **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân (hiệu lực 01/7/2023): biện pháp bảo vệ
  áp dụng từ khi bắt đầu và suốt quá trình xử lý, gồm biện pháp quản lý và kỹ thuật; dữ liệu
  chỉ lưu trong thời gian phù hợp mục đích (hạng A/B, nguồn cơ quan nhà nước) [15]. Tệp xuất
  chứa dữ liệu nhân viên/người bệnh là một bản sao dữ liệu cá nhân rời hệ thống: phải có mục
  đích, quyền riêng, nhật ký và thời hạn lưu của chính tệp xuất/lô nhập.

## 10. Thiết kế chuẩn cho nhập/xuất danh mục trên mẫu 3

### 10.1. Luồng nhập năm bước, không ghi trước khi người dùng thấy chênh lệch

1. **Tải tệp mẫu có phiên bản:** mỗi danh mục có tệp mẫu `.xlsx` ghi rõ phiên bản mẫu, ngày
   hiệu lực, cột bắt buộc, kiểu dữ liệu, ví dụ một dòng đúng và trang hướng dẫn; mẫu cũ bị từ
   chối với thông báo nêu phiên bản hiện hành.
2. **Chọn tệp:** một tệp mỗi lô; chữ gợi ý ngay tại ô chọn tệp ghi định dạng được nhận, dung
   lượng tối đa và số dòng tối đa (đề xuất mặc định: tối đa 10 MB và 20.000 dòng mỗi lô, vượt
   thì chia lô); kéo thả là tiện ích thêm, nút chọn tệp là đường chính dùng được bằng bàn phím.
3. **Kiểm tra thử không ghi (dry-run):** máy chủ kiểm tra toàn tệp và trả báo cáo: tổng dòng,
   dòng thêm mới, dòng sửa, dòng không đổi, dòng lỗi theo nhóm (thiếu trường bắt buộc, trùng
   mã trong tệp, mã đã tồn tại, mã tham chiếu không có, sai kiểu/ngày, vượt độ dài, chưa ánh
   xạ mã dùng chung). Bước này ghi 0 bản ghi — đo được bằng số bản ghi trước/sau.
4. **Xem chênh lệch và phê duyệt:** bảng chênh lệch toàn màn hình, lọc theo trạng thái dòng;
   danh mục nhạy cảm (giá thu phí, thuốc, mã bảo hiểm y tế) cần người phê duyệt khác người nạp;
   nút ghi thật chỉ bật khi còn 0 dòng lỗi hoặc người dùng chọn rõ "ghi các dòng đúng, bỏ dòng
   lỗi" kèm lý do.
5. **Ghi theo lô và đối soát:** ghi trong một giao dịch theo lô hoặc theo từng đoạn có điểm
   kiểm; sau ghi hiện đối soát số lượng nguồn/đích và tổng kiểm; lô có mã lô, tệp gốc lưu kèm
   dấu băm (hash), người nạp, người duyệt, thời điểm, số dòng từng loại; hoàn tác theo lô
   khôi phục giá trị trước của các dòng đã sửa và vô hiệu hoá dòng đã thêm, không xoá cứng.

### 10.2. Tệp lỗi sửa rồi nhập lại

Khi còn dòng lỗi, hệ thống cho tải tệp lỗi cùng định dạng mẫu: cột đầu tiên là lỗi của dòng
(ghi chữ đầy đủ, không chỉ tô màu), các cột nhận diện chỉ đọc, sửa xong nạp lại chính tệp đó
và hệ thống nhận diện đây là vòng sửa của cùng lô. Thông báo lỗi theo từng ô phải nêu vị trí
dòng/cột và cách sửa, ví dụ "Dòng 128, cột Mã khoa: mã đã tồn tại ở cơ sở này".

### 10.3. Quyền tách riêng và nhật ký theo lô

Bốn quyền độc lập, kiểm tra ở máy chủ trên từng hành động (ẩn nút không phải phân quyền):
quyền xem danh mục, quyền sửa từng bản ghi, **quyền nhập hàng loạt**, **quyền xuất tệp**.
Nhật ký ghi hai lớp như vòng 60 đã chốt, cộng thêm sự kiện lô: tải mẫu, kiểm tra thử, phê
duyệt, ghi thật, hoàn tác, xuất tệp — mỗi sự kiện đủ người, thời điểm, mã lô, tên tệp, dấu băm,
số dòng và điều kiện lọc khi xuất. Tệp gốc của lô và tệp xuất có thời hạn lưu ghi rõ, hết hạn
thì xoá tệp nhưng giữ nhật ký.

### 10.4. Chuẩn phía xuất

Xuất đúng tập đang lọc trên màn hình (nói rõ số dòng sẽ xuất trước khi bấm), cột xuất chọn
được như xuất Excel nhân viên hiện có, ô chữ bắt đầu bằng `= + - @` hoặc ký tự điều khiển phải
được trung hoà thành chữ thuần, mã có số 0 ở đầu giữ nguyên dạng chữ, ngày xuất theo định
dạng ngày/tháng/năm hiển thị nhưng giá trị ô là ngày thật để sắp xếp được. Tên tệp chứa tên
danh mục, cơ sở và mốc thời gian; không chứa dữ liệu cá nhân trong tên tệp.

### 10.5. Trình bày trên mẫu 3

Thanh trên `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình; vùng nhập nằm trong
trang danh mục tương ứng chứ không mở cửa sổ nổi che bảng; bảng chênh lệch và bảng lỗi dùng
mật độ, phân trang và tìm kiếm đã chốt ở vòng 60; trạng thái dòng ghi thành chữ (Thêm mới /
Sửa / Không đổi / Lỗi) kèm màu phụ trợ, không dựa riêng vào màu; tóm tắt lỗi ở đầu vùng kết
quả có liên kết tới từng nhóm lỗi và nhận tiêu điểm bàn phím theo GOV.UK.

## 11. Quyết định áp dụng và không áp dụng cho mẫu 3

### 11.1. Áp dụng

1. Kiểm tra thử không ghi trước mọi lần ghi thật, kèm báo cáo chênh lệch thêm/sửa/không đổi/lỗi.
2. Tệp mẫu có phiên bản và trang hướng dẫn; tệp lỗi sửa rồi nhập lại cùng định dạng.
3. Quyền nhập hàng loạt và quyền xuất tệp tách khỏi quyền xem/sửa, kiểm tra ở máy chủ.
4. Nhật ký theo lô đủ mã lô, dấu băm tệp, người nạp, người duyệt, số dòng; hoàn tác theo lô
   không xoá cứng.
5. Trung hoà chèn công thức ở mọi tệp xuất; giữ mã dạng chữ để không mất số 0 đầu.
6. Kiểm tra mã dùng chung bảo hiểm y tế và ánh xạ mã nguồn ↔ mã đích ngay tại kiểm tra thử.
7. Giới hạn định dạng/dung lượng/số dòng ghi ngay tại ô chọn tệp; tóm tắt lỗi có liên kết.

### 11.2. Không áp dụng

1. Không nhập thẳng ghi đè toàn bảng kiểu xuất toàn bộ rồi nạp lại không xem chênh lệch —
   Epic cho thấy tiện ích nhập ghi đè đúng những gì tệp chỉ định, rủi ro nằm ở người nạp [1].
2. Không nhận tệp có macro (`.xlsm`) và không chạy công thức trong tệp nhập; ô công thức bị
   từ chối hoặc đọc giá trị đã lưu kèm cảnh báo rõ, không âm thầm tính lại.
3. Không cho xuất toàn bộ dữ liệu cá nhân chỉ vì có quyền xem; xuất là quyền riêng, có nhật
   ký và giới hạn phạm vi theo cơ sở/khoa như quyền xem.
4. Không dùng màu đơn độc để báo dòng lỗi, không báo lỗi chung chung kiểu "tệp không hợp lệ"
   mà không chỉ dòng/cột.
5. Không sao chép giao diện hay thuật ngữ riêng của hãng nào; chỉ áp mẫu quản trị phổ quát
   vào mẫu 3 trắng nghiêm túc, một xanh `#003087`.

## 12. Đề xuất ưu tiên P0–P2 đo được

### P0 — làm trước, chặn rủi ro ghi đè và rò rỉ

1. Kiểm tra thử không ghi cho một danh mục thí điểm (danh mục thu phí): tệp 1.000 dòng có 10
   dòng lỗi cố ý phải báo đúng 10 dòng lỗi theo dòng/cột và số bản ghi trong cơ sở dữ liệu
   thay đổi bằng 0 sau kiểm tra thử.
2. Quyền nhập hàng loạt và quyền xuất tệp tách riêng, kiểm tra ở máy chủ: tài khoản chỉ có
   quyền xem gọi trực tiếp hành động nhập/xuất ngoài giao diện phải bị từ chối 100% trong bộ
   kiểm thử quyền.
3. Trung hoà chèn công thức cho xuất Excel nhân viên hiện có: bộ kiểm thử với các giá trị bắt
   đầu bằng `=`, `+`, `-`, `@`, tab phải cho ô chữ thuần khi mở lại bằng bảng tính, 0 ô chạy
   thành công thức.
4. Nhật ký lô nhập/xuất đủ mã lô, dấu băm, người, thời điểm, số dòng; truy vấn theo mã lô trả
   đủ chuỗi sự kiện kiểm tra thử → phê duyệt → ghi thật.

### P1 — nâng chất lượng vận hành hằng ngày

1. Tệp mẫu có phiên bản cho mọi danh mục nhập được; nạp mẫu cũ bị từ chối kèm thông báo nêu
   phiên bản hiện hành trong 100% trường hợp kiểm thử.
2. Tệp lỗi sửa rồi nhập lại: vòng sửa thứ hai của cùng lô chỉ còn các dòng từng lỗi, không
   tạo trùng các dòng đã ghi đúng ở vòng đầu (đo bằng số mã trùng bằng 0).
3. Hoàn tác theo lô: sau hoàn tác, đối soát số lượng và tổng kiểm trở về đúng giá trị trước lô
   đối với các dòng đã sửa; dòng đã thêm chuyển trạng thái ngừng dùng, không xoá cứng.
4. Phê duyệt hai người cho danh mục giá/thuốc/mã bảo hiểm y tế: người nạp không tự duyệt được
   lô của mình, kiểm thử ở máy chủ.

### P2 — hoàn thiện để cạnh tranh dài hạn

1. Ánh xạ mã nguồn ↔ mã dùng chung bảo hiểm y tế có màn hình rà soát dòng chưa ánh xạ, tỉ lệ
   dòng chưa ánh xạ hiển thị trước khi ghi.
2. Đối soát tự động sau nạp (số lượng, tổng kiểm từng trường, toàn vẹn tham chiếu) và báo cáo
   lô theo tháng: số lô, tỉ lệ dòng lỗi vòng đầu, thời gian từ kiểm tra thử tới ghi thật.
3. Hết hạn lưu tệp gốc/tệp xuất tự động xoá tệp, giữ nhật ký; báo cáo tệp quá hạn bằng 0.
4. Đo tác vụ thật trước/sau: nạp bảng giá 500 dòng từ lúc nhận tệp tới lúc ghi xong, đếm số
   lần bấm và số vòng sửa tệp; mục tiêu giảm ít nhất một vòng sửa so với cách sửa tay từng dòng.

## 13. Phê duyệt cấu trúc của senior và quy trình vòng 61

**Senior tự duyệt cấu trúc:** chủ đề vòng 61 là nhập/xuất Excel an toàn cho danh mục nền,
không lặp mô hình vai trò (vòng 58), bố cục/mật độ/tìm kiếm/kiểm toán (vòng 60) hay sáu chủ đề
vòng 54. Cấu trúc tài liệu được phê duyệt theo thứ tự: phương pháp và phân hạng nguồn → lý do
nghiệp vụ → bằng chứng từng hệ thống thật (Epic, Oracle, MEDITECH, TrakCare, NHS/GOV.UK,
OWASP, VNPT/Viettel/FPT) → pháp lý Việt Nam → thiết kế chuẩn năm bước trên mẫu 3 → quyết định
áp dụng/không áp dụng → đề xuất P0–P2 đo được. Mọi đề xuất đều có cách đo bằng số (dòng lỗi,
số bản ghi thay đổi, tỉ lệ từ chối quyền, tổng kiểm), không đề xuất cảm tính. Hướng thị giác
giữ nguyên mẫu 3: thanh trên `#003087`, menu ngang, không thanh bên, toàn màn hình, trắng
nghiêm túc.

Quy trình sáu bước của vòng 61:

1. **Planning:** chọn chủ đề chưa lặp bằng cách đếm lần nhắc Excel ở vòng 54/58/60; xác định
   hiện trạng cổng (đã có xuất Excel nhân viên, chưa có nhập danh mục từ tệp).
2. **Review:** đối chiếu phạm vi với vòng 54/58/60 để không lặp; phân hạng nguồn trước khi viết.
3. **Development:** tra cứu internet thật, mở trang nguồn kiểm chứng, viết tài liệu này và bài
   kiểm tra bảo vệ (guard) nguồn/quyết định.
4. **Testing:** chạy guard `tests/unit/round61-research.test.ts`, kiểm tra tiếng Việt đủ dấu,
   không ký tự CJK, đủ nguồn và quyết định.
5. **Review:** tự rà soát tính trung thực của nguồn (ghi rõ giới hạn Oracle doanh nghiệp và
   bài cộng đồng InterSystems), tính đo được của P0–P2.
6. **Publishing:** commit trên nhánh `dot-r61-baseweb-research`, không merge, không push, chờ
   cấp trên kiểm chứng và hợp nhất.

## 14. Nguồn tham khảo

1. Hạng B — Impact Advisors, hướng dẫn nhập dữ liệu vào Epic (tệp gốc, phê duyệt, thử ngoài
   vận hành, tệp nhập ngược): https://www.impact-advisors.com/article/epic-importing-helpful-guidelines/
2. Hạng A — Oracle, định dạng tệp lỗi của nhập cập nhật hàng loạt (tài liệu doanh nghiệp của
   Oracle, dùng cho mẫu tệp lỗi phổ quát): https://docs.oracle.com/cd/F74686_01/help/user/en/10310975.htm
3. Hạng A — Oracle, dùng lại tệp lỗi để nhập lại và quyền tạo hàng loạt:
   https://docs.oracle.com/cd/G18097_01/English/User_Guides/user_bp/10317691.htm
4. Hạng B — Cộng đồng InterSystems, kinh nghiệm chuyển dữ liệu vào hệ thống thông tin bệnh viện
   trên IRIS/TrakCare (cờ kiểm tra thử, nhật ký, đối soát):
   https://community.intersystems.com/post/what-i%E2%80%99ve-learned-multiple-data-migrations
5. Hạng C — InterSystems TrakCare, trang sản phẩm (một mô hình dữ liệu, nhập/xuất qua chuẩn mở):
   https://www.intersystems.com/sg/resources/drive-clinical-business-outcomes-intersystems-trakcare/
6. Hạng A — NHS, thành phần tải tệp: https://service-manual.nhs.uk/design-system/components/file-upload
7. Hạng A — GOV.UK, tóm tắt lỗi: https://design-system.service.gov.uk/components/error-summary/
8. Hạng A — OWASP, chèn công thức qua tệp bảng tính (CSV Injection):
   https://owasp.github.io/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/07-Injection/21-CSV_Injection
9. Hạng B — Chuyển đổi sang MEDITECH Expanse, ánh xạ từ điển và ETL:
   https://www.rldatix.com/en-nam/wp-content/uploads/sites/4/2026/02/Switching-to-MEDITECH-EXPANSE-Preserving-Data-at-the-Point-of-Care.pdf
10. Hạng C — VNPT Home & Clinic (xuất PDF/Excel, quản trị dữ liệu gốc, phân quyền theo vai trò):
    https://vnptit.vn/en/products/health/home-clinic
11. Hạng C — FPT eHospital kết nối bảo hiểm y tế và dược quốc gia:
    https://fpt-is.com/en/fpt-is-proposes-digital-tech-solutions-for-the-private-healthcare-sector/
12. Hạng B/C — Viettel HIS, danh mục chức năng phần mềm quản lý bệnh viện:
    https://solutions.viettel.vn/wp-content/uploads/2019/11/Tinh-nang-HIS_1.pdf
13. Hạng B — Phân quyền truy cập hồ sơ bệnh án điện tử theo Thông tư 13/2025/TT-BYT:
    https://myhospital.vn/tin-tuc/phan-quyen-truy-cap-ho-so-benh-an-dien-tu/
14. Hạng B — Nhật ký truy vết bệnh án điện tử và trách nhiệm lưu vết:
    https://myhospital.vn/tin-tuc/nhat-ky-truy-vet-benh-an-dien-tu/
15. Hạng A/B — Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân (nguồn cơ quan nhà nước):
    https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-y-te.aspx?CateID=0&ItemID=20467&OtItem=date
16. Hạng B — Chuẩn dữ liệu đầu ra bảo hiểm y tế Quyết định 130/QĐ-BYT thay Quyết định
    4210/QĐ-BYT: https://myhospital.vn/tin-tuc/gui-du-lieu-xml-4210-cong-giam-dinh-bhyt/
