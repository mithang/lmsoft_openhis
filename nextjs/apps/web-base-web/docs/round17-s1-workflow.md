# Vòng 17 slice S1 — họ F4 thuốc, sẵn sàng kiểm tra trực tiếp L4

- Nền: `38451034c`, branch `dot-r17-baseweb-s1-f4`,
  worktree riêng `~/workspace/wt-r17-s1-f4`.
- Phạm vi duy nhất: họ F4 thuốc trong `nextjs/apps/web-base-web` —
  đơn vị thuốc (`don-vi-thuoc`), dạng bào chế (`dang-bao-che` gồm
  tab liên hệ cách dùng và route cũ `lien-he-cach-dung`), cách dùng
  thuốc (`cach-dung-thuoc`), phân loại thuốc (`phan-loai-thuoc`),
  hai BFF của họ (`/api/drug-usage`, `/api/drug-formulations`),
  thư viện dùng riêng của họ (`src/lib/drug-dictionary.ts`),
  kiểm thử liên quan và tài liệu này.
- Ngoài phạm vi: không sửa họ khác, không đụng `Shell.tsx`,
  `globals.css`, component dùng chung (`CatalogClient`,
  `BaseCrudClient` chỉ đọc để đối chiếu), không đụng cây HO71,
  không đăng nhập, không dựng bản dựng (web-checker giữ việc kiểm
  tra trực tiếp L4), không hợp nhất, không đẩy mã.

## 1. Planning (lập kế hoạch)

Rà soát bốn trang F4 theo bốn trục phân trang / tìm kiếm / trạng
thái / kiểm tra hợp lệ (fail-closed), đối chiếu biểu mẫu gốc
`SysMedicineUnit`, `SysMedicineFormulation`, `SysMedicineUsage`,
`SysMedicineClassification` trong cây .NET. Cấu hình quản trị khớp
gốc: trường bắt buộc đúng lớp `required` của biểu mẫu gốc (kể cả
ghi chú `bz` của phân loại thuốc có lớp `required` dù không dấu
sao), chỉ cách dùng thuốc có `DeleteForm` ở controller gốc nên chỉ
trang đó có nút xóa, trạng thái `zt` do component dùng chung hiện
nhãn "Đang dùng (1) / Ngừng dùng (0)" và ô tích hiệu lực như gốc.

Bốn defect thật còn lại, đều lộ khi dữ liệu bệnh viện thật lớn hơn
dữ liệu mẫu hoặc khi gõ tìm kiếm như người dùng Việt:

1. **Cắt cụt lặng danh sách cách dùng ở 50 dòng.** Trang cách dùng
   lấy `page=1&rows=50` (trần BFF cũng 50) rồi tìm kiếm/phân trang
   phía trình duyệt trên tập đã lấy, số đếm hiện theo số dòng đã
   lấy. Dữ liệu mẫu 43 dòng nên chưa lộ; bệnh viện thật thêm cách
   dùng vượt 50 là danh sách thiếu dòng, tìm kiếm không thấy dòng
   ngoài 50, mà giao diện vẫn hiện như danh sách đầy đủ.
2. **Tìm kiếm không khớp khi gõ không dấu.** Bảng cách dùng và
   dạng bào chế so khớp nguyên văn có dấu (mã vần chỉ là chữ đầu),
   nên gõ dạng không dấu của "Uống", "Tiêm", "Viên nén" không ra
   kết quả; tham số `q` của BFF cách dùng cũng vậy. Tiền lệ
   trong cây: `ClientsDataPanel` vòng 13 đã bỏ dấu khóa tìm kiếm.
3. **Mã dạng bào chế trùng chỉ đếm dòng đầu ở tab liên hệ.** Dữ
   liệu gốc có mã dạng bào chế trùng (bảng chính hiện đủ các dòng
   trùng), nhưng tab "Liên hệ cách dùng" khử trùng lựa chọn rồi
   chỉ lấy dòng đầu tiên khớp mã: nếu các dòng trùng liên hệ cách
   dùng khác nhau thì số đếm và chip thiếu, và tab không nói gì về
   trạng thái ngừng dùng của dạng bào chế đang chọn.
