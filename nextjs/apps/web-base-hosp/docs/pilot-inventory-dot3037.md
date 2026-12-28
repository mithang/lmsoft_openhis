# Kiểm kê pilot dot-3037 — controller / action / page / BFF web-base-hosp

> Base V2.2 `65cc2fe64`, branch `dot-3037-basehosp-pilot-inventory`.
> Quy trình 6 bước: Planning (kiểm kê toàn bộ page/BFF/menu/legacy/
> allowlist/controller .NET còn lại, chỉ portal này) → Review (đối
> chiếu 61 href menu với 69 page, tìm route chết/link hỏng/nhãn sai)
> → Development (sửa defect chứng minh được trong `src/lib`) →
> Testing (test khóa `tests/unit/dot3037*` + vitest/eslint targeted +
> `count:inventory`) → Review (ghi residual ngoài phạm vi được phép
> sửa, không tự mở rộng) → Publishing (commit trên branch riêng,
> không merge/push — parent quyết).
> Mọi số dưới đây đếm lại từ code tại base trên, không chép từ tài
> liệu cũ. Tiếng Việt có dấu đầy đủ.

## 1. Số đếm chốt tại base `65cc2fe64`

| Hạng mục | Số thật | Cách đếm |
|---|---:|---|
| Page Next.js (`src/app/**/page.tsx`) | **69** (65 tĩnh + 4 động) | đếm file |
| Href menu đã biết (`KNOWN_NEXT_HREFS`) | **61**, duy nhất, 61/61 có page thật | `src/lib/dynamic-menu.ts` |
| Page tĩnh ngoài menu 61 href | **4**: `/doi-mat-khau`, `/du-lieu-co-ban/khoa-duoc/danh-sach-mo`, `/forbidden`, `/login` | hiệu tập hợp |
| Page động (chi tiết, không nằm trong menu) | **4**: `[sfxmCode]`, `[ypCode]`, `[gysCode]`, `[account]` | đếm file có `[` |
| BFF route (`src/app/**/route.ts`) | **41** route, **46** handler method | đếm file + method xuất khẩu |
| Allowlist action qua `/api/base` | **271** = đọc **170** + ghi **101**, giao nhau 0, thuộc **53** controller gốc | khóa `BASE_READ_ACTIONS`/`BASE_WRITE_ACTIONS` |
| Legacy redirect MVC → Next | **129** dòng, legacy duy nhất 129/129, đích 49 page, đích hỏng 0 | `src/lib/legacy-route-redirects.ts` |
| Action gốc Web MVC (ma trận verify386) | **502** = 358 signature khai báo + 144 kế thừa; ma trận 538 = 502 + 36 cross-cutting | hằng số `INVENTORY_COUNT` + fixture snapshot |
| Controller .NET còn lại (HOSP.API sau xóa Web MVC) | **18** file, **305** method public khai báo | đếm chữ ký, gồm dạng expression-bodied |
| Link nội bộ literal trong `src` | hỏng **0** (href/push/redirect/fetch `/api/...` đều khớp page hoặc BFF thật, kể cả mẫu động) | quét literal + khớp mẫu `[param]` |

Quan hệ 61 href ↔ 69 page khớp đúng: 69 = 61 href menu + 4 page
tĩnh ngoài menu (đăng nhập, cấm truy cập, đổi mật khẩu, danh sách
khoa dược mở — đều là trang luồng phụ, không phải mục menu theo
quyền) + 4 page chi tiết động. Không có href menu nào trỏ tới page
không tồn tại, và không có page tĩnh nghiệp vụ nào bị bỏ khỏi menu
ngoài 4 trang luồng phụ trên.

## 2. Defect thật đã sửa trong slice này

**Hằng số đếm page lệch 68 ≠ 69, làm `count:inventory` exit 1.**
Page `/doi-mat-khau` được thêm ở dot-2865 (X-26 MustChangePassword)
nhưng `INVENTORY_COUNT.pages` trong `src/lib/inventory-count.ts`
vẫn là 68 từ dot-2534. Chứng minh tại base: script
`scripts/count-inventory.mjs` in `expected.pages=68`,
`actual.pages=69`, `ok=false`, exit 1, và test dot-2534 đỏ ở cùng
chỗ. Đã sửa `pages: 68 → 69` kèm chú thích nguồn gốc, khóa bằng
test dot-3037 recount thật từ file. Sau sửa, `count:inventory`
phải xanh toàn bộ 13 số.

## 3. Route chết / không caller — kết luận từng mục

