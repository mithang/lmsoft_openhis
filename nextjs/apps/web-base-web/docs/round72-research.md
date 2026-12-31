# Nghiên cứu vòng 72 — web-base-web: lịch lưu trữ, niêm phong pháp lý và xét hủy hồ sơ HIS

> Nghiên cứu hệ thống thật tương tự trước khi thiết kế, theo quy trình Planning → Review →
> Development → Testing → Review → Publishing. Vòng 72 chỉ ghi nghiên cứu, quyết định áp dụng
> hay không áp dụng cho mẫu 3 và phê duyệt cấu trúc của senior; không sửa mã nguồn trong `src`,
> không hủy dữ liệu thật, không tự xóa hồ sơ khi hết hạn lưu trữ.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-web` — quản trị dữ liệu nền: cơ sở, từ điển, danh mục thuốc, danh mục thu phí, cấu hình toàn cục, quản trị người dùng |
| Nền mã nguồn | `7a4b2caeb` |
| Nhánh nghiên cứu | `dot-r72-baseweb-research` (worktree `~/workspace/wt-r72-research`) |
| Chủ đề vòng này | Lịch lưu trữ theo nhóm hồ sơ, niêm phong pháp lý khi tranh chấp, thanh tra hoặc sự cố y khoa, và hàng đợi xét hủy có phê duyệt hai người kèm chứng cứ hủy không khôi phục được |
| Mẫu giao diện | Mẫu 3 đã chốt: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội dung toàn màn hình, nền trắng trong và nghiêm túc |

## 1. Phương pháp, phân hạng nguồn và giới hạn trung thực

Chủ đề này chưa trùng các vòng 54–71. Đã đối chiếu danh sách chủ đề tiền nhiệm: tìm kiếm
Ctrl+K, quyền hiệu lực, nhật ký kiểm toán, vòng đời danh mục và tài khoản, nhập và xuất
Excel, rà soát quyền và tách nhiệm vụ, sao lưu cấu hình, ánh xạ mã chuẩn, phê duyệt hai người
(maker-checker), trùng bản ghi, hiệu năng và tìm không dấu, khóa API, phân cấp đa cơ sở,
mật khẩu và xác thực đa yếu tố, hỗ trợ người dùng và bàn hỗ trợ nội bộ HIS. Sao lưu cấu hình
trả lời cách khôi phục khi hỏng; vòng đời danh mục trả lời cách ngừng dùng một mã. Vòng 72
trả lời câu hỏi khác hẳn: hồ sơ nào phải giữ bao lâu theo pháp luật, hồ sơ nào đang bị niêm
phong nên tuyệt đối không được hủy dù đã hết hạn, và khi hết hạn thì ai xét, ai duyệt, hủy
bằng chứng cứ gì để sau này chứng minh được là hủy đúng luật chứ không phải xóa mất chứng cứ.

Nguồn được xếp hạng và chỉ dùng đúng mức tin cậy của hạng đó:

- **Hạng A** — tài liệu chính thức của cơ quan nhà nước, nhà cung cấp hoặc văn bản pháp luật:
  NHS England, Oracle, InterSystems TrakCare, VNPT, Viettel, FPT và pháp luật Việt Nam.
  Dùng để khẳng định mô hình lịch lưu trữ và nghĩa vụ pháp lý.
- **Hạng B** — bệnh viện đang vận hành Epic, Oracle Health và MEDITECH, đơn vị lưu trữ hồ sơ
  y tế cho bệnh viện thật và văn bản quy định nội bộ của bệnh viện Việt Nam. Dùng cho cách
  vận hành thực tế, không dùng để khẳng định tính năng nội bộ của nhà cung cấp gốc.
- **Hạng C** — phân tích và so sánh thứ cấp về lưu trữ, hủy hồ sơ và bảo vệ dữ liệu cá nhân.
  Chỉ dùng làm gợi ý kiểm chứng, không thay văn bản gốc.

Giới hạn trung thực: Epic, Oracle Health, MEDITECH và TrakCare không công bố đầy đủ cơ chế
lịch lưu trữ nội bộ trong tài liệu tìm được, nên phần của họ dựa trên chính sách bệnh viện
đang vận hành các hệ đó và đơn vị lưu trữ hạng B, không khẳng định nút bấm nội bộ của nhà
cung cấp. VNPT, Viettel và FPT công bố quản lý vòng đời và lưu trữ hồ sơ bệnh án điện tử
nhưng không công bố bảng thời hạn hay hàng đợi xét hủy; tài liệu này không bịa con số của
họ. Điểm bắt đầu tính thời hạn lưu trữ tại Việt Nam chưa được phụ lục Thông tư 33/2025/TT-BYT
nêu rõ trong nguồn tìm được, nên mục 5 ghi quyết định tự chọn có kiểm chứng lại với Sở Y tế
trước khi hủy thật, không trình bày như điều luật đã rõ.

## 2. Hiện trạng cổng và khoảng trống thật

Đối chiếu mã nguồn tại nền `7a4b2caeb`: cổng có màn hình cơ sở, từ điển, danh mục thuốc,
danh mục thu phí, cấu hình toàn cục, ứng dụng và quản trị người dùng, nhưng tìm trong `src`
không thấy lịch lưu trữ, niêm phong pháp lý, xét hủy hay chứng cứ hủy. Hệ quả thật:

1. **Không ai trả lời được hồ sơ nào hết hạn khi nào.** Thời hạn 10 năm, 20 năm, 30 năm hay
   vĩnh viễn đang nằm trong văn bản giấy và trí nhớ của phòng lưu trữ, không gắn với nhóm hồ
   sơ trong hệ thống. Khi cần rà soát, nhân viên phải xuất danh sách rồi tính tay từng dòng.
2. **Niêm phong pháp lý không có chỗ ghi.** Khi có tranh chấp, khiếu nại, thanh tra, kiểm
   toán bảo hiểm y tế hoặc sự cố y khoa, lệnh giữ hồ sơ thường đi bằng văn bản và lời dặn.
   Nếu sau đó một đợt dọn dữ liệu chạy theo tuổi hồ sơ, hồ sơ đang tranh chấp có thể bị hủy
   đúng lúc bệnh viện cần nó nhất để tự bảo vệ.
3. **Hết hạn bị hiểu sai thành phải hủy ngay, hoặc giữ mãi cho chắc.** Cả hai đều sai: hủy
   tự động khi chạm mốc là hủy không xét duyệt; giữ vô thời hạn mọi thứ làm phình dữ liệu
   cá nhân nhạy cảm, tăng bề mặt lộ lọt và trái nguyên tắc chỉ giữ trong thời gian phù hợp
   với mục đích xử lý.
4. **Không có chứng cứ hủy.** Nếu đã hủy mà không còn biên bản gồm nhóm hồ sơ, căn cứ thời
   hạn, người xét, người duyệt, thời điểm và cách hủy không khôi phục được, bệnh viện không
   chứng minh được việc hủy là đúng quy trình khi bị hỏi lại sau nhiều năm.

Khoảng trống cốt lõi: cổng quản trị chưa có vòng khép kín từ lịch lưu trữ tới niêm phong
pháp lý và chứng cứ hủy. Vòng 72 đề xuất ba màn hình quản trị đó, không sửa mã nguồn trong
vòng này và tuyệt đối không tự động hủy hồ sơ bệnh án.

## 3. Đối chiếu sản phẩm thật tương tự

| Hệ thống | Bằng chứng công khai | Bài học rút ra cho web-base-web |
| --- | --- | --- |
| NHS England (hạng A) | Bộ quy tắc quản lý hồ sơ kèm phụ lục lịch lưu trữ theo từng loại hồ sơ: hồ sơ người lớn thông thường 8 năm, sản khoa 25 năm, sức khỏe tâm thần 20 năm hoặc 10 năm sau khi mất, ung thư 30 năm. Thời hạn là mức tối thiểu, tính từ khi hồ sơ ngừng vận hành chứ không phải ngày tạo; hồ sơ được dùng lại thì đồng hồ tính lại; trước khi hủy phải xét lại, hủy bảo mật và có chứng cứ hủy | Lịch lưu trữ là bảng theo nhóm hồ sơ kèm sự kiện bắt đầu tính và hành động cuối hạn, không phải một con số chung. Hết hạn chỉ mở việc xét lại, không tự hủy |
| Epic qua bệnh viện vận hành (hạng B) | Chính sách bệnh viện dùng Epic định nghĩa tập hồ sơ được chỉ định và hồ sơ sức khỏe pháp lý, người lớn giữ 11 năm sau lần khám cuối, trẻ em giữ tới 12 năm sau khi đủ 18 tuổi, tài chính 7 năm; tranh chấp, khiếu nại, kiểm toán hoặc hành động chính thức thì tạm dừng thời hạn bằng niêm phong pháp lý và không hủy cho tới khi gỡ niêm phong | Phải định nghĩa rõ tập hồ sơ pháp lý gồm những gì trước khi tính hạn. Niêm phong pháp lý thắng lịch lưu trữ trong mọi trường hợp, kể cả khi đã quá hạn |
| Oracle Health qua đơn vị lưu trữ và nguyên tắc lưu trữ Oracle (hạng A cho nguyên tắc, hạng B cho vận hành) | Nguyên tắc lưu trữ và loại bỏ dữ liệu của Oracle: chính sách lưu trữ do chủ dữ liệu lập và duy trì, chỉ lưu trữ giao dịch đã đóng, dữ liệu chủ không lưu trữ theo tuổi, bản lưu trữ chỉ đọc và có quản trị thay đổi. Đơn vị lưu trữ Oracle Health ghi nhận niêm phong pháp lý đình chỉ xóa quá hạn và việc xét hủy do cán bộ quyền riêng tư, quản lý thông tin y tế và pháp chế cùng xét | Chủ dữ liệu nghiệp vụ sở hữu lịch lưu trữ, công nghệ thông tin chỉ vận hành công cụ. Dữ liệu nền đang dùng không bao giờ vào hàng đợi hủy theo tuổi |
| MEDITECH qua đơn vị lưu trữ (hạng B) | Lưu trữ hồ sơ MEDITECH phải gán thời hạn theo từng loại hồ sơ trước khi lên lịch xét hủy, niêm phong pháp lý thực thi ở cấp từng hồ sơ chứ không phải cấp hệ thống, và mỗi hồ sơ có ngày hủy sớm nhất riêng tính từ quy tắc theo loại và tuổi người bệnh | Ngày hết hạn là thuộc tính của từng hồ sơ, tính được và xem được, không phải đợt quét tuổi toàn hệ thống. Niêm phong gắn từng hồ sơ, gỡ từng hồ sơ |
| TrakCare, InterSystems (hạng A) | Điều khoản sản phẩm định nghĩa cơ sở và mô hình đa cơ sở, hồ sơ người bệnh điện tử và chỉ số người bệnh chính là năng lực nền; tài liệu công khai không nêu lịch lưu trữ hay xét hủy chi tiết | Lịch lưu trữ và niêm phong lọc theo cơ sở như vòng phân cấp đa cơ sở: cơ sở này không xét hủy hay xem niêm phong của cơ sở khác. Phần không công bố thì ghi rõ là không công bố |
| VNPT EMR, Viettel EMR, FPT.EMR (Việt Nam, hạng A cho công bố của hãng) | VNPT công bố quản lý bệnh án tập trung gồm lập, ký, lưu trữ, mượn trả và cấp quyền truy cập theo lộ trình hồ sơ bệnh án điện tử của Bộ Y tế. Viettel công bố lưu trữ bệnh án an toàn, tra cứu và liên thông HIS, LIS, PACS tại gần 50 cơ sở. FPT.EMR công bố quản lý vòng đời hồ sơ gồm khóa, mở khóa, chuyển vào lưu trữ, lưu và khôi phục, theo dõi truy cập | Thị trường Việt Nam đã bán vòng đời và lưu trữ hồ sơ, nhưng lịch thời hạn, niêm phong pháp lý và chứng cứ hủy hiếm khi công khai. OpenHIS khác biệt bằng ba thứ đó đo được ngay trong cổng quản trị |

Điểm chung rút ra: hệ thống lớn không xóa theo tuổi và không giữ mãi theo thói quen. Tất cả
đều có lịch theo nhóm hồ sơ, sự kiện bắt đầu tính, niêm phong pháp lý thắng mọi lịch, xét
lại trước khi hủy và chứng cứ hủy giữ lại sau khi nội dung đã mất.

## 4. Pháp lý và quy định Việt Nam liên quan

- **Thông tư 33/2025/TT-BYT** quy định thời hạn lưu trữ hồ sơ, tài liệu y tế, ban hành và có
  hiệu lực từ ngày 1 tháng 7 năm 2025, thay thế Thông tư 53/2017/TT-BYT: hồ sơ bệnh án nội
  trú và ngoại trú 10 năm; hồ sơ bệnh án tâm thần, tai nạn lao động và tai nạn giao thông
  20 năm; hồ sơ điều trị ghép mô, ghép tạng và phẫu thuật thẩm mỹ 20 năm; hồ sơ bệnh án
  người bệnh tử vong 30 năm; hồ sơ giải quyết sự cố y khoa lưu trữ vĩnh viễn; hồ sơ giám
  định pháp y 70 năm; sổ, sách phục vụ khám bệnh, chữa bệnh 5 năm. Hệ quả thiết kế: lịch
  lưu trữ trong cổng phải nạp đúng bảng này theo nhóm hồ sơ, có phiên bản văn bản và ngày
  hiệu lực, không gõ tay một mốc chung cho mọi hồ sơ.
- **Luật Lưu trữ 2024**: xác định thời hạn lưu trữ không được thấp hơn thời hạn cơ quan có
  thẩm quyền quy định; thời hạn có thời hạn tính theo năm kể từ năm kết thúc công việc; chỉ
  hủy tài liệu hết thời hạn lưu trữ hoặc trùng lặp; khi hủy phải hủy toàn bộ và không thể
  khôi phục được; thẩm quyền quyết định hủy thuộc người đứng đầu cơ quan, tổ chức theo
  trường hợp. Hệ quả: cổng chỉ lập hàng đợi xét hủy và hồ sơ trình duyệt, quyết định hủy
  thuộc thẩm quyền của bệnh viện, và cách hủy phải chứng minh không khôi phục được.
- **Luật Khám bệnh, chữa bệnh 2023 và Thông tư 13/2025/TT-BYT** về hồ sơ bệnh án điện tử:
  hồ sơ bệnh án phải lập, lưu giữ bí mật, có lưu trữ dự phòng, sẵn sàng phục hồi và truy
  xuất. Hệ quả: bản sao dự phòng và bản lưu trữ dự phòng cũng thuộc phạm vi xét hủy; hủy ở
  hệ chính mà bản dự phòng còn nguyên thì chưa phải hủy, và ngược lại xóa bản dự phòng
  trước hạn là phá nghĩa vụ sẵn sàng phục hồi.
- **Bảo vệ dữ liệu cá nhân**: dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm. Nghị định
  13/2023/NĐ-CP từng đặt quyền yêu cầu xóa kèm ngoại lệ khi pháp luật không cho phép xóa
  hoặc cần lưu giữ để thực hiện nghĩa vụ luật định; nguồn hạng B cho biết Luật Bảo vệ dữ
  liệu cá nhân số 91/2025/QH15 có hiệu lực từ ngày 1 tháng 1 năm 2026 và Nghị định
  356/2025/NĐ-CP làm Nghị định 13/2023/NĐ-CP hết hiệu lực, với nguyên tắc chỉ giữ dữ liệu
  trong thời gian phù hợp với mục đích xử lý và phải xóa, hủy khi hết thời hạn lưu trữ theo
  pháp luật. Hệ quả: yêu cầu xóa của chủ thể dữ liệu không thắng thời hạn lưu trữ luật định
  của hồ sơ bệnh án, nhưng dữ liệu ngoài hồ sơ pháp lý như bản sao tạm, tệp đính kèm hỗ trợ
  và dữ liệu ứng viên phải có lịch xóa ngắn riêng. Trước khi thực thi phải đối chiếu văn bản
  gốc đang hiệu lực, không dựa riêng nguồn thứ cấp.

Kết luận pháp lý tự quyết định và ghi tại đây: pháp luật Việt Nam đã ấn định thời hạn theo
nhóm hồ sơ và nguyên tắc hủy toàn bộ, không khôi phục, đúng thẩm quyền; OpenHIS tự quyết
định ghi điểm bắt đầu tính là ngày kết thúc đợt điều trị, xuất viện hoặc kết thúc dịch vụ
tùy nhóm hồ sơ, hồ sơ được mở lại điều trị thì tính lại từ lần kết thúc mới nhất, và phải
kiểm chứng điểm bắt đầu này với Sở Y tế trước đợt hủy thật đầu tiên. Hết hạn không phải
lệnh hủy; hết hạn chỉ đưa hồ sơ vào hàng đợi xét hủy.

## 5. Thiết kế đề xuất cho web-base-web theo mẫu 3

### 5.1. Lịch lưu trữ theo nhóm hồ sơ, có phiên bản văn bản

1. **Bảng lịch lưu trữ** gồm nhóm hồ sơ, thời hạn, sự kiện bắt đầu tính, hành động cuối hạn
   gồm xét hủy, xét chuyển lưu trữ lịch sử hoặc lưu trữ vĩnh viễn, căn cứ văn bản và ngày
   hiệu lực. Nạp sẵn các mốc Thông tư 33/2025/TT-BYT ở mục 4; sửa lịch phải ghi lý do, người
   sửa và phiên bản mới, lịch cũ giữ nguyên để giải thích quyết định hủy trong quá khứ.
2. **Ngày hết hạn tính cho từng hồ sơ** bằng quy tắc nhóm hồ sơ cộng sự kiện bắt đầu tính;
   hồ sơ thuộc nhiều nhóm thì lấy thời hạn dài nhất thắng, ví dụ hồ sơ tử vong đồng thời là
   hồ sơ tai nạn giao thông thì lấy 30 năm. Hồ sơ mở lại điều trị thì ngày hết hạn tính lại
   và hiện rõ lịch sử tính lại.
3. **Cấm rút ngắn dưới sàn pháp luật**: nhập thời hạn thấp hơn căn cứ văn bản đang hiệu lực
   bị chặn ngay khi lưu, kèm thông báo nêu căn cứ; kéo dài hơn sàn được phép nhưng phải ghi
   lý do nghiệp vụ.

### 5.2. Niêm phong pháp lý thắng mọi lịch

| Trạng thái | Ý nghĩa | Hệ quả bắt buộc |
| --- | --- | --- |
| Đang lưu trữ | Chưa tới ngày hết hạn | Không vào hàng đợi xét hủy, truy cập theo quyền thường |
| Sắp hết hạn | Còn dưới 12 tháng tới ngày hết hạn | Vào báo cáo rà soát năm, chưa xét hủy |
| Hết hạn chờ xét | Đã qua ngày hết hạn và không bị niêm phong | Vào hàng đợi xét hủy, vẫn chưa hủy |
| Niêm phong pháp lý | Tranh chấp, khiếu nại, thanh tra, kiểm toán, sự cố y khoa hoặc yêu cầu cơ quan có thẩm quyền | Đình chỉ mọi xét hủy và xóa tự động dù đã quá hạn; truy cập ghi nhật ký tăng cường |
| Đã hủy có chứng cứ | Đã duyệt hủy và hủy xong | Nội dung mất, chứng cứ hủy giữ lại theo lịch riêng |

Niêm phong ghi rõ căn cứ, người ra lệnh, phạm vi hồ sơ, ngày bắt đầu và điều kiện gỡ; gỡ
niêm phong phải có văn bản hoặc quyết định ghi trong hệ thống, người gỡ khác người ra lệnh
khi bệnh viện đủ nhân sự. Lệnh niêm phong phải tới được quản trị hệ thống và đơn vị lưu trữ
dự phòng, không chỉ tới khoa điều trị, vì xóa tự động chạy ở tầng kỹ thuật.

### 5.3. Hàng đợi xét hủy và chứng cứ hủy

- **Xét hủy theo đợt, không xóa lẻ tay**: hệ thống lập đợt gồm hồ sơ hết hạn chờ xét theo
  cơ sở và nhóm hồ sơ; người xét kiểm tra niêm phong, tranh chấp, giá trị lưu trữ lịch sử và
  bản sao dự phòng; người duyệt là người khác, đúng phê duyệt hai người của vòng trước.
- **Hủy toàn bộ và không khôi phục được**: đợt hủy liệt kê mọi nơi chứa nội dung gồm hệ
  chính, lưu trữ dự phòng, tệp đính kèm và bản xuất; nơi nào chưa hủy được thì đợt chưa
  đóng, ghi rõ còn tồn ở đâu và hạn xử lý tồn.
- **Chứng cứ hủy giữ lại sau nội dung**: mã hồ sơ, nhóm hồ sơ, căn cứ thời hạn, ngày hết
  hạn, người xét, người duyệt, thời điểm hủy, cách hủy và xác nhận không khôi phục được.
  Chứng cứ hủy không chứa nội dung bệnh án và có lịch lưu trữ riêng dài hơn, để trả lời
  được câu hỏi vì sao hồ sơ không còn nữa.
- **Báo cáo rà soát hằng năm**: số hồ sơ sắp hết hạn, hết hạn chờ xét, đang niêm phong quá
  hạn và đã hủy có chứng cứ theo cơ sở và nhóm hồ sơ; số đang niêm phong quá hạn phải hiện
  riêng, không trộn vào số chờ hủy.

### 5.4. Bố cục màn hình mẫu 3

Giữ nguyên mẫu 3: thanh trên xanh nước biển đậm `#003087`, menu ngang, không thanh bên, nội
dung toàn màn hình, nền trắng trong, một màu xanh duy nhất, bảng và chữ là chính, không thẻ
nhiều màu, không chuyển sắc. Bốn màn hình đề xuất:

