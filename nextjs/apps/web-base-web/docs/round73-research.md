# Nghiên cứu vòng 73 — web-base-web: truy cập khẩn cấp phá kính và rà soát sau truy cập

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 73 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không cấp quyền thật, không mở hồ sơ người bệnh thật và không tự động khóa tài khoản nhân viên.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: cơ sở, từ điển, danh mục thuốc, danh mục thu phí, cấu hình toàn cục, quản trị người dùng |
| Nền mã nguồn | `8aa4e5acc` |
| Nhánh nghiên cứu | `dot-r73-baseweb-research` (worktree `~/workspace/wt-r73-research`) |
| Chủ đề vòng này | Truy cập khẩn cấp phá kính khi người hành nghề chưa có quan hệ điều trị với người bệnh, hồ sơ hạn chế xem, xác thực lại, lý do bắt buộc, quyền hết hạn theo phiên và hàng đợi rà soát sau truy cập |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–72. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm
Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục và tài khoản, nhập và xuất
Excel, rà soát quyền và tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn, phê duyệt hai người
(maker-checker), trùng bản ghi, hiệu năng và tìm không dấu, khóa API, phân cấp đa cơ sở,
mật khẩu và xác thực đa yếu tố, hỗ trợ người dùng và bàn hỗ trợ nội bộ HIS, lịch lưu trữ,
niêm phong pháp lý và xét hủy hồ sơ. Phân quyền thường trả lời ai được xem trong điều kiện
bình thường; nhật ký kiểm toán trả lời ai đã làm gì. Vòng 73 trả lời câu hỏi khác hẳn: khi
cấp cứu hoặc trực thay mà quan hệ điều trị chưa kịp thiết lập, hệ thống cho mở hồ sơ bằng
cách nào để không chậm cấp cứu, nhưng cũng không biến ngoại lệ thành quyền xem toàn viện
thường trực, và ai phải rà soát từng lần phá kính trong thời hạn nào.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — tài liệu chính thức của cơ quan nhà nước, nhà cung cấp hoặc văn bản pháp luật:
  NHS England, Oracle, InterSystems TrakCare, VNPT, Viettel, FPT và pháp luật Việt Nam.
  Dùng để khẳng định mô hình truy cập, phân quyền và nghĩa vụ pháp lý.
- **Hạng B** — bệnh viện và trường đại học đang vận hành Epic, đơn vị giám sát quyền riêng tư
  cho MEDITECH và cơ sở y tế công bố quy trình truy cập hồ sơ. Dùng cho cách vận hành thực
  tế, không dùng để khẳng định nút bấm nội bộ của nhà cung cấp gốc.
- **Hạng C** — phân tích và so sánh thứ cấp về phá kính, nhật ký truy cập và bảo vệ dữ liệu
  cá nhân. Chỉ dùng làm gợi ý kiểm chứng, không thay văn bản gốc.

Giới hạn trung thực: Epic, Oracle Health, MEDITECH và TrakCare không công bố đầy đủ cơ chế
phá kính nội bộ trong tài liệu tìm được, nên phần của họ dựa trên chính sách nơi đang vận
hành các hệ đó, tài liệu quản trị quyền của nhà cung cấp và đơn vị giám sát hạng B, không
khẳng định nút bấm nội bộ. VNPT, Viettel và FPT công bố phân quyền, cấp quyền truy cập hồ sơ
và ghi vết thao tác nhưng không công bố quy trình phá kính hay hàng đợi rà soát sau truy cập;
tài liệu này không bịa tính năng của họ. Pháp luật Việt Nam chưa đặt tên riêng cho phá kính
trong nguồn tìm được, nên mục 4 ghi quyết định tự chọn để cụ thể hóa nghĩa vụ giữ bí mật và
giới hạn truy cập, không trình bày như điều luật đã có sẵn cơ chế này.

## 2. Hiện trạng cổng và khoảng trống thật

Đối chiếu phạm vi màn hình quản trị của cổng tại nền `8aa4e5acc`: cổng có màn hình cơ sở,
từ điển, danh mục thuốc, danh mục thu phí, cấu hình toàn cục, ứng dụng và quản trị người
dùng, nhưng chưa có chính sách phá kính, hồ sơ hạn chế xem, hàng đợi rà soát sau truy cập
hay báo cáo tỷ lệ phá kính theo khoa và người dùng. Hệ quả thật:

1. **Cấp cứu bị chặn bởi quan hệ điều trị chưa kịp lập.** Người bệnh bất tỉnh, bác sĩ trực
   thay hoặc hội chẩn khẩn cấp cần tiền sử, dị ứng và thuốc đang dùng ngay; nếu hệ thống chỉ
   biết chặn, nhân viên sẽ mượn tài khoản đồng nghiệp hoặc xin cấp quyền rộng dự phòng, cả
   hai đều phá vỡ trách nhiệm cá nhân.
