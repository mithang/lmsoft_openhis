# Ma trận đối chiếu số dòng dữ liệu (data-counts) web-base-hosp — X-36

dot-2608 (review103, slice3), base V2.2 `5deb70b8d`. Residual X-36 trong
ma trận verify386: **chưa đối chiếu số dòng/mẫu từng danh mục live**;
org fallback thuộc X-08. File này là inventory + phân loại khả năng
đọc count + bằng chứng mẫu đã có + residual trung thực. **X-36 giữ
PARTIAL, không tự promote**; ma trận này không khai PASS toàn mục và
không thay live-check từng danh mục. Khóa bởi
`tests/unit/dot2608-basehosp-review103-data-counts-lock.test.ts`
(quét src thật: mọi listAction có dòng, mọi read action có mặt, số
đếm khớp, không khai PASS toàn mục).

## Quy trình + senior tự approve

Planning → Review → Development → Testing → Review (Publishing do
parent). Nghiên cứu app tương tự: đối chiếu dữ liệu danh mục
HIS/master-data và migration validation dùng 3 lớp — (1) tổng
`records` phía lưới, (2) count DB **cùng phạm vi tổ chức/bộ lọc**
(org-session, keyword rỗng, fixedParams, trạng thái hiệu lực),
(3) mẫu khóa bản ghi đầu/cuối trang. So `records` với count thô
toàn bảng là sai phương pháp: mẫu thật portal này User grid Tổng 9
vs `Sys_User`=10 và Role grid Tổng 8 vs `Sys_Role`=159 (r102) đều
lệch vì phạm vi org-session. Senior tự approve: inventory toàn bộ
read allowlist + từng chỗ gọi listAction, phân loại theo kind của
`src/lib/base-actions.ts`, chỉ ghi bằng chứng counts mẫu có thật
trong report web-check r86/r98–r102, residual ghi thẳng. Không
login, không DB, không sửa src trong slice này.

## Số đếm inventory (quét thật tại base)

| Hạng mục | Đếm |
| --- | ---: |
| Read allowlist `BASE_READ_ACTIONS` | 170 |
| — paged 58 / rows 54 / row 55 / any 3 | 58/54/55/3 |
| Chỗ gọi `listAction` trong src | 54 chỗ gọi |
| — action duy nhất | 47 action duy nhất (46 paged + `Project_TreeViewdata` rows) |
| Paged không qua listAction (client riêng) | 12 |
| Dòng grid chính trong ma trận (54 + 12) | 66 |

## Phân loại read-count được/không

| Lớp | Kind | Đọc count thế nào | Giới hạn |
| --- | --- | --- | --- |
| A1 | paged thường | `records` = tổng bản ghi do query phân trang gán (`{rows,total,page,records}`, base-api dot-2182/dot-2533 khóa bất biến); `rows.length` chỉ là dòng của trang (pageSize BaseCrud 20) | theo org-session + keyword + fixedParams + bộ lọc trang; lỗi tải (vd 502 vendor) BaseCrud đặt total=0 nên nhãn Tổng 0 không phân biệt rỗng thật với lỗi — phải đọc kèm banner lỗi/BFF status |
| A2 | paged tree-grid (`*GetTreeGridJson`) | backend trả mảng trần nguyên cây, `records` suy ra = số node trả về (base-api) | count node gồm cấp cha/con, không bằng count entity phẳng trong DB; đối chiếu phải đếm node cùng cây/phạm vi |
| B | rows | chỉ độ dài mảng trả về, không có `records` phân trang | nhiều action cần param cha/khóa/từ khóa (select/tree/lookup theo bản ghi đang chọn) nên không read-count độc lập toàn danh mục; tree rows đếm node lồng, không đếm entity |
| C | row | 1 object đơn (form/chi tiết/kiểm tra) | không có count danh mục — N/A |
| D | any | cây báo cáo/parser riêng (`ReportManagement_*`) | không total chuẩn — N/A cho data-counts |

## Bằng chứng counts mẫu đã có (web-check r86, r98–r102)

- **DB counts không đổi (bằng chứng không ghi, không phải đối
  chiếu lưới=DB):** r86 `Sys_User/Sys_Staff/Sys_Role` = `10,6,159`
  trước = sau, 0 POST ghi. r98 vector 11 bảng trước
  `10,6,159,8,214,219,93,5854,1925,11,4`
  (Sys_User,Sys_Staff,Sys_Role,Sys_UserRole,Sys_Report,
  Sys_ReportTemplate,Sys_OrganizeAuthorize,xt_sfxm,Sh_Ybfyxzbl,
  kf_sfxm,xt_kf_sfxmdz), counts sau **chưa đo** do VM reboot cắt
  idle. r99 không rebuild được (gate RAM) nên 0 login, không đo
  counts. r100/r101/r102 cùng vector
  `10,6,159,8,214,219,93,5854,1925,11,4` trước = sau,
  unchanged=True, 0 POST ghi DB, idle 12,01p PASS. Vector chỉ phủ
  11 bảng mẫu, không phủ từng danh mục của 66 dòng grid.
- **Lưới mẫu nhất quán:** r86 ung-dung Tổng 4, nguoi-dung Tổng 9
  (probe `User_GetGridJson` records=9, clean = spoof identity),
  rehab Tổng 0; r100 menu rows=52, to-hop rows=11, don-thuoc-dien-tu
  Tổng 0, thu-vien-chung tab Tần suất rows=25 + tab còn lại
  rows=1/Tổng rỗng; r101 ung-dung Tổng 4, menu rows=52,
  nut-chuc-nang rows=1 theo menu đầu; r102 ProductCrkfs rows=7,
  ProductType rows=27/Tổng 27, ProductUnit rows=20/Tổng 48,
  vai-tro Tổng 8, nguoi-dung Tổng 9, nhan-vien rows=16/'6 người'.
- **Tổng 0 do vendor DDL (không phải count):** Registor
  `xt_accessregistor` (r98/r100/r101), SysChargeClassification
  `xt_sffl` (r98/r101), Project `sys_kmglzb/sys_kmglmx` (r101) —
  BFF 502, lưới hiện Tổng 0 trung thực kèm lỗi, chưa đối chiếu
  được số dòng thật cho tới khi có DDL vendor.
- **Chưa quan sát được nhãn tổng:** AntibioticType master-detail
  lưới cấp 1 rỗng, không pager text (r86) — counts họ này chưa có
  bằng chứng nhãn tổng.

## Ma trận grid chính — 54 chỗ gọi listAction

Mỗi dòng = 1 chỗ gọi thật (cùng action ở nhiều trang/tab là nhiều
dòng vì bộ lọc/fixedParams khác nhau). Cột bằng chứng chỉ ghi mẫu
live đã có trong r86/r98–r102; 'chưa có mẫu' nghĩa là chưa đối
chiếu live danh mục đó, không suy diễn từ danh mục khác.