- **Lịch lưu trữ**: bảng toàn màn hình theo nhóm hồ sơ gồm thời hạn, sự kiện bắt đầu tính,
  hành động cuối hạn, căn cứ văn bản, phiên bản và ngày hiệu lực.
- **Niêm phong pháp lý**: bảng lệnh niêm phong đang hiệu lực gồm phạm vi, căn cứ, người ra
  lệnh, ngày bắt đầu, điều kiện gỡ; tạo và gỡ niêm phong bằng thao tác rõ ràng có xác nhận.
- **Hàng đợi xét hủy**: bảng đợt xét hủy theo cơ sở và nhóm hồ sơ, trạng thái xét và duyệt,
  cảnh báo hồ sơ bị niêm phong lọt vào đợt phải bằng không.
- **Chứng cứ hủy và báo cáo**: tra cứu chứng cứ hủy theo mã hồ sơ, báo cáo rà soát hằng năm
  xuất được cho ban giám đốc và cơ quan thanh tra.

Mọi chữ hiển thị tiếng Việt có dấu đầy đủ; trạng thái không dựa riêng vào màu, luôn có nhãn
chữ; vùng chạm tối thiểu 44 điểm ảnh; dùng được bằng bàn phím và trình đọc màn hình.

### 5.5. Phân quyền và kiểm soát

