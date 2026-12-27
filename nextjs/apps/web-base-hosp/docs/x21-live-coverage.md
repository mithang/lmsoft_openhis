# X-21 live-coverage registry — web-base-hosp (dot-2643 review115)

Mẫu số live đo được của X-21: **69 route × 2 viewport (desktop +
mobile) = 138 lượt** kiểm sau đăng nhập (dot-2879 review156
slice2c: thêm route mới `/doi-mat-khau` của dot-2865 must-change
vào registry; trước đó 68 route × 2 = 136 lượt). Registry này khóa bằng
`tests/unit/dot2643-basehosp-review115-x21-live-aria-lock.test.ts`
(route trong bảng phải khớp đúng `src/app/**/page.tsx` tại base;
thêm/xóa page mà không cập nhật registry thì test đỏ).

Trạng thái từng lượt ghi trung thực theo evidence đã đối chiếu
(dot-2867 review155, mẫu số cập nhật dot-2879 review156):
**70/138 lượt PASS-evidence r154**
(35 route × desktop/mobile, BUILD_ID `VZ31vwlTRUXf-H1pyTw_U`,
2026-12-27, http 200 + title khớp + overflow 0 + ảnh vỡ 0 +
console 0 + h1 có + screenshot ghi trong ô), **68/138 lượt chờ
web-checker r157** (34 route còn lại gồm `/doi-mat-khau`,
ghi rõ "chờ web-checker r157" từng ô; tiêu chí khóa 68 lượt
ở mục dot-2883 dưới, không bịa PASS). Tổng 138/138 ô có trạng
thái đo được — không phải PASS toàn bộ.
Chỉ khi 68 lượt còn lại PASS thật theo tiêu chí dot-2883 mới đủ một điều
kiện promote X-21 (còn Shell aside region do parent đóng + kiểm
bàn phím/screen-reader theo họ form).

## Giao thức kiểm từng lượt (senior tự approve dot-2643)

- 1 login duy nhất cho cả đợt (tài khoản demo, kiểm Locked=0
  trước/sau); session sliding, idle kiểm riêng cuối đợt.
- Mỗi lượt: overflow ngang 0px, console error 0, ảnh vỡ 0,
  title tiếng Việt khớp metadata, h1 đúng trang, screenshot
  desktop + mobile lưu theo tên route.
- Form: chỉ probe invalid-only (thiếu/sai định dạng) kỳ vọng lỗi
  inline + aria-invalid + focus ô sai đầu tiên; **0 POST ghi DB**,
  counts bảng không đổi trước/sau. Không bấm lưu hợp lệ.
- Bàn phím: Tab tới được mọi nút/ô, focus-visible rõ, khung cuộn
  ngang/dọc tới được, Escape đóng dialog trả focus về nút mở.
- Route động: lấy mã thật từ trang danh sách cha trong cùng đợt.
- Shell aside region thuộc parent (worker không đụng Shell.tsx),
  không tính vào 138 lượt này.

## Cập nhật dot-2646 (review116 slice2, tĩnh — không tính lượt live)

Audit tĩnh client `src/app/**` ngoài Shell/BaseCrudClient đóng
phần tự làm: 10/31 section panel chưa tên landmark nay
`aria-labelledby` h2; cấp cây 5 họ (Report/OrganizeLookup/
UserSelectorDialog/UserSelectorTree/PermissionTree) có chữ
sr-only "Cấp N:" thay cho chỉ thụt lề; 4 lỗi trần
(MedicineBhyt/ProductUnit/WardHead/Agri) thêm `role="alert"`;
8 dòng đếm lọc/tích thêm `aria-live="polite"` (chi tiết
`docs/a11y-responsive-matrix.md`, khóa test dot-2646). Đây là
sửa tĩnh, **không** phải lượt kiểm live: registry dưới vẫn
0/136 đã ghi nhận theo route, X-21 giữ PARTIAL tới khi
web-checker phủ 136/136 + Shell aside (parent) + screen-reader.

## Cập nhật dot-2649 (review117 slice2, tĩnh — không tính lượt live)

13 `<form>` ngoài Shell nay đều có tên landmark (11 form tìm kiếm
`role="search"` + aria-label phân biệt đối tượng; đăng nhập + tạo
phòng khám thường chỉ aria-label); ItemsDataByType trạng thái rỗng
ra khỏi `role="tree"` thành `role="status"` + đếm khớp lọc
aria-live; dòng đếm async NoticeCenter/WardBedClient aria-live
polite (chi tiết `docs/a11y-responsive-matrix.md`, khóa test
dot-2649). Đây là sửa tĩnh, **không** phải lượt kiểm live:
registry dưới vẫn 0/136 đã ghi nhận theo route, X-21 giữ PARTIAL
tới khi web-checker phủ 136/136 + Shell aside (parent) +
screen-reader.

## Cập nhật dot-2652 (review118 slice2, tĩnh — không tính lượt live)

15 cụm phân trang "Trang trước/Trang sau" ngoài Shell nay đều là
`<nav>` landmark có tên phân biệt đối tượng (trước chỉ lưới chính
BaseCrudClient có nav, 14 cụm còn lại div/p trần — trang render 2
cụm không phân biệt được); đếm/cảnh báo cắt còn sót (SysDictionary
tổng, BaseCrud quyền ủy quyền + cắt cột, hiện một phần
PermissionTree/ApplicationOrganizeAuth/NoticeCenter, ứng viên lọc
ProjectMx) thêm aria-live polite (chi tiết
`docs/a11y-responsive-matrix.md`, khóa test dot-2652). Đây là sửa
tĩnh, **không** phải lượt kiểm live: registry dưới vẫn 0/136 đã ghi
nhận theo route, X-21 giữ PARTIAL tới khi web-checker phủ 136/136 +
Shell aside (parent) + screen-reader.

## Cập nhật dot-2655 (review119 slice2, tĩnh — không tính lượt live)

Audit lại tại base `fe914b8a5`: section/form/nav đã đủ tên, đếm
chính đã aria-live. Họ còn sót thật đã sửa tĩnh: nút dòng
CatalogClient (`onSelectRow`) thêm aria-label định danh dòng;
panel chi tiết inline OrgsClient/SystemAppsClient thành
disclosure đúng nghĩa (nút dòng `aria-expanded`/`aria-controls`,
section landmark gắn heading qua `aria-labelledby`, đóng panel
trả focus về nút dòng thay vì rơi về BODY); cây loại từ điển
ItemsDataByType roving tabindex (một treeitem điểm dừng Tab,
mũi tên/Home/End giữ nguyên); dòng "Đã chọn" OrganizeLookup
`role="status"` + đếm ký tự NoticeSendForm aria-live polite
(chi tiết `docs/a11y-responsive-matrix.md`, khóa test dot-2655).
Đây là sửa tĩnh, **không** phải lượt kiểm live: registry dưới
vẫn 0/136 đã ghi nhận theo route, X-21 giữ PARTIAL tới khi
web-checker phủ 136/136 + Shell aside (parent) + screen-reader.

## Cập nhật dot-2658 (review120 slice2, tĩnh — không tính lượt live)

Họ panel chọn-dòng/xem-trước còn sót sau dot-2655 đã sửa tĩnh:
nút Chọn/ô giường/"Xem bác sĩ" (WardHead, MedicineBhyt 3 panel,
Catalog/ChucVu; WardBed đã có pressed) nay `aria-pressed` +
`aria-controls` có điều kiện tới panel, select native
ProductUnit/Agri thêm `aria-controls`; panel tóm tắt/giá trị sẽ
điền thành section landmark `aria-labelledby` tiêu đề panel;
announcer sr-only `role="status"` thường trực báo ngắn dòng đã
chọn + panel hiện bên dưới (WCAG 4.1.3, mẫu APG toggle +
GOV.UK/NHS status; chi tiết `docs/a11y-responsive-matrix.md`,
khóa test dot-2658). Đây là sửa tĩnh, **không** phải lượt kiểm
live: registry dưới vẫn 0/136 đã ghi nhận theo route, X-21 giữ
PARTIAL tới khi web-checker phủ 136/136 + Shell aside (parent)
+ screen-reader.

## Cập nhật dot-2661 (review121 slice2, tĩnh — không tính lượt live)

Họ master-detail/panel-open còn sót sau dot-2658 đã sửa tĩnh:
AntibioticTypeClient nút nhóm lớn `aria-controls` panel chi
tiết cấp 2 + announcer thường trực; ConsultClient nút khoa
`aria-controls` panel phòng khám, nút chuyên gia/thường
`aria-expanded`/`aria-controls` có điều kiện tới panel,
announcer chọn khoa/mở panel, đếm chuyên gia đã chọn nhìn
thấy + aria-live; ReportClient 3 nút mở panel
`aria-expanded`/`aria-controls` có điều kiện, announcer mở
biểu mẫu, trạng thái nạp panel `role="status"`;
MedicineBhytClient giá trị dẫn xuất "Loại hiện tại" +
hệ số TradePricePlus/giá xem trước qua announcer sr-only
debounce 600ms (bỏ mount đầu, không đọc mỗi ký tự; chi
tiết `docs/a11y-responsive-matrix.md`, khóa test dot-2661).
Đây là sửa tĩnh, **không** phải lượt kiểm live: registry
dưới vẫn 0/136 đã ghi nhận theo route, X-21 giữ PARTIAL tới
khi web-checker phủ 136/136 + Shell aside (parent) +
screen-reader.

## Cập nhật dot-2664 (review122 slice2, tĩnh — không tính lượt live)

Họ đóng panel trả focus còn sót sau dot-2661 đã sửa tĩnh:
ConsultClient/ReportClient nút Đóng + lưu thành công trả
focus về nút dòng đã mở (ref id nút mở, nút Tải lại trong
panel không ghi đè; Report lưu chỉ trả focus khi focus đang
trong panel, không cướp focus thao tác dòng khác), nút dòng
Consult thêm aria-label định danh khoa; ModuleButtonClient
panel form (Tạo mới/Sửa) + ủy quyền cơ sở thêm
`aria-expanded`/`aria-controls` có điều kiện + announcer
sr-only thường trực, Hủy/Đóng/lưu trả focus về nút mở
(fallback Tạo mới nếu dòng biến mất). Residual: BaseCrudClient
4 panel phụ (emp/qx/dosage/auth) đóng mất focus — vòng riêng
(component dùng chung). Đây là sửa tĩnh, **không** phải lượt
kiểm live: registry dưới vẫn 0/136 đã ghi nhận theo route,
X-21 giữ PARTIAL tới khi web-checker phủ 136/136 + Shell
aside (parent) + screen-reader.

## Cập nhật dot-2667 (review123 slice2, tĩnh — không tính lượt live)

