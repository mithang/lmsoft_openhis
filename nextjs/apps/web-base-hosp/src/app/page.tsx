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
import styles from './home-premium.module.css'; // dot-3317 premium đợt 5 (chỉ trình bày)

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

// dot-3297 premium home: màu nhấn + ký hiệu viết tắt cho 5 thẻ KPI
// theo đúng thứ tự nguồn dữ liệu thật trong `gated` bên dưới — chỉ
// trình bày, không thêm số liệu/nút/chức năng mới.
const KPI_STYLES: { mark: string; chip: string; bar: string; card: string }[] = [
  { mark: 'TC', chip: 'bg-white/20 text-white shadow-black/20 ring-1 ring-inset ring-white/40', bar: 'from-teal-300 via-cyan-300 to-emerald-300', card: 'from-teal-800 via-teal-700 to-cyan-700 shadow-teal-900/40 hover:shadow-teal-800/50' },
  { mark: 'KP', chip: 'bg-white/20 text-white shadow-black/20 ring-1 ring-inset ring-white/40', bar: 'from-cyan-300 via-sky-300 to-teal-300', card: 'from-cyan-800 via-sky-700 to-blue-700 shadow-sky-900/40 hover:shadow-sky-800/50' },
  { mark: 'ND', chip: 'bg-white/20 text-white shadow-black/20 ring-1 ring-inset ring-white/40', bar: 'from-indigo-300 via-violet-300 to-cyan-300', card: 'from-indigo-800 via-indigo-700 to-violet-700 shadow-indigo-900/40 hover:shadow-indigo-800/50' },
  { mark: 'MQ', chip: 'bg-white/20 text-white shadow-black/20 ring-1 ring-inset ring-white/40', bar: 'from-violet-300 via-fuchsia-300 to-indigo-300', card: 'from-violet-800 via-purple-700 to-fuchsia-700 shadow-purple-900/40 hover:shadow-purple-800/50' },
  { mark: 'UD', chip: 'bg-white/20 text-white shadow-black/20 ring-1 ring-inset ring-white/40', bar: 'from-emerald-300 via-teal-300 to-cyan-300', card: 'from-emerald-800 via-emerald-700 to-teal-700 shadow-emerald-900/40 hover:shadow-emerald-800/50' },
];