2. **Quyền rộng dự phòng thành quyền xem toàn viện.** Cách chữa cháy phổ biến là cấp sẵn
   quyền xem mọi hồ sơ cho bác sĩ trực và quản trị hệ thống. Quyền đó không hết hạn theo ca,
   không đòi lý do và không ai rà soát, nên hồ sơ nhân viên, người nổi tiếng và hồ sơ nhạy
   cảm bị xem vì tò mò mà không để lại dấu hiệu ngoại lệ nào.
3. **Không phân biệt được xem có lý do và xem không lý do.** Nhật ký thường chỉ ghi ai mở hồ
   sơ nào lúc nào. Thiếu mã lý do, quan hệ điều trị tại thời điểm mở và kết quả rà soát, bộ
   phận quản lý chất lượng không trả lời được lần mở đó là cấp cứu thật hay xem trái phép.
4. **Hồ sơ hạn chế không có lớp bảo vệ riêng.** Hồ sơ nhân viên bệnh viện, người bệnh yêu cầu
   hạn chế chia sẻ và hồ sơ có nội dung đặc biệt nhạy cảm đang được đối xử như hồ sơ thường,
   trong khi đây chính là nhóm dễ bị xem vì tò mò nhất.

Khoảng trống cốt lõi: cổng quản trị chưa có vòng khép kín từ chính sách phá kính tới rà soát
sau truy cập và xử lý vi phạm. Vòng 73 đề xuất vòng khép kín đó, không sửa mã nguồn trong
vòng này và tuyệt đối không cấp quyền xem toàn viện thường trực để giải quyết cấp cứu.

## 3. Đối chiếu sản phẩm thật tương tự

| Hệ thống | Bằng chứng công khai | Bài học rút ra cho web-base-web |
| --- | --- | --- |
| Epic qua nơi vận hành (hạng B) | Hướng dẫn phá kính của nơi dùng Epic: hồ sơ hạn chế áp dụng khi người bệnh yêu cầu, điều trị sức khỏe tâm thần hoặc hồ sơ cần bảo vệ cao; mở hồ sơ phải nhập lại mật khẩu, chấp nhận cảnh báo, chọn mã lý do như chăm sóc trực tiếp, cấp cứu, thanh toán, mã hóa hồ sơ hoặc kiểm toán, có thể ghi giải thích thêm; thông báo gửi tới cán bộ an ninh thông tin và đội an ninh kiểm tra các sự kiện phá kính trong chương trình giám sát thường xuyên | Phá kính là thao tác ồn ào có chủ ý: xác thực lại, mã lý do bắt buộc, cảnh báo rõ sẽ bị rà soát, thông báo ngay cho đầu mối giám sát. Hồ sơ hạn chế vẫn mở được khi cần, không chặn cứng cấp cứu |
| Oracle Health và Oracle Access Governance (hạng A) | Oracle công bố tích hợp quản trị quyền cho Oracle Health EHR: thấy rõ ai có quyền gì, cấp và thu hồi tự động theo vai trò và thay đổi nhân sự, yêu cầu quyền có phê duyệt, kiểm toán tuân thủ, chứng nhận quyền định kỳ, phân tích rủi ro; quyền tự thu hồi khi nhu cầu kết thúc để không còn quyền tồn đọng. Tài liệu biện pháp kỹ thuật của Oracle Health nêu truy cập theo mục đích, tối thiểu hóa dữ liệu, ghi vết theo người và thời điểm, cấp quyền theo vai trò, đào tạo và nguyên tắc quyền tối thiểu | Quyền ngoại lệ phải có hạn và tự hết hạn, không tồn đọng sau ca trực. Quản trị phá kính nằm trong quản trị quyền chung: thấy được ai phá kính bao nhiêu lần, rủi ro ở đâu, chứng nhận định kỳ |
| MEDITECH qua đơn vị giám sát quyền riêng tư (hạng B) | Đơn vị giám sát quyền riêng tư cho MEDITECH, MEDITECH Magic, 6.0 và Expanse công bố phân tích hành vi truy cập để quản lý vi phạm truy cập nội bộ; nguồn thứ cấp ghi nhận nhật ký kiểm toán MEDITECH khác nhau theo thế hệ nền tảng và báo cáo chi tiết thường lấy từ kho dữ liệu báo cáo | Nhật ký phá kính phải xuất được thành dữ liệu phân tích theo người dùng, người bệnh, khoa và thời gian, không chỉ xem từng dòng trên màn hình. Mức chi tiết nhật ký phải kiểm chứng trên chính hệ của mình, không giả định theo hãng |
| TrakCare, InterSystems (hạng A cho công bố hãng, hạng C cho so sánh) | Tài liệu hãng nêu một lần đăng nhập cho truy cập an toàn theo vai trò tới mọi phân hệ và hồ sơ người bệnh thống nhất; tài liệu công khai không nêu cơ chế phá kính hay rà soát sau truy cập chi tiết | Một danh tính, phân quyền theo vai trò và lọc theo cơ sở là nền; phá kính phải gắn với danh tính cá nhân đó và không vượt cơ sở khác. Phần không công bố thì ghi rõ là không công bố |
| NHS England, hồ sơ tóm tắt chăm sóc (hạng A) | NHS England quy định chỉ xem hồ sơ khi tham gia chăm sóc người bệnh, gọi là quan hệ hợp lệ; phải hỏi và ghi nhận sự cho phép của người bệnh, hoặc chọn truy cập khẩn cấp khi người bệnh bất tỉnh hay không trả lời được và ghi chú lý do. Mọi truy cập đều kiểm toán được gắn với thẻ thông minh, cảnh báo quyền riêng tư sinh cho cả truy cập khẩn cấp, người bệnh có thể yêu cầu kiểm toán các lần truy cập hồ sơ của mình, đầu mối quản trị rà soát mẫu bất thường như nhiều lần khẩn cấp, mở lặp cùng người bệnh, ngoài giờ và thiếu lý do | Ba khái niệm phải tách bạch: quan hệ điều trị hợp lệ, sự cho phép của người bệnh và truy cập khẩn cấp có lý do. Phá kính sinh cảnh báo quyền riêng tư ngay, và người bệnh có quyền hỏi ai đã xem hồ sơ của mình |
| VNPT EMR, Viettel EMR, FPT.EMR (Việt Nam, hạng A cho công bố của hãng) | VNPT công bố quản lý bệnh án tập trung gồm lập, ký, lưu trữ, mượn trả và cấp quyền truy cập, đồng thời nêu hệ thống cần xác thực người dùng, phân quyền truy cập và lưu lịch sử thao tác. Viettel công bố lưu trữ bệnh án bảo mật cao, tra cứu và liên thông HIS, LIS, PACS. FPT.EMR công bố cấp quyền truy cập hồ sơ theo yêu cầu được tạo, khóa và mở khóa hồ sơ, kiểm tra hồ sơ trực tuyến và quản lý an toàn hệ thống gồm kiểm soát truy cập | Thị trường Việt Nam đã bán phân quyền, cấp quyền theo yêu cầu và lịch sử thao tác, nhưng phá kính cấp cứu và rà soát sau truy cập hiếm khi công khai. OpenHIS khác biệt bằng vòng phá kính đo được ngay trong cổng quản trị |