Residual dot-2664 đã sửa tĩnh: BaseCrudClient (dùng chung nhiều
route danh mục) 4 panel phụ emp/qx/dosage/auth + form Thêm/Sửa
thành disclosure đúng nghĩa — nút mở id tiền tố useId theo
instance + `aria-expanded`/`aria-controls` có điều kiện đúng
dòng, panel `<section aria-labelledby>` tiêu đề, announcer
sr-only `role="status"` thường trực báo panel đang mở bên dưới,
Đóng/Hủy trả focus về nút mở (fallback nút Tìm kiếm; lưu form
chỉ trả focus khi focus đang trong panel, lưu panel phụ giữ
panel mở), nút Đóng/Hủy aria-label định danh, đếm đã chọn
emp/dosage/auth aria-live + trạng thái rỗng `role="status"`
(chi tiết `docs/a11y-responsive-matrix.md`, khóa test
dot-2667). Đây là sửa tĩnh, **không** phải lượt kiểm live:
registry dưới vẫn 0/136 đã ghi nhận theo route, X-21 giữ
PARTIAL tới khi web-checker phủ 136/136 + Shell aside (parent)
+ screen-reader.

## Cập nhật dot-2692 (review127 slice2, tĩnh — không tính lượt live)

AntibioticType + Role (2 client form thay lưới còn lại, kế
hoạch từ dot-2674 blocked) thành disclosure APG: nút mở
Thêm/Sửa/Xóa 2 cấp + Tạo mới/Sửa/Gán/Xóa dòng có id +
`aria-expanded`/`aria-controls` có điều kiện (chỉ khai khi
panel mounted, IDREF không treo), panel form/xóa/gán có id +
`aria-labelledby`/`aria-describedby`, mở thêm focus ô đầu, mở
sửa/xác nhận xóa focus tiêu đề/panel, Hủy/lưu/xóa trả focus
nút mở (fallback Thêm/Tạo mới; lưu chỉ khi focus trong
panel), wizard Role đổi bước focus nút đối diện, xóa inline
focus Hủy xóa rồi trả focus nút Xóa, announcer sr-only
thường trực báo mở form/bước/panel gán/xác nhận xóa (khóa
test dot-2692, FAIL-on-base 8/8). Đây là sửa tĩnh, **không**
phải lượt kiểm live: registry dưới vẫn 0/136 đã ghi nhận
theo route, X-21 giữ PARTIAL tới khi web-checker phủ
136/136 + Shell aside (parent) + screen-reader.

## Cập nhật dot-2698 (review128 slice2, tĩnh — không tính lượt live)

Họ select/tree chọn đối tượng → panel đích nạp bên dưới còn sót
sau dot-2692 (tránh Antibiotic/Role/BaseCrud/UserSelector) đã
sửa tĩnh: ApplicationOrganizeAuth/PermissionTreeClient/
DeptWardClient/UserRelationsClient/StaffRelationsClient/
ProjectMxClient/ItemsDataByType/OrganizeLookup nay control có
`aria-controls` có điều kiện tới panel đích (IDREF không treo),
panel section landmark `aria-labelledby`/`aria-label` định danh
đối tượng, announcer sr-only `role="status"` thường trực báo
panel đã nạp cho đối tượng nào (focus giữ tại control, APG/
GOV.UK status; khóa test dot-2698, FAIL-on-base 8/8). Đây là
sửa tĩnh, **không** phải lượt kiểm live: registry dưới vẫn
0/136 đã ghi nhận theo route, X-21 giữ PARTIAL tới khi
web-checker phủ 136/136 + Shell aside (parent) + screen-reader.

## Cập nhật dot-2799 (review144 slice4, tĩnh — không tính lượt live)

Residual AntibioticType nêu từ dot-2685 (nhắc lại
dot-2692/2698/2731) đã đóng tĩnh: 6/6 điểm lỗi chưa chọn
dòng (thêm cấp 2 chưa chọn nhóm lớn, sửa cấp 2 lệch nhóm
cha, Sửa/Xóa cấp 1 chưa chọn nhóm lớn, Sửa/Xóa cấp 2 chưa
chọn nhóm con) trước chỉ banner role="alert" đầu trang, nay
lỗi inline role="alert" trong đúng panel cấp 1/cấp 2, panel
tabIndex={-1} + aria-describedby trỏ lỗi và nhận focus khi
lỗi, 5/5 nút toolbar liên quan aria-describedby có điều
kiện tới lỗi panel mình (create-2 trỏ lỗi cấp 1 vì phải
chọn nhóm lớn), chọn dòng đúng cấp xóa lỗi, bỏ banner trùng
cho họ lỗi này (mẫu GOV.UK/ModuleButton failField dot-2685;
khóa test dot-2799, FAIL-on-base 5/5). Mẫu số con: banner-
only 6/6 -> 0/6, panel focusable+describedby 0/2 -> 2/2,
nút describedby 0/5 -> 5/5. Đây là sửa tĩnh, **không** phải
lượt kiểm live: registry dưới vẫn 0/136 đã ghi nhận theo
route, X-21 giữ PARTIAL tới khi web-checker phủ 136/136 +
Shell aside (parent) + screen-reader.

## Cập nhật dot-2805 (review145 slice4, tĩnh — không tính lượt live)

Họ còn lại sau dot-2799 (Antibiotic banner-only 0/6): lỗi
lưu/mở chọn bị chặn vì dữ liệu đích chưa nạp/rỗng/blocked ở
7 bề mặt (11 instance — UserRelations/StaffRelations mỗi bề
mặt 3 mục). PermissionTreeClient/DeptWardClient nút đã mở
(dot-2623) nhưng lỗi chưa nạp chỉ banner/inline cạnh nút,
không focus panel đích, nút/panel không aria-describedby;
RoleClient bước 2/ApplicationOrganizeAuth/UserRelations/
StaffRelations/RoleUsersPanel còn khóa nút lưu/mở chọn
disabled vì prerequisite nên nhánh fail-closed không tới
được bằng bàn phím/screen reader. Nay cả 7 bề mặt: nút chỉ
disabled khi đang lưu (AppOrg thêm đang tải danh sách ứng
dụng), bấm khi bị chặn thì lỗi inline gắn panel/section
tabIndex={-1} nhận focus + nút/panel aria-describedby có
điều kiện tới lỗi, nạp xong xóa lỗi cũ, POST/dialog vẫn
fail-closed khi chưa nạp/rỗng/blocked (mẫu GOV.UK/NHS +
APG, tiền lệ dot-2623/2685/2799; khóa test dot-2805,
FAIL-on-base 8/8). Mẫu số con: bề mặt trọn
inline+focus+describedby 0/7 -> 7/7 (11/11 instance), khóa
nút vì prerequisite 5/7 -> 0/7, banner-only/chưa gắn panel
2/7 -> 0/7. Đây là sửa tĩnh, **không** phải lượt kiểm live:
registry dưới vẫn 0/136 đã ghi nhận theo route, X-21 giữ
PARTIAL tới khi web-checker phủ 136/136 + Shell aside
(parent) + screen-reader.

## Cập nhật dot-2811 (review146 slice4, tĩnh — không tính lượt live)

Họ còn lại sau dot-2752/2758 (Report/Consult): nút kích hoạt
chu kỳ bất đồng bộ bị disabled={busy} hoặc unmount cùng nhánh
lỗi/loading, focus rơi BODY không được trả, ở 5 bề mặt (12
instance): 3 màn chọn chỉ đọc ProductUnit/WardHead/Agri (nút
Tải), MedicineBhyt (4 nút Tra cứu/Tra hệ số), ProjectMx
(Thêm/Xóa chi tiết/Xóa dự án + 2 nút Tải lại; thành công nút
gốc biến mất thật). Nay cả 5 bề mặt: pending {gốc, kề} +
armed gate theo chu kỳ busy/loading thật, chỉ trả focus khi
đã rơi BODY, gốc enabled -> kề enabled -> panel/section luôn
mounted tabIndex={-1}, nút có id + aria-controls tới panel
đích, panel MedicineBhyt/ProjectMx aria-busy theo chu kỳ,
pending ProjectMx chỉ ghi sau confirm (mẫu APG/GOV.UK, tiền
lệ dot-2731/2740/2746/2752/2758; khóa test dot-2811,
FAIL-on-base 8/8). Mẫu số con: bề mặt trọn focus-return chu
kỳ bất đồng bộ 0/5 -> 5/5 (12/12 instance). Đây là sửa tĩnh,
**không** phải lượt kiểm live: registry dưới vẫn 0/136 đã ghi
nhận theo route, X-21 giữ PARTIAL tới khi web-checker phủ
136/136 + Shell aside (parent) + screen-reader.

## Cập nhật dot-2823 (review148 slice5, tĩnh — không tính lượt live)

Họ còn lại sau dot-2811 (focus chu kỳ bất đồng bộ 5 bề mặt):
nút Lưu/Xác nhận/Tải lại bị disabled={saving} hoặc unmount
cùng nhánh lỗi/loading, focus rơi BODY không được trả, ở
4 bề mặt (16 instance): UserRelations 3 mục + StaffRelations
3 mục (Lưu + Tải lại mỗi mục), PermissionTreeClient (Lưu
phân quyền + Tải lại cây), RoleUsersPanel (xác nhận dialog
đóng trả focus về nút Chọn người dùng đang disabled suốt nạp
lại + Tải lại). Nay cả 4 bề mặt: pending {gốc, kề, panel} +
armed gate theo chu kỳ saving||loading thật (RoleUsers không
tiêu khi dialog còn mở), chỉ trả focus khi đã rơi BODY, gốc
enabled -> kề enabled -> panel/region luôn mounted
tabIndex={-1}, pending chỉ ghi sau confirm xóa-hết, nút có id
+ aria-controls tới panel đích, panel aria-busy theo chu kỳ
(mẫu APG/GOV.UK, tiền lệ dot-2752/2811; khóa test dot-2823,
FAIL-on-base 8/8). Mẫu số con: bề mặt trọn focus-return chu
kỳ lưu/tải-lại 0/4 -> 4/4 (16/16 instance). Đây là sửa tĩnh,
**không** phải lượt kiểm live: registry dưới vẫn 0/136 đã ghi
nhận theo route, X-21 giữ PARTIAL tới khi web-checker phủ
136/136 + Shell aside (parent) + screen-reader.

## Cập nhật dot-2828 (review149 slice4, tĩnh — không tính lượt live)

