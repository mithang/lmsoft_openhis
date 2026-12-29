import {
  resolveAdoptTarget,
  stripAccessTokenFromTarget,
} from './login-target';

/**
 * dot-2537 review80 slice1 (X-01): redirect URL MVC gốc sang route Next.
 *
 * Gốc (Newtouch.HIS.Base.HOSP.Web/Program.cs):
 *   MapControllerRoute "{controller=Login}/{action=Index}/{id?}"
 *   MapControllerRoute "{area:exists}/{controller=Home}/{action=Index}/{id?}"
 * Deep-link/bookmark/Sys_Module cũ mang URL dạng đó; trước dot này
 * chúng rơi vào not-found (hoặc rewrite login rồi 404 sau đăng nhập).
 *
 * Senior approve (Planning/Review, nghiên cứu mẫu chuyển đổi URL):
 * - Bảng tường minh từng dòng kèm matrixId, KHÔNG suy diễn pattern
 *   {controller}/{action} tổng quát: chỉ dòng ma trận verify386 PASS
 *   + view .cshtml gốc thật đúng variant Areas/Controllers + đích là
 *   page Next thật mới vào bảng (test recount cả ba phía). Route
 *   PARTIAL/STUB/MISSING/BLOCKED, route chết kế thừa thiếu view
 *   (vd /SysMedicine/Form, /Duty/Form), action ghi/JSON/auth đều
 *   fail-closed: không redirect, giữ hành vi cũ.
 * - Chỉ GET/HEAD. POST tới action ghi cũ không bị 307 đẩy sang trang
 *   (307 giữ method+body — đẩy POST vào page là sai nghiệp vụ).
 *   next.config redirects() không lọc được method và khớp
 *   case-sensitive, trong khi routing MVC không phân biệt
 *   hoa/thường, nên resolver ở middleware là đúng lớp.
 * - 307 tạm thời + no-store trong giai đoạn review: đích đã chứng
 *   minh nhưng chưa live-check vòng này; 308 cache gần như vĩnh viễn
 *   ở browser, chỉ nâng khi parent chốt cutover.
 * - dot-2543/dot-2549 (fix defect live r81/r83): Location tương đối
 *   từ middleware làm Next standalone 500 ERR_INVALID_URL; Location
 *   tuyệt đối từ Host/config NEXT_PUBLIC_APP_URL thì bị standalone
 *   viết lại host thành `localhost` trên wire (live r83/r85) — đẩy
 *   browser rời 127.0.0.1, mất cookie SSO/BFF host-bound. Mọi
 *   Location do middleware sinh đều không đáng tin.
 * - dot-2555 (X-01 fix, defect live r85): middleware REWRITE nội bộ
 *   tới route handler LEGACY_REDIRECT_PATH mang pathname gốc qua
 *   header LEGACY_REDIRECT_HEADER (ghi đè header client, mẫu
 *   x-adopt-next dot-91); handler re-resolve từ chính bảng này rồi
 *   trả 307 Location TƯƠNG ĐỐI + no-store (mẫu sso-adopt 302 đã
 *   PASS live — browser giải theo host hiện tại nên cookie không
 *   vỡ). Không query dest tự do, không Host/forwarded/config:
 *   client gọi thẳng handler kèm header giả cũng chỉ tới được đích
 *   trong bảng, không open-redirect.
 * - dot-2561 (X-01 fix, defect live r87): X-Forwarded-Proto https
 *   (reverse-proxy TLS) làm req.url middleware thành
 *   https://localhost:...; rewrite thừa hưởng https lệch origin
 *   initUrl nên Next standalone proxy TLS vào chính server
 *   plain-HTTP -> 500 EPROTO. Middleware ép rewrite nội bộ về
 *   http + gỡ forwarded-* khỏi hop nội bộ; Location tương đối của
 *   handler giữ https/host cookie phía browser. Residual: nếu sau
 *   này Next tự terminate TLS (custom server https, không phải
 *   standalone plain-HTTP hiện hành) thì hop nội bộ http phải xem
 *   lại theo cấu hình triển khai đó.
 * - Query gốc bị bỏ (không mang keyValue/... sang): trang Next gộp
 *   Index/Form/modal chưa đọc keyValue từ URL, mang sang chỉ rò tham
 *   số lạ vào URL/log. Form deep-link đáp trang danh sách, bản ghi
 *   không tự mở — residual ghi report. Segment {id?} thừa cũng
 *   fail-closed thay vì bỏ id âm thầm.
 * - Alias bỏ segment Index cuối theo action mặc định Program.cs
 *   (/Duty, /Sys/Duty, /Login, /Home) suy từ chính dòng Index đã
 *   chứng minh, không thêm mapping mới.
 *
 * Edge-safe: thuần dữ liệu + hàm, không import node:* (middleware).
 */