Phòng kế hoạch tổng hợp hoặc bộ phận lưu trữ hồ sơ sở hữu lịch lưu trữ và hàng đợi xét hủy;
pháp chế hoặc ban giám đốc ra lệnh và gỡ niêm phong pháp lý; quản trị hệ thống chỉ thực thi
đợt hủy đã duyệt, không tự lập đợt, không tự duyệt. Mọi sửa lịch, niêm phong, gỡ niêm
phong, xét, duyệt và hủy ghi nhật ký kiểm toán. Danh mục dữ liệu nền đang dùng và cấu hình
toàn cục không bao giờ vào hàng đợi hủy theo tuổi hồ sơ.

## 6. Mẫu áp dụng và loại bỏ

### 6.1. Áp dụng

- Lịch theo nhóm hồ sơ, thời hạn là mức tối thiểu, tính từ khi hồ sơ ngừng vận hành, dùng
  lại thì tính lại, xét lại trước khi hủy và hủy có chứng cứ như NHS England.
- Định nghĩa tập hồ sơ pháp lý, thời hạn trẻ em dài hơn người lớn và niêm phong pháp lý
  đình chỉ hủy như chính sách bệnh viện vận hành Epic.
- Chủ dữ liệu nghiệp vụ sở hữu lịch, chỉ xét hủy hồ sơ đã đóng, bản lưu trữ chỉ đọc như
  nguyên tắc Oracle; xét hủy nhiều phía gồm quyền riêng tư, quản lý thông tin y tế và pháp
  chế như vận hành Oracle Health.