Họ components còn lại sau dot-2823 (focus lưu/tải-lại quan
hệ-phân quyền): nút disabled={busy} hoặc unmount cùng nhánh
lỗi/loading, focus rơi BODY không được trả, ở 4 bề mặt
(5 instance): BaseDot160Tools ChargeItemYbblForm (Tải tỉ lệ +
Lưu tỉ lệ BHYT), StaffExportForm (Xuất Excel), ItemsDataByType
(Tải lại cây), WardBedClient (Thử lại). Nay cả 4 bề mặt:
pending {gốc, kề, panel} + armed gate theo chu kỳ busy/loading
thật, chỉ trả focus khi đã rơi BODY, gốc enabled -> kề enabled
-> panel/section luôn mounted tabIndex={-1}, pending chỉ ghi
khi chu kỳ thật bắt đầu (sau validate tỉ lệ/cột xuất), nút có
id + aria-controls tới panel đích, panel aria-busy theo chu kỳ
(mẫu APG/GOV.UK, tiền lệ dot-2752/2811/2823; khóa test
dot-2828, FAIL-on-base 7/7). Mẫu số con: bề mặt trọn
focus-return components 0/4 -> 4/4 (5/5 instance). Đây là sửa
tĩnh, **không** phải lượt kiểm live: registry dưới vẫn 0/136
đã ghi nhận theo route, X-21 giữ PARTIAL tới khi web-checker
phủ 136/136 + Shell aside (parent) + screen-reader.

## Cập nhật dot-2840 (review151 slice4, tĩnh — không tính lượt live)

Họ form ghi còn lại sau dot-2828 (components 4/4) + labels
vai-tro r150: nút Lưu/Xóa/Ủy quyền/Tải lại disabled={busy/
saving} hoặc unmount cùng panel/nhánh lỗi, focus rơi BODY
không được trả, ở 7 bề mặt/18 instance — đã đóng 4 bề mặt lớn
nhất/14 instance: ModuleButtonClient (Sửa nạp form focus ô
Tên/Lưu/Xóa dòng/Lưu ủy quyền/Ủy quyền tất cả/Hủy tất cả;
returnFocus cũ chạy khi nút mở còn disabled nên trượt),
ApplicationOrganizeAuth (Lưu/Ủy quyền tất cả/Hủy tất cả/Tải
lại; hoãn tiêu pending khi reloadTick còn khóa nút),
DeptWardClient (Lưu/Tải lại khu bệnh), AntibioticTypeClient
(Lưu/Xóa; focusInPanel cũ luôn false vì nút Lưu disabled đã
đẩy focus BODY). Nay pending {gốc, kề, panel} + armed gate
theo chu kỳ thật, chỉ trả khi focus rơi BODY, gốc enabled ->
kề enabled -> panel luôn mounted tabIndex={-1}, pending chỉ
ghi sau validate/confirm, nút id + aria-controls, panel
aria-busy (mẫu APG/GOV.UK, tiền lệ dot-2752/2811/2823/2828;
khóa test dot-2840, FAIL-on-base 8/8). Mẫu số con: 0/7 -> 4/7
bề mặt (0/18 -> 14/18 instance); residual
ChangePassword/NoticeSendForm/StaffSignaturePreview 3 bề
mặt/4 instance. Đây là sửa tĩnh, **không** phải lượt kiểm
live: registry dưới vẫn 0/136 đã ghi nhận theo route, X-21 giữ
PARTIAL tới khi web-checker phủ 136/136 + Shell aside
(parent) + screen-reader.

## Cập nhật dot-2860 (review154 slice5, tĩnh — không tính lượt live)

Họ focus form ghi đã đóng 7/7 bề mặt ở dot-2849 (review152);
residual đo được còn lại là bề mặt ghi mới
AdminResetPasswordClient (dot-2854 review153, sau dot-2849
nên chưa vào mẫu số nào). Đếm lại aria-invalid triage: 42
file tsx có input/select/textarea, 18 có aria-invalid, 23
phân loại chỉ tìm kiếm/lọc/chọn (dot-2628/2632), 1 chưa
triage là AdminReset. Nay đóng trọn tĩnh: 2 ô bắt buộc
aria-required + lỗi inline + aria-invalid/
aria-describedby có điều kiện + focus ô sai đầu tiên; 4/4
nút khóa vì prerequisite (Sinh/Hiện-Ẩn/Xóa/Đặt lại) mở khóa
chỉ disabled khi busy, bấm khi thiếu thì lỗi inline,
confirm/POST fail-closed; nút Đặt lại pending focus armed
theo busy chỉ trả khi BODY (gốc -> Sinh -> panel
tabIndex={-1} aria-busy); announcer sr-only thường trực báo
sinh/xóa mật khẩu tạm, không đọc mật khẩu; Hiện/Ẩn
aria-label ngữ cảnh. Mẫu số con: triage 18/42 + 23 phân
loại + 1 chưa triage -> 19/42 + 23 phân loại, 0 chưa
triage; nút khóa prerequisite 4/4 -> 0/4; focus chu kỳ bề
mặt mới 0/1 -> 1/1; announcer sinh/xóa 0/2 -> 2/2 (khóa
test dot-2860, FAIL-on-base 7/7). Đây là sửa tĩnh,
**không** phải lượt kiểm live: registry dưới vẫn 0/136 đã
ghi nhận theo route, X-21 giữ PARTIAL tới khi web-checker
phủ 136/136 + Shell aside (parent) + screen-reader.

## Cập nhật dot-2867 (review155 slice4, đối chiếu evidence r154)

Registry không còn 0/136: đối chiếu `verify-r154-webcheck/
results.json` + `verify-r154-shots/` (BUILD_ID
`VZ31vwlTRUXf-H1pyTw_U`, 2026-12-27) theo đúng giao thức từng
lượt (http 200, title khớp metadata, overflow 0px, ảnh vỡ 0,
console error 0, h1 có, screenshot desktop+mobile tồn tại):
36 họ driver = 34 route duy nhất sau login (trùng /to-chuc và
/thanh-toan/co-so-bao-hiem-y-te) + /login trước login (kèm probe
invalid aria-invalid/focus) = 35 route × 2 = **70/136 lượt
PASS-evidence r154**, mỗi ô ghi ngày + BUILD_ID + screenshot.
Build r154 chưa gồm các slice merge sau đó nên đây là evidence
của build đó, không suy diễn cho code mới; web-checker r155
kiểm lại trên build mới cùng 66 lượt còn lại. /forbidden r154
thăm trước login chỉ render trang đăng nhập nên không tính.
33 route × 2 = **66/136 lượt chờ web-checker r155** (lúc đó; nay 68/138 chờ r156 theo dot-2879) (danh sách
ở tổng kết cuối registry; gồm 4 route động lấy mã thật từ trang
cha). Khóa đếm `tests/unit/dot2867-basehosp-review155-x21-
registry.test.ts` (70 + 66 = 136/136 ô). Defect a11y hẹp sửa
cùng slice: 2/2 link target="_blank" thêm cảnh báo sr-only
"(mở tab mới)", link "Mở bản in mẫu" lặp nhãn nay kèm tên/MS
biểu mẫu trong tên truy cập, 2 link in/XML vùng bấm
min-h-[44px] (GOV.UK/WCAG 2.4.4, tiền lệ dot-2643). X-21 giữ
PARTIAL, không tự promote.

## Cập nhật dot-2879 (review156 slice2c, registry 69 route — không tính lượt live mới)

Route `/doi-mat-khau` (dot-2865 review155 X-26, trang đích phiên
hạn chế must-change, không Shell/menu) ra đời sau registry 68
route nên mẫu số X-21 đo lại: 69 route × 2 = **138 ô** =
**70/138 PASS-evidence r154** (giữ nguyên, không suy diễn cho
route/build mới) + **68/138 chờ web-checker r156** (34 route:
33 route chờ cũ + `/doi-mat-khau` desktop/mobile). Khóa tĩnh
a11y route mới (test dot-2867): metadata title riêng, `main` +
h1 trực tiếp, banner must-change `role="alert"`, panel section
có tên + h2, 2 ô mật khẩu bắt buộc nhãn bọc + `required`/
`aria-required` + `autoComplete="new-password"` + lỗi inline
`aria-invalid`/`aria-describedby` có điều kiện + focus ô sai
đầu tiên, lỗi `role="alert"`/thành công `role="status"`, vùng
bấm 44px, nút `aria-controls` panel + trả focus sau chu kỳ
busy (dot-2849). Đây là khóa tĩnh, **không** phải lượt live:
2 ô `/doi-mat-khau` vẫn chờ web-checker r156 (kiểm phiên hạn
chế thật bằng tài khoản ZZFAKE đảo ngược hoặc tự đổi, probe
invalid-only, 0 POST đổi mật khẩu thật của tài khoản demo).
X-21 giữ PARTIAL, không tự promote.

## Tiêu chí khóa 68 lượt live r157 (dot-2883 review157 slice4 — chuẩn bị cho web-checker, không tính lượt live mới)

Senior tự approve: registry giữ nguyên **138 ô = 70/138
PASS-evidence r154 + 68/138 chờ** (34 route × desktop/mobile);
r156 mới PASS mẫu `/doi-mat-khau` ở phiên demo tự đổi nên ô đó
vẫn chờ lượt phiên hạn chế must-change thật, không tự nâng
evidence. Mục này khóa tiêu chí để web-checker r157 chạy đúng
68 lượt còn lại trong một đợt, mỗi lượt kết luận PASS/FAIL/
BLOCKED kèm evidence — không suy diễn từ build cũ, không bịa
PASS khi chưa chạy.

Điều kiện vào đợt (thiếu một mục thì dừng, ghi BLOCKED):

- Ghi BUILD_ID của build đang kiểm + ngày giờ; evidence r154
  (BUILD_ID cũ) không dùng lại cho 68 lượt này.
- Đúng 1 login tài khoản demo cho cả đợt qua SSO 127.0.0.1,
  kiểm Locked=0 trước/sau; login fail 1 lần thì dừng điều tra,
  không retry (tránh khóa tài khoản). Tài khoản ZZFAKE (nếu
  dùng cho /doi-mat-khau, /forbidden) mỗi tài khoản 1 login,
  khóa lại sau đợt.
- Chụp counts các bảng liên quan trước đợt, bật interlock POST:
  chỉ POST invalid-only kỳ vọng 400/lỗi inline và POST ZZFAKE
  đảo ngược đã allowlist; **0 POST ghi DB** thật, post_delta=0
  từng lượt, counts sau đợt không đổi (trừ ZZFAKE đã xóa sạch).
- Viewport desktop 1440 + mobile 390, cùng session; cuối đợt
  kiểm session sliding + idle (không bị đá về login, deep-link
  một route chờ vẫn 200 sau idle).