export interface LegacyRouteRedirect {
  /** URL MVC gốc dạng /{controller}/{action} hoặc /{area}/{controller}/{action}. */
  legacy: string;
  /** Route Next tương đương (trang thật, không query, không /api). */
  destination: string;
  /** Dòng ma trận verify386 chứng minh action này PASS. */
  matrixId: string;
}

/** Route handler nội bộ trả 307 tương đối (dot-2555); middleware exempt exact-match. */
export const LEGACY_REDIRECT_PATH = '/api/legacy-redirect';

/** Header request middleware -> handler mang pathname legacy gốc để re-resolve. */
export const LEGACY_REDIRECT_HEADER = 'x-legacy-path';

export const LEGACY_ROUTE_REDIRECTS: readonly LegacyRouteRedirect[] = [
  { legacy: '/AntibioticType/AntibioticTypeQuerry', destination: '/du-lieu-co-ban/loai-khang-sinh', matrixId: 'A001' },
  { legacy: '/AntibioticType/AntibioticTypeSettingForm', destination: '/du-lieu-co-ban/loai-khang-sinh', matrixId: 'A002' },
  { legacy: '/ChargeCategory/Form', destination: '/thanh-toan/phan-loai-phi', matrixId: 'A366' },
  { legacy: '/ChargeCategory/Index', destination: '/thanh-toan/phan-loai-phi', matrixId: 'A365' },
  { legacy: '/CommonLibrary/ChargeItemForm', destination: '/he-thong/thu-vien-chung', matrixId: 'A035' },
  { legacy: '/CommonLibrary/SysCommonChargeCategoryForm', destination: '/he-thong/thu-vien-chung', matrixId: 'A041' },
  { legacy: '/CommonLibrary/SysCommonMedicineAdd', destination: '/he-thong/thu-vien-chung', matrixId: 'A042' },
  { legacy: '/CommonLibrary/SysCommonStuffAdd', destination: '/he-thong/thu-vien-chung', matrixId: 'A043' },
  { legacy: '/CommonLibrary/SysMedicalOrderFrequencyForm', destination: '/he-thong/thu-vien-chung', matrixId: 'A044' },
  { legacy: '/Consult/ExpertForm', destination: '/he-thong/tu-van', matrixId: 'A047' },
  { legacy: '/Consult/Index', destination: '/he-thong/tu-van', matrixId: 'A051' },
  { legacy: '/Consult/NormalForm', destination: '/he-thong/tu-van', matrixId: 'A053' },
  { legacy: '/Department/Details', destination: '/to-chuc/khoa-phong', matrixId: 'A382' },
  { legacy: '/Department/Form', destination: '/to-chuc/khoa-phong', matrixId: 'A381' },
  { legacy: '/Department/Index', destination: '/to-chuc/khoa-phong', matrixId: 'A380' },
  { legacy: '/Department/WardInfo', destination: '/to-chuc/khoa-phong', matrixId: 'A062' },
  { legacy: '/Duty/Index', destination: '/to-chuc/chuc-vu', matrixId: 'A383' },
  { legacy: '/Home/About', destination: '/gioi-thieu', matrixId: 'A076' },
  { legacy: '/Home/Default', destination: '/', matrixId: 'A077' },
  { legacy: '/Home/Index', destination: '/', matrixId: 'A080' },
  // dot-2845 review152 (A081): Home/Notice la action Home cuoi
  // cung chua co mapping — deep-link/bookmark/menu Sys_Module
  // /Home/Notice roi 404 du /thong-bao da la trang tương duong
  // (checklist docs/notice-actions-matrix.md, ung vien promote
  // A081/A114/A115 sau X-16 r151; parent live-check + promote).
  { legacy: '/Home/Notice', destination: '/thong-bao', matrixId: 'A081' },
  { legacy: '/Home/UserOrgChoose', destination: '/chon-co-so', matrixId: 'A083' },
  { legacy: '/ItemsData/Form', destination: '/tu-dien', matrixId: 'A387' },
  { legacy: '/ItemsData/Index', destination: '/tu-dien', matrixId: 'A386' },
  { legacy: '/ItemsType/Form', destination: '/tu-dien/loai-tu-dien', matrixId: 'A390' },
  { legacy: '/ItemsType/Index', destination: '/tu-dien/loai-tu-dien', matrixId: 'A389' },
  { legacy: '/Login/Index', destination: '/login', matrixId: 'A094' },
  { legacy: '/MedicineSupplier/Form', destination: '/du-lieu-co-ban/nha-cung-cap-thuoc', matrixId: 'A397' },
  { legacy: '/MedicineSupplier/Index', destination: '/du-lieu-co-ban/nha-cung-cap-thuoc', matrixId: 'A396' },
  { legacy: '/Module/Form', destination: '/to-chuc/menu', matrixId: 'A400' },
  { legacy: '/Module/Index', destination: '/to-chuc/menu', matrixId: 'A399' },
  { legacy: '/ModuleButton/Index', destination: '/to-chuc/nut-chuc-nang', matrixId: 'A402' },
  // dot-2851 review153 (A407): Organize/Details view that ca hai
  // variant (Views + Areas/Sys), Next /to-chuc da co Chi tiet
  // chi-doc 17 field dot-2848 — deep-link/menu cu trước đây 404,
  // dung mau A081 dot-2845. Query keyValue bo nhu moi legacy.
  { legacy: '/Organize/Details', destination: '/to-chuc', matrixId: 'A407' },
  { legacy: '/Organize/Form', destination: '/to-chuc', matrixId: 'A406' },
  { legacy: '/Organize/Index', destination: '/to-chuc', matrixId: 'A405' },
  { legacy: '/PharmacyDepartment/OpenMadicineForm', destination: '/du-lieu-co-ban/khoa-duoc', matrixId: 'A128' },
  { legacy: '/PharmacyDepartment/OpenMedicineIndex', destination: '/du-lieu-co-ban/khoa-duoc', matrixId: 'A129' },
  { legacy: '/PharmacyDrugStorage/SysMedicineClassification/Form', destination: '/du-lieu-co-ban/phan-loai-thuoc', matrixId: 'A472' },
  { legacy: '/PharmacyDrugStorage/SysMedicineClassification/Index', destination: '/du-lieu-co-ban/phan-loai-thuoc', matrixId: 'A471' },
  { legacy: '/PharmacyDrugStorage/SysMedicineFormulation/CorrelationUsage', destination: '/du-lieu-co-ban/dang-bao-che', matrixId: 'A297' },
  { legacy: '/PharmacyDrugStorage/SysMedicineFormulation/Form', destination: '/du-lieu-co-ban/dang-bao-che', matrixId: 'A475' },
  { legacy: '/PharmacyDrugStorage/SysMedicineFormulation/Index', destination: '/du-lieu-co-ban/dang-bao-che', matrixId: 'A474' },
  { legacy: '/PharmacyDrugStorage/SysMedicineStorageIOMode/Form', destination: '/du-lieu-co-ban/phuong-thuc-nhap-xuat', matrixId: 'A478' },
  { legacy: '/PharmacyDrugStorage/SysMedicineStorageIOMode/Index', destination: '/du-lieu-co-ban/phuong-thuc-nhap-xuat', matrixId: 'A477' },
  { legacy: '/PharmacyDrugStorage/SysMedicineUnit/Form', destination: '/du-lieu-co-ban/don-vi-thuoc', matrixId: 'A481' },
  { legacy: '/PharmacyDrugStorage/SysMedicineUnit/Index', destination: '/du-lieu-co-ban/don-vi-thuoc', matrixId: 'A480' },
  { legacy: '/PharmacyDrugStorage/SysMedicineUsage/Form', destination: '/du-lieu-co-ban/cach-dung-thuoc', matrixId: 'A313' },
  { legacy: '/PharmacyDrugStorage/SysMedicineUsage/Index', destination: '/du-lieu-co-ban/cach-dung-thuoc', matrixId: 'A316' },
  { legacy: '/PharmacyWindow/Form', destination: '/du-lieu-co-ban/cua-so-phat-thuoc', matrixId: 'A412' },
  { legacy: '/PharmacyWindow/Index', destination: '/du-lieu-co-ban/cua-so-phat-thuoc', matrixId: 'A411' },
  { legacy: '/ProductManage/ProductCrkfs/Form', destination: '/san-pham/phuong-thuc-nhap-xuat', matrixId: 'A415' },
  { legacy: '/ProductManage/ProductCrkfs/Index', destination: '/san-pham/phuong-thuc-nhap-xuat', matrixId: 'A414' },
  { legacy: '/ProductManage/ProductType/Form', destination: '/san-pham/loai-san-pham', matrixId: 'A418' },
  { legacy: '/ProductManage/ProductType/Index', destination: '/san-pham/loai-san-pham', matrixId: 'A417' },
  { legacy: '/ProductManage/ProductUnit/Form', destination: '/san-pham/don-vi-san-pham', matrixId: 'A421' },
  { legacy: '/ProductManage/ProductUnit/Index', destination: '/san-pham/don-vi-san-pham', matrixId: 'A420' },
  { legacy: '/RehabChargeClassification/Form', destination: '/phuc-hoi/phan-loai-phi', matrixId: 'A169' },
  { legacy: '/ReportManagement/Form', destination: '/he-thong/bao-cao', matrixId: 'A187' },
  { legacy: '/ReportManagement/Index', destination: '/he-thong/bao-cao', matrixId: 'A191' },
  { legacy: '/ReportManagement/MianForm', destination: '/he-thong/bao-cao', matrixId: 'A192' },
  { legacy: '/Role/Form', destination: '/to-chuc/vai-tro', matrixId: 'A435' },
  { legacy: '/Role/Index', destination: '/to-chuc/vai-tro', matrixId: 'A434' },
  { legacy: '/Settlement/GzybBaseInfo/Index', destination: '/thanh-toan/co-so-bao-hiem-y-te', matrixId: 'A073' },
  { legacy: '/Settlement/GzybBaseInfo/MedicalInsuranceCatalogue', destination: '/thanh-toan/co-so-bao-hiem-y-te', matrixId: 'A074' },
  { legacy: '/Settlement/SysDiagnosis/Form', destination: '/du-lieu-co-ban/chan-doan', matrixId: 'A456' },
  { legacy: '/Settlement/SysDiagnosis/Index', destination: '/du-lieu-co-ban/chan-doan', matrixId: 'A455' },
  { legacy: '/Staff/ConsultInfo', destination: '/to-chuc/nhan-vien', matrixId: 'A205' },
  { legacy: '/Staff/Duties', destination: '/to-chuc/nhan-vien', matrixId: 'A206' },
  { legacy: '/Staff/ExcelExportChooseColumns', destination: '/to-chuc/nhan-vien', matrixId: 'A207' },
  { legacy: '/Staff/Form', destination: '/to-chuc/nhan-vien', matrixId: 'A441' },
  { legacy: '/Staff/Index', destination: '/to-chuc/nhan-vien', matrixId: 'A440' },
  { legacy: '/Staff/Selector', destination: '/to-chuc/nhan-vien', matrixId: 'A216' },
  { legacy: '/Staff/WardInfo', destination: '/to-chuc/nhan-vien', matrixId: 'A221' },
  { legacy: '/Sys/Application/Form', destination: '/to-chuc/ung-dung', matrixId: 'A363' },
  { legacy: '/Sys/Application/Index', destination: '/to-chuc/ung-dung', matrixId: 'A362' },
  { legacy: '/Sys/Application/Organizes', destination: '/to-chuc/ung-dung', matrixId: 'A012' },
  { legacy: '/Sys/Combination/Index', destination: '/to-chuc/to-hop', matrixId: 'A029' },
  { legacy: '/Sys/Combination/materialIndex', destination: '/to-chuc/to-hop', matrixId: 'A033' },
  { legacy: '/Sys/Combination/projectIndex', destination: '/to-chuc/to-hop', matrixId: 'A034' },
  { legacy: '/Sys/Duty/Form', destination: '/to-chuc/chuc-vu', matrixId: 'A384' },
  { legacy: '/Sys/Duty/Index', destination: '/to-chuc/chuc-vu', matrixId: 'A383' },
  { legacy: '/Sys/ItemsData/Form', destination: '/tu-dien', matrixId: 'A387' },
  { legacy: '/Sys/ItemsData/Index', destination: '/tu-dien', matrixId: 'A386' },
  { legacy: '/Sys/ItemsType/Form', destination: '/tu-dien/loai-tu-dien', matrixId: 'A390' },
  { legacy: '/Sys/ItemsType/Index', destination: '/tu-dien/loai-tu-dien', matrixId: 'A389' },
  { legacy: '/Sys/Organize/Details', destination: '/to-chuc', matrixId: 'A407' },
  { legacy: '/Sys/Organize/Form', destination: '/to-chuc', matrixId: 'A406' },
  { legacy: '/Sys/Organize/Index', destination: '/to-chuc', matrixId: 'A405' },
  { legacy: '/Sys/SysNation/Form', destination: '/du-lieu-co-ban/dan-toc', matrixId: 'A485' },
  { legacy: '/Sys/SysNation/Index', destination: '/du-lieu-co-ban/dan-toc', matrixId: 'A484' },
  { legacy: '/Sys/SysNationality/Form', destination: '/du-lieu-co-ban/quoc-tich', matrixId: 'A488' },
  { legacy: '/Sys/SysNationality/Index', destination: '/du-lieu-co-ban/quoc-tich', matrixId: 'A487' },
  { legacy: '/SysAgriInsuranceChargeCategory/Form', destination: '/thanh-toan/phan-loai-bao-hiem-nong-nghiep', matrixId: 'A444' },
  { legacy: '/SysAgriInsuranceChargeCategory/Index', destination: '/thanh-toan/phan-loai-bao-hiem-nong-nghiep', matrixId: 'A443' },
  { legacy: '/SysChargeCategoryTypeRelation/Form', destination: '/thanh-toan/quan-he-phan-loai-phi', matrixId: 'A447' },
  { legacy: '/SysChargeCategoryTypeRelation/Index', destination: '/thanh-toan/quan-he-phan-loai-phi', matrixId: 'A446' },
  { legacy: '/SysChargeItem/Form', destination: '/thanh-toan/hang-muc-phi', matrixId: 'A453' },
  { legacy: '/SysChargeItem/Index', destination: '/thanh-toan/hang-muc-phi', matrixId: 'A452' },
  { legacy: '/SysDiagnosis/Form', destination: '/du-lieu-co-ban/chan-doan', matrixId: 'A456' },
  { legacy: '/SysDiagnosis/Index', destination: '/du-lieu-co-ban/chan-doan', matrixId: 'A455' },
  { legacy: '/SysDiagnosis/Surgery', destination: '/du-lieu-co-ban/chan-doan', matrixId: 'A246' },
  { legacy: '/SysDiagnosis/SurgeryFrom', destination: '/du-lieu-co-ban/chan-doan', matrixId: 'A247' },
  { legacy: '/SysMedicalOrderFrequency/Form', destination: '/thanh-toan/tan-suat-y-lenh', matrixId: 'A254' },
  { legacy: '/SysMedicalOrderFrequency/Index', destination: '/thanh-toan/tan-suat-y-lenh', matrixId: 'A257' },
  { legacy: '/SysMedicalRecordChargeCategory/Form', destination: '/thanh-toan/phan-loai-phi-benh-an', matrixId: 'A463' },
  { legacy: '/SysMedicalRecordChargeCategory/Index', destination: '/thanh-toan/phan-loai-phi-benh-an', matrixId: 'A462' },
  { legacy: '/SysMedicine/Index', destination: '/du-lieu-co-ban/thuoc', matrixId: 'A465' },
  { legacy: '/SysMedicine/SysMedicineAdd', destination: '/du-lieu-co-ban/thuoc', matrixId: 'A276' },
  { legacy: '/SysMedicineAuthority/Index', destination: '/thanh-toan/uy-quyen-thuoc', matrixId: 'A281' },
  { legacy: '/SysMedicineAuthorityRelation/Form', destination: '/thanh-toan/quan-he-uy-quyen-thuoc', matrixId: 'A283' },
  { legacy: '/SysMedicineAuthorityRelation/Index', destination: '/thanh-toan/quan-he-uy-quyen-thuoc', matrixId: 'A288' },
  { legacy: '/SysMedicineClassification/Index', destination: '/du-lieu-co-ban/phan-loai-thuoc', matrixId: 'A471' },
  { legacy: '/SysMedicineFormulation/Index', destination: '/du-lieu-co-ban/dang-bao-che', matrixId: 'A474' },
  { legacy: '/SysMedicineUnit/Index', destination: '/du-lieu-co-ban/don-vi-thuoc', matrixId: 'A480' },
  { legacy: '/SysMedicineUsage/Index', destination: '/du-lieu-co-ban/cach-dung-thuoc', matrixId: 'A316' },
  { legacy: '/SysNation/Index', destination: '/du-lieu-co-ban/dan-toc', matrixId: 'A484' },
  { legacy: '/SysNationality/Index', destination: '/du-lieu-co-ban/quoc-tich', matrixId: 'A487' },
  { legacy: '/SysWardBed/Form', destination: '/thanh-toan/giuong-benh', matrixId: 'A328' },
  { legacy: '/SysWardBed/Index', destination: '/thanh-toan/giuong-benh', matrixId: 'A332' },
  { legacy: '/SysWardRoom/Form', destination: '/thanh-toan/phong-benh', matrixId: 'A495' },
  { legacy: '/SysWardRoom/Index', destination: '/thanh-toan/phong-benh', matrixId: 'A494' },
  { legacy: '/User/CorrelationPharmacy', destination: '/to-chuc/nguoi-dung', matrixId: 'A338' },
  { legacy: '/User/Form', destination: '/to-chuc/nguoi-dung', matrixId: 'A498' },
  { legacy: '/User/Index', destination: '/to-chuc/nguoi-dung', matrixId: 'A497' },
  { legacy: '/User/PersonalInfo', destination: '/to-chuc/nguoi-dung', matrixId: 'A345' },
  { legacy: '/User/Roles', destination: '/to-chuc/nguoi-dung', matrixId: 'A347' },
  { legacy: '/User/Selector', destination: '/to-chuc/nguoi-dung', matrixId: 'A348' },
  { legacy: '/Ward/Form', destination: '/thanh-toan/khu-phong', matrixId: 'A501' },
  { legacy: '/Ward/Index', destination: '/thanh-toan/khu-phong', matrixId: 'A500' },
];

