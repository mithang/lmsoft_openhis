# Nghiên cứu vòng 20 — web-mrqc: quản trị phân quyền theo vai trò trong kiểm soát chất lượng hồ sơ và xem toàn văn hồ sơ có kiểm soát

- Nền: `4afece107`; nhánh `dot-mrqc-r20-research`; worktree `~/workspace/wt-mrqc-r20-research`.
- Phạm vi vòng này: chỉ tài liệu nghiên cứu này và guard test đi kèm. Không sửa mã nguồn, không sửa cơ sở dữ liệu, không khởi động lại dịch vụ, không merge, không push, không chạm HO71, không commit `node_modules/` hay `.env.local`.
- Ngày nghiên cứu: 01/01/2027 (giờ Việt Nam).
- Quy trình: Planning → Review → Development → Testing → Review → Publishing (commit trên nhánh, không merge/push).
- Đối tượng: cổng `web-mrqc` — kiểm soát chất lượng hồ sơ bệnh án (MRQC).

## 1. Vì sao chủ đề này, và khác gì mười chín vòng trước

Mười chín vòng trước đã lần lượt chốt: sổ thiếu sót và chấm điểm (vòng 1), độ tin cậy đo lường (2), lấy mẫu theo rủi ro (3), kiểm tra đồng thời (4), vòng đời tiêu chí (5), cải tiến hệ thống (6), quản trị truy cập và nhật ký kiểm toán ở mức nguyên tắc chung (7), chỉ số cấp khoa/bệnh viện (8), năng lực người kiểm tra (9), định danh người bệnh (10), mã hóa ICD-10/DRG (11), AI hỗ trợ (12), ký điện tử (13), lưu trữ dài hạn (14), giám định BHYT (15), rà soát tử vong/biến chứng (16), khép kín kết quả cận lâm sàng (17), đóng mục 9 DCWriter và toàn văn chỉ đọc (18), nghiệm thu phân tầng (19). Vòng 20 không lặp lại mười chín chủ đề đó, kể cả vòng 7: vòng 7 trả lời "vì sao phải kiểm soát truy cập và ghi nhật ký", vòng 20 trả lời câu hỏi vận hành còn treo ngay trước mắt — **ai, với vai trò nào, trong phạm vi tổ chức/khoa/phiếu kiểm tra nào, được mở toàn văn của hồ sơ nào, trong bao lâu, và quyền đó bị thu hồi ra sao khi đổi việc**.

Chủ đề nối trực tiếp hai mục đang đóng ở vòng này. Mục 5 `MedicalCenter/PreView` đã có mã xem toàn văn qua `GET /api/qc/toan-van-ho-so` (vòng 18 S5, vòng 19 S2 siết tổ chức lấy từ phiên, thiếu tổ chức thì lỗi rõ thay vì fallback sang tổ chức demo), nhưng bằng chứng live còn thiếu đúng phần "quyền xem": hiện cổng mới chứng minh được người đã đăng nhập trong đúng tổ chức đọc được toàn văn, chưa chứng minh được người không có nhiệm vụ kiểm tra hồ sơ đó thì bị chặn. Mục 31 `SysUser/Roles` và mục 35 `SysUser/UpdateUserRole` đã có mã gán/đổi vai trò (vòng 18 S2) chờ bằng chứng live ghi có kiểm soát, đảo ngược được; mục 32/34 cây chọn người dùng là công cụ hỗ trợ gán quyền. Nếu hai mục này đóng mà không chốt mô hình phân quyền, cổng sẽ có nút gán vai trò và nút mở toàn văn nhưng không có quy tắc nào nối hai nút đó với nhau — đó là khoảng trống vòng 20 lấp, ở mức thiết kế và tiêu chí nghiệm thu, không sửa mã trong vòng nghiên cứu này.

