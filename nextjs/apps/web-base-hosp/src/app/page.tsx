import type { Metadata } from 'next';
import Link from 'next/link';
import { AppAlert, AppTable } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { VisitNumChart } from '@/components/VisitNumChart';
import { fetchVisitNum } from '@/lib/visit-num';
import { intParamOf } from '@/lib/int-param';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2709 X-36
import { displayMenuLabel } from '@/lib/dynamic-menu'; // dot-3043 lời chào có dấu
import styles from './home-premium.module.css'; // mẫu 3 (chỉ trình bày)

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Trang tổng quan | Base HOSP',
};

export const dynamic = 'force-dynamic';

interface PageProps {
  // dot-2510 (review71 A080): query lặp (?q=a&q=b) runtime là
  // string[] du type khai string — khai dung để guard bên dưới.
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}

/**
 * Trang chủ Base HOSP (Home/Default .NET) — trang tổng quan quản trị bệnh viện.
 * Pattern admin console SaaS healthcare chuẩn (Epic/Cerner admin): tổng quan
 * trạng thái hệ thống + điều hướng theo luồng quản trị
 * (tổ chức → khoa/phòng → nhân viên → vai trò/quyền → danh mục dùng chung)
 * + dữ liệu tham chiếu thật.
 *
 * Chỉ hiển thị dữ liệu THẬT đã verify:
 * - Biểu đồ số lượng người khám 12 tháng (Home/GetVisitNum): dữ liệu thật
 *   qua HOSP.API Home_GetVisitNum (dot-161), đệm 0 tháng thiếu như gốc;
 *   API lỗi thì alert lỗi thật, không vẽ số bịa.
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu Base HOSP — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE 5 endpoint cần JWT (401 thật thì ghi 401).
 * - Menu: bản .NET là menu ĐỘNG theo vai trò (GetMenuListByTopOrg, Base DB,
 *   53 zt=1, 44 nodes) — BFF chưa lấy được (BLOCKED-JWT); sidebar portal mới
 *   là nhóm điều hướng tĩnh theo inventory, KHÔNG giả vờ là menu theo vai trò.
 * - TUYỆT ĐỐI không gọi Home/GetNewFieldUniqueValue (HARD-BAN: ghi DB Sett)
 *   và không gọi YibaoUploadApi (HARD-BAN: gọi API BHYT ngoài).
 * - Deferred từ LOOP-1000 (không tự sửa logic .NET): K10-03 lưới tổ chức
 *   0 dòng (chờ quyết BA/PM), K10-06 thiếu xt_sffl (vendor DDL).
 */
const MENU_GROUPS: { name: string; items: { href: string; label: string }[] }[] = [
  {
    name: 'Tổ chức',
    items: [
      { href: '/to-chuc', label: 'Quản lý tổ chức' },
      { href: '/to-chuc/khoa-phong', label: 'Khoa / Phòng' },
      { href: '/to-chuc/nhan-vien', label: 'Nhân viên' },
      { href: '/to-chuc/vai-tro', label: 'Vai trò' },
      { href: '/to-chuc/nguoi-dung', label: 'Người dùng' },
    ],
  },
  {
    name: 'Dữ liệu cơ bản',
    items: [
      { href: '/du-lieu-co-ban/chan-doan', label: 'Chẩn đoán' },
      { href: '/du-lieu-co-ban/cach-dung-thuoc', label: 'Cách dùng thuốc' },
      { href: '/du-lieu-co-ban/dang-bao-che', label: 'Dạng bào chế thuốc' },
      { href: '/du-lieu-co-ban/don-vi-thuoc', label: 'Đơn vị thuốc' },
      { href: '/du-lieu-co-ban/thuoc', label: 'Thuốc (danh mục)' },
      { href: '/du-lieu-co-ban/khoa-duoc', label: 'Khoa dược' },
    ],
  },
  {
    name: 'Thanh toán & phục hồi',
    items: [
      { href: '/thanh-toan/phan-loai-phi', label: 'Phân loại phí (cây)' },
      { href: '/thanh-toan/hang-muc-phi', label: 'Hạng mục phí' },
      { href: '/thanh-toan/khu-phong', label: 'Khu / Buồng bệnh' },
      { href: '/thanh-toan/giuong-benh', label: 'Giường bệnh' },
      { href: '/phuc-hoi/phan-loai-phi', label: 'Phân loại phí phục hồi' },
      { href: '/san-pham/loai-san-pham', label: 'Loại sản phẩm' },
    ],
  },
];

