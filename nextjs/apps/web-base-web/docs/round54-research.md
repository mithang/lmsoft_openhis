# Nghiên cứu sản phẩm tương tự vòng 54 — web-base-web (quản trị hệ thống, danh mục, phân quyền)

> Nghiên cứu liên tục theo nguyên tắc người dùng chốt ngày 31/12/2026: trước khi thiết kế
> giao diện, trải nghiệm và luồng nghiệp vụ phải nghiên cứu hệ thống thật tương tự, đối chiếu
> hiện trạng cổng, rồi mới đề xuất cải tiến. Tài liệu này chỉ ghi nghiên cứu và đề xuất có thứ
> tự ưu tiên cho các vòng sau; vòng 54 không sửa mã nguồn trong `src`.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền dùng chung: cơ sở, ứng dụng hệ thống, từ điển, cấu hình toàn cục, dữ liệu cơ bản, danh mục thuốc, danh mục thu phí, phục hồi chức năng, quản trị người dùng |
| Nền mã nguồn | `V2.2` tại `2aba93792` |
| Nhánh nghiên cứu | `dot-r54-baseweb-research` (worktree `~/workspace/wt-r54-research`) |
| Ngày lập | 31/12/2026 |
| Phạm vi đối chiếu | Bố cục, mật độ hiển thị, bảng, tìm kiếm, phân trang, thông báo lỗi; cộng thêm phân quyền và lưu vết vì đó là nghiệp vụ lõi của cổng này |
| Tài liệu tiền nhiệm | `docs/ux-redesign-senior-approve.md` (30/12/2026) — hồ sơ nghiên cứu và phê duyệt thiết kế lại trải nghiệm; tài liệu vòng 54 không lặp lại hồ sơ đó mà đào sâu sáu chủ đề trên và cập nhật hiện trạng sau khi mẫu 3 đã áp dụng |

## 1. Phương pháp và giới hạn trung thực

1. **Nguồn công khai, phân hạng độ tin cậy.** Không đăng nhập được vào hệ thống thương mại
   của hãng nào, nên tài liệu này không mô tả chi tiết màn hình nội bộ của Epic, Oracle Health,
   MEDITECH, TrakCare, VNPT HIS, Viettel HIS hay FPT eHospital như thể đã nhìn thấy. Mỗi nhận
   định đều gắn nguồn ở mục 7 và được phân hạng:
   - **Hạng A** — tài liệu chính thức của hãng hoặc cơ quan nhà nước, hướng dẫn hệ thống thiết
     kế công khai (NHS, GOV.UK, Carbon), văn bản pháp quy Việt Nam.
   - **Hạng B** — nghiên cứu khả dụng đã công bố, hồ sơ mời báo giá của bệnh viện thật mô tả
     yêu cầu chức năng đối với sản phẩm cụ thể, nghiên cứu tình huống có số đo.
   - **Hạng C** — trang giới thiệu thương mại của hãng hoặc bài tổng hợp thị trường; chỉ dùng
     để biết định vị sản phẩm, không dùng để kết luận về chất lượng giao diện.
2. **Hiện trạng cổng đọc từ mã nguồn tại nền `2aba93792`**, không suy từ tài liệu cũ: khung
   trang `src/components/Shell.tsx` (715 dòng), bộ máy danh mục `src/components/BaseCrudClient.tsx`
   (2.454 dòng), duyệt phân trang phía máy chủ `src/components/ServerPagedBrowse.tsx` (482 dòng),
   hộp cảnh báo `src/components/Mau3Alert.tsx`, lớp kiểu `src/app/globals.css`, 38 trang trong
   `src/app`. Số dòng và hành vi trích trong tài liệu đều kiểm chứng trực tiếp trên cây mã này.
3. **Không sao chép giao diện có bản quyền** của hãng nào; chỉ rút mẫu thiết kế phổ quát
   (thanh công cụ bảng, phân trang, tóm tắt lỗi, mật độ dòng) và áp vào hướng thị giác người
   dùng đã chọn: mẫu 3 — thanh trên xanh biển đậm `#003087`, menu ngang, không thanh bên, nội
   dung toàn màn hình, trắng trong nghiêm túc, một màu xanh duy nhất.

## 2. Bài học từ hệ thống thật tương tự

### 2.1. Quốc tế: Epic, Oracle Health, MEDITECH, TrakCare

- **Tìm kiếm là chức năng hạng nhất, không phải tiện ích phụ.** Nghiên cứu khả dụng trên Epic
  ghi nhận 72% người tham gia đánh giá cao tính năng tìm kiếm trong hồ sơ, đồng thời phàn nàn
  lặp lại về quá nhiều lần bấm, cuộn quá nhiều, bộ lọc mặc định che mất thông tin quan trọng,
  trạng thái không rõ và không tuỳ biến được (hạng B) [1][2]. Oracle Health công bố thế hệ hồ
  sơ bệnh án điện tử mới với tìm kiếm hội thoại tích hợp và điều hướng bằng giọng nói, thông tin
  tổ chức theo tình trạng, vai trò và bối cảnh chăm sóc để giảm thời gian rà soát hồ sơ (hạng A,
  tuyên bố của hãng) [3]. TrakCare giới thiệu trợ lý bắt đầu bằng một ô tìm kiếm kiểu web cho
  kết quả tức thời, để người dùng tập trung vào việc thay vì cách thao tác (hạng A) [4].
  Bài học cho cổng quản trị dữ liệu nền: thao tác thường xuyên nhất là "tìm đúng một mã" —
  tìm kiếm phải xuyên danh mục, tức thời và khoan dung với cách gõ, chứ không bắt đi qua menu.