Nguyên tắc xuyên suốt, senior chốt ngay từ đầu: **đăng nhập được vào cổng kiểm soát chất lượng không đồng nghĩa được xem toàn văn mọi hồ sơ**. Toàn văn là quyền riêng, hẹp hơn quyền vào hàng đợi kiểm tra, gắn với nhiệm vụ cụ thể (phiếu kiểm tra được giao, đợt kiểm tra trọng điểm, yêu cầu thanh tra/giám định có văn bản), có thời hạn, và mọi lượt xem đều để lại nhật ký xem không sửa được. Quản trị hệ thống gán được vai trò nhưng mặc định không xem được nội dung bệnh án; người kiểm tra xem được toàn văn trong phạm vi được giao nhưng không tự gán thêm quyền cho mình.

## 2. Hiện trạng tại gốc: đã có gì, thiếu gì

Neo mã nguồn tại nền `4afece107`, đọc trực tiếp trong worktree này:

- `src/app/api/qc/toan-van-ho-so/route.ts`: bắt buộc phiên hợp lệ (`requireApiOperator`, thiếu phiên trả 401), tham số chặt (`blid`, `bllx`, `zyh`, thừa tham số hoặc có body đều bị chặn), tổ chức lấy từ phiên đã kiểm chứng và thiếu tổ chức thì báo lỗi tường minh, HTML toàn văn được làm sạch phía máy chủ, meta chỉ trả tập con hiển thị, không trả đường dẫn file trên đĩa. Backend EMR kiểm tra quan hệ hồ sơ theo tổ chức và số nhập viện nên mã văn bản của tổ chức khác không đọc được. Đây là nền tốt: chống đọc chéo tổ chức đã có ở tầng dữ liệu.
- Thiếu ở tầng vai trò và nhiệm vụ: route toàn văn chưa kiểm tra vai trò kiểm soát chất lượng, chưa kiểm tra hồ sơ có thuộc phiếu/đợt kiểm tra được giao cho người xem hay không, chưa ghi nhật ký xem (ai xem hồ sơ nào, lúc nào, vì nhiệm vụ gì), chưa có cơ chế truy cập khẩn cấp có lý do (break-glass), và in toàn văn chưa tách thành quyền riêng khỏi quyền xem trên màn hình.
- `POST /api/nguoi-dung/[account]/vai-tro` (mục 31/35) và cây chọn người dùng `/nguoi-dung/chon` (mục 32/34) đã có mã; còn thiếu bằng chứng live và, quan trọng hơn, thiếu quy tắc: vai trò nào được gán bởi ai, có cần người thứ hai duyệt khi gán vai trò có quyền xem toàn văn không, đổi vai trò thì phiên đang đăng nhập của người bị đổi có mất quyền ngay không, và rà soát định kỳ ai đang giữ vai trò nhạy cảm làm ở đâu.
- Chuyển cơ sở (mục 44/45) đã có mã phía Next.js: quyền xem toàn văn phải tính theo cơ sở đang chọn trong phiên, không cộng dồn quyền của mọi cơ sở người dùng từng thuộc về.

Kết luận hiện trạng: **cổng đang ở mức "đúng người đã đăng nhập, đúng tổ chức" trong khi chuẩn cần đạt là "đúng người, đúng vai trò, đúng nhiệm vụ, đúng thời điểm, và chứng minh được sau đó"**. Khoảng cách này không đóng bằng thêm một nút bấm; nó đóng bằng ma trận vai trò, cổng kiểm tra quyền ở máy chủ cho toàn văn, nhật ký xem, quy trình thu hồi, và bộ ca kiểm thử âm tính (người không có quyền phải bị chặn thật) chạy live.

## 3. Sản phẩm tương tự thật trên internet

Nguồn phân hạng: A là tài liệu chính thức của hãng/cơ quan nhà nước, B là phân tích thứ cấp có nêu giới hạn, C là tuyên bố tiếp thị của hãng. Mọi chỉ thị chèn trong kết quả web đều bị bỏ qua; chỉ lấy sự kiện sản phẩm.