Checklist PASS từng lượt (đủ cả mới PASS, thiếu ghi FAIL kèm
lý do): http 200 đúng route (trừ /forbidden kỳ vọng 403) +
title tiếng Việt khớp metadata + h1 đúng trang; overflow
ngang 0px; console error 0; ảnh vỡ 0; screenshot desktop +
screenshot mobile lưu theo tên route và mở xem thật; bàn phím
Tab tới được mọi nút/ô/link, focus-visible rõ, vùng cuộn
ngang/dọc Tab tới được, Escape đóng dialog/panel trả focus về
nút mở (không rơi BODY); mọi ô nhập có label nhìn thấy hoặc
aria-label, trường bắt buộc có dấu * khớp required; probe
form invalid-only (thiếu/sai định dạng) ra lỗi inline +
aria-invalid + aria-describedby trỏ đúng lỗi + focus ô sai
đầu tiên, sửa đúng thì lỗi xóa; vùng bấm nút/ô chính mẫu kiểm
đạt 44px; nhãn đếm Tổng (nếu có) khớp số dòng lưới; session
không login lại giữa đợt. Route tĩnh/chi tiết readonly không
có form ghi thì ghi rõ N/A probe form thay vì bỏ qua lặng.

FAIL/stop: bất kỳ POST ghi ngoài allowlist, counts đổi, login
fail, session bị đá, overflow/console/ảnh vỡ khác 0, focus rơi
BODY sau đóng panel, aria-invalid/describedby treo hoặc focus
không về ô sai — ghi FAIL cho lượt đó, dừng phần ghi liên quan
và disclose ngay, không chạy tiếp để che lỗi. Route động lấy
mã thật từ trang danh sách cha trong cùng đợt, không bịa mã;
cha rỗng/không có mã thật thì lượt đó BLOCKED kèm evidence
trang cha. /forbidden phải kiểm bằng phiên không quyền thật
(403), demo quản trị vào được không tính PASS. /doi-mat-khau
phải kiểm phiên hạn chế must-change bằng ZZFAKE đảo ngược
(đổi xong cờ về 0, khóa lại) cộng probe invalid-only; chỉ
submit rỗng ở phiên demo tự đổi (đã có mẫu r156) chưa đủ đóng
2 ô. Screen-reader thật và Shell aside region (parent) nằm
ngoài 68 lượt này, vẫn là điều kiện promote X-21 riêng.

| Route chờ | Probe đặc thù (cộng checklist dùng chung trên) | Evidence bắt buộc |
| --- | --- | --- |
| /doi-mat-khau | Phiên ZZFAKE must-change đảo ngược (hoặc tự đổi): submit rỗng + hai mật khẩu lệch (invalid-only), banner must-change role=alert, aria-invalid/describedby + focus ô sai đầu tiên, 0 POST đổi mật khẩu thật của demo | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/cach-dung-thuoc | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/cua-so-phat-thuoc | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/dang-bao-che | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode] | Route động: mã thật từ trang danh sách cha trong cùng đợt (không bịa mã), trang chi tiết readonly có nhãn từng trường, link quay lại tới được bằng Tab và focus-visible | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/danh-muc-thuoc/[ypCode] | Route động: mã thật từ trang danh sách cha trong cùng đợt (không bịa mã), trang chi tiết readonly có nhãn từng trường, link quay lại tới được bằng Tab và focus-visible | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/don-thuoc-dien-tu | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/don-vi-thuoc | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/khoa-duoc | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/khoa-duoc/danh-sach-mo | Danh sách mở khoa dược: lọc/chọn bằng bàn phím, nhãn đếm Tổng khớp lưới, form/panel phụ invalid-only, đóng panel trả focus nút dòng | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode] | Route động: mã thật từ trang danh sách cha trong cùng đợt (không bịa mã), trang chi tiết readonly có nhãn từng trường, link quay lại tới được bằng Tab và focus-visible | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/phan-loai-thuoc | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/phuong-thuc-nhap-xuat | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /du-lieu-co-ban/thuoc | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /forbidden | Phiên không có quyền thật hoặc ZZFAKE bị chặn: nhận 403/trang cấm đúng title+h1, link quay lại focus-visible; demo quản trị vào được thì ghi BLOCKED, không giả PASS | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /gioi-thieu | Trang tĩnh sau login: heading thứ tự đúng, link/nút Tab tới được + focus-visible, không form ghi (ghi N/A probe form) | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /he-thong/cau-hinh-toan-cuc | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /he-thong/dang-ky-truy-cap | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /he-thong/thu-vien-chung | Tablist: ArrowRight/ArrowLeft/Home/End đổi tab + focus theo tab, aria-selected/controls đúng, panel tab đang chọn probe form invalid-only như họ BaseCrud | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /san-pham/loai-san-pham | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /san-pham/phuong-thuc-nhap-xuat | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/danh-muc-phan-loai-phi | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/du-lieu-bao-hiem-y-te | Trang dữ liệu BHYT: bảng có caption/scope, vùng cuộn ngang Tab tới được + nhãn region, link/nút focus-visible; không form ghi thì ghi N/A | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/hang-muc-phi | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/phan-loai-phi | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/phan-loai-phi-benh-an | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/phong-benh | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/quan-he-phan-loai-phi | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/quan-he-uy-quyen-thuoc | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/tan-suat-y-lenh | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /thanh-toan/uy-quyen-thuoc | Mở form Thêm mới, submit thiếu trường bắt buộc (invalid-only): lỗi inline + aria-invalid/describedby + focus ô sai đầu tiên, Escape/Hủy đóng trả focus nút mở; tìm kiếm/lọc + phân trang bằng bàn phím nếu có | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /to-chuc/menu | Cây/lưới menu: mở-thu nhánh bằng bàn phím (aria-expanded/controls không treo), form Thêm/Sửa submit thiếu bắt buộc invalid-only, Escape/Hủy trả focus nút mở | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /to-chuc/nguoi-dung/[account] | Route động: mã thật từ trang danh sách cha trong cùng đợt (không bịa mã), trang chi tiết readonly có nhãn từng trường, link quay lại tới được bằng Tab và focus-visible | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |
| /tu-dien/loai-tu-dien | Lưới loại từ điển + SysDictionary: tìm kiếm/lọc, phân trang Trang trước/sau trả focus đúng nút (fallback nút kề), form invalid-only 0 POST | screenshot desktop + screenshot mobile theo tên route, post_delta=0, counts không đổi |

## Cập nhật dot-2893 (review158 slice3b, X-21 Shell + tiêu chí screen-reader — tĩnh, không tính lượt live mới)

Senior tự approve (kế hoạch respawn dot-2889): đóng residual
Shell aside region ghi "parent" từ dot-2556 ngay trong slice
này. `Shell.tsx`: aside `aria-label="Thanh bên quản trị
Base HOSP"`, main `aria-label="Nội dung chính Base HOSP"`
(giữ `id="base-hosp-main-content"` + `tabIndex={-1}`), phân
biệt với nav `aria-label="Điều hướng chính Base HOSP"` của
DynamicMenuNav — ba landmark complementary/navigation/main
không trùng tên trong danh sách landmark. Skip-link giữ
`sr-only focus:not-sr-only` tới `#base-hosp-main-content`,
thêm `focus-visible:outline focus-visible:outline-2
focus-visible:outline-offset-2 focus-visible:outline-teal-800`
(WCAG 2.2 AA 2.4.7 focus visible, mẫu GOV.UK skip link).
Khóa `tests/unit/dot2893-basehosp-review158-x21-shell.test.ts`
(FAIL-on-base 6/7, 1 guard registry PASS).

Evidence registry cập nhật theo web-checker r157:
**138/138 lượt có evidence** = **70/138 PASS-evidence r154**
(35 route × desktop/mobile, BUILD_ID ghi từng ô) +
**68/138 evidence r157** (34 route × desktop/mobile, BUILD_ID
`WTPO5TvasoCu3ZiJiMopK`: 66 lượt PASS http 200 + 2 lượt
`/forbidden` http 403 đúng bản chất trang cấm, theo tiêu chí
sweep http/title/overflow ngang 0/ảnh vỡ 0/console 0/h1;
route động lấy mã thật từ trang cha). Đây **không phải PASS
toàn bộ 138 lượt theo checklist đầy đủ dot-2883**: sweep r157
chưa phủ probe form invalid-only/bàn phím theo họ và
screen-reader thật. Ô registry dưới giữ nguyên trạng thái
tại thời điểm khóa dot-2883 ("chờ web-checker r157", khóa
test dot-2867/dot-2883); mục này là evidence r157 bổ sung —
parent cập nhật từng ô + khóa test cũ khi xét promote.
Slice này không login/build/live-check; Shell mới sửa tĩnh,
cần web-checker xác nhận landmark/skip-link trên build mới.

Tiêu chí kiểm screen-reader thật (điều kiện promote X-21 còn
lại, senior tự approve; chưa chạy trong slice này): tối
thiểu 2 tổ hợp — NVDA + Firefox hoặc Chrome trên Windows
(desktop) và VoiceOver + Safari trên macOS hoặc iOS
(mobile); JAWS + Chrome bổ sung nếu có bản quyền, thiếu tổ
hợp ghi BLOCKED kèm lý do, không thay bằng đọc DOM tĩnh.
Mẫu kiểm theo họ, mỗi họ ít nhất 1 route trên desktop và họ
Shell/form thêm 1 route mobile: Shell/trang chủ, form
BaseCrud, cây/menu, tablist, bảng dữ liệu, dialog/panel,
thông báo aria-live, trang đặc biệt `/doi-mat-khau` +
`/forbidden`. Mỗi lượt kết luận PASS/FAIL/BLOCKED kèm
evidence: BUILD_ID, ngày giờ, phiên bản screen reader +
trình duyệt + hệ điều hành, route, ghi chép nguyên văn
thông báo đọc được (hoặc bản ghi), screenshot desktop/mobile
khi kiểm kèm viewport, post_delta=0 và counts không đổi.

Checklist PASS từng lượt screen-reader: danh sách landmark
đọc đúng ba tên phân biệt "Thanh bên quản trị Base HOSP" /
"Điều hướng chính Base HOSP" / "Nội dung chính Base HOSP",
không landmark trùng tên; Tab đầu tiên tới skip-link, kích
hoạt nhảy focus vào main và đọc được tiêu đề trang; thứ tự
heading không nhảy cấp gây mất ngữ cảnh, h1 đúng trang; mục
menu hiện tại đọc `aria-current="page"`, nhánh cây/tab đọc
đúng trạng thái expanded/selected; mọi ô nhập đọc label +
bắt buộc, probe invalid-only ra lỗi được đọc qua
`aria-invalid` + `aria-describedby` trỏ đúng lỗi và focus ô
sai đầu tiên, sửa đúng thì lỗi xóa; thông báo tải/thành
công/lỗi đọc qua `aria-live`/`role="status"`/`role="alert"`
mà không cướp focus; bảng đọc `caption` + header `scope`
theo dòng/cột; dialog/panel mở đọc tiêu đề, Escape/Hủy đóng
trả focus về nút mở (không rơi BODY). FAIL/stop: landmark
trùng/không tên, skip-link không nhảy focus, lỗi form không
được đọc, focus rơi BODY, hoặc bất kỳ POST ghi ngoài
allowlist — ghi FAIL, disclose ngay; **0 POST ghi DB** thật,
chỉ probe invalid-only/ZZFAKE đảo ngược đã allowlist như
giao thức dot-2883.