- **Ít lần bấm đo được, không nói suông.** Nghiên cứu tình huống MEDITECH Expanse tại một bệnh
  viện 99 giường đo được giảm 33% số lần bấm mỗi tác vụ (101 xuống 68), giảm 60.000 điểm ảnh
  di chuyển chuột và điểm khả dụng SUS 88,13 so với ngưỡng chấp nhận 68, sau 120 ngày vận hành
  (hạng B) [5][6]. Bài học: mỗi cải tiến giao diện của cổng này nên kèm một tác vụ đo được
  (tìm một mã thuốc, khoá một tài khoản, cấp quyền một ứng dụng cho một cơ sở) đếm số lần bấm
  và thời gian trước/sau, thay vì chỉ chụp ảnh màn hình.
- **Một mô hình dữ liệu, một lần đăng nhập, phân quyền theo vai trò.** TrakCare nhấn mạnh các
  phân hệ lâm sàng, hành chính và chuyên khoa dùng chung một mô hình dữ liệu, một lần đăng nhập
  cho truy cập theo vai trò tới mọi khu vực, giao diện nhất quán giúp tăng năng suất và đơn giản
  hoá đào tạo (hạng A) [4][7]. Đây đúng là vai trò của `web-base-web` trong họ OpenHIS: sửa một
  mã danh mục hay một quyền ứng dụng ở đây lan xuống mọi cổng còn lại, nên giao diện phải làm
  cho phạm vi ảnh hưởng nhìn thấy được trước khi lưu.
- **Mật độ cao là đặc sản của hệ thống bệnh viện, nhưng phải có kỷ luật.** Epic được mô tả là
  mạnh và dày thông tin, đường cong học tập cao nhưng hiệu quả khi đã quen; MEDITECH Expanse
  ngược lại được khen giao diện sạch, ít lần bấm, thân thiện di động (hạng C, bài tổng hợp thị
  trường) [8]. Hai cực này cho thấy mật độ không phải mục tiêu tự thân: người quản trị danh mục
  cần nhìn nhiều dòng để rà soát, nhưng mỗi dòng phải quét mắt được và trạng thái phải đọc
  thành chữ.

### 2.2. Việt Nam: VNPT HIS, Viettel HIS, FPT eHospital

- **Phân quyền theo chức năng tới từng tính năng và theo vùng dữ liệu là yêu cầu mua sắm thật,
  không phải tính năng phụ.** Hồ sơ mời báo giá của bệnh viện thật đối với VNPT HIS yêu cầu
  quản trị hệ thống gồm quản lý người dùng và nhóm quyền, phân quyền cấp quyền chức năng, phân
  quyền theo khoa, phòng, buồng, bác sĩ, kho quản lý, đổi mật khẩu, thiết lập tham số cấu hình
  và sao lưu (hạng B) [9]; một hồ sơ khác yêu cầu phân cấp, phân quyền tới từng tính năng cụ thể
  và vùng dữ liệu, đơn vị sử dụng, kèm theo dõi và lưu vết quá trình truy cập, thao tác của từng
  người dùng (hạng B) [10]. Danh mục dùng chung phải thêm, sửa, xoá, **tạm ngưng** được, gồm
  địa danh, bệnh viện, loại bệnh ICD, nhóm dịch vụ, giường, dân tộc, dịch vụ khám, xét nghiệm,
  chẩn đoán hình ảnh, phẫu thuật thủ thuật (hạng B) [9].
- **Định vị thương mại của đối thủ trong nước xoay quanh toàn trình và liên thông.** VNPT HIS
  được giới thiệu đã số hoá cho hơn 6.920 cơ sở y tế, liên thông cổng bảo hiểm xã hội, cổng dữ
  liệu Bộ Y tế và nền tảng chính phủ điện tử (hạng C) [11]. Viettel HIS gồm các phân hệ đăng ký
  khám chữa bệnh, kê đơn, nội trú, phẫu thuật thủ thuật, chẩn đoán hình ảnh, xét nghiệm, dược,
  viện phí, bảo hiểm y tế, bệnh án điện tử và LIS, với báo cáo hành chính, cận lâm sàng, dược,
  viện phí, bảo hiểm y tế (hạng A về danh mục phân hệ) [12]. FPT eHospital 2.0+ gồm 12 nhóm
  phần mềm, quản lý nhiều bệnh viện tập trung, tuỳ biến quy trình theo từng bệnh viện, tuân thủ
  chuẩn y tế Việt Nam và thế giới (hạng A/C) [13].
  Bài học thương mại: khi trình diễn, bệnh viện Việt Nam hỏi trước về phân quyền chi tiết, lưu
  vết, tạm ngưng danh mục, liên thông bảo hiểm y tế và báo cáo — không hỏi về hiệu ứng thị giác.
  Cổng quản trị dữ liệu nền là nơi chứng minh các câu trả lời đó; giao diện phải phô bày được
  chúng trong vài lần bấm.