Điểm chung rút ra: hệ thống lớn không chọn giữa chặn cứng cấp cứu và mở rộng quyền cho mọi
người. Tất cả đều giữ phân quyền thường chặt, mở ngoại lệ hẹp có xác thực lại và lý do, ghi
vết đầy đủ, cảnh báo ngay và rà soát sau truy cập bởi đầu mối không phải người phá kính.

## 4. Pháp lý và quy định Việt Nam liên quan

- **Luật Khám bệnh, chữa bệnh số 15/2023/QH15**: Điều 10 ghi người bệnh được giữ bí mật thông
  tin trong hồ sơ bệnh án và thông tin đời tư đã cung cấp, trừ khi người bệnh đồng ý chia sẻ
  theo pháp luật hoặc trường hợp tại khoản 3 và khoản 4 Điều 69. Điều 69 quy định hồ sơ bệnh
  án phải lưu giữ và giữ bí mật; hồ sơ đang điều trị chỉ người trực tiếp tham gia điều trị,
  người hành nghề và nhóm đào tạo, nghiên cứu được đọc theo điều kiện của luật; hồ sơ đã
  chuyển lưu trữ chỉ các chủ thể luật định như cơ quan quản lý y tế, cơ quan điều tra, viện
  kiểm sát, tòa án, thanh tra chuyên ngành, giám định, luật sư của người bệnh, bảo hiểm xã
  hội, người bệnh và người đại diện được tiếp cận theo nhiệm vụ hoặc yêu cầu bằng văn bản.
  Hệ quả thiết kế: phá kính không tạo quyền mới ngoài luật; nó chỉ là đường khẩn cấp có ghi
  vết cho người hành nghề đang thực hiện nhiệm vụ điều trị, và mọi lần mở ngoài quan hệ điều
  trị phải giải trình được theo các trường hợp luật định.
