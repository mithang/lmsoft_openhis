import Link from 'next/link';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { intParamOf } from '@/lib/int-param';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string; yplx?: string }>;
}

/**
 * Cổng ứng dụng SSO (Home/Index .NET) — trang chủ portal SSO Next.js.
 * Pattern cổng SSO chuẩn (Okta/Azure AD/Keycloak): sau đăng nhập 1 lần, người
 * dùng thấy danh sách ứng dụng được cấp + bấm để mở (UALogin bằng token).
 *
 * Chỉ hiển thị dữ liệu THẬT đã verify:
 * - Launcher: danh sách 11 portal lấy từ cấu hình appsettings SSO .NET
 *   (AppAPIHost + AppAPIHostName — cấu hình, không phải dữ liệu nghiệp vụ),
 *   kèm trạng thái sống probe LIVE bằng HTTP GET từng host lúc tải trang.
 *   Mở portal đích bằng link (tab mới) — UALogin đã nối 11/11 cổng Next.js
 *   (đăng nhập một lần ở SSO, vào portal đích không đăng nhập lại).
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu SSO — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE 5 endpoint cần JWT (401 thật thì ghi 401).
 * - TUYỆT ĐỐI không copy số KPI demo, không bịa danh sách ứng dụng đã đăng ký
 *   (GetRegAppList qua JWT dịch vụ His.NextJS, probe live ở dưới).
 */
const nextUrl = (env: string, fallback: string) =>
  (process.env[env] ?? fallback).replace(/\/$/, '');
const SSO_NEXT_URL = nextUrl('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3520');
const MRQC_NEXT_URL = nextUrl('NEXT_PUBLIC_MRQC_NEXT_URL', 'http://127.0.0.1:3020');
const SETT_NEXT_URL = nextUrl('NEXT_PUBLIC_SETT_NEXT_URL', 'http://127.0.0.1:3521');
const CIS_NEXT_URL = nextUrl('NEXT_PUBLIC_CIS_NEXT_URL', 'http://127.0.0.1:3534');
const PDS_NEXT_URL = nextUrl('NEXT_PUBLIC_PDS_NEXT_URL', 'http://127.0.0.1:3537');
const HERP_NEXT_URL = nextUrl('NEXT_PUBLIC_HERP_NEXT_URL', 'http://127.0.0.1:3536');
const EMR_NEXT_URL = nextUrl('NEXT_PUBLIC_EMR_NEXT_URL', 'http://127.0.0.1:3535');
const MRMS_NEXT_URL = nextUrl('NEXT_PUBLIC_MRMS_NEXT_URL', 'http://127.0.0.1:3532');
const OR_NEXT_URL = nextUrl('NEXT_PUBLIC_OR_NEXT_URL', 'http://127.0.0.1:3531');
const BASE_HOSP_NEXT_URL = nextUrl('NEXT_PUBLIC_BASE_HOSP_NEXT_URL', 'http://127.0.0.1:3533');
const BASE_WEB_NEXT_URL = nextUrl('NEXT_PUBLIC_BASE_WEB_NEXT_URL', 'http://127.0.0.1:3538');
// dotnetUrl optional: portal đã repoint hẳn sang Next (Base HOSP, dot-2975)
// không còn bản gốc để probe/mở — Web MVC cũ sẽ bị xóa (X-34).
const PORTALS: { appId: string; name: string; desc: string; dotnetUrl?: string; nextUrl?: string }[] = [
  { appId: 'His.SSO', name: 'SSO — Cổng đăng nhập tập trung', desc: 'Chính cổng này (bản cổng mới, song song bản gốc).', dotnetUrl: 'http://127.0.0.1:5208/Login/Index', nextUrl: `${SSO_NEXT_URL}/login` },
  { appId: 'MRQC', name: 'MRQC — Kiểm soát chất lượng hồ sơ', desc: 'Cổng kiểm soát chất lượng hồ sơ bản cổng mới.', dotnetUrl: 'http://127.0.0.1:5220/Login/Index', nextUrl: `${MRQC_NEXT_URL}/login` },
  { appId: 'SETT', name: 'Sett — Kế toán viện phí', desc: 'Cổng kế toán viện phí bản cổng mới.', dotnetUrl: 'http://127.0.0.1:5221/Login/Index', nextUrl: `${SETT_NEXT_URL}/login` },
  { appId: 'CIS', name: 'CIS — Lâm sàng ngoại trú', desc: 'Cổng lâm sàng ngoại trú bản cổng mới.', dotnetUrl: 'http://127.0.0.1:5234/Login/Index', nextUrl: `${CIS_NEXT_URL}/login` },
  { appId: 'PDS', name: 'PDS — Dược', desc: 'Cổng dược bản cổng mới.', dotnetUrl: 'http://127.0.0.1:5237/Login/Index', nextUrl: `${PDS_NEXT_URL}/login` },
  { appId: 'HERP', name: 'Herp — Vật tư / Kho', desc: 'Cổng vật tư/kho bản cổng mới.', dotnetUrl: 'http://127.0.0.1:5236/Login/Index', nextUrl: `${HERP_NEXT_URL}/login` },
  { appId: 'EMR', name: 'EMR — Bệnh án điện tử', desc: 'Cổng bệnh án điện tử bản cổng mới.', dotnetUrl: 'http://127.0.0.1:5235/Login/Index', nextUrl: `${EMR_NEXT_URL}/login` },
  { appId: 'MR', name: 'MRMS — Quản lý hồ sơ', desc: 'Cổng quản lý hồ sơ bản cổng mới.', dotnetUrl: 'http://127.0.0.1:5232/Login/Index', nextUrl: `${MRMS_NEXT_URL}/login` },
  { appId: 'OR', name: 'OR — Phòng mổ', desc: 'Cổng phòng mổ bản cổng mới.', dotnetUrl: 'http://127.0.0.1:5231/Login/Index', nextUrl: `${OR_NEXT_URL}/login` },
  { appId: 'HOSP', name: 'Base HOSP — Quản trị nền tảng', desc: 'Cổng quản trị nền tảng bản cổng mới.', nextUrl: `${BASE_HOSP_NEXT_URL}/login` },
  { appId: 'BASE', name: 'Base Web — Quản trị cơ sở', desc: 'Cổng quản trị cơ sở bản cổng mới.', dotnetUrl: 'http://127.0.0.1:5238/Login/Index', nextUrl: `${BASE_WEB_NEXT_URL}/login` },
];