- **Khung pháp lý đặt sàn tối thiểu cho phân quyền và lưu vết.** Thông tư 54/2017/TT-BYT ban
  hành bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh, chữa bệnh với 8 nhóm tiêu
  chí, trong đó nhóm bảo mật và an toàn thông tin gồm kiểm soát truy cập, quản lý phiên, phân
  quyền người dùng, kiểm soát dữ liệu đầu vào/đầu ra, ghi vết toàn bộ tác động lên hệ thống,
  xem lịch sử tác động, sao lưu phục hồi (hạng A) [14][15]. Mọi đề xuất ở mục 5 đều đối chiếu
  với sàn này: thiếu màn hình xem lịch sử tác động là thiếu một tiêu chí chấm mức của bệnh viện
  khách hàng, tức là điểm trừ khi bán hàng.

### 2.3. Hệ thống thiết kế công khai: NHS, GOV.UK, Carbon

Ba hệ thống này không phải HIS, nhưng là chuẩn công khai tốt nhất cho đúng sáu chủ đề của vòng
này và đã được kiểm chứng khả dụng ở quy mô quốc gia:

- **Phân trang (NHS, hạng A)** [16]: dùng phân trang khi hiện tất cả trên một trang làm trang
  chậm hoặc khó đọc và đa số người dùng chỉ cần trang đầu; đặt sau nội dung; không hiện phân
  trang nếu chỉ có một trang; dùng phân trang đánh số cho danh sách mục tương tự như kết quả
  tìm kiếm hay danh sách hồ sơ; tránh cuộn vô hạn vì gây khó cho người dùng bàn phím.
- **Thông báo lỗi (GOV.UK và NHS, hạng A)** [17][18][19]: luôn hiện tóm tắt lỗi ở đầu trang
  kèm thông báo lỗi cạnh từng trường, kể cả khi chỉ có một lỗi; chuyển tiêu điểm bàn phím tới
  tóm tắt lỗi; mỗi dòng tóm tắt liên kết tới trường lỗi và dùng **cùng một câu chữ** với thông
  báo cạnh trường; thông báo phải nói rõ sai ở đâu và sửa thế nào, không xoá dữ liệu đã nhập;
  không dùng thông báo lỗi cho việc người dùng không sửa được (không có quyền, hệ thống hỏng) —
  đó là trang báo sự cố riêng.
- **Bảng dữ liệu (Carbon của IBM, hạng A)** [20]: bảng có thanh công cụ chứa nút chính, tìm
  kiếm, lọc và cài đặt hiển thị; tiêu đề cột sắp xếp được; dòng mở rộng để lộ thông tin phụ;
  thanh phân trang ở cuối bảng; bốn cỡ dòng từ gọn tới cao, cỡ cao chỉ khi dòng có hai dòng
  chữ; bảng nên được cấp nhiều chiều rộng nhất trên trang để xem dữ liệu dày mà không cắt ngắn,
  tránh nhét bảng vào hộp thoại hay vùng chứa nhỏ.

## 3. Đối chiếu hiện trạng cổng tại nền `2aba93792`

### 3.1. Đã đạt chuẩn tương đương hệ thống thật — giữ nguyên

| Chủ đề | Hiện trạng kiểm chứng từ mã nguồn |
| --- | --- |
| Bố cục | Mẫu 3 đã áp dụng toàn cổng: thanh trên xanh biển đậm `#003087`, menu ngang dính khi cuộn, không thanh bên, nội dung toàn màn hình không bó hẹp ở giữa (`Shell.tsx` dòng 485–614), điều hướng bàn phím mũi tên/Home/End trên menu ngang, vùng bấm tối thiểu 44 điểm ảnh |
| Bảng | Đầu bảng dính khi cuộn trong khung cuộn hai chiều có kiểm soát (cao tối đa 70vh), dòng zebra nhẹ, đổi nền khi di chuột và khi tiêu điểm nằm trong dòng, số dùng chữ số đều bề rộng (`tabular-nums`), cột suy từ dữ liệu bị cắt thì ghi rõ "hiển thị 8 cột đầu trên tổng số cột" thay vì im lặng (`globals.css` dòng 607–640; `BaseCrudClient.tsx` dòng 2060–2064) |
| Tìm kiếm | Mỗi trang danh mục có ô từ khoá "Tìm theo mã / tên" kèm trường lọc phụ theo đúng bản gốc, Enter để tìm, chọn bộ lọc có `autoSearch` thì tìm ngay về trang 1, có trạng thái lọc đang bật và nút xoá lọc (`BaseCrudClient.tsx` dòng 1724–1740, 1863–1935) |
| Phân trang | Phân trang phía máy chủ cho danh mục lớn (`ServerPagedBrowse`), cắt lát phía trình duyệt cho lưới gốc trả toàn bộ danh sách với tổng là số dòng thật (`src/lib/client-paging.ts`), hiện "Tổng N bản ghi — trang X/Y" trong vùng `aria-live`, nhãn trợ năng nêu rõ trang đích và trạng thái ở trang đầu/cuối (`BaseCrudClient.tsx` dòng 2066–2100) |
| Thông báo lỗi | Lỗi gắn theo trường với `aria-invalid`, `aria-describedby` và đưa tiêu điểm tới trường lỗi; lỗi tải dữ liệu hiện cố định kèm nút thử lại, `role="alert"` chỉ bọc câu chữ lỗi; hộp cảnh báo mẫu 3 nền trắng, vạch trái một xanh biển, đỏ chỉ cho lỗi thật, mức độ đọc bằng chữ tiêu đề chứ không chỉ màu (`Mau3Alert.tsx`; `BaseCrudClient.tsx` dòng 656–662, 1756–1777) |
| Phân quyền | Quản trị người dùng, cấp quyền ứng dụng theo cơ sở (`AppOrgAuthClient`) có xác nhận, thông báo trạng thái và đếm kết quả qua vùng live; kỷ luật đăng nhập an toàn giữ nguyên |