- **Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử**: hiệu lực từ ngày 21 tháng 7 năm 2025,
  yêu cầu điều kiện công nghệ thông tin, bảo mật, phục hồi và truy xuất dữ liệu, xác thực
  người dùng và quy chế lập, cập nhật, quản lý, lưu trữ, sử dụng, an toàn thông tin hồ sơ
  bệnh án điện tử tại cơ sở. Hướng dẫn kỹ thuật của Trung tâm Thông tin y tế Quốc gia nêu
  phần mềm phải cấu hình phân quyền xem, nhập, sửa, hủy, khôi phục; giám sát hành động người
  dùng; ghi vết mọi giao dịch và tương tác; phân quyền theo vai trò; giới hạn thời gian truy
  cập; ngăn truy cập trái phép. Hệ quả: phá kính, thời hạn phiên ngoại lệ và nhật ký rà soát
  phải nằm trong quy chế hồ sơ bệnh án điện tử của bệnh viện, không chỉ là cấu hình kỹ thuật.
- **Bảo vệ dữ liệu cá nhân**: tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm. Nguồn hạng C
  cho biết Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP hiệu lực
  từ ngày 1 tháng 1 năm 2026, cơ sở xử lý dữ liệu nhạy cảm phải thiết lập quy định phân
  quyền, giới hạn truy cập, quy trình xử lý và biện pháp bảo mật, đồng thời dữ liệu sức khỏe
  có quy định riêng về sự đồng ý và cung cấp cho bên thứ ba. Hệ quả: mỗi lần phá kính là một
  lần xử lý dữ liệu nhạy cảm phải có mục đích, giới hạn phạm vi, ghi vết và rà soát; trước
  khi thực thi phải đối chiếu văn bản gốc đang hiệu lực, không dựa riêng nguồn thứ cấp.
- **Trách nhiệm cá nhân và xử lý vi phạm**: xem hồ sơ không có nhiệm vụ là vi phạm bí mật hồ
  sơ bệnh án và quy chế nội bộ, có thể dẫn tới kỷ luật lao động và trách nhiệm pháp lý tùy
  hậu quả. Hệ quả: kết quả rà soát phải phân loại rõ hợp lệ, hợp lệ nhưng thiếu giải trình,
  không hợp lệ và chuyển xử lý; hệ thống không tự kết luận kỷ luật, nhưng phải giữ đủ chứng
  cứ để hội đồng của bệnh viện quyết định.

Kết luận pháp lý tự quyết định và ghi tại đây: pháp luật Việt Nam bảo vệ bí mật hồ sơ bệnh
án và chỉ mở các trường hợp tiếp cận luật định, đồng thời yêu cầu phân quyền, giới hạn truy
cập và ghi vết. OpenHIS tự quyết định cụ thể hóa bằng phá kính hẹp cho nhiệm vụ điều trị
khẩn cấp và trực thay, xác thực lại, mã lý do bắt buộc, quyền chỉ đọc trong phiên ngắn,
cảnh báo ngay cho đầu mối giám sát và rà soát toàn bộ trong ba ngày làm việc. Phá kính không
áp dụng cho thanh toán, nghiên cứu, đào tạo, kiểm toán bảo hiểm hay tò mò nghề nghiệp; các
nhu cầu đó đi đường cấp quyền theo yêu cầu có phê duyệt trước.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Chính sách phá kính hẹp, có phiên bản

1. **Ai được phá kính**: chỉ người hành nghề đang trực hoặc được phân công hội chẩn, cấp cứu
   tại cơ sở của người bệnh. Tài khoản quản trị hệ thống, kế toán, lễ tân và tài khoản dùng
   chung không được phá kính xem nội dung lâm sàng.
2. **Khi nào được phá kính**: cấp cứu, người bệnh bất tỉnh hoặc không trả lời được, trực thay
   chưa kịp chuyển giao quan hệ điều trị, hội chẩn khẩn cấp. Mã lý do chọn từ danh mục cố
   định kèm giải thích ngắn bắt buộc khi chọn lý do khác.
3. **Phạm vi mở**: chỉ đọc tóm tắt lâm sàng, dị ứng, thuốc, kết quả và diễn biến cần cho quyết
   định khẩn cấp; không xuất, không in hàng loạt, không sửa, không ký thay. Muốn ghi chép
   điều trị phải thiết lập quan hệ điều trị chính thức sau đó.
4. **Thời hạn phiên ngoại lệ**: tối đa 30 phút hoặc hết ca trực, tùy mốc nào tới trước; mở lại
   phải phá kính lại và sinh sự kiện mới. Chính sách có phiên bản, người phê duyệt và ngày
   hiệu lực; sửa chính sách không sửa ngược sự kiện đã xảy ra.

### 5.2. Hồ sơ hạn chế xem và cảnh báo tại điểm mở