- Ngày hết hạn riêng từng hồ sơ và niêm phong ở cấp từng hồ sơ như vận hành MEDITECH.
- Lọc theo cơ sở như mô hình đa cơ sở của TrakCare; vòng đời khóa, chuyển lưu trữ và theo
  dõi truy cập như VNPT, Viettel và FPT đã công bố, bổ sung lịch thời hạn và chứng cứ hủy mà
  thị trường chưa công khai.

### 6.2. Loại bỏ

- Xóa tự động khi hồ sơ chạm mốc tuổi: hủy không xét duyệt, trái nguyên tắc xét lại và đúng
  thẩm quyền, và sẽ hủy cả hồ sơ đang niêm phong nếu niêm phong ghi ngoài hệ thống.
- Giữ mọi thứ vô thời hạn cho chắc: phình dữ liệu cá nhân nhạy cảm, tăng bề mặt lộ lọt và
  trái nguyên tắc chỉ giữ trong thời gian phù hợp với mục đích xử lý.
- Một mốc lưu trữ chung cho mọi hồ sơ: sai ngay với hồ sơ tử vong 30 năm, sự cố y khoa vĩnh
  viễn và sổ sách 5 năm trong cùng một bệnh viện.
- Hủy ở hệ chính mà quên lưu trữ dự phòng, tệp đính kèm và bản xuất: chưa hủy toàn bộ, vẫn
  khôi phục được, chứng cứ hủy thành lời khai không đúng.