const BY_LEGACY = new Map<string, string>();
for (const entry of LEGACY_ROUTE_REDIRECTS) {
  BY_LEGACY.set(entry.legacy.toLowerCase(), entry.destination);
  // Alias action mặc định Index (Program.cs): /Duty ≡ /Duty/Index,
  // /Sys/Duty ≡ /Sys/Duty/Index. Chỉ suy từ dòng Index đã có trong
  // bảng; alias không được đè mapping tường minh nào khác.
  if (entry.legacy.toLowerCase().endsWith('/index')) {
    const alias = entry.legacy.slice(0, -'/index'.length).toLowerCase();
    if (alias && !BY_LEGACY.has(alias)) BY_LEGACY.set(alias, entry.destination);
  }
}

/**
 * Trả đích Next cho URL MVC gốc, hoặc null nếu không chứng minh được
 * (fail-closed). `pathname` là path thuần, không query — query gốc cố
 * ý không được mang sang đích.
 */
export function resolveLegacyRedirect(
  pathname: string,
  method: string,
): string | null {
  if (method !== 'GET' && method !== 'HEAD') return null;
  if (!pathname.startsWith('/') || pathname.startsWith('//')) return null;
  // Khoảng trắng/ký tự điều khiển (URL parser encode thành %..),
  // backslash, % mã hóa: routing MVC không sinh các dạng này trong
  // deep-link hợp lệ; từ chối thay vì giải mã đoán.
  if (/[\s\\%]/.test(pathname)) return null;
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length < 1 || segments.length > 3) return null;
  if (segments.some((s) => s === '.' || s === '..')) return null;
  const normalized = `/${segments.join('/')}`;
  const destination = BY_LEGACY.get(normalized.toLowerCase()) ?? null;
  // Alias /Login -> /login trùng chính route Next /login: path đã
  // đúng đích (đúng cả hoa/thường) thì không redirect nữa, tránh
  // vòng lặp; /Login viết hoa vẫn được chuẩn hóa một lần sang /login.
  if (destination === normalized) return null;
  return destination;
}

