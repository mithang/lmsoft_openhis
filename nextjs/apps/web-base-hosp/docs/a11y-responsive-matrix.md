# Ma trận a11y/responsive web-base-hosp (dot-2542, review81 X-21)

Audit tĩnh toàn portal tại V2.2 `970361f86` (68 page, 126 file tsx trong
`src/`), chuẩn đối chiếu WCAG 2.2 AA cho HIS/EMR SaaS: focus nhìn thấy
2.4.7, reflow 1.4.10, target ≥24px 2.5.8, label/aria/alt, `th scope`,
khung bảng cuộn ngang tới được bằng bàn phím, viewport không khóa zoom.
Đây là audit tĩnh + khóa test; screenshot desktop/mobile sau login toàn
trang vẫn thuộc web-checker (không login trong slice này).

## Số đếm audit (trước sửa)

| Hạng mục | Đếm |
| --- | ---: |
| page / tsx | 68 / 126 |
| button / input / select / textarea | 175 / 96 / 27 / 4 |
| label (bọc field 74 + htmlFor 36) | 110/110 có liên kết |
| aria-label / role | 85 / 51 |
| th có scope | 1/122 (component dùng chung 57 th, cục bộ trang 65 th) |
| table / caption | 26 / 2 |
| overflow-x-auto | 33 (1 file bảng cục bộ thiếu: ConsultClient 2 bảng) |
| focus: / focus-visible | 45 / 0 |
| outline-none | 12 (11 kèm focus ring, 1 h1 focus chương trình trang lỗi) |
| img có alt | 1/1 |
| tabIndex dương / a thiếu href | 0 / 0 |
| viewport tường minh | chưa khai (dựa mặc định Next) |

## Defect thật đã sửa trong component dùng chung (không Shell.tsx)

- `globals.css`: `:focus-visible` outline 2px toàn cục, `overflow-x: clip`
  guard tràn ngang (giữ sticky), `img,video` co giãn, reduced-motion.
- `layout.tsx`: `viewport` device-width/initialScale 1, không khóa zoom.
- 9 component bảng dùng chung (BaseCrudClient 48 trang, BaseDot160Tools,
  ChargeItemSearch, MaterialSearch, MedicineSearch, NoticeCenter,
  SupplierSearch, SysDictionary, WardBedClient): mọi `th scope="col"`,
  caption sr-only/aria-label cho từng bảng, khung `overflow-x-auto`
  thành `role="region"` + `tabIndex={0}` + aria-label để cuộn bằng phím.
- BaseCrudClient + BaseDot160Tools: input/nút có focus-visible ring;
  checkbox BaseCrud 20px → 24px (2.5.8); phân trang thành `nav`
  aria-label + tổng/trang `aria-live="polite"`.

## Residual (ngoài phạm vi component dùng chung, ghi trung thực)

- 65 `th` cục bộ theo trang chưa `scope` (xem cột ghi chú từng route,
  nặng nhất /du-lieu-co-ban/thuoc 25 th, /to-chuc/vai-tro 10 th).
- ConsultClient (/he-thong/tu-van) 2 bảng cục bộ chưa khung cuộn ngang.
- 2 `tr onClick` cục bộ (AntibioticTypeClient, CombinationClient) chưa
  có đường bàn phím tương đương trong chính dòng (nút thao tác trong
  dòng vẫn tới được — cần web-checker xác nhận từng trang).
- Chưa screenshot/audit live desktop+mobile toàn 68 trang, chưa kiểm
  contrast từng màu chữ, chưa screen-reader thật: X-21 giữ PARTIAL
  tới khi web-checker phủ live.

## Ma trận trang (68 route)

Cột bảng: số `<table>`/số `overflow-x-auto` trong page + client cục bộ
cùng thư mục (bảng của component dùng chung tính ở phần trên).