- Xóa chứng cứ hủy cùng lúc với nội dung: mất khả năng chứng minh hủy đúng luật khi bị hỏi
  lại sau nhiều năm.
- Đánh dấu trạng thái chỉ bằng màu: phải có nhãn chữ, không dựa riêng vào màu.

## 7. Đề xuất P0–P2 đo được

### P0 — lịch đúng luật và niêm phong chặn được hủy sai

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P0-1 | Bảng lịch lưu trữ nạp đúng mốc Thông tư 33/2025/TT-BYT gồm 10 năm, 20 năm, 30 năm, vĩnh viễn và 5 năm theo nhóm hồ sơ, kèm căn cứ và phiên bản | Đối chiếu từng dòng với phụ lục văn bản: khớp 100 phần trăm, chênh lệch 0 dòng; sửa lịch sinh phiên bản mới, lịch cũ còn tra được |
| P0-2 | Ngày hết hạn tính cho từng hồ sơ, nhiều nhóm thì thời hạn dài nhất thắng, mở lại điều trị thì tính lại | Bộ hồ sơ mẫu 20 trường hợp gồm tử vong, tai nạn, ghép tạng, mở lại điều trị: ngày hết hạn đúng 20 trên 20 |
| P0-3 | Niêm phong pháp lý đình chỉ xét hủy và xóa tự động ở cấp từng hồ sơ, gỡ niêm phong phải ghi căn cứ | Hồ sơ mẫu đang niêm phong quá hạn không xuất hiện trong hàng đợi xét hủy; thử gỡ không căn cứ bị chặn 100 phần trăm |
| P0-4 | Chặn rút ngắn thời hạn dưới sàn pháp luật ngay khi lưu lịch | Thử nhập thời hạn thấp hơn căn cứ cho từng nhóm: bị chặn kèm thông báo nêu căn cứ, 0 dòng lịch dưới sàn lọt qua |