/**
 * dot-2962 review168 slice3 (X-34 UALogin blocker — docs/
 * ualogin-login-blocker.md): action Login MVC cũ khi parent xóa
 * HOSP.Web và repoint SSO SiteBaseHospWebHost sang host Next.
 *
 * Luồng gốc: tile SSO (WorkSpace.cshtml) POST SSO
 * /Login/GetUALoginAddres?appId=HOSP -> LoginBaseController ghép
 * SiteBaseHospWebHost + UALoginAddress ("Login/UALogin") +
 * ?access_token=<token phiên SSO> rồi JS cộng
 * &returnUrl=%2FHome%2FIndex và điều hướng browser. Sau repoint,
 * URL đó đáp host Next: /Login/UALogin?access_token=…&returnUrl=…
 * Trước dot này Next không có mapping: có cookie SSO thì middleware
 * adopt đặt next=/Login/UALogin?… (mint xong quay lại 404, token
 * lọt next), không cookie (khác host — cookie SSO host-only, không
 * Domain) thì rewrite /login và token hợp lệ bị bỏ. Cả hai đều vỡ
 * tile SSO ngay khi xóa MVC.
 *
 * Senior approve: KHÔNG thêm dòng vào bảng LEGACY_ROUTE_REDIRECTS
 * (đích là handler auth có query token, không phải page; bảng chốt
 * đích page thật + bỏ query). Middleware nhận diện riêng các action
 * Login cũ (không phân biệt hoa/thường như routing MVC, slash cuối
 * tùy chọn) và rewrite nội bộ tới handler Next tương đương:
 * - UALogin GET/HEAD -> /api/auth/sso-adopt (tái dùng mint/
 *   tombstone/must-change/đổi danh tính; access_token qua header
 *   nội bộ UA_LOGIN_TOKEN_HEADER do middleware ghi đè, returnUrl
 *   đã map qua header x-adopt-next sẵn có).
 * - OutLogin GET/HEAD -> /api/auth/logout (GET legacy, xem route).
 * - ReturnSSOHome GET/HEAD -> /api/auth/return-sso-home.
 * - GetWebClientIp GET/HEAD -> /api/auth/client-ip.
 * - Index/Login kèm returnUrl -> handler legacy-redirect trả
 *   /login?next=<đích đã map> (không kèm returnUrl thì giữ 307
 *   bảng cũ).
 * - GetAuthCode (captcha tắt, gốc 404), GetUALoginAddres (chỉ SSO
 *   host mới là nơi tile gọi; trên host HOSP không có caller vào),
 *   CheckLogin (POST form AjaxResult cũ — form Next dùng JSON
 *   /api/auth/login) và UALogin/OutLogin/… sai method: fail-closed
 *   qua handler legacy-redirect (404/405, không mint, không adopt).
 */