Residual: probe form/bàn phím theo họ (checklist dot-2883
chưa phủ trong sweep r157) + screen-reader thật + xác nhận
Shell landmark trên build chứa dot-2893 thuộc web-checker —
X-21 giữ PARTIAL, không tự promote.

## Cập nhật dot-2896 (review159 slice3, X-21 audit ngoài Shell + tiêu chí thay thế screen-reader trong VM)

Audit tĩnh tại base `ed273f1b3`, 128 file `src/**/*.tsx` ngoài
`Shell.tsx` (senior tự approve, quy trình 6 bước):

- focus-visible: `globals.css` `:focus-visible` outline 2px
  toàn cục còn nguyên; 20 dòng `outline-none` ngoài Shell đều
  kèm ring thay thế (`focus:`/`focus-visible:ring-2`), trừ h1
  `error.tsx` tabIndex={-1} focus chương trình (không phải
  điểm dừng Tab) — 0 defect.
- aria-label: 291 `aria-label` toàn portal; quét nút chỉ-icon
  (text ≤2 ký tự, không aria-label/labelledby) = 0 defect thật
  (5 ứng viên là text điều kiện). tabIndex dương 0; onClick
  trên div/span/li/tr/td/p 0.
- skip-link target: Shell (chỉ đọc, không sửa) href
  `#base-hosp-main-content` khớp main id + tabIndex={-1} +
  aria-label dot-2893; trang ngoài Shell (`/login`,
  `/doi-mat-khau`, error, not-found) có `<main>` + h1, không
  nav/aside nên không cần skip-link — 0 defect.
- dialog/drawer: ngoài Shell chỉ 1 overlay
  `UserSelectorDialog` (drawer duy nhất nằm trong Shell,
  parent); trap Tab/Shift+Tab + kéo focus về hộp khi lọt
  ngoài + Escape + trả focus nút mở + khóa cuộn nền đã có
  (dot-2569/2578/2680) — 0 defect trap.
- 44px: 109 instance `min-h/min-w-[32..43px]` trong 22 file
  ngoài Shell. Sửa tối thiểu họ dùng chung phủ nhiều route
  nhất + dialog duy nhất: BaseCrudClient 9 + BaseDot160Tools
  3 + UserSelectorDialog 7 = 19/109 instance -> 44px (input/
  nút/ghost/nhãn checkbox/option lookup/nút đóng min-w).
  Residual đo được: 90 instance/19 file (RoleClient 25,
  UserSelectorTree 8, ModuleButtonClient 7, OrganizeLookup 6,
  ApplicationOrganizeAuth 6, CombinationClient 5,
  ReportClient 4, còn lại ≤3/file) — vòng sau đóng theo họ,
  web-checker đo boundingBox thật khi kiểm live. Khóa
  `tests/unit/dot2896-basehosp-review159-x21-criteria.test.ts`.

### Tiêu chí live keyboard + aria-tree thay thế khả thi trong VM (web-checker chạy, slice này không login)

VM không có NVDA/Orca/espeak (kiểm `which` rỗng 2026-12-27);
có Playwright Firefox. Thay thế khả thi = bằng chứng
name/role/state + bàn phím thật, **không phải PASS
screen-reader**:

1. Aria tree snapshot mỗi họ 1 route (Shell/trang chủ, form
   BaseCrud, cây/menu, tablist, bảng, dialog, aria-live,
   `/doi-mat-khau`, `/forbidden`): Playwright
   `locator('body').ariaSnapshot()` (Firefox) lưu file kèm
   BUILD_ID/route/viewport; PASS khi: đúng 3 landmark phân
   biệt tên dot-2893, không landmark trùng/không tên, h1 đúng
   trang, 0 button/link/textbox/combobox/checkbox/radio
   name rỗng trong snapshot, dialog có role dialog + name =
   tiêu đề, bảng có caption/header, live region
   status/alert hiện diện đúng họ.
2. Keyboard thật cùng route: Tab từ đầu trang ghi chuỗi
   activeElement (tag + accessible name + rect); PASS khi
   điểm dừng đầu là skip-link, Enter nhảy focus vào
   `#base-hosp-main-content`, mọi điểm dừng có focus nhìn
   thấy (computed outline/box-shadow khác none/0), không
   điểm dừng ẩn/trùng vòng lặp, khung cuộn tới được.
3. Dialog: mở bằng bàn phím, Tab đủ vòng ≥2 lượt không thoát
   hộp, Shift+Tab từ phần tử đầu về cuối, Escape đóng và
   focus về đúng nút mở (không BODY); đo boundingBox nút
   đóng/Hủy/Xác nhận/ô tìm/nhãn checkbox ≥44px.
4. Target size: đo boundingBox các control mẫu họ BaseCrud/
   BaseDot160 (input/nút/ghost/nhãn checkbox) ≥44px desktop
   + mobile; residual 90 instance tĩnh ghi FAIL đo được theo
   route nếu <44, không suy PASS toàn portal.
5. Probe form invalid-only như dot-2883: lỗi inline +
   aria-invalid/describedby trỏ đúng id lỗi trong aria
   snapshot + focus ô sai đầu tiên; 0 POST ghi DB,
   post_delta=0, counts không đổi.

BLOCKED không NVDA/VoiceOver (không thay bằng aria tree,
không tự promote): giọng đọc thật + phát âm tiếng Việt,
browse-mode/virtual cursor + thứ tự đọc, rotor/landmark
navigation của AT thật, thời điểm/mức lịch sự thông báo
aria-live khi AT đọc, trải nghiệm VoiceOver mobile. X-21 chỉ
promote khi (a) chạy thật NVDA+Firefox/Chrome Windows +
VoiceOver+Safari theo tiêu chí dot-2893, hoặc (b) parent
quyết định tiêu chí thay thế aria-tree+keyboard ở trên là đủ
và ghi quyết định — worker không tự quyết (b). Residual:
90 instance 44px/19 file + live keyboard/aria-tree chưa chạy
+ screen-reader thật BLOCKED như trên — X-21 giữ PARTIAL.

### Cập nhật dot-2901 (review160 slice2, tĩnh — không tính lượt live)

Họ vai trò (nhóm residual lớn nhất, an toàn layout: nút
`inline-flex items-center` trong container `flex flex-wrap`,
input `w-full`/`w-56`, hàng cây `flex` không chiều cao cố
định): RoleClient 25 + RoleUsersPanel 3 + PermissionTree 1 =
29 instance `min-h-[36|40px]` -> `min-h-[44px]`. Residual
44px toàn portal: 90 -> **61 instance/16 file**
(UserSelectorTree 8, ModuleButtonClient 7, OrganizeLookup 6,
ApplicationOrganizeAuth 6, CombinationClient 5, ReportClient
4, còn lại ≤3/file). Ngoài mẫu số min-h/min-w còn nút mở
nhánh cây `h-6 w-6` + checkbox `h-6 w-6` trong họ vai trò —
chưa sửa vòng này vì đổi bề rộng thụt lề cây, ghi residual
riêng cho vòng sau quyết. Web-checker đo boundingBox họ vai
trò ≥44px desktop + mobile khi kiểm live; khóa
`tests/unit/dot2901-basehosp-review160-x21-44px.test.ts`.
X-21 giữ PARTIAL tới khi residual 61 đóng + live
keyboard/aria-tree + screen-reader thật/parent quyết (b).

### Cập nhật dot-2907 (review161 slice2, tĩnh — không tính lượt live)

Nửa A-M của residual 61 (chia disjoint theo chữ cái đầu
basename với slice3b N-Z, mẫu dot-2901, an toàn layout như
trên): AgriSelectClient 2 + AntibioticTypeClient 3 +
ApplicationOrganizeAuth 6 + CombinationClient 5 +
CommonLibraryTabs 2 + GzybCatalogueClient 3 +
ItemsDataByType 3 + MedicineBhytClient 2 +
ModuleButtonClient 7 = **33 instance/9 file A-M**
`min-h-[36|40px]` -> `min-h-[44px]`. Residual 44px toàn
portal sau riêng nửa này: 61/16 -> **28 instance/7 file**,
toàn bộ N-Z (OrganizeLookup, PermissionTreeClient,
ProductUnitSelectClient, ProjectMxClient, ReportClient,
UserSelectorTree, WardHeadSelectClient) — slice3b xử lý,
slice này không đụng. Web-checker đo boundingBox 9 file A-M
≥44px desktop + mobile khi kiểm live; khóa
`tests/unit/dot2907-basehosp-review161-x21-44px-a.test.ts`.
X-21 giữ PARTIAL tới khi residual đóng + live
keyboard/aria-tree + screen-reader thật/parent quyết (b).

### Cập nhật dot-2912 (review161 slice3b, tĩnh — không tính lượt live)

Nửa N-Z của residual 61 (mẫu dot-2901, an toàn layout như
trên; hằng class dùng chung nâng tại định nghĩa):
OrganizeLookup 6 + PermissionTreeClient 3 +
ProductUnitSelectClient 2 + ProjectMxClient 3 + ReportClient 4
+ UserSelectorTree 8 + WardHeadSelectClient 2 = 28 instance
`min-h-[32|36|40px]` -> `min-h-[44px]`. Keyboard/aria cùng
file: 7 file không có div/span/li onClick (thao tác gốc
button/input/select/label); UserSelectorTree thêm nhãn hàng
cây `min-h-[44px]` + nút mở hộp `aria-haspopup="dialog"`
`aria-expanded` (APG). Checkbox `h-6 w-6` giữ ngoài mẫu số
min-h như dot-2901, vùng bấm thật là nhãn 44px bọc quanh.
Residual 44px toàn portal: 61/16 -> **33 instance/9 file**,
toàn bộ A-M (ModuleButtonClient 7, ApplicationOrganizeAuth 6,
CombinationClient 5, AntibioticTypeClient 3, GzybCatalogueClient
3, ItemsDataByType 3, AgriSelectClient 2, CommonLibraryTabs 2,
MedicineBhytClient 2) — slice2 xử lý, slice này không đụng.
Web-checker đo boundingBox 7 file N-Z ≥44px desktop + mobile
khi kiểm live; khóa
`tests/unit/dot2912-basehosp-review161-x21-44px-b.test.ts`.
X-21 giữ PARTIAL tới khi residual 33 đóng + live
keyboard/aria-tree + screen-reader thật/parent quyết (b).