### P1 — hàng đợi xét hủy và chứng cứ hủy dùng được

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P1-1 | Hàng đợi xét hủy theo đợt, cơ sở và nhóm hồ sơ, phê duyệt hai người, người xét khác người duyệt | Đợt mẫu chạy hết luồng: 0 hồ sơ niêm phong trong đợt, 0 đợt tự xét tự duyệt lọt qua |
| P1-2 | Đợt hủy liệt kê hệ chính, lưu trữ dự phòng, tệp đính kèm và bản xuất; còn tồn thì đợt chưa đóng | Diễn tập hủy hồ sơ mẫu đánh dấu rõ ràng: mọi nơi chứa nội dung được liệt kê, tồn đọng hiện rõ, không đợt nào đóng khi còn tồn |
| P1-3 | Chứng cứ hủy giữ lại sau nội dung, tra được theo mã hồ sơ, không chứa nội dung bệnh án | Sau diễn tập hủy, tra chứng cứ theo mã hồ sơ ra đủ căn cứ, người xét, người duyệt, cách hủy; kiểm tra chứng cứ không chứa nội dung bệnh án |
| P1-4 | Bốn màn hình lịch lưu trữ, niêm phong, hàng đợi xét hủy, chứng cứ hủy theo mẫu 3 | Kiểm tra trực tiếp trên web thật ở máy tính và di động: đọc được trạng thái không cần màu, không tràn ngang, vùng chạm tối thiểu 44 điểm ảnh |