/** Header nội bộ middleware -> sso-adopt mang access_token UALogin. */
export const UA_LOGIN_TOKEN_HEADER = 'x-ua-login-token';

/** Header nội bộ middleware -> legacy-redirect mang đích next đã map. */
export const LEGACY_NEXT_HEADER = 'x-legacy-next';

/**
 * Header nội bộ middleware -> legacy-redirect mang đích trang gốc của
 * khách chưa đăng nhập (dot-3054, pilot vòng 95): handler re-validate
 * bằng resolveAdoptTarget rồi trả 307 tương đối `/login?next=<đích>`.
 * Middleware ghi đè header này (kèm xóa rỗng các header legacy) khi
 * rewrite khách; gọi thẳng handler kèm header giả cũng chỉ tới được
 * /login?next=<path nội bộ> — đúng bề mặt tự gõ URL đó.
 */
export const GUEST_LOGIN_NEXT_HEADER = 'x-guest-login-next';

export type LegacyLoginAction =
  | 'index'
  | 'ualogin'
  | 'outlogin'
  | 'returnssohome'
  | 'getwebclientip'
  | 'fail-closed';

/**
 * dot-2976 (r170 UALogin case-variant): fold khóa/tên theo
 * OrdinalIgnoreCase của gốc (routing, model binding, Newtonsoft)
 * — ngoài ASCII hoa/thường còn fold đơn ſ (U+017F) -> s; K
 * (U+212A) đã về k qua toLowerCase. JS toLowerCase giữ nguyên ſ
 * nên acceſs_token/ReturnſſoHome trước đây không khớp ở Next
 * trong khi gốc vẫn bind/route đúng action đó.
 */