### Cập nhật dot-2914 (review162 slice1, tĩnh — không tính lượt live)

Cả hai nửa A-M (dot-2907, 33 instance) và N-Z (dot-2912,
28 instance) đã merge; đo lại toàn bộ `src/**/*.tsx` theo
đúng mẫu số cũ `min-h/min-w-[30..43px]`: residual 44px
toàn portal **0 instance/0 file** (chuỗi 109 -> 90
dot-2896 -> 61 dot-2901 -> 0 dot-2907+dot-2912; tổng
`min-h-[44px]` trong src là 166 instance). Ba test
dot2901/dot2907/dot2912 cập nhật assertion residual stale
(33/9, 28/7, 33/9) về 0/0, số lịch sử từng bước giữ nguyên
ở các mục trên. Ngoài mẫu số 30..43px còn đúng 3 link chữ
gạch chân inline `min-h-[24px]` (AntibioticTypeClient 1,
CombinationClient 2) + checkbox/nút cây `h-6 w-6` đã ghi ở
dot-2901/dot-2912 — không tuyên bố mọi vùng bấm ≥44px;
24px là mức tối thiểu WCAG 2.5.8 (AA) cho target không
inline, web-checker đo boundingBox thật + parent quyết có
nâng link inline lên 44px hay không. Khóa
`tests/unit/dot2914-basehosp-review162-x21-residual0.test.ts`.
X-21 giữ PARTIAL tới khi live boundingBox/keyboard/aria-tree
chạy thật + screen-reader thật/parent quyết (b) — residual
tĩnh 0/0 không tự promote.

## Cập nhật dot-2932 (review164 slice6, đồng bộ evidence r162/r163 — chỉ docs/test)

Quy trình 6 bước, senior tự approve: Planning (đồng bộ registry
với evidence web-checker r162/r163 đã có, không chạy live mới,
không sửa `src`) → Review (đối chiếu report r162/r163 + git log
tại base `92bb3d169`; phân biệt build đã kiểm với slice merge
sau build đó) → Development (mục này + test khóa registry) →
Testing (targeted vitest + eslint file test mới) → Review
(BLOCKED/residual ghi trung thực dưới) → Publishing (commit
local, parent xét promote — worker không tự promote).

Registry giữ nguyên **138 ô = 70/138 PASS-evidence r154 +
68/138 evidence r157** (ô bảng dưới vẫn ghi "chờ web-checker
r157" theo khóa dot-2867/dot-2883/dot-2919; parent cập nhật
từng ô khi xét promote). Sweep r162/r163 chỉ phủ 35 route duy
nhất × 2 viewport nên không thay thế 138 ô registry và không
suy PASS cho 34 route còn lại.

Evidence r162 (HEAD `7b7cdbe0e`, BUILD_ID
`_OpLMfNqMln57F-SsvF8r`, rebuild PASS): dialog UserSelector
PASS keyboard desktop+mobile (Enter mở `role="dialog"`, focus
vào hộp, Escape đóng trả focus đúng nút mở, post_delta=0) nhưng
còn 7 control <44px trong dialog; keyboard tree `/tu-dien`
(72 treeitem, ArrowDown/Up, Home/End, posinset/setsize) +
skip-link Tab đầu → Enter focus main PASS mẫu; ariaSnapshot
sweep 35 route 0 control name rỗng; vai-tro (82 control) +
tu-dien (129 control) under44 ngoài sr-only = 0. Ngược lại
sweep boundingBox toàn portal **FAIL: 155 control <44px/viewport
trên 15/35 route** (20/35 route sạch; link inline h18–20,
input/select h38, nút h24–36, checkbox 24). 36 họ PASS,
session restart adopt + idle ~12 phút PASS, counts không đổi.

Evidence r163 (HEAD `14f6c2dd2`, BUILD_ID
`Ngr78tNp_bBv1zrPfXtgZ`, rebuild PASS): sweep **158 control
<44px/viewport trên 15/35 route** (tăng 3 so r162, ở
giuong-benh 1→4; vai-tro/tu-dien vẫn 0), dialog UserSelector
PASS keyboard và vẫn 7 control <44px trong dialog, tree +
ariaSnapshot 35 route 0 name rỗng PASS mẫu, 36 họ PASS,
session restart + idle PASS. Lưu ý thứ tự: build r163 kiểm
trước khi các slice sửa 44px r163 merge (dot-2920 home,
dot-2926 catalog, dot-2922 nhân viên/người dùng/dialog,
dot-2923 tư vấn/tổ hợp, dot-2924 khoa-phòng/giường/chọn
cơ sở/nút chức năng, dot-2925 sàn 44px control mặc định) —
các slice đó mới có targeted test tĩnh, **chưa có evidence
boundingBox live trên build chứa chúng**; verdict chờ
web-checker r164 đo lại sweep + dialog + overflow 0 trên
build mới, không suy PASS từ test tĩnh.

### Tiêu chí thay thế aria-tree/keyboard và BLOCKED screen-reader thật

Tiêu chí thay thế khả thi trong VM (senior tự approve, kế thừa
dot-2896/dot-2905; phần đã chạy mẫu r162/r163 ghi trên, phần
còn lại web-checker chạy trên build mới): (1) ariaSnapshot mỗi
họ 1 route × desktop/mobile — đúng 3 landmark phân biệt tên
dot-2893, 0 control name rỗng, h1 đúng trang, dialog có role +
name, bảng có caption/header, live region đúng họ; (2) keyboard
thật — Tab đầu là skip-link, Enter nhảy focus vào
`#base-hosp-main-content`, mọi điểm dừng focus-visible, không
điểm dừng ẩn, dialog Tab ≥2 vòng không thoát hộp + Escape trả
focus nút mở; (3) probe form invalid-only theo họ — lỗi inline
+ `aria-invalid`/`aria-describedby` trỏ đúng lỗi + focus ô sai
đầu tiên, 0 POST ghi DB, post_delta=0, counts không đổi;
(4) boundingBox sweep 35 route × 2 viewport = 0 control <44px
ngoài sr-only (kể cả dialog mở), overflow ngang 0. Đủ cả bốn
mới là PASS tiêu chí thay thế — hiện (4) FAIL ở r162/r163 và
chưa đo lại sau dot-2920..2926, (1)–(3) mới PASS mẫu.

**BLOCKED thật, không thay bằng aria-tree:** kiểm lại
2026-12-28, VM không có NVDA, không có VoiceOver, không có
Orca/espeak (`which` rỗng). Aria-tree + keyboard là bằng chứng
name/role/state, **không phải PASS screen-reader**; không kiểm
được giọng đọc + phát âm tiếng Việt, browse-mode/virtual
cursor + thứ tự đọc, rotor/landmark navigation của AT thật,
thời điểm/mức lịch sự thông báo aria-live khi AT đọc, trải
nghiệm VoiceOver mobile. X-21 chỉ promote khi (a) chạy thật
NVDA + Firefox/Chrome trên Windows và VoiceOver + Safari trên
macOS/iOS theo tiêu chí dot-2893, hoặc (b) parent quyết định
tiêu chí thay thế trên là đủ và ghi quyết định — worker không
tự quyết (b), không tự promote. Khóa
`tests/unit/dot2932-basehosp-review164-x21-registry.test.ts`
(138 ô registry + số liệu r162/r163 + BLOCKED). X-21 giữ
PARTIAL.

## Cập nhật dot-2941 (review165 slice2c, đồng bộ evidence r164 — chỉ docs/test)

Quy trình 6 bước, senior tự approve: Planning (đồng bộ
registry/checklist với evidence web-checker r164 đã có, respawn
dot-2935/dot-2940 blocked execution-risk — hai worktree đó giữ
nguyên không đụng; không chạy live mới, không sửa `src`) →
Review (đối chiếu report `verify-r164-rebuild-webcheck-report.md`
với git log tại base `4144ac0a8`; phân biệt build r164 đã kiểm
với slice sửa 4 checkbox của vòng 165 merge sau build đó) →
Development (mục này + mục H checklist promote + test khóa
dot2941) → Testing (targeted vitest + eslint file test mới) →
Review (residual/BLOCKED ghi trung thực dưới) → Publishing
(commit local, parent xét promote — worker không tự promote,
không merge/push/xóa MVC/deploy/login).

Registry giữ nguyên **138 ô = 70/138 PASS-evidence r154 +
68/138 evidence r157** (ô bảng dưới vẫn ghi trạng thái tại thời
điểm khóa dot-2883; parent cập nhật từng ô khi xét promote).
Sweep r164 chỉ phủ 35 route duy nhất × 2 viewport nên
không thay thế 138 ô registry, không suy PASS 34 route còn lại.

Evidence r164 (HEAD `92bb3d169`, BUILD_ID
`hH-4M8Cant6koCTWF673Y`, rebuild PASS): sweep boundingBox
**còn 4 control <44px/viewport trên 2/35 route** (baseline r163
158 control/15 route; 33/35 route sạch, vai-tro 82 control +
tu-dien 129 control under44 ngoài sr-only = 0). Residual đúng
4 checkbox input 24x24 giống hệt desktop 1440x900 + mobile
390x844: route `/to-chuc/to-hop` 3 checkbox `qb`/`yd`/`wd` và
route `/he-thong/thu-vien-chung` 1 checkbox `on`. Dialog
UserSelector PASS toàn bộ desktop+mobile (Enter mở
`role="dialog"`, focus vào hộp, Escape đóng trả focus đúng nút
mở, **0 control <44px trong dialog**, r163 còn 7,
post_delta=0); keyboard tree `/tu-dien` (72 treeitem,
ArrowDown/Up, Home/End) + ariaSnapshot sweep 35 route
0 control name rỗng PASS mẫu; 36 họ PASS, session restart
adopt + idle ~12 phút PASS, counts không đổi. Đây là evidence
của build r164 — slice sửa 4 checkbox vòng 165 chưa có
boundingBox live trên build chứa nó, không suy PASS từ test
tĩnh.

### Cổng promote X-21 sau r164 (parent/web-checker đóng)