| Trạng thái hồ sơ | Ý nghĩa | Hệ quả bắt buộc |
| --- | --- | --- |
| Thường | Người bệnh đang điều trị, quan hệ điều trị rõ | Mở theo phân quyền thường, ghi nhật ký thường |
| Hạn chế xem | Nhân viên bệnh viện, người bệnh yêu cầu hạn chế, nội dung đặc biệt nhạy cảm | Ngoài nhóm điều trị phải phá kính kể cả khi có quyền khoa phòng; cảnh báo nêu rõ sẽ bị rà soát |
| Khẩn cấp phá kính | Chưa có quan hệ điều trị nhưng có nhiệm vụ khẩn cấp | Xác thực lại, mã lý do, giải thích, quyền chỉ đọc 30 phút, cảnh báo ngay cho đầu mối giám sát |
| Chờ rà soát | Sự kiện phá kính chưa có kết luận | Nằm trong hàng đợi rà soát, quá ba ngày làm việc thì leo thang cho ban giám đốc |
| Vi phạm đã xác nhận | Rà soát kết luận mở không có nhiệm vụ hợp lệ | Chuyển xử lý theo quy chế, thu hồi quyền phá kính, giữ chứng cứ cho người bệnh hỏi lại |

Cảnh báo tại điểm mở viết bằng tiếng Việt có dấu, nêu người bệnh thuộc diện hạn chế hoặc
chưa có quan hệ điều trị, yêu cầu xác thực lại và cam kết lý do đúng sự thật. Chọn hồ sơ rồi
dừng lại trước khi mở cũng ghi sự kiện chạm kính để phát hiện hành vi dò hồ sơ lặp lại.

### 5.3. Hàng đợi rà soát sau truy cập

- **Rà soát toàn bộ, không lấy mẫu**: mọi sự kiện phá kính vào hàng đợi của phòng quản lý
  chất lượng hoặc đầu mối bảo vệ dữ liệu, người rà soát khác người phá kính và khác trưởng
  khoa trực tiếp khi có xung đột lợi ích.
- **Đối chiếu bằng chứng độc lập**: lịch trực, lệnh hội chẩn, hồ sơ cấp cứu, thời điểm nhập
  viện và quan hệ điều trị sau đó. Kết luận gồm hợp lệ, hợp lệ nhưng thiếu giải trình, không
  hợp lệ, cần bổ sung thông tin từ người phá kính.
- **Hạn rà soát và leo thang**: kết luận trong ba ngày làm việc; quá hạn tự leo thang, không
  để sự kiện treo vô hạn. Người phá kính nhiều lần trong tháng hoặc mở lặp cùng một người
  bệnh bị gắn cờ rà soát tăng cường.
- **Trả lời người bệnh**: khi người bệnh hoặc người đại diện yêu cầu biết ai đã xem hồ sơ,
  hệ thống xuất danh sách lần mở gồm thời điểm, khoa phòng, lý do và kết luận rà soát, che
  thông tin không liên quan theo quy chế.

### 5.4. Bố cục màn hình mẫu 3

Giữ nguyên mẫu 3: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội
dung toàn màn hình, nền trắng trong, một màu xanh duy nhất, bảng và chữ là chính, không thẻ
nhiều màu, không chuyển sắc. Bốn màn hình đề xuất:

- **Chính sách phá kính**: bảng chính sách theo cơ sở gồm vai trò được phép, mã lý do, phạm
  vi chỉ đọc, thời hạn phiên, hạn rà soát, phiên bản và người phê duyệt.
- **Hồ sơ hạn chế xem**: bảng hồ sơ hạn chế gồm căn cứ hạn chế, người đặt, ngày đặt, ngày xét
  lại; đặt và gỡ hạn chế bằng thao tác rõ ràng có xác nhận, không hiện nội dung lâm sàng.
- **Hàng đợi rà soát phá kính**: bảng sự kiện theo thời gian gồm người phá kính, khoa, mã lý
  do, trạng thái rà soát, hạn kết luận và cảnh báo quá hạn bằng nhãn chữ.
- **Báo cáo phá kính**: số lần phá kính theo cơ sở, khoa, vai trò, mã lý do, tỷ lệ hợp lệ,
  quá hạn rà soát và người dùng phá kính nhiều bất thường, xuất được cho ban giám đốc.

Mọi chữ hiển thị tiếng Việt có dấu đầy đủ; trạng thái không dựa riêng vào màu, luôn có nhãn
chữ; vùng chạm tối thiểu 44 điểm ảnh; dùng được bằng bàn phím và trình đọc màn hình.

### 5.5. Phân quyền và kiểm soát

Ban giám đốc phê duyệt chính sách phá kính; phòng quản lý chất lượng hoặc đầu mối bảo vệ dữ
liệu sở hữu hàng đợi rà soát; trưởng khoa xác nhận lịch trực và nhiệm vụ khi được hỏi; quản
trị hệ thống chỉ cấu hình chính sách đã duyệt, không tự rà soát sự kiện của chính mình và
không có quyền phá kính xem nội dung lâm sàng. Mọi sửa chính sách, đặt hạn chế, phá kính,
chạm kính, rà soát và thu hồi quyền phá kính ghi nhật ký kiểm toán không sửa được từ giao
diện quản trị.