### 3.2. Khoảng cách so với hệ thống thật — căn cứ cho đề xuất mục 5

| # | Khoảng cách | Bằng chứng trong mã nguồn tại nền |
| --- | --- | --- |
| 1 | Chưa có tìm kiếm xuyên danh mục: muốn tìm một mã phải biết nó nằm ở trang nào trong khoảng 34 mục menu; không có ô tìm kiếm toàn cục trên thanh trên, không phím tắt mở nhanh | Không có thành phần tìm kiếm toàn cục trong `Shell.tsx`; tìm kiếm chỉ tồn tại trong từng trang danh mục |
| 2 | Tìm kiếm trong trang chưa khoan dung với tiếng Việt: chưa thấy chuẩn hoá không dấu phía giao diện cho từ khoá, dù dữ liệu đã có trường mã vần (`py`) được tự sinh từ tên khi nhập | `BaseCrudClient.tsx` gửi nguyên từ khoá đã cắt khoảng trắng (dòng 814); `py-initials.ts` chỉ dùng khi nhập liệu (dòng 33, 128) |
| 3 | Phân trang chưa nhất quán và chưa đủ cho danh mục lớn: bộ máy danh mục cố định 20 dòng/trang, duyệt phía máy chủ mặc định 15, danh mục thu phí 10; chỉ có nút Trang trước/Trang sau, không chọn số dòng mỗi trang, không nhảy tới trang, không đánh số trang | `BaseCrudClient.tsx` dòng 802; `ServerPagedBrowse.tsx` dòng 225; `ChargeFeeBrowse.tsx` dòng 14; thanh phân trang dòng 2066–2100 chỉ hai nút |
| 4 | Bảng chưa sắp xếp được theo cột, chưa ẩn/hiện cột, chưa chọn mật độ dòng; cột hành động luôn hiện đủ nút Sửa/Xoá/hành động phụ nên bảng nhiều cột bị chật | Không có `aria-sort` hay xử lý sắp xếp trong `BaseCrudClient.tsx` và `ServerPagedBrowse.tsx`; mật độ dòng cố định `py-2` (dòng 606) |
| 5 | Chưa có tóm tắt lỗi đầu biểu mẫu theo chuẩn GOV.UK/NHS: lỗi trường đã gắn đúng chỗ, nhưng biểu mẫu dài nhiều trường lỗi thì người dùng phải tự cuộn tìm từng trường; câu chữ lỗi trong tóm tắt (nếu có) chưa bảo đảm trùng khớp câu chữ cạnh trường | Lỗi trường có `aria-invalid`/`aria-describedby`/tiêu điểm (dòng 656–662) nhưng không có thành phần tóm tắt lỗi dùng chung |
| 6 | Chưa có màn hình nhật ký/lịch sử tác động trong cổng: ai sửa mã danh mục, cấp/thu quyền, khoá tài khoản lúc nào, giá trị cũ/mới ra sao — tiêu chí bảo mật của Thông tư 54/2017/TT-BYT và yêu cầu mua sắm thật đều đòi xem được lịch sử tác động | Không trang hay thành phần nào trong `src/app`, `src/components` mang nhật ký/lịch sử thay đổi |
| 7 | Thao tác nguy hiểm chưa xem trước hậu quả theo phạm vi: sửa cấu hình toàn cục, cấp quyền ứng dụng cho mọi cơ sở, ngừng hiệu lực mã đang dùng ở cổng khác — xác nhận hiện tại chưa nêu số đối tượng bị ảnh hưởng và giá trị cũ/mới cạnh nhau | `OceanConfirmDialog` là hộp xác nhận dùng chung; chưa thấy mẫu xem trước tác động kèm số đếm thật từ máy chủ |
| 8 | Xuất dữ liệu để rà soát/ký duyệt còn rời rạc: chỉ một nơi có công cụ xuất, bảng danh mục dùng chung chưa có nút xuất đúng bộ lọc hiện tại kèm thời điểm và người xuất; in ấn đã có kiểu in nhưng chưa có mẫu biên bản rà soát danh mục | Chỉ `BaseDot160Tools.tsx` chứa xuất dữ liệu; `BaseCrudClient` không có hành động xuất |
| 9 | Chưa có trạng thái vòng đời danh mục hiển thị nhất quán kiểu "đang hiệu lực / tạm ngưng từ ngày… / ngừng hiệu lực" kèm cảnh báo trùng mã, trùng tên trước khi tạo mới — yêu cầu "tạm ngưng" xuất hiện thẳng trong hồ sơ mua sắm VNPT HIS | Trạng thái `zt` là trường chọn trong biểu mẫu; chưa có huy hiệu trạng thái vòng đời dùng chung trên bảng và kiểm tra trùng trước khi lưu phía giao diện |