### P2 — rà soát hằng năm và dữ liệu ngoài hồ sơ pháp lý

| Mã | Đề xuất | Cách đo đạt |
| --- | --- | --- |
| P2-1 | Báo cáo rà soát hằng năm gồm sắp hết hạn, hết hạn chờ xét, niêm phong quá hạn và đã hủy có chứng cứ theo cơ sở | Số liệu khớp truy vấn gốc, chênh lệch 0 dòng; số niêm phong quá hạn hiện riêng, không trộn số chờ hủy |
| P2-2 | Lịch xóa ngắn riêng cho dữ liệu ngoài hồ sơ pháp lý gồm bản sao tạm, tệp đính kèm hỗ trợ và dữ liệu ứng viên | Kiểm tra mẫu từng loại: xóa đúng lịch, 0 dữ liệu ngoài hồ sơ pháp lý giữ quá lịch mà không có lý do ghi rõ |
| P2-3 | Xử lý yêu cầu xóa của chủ thể dữ liệu phân tách phần phải xóa và phần phải giữ theo thời hạn luật định, trả lời kèm căn cứ | Kịch bản mẫu 10 yêu cầu: phân tách đúng ít nhất 9 trên 10, 0 hồ sơ bệnh án trong hạn bị xóa theo yêu cầu |

## 8. Rủi ro, giới hạn và việc không làm trong vòng này

- Vòng 72 không sửa mã nguồn, không hủy dữ liệu thật, không bật xóa tự động theo tuổi hồ sơ
  ở bất kỳ dạng nào; mọi diễn tập chỉ dùng hồ sơ mẫu đánh dấu rõ ràng.
- Điểm bắt đầu tính thời hạn và thẩm quyền hủy cụ thể của từng loại hình bệnh viện phải
  kiểm chứng với Sở Y tế và văn bản gốc trước đợt hủy thật đầu tiên; quyết định tự chọn ở
  mục 4 là điểm khởi đầu có ghi rõ, không phải kết luận pháp lý thay cơ quan có thẩm quyền.
- Niêm phong pháp lý chỉ chặn được hủy trong hệ thống nếu lệnh niêm phong được ghi vào hệ
  thống ngay khi phát sinh; quy trình giấy ngoài hệ thống vẫn là điểm yếu con người phải
  khép bằng quy chế nội bộ của bệnh viện.
- Không suy diễn năng lực nội bộ của Epic, Oracle Health, MEDITECH, TrakCare, VNPT, Viettel
  và FPT ngoài bằng chứng đã phân hạng; khi thực thi phải kiểm chứng trên hệ thống của mình
  bằng hồ sơ mẫu, dữ liệu thật chỉ xử lý khi vận hành thật và đúng thẩm quyền.

## 9. Phê duyệt cấu trúc của senior

Senior tự duyệt cấu trúc vòng 72 và ghi rõ tại đây theo quy trình đã chốt, không chờ hỏi lại:
chủ đề lịch lưu trữ, niêm phong pháp lý và xét hủy hồ sơ HIS được phê duyệt làm hướng thiết
kế cho web-base-web; bảng lịch ở mục 5.1, trạng thái niêm phong ở mục 5.2 và hàng đợi xét
hủy kèm chứng cứ hủy ở mục 5.3 là bản chốt để vòng thực thi bám theo, thay đổi phải ghi
quyết định mới. Mẫu 3 giữ nguyên không đổi: một xanh `#003087`, menu ngang, không thanh bên,
toàn màn hình, trắng trong và nghiêm túc. Thứ tự thực thi P0 trước P1 trước P2; không đợt
hủy thật nào chạy trước khi P0-3 đạt đo lường và bệnh viện xác nhận thẩm quyền hủy cùng
điểm bắt đầu tính thời hạn, vì hủy sai một hồ sơ đang tranh chấp gây hại không khôi phục
được, nặng hơn giữ thừa vài năm. Phê duyệt này là phê duyệt cấu trúc và hướng đi, không phải
tuyên bố tính năng đã xong; tính năng chỉ được coi là xong khi vòng thực thi kiểm tra trực
tiếp trên web thật bằng hồ sơ mẫu và chứng cứ hủy tra được sau khi nội dung mẫu đã mất.