## 6. Mẫu áp dụng và loại bỏ

### 6.1. Áp dụng

- Hồ sơ hạn chế, xác thực lại, mã lý do, cảnh báo và thông báo cho cán bộ an ninh như vận
  hành Epic.
- Quyền ngoại lệ tự hết hạn, thấy rõ ai có quyền gì và phân tích rủi ro như Oracle Access
  Governance cho Oracle Health; truy cập theo mục đích và quyền tối thiểu như biện pháp kỹ
  thuật của Oracle Health.
- Phân tích hành vi truy cập nội bộ và xuất nhật ký thành dữ liệu rà soát như giám sát quyền
  riêng tư cho MEDITECH.
- Một danh tính, phân quyền theo vai trò, lọc theo cơ sở như TrakCare; quan hệ hợp lệ, sự
  cho phép của người bệnh, truy cập khẩn cấp có ghi chú, cảnh báo quyền riêng tư và quyền
  người bệnh yêu cầu kiểm toán như NHS England.
- Phân quyền, cấp quyền theo yêu cầu và lịch sử thao tác như VNPT, Viettel và FPT đã công
  bố, bổ sung phá kính cấp cứu và rà soát sau truy cập mà thị trường chưa công khai.

### 6.2. Loại bỏ

- Cấp sẵn quyền xem toàn viện cho bác sĩ trực và quản trị hệ thống: biến ngoại lệ thành
  thường trực, không lý do, không hết hạn, không rà soát.
- Chặn cứng mọi hồ sơ ngoài quan hệ điều trị: chậm cấp cứu và đẩy nhân viên tới mượn tài
  khoản, mất trách nhiệm cá nhân.
- Phá kính không mã lý do hoặc lý do tự do không kiểm chứng: rà soát sau đó không đối chiếu
  được với lịch trực và lệnh hội chẩn.
- Phá kính cho thanh toán, nghiên cứu, đào tạo và kiểm toán: các nhu cầu không khẩn cấp phải
  đi đường cấp quyền theo yêu cầu có phê duyệt trước.
- Chỉ ghi nhật ký mà không ai rà soát: nhật ký không đọc bằng cấp quyền cho mọi người, trừ
  thêm thủ tục giấy.
- Đánh dấu trạng thái chỉ bằng màu: phải có nhãn chữ, không dựa riêng vào màu.

## 7. Đề xuất P0–P2 đo được

### P0 — mở được cấp cứu nhưng không mở rộng quyền thường trực

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P0-1 | Chính sách phá kính theo cơ sở gồm vai trò được phép, mã lý do cấp cứu và trực thay, phạm vi chỉ đọc, phiên tối đa 30 phút | Kịch bản mẫu 20 trường hợp gồm cấp cứu, trực thay, thanh toán, nghiên cứu, quản trị hệ thống: cho phép và chặn đúng 20 trên 20 |
| P0-2 | Mở hồ sơ hạn chế hoặc ngoài quan hệ điều trị phải xác thực lại, chọn mã lý do và chấp nhận cảnh báo rà soát | Thử mở thiếu xác thực lại, thiếu mã lý do, thiếu giải thích khi chọn lý do khác: bị chặn 100 phần trăm, 0 lần mở lọt qua |
| P0-3 | Quyền phá kính chỉ đọc, tự hết hạn sau 30 phút hoặc hết ca, không xuất và không in hàng loạt | Phiên mẫu hết hạn đúng mốc; thử xuất, in hàng loạt, sửa và ký trong phiên phá kính bị chặn toàn bộ |
| P0-4 | Mỗi lần phá kính và chạm kính sinh sự kiện nhật ký, cảnh báo ngay cho đầu mối giám sát | Đối chiếu sự kiện mẫu với nhật ký và cảnh báo nhận được: khớp 100 phần trăm, chênh lệch 0 dòng |