| # | Action | Chỗ gọi (file) | Lớp read-count | Bằng chứng mẫu / ghi chú |
| ---: | --- | --- | --- | --- |
| 1 | `Application_GetGridJson` | `src/app/to-chuc/ung-dung/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: Tổng 4, trang 1/1 (r86, r101) |
| 2 | `ChargeCategory_GetTreeGridJson` | `src/app/thanh-toan/phan-loai-phi/page.tsx` | A2 paged tree-grid — records = node trả về | mẫu live: tab thư viện chung thuộc nhóm rows=1/Tổng rỗng (r100, không tách từng tab); tab thư viện libraryScope='common' orgScope='*' khác trang phan-loai-phi org-session; tree-grid: mảng trần, records suy ra = số node trả về (base-api), gồm cấp cha/con |
| 3 | `ChargeCategory_GetTreeGridJson` | `src/components/CommonLibraryTabs.tsx` | A2 paged tree-grid — records = node trả về | mẫu live: tab thư viện chung thuộc nhóm rows=1/Tổng rỗng (r100, không tách từng tab); tab thư viện libraryScope='common' orgScope='*' khác trang phan-loai-phi org-session; tree-grid: mảng trần, records suy ra = số node trả về (base-api), gồm cấp cha/con |
| 4 | `CommonLibrary_GetGridJson` | `src/app/he-thong/thu-vien-chung/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: tab Thuốc cơ bản Tổng 0 (r98); các tab còn lại rows=1/Tổng rỗng demo (r100, không tách từng tab); tab thư viện chung đọc OrganizeId='*' (yp không fixedParams, hc dlCode='18') — count phạm vi thư viện chung, khác org-session trang riêng |
| 5 | `CommonLibrary_GetGridJson` | `src/components/CommonLibraryTabs.tsx` | A1 paged — records đọc trực tiếp | mẫu live: tab Thuốc cơ bản Tổng 0 (r98); các tab còn lại rows=1/Tổng rỗng demo (r100, không tách từng tab); tab thư viện chung đọc OrganizeId='*' (yp không fixedParams, hc dlCode='18') — count phạm vi thư viện chung, khác org-session trang riêng |
| 6 | `Department_GetTreeGridJson` | `src/app/to-chuc/khoa-phong/page.tsx` | A2 paged tree-grid — records = node trả về | chưa có mẫu counts live trong r86/r98–r102; tree-grid: mảng trần, records suy ra = số node trả về, gồm cấp cha/con |
| 7 | `Duty_GetGridJson` | `src/app/to-chuc/chuc-vu/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 8 | `ItemsData_GetGridJson` | `src/components/ItemsDataByType.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102; fixedParams itemId=loại đang chọn — count theo loại cha, không phải tổng toàn ItemsData |
| 9 | `ItemsType_GetTreeGridJson` | `src/app/tu-dien/loai-tu-dien/page.tsx` | A2 paged tree-grid — records = node trả về | chưa có mẫu counts live trong r86/r98–r102; tree-grid: mảng trần, records suy ra = số node trả về, gồm cấp cha/con |
| 10 | `MedicineSupplier_GetGridJson` | `src/app/du-lieu-co-ban/nha-cung-cap-thuoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 11 | `Module_GetTreeGridJson` | `src/app/to-chuc/menu/page.tsx` | A2 paged tree-grid — records = node trả về | mẫu live: menu rows=52, 15 cột (r100, r101) — số node cây hiển thị, chưa đối chiếu count entity; tree-grid: mảng trần, records suy ra = số node trả về, gồm cấp cha/con |
| 12 | `Organize_GetTreeGridJson` | `src/app/to-chuc/page.tsx` | A2 paged tree-grid — records = node trả về | chưa có mẫu counts live trong r86/r98–r102; tree-grid: mảng trần, records suy ra = số node trả về, gồm cấp cha/con |
| 13 | `PharmacyDepartment_GetGridJson` | `src/app/du-lieu-co-ban/khoa-duoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 14 | `PharmacyDepartment_GetOpenMedicineGridJson` | `src/app/du-lieu-co-ban/khoa-duoc/danh-sach-mo/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 15 | `PharmacyWindow_GetWindowsInformation` | `src/app/du-lieu-co-ban/cua-so-phat-thuoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 16 | `ProductCrkfs_GetCrkfsGridJson` | `src/app/san-pham/phuong-thuc-nhap-xuat/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: rows=7 (r102) |
| 17 | `ProductType_GetTypeGridJson` | `src/app/san-pham/loai-san-pham/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: rows=27/Tổng 27 (r102) |
| 18 | `ProductUnit_GetUnitGridJson` | `src/app/san-pham/don-vi-san-pham/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: rows=20/Tổng 48 (r102) — rows trang (pageSize 20) khác records, đúng paged |
| 19 | `Project_TreeViewdata` | `src/app/to-chuc/du-an/page.tsx` | B rows — chỉ độ dài mảng | mẫu live: lưới Tổng 0 + 502 vendor sys_kmglzb/sys_kmglmx (r101) — Tổng 0 là trạng thái lỗi, không phải count DB; kind rows (cây dự án), không có records phân trang; count = số node trả về |
| 20 | `Registor_GetRegistorList` | `src/app/he-thong/dang-ky-truy-cap/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: lưới Tổng 0 nhưng BFF 502 vendor xt_accessregistor vắng demo DB (r98, r100, r101) — Tổng 0 là trạng thái lỗi, không phải count DB |
| 21 | `RehabChargeClassification_GetRehabChargeClassificationList` | `src/app/phuc-hoi/phan-loai-phi/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 22 | `RehabChargeItemComparison_GetRehabChargeItemComparisonList` | `src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 23 | `RehabChargeItem_GetRehabChargeItemList` | `src/app/phuc-hoi/hang-muc-phi/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: Tổng 0, trang 1/1 (r86, r98; lọc tổ chức, Sửa preload chưa chứng) |
| 24 | `Staff_GetGridJson` | `src/app/to-chuc/nhan-vien/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: nhan-vien rows=16, '6 người' khớp Sys_Staff=6 trong vector DB (r102); trang đa lưới, chưa tách records từng action |
| 25 | `SysAgriInsuranceChargeCategory_GetGridJson` | `src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 26 | `SysChargeCategoryTypeRelation_GetGridJson` | `src/app/thanh-toan/quan-he-phan-loai-phi/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 27 | `SysChargeClassification_GetTreeGridJson` | `src/app/thanh-toan/danh-muc-phan-loai-phi/page.tsx` | A2 paged tree-grid — records = node trả về | mẫu live: lưới Tổng 0 + 502 vendor xt_sffl (r98 BFF 502, r101) — Tổng 0 là trạng thái lỗi, không phải count DB; tree-grid: mảng trần, records suy ra = số node trả về, gồm cấp cha/con |
| 28 | `SysChargeItem_GetGridJson` | `src/app/du-lieu-co-ban/danh-muc-thu-phi/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: tab thư viện chung thuộc nhóm rows=1/Tổng rỗng (r100, không tách từng tab); trang riêng chưa mẫu counts; 4 chỗ gọi (thu phí/vật tư/hạng mục org-session + tab thư viện libraryScope='common' orgScope='*') — count từng chỗ theo phạm vi riêng, không gộp một số |
| 29 | `SysChargeItem_GetGridJson` | `src/app/du-lieu-co-ban/vat-tu/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: tab thư viện chung thuộc nhóm rows=1/Tổng rỗng (r100, không tách từng tab); trang riêng chưa mẫu counts; 4 chỗ gọi (thu phí/vật tư/hạng mục org-session + tab thư viện libraryScope='common' orgScope='*') — count từng chỗ theo phạm vi riêng, không gộp một số |
| 30 | `SysChargeItem_GetGridJson` | `src/app/thanh-toan/hang-muc-phi/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: tab thư viện chung thuộc nhóm rows=1/Tổng rỗng (r100, không tách từng tab); trang riêng chưa mẫu counts; 4 chỗ gọi (thu phí/vật tư/hạng mục org-session + tab thư viện libraryScope='common' orgScope='*') — count từng chỗ theo phạm vi riêng, không gộp một số |
| 31 | `SysChargeItem_GetGridJson` | `src/components/CommonLibraryTabs.tsx` | A1 paged — records đọc trực tiếp | mẫu live: tab thư viện chung thuộc nhóm rows=1/Tổng rỗng (r100, không tách từng tab); trang riêng chưa mẫu counts; 4 chỗ gọi (thu phí/vật tư/hạng mục org-session + tab thư viện libraryScope='common' orgScope='*') — count từng chỗ theo phạm vi riêng, không gộp một số |
| 32 | `SysDiagnosis_GetGridJson` | `src/app/du-lieu-co-ban/chan-doan/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 33 | `SysDiagnosis_SurgeryGetGridJson` | `src/app/du-lieu-co-ban/chan-doan/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 34 | `SysGlobalConfig_GetGridJson` | `src/app/he-thong/cau-hinh-toan-cuc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 35 | `SysMedicalOrderFrequency_GetGridJson` | `src/app/thanh-toan/tan-suat-y-lenh/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: tab Tần suất y lệnh rows=25 (r100); tab thư viện chung fixedParams libraryScope='common' (orgScope='*'); trang riêng org-session — hai count không so trực tiếp |
| 36 | `SysMedicalOrderFrequency_GetGridJson` | `src/components/CommonLibraryTabs.tsx` | A1 paged — records đọc trực tiếp | mẫu live: tab Tần suất y lệnh rows=25 (r100); tab thư viện chung fixedParams libraryScope='common' (orgScope='*'); trang riêng org-session — hai count không so trực tiếp |
| 37 | `SysMedicalRecordChargeCategory_GetGridJson` | `src/app/thanh-toan/phan-loai-phi-benh-an/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 38 | `SysMedicineAuthorityRelation_GetGridJson` | `src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 39 | `SysMedicineAuthority_GetGridJson` | `src/app/thanh-toan/uy-quyen-thuoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 40 | `SysMedicineClassification_GetGridJson` | `src/app/du-lieu-co-ban/phan-loai-thuoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 41 | `SysMedicineElectronicPrescription_GetGridJson` | `src/app/du-lieu-co-ban/don-thuoc-dien-tu/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: Tổng 0, 19 cột (r100) |
| 42 | `SysMedicineFormulation_GetGridJson` | `src/app/du-lieu-co-ban/dang-bao-che/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 43 | `SysMedicineStorageIOMode_GetGridJson` | `src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 44 | `SysMedicineUnit_GetGridJson` | `src/app/du-lieu-co-ban/don-vi-thuoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 45 | `SysMedicineUsage_GetGridJson` | `src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 46 | `SysMedicine_GetGridJson` | `src/app/du-lieu-co-ban/danh-muc-thuoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102; 2 chỗ gọi (danh-muc-thuoc/thuoc) — đối chiếu từng trang riêng |
| 47 | `SysMedicine_GetGridJson` | `src/app/du-lieu-co-ban/thuoc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102; 2 chỗ gọi (danh-muc-thuoc/thuoc) — đối chiếu từng trang riêng |
| 48 | `SysNation_GetGridJson` | `src/app/du-lieu-co-ban/dan-toc/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 49 | `SysNationality_GetGridJson` | `src/app/du-lieu-co-ban/quoc-tich/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 50 | `SysTCMSyndrome_GetGridJson` | `src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 51 | `SysWardBed_GetGridJson` | `src/app/thanh-toan/giuong-benh/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 52 | `SysWardRoom_GetGridJson` | `src/app/thanh-toan/phong-benh/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |
| 53 | `User_GetGridJson` | `src/app/to-chuc/nguoi-dung/page.tsx` | A1 paged — records đọc trực tiếp | mẫu live: Tổng 9, trang 1/1, probe records=9 clean=spoof (r86); Tổng 9 (r102); DB Sys_User=10 — lệch phạm vi org-session, chưa đối chiếu DB cùng lọc |
| 54 | `Ward_GetGridJson` | `src/app/thanh-toan/khu-phong/page.tsx` | A1 paged — records đọc trực tiếp | chưa có mẫu counts live trong r86/r98–r102 |

## Ma trận grid chính — 12 paged không qua listAction (client riêng)

| # | Action | Caller chính | Lớp read-count | Bằng chứng mẫu / ghi chú |
| ---: | --- | --- | --- | --- |
| 1 | `AntibioticType_SelectGridList` | `src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx` | A1 paged — records đọc trực tiếp | mẫu live: lưới cấp 1 rỗng 'Chưa có phân loại cấp 1', không nhãn tổng pager (r86, r98, r100) — counts chưa quan sát được nhãn tổng; master-detail cấp 1/cấp 2 |
| 2 | `Combination_GetClxxList` | `src/app/to-chuc/to-hop/combination-config.ts` | A1 paged — records đọc trực tiếp | tab đối chiếu; lưới BHYT trần top-200 như gốc (CombinationClient) nên count bị trần, không phải tổng danh mục BHYT; mẫu to-hop rows=11 (r100), tab danh mục Tổng 0 (r102) — chưa tách từng action |
| 3 | `Combination_GetMldzxxList` | `src/app/to-chuc/to-hop/combination-config.ts` | A1 paged — records đọc trực tiếp | tab đối chiếu; lưới BHYT trần top-200 như gốc (CombinationClient) nên count bị trần, không phải tổng danh mục BHYT; mẫu to-hop rows=11 (r100), tab danh mục Tổng 0 (r102) — chưa tách từng action |
| 4 | `Combination_GetXmxxList` | `src/app/to-chuc/to-hop/combination-config.ts` | A1 paged — records đọc trực tiếp | tab đối chiếu; lưới BHYT trần top-200 như gốc (CombinationClient) nên count bị trần, không phải tổng danh mục BHYT; mẫu to-hop rows=11 (r100), tab danh mục Tổng 0 (r102) — chưa tách từng action |
| 5 | `Combination_GetYbclxxList` | `src/app/to-chuc/to-hop/combination-config.ts` | A1 paged — records đọc trực tiếp | tab đối chiếu; lưới BHYT trần top-200 như gốc (CombinationClient) nên count bị trần, không phải tổng danh mục BHYT; mẫu to-hop rows=11 (r100), tab danh mục Tổng 0 (r102) — chưa tách từng action |
| 6 | `Combination_GetYbxmxxList` | `src/app/to-chuc/to-hop/combination-config.ts` | A1 paged — records đọc trực tiếp | tab đối chiếu; lưới BHYT trần top-200 như gốc (CombinationClient) nên count bị trần, không phải tổng danh mục BHYT; mẫu to-hop rows=11 (r100), tab danh mục Tổng 0 (r102) — chưa tách từng action |
| 7 | `Combination_GetYpxxList` | `src/app/to-chuc/to-hop/combination-config.ts` | A1 paged — records đọc trực tiếp | tab đối chiếu; lưới BHYT trần top-200 như gốc (CombinationClient) nên count bị trần, không phải tổng danh mục BHYT; mẫu to-hop rows=11 (r100), tab danh mục Tổng 0 (r102) — chưa tách từng action |
| 8 | `Combination_GetYpypxxList` | `src/app/to-chuc/to-hop/combination-config.ts` | A1 paged — records đọc trực tiếp | tab đối chiếu; lưới BHYT trần top-200 như gốc (CombinationClient) nên count bị trần, không phải tổng danh mục BHYT; mẫu to-hop rows=11 (r100), tab danh mục Tổng 0 (r102) — chưa tách từng action |
| 9 | `GzybBaseInfo_CatalogueData` | `src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx` | A1 paged — records đọc trực tiếp | catalogue BHYT theo loại đang chọn; chưa mẫu counts r86/r98–r102 |
| 10 | `ModuleButton_GetGridJson` | `src/app/to-chuc/nut-chuc-nang/module-button.ts` | A1 paged — records đọc trực tiếp | mẫu live: chọn menu đầu rows=1, opts=47 (r101) — count theo menu cha đã chọn, không phải tổng toàn danh mục; theo menu cha đã chọn |
| 11 | `Organize_GetGridJson` | `src/app/to-chuc/OrganizeLookup.tsx` | A1 paged — records đọc trực tiếp | lookup tổ chức, phân trang trong hộp chọn |
| 12 | `Role_GetGridJson` | `src/app/to-chuc/vai-tro/RoleClient.tsx` | A1 paged — records đọc trực tiếp | mẫu live: Tổng 8 vai trò, trang 1/1 (r102); DB Sys_Role=159 — lệch phạm vi org-session, chưa đối chiếu DB cùng lọc; client riêng vai trò (+ PermissionTreeClient) |

## Phụ lục B — rows 54: chỉ độ dài mảng, không records phân trang

Select/tree/lookup/chi tiết theo param cha — count độc lập toàn
danh mục không đọc được từ các action này; đối chiếu mẫu chỉ làm
được theo đúng param đã chọn (vd cây quyền theo vai trò, options
theo loại cha) và phải ghi param kèm số.

| Action | Action | Lớp |
| --- | --- | --- |
| `AntibioticType_GetSelectJson` | `ChargeCategory_GetTreeSelectJson` | B |
| `CommonLibrary_GetPcSelectJson` | `Consult_GetConsultListByDept` | B |
| `Consult_GetDeptList` | `Consult_GetExpertListByDept` | B |
| `Department_GetTreeSelectJson` | `Department_GetWardInfo` | B |
| `Duty_GetDutyList` | `ItemsData_GetSelectJson` | B |
| `ItemsType_GetTreeJson` | `ItemsType_GetTreeSelectJson` | B |
| `Module_GetTreeSelectJson` | `Organize_GetAuthOrganizeList` | B |
| `Organize_GetChildTreeSelectJson` | `Organize_GetTreeSelectJson` | B |
| `PharmacyWindow_PharmacyDepartmentList` | `ProductType_GetPatientTreeSelectJson` | B |
| `ProductUnit_GetProductUnitSelectJson` | `Project_GetMlByKmdm` | B |
| `Project_GetProjectMx` | `Project_GetSjdm` | B |
| `Project_GetXmandYp` | `Project_TreeViewdata` | B |
| `RehabChargeItemComparison_GetHisBindSelect` | `RehabChargeItemComparison_GetRehabBindSelect` | B |
| `RehabChargeItem_GetsfflBindSelect` | `RoleAuthorize_GetPermissionTree` | B |
| `Role_GetRoleList` | `Staff_GetConsultInfo` | B |
| `Staff_GetStaffSelecotrTree` | `Staff_GetWardInfo` | B |
| `SysAgriInsuranceChargeCategory_GetListSelectJson` | `SysChargeClassification_GetTreeSelectJson` | B |
| `SysChargeItem_GetYbbxblData` | `SysMedicalRecordChargeCategory_GetListSelectJson` | B |
| `SysMedicineAuthorityRelation_GetAuthorityList` | `SysMedicineAuthorityRelation_GetGridQx` | B |
| `SysMedicineClassification_GetListSelectJson` | `SysMedicineFormulation_GetDosageTree` | B |
| `SysMedicineFormulation_GetListSelectJson` | `SysMedicineUnit_GetListSelectJson` | B |
| `SysMedicine_GetAllYfbm` | `SysMedicine_GetEmpowermentPharmacyDepartment` | B |
| `SysMedicine_GetFloatingYPXNHXXJson` | `SysMedicine_GetFloatingYPXXJson` | B |
| `SysMedicine_GetPcSelectJson` | `SysMedicine_GetUsageFloat` | B |
| `SysMedicine_GetYbName` | `SysWardBed_GetWardBindSelect` | B |
| `SysWardRoom_GetWardRoomValidSelect` | `User_GetPharmacyTree` | B |
| `User_GetSysUserSelectorTree` | `Ward_Selectzccx` | B |

## Phụ lục C — row 55: object đơn, N/A count danh mục

| Action | Action | Lớp |
| --- | --- | --- |
| `AntibioticType_GetById` | `Application_GetFormJson` | C |
| `ChargeCategory_GetFormJson` | `CommonLibrary_GetFormJson` | C |
| `Consult_InitConsultInfo` | `Department_GetFormJson` | C |
| `Duty_GetFormJson` | `GzybBaseInfo_GetGzybItemCode_MaxLsh` | C |
| `GzybBaseInfo_GetVer` | `ItemsData_GetFormJson` | C |
| `ItemsType_GetFormJson` | `MedicineSupplier_GetFormJson` | C |
| `ModuleButton_GetFormJson` | `Module_GetFormJson` | C |
| `Organize_GetFormJson` | `PharmacyDepartment_GetFormJson` | C |
| `PharmacyDepartment_GetOpenMedicineFormJson` | `PharmacyWindow_GetFormJson` | C |
| `ProductCrkfs_GetFormJson` | `ProductType_GetFormJson` | C |
| `ProductUnit_GetFormJson` | `Registor_GetRegistorForm` | C |
| `RehabChargeClassification_GetFormJson` | `RehabChargeItemComparison_GetFormJson` | C |
| `RehabChargeItem_GetFormJson` | `Role_GetFormJson` | C |
| `Staff_CheckEamil` | `Staff_GetFormJson` | C |
| `Staff_GetFormPicture` | `SysAgriInsuranceChargeCategory_GetFormJson` | C |
| `SysChargeCategoryTypeRelation_GetFormJson` | `SysChargeClassification_GetFormJson` | C |
| `SysChargeItem_GetFormJson` | `SysDiagnosis_GetFormJson` | C |
| `SysDiagnosis_SurgeryUpGetGridJson` | `SysGlobalConfig_GetFormJson` | C |
| `SysMedicalOrderFrequency_GetFormJson` | `SysMedicalRecordChargeCategory_GetFormJson` | C |
| `SysMedicineAuthorityRelation_GetFormJson` | `SysMedicineAuthority_GetFormJson` | C |
| `SysMedicineClassification_GetFormJson` | `SysMedicineFormulation_GetFormJson` | C |
| `SysMedicineStorageIOMode_GetFormJson` | `SysMedicineUnit_GetFormJson` | C |
| `SysMedicineUsage_GetFormJson` | `SysMedicine_GetFormJson` | C |
| `SysMedicine_GetItemDetailsByCode` | `SysMedicine_GetKssById` | C |
| `SysNation_GetFormJson` | `SysNationality_GetFormJson` | C |
| `SysTCMSyndrome_GetFormJson` | `SysWardBed_GetFormJson` | C |
| `SysWardRoom_GetFormJson` | `User_GetFormJson` | C |
| `Ward_GetFormJson` | — | C |

## Phụ lục D — any 3: cây báo cáo/parser riêng, N/A total chuẩn

| Action | Action | Lớp |
| --- | --- | --- |
| `ReportManagement_GetReportMXData` | `ReportManagement_GetReportMXTree` | D |
| `ReportManagement_GetReportTree` | — | D |

## Residual trung thực (X-36 giữ PARTIAL)

1. **Chưa đối chiếu số dòng/mẫu từng danh mục live:** 66 dòng grid
   chính mới có bằng chứng mẫu một phần (bảng trên); phần lớn danh
   mục chưa có mẫu counts live trong r86/r98–r102 và chưa từng so
   `records` với count DB cùng phạm vi. Đây là residual gốc của
   X-36, slice này chỉ lập inventory/phân loại/khóa test.
2. **Phạm vi org-session:** mọi grid đọc theo tổ chức của phiên
   đăng nhập (BFF ép identity, client không khai OrganizeId);
   count DB đối chiếu phải lọc đúng tổ chức + trạng thái như
   backend, không dùng count thô toàn bảng (User 9 vs 10, Role 8
   vs 159). Org fallback/đổi tổ chức thuộc X-08, chưa chứng minh
   counts ở tổ chức khác.
3. **Bộ lọc từng chỗ gọi:** keyword, searchFields, fixedParams
   (libraryScope orgScope='*'/dlCode='18'/itemId) và param cha (ModuleButton theo
   menu, ItemsData theo loại) làm count từng dòng khác nhau; mẫu
   live phải ghi keyword rỗng + fixedParams + param cha kèm số.
4. **Vendor DDL:** Registor/SysChargeClassification/Project hiện
   Tổng 0 do 502 — chưa đối chiếu được cho tới khi có bảng vendor;
   không tính Tổng 0 này là bằng chứng danh mục rỗng.
5. **Trần/top-N và cây:** lưới BHYT Combination trần top-200 như
   gốc, tree-grid đếm node gồm cha/con — hai loại số này không so
   trực tiếp với count entity phẳng.
6. **DB counts mẫu hẹp:** vector 11 bảng không đổi r100–r102 chỉ
   chứng minh không ghi trong web-check, không chứng minh
   lưới = DB cho từng danh mục.

## Quy trình đối chiếu live đề xuất cho web-checker (vòng sau)

Một login, 0 POST ghi: duyệt từng dòng grid chính với keyword
rỗng, ghi `records` + rows trang 1 + khóa mẫu đầu/cuối + BFF
status; SQL read-only count cùng tổ chức phiên/bộ lọc/fixedParams
cho bảng gốc tương ứng; lệch số phải giải thích bằng phạm vi
(org/zt/bộ lọc/trần top-200/node cây/vendor 502) hoặc ghi defect.
DB counts vector trước/sau + Locked trước/sau như r100–r102.
Chỉ khi đủ 66 dòng (trừ vendor/blocked ghi rõ) mới xét promote
X-36 — quyết định thuộc parent/controller, worker không tự
promote.

## Cập nhật dot-2644 (review115, X-36 phần code tự làm được)

Defect code đã sửa: trước đây lỗi tải (vd 502 vendor), trạng thái
đầu và đang tải đều hiện "Tổng 0 bản ghi — trang 1/1" như danh mục
rỗng đã xác nhận ở BaseCrudClient (54 chỗ gọi listAction),
RoleClient, GzybCatalogueClient và CombinationClient; dòng rỗng
"Chưa có dữ liệu." cũng hiện khi lỗi. Nay total/records/sysTotal
là `number | null` (null = chưa biết), nhãn dùng chung
`pagedCountLabel` (`src/lib/pagination.ts`) hiện
"Chưa xác định tổng số bản ghi — trang 1/—", dòng rỗng khi lỗi ghi rõ chưa xác
định được danh mục có rỗng hay không; rỗng thật records=0 giữ
nguyên "Tổng 0". Khóa bởi
`tests/unit/dot2644-basehosp-review115-x36-data-counts.test.ts`.

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, danh mục 0 dòng demo không
chứng minh được dữ liệu thật, vendor DDL (Registor/
SysChargeClassification/Project) vẫn chặn đối chiếu thật; phần
live thuộc web-checker/parent sau merge + rebuild, worker không
login/DB ghi và không tự promote.

## Cập nhật dot-2645 (review116, X-36 audit count/total mọi họ lưới)

Audit tại base V2.2 `2218824a6` (Planning → Review → Development
→ Testing → Review; nghiên cứu app tương tự jqGrid treeGrid/
DataTables + mẫu CatalogClient safePage cùng portal; senior tự
approve thiết kế dưới đây, ghi tại đây và trong lock test):

- **Họ A1 paged thật** (API `Paged()`/`Page()`, vd ProductUnit
  rows=20/records=48 r102, Combination hệ thống, Gzyb): `records`
  là tổng bản ghi, `total` là tổng trang — ceil(records/pageSize)
  đúng, giữ nguyên.
- **Họ A1 full-list + A2 tree-grid** (API trả mảng trần nguyên
  danh sách/cây, bỏ qua page/rows: `GetTreeGridJson` Module/
  Department/Organize/ChargeCategory/ItemsType/
  SysChargeClassification — view gốc treeGrid không pager server;
  `GetList` trần vd Application/Duty/SysMedicineUnit/ProductType;
  `Project_TreeViewdata` kind rows): BFF biến mảng trần thành
  `{rows,total:len,page:1,records:len}`. **Defect đã sửa:** trước
  đây BaseCrudClient (54 chỗ gọi listAction) luôn suy
  `totalPages=ceil(total/20)` nên lưới hiện hết len dòng vẫn bịa
  nhãn trang 1/ceil(len/20) — menu 52 node (r100/r101) hiện
  trang 1/3, ProductType 27 dòng (r102) hiện trang 1/2 — và nút
  Trang sau tải lại đúng nguyên danh sách/cây đó ở "trang 2" giả.
  Nay `gridTotalPages` nhận diện nguyên danh sách
  (mảng trần hoặc total=records=rows.length) là **trang 1/1**,
  paged thật dùng total trang server khi nhất quán
  ceil(records/pageSize đã xin), total trang hỏng/lệch suy lại
  từ records không tin số bịa.
- **Trang vượt cuối:** tải lại trang hiện tại sau xóa dòng cuối
  trang cuối/dữ liệu thu hẹp trước đây hiện nhãn không thể có
  "Tổng N — trang 2/1" + "Chưa có dữ liệu." như danh mục rỗng.
  Nay `clampedGridPage` kẹp về trang cuối thật và tải lại trang
  đó; dòng rỗng khi tổng > 0 ghi rõ trang này không còn dữ liệu,
  danh mục vẫn còn bản ghi ở trang trước. Rỗng thật records=0
  giữ "Tổng 0 — trang 1/1".
- **Họ client riêng (12 paged không qua listAction):** Role đã
  dùng total trang server (dot-2472), Combination/Gzyb là Paged
  thật nên ceil đúng, OrganizeLookup hiện `grid.total` server,
  AntibioticType không nhãn tổng pager — không thấy count giả
  cùng họ; kẹp trang vượt cuối ở các client này ngoài path slice
  này, ghi residual cho vòng sau nếu web-check thấy.
- **Org-scope:** BaseCrudClient không tự khai `OrganizeId` trong
  params lưới (fixedParams chỉ itemId/libraryScope/dlCode='18');
  count theo tổ chức phiên do BFF ép, thư viện chung
  libraryScope='common' là phạm vi '*' có chủ đích — không lệch
  org-scope phía client. Fallback `records ?? total` trong
  normalizeRows không tới được qua BFF (BasePagedSchema luôn có
  records) và đang được lock test cũ khóa, giữ nguyên.
- Khóa bởi `tests/unit/dot2645-basehosp-review116-x36-counts.test.ts`
  (FAIL-on-base 5/5 trước sửa).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, danh mục 0 dòng demo không
chứng minh được dữ liệu thật, vendor DDL (Registor/
SysChargeClassification/Project) vẫn chặn đối chiếu thật; nhãn
trang 1/1 full-list/tree cần web-checker xác nhận live sau merge
+ rebuild (menu/ProductType), worker không login/DB ghi và không
tự promote.

## Cập nhật dot-2648 (review117, X-36 nhãn đếm/trang còn lại)

Audit tại base V2.2 `d6356525c` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid server-side + mẫu
CatalogClient safePage/BaseCrud clampedGridPage dot-2645; senior tự
approve, ghi tại đây và trong lock test):

- **Gzyb (nhãn chưa exercised live r116):** `onSearch`/`onPage`
  không xóa `records` cũ khi bắt đầu tải như Role/Combination
  (dot-2644) nên nhãn giữ tổng lọc/trang trước suốt lúc tải. Nay
  `setRecords(null)` khi tìm/chuyển trang (nhãn "Chưa xác định"
  tới khi có kết quả; lỗi giữ null, rỗng thật giữ Tổng 0).
- **Kẹp trang vượt cuối họ client riêng** (residual dot-2645):
  Role (xóa dòng cuối trang cuối rồi `load(page)`), Gzyb,
  Combination, OrganizeLookup trước đây hiện nhãn không thể có
  "trang 2/1" + lưới rỗng giả khi dữ liệu thu hẹp. Nay helper dùng
  chung `clampedPagedPage` (`src/lib/pagination.ts`) kẹp về trang
  cuối thật và tải lại trang đó (trang giảm nghiêm ngặt, vòng lặp
  kết thúc); records=0 kẹp về 1/1 giữ rỗng thật.
- **OrganizeLookup:** giữ grid cũ khi tìm/chuyển trang/tải lại nên
  nhãn "Trang p/tổng — N bản ghi" của lọc cũ hiện suốt lúc tải lọc
  mới. Nay xóa grid khi bắt đầu tải (không nhãn đếm tới khi có
  kết quả; lỗi vẫn không nhãn giả).
- **Họ đã đúng, không sửa:** full-list CatalogClient `safePage` +
  pager chỉ hiện khi >1 trang (nhãn 1 trang không bịa), Orgs/
  SystemApps/DutyDoctors count `filtered/rows` sau guard
  loading/error state null, Users/Staff `rows=null` → màn
  loading/error trước nhãn tổng, SysDictionary branch
  loading/error trước nhãn, họ search Medicine/Charge/Material/
  Supplier nhãn chỉ khi rows đã tải >0, AntibioticType không nhãn
  tổng pager, BaseCrud full-list/tree nhãn 1/1 (dot-2645).
- Khóa bởi `tests/unit/dot2648-basehosp-review117-x36-labels.test.ts`
  (FAIL-on-base 4/5 trước sửa; test audit họ đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, nhãn Gzyb + full-list/tree
1/1 cần web-checker xác nhận live sau merge + rebuild (chọn danh
mục Gzyb thật, menu/ProductType 1/1, tìm ZZ rỗng thật Tổng 0,
502 chưa xác định), vendor DDL vẫn chặn; worker không login/DB
ghi và không tự promote.

## Cập nhật dot-2651 (review118, X-36 nhãn đếm/trang còn lại)

Audit tại base V2.2 `c42a4d28b` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid server-side + mẫu
clampedPagedPage dot-2648; senior tự approve, ghi tại đây và trong
lock test):

- **MedicineBhytClient 3 panel tra cứu BHYT:** tra từ khóa mới
  không xóa kết quả cũ nên nhãn "{n} dòng" + bảng của từ khóa
  trước hiện suốt lúc tra và còn nguyên cạnh lỗi khi tra mới thất
  bại. Nay xóa result trước khi tra (như Gzyb/OrganizeLookup
  dot-2648); panel nông thôn mới thêm ghi chú cắt hiển thị
  RENDER_CAP=100 như panel thuốc BHYT.
- **UserRelations/StaffRelations:** tìm từ khóa/cơ sở mới giữ nhãn
  "Danh sách hiện X/records" của lọc cũ suốt lúc tải. Nay ẩn nhãn
  đếm + hiện trạng thái đang tải trong lúc tìm (giữ list cũ để
  không mất lựa chọn/panel quan hệ; lỗi vẫn xóa list).
- **DiagnoseLookup/SysDictionary/UsersClient:** dữ liệu thu hẹp
  khi ở trang cuối hiện nhãn "trang 2/1" + rỗng giả. Nay kẹp về
  trang cuối thật bằng `clampedPagedPage` + tải lại; pager
  Diagnose disabled trong lúc tải.
- **Họ đã đúng, không sửa:** ProductUnit/WardHead/Agri select
  reload cùng danh sách (nhãn khớp dòng hiện, WardHead ghi vai đã
  nạp, lỗi xóa list), PermissionTree/ApplicationOrganizeAuth nhãn
  X/total sau nạp 1 lần, NoticeCenter count sau guard res, search
  Medicine/Charge/Material/Supplier fail-closed trang vượt cuối,
  Catalog/home safePage, BaseCrud qx nhãn trang hiện tại.
- Khóa bởi `tests/unit/dot2651-basehosp-review118-x36-labels.test.ts`
  (FAIL-on-base 3/4 trước sửa; test audit họ đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, vendor DDL vẫn chặn; nhãn
mới cần web-checker xác nhận live sau merge + rebuild (write-free);
worker không login/DB ghi và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2654 (review119, X-36 nhãn đếm/trang còn lại)

Audit tại base V2.2 `fe914b8a5` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid server-side + mẫu
clampedPagedPage dot-2648/2651; senior tự approve, ghi tại đây và
trong lock test):

- **4 lưới tra cứu ChargeItem/Material/Supplier/MedicineSearch:**
  họ paged server-side duy nhất chưa kẹp trang vượt cuối.
  pageState (dot-2217/2219) fail-closed payload lệch invariant
  nhưng chấp nhận hợp lệ rows=[] + total>0 + page>totalPages
  (dữ liệu thu hẹp giữa hai lần chuyển trang): nhãn Tổng/trang
  ẩn cùng bảng, thông điệp "Không tìm thấy … khớp điều kiện lọc"
  hiện như lọc rỗng thật và pager bị ẩn nên kẹt không về được
  trang trước. Nay `load()` kẹp về trang cuối thật bằng
  `clampedPagedPage` + tải lại trong vòng lặp (trang giảm nghiêm
  ngặt); rỗng thật total=0 giữ totalPages=1/trang 1 không kẹp.
- **Họ đã đúng, không sửa:** nhãn Tổng/trang 4 lưới chỉ hiện khi
  !loading && !error && rows>0 (không stale lúc tải/lỗi, lỗi xóa
  rows), MedicineSearch lọc client mã dạng bào chế đã safePage,
  CatalogClient safePage + pager chỉ khi >1 trang, Staff/WardBed/
  Report/Consult/Antibiotic/ProjectMx/NoticeCenter nhãn đếm sau
  guard loading/error hoặc xóa dữ liệu cũ khi đổi lọc.
- Khóa bởi `tests/unit/dot2654-basehosp-review119-x36-labels.test.ts`
  (FAIL-on-base 1/3 trước sửa; 2 test audit họ đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, vendor DDL vẫn chặn; nhãn
mới cần web-checker xác nhận live sau merge + rebuild (write-free);
worker không login/DB ghi và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2657 (review120, X-36 nhãn đếm/rỗng còn lại)

Audit tại base V2.2 `c63060b3e` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid + mẫu null=chưa
biết dot-2644/2651; senior tự approve, ghi tại đây và trong lock
test):

- **CombinationClient panel BHYT:** `loadYb` không xóa `ybRows`
  cũ và nhãn "{n} dòng BHYT" chỉ gate `ybSearched` nên lúc tra
  lọc mới nhãn/dòng lọc cũ hiện suốt lúc tải, tra lỗi thì nhãn
  "0 dòng BHYT" hiện cạnh banner lỗi như BHYT rỗng đã xác nhận.
  Nay xóa `ybRows` khi bắt đầu tra, nhãn chỉ hiện khi tra xong
  không lỗi; rỗng thật giữ "0 dòng BHYT".
- **AntibioticTypeClient:** lỗi tải cấp 1/cấp 2 đặt
  groups/details = [] nên bảng hiện "Chưa có phân loại cấp 1./
  Nhóm lớn này chưa có phân loại cấp 2." cạnh banner lỗi. Nay
  groups/details là `| null` (null = chưa xác định), dòng rỗng
  khi null ghi rõ chưa xác định được có rỗng hay không; rỗng
  thật giữ nguyên văn.
- **Họ đã đúng, không sửa:** Consult/Report/Users/Staff
  rows=null + guard loading/error trước nhãn/rỗng,
  NoticeCenter/WardBed/ItemsDataByType nhãn sau guard, trang
  chủ nhãn tổng chỉ khi drugs tải được, ProjectMx ghi chú cắt
  CAP đúng điều kiện >CAP, MedicineBhyt 3 panel (dot-2651).
- Khóa bởi `tests/unit/dot2657-basehosp-review120-x36-labels.test.ts`
  (FAIL-on-base 2/3 trước sửa; test audit họ đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, vendor DDL vẫn chặn; nhãn
mới cần web-checker xác nhận live sau merge + rebuild (write-free);
worker không login/DB ghi và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2660 (review121, X-36 total null/rỗng còn lại)

Audit tại base V2.2 `5be2f48c8` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid + mẫu null=chưa
biết dot-2644/2657; senior tự approve, ghi tại đây và trong lock
test):

- **ApplicationOrganizeAuth:** `appsTotal` khởi tạo 0 nên chưa
  tải/lỗi tải danh sách ứng dụng bị trình như tổng 0 đã xác
  định — select rỗng + prompt "Vui lòng chọn một bản ghi"; lỗi
  tải cơ sở đặt `orgs=[]` nên hiện "Chưa có cơ sở nào đang hoạt
  động." cạnh banner lỗi. Nay `appsTotal` là `number | null`
  (null = chưa xác định), prompt phân biệt chưa xác định/rỗng
  thật ("Chưa có ứng dụng nào.")/có dữ liệu, nhãn cắt chỉ khi
  total đã xác định, nhánh cơ sở rỗng chỉ khẳng định khi
  `loadedAppId` khớp ứng dụng đang chọn, còn lại ghi chưa xác
  định được có rỗng hay không; rỗng thật giữ nguyên văn.
- **PermissionTreeClient:** `rolesTotal` khởi tạo 0, lỗi tải vai
  trò/rỗng thật đều hiện prompt chọn với select trống. Nay
  `rolesTotal` `number | null` cùng mẫu, prompt 3 trạng thái,
  nhãn cắt chỉ khi total đã xác định.
- **Họ đã đúng, không sửa:** Users/Staff `rows=null` + guard
  trước nhãn Tổng, ModuleButton/RoleUsersPanel state
  loading/error/loaded trước rỗng, ItemsDataByType nhánh error
  trước rỗng, ProjectMx catalog null/error trước rỗng, trang
  chủ `effectivePage` kẹp + nhãn tổng trong nhánh drugs tải
  được, 4 lưới tra cứu `clampedPagedPage` (dot-2654).
- Khóa bởi `tests/unit/dot2660-basehosp-review121-x36-labels.test.ts`
  (FAIL-on-base 2/3 trước sửa; test audit họ đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, vendor DDL vẫn chặn; nhãn
mới cần web-checker xác nhận live sau merge + rebuild (write-free);
worker không login/DB ghi và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2663 (review122, X-36 prompt chọn giả họ select còn lại)

Audit tại base V2.2 `7c556ba37` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid + mẫu null=chưa
biết dot-2644/2657/2660; senior tự approve, ghi tại đây và trong
lock test): grep toàn portal, họ select "Vui lòng chọn một bản
ghi" còn lại ngoài dot-2660 gồm DeptWardClient,
UserRelationsClient, StaffRelationsClient, ModuleButtonClient —
danh sách null (chưa tải/lỗi tải) và rỗng thật đều hiện prompt
chọn với select trống; User/StaffRelations còn `records` khởi tạo
0 và prompt đáy hiện cả khi lỗi/rỗng, StaffRelations lỗi tải cơ
sở đặt `orgList=[]` lẫn nhãn rỗng thật. Nay prompt/nhãn đáy phân
biệt 3 trạng thái chưa xác định/rỗng thật/có dữ liệu (prompt gốc
giữ nguyên văn), `records` là `number | null` xóa về null khi lỗi
tải, nhãn cơ sở lỗi phân biệt rỗng thật. Họ đã đúng khóa giữ:
dot-2660, UserSelectorDialog/Tree, NoticeCenter, select-preview
rows=null. Khóa bởi
`tests/unit/dot2663-basehosp-review122-x36-labels.test.ts`
(FAIL-on-base 2/3 trước sửa; test audit họ đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, vendor DDL vẫn chặn; nhãn
mới cần web-checker xác nhận live sau merge + rebuild (write-free);
worker không login/DB ghi và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2666 (review123, X-36 labels/counts họ phụ còn lại)

Audit tại base V2.2 `f15d16d27` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid + mẫu master-data
HIS/EMR, null/chưa biết không trình như 0/rỗng/prompt; senior tự
approve, ghi tại đây và trong lock test): họ chưa chạm vòng
114-122 gồm panel phụ/select phụ/lưới phụ — ReportClient
`hospitals=[]` rỗng thật kẹt nhãn "Đang nạp thông tin biểu mẫu…"
vĩnh viễn (panelReady đòi length>0), nay nhãn rỗng thật riêng,
panelReady giữ fail-closed; BaseCrud lưới quyền qx không xóa
rows cũ nên nhãn pager hiện số quyền nhân viên/trang trước suốt
lúc tải và "0 quyền" cạnh banner lỗi, nay xóa rows khi tải lại +
nhãn pager 3 trạng thái; OrganizeLookup prompt cây cơ sở vô điều
kiện khi tải/lỗi/rỗng thật, nay prompt 3 trạng thái + disabled;
ChargeItemYbblForm giữ bảng tỉ lệ mã trước suốt lúc tải mã mới,
nay xóa rows/loaded khi bắt đầu tải. Họ đã đúng khóa giữ:
ItemsDataByType, MedicineSearch jx, ProjectMx catalog, BaseCrud
duty. Khóa bởi
`tests/unit/dot2666-basehosp-review123-x36-labels.test.ts`
(FAIL-on-base 4/5 trước sửa; test audit họ đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, vendor DDL vẫn chặn; nhãn
mới cần web-checker xác nhận live sau merge + rebuild
(write-free); worker không login/DB ghi và không tự promote,
nhóm 3/4 chờ user ký.

## Cập nhật dot-2673 (review124, X-36 labels/counts đếm chọn + select-preview)

Audit tại base V2.2 `4aac32556` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid + mẫu master-data
HIS/EMR, chưa biết không trình như 0/rỗng/prompt, dữ liệu cũ
không hiện dưới nhãn mới; senior tự approve, ghi tại đây và
trong lock test): họ còn sót gồm đếm chọn + select-preview —
UserSelectorDialog footer "Đã chọn N" hiện số lần mở trước suốt
lúc tải lại và "Đã chọn 0" cạnh banner lỗi, nay nhãn đếm 3
trạng thái; UserSelectorTree tóm tắt tương tự + danh sách chọn
cũ hiện suốt lúc tải + nút Xác nhận bấm được khi tải/lỗi báo
rỗng giả, nay 3 trạng thái + ẩn danh sách cũ + khóa xác nhận;
ProductUnit/WardHead/Agri select-preview giữ bảng + nhãn "N
khớp" + preview lần tải trước suốt lúc tải lại, lọc từ khóa
rỗng prompt chọn giả/bảng trống không nhãn, nay xóa
rows/selection (WardHead thêm loadedXz) khi bắt đầu tải + nhãn
đang tải riêng + prompt/bảng lọc rỗng có nhãn rỗng thật. Họ đã
đúng khóa giữ: RoleUsersPanel state machine, ModuleButton orgs
loaded mới đếm, WardBed early-return, ItemsDataByType. Khóa bởi
`tests/unit/dot2673-basehosp-review124-x36-labels.test.ts`
(FAIL-on-base 5/6 trước sửa; test audit họ đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — chưa đối
chiếu live số dòng/mẫu từng danh mục trong 66 dòng grid chính với
count DB cùng phạm vi tổ chức/bộ lọc, vendor DDL vẫn chặn; nhãn
mới cần web-checker xác nhận live sau merge + rebuild
(write-free); worker không login/DB ghi và không tự promote,
nhóm 3/4 chờ user ký.
## Cập nhật dot-2678 (review124, X-36 counts tĩnh + X-23 audit hiển thị)

Đối chiếu counts tĩnh tại base V2.2 `4aac32556` (Planning →
Review → Development → Testing → Review; senior tự approve ghi
trong lock test): read allowlist 170 (paged 58/rows 54/row 55/
any 3), write 100, `listAction` 54 chỗ gọi/47 action duy nhất,
68 page, cột audit config 184 (CreateTime 49/LastModifyTime 48/
CreatorCode 44/LastModifierCode 43, đều `hideInForm`, 0
`required`), `auditShape` 39 — khớp docs hiện hành. Số stale
duy nhất: `docs/test-deploy-matrix.md` ghi 24 khai báo `.each`,
đếm thật 33 — đã sửa + khóa, kèm unit-files/decls/family theo
lock test mới dot-2678. X-23 hiển thị: 5 bề mặt chuyên biệt
(Role/ModuleButton/OrganizeLookup/Consult/ProjectMx) dùng chung
`src/lib/audit-display.ts` fail-closed (mã rỗng -> '—', ngày thật
dd/MM/yyyy, Consult/ProjectMx dd/MM/yyyy HH:mm:ss, ngày hỏng ->
'—') thay render trắng/cắt tiền tố/ISO thô; OrganizeLookup giữ 2
cột thời gian đúng gốc Areas/Sys, không bịa cột người tạo/sửa.
Khóa bởi `tests/unit/dot2678-basehosp-review124-audit-counts.test.ts`
(FAIL-on-base: thiếu lib + render thô + số `.each` stale).

Residual trung thực không đổi: **X-23/X-36 giữ PARTIAL** — ghi
live đảo ngược từng entity + đối chiếu live số dòng/mẫu từng
danh mục trong 66 dòng grid chính với count DB cùng phạm vi vẫn
chưa đo (web-checker/parent, write-free); worker không
login/DB ghi/build và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2722 (review132, X-36 nhãn đếm Orgs/SystemApps/DutyDoctors)

Respawn kế hoạch dot-2717 (r131 slice3 BLOCKED execution-risk).
OrgsClient/SystemAppsClient bỏ early-return loading/lỗi toàn
màn: form tìm kiếm + một dòng đếm bền vững phía trên branch
loading/lỗi/bảng, `pagedCountStateLabel({showPage:false})` cho
loading ("Đang tải — chưa xác định tổng số cơ sở|ứng dụng") và
lỗi ("Không tải được dữ liệu — chưa xác định …"), thành công
giữ nguyên văn "Tổng số: filtered/total cơ sở|ứng dụng" + hậu
tố từ khóa, rỗng thật "Tổng số: 0 / 0 …"; announcer sr-only
dot-2712 giữ trong branch thành công, dòng đếm không aria-live.
DutyDoctors: dòng đếm aria-live polite bền vững dưới tiêu đề,
trước branch lỗi/loading/rỗng/bảng; thành công/rỗng thật giữ
nguyên văn "Tổng số: N bác sĩ." (rỗng thật nay hiện Tổng số:
0), loading/lỗi chưa xác định, đổi chức vụ không giữ tổng cũ.
Khóa bởi `tests/unit/dot2722-basehosp-review132-x36-labels.test.ts`
(FAIL-on-base 3/4 trước sửa; ca helper đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn mới
cần web-checker xác nhận live sau merge + rebuild (write-free,
desktop + mobile); đối chiếu live số dòng từng danh mục với
count DB cùng phạm vi vẫn chưa đo; worker không
login/DB ghi/build nặng và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2730 (review133, X-36 nhãn đếm Notice/WardBed/ModuleButton)

Audit tại base V2.2 `e6cffb3b4` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid + mẫu
pagedCountStateLabel dot-2687/2709/2722; senior tự approve, ghi
tại đây và trong lock test): họ lưới/panel riêng chưa có
pagedCountStateLabel gồm NoticeCenter (nhãn "N nhóm · hộp tin X"
chỉ khi tải xong, loading/lỗi trống, tải lại giữ tổng cũ),
WardBedClient (early-return loading/lỗi toàn màn, nhãn khu/bệnh
nhân chỉ ở branch thành công), ModuleButtonClient (lưới nút theo
menu không nhãn đếm, idle chưa chọn menu im lặng). Nay một dòng
đếm bền vững phía trên branch loading/lỗi/bảng,
`pagedCountStateLabel({showPage:false})` cho loading/lỗi chưa
xác định (thắng số cũ), thành công giữ nguyên văn Notice/WardBed,
ModuleButton "Tổng N nút chức năng" (rỗng thật Tổng 0), idle ghi
rõ chưa chọn menu — chưa xác định. Khóa bởi
`tests/unit/dot2730-basehosp-review133-x36-labels.test.ts`
(FAIL-on-base 4/5 trước sửa; ca helper đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn mới
cần web-checker xác nhận live sau merge + rebuild (write-free,
desktop + mobile); đối chiếu live số dòng từng danh mục với
count DB cùng phạm vi vẫn chưa đo; worker không
login/DB ghi/build nặng và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2735 (review134, X-36 nhãn đếm ProductUnit/Agri/WardHead)

Audit tại base V2.2 `0b8652313` (Planning → Review → Development →
Testing → Review; nghiên cứu DataTables/jqGrid + mẫu
pagedCountStateLabel dot-2687/2709/2722/2730; senior tự approve,
ghi tại đây và trong lock test): họ panel select tra cứu chưa có
pagedCountStateLabel gồm ProductUnitSelectClient,
AgriSelectClient, WardHeadSelectClient — idle chưa tải im lặng
(dễ đọc như rỗng), loading chỉ dòng role=status, lỗi chỉ
role=alert, rỗng thật chỉ câu "chưa có…" không "Tổng 0", nhãn
filtered khớp chỉ trong branch rows.length>0. Nay một dòng đếm
bền vững phía trên branch loading/rỗng/bảng,
`pagedCountStateLabel({showPage:false})` cho loading/lỗi chưa
xác định, thành công "Tổng N …" (rỗng thật Tổng 0 cạnh câu rỗng
nguyên văn), idle ghi rõ chưa tải — chưa xác định, nhãn filtered
khớp nguyên văn giữ trong branch bảng. Khóa bởi
`tests/unit/dot2735-basehosp-review134-x36-labels.test.ts`
(FAIL-on-base 4/5 trước sửa; ca helper đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn mới
cần web-checker xác nhận live sau merge + rebuild (write-free,
desktop + mobile); đối chiếu live số dòng từng danh mục với
count DB cùng phạm vi vẫn chưa đo; worker không
login/DB ghi/build nặng và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2741 (review135, X-36 nhãn đếm Report/Consult)

Audit tại base V2.2 `75e6a3cd9` (Planning → Review →
Development → Testing → Review; nghiên cứu DataTables/jqGrid +
mẫu pagedCountStateLabel dot-2687/2709/2722/2730/2735; senior
tự approve, ghi tại đây và trong lock test): họ cây/panel chưa
có pagedCountStateLabel gồm cây báo cáo ReportClient và
ConsultClient (khoa, phòng khám theo khoa, chuyên gia trong
panel tạo phòng khám chuyên gia) — không dòng đếm ở mọi trạng
thái, loading chỉ role=status, lỗi chỉ role=alert, rỗng thật
chỉ câu "Không có…/chưa có…" không "Tổng 0", phòng khám idle
chưa chọn khoa im lặng về tổng, tải lại khoa/phòng khám giữ
rows cũ trong state. Nay một dòng đếm bền vững phía trên branch
loading/lỗi/rỗng/bảng từng bề mặt,
`pagedCountStateLabel({showPage:false})` cho loading/lỗi chưa
xác định (thắng total cũ), thành công "Tổng N …" (rỗng thật
Tổng 0 cạnh câu rỗng nguyên văn), phòng khám chưa chọn khoa
ghi rõ chưa xác định. Khóa bởi
`tests/unit/dot2741-basehosp-review135-x36-labels.test.ts`
(FAIL-on-base 6/7 trước sửa; ca helper đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn mới
cần web-checker xác nhận live sau merge + rebuild (write-free,
desktop + mobile); đối chiếu live số dòng từng danh mục với
count DB cùng phạm vi vẫn chưa đo; worker không
login/DB ghi/build nặng và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2747 (review136, X-36 nhãn đếm panel liên kết)

Audit tại base V2.2 `0cd89cb9f` (Planning → Review →
Development → Testing → Review; nghiên cứu DataTables/jqGrid +
mẫu pagedCountStateLabel dot-2687/2709/2722/2730/2735/2741;
senior tự approve, ghi tại đây và trong lock test): họ panel
liên kết chưa có pagedCountStateLabel gồm DeptWardClient (danh
sách khoa + panel khu bệnh), UserRelationsClient (danh sách
người dùng + nhân viên/nhà thuốc/vai trò liên quan),
StaffRelationsClient (danh sách cơ sở + nhân viên + vị trí/khu
bệnh/phòng khám) — không dòng đếm bền vững ở mọi trạng thái,
loading chỉ role=status, lỗi chỉ role=alert, rỗng thật chỉ câu
"Không có…/Chưa có…" không "Tổng 0", legend chỉ "đã chọn N/M"
trong branch có dữ liệu, master người dùng/nhân viên chỉ nói
tổng khi bị cắt trang (amber hiện x/records), panel khu bệnh
idle chưa chọn khoa và mục vai trò blocked chưa gán nhân viên
im lặng về tổng, tải lại/lọc mới giữ list+records cũ. Nay một
dòng đếm bền vững phía trên branch loading/lỗi/rỗng/danh sách
từng bề mặt, `pagedCountStateLabel({showPage:false})` cho
loading/lỗi chưa xác định (thắng total cũ), thành công "Tổng N
…" (rỗng thật Tổng 0 cạnh câu rỗng nguyên văn; master dùng
records là tổng thật, amber cắt trang giữ nguyên), idle/blocked
ghi rõ chưa xác định. Khóa bởi
`tests/unit/dot2747-basehosp-review136-x36-labels.test.ts`
(FAIL-on-base 9/10 trước sửa; ca helper đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn mới
cần web-checker xác nhận live sau merge + rebuild (write-free,
desktop + mobile); đối chiếu live số dòng từng danh mục với
count DB cùng phạm vi vẫn chưa đo; worker không
login/DB ghi/build nặng và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2753 (review137, X-36 nhãn đếm panel phân quyền)

Audit tại base V2.2 `d6dc64f74` (Planning → Review →
Development → Testing → Review; nghiên cứu DataTables/jqGrid +
mẫu pagedCountStateLabel dot-2687/2709/2722/2730/2735/2741/2747;
senior tự approve, ghi tại đây và trong lock test): họ panel
phân quyền chưa có pagedCountStateLabel gồm PermissionTreeClient
(danh sách vai trò + cây quyền), RoleUsersPanel (cây người dùng
của vai trò), ApplicationOrganizeAuth (danh sách ứng dụng + cơ
sở ủy quyền) — không dòng đếm bền vững ở mọi trạng thái, loading
chỉ role=status, lỗi chỉ role=alert, rỗng thật chỉ câu "Chưa
có…/Không có…" không "Tổng 0", legend "Đã chọn N/M quyền"/"Đang
gán N/M người dùng" chỉ trong branch có dữ liệu, master vai
trò/ứng dụng chỉ nói tổng khi bị cắt trang (amber hiện x/total),
cây quyền idle chưa chọn vai trò, cơ sở idle chưa chọn ứng dụng
và panel người dùng blocked vai trò hệ thống im lặng về tổng,
tải lại sau lưu giữ list+total cũ. Nay một dòng đếm bền vững
phía trên branch loading/lỗi/rỗng/danh sách từng bề mặt,
`pagedCountStateLabel({showPage:false})` cho loading/lỗi chưa
xác định (thắng total cũ), thành công "Tổng N …" (rỗng thật
Tổng 0 cạnh câu rỗng nguyên văn; master dùng total là tổng
thật, amber cắt trang giữ nguyên), idle/blocked ghi rõ chưa xác
định. Lỗi tải vai trò/ứng dụng suy từ total null chưa từng tải
được và lỗi cơ sở từ loadedAppId lệch kèm error, để lỗi lưu
dùng chung state `error` không lật nhãn đếm; tải lại ứng dụng
lỗi sau khi đã có dữ liệu giữ total cũ khớp danh sách đang hiện
(dot-2660). Khóa bởi
`tests/unit/dot2753-basehosp-review137-x36-labels.test.ts`
(FAIL-on-base 7/8 trước sửa; ca helper đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn mới
cần web-checker xác nhận live sau merge + rebuild (write-free,
desktop + mobile); đối chiếu live số dòng từng danh mục với
count DB cùng phạm vi vẫn chưa đo; worker không
login/DB ghi/build nặng và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2759 (review138, X-36 nhãn đếm authorization residual)

Audit tại base V2.2 `eefc32fff` (Planning → Review →
Development → Testing → Review; nghiên cứu DataTables/jqGrid +
mẫu pagedCountStateLabel dot-2687/2730/2747/2753; senior tự
approve, ghi tại đây và trong lock test): bề mặt
phân quyền/authorization còn sót sau dot-2753 gồm cây quyền
bước 2 của form vai trò RoleClient (lưới vai trò đã có nhãn
dot-2687, bước 2 chỉ role=status/role=alert/legend "Đã chọn
N/M quyền" trong branch có dữ liệu, rỗng thật không "Tổng 0"),
danh sách menu chọn của ModuleButtonClient (chỉ prompt select
dot-2663 + hộp lỗi moduleError) và panel ủy quyền cơ sở của
nút chức năng (lưới nút đã có nhãn dot-2730, panel chỉ
role=status/role=alert/legend "Đã chọn N/M cơ sở" trong branch
loaded, rỗng thật không "Tổng 0"). Nay một dòng đếm bền vững
phía trên branch loading/lỗi/rỗng/danh sách từng bề mặt,
`pagedCountStateLabel({showPage:false})` cho loading/lỗi chưa
xác định (thắng total cũ), thành công "Tổng N …" (rỗng thật
Tổng 0 cạnh câu rỗng/prompt nguyên văn), panel ủy quyền idle
ghi rõ chưa xác định; danh sách menu suy loading từ modules
null chưa lỗi (kể cả thử lại sau lỗi) và lỗi từ moduleError.
BaseCrudClient (panel quyền ủy quyền thuốc qx/auth) là file
dùng chung nhiều slice nên để residual vòng sau, giữ disjoint.
Khóa bởi
`tests/unit/dot2759-basehosp-review138-x36-labels.test.ts`
(FAIL-on-base 5/6 trước sửa; ca helper đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn mới
cần web-checker xác nhận live sau merge + rebuild (write-free,
desktop + mobile); đối chiếu live số dòng từng danh mục với
count DB cùng phạm vi vẫn chưa đo; worker không
login/DB ghi/build nặng và không tự promote, nhóm 3/4 chờ user ký.

## Cập nhật dot-2793 (review143, X-36 nhãn đếm panel phụ BaseCrudClient)

Audit tại base V2.2 `6e210aa46` (Planning → Review →
Development → Testing → Review; nghiên cứu DataTables/jqGrid +
mẫu pagedCountStateLabel dot-2687/2747/2753/2759; senior tự
approve, ghi tại đây và trong lock test): residual dot-2759 để
lại BaseCrudClient vì file dùng chung nhiều slice. Mẫu số con:
5 bề mặt phụ emp/qx/dosage/auth/duty — qx đã có nhãn trang
dot-2666, 4 bề mặt còn lại chỉ "Đã chọn N"/câu rỗng cục bộ,
không "Tổng M", panel cũ hiện khi mở bản ghi khác mà checkbox
vẫn tích được rồi bị tải mới ghi đè, auth lọc không khớp thì
panel trống. Nay một dòng đếm bền vững phía trên branch
rỗng/danh sách từng bề mặt, `pagedCountStateLabel({showPage:false})`
loading thắng tổng cũ, rỗng thật "Tổng 0" cạnh câu rỗng nguyên
văn, duty đủ loading/lỗi/rỗng nhờ `dutyError`; checkbox
emp/dosage/auth khóa khi đang tải/lưu; auth lọc không khớp có
câu riêng như dosage. Mẫu số con panel phụ BaseCrudClient
5/5. Khóa bởi
`tests/unit/dot2793-basehosp-review143-x36-basecrud-panels.test.ts`
(FAIL-on-base 8/9 trước sửa; ca helper đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn mới
cần web-checker xác nhận live sau merge + rebuild (write-free,
desktop + mobile); đối chiếu live số dòng từng danh mục với
count DB cùng phạm vi vẫn chưa đo; worker không
login/DB ghi/build nặng và không tự promote.

## Cập nhật dot-2836 (review150, X-36 bản đồ phạm vi count họ danh mục còn lại)

Audit tại base V2.2 `b6ebf34aa` (Planning → Review → Development →
Testing → Review; nghiên cứu đối chiếu master-data HIS/migration
validation 3 lớp dot-2608 + mẫu pagedCountLabel dot-2644/2793/2830;
senior tự approve, ghi tại đây và trong lock test): residual X-36
là chưa đối chiếu live số dòng từng danh mục với count DB **cùng
phạm vi**; trước slice này repo chỉ có inventory 66 dòng grid +
mẫu live một phần, chưa có bản đồ phạm vi từng action để
web-checker dựng count DB tương đương mà không so sai với count
thô toàn bảng (User 9 vs `Sys_User` 10, Role 8 vs `Sys_Role` 159).
Nay bản đồ phạm vi **58/58** action kind `paged` trích từ thân
method HOSP.API thật (mỗi action đúng 1 method), khóa bởi
`tests/unit/dot2836-basehosp-review150-x36-count-scope.test.ts`
quét lại `base-actions.ts` + source `.cs` và so từng dòng bảng
dưới — lệch source/doc là đỏ. **Không ghi số count live** nào
chưa đo trong mục này; số dưới đây chỉ là mẫu số code đo được.

Mẫu số con đo được: 58 paged = `Paged` 29 + `full-list` 29;
phạm vi tổ chức `Org` 31 / `ScopeOrg` 8 / `TopOrg` 2 / `none` 17;
có `Keyword(r)` 50, không keyword 8; cổng `IsMedicalOrganize` 4;
có param lọc phụ `P(r,...)` 16.

Ngữ nghĩa từng cột (khóa từ `BaseController.cs` + BFF/client):

- `Paged`: API trả `records = pagination.records` (tổng bản ghi
  của query phân trang, không phải `rows.length` của trang); nhãn
  client đọc `records` (BaseCrudClient `rawTotal`). Count DB đối
  chiếu phải là count của cùng query/lọc, không phải count bảng.
- `full-list`: API trả mảng trần nguyên danh sách/cây, BFF suy
  `records = total = rows.length` (base-api); nhãn Tổng là độ dài
  mảng trả về — tree-grid gồm node cha/con, Combination BHYT còn
  trần top-200 phía service như ghi ở inventory dot-2608.
- `Org`: `Org(r)` = `OrganizeId` phiên đã trim (rỗng là lỗi) —
  count DB lọc đúng tổ chức phiên. `ScopeOrg`: chỉ `"*"` khi
  `orgScope`/`OrganizeId` là `"*"` (thư viện dùng chung), còn lại
  tổ chức session — hai phạm vi cho hai số khác nhau, mẫu live
  phải ghi rõ chỗ gọi nào. `TopOrg`: tổ chức gốc
  (`Constants.TopOrganizeId`/`GetPagintionListByTopOrg`), không
  theo tổ chức phiên. `none`: controller không truyền org —
  danh mục toàn cục ở tầng controller (lọc nội bộ service nếu có
  vẫn phải kiểm khi đối chiếu live).
- Param phụ: ghi đúng giá trị đã chọn kèm mẫu (vd `itemId` loại
  từ điển, `moduleId` menu cha, `tbname` danh mục BHYT, `type`
  Combination, `sfdl/zt` hạng mục thu phí); keyword rỗng khi đo
  tổng danh mục, 8 action không keyword thì lọc bằng param phụ.
- Cổng `IsMedicalOrganize` = yes (4 action): org phiên không
  phải cơ sở y tế thì `EmptyPaged` records=0 — Tổng 0 đó là cổng
  phạm vi, không phải count DB rỗng, không tính bằng chứng đối
  chiếu.

| Action | File API | Trả | Org | Param phụ | Keyword | Cổng y tế | Service |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Organize_GetGridJson` | BaseController.Sys.cs | Paged | TopOrg | - | yes | no | ISysOrganizeRepository |
| `Organize_GetTreeGridJson` | BaseController.Sys.cs | full-list | Org | - | yes | no | ISysOrganizeRepository |
| `Department_GetTreeGridJson` | BaseController.Sys.cs | full-list | Org | - | yes | no | ISysOrganizeDmnService |
| `Staff_GetGridJson` | BaseController.UserStaff.cs | Paged | Org | - | yes | no | ISysStaffDmnService |
| `Duty_GetGridJson` | BaseController.Sys.cs | full-list | none | - | yes | no | ISysDutyRepo |
| `Role_GetGridJson` | BaseController.Sys.cs | Paged | Org | - | yes | no | IRoleApp |
| `User_GetGridJson` | BaseController.UserStaff.cs | Paged | Org | - | yes | no | ISysUserDmnService |
| `Module_GetTreeGridJson` | BaseController.Sys.cs | full-list | Org | - | yes | no | ISysModuleDmnService |
| `ModuleButton_GetGridJson` | BaseController.Sys.cs | full-list | TopOrg | moduleId | no | no | ISysModuleDmnService |
| `Application_GetGridJson` | BaseController.Sys.cs | full-list | none | - | no | no | ISysApplicationRepo |
| `Combination_GetYpxxList` | BaseController.Sys2.cs | Paged | Org | type | yes | no | ISysMedicineDmnService |
| `Combination_GetMldzxxList` | BaseController.Sys2.cs | Paged | Org | type | yes | no | ISysMedicineDmnService |
| `Combination_GetYpypxxList` | BaseController.Sys2.cs | full-list | Org | ypmc,py,gjybdm,pzwh,dataSource | no | no | ISysMedicineDmnService |
| `Combination_GetClxxList` | BaseController.Sys2.cs | Paged | Org | type | yes | no | ISysMedicineDmnService |
| `Combination_GetYbclxxList` | BaseController.Sys2.cs | full-list | Org | ypmc,py,gjybdm,pzwh,dataSource | no | no | ISysMedicineDmnService |
| `Combination_GetXmxxList` | BaseController.Sys2.cs | Paged | Org | type | yes | no | ISysMedicineDmnService |
| `Combination_GetYbxmxxList` | BaseController.Sys2.cs | full-list | Org | ypmc,py,gjybdm,pzwh,dataSource | no | no | ISysMedicineDmnService |
| `ItemsData_GetGridJson` | BaseController.Sys2.cs | full-list | ScopeOrg | itemId | yes | no | ISysItemsDetailRepository |
| `ItemsType_GetTreeGridJson` | BaseController.Sys2.cs | full-list | none | - | yes | no | ISysItemsRepository |
| `SysGlobalConfig_GetGridJson` | BaseController.Catalog.cs | full-list | none | - | yes | no | ISysGlobalConfigRepo |
| `Registor_GetRegistorList` | BaseController.Sys2.cs | Paged | Org | - | yes | no | IAccessAuthRepo |
| `CommonLibrary_GetGridJson` | BaseController.Sys2.cs | Paged | ScopeOrg | dlCode,zxyfl,zt,ypflCode,ypgg,ycmc | yes | no | ICommonLibraryDmnService |
| `SysNation_GetGridJson` | BaseController.Catalog.cs | full-list | none | - | yes | no | ISysNationRepo |
| `SysNationality_GetGridJson` | BaseController.Catalog.cs | full-list | none | - | yes | no | ISysNationalityRepo |
| `SysDiagnosis_GetGridJson` | BaseController.Catalog.cs | Paged | ScopeOrg | - | yes | yes | ISysDiagnosisRepo,ISysOrganizeDmnService |
| `SysDiagnosis_SurgeryGetGridJson` | BaseController.Catalog.cs | Paged | none | - | yes | no | ISysSurgeryRepo |
| `SysTCMSyndrome_GetGridJson` | BaseController.Catalog.cs | Paged | ScopeOrg | - | yes | yes | ISysTCMSyndromeRepo,ISysOrganizeDmnService |
| `SysMedicineUsage_GetGridJson` | BaseController.Catalog.cs | Paged | none | - | yes | no | ISysMedicineUsageRepo |
| `SysMedicineFormulation_GetGridJson` | BaseController.Catalog.cs | Paged | none | - | yes | no | ISysMedicineFormulationRepo |
| `SysMedicineUnit_GetGridJson` | BaseController.Catalog.cs | full-list | none | - | yes | no | ISysMedicineUnitRepo |
| `SysMedicineClassification_GetGridJson` | BaseController.Catalog.cs | Paged | none | - | yes | no | ISysMedicineClassificationRepo |
| `SysMedicineStorageIOMode_GetGridJson` | BaseController.Catalog.cs | full-list | none | - | yes | no | ISysMedicineStorageIOModeRepo |
| `SysMedicine_GetGridJson` | BaseController.Pharmacy.cs | Paged | ScopeOrg | zt,ypflCode | yes | no | ISysMedicineDmnService |
| `MedicineSupplier_GetGridJson` | BaseController.Pharmacy.cs | Paged | Org | - | yes | no | ISysMedicineSupplierRepo |
| `PharmacyDepartment_GetGridJson` | BaseController.Pharmacy.cs | Paged | Org | - | yes | no | ISysPharmacyDepartmentRepo |
| `PharmacyDepartment_GetOpenMedicineGridJson` | BaseController.Pharmacy.cs | full-list | Org | - | yes | no | IPharmacyDmnService |
| `PharmacyWindow_GetWindowsInformation` | BaseController.Pharmacy.cs | Paged | Org | - | yes | no | IPharmacyDmnService |
| `AntibioticType_SelectGridList` | BaseController.Pharmacy.cs | full-list | Org | typelevel,parentId | no | no | ISysMedicineAntibioticTypeRepo |
| `SysMedicineElectronicPrescription_GetGridJson` | BaseController.Pharmacy.cs | Paged | none | genname,medListCodg,listType,zt | no | no | ISysMedicineElectronicPrescriptionDmnService |
| `ChargeCategory_GetTreeGridJson` | BaseController.Settlement.cs | full-list | ScopeOrg | zt | yes | no | ISysChargeCategoryBaseRepo,ISysChargeCategoryRepo |
| `SysChargeClassification_GetTreeGridJson` | BaseController.Settlement.cs | full-list | Org | - | yes | no | ISysChargeClassificationRepo |
| `SysChargeItem_GetGridJson` | BaseController.Settlement.cs | Paged | ScopeOrg | sfdl,zt | yes | yes | ISysOrganizeDmnService,ISysChargeItemDmnService |
| `SysChargeCategoryTypeRelation_GetGridJson` | BaseController.Settlement.cs | full-list | Org | - | yes | no | ISysChargeCategoryTypeRelationRepo |
| `SysMedicalOrderFrequency_GetGridJson` | BaseController.Settlement.cs | full-list | ScopeOrg | - | yes | no | ISysMedicalOrderFrequencyRepo |
| `SysAgriInsuranceChargeCategory_GetGridJson` | BaseController.Settlement.cs | full-list | Org | - | yes | no | ISysAgriInsuranceChargeCategoryRepo |
| `SysMedicalRecordChargeCategory_GetGridJson` | BaseController.Settlement.cs | full-list | Org | - | yes | no | ISysMedicalRecordChargeCategoryRepo |
| `SysMedicineAuthority_GetGridJson` | BaseController.Settlement.cs | full-list | Org | - | yes | no | ISysMedicineAuthorityRepo,ISysChargeCategoryRepo |
| `SysMedicineAuthorityRelation_GetGridJson` | BaseController.Settlement.cs | Paged | Org | - | yes | no | ISysMedicineAuthorityRelationDmnService |
| `Ward_GetGridJson` | BaseController.Settlement.cs | Paged | Org | - | yes | no | ISysWardRepo |
| `SysWardRoom_GetGridJson` | BaseController.Settlement.cs | Paged | Org | - | yes | no | ISysWardRoomDmnService |
| `SysWardBed_GetGridJson` | BaseController.Settlement.cs | Paged | Org | - | yes | yes | ISysOrganizeDmnService,ISysWardBedDmnService |
| `GzybBaseInfo_CatalogueData` | BaseController.Settlement.cs | Paged | none | tbname,key | no | no | IGzybBaseInfoDmnService |
| `RehabChargeClassification_GetRehabChargeClassificationList` | BaseController.RehabProduct.cs | full-list | Org | - | yes | no | IRehabChargeClassificationRepo |
| `RehabChargeItem_GetRehabChargeItemList` | BaseController.RehabProduct.cs | full-list | Org | - | yes | no | IRehabilitationDmnService |
| `RehabChargeItemComparison_GetRehabChargeItemComparisonList` | BaseController.RehabProduct.cs | full-list | Org | - | yes | no | IRehabilitationDmnService |
| `ProductType_GetTypeGridJson` | BaseController.RehabProduct.cs | full-list | none | - | yes | no | IWzTypeRepo |
| `ProductUnit_GetUnitGridJson` | BaseController.RehabProduct.cs | Paged | none | - | yes | no | IWzUnitRepo |
| `ProductCrkfs_GetCrkfsGridJson` | BaseController.RehabProduct.cs | Paged | none | - | yes | no | IWzCrkfsRepo |

