# Danh sách kiểm tra trực tiếp đợt L3 họ F2 — LC-011 đến LC-023 (web-base-web)

- **Lập:** 2026-12-30, vòng 14 lát 5 (S5), nhánh
  `dot-r14-baseweb-s5-l3-prep` tách từ V2.2 `5eeac579f`.
- **Nguồn:** `docs/livecheck112-plan.md` (họ F2, đợt L3, 13 mục
  LC-011 đến LC-023), `docs/review100-matrix.md` mục 14, 15, 17–22,
  24–28 trong bảng 131, mã nguồn tại nền trên. Tài liệu này chỉ
  chuẩn bị cho người kiểm tra trực tiếp (web-checker); lát này
  **không đăng nhập trực tiếp, không nâng PASS live mục nào**,
  trạng thái giữ nguyên PASS-code — chưa live cho cả 13 mục.
- **Phạm vi họ F2:** từ điển dữ liệu `ItemsData` (LC-011 đến
  LC-016, trang `/tu-dien`) và loại dữ liệu `ItemsType`
  (LC-017 đến LC-023, trang `/du-lieu-co-ban/sys-items`). Hai mục
  `Details` chết ở gốc (mục 16 và 23 bảng 131) không kiểm tra lại.

## 1. Điều kiện tiên quyết và quy tắc an toàn cho cả đợt

1. Chỉ chạy khi L1 và L2 đã đạt trọn theo kế hoạch 112 mục; bản
   dựng qua cổng bộ nhớ đã chốt (heap1536, bộ nhớ khả dụng tối
   thiểu 1400MB, một bản dựng tại một thời điểm), dịch vụ nền thật
   kiểm chứng trực tiếp trước khi đăng nhập, SSO qua
   `http://127.0.0.1:5208`, cổng Next.js của cổng này là 3538.
2. Đăng nhập demo tối đa một lần, kiểm tra kịch bản gửi đúng giá
   trị băm đã tính trước khi đăng nhập; sai một lần là dừng và
   điều tra, không thử lại. Đọc lại trạng thái `identitySig` trong
   `docs/identity-sig-registry.md` tại thời điểm chạy; luồng thật
   nhận `IDENTITY_SIG_INVALID` thì dừng, ghi defect, không tắt
   kiểm chứng để cho qua.
3. Mở sẵn bảng mạng của trình duyệt và ghi sổ từng yêu cầu
   `/api/base`: phương thức, `action`, mã HTTP, `sub_code` khi có.
   Yêu cầu đọc đi bằng GET, yêu cầu ghi đi bằng POST; mọi thăm dò
   không hợp lệ ở mục 4 phải cho **0 POST ghi** và số bản ghi
   trước/sau không đổi.
4. Không sửa, không lưu bất kỳ bản ghi thật nào. Lý do đọc từ mã:
   `ItemsData_SubmitForm` ép `TopOrganizeId = "*"` (mục dùng
   chung toàn hệ thống) nên sửa nhầm một mục thật sẽ chạm dữ liệu
   dùng chung của mọi cổng; `ItemsType` là gốc của mọi danh sách
   chọn từ điển. Ghi duy nhất trên hàng giả đánh dấu rõ theo
   giao thức ở mục 5.
5. Bằng chứng mỗi mục: thời gian, route, mã HTTP và `sub_code`
   khi có, ảnh máy tính và điện thoại sau đăng nhập (mục không có
   trang riêng thì ảnh của trang chứa nó, ghi rõ trang chứa),
   số POST ghi, số bản ghi trước/sau nếu có ghi, kết luận đề nghị
   nâng PASS live hoặc hạ PARTIAL/MISSING kèm defect. Giao diện
   phải là xanh nước biển + trắng, tiếng Việt đủ dấu, phiên không
   hết hạn sớm trong suốt đợt; để yên và tải lại trang giữa chừng
   vẫn giữ phiên.