- **4 BFF không có caller UI literal**: `GET /api/danh-muc/chuc-vu`,
  `/api/danh-muc/dan-toc`, `/api/danh-muc/khoa`,
  `/api/danh-muc/quoc-tich`. Đây là BFF danh mục đọc (BaseAPI
  GetsysStaffDutyList/GetsysNationList/GetsysDepartList/
  GetsysNationalityList) có guard phiên + must-change và test
  dot-2519/dot-2878/dot-2881 khóa; trang dân tộc/quốc tịch/chức vụ
  hiện đi đường `/api/base` allowlist nên 4 route này chưa có UI
  gọi. Kết luận: **không xóa trong slice này** (xóa route là thay
  đổi bề mặt API, ngoài phạm vi được phép; giữ làm API danh mục cho
  dropdown/pilot), ghi nhận để parent quyết giữ hay gỡ ở vòng sau.
- **`ItemsController.cs` (HOSP.API) rỗng**: chỉ khai báo class,
  0 action — scaffold template không nghiệp vụ. Không route nào
  của portal gọi tới. Ghi nhận route chết phía .NET; sửa/xóa thuộc
  phạm vi backend, ngoài slice này.
- **4 controller scaffold NOT_IMPLEMENTED** (`ChargeCategory`,
  `Medicine`, `MedicineFormulation` mỗi cái 5 action mẫu trả lỗi
  tường minh, cùng họ template): hành vi đúng quy ước đã chốt
  (lỗi tường minh thay thành công giả), không phải link hỏng của
  portal.
- **20 page không có legacy redirect trỏ tới**: gồm 4 page động,
  `/doi-mat-khau`, `/forbidden` và 14 page còn lại của Next.js
  (vd `/du-lieu-co-ban/danh-muc-thuoc`, `/to-chuc/phan-quyen`,
  `/he-thong/cau-hinh-toan-cuc`). Đây là thiết kế fail-closed của
  bảng legacy (chỉ dòng ma trận PASS + view gốc thật mới vào bảng),
  không phải link hỏng.
- **Nhãn trang**: 69/69 page có `title` tiếng Việt có dấu; tiêu đề
  khớp nội dung trang (bảng mục 5). Không phát hiện nhãn sai nghĩa
  trong title/H1.

## 4. Residual ngoài phạm vi được phép sửa (parent xử lý khi merge)

Ba chỗ còn ghi số cũ, nằm ngoài allowed paths của slice này
(`docs/pilot-inventory*` + `tests/unit/dot3037*` + `src/lib`), nên
**không sửa tại đây** nhưng phải sửa cùng đợt merge nếu không test
dot-2534 vẫn đỏ ở phần đối chiếu tài liệu:

1. `README.md` dòng 36: "**68 page**" → phải là "**69 page**"
   (test dot-2534 assert chuỗi này theo số page thật).
2. `ROUTE-INVENTORY.md` mục hiện hành: bảng ghi Page Next.js
   **68** `page.tsx` → **69** (test dot-2534 assert `**69**`).
3. `package.json` description: "68 page + 41 BFF route" → "69 page".
4. Nhãn hiển thị trên trang chủ `src/app/page.tsx`: "Đủ 59 trang
   theo danh mục chức năng" — số 59 đã cũ (hiện 69 page / 61 href
   menu). Đây là nhãn sai người dùng nhìn thấy; đề xuất parent sửa
   thành số đúng theo định nghĩa muốn hiển thị (61 mục menu hoặc
   69 trang) trong slice UI, kèm test khóa chuỗi. README cũng còn
   dòng checklist "UI shell 59 trang" cùng nguồn số cũ này.

## 5. Bảng kiểm kê đầy đủ

### Bảng 69 page (route — tiêu đề — thuộc menu 61 href hay không — số legacy redirect trỏ tới)