export function foldUaCaseKey(key: string): string {
  return key.toLowerCase().replace(/ſ/g, 's');
}

/**
 * Chuẩn hoá pathname Login trước khi nhận diện action: giải mã
 * percent-encoded CHỈ chữ ASCII (%55 -> U) và hai ký tự fold
 * UTF-8 (ſ %C5%BF, K %E2%84%AA) — routing gốc giải mã segment
 * rồi khớp OrdinalIgnoreCase nên các dạng này vẫn chạy đúng
 * action; encoded separator/dot (%2F, %2E) và double-encode
 * (%2555) giữ nguyên để không tự tạo segment/action mới.
 */
function normalizeLegacyLoginPath(pathname: string): string {
  return pathname
    .replace(/%c5%bf/gi, 's')
    .replace(/%e2%84%aa/gi, 'k')
    .replace(/%([0-9a-f]{2})/gi, (raw, hex: string) => {
      const ch = String.fromCharCode(parseInt(hex, 16));
      return /[A-Za-z]/.test(ch) ? ch : raw;
    })
    .replace(/ſ/g, 's')
    .replace(/K/g, 'k');
}

/**
 * Nhận diện /Login/<action> cũ; null nếu không phải action Login.
 * dot-2976: route gốc {controller=Login}/{action=Index}/{id?}
 * nên một segment id thừa vẫn chạy action (id bị bỏ như gốc);
 * hai segment thừa/slash đôi/chấm cuối không khớp route gốc.
 */