## 10. Nguồn tham khảo

### Hạng A — chính thức

- NHS England, phụ lục lịch lưu trữ hồ sơ y tế và chăm sóc: https://digital.nhs.uk/data-and-information/information-governance/guidance/records-management-code-of-practice/appendix-ii/retention-schedule-care-records
- NHS England, toàn văn phụ lục lịch lưu trữ: https://digital.nhs.uk/binaries/content/assets/website-assets/data-and-information/information-governance/records-management-code-of-practice/appendix-ii-retention-schedule.pdf
- Oracle, nguyên tắc lưu trữ và loại bỏ dữ liệu: https://www.oracle.com/webfolder/technetwork/tutorials/jdedwards/White Papers/jde-data-archive-purge-principles.pdf
- InterSystems TrakCare, điều khoản sản phẩm và định nghĩa cơ sở: https://www.intersystems.com/Product-Terms-TrakCare-Facility-User
- VNPT, lộ trình hồ sơ bệnh án điện tử và VNPT EMR quản lý, lưu trữ bệnh án: https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
- Viettel, giải pháp bệnh án điện tử EMR lưu trữ và tra cứu hồ sơ bệnh án: https://solutions.viettel.vn/vi/tin-tuc-su-kien/giai-phap-benh-an-dien-tu-emr-viettel-huong-toi-benh-vien-khong-giay-to.html
- FPT IS, FPT.EMR quản lý vòng đời, khóa và chuyển hồ sơ vào lưu trữ: https://fpt-is.com/en/emr/
- Thông tư 33/2025/TT-BYT, thời hạn lưu trữ hồ sơ, tài liệu y tế: https://LuatVietnam.vn/y-te/thong-tu-33-2025-tt-byt-quy-dinh-thoi-han-luu-tru-ho-so-tai-lieu-y-te-404510-d1.html

### Hạng B — bệnh viện vận hành hệ thống thật và đơn vị lưu trữ hồ sơ y tế

- Bệnh viện vận hành Epic, chính sách thời hạn lưu trữ tập hồ sơ được chỉ định và hồ sơ sức khỏe pháp lý, niêm phong pháp lý: https://med.unc.edu/patientprivacy/wp-content/uploads/sites/524/2018/09/Retention-of-the-Designated-Record-Set-the-Legal-Health-Record-and-Financial-Records.pdf
- Đơn vị lưu trữ Oracle Health, thời hạn theo loại hồ sơ và niêm phong pháp lý: https://interscripts.com/archive/oracle-health-cerner/
- Đơn vị lưu trữ MEDITECH, gán thời hạn theo loại hồ sơ và niêm phong ở cấp từng hồ sơ: https://interscripts.com/archive/meditech/
- Đơn vị lưu trữ, xét hủy có thể bảo vệ được gồm lịch lưu trữ, lưu trữ không sửa được và nhật ký chứng cứ: https://interscripts.com/knowledge/defensible-disposition-healthcare/
- Bệnh viện A80, quy định thời hạn lưu trữ hồ sơ bệnh án và tài liệu tại bệnh viện: https://qlcl.net/tai-lieu/quy-dinh-thoi-han-luu-tru-ho-so-benh-an-va-tai-lieu-tai-benh-vien-a80
- Luật Lưu trữ 2024, chương nghiệp vụ lưu trữ gồm thời hạn và hủy tài liệu: https://vi.wikisource.org/wiki/Lu%E1%BA%ADt_L%C6%B0u_tr%E1%BB%AF_n%C6%B0%E1%BB%9Bc_C%E1%BB%99ng_h%C3%B2a_x%C3%A3_h%E1%BB%99i_ch%E1%BB%A7_ngh%C4%A9a_Vi%E1%BB%87t_Nam_2024/Ch%C6%B0%C6%A1ng_III

### Hạng C — phân tích và so sánh thứ cấp

- Tổng hợp thời hạn lưu trữ hồ sơ bệnh án điện tử lâu dài theo Thông tư 33/2025/TT-BYT: https://myhospital.vn/tin-tuc/luu-tru-ho-so-benh-an-dien-tu-lau-dai/
- Tổng hợp thời hạn giữ hồ sơ bệnh án tại Việt Nam và điểm bắt đầu tính chưa rõ: https://www.morihealth.app/guides/medical-records-retention-vietnam
- Phân tích thời hạn lưu trữ dữ liệu cá nhân, Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: https://gvlawyers.com.vn/thoi-han-luu-tru-du-lieu-ca-nhan/
- So sánh lưu trữ hồ sơ Epic, Oracle Health và MEDITECH theo quy tắc từng nơi: https://www.syntraetl.com/connectors/epic/epic-systems-compliance-archive/
- Tổng hợp thời hạn lưu trữ chứng từ kế toán và hồ sơ bệnh án theo luật: https://mystorage.vn/vi/luu-tru-chung-tu-ke-toan-ho-so-benh-an/