| # | Route | Tiêu đề trang | Trong 61 href menu | Legacy trỏ tới |
|---:|---|---|---|---:|
| 1 | `/` | Trang tổng quan | Có | 2 |
| 2 | `/chon-co-so` | Chọn cơ sở y tế | Có | 1 |
| 3 | `/doi-mat-khau` | Đổi mật khẩu | Không | 0 |
| 4 | `/du-lieu-co-ban/cach-dung-thuoc` | Cách dùng thuốc | Có | 3 |
| 5 | `/du-lieu-co-ban/chan-doan` | Danh mục chẩn đoán | Có | 6 |
| 6 | `/du-lieu-co-ban/chung-hau-dong-y` | Chứng hậu Đông y | Có | 0 |
| 7 | `/du-lieu-co-ban/cua-so-phat-thuoc` | Cửa sổ phát thuốc | Có | 2 |
| 8 | `/du-lieu-co-ban/dan-toc` | Dân tộc | Có | 3 |
| 9 | `/du-lieu-co-ban/dang-bao-che` | Dạng bào chế thuốc | Có | 4 |
| 10 | `/du-lieu-co-ban/danh-muc-thu-phi` | Danh mục hạng mục thu phí | Có | 0 |
| 11 | `/du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode]` | Chi tiết hạng mục thu phí | Không | 0 |
| 12 | `/du-lieu-co-ban/danh-muc-thuoc` | Danh mục thuốc | Có | 0 |
| 13 | `/du-lieu-co-ban/danh-muc-thuoc/[ypCode]` | Chi tiết thuốc | Không | 0 |
| 14 | `/du-lieu-co-ban/don-thuoc-dien-tu` | Quản lý thuốc đơn điện tử | Có | 0 |
| 15 | `/du-lieu-co-ban/don-vi-thuoc` | Đơn vị thuốc | Có | 3 |
| 16 | `/du-lieu-co-ban/khoa-duoc` | Khoa dược | Có | 2 |
| 17 | `/du-lieu-co-ban/khoa-duoc/danh-sach-mo` | Danh sách khoa dược mở | Không | 0 |
| 18 | `/du-lieu-co-ban/loai-khang-sinh` | Tra cứu loại kháng sinh | Có | 2 |
| 19 | `/du-lieu-co-ban/nha-cung-cap-thuoc` | Nhà cung cấp thuốc | Có | 2 |
| 20 | `/du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]` | Chi tiết nhà cung cấp | Không | 0 |
| 21 | `/du-lieu-co-ban/phan-loai-thuoc` | Phân loại thuốc | Có | 3 |
| 22 | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | Phương thức nhập/xuất thuốc | Có | 2 |
| 23 | `/du-lieu-co-ban/quoc-tich` | Quốc tịch | Có | 3 |
| 24 | `/du-lieu-co-ban/thuoc` | Thuốc (danh mục) | Có | 2 |
| 25 | `/du-lieu-co-ban/vat-tu` | Danh mục vật tư | Có | 0 |
| 26 | `/forbidden` | 403 — Không có quyền truy cập | Không | 0 |
| 27 | `/gioi-thieu` | Giới thiệu nền tảng | Có | 1 |
| 28 | `/he-thong/bao-cao` | Quản lý báo cáo | Có | 3 |
| 29 | `/he-thong/cau-hinh-toan-cuc` | Cấu hình toàn cục | Có | 0 |
| 30 | `/he-thong/dang-ky-truy-cap` | Đăng ký truy cập | Có | 0 |
| 31 | `/he-thong/thu-vien-chung` | Thư viện dùng chung | Có | 5 |
| 32 | `/he-thong/tu-van` | Hội chẩn / Tư vấn | Có | 3 |
| 33 | `/login` | Đăng nhập | Không | 1 |
| 34 | `/phuc-hoi/doi-chieu-hang-muc` | Đối chiếu hạng mục | Có | 0 |
| 35 | `/phuc-hoi/hang-muc-phi` | Hạng mục phí phục hồi | Có | 0 |
| 36 | `/phuc-hoi/phan-loai-phi` | Phân loại phí phục hồi | Có | 1 |
| 37 | `/san-pham/don-vi-san-pham` | Đơn vị sản phẩm | Có | 2 |
| 38 | `/san-pham/loai-san-pham` | Loại sản phẩm | Có | 2 |
| 39 | `/san-pham/phuong-thuc-nhap-xuat` | Phương thức nhập/xuất | Có | 2 |
| 40 | `/thanh-toan/co-so-bao-hiem-y-te` | Cơ sở dữ liệu BHYT | Có | 2 |
| 41 | `/thanh-toan/danh-muc-phan-loai-phi` | Danh mục phân loại phí | Có | 0 |
| 42 | `/thanh-toan/du-lieu-bao-hiem-y-te` | Dữ liệu BHYT | Có | 0 |
| 43 | `/thanh-toan/giuong-benh` | Giường bệnh | Có | 2 |
| 44 | `/thanh-toan/hang-muc-phi` | Hạng mục phí | Có | 2 |
| 45 | `/thanh-toan/khu-phong` | Khu / Buồng bệnh | Có | 2 |
| 46 | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep` | Phân loại BH nông nghiệp | Có | 2 |
| 47 | `/thanh-toan/phan-loai-phi` | Phân loại phí (cây) | Có | 2 |
| 48 | `/thanh-toan/phan-loai-phi-benh-an` | Phân loại phí bệnh án | Có | 2 |
| 49 | `/thanh-toan/phong-benh` | Phòng bệnh | Có | 2 |
| 50 | `/thanh-toan/quan-he-phan-loai-phi` | Quan hệ loại phí | Có | 2 |
| 51 | `/thanh-toan/quan-he-uy-quyen-thuoc` | Quan hệ ủy quyền thuốc | Có | 2 |
| 52 | `/thanh-toan/tan-suat-y-lenh` | Tần suất y lệnh | Có | 2 |
| 53 | `/thanh-toan/uy-quyen-thuoc` | Ủy quyền thuốc | Có | 1 |
| 54 | `/thong-bao` | Thông báo hệ thống | Có | 1 |
| 55 | `/to-chuc` | Quản lý tổ chức | Có | 6 |
| 56 | `/to-chuc/chuc-vu` | Chức vụ | Có | 3 |
| 57 | `/to-chuc/du-an` | Dự án / gói mẫu | Có | 0 |
| 58 | `/to-chuc/khoa-phong` | Khoa / Phòng | Có | 4 |
| 59 | `/to-chuc/menu` | Menu chức năng | Có | 2 |
| 60 | `/to-chuc/nguoi-dung` | Người dùng hệ thống | Có | 6 |
| 61 | `/to-chuc/nguoi-dung/[account]` | Chi tiết người dùng | Không | 0 |
| 62 | `/to-chuc/nhan-vien` | Nhân viên | Có | 7 |
| 63 | `/to-chuc/nut-chuc-nang` | Nút chức năng | Có | 1 |
| 64 | `/to-chuc/phan-quyen` | Phân quyền vai trò | Có | 0 |
| 65 | `/to-chuc/to-hop` | Tổ hợp (mẫu gộp) | Có | 3 |
| 66 | `/to-chuc/ung-dung` | Ứng dụng hệ thống | Có | 3 |
| 67 | `/to-chuc/vai-tro` | Vai trò | Có | 2 |
| 68 | `/tu-dien` | Quản lý từ điển | Có | 4 |
| 69 | `/tu-dien/loai-tu-dien` | Loại từ điển | Có | 4 |

### Bảng 41 BFF route (route — method xuất khẩu)

| # | Route BFF | Method |
|---:|---|---|
| 1 | `/api/applications` | GET |
| 2 | `/api/auth/client-ip` | GET |
| 3 | `/api/auth/login` | POST |
| 4 | `/api/auth/logout` | POST, GET |
| 5 | `/api/auth/return-sso-home` | GET |
| 6 | `/api/auth/session` | GET |
| 7 | `/api/auth/sso-adopt` | GET |
| 8 | `/api/base` | GET, POST |
| 9 | `/api/co-so` | GET |
| 10 | `/api/connection-status` | GET |
| 11 | `/api/danh-muc/bac-si-theo-chuc-vu` | GET |
| 12 | `/api/danh-muc/chan-doan` | GET |
| 13 | `/api/danh-muc/chuc-vu` | GET |
| 14 | `/api/danh-muc/dan-toc` | GET |
| 15 | `/api/danh-muc/khoa` | GET |
| 16 | `/api/danh-muc/khu-benh` | GET |
| 17 | `/api/danh-muc/khu-theo-khoa` | GET |
| 18 | `/api/danh-muc/nhom-thu-phi` | GET |
| 19 | `/api/danh-muc/quoc-tich` | GET |
| 20 | `/api/danh-muc/thu-phi` | GET |
| 21 | `/api/danh-muc/thu-phi/[sfxmCode]` | GET |
| 22 | `/api/danh-muc/thuoc` | GET |
| 23 | `/api/danh-muc/thuoc/[ypCode]` | GET |
| 24 | `/api/danh-muc/vat-tu` | GET |
| 25 | `/api/doi-mat-khau` | POST |
| 26 | `/api/drug-formulations` | GET |
| 27 | `/api/drug-usage` | GET |
| 28 | `/api/health` | GET |
| 29 | `/api/hosp/notice` | GET, POST |
| 30 | `/api/hosp/suppliers` | GET |
| 31 | `/api/legacy-redirect` | GET, HEAD |
| 32 | `/api/menu` | GET |
| 33 | `/api/nguoi-dung` | GET |
| 34 | `/api/nguoi-dung/[account]` | GET |
| 35 | `/api/noi-tru/benh-nhan` | GET |
| 36 | `/api/print/bhyt-xml-mau` | GET |
| 37 | `/api/print/bieu-mau` | GET |
| 38 | `/api/thong-bao` | GET, POST |
| 39 | `/api/to-chuc/nhan-vien` | GET |
| 40 | `/api/tu-dien` | GET |
| 41 | `/api/visit-num` | GET |

Tổng handler method BFF: **46** trên 41 route (GET là chủ yếu; POST chỉ ở auth/login, auth/logout, base, doi-mat-khau, hosp/notice, thong-bao; HEAD chỉ legacy-redirect).

### Bảng allowlist action theo controller gốc (271 = đọc 170 + ghi 101)

| Controller gốc | Đọc | Ghi | Tổng |
|---|---:|---:|---:|
| `AntibioticType` | 3 | 2 | 5 |
| `Application` | 2 | 4 | 6 |
| `ChargeCategory` | 3 | 2 | 5 |
| `Combination` | 7 | 0 | 7 |
| `CommonLibrary` | 3 | 1 | 4 |
| `Consult` | 4 | 2 | 6 |
| `Department` | 4 | 3 | 7 |
| `Duty` | 3 | 1 | 4 |
| `GzybBaseInfo` | 3 | 0 | 3 |
| `ItemsData` | 3 | 1 | 4 |
| `ItemsType` | 4 | 1 | 5 |
| `MedicineSupplier` | 2 | 1 | 3 |
| `Module` | 3 | 2 | 5 |
| `ModuleButton` | 2 | 5 | 7 |
| `Organize` | 6 | 2 | 8 |
| `PharmacyDepartment` | 4 | 2 | 6 |
| `PharmacyWindow` | 3 | 1 | 4 |
| `ProductCrkfs` | 2 | 2 | 4 |
| `ProductType` | 3 | 2 | 5 |
| `ProductUnit` | 3 | 2 | 5 |
| `Project` | 5 | 5 | 10 |
| `Registor` | 2 | 1 | 3 |
| `RehabChargeClassification` | 2 | 2 | 4 |
| `RehabChargeItem` | 3 | 2 | 5 |
| `RehabChargeItemComparison` | 4 | 2 | 6 |
| `ReportManagement` | 3 | 5 | 8 |
| `Role` | 3 | 3 | 6 |
| `RoleAuthorize` | 1 | 0 | 1 |
| `Staff` | 7 | 6 | 13 |
| `SysAgriInsuranceChargeCategory` | 3 | 1 | 4 |
| `SysChargeCategoryTypeRelation` | 2 | 1 | 3 |
| `SysChargeClassification` | 3 | 1 | 4 |
| `SysChargeItem` | 3 | 3 | 6 |
| `SysDiagnosis` | 4 | 2 | 6 |
| `SysGlobalConfig` | 2 | 1 | 3 |
| `SysMedicalOrderFrequency` | 2 | 2 | 4 |
| `SysMedicalRecordChargeCategory` | 3 | 1 | 4 |
| `SysMedicine` | 11 | 3 | 14 |
| `SysMedicineAuthority` | 2 | 1 | 3 |
| `SysMedicineAuthorityRelation` | 4 | 1 | 5 |
| `SysMedicineClassification` | 3 | 1 | 4 |
| `SysMedicineElectronicPrescription` | 1 | 0 | 1 |
| `SysMedicineFormulation` | 4 | 2 | 6 |
| `SysMedicineStorageIOMode` | 2 | 2 | 4 |
| `SysMedicineUnit` | 3 | 1 | 4 |
| `SysMedicineUsage` | 2 | 2 | 4 |
| `SysNation` | 2 | 1 | 3 |
| `SysNationality` | 2 | 1 | 3 |
| `SysTCMSyndrome` | 2 | 1 | 3 |
| `SysWardBed` | 3 | 2 | 5 |
| `SysWardRoom` | 3 | 1 | 4 |
| `User` | 4 | 7 | 11 |
| `Ward` | 3 | 1 | 4 |
| **Tổng (53 controller)** | **170** | **101** | **271** |

### Bảng 129 legacy redirect (URL MVC gốc → route Next, kèm mã ma trận)

| # | URL MVC gốc | Đích Next | Mã |
|---:|---|---|---|
| 1 | `/AntibioticType/AntibioticTypeQuerry` | `/du-lieu-co-ban/loai-khang-sinh` | A001 |
| 2 | `/AntibioticType/AntibioticTypeSettingForm` | `/du-lieu-co-ban/loai-khang-sinh` | A002 |
| 3 | `/ChargeCategory/Form` | `/thanh-toan/phan-loai-phi` | A366 |
| 4 | `/ChargeCategory/Index` | `/thanh-toan/phan-loai-phi` | A365 |
| 5 | `/CommonLibrary/ChargeItemForm` | `/he-thong/thu-vien-chung` | A035 |
| 6 | `/CommonLibrary/SysCommonChargeCategoryForm` | `/he-thong/thu-vien-chung` | A041 |
| 7 | `/CommonLibrary/SysCommonMedicineAdd` | `/he-thong/thu-vien-chung` | A042 |
| 8 | `/CommonLibrary/SysCommonStuffAdd` | `/he-thong/thu-vien-chung` | A043 |
| 9 | `/CommonLibrary/SysMedicalOrderFrequencyForm` | `/he-thong/thu-vien-chung` | A044 |
| 10 | `/Consult/ExpertForm` | `/he-thong/tu-van` | A047 |
| 11 | `/Consult/Index` | `/he-thong/tu-van` | A051 |
| 12 | `/Consult/NormalForm` | `/he-thong/tu-van` | A053 |
| 13 | `/Department/Details` | `/to-chuc/khoa-phong` | A382 |
| 14 | `/Department/Form` | `/to-chuc/khoa-phong` | A381 |
| 15 | `/Department/Index` | `/to-chuc/khoa-phong` | A380 |
| 16 | `/Department/WardInfo` | `/to-chuc/khoa-phong` | A062 |
| 17 | `/Duty/Index` | `/to-chuc/chuc-vu` | A383 |
| 18 | `/Home/About` | `/gioi-thieu` | A076 |
| 19 | `/Home/Default` | `/` | A077 |
| 20 | `/Home/Index` | `/` | A080 |
| 21 | `/Home/Notice` | `/thong-bao` | A081 |
| 22 | `/Home/UserOrgChoose` | `/chon-co-so` | A083 |
| 23 | `/ItemsData/Form` | `/tu-dien` | A387 |
| 24 | `/ItemsData/Index` | `/tu-dien` | A386 |
| 25 | `/ItemsType/Form` | `/tu-dien/loai-tu-dien` | A390 |
| 26 | `/ItemsType/Index` | `/tu-dien/loai-tu-dien` | A389 |
| 27 | `/Login/Index` | `/login` | A094 |
| 28 | `/MedicineSupplier/Form` | `/du-lieu-co-ban/nha-cung-cap-thuoc` | A397 |
| 29 | `/MedicineSupplier/Index` | `/du-lieu-co-ban/nha-cung-cap-thuoc` | A396 |
| 30 | `/Module/Form` | `/to-chuc/menu` | A400 |
| 31 | `/Module/Index` | `/to-chuc/menu` | A399 |
| 32 | `/ModuleButton/Index` | `/to-chuc/nut-chuc-nang` | A402 |
| 33 | `/Organize/Details` | `/to-chuc` | A407 |
| 34 | `/Organize/Form` | `/to-chuc` | A406 |
| 35 | `/Organize/Index` | `/to-chuc` | A405 |
| 36 | `/PharmacyDepartment/OpenMadicineForm` | `/du-lieu-co-ban/khoa-duoc` | A128 |
| 37 | `/PharmacyDepartment/OpenMedicineIndex` | `/du-lieu-co-ban/khoa-duoc` | A129 |
| 38 | `/PharmacyDrugStorage/SysMedicineClassification/Form` | `/du-lieu-co-ban/phan-loai-thuoc` | A472 |
| 39 | `/PharmacyDrugStorage/SysMedicineClassification/Index` | `/du-lieu-co-ban/phan-loai-thuoc` | A471 |
| 40 | `/PharmacyDrugStorage/SysMedicineFormulation/CorrelationUsage` | `/du-lieu-co-ban/dang-bao-che` | A297 |
| 41 | `/PharmacyDrugStorage/SysMedicineFormulation/Form` | `/du-lieu-co-ban/dang-bao-che` | A475 |
| 42 | `/PharmacyDrugStorage/SysMedicineFormulation/Index` | `/du-lieu-co-ban/dang-bao-che` | A474 |
| 43 | `/PharmacyDrugStorage/SysMedicineStorageIOMode/Form` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | A478 |
| 44 | `/PharmacyDrugStorage/SysMedicineStorageIOMode/Index` | `/du-lieu-co-ban/phuong-thuc-nhap-xuat` | A477 |
| 45 | `/PharmacyDrugStorage/SysMedicineUnit/Form` | `/du-lieu-co-ban/don-vi-thuoc` | A481 |
| 46 | `/PharmacyDrugStorage/SysMedicineUnit/Index` | `/du-lieu-co-ban/don-vi-thuoc` | A480 |
| 47 | `/PharmacyDrugStorage/SysMedicineUsage/Form` | `/du-lieu-co-ban/cach-dung-thuoc` | A313 |
| 48 | `/PharmacyDrugStorage/SysMedicineUsage/Index` | `/du-lieu-co-ban/cach-dung-thuoc` | A316 |
| 49 | `/PharmacyWindow/Form` | `/du-lieu-co-ban/cua-so-phat-thuoc` | A412 |
| 50 | `/PharmacyWindow/Index` | `/du-lieu-co-ban/cua-so-phat-thuoc` | A411 |
| 51 | `/ProductManage/ProductCrkfs/Form` | `/san-pham/phuong-thuc-nhap-xuat` | A415 |
| 52 | `/ProductManage/ProductCrkfs/Index` | `/san-pham/phuong-thuc-nhap-xuat` | A414 |
| 53 | `/ProductManage/ProductType/Form` | `/san-pham/loai-san-pham` | A418 |
| 54 | `/ProductManage/ProductType/Index` | `/san-pham/loai-san-pham` | A417 |
| 55 | `/ProductManage/ProductUnit/Form` | `/san-pham/don-vi-san-pham` | A421 |
| 56 | `/ProductManage/ProductUnit/Index` | `/san-pham/don-vi-san-pham` | A420 |
| 57 | `/RehabChargeClassification/Form` | `/phuc-hoi/phan-loai-phi` | A169 |
| 58 | `/ReportManagement/Form` | `/he-thong/bao-cao` | A187 |
| 59 | `/ReportManagement/Index` | `/he-thong/bao-cao` | A191 |
| 60 | `/ReportManagement/MianForm` | `/he-thong/bao-cao` | A192 |
| 61 | `/Role/Form` | `/to-chuc/vai-tro` | A435 |
| 62 | `/Role/Index` | `/to-chuc/vai-tro` | A434 |
| 63 | `/Settlement/GzybBaseInfo/Index` | `/thanh-toan/co-so-bao-hiem-y-te` | A073 |
| 64 | `/Settlement/GzybBaseInfo/MedicalInsuranceCatalogue` | `/thanh-toan/co-so-bao-hiem-y-te` | A074 |
| 65 | `/Settlement/SysDiagnosis/Form` | `/du-lieu-co-ban/chan-doan` | A456 |
| 66 | `/Settlement/SysDiagnosis/Index` | `/du-lieu-co-ban/chan-doan` | A455 |
| 67 | `/Staff/ConsultInfo` | `/to-chuc/nhan-vien` | A205 |
| 68 | `/Staff/Duties` | `/to-chuc/nhan-vien` | A206 |
| 69 | `/Staff/ExcelExportChooseColumns` | `/to-chuc/nhan-vien` | A207 |
| 70 | `/Staff/Form` | `/to-chuc/nhan-vien` | A441 |
| 71 | `/Staff/Index` | `/to-chuc/nhan-vien` | A440 |
| 72 | `/Staff/Selector` | `/to-chuc/nhan-vien` | A216 |
| 73 | `/Staff/WardInfo` | `/to-chuc/nhan-vien` | A221 |
| 74 | `/Sys/Application/Form` | `/to-chuc/ung-dung` | A363 |
| 75 | `/Sys/Application/Index` | `/to-chuc/ung-dung` | A362 |
| 76 | `/Sys/Application/Organizes` | `/to-chuc/ung-dung` | A012 |
| 77 | `/Sys/Combination/Index` | `/to-chuc/to-hop` | A029 |
| 78 | `/Sys/Combination/materialIndex` | `/to-chuc/to-hop` | A033 |
| 79 | `/Sys/Combination/projectIndex` | `/to-chuc/to-hop` | A034 |
| 80 | `/Sys/Duty/Form` | `/to-chuc/chuc-vu` | A384 |
| 81 | `/Sys/Duty/Index` | `/to-chuc/chuc-vu` | A383 |
| 82 | `/Sys/ItemsData/Form` | `/tu-dien` | A387 |
| 83 | `/Sys/ItemsData/Index` | `/tu-dien` | A386 |
| 84 | `/Sys/ItemsType/Form` | `/tu-dien/loai-tu-dien` | A390 |
| 85 | `/Sys/ItemsType/Index` | `/tu-dien/loai-tu-dien` | A389 |
| 86 | `/Sys/Organize/Details` | `/to-chuc` | A407 |
| 87 | `/Sys/Organize/Form` | `/to-chuc` | A406 |
| 88 | `/Sys/Organize/Index` | `/to-chuc` | A405 |
| 89 | `/Sys/SysNation/Form` | `/du-lieu-co-ban/dan-toc` | A485 |
| 90 | `/Sys/SysNation/Index` | `/du-lieu-co-ban/dan-toc` | A484 |
| 91 | `/Sys/SysNationality/Form` | `/du-lieu-co-ban/quoc-tich` | A488 |
| 92 | `/Sys/SysNationality/Index` | `/du-lieu-co-ban/quoc-tich` | A487 |
| 93 | `/SysAgriInsuranceChargeCategory/Form` | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep` | A444 |
| 94 | `/SysAgriInsuranceChargeCategory/Index` | `/thanh-toan/phan-loai-bao-hiem-nong-nghiep` | A443 |
| 95 | `/SysChargeCategoryTypeRelation/Form` | `/thanh-toan/quan-he-phan-loai-phi` | A447 |
| 96 | `/SysChargeCategoryTypeRelation/Index` | `/thanh-toan/quan-he-phan-loai-phi` | A446 |
| 97 | `/SysChargeItem/Form` | `/thanh-toan/hang-muc-phi` | A453 |
| 98 | `/SysChargeItem/Index` | `/thanh-toan/hang-muc-phi` | A452 |
| 99 | `/SysDiagnosis/Form` | `/du-lieu-co-ban/chan-doan` | A456 |
| 100 | `/SysDiagnosis/Index` | `/du-lieu-co-ban/chan-doan` | A455 |
| 101 | `/SysDiagnosis/Surgery` | `/du-lieu-co-ban/chan-doan` | A246 |
| 102 | `/SysDiagnosis/SurgeryFrom` | `/du-lieu-co-ban/chan-doan` | A247 |
| 103 | `/SysMedicalOrderFrequency/Form` | `/thanh-toan/tan-suat-y-lenh` | A254 |
| 104 | `/SysMedicalOrderFrequency/Index` | `/thanh-toan/tan-suat-y-lenh` | A257 |
| 105 | `/SysMedicalRecordChargeCategory/Form` | `/thanh-toan/phan-loai-phi-benh-an` | A463 |
| 106 | `/SysMedicalRecordChargeCategory/Index` | `/thanh-toan/phan-loai-phi-benh-an` | A462 |
| 107 | `/SysMedicine/Index` | `/du-lieu-co-ban/thuoc` | A465 |
| 108 | `/SysMedicine/SysMedicineAdd` | `/du-lieu-co-ban/thuoc` | A276 |
| 109 | `/SysMedicineAuthority/Index` | `/thanh-toan/uy-quyen-thuoc` | A281 |
| 110 | `/SysMedicineAuthorityRelation/Form` | `/thanh-toan/quan-he-uy-quyen-thuoc` | A283 |
| 111 | `/SysMedicineAuthorityRelation/Index` | `/thanh-toan/quan-he-uy-quyen-thuoc` | A288 |
| 112 | `/SysMedicineClassification/Index` | `/du-lieu-co-ban/phan-loai-thuoc` | A471 |
| 113 | `/SysMedicineFormulation/Index` | `/du-lieu-co-ban/dang-bao-che` | A474 |
| 114 | `/SysMedicineUnit/Index` | `/du-lieu-co-ban/don-vi-thuoc` | A480 |
| 115 | `/SysMedicineUsage/Index` | `/du-lieu-co-ban/cach-dung-thuoc` | A316 |
| 116 | `/SysNation/Index` | `/du-lieu-co-ban/dan-toc` | A484 |
| 117 | `/SysNationality/Index` | `/du-lieu-co-ban/quoc-tich` | A487 |
| 118 | `/SysWardBed/Form` | `/thanh-toan/giuong-benh` | A328 |
| 119 | `/SysWardBed/Index` | `/thanh-toan/giuong-benh` | A332 |
| 120 | `/SysWardRoom/Form` | `/thanh-toan/phong-benh` | A495 |
| 121 | `/SysWardRoom/Index` | `/thanh-toan/phong-benh` | A494 |
| 122 | `/User/CorrelationPharmacy` | `/to-chuc/nguoi-dung` | A338 |
| 123 | `/User/Form` | `/to-chuc/nguoi-dung` | A498 |
| 124 | `/User/Index` | `/to-chuc/nguoi-dung` | A497 |
| 125 | `/User/PersonalInfo` | `/to-chuc/nguoi-dung` | A345 |
| 126 | `/User/Roles` | `/to-chuc/nguoi-dung` | A347 |
| 127 | `/User/Selector` | `/to-chuc/nguoi-dung` | A348 |
| 128 | `/Ward/Form` | `/thanh-toan/khu-phong` | A501 |
| 129 | `/Ward/Index` | `/thanh-toan/khu-phong` | A500 |

### Controller .NET còn lại sau xóa Web MVC (HOSP.API)

| File controller | Số method public khai báo (đếm chữ ký) |
|---|---:|
| `AuthController.cs` | 2 |
| `BaseController.Catalog.cs` | 40 |
| `BaseController.Home.cs` | 1 |
| `BaseController.Pharmacy.cs` | 34 |
| `BaseController.RehabProduct.cs` | 29 |
| `BaseController.Settlement.cs` | 57 |
| `BaseController.Sys.cs` | 44 |
| `BaseController.Sys2.cs` | 52 |
| `BaseController.UserStaff.cs` | 26 |
| `BaseController.cs` | 0 |
| `ChargeCategoryController.cs` | 5 |
| `ItemsController.cs` | 0 |
| `MedicineController.cs` | 5 |
| `MedicineFormulationController.cs` | 5 |
| `MedicineStorageIOModeController.cs` | 1 |
| `MedicineSupplierController.cs` | 1 |
| `NoticeController.cs` | 2 |
| `WardController.cs` | 1 |
| **Tổng 18 file** | **305** |