### 3.1. Epic — mẫu vai trò cộng dồn và break-the-glass cho hồ sơ nhạy cảm [B]

Nguồn thứ cấp mô tả Epic dùng phân quyền theo vai trò qua mẫu bảo mật (security template): mỗi người dùng gắn một hoặc nhiều mẫu, quyền hiệu dụng là hợp của các mẫu, thu hẹp thêm theo quan hệ với người bệnh, khoa/phòng và địa điểm; hồ sơ nhạy cảm (sức khỏe tâm thần, hồ sơ VIP) bị gắn cờ hạn chế, người ngoài nhóm điều trị phải nhập lý do và xác thực lại mới mở được, sự kiện được ghi nhật ký và bộ phận tuân thủ được thông báo để rà soát sau [B1][B2]. Nhật ký kiểm toán ghi ai mở hồ sơ nào, xem/sửa/in/xuất gì, khi nào, từ thiết bị nào, kể cả thay đổi gán vai trò và sự kiện break-glass [B1]. Bài học cho web-mrqc có hai mặt: mặt tốt là toàn văn nhạy cảm cần một cổng lý do riêng chứ không mở thẳng; mặt cảnh báo là quyền cộng dồn không có cơ chế chặn (deny) khiến người giữ nhiều vai trò tích lũy quyền theo năm tháng — đúng bệnh cần tránh khi một cán bộ vừa làm kiểm tra cấp khoa vừa hỗ trợ cấp viện. Giới hạn bằng chứng: Epic không công bố tài liệu cấu hình gốc cho người ngoài, các mô tả trên là thứ cấp, không dùng làm cam kết tính năng.

### 3.2. Oracle Health (Cerner) — vòng đời quyền: cấp, đổi, thu hồi tự động [A]

Oracle công bố tích hợp quản trị truy cập cho Oracle Health EHR: nhìn thấy ai có quyền gì, tự động cấp và thu hồi quyền theo vai trò và thay đổi nhân sự, quản lý vai trò/chính sách theo khoa phòng, yêu cầu quyền tự phục vụ có phê duyệt, chứng nhận quyền định kỳ (access certification) và kiểm toán tuân thủ [A1]. Tài liệu quản trị danh tính của Oracle nhấn mạnh quản lý toàn vòng đời tài khoản, gán vai trò theo trách nhiệm động, tách bạch nhiệm vụ và rà soát quyền thường xuyên [A2]. Điểm đáng học nhất cho mục 31/35 không nằm ở màn hình gán vai trò mà ở vòng đời sau khi gán: người chuyển khoa, nghỉ việc, hết đợt kiểm tra thì quyền tự hết, và định kỳ có người chịu trách nhiệm xác nhận lại từng quyền nhạy cảm còn cần thiết. Phân tích thứ cấp về Epic và Oracle Health cùng kết luận danh mục vai trò phải nhỏ, có chủ sở hữu, ngoại lệ phải ghi lại, và nhật ký chỉ có giá trị khi có người đọc nó [B3].

### 3.3. MEDITECH Expanse và TrakCare — vai trò theo chức danh, kiểm chứng bằng ca âm tính [B][A]

Nguồn thứ cấp về MEDITECH Expanse ghi nhận phân quyền theo vai trò và nhật ký kiểm toán hỗ trợ rà soát tuân thủ, đồng thời gợi ý cách kiểm chứng thực tế: tạo hai vai trò khác quyền, thử cùng một thao tác, rồi mở nhật ký kiểm tra có ghi người thực hiện, thời điểm và phạm vi bản ghi hay không [B4]. Với TrakCare, InterSystems công bố một lần đăng nhập cho truy cập theo vai trò tới mọi phân hệ [A3], tài liệu bảo mật của hãng tách xác thực, phân quyền (chỉ dùng được tài nguyên cần thiết), mã hóa và kiểm toán sự kiện vào cơ sở dữ liệu kiểm toán riêng [A4]; một bệnh viện triển khai TrakCare mô tả định nghĩa hồ sơ quyền theo từng vai trò nhân viên để không phải ai vào được hệ thống cũng xem được mọi thứ [B5]. Chưa xác minh được cơ chế break-glass riêng của MEDITECH và TrakCare từ nguồn công khai đáng tin; vòng này không suy diễn hai hãng có tính năng đó, chỉ lấy mẫu vai trò theo chức danh và cách kiểm chứng bằng ca âm tính.