## 4. Nguyên tắc thiết kế rút ra cho cổng này

1. **Mã là danh tính, trạng thái hiệu lực là vòng đời, nhật ký là bằng chứng.** Ba thứ đó phải
   nhìn thấy được trên bảng và trong chi tiết, không giấu trong biểu mẫu phẳng.
2. **Tìm kiếm trước, menu sau.** Một ô tìm kiếm xuyên danh mục theo mã, tên có dấu, tên không
   dấu và mã vần, mở bằng phím tắt, là đường tắt chính của người quản trị; menu ngang giữ vai
   trò bản đồ đầy đủ.
3. **Mật độ có lựa chọn, mặc định vừa phải.** Mặc định dòng cao khoảng 40 điểm ảnh như chuẩn
   Carbon, cho phép chuyển gọn cho rà soát hàng loạt trên máy trạm; vùng bấm không bao giờ nhỏ
   hơn 44 điểm ảnh trên cảm ứng.
4. **Phân trang trung thực và nhất quán.** Một quy ước số dòng/trang cho toàn cổng, chọn được
   20/50/100, nhảy tới trang được, tổng số bản ghi thật luôn hiện; không cuộn vô hạn.
5. **Lỗi nói rõ sai đâu, sửa thế nào, không mất dữ liệu đã nhập.** Tóm tắt lỗi đầu biểu mẫu +
   lỗi cạnh trường cùng câu chữ, tiêu điểm chuyển tới tóm tắt, phân biệt lỗi người dùng sửa
   được với sự cố hệ thống và thiếu quyền.
6. **Hậu quả nhìn thấy trước khi bấm.** Mọi thao tác lan xuống cổng khác phải xem trước phạm
   vi ảnh hưởng bằng số đếm thật; xác nhận phân mức theo nguy hiểm, không dùng một hộp xác
   nhận cho mọi việc.
7. **Trắng trong nghiêm túc giữ nguyên.** Mọi cải tiến nằm trong mẫu 3: một xanh `#003087`,
   nền trắng/xám nhạt, không chuyển màu, không thẻ nhiều màu, chữ tiếng Việt có dấu đầy đủ.

## 5. Đề xuất cải tiến có thứ tự ưu tiên

Thứ tự xếp theo tác động thương mại tại Việt Nam (điều bệnh viện hỏi khi mua và khi nghiệm thu)
chia cho chi phí triển khai trên bộ máy dùng chung hiện có. Mỗi đề xuất ghi rõ nơi sửa dự kiến
và tiêu chí nghiệm thu đo được; triển khai thuộc các vòng sau, vòng 54 chỉ ghi tài liệu.

### Ưu tiên 0 — làm trước, tác động trực tiếp tới bán hàng và nghiệm thu

| # | Đề xuất | Căn cứ | Nơi sửa dự kiến | Tiêu chí nghiệm thu |
| --- | --- | --- | --- | --- |
| P0-1 | **Tìm kiếm xuyên danh mục trên thanh trên** (phím tắt Ctrl+K): gõ mã, tên có dấu/không dấu hoặc mã vần, gợi ý tức thời nhóm theo danh mục (thuốc, thu phí, chẩn đoán, khoa, người dùng, cơ sở, ứng dụng), Enter mở đúng trang kèm từ khoá đã điền; kết quả chỉ hiện mục người dùng có quyền | Epic/Oracle/TrakCare coi tìm kiếm là hạng nhất [1][3][4]; khoảng cách số 1, 2 | `Shell.tsx` + tuyến API tìm kiếm mới trong `src/app/api` + chuẩn hoá không dấu dùng chung | Tìm một mã thuốc bằng tên không dấu trong tối đa 3 lần bấm từ bất kỳ trang nào; kiểm tra trực tiếp máy tính + điện thoại; không lộ mục ngoài quyền |
| P0-2 | **Màn hình nhật ký tác động** cho quản trị: lọc theo người dùng, loại đối tượng (danh mục, cấu hình, quyền, tài khoản), khoảng thời gian; mỗi dòng hiện thời điểm, người thực hiện, giá trị cũ → mới; xuất được để phục vụ kiểm tra | Thông tư 54/2017/TT-BYT đòi ghi vết và xem lịch sử tác động [14][15]; hồ sơ mua sắm VNPT HIS đòi lưu vết từng người dùng [10]; khoảng cách số 6 | Trang mới dưới `src/app/quan-tri` + API đọc nhật ký (phụ thuộc dữ liệu nhật ký phía máy chủ — nếu chưa có, ghi rõ là việc phía backend, không bịa dữ liệu) | Sửa một mã danh mục bằng tài khoản kiểm thử rồi thấy đúng một dòng nhật ký với giá trị cũ/mới; lọc theo người dùng cho kết quả đúng; không có dữ liệu giả |
| P0-3 | **Xem trước hậu quả cho thao tác nguy hiểm**: trước khi lưu cấu hình toàn cục, cấp/thu quyền ứng dụng, khoá tài khoản, ngừng hiệu lực mã — hiện hộp xem trước nêu đối tượng, giá trị cũ/mới, số cơ sở/người dùng/mã liên quan bị ảnh hưởng lấy từ máy chủ, mức nguy hiểm bằng chữ | Phân quyền tới từng tính năng và vùng dữ liệu là yêu cầu mua sắm [9][10]; khoảng cách số 7 | `OceanConfirmDialog` mở rộng thành mẫu xác nhận phân mức + các điểm gọi trong `AppOrgAuthClient`, trang cấu hình toàn cục, `BaseCrudClient` | Ba thao tác nguy hiểm mẫu đều hiện số đếm thật trước khi xác nhận; huỷ bỏ không ghi gì; kiểm tra ghi chỉ trên dữ liệu giả có đánh dấu và đảo ngược được |