export function resolveLegacyLoginAction(
  pathname: string,
): LegacyLoginAction | null {
  const normalized = normalizeLegacyLoginPath(pathname);
  const match = /^\/login\/([a-z]+)(?:\/[^/]+)?\/?$/i.exec(normalized);
  if (!match) {
    return /^\/login\/?$/i.test(normalized) ? 'index' : null;
  }
  switch (foldUaCaseKey(match[1])) {
    case 'index':
      return 'index';
    case 'ualogin':
      return 'ualogin';
    case 'outlogin':
      return 'outlogin';
    case 'returnssohome':
      return 'returnssohome';
    case 'getwebclientip':
      return 'getwebclientip';
    case 'getauthcode':
    case 'getualoginaddres':
    case 'checklogin':
      return 'fail-closed';
    default:
      return null;
  }
}

/**
 * access_token UALogin chỉ nhận dạng GUID canonical — token phiên
 * SSO do OperatorProvider.AddCurrent sinh Guid.NewGuid().ToString()
 * (LoginBaseController.GetUALoginAddres lấy đúng token đó). Gốc nhận
 * mọi chuỗi làm khóa Redis (kể cả khóa list:Token_…), Next
 * fail-closed: token sai dạng không chạm Redis, không mint.
 * dot-2976: Guid.ToString() sinh lowercase và gốc so token == /
 * khóa Redis exact, nên GUID uppercase/mixed là token hỏng ở gốc
 * (Redis miss) — Next chặn ngay ở shape, không chạm Redis bằng
 * khóa case-variant để dò phiên.
 */
export function isUaAccessTokenShape(
  token: string | null | undefined,
): token is string {
  return (
    typeof token === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
      token,
    )
  );
}

/**
 * dot-2967 (r169 UALogin audit): model binding ASP.NET Core khớp
 * tên query KHÔNG phân biệt hoa/thường — UALogin(string
 * access_token, string returnUrl) gốc nhận cả ?Access_Token=…&
 * ReturnUrl=…. Next searchParams.get khớp exact nên token hợp lệ
 * viết khác hoa/thường bị bỏ (về login oan) và returnUrl bị mất.
 * Helper này khớp case-insensitive như gốc, nhưng chặt hơn ở chỗ
 * trùng lặp: nhiều giá trị KHÁC nhau cho cùng một tham số (kể cả
 * khác hoa/thường của khóa) là mơ hồ -> trả '' tường minh
 * (presented-nhưng-hỏng: token không validate/không rơi xuống
 * cookie, returnUrl về `/`), không chọn bừa giá trị đầu như
 * binding gốc. Vắng mặt -> null. Trùng cùng một giá trị -> giá trị đó.
 */
export function getUaLoginParam(
  params: URLSearchParams,
  name: string,
): string | null {
  const wanted = foldUaCaseKey(name);
  let found: string | null = null;
  for (const [key, value] of params.entries()) {
    if (foldUaCaseKey(key) !== wanted) continue;
    if (found === null) {
      found = value;
    } else if (found !== value) {
      return '';
    }
  }
  return found;
}