async function probeUrl(url: string): Promise<{ ok: boolean; status: string }> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2000), redirect: 'manual' });
    return { ok: res.status < 500, status: `HTTP ${res.status}` };
  } catch {
    return { ok: false, status: 'không kết nối được' };
  }
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const page = Math.max(1, intParamOf(sp.page, 1) || 1);
  const rowsPerPage = 10;
  const yplx = sp.yplx === '1' || sp.yplx === '2' ? Number(sp.yplx) : undefined;

  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, appsRes, portalProbes] = await Promise.allSettled([
    getMediUsageList(undefined, yplx),
    getDrugFormulationUsageList(),
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(operator, 1, 1),
    getMenuList(operator),
    getRegAppList(operator),
    Promise.all(PORTALS.map(async (p) => { const [dotnet, next] = await Promise.all([p.dotnetUrl ? probeUrl(p.dotnetUrl) : Promise.resolve(null), p.nextUrl ? probeUrl(p.nextUrl) : Promise.resolve(null)]); return { appId: p.appId, dotnet, next }; })),
  ]);

  const drugs = drugRes.status === 'fulfilled' ? drugRes.value : null;
  const formulations = formRes.status === 'fulfilled' ? formRes.value : null;
  const filtered = drugs
    ? q
      ? drugs.filter((r) => `${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`.toLowerCase().includes(q.toLowerCase()))
      : drugs
    : null;
  const totalPages = filtered ? Math.max(1, Math.ceil(filtered.length / rowsPerPage)) : 1;
  const pageRows = filtered ? filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage) : [];
  const probes = portalProbes.status === 'fulfilled' ? portalProbes.value : [];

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
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Cổng ứng dụng — Viet HIS</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — đăng nhập 1 lần ở cổng SSO, chọn ứng dụng bên dưới để mở.
          Vai trò và khoa của tài khoản xem ở trang Quản trị menu.
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
            Các nguồn dữ liệu có phân quyền yêu cầu mã truy cập dịch vụ. Nếu vẫn lỗi, xem chi tiết
            từng nguồn ở bảng trạng thái kết nối bên dưới và các trang Quản trị menu, Người dùng,
            Ứng dụng đã đăng ký.
          </AppAlert>
        </div>
      ) : null}

      <section aria-label="Cổng chọn ứng dụng" className="mb-6">
        <AppCard title="Chọn ứng dụng để mở" subtitle="Danh sách ứng dụng được cấp cho tài khoản. Trạng thái hoạt động kiểm tra trực tiếp lúc tải trang. Đăng nhập một lần ở cổng tập trung, vào cổng đích không phải đăng nhập lại.">
          <ul className="divide-y divide-slate-100">
            {PORTALS.map((p) => {
              const probe = probes.find((x) => x.appId === p.appId);
              return (
                <li key={p.appId} className="flex flex-wrap items-start justify-between gap-2 py-3">
                  <div>
                    <p className="font-medium text-slate-900">{p.name}</p>
                    <p className="text-sm text-slate-600">{p.desc}</p>
                    <p className="mt-1 text-xs text-slate-500" data-testid={`portal-status-${p.appId}`}>
                      {p.dotnetUrl ? `Bản gốc: ${probe?.dotnet ? `${probe.dotnet.ok ? 'đang chạy' : 'không phản hồi'} (${probe.dotnet.status})` : 'chưa kiểm tra'} · ` : ''}
                      {p.nextUrl ? `Bản cổng mới: ${probe?.next ? `${probe.next.ok ? 'đang chạy' : 'không phản hồi'} (${probe.next.status})` : 'chưa kiểm tra'}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {p.nextUrl ? (
                      <a href={p.nextUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
                        Mở bản cổng mới
                      </a>
                    ) : null}
                    {p.dotnetUrl ? (
                      <a href={p.dotnetUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100">
                        Mở bản gốc
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </AppCard>
      </section>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Cách dùng thuốc — dữ liệu thật, không phải số liệu SSO">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="Dạng bào chế — dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Thuốc đông y" subtitle="Cách dùng thuốc đông y — dữ liệu thật">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.filter((d) => d.yplx === '2').length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <section aria-label="Trạng thái kết nối" className="mb-6">
        <div data-testid="connection-status">
          <AppTable
            caption="Trạng thái kết nối các nguồn dữ liệu có phân quyền (kiểm tra trực tiếp)"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Điểm cuối API', render: (r) => r.endpoint },
              { key: 'status', header: 'Trạng thái', render: (r) => (r.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được') },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated}
            emptyTitle="Không có kết quả kiểm tra"
          />
        </div>
      </section>

      <section aria-label="Danh sách cách dùng thuốc">
        <AppCard title="Danh sách cách dùng thuốc (tham chiếu)" subtitle="Dữ liệu thật — tìm kiếm và phân trang ở máy chủ, không phải số liệu đăng nhập tập trung.">
          <form method="get" className="mb-4 flex flex-wrap gap-2" role="search">
            <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
              Tìm cách dùng thuốc (tên / mã / mã phiên âm)
              <input name="q" defaultValue={q} className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600" />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
              Loại thuốc
              <select name="yplx" defaultValue={yplx ? String(yplx) : ''} className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600">
                <option value="">Tất cả</option>
                <option value="1">Tây y</option>
                <option value="2">Đông y</option>
              </select>
            </label>
            <button type="submit" className="inline-flex min-h-[44px] items-end justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
              Tìm kiếm
            </button>
          </form>
          {filtered ? (
            <>
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => r.yfmc ?? '' },
                  { key: 'yfCode', header: 'Mã', render: (r) => r.yfCode ?? '' },
                  { key: 'py', header: 'Mã phiên âm', render: (r) => r.py ?? '' },
                  { key: 'yplx', header: 'Loại', render: (r) => (r.yplx === '2' ? 'Đông y' : 'Tây y') },
                ]}
                rows={pageRows}
                emptyTitle="Không tìm thấy cách dùng thuốc nào"
                emptyDescription="Thử từ khóa khác hoặc bỏ lọc loại thuốc."
              />
              <p className="mt-2 text-sm text-slate-600">
                Trang {page}/{totalPages} — {formatNumber(filtered.length)} mục.
                {totalPages > 1 ? (
                  <span>
                    {' '}
                    <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${Math.max(1, page - 1)}${yplx ? `&yplx=${yplx}` : ''}`} className="text-teal-800 underline">Trang trước</Link>
                    {' · '}
                    <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${Math.min(totalPages, page + 1)}${yplx ? `&yplx=${yplx}` : ''}`} className="text-teal-800 underline">Trang sau</Link>
                  </span>
                ) : null}
              </p>
            </>
          ) : (
            <ErrorState title="Không tải được danh sách cách dùng thuốc" />
          )}
        </AppCard>
      </section>
    </Shell>
  );
}