### Ưu tiên 1 — nâng chất lượng vận hành hằng ngày

| # | Đề xuất | Căn cứ | Nơi sửa dự kiến | Tiêu chí nghiệm thu |
| --- | --- | --- | --- | --- |
| P1-1 | **Thống nhất phân trang toàn cổng**: mặc định 20 dòng/trang mọi nơi, chọn 20/50/100, ô nhảy tới trang, giữ nguyên bộ lọc khi đổi trang, không hiện thanh phân trang khi chỉ một trang nhưng vẫn hiện tổng số bản ghi | NHS: phân trang đánh số cho danh sách mục, không hiện khi một trang, tránh cuộn vô hạn [16]; khoảng cách số 3 | `BaseCrudClient`, `ServerPagedBrowse`, `ChargeFeeBrowse` dùng chung một thành phần phân trang | Ba bộ máy duyệt danh mục cho cùng một hành vi phân trang; nhảy tới trang cuối của danh mục thuốc đúng tổng; nhãn trợ năng vẫn nêu trang đích |
| P1-2 | **Tóm tắt lỗi đầu biểu mẫu** dùng chung: khi lưu thất bại vì kiểm tra hợp lệ, hiện hộp "Có N mục cần sửa" ở đầu biểu mẫu, mỗi dòng liên kết tới trường và trùng câu chữ với lỗi cạnh trường, tiêu điểm chuyển tới hộp tóm tắt, dữ liệu đã nhập giữ nguyên | GOV.UK/NHS: luôn có tóm tắt + lỗi cạnh trường, cùng câu chữ, chuyển tiêu điểm [17][18][19]; khoảng cách số 5 | Thành phần dùng chung mới + gắn vào `BaseCrudClient` và các biểu mẫu quản trị | Biểu mẫu có 3 trường lỗi hiện đủ 3 dòng tóm tắt, bấm từng dòng tới đúng trường; trình đọc màn hình đọc được tóm tắt (kiểm tra bằng cây trợ năng nếu chưa có trình đọc thật) |
| P1-3 | **Thanh công cụ bảng thống nhất**: tìm kiếm, lọc đang bật dạng thẻ gỡ được, ẩn/hiện cột, chọn mật độ (gọn/vừa), xuất đúng bộ lọc hiện tại; tối đa 5 hành động hiện rõ, còn lại vào menu tràn | Carbon: thanh công cụ chứa tìm kiếm, lọc, cài đặt hiển thị; bảng được cấp nhiều chiều rộng nhất [20]; khoảng cách số 4, 8 | `BaseCrudClient` (một chỗ sửa, toàn cổng hưởng) | Một trang danh mục mẫu ẩn được cột phụ, đổi mật độ không mất vùng bấm 44 điểm ảnh trên điện thoại, xuất ra đúng số dòng của bộ lọc kèm thời điểm xuất |
| P1-4 | **Sắp xếp theo cột phía máy chủ** cho cột mã, tên, trạng thái, ngày cập nhật; chỉ cột đang sắp xếp hiện mũi tên, `aria-sort` đúng chuẩn; không sắp xếp giả chỉ trong trang hiện tại | Carbon: tiêu đề cột sắp xếp tăng/giảm [20]; khoảng cách số 4 | `BaseCrudClient` + tham số sắp xếp gửi API; trang nào API chưa hỗ trợ thì không hiện mũi tên | Sắp xếp danh mục thuốc theo tên cho thứ tự đúng xuyên trang, không chỉ trong 20 dòng đầu; cột không hỗ trợ không bấm được |
| P1-5 | **Huy hiệu vòng đời danh mục + cảnh báo trùng trước khi tạo**: trạng thái "Đang hiệu lực / Tạm ngưng / Ngừng hiệu lực" bằng chữ trên bảng; khi tạo mã mới, kiểm tra trùng mã và trùng tên gần giống rồi cảnh báo kèm liên kết tới mã đã có | Yêu cầu tạm ngưng danh mục trong hồ sơ mua sắm [9]; khoảng cách số 9 | `BaseCrudClient` + kiểm tra trùng qua API hiện có | Tạo mã trùng bị cảnh báo trước khi lưu và chỉ được mã đã tồn tại; mã tạm ngưng phân biệt được bằng chữ, không chỉ màu |

### Ưu tiên 2 — hoàn thiện để cạnh tranh dài hạn