6. Thứ tự chạy trong một lượt đăng nhập: đọc toàn bộ 13 mục
   trước (LC-011, 013, 014, 015, 017, 019, 020, 021, 022), rồi
   thăm dò không hợp lệ của biểu mẫu (LC-012, 018), cuối cùng mới
   ghi hàng giả (LC-016, 023) trong một cửa sổ ngắn rồi vô hiệu
   và dọn ngay theo mục 5, để hàng giả không nằm lâu trong danh
   sách chọn dùng chung.

## 2. Bảng 13 mục: route, dữ liệu thật kỳ vọng, thăm dò, ảnh

| Mã | Mục gốc | Route và nơi lấy bằng chứng | Dữ liệu thật kỳ vọng | Thăm dò không hợp lệ (0 POST ghi) | Ảnh máy tính + điện thoại |
| --- | --- | --- | --- | --- | --- |
| LC-011 | `ItemsData/Index` | `/tu-dien`, mục "Quản trị mục từ điển" | Trang mở sau đăng nhập; cây loại từ điển nạp thật; chưa chọn loại thì lưới chờ chọn loại, không hiện dữ liệu bịa; chọn một loại thật thì lưới hiện các mục của loại đó (tên mục, mã mục, loại từ điển, mô tả, thứ tự, trạng thái, người tạo/thời gian) | Không áp dụng (trang đọc); tìm từ khóa không tồn tại cho trạng thái rỗng trung thực, 0 POST | Toàn trang `/tu-dien` và lưới sau khi chọn loại, cả hai kích thước |
| LC-012 | `ItemsData/Form` | `/tu-dien`, biểu mẫu thêm/sửa trong mục quản trị | Mở thêm mới: loại từ điển lấy sẵn loại đang chọn; mở sửa một mục thật chỉ để xem rồi hủy, mọi trường khớp lưới, không lưu | Xóa trống tên mục rồi bấm lưu; xóa trống mã mục rồi bấm lưu; nhập thứ tự `-1` và `1.5` rồi bấm lưu; mỗi lần lỗi theo trường, hộp kiểm trạng thái đang tích sẵn phải xét riêng ở mục 4, 0 POST, đóng biểu mẫu bằng hủy | Biểu mẫu thêm mới và biểu mẫu sửa (chỉ xem), cả hai kích thước |
| LC-013 | `ItemsData/GetSelectJson` | Bằng chứng giao diện ở trang chứa danh sách chọn thật, xem cảnh báo D2 ở mục 6; bổ sung GET `/api/base?action=ItemsData_GetSelectJson&code=OrganizeType` | Danh sách chọn khớp mục thật đang dùng của loại đã chọn (giá trị là mã mục, nhãn là tên mục), chọn được đúng mã; mã loại không tồn tại cho danh sách rỗng trung thực, không lỗi vỡ trang | Không ghi; chọn rồi bỏ chọn không phát POST ghi | Trang chứa danh sách chọn đang mở, cả hai kích thước |
| LC-014 | `ItemsData/GetGridJson` | `/tu-dien` sau khi chọn loại; GET kèm `itemId` của loại và `keyword` khi tìm | HTTP thành công, số dòng và tổng khớp số mục thật của loại, tìm theo tên/mã lọc đúng, loại không có mục con hiện rỗng trung thực; kiểm riêng phân trang theo cảnh báo D8 ở mục 6 | Tìm từ khóa không tồn tại, 0 POST | Lưới một loại có nhiều mục và trạng thái rỗng, cả hai kích thước |
| LC-015 | `ItemsData/GetFormJson` | `/tu-dien`, mở sửa một mục thật (chỉ xem, hủy); bổ sung GET với mã bản ghi không tồn tại | Nạp đúng một bản ghi thật, mọi trường khớp lưới và gốc; mã không tồn tại báo lỗi rõ hoặc rỗng trung thực, không ghi, không vỡ biểu mẫu | Mã bản ghi không tồn tại phải thật sự không tồn tại (chuỗi ngẫu nhiên dài, không đệm khoảng trắng vào mã thật), 0 POST | Biểu mẫu sửa đã nạp dữ liệu thật, cả hai kích thước |
| LC-016 | `ItemsData/SubmitForm` | `/tu-dien`, chỉ trên hàng giả của mục 5 | Thêm hàng giả dưới loại giả, sửa tên hàng giả, vô hiệu hàng giả; lưới và tổng đếm thay đổi đúng từng bước; mục thật không đổi | Thăm dò không hợp lệ của LC-012 chạy lại trên biểu mẫu thêm hàng giả trước khi lưu thật, 0 POST | Hàng giả trong lưới trước và sau vô hiệu, cả hai kích thước |
| LC-017 | `ItemsType/Index` | `/du-lieu-co-ban/sys-items`, mục "Quản trị loại từ điển" | Trang mở sau đăng nhập; phần đọc phía trên liệt kê nhóm từ điển thật; lưới quản trị hiện loại thật (tên loại, mã loại, loại cha, mô tả, thứ tự, trạng thái, người tạo/thời gian) | Không áp dụng (trang đọc); tìm từ khóa không tồn tại cho trạng thái rỗng trung thực, 0 POST | Toàn trang và lưới quản trị, cả hai kích thước |
| LC-018 | `ItemsType/Form` | `/du-lieu-co-ban/sys-items`, biểu mẫu thêm/sửa | Mở thêm mới: loại cha chọn được từ cây thật; mở sửa một loại thật chỉ để xem rồi hủy, mọi trường khớp lưới, không lưu | Xóa trống tên loại rồi bấm lưu; xóa trống mã loại rồi bấm lưu; nhập thứ tự `-1` và `1.5` rồi bấm lưu; lỗi theo trường, 0 POST | Biểu mẫu thêm mới và biểu mẫu sửa (chỉ xem), cả hai kích thước |
| LC-019 | `ItemsType/GetTreeSelectJson` | `/du-lieu-co-ban/sys-items`, danh sách chọn "Loại cha" trong biểu mẫu | Cây chọn khớp loại thật đang dùng, quan hệ cha con đúng, chọn được đúng mã loại cha; loại đã vô hiệu không xuất hiện trong cây chọn | Mở biểu mẫu rồi hủy, 0 POST; trên hàng giả, chọn chính nó hoặc cấp dưới của nó làm loại cha phải bị chặn trước khi lưu (chạy ở cửa sổ ghi mục 5) | Biểu mẫu với danh sách loại cha đang mở, cả hai kích thước |
| LC-020 | `ItemsType/GetTreeJson` | Cây chọn loại ở `/tu-dien` (nơi gọi thật, xem D3 ở mục 6); bổ sung GET `/api/base?action=ItemsType_GetTreeJson` | Cây khớp loại thật đang dùng, nhãn là tên loại, chọn một loại thì lưới mục của LC-014 nạp theo loại đó; cây lỗi tải thì hiện thông báo tiếng Việt kèm nút tải lại, không rơi về nhập mã tay | Chọn rồi đổi loại, 0 POST ghi | Cây loại ở `/tu-dien` sau khi chọn một loại, cả hai kích thước |
| LC-021 | `ItemsType/GetTreeGridJson` | `/du-lieu-co-ban/sys-items`, lưới quản trị; GET kèm `keyword` khi tìm | HTTP thành công, lưới khớp số loại thật (kể cả loại đã vô hiệu, vì gốc lấy toàn bộ danh sách), tìm theo tên/mã giữ đúng quan hệ cha con; kiểm riêng phân trang theo D8 | Tìm từ khóa không tồn tại, 0 POST | Lưới loại và kết quả tìm kiếm, cả hai kích thước |
| LC-022 | `ItemsType/GetFormJson` | `/du-lieu-co-ban/sys-items`, mở sửa một loại thật (chỉ xem, hủy); bổ sung GET với mã bản ghi không tồn tại | Nạp đúng một loại thật, mọi trường khớp lưới; mã không tồn tại báo lỗi rõ hoặc rỗng trung thực, không ghi | Mã bản ghi không tồn tại phải thật sự không tồn tại, 0 POST | Biểu mẫu sửa đã nạp dữ liệu thật, cả hai kích thước |
| LC-023 | `ItemsType/SubmitForm` | `/du-lieu-co-ban/sys-items`, chỉ trên hàng giả của mục 5 | Thêm loại giả, sửa tên loại giả, vô hiệu loại giả; cây chọn LC-019 và cây LC-020 hết thấy loại giả sau vô hiệu; loại thật không đổi | Thăm dò không hợp lệ của LC-018 chạy lại trên biểu mẫu thêm loại giả trước khi lưu thật, 0 POST | Loại giả trong lưới trước và sau vô hiệu, cả hai kích thước |