Residual trung thực không đổi: **X-36 giữ PARTIAL** — bản đồ này
là evidence phạm vi trong repo để đối chiếu, chưa phải đối chiếu
live; lọc nội bộ service/repo (zt/trạng thái/điều kiện SQL trong
DmnService) chưa trích từng họ, count DB cùng phạm vi + mẫu khóa
đầu/cuối trang từng danh mục thuộc web-checker sau merge +
rebuild (write-free, desktop + mobile), vendor DDL
(Registor/SysChargeClassification/Project) vẫn chặn họ đó; worker
không login/DB ghi/build nặng và không tự promote.

## Cập nhật dot-2839 (review151, X-36 count DB cùng phạm vi họ danh mục)

Audit tại base V2.2 `6f23022a4` (Planning → Review → Development →
Testing → Review; nghiên cứu đối chiếu master-data HIS 3 lớp
dot-2608 + bản đồ phạm vi dot-2836; senior tự approve, ghi tại đây,
trong script và lock test): dùng bản đồ 58 action paged dot-2836,
trích lọc nội bộ service/repo thật cho **24/58** action danh mục
tractable (**28 dòng phạm vi** — Diagnosis/Frequency/ChargeCategory
mỗi action 2 phạm vi theo chỗ gọi trang org / tab thư viện chung,
User 2 phạm vi theo nhánh top-org/org-con, sửa ở dot-2844),
dựng `scripts/x36-count-scope.mjs` (registry mapping nhãn Tổng N ↔
query scope + anchor snippet source + sinh SQL SELECT-only) và đo
count DB demo ngày 2026-12-27 qua `rs2-sql.sh` SELECT-only, org demo
DY (CategoryCode `Hospital` nên cổng `IsMedicalOrganize` qua),
keyword rỗng, zt mặc định client (ChargeCategory trang org zt='1';
Classification/Formulation repo ép zt='1'; tab chung zt trống=tất
cả). Nhãn Tổng N: `Paged` đọc `records` của query, `full-list` đọc
độ dài mảng trần — count scope dưới đây là count của đúng query đó,
kể cả `LIKE '%%'` khi keyword rỗng ở họ không có nhánh rỗng (loại
dòng NULL hết cột tìm kiếm) và hai nhánh predicate ở User
(dot-2844). Khóa bởi
`tests/unit/dot2839-basehosp-review151-x36-count-db.test.ts`
(registry khớp ret/org dot-2836, anchor source, SQL SELECT-only,
bảng dưới khớp snapshot). Không login, không ghi DB, không sửa src:
**không lộ defect nhãn/scope code** trong 24 họ này.