4. **`yplx` ngoài miền vẫn qua BFF cách dùng.** Loại thuốc chỉ có
   hai giá trị theo biểu mẫu gốc và bộ định dạng gốc (1 thuốc Tây,
   2 thuốc Đông y, còn lại rỗng), nhưng BFF nhận mọi số nguyên
   (`yplx=3`, `yplx=-1`) rồi trả danh sách rỗng như thể không có
   dữ liệu, thay vì báo tham số không hợp lệ như hướng fail-closed
   của dot-3348.

Tiêu chí hoàn thành đo được: trần lấy danh sách cách dùng đủ rộng
cho dữ liệu bệnh viện thật và ghi rõ phần còn lại cho web-checker
đếm trực tiếp; tìm kiếm hai bảng F4 và `q` của BFF khớp cả khi gõ
không dấu mà chữ hiển thị giữ nguyên dấu; tab liên hệ gộp đủ cách
dùng của mọi dòng trùng mã và nói rõ trạng thái ngừng dùng;
`yplx` ngoài 1/2 bị từ chối 400; kiểm thử mới và kiểm thử F4 liên
quan xanh, kiểm tra kiểu thoát 0 trong phạm vi chạm tới; tiếng
Việt hiển thị đủ dấu, không ký tự CJK mới trong phạm vi.

## 2. Review (rà soát kế hoạch — senior tự phê duyệt)

Quyết định của senior, tự phê duyệt và ghi tại đây:

1. **Nâng trần lấy danh sách, không đổi hợp đồng phân trang.**
   `DRUG_USAGE_BFF_ROWS` và trần `rows` của BFF cùng lên 1000
   (hơn 20 lần dữ liệu mẫu; danh mục cách dùng của bệnh viện lớn
   vẫn xa dưới mức này). Không sửa `extractCatalogRows` /
   `CatalogClient` dùng chung để ép lỗi khi `total` lớn hơn số
   dòng đã lấy, vì đó là hợp đồng của nhiều họ khác và đã được
   các vòng trước chốt; phần còn lại ghi rõ cho web-checker: khi
   kiểm tra trực tiếp L4 phải đối chiếu `total` của BFF với số
   dòng trang hiện, nếu dữ liệu thật vượt trần thì báo defect
   thay vì coi danh sách là đầy đủ.
2. **Khóa tìm kiếm không dấu do BFF gắn thêm, chữ hiển thị không
   đổi.** Mỗi dòng BFF cách dùng và dạng bào chế có thêm trường
   `searchText` đã bỏ dấu (gồm tên, mã, mã vần, nhãn loại thuốc /
   trạng thái, nhãn dạng bào chế và cách dùng liên hệ); hai trang
   thêm `searchText` vào khóa tìm kiếm nên gõ có dấu vẫn khớp
   trường gốc, gõ không dấu khớp `searchText`. Đây là trường cộng
   thêm như `jxLabel`/`yfLabel` đã có tiền lệ, không đổi trường
   gốc. `q` của BFF bỏ dấu cả hai phía trước khi so khớp.
3. **Dòng trùng mã dạng bào chế: gộp hợp, khử trùng.** Tab liên
   hệ lấy hợp nhãn cách dùng của mọi dòng cùng mã đã chọn (giữ
   thứ tự, khử trùng, nhãn rỗng vẫn lùi về mã như vòng 15), và
   ghi chú trạng thái khi mọi dòng cùng mã đều ngừng dùng hoặc
   trạng thái lẫn giữa các dòng trùng. Không tự gộp dữ liệu gốc ở
   bảng chính — bảng vẫn hiện đủ dòng trùng như dữ liệu trả về.
4. **`yplx` chỉ nhận 1 hoặc 2.** Ngoài miền trả 400 như tham số
   hỏng khác; danh sách không lọc vẫn hiện đủ mọi dòng kể cả mã
   lạ nếu dữ liệu thật có, chỉ bộ lọc tường minh mới bị chặn.
5. **Không mở rộng phạm vi.** Không sửa component dùng chung,
   không thêm nút xóa cho ba họ gốc không có `DeleteForm`, không
   đặt giới hạn mới cho thứ tự `px` (biểu mẫu gốc để trống tự do),
   không tự dịch tên cách dùng mẫu còn tiếng Trung.

## 3. Development (phát triển)