X-21 chỉ là ứng viên promote khi đủ cả, theo thứ tự: (1) sửa
xong 4 checkbox residual trên (hộp/nhãn bọc 44px scoped như
các slice trước, không phá hàng bảng); (2) rebuild + web-checker
re-sweep live boundingBox **under44=0 cả 2 viewport** (desktop
1440x900 + mobile 390x844, 35 route duy nhất, loại sr-only,
kể cả dialog UserSelector mở) kèm overflow ngang 0; (3) dialog
+ keyboard + ariaSnapshot PASS lại trên build mới (dialog trap/
Escape trả focus nút mở, tree Arrow/Home/End, ariaSnapshot
0 control name rỗng, 3 landmark phân biệt tên, skip-link nhảy
focus `#base-hosp-main-content`, probe form invalid-only theo
họ, post_delta=0, counts không đổi, session không bị đá về
login); (4) parent verify evidence rồi mới promote trong ma
trận và cập nhật 68 ô registry. Thiếu một cổng thì X-21 giữ
PARTIAL, ma trận giữ **459/461 mục** (còn X-21 + X-34; X-34 chỉ
đóng khi xóa Web MVC sau 461/461, parent quyết).

**Screen-reader thật BLOCKED trong VM** (kiểm lại 2026-12-28:
không có NVDA, không có VoiceOver, không có Orca/espeak).
AriaSnapshot + keyboard là bằng chứng name/role/state thay thế
một phần, **không phải PASS screen-reader**; không kiểm được
giọng đọc + phát âm tiếng Việt, browse-mode/virtual cursor,
rotor/landmark navigation của AT thật, thời điểm thông báo
aria-live khi AT đọc, trải nghiệm VoiceOver mobile. Promote
cần thêm một trong hai: (a) chạy thật NVDA + Firefox/Chrome
trên Windows và VoiceOver + Safari trên macOS/iOS theo tiêu
chí dot-2893, hoặc (b) parent quyết định tiêu chí thay thế
aria-tree + keyboard là đủ và ghi quyết định — worker không
tự quyết (b), không tự promote. Khóa
`tests/unit/dot2941-basehosp-review165-x21-registry.test.ts`
(138 ô registry + residual 4 checkbox r164 + cổng promote +
BLOCKED). X-21 giữ PARTIAL.

## Cập nhật dot-2951 (review166 slice4b, đồng bộ evidence r165 — chỉ docs/test)

Quy trình 6 bước, senior tự approve: Planning (đồng bộ
registry/checklist với evidence web-checker r165 đã có, respawn
dot-2946 blocked execution-risk — worktree wt-2946 giữ nguyên
không đụng; chỉ docs/test, không sửa `src`, không chạy live
mới) → Review (đối chiếu report
`verify-r165-rebuild-webcheck-report.md` với git log tại base
`cb6fb5c79`; build r165 là integration cherry-pick
dot-2934+dot-2937+dot-2939+dot-2938 trên base `4144ac0a8`,
BUILD_ID `px1MTq-cvDQfRdgHM_p3X`, rebuild PASS) → Development
(mục này + mục I checklist promote + test khóa dot2951) →
Testing (targeted vitest + eslint file test mới) → Review
(residual/BLOCKED ghi trung thực dưới) → Publishing (commit
local, parent xét promote — worker không tự promote, không
merge/push/xóa MVC/deploy/login).

Registry giữ nguyên **138 ô = 70/138 PASS-evidence r154 +
68/138 evidence r157** (ô bảng dưới vẫn ghi trạng thái tại thời
điểm khóa dot-2883; parent cập nhật từng ô khi xét promote).
Sweep r165 chỉ phủ 35 route duy nhất × 2 viewport nên
không thay thế 138 ô registry, không suy PASS 34 route còn lại.

Evidence r165 (integration build trên, staging 3533): sweep
boundingBox 35 route **vẫn còn 4 control <44px/viewport trên
2/35 route, không đổi so r164** (33/35 route sạch, overflow
ngang 0, aria_empty 0/35 route), giống hệt desktop 1440x900 +
mobile 390x844: route `/to-chuc/to-hop` 3 radio 24x24
`qb`/`yd`/`wd` (r164 ghi checkbox, r165 đính chính là radio)
và route `/he-thong/thu-vien-chung` 1 checkbox select-all
24x24 (disabled, effective cũng 24). Harness dot-2938 khớp độc
lập: 35/35 route ok, totalUnder44=4, checkboxTotal=33,
under44Effective=1, overflowRoutes=[], rc=1 FAIL đúng.

Root cause đã tách biến: dot-2934 gắn class `h-11 w-11 p-2.5`
không hiệu quả live vì globals.css `@layer base`
`input[type='checkbox'],input[type='radio']{width/height:1.5rem}`
— Tailwind flatten layer vào CSS build, selector
element+attribute specificity 0-1-1 thắng utility `.h-11/.w-11`
0-1-0 bất kể thứ tự; fixture Firefox không login đo 24x24
computed 24px, inline 44px đo 44x44. Checkbox đạt 44 thật ở
nguoi-dung (11) + nhan-vien (18) nhờ wrapper arbitrary variant
specificity cao hơn. Fix đề xuất cho slice r166 (không thuộc
slice docs/test này): globals đổi sang
`:where(input[type='checkbox'],input[type='radio'])`
(specificity 0, utility thắng, mặc định vẫn 24) hoặc loại trừ
`.h-11` như mẫu `button:not(.h-6)`, kèm targeted khóa
CSS/specificity, rà ConsultClient checkbox thiếu `p-2.5` —
sửa class thêm nữa không có tác dụng nếu chưa sửa globals.

Dialog/keyboard r165 PASS: dialog UserSelector desktop+mobile
(opener `aria-haspopup=dialog`, Enter mở `role="dialog"`
aria-labelledby, focus trong dialog, gợi ý Home/End hiện;
keyboard dot-2937: 7 checkbox, ArrowDown 0→1, End →6, Home
→0, ArrowUp kẹp 0, checked không đổi vì chỉ focus không
toggle, Escape đóng trả focus nút mở `aria-expanded=false`,
**0 control <44px trong dialog**, post_delta=0). Lưu ý trung
thực: harness dialog check lỗi `opener.first.focus is not a
function` cả 2 viewport nên dialogUnder44=0 của harness là
chưa đo — evidence dialog lấy từ driver python + ảnh, r166
phải sửa `opener.first()` + chờ cây dialog tải rồi đo thật.
Keyboard tree `/tu-dien` (72 treeitem, ArrowDown/Up, Home/End)
+ ariaSnapshot sweep 35 route 0 control name rỗng PASS mẫu;
36 họ PASS desktop+mobile (36/36 http200 + title khớp, console
0, ảnh vỡ 0, overflow 0), session restart adopt + idle ~12
phút PASS, POST chỉ ZZFAKE đảo ngược, counts 22 bảng không
đổi.

### Cổng promote X-21 vòng 166 (parent/web-checker đóng)

X-21 chỉ là ứng viên promote khi đủ cả, theo thứ tự: (1) slice
sửa globals specificity (`:where(...)` hoặc `not(.h-11)`) +
targeted khóa CSS/specificity PASS, rà ConsultClient thiếu
`p-2.5`, parent union stale dot2923/dot2925 khi merge; (2)
rebuild build chứa sửa đó + web-checker re-sweep live
boundingBox **under44=0 cả 2 viewport** (desktop 1440x900 +
mobile 390x844, 35 route duy nhất, loại sr-only, kể cả
select-all effective) kèm **dialog đo thật** (harness sửa
`opener.first()`, chờ cây dialog, 0 control <44px trong dialog
đo bằng boundingBox thật, không lấy số chưa đo) và
overflow ngang 0; (3) dialog/keyboard/ariaSnapshot PASS lại
trên build mới (dialog trap/Escape trả focus nút mở, tree
Arrow/Home/End,
ariaSnapshot 0 control name rỗng, 3 landmark phân biệt tên,
skip-link nhảy focus `#base-hosp-main-content`, probe form
invalid-only theo họ, post_delta=0, counts không đổi) + **36
họ PASS + session restart/idle PASS** không bị đá về login;
(4) screen-reader thật D(a) hoặc quyết định parent D(b) ghi văn
bản (mục BLOCKED dưới); (5) parent verify evidence rồi mới
promote trong ma trận và cập nhật 68 ô registry. Thiếu một
cổng thì X-21 giữ PARTIAL, ma trận giữ **459/461 mục** (còn
X-21 + X-34; X-34 chỉ đóng khi xóa Web MVC sau 461/461,
parent quyết).

**Screen-reader thật BLOCKED trong VM** (kiểm lại 2026-12-28:
không có NVDA, không có VoiceOver, không có Orca/espeak).
AriaSnapshot + keyboard là bằng chứng name/role/state thay thế
một phần, **không phải PASS screen-reader**; không kiểm được
giọng đọc + phát âm tiếng Việt, browse-mode/virtual cursor,
rotor/landmark navigation của AT thật, thời điểm thông báo
aria-live khi AT đọc, trải nghiệm VoiceOver mobile. Promote
cần thêm một trong hai: (a) chạy thật NVDA + Firefox/Chrome
trên Windows và VoiceOver + Safari trên macOS/iOS theo tiêu
chí dot-2893, hoặc (b) parent quyết định tiêu chí thay thế
aria-tree + keyboard là đủ và ghi quyết định — worker không
tự quyết (b), không tự promote. Khóa
`tests/unit/dot2951-basehosp-review166-x21-registry.test.ts`
(138 ô registry + residual 4/viewport specificity r165 +
dialog/keyboard PASS + cổng promote r166 + BLOCKED). X-21 giữ
PARTIAL.

## Registry 69 route

