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
 * - dot-2543 (X-01 fix, defect live r81): Location tương đối làm Next
 *   standalone parse `new URL(location)` không base ->
 *   ERR_INVALID_URL -> 500 trên legacy URL hợp lệ, nên Location phải
 *   TUYỆT ĐỐI. Bản dot-2543 dựng từ Host header đã validate, nhưng
 *   live r83 chứng minh standalone suy diễn cả Host middleware nhìn
 *   thấy thành `localhost:3533` bất kể Host browser thật (N-01) và
 *   `x-forwarded-proto` cũng đổi được scheme — Location đẩy browser
 *   rời 127.0.0.1, mất cookie SSO/BFF host-bound.
 * - dot-2549 (X-01 fix, defect live r83): origin Location CHỈ từ cấu
 *   hình public origin hiện có của portal (`NEXT_PUBLIC_APP_URL`,
 *   mặc định http://127.0.0.1:3533) đã validate chặt là origin trần
 *   canonical (buildLegacyRedirectLocation). Bỏ hẳn Host/
 *   x-forwarded-host/x-forwarded-proto/protocol suy diễn của
 *   request — không header nào của client đổi được đích, nên không
 *   open-redirect. Config thiếu/hỏng/không canonical -> null,
 *   middleware không redirect (fail-closed, rơi về luồng cũ, không
 *   500). Vận hành phải đặt NEXT_PUBLIC_APP_URL = origin công khai
 *   thật trước khi build (biến NEXT_PUBLIC_ được Next inline lúc
 *   build; đổi origin là rebuild), xem .env.local.example.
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
 * dot-2549 (X-01 fix, defect live r83): dựng Location TUYỆT ĐỐI cho
 * đích legacy từ cấu hình public origin của portal
 * (`NEXT_PUBLIC_APP_URL` do middleware truyền vào), hoặc null nếu
 * không validate được (fail-closed — middleware khi đó không
 * redirect, rơi về luồng session/404 cũ, không 500).
 *
 * Vì sao không dựng từ request nữa: live r83 chứng minh Next
 * standalone suy diễn host middleware nhìn thấy thành `localhost`
 * bất kể Host browser thật (N-01) và `x-forwarded-proto` đổi được
 * scheme của req.nextUrl — mọi nguồn từ request (Host, forwarded,
 * protocol) đều không đáng tin để giữ cookie host-bound 127.0.0.1.
 * Origin cấu hình là nguồn duy nhất vận hành kiểm soát được, đúng
 * mẫu canonical-URL của các framework (NEXTAUTH_URL, Django
 * ALLOWED_HOSTS...): client không khai được nên không
 * open-redirect.
 *
 * Validate chặt, config sai là fail-closed thay vì đoán:
 * - Chỉ origin trần `http(s)://host[:cổng]` kèm tối đa một slash
 *   cuối: không userinfo, không path/query/fragment, không khoảng
 *   trắng/điều khiển/backslash/%/ký tự lạ ở bất kỳ đâu.
 * - Host canonical: hostname ASCII (nhãn chữ/số/gạch, chấm ngăn,
 *   một nhãn intranet được phép, chấm cuối FQDN được phép), IPv4 4
 *   octet không leading-zero, hoặc [IPv6] canonical, cổng tùy chọn
 *   1-65535 không leading-zero.
 * - URL parser rất dễ dãi (2130706433 -> 127.0.0.1, %2e -> .,
 *   a_b/example..vn vẫn qua) nên sau khi dựng URL còn so url.host
 *   với host đã validate: parser chuẩn hóa khác đi là từ chối, trừ
 *   cổng mặc định của scheme (http:80/https:443 bị URL bỏ khi
 *   serialize — đó là chuẩn hóa đúng, vẫn cùng origin).
 * - Đích cũng kiểm lại phòng thủ chiều sâu: path nội bộ một slash,
 *   không query/fragment/backslash/%/khoảng trắng, để helper không
 *   bao giờ thành open-redirect kể cả khi bảng mapping đổi sau này.
 */
export function buildLegacyRedirectLocation(
  destination: string,
  configuredOrigin: string | null | undefined,
): string | null {
  if (
    !destination.startsWith('/') ||
    destination.startsWith('//') ||
    /[\s\\%#?]/.test(destination)
  ) {
    return null;
  }
  if (!configuredOrigin || configuredOrigin.length > 300) return null;
  // Không trim đoán: khoảng trắng/điều khiển/backslash trong config
  // là cấu hình hỏng, fail-closed để vận hành thấy và sửa.
  // eslint-disable-next-line no-control-regex
  if (/[\s\\\u0000-\u001f\u007f]/.test(configuredOrigin)) return null;
  const originMatch = /^(https?):\/\/([^/?#]+)\/?$/i.exec(configuredOrigin);
  if (!originMatch) return null;
  const protocol = `${originMatch[1].toLowerCase()}:`;
  const host = originMatch[2].toLowerCase();
  if (host.length > 259) return null;

  let hostname: string;
  let port: string | null = null;
  if (host.startsWith('[')) {
    const match = /^\[([0-9a-f:.]+)\](?::([0-9]{1,5}))?$/.exec(host);
    if (!match) return null;
    hostname = `[${match[1]}]`;
    port = match[2] ?? null;
  } else {
    const match = /^([a-z0-9.-]+)(?::([0-9]{1,5}))?$/.exec(host);
    if (!match) return null;
    hostname = match[1];
    port = match[2] ?? null;
    // Hostname: nhãn 1-63 ký tự, không bắt đầu/kết thúc bằng gạch,
    // chấm cuối FQDN tùy chọn; tổng <= 253. Nhãn toàn số/chấm thì
    // phải là IPv4 thật (4 octet 0-255, không leading-zero) — chặn
    // dạng số nguyên/octal mà URL parser tự đổi sang IP khác.
    const bare = hostname.endsWith('.') ? hostname.slice(0, -1) : hostname;
    if (!bare || bare.length > 253) return null;
    const labels = bare.split('.');
    if (
      labels.some(
        (label) =>
          label.length < 1 ||
          label.length > 63 ||
          label.startsWith('-') ||
          label.endsWith('-'),
      )
    ) {
      return null;
    }
    if (/^[0-9.]+$/.test(bare)) {
      if (labels.length !== 4) return null;
      if (
        labels.some(
          (octet) =>
            !/^(0|[1-9][0-9]{0,2})$/.test(octet) || Number(octet) > 255,
        )
      ) {
        return null;
      }
    }
  }
  if (port !== null) {
    // Cổng leading-zero (03533) bị URL parser chuẩn hóa thành cổng
    // khác với chữ đã cấu hình — từ chối thay vì đoán.
    if (!/^[1-9][0-9]{0,4}$/.test(port) || Number(port) > 65535) return null;
  }

  let url: URL;
  try {
    url = new URL(destination, `${protocol}//${host}`);
  } catch {
    return null;
  }
  // Parser chuẩn hóa host khác chữ đã validate (IPv6 không
  // canonical, dạng IP lạ...) -> fail-closed. Ngoại lệ duy nhất:
  // cổng mặc định của scheme bị bỏ khi serialize.
  const defaultPort = protocol === 'https:' ? '443' : '80';
  const expectedHost = port === defaultPort ? hostname : host;
  if (url.host !== expectedHost) return null;
  if (url.username || url.password) return null;
  return url.href;
}