// Mẫu 3: KPI trắng viền xám, số xanh biển đậm một màu — chỉ giữ ký hiệu nguồn.
const KPI_MARKS: string[] = ['TC', 'KP', 'ND', 'MQ', 'UD'];

// dot-3299 premium đợt 2: icon SVG thật (currentColor) cho từng thẻ
// KPI/menu nhanh/nhóm mô-đun thay ký hiệu chữ/số thứ tự — mẫu thẻ
// chỉ số của HIS hiện đại (Epic/Viettel/VNPT). Chỉ trình
// bày: số liệu, href, nhãn và logic lấy dữ liệu giữ nguyên.
const KPI_ICON_PATHS: string[][] = [
  ['M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16', 'M2 21h20', 'M12 7h.01M12 11h.01M12 15h.01M8 7h.01M8 11h.01'],
  ['m12 3 9 5-9 5-9-5 9-5Z', 'm3 13 9 5 9-5'],
  ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  ['M4 6h16M4 12h16M4 18h10', 'm17 17 2 2 4-4'],
  ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
];
const QUICK_ICON_PATHS: string[][] = [
  ['M6 2h12v20l-3-2-3 2-3-2-3 2V2Z', 'M9 7h6M9 11h6'],
  ['M9 14 4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3'],
  ['M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8', 'M2 17h20', 'M6 10V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4'],
  ['M9 4h6v3H9z', 'M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3', 'm9 15 2 2 4-4'],
  ['M9 14 4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3'],
];
const GROUP_ICON_PATHS: string[][] = KPI_ICON_PATHS.slice(0, 1).concat([
  ['M12 3c4.97 0 9 1.34 9 3s-4.03 3-9 3-9-1.34-9-3 4.03-3 9-3Z', 'M3 6v12c0 1.66 4.03 3 9 3s9-1.34 9-3V6', 'M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3'],
  ['M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z', 'M16 12h.01', 'M3 10h18'],
]);
function PremiumIcon({ paths, className }: { paths: string[]; className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  // dot-2510: q lặp là mang -> (sp.q).trim crash 500 trước đây;
  // q không phải chuỗi don thì bo lọc (không doan phần tử nào),
  // page mang/rác intParamOf đã về fallback.
  const q = (typeof sp.q === 'string' ? sp.q : '').trim();
  const page = Math.max(1, intParamOf(typeof sp.page === 'string' ? sp.page : undefined, 1) || 1);
  const rowsPerPage = 10;

  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, appsRes, visitRes] = await Promise.allSettled([
    getMediUsageList(),
    getDrugFormulationUsageList(),
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(1, 1, undefined, operator),
    getMenuList(operator),
    getRegAppList(operator),
    fetchVisitNum(operator),
  ]);

  const drugs = drugRes.status === 'fulfilled' ? drugRes.value : null;
  const formulations = formRes.status === 'fulfilled' ? formRes.value : null;
  const filtered = drugs
    ? q
      ? drugs.filter((r) => `${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`.toLowerCase().includes(q.toLowerCase()))
      : drugs
    : null;
  const totalPages = filtered ? Math.max(1, Math.ceil(filtered.length / rowsPerPage)) : 1;
  // dot-2510: page vượt tổng trang trước đây slice rỗng + hiện
  // "Trang 999/1" và emptyTitle giả dù dữ liệu thật có; kẹp về
  // trang cuối thật (link trước/sau + nhãn trang theo effectivePage).
  const effectivePage = Math.min(page, totalPages);
  const pageRows = filtered
    ? filtered.slice((effectivePage - 1) * rowsPerPage, effectivePage * rowsPerPage)
    : [];

  const gated: { name: string; endpoint: string; status: string; detail: string; unlock: string }[] = [
    { name: 'Tổ chức', endpoint: 'Dữ liệu thật qua API', status: orgRes.status, detail: orgRes.status === 'rejected' ? friendlyErrorMessage(orgRes.reason, 'Không rõ lỗi') : `${orgRes.value.length} tổ chức`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Khoa / Phòng', endpoint: 'Dữ liệu thật qua API', status: deptRes.status, detail: deptRes.status === 'rejected' ? friendlyErrorMessage(deptRes.reason, 'Không rõ lỗi') : `${deptRes.value.length} khoa`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Người dùng', endpoint: 'Dữ liệu thật qua API', status: userRes.status, detail: userRes.status === 'rejected' ? friendlyErrorMessage(userRes.reason, 'Không rõ lỗi') : `${userRes.value.total} người dùng`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Menu theo vai trò', endpoint: 'Dữ liệu thật qua API', status: menuRes.status, detail: menuRes.status === 'rejected' ? friendlyErrorMessage(menuRes.reason, 'Không rõ lỗi') : `${menuRes.value.length} mục menu`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Ứng dụng đã đăng ký', endpoint: 'Dữ liệu thật qua API', status: appsRes.status, detail: appsRes.status === 'rejected' ? friendlyErrorMessage(appsRes.reason, 'Không rõ lỗi') : `${appsRes.value.length} ứng dụng`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3: trắng chủ đạo, xanh biển đậm một màu, full bề ngang
          (không giới hạn chiều rộng gom giữa), đệm 16–24px. */}
      <div className="w-full min-w-0">
      <header className={`his-hero mb-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6 ${styles.hero}`}>
        <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
        <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#003087]">
          Cổng quản trị bệnh viện
        </p>
        <h1 className={`mt-2 text-[28px] font-bold leading-tight tracking-tight text-[#1F2A33] sm:text-[32px] ${styles.heroTitle}`}>Trang chủ — Quản trị bệnh viện</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#42525E] sm:text-[15px]">
          {/* dot-3043: userName từ DB có thể không dấu — hiển thị qua
              helper để lời chào có dấu đầy đủ; userCode giữ nguyên. */}
          Xin chào{' '}
          <strong>
            {operator.userName
              ? displayMenuLabel(operator.userName)
              : (operator.userCode ?? '')}
          </strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — cổng quản trị bệnh viện.
          Luồng quản trị: tổ chức → khoa/phòng → nhân viên → vai trò/quyền → danh mục dùng chung.
          Menu theo vai trò lấy từ hệ thống gốc; thanh điều hướng là nhóm tĩnh theo danh mục chức năng — không giả vờ lọc theo vai trò.
        </p>
        {/* dot-2557: link Về trang chủ SSO — thẻ <a> thường, không
            prefetch (route hủy phiên cổng này), fail-closed /login. */}
        <p className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href="/api/auth/return-sso-home"
            className="inline-flex min-h-[44px] items-center justify-center rounded-sm bg-[#003087] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#00215C] focus:outline-none focus:ring-2 focus:ring-[#005EB8] focus:ring-offset-2"
          >
            Về trang chủ SSO
          </a>
          <span className="text-sm text-[#42525E]">
            Kết thúc phiên cổng này và quay về trang chủ đăng nhập chung để chọn cổng khác.
          </span>
        </p>
        <ol aria-label="Luồng quản trị năm bước" className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-2">
          {['Tổ chức', 'Khoa / Phòng', 'Nhân viên', 'Vai trò / Quyền', 'Danh mục dùng chung'].map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 border border-[#D0D7DE] bg-white py-1.5 pl-1.5 pr-3 text-[13px] font-semibold text-[#1F2A33]">
                <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center bg-[#003087] text-xs font-bold text-white">{i + 1}</span>
                {step}
              </span>
              {i < 4 ? <span aria-hidden="true" className="hidden text-[#8A9BA5] sm:block">→</span> : null}
            </li>
          ))}
        </ol>
        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { value: `${gated.length - blockedCount}/${gated.length}`, label: 'Nguồn dữ liệu kết nối được' },
            { value: `${MENU_GROUPS.reduce((sum, g) => sum + g.items.length, 0)}`, label: 'Chức năng quản trị trong luồng' },
            { value: `${MENU_GROUPS.length}`, label: 'Nhóm quản trị bệnh viện' },
          ].map((stat) => (
            <div key={stat.label} className="flex min-w-0 flex-col border border-[#D0D7DE] bg-white px-4 py-3">
              <dt className="order-2 mt-1 block break-words text-[13px] leading-snug text-[#5A6B76]">{stat.label}</dt>
              <dd className="order-1 text-[30px] font-bold tabular-nums leading-none tracking-tight text-[#003087]">{stat.value}</dd>
            </div>
          ))}
        </dl>
        </div>
        {/* Panel trạng thái nguồn dữ liệu — nguyên gated thật. */}
        <div className={`min-w-0 border border-[#D0D7DE] bg-white p-4 sm:p-5 ${styles.statusPanel}`}>
          <div className="flex items-end justify-between gap-3">
            <p className="min-w-0 break-words text-xs font-bold uppercase tracking-[0.14em] text-[#42525E]">Tổng quan kết nối dữ liệu</p>
            <p className="shrink-0 text-3xl font-bold tabular-nums tracking-tight text-[#003087]">{`${gated.length - blockedCount}/${gated.length}`}</p>
          </div>
          <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden bg-[#E6EBEE]">
            <div className="h-full bg-[#003087]" style={{ width: `${gated.length ? ((gated.length - blockedCount) / gated.length) * 100 : 0}%` }} />
          </div>
          <div aria-hidden="true" className={styles.statusSegments}>
            {gated.map((g) => (
              <span key={g.name} className={`${styles.statusSegment} ${g.status === 'fulfilled' ? styles.statusSegmentOk : styles.statusSegmentBad}`} />
            ))}
          </div>
          <ul className="mt-2 flex flex-col divide-y divide-[#E6EBEE]">
            {gated.map((g) => (
              <li key={g.name} className="flex min-w-0 items-center gap-3 py-2.5">
                <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${g.status === 'fulfilled' ? 'bg-[#003087]' : 'bg-red-700'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-semibold text-[#1F2A33]">{g.name}</span>
                  <span className="block break-words text-xs text-[#5A6B76]">{g.detail}</span>
                </span>
                <span className={`shrink-0 text-xs font-bold ${g.status === 'fulfilled' ? 'text-[#003087]' : 'text-red-700'}`}>{g.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được'}</span>
              </li>
            ))}
          </ul>
        </div>
        </div>
      </header>

      {blockedCount > 0 ? (
      <div data-testid="jwt-blocked-banner">
        <AppAlert tone="danger" title={`Chưa kết nối được dữ liệu có phân quyền — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
          <p>
            Các danh sách tổ chức, khoa, người dùng, menu theo vai trò và ứng dụng đã đăng ký đều cần mã truy cập dịch vụ.
            Trang chủ đã kết nối bằng mã truy cập dịch vụ; lỗi còn lại là lỗi kết nối thật tới hệ thống gốc — xem chi tiết từng nguồn bên dưới.
          </p>
        </AppAlert>
      </div>
      ) : null}

      {/* Thẻ KPI mẫu 3: trắng, viền xám mảnh, số xanh biển đậm —
          mọi thẻ cùng một màu, số/chữ nguyên kết quả kiểm tra thật. */}
      <section aria-label="Tổng quan kết nối dữ liệu" className="mt-4 w-full" data-testid="home-kpi">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-[#1F2A33]">
            <span aria-hidden="true" className={`h-6 w-1 shrink-0 bg-[#003087] ${styles.headingBar}`} />
            Tổng quan kết nối dữ liệu
          </h2>
          <p className="text-sm text-[#5A6B76]">Kiểm tra trực tiếp từ hệ thống gốc</p>
        </div>
        <ul className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {gated.map((g, i) => (
            <li key={g.name} className={`his-kpi group relative min-w-0 border bg-white p-4 text-[#1F2A33] ${styles.kpiCard} ${g.status === 'fulfilled' ? 'border-[#D0D7DE]' : 'border-red-300'}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words text-[13px] font-medium text-[#5A6B76]">{g.name}</p>
                <span aria-hidden="true" data-mark={KPI_MARKS[i]} className={`flex h-9 w-9 shrink-0 items-center justify-center border border-[#D0D7DE] bg-white text-[#003087] ${styles.kpiIcon}`}>
                  <PremiumIcon paths={KPI_ICON_PATHS[i]} className="h-5 w-5" />
                </span>
              </div>
              <p className={`mt-2 break-words text-[28px] font-bold leading-tight tracking-tight tabular-nums ${g.status === 'fulfilled' ? 'text-[#003087]' : 'text-red-700'}`}>{g.detail}</p>
              <p className="mt-1 break-words text-[13px] text-[#5A6B76]">{g.endpoint}</p>
              <p className={`mt-3 flex items-center gap-2 text-[13px] font-semibold ${g.status === 'fulfilled' ? 'text-[#003087]' : 'text-red-700'}`}>
                <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${g.status === 'fulfilled' ? 'bg-[#003087]' : 'bg-red-700'}`} />
                {g.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được'}
                <span className="font-normal text-[#5A6B76]">· Kiểm tra trực tiếp</span>
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-3 border border-amber-300 border-l-4 border-l-amber-600 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900" data-testid="home-zzfake-note">
          Lưu ý dữ liệu trình diễn: số lượng ở các thẻ trên lấy trực tiếp từ môi trường trình diễn
          và có thể gồm các dòng dữ liệu giả mang dấu <strong>ZZFAKE</strong> dùng để kiểm thử và
          trình diễn — không phải số liệu thật của bệnh viện. Dữ liệu thật chỉ nhập khi triển khai
          tại bệnh viện; toàn bộ dòng ZZFAKE được dọn sạch, đếm về không trước khi đưa vào sử dụng thật.
        </p>
      </section>

      {/* Menu nhanh 5 thẻ gốc Default.cshtml; đích chưa có trong cổng
          này nên ghi rõ chưa mở, không link/nút giả. */}
      <section aria-label="Menu nhanh" className={`his-surface mt-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6 ${styles.section}`} data-testid="home-quick-menu">
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-[#1F2A33]"><span aria-hidden="true" className={`h-6 w-1 shrink-0 bg-[#003087] ${styles.headingBar}`} />Menu nhanh</h2>
        <div className="mt-4 grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Ghi nợ ngoại trú' },
            { label: 'Hoàn phí ngoại trú' },
            { label: 'Ghi nợ nội trú' },
            { label: 'Thực hiện ghi nợ nội trú' },
            { label: 'Hoàn phí nội trú' },
          ].map((tile, i) => (
            <div
              key={tile.label}
              className={`min-h-[128px] min-w-0 border border-[#D0D7DE] bg-white p-4 text-[#1F2A33] ${styles.quickTile}`}
            >
              <span aria-hidden="true" className={`inline-flex h-10 w-10 items-center justify-center border border-[#D0D7DE] bg-white text-[#003087] ${styles.quickIcon}`}>
                <PremiumIcon paths={QUICK_ICON_PATHS[i]} className="h-5 w-5" />
              </span>
              <h3 className="mt-3 break-words text-[15px] font-bold leading-snug text-[#1F2A33]">{tile.label}</h3>
              <p className="mt-2 text-[13px] font-medium text-[#5A6B76]">Chưa mở trong cổng này</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-[#5A6B76]">
          Năm mục trên đúng menu nhanh của bản gốc; trang ghi nợ/hoàn phí tương ứng chưa có trong cổng
          Base HOSP mới nên chưa gắn liên kết — thực hiện ở bản gốc/cổng thanh toán.
        </p>
      </section>

      <section aria-label="Biểu đồ số lượng người khám" className={`his-surface mt-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6 ${styles.section}`}>
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-[#1F2A33]"><span aria-hidden="true" className={`h-6 w-1 shrink-0 bg-[#003087] ${styles.headingBar}`} />Số lượt khám</h2>
        <p className="mt-1 text-sm text-[#5A6B76]">Số lượng người khám ngoại trú / nội trú theo 12 tháng của năm hiện tại.</p>
        <VisitNumChart
          data={visitRes.status === 'fulfilled' ? visitRes.value : null}
          error={visitRes.status === 'rejected' ? friendlyErrorMessage(visitRes.reason, 'Không rõ lỗi') : undefined}
        />
      </section>

      <section aria-label="Luồng quản trị" className={`his-surface mt-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6 ${styles.section}`}>
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-[#1F2A33]"><span aria-hidden="true" className={`h-6 w-1 shrink-0 bg-[#003087] ${styles.headingBar}`} />Luồng quản trị bệnh viện</h2>
        <p className="mt-1 text-sm text-[#5A6B76]">
          Thứ tự làm việc chuẩn của quản trị nền tảng: mở tổ chức, thêm khoa/phòng, thêm nhân viên,
          gán vai trò và phân quyền, rồi mới dùng các danh mục dùng chung (thuốc, phí, giường…).
          Hai mục còn chờ vẫn giữ nguyên trạng thái, không tự sửa logic gốc:
          lưới tổ chức chưa có dòng (chờ quyết nghiệp vụ) và thiếu bảng phân loại phí từ nhà cung cấp.
        </p>
        <div className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
          {MENU_GROUPS.map((g, gi) => (
            <div key={g.name} className={`min-w-0 border border-[#D0D7DE] bg-white p-4 sm:p-5 ${styles.moduleCard}`}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="flex min-w-0 items-center gap-3 break-words text-base font-bold tracking-tight text-[#1F2A33]">
                  <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#D0D7DE] bg-white text-[#003087]">
                    <PremiumIcon paths={GROUP_ICON_PATHS[gi]} className="h-5 w-5" />
                  </span>
                  {g.name}
                </h3>
                <span className="shrink-0 text-[13px] font-semibold tabular-nums text-[#5A6B76]">{g.items.length} chức năng</span>
              </div>
              <ul className="mt-2 flex flex-col divide-y divide-[#E6EBEE]">
                {g.items.map((it) => (
                  <li key={it.href} className={`min-w-0 ${styles.moduleLink}`}>
                    <Link prefetch={false} href={it.href} className="flex min-h-[44px] items-center break-words px-1 text-sm font-medium text-[#005EB8] hover:text-[#003087] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">
                      <span className="min-w-0 flex-1">{it.label}</span>
                      <span aria-hidden="true" className="ml-2 shrink-0 font-bold text-[#003087]">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-[#5A6B76]">
          Đủ 69 trang (61 liên kết trong menu điều hướng) theo danh mục chức năng: <Link prefetch={false} href="/to-chuc" className="inline-flex min-h-[44px] items-center px-1 align-middle font-medium text-[#005EB8] underline hover:text-[#003087] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">tổ chức</Link>,{' '}
          <Link prefetch={false} href="/tu-dien" className="inline-flex min-h-[44px] items-center px-1 align-middle font-medium text-[#005EB8] underline hover:text-[#003087] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">từ điển</Link>,{' '}
          <Link prefetch={false} href="/du-lieu-co-ban/thuoc" className="inline-flex min-h-[44px] items-center px-1 align-middle font-medium text-[#005EB8] underline hover:text-[#003087] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">danh mục thuốc</Link>,{' '}
          <Link prefetch={false} href="/thanh-toan/hang-muc-phi" className="inline-flex min-h-[44px] items-center px-1 align-middle font-medium text-[#005EB8] underline hover:text-[#003087] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">thanh toán</Link>,{' '}
          <Link prefetch={false} href="/phuc-hoi/hang-muc-phi" className="inline-flex min-h-[44px] items-center px-1 align-middle font-medium text-[#005EB8] underline hover:text-[#003087] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">phục hồi</Link>,{' '}
          <Link prefetch={false} href="/san-pham/loai-san-pham" className="inline-flex min-h-[44px] items-center px-1 align-middle font-medium text-[#005EB8] underline hover:text-[#003087] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">sản phẩm</Link> và{' '}
          <Link prefetch={false} href="/he-thong/cau-hinh-toan-cuc" className="inline-flex min-h-[44px] items-center px-1 align-middle font-medium text-[#005EB8] underline hover:text-[#003087] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">hệ thống</Link>.
        </p>
      </section>

      <section aria-label="Trạng thái kết nối" className={`his-surface mt-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6 ${styles.section}`} data-testid="connection-status">
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-[#1F2A33]"><span aria-hidden="true" className={`h-6 w-1 shrink-0 bg-[#003087] ${styles.headingBar}`} />Trạng thái kết nối (kiểm tra trực tiếp)</h2>
        <p className="mt-1 text-sm text-[#5A6B76]">
          {blockedCount === 0
            ? 'Tất cả 5 nguồn dữ liệu đã kết nối được.'
            : `${blockedCount}/5 nguồn dữ liệu chưa kết nối được — xem lỗi chi tiết từng nguồn bên dưới.`}
        </p>
        <div className="mt-3 w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Kết quả kiểm tra kết nối hệ thống (cuộn ngang)">
          <AppTable
            caption="Kết quả kiểm tra kết nối hệ thống"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Điểm cuối API', render: (r) => r.endpoint },
              { key: 'status', header: 'Trạng thái', render: (r) => r.status },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated.map((g) => ({
              name: g.name,
              endpoint: g.endpoint,
              status: g.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — xem lỗi chi tiết',
              detail: g.detail,
            }))}
            emptyTitle="Không có kết quả kiểm tra"
          />
        </div>
      </section>

      <section aria-label="Dữ liệu tham chiếu thật" className={`his-surface mt-4 w-full border border-[#D0D7DE] bg-white p-4 sm:p-6 ${styles.section}`}>
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-[#1F2A33]"><span aria-hidden="true" className={`h-6 w-1 shrink-0 bg-[#003087] ${styles.headingBar}`} />Dữ liệu tham chiếu thật — cách dùng thuốc</h2>
        <p className="mt-1 text-sm text-[#5A6B76]">
          Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu chứng minh
          Kết nối tới hệ thống gốc còn hoạt động — <strong>không phải</strong> số liệu quản trị của Base HOSP.
          {formulations ? ` Có ${formatNumber(formulations.length)} dạng bào chế liên hệ cách dùng.` : ' Dạng bào chế chưa tải được.'}
        </p>
        <p className="mt-3 text-sm text-[#5A6B76]" data-testid="home-drug-usage-count" aria-live="polite">
          {pagedCountStateLabel({
            loading: false,
            error: drugs === null ? 'Không tải được cách dùng thuốc' : '',
            total: filtered ? filtered.length : null,
            unit: filtered && q ? `mục cách dùng thuốc khớp “${q}”` : 'mục cách dùng thuốc',
            page: effectivePage,
            totalPages: filtered ? totalPages : null,
          })}
        </p>
        {drugs === null ? (
          <div className="mt-3">
            <AppAlert tone="danger" title="Chưa tải được cách dùng thuốc">
              {drugRes.status === 'rejected' ? friendlyErrorMessage(drugRes.reason, 'Không rõ lỗi') : 'Không rõ lỗi'}
            </AppAlert>
          </div>
        ) : (
          <>
            <form method="get" className={`mt-4 flex w-full flex-wrap gap-2 border border-[#D0D7DE] bg-white p-3 ${styles.searchPanel}`} role="search" aria-label="Tìm cách dùng thuốc">
              <label className="sr-only" htmlFor="q">
                Tìm cách dùng thuốc
              </label>
              <span className="relative min-w-0 flex-1">
                <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#003087]">
                  <PremiumIcon paths={['M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z', 'm20 20-3.8-3.8']} className="h-5 w-5" />
                </span>
              <input
                id="q"
                name="q"
                defaultValue={q}
                placeholder="Tìm theo tên / mã / mã vần…"
                className="min-h-[44px] h-11 w-full min-w-0 rounded-sm border border-[#8A9BA5] bg-white py-2 pl-11 pr-4 text-base outline-none transition focus:border-[#003087] focus:ring-2 focus:ring-[#005EB8]/40"
              />
              </span>
              <button type="submit" className="inline-flex min-h-[44px] h-11 items-center rounded-sm bg-[#003087] px-6 py-2 text-sm font-bold text-white transition hover:bg-[#00215C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8] focus-visible:ring-offset-2">
                Tìm kiếm
              </button>
            </form>
            <div className="mt-3 w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Danh sách cách dùng thuốc (cuộn ngang)">
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => r.yfmc ?? '' },
                  { key: 'yfCode', header: 'Mã', render: (r) => r.yfCode ?? '' },
                  { key: 'py', header: 'Mã đầu chữ', render: (r) => r.py ?? '' },
                ]}
                rows={pageRows.map((r) => ({ yfmc: r.yfmc, yfCode: r.yfCode, py: r.py }))}
                emptyTitle={q ? 'Không tìm thấy cách dùng thuốc nào' : 'Chưa có cách dùng thuốc'}
              />
            </div>
            <nav aria-label="Phân trang cách dùng thuốc" className="mt-2 text-sm text-[#5A6B76]">
              Trang {formatNumber(effectivePage)}/{formatNumber(totalPages)} — tổng {formatNumber(filtered?.length ?? 0)} mục.
              {effectivePage > 1 ? (
                <>
                  {' '}
                  <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${effectivePage - 1}`} className="inline-flex min-h-[44px] items-center px-1 align-middle font-medium text-[#005EB8] underline hover:text-[#003087] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">
                    Trang trước
                  </Link>
                </>
              ) : null}
              {effectivePage < totalPages ? (
                <>
                  {' '}
                  <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${effectivePage + 1}`} className="inline-flex min-h-[44px] items-center px-1 align-middle font-medium text-[#005EB8] underline hover:text-[#003087] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005EB8]">
                    Trang sau
                  </Link>
                </>
              ) : null}
            </nav>
          </>
        )}
      </section>
      </div>
    </Shell>
  );
}