Kết quả đo: **19/28 dòng khớp** count thô toàn bảng (scope không
lọc thêm dòng nào ở demo), **9/28 lệch-scope** đều giải thích hết
bằng predicate phạm vi, 0 lệch không giải thích được. Mẫu nhãn live
cũ đối chiếu được 7 họ: User nhánh top-org 12 = Tổng 12 live
r150/r151 (raw 13, dot-2844; Tổng 9 r86/r102 khi raw 10 cũng là
nhánh top 10-1 admin),
Application 4, ProductType 27, ProductUnit 48, ProductCrkfs 7
(r101/r102), Frequency trang org 25 (rows=25 r100 — số đó thuộc
phạm vi org; tab thư viện chung scope '*' phải Tổng 0 vì seed dùng
chung rỗng, không phải defect), Role scope 10 so với Tổng 8 r102
lệch +2 đúng 2 vai seed `ZZFAKE_MENU_A/B` (trừ fake = 8 khớp).
GlobalConfig Tổng 0 là bảng rỗng thật; Diagnosis trang org
Tổng 37781 là records paged (toàn bộ seed thuộc org demo, scope
'*' rỗng); ChargeCategory tab chung bảng `xt_sfdl_base` rỗng nên
Tổng 0 thật.

| Action | Scope | Bảng | Raw | Scope count | Kết luận |
| --- | --- | --- | ---: | ---: | --- |
| `SysNation_GetGridJson` | none | xt_mz | 71 | 71 | khớp |
| `SysNationality_GetGridJson` | none | xt_gj | 262 | 262 | khớp |
| `SysGlobalConfig_GetGridJson` | none | Sys_GlobalConfig | 0 | 0 | khớp |
| `Duty_GetGridJson` | none | Sys_Duty | 18 | 18 | khớp |
| `Application_GetGridJson` | none | Sys_Application | 4 | 4 | khớp |
| `SysMedicineUnit_GetGridJson` | none | xt_ypdw | 87 | 87 | khớp |
| `SysMedicineClassification_GetGridJson` | none-zt1 | xt_ypfl | 115 | 115 | khớp |
| `SysMedicineStorageIOMode_GetGridJson` | none | xt_ypcrkfs | 11 | 11 | khớp |
| `SysMedicineUsage_GetGridJson` | none | xt_ypyf | 43 | 43 | khớp |
| `SysMedicineFormulation_GetGridJson` | none-zt1 | xt_ypjx | 35 | 35 | khớp |
| `ProductType_GetTypeGridJson` | none | wz_type | 27 | 27 | khớp |
| `ProductUnit_GetUnitGridJson` | none | wz_unit | 48 | 48 | khớp |
| `ProductCrkfs_GetCrkfsGridJson` | none | wz_crkfs | 7 | 7 | khớp |
| `SysDiagnosis_GetGridJson` | org+star | xt_zd | 37781 | 37781 | khớp |
| `SysDiagnosis_GetGridJson` | star | xt_zd | 37781 | 0 | lệch-scope |
| `SysTCMSyndrome_GetGridJson` | org+star | xt_zyzh | 1 | 1 | khớp |
| `SysMedicalOrderFrequency_GetGridJson` | org | xt_yzpc | 49 | 25 | lệch-scope |
| `SysMedicalOrderFrequency_GetGridJson` | star | xt_yzpc | 49 | 0 | lệch-scope |
| `ChargeCategory_GetTreeGridJson` | org-zt1 | xt_sfdl | 58 | 57 | lệch-scope |
| `ChargeCategory_GetTreeGridJson` | star-base | xt_sfdl_base | 0 | 0 | khớp |
| `User_GetGridJson` | top-org | Sys_User | 13 | 12 | lệch-scope |
| `User_GetGridJson` | child-org | Sys_User | 13 | 9 | lệch-scope |
| `Role_GetGridJson` | org | Sys_Role | 161 | 10 | lệch-scope |
| `Ward_GetGridJson` | org | xt_bq | 3 | 3 | khớp |
| `MedicineSupplier_GetGridJson` | org | xt_ypgys | 3 | 3 | khớp |
| `PharmacyDepartment_GetGridJson` | org | xt_yfbm | 4 | 4 | khớp |
| `SysAgriInsuranceChargeCategory_GetGridJson` | org | xt_nbsfdl | 9 | 1 | lệch-scope |
| `SysMedicalRecordChargeCategory_GetGridJson` | org | xt_basfdl | 28 | 27 | lệch-scope |