| # | Đề xuất | Căn cứ | Ghi chú |
| --- | --- | --- | --- |
| P2-1 | **Ghim danh mục hay bảo trì và mục dùng gần đây** trên menu ngang/trang chủ theo từng người dùng | Epic cá nhân hoá bàn làm việc; nghiên cứu khả dụng phàn nàn không tuỳ biến được [1][2] | Lưu theo tài khoản phía máy chủ để đổi máy vẫn còn; không ghim thay cho phân quyền |
| P2-2 | **Nhập danh mục hàng loạt từ tệp bảng tính có xem trước**: tải tệp, hiện bảng đối chiếu thêm mới/cập nhật/trùng/lỗi theo dòng, chỉ ghi khi người dùng xác nhận, ghi nhật ký cả đợt | Bệnh viện triển khai thật luôn phải nạp danh mục thuốc, thu phí, khoa phòng từ dữ liệu sẵn có; đối thủ trong nước đều bán kèm dịch vụ triển khai [11][12][13] | Việc lớn, cần API nhập phía backend; tuyệt đối không ghi thẳng không xem trước |
| P2-3 | **Biên bản rà soát danh mục để in ký duyệt**: in danh sách theo bộ lọc kèm tiêu đề cơ sở, thời điểm, người in, cột ký duyệt; giữ kiểu in hiện có | Quản trị danh mục tại bệnh viện Việt Nam vẫn ký duyệt trên giấy khi thay đổi giá thu phí, danh mục thuốc | Mở rộng lớp kiểu in trong `globals.css`, không đổi dữ liệu |
| P2-4 | **Đo khả dụng định kỳ theo tác vụ**: bộ 5 tác vụ chuẩn (tìm mã, sửa tên danh mục, khoá tài khoản, cấp quyền ứng dụng, đổi cấu hình) đếm lần bấm và thời gian mỗi vòng lớn | MEDITECH đo giảm 33% lần bấm và SUS 88,13 để chứng minh cải tiến [5][6] | Ghi vào tài liệu vòng tương ứng; không tự nâng kết quả chưa đo |

## 6. Việc không làm — tránh đi ngược bằng chứng

- Không cuộn vô hạn cho danh mục: NHS cảnh báo gây khó cho người dùng bàn phím và người quản
  trị cần biết tổng số, vị trí trang để rà soát [16].
- Không sắp xếp, lọc hay xuất chỉ trên trang hiện tại mà trình bày như toàn bộ dữ liệu: đó là
  lỗi trung thực dữ liệu, nguy hiểm hơn giao diện xấu.
- Không dùng thông báo lỗi cho thiếu quyền hay sự cố hệ thống: GOV.UK phân biệt rõ, người dùng
  không sửa được thì phải nói rõ nguyên nhân và đường liên hệ quản trị [17].
- Không thêm màu, chuyển màu hay thẻ trang trí để "premium": người dùng đã chốt mẫu 3 trắng
  trong nghiêm túc một xanh; premium của cổng này là chính xác, kiểm soát được, tra cứu nhanh.
- Không bịa số liệu nhật ký, số đếm ảnh hưởng hay kết quả đo khả dụng khi máy chủ chưa có dữ
  liệu: thiếu dữ liệu thì ghi rõ là việc phía backend cần làm, đúng kỷ luật trung thực của dự án.

## 7. Nguồn tham khảo

Truy cập ngày 31/12/2026. Hạng tin cậy ghi ở mục 1.

1. Nghiên cứu khả dụng hồ sơ bệnh án điện tử Epic (tìm kiếm được 72% người tham gia đánh giá
   cao; phàn nàn nhiều lần bấm, cuộn nhiều, bộ lọc mặc định che thông tin) — bảng tổng hợp
   nghiên cứu, hạng B: https://pmc.ncbi.nlm.nih.gov/articles/PMC11705737/table/Tab1/
2. Kiểm thử khả dụng hai công cụ điều hướng hồ sơ bệnh án ngoại trú (Epic), hạng B:
   https://pmc.ncbi.nlm.nih.gov/articles/PMC4941856/
3. Oracle công bố thế hệ hồ sơ bệnh án điện tử mới: tìm kiếm hội thoại, điều hướng giọng nói,
   thông tin theo vai trò và bối cảnh, hạng A: https://www.oracle.com/anz/news/announcement/oracle-unveils-next-generation-ehr-2024-10-29/
4. InterSystems TrakCare: trợ lý bắt đầu bằng tìm kiếm kiểu web, một mô hình dữ liệu, một lần
   đăng nhập phân quyền theo vai trò, hạng A: https://www.intersystems.com/za/products/trakcare/departments-documentation-extensions/
5. Nghiên cứu tình huống MEDITECH Expanse: giảm 33% lần bấm, SUS 88,13, hạng B:
   https://info.meditech.com/en/kings-daughters-medical-center-gives-back-100-plus-hours-to-nurses-with-meditech-expanse-patient-care
6. Bài viết về cùng nghiên cứu tình huống MEDITECH Expanse, hạng B:
   https://www.techtarget.com/searchhealthit/answer/Web-Based-EHR-Implementation-Boosts-Clinician-Satisfaction-Cuts-Costs
7. TrakCare: phân hệ lâm sàng, hành chính, chuyên khoa dùng chung một mô hình dữ liệu, giao
   diện nhất quán, hạng A: https://www.intersystems.com/drive-clinical-business-outcomes-trakcare.pdf