// dot-3299 premium đợt 2: icon SVG thật (currentColor) cho từng thẻ
// KPI/menu nhanh/nhóm mô-đun thay ký hiệu chữ/số thứ tự — mẫu thẻ
// chỉ số gradient của HIS hiện đại (Epic/Viettel/VNPT). Chỉ trình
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
// dot-3311 premium đợt 4: nhấn màu riêng từng nhóm mô-đun (chỉ
// trình bày, thứ tự khớp MENU_GROUPS thật ở trên).
const GROUP_ACCENTS: { bar: string; icon: string; chip: string }[] = [
  { bar: 'from-teal-500 via-cyan-500 to-emerald-400', icon: 'from-teal-600 to-cyan-700 shadow-teal-700/40', chip: 'bg-teal-50 text-teal-900 ring-teal-200' },
  { bar: 'from-indigo-500 via-violet-500 to-fuchsia-400', icon: 'from-indigo-600 to-violet-700 shadow-indigo-700/40', chip: 'bg-indigo-50 text-indigo-900 ring-indigo-200' },
  { bar: 'from-amber-500 via-orange-500 to-rose-400', icon: 'from-amber-600 to-rose-600 shadow-rose-700/40', chip: 'bg-amber-50 text-amber-900 ring-amber-200' },
];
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
  // "Trang 999/1" và emptyTitle gia du du liệu that có; kep về
  // trang cuối that (link trước/sau + nhãn trang theo effectivePage).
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
      <header className={`his-hero relative mb-8 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#03201f] via-teal-900 to-[#0b5563] p-6 shadow-[0_28px_60px_-24px_rgba(4,47,46,0.65)] ring-1 ring-teal-950/40 sm:p-8 ${styles.hero}`}>
        {/* dot-3297: họa tiết chấm + quầng sáng trang trí, không
            tương tác, không che nội dung (pointer-events-none). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(204,251,241,0.9) 1px, transparent 0)', backgroundSize: '22px 22px' }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-cyan-400/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-teal-300/20 blur-3xl" />
        {/* dot-3311: lưới kỹ thuật mờ + vòng conic + dải nhấn trên
            cùng + đường nhịp trang trí — lớp thị giác trung tâm
            điều hành kiểu Epic/Oracle Health, không chứa số liệu. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.13]" style={{ backgroundImage: 'linear-gradient(rgba(153,246,228,0.55) 1px, transparent 1px), linear-gradient(90deg, rgba(153,246,228,0.55) 1px, transparent 1px)', backgroundSize: '56px 56px', maskImage: 'radial-gradient(ellipse 90% 90% at 70% 20%, black 30%, transparent 78%)', WebkitMaskImage: 'radial-gradient(ellipse 90% 90% at 70% 20%, black 30%, transparent 78%)' }} />
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-1/2 hidden h-[480px] w-[480px] -translate-y-1/2 rounded-full opacity-25 lg:block" style={{ background: 'conic-gradient(from 210deg, transparent 0deg, rgba(45,212,191,0.65) 70deg, transparent 150deg, rgba(56,189,248,0.5) 230deg, transparent 320deg)', maskImage: 'radial-gradient(closest-side, transparent 62%, black 63%, black 72%, transparent 73%)', WebkitMaskImage: 'radial-gradient(closest-side, transparent 62%, black 63%, black 72%, transparent 73%)' }} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-emerald-300 via-cyan-300 to-indigo-300" />
        {/* dot-3317: aurora + vệt sáng quét + quỹ đạo + góc ngắm
            trung tâm điều hành — trang trí thuần, không số liệu. */}
        <div aria-hidden="true" className={styles.heroAurora} />
        <div aria-hidden="true" className={styles.heroOrbit} />
        <div aria-hidden="true" className={styles.heroSheen} />
        <div aria-hidden="true" className={styles.heroCorners} />
        <svg aria-hidden="true" viewBox="0 0 600 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full opacity-[0.22]">
          <path d="M0 34h90l14-16 18 30 12-14h110l14-22 20 38 12-16h120l14-16 18 30 12-14h146" fill="none" stroke="#5eead4" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        <div className="relative grid min-w-0 gap-8 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="min-w-0">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-teal-50 ring-1 ring-inset ring-white/25 backdrop-blur">
          <span aria-hidden="true" className={`h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.25)] ${styles.eyebrowDot}`} />
          Cổng quản trị bệnh viện
        </p>
        <h1 className={`mt-5 max-w-3xl text-[34px] font-extrabold leading-[1.12] tracking-tight text-white sm:text-[44px] ${styles.heroTitle}`}>Trang chủ — Quản trị bệnh viện</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
          {/* dot-3043: userName từ DB có thể không dấu ("Quan tri
              vien") — hiển thị qua helper dot-3040 để lời chào có
              dấu đầy đủ ("Quản trị viên"); userCode là mã định danh
              giữ nguyên, không đổi key/identifier. */}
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
        {/* dot-2557 review86 A096 ReturnSSOHome: gốc link "Về trang
            chủ" ở header Home/Index cạnh Đăng xuất (khi đăng nhập từ
            SSO). Shell.tsx ngoài phạm vi nên wiring tại header trang
            chủ này; thẻ <a> thường, KHÔNG next/link — prefetch sẽ GET
            route hủy phiên cổng này. Route fail-closed: thiếu cấu
            hình SSO thì về /login như gốc thiếu SSOHomeHost. */}
        <p className="mt-3">
          <a
            href="/api/auth/return-sso-home"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-white px-5 py-2 text-sm font-bold text-teal-900 shadow-lg shadow-teal-950/30 transition hover:-translate-y-0.5 hover:bg-teal-50 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-teal-800"
          >
            Về trang chủ SSO
          </a>{' '}
          <span className="text-sm text-teal-50">
            Kết thúc phiên cổng này và quay về trang chủ đăng nhập chung để chọn cổng khác.
          </span>
        </p>
        {/* dot-3297: dải số liệu kính mờ — mọi con số suy trực tiếp
            từ kết quả kiểm tra thật (gated/blockedCount) và danh mục
            điều hướng thật (MENU_GROUPS), không số liệu bịa. */}
        {/* dot-3299: dải 5 bước luồng quản trị (đúng thứ tự nghiệp vụ
            đã ghi ở đoạn giới thiệu) dạng stepper kính mờ. */}
        <ol aria-label="Luồng quản trị năm bước" className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-2.5">
          {['Tổ chức', 'Khoa / Phòng', 'Nhân viên', 'Vai trò / Quyền', 'Danh mục dùng chung'].map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-2.5 rounded-full bg-white/10 py-1.5 pl-1.5 pr-4 text-[13px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] ring-1 ring-inset ring-white/25 backdrop-blur-md transition hover:bg-white/20 ${styles.stepPill}`}>
                <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-teal-300 to-cyan-500 text-xs font-extrabold text-teal-950 shadow-md shadow-teal-950/30">{i + 1}</span>
                {step}
              </span>
              {i < 4 ? <span aria-hidden="true" className="hidden h-px w-4 bg-gradient-to-r from-teal-300/70 to-cyan-300/20 sm:block" /> : null}
            </li>
          ))}
        </ol>
        <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { value: `${gated.length - blockedCount}/${gated.length}`, label: 'Nguồn dữ liệu kết nối được' },
            { value: `${MENU_GROUPS.reduce((sum, g) => sum + g.items.length, 0)}`, label: 'Chức năng quản trị trong luồng' },
            { value: `${MENU_GROUPS.length}`, label: 'Nhóm quản trị bệnh viện' },
          ].map((stat) => (
            <div key={stat.label} className={`group/stat relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.16] to-white/[0.07] px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_16px_32px_-20px_rgba(0,0,0,0.7)] ring-1 ring-inset ring-white/25 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:bg-white/[0.18] ${styles.statCard}`}>
              <dt className="order-2 mt-1 block break-words text-xs font-medium leading-snug text-teal-50">{stat.label}</dt>
              <dd className="order-1 text-[28px] font-extrabold tabular-nums tracking-tight text-white drop-shadow-sm">{stat.value}</dd>
            </div>
          ))}
        </dl>
        </div>
        {/* dot-3311: panel kính trạng thái nguồn dữ liệu — mọi dòng
            lấy nguyên từ gated thật (tên/chi tiết/trạng thái kiểm
            tra trực tiếp), không số liệu hay nút giả. */}
        <div className={`min-w-0 rounded-[20px] bg-white/[0.09] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_24px_48px_-24px_rgba(0,0,0,0.65)] ring-1 ring-inset ring-white/25 backdrop-blur-xl ${styles.statusPanel}`}>
          <div className="flex items-end justify-between gap-3">
            <p className="min-w-0 break-words text-xs font-bold uppercase tracking-[0.14em] text-teal-100">Tổng quan kết nối dữ liệu</p>
            <p className="shrink-0 text-3xl font-extrabold tabular-nums tracking-tight text-white">{`${gated.length - blockedCount}/${gated.length}`}</p>
          </div>
          <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-white/15 ring-1 ring-inset ring-white/20">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300" style={{ width: `${gated.length ? ((gated.length - blockedCount) / gated.length) * 100 : 0}%` }} />
          </div>
          {/* dot-3317: dải 5 đoạn trạng thái — mỗi đoạn là một nguồn
              gated thật (xanh kết nối được, đỏ chưa), trang trí
              lặp lại danh sách ngay dưới nên ẩn khỏi trình đọc. */}
          <div aria-hidden="true" className={styles.statusSegments}>
            {gated.map((g) => (
              <span key={g.name} className={`${styles.statusSegment} ${g.status === 'fulfilled' ? styles.statusSegmentOk : styles.statusSegmentBad}`} />
            ))}
          </div>
          <ul className="mt-4 flex flex-col divide-y divide-white/10">
            {gated.map((g) => (
              <li key={g.name} className="flex min-w-0 items-center gap-3 py-2.5">
                <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${g.status === 'fulfilled' ? 'bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.22)]' : 'bg-rose-300 shadow-[0_0_0_4px_rgba(253,164,175,0.22)]'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-semibold text-white">{g.name}</span>
                  <span className="block break-words text-xs text-teal-100/90">{g.detail}</span>
                </span>
                <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white ring-1 ring-inset ring-white/25">{g.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được'}</span>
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


      {/* dot-3029 slice9: thẻ KPI trạng thái 5 nguồn dữ liệu thật
          (gated) như dashboard HIS hiện đại — số/chữ lấy nguyên từ
          kết quả probe trực tiếp, lỗi hiện rõ chưa kết nối, không bịa. */}
      <section aria-label="Tổng quan kết nối dữ liệu" className="mt-8" data-testid="home-kpi">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900">
            <span aria-hidden="true" className={`h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-cyan-600 ${styles.headingBar}`} />
            Tổng quan kết nối dữ liệu
          </h2>
          <p className="text-sm text-slate-600">Kiểm tra trực tiếp từ hệ thống gốc</p>
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {gated.map((g, i) => (
            <li key={g.name} className={`his-kpi group relative min-w-0 overflow-hidden rounded-[20px] bg-gradient-to-br p-5 pt-6 text-white shadow-[0_22px_40px_-18px] ring-1 ring-white/20 transition duration-300 hover:-translate-y-1.5 ${styles.kpiCard} ${g.status === 'fulfilled' ? KPI_STYLES[i].card : 'from-red-800 via-rose-700 to-orange-700 shadow-rose-900/40 hover:shadow-rose-800/50'}`}>
              <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${g.status === 'fulfilled' ? KPI_STYLES[i].bar : 'from-red-300 via-rose-300 to-orange-300'}`} />
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-14 -right-10 h-36 w-36 rounded-full border-[14px] border-white/10 transition duration-300 group-hover:scale-110" />
              <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-10 h-24 w-24 rounded-full bg-white/15 blur-2xl" />
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-5 -left-3 text-white/[0.13] transition duration-300 group-hover:scale-110 group-hover:-rotate-3"><PremiumIcon paths={KPI_ICON_PATHS[i]} className="h-24 w-24" /></span>
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.14]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)', backgroundSize: '18px 18px', maskImage: 'linear-gradient(135deg, black, transparent 65%)', WebkitMaskImage: 'linear-gradient(135deg, black, transparent 65%)' }} />
              <div className="relative flex items-start justify-between gap-3">
                <p className="min-w-0 break-words text-xs font-bold uppercase tracking-[0.12em] text-white/85">{g.name}</p>
                <span aria-hidden="true" data-mark={KPI_STYLES[i].mark} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-lg backdrop-blur transition duration-300 group-hover:scale-105 ${styles.kpiIcon} ${KPI_STYLES[i].chip}`}>
                  <PremiumIcon paths={KPI_ICON_PATHS[i]} className="h-6 w-6" />
                </span>
              </div>
              <p className="relative mt-4 break-words text-[28px] font-extrabold leading-tight tracking-tight tabular-nums drop-shadow-sm">{g.detail}</p>
              <p className="relative mt-1 break-words text-xs font-medium text-white/85">{g.endpoint}</p>
              <p className="relative mt-3 flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold text-white shadow-inner ring-1 ring-inset ring-white/35 backdrop-blur ${styles.kpiBadge}`}>
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${g.status === 'fulfilled' ? 'bg-emerald-300 shadow-[0_0_0_3px_rgba(110,231,183,0.35)]' : 'bg-red-200 shadow-[0_0_0_3px_rgba(254,202,202,0.35)]'}`} />
                  <PremiumIcon paths={g.status === 'fulfilled' ? ['m5 13 4 4L19 7'] : ['M12 8v5', 'M12 16.5h.01', 'M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z']} className="h-3.5 w-3.5" />
                  {g.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được'}
                </span>
                {/* dot-3317: huy hiệu nguồn kiểm tra — đúng bản chất
                    probe trực tiếp của gated, không xu hướng bịa. */}
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-white ${styles.kpiLiveBadge}`}>
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-cyan-200" />
                  Kiểm tra trực tiếp
                </span>
              </p>
              <span aria-hidden="true" className="relative mt-4 block h-1.5 overflow-hidden rounded-full bg-black/25 ring-1 ring-inset ring-white/20">
                <span className={`block h-full rounded-full ${g.status === 'fulfilled' ? 'w-full bg-gradient-to-r from-emerald-200 to-cyan-200' : 'w-1/4 bg-gradient-to-r from-rose-200 to-orange-200'}`} />
              </span>
            </li>
          ))}
        </ul>
        {/* dot-3078 slice5 demo-ready: số lượng trên các thẻ lấy từ
            môi trường trình diễn, có thể gồm dòng giả ZZFAKE (tổ
            chức/khoa/tài khoản kiểm thử) — ghi rõ ngay tại thẻ số
            để không trình bày như số liệu thật của bệnh viện. */}
        <p className="mt-4 rounded-[16px] border border-amber-200 border-l-4 border-l-amber-500 bg-gradient-to-r from-amber-50 to-white px-4 py-3 text-sm leading-relaxed text-amber-900 shadow-[0_14px_30px_-22px_rgba(180,83,9,0.65)]" data-testid="home-zzfake-note">
          Lưu ý dữ liệu trình diễn: số lượng ở các thẻ trên lấy trực tiếp từ môi trường trình diễn
          và có thể gồm các dòng dữ liệu giả mang dấu <strong>ZZFAKE</strong> dùng để kiểm thử và
          trình diễn — không phải số liệu thật của bệnh viện. Dữ liệu thật chỉ nhập khi triển khai
          tại bệnh viện; toàn bộ dòng ZZFAKE được dọn sạch, đếm về không trước khi đưa vào sử dụng thật.
        </p>
      </section>

      {/* dot-2458 (review54 A077 Default): Menu nhanh 5 the gốc
          Default.cshtml (nhận + màu nền nguyên van) trước đây thiếu
          hẳn o trang chu Next. Đích gốc là trang ghi no/hoan phi
          (OutpatientAccounting/OutpatientRefund/BookkeepInHos/
          InpatientRefund) chưa có trang tương ung trong cổng Base
          HOSP Next — hiện the + ghi ro chưa mở, KHÔNG link/nút gia. */}
      <section aria-label="Menu nhanh" className={`his-surface mt-8 rounded-[16px] border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 p-5 shadow-[0_20px_48px_-28px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/5 sm:p-6 ${styles.section}`} data-testid="home-quick-menu">
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className={`h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-orange-400 to-rose-500 ${styles.headingBar}`} />Menu nhanh</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {[
            { label: 'Ghi nợ ngoại trú', color: '#fc8675', shade: '#c2410c' },
            { label: 'Hoàn phí ngoại trú', color: '#6bafbd', shade: '#155e75' },
            { label: 'Ghi nợ nội trú', color: '#f3ce85', shade: '#b45309' },
            { label: 'Thực hiện ghi nợ nội trú', color: '#949fb1', shade: '#334155' },
            { label: 'Hoàn phí nội trú', color: '#65cea7', shade: '#047857' },
          ].map((tile, i) => (
            <div
              key={tile.label}
              className={`group/tile relative min-h-[144px] min-w-0 overflow-hidden rounded-[16px] p-4 text-white shadow-[0_18px_36px_-20px_rgba(15,23,42,0.65)] ring-1 ring-black/10 transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_30px_48px_-20px_rgba(15,23,42,0.75)] ${styles.quickTile}`}
              style={{ backgroundColor: tile.color, backgroundImage: `linear-gradient(140deg, ${tile.color} 0%, ${tile.shade} 115%)` }}
            >
              <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/20 blur-xl" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.16]" style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.75) 0 1px, transparent 1px 14px)', maskImage: 'linear-gradient(120deg, transparent 45%, black)', WebkitMaskImage: 'linear-gradient(120deg, transparent 45%, black)' }} />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-black/25" />
              <span aria-hidden="true" className={`relative inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_12px_24px_-12px_rgba(0,0,0,0.65)] ring-1 ring-inset ring-white/50 backdrop-blur transition duration-300 group-hover/tile:scale-110 group-hover/tile:-rotate-3 ${styles.quickIcon}`}>
                <PremiumIcon paths={QUICK_ICON_PATHS[i]} className="h-6 w-6" />
              </span>
              <h3 className="relative mt-3 break-words text-base font-bold leading-snug drop-shadow-sm">{tile.label}</h3>
              <p className="relative mt-2.5 inline-flex rounded-full bg-black/25 px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ring-white/25">Chưa mở trong cổng này</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Năm mục trên đúng menu nhanh của bản gốc; trang ghi nợ/hoàn phí tương ứng chưa có trong cổng
          Base HOSP mới nên chưa gắn liên kết — thực hiện ở bản gốc/cổng thanh toán.
        </p>
      </section>

      <section aria-label="Biểu đồ số lượng người khám" className={`his-surface mt-8 rounded-[16px] border-slate-200/80 bg-gradient-to-b from-white via-white to-cyan-50/50 p-5 shadow-[inset_0_4px_0_rgba(8,145,178,0.75),0_24px_52px_-28px_rgba(15,23,42,0.55)] ring-1 ring-slate-900/5 sm:p-6 ${styles.section}`}>
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className={`h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-cyan-500 to-teal-700 ${styles.headingBar}`} />Số lượt khám</h2>
        <p className="mt-1 text-sm text-slate-600">Số lượng người khám ngoại trú / nội trú theo 12 tháng của năm hiện tại.</p>
        <VisitNumChart
          data={visitRes.status === 'fulfilled' ? visitRes.value : null}
          error={visitRes.status === 'rejected' ? friendlyErrorMessage(visitRes.reason, 'Không rõ lỗi') : undefined}
        />
      </section>

      {/* dot-2920 (review163 slice1 X-21): 25 link inline cao ~20px
          r162 (17 nhóm + 7 inline + phân trang) -> min-h-[44px]
          flex/inline-flex items-center, giữ href/nhãn/gach chân;
          khoa tests/unit/dot2920-...-home-44px.test.ts. */}
      <section aria-label="Luồng quản trị" className={`his-surface mt-8 rounded-[16px] border-slate-200/80 bg-gradient-to-b from-white via-white to-teal-50/60 p-5 shadow-[inset_0_4px_0_rgba(13,148,136,0.8),0_24px_52px_-28px_rgba(15,23,42,0.55)] ring-1 ring-slate-900/5 sm:p-6 ${styles.section}`}>
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className={`h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-emerald-700 ${styles.headingBar}`} />Luồng quản trị bệnh viện</h2>
        <p className="mt-1 text-sm text-slate-600">
          Thứ tự làm việc chuẩn của quản trị nền tảng: mở tổ chức, thêm khoa/phòng, thêm nhân viên,
          gán vai trò và phân quyền, rồi mới dùng các danh mục dùng chung (thuốc, phí, giường…).
          Hai mục còn chờ vẫn giữ nguyên trạng thái, không tự sửa logic gốc:
          lưới tổ chức chưa có dòng (chờ quyết nghiệp vụ) và thiếu bảng phân loại phí từ nhà cung cấp.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
          {MENU_GROUPS.map((g, gi) => (
            <div key={g.name} className={`group relative min-w-0 overflow-hidden rounded-[16px] border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/90 p-5 pt-6 shadow-[0_14px_34px_-24px_rgba(15,23,42,0.55)] ring-1 ring-slate-900/5 transition duration-300 hover:-translate-y-1.5 hover:border-teal-200 hover:shadow-[0_28px_50px_-22px_rgba(13,84,80,0.55)] ${styles.moduleCard}`}>
              <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${GROUP_ACCENTS[gi].bar}`} />
              <span aria-hidden="true" className={styles.moduleWatermark}><PremiumIcon paths={GROUP_ICON_PATHS[gi]} className="h-28 w-28" /></span>
              <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-teal-100/50 blur-2xl transition duration-300 group-hover:scale-125" />
              <div className="relative flex items-start justify-between gap-3">
                <h3 className="flex min-w-0 items-center gap-3 break-words text-base font-bold tracking-tight text-slate-900">
                  <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ring-1 ring-white/40 transition duration-300 group-hover:scale-105 ${GROUP_ACCENTS[gi].icon}`}>
                    <PremiumIcon paths={GROUP_ICON_PATHS[gi]} className="h-5 w-5" />
                  </span>
                  {g.name}
                </h3>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ring-1 ring-inset ${GROUP_ACCENTS[gi].chip}`}>{g.items.length} chức năng</span>
              </div>
              <ul className="relative mt-3 flex flex-col gap-1">
                {g.items.map((it) => (
                  <li key={it.href} className={`group/link min-w-0 rounded-xl px-2 transition duration-200 hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50/60 hover:shadow-[inset_0_0_0_1px_rgba(13,148,136,0.22),0_10px_20px_-16px_rgba(13,84,80,0.7)] ${styles.moduleLink}`}>
                    <Link prefetch={false} href={it.href} className="flex min-h-[44px] items-center break-words rounded-sm px-1 text-sm text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
                      <span className="min-w-0 flex-1">{it.label}</span>
                      <span aria-hidden="true" className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700/10 font-bold text-teal-800 no-underline ring-1 ring-inset ring-teal-700/15 transition duration-200 group-hover/link:translate-x-0.5 group-hover/link:bg-teal-700 group-hover/link:text-white">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Đủ 69 trang (61 liên kết trong menu điều hướng) theo danh mục chức năng: <Link prefetch={false} href="/to-chuc" className="inline-flex min-h-[44px] items-center rounded-sm px-1 align-middle text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">tổ chức</Link>,{' '}
          <Link prefetch={false} href="/tu-dien" className="inline-flex min-h-[44px] items-center rounded-sm px-1 align-middle text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">từ điển</Link>,{' '}
          <Link prefetch={false} href="/du-lieu-co-ban/thuoc" className="inline-flex min-h-[44px] items-center rounded-sm px-1 align-middle text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">danh mục thuốc</Link>,{' '}
          <Link prefetch={false} href="/thanh-toan/hang-muc-phi" className="inline-flex min-h-[44px] items-center rounded-sm px-1 align-middle text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">thanh toán</Link>,{' '}
          <Link prefetch={false} href="/phuc-hoi/hang-muc-phi" className="inline-flex min-h-[44px] items-center rounded-sm px-1 align-middle text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">phục hồi</Link>,{' '}
          <Link prefetch={false} href="/san-pham/loai-san-pham" className="inline-flex min-h-[44px] items-center rounded-sm px-1 align-middle text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">sản phẩm</Link> và{' '}
          <Link prefetch={false} href="/he-thong/cau-hinh-toan-cuc" className="inline-flex min-h-[44px] items-center rounded-sm px-1 align-middle text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">hệ thống</Link>.
        </p>
      </section>

      <section aria-label="Trạng thái kết nối" className={`his-surface mt-8 rounded-[16px] border-slate-200/80 bg-gradient-to-b from-white via-white to-emerald-50/50 p-5 shadow-[inset_0_4px_0_rgba(5,150,105,0.75),0_24px_52px_-28px_rgba(15,23,42,0.55)] ring-1 ring-slate-900/5 sm:p-6 ${styles.section}`} data-testid="connection-status">
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className={`h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-emerald-500 to-teal-700 ${styles.headingBar}`} />Trạng thái kết nối (kiểm tra trực tiếp)</h2>
        <p className="mt-1 text-sm text-slate-600">
          {blockedCount === 0
            ? 'Tất cả 5 nguồn dữ liệu đã kết nối được.'
            : `${blockedCount}/5 nguồn dữ liệu chưa kết nối được — xem lỗi chi tiết từng nguồn bên dưới.`}
        </p>
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Kết quả kiểm tra kết nối hệ thống (cuộn ngang)">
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

      <section aria-label="Dữ liệu tham chiếu thật" className={`his-surface mt-8 rounded-[16px] border-slate-200/80 bg-gradient-to-b from-white via-white to-indigo-50/50 p-5 shadow-[inset_0_4px_0_rgba(99,102,241,0.7),0_24px_52px_-28px_rgba(15,23,42,0.55)] ring-1 ring-slate-900/5 sm:p-6 ${styles.section}`}>
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className={`h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-indigo-500 to-violet-700 ${styles.headingBar}`} />Dữ liệu tham chiếu thật — cách dùng thuốc</h2>
        <p className="mt-1 text-sm text-slate-600">
          Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu chứng minh
          Kết nối tới hệ thống gốc còn hoạt động — <strong>không phải</strong> số liệu quản trị của Base HOSP.
          {formulations ? ` Có ${formatNumber(formulations.length)} dạng bào chế liên hệ cách dùng.` : ' Dạng bào chế chưa tải được.'}
        </p>
        {/* dot-2709 (review130 X-36): nhãn đếm aria-live bền vững
            phía trên branch lỗi/bảng cách dùng thuốc (SSR nên
            không có branch loading client); lỗi -> chưa xác định
            tổng, rỗng thật -> Tổng 0, hậu tố từ khóa chỉ khi đã
            tải thành công; nav phân trang dưới bảng nguyên văn. */}
        <p className="mt-3 text-sm text-slate-600" data-testid="home-drug-usage-count" aria-live="polite">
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
            <form method="get" className={`relative mt-4 flex flex-wrap gap-2.5 rounded-2xl bg-gradient-to-b from-teal-50/80 to-white p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_16px_34px_-26px_rgba(13,84,80,0.8)] ring-1 ring-teal-900/10 ${styles.searchPanel}`} role="search" aria-label="Tìm cách dùng thuốc">
              <label className="sr-only" htmlFor="q">
                Tìm cách dùng thuốc
              </label>
              <span className="relative min-w-0 flex-1">
                <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-teal-700">
                  <PremiumIcon paths={['M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z', 'm20 20-3.8-3.8']} className="h-5 w-5" />
                </span>
              <input
                id="q"
                name="q"
                defaultValue={q}
                placeholder="Tìm theo tên / mã / mã vần…"
                className="min-h-[44px] h-12 w-full min-w-0 rounded-xl border border-slate-300 bg-white py-2 pl-11 pr-4 text-base shadow-sm outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-600/20"
              />
              </span>
              <button type="submit" className="inline-flex min-h-[44px] h-12 items-center rounded-xl bg-gradient-to-r from-teal-700 to-cyan-700 px-6 py-2 text-sm font-bold text-white shadow-md shadow-teal-700/30 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-700/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2">
                Tìm kiếm
              </button>
            </form>
            <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Danh sách cách dùng thuốc (cuộn ngang)">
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
            <nav aria-label="Phân trang cách dùng thuốc" className="mt-2 text-sm text-slate-600">
              Trang {formatNumber(effectivePage)}/{formatNumber(totalPages)} — tổng {formatNumber(filtered?.length ?? 0)} mục.
              {effectivePage > 1 ? (
                <>
                  {' '}
                  <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${effectivePage - 1}`} className="inline-flex min-h-[44px] items-center rounded-sm px-1 align-middle text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
                    Trang trước
                  </Link>
                </>
              ) : null}
              {effectivePage < totalPages ? (
                <>
                  {' '}
                  <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${effectivePage + 1}`} className="inline-flex min-h-[44px] items-center rounded-sm px-1 align-middle text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
                    Trang sau
                  </Link>
                </>
              ) : null}
            </nav>
          </>
        )}
      </section>
    </Shell>
  );
}