## 3. Kỳ vọng dữ liệu thật đọc từ mã (để đối chiếu, không tin số cứng trên giao diện)

- `ItemsType_GetTreeGridJson` lấy toàn bộ loại (kể cả đã vô hiệu)
  và lọc theo tên hoặc mã chứa từ khóa, giữ cây cha con;
  `ItemsType_GetTreeSelectJson` và `ItemsType_GetTreeJson` chỉ lấy
  loại đang dùng. Vì vậy tổng dòng lưới LC-021 có thể lớn hơn số
  nút cây LC-019/LC-020; chênh lệch đúng bằng số loại đã vô hiệu
  thì là đúng gốc, không phải defect.
- `ItemsData_GetGridJson` phụ thuộc phạm vi cơ sở của phiên: phạm
  vi dùng chung lấy danh sách mục dùng chung theo loại, phạm vi cơ
  sở lấy mục của cơ sở kèm cờ cho phép sửa. Người kiểm tra ghi rõ
  phiên đang ở phạm vi nào (cột "Cho phép sửa" hiện gì) trước khi
  kết luận số dòng; hai phạm vi cho số dòng khác nhau là đúng mã.
- `ItemsData_GetSelectJson` nhận tham số mã loại và trả các mục
  đang dùng của loại đó (giá trị mã mục, nhãn tên mục), trừ mã đặc
  biệt `tsypbz` trả danh sách liệt kê thuộc tính thuốc từ mã nguồn
  chứ không từ từ điển; không dùng `tsypbz` làm bằng chứng dữ liệu
  từ điển thật cho LC-013.
