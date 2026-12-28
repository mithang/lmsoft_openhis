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
  // dot-2510 (review71 A080): query lap (?q=a&q=b) runtime la
  // string[] du type khai string — khai dung de guard ben duoi.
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

export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  // dot-2510: q lap la mang -> (sp.q).trim crash 500 truoc day;
  // q khong phai chuoi don thi bo loc (khong doan phan tu nao),
  // page mang/rac intParamOf da ve fallback.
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
  // dot-2510: page vuot tong trang truoc day slice rong + hien
  // "Trang 999/1" va emptyTitle gia du du lieu that co; kep ve
  // trang cuoi that (link truoc/sau + nhan trang theo effectivePage).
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
      <header className="his-hero mb-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Trang chủ — Quản trị bệnh viện</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50">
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
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-white px-4 py-2 text-sm font-semibold text-teal-900 shadow-sm hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-teal-800"
          >
            Về trang chủ SSO
          </a>{' '}
          <span className="text-sm text-teal-50">
            Kết thúc phiên cổng này và quay về trang chủ đăng nhập chung để chọn cổng khác.
          </span>
        </p>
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
      <section aria-label="Tổng quan kết nối dữ liệu" className="mt-6" data-testid="home-kpi">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {gated.map((g) => (
            <li key={g.name} className="his-kpi">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{g.name}</p>
              <p className="mt-2 break-words text-base font-bold text-slate-900">{g.detail}</p>
              <p className="mt-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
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
        <p className="mt-3 text-sm text-slate-600" data-testid="home-zzfake-note">
          Lưu ý dữ liệu trình diễn: số lượng ở các thẻ trên lấy trực tiếp từ môi trường trình diễn
          và có thể gồm các dòng dữ liệu giả mang dấu <strong>ZZFAKE</strong> dùng để kiểm thử và
          trình diễn — không phải số liệu thật của bệnh viện. Dữ liệu thật chỉ nhập khi triển khai
          tại bệnh viện; toàn bộ dòng ZZFAKE được dọn sạch, đếm về không trước khi đưa vào sử dụng thật.
        </p>
      </section>

      {/* dot-2458 (review54 A077 Default): Menu nhanh 5 the goc
          Default.cshtml (nhan + mau nen nguyen van) truoc day thieu
          han o trang chu Next. Dich goc la trang ghi no/hoan phi
          (OutpatientAccounting/OutpatientRefund/BookkeepInHos/
          InpatientRefund) chua co trang tuong ung trong cong Base
          HOSP Next — hien the + ghi ro chua mo, KHONG link/nut gia. */}
      <section aria-label="Menu nhanh" className="his-surface mt-6" data-testid="home-quick-menu">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">Menu nhanh</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Ghi nợ ngoại trú', color: '#fc8675' },
            { label: 'Hoàn phí ngoại trú', color: '#6bafbd' },
            { label: 'Ghi nợ nội trú', color: '#f3ce85' },
            { label: 'Thực hiện ghi nợ nội trú', color: '#949fb1' },
            { label: 'Hoàn phí nội trú', color: '#65cea7' },
          ].map((tile) => (
            <div
              key={tile.label}
              className="min-h-[105px] rounded-xl p-4 text-white shadow-sm"
              style={{ backgroundColor: tile.color }}
            >
              <h3 className="text-base font-semibold leading-snug">{tile.label}</h3>
              <p className="mt-2 text-xs">Chưa mở trong cổng này</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Năm mục trên đúng menu nhanh của bản gốc; trang ghi nợ/hoàn phí tương ứng chưa có trong cổng
          Base HOSP mới nên chưa gắn liên kết — thực hiện ở bản gốc/cổng thanh toán.
        </p>
      </section>

      <section aria-label="Biểu đồ số lượng người khám" className="his-surface mt-6">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">Số lượt khám</h2>
        <p className="mt-1 text-sm text-slate-600">Số lượng người khám ngoại trú / nội trú theo 12 tháng của năm hiện tại.</p>
        <VisitNumChart
          data={visitRes.status === 'fulfilled' ? visitRes.value : null}
          error={visitRes.status === 'rejected' ? friendlyErrorMessage(visitRes.reason, 'Không rõ lỗi') : undefined}
        />
      </section>

      {/* dot-2920 (review163 slice1 X-21): 25 link inline cao ~20px
          r162 (17 nhom + 7 inline + phan trang) -> min-h-[44px]
          flex/inline-flex items-center, giu href/nhan/gach chan;
          khoa tests/unit/dot2920-...-home-44px.test.ts. */}
      <section aria-label="Luồng quản trị" className="his-surface mt-6">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">Luồng quản trị bệnh viện</h2>
        <p className="mt-1 text-sm text-slate-600">
          Thứ tự làm việc chuẩn của quản trị nền tảng: mở tổ chức, thêm khoa/phòng, thêm nhân viên,
          gán vai trò và phân quyền, rồi mới dùng các danh mục dùng chung (thuốc, phí, giường…).
          Hai mục còn chờ vẫn giữ nguyên trạng thái, không tự sửa logic gốc:
          lưới tổ chức chưa có dòng (chờ quyết nghiệp vụ) và thiếu bảng phân loại phí từ nhà cung cấp.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
          {MENU_GROUPS.map((g) => (
            <div key={g.name} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition-shadow hover:shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900">{g.name}</h3>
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

      <section aria-label="Trạng thái kết nối" className="his-surface mt-6" data-testid="connection-status">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">Trạng thái kết nối (kiểm tra trực tiếp)</h2>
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

      <section aria-label="Dữ liệu tham chiếu thật" className="his-surface mt-6">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">Dữ liệu tham chiếu thật — cách dùng thuốc</h2>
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
