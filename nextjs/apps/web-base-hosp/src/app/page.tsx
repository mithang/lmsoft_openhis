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
const KPI_STYLES: { mark: string; chip: string; bar: string }[] = [
  { mark: 'TC', chip: 'bg-teal-700 text-white shadow-teal-700/30', bar: 'from-teal-500 via-teal-600 to-cyan-500' },
  { mark: 'KP', chip: 'bg-cyan-700 text-white shadow-cyan-700/30', bar: 'from-cyan-500 via-sky-600 to-teal-500' },
  { mark: 'ND', chip: 'bg-indigo-700 text-white shadow-indigo-700/30', bar: 'from-indigo-500 via-violet-600 to-cyan-500' },
  { mark: 'MQ', chip: 'bg-violet-700 text-white shadow-violet-700/30', bar: 'from-violet-500 via-fuchsia-600 to-indigo-500' },
  { mark: 'UD', chip: 'bg-emerald-700 text-white shadow-emerald-700/30', bar: 'from-emerald-500 via-teal-600 to-cyan-500' },
];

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
      <header className="his-hero relative mb-8 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#03201f] via-teal-900 to-[#0b5563] p-6 shadow-[0_28px_60px_-24px_rgba(4,47,46,0.65)] ring-1 ring-teal-950/40 sm:p-8">
        {/* dot-3297: họa tiết chấm + quầng sáng trang trí, không
            tương tác, không che nội dung (pointer-events-none). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(204,251,241,0.9) 1px, transparent 0)', backgroundSize: '22px 22px' }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-cyan-400/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="relative">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-teal-50 ring-1 ring-inset ring-white/25 backdrop-blur">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.25)]" />
          Cổng quản trị bệnh viện
        </p>
        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">Trang chủ — Quản trị bệnh viện</h1>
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
        <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { value: `${gated.length - blockedCount}/${gated.length}`, label: 'Nguồn dữ liệu kết nối được' },
            { value: `${MENU_GROUPS.reduce((sum, g) => sum + g.items.length, 0)}`, label: 'Chức năng quản trị trong luồng' },
            { value: `${MENU_GROUPS.length}`, label: 'Nhóm quản trị bệnh viện' },
          ].map((stat) => (
            <div key={stat.label} className="flex min-w-0 flex-col rounded-2xl bg-white/10 px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ring-1 ring-inset ring-white/20 backdrop-blur-md">
              <dt className="order-2 mt-1 block break-words text-xs font-medium leading-snug text-teal-50">{stat.label}</dt>
              <dd className="order-1 text-2xl font-extrabold tracking-tight text-white">{stat.value}</dd>
            </div>
          ))}
        </dl>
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
            <span aria-hidden="true" className="h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-cyan-600" />
            Tổng quan kết nối dữ liệu
          </h2>
          <p className="text-sm text-slate-600">Kiểm tra trực tiếp từ hệ thống gốc</p>
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {gated.map((g, i) => (
            <li key={g.name} className="his-kpi group relative min-w-0 overflow-hidden rounded-[16px] border-slate-200/80 bg-gradient-to-b from-white to-slate-50/80 p-5 pt-6 shadow-[0_16px_38px_-22px_rgba(15,23,42,0.45)] ring-1 ring-slate-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_44px_-20px_rgba(13,84,80,0.45)]">
              <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${g.status === 'fulfilled' ? KPI_STYLES[i].bar : 'from-red-500 via-rose-600 to-orange-500'}`} />
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{g.name}</p>
                <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold tracking-wide shadow-lg ${KPI_STYLES[i].chip}`}>
                  {KPI_STYLES[i].mark}
                </span>
              </div>
              <p className="mt-3 break-words text-xl font-extrabold leading-snug tracking-tight text-slate-900">{g.detail}</p>
              <p className="mt-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
                    g.status === 'fulfilled'
                      ? 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200'
                      : 'bg-red-50 text-red-800 ring-1 ring-inset ring-red-200'
                  }`}
                >
                  {g.status === 'fulfilled' ? '● Kết nối được' : '● Chưa kết nối được'}
                </span>
              </p>
            </li>
          ))}
        </ul>
        {/* dot-3078 slice5 demo-ready: số lượng trên các thẻ lấy từ
            môi trường trình diễn, có thể gồm dòng giả ZZFAKE (tổ
            chức/khoa/tài khoản kiểm thử) — ghi rõ ngay tại thẻ số
            để không trình bày như số liệu thật của bệnh viện. */}
        <p className="mt-4 rounded-[16px] border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm leading-relaxed text-amber-900 shadow-sm" data-testid="home-zzfake-note">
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
      <section aria-label="Menu nhanh" className="his-surface mt-8 rounded-[16px] border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 p-5 shadow-[0_20px_48px_-28px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/5 sm:p-6" data-testid="home-quick-menu">
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className="h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-orange-400 to-rose-500" />Menu nhanh</h2>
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
              className="relative min-h-[128px] min-w-0 overflow-hidden rounded-[16px] p-4 text-white shadow-[0_18px_36px_-20px_rgba(15,23,42,0.65)] ring-1 ring-black/10 transition duration-300 hover:-translate-y-1 hover:shadow-[0_26px_42px_-20px_rgba(15,23,42,0.7)]"
              style={{ backgroundColor: tile.color, backgroundImage: `linear-gradient(140deg, ${tile.color} 0%, ${tile.shade} 115%)` }}
            >
              <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/20 blur-xl" />
              <span aria-hidden="true" className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/25 text-xs font-extrabold tracking-wider shadow-inner ring-1 ring-inset ring-white/40 backdrop-blur">
                {String(i + 1).padStart(2, '0')}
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

      <section aria-label="Biểu đồ số lượng người khám" className="his-surface mt-8 rounded-[16px] border-slate-200/80 bg-white p-5 shadow-[0_20px_48px_-28px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/5 sm:p-6">
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className="h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-cyan-500 to-teal-700" />Số lượt khám</h2>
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
      <section aria-label="Luồng quản trị" className="his-surface mt-8 rounded-[16px] border-slate-200/80 bg-white p-5 shadow-[0_20px_48px_-28px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/5 sm:p-6">
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className="h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-emerald-700" />Luồng quản trị bệnh viện</h2>
        <p className="mt-1 text-sm text-slate-600">
          Thứ tự làm việc chuẩn của quản trị nền tảng: mở tổ chức, thêm khoa/phòng, thêm nhân viên,
          gán vai trò và phân quyền, rồi mới dùng các danh mục dùng chung (thuốc, phí, giường…).
          Hai mục còn chờ vẫn giữ nguyên trạng thái, không tự sửa logic gốc:
          lưới tổ chức chưa có dòng (chờ quyết nghiệp vụ) và thiếu bảng phân loại phí từ nhà cung cấp.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
          {MENU_GROUPS.map((g) => (
            <div key={g.name} className="group min-w-0 rounded-[16px] border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/90 p-5 shadow-[0_14px_34px_-24px_rgba(15,23,42,0.55)] ring-1 ring-slate-900/5 transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-[0_24px_44px_-22px_rgba(13,84,80,0.5)]">
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 break-words text-base font-bold tracking-tight text-slate-900">{g.name}</h3>
                <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 ring-1 ring-inset ring-teal-100">{g.items.length} chức năng</span>
              </div>
              <ul className="mt-2 flex flex-col gap-1">
                {g.items.map((it) => (
                  <li key={it.href} className="min-w-0">
                    <Link prefetch={false} href={it.href} className="flex min-h-[44px] items-center break-words rounded-sm px-1 text-sm text-teal-800 underline hover:text-teal-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
                      {it.label}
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

      <section aria-label="Trạng thái kết nối" className="his-surface mt-8 rounded-[16px] border-slate-200/80 bg-white p-5 shadow-[0_20px_48px_-28px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/5 sm:p-6" data-testid="connection-status">
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className="h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-emerald-500 to-teal-700" />Trạng thái kết nối (kiểm tra trực tiếp)</h2>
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

      <section aria-label="Dữ liệu tham chiếu thật" className="his-surface mt-8 rounded-[16px] border-slate-200/80 bg-white p-5 shadow-[0_20px_48px_-28px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/5 sm:p-6">
        <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-slate-900"><span aria-hidden="true" className="h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-indigo-500 to-violet-700" />Dữ liệu tham chiếu thật — cách dùng thuốc</h2>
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
            <form method="get" className="mt-3 flex flex-wrap gap-2" role="search" aria-label="Tìm cách dùng thuốc">
              <label className="sr-only" htmlFor="q">
                Tìm cách dùng thuốc
              </label>
              <input
                id="q"
                name="q"
                defaultValue={q}
                placeholder="Tìm theo tên / mã / mã vần…"
                className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-base shadow-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
              />
              <button type="submit" className="inline-flex min-h-[44px] items-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2">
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