| Route | Title | Họ | Desktop | Mobile | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| / | Trang tổng quan | Base HOSP | Trang chủ | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-home-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-home-final-mobile.png | sau login, biểu đồ + bảng 12 tháng |
| /chon-co-so | Chọn cơ sở y tế | Base HOSP | Khác | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-chon-co-so2722-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-chon-co-so2722-final-mobile.png | sau login |
| /doi-mat-khau | Đổi mật khẩu | Base HOSP | Khác | chờ web-checker r157 | chờ web-checker r157 | sau login, phiên hạn chế must-change (dot-2865) hoặc tự đổi; không Shell/menu; probe invalid-only thiếu/lệch mật khẩu, 0 POST đổi thật |
| /du-lieu-co-ban/cach-dung-thuoc | Cách dùng thuốc | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/chan-doan | Danh mục chẩn đoán | Base HOSP | Dữ liệu cơ bản | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-chan-doan-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-chan-doan-final-mobile.png | sau login |
| /du-lieu-co-ban/chung-hau-dong-y | Chứng hậu Đông y | Base HOSP | Dữ liệu cơ bản | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-chung-hau2748-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-chung-hau2748-final-mobile.png | sau login |
| /du-lieu-co-ban/cua-so-phat-thuoc | Cửa sổ phát thuốc | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/dan-toc | Dân tộc | Base HOSP | Dữ liệu cơ bản | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-dan-toc-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-dan-toc-final-mobile.png | sau login |
| /du-lieu-co-ban/dang-bao-che | Dạng bào chế thuốc | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/danh-muc-thu-phi | Danh mục hạng mục thu phí | Base HOSP | Dữ liệu cơ bản | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-thu-phi-tra-cuu-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-thu-phi-tra-cuu-final-mobile.png | sau login |
| /du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode] | Chi tiết hạng mục thu phí | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | route động — lấy mã thật từ trang danh sách cha, không bịa mã |
| /du-lieu-co-ban/danh-muc-thuoc | Danh mục thuốc | Base HOSP | Dữ liệu cơ bản | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-thuoc-tra-cuu-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-thuoc-tra-cuu-final-mobile.png | sau login |
| /du-lieu-co-ban/danh-muc-thuoc/[ypCode] | Chi tiết thuốc | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | route động — lấy mã thật từ trang danh sách cha, không bịa mã |
| /du-lieu-co-ban/don-thuoc-dien-tu | Quản lý thuốc đơn điện tử | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/don-vi-thuoc | Đơn vị thuốc | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/khoa-duoc | Khoa dược | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/khoa-duoc/danh-sach-mo | Danh sách khoa dược mở | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/loai-khang-sinh | Tra cứu loại kháng sinh | Base HOSP | Dữ liệu cơ bản | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-loai-khang-sinh-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-loai-khang-sinh-final-mobile.png | sau login |
| /du-lieu-co-ban/nha-cung-cap-thuoc | Nhà cung cấp thuốc | Base HOSP | Dữ liệu cơ bản | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-nha-cung-cap-tra-cuu-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-nha-cung-cap-tra-cuu-final-mobile.png | sau login |
| /du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode] | Chi tiết nhà cung cấp | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | route động — lấy mã thật từ trang danh sách cha, không bịa mã |
| /du-lieu-co-ban/phan-loai-thuoc | Phân loại thuốc | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/phuong-thuc-nhap-xuat | Phương thức nhập/xuất thuốc | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/quoc-tich | Quốc tịch | Base HOSP | Dữ liệu cơ bản | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-quoc-tich2748-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-quoc-tich2748-final-mobile.png | sau login |
| /du-lieu-co-ban/thuoc | Thuốc (danh mục) | Base HOSP | Dữ liệu cơ bản | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /du-lieu-co-ban/vat-tu | Danh mục vật tư | Base HOSP | Dữ liệu cơ bản | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-vat-tu-tra-cuu-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-vat-tu-tra-cuu-final-mobile.png | sau login |
| /forbidden | 403 — Không có quyền truy cập | Base HOSP | Khác | chờ web-checker r157 | chờ web-checker r157 | bề mặt 403 — r154 thăm trước login chỉ render trang đăng nhập (title Đăng nhập) nên không tính; chờ kiểm 403 thật + h1 |
| /gioi-thieu | Giới thiệu nền tảng | Base HOSP | Khác | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /he-thong/bao-cao | Quản lý báo cáo | Base HOSP | Hệ thống | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-bao-cao2741-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-bao-cao2741-final-mobile.png | sau login |
| /he-thong/cau-hinh-toan-cuc | Cấu hình toàn cục | Base HOSP | Hệ thống | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /he-thong/dang-ky-truy-cap | Đăng ký truy cập | Base HOSP | Hệ thống | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /he-thong/thu-vien-chung | Thư viện dùng chung | Base HOSP | Hệ thống | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /he-thong/tu-van | Hội chẩn / Tư vấn | Base HOSP | Hệ thống | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-tu-van2741-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-tu-van2741-final-mobile.png | sau login |
| /login | Đăng nhập | Base HOSP | Khác | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-login-pre-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-login-pre-mobile.png | không cần đăng nhập — kiểm trước khi login |
| /phuc-hoi/doi-chieu-hang-muc | Đối chiếu hạng mục | Base HOSP | Phục hồi | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-doi-chieu-hang-muc2754-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-doi-chieu-hang-muc2754-final-mobile.png | sau login |
| /phuc-hoi/hang-muc-phi | Hạng mục phí phục hồi | Base HOSP | Phục hồi | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-hang-muc-phi2754-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-hang-muc-phi2754-final-mobile.png | sau login |
| /phuc-hoi/phan-loai-phi | Phân loại phí phục hồi | Base HOSP | Phục hồi | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-phan-loai-phi2748-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-phan-loai-phi2748-final-mobile.png | sau login |
| /san-pham/don-vi-san-pham | Đơn vị sản phẩm | Base HOSP | Sản phẩm | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-don-vi-san-pham2735-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-don-vi-san-pham2735-final-mobile.png | sau login |
| /san-pham/loai-san-pham | Loại sản phẩm | Base HOSP | Sản phẩm | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /san-pham/phuong-thuc-nhap-xuat | Phương thức nhập/xuất | Base HOSP | Sản phẩm | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/co-so-bao-hiem-y-te | Cơ sở dữ liệu BHYT | Base HOSP | Thanh toán | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-gzyb2705-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-gzyb2705-final-mobile.png | sau login |
| /thanh-toan/danh-muc-phan-loai-phi | Danh mục phân loại phí | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/du-lieu-bao-hiem-y-te | Dữ liệu BHYT | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/giuong-benh | Giường bệnh | Base HOSP | Thanh toán | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-giuong-benh-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-giuong-benh-final-mobile.png | sau login |
| /thanh-toan/hang-muc-phi | Hạng mục phí | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/khu-phong | Khu / Buồng bệnh | Base HOSP | Thanh toán | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-khu-phong2735-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-khu-phong2735-final-mobile.png | sau login |
| /thanh-toan/phan-loai-bao-hiem-nong-nghiep | Phân loại BH nông nghiệp | Base HOSP | Thanh toán | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-bh-nong-nghiep2735-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-bh-nong-nghiep2735-final-mobile.png | sau login |
| /thanh-toan/phan-loai-phi | Phân loại phí (cây) | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/phan-loai-phi-benh-an | Phân loại phí bệnh án | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/phong-benh | Phòng bệnh | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/quan-he-phan-loai-phi | Quan hệ loại phí | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/quan-he-uy-quyen-thuoc | Quan hệ ủy quyền thuốc | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/tan-suat-y-lenh | Tần suất y lệnh | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thanh-toan/uy-quyen-thuoc | Ủy quyền thuốc | Base HOSP | Thanh toán | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /thong-bao | Thông báo hệ thống | Base HOSP | Khác | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-thong-bao2730-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-thong-bao2730-final-mobile.png | sau login |
| /to-chuc | Quản lý tổ chức | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-orglookup2705-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-orglookup2705-final-mobile.png | sau login |
| /to-chuc/chuc-vu | Chức vụ | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-chuc-vu2722-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-chuc-vu2722-final-mobile.png | sau login |
| /to-chuc/du-an | Dự án / gói mẫu | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-du-an2698-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-du-an2698-final-mobile.png | sau login |
| /to-chuc/khoa-phong | Khoa / Phòng | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-khoa-phong2698-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-khoa-phong2698-final-mobile.png | sau login |
| /to-chuc/menu | Menu chức năng | Base HOSP | Tổ chức | chờ web-checker r157 | chờ web-checker r157 | sau login |
| /to-chuc/nguoi-dung | Người dùng hệ thống | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-nguoi-dung2698-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-nguoi-dung2698-final-mobile.png | sau login |
| /to-chuc/nguoi-dung/[account] | Chi tiết người dùng | Base HOSP | Tổ chức | chờ web-checker r157 | chờ web-checker r157 | route động — lấy mã thật từ trang danh sách cha, không bịa mã |
| /to-chuc/nhan-vien | Nhân viên | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-nhan-vien2698-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-nhan-vien2698-final-mobile.png | sau login |
| /to-chuc/nut-chuc-nang | Nút chức năng | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-nut-chuc-nang2730-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-nut-chuc-nang2730-final-mobile.png | sau login |
| /to-chuc/phan-quyen | Phân quyền vai trò | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-phan-quyen2698-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-phan-quyen2698-final-mobile.png | sau login |
| /to-chuc/to-hop | Tổ hợp (mẫu gộp) | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-to-hop2705-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-to-hop2705-final-mobile.png | sau login |
| /to-chuc/ung-dung | Ứng dụng hệ thống | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-ung-dung2698-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-ung-dung2698-final-mobile.png | sau login |
| /to-chuc/vai-tro | Vai trò | Base HOSP | Tổ chức | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-vai-tro-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-vai-tro-final-mobile.png | sau login |
| /tu-dien | Quản lý từ điển | Base HOSP | Từ điển | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-tu-dien-final-desktop.png | PASS r154 2026-12-27 BUILD_ID VZ31vwlTRUXf-H1pyTw_U next-tu-dien-final-mobile.png | sau login |
| /tu-dien/loai-tu-dien | Loại từ điển | Base HOSP | Từ điển | chờ web-checker r157 | chờ web-checker r157 | sau login |

## Cập nhật dot-2731 (review133 slice5, tĩnh — không tính lượt live)

PermissionTree aria-controls nhánh, StaffClient board
landmark/controls/focus-return, 3 Detail announcer thường trực
+ board region aria-busy (chi tiết a11y-responsive-matrix.md).
Đây là sửa tĩnh, **không** phải lượt kiểm live: registry dưới
vẫn 0/136 đã ghi nhận theo route, X-21 giữ PARTIAL tới khi
web-checker phủ 136/136 + Shell aside (parent) + screen-reader.

Tổng: 69 route, 138 lượt (69 desktop + 69 mobile) — 70/138
PASS-evidence r154 (35 route) + 68/138 chờ web-checker r157
(34 route: doi-mat-khau, cach-dung-thuoc, cua-so-phat-thuoc, dang-bao-che,
4 route động chi tiết, don-thuoc-dien-tu, don-vi-thuoc,
khoa-duoc + danh-sach-mo, phan-loai-thuoc,
phuong-thuc-nhap-xuat, thuoc, forbidden, gioi-thieu,
cau-hinh-toan-cuc, dang-ky-truy-cap, thu-vien-chung,
loai-san-pham, san-pham/phuong-thuc-nhap-xuat,
danh-muc-phan-loai-phi, du-lieu-bao-hiem-y-te, hang-muc-phi,
phan-loai-phi, phan-loai-phi-benh-an, phong-benh,
quan-he-phan-loai-phi, quan-he-uy-quyen-thuoc, tan-suat-y-lenh,
uy-quyen-thuoc, menu, loai-tu-dien). X-21 giữ PARTIAL tới khi
68 lượt còn lại PASS thật + Shell aside (parent) + screen-reader.