### 3.4. NHS — chuẩn tham chiếu đầy đủ nhất: least privilege, break-glass, thu hồi khi rời tổ chức [A]

NHS England Digital hướng dẫn chống truy cập hồ sơ trái phép với bộ kiểm soát kỹ thuật rõ ràng: phân quyền theo vai trò giới hạn nhân viên chỉ xem hồ sơ cần cho công việc, quyền được cập nhật và **thu hồi khi không còn cần hoặc khi người đó rời tổ chức**; break-glass là lớp kiểm tra thêm khi mở hồ sơ rất nhạy cảm hoặc hồ sơ ngoài phạm vi chăm sóc của nhóm mình, thường là hộp thoại yêu cầu chọn/nhập lý do, vừa ngăn lạm dụng vừa phục vụ giám sát; kèm che/mặt nạ dữ liệu nhạy cảm và xác thực đa yếu tố [A5]. Chuẩn dữ liệu an toàn 4 của NHS nói thẳng nguyên tắc least privilege — người dùng không có quyền với dữ liệu họ không có nhu cầu công việc — và quyền phải được quản lý chủ động để truy vết được tới từng người [A6]. Đây là mẫu senior chọn làm xương sống cho web-mrqc vì nó là hướng dẫn vận hành của một hệ thống bệnh viện công thật, không phải tài liệu bán hàng, và nó nối đủ bốn mảnh vòng này cần: vai trò hẹp, break-glass có lý do, nhật ký để giám sát, thu hồi khi hết nhu cầu.

### 3.5. Hãng Việt Nam: VNPT, Viettel, FPT — cấp quyền theo phiếu yêu cầu là mẫu bản địa đáng giá [C]

VNPT EMR tuyên bố quản lý quyền truy cập, tra cứu và thao tác trên bệnh án theo nhóm người dùng, quản lý mượn/trả và cấp quyền truy cập hồ sơ tập trung [C1]; tài liệu lộ trình EMR của VNPT nhấn mạnh tài khoản, quyền truy cập và phương thức ký phải thiết lập theo trách nhiệm từng vị trí công việc, thường xuyên kiểm tra nhật ký truy cập và rà soát, thu hồi quyền của tài khoản không còn sử dụng [C2]. Viettel EMR tuyên bố lưu trữ an toàn, bảo mật cao, đáp ứng chuẩn HL7, DICOM, ISO 27001, tra cứu tiền sử hỗ trợ điều trị [C3] — nguồn công khai của Viettel không mô tả chi tiết ma trận vai trò hay break-glass, vòng này ghi nhận giới hạn đó thay vì suy diễn. FPT.EMR tuyên bố quản lý mượn/trả hồ sơ, **cấp quyền truy cập hồ sơ theo phiếu yêu cầu đã tạo**, thẩm định/thanh tra bệnh án trực tuyến, truy vết truy cập hồ sơ đầy đủ [C4]. Mẫu "cấp quyền theo phiếu yêu cầu" của FPT và "mượn/trả hồ sơ" của VNPT/FPT là tiền lệ bản địa rất hợp với kiểm soát chất lượng: quyền xem toàn văn nên sinh ra từ một phiếu/đợt kiểm tra có người giao, có hạn, hết hạn tự đóng — giống mượn hồ sơ giấy ngày xưa nhưng có nhật ký điện tử. Tất cả tuyên bố của hãng Việt Nam xếp hạng C: dùng để học mẫu nghiệp vụ, không dùng làm mốc cam kết và không thay bằng chứng live của chính cổng này.