| Route | Component chính | h1 | Bảng/cuộn cục bộ | Ghi chú |
| --- | --- | --- | --- | --- |
| /chon-co-so | OrgsClient | có | 0/0 | — |
| /du-lieu-co-ban/cach-dung-thuoc | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/chan-doan | BaseCrudClient, DiagnoseLookup | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/chung-hau-dong-y | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/cua-so-phat-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/dan-toc | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/dang-bao-che | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode] | ChargeItemDetail | có | 0/0 | — |
| /du-lieu-co-ban/danh-muc-thu-phi | BaseCrudClient, ChargeItemSearch | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/danh-muc-thuoc/[ypCode] | MedicineDetail | có | 0/0 | — |
| /du-lieu-co-ban/danh-muc-thuoc | BaseCrudClient, MedicineSearch | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/don-thuoc-dien-tu | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/don-vi-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/khoa-duoc/danh-sach-mo | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/khoa-duoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/loai-khang-sinh | client cục bộ: AntibioticTypeClient | có | 1/1 | 3 th cục bộ chưa scope (residual) |
| /du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode] | SupplierDetail | có | 0/0 | — |
| /du-lieu-co-ban/nha-cung-cap-thuoc | BaseCrudClient, SupplierSearch | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/phan-loai-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/phuong-thuc-nhap-xuat | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/quoc-tich | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/thuoc | BaseCrudClient | có | 3/3 | 25 th cục bộ chưa scope (residual); hưởng sửa BaseCrud dot-2542 |
| /du-lieu-co-ban/vat-tu | BaseCrudClient, MaterialSearch | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /forbidden | tĩnh/Shell | — | 0/0 | — |
| /gioi-thieu | tĩnh/Shell | có | 0/0 | — |
| /he-thong/bao-cao | client cục bộ: ReportClient | có | 0/0 | — |
| /he-thong/cau-hinh-toan-cuc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /he-thong/dang-ky-truy-cap | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /he-thong/thu-vien-chung | CommonLibraryTabs | có | 0/0 | — |
| /he-thong/tu-van | client cục bộ: ConsultClient | có | 2/0 | bảng cục bộ chưa khung cuộn (residual ngoài component dùng chung); 7 th cục bộ chưa scope (residual) |
| /login | LoginForm | LoginForm | 0/0 | — |
| / | VisitNumChart | có | 0/2 | — |
| /phuc-hoi/doi-chieu-hang-muc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /phuc-hoi/hang-muc-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /phuc-hoi/phan-loai-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /san-pham/don-vi-san-pham | BaseCrudClient | có | 1/1 | 3 th cục bộ chưa scope (residual); hưởng sửa BaseCrud dot-2542 |
| /san-pham/loai-san-pham | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /san-pham/phuong-thuc-nhap-xuat | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/co-so-bao-hiem-y-te | client cục bộ: GzybCatalogueClient | có | 1/1 | 1 th cục bộ chưa scope (residual) |
| /thanh-toan/danh-muc-phan-loai-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/du-lieu-bao-hiem-y-te | tĩnh/Shell | có | 0/0 | — |
| /thanh-toan/giuong-benh | BaseCrudClient, WardBedClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/hang-muc-phi | BaseCrudClient, BaseDot160Tools | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/khu-phong | BaseCrudClient | có | 1/1 | 4 th cục bộ chưa scope (residual); hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/phan-loai-bao-hiem-nong-nghiep | BaseCrudClient | có | 1/1 | 5 th cục bộ chưa scope (residual); hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/phan-loai-phi-benh-an | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/phan-loai-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/phong-benh | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/quan-he-phan-loai-phi | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/quan-he-uy-quyen-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/tan-suat-y-lenh | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thanh-toan/uy-quyen-thuoc | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /thong-bao | NoticeSendForm, NoticeCenter, NoticeRealtime | có | 0/0 | — |
| /to-chuc/chuc-vu | BaseCrudClient, ChucVuClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/du-an | BaseCrudClient | có | 1/1 | 4 th cục bộ chưa scope (residual); hưởng sửa BaseCrud dot-2542 |
| /to-chuc/khoa-phong | BaseCrudClient, CatalogClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/menu | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/nguoi-dung/[account] | client cục bộ: UserDetailClient | có | 0/0 | — |
| /to-chuc/nguoi-dung | BaseCrudClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/nhan-vien | BaseCrudClient, BaseDot160Tools | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/nut-chuc-nang | client cục bộ: ModuleButtonClient | có | 1/1 | 1 th cục bộ chưa scope (residual) |
| /to-chuc | BaseCrudClient | có | 1/1 | 1 th cục bộ chưa scope (residual); hưởng sửa BaseCrud dot-2542 |
| /to-chuc/phan-quyen | client cục bộ: PermissionTreeClient | có | 0/0 | — |
| /to-chuc/to-hop | client cục bộ: CombinationClient | có | 1/1 | 1 th cục bộ chưa scope (residual) |
| /to-chuc/ung-dung | BaseCrudClient, SystemAppsClient | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /to-chuc/vai-tro | client cục bộ: PermissionTree, RoleClient, RoleUsersPanel | có | 1/1 | 10 th cục bộ chưa scope (residual) |
| /tu-dien/loai-tu-dien | BaseCrudClient, SysDictionary | có | 0/0 | hưởng sửa BaseCrud dot-2542 |
| /tu-dien | ItemsDataByType, SysDictionary | có | 0/0 | — |