- Trạng thái hiển thị ở cột là "Đang dùng (1)" hoặc "Ngừng dùng
  (0)"; trong biểu mẫu chỉ có hộp kiểm cạnh nhãn "Trạng thái"
  (xem D7 ở mục 6). Thứ tự là số nguyên không âm; tên và mã bắt
  buộc ở cả hai biểu mẫu; loại từ điển bắt buộc và phải thuộc cây
  thật khi thêm mới hoặc đổi loại; loại cha không bắt buộc, rỗng
  nghĩa là loại gốc.
- Số "72 loại / 388 mục con" in cứng trên `/tu-dien` và "72 nhóm"
  ở trang loại là ảnh chụp thăm dò ngày 2026-12-14, không phải số
  đếm trực tiếp (xem D4 ở mục 6). Người kiểm tra đếm số thật tại
  thời điểm chạy và ghi cả hai số; lệch nhau là defect hiển thị,
  không tự sửa số trong lúc kiểm tra.

## 4. Thăm dò không hợp lệ: cách làm để chắc chắn 0 POST ghi

1. Mở biểu mẫu thêm mới (không mở sửa bản ghi thật để thăm dò).
   Hộp kiểm trạng thái đang tích sẵn: khi thăm dò trường bắt buộc
   phải **bỏ tích hộp kiểm trước khi bấm lưu** theo quy tắc khóa
   ghi của kế hoạch 112 mục, để biểu mẫu không hợp lệ ở nhiều
   trường cùng lúc và không thể lưu thành công nếu một kiểm tra
   phía máy khách bị hỏng; ghi rõ trong bằng chứng là đã bỏ tích.