- `src/lib/drug-dictionary.ts`: `DRUG_USAGE_BFF_ROWS` 50 → 1000;
  thêm `foldSearchText` (bỏ dấu tiếng Việt, `đ/Đ` đổi tay sang
  `d/D` vì không tách được bằng NFD, hạ chữ thường) và
  `searchTextOf` ghép các phần thành khóa tìm kiếm không dấu.
- `src/app/api/drug-usage/route.ts`: trần `rows` 1..1000,
  `yplx` chỉ 1..2, `q` so khớp không dấu trên tên/mã/mã vần,
  mỗi dòng trả về gắn `searchText`.
- `src/app/api/drug-formulations/route.ts`: mỗi dòng gắn
  `searchText` từ nhãn/mã dạng bào chế, nhãn/mã cách dùng liên hệ
  và nhãn trạng thái.
- `cach-dung-thuoc/page.tsx`, `dang-bao-che/page.tsx`: khóa tìm
  kiếm thêm `searchText`, chữ gợi ý nói rõ gõ không dấu vẫn khớp.
- `dang-bao-che/FormulationUsageLink.tsx`: thêm
  `linkedUsageLabelsForCode` (hợp nhãn mọi dòng trùng mã) và
  `formulationStatusNote` (ghi chú ngừng dùng / trạng thái lẫn),
  dùng trong tab liên hệ.
- Kiểm thử: mới `tests/unit/dot-r17-s1-f4.test.ts`; cập nhật khẳng
  định trần 50 → 1000 trong `tests/unit/drug-dictionary-dot113.test.ts`
  (kiểm thử của chính họ F4).

## 4. Testing (kiểm thử)

- Kiểm thử đích danh: `dot-r17-s1-f4` (10) + `dot-r15-s2-f4` (10)
  + `drug-dictionary-dot113` (11) + `dot3348` (12) — 43/43 xanh.
- Kiểm thử liên quan ghim chuỗi nguồn/hiển thị của họ F4:
  `dot1525`, `dot1515`, `dot1410`, `dot1808`, `dot3368`, `dot3360`,
  `dot220` cùng bốn tệp trên — 11 tệp, 83/83 xanh. Lần chạy đầu có
  2 khẳng định cũ ghim đúng dạng `jxLabel: formulationLabel(...)` /
  `yfLabel: linkedUsageLabel(...)` trong BFF dạng bào chế; đã khôi
  phục dạng dòng đó (khóa tìm kiếm gọi lại hai hàm nhãn thuần)
  thay vì sửa kiểm thử của vòng trước.
- Kiểm tra kiểu `tsc --noEmit` thoát 0. Quét ký tự CJK trên mọi
  tệp chạm tới: 0.
- Không đăng nhập, không dựng bản dựng theo phân công —
  web-checker kiểm tra trực tiếp L4: bốn trang sau đăng nhập, tìm
  kiếm không dấu trên hai bảng (dạng không dấu của "Uống" và
  "Viên nén"), số đếm cách
  dùng đối chiếu `total` của BFF (báo defect nếu dữ liệu thật vượt
  trần 1000), tab liên hệ với mã trùng và trạng thái ngừng dùng,
  `yplx=3` trả 400, `rows=1000` qua và `rows=1001` trả 400.

## 5. Review (rà soát lại sau kiểm thử)

Senior rà lại diff: chỉ tệp họ F4 và kiểm thử/tài liệu của slice;
không đụng `Shell.tsx`, `globals.css`, component dùng chung hay
họ khác; trường gốc của hai BFF không đổi, `searchText` là trường
cộng thêm; chữ hiển thị tiếng Việt đủ dấu, khóa bỏ dấu chỉ để so
khớp. Phần còn lại trung thực: trần 1000 vẫn là trần — nếu dữ
liệu cách dùng thật vượt 1000, trang vẫn thiếu dòng cho tới khi
web-checker L4 đối chiếu `total` và báo; tìm kiếm phía trình
duyệt gõ lẫn dấu/không dấu trong cùng cụm ("uong thuốc") chưa
khớp vì component dùng chung không bỏ dấu từ khóa, ngoài phạm vi
slice này. Không tự nâng PASS trực tiếp cho mục nào.

## 6. Publishing (công bố)

Chỉ commit trên branch `dot-r17-baseweb-s1-f4`, không hợp nhất,
không đẩy mã; parent rà soát, hợp nhất và web-checker kiểm tra
trực tiếp L4 trước khi nâng trạng thái mục nào.