/**
 * Đích sau UALogin/Login-Index từ returnUrl gốc (IsLocalUrl của
 * gốc, chặt hơn ở Next): returnUrl là URL MVC cũ có mapping thì về
 * đích Next tương đương (tile SSO gửi /Home/Index -> `/`, query gốc
 * bỏ như mọi legacy); là path Next thì giữ qua resolveAdoptTarget
 * nhưng cắt access_token khỏi query để token không lan sang
 * next/history/Referer; còn lại (tuyệt đối, //evil, /Login/<action>,
 * /api/auth/*, hỏng mã hoá) -> `/` fail-closed.
 */
export function resolveUaLoginTarget(
  returnUrl: string | null | undefined,
): string {
  if (!returnUrl) return '/';
  // dot-2986: resolveAdoptTarget nay tự cắt access_token mọi
  // case/fold/encoded ở query/fragment/';'/matrix-param (trước
  // đây logic cắt nằm riêng ở đây cho returnUrl dot2967/2976,
  // đích adopt/login thường vẫn lọt token) — không cắt lần hai.
  const local = resolveAdoptTarget(returnUrl);
  if (local === '/') return '/';
  const path = local.split(/[?#]/)[0];
  const legacy = resolveLegacyRedirect(path, 'GET');
  if (legacy) return legacy;
  return local;
}

/**
 * dot-2997 (r172, residual live r171): slash-cuối sau khi
 * next.config đặt skipTrailingSlashRedirect:true. Trước đây router
 * Next sinh 308 chuẩn hoá slash trước middleware và giữ nguyên
 * query, nên /LoGiN/UaLoGiN/?Access_Token=… lộ token trong
 * Location hop đầu (cùng host, chưa mint). Middleware nay tự xử
 * lý: UALogin/legacy table đã nhận slash-cuối sẵn (rewrite nội bộ,
 * không Location); page thường slash-cuối qua legacy handler trả
 * 307 canonical (middleware không sinh Location, dot-2555);
 * /api/* slash-cuối rewrite nội bộ canonical giữ method/body
 * (308 cũ giữ POST /api/auth/login/, redirect qua handler
 * GET/HEAD-only sẽ vỡ login slash-variant).
 */

/** Header nội bộ middleware -> legacy-redirect mang đích canonical slash-cuối. */
export const LEGACY_SLASH_TARGET_HEADER = 'x-legacy-slash-target';

/**
 * Đích canonical cho pathname slash-cuối (cắt mọi slash cuối, giữ
 * query đã cắt access_token mọi case/fold/encoded qua
 * stripAccessTokenFromTarget dot-2986), hoặc null nếu không phải
 * slash-cuối xử lý được (root `/`, `//` đầu, backslash/khoảng
 * trắng/control — fail-closed giữ hành vi 404/guard cũ).
 * `search` là chuỗi query kèm `?` đầu hoặc rỗng.
 */
export function resolveTrailingSlashTarget(
  pathname: string,
  search: string,
): string | null {
  if (pathname.length <= 1 || !pathname.endsWith('/')) return null;
  if (!pathname.startsWith('/') || pathname.startsWith('//')) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\\\s\u0000-\u001f\u007f]/.test(pathname)) return null;
  const canonical = pathname.replace(/\/+$/, '');
  if (!canonical || canonical === '/') return null;
  const rawSearch = search.startsWith('?') ? search : '';
  return stripAccessTokenFromTarget(`${canonical}${rawSearch}`);
}

/**
 * Re-validate đích slash-cuối tại legacy handler: đích phải đúng
 * canonical của chính legacyPath (chỉ khác slash cuối + query),
 * là page nội bộ (không /api, /_next, /login/<action> — các bề
 * mặt đó middleware rewrite nội bộ hoặc fail-closed riêng), qua
 * resolveAdoptTarget chống open-redirect/encoded-dot và sạch
 * access_token (header giả kèm token vẫn bị cắt trước Location).
 * Gọi thẳng handler kèm header giả cũng chỉ tới được canonical
 * của path tự khai, không open-redirect. Sai -> null (404).
 */
export function validateTrailingSlashRedirect(
  legacyPath: string | null | undefined,
  target: string | null | undefined,
): string | null {
  if (!legacyPath || !target) return null;
  const expected = resolveTrailingSlashTarget(legacyPath, '');
  if (!expected) return null;
  const clean = stripAccessTokenFromTarget(target);
  const cleanPath = clean.split(/[?#]/)[0];
  if (cleanPath !== expected) return null;
  if (
    cleanPath === '/api' ||
    cleanPath.startsWith('/api/') ||
    cleanPath.startsWith('/_next/')
  ) {
    return null;
  }
  // resolveAdoptTarget chặn //evil, backslash/control, encoded
  // dot/slash và /login/<action>; đích hợp lệ trả nguyên (đã sạch
  // token ở trên) nên lệch nhau là đích độc -> fail-closed.
  if (resolveAdoptTarget(clean) !== clean) return null;
  return clean;
}