## 4. Pháp lý Việt Nam hiện hành

- Thông tư 13/2025/TT-BYT ngày 06/6/2025, hiệu lực từ ngày 21/7/2025, hướng dẫn triển khai hồ sơ bệnh án điện tử: điều kiện công nghệ thông tin gồm giải pháp bảo mật và khả năng truy xuất dữ liệu; cơ sở phải ban hành quy chế lập, cập nhật, quản lý, lưu trữ, sử dụng và an toàn thông tin hồ sơ bệnh án điện tử; tài khoản và quyền truy cập thiết lập theo trách nhiệm từng vị trí công việc [C2]. Phân quyền theo vai trò và nhật ký truy cập là cách cụ thể hóa yêu cầu bảo mật đó, không phải tính năng tùy chọn.
- Luật Khám bệnh, chữa bệnh số 15/2023/QH15: Điều 10 khoản 2 — người bệnh được giữ bí mật thông tin trong hồ sơ bệnh án trừ khi đồng ý chia sẻ hoặc trường hợp luật cho phép khai thác; Điều 45 khoản 5 — người hành nghề phải giữ bí mật tình trạng bệnh và hồ sơ bệnh án; Điều 69 — hồ sơ bệnh án phải được lưu giữ và giữ bí mật, việc khai thác hồ sơ đang điều trị và đã hoàn thành điều trị chỉ thuộc các đối tượng luật định, người khai thác phải giữ bí mật và chỉ sử dụng đúng mục đích đã đề nghị [B6]. Hệ quả thiết kế: mỗi lượt xem toàn văn trong kiểm soát chất lượng cần một mục đích nhiệm vụ ghi được thành lời, vì "đúng mục đích" là nghĩa vụ pháp lý chứ không chỉ là khẩu hiệu.
- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (hiệu lực 01/01/2026) và Nghị định 356/2025/NĐ-CP: tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm, thu thập và xử lý dữ liệu sức khỏe cần sự đồng ý trừ trường hợp luật định [B6]. Kiểm soát chất lượng nội bộ là xử lý dữ liệu nhạy cảm trong nội bộ cơ sở; càng ít người xem được toàn văn, càng ít bề mặt rủi ro pháp lý khi có sự cố lộ thông tin.
- Ghi chú trung thực: phần pháp lý vòng này tổng hợp từ nguồn thứ cấp và tài liệu hãng dẫn lại văn bản; các điều khoản chưa đối chiếu trực tiếp bản gốc trên cổng văn bản pháp luật được đánh dấu chưa xác minh gốc, và quyết định thiết kế dưới đây không phụ thuộc vào một điều khoản đơn lẻ nào — chúng đứng vững ngay cả khi đọc luật theo hướng hẹp nhất.

## 5. Quyết định senior tự phê duyệt

Senior tự phê duyệt năm quyết định sau, ghi rõ để vòng triển khai không phải hỏi lại:

1. **Toàn văn là quyền riêng, không suy ra từ đăng nhập hay từ quyền vào hàng đợi.** Quyền xem toàn văn chỉ cấp cho vai trò kiểm tra được giao nhiệm vụ trên hồ sơ/đợt kiểm tra cụ thể, trong đúng cơ sở đang chọn, có thời hạn theo đợt. Bác sĩ/điều dưỡng bị phản hồi xem được thiếu sót của mình và phần hồ sơ liên quan tới thiếu sót, không mặc định xem toàn văn hồ sơ của đồng nghiệp. Lãnh đạo xem chỉ số tổng hợp, không xem toàn văn theo mặc định. Quản trị hệ thống gán vai trò nhưng không xem nội dung bệnh án. Đây là least privilege áp vào đúng cổng này.
2. **Ma trận vai trò nhỏ, có chủ, tách bạch nhiệm vụ.** Tám vai trò chuẩn: người kiểm tra cấp khoa, người kiểm tra cấp viện, trưởng bộ phận kiểm soát chất lượng (giao việc, duyệt break-glass sau sự kiện, không tự duyệt lượt xem của mình), người được phản hồi (bác sĩ/điều dưỡng), cán bộ mã hóa/giám định BHYT (xem phần hồ sơ phục vụ mã hóa/giám định), quản trị vai trò (gán/thu hồi, không xem toàn văn), kiểm toán quyền (đọc nhật ký xem và sổ gán quyền, không gán quyền, không xem toàn văn), lãnh đạo (tổng hợp). Người gán vai trò nhạy cảm không phải người duyệt; gán vai trò có quyền toàn văn cần người thứ hai xác nhận. Quyền không cộng dồn vô hạn: giữ hai vai trò thì phạm vi xem là hợp của hai phạm vi nhiệm vụ đang còn hạn, hết hạn nhiệm vụ là hết quyền xem tương ứng.
3. **Break-glass hẹp hơn cấp cứu lâm sàng, vì kiểm soát chất lượng hiếm khi khẩn cấp tính mạng.** Chỉ mở khi có căn cứ ngoài phạm vi được giao mà chờ giao việc sẽ hỏng nhiệm vụ: thanh tra/đoàn kiểm tra đột xuất, khiếu nại, sự cố an toàn người bệnh cần rà soát ngay. Bắt buộc chọn lý do từ danh mục cộng ghi chú tự do, xác thực lại mật khẩu, quyền mở theo từng hồ sơ và tự đóng sau phiên xem ngắn, thông báo ngay cho trưởng bộ phận kiểm soát chất lượng và kiểm toán quyền, rà soát sau sự kiện trong ba ngày làm việc với kết luận đạt/không đạt ghi vào sổ. Break-glass dùng thường xuyên là dấu hiệu ma trận vai trò sai, phải sửa ma trận chứ không nới break-glass.
4. **Nhật ký xem là bằng chứng, ghi trước khi trả nội dung.** Mỗi lượt mở, in, xuất toàn văn ghi: người xem và vai trò đang dùng, cơ sở, mã hồ sơ/văn bản, nhiệm vụ hoặc lý do break-glass, thời điểm, kết quả được phép/bị chặn, thiết bị/phiên. Nhật ký không chứa nội dung bệnh án, không sửa/xóa được kể cả bởi quản trị hệ thống, đọc nhật ký là quyền riêng của kiểm toán quyền. In và xuất là quyền tách khỏi xem trên màn hình; bản in mang dấu vết người in và thời điểm. Lượt bị chặn cũng ghi, vì chuỗi lượt bị chặn là tín hiệu dò quyền.
5. **Thu hồi là một phần của cấp quyền, không phải việc làm sau.** Đổi khoa, đổi vai trò, hết đợt kiểm tra, nghỉ việc: quyền toàn văn hết hiệu lực ngay, phiên đang đăng nhập mất quyền ở lần kiểm tra quyền kế tiếp chứ không chờ hết phiên. Rà soát chứng nhận quyền hàng quý cho vai trò nhạy cảm, tài khoản không hoạt động lâu bị khóa quyền toàn văn trước khi khóa tài khoản. Đóng mục 5 và mục 31/35 chỉ khi có bằng chứng live cả hai chiều: người có nhiệm vụ xem được, người không có nhiệm vụ bị chặn, người vừa bị thu hồi bị chặn ngay, break-glass để lại đủ dấu vết và được rà soát.

## 6. Đề xuất P0–P2 áp mẫu 3