2. Từng thăm dò một: tên trống; mã trống; thứ tự `-1`; thứ tự
   `1.5`. Sau mỗi lần bấm lưu: lỗi hiện đúng trường, tiêu điểm về
   trường lỗi, bảng mạng không có POST `/api/base`, tổng số bản
   ghi trên lưới không đổi. Đóng bằng hủy và xác nhận hộp thoại bỏ
   thay đổi nếu hiện.
3. Riêng `ItemsData`: thêm mới khi chưa chọn loại phải bị chặn
   hoặc nút thêm yêu cầu chọn loại trước; ghi lại hành vi thật,
   không tự chọn loại thật rồi lưu thử.
4. Riêng `ItemsType`: thăm dò chọn chính mình hoặc cấp dưới làm
   loại cha chỉ chạy trên hàng giả trong cửa sổ ghi (mục 5), vì
   mở sửa loại thật rồi bấm lưu là cấm tuyệt đối dù kỳ vọng bị
   chặn.
5. Bất kỳ POST ghi nào phát sinh ngoài cửa sổ ghi hàng giả đều là
   ghi ngoài ý muốn: dừng đợt, công khai ngay trong báo cáo kèm
   `action`, thời gian và cách dọn, không kiểm tiếp cho tới khi
   parent xử lý.

## 5. Giao thức ghi hàng giả đảo ngược được (LC-016 và LC-023)

Đọc mã cho thấy cả hai họ **không có chức năng xóa** ở giao diện,
BFF, API và controller gốc (xem D1 ở mục 6). Vì vậy đảo ngược
gồm hai lớp: vô hiệu bằng trạng thái ngay trong lượt kiểm tra, và
xóa cứng bằng câu lệnh dữ liệu do parent duyệt theo đúng mã bản
ghi đã ghi lại. **Chưa có xác nhận của parent về lớp xóa cứng thì
không bắt đầu ghi**; nếu parent chỉ duyệt vô hiệu, báo cáo phải
ghi rõ hàng giả còn tồn tại ở trạng thái ngừng dùng và chưa về 0.

Trình tự trong một cửa sổ ghi duy nhất:

1. Đếm và chụp trước: tổng dòng lưới loại (LC-021), số nút cây
   đang dùng (LC-020), và xác nhận mã giả chưa tồn tại bằng tìm
   kiếm `ZZFAKE` trên cả hai lưới (0 kết quả mới được tạo; đã có
   hàng giả sót từ đợt trước thì dừng và báo parent, không tạo
   thêm).
2. Tạo loại giả ở `/du-lieu-co-ban/sys-items`: tên
   `ZZFAKE vòng 14 L3 — loại kiểm tra, sẽ xóa`, mã
   `ZZFAKE_R14_L3`, loại cha để trống, mô tả ghi rõ dữ liệu giả
   kiểm tra đợt L3, thứ tự để trống, trạng thái đang dùng (cần
   đang dùng để cây LC-020 chọn được ở bước sau). Ghi lại mã bản
   ghi từ phản hồi/lưới, tổng dòng tăng đúng 1, chụp ảnh hai kích
   thước. Đây là bằng chứng ghi của LC-023 phần thêm.
3. Sang `/tu-dien`, chọn loại giả trong cây (bằng chứng LC-020
   thấy loại mới), tạo mục giả: tên
   `ZZFAKE vòng 14 L3 — mục kiểm tra, sẽ xóa`, mã
   `ZZFAKE_R14_L3`, loại từ điển là loại giả, mô tả ghi rõ dữ liệu
   giả, trạng thái đang dùng. Ghi lại mã bản ghi, lưới tăng đúng
   1, chụp ảnh hai kích thước. Đây là bằng chứng ghi của LC-016
   phần thêm. Không tạo mục giả dưới loại thật để tránh làm bẩn
   danh sách chọn của loại thật.
4. Sửa hàng giả: đổi tên mục giả thêm hậu tố "(đã sửa)" và lưu;
   đổi tên loại giả tương tự và lưu; mỗi lần tổng dòng không đổi,
   tên mới hiện đúng. Trên biểu mẫu sửa loại giả, thử chọn chính
   nó làm loại cha và bấm lưu: phải bị chặn trước khi gửi, 0 POST
   cho lần thử này.