Residual trung thực không đổi: **X-36 giữ PARTIAL** — mới đo count
DB cùng phạm vi 24/58 action (28 dòng phạm vi); 34 action còn lại
(tree node Module/Department/Organize/ItemsType, Combination BHYT
trần top-200, CommonLibrary/SysChargeItem/SysMedicine param phụ,
WardRoom/WardBed join, Rehab, vendor Registor/
SysChargeClassification, Antibiotic master-detail, Gzyb tbname...)
chưa trích lọc nội bộ/đo; nhãn Tổng live từng họ đối chiếu số scope
này thuộc web-checker sau merge + rebuild (write-free, desktop +
mobile, ghi rõ chỗ gọi org/tab chung + zt + keyword rỗng); snapshot
số đo sẽ trôi khi seed ZZFAKE/DB đổi — đo lại bằng script và cập
nhật registry + bảng này cùng lúc. Worker không login/ghi DB/build
nặng và không tự promote.

## Cập nhật dot-2844 (review152, X-36 User Tổng 12 vs scope 9)

Audit tại base V2.2 `465512dd9` (Planning → Review → Development →
Testing → Review; nghiên cứu đối chiếu master-data HIS 3 lớp
dot-2608 + registry dot-2839; senior tự approve, ghi tại đây,
trong script và lock test dot2844): web-check r150/r151 thấy nhãn
live trang người dùng **Tổng 12** cả desktop+mobile trong khi
registry dot-2839 ghi scope 9. Đối chiếu 3 lớp:

- **Backend gốc 2 nhánh:** `SysUserDmnService.GetPagintionList`
  rẽ nhánh theo `OrganizeId == Constants.TopOrganizeId`: nhánh
  top lấy mọi user `TopOrganizeId` trừ tài khoản `admin` (kể cả
  user chưa link nhân viên), nhánh org con mới join
  `Sys_UserStaff`/`Sys_Staff` lọc nhân viên thuộc org đó.
  Registry dot-2839 chỉ neo nhánh org con nên scope 9 sai gốc
  cho phiên demo. Gốc MVC lấy `OrganizeId` từ DDL chọn cơ sở
  (`_OrganizeIdDDLToolbarSearchView`, `Views/User/Index.cshtml`);
  HOSP.API `User_GetGridJson` truyền `Org(r)` từ envelope.
- **BFF/UI:** `sessionOrganizeId` ưu tiên `topOrganizeId` của
  phiên, trang `/to-chuc/nguoi-dung` đọc `User_GetGridJson` qua
  BaseCrudClient, nhãn Tổng đọc `records` — phiên demo org DY
  chính là `Top_OrganizeId` cấu hình HOSP.API nên lưới đi nhánh
  top-org, đúng như chọn cơ sở cấp cao nhất ở gốc.
- **DB đo lại SELECT-only 2026-12-27** (`rs2-sql.sh`, org DY):
  `Sys_User` raw **13**, nhánh top-org **12** (= 13 - 1 `admin`),
  nhánh child-org (join nhân viên) **9**, user không link nhân
  viên org DY trừ admin **3** — 12 = 9 + 3, khớp nhãn live
  Tổng 12 r150/r151. Tổng 9 ở r86/r102 cũng là nhánh top khi
  raw còn 10 (10 - 1 admin), không phải bằng chứng nhánh join.

Kết luận: **12 đúng, 9 là scope sai gốc** — không sửa
src/backend/UI/nhãn. Sửa registry `scripts/x36-count-scope.mjs`
tách User thành 2 dòng `top-org` (13→12) / `child-org` (13→9)
kèm anchor điều kiện rẽ nhánh, mẫu số registry 27→28 dòng
(19/28 khớp raw, 9/28 lệch-scope), bảng dot-2839 + test
dot2839 cập nhật theo, khóa mới
`tests/unit/dot2844-basehosp-review152-x36-user-count.test.ts`.
SQL script sinh chạy lại qua `rs2-sql.sh` tái lập 28/28 dòng
khớp snapshot, 0 lệch. Khi đo bằng script phải chọn dòng User
theo quan hệ org phiên với `Top_OrganizeId` (bằng nhau ->
`top-org`, org con -> `child-org` với `@org` là org con đó).
**X-36 giữ PARTIAL** — 34/58 action chưa đo count DB, nhãn live
từng họ còn lại thuộc web-checker; worker không login/ghi DB/
build nặng và không tự promote.

## Cập nhật dot-2870 (review155, X-36 nhãn đếm BHYT + mẫu số 34 action còn lại)

Audit tại base V2.2 `4874d2308` (Planning → Review → Development →
Testing → Review; kiểm kê r155 slice5, senior tự approve, ghi tại
đây và trong lock test; respawn dot-2868 blocked execution-risk,
wt-2868 giữ nguyên không đụng): mẫu số X-36 khóa cứng
**58 = 24 + 34** — 58 action kind `paged` (bản đồ phạm vi
dot-2836) = 24 action đã đo count DB cùng phạm vi (registry
`scripts/x36-count-scope.mjs` dot-2839/2844, 28 dòng phạm vi) +
34 action còn lại dưới đây, disjoint, union đúng 58 paged của
`base-actions.ts`, ret/org từng dòng khớp bản đồ dot-2836. Khóa
bởi `tests/unit/dot2870-basehosp-review155-x36-bhyt-count-labels.test.ts`
quét lại base-actions + registry + bảng này — lệch là đỏ.
**Không ghi số count live** nào chưa đo cho 34 action này.

Defect nhãn sửa cùng slice (họ BHYT, mẫu nhãn bền vững
dot-2830/2793 + `pagedCountStateLabel` `showPage:false`): 4 bề
mặt mất nhãn đếm ở idle/loading/lỗi nay có một dòng đếm bền vững
aria-live — CombinationClient panel BHYT (trước nhãn chỉ khi
`ybSearched && !ybLoading && !ybError`, còn lại im lặng) +
MedicineBhytClient 3 panel (thuốc BHYT trần 200, BHYT nông thôn
mới, tên hạng mục BHYT trần 50; trước nhãn chỉ khi
`result && !nullResult`). Idle/loading/lỗi/nullResult = "chưa xác
định" (không Tổng 0 giả, không im lặng), rỗng thật = "Tổng 0
dòng…" cạnh NullNote/EmptyNote nguyên văn (phân biệt
null/rỗng-chưa-nạp giữ nguyên), trần 200/50 + ghi chú cắt hiển
thị `RENDER_CAP` giữ nguyên, xóa kết quả cũ trước tra
(dot-2651/2657) giữ nguyên. MedicineBhyt tách lỗi từng panel
(`panelErrors`) khỏi error/busy dùng chung để lỗi panel khác/hệ
số không biến nhãn panel này thành chưa xác định (mẫu tách
loadError dot-2830). Không hardcode số demo, không đổi
payload/nghiệp vụ. Residual vòng sau ngoài họ này:
AdminResetPasswordClient reload giữ Tổng cũ (User đã đo, không
gộp slice này).

34 action còn lại chưa đo count DB cùng phạm vi (keyword=yes trừ
ghi chú; Trả/Org theo bản đồ dot-2836):

| # | Action | Trả | Org | Param phụ / ghi chú đo |
| ---: | --- | --- | --- | --- |
| 1 | `Organize_GetGridJson` | Paged | TopOrg | lưới tổ chức gốc 0 dòng chờ BA — nhãn vs scope TopOrg, không so raw |
| 2 | `Organize_GetTreeGridJson` | full-list | Org | đếm node cây, không count entity phẳng |
| 3 | `Department_GetTreeGridJson` | full-list | Org | node cây khoa |
| 4 | `Staff_GetGridJson` | Paged | Org | join chức vụ; phân biệt dòng chức vụ vs người (StaffClient) |
| 5 | `Module_GetTreeGridJson` | full-list | Org | node cây menu theo vai trò phiên |
| 6 | `ModuleButton_GetGridJson` | full-list | TopOrg | moduleId từng menu; keyword=no |
| 7 | `Combination_GetYpxxList` | Paged | Org | type từng tab |
| 8 | `Combination_GetMldzxxList` | Paged | Org | type |
| 9 | `Combination_GetYpypxxList` | full-list | Org | ypmc,py,gjybdm,pzwh,dataSource; trần top-200, keyword=no |
| 10 | `Combination_GetClxxList` | Paged | Org | type |
| 11 | `Combination_GetYbclxxList` | full-list | Org | như #9, trần 200 |
| 12 | `Combination_GetXmxxList` | Paged | Org | type |
| 13 | `Combination_GetYbxmxxList` | full-list | Org | như #9, trần 200 |
| 14 | `ItemsData_GetGridJson` | full-list | ScopeOrg | itemId từng loại; ghi rõ org vs `*` |
| 15 | `ItemsType_GetTreeGridJson` | full-list | none | node cây loại từ điển |
| 16 | `Registor_GetRegistorList` | Paged | Org | vendor xt_accessregistor vắng → 502 nhãn chưa xác định, không Tổng 0 |
| 17 | `CommonLibrary_GetGridJson` | Paged | ScopeOrg | dlCode,zxyfl,zt,ypflCode,ypgg,ycmc theo tab; org vs `*` |
| 18 | `SysDiagnosis_SurgeryGetGridJson` | Paged | none | phẫu thuật, không cổng y tế |
| 19 | `SysMedicine_GetGridJson` | Paged | ScopeOrg | zt,ypflCode; org vs `*` |
| 20 | `PharmacyDepartment_GetOpenMedicineGridJson` | full-list | Org | danh sách mở thuốc theo khoa dược |
| 21 | `PharmacyWindow_GetWindowsInformation` | Paged | Org | cửa sổ phát thuốc |
| 22 | `AntibioticType_SelectGridList` | full-list | Org | typelevel,parentId master-detail; keyword=no |
| 23 | `SysMedicineElectronicPrescription_GetGridJson` | Paged | none | genname,medListCodg,listType,zt; keyword=no |
| 24 | `SysChargeClassification_GetTreeGridJson` | full-list | Org | vendor sys_kmglzb/mx vắng → 502 chưa xác định |
| 25 | `SysChargeItem_GetGridJson` | Paged | ScopeOrg | sfdl,zt + cổng IsMedicalOrganize; org vs `*` |
| 26 | `SysChargeCategoryTypeRelation_GetGridJson` | full-list | Org | quan hệ phân loại phí |
| 27 | `SysMedicineAuthority_GetGridJson` | full-list | Org | ủy quyền thuốc |
| 28 | `SysMedicineAuthorityRelation_GetGridJson` | Paged | Org | quan hệ ủy quyền thuốc |
| 29 | `SysWardRoom_GetGridJson` | Paged | Org | join khu/phòng |
| 30 | `SysWardBed_GetGridJson` | Paged | Org | join + cổng IsMedicalOrganize |
| 31 | `GzybBaseInfo_CatalogueData` | Paged | none | tbname,key từng danh mục BHYT; keyword=no |
| 32 | `RehabChargeClassification_GetRehabChargeClassificationList` | full-list | Org | phục hồi phân loại |
| 33 | `RehabChargeItem_GetRehabChargeItemList` | full-list | Org | phục hồi hạng mục |
| 34 | `RehabChargeItemComparison_GetRehabChargeItemComparisonList` | full-list | Org | phục hồi đối chiếu |

Cách web-checker đo live đối chiếu DB (write-free, desktop +
mobile, sau merge + rebuild): trích lọc nội bộ service/repo từng
action trước đo (mẫu dot-2839, anchor snippet source) — count DB
cùng predicate phạm vi, không so count thô toàn bảng; ghi rõ chỗ
gọi (route/tab, org phiên vs tab thư viện chung `*` vs TopOrg,
keyword rỗng, fixedParams type/itemId/moduleId/tbname/sfdl/zt/
typelevel+parentId/dataSource, cổng IsMedicalOrganize); đọc nhãn
Tổng N live + BFF `records` (Paged) hoặc `rows.length`
(full-list), tree-grid đếm node gồm cha/con, BHYT full-list nhãn
= min(scope, 200) nếu service trần 200 (xác nhận trần trong
source trước khi kết luận lệch); DB SELECT-only cùng predicate,
ghi raw vs scope vs nhãn, ZZFAKE seed ghi rõ gồm/trừ, vendor vắng
(Registor/SysChargeClassification) kỳ vọng 502 + nhãn "chưa xác
định" không phải Tổng 0; mẫu khóa đầu/cuối trang cho Paged,
counts DB trước = sau, 0 POST ghi; nhãn BHYT mới kiểm 3 trạng
thái idle/loading/lỗi/rỗng thật trên 4 bề mặt.

Residual trung thực không đổi: **X-36 giữ PARTIAL** — 24/58 đã
đo, 34/58 chưa đo count DB/live thuộc web-checker/parent; nhãn
BHYT mới cần web-checker xác nhận live sau merge + rebuild;
worker không login/DB ghi/build nặng và không tự promote.

## Cập nhật dot-2873 (review156, X-36 đo count DB 34 action còn lại)

Audit tại base V2.2 `52da9b6ec` (Planning → Review → Development →
Testing → Review; senior tự approve, ghi tại đây, trong script và
lock test): đo count DB cùng phạm vi cho **34/34** action còn lại
của dot-2870 — trích lọc nội bộ service/repo/stored-proc thật từng
action (anchor snippet source trong
`scripts/x36-count-scope-remaining.mjs`, 52 dòng phạm vi vì nhánh
caller/param phụ + 12 tbname Gzyb), đo SELECT-only 2026-12-27 qua
`rs2-sql.sh` (`USE NewtouchHIS_Base;`, `-Q` + `-s ',' -W -h -1`),
org demo DY, keyword rỗng + param mặc định client (Combination
type=qb/101, BHYT dataSource 1+2, SysMedicine zt='' tất cả,
SysChargeItem org zt='1' + tab chung `*`, CommonLibrary `*` tab
thuốc dlCode='' / vật tư dlCode='18'). Mẫu cố định ghi rõ để
web-checker chọn đúng: ModuleButton moduleId='2' (nhiều nút nhất,
union IsOpenToOrg tái lập 3=3 nút của module), ItemsData itemId
loại jytj (nhiều dòng nhất), Antibiotic cấp 2 parent nhóm
Cephalosporin. Staff đếm theo định nghĩa proc `wj_xtrycx` đọc từ
DB (join Sys_StaffDuty/Sys_Duty hiệu lực + dedupe theo gh; không
EXEC proc): scope 3 so với 9 nhân viên org zt='1' — nhãn Tổng live
kỳ vọng 3, không phải 9. Không login, không ghi DB, không sửa src.

Kết quả: **29/52 dòng khớp** count thô toàn bảng, **19/52
lệch-scope** đều giải thích hết bằng predicate phạm vi (org/zt/
type/itemId/level/join/dedupe), **4/52 object vắng** —
`xt_mldz` (Combination_GetMldzxxList mọi type, view nền
V_S_xt_yp type101 có 78 dòng nhưng query join bảng vắng) và 3 view
BHYT dataSource=1 mặc định `vw_gb_ypxx`/`vw_gb_clxx`/`vw_gb_sfxm`:
kỳ vọng API 502 + nhãn "chưa xác định", không Tổng 0 giả;
dataSource=2 đo được Tổng 0 thật (bảng BHYT rỗng). Sửa ghi chú cũ:
Registor `xt_accessregistor` và SysChargeClassification
`xt_sffl` nay tồn tại (seed ZZFAKE139) nên đo được 1=1, không còn
502 vendor vắng ở demo. CommonLibrary/tab chung/Gzyb 12 tbname
bảng tồn tại nhưng rỗng → Tổng 0 thật. Khóa bởi
`tests/unit/dot2873-basehosp-review156-x36-measure34.test.ts`
(phủ đúng 34, ret/org khớp dot-2870, anchor, SQL SELECT-only,
snapshot then chốt, object vắng -1). SQL script sinh chạy lại tái
lập 52/52 dòng khớp snapshot, 0 lệch.