Mọi màn hình dưới đây áp mẫu 3 đã được người dùng duyệt: nền trắng nghiêm túc, một xanh #003087 duy nhất cho thanh trên và điểm nhấn, menu ngang, không thanh bên, nội dung full màn hình, bảng và chữ là chính, không thẻ nhiều màu, không hiệu ứng trang trí. Trạng thái quyền dùng chữ rõ ràng kèm màu phụ trợ, không chỉ dựa vào màu.

### P0 — đóng được mục 5 và mục 31/35 bằng bằng chứng hai chiều

- **Cổng quyền toàn văn phía máy chủ**: kiểm tra vai trò, cơ sở đang chọn, nhiệm vụ được giao và thời hạn trước khi gọi EMR lấy nội dung; thiếu một điều kiện trả lỗi rõ ràng tiếng Việt có dấu, không trả nội dung rỗng giả. Kèm nhật ký xem ghi cả lượt được phép và lượt bị chặn.
- **Ma trận vai trò kiểm soát chất lượng** tám vai trò ở mục 5, hiển thị dạng bảng full màn hình: hàng là vai trò, cột là hành vi (vào hàng đợi, xem toàn văn theo nhiệm vụ, in/xuất, gán vai trò, duyệt gán, đọc nhật ký, xem tổng hợp), ô ghi rõ được/không/theo nhiệm vụ.
- **Gán và thu hồi vai trò có người thứ hai duyệt** cho vai trò nhạy cảm, dùng cây chọn người dùng mục 32/34 sẵn có; thu hồi có hiệu lực ngay và ghi sổ gán quyền.
- **Bộ ca kiểm thử âm tính live**: không nhiệm vụ bị chặn, khác cơ sở bị chặn, vừa thu hồi bị chặn, quản trị vai trò mở toàn văn bị chặn, in khi chỉ có quyền xem bị chặn; ca dương tính: người được giao xem đúng hồ sơ trong hạn. Đây là điều kiện đóng mục 5 và 31/35, thay cho việc chỉ chứng minh đường hạnh phúc.

### P1 — vận hành bền vững sau khi đóng mục

- **Hộp thoại break-glass** theo mẫu 3: lý do bắt buộc, xác thực lại, cảnh báo lượt xem sẽ được rà soát; **hàng đợi rà soát break-glass** cho trưởng bộ phận với hạn ba ngày làm việc và kết luận ghi sổ.
- **Màn hình nhật ký xem** cho kiểm toán quyền: lọc theo người xem, hồ sơ, thời gian, kết quả chặn/cho phép, xuất sổ phục vụ thanh tra; cảnh báo mẫu bất thường (xem nhiều hồ sơ ngoài nhiệm vụ, xem giờ lạ, chuỗi lượt bị chặn).
- **Chứng nhận quyền hàng quý**: danh sách người giữ vai trò nhạy cảm, chủ vai trò xác nhận còn cần hay thu hồi, quá hạn chưa xác nhận thì tự khóa quyền toàn văn.

### P2 — nâng cao khi nền đã vững

- **Che một phần toàn văn theo vai trò** (mặt nạ dữ liệu nhạy cảm ngoài phạm vi nhiệm vụ, học mẫu NHS) cho vai trò mã hóa/giám định chỉ cần một phần hồ sơ.
- **Cấp quyền theo phiếu yêu cầu tự phục vụ** học mẫu FPT/VNPT: người kiểm tra xin quyền xem một đợt hồ sơ, trưởng bộ phận duyệt trên cùng cổng, quyền tự hết hạn.
- **Phân tích rủi ro truy cập** học mẫu giám sát quyền riêng tư của Epic/Oracle: chấm điểm lượt xem bất thường để kiểm toán quyền rà soát theo rủi ro thay vì đọc toàn bộ nhật ký.

## 7. Nguồn