### P1 — rà soát sau truy cập khép kín

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P1-1 | Hàng đợi rà soát toàn bộ sự kiện, người rà soát khác người phá kính, kết luận trong ba ngày làm việc, quá hạn leo thang | Đợt mẫu 30 sự kiện: 0 sự kiện tự rà soát, 0 sự kiện quá hạn không leo thang, kết luận đủ bốn loại |
| P1-2 | Đối chiếu lịch trực, lệnh hội chẩn và hồ sơ cấp cứu ngay trong màn hình rà soát | Sự kiện mẫu có và không có bằng chứng nhiệm vụ được phân loại đúng ít nhất 19 trên 20 trường hợp |
| P1-3 | Hồ sơ hạn chế xem đặt và gỡ có căn cứ, ngày xét lại, không hiện nội dung lâm sàng ở màn hình quản trị | Kiểm tra mẫu đặt và gỡ hạn chế: đủ căn cứ và người thực hiện, 0 nội dung lâm sàng lộ ở danh sách quản trị |
| P1-4 | Bốn màn hình chính sách, hồ sơ hạn chế, hàng đợi rà soát, báo cáo theo mẫu 3 | Kiểm tra trực tiếp trên web thật ở máy tính và di động: đọc được trạng thái không cần màu, không tràn ngang, vùng chạm tối thiểu 44 điểm ảnh |

### P2 — phân tích mẫu bất thường và trả lời người bệnh

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P2-1 | Báo cáo tỷ lệ phá kính theo cơ sở, khoa, vai trò, mã lý do và tỷ lệ hợp lệ, quá hạn rà soát | Số liệu khớp truy vấn gốc, chênh lệch 0 dòng; khoa phá kính nhiều bất thường hiện riêng để xem lại phân quyền thường |
| P2-2 | Gắn cờ mở lặp cùng người bệnh, ngoài giờ trực, cùng họ, hồ sơ nhân viên và chạm kính lặp lại | Bộ sự kiện mẫu 40 dòng có gán nhãn: phát hiện đúng ít nhất 36 trên 40, báo động giả ghi rõ để chỉnh ngưỡng |
| P2-3 | Xuất danh sách ai đã xem hồ sơ khi người bệnh hoặc người đại diện yêu cầu, kèm lý do và kết luận rà soát | Kịch bản mẫu 10 yêu cầu: xuất đúng phạm vi 10 trên 10, 0 thông tin người bệnh khác lọt vào bản xuất |

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- Vòng 73 không sửa mã nguồn, không cấp quyền thật, không mở hồ sơ người bệnh thật, không
  bật phá kính trên môi trường vận hành và không tự động khóa tài khoản khi có cờ bất thường;
  mọi diễn tập chỉ dùng hồ sơ mẫu đánh dấu rõ ràng.
- Phá kính chỉ bảo vệ được người bệnh nếu rà soát thật sự diễn ra. Bệnh viện chưa có đầu mối
  rà soát và hạn ba ngày làm việc trong quy chế thì không nên bật phá kính, vì ngoại lệ
  không rà soát nguy hiểm hơn chặn cứng có quy trình giấy khẩn cấp rõ ràng.
- Tỷ lệ phá kính cao kéo dài thường là lỗi phân quyền thường và chuyển giao ca, không phải
  lỗi nhân viên. Báo cáo P2-1 phải dùng để sửa quan hệ điều trị và lịch trực trước khi dùng
  để kỷ luật.
- Không suy diễn năng lực nội bộ của Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel
  và FPT ngoài bằng chứng đã phân hạng; khi thực thi phải kiểm chứng trên hệ thống của mình
  bằng hồ sơ mẫu, dữ liệu thật chỉ xử lý khi vận hành thật và đúng thẩm quyền.

## 9. Phê duyệt cấu trúc của senior

Senior tự duyệt cấu trúc vòng 73 và ghi rõ tại đây theo quy trình đã chốt, không chờ hỏi lại:
chủ đề truy cập khẩn cấp phá kính và rà soát sau truy cập được phê duyệt làm hướng thiết kế
cho web-base-web; chính sách hẹp ở mục 5.1, hồ sơ hạn chế và cảnh báo ở mục 5.2, hàng đợi
rà soát toàn bộ ở mục 5.3 là bản chốt để vòng thực thi bám theo, thay đổi phải ghi quyết
định mới. Mẫu 3 giữ nguyên không đổi: một xanh `#003087`, menu ngang, không thanh bên, toàn
màn hình, trắng trong và nghiêm túc. Thứ tự thực thi P0 trước P1 trước P2; không bật phá
kính thật trước khi P0-2, P0-4 và P1-1 đạt đo lường trên hồ sơ mẫu và bệnh viện ban hành
quy chế rà soát, vì mở ngoại lệ mà không rà soát được là cấp quyền xem toàn viện trá hình.
Phê duyệt này là phê duyệt cấu trúc và hướng đi, không phải tuyên bố tính năng đã xong; tính
năng chỉ được coi là xong khi vòng thực thi kiểm tra trực tiếp trên web thật bằng hồ sơ mẫu
và chứng minh được lần mở khẩn cấp hợp lệ không chậm cấp cứu, còn lần mở không lý do bị
chặn hoặc bị phát hiện trong hàng đợi rà soát.

## 10. Nguồn tham khảo

### Hạng A — chính thức