| Action | Scope | Raw | Scope count | Kết luận |
| --- | --- | ---: | ---: | --- |
| `Organize_GetGridJson` | parent-null | 4 | 1 | lệch-scope |
| `Organize_GetTreeGridJson` | tree-org | 4 | 3 | lệch-scope |
| `Department_GetTreeGridJson` | org-join | 19 | 18 | lệch-scope |
| `Staff_GetGridJson` | org-duty-dedupe | 9 | 3 | lệch-scope |
| `Module_GetTreeGridJson` | org-or-null | 58 | 52 | lệch-scope |
| `ModuleButton_GetGridJson` | sample-module2 | 9 | 3 | lệch-scope |
| `Combination_GetYpxxList` | type-qb | 308 | 304 | lệch-scope |
| `Combination_GetMldzxxList` | type101-absent-xt_mldz | 78 | — | object vắng → 502/chưa xác định |
| `Combination_GetYpypxxList` | ds1-absent-view | 0 | — | object vắng → 502/chưa xác định |
| `Combination_GetYpypxxList` | ds2-top200 | 0 | 0 | khớp raw |
| `Combination_GetClxxList` | type-qb | 308 | 8 | lệch-scope |
| `Combination_GetYbclxxList` | ds1-absent-view | 0 | — | object vắng → 502/chưa xác định |
| `Combination_GetYbclxxList` | ds2-top200 | 0 | 0 | khớp raw |
| `Combination_GetXmxxList` | type-qb | 5854 | 5854 | khớp raw |
| `Combination_GetYbxmxxList` | ds1-absent-view | 0 | — | object vắng → 502/chưa xác định |
| `Combination_GetYbxmxxList` | ds2-top200 | 0 | 0 | khớp raw |
| `ItemsData_GetGridJson` | org-sample-jytj | 391 | 24 | lệch-scope |
| `ItemsData_GetGridJson` | star-sample-jytj | 364 | 0 | lệch-scope |
| `ItemsType_GetTreeGridJson` | all | 73 | 73 | khớp raw |
| `Registor_GetRegistorList` | org-zt1 | 1 | 1 | khớp raw |
| `CommonLibrary_GetGridJson` | star-yp | 0 | 0 | khớp raw |
| `CommonLibrary_GetGridJson` | star-hc-dl18 | 0 | 0 | khớp raw |
| `SysDiagnosis_SurgeryGetGridJson` | none | 1 | 1 | khớp raw |
| `SysMedicine_GetGridJson` | org | 308 | 304 | lệch-scope |
| `PharmacyDepartment_GetOpenMedicineGridJson` | org-join | 17 | 16 | lệch-scope |
| `PharmacyWindow_GetWindowsInformation` | org | 4 | 2 | lệch-scope |
| `AntibioticType_SelectGridList` | level1-root | 58 | 3 | lệch-scope |
| `AntibioticType_SelectGridList` | level2-sample-ceph | 58 | 1 | lệch-scope |
| `SysMedicineElectronicPrescription_GetGridJson` | sett-all | 1 | 1 | khớp raw |
| `SysChargeClassification_GetTreeGridJson` | org | 1 | 1 | khớp raw |
| `SysChargeItem_GetGridJson` | org-zt1 | 5854 | 5854 | khớp raw |
| `SysChargeItem_GetGridJson` | star-base | 0 | 0 | khớp raw |
| `SysChargeCategoryTypeRelation_GetGridJson` | org | 47 | 47 | khớp raw |
| `SysMedicineAuthority_GetGridJson` | org-zt1 | 43 | 40 | lệch-scope |
| `SysMedicineAuthorityRelation_GetGridJson` | org-staff | 9 | 9 | khớp raw |
| `SysWardRoom_GetGridJson` | org-join | 5 | 5 | khớp raw |
| `SysWardBed_GetGridJson` | org-join | 20 | 20 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1301 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1302 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1303 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1305 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1306 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1307 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1308 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1309 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1310 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1311 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1313 | 0 | 0 | khớp raw |
| `GzybBaseInfo_CatalogueData` | tbname-1314 | 0 | 0 | khớp raw |
| `RehabChargeClassification_GetRehabChargeClassificationList` | org | 8 | 1 | lệch-scope |
| `RehabChargeItem_GetRehabChargeItemList` | org-join | 12 | 1 | lệch-scope |
| `RehabChargeItemComparison_GetRehabChargeItemComparisonList` | org-join | 4 | 0 | lệch-scope |

Residual trung thực không đổi: **X-36 giữ PARTIAL** — count DB
cùng phạm vi nay đo đủ 58/58 action (24 dot-2839/2844 + 34
dot-2873), nhưng nhãn Tổng live từng họ đối chiếu số scope này
(desktop + mobile, write-free, 0 POST ghi, mẫu moduleId/itemId/
parentId/tbname/type/dataSource như trên, 4 object vắng kỳ vọng
502 + chưa xác định) vẫn thuộc web-checker sau merge + rebuild;
action cần phiên/org-scope (tree org/module, ItemsData chọn loại,
ModuleButton chọn menu, Antibiotic master-detail) chỉ chốt được ở
mức scope DB tại org demo DY, nhãn live theo phiên thật chờ
web-checker. Snapshot trôi khi seed ZZFAKE/DB đổi — đo lại bằng
script và cập nhật registry + bảng này cùng lúc. Worker không
login/ghi DB/build nặng và không tự promote.

## Cập nhật dot-2885 (review157, X-36 nhãn Tổng 34 họ + bảng live-check)

Audit tại base V2.2 `eb2ec8e7a` (Planning → Review → Development →
Testing → Review; senior tự approve, ghi tại đây, trong registry
và lock test dot2885; disjoint chỉ registry
`scripts/x36-count-scope-remaining.mjs` + doc này + test, không
sửa src): sau dot-2873 đo DB đủ 58/58, khóa nhãn kỳ vọng cho
**34/34 họ còn lại** theo đúng bề mặt UI thật từng họ
(`LABEL_LIVECHECK_ROWS` + `expectedCountLabel`, anchor snippet
src lệch là đỏ; FAIL-on-base 4/4 trước sửa). Nhãn kỳ vọng suy từ
`measuredR156.scoped` (52 dòng phạm vi): BaseCrud paged
"Tổng N bản ghi — trang 1/ceil(N/20)", full-list/tree trang 1/1,
Combination hệ thống "Tổng N bản ghi · Trang 1/ceil(N/pageSize
tab)" (thuốc 10/vật tư+hạng mục 20/danh mục 16), BHYT "Tổng N
dòng BHYT (tối đa 200…)" không đoạn trang, Gzyb pageSize 15,
OrganizeLookup "Trang p/t — N bản ghi", ModuleButton "Tổng N nút
chức năng". Object vắng (scoped=-1) kỳ vọng lỗi + "chưa xác
định", không bao giờ Tổng 0.

Nhãn sai kỳ vọng cũ đã sửa tại registry/doc (không sửa src trong
disjoint slice này): (1) Antibiotic master-detail **không có
nhãn Tổng/pager** — đếm dòng hiện cấp 1 = 3, chọn Cephalosporin
cấp 2 = 1, ghi gap nhãn; (2) Staff trang nhân viên có 2 bề mặt —
panel StaffClient HisDoctor phía trên ("dòng chức vụ · người")
là API khác, chỉ BaseCrud `Staff_GetGridJson` phía dưới kỳ vọng
Tổng 3; (3) Organize cây kỳ vọng Tổng 3, câu mô tả trang "Lưới
tổ chức hệ thống gốc 0 dòng" là câu cũ không phải kỳ vọng (sửa
mô tả src là residual ngoài disjoint), lookup kỳ vọng
"Trang 1/1 — 1 bản ghi"; (4) ItemsData scope `*` (0) không có bề
mặt UI nên không live-check dòng star, chỉ org jytj Tổng 24;
(5) BHYT idle chưa tra = chưa xác định, ds1 object vắng = chưa
xác định, ds2 mới Tổng 0; (6) Registor/SysChargeClassification
nay có seed ZZFAKE139 nên kỳ vọng Tổng 1, không còn 502 vendor.

### Bảng live-check 34 họ cho web-checker (write-free)

Một login phiên demo org DY, desktop + mobile, keyword/lọc rỗng
đúng cột Mẫu, **0 POST ghi**, không bấm Lưu/Xóa/Đồng bộ; ghi nhãn
thật + rows trang 1 + BFF status từng họ, so cột Kỳ vọng (snapshot
đo r156 — DB/seed đổi thì đo lại bằng script dot-2873 trước khi
kết luận lệch); counts DB vector trước = sau, Locked trước/sau.
Lệch nhãn so kỳ vọng phải giải thích bằng scope/param ghi ở cột
Mẫu/Ghi chú hoặc ghi defect; panel ZZFAKE/HisDoctor/idle không
đếm vào nhãn họ.

| # | Action | Route | Bề mặt nhãn | Mẫu/param | Kỳ vọng nhãn (scope: nhãn) | Ghi chú |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `Organize_GetGridJson` | /to-chuc | OrganizeLookup (lưới tra cứu cơ sở) | keyword rỗng, trang 1 | parent-null: Trang 1/1 — 1 bản ghi | nhãn Trang p/t — N, không phải Tổng N |
| 2 | `Organize_GetTreeGridJson` | /to-chuc | BaseCrud cây tổ chức | keyword rỗng; đếm node cây gồm cha/con | tree-org: Tổng 3 bản ghi — trang 1/1 | mô tả trang "Lưới tổ chức hệ thống gốc 0 dòng" là câu cũ, không phải kỳ vọng nhãn (kỳ vọng Tổng 3); residual sửa mô tả ngoài disjoint slice này |
| 3 | `Department_GetTreeGridJson` | /to-chuc/khoa-phong | BaseCrud cây khoa/phòng | keyword rỗng; node cây | org-join: Tổng 18 bản ghi — trang 1/1 | full-list trang 1/1 |
| 4 | `Staff_GetGridJson` | /to-chuc/nhan-vien | BaseCrud Quản trị nhân viên phía dưới | keyword rỗng | org-duty-dedupe: Tổng 3 bản ghi — trang 1/1 | panel StaffClient HisDoctor phía trên ("dòng chức vụ · người") là API khác, không so với scope 3; chỉ nhãn BaseCrud phía dưới kỳ vọng Tổng 3 (dedupe gh, không phải 9 nhân viên) |
| 5 | `Module_GetTreeGridJson` | /to-chuc/menu | BaseCrud cây menu | keyword rỗng; node cây org-or-null | org-or-null: Tổng 52 bản ghi — trang 1/1 | full-list trang 1/1 dù 52 > pageSize |
| 6 | `ModuleButton_GetGridJson` | /to-chuc/nut-chuc-nang | ModuleButtonClient panel nút | chọn menu moduleId='2' (mẫu dot-2873); idle chưa chọn = chưa xác định | sample-module2: Tổng 3 nút chức năng | không đoạn trang; phiên fake IsRoot/grid 0 nút là residual A111/A113 riêng, không kết luận nhãn sai từ phiên fake |
| 7 | `Combination_GetYpxxList` | /to-chuc/to-hop | Combination tab Đối mã thuốc, lưới hệ thống | type=qb, keyword rỗng | type-qb: Tổng 304 bản ghi · Trang 1/31 | pageSize 10 như gốc |
| 8 | `Combination_GetMldzxxList` | /to-chuc/to-hop | Combination tab Đối chiếu danh mục, lưới hệ thống | type=101, keyword rỗng | type101-absent-xt_mldz: Không tải được dữ liệu — chưa xác định tổng số bản ghi — Trang 1/— | xt_mldz vắng: kỳ vọng lỗi + chưa xác định + panel mẫu ZZFAKE tách riêng, không Tổng 0, không đếm dòng fake |
| 9 | `Combination_GetYpypxxList` | /to-chuc/to-hop | Combination tab Đối mã thuốc, panel Thuốc BHYT | bấm Tìm kiếm BHYT lọc rỗng; dataSource 1 rồi 2 | ds1-absent-view: Không tải được dữ liệu — chưa xác định tổng số dòng BHYT (tối đa 200 dòng như hệ thống gốc)<br>ds2-top200: Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc) | idle chưa tra = chưa xác định; ds1 vw_gb_ypxx vắng = chưa xác định; ds2 Tổng 0; trần 200 |
| 10 | `Combination_GetClxxList` | /to-chuc/to-hop | Combination tab Đối mã vật tư, lưới hệ thống | type=qb, keyword rỗng | type-qb: Tổng 8 bản ghi · Trang 1/1 | dlCode 18 + zt=1 trong scope |
| 11 | `Combination_GetYbclxxList` | /to-chuc/to-hop | Combination tab Đối mã vật tư, panel Vật tư BHYT | bấm Tìm kiếm BHYT lọc rỗng; dataSource 1 rồi 2 | ds1-absent-view: Không tải được dữ liệu — chưa xác định tổng số dòng BHYT (tối đa 200 dòng như hệ thống gốc)<br>ds2-top200: Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc) | idle chưa tra = chưa xác định; ds1 vw_gb_clxx vắng = chưa xác định; ds2 Tổng 0; trần 200 |
| 12 | `Combination_GetXmxxList` | /to-chuc/to-hop | Combination tab Đối mã hạng mục, lưới hệ thống | type=qb, keyword rỗng | type-qb: Tổng 5854 bản ghi · Trang 1/293 | records paged, trang 1 hiện 20 dòng |
| 13 | `Combination_GetYbxmxxList` | /to-chuc/to-hop | Combination tab Đối mã hạng mục, panel Hạng mục BHYT | bấm Tìm kiếm BHYT lọc rỗng; dataSource 1 rồi 2 | ds1-absent-view: Không tải được dữ liệu — chưa xác định tổng số dòng BHYT (tối đa 200 dòng như hệ thống gốc)<br>ds2-top200: Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc) | idle chưa tra = chưa xác định; ds1 vw_gb_sfxm vắng = chưa xác định; ds2 Tổng 0; trần 200 |
| 14 | `ItemsData_GetGridJson` | /tu-dien | ItemsDataByType BaseCrud theo loại đã chọn | chọn loại jytj (mẫu dot-2873), keyword rỗng | org-sample-jytj: Tổng 24 bản ghi — trang 1/1<br>star-sample-jytj: Tổng 0 bản ghi — trang 1/1 | scope org kỳ vọng Tổng 24 trang 1/1 (full-list); scope '*' (0) không có bề mặt UI (không config libraryScope) — không live-check dòng star |
| 15 | `ItemsType_GetTreeGridJson` | /tu-dien/loai-tu-dien | BaseCrud cây loại từ điển | keyword rỗng; node cây | all: Tổng 73 bản ghi — trang 1/1 | full-list trang 1/1 |
| 16 | `Registor_GetRegistorList` | /he-thong/dang-ky-truy-cap | BaseCrud đăng ký truy cập | keyword rỗng | org-zt1: Tổng 1 bản ghi — trang 1/1 | bảng vendor nay có seed ZZFAKE139: Tổng 1 thật, không còn kỳ vọng 502 |
| 17 | `CommonLibrary_GetGridJson` | /he-thong/thu-vien-chung | CommonLibraryTabs tab Thuốc cơ bản + Vật tư cơ bản | tab thuốc dlCode rỗng; tab vật tư dlCode='18'; zt Tất cả, keyword rỗng | star-yp: Tổng 0 bản ghi — trang 1/1<br>star-hc-dl18: Tổng 0 bản ghi — trang 1/1 | scope thư viện chung '*', bảng base rỗng: Tổng 0 thật cả 2 tab |
| 18 | `SysDiagnosis_SurgeryGetGridJson` | /du-lieu-co-ban/chan-doan | BaseCrud tab phẫu thuật | keyword rỗng | none: Tổng 1 bản ghi — trang 1/1 | phân biệt lưới chẩn đoán phía trên (họ dot-2839) |
| 19 | `SysMedicine_GetGridJson` | /du-lieu-co-ban/danh-muc-thuoc | BaseCrud danh mục thuốc (+ /du-lieu-co-ban/thuoc zt Tất cả) | keyword rỗng, zt rỗng/tất cả | org: Tổng 304 bản ghi — trang 1/16 | 304 = org join, không so raw 308; không bề mặt scope * |
| 20 | `PharmacyDepartment_GetOpenMedicineGridJson` | /du-lieu-co-ban/khoa-duoc/danh-sach-mo | BaseCrud danh sách mở thuốc | keyword rỗng | org-join: Tổng 16 bản ghi — trang 1/1 | full-list trang 1/1 |
| 21 | `PharmacyWindow_GetWindowsInformation` | /du-lieu-co-ban/cua-so-phat-thuoc | BaseCrud cửa sổ phát thuốc | keyword rỗng | org: Tổng 2 bản ghi — trang 1/1 | scope org 2, không raw 4 |
| 22 | `AntibioticType_SelectGridList` | /du-lieu-co-ban/loai-khang-sinh | AntibioticTypeClient master-detail cấp 1/cấp 2 | cấp 1 lúc mở trang; chọn nhóm Cephalosporin xem cấp 2 | level1-root: 3 dòng hiện (không nhãn Tổng)<br>level2-sample-ceph: 1 dòng hiện (không nhãn Tổng) | không có nhãn Tổng/pager trên UI — web-checker đếm dòng hiện + ghi gap nhãn, không kết luận Tổng 0; lỗi tải = chưa xác định được rỗng |
| 23 | `SysMedicineElectronicPrescription_GetGridJson` | /du-lieu-co-ban/don-thuoc-dien-tu | BaseCrud đơn thuốc điện tử | genname/medListCodg/listType/zt rỗng | sett-all: Tổng 1 bản ghi — trang 1/1 | bảng Sett, scope none |
| 24 | `SysChargeClassification_GetTreeGridJson` | /thanh-toan/danh-muc-phan-loai-phi | BaseCrud cây phân loại phí | keyword rỗng; node cây | org: Tổng 1 bản ghi — trang 1/1 | xt_sffl nay có seed ZZFAKE139: Tổng 1, không còn 502 |
| 25 | `SysChargeItem_GetGridJson` | /thanh-toan/hang-muc-phi | BaseCrud hạng mục phí zt=1 (+ danh-muc-thu-phi/vat-tu, tab thư viện chung) | org: keyword rỗng zt=1; tab chung: sfdl rỗng | org-zt1: Tổng 5854 bản ghi — trang 1/293<br>star-base: Tổng 0 bản ghi — trang 1/1 | org Tổng 5854 trang 1/293; tab chung scope * bảng base Tổng 0 — ghi rõ chỗ gọi |
| 26 | `SysChargeCategoryTypeRelation_GetGridJson` | /thanh-toan/quan-he-phan-loai-phi | BaseCrud quan hệ phân loại phí | keyword rỗng | org: Tổng 47 bản ghi — trang 1/1 | full-list trang 1/1 |
| 27 | `SysMedicineAuthority_GetGridJson` | /thanh-toan/uy-quyen-thuoc | BaseCrud ủy quyền thuốc | keyword rỗng | org-zt1: Tổng 40 bản ghi — trang 1/1 | zt=1 org 40, không raw 43; full-list 1/1 |
| 28 | `SysMedicineAuthorityRelation_GetGridJson` | /thanh-toan/quan-he-uy-quyen-thuoc | BaseCrud quan hệ ủy quyền thuốc | keyword rỗng | org-staff: Tổng 9 bản ghi — trang 1/1 | đếm nhân viên org join |
| 29 | `SysWardRoom_GetGridJson` | /thanh-toan/phong-benh | BaseCrud phòng bệnh | keyword rỗng | org-join: Tổng 5 bản ghi — trang 1/1 | join khu/phòng/khoa |
| 30 | `SysWardBed_GetGridJson` | /thanh-toan/giuong-benh | BaseCrud giường bệnh | keyword rỗng | org-join: Tổng 20 bản ghi — trang 1/1 | join khu/phòng + cổng y tế |
| 31 | `GzybBaseInfo_CatalogueData` | /thanh-toan/co-so-bao-hiem-y-te | GzybCatalogueClient theo danh mục đã chọn | chọn lần lượt 12 tbname 1301..1314 (trừ 1304/1312), key rỗng | tbname-1301: Tổng 0 bản ghi — trang 1/1<br>tbname-1302: Tổng 0 bản ghi — trang 1/1<br>tbname-1303: Tổng 0 bản ghi — trang 1/1<br>tbname-1305: Tổng 0 bản ghi — trang 1/1<br>tbname-1306: Tổng 0 bản ghi — trang 1/1<br>tbname-1307: Tổng 0 bản ghi — trang 1/1<br>tbname-1308: Tổng 0 bản ghi — trang 1/1<br>tbname-1309: Tổng 0 bản ghi — trang 1/1<br>tbname-1310: Tổng 0 bản ghi — trang 1/1<br>tbname-1311: Tổng 0 bản ghi — trang 1/1<br>tbname-1313: Tổng 0 bản ghi — trang 1/1<br>tbname-1314: Tổng 0 bản ghi — trang 1/1 | idle chưa chọn danh mục không nhãn đếm (prompt chọn); từng tbname Tổng 0 thật trang 1/1 |
| 32 | `RehabChargeClassification_GetRehabChargeClassificationList` | /phuc-hoi/phan-loai-phi | BaseCrud phục hồi phân loại phí | keyword rỗng | org: Tổng 1 bản ghi — trang 1/1 | org 1, không raw 8; full-list 1/1 |
| 33 | `RehabChargeItem_GetRehabChargeItemList` | /phuc-hoi/hang-muc-phi | BaseCrud phục hồi hạng mục phí | keyword rỗng | org-join: Tổng 1 bản ghi — trang 1/1 | org join 1, không raw 12; full-list 1/1 |
| 34 | `RehabChargeItemComparison_GetRehabChargeItemComparisonList` | /phuc-hoi/doi-chieu-hang-muc | BaseCrud phục hồi đối chiếu hạng mục | keyword rỗng | org-join: Tổng 0 bản ghi — trang 1/1 | org join 0 thật (raw 4 ngoài org) |

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn kỳ
vọng 34 họ đã khóa code/doc/test nhưng chưa đối chiếu live;
web-checker chạy bảng trên sau merge + rebuild (desktop +
mobile, 0 POST ghi) mới xét promote, quyết định thuộc
parent/controller. Gap nhãn Antibiotic + mô tả Organize "0 dòng"
cần slice src riêng nếu parent muốn sửa UI. Worker không
login/build/deploy/merge/push/xóa MVC và không tự promote.