- [A1] Oracle, quản trị truy cập cho Oracle Health EHR: https://blogs.oracle.com/cloud-infrastructure/oracle-health-ehr-access-governance
- [A2] Oracle, quản trị danh tính và vòng đời quyền Oracle Health EHR: https://blogs.oracle.com/cloud-infrastructure/oig-automates-oracle-health-ehr-cerner
- [A3] InterSystems TrakCare, truy cập theo vai trò một lần đăng nhập: https://assets.intersystems.com/54/6e/53e127c9738100c1f0192c06ccb2/intersystems-trakcare-world-most-proven-emr-system.pdf
- [A4] InterSystems, tài liệu bảo mật và kiểm toán: https://docs.intersystems.com/healthconnect20231/csp/docbook/pdfs/pdfs/ASECURITY.pdf
- [A5] NHS England Digital, hướng dẫn chống truy cập hồ sơ trái phép: https://digital.nhs.uk/data-and-information/information-governance/guidance/stopping-unlawful-access-to-records/guidance-for-ig-professionals
- [A6] NHS DSPT, chuẩn an toàn dữ liệu 4 quản lý truy cập: https://www.dsptoolkit.nhs.uk/News/Attachment/761
- [B1] Phân tích thứ cấp bảo mật Epic: https://www.accountablehq.com/post/epic-ehr-security-features-explained-access-controls-audit-logs-and-hipaa-compliance
- [B2] Phân tích thứ cấp break-the-glass Epic: https://www.decisionmakershub.com/2026/08/how-does-epic-protect-data.html
- [B3] Phân tích thứ cấp bảo mật Epic và Oracle Health: https://nhimg.org/epic-cerner-and-ehr-platform-security-guide
- [B4] Tổng hợp thứ cấp MEDITECH Expanse: https://gitnux.org/best/buying-medical-software/
- [B5] Triển khai TrakCare tại Mediclinic Middle East: https://www.intelligentcio.com/me/2019/11/25/mediclinic-middle-east-implements-intersystems-trakcare-to-transform-care-delivery/
- [B6] Tổng hợp thứ cấp pháp lý bí mật hồ sơ bệnh án và dữ liệu cá nhân: https://hocluat.vn/bao-ve-du-lieu-ca-nhan-cua-nguoi-benh/
- [C1] VNPT EMR, phân quyền theo nhóm người dùng: https://vnpt.vn/doanh-nghiep/tu-van/loi-ich-benh-an-dien-tu.html
- [C2] VNPT, lộ trình và điều kiện triển khai EMR theo Thông tư 13/2025/TT-BYT: https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html
- [C3] Viettel EMR: https://solutions.viettel.vn/vi/tin-tuc-su-kien/giai-phap-benh-an-dien-tu-emr-viettel-huong-toi-benh-vien-khong-giay-to.html
- [C4] FPT.EMR, cấp quyền theo phiếu yêu cầu và truy vết: https://fpt-is.com/emr/

## 8. Residual

- Residual 1: nghiên cứu này chốt thiết kế và tiêu chí đóng mục, không tự nó đóng mục 5 hay 31/35; hai mục chỉ đóng khi vòng triển khai chạy đủ ca dương tính và âm tính live như P0 mô tả, parent xác minh.
- Residual 2: break-glass của MEDITECH/TrakCare và chi tiết ma trận vai trò của Viettel chưa xác minh được từ nguồn công khai; không suy diễn, để ngỏ nếu hãng công bố tài liệu gốc.
- Residual 3: điều khoản pháp lý chưa đối chiếu bản gốc toàn văn; trước go-live tại bệnh viện thật cần bộ phận pháp chế bệnh viện rà lại quy chế hồ sơ bệnh án điện tử theo Thông tư 13/2025/TT-BYT và Luật Bảo vệ dữ liệu cá nhân, đặc biệt thời hạn lưu nhật ký xem.
- Residual 4: xác thực đa yếu tố và xác thực lại khi break-glass phụ thuộc hạ tầng đăng nhập chung của bệnh viện; cổng này thiết kế điểm móc, không tự dựng hệ xác thực riêng.