5. Vô hiệu theo thứ tự mục trước, loại sau: bỏ tích trạng thái
   mục giả và lưu; bỏ tích trạng thái loại giả và lưu. Kiểm tra:
   lưới loại vẫn thấy loại giả ở trạng thái ngừng dùng (LC-021 lấy
   toàn bộ), cây LC-019/LC-020 không còn loại giả, danh sách chọn
   theo mã `ZZFAKE_R14_L3` qua LC-013 rỗng. Chụp ảnh hai kích
   thước sau vô hiệu.
6. Dọn cứng theo xác nhận của parent: xóa đúng hai bản ghi theo
   mã bản ghi đã ghi ở bước 2 và 3 (mục trước, loại sau), rồi tìm
   `ZZFAKE` trên cả hai lưới và cây phải về 0 kết quả, tổng dòng
   trở về số đếm ở bước 1. Ghi câu lệnh đã chạy và kết quả đếm
   vào bằng chứng; không xóa theo điều kiện rộng hơn mã bản ghi
   và mã giả đã ghi.
7. Không thăm dò tạo trùng mã: mã nguồn phía máy khách không kiểm
   tra trùng mã loại/mục và họ này không có xóa, nên tạo trùng để
   thử có thể để lại hàng giả thứ hai không dọn được bằng giao
   diện. Nếu parent muốn kiểm tra trùng mã, phải duyệt riêng kèm
   kế hoạch dọn cứng cho cả hai hàng.

## 6. Defect và rủi ro đọc từ mã tại nền `5eeac579f` (chưa kiểm chứng trực tiếp)

- **D1 — Không có xóa cho cả hai họ (chặn dọn sạch bằng giao
  diện).** Cấu hình hai trang không khai hành động xóa, danh sách
  cho phép BFF không có `ItemsData_DeleteForm` hay
  `ItemsType_DeleteForm`, API và controller gốc cũng không có.
  Hệ quả: hàng giả chỉ vô hiệu được bằng trạng thái; về 0 hàng
  giả cần parent duyệt xóa cứng theo mã bản ghi như mục 5. Đây là
  đúng gốc (gốc cũng không có xóa), không tự coi là PARTIAL, nhưng
  là điều kiện tiên quyết của đợt ghi.
- **D2 — LC-013 không có nơi gọi trên `/tu-dien`.** Kế hoạch 112
  mục ghi route LC-013 là `/tu-dien`, nhưng trang đó không gọi
  `ItemsData_GetSelectJson`; nơi gọi thật là danh sách chọn ở các
  trang khác (ví dụ "Phân loại cơ sở" mã loại `OrganizeType` ở
  `/co-so`, "Loại chẩn đoán" mã loại `DiagnosisType` ở trang chẩn
  đoán) và bộ tra tên phía máy chủ. Người kiểm tra lấy bằng chứng
  giao diện ở một trang chứa thật và ghi rõ trang chứa; chỉ gọi
  BFF trực tiếp thì chưa đủ điều kiện nâng PASS live theo tiêu
  chí của kế hoạch. Đề nghị parent sửa route LC-013 trong kế
  hoạch ở vòng sau.
- **D3 — LC-020 nơi gọi thật ở `/tu-dien`, không ở trang loại.**
  Cây chọn loại của trang từ điển gọi `ItemsType_GetTreeJson`;
  trang loại chỉ gọi cây chọn loại cha (LC-019) và lưới cây
  (LC-021). Bằng chứng LC-020 lấy ở `/tu-dien` như bảng mục 2.
- **D4 — Số đếm in cứng có thể lệch dữ liệu thật.** `/tu-dien` in
  "72 loại từ điển", "388 mục con đang dùng" và trang loại in "72
  nhóm mục" từ thăm dò 2026-12-14; mã không đếm trực tiếp các số
  này. Nếu số thật tại thời điểm chạy khác, ghi defect hiển thị
  cho LC-011/LC-017 kèm hai số, không nâng PASS live cho phần
  hiển thị số đếm cho tới khi sửa hoặc parent chấp nhận ghi chú.