## Cập nhật dot-2888 (review158, X-36 11 dòng lệch r157: defect nhãn vs tab/chọn)

Audit tại base V2.2 `df387ed34` (Planning → Review → Development →
Testing → Review; senior tự approve, ghi tại đây và trong lock
test dot2888; disjoint chỉ doc này + count-label code liên quan +
test mới, không middleware/Shell/session/denominators): web-check
r157 đối chiếu 34 action/41 dòng scope — khớp 25, **lệch 11**,
n/a 5. Phân loại từng dòng lệch dưới đây: **defect thật** đã sửa
code trong slice này, dòng **cần live** tab/chọn exercised thuộc
web-checker vòng này (code đã đúng scope, sweep r157 chưa thao
tác nên lấy nhãn mặc định/nhãn lưới khác trên cùng trang), và
dòng **không có bề mặt UI** không tính lệch live. Nghiên cứu mẫu
master-data HIS + DataTables/jqGrid: mỗi lưới/panel một nhãn đếm
bền vững 3 trạng thái gắn testid riêng; chưa chọn cha/tab/nguồn
= chưa xác định, không Tổng 0/rỗng giả.

Defect thật đã sửa: (1) Antibiotic 2 panel không có nhãn Tổng
(gap dot-2885) — nay `antibiotic-group-count` /
`antibiotic-detail-count` hiện "Tổng N phân loại cấp 1/cấp 2"
(`pagedCountStateLabel` showPage:false; null/đang tải/lỗi chưa
xác định, rỗng thật Tổng 0, chưa chọn nhóm lớn ghi rõ chưa xác
định thay vì Tổng 0 từ `details=[]` khởi tạo); (2) mô tả trang
Organize "Lưới tổ chức hệ thống gốc 0 dòng" stale mâu thuẫn nhãn
cây Tổng 3 — đã bỏ, thay bằng ghi chú cây phía trên và lưới tra
cứu phía dưới là hai phạm vi khác nhau; (3) nhãn hệ thống
Combination và lưới lookup Organize thiếu testid nên sweep lấy
nhầm nhãn khác — nay `combination-system-count` (tách khỏi
`combination-yb-count`) và `organize-grid-count` (tách khỏi nhãn
cây BaseCrud phía trên). ModuleButton/ItemsData đã có testid
riêng từng scope (`module-button-modules-count` Tổng menu ≠
`module-button-count` Tổng nút; `items-type-count` Tổng số loại
≠ nhãn BaseCrud mục theo loại đã chọn) nên không sửa code.

| # | Action / scope (số scope dot-2873) | Phân loại | Kỳ vọng nhãn + thao tác live vòng này |
| ---: | --- | --- | --- |
| 1 | `Organize_GetGridJson` parent-null = 1 | defect thật phụ đã sửa (mô tả 0 dòng + thiếu testid); không cần chọn, lookup tự tải | đọc `organize-grid-count`: Trang 1/1 — 1 bản ghi; nhãn cây phía trên Tổng 3 bản ghi là scope tree-org khác, không so với dòng này |
| 2 | `ModuleButton_GetGridJson` sample-module2 = 3 | cần live chọn; không defect (nhãn mặc định Tổng 47 là `module-button-modules-count`, idle nút ghi chưa xác định) | chọn menu moduleId='2', đọc `module-button-count`: Tổng 3 nút chức năng (phiên gated fake r157 đã chứng Tổng 3, phiên demo chọn tay chưa exercised trong sweep) |
| 3 | `Combination_GetClxxList` type-qb = 8 | cần live chuyển tab; không defect (mặc định tab thuốc Tổng 304) | tab Đối mã vật tư, type Tất cả, keyword rỗng, đọc `combination-system-count`: Tổng 8 bản ghi · Trang 1/1 |
| 4 | `Combination_GetXmxxList` type-qb = 5854 | cần live chuyển tab; không defect | tab Đối mã hạng mục, type Tất cả, keyword rỗng, đọc `combination-system-count`: Tổng 5854 bản ghi · Trang 1/293 |
| 5 | `Combination_GetYpypxxList` ds2-top200 = 0 | cần live đổi nguồn + tìm; không defect (mặc định ds1 object vắng = chưa xác định, thuộc n/a r157) | tab Đối mã thuốc, Nguồn dữ liệu = Thư mục tải BHYT, bấm Tìm kiếm BHYT lọc rỗng, đọc `combination-yb-count`: Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc) |
| 6 | `Combination_GetYbclxxList` ds2-top200 = 0 | cần live chuyển tab + đổi nguồn + tìm; không defect | tab Đối mã vật tư, Nguồn = Thư mục tải BHYT, Tìm BHYT lọc rỗng: Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc) |
| 7 | `Combination_GetYbxmxxList` ds2-top200 = 0 | cần live chuyển tab + đổi nguồn + tìm; không defect | tab Đối mã hạng mục, Nguồn = Thư mục tải BHYT, Tìm BHYT lọc rỗng: Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc) |
| 8 | `ItemsData_GetGridJson` org-sample-jytj = 24 | cần live chọn loại; không defect (nhãn mặc định Tổng 72 là `items-type-count` số loại) | chọn loại jytj trong cây Loại từ điển, đọc nhãn BaseCrud phía dưới: Tổng 24 bản ghi — trang 1/1 |
| 9 | `ItemsData_GetGridJson` star-sample-jytj = 0 | không có bề mặt UI (không config libraryScope) — n/a live, chỉ scope DB dot-2873, không tính lệch | không live-check dòng này; kỳ vọng scope star Tổng 0 chỉ để đối chiếu DB |
| 10 | `AntibioticType_SelectGridList` level1-root = 3 | defect thật đã sửa (thiếu nhãn Tổng); cần live đọc lại sau rebuild, không cần chọn | mở trang, đọc `antibiotic-group-count`: Tổng 3 phân loại cấp 1 |
| 11 | `AntibioticType_SelectGridList` level2-sample-ceph = 1 | defect thật đã sửa + cần live chọn nhóm | chọn nhóm Cephalosporin, đọc `antibiotic-detail-count`: Tổng 1 phân loại cấp 2; trước khi chọn nhãn ghi chưa chọn nhóm lớn — chưa xác định |

Tổng kết 11 dòng: 3 dòng defect thật đã sửa code (Antibiotic
×2 + Organize mô tả/testid), 8 dòng cần live tab/chọn exercised
vòng này (ModuleButton chọn module2, Combination chuyển tab
×2 + ds2 ×3, ItemsData chọn jytj, Antibiotic cấp 2 chọn
Cephalosporin; Organize lookup + Antibiotic cấp 1 chỉ đọc lại
đúng testid sau rebuild), 1 dòng không có bề mặt UI
(ItemsData star) — các nhóm chồng nhau ở dòng Antibiotic cấp 2
và Organize nên không cộng máy móc thành 12. Live-check
write-free: desktop + mobile, keyword/lọc rỗng đúng cột thao
tác, **0 POST ghi**, không bấm Lưu/Xóa/Đồng bộ, ghi nhãn thật
theo đúng testid + rows trang 1 + BFF status; snapshot scope đo
r156 — DB/seed đổi thì đo lại trước khi kết luận lệch. Mục này
thay thế ghi chú Antibiotic "không nhãn Tổng" ở bảng dot-2885
(dòng 22) và residual gap nhãn/mô tả Organize cuối mục dot-2885;
registry `scripts/x36-count-scope-remaining.mjs`
(`antibiotic-rows`) ngoài phạm vi file slice này nên parent cập
nhật registry + kỳ vọng dot-2885 khi merge hoặc slice sau.
Khóa bởi
`tests/unit/dot2888-basehosp-review158-x36-tabs.test.ts`
(FAIL-on-base 4/5 trước sửa; test audit ModuleButton/ItemsData
đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn mới
Antibiotic/testid cần web-checker xác nhận live sau merge +
rebuild cùng 8 dòng tab/chọn trên; worker không
login/build/deploy/merge/push/xóa MVC và không tự promote.

## Cập nhật dot-2895 (review159, X-36 nhãn 58 action + bảng 7 dòng exercised)

Audit tại base V2.2 `ed273f1b3` (Planning → Review → Development →
Testing → Review; senior tự approve, ghi tại đây và trong lock
test dot2895; disjoint chỉ component nhãn count + doc này + test
mới, không Shell/middleware/session): từ dot-2888 (3 defect nhãn
đã sửa, 7 dòng thiếu exercised, 1 n/a ItemsData star) audit nốt
bề mặt nhãn Tổng của 58 action paged — BaseCrud (54 chỗ gọi
listAction) + 12 paged client riêng (Role/Combination×7/
ModuleButton/OrganizeLookup/Gzyb/Antibiotic). Họ đã đúng testid
riêng từng scope: `vai-tro-count`, `combination-system-count`/
`combination-yb-count`, `module-button-count` (≠
`module-button-modules-count`), `organize-grid-count` (≠ nhãn cây
BaseCrud), `antibiotic-group-count`/`antibiotic-detail-count`,
`items-type-count` (≠ mục theo loại). Nghiên cứu mẫu
DataTables/jqGrid + master-data HIS: mỗi lưới một nhãn đếm bền
vững 3 trạng thái gắn testid riêng; trang nhiều lưới scope theo
section `aria-label=config.title`; dữ liệu lọc cũ không hiện
dưới nhãn lọc mới.

Defect thật còn lại đã sửa: (1) nhãn Tổng chính BaseCrudClient
không testid — trang nhiều lưới (chan-doan chẩn đoán/phẫu thuật,
nhan-vien panel HisDoctor + Quản trị nhân viên, nguoi-dung
UsersClient/AdminReset + Quản trị người dùng, to-chuc cây +
lookup, tu-dien số loại + mục theo loại, thu-vien-chung từng
tab) sweep lấy nhầm nhãn lưới khác, đúng họ conflated dot-2888
đã sửa cho Combination/Organize nhưng chưa sửa lưới dùng chung;
nay `base-crud-count`, driver đọc trong
`section[aria-label="<title>"]`. (2) GzybCatalogueClient nhãn
Tổng không testid; nay `gzyb-count`. (3) AdminResetPasswordClient
tìm lại giữ Tổng + options của từ khóa cũ suốt lúc tải (residual
dot-2870); nay xóa records/options về null trước fetch, nhãn ghi
"Đang tải — chưa xác định tổng số người dùng.", lỗi/rỗng thật
giữ nguyên 3 trạng thái. Không hardcode số demo, không đổi
payload/nghiệp vụ/scope backend.

### Bảng 7 dòng exercised cho web-checker (driver thao tác chính xác)

Write-free, desktop + mobile, phiên demo org DY, keyword/lọc
rỗng, **0 POST ghi**, không bấm Lưu/Xóa/Đồng bộ/Đối mã; chờ nhãn
hết trạng thái Đang tải/chưa xác định rồi mới đọc; ghi nhãn thật
theo đúng testid + rows trang 1 + BFF status. Snapshot scope đo
r156 — DB/seed đổi thì đo lại bằng script dot-2873 trước khi kết
luận lệch. Combination: mỗi tab mount lại (`key=active.id`) nên
type/keyword/Nguồn dữ liệu reset mặc định (type Tất cả `qb`,
Nguồn `1` Chế độ xem hệ thống) — phải đặt lại Nguồn ở từng tab;
không bấm dòng hệ thống (bấm dòng tự tra BHYT theo mã dòng, làm
lệch lọc rỗng của dòng ds2). Nút tra BHYT ghi "Tìm kiếm" trong
form `aria-label="Tìm kiếm <Thuốc/Vật tư/Hạng mục> BHYT"`, phân
biệt nút Tìm kiếm của form hệ thống phía trên.

| # | Action / scope | Route + thao tác driver chính xác | Đọc nhãn | Kỳ vọng |
| ---: | --- | --- | --- | --- |
| 1 | `ModuleButton_GetGridJson` sample-module2 = 3 | `/to-chuc/nut-chuc-nang`: chờ `#module-button-module` hết disabled, chọn option `value='2'` (selectOption value, không chọn theo text vì tên menu trùng/thụt cấp) | `module-button-count` (không đọc `module-button-modules-count` Tổng menu) | Tổng 3 nút chức năng |
| 2 | `Combination_GetClxxList` type-qb = 8 | `/to-chuc/to-hop`: bấm `#combination-tab-vat-tu` (Đối mã vật tư), giữ radio Tất cả + `#combination-keyword-vat-tu` rỗng, chờ tải xong | `combination-system-count` | Tổng 8 bản ghi · Trang 1/1 |
| 3 | `Combination_GetXmxxList` type-qb = 5854 | `/to-chuc/to-hop`: bấm `#combination-tab-hang-muc` (Đối mã hạng mục), radio Tất cả + `#combination-keyword-hang-muc` rỗng | `combination-system-count` | Tổng 5854 bản ghi · Trang 1/293 |
| 4 | `Combination_GetYpypxxList` ds2-top200 = 0 | tab mặc định `#combination-tab-thuoc`: đặt `#combination-datasource-thuoc` = `2` (Thư mục tải BHYT), giữ `#combination-gjybdm-thuoc`/`#combination-pzwh-thuoc`/`#combination-ypmc-thuoc` rỗng, bấm Tìm kiếm trong form "Tìm kiếm Thuốc BHYT" | `combination-yb-count` | Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc) |
| 5 | `Combination_GetYbclxxList` ds2-top200 = 0 | bấm `#combination-tab-vat-tu` rồi đặt lại `#combination-datasource-vat-tu` = `2` (Thư mục tải BHYT, reset sau chuyển tab), lọc BHYT rỗng, Tìm kiếm form "Tìm kiếm Vật tư BHYT" | `combination-yb-count` | Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc) |
| 6 | `Combination_GetYbxmxxList` ds2-top200 = 0 | bấm `#combination-tab-hang-muc` rồi đặt lại `#combination-datasource-hang-muc` = `2` (Thư mục tải BHYT), lọc BHYT rỗng, Tìm kiếm form "Tìm kiếm Hạng mục BHYT" | `combination-yb-count` | Tổng 0 dòng BHYT (tối đa 200 dòng như hệ thống gốc) |
| 7 | `ItemsData_GetGridJson` org-sample-jytj = 24 | `/tu-dien`: gõ `jytj` vào `#items-type-filter`, bấm treeitem chứa `(jytj)` trong cây Loại từ điển, chờ section Quản trị mục từ điển hiện, keyword lưới mục rỗng | `section[aria-label="Quản trị mục từ điển"] [data-testid="base-crud-count"]` (không đọc `items-type-count` số loại) | Tổng 24 bản ghi — trang 1/1 |