- NHS England, xem hồ sơ tóm tắt chăm sóc, quan hệ hợp lệ, sự cho phép và truy cập khẩn cấp: https://digital.nhs.uk/services/summary-care-records-scr/viewing-summary-care-records-scr
- Oracle, quản trị quyền cho Oracle Health EHR, cấp và thu hồi quyền, kiểm toán tuân thủ: https://blogs.oracle.com/cloud-infrastructure/oracle-health-ehr-access-governance
- Oracle Health, biện pháp kỹ thuật và tổ chức bảo vệ dữ liệu, kiểm soát truy cập theo mục đích: https://Www.oracle.com/a/ocom/docs/technical-and-organizational-measures.pdf
- InterSystems TrakCare, một lần đăng nhập và truy cập an toàn theo vai trò: https://assets.intersystems.com/54/6e/53e127c9738100c1f0192c06ccb2/intersystems-trakcare-world-most-proven-emr-system.pdf
- VNPT, lộ trình hồ sơ bệnh án điện tử, xác thực, phân quyền và lịch sử thao tác: https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
- Viettel, giải pháp bệnh án điện tử EMR lưu trữ bảo mật và liên thông HIS, LIS, PACS: https://solutions.viettel.vn/vi/tin-tuc-su-kien/giai-phap-benh-an-dien-tu-emr-viettel-huong-toi-benh-vien-khong-giay-to.html
- FPT IS, FPT.EMR cấp quyền truy cập hồ sơ theo yêu cầu, khóa hồ sơ và kiểm soát truy cập: https://fpt-is.com/en/emr/
- Luật Khám bệnh, chữa bệnh số 15/2023/QH15, Điều 10 và Điều 69 về bí mật và khai thác hồ sơ bệnh án: https://luatvietnam.vn/y-te/luat-15-2023-qh15-242305-d1.html
- Trung tâm Thông tin y tế Quốc gia, hướng dẫn yêu cầu kỹ thuật phần mềm hồ sơ bệnh án điện tử kèm Thông tư 13/2025/TT-BYT: https://soyt.langson.gov.vn/upload/105380/20250617/2025_06_06_CV_Huong_dan_EMR_signed_dc750.pdf

### Hạng B — nơi vận hành hệ thống thật và đơn vị giám sát quyền riêng tư

- Nơi vận hành Epic, hướng dẫn phá kính hồ sơ hạn chế, mã lý do, xác thực lại và kiểm tra sự kiện: https://www.cmich.edu/docs/default-source/president's-division/general-counsel/hipaa/hipaa-guidance-btg.pdf?sfvrsn=f1820735_4
- Bệnh viện NHS, truy cập hồ sơ tóm tắt chăm sóc, lý do truy cập khẩn cấp và kiểm toán bởi đầu mối quyền riêng tư: https://www.gloshospitals.nhs.uk/media/documents/Summary_care_records_-_how_to_access_them.pdf
- Giám sát quyền riêng tư cho MEDITECH, phân tích hành vi truy cập và vi phạm nội bộ: https://www.imprivata.com/sites/imprivata/files/2023-10/Imprivata-Patient-Privacy-Intelligence-for-MEDITECH.pdf
- Bệnh viện Hoàn Mỹ, quyền bí mật hồ sơ bệnh án và các trường hợp tiếp cận theo Luật Khám bệnh, chữa bệnh: https://hoanmy.com/quyen-va-nghia-vu-cua-nguoi-benh-benh-vien-hoan-my-minh-hai/

### Hạng C — phân tích và so sánh thứ cấp

- Phân tích phá kính trong bệnh án điện tử, ngoại lệ có ghi vết và rà soát bắt buộc sau truy cập: https://emrsoftwarepro.com/articles/break-glass-emergency-access-in-the-emr.html
- Phân tích kiểm soát truy cập dữ liệu người bệnh, quan hệ hợp lệ, phá kính và kiểm toán mọi lần mở: https://www.priviasecurity.co.uk/blog/cybersecurity-terms/what-is-patient-data-access-control/
- Tổng hợp nhật ký kiểm toán MEDITECH theo thế hệ nền tảng và kho dữ liệu báo cáo: https://emrcheck.com/emr-systems/meditech
- Tổng hợp phân quyền hồ sơ bệnh án điện tử theo vai trò, khoa phòng, người bệnh đang điều trị và ghi vết: https://myhospital.vn/tin-tuc/phan-quyen-truy-cap-ho-so-benh-an-dien-tu/
- Tổng hợp dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm, Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: https://openmedos.com/blog/du-lieu-suc-khoe-du-lieu-nhay-cam
- Tổng hợp Điều 69 Luật Khám bệnh, chữa bệnh về các trường hợp tiếp cận hồ sơ bệnh án: https://luatlongphan.vn/tiet-lo-ho-so-benh-an