- **D5 — Chú thích mã nguồn lỗi thời ở trang từ điển.** Đầu tệp
  trang `/tu-dien` còn mô tả phần ghi bị chặn không có API và
  trang chỉ đọc, trong khi bảng quản trị phía dưới đã nối ghi
  thật. Không hiện cho người dùng nhưng dễ làm người kiểm tra đọc
  nhầm trạng thái; tin vào bảng mục 2 và mã cấu hình hiện tại.
- **D6 — Sửa mục thật chạm dữ liệu dùng chung.** Như đã nêu ở mục
  1: `ItemsData_SubmitForm` ép phạm vi dùng chung, và phía máy
  khách không kiểm tra trùng mã. Cấm sửa/lưu bản ghi thật và cấm
  thăm dò trùng mã ngoài giao thức mục 5.
- **D7 — Hộp kiểm trạng thái thiếu chữ trạng thái.** Trong biểu
  mẫu, hộp kiểm chỉ đứng cạnh nhãn "Trạng thái", không có chữ
  "Đang dùng" bên cạnh như ở cột lưới; người kiểm tra chụp rõ và
  ghi nhận xét dùng được, nhất là trên điện thoại, nhưng không tự
  coi là defect chặn nếu trạng thái vẫn đọc được từ cột lưới.
- **D8 — Phân trang lưới cây có nguy cơ hiện toàn bộ dòng ở mọi
  trang (cần xác nhận trực tiếp, ảnh hưởng LC-014 và LC-021).**
  Đọc mã: hai hành động lưới trả toàn bộ danh sách, BFF gói mảng
  thành tổng bằng số dòng, giao diện tính số trang theo 20 dòng
  một trang nhưng không cắt dòng phía máy khách và máy chủ bỏ qua
  tham số trang. Kỳ vọng thấy được: lưới loại có hơn 20 dòng vẫn
  hiện tất cả ở trang 1 và bấm trang 2 hiện lại cùng danh sách.
  Người kiểm tra đếm dòng đang hiện, bấm trang 2, chụp cả hai;
  nếu đúng như đọc mã thì ghi defect phân trang cho LC-014/LC-021
  và không nâng PASS live hai mục này cho tới khi sửa và kiểm lại
  họ F2, dù dữ liệu và tìm kiếm đúng.

## 7. Mẫu ghi kết quả từng mục (điền khi chạy trực tiếp)

| Mã | Thời gian | Route/trang chứa | Mã HTTP + `sub_code` | POST ghi | Bản ghi trước/sau | Ảnh máy tính | Ảnh điện thoại | Kết luận đề nghị |
| --- | --- | --- | --- | ---: | --- | --- | --- | --- |
| LC-011 |  |  |  | 0 |  |  |  |  |
| LC-012 |  |  |  | 0 |  |  |  |  |
| LC-013 |  |  |  | 0 |  |  |  |  |
| LC-014 |  |  |  | 0 |  |  |  |  |
| LC-015 |  |  |  | 0 |  |  |  |  |
| LC-016 |  |  |  |  |  |  |  |  |
| LC-017 |  |  |  | 0 |  |  |  |  |
| LC-018 |  |  |  | 0 |  |  |  |  |
| LC-019 |  |  |  | 0 |  |  |  |  |
| LC-020 |  |  |  | 0 |  |  |  |  |
| LC-021 |  |  |  | 0 |  |  |  |  |
| LC-022 |  |  |  | 0 |  |  |  |  |
| LC-023 |  |  |  |  |  |  |  |  |

Kết thúc đợt, báo cáo delta thật: số mục đã kiểm, số mục đề nghị
nâng PASS live kèm mã, số mục hạ PARTIAL/MISSING kèm defect, tổng
POST ghi và phân bổ theo hàng giả, kết quả dọn hàng giả về 0,
kết quả phiên, đường dẫn ảnh. Chỉ parent kiểm chứng bằng chứng
mới ghi PASS live vào ma trận; không nâng hàng loạt theo họ.