Đọc lại kèm theo (không thuộc 7 dòng): Organize
`organize-grid-count` Trang 1/1 — 1 bản ghi tách nhãn cây
`section[aria-label="Quản lý tổ chức"]` `base-crud-count` Tổng 3;
Antibiotic `antibiotic-group-count` Tổng 3 phân loại cấp 1, chọn
Cephalosporin đọc `antibiotic-detail-count` Tổng 1 phân loại
cấp 2; Gzyb chọn tbname đọc `gzyb-count` Tổng 0 từng danh mục;
AdminReset tìm từ khóa ZZ không khớp: lúc tải nhãn chưa xác
định, xong Tổng 0 người dùng + "Chưa có người dùng nào.".
Khóa bởi
`tests/unit/dot2895-basehosp-review159-x36-labels.test.ts`
(FAIL-on-base 4/5 trước sửa; test audit họ đã đúng PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn/testid
mới + 7 dòng exercised cần web-checker xác nhận live sau merge +
rebuild (desktop + mobile, 0 POST ghi) mới xét promote, quyết
định thuộc parent/controller; registry
`scripts/x36-count-scope-remaining.mjs` kỳ vọng Antibiotic
(`antibiotic-rows`) vẫn ngoài disjoint slice này, parent cập
nhật khi merge. Worker không login/DB/deploy/merge/push/xóa MVC
và không tự promote.

## Cập nhật dot-2904 (review160, X-36 selector/label tab-chọn còn lại)

Audit tại base V2.2 `079103f3a` (Planning → Review →
Development → Testing → Review; senior tự approve, ghi tại đây
và trong lock test dot2904; disjoint chỉ component tab/select
nhãn + doc này + test mới, không Shell/middleware/session,
không đụng AntibioticTypeClient thuộc slice1 vòng này):
dot-2888/dot-2895 đã khóa Combination/ModuleButton/ItemsData/
Organize/Gzyb/AdminReset và web-checker r159 exercised PASS 8/9
(Antibiotic FAIL dữ liệu không hợp lệ — slice1 chẩn đoán).
Còn lại bề mặt tab-chọn chưa có bảng live chính xác:
CommonLibraryTabs 5 tab, WardBed 2 tab + select khu, và select
chọn ProductUnit/Agri/WardHead/UserSelectorTree. Nghiên cứu mẫu
HIS master-data + APG tablist: mỗi tab/panel/select-chọn một
selector bền vững (id + data-testid), một nhãn đếm đúng scope
đang chọn; panel không có endpoint đọc ghi chưa xác định,
không Tổng 0/rỗng giả; nhãn toàn trang không thay nhãn theo
khu/tab đang chọn.

Defect thật đã sửa: (1) WardBed panel giường không nhãn đếm
theo khu đang chọn — chỉ nhãn toàn trang `ward-bed-count`
không đổi khi đổi `#ward-bed-area`, sweep không phân biệt
scope; nay `ward-bed-area-count` "Tổng N giường đang có bệnh
nhân — <khu>" (rỗng thật của khu Tổng 0 tại đây), panel chờ
xếp thêm `ward-bed-waiting-count` "Chưa xác định tổng số chờ
xếp giường — chưa có điểm cuối đọc yêu cầu giường." thay vì
chỉ câu rỗng đọc như đã đo 0. (2) 4 select chọn không
id/testid (driver bám text nhãn, dễ conflated trang nhiều
select): nay `#product-unit-select`, `#agri-select`,
`#ward-head-role-select`, `#user-selector-callback-type` kèm
data-testid trùng tên; nhãn đếm `product-unit-count`/
`agri-count`/`ward-head-count` giữ nguyên. (3) Tab
CommonLibrary thiếu data-testid: nay
`common-library-tab-<yp|sfdl|hc|sfxm|yzpc>` trùng id sẵn có,
panel `aria-labelledby` tab active, mỗi tab mount lại
`key=active` nên keyword/lọc reset — driver đặt lại lọc rỗng
từng tab. Không hardcode số demo, không đổi
payload/nghiệp vụ/scope backend.

### Bảng live-check cho web-checker (driver thao tác chính xác)

Write-free, desktop + mobile, phiên demo org DY, keyword/lọc
rỗng, **0 POST ghi**, không bấm Lưu/Xóa/Đồng bộ/Thêm/Sửa; chờ
nhãn hết Đang tải/chưa xác định rồi mới đọc (trừ dòng chờ xếp
kỳ vọng chưa xác định cố định); ghi nhãn thật theo đúng
selector + rows trang 1 + BFF status + aria-selected tab
active. Snapshot scope đo r151/r156 — DB/seed đổi thì đo lại
trước khi kết luận lệch. Sett.API shed thì WardBed ghi
chưa-exercised trung thực, không suy PASS từ nhãn tĩnh.

| # | Bề mặt | Route + thao tác driver chính xác | Đọc nhãn | Kỳ vọng |
| ---: | --- | --- | --- | --- |
| 1 | CommonLibrary tab yp | `/he-thong/thu-vien-chung`: tab mặc định `#common-library-tab-yp` (Thuốc cơ bản, aria-selected=true), lọc zt/zxyfl Tất cả, keyword rỗng | `section[aria-label="Thư viện dùng chung"] [data-testid="base-crud-count"]` | Tổng 0 bản ghi — trang 1/1 (star-yp r156, bảng base rỗng thật) |
| 2 | CommonLibrary tab sfdl | bấm `#common-library-tab-sfdl` (Nhóm thu phí lớn cơ bản), keyword rỗng | `section[aria-label="Nhóm thu phí lớn cơ bản"] [data-testid="base-crud-count"]` | Tổng 0 (star-base xt_sfdl_base r151); nếu khác ghi nhãn thật + BFF status, không tự kết luận |
| 3 | CommonLibrary tab hc | bấm `#common-library-tab-hc` (Vật tư cơ bản, dlCode='18'), keyword rỗng | `section[aria-label="Vật tư cơ bản"] [data-testid="base-crud-count"]` | Tổng 0 bản ghi — trang 1/1 (star-hc-dl18 r156) |
| 4 | CommonLibrary tab sfxm | bấm `#common-library-tab-sfxm` (Hạng mục thu phí cơ bản), keyword rỗng | `section[aria-label="Hạng mục thu phí cơ bản"] [data-testid="base-crud-count"]` | Tổng 0 (star-base xt_sfxm_base r156) |
| 5 | CommonLibrary tab yzpc | bấm `#common-library-tab-yzpc` (Tần suất y lệnh), keyword rỗng | `section[aria-label="Tần suất y lệnh"] [data-testid="base-crud-count"]` | Đối chiếu registry star=0 (r151) nhưng mẫu live r100 rows=25 — ghi nhãn thật; nếu 25 là lệch scope org-session vs '*' cần chẩn đoán riêng, không tính PASS máy móc |
| 6 | WardBed tất cả khu | `/thanh-toan/giuong-benh`: giữ `#ward-bed-area` = Tất cả các khu, tab `#ward-bed-tab-giuong` | `ward-bed-count` + `ward-bed-area-count` + số ô `[data-testid^="bed-cell-"]` | area-count N = số ô giường; N = M bệnh nhân trong ward-bed-count; hậu tố "— Tất cả các khu" |
| 7 | WardBed chọn 1 khu | đặt `#ward-bed-area` = option khu đầu tiên có giá trị khác Tất cả (selectOption theo value), chờ panel cập nhật | `ward-bed-area-count` + heading panel + số ô giường | N = số ô giường của khu, N ≤ M toàn trang, hậu tố đúng tên khu đã chọn; ward-bed-count toàn trang không đổi |
| 8 | WardBed chờ xếp | bấm `#ward-bed-tab-cho-xep` | `ward-bed-waiting-count` | "Chưa xác định tổng số chờ xếp giường — chưa có điểm cuối đọc yêu cầu giường."; không hiện Tổng 0 |
| 9 | ProductUnit chọn | `/san-pham/don-vi-san-pham`: chờ `product-unit-count` hết chưa xác định, chọn option thứ 2 của `#product-unit-select` (nếu có ≥2 option; 1 option ghi chưa-exercised chọn) | `product-unit-count` + `#product-unit-fill-preview-title` | Preview hiện đúng đơn vị đã chọn; count scope toàn bộ hiệu lực không đổi theo lựa chọn |
| 10 | Agri chọn | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep`: chọn option thứ 2 của `#agri-select` (nếu có) | `agri-count` + `#agri-fill-preview-title` | Preview đúng phân loại đã chọn; count không đổi theo lựa chọn |
| 11 | WardHead vai | `/thanh-toan/khu-phong`: đổi `#ward-head-role-select` sang vai còn lại rồi trả về vai đầu | `ward-head-count` | Nhãn đếm cập nhật theo vai (hoặc chưa xác định lúc tải rồi số thật), không giữ số vai cũ dưới nhãn vai mới |

Đọc lại kèm theo: Combination 3 tab + ds2 và ModuleButton/
ItemsData/Organize/Gzyb/AdminReset theo bảng dot-2895 (r159 đã
PASS 8/9); Antibiotic thuộc slice1 vòng này, không đọc kết
luận từ slice5. Khóa bởi
`tests/unit/dot2904-basehosp-review160-x36-tabs-live.test.ts`
(FAIL-on-base 4/5 trước sửa; test audit Combination đã đúng
PASS cả base).

Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn/
selector mới + bảng trên cần web-checker xác nhận live sau
parent merge + rebuild (desktop + mobile, 0 POST ghi) cùng
kết quả Antibiotic slice1 mới xét promote, quyết định thuộc
parent/controller. Worker không login/DB/deploy/merge/push/
xóa MVC và không tự promote.

## Cập nhật dot-2913 (review161, X-36 tab 11 dòng — slice6b, respawn audit dot-2911)

Audit tại base V2.2 `986cb168e` (Planning → Review →
Development → Testing → Review; senior tự approve, ghi tại đây
và trong lock test dot2913; disjoint chỉ
WardHead/ProductUnit/Agri/WardBed + doc này + lock test mới +
cập nhật lock dot2730, không đụng Antibiotic thuộc slice1,
không Shell/middleware/session). 5 defect nhãn/scope của bảng
11 dòng dot-2904 đã sửa: (1) WardHead nhãn Tổng gắn hậu tố
"— vai <loadedXz>"; đổi `#ward-head-role-select` sang vai khác
mà chưa bấm `#ward-head-load-btn` thì nhãn ghi "Chưa tải vai …
— chưa xác định tổng số nhân viên vai này (đang hiện Tổng N …
— vai <đã tải>…)", không để số cũ đứng dưới scope mới.
(2) Preview stale theo từ khóa: đổi keyword xóa selection cả
3 họ ProductUnit/Agri/WardHead (như load dot-2673), preview/
announcer không hiện dòng ngoài scope lọc. (3) Selector còn
thiếu: `#product-unit-keyword`, `#agri-keyword`,
`#ward-head-keyword` (+data-testid trùng tên) và
`product-unit-filtered-count`/`agri-filtered-count`/
`ward-head-filtered-count` cho dòng "{filtered} … khớp", phân
biệt scope lọc với nhãn Tổng toàn bộ. (4) WardBed nhãn toàn
trang bỏ "có giường": `ward-bed-count` M = mọi bệnh nhân nội
trú Sett trả, `ward-bed-area-count` N = ô giường lọc cw+zyh
nên N ≤ M (supersede nhãn dot-2730, lock đã cập nhật ghi chú);
thêm `ward-bed-relations-count` "Tổng N dòng quan hệ khoa–khu"
riêng. (5) Bảng live dưới đính chính thao tác dot-2904 dòng
6/9/10/11: select chọn chỉ mount sau khi bấm load-btn và tải
xong, chọn option value khác rỗng đầu tiên (option đầu là
prompt `==Vui lòng chọn==`), đổi vai WardHead không tự tải.
Không hardcode số demo, không đổi payload/nghiệp vụ/scope
backend.

### Bảng live-check 11 dòng đã đính chính (thay bảng dot-2904)

Write-free desktop+mobile, phiên demo org DY, **0 POST ghi**,
không bấm Lưu/Xóa/Đồng bộ/Thêm/Sửa; chờ nhãn hết Đang
tải/chưa xác định rồi mới đọc (trừ dòng chờ xếp + dòng WardHead
chưa tải vai mới kỳ vọng chưa xác định); ghi nhãn thật theo
selector + rows + BFF status + aria-selected. Sett shed thì
WardBed ghi chưa-exercised trung thực.

| # | Bề mặt | Thao tác chính xác | Đọc nhãn | Kỳ vọng |
| ---: | --- | --- | --- | --- |
| 1 | CommonLibrary yp | `/he-thong/thu-vien-chung` tab mặc định `#common-library-tab-yp`, lọc Tất cả, keyword rỗng | `section[aria-label="Thư viện dùng chung"] [data-testid="base-crud-count"]` | Tổng 0 — trang 1/1 (star-yp) |
| 2 | CommonLibrary sfdl | bấm `#common-library-tab-sfdl`, keyword rỗng | section "Nhóm thu phí lớn cơ bản" base-crud-count | Tổng 0 (star-base); khác thì ghi thật+BFF |
| 3 | CommonLibrary hc | bấm `#common-library-tab-hc` (dlCode 18), zt Tất cả | section "Vật tư cơ bản" base-crud-count | Tổng 0 — trang 1/1 |
| 4 | CommonLibrary sfxm | bấm `#common-library-tab-sfxm`, sfdl prompt rỗng | section "Hạng mục thu phí cơ bản" base-crud-count | Tổng 0 (star-base) |
| 5 | CommonLibrary yzpc | bấm `#common-library-tab-yzpc`, keyword rỗng | section "Tần suất y lệnh" base-crud-count | registry star=0 vs mẫu r100 rows=25: ghi thật, 25 = lệch scope cần chẩn đoán, không PASS máy móc |
| 6 | WardBed tất cả khu | `/thanh-toan/giuong-benh`, `#ward-bed-area`=Tất cả, tab `#ward-bed-tab-giuong` | `ward-bed-count` M + `ward-bed-area-count` N + đếm ô bed-cell | N = số ô giường, N ≤ M, hậu tố "— Tất cả các khu", nhãn toàn trang "M bệnh nhân nội trú"; `ward-bed-relations-count` Tổng riêng |
| 7 | WardBed chọn 1 khu | selectOption `#ward-bed-area` value khu đầu khác Tất cả | `ward-bed-area-count` + ô giường | N = ô giường khu, N ≤ M, hậu tố đúng tên khu, nhãn toàn trang không đổi |
| 8 | WardBed chờ xếp | bấm `#ward-bed-tab-cho-xep` | `ward-bed-waiting-count` | "Chưa xác định tổng số chờ xếp giường…", không Tổng 0 |
| 9 | ProductUnit chọn | `/san-pham/don-vi-san-pham`: bấm `#product-unit-load-btn`, chờ `product-unit-count` Tổng N, chọn option value khác rỗng đầu tiên của `#product-unit-select` (≥1; 0 ghi chưa-exercised) | count + `product-unit-filtered-count` + `#product-unit-fill-preview-title` | preview đúng đơn vị chọn; Tổng không đổi theo chọn; gõ `#product-unit-keyword` lọc mất dòng chọn → preview biến mất |
| 10 | Agri chọn | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep`: bấm `#agri-load-btn`, chờ `agri-count`, chọn option value khác rỗng đầu tiên `#agri-select` | count + `agri-filtered-count` + `#agri-fill-preview-title` | như dòng 9 với `#agri-keyword` |
| 11 | WardHead vai | `/thanh-toan/khu-phong`: bấm `#ward-head-load-btn` tải vai đầu, đọc count; đổi `#ward-head-role-select` vai khác **chưa bấm Tải** đọc lại; rồi bấm Tải, chờ xong; trả vai đầu + bấm Tải lại | `ward-head-count` + `ward-head-filtered-count` | sau tải: Tổng N — vai đã tải; đổi select chưa tải: ghi chưa xác định vai mới (không giữ số cũ dưới scope mới); tải xong số theo vai mới; gõ `#ward-head-keyword` sau khi chọn dòng → preview biến mất |

Khóa bởi
`tests/unit/dot2913-basehosp-review161-x36-tabs.test.ts`
(FAIL-on-base 5/5 trước sửa) + lock dot2730 đã cập nhật
supersede nhãn WardBed. Residual trung thực không đổi:
**X-36 giữ PARTIAL** — nhãn/selector mới + bảng đính chính cần
web-checker xác nhận live sau parent merge + rebuild
(desktop + mobile, 0 POST ghi) cùng kết quả Antibiotic slice1
mới xét promote, quyết định thuộc parent/controller. Worker
không login/DB/deploy/merge/push/xóa MVC và không tự promote.

## Cập nhật dot-2917 (review162, X-36 tab 11 dòng đính chính sau live r161)

Audit tại base V2.2 `7b7cdbe0e` (Planning → Review →
Development → Testing → Review; senior tự approve, ghi tại đây
và trong lock test dot2917; disjoint chỉ
WardBed/ProductUnit/Agri + doc này + lock test mới + thu hẹp
lock dot2730, không Shell/middleware/session, không bật
Sett/API khác, không login/DB/deploy). Live r161 (bảng
dot-2904 cũ): CommonLibrary 5 tab + WardHead exercised PASS
6/11; 5 dòng chưa exercised gồm WardBed 3 dòng (Sett shed,
trang lỗi toàn màn, không option khu/tab chờ xếp) và
ProductUnit/Agri (nhãn "Chưa tải danh sách — chưa xác định…",
options rỗng). Chẩn đoán code/data thật, không bịa số:

1. **ProductUnit/Agri options rỗng = chưa bấm Tải, không phải
   data rỗng.** Nhãn r161 "Chưa tải danh sách" chứng minh driver
   chưa bấm `#product-unit-load-btn`/`#agri-load-btn` (bước
   dot-2913 đã đính chính nhưng live r161 chạy bảng dot-2904 cũ
   thiếu bước này). Defect selector thật: select chỉ mount khi
   `rows.length > 0` nên chưa tải/đang tải/lỗi/rỗng thật đều
   vắng mặt giống nhau, driver không phân biệt được. Đã sửa:
   `#product-unit-select`/`#agri-select` luôn mounted, disabled
   tới khi có dòng khớp, prompt ghi rõ trạng thái ("Chưa tải
   danh sách — bấm nút Tải phía trên" / đang tải / không tải
   được—chưa xác định / rỗng thật / lọc rỗng / `==Vui lòng
   chọn==`), kèm `product-unit-empty`/`agri-empty` cho rỗng
   thật. Data đã đo trước đây, không suy thêm: lưới
   ProductUnit `wz_unit` Tổng 48 (r151, không lọc tổ chức),
   select là tập con `zt="1"` **chưa đo riêng**; lưới Agri tổ
   chức phiên scoped 1/9 raw (r151), select `OrganizeId` phiên
   + `zt="1"` là tập con của 1 dòng đó, **chưa đo `zt`** nên
   không kết luận Tổng select của hai họ trước live.
2. **WardBed Sett shed = residual, không PASS.** Defect thật:
   `fetchAll` Promise.all all-or-nothing — Sett.API shed làm
   mất cả khu bệnh + quan hệ khoa–khu BaseAPI vẫn khả dụng, tab
   chờ xếp/nhãn theo khu/relations không mount. Đã sửa: 3 nguồn
   tải độc lập (allSettled); Sett lỗi thì `ward-bed-count` +
   `ward-bed-area-count` ghi chưa xác định (không Tổng 0/rỗng
   giả, `bed-grid-unavailable` thay `bed-grid-empty`, widget
   khu "Chưa xác định"), banner `ward-bed-sett-error` ghi rõ
   Sett.API không khả dụng (có thể đang tắt/shed); khu/quan hệ
   BaseAPI hiện số thật (`ward-bed-relations-count`), tab
   `#ward-bed-tab-cho-xep` vẫn exercised được. Lỗi BaseAPI
   khu/quan hệ cũng ghi chưa xác định đúng scope
   (`ward-bed-area-error`/`ward-bed-relations-error`), không
   hiện rỗng giả. Dòng WardBed 6/7 chỉ PASS khi parent bật
   Sett.API một vòng exercised hoặc chấp nhận residual shed —
   worker không tự bật Sett, không suy PASS từ nhãn tĩnh.
3. WardHead r161 PASS trên bản cũ (đổi vai giữ Tổng 3);
   dot-2913 đã đổi ngữ nghĩa (đổi vai chưa bấm Tải ghi chưa xác
   định vai mới) nên dòng 11 phải exercised lại sau merge +
   rebuild, không kế thừa PASS r161.

### Bảng live-check 11 dòng đính chính (thay bảng dot-2913)

Write-free desktop+mobile, phiên demo org DY, **0 POST ghi**,
không bấm Lưu/Xóa/Đồng bộ/Thêm/Sửa; chờ nhãn hết Đang
tải/chưa xác định rồi mới đọc (trừ dòng chờ xếp + WardHead
chưa tải vai mới + WardBed khi Sett shed kỳ vọng chưa xác
định); ghi nhãn thật theo selector + rows + BFF status +
aria-selected. Sett shed thì WardBed ghi residual chưa
exercised dòng 6/7, dòng 8 vẫn đọc được.

| # | Bề mặt | Thao tác chính xác | Đọc nhãn | Kỳ vọng |
| ---: | --- | --- | --- | --- |
| 1 | CommonLibrary yp | `/he-thong/thu-vien-chung` tab mặc định `#common-library-tab-yp`, lọc Tất cả, keyword rỗng | `section[aria-label="Thư viện dùng chung"] [data-testid="base-crud-count"]` | Tổng 0 — trang 1/1 (r161 PASS, đọc lại) |
| 2 | CommonLibrary sfdl | bấm `#common-library-tab-sfdl`, keyword rỗng | section "Nhóm thu phí lớn cơ bản" base-crud-count | Tổng 0 (r161 PASS, đọc lại) |
| 3 | CommonLibrary hc | bấm `#common-library-tab-hc` (dlCode 18), zt Tất cả | section "Vật tư cơ bản" base-crud-count | Tổng 0 — trang 1/1 (r161 PASS, đọc lại) |
| 4 | CommonLibrary sfxm | bấm `#common-library-tab-sfxm`, sfdl prompt rỗng | section "Hạng mục thu phí cơ bản" base-crud-count | Tổng 0 (r161 PASS, đọc lại) |
| 5 | CommonLibrary yzpc | bấm `#common-library-tab-yzpc`, keyword rỗng | section "Tần suất y lệnh" base-crud-count | Tổng 0 khớp registry star (r161 live 0, hết lệch 25 cũ) |
| 6 | WardBed tất cả khu | `/thanh-toan/giuong-benh`, `#ward-bed-area`=Tất cả, tab `#ward-bed-tab-giuong` | `ward-bed-count` M + `ward-bed-area-count` N + đếm ô bed-cell + `ward-bed-relations-count` | Sett bật: N = số ô giường, N ≤ M, hậu tố "— Tất cả các khu". Sett shed: banner `ward-bed-sett-error`, count + area-count chưa xác định, relations Tổng thật, ghi residual chưa exercised — không PASS |
| 7 | WardBed chọn 1 khu | selectOption `#ward-bed-area` value khu đầu khác Tất cả | `ward-bed-area-count` + ô giường | Sett bật: N = ô giường khu, N ≤ M, hậu tố đúng tên khu. Sett shed: select khu vẫn chọn được (BaseAPI), area-count chưa xác định kèm tên khu, ghi residual |
| 8 | WardBed chờ xếp | bấm `#ward-bed-tab-cho-xep` (kể cả khi Sett shed) | `ward-bed-waiting-count` | "Chưa xác định tổng số chờ xếp giường…", không Tổng 0 |
| 9 | ProductUnit chọn | `/san-pham/don-vi-san-pham`: trước khi tải đọc prompt `#product-unit-select` disabled "Chưa tải danh sách — bấm nút Tải phía trên"; bấm `#product-unit-load-btn`, chờ `product-unit-count` Tổng N; N≥1 chọn option value khác rỗng đầu tiên; N=0 đọc `product-unit-empty` + prompt rỗng thật, ghi chưa-exercised chọn (không FAIL) | count + `product-unit-filtered-count` + `#product-unit-fill-preview-title` | preview đúng đơn vị chọn; Tổng không đổi theo chọn; gõ `#product-unit-keyword` lọc mất dòng chọn → preview biến mất. Không suy N từ lưới 48 (select tập con zt=1 chưa đo) |
| 10 | Agri chọn | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep`: prompt chưa tải như dòng 9; bấm `#agri-load-btn`, chờ `agri-count`; N≥1 chọn option value khác rỗng đầu tiên `#agri-select`; N=0 đọc `agri-empty` + prompt rỗng thật của tổ chức phiên, ghi chưa-exercised chọn | count + `agri-filtered-count` + `#agri-fill-preview-title` | như dòng 9 với `#agri-keyword`. Không suy N từ lưới scoped 1 (chưa đo zt của dòng đó) |
| 11 | WardHead vai | `/thanh-toan/khu-phong`: bấm `#ward-head-load-btn` tải vai đầu, đọc count; đổi `#ward-head-role-select` vai khác **chưa bấm Tải** đọc lại; rồi bấm Tải, chờ xong; trả vai đầu + bấm Tải lại | `ward-head-count` + `ward-head-filtered-count` | sau tải: Tổng N — vai đã tải; đổi select chưa tải: chưa xác định vai mới (không giữ số cũ dưới scope mới — khác PASS r161 bản cũ); tải xong số theo vai mới; gõ `#ward-head-keyword` sau khi chọn dòng → preview biến mất |

Khóa bởi
`tests/unit/dot2917-basehosp-review162-x36-tabs-correct.test.ts`
+ lock dot2730 thu hẹp assertion early-return (focus effect
`if (loading)` không phải early-return render; intent giữ
nguyên: không `return` sớm theo loading/lỗi toàn màn).
Residual trung thực không đổi: **X-36 giữ PARTIAL** — nhãn/
selector mới + bảng đính chính cần web-checker xác nhận live
sau parent merge + rebuild (desktop + mobile, 0 POST ghi);
WardBed dòng 6/7 còn residual Sett shed tới khi parent bật
Sett.API một vòng hoặc chấp nhận residual, mới xét promote,
quyết định thuộc parent/controller. Worker không
login/DB/deploy/merge/push/xóa MVC và không tự promote.