8. Tổng hợp thị trường so sánh Epic, Oracle Health, MEDITECH về mật độ và khả dụng, hạng C:
   https://eathealthy365.com/a-review-of-top-enterprise-medical-software/
9. Thư mời báo giá phần mềm quản lý bệnh viện (mô tả chức năng VNPT HIS: quản trị hệ thống,
   phân quyền theo khoa/phòng/buồng/bác sĩ/kho, danh mục dùng chung thêm/sửa/xoá/tạm ngưng),
   hạng B: https://sannhivinhphuc.vn/wp-content/uploads/2025/11/Thu-moi-bao-gia-phan-mem-quan-ly-benh-vien.pdf
10. Thư mời báo giá thuê phần mềm quản lý bệnh viện VNPT HIS (phân quyền tới từng tính năng và
    vùng dữ liệu, lưu vết truy cập và thao tác), hạng B:
    https://yte.daklak.gov.vn/images_upload/imgND/THEaK/files/03_%20Thu%20moi%20%20bao%20gia-%20TTYT%20%20(1).pdf
11. VNPT HIS: quy mô triển khai, liên thông bảo hiểm xã hội và cổng dữ liệu Bộ Y tế, hạng C:
    https://hca.org.vn/tin-tuc/nhieu-tinh-nang-moi-vnpt-cung-cap-giai-phap-tong-cho-nganh-y-2
12. Viettel HIS: danh mục phân hệ chính và báo cáo, hạng A:
    https://solutions.viettel.vn/vi/cong-nghe-thong-tin/phan-mem-quan-ly-benh-vien-viettel-his.html
13. FPT eHospital 2.0+: 12 nhóm phần mềm, quản lý nhiều bệnh viện tập trung, hạng A/C:
    https://fpt-is.com/en/ehospital-2-0/
14. Thông tư 54/2017/TT-BYT — bộ tiêu chí ứng dụng công nghệ thông tin tại cơ sở khám bệnh,
    chữa bệnh, hạng A: http://bvndtp.org.vn/wp-content/uploads/2017/08/thong-tu-54-2017-tt-byt.pdf
15. Nhóm tiêu chí bảo mật và an toàn thông tin theo Thông tư 54/2017/TT-BYT (phân quyền, ghi
    vết toàn bộ tác động, xem lịch sử tác động, sao lưu), hạng A:
    https://thuvienphapluat.vn/hoi-dap-phap-luat/nhom-tieu-chi-bao-mat-va-an-toan-thong-tin-doi-voi-ung-dung-cong-nghe-thong-tin-tai-benh-vien-283161.html
16. NHS Digital Service Manual — phân trang, hạng A:
    https://service-manual.nhs.uk/design-system/components/pagination
17. GOV.UK Design System — thông báo lỗi, hạng A:
    https://design-system.service.gov.uk/components/error-message/
18. GOV.UK Design System — tóm tắt lỗi, hạng A:
    https://design-system.service.gov.uk/components/error-summary/
19. NHS Digital Service Manual — nội dung và làm nổi bật lỗi trong biểu mẫu, hạng A:
    https://service-manual.nhs.uk/accessibility/content
20. Carbon Design System — bảng dữ liệu: thanh công cụ, sắp xếp, cỡ dòng, thanh phân trang,
    hạng A: https://v10.carbondesignsystem.com/components/data-table/usage/

## 8. Quy trình vòng 54 (Planning → Review → Development → Testing → Review → Publishing)

- **Planning:** xác định phạm vi nghiên cứu sáu chủ đề (bố cục, mật độ, bảng, tìm kiếm, phân
  trang, thông báo lỗi) cộng phân quyền và lưu vết; đọc hồ sơ tiền nhiệm
  `docs/ux-redesign-senior-approve.md` để không lặp lại.
- **Review (trước thực hiện):** kiểm chứng hiện trạng từ mã nguồn tại nền `2aba93792` (số dòng,
  hành vi phân trang 20/15/10, vắng tìm kiếm toàn cục, vắng nhật ký, vắng sắp xếp cột) trước khi
  viết bất kỳ nhận định nào.
- **Development:** chỉ thêm tài liệu này trong `docs/`; không sửa `src`, không đụng cây HO71.
- **Testing:** kiểm tra tài liệu không chứa ký tự CJK, không khoảng trắng thừa cuối dòng, mọi
  đường dẫn nguồn sao chép nguyên văn từ kết quả tra cứu, tiếng Việt có dấu đầy đủ.
- **Review (sau thực hiện):** đọc lại diff bảo đảm chỉ một tệp tài liệu mới; các đề xuất đều
  gắn căn cứ nguồn và tiêu chí nghiệm thu, không trình bày tuyên bố thương mại hạng C như bằng
  chứng khả dụng.
- **Publishing:** chỉ commit trên nhánh `dot-r54-baseweb-research` trong worktree
  `~/workspace/wt-r54-research`; không tự hợp nhất, không tự đẩy mã. Parent kiểm chứng rồi mới
  hợp nhất, đẩy mã và xoá nhánh đã hợp nhất theo quy trình chung. Rủi ro hợp nhất thấp: một tệp
  tài liệu mới, xung đột chỉ khi vòng song song thêm tệp trùng tên.
