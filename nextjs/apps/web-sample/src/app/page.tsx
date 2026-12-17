import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AppAlert } from '@his-next/ui-web';
import { AppCard } from '@his-next/ui-web';
import { AppTable } from '@his-next/ui-web';
import { ErrorState } from '@his-next/ui-web';
import { formatNumber } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { LogoutButton } from '@/components/LogoutButton';

export const dynamic = 'force-dynamic';

interface PageProps { searchParams: Promise<{ q?: string; page?: string; yplx?: string }> }

/**
 * Trang mẫu Phase 0 — dashboard dữ liệu THẬT qua BFF -> BaseAPI .NET.
 *
 * Dùng được (AllowAnonymous, đã verify live):
 * - Cách dùng thuốc: POST api/system/GetMediUsageList (43 dòng live)
 * - Dạng bào chế ↔ cách dùng: POST api/system/GetDrugFormulationUsageList
 * - Đăng nhập: POST api/login/CheckPwd
 *
 * BLOCKED (cần JWT BaseAPI — xem src/lib/baseapi.ts):
 * - Tổ chức / khoa / người dùng / menu. Trang này probe trực tiếp từng
 *   endpoint và hiển thị trạng thái thật (không giấu, không bịa số).
 */
export default async function DashboardPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const operator = getSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!operator) redirect('/login');

  const q = (sp.q ?? '').trim();
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const rowsPerPage = 10;
  const yplx = sp.yplx === '1' || sp.yplx === '2' ? Number(sp.yplx) : undefined;

  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes] = await Promise.allSettled([
    getMediUsageList(undefined, yplx),
    getDrugFormulationUsageList(),
    getOrgList(),
    getDepartList(),
    getSysUserPage(1, 1),
    getMenuList(operator),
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

  const gated: { name: string; endpoint: string; status: string; detail: string }[] = [
    { name: 'Tổ chức', endpoint: 'POST api/organize/OrgList', status: orgRes.status, detail: orgRes.status === 'rejected' ? String(orgRes.reason) : `${orgRes.value.length} tổ chức` },
    { name: 'Khoa / Phòng', endpoint: 'POST api/organize/GetsysDepartList', status: deptRes.status, detail: deptRes.status === 'rejected' ? String(deptRes.reason) : `${deptRes.value.length} khoa` },
    { name: 'Người dùng', endpoint: 'POST api/sysuser/GetSysUserPage', status: userRes.status, detail: userRes.status === 'rejected' ? String(userRes.reason) : `${userRes.value.total} người dùng` },
    { name: 'Menu theo vai trò', endpoint: 'POST api/system/GetMenuList', status: menuRes.status, detail: menuRes.status === 'rejected' ? String(menuRes.reason) : `${menuRes.value.length} node` },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tổng quan hệ thống</h1>
          <p className="mt-1 text-sm text-slate-600">
            Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
            {operator.userCode ? ` (${operator.userCode})` : ''} — dữ liệu thật từ BaseAPI .NET qua BFF.
          </p>
        </div>
        <LogoutButton />
      </header>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <AppCard title="Cách dùng thuốc" subtitle="api/system/GetMediUsageList">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="api/system/GetDrugFormulationUsageList">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Thuốc đông y" subtitle="Cách dùng có yplx = 2">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.filter((d) => d.yplx === '2').length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <div className="mb-6">
        <AppCard title="Cách dùng thuốc" subtitle="Tìm kiếm + phân trang server-side (BFF) trên danh sách thật từ BaseAPI">
          <form method="get" className="mb-4 flex flex-wrap gap-2" role="search">
            <label className="sr-only" htmlFor="q">Tìm kiếm cách dùng thuốc</label>
            <input id="q" name="q" defaultValue={q} placeholder="Tìm theo tên / mã / pinyin..."
              className="min-h-[44px] flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600" />
            <label className="sr-only" htmlFor="yplx">Loại thuốc</label>
            <select id="yplx" name="yplx" defaultValue={sp.yplx ?? ''}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600">
              <option value="">Tất cả loại thuốc</option>
              <option value="1">Thuốc tây</option>
              <option value="2">Thuốc đông y</option>
            </select>
            <button type="submit" className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">Tìm kiếm</button>
          </form>
          {filtered ? (
            <>
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  { key: 'yfCode', header: 'Mã', render: (r) => r.yfCode },
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => r.yfmc },
                  { key: 'py', header: 'Pinyin', render: (r) => r.py ?? '—' },
                  { key: 'yplx', header: 'Loại', render: (r) => (r.yplx === '1' ? 'Thuốc tây' : r.yplx === '2' ? 'Thuốc đông y' : `yplx=${r.yplx ?? '—'}`) },
                  { key: 'zt', header: 'Hiệu lực', render: (r) => (r.zt === '1' ? '✓ Hiệu lực' : r.zt === '0' ? 'Ngừng dùng' : `Hiệu lực ${r.zt ?? '—'}`) },
                ]}
                rows={pageRows}
                emptyTitle="Không tìm thấy cách dùng thuốc"
                emptyDescription={q ? `Không có kết quả cho “${q}”. Thử từ khóa khác.` : 'Chưa có dữ liệu.'}
              />
              <nav aria-label="Phân trang cách dùng thuốc" className="mt-4 flex items-center justify-between text-sm text-slate-700">
                <span>Trang {formatNumber(page)} trên {formatNumber(totalPages)} — tổng {formatNumber(filtered.length)} cách dùng</span>
                <span className="flex gap-2">
                  <a aria-disabled={page <= 1} href={page <= 1 ? undefined : `/?q=${encodeURIComponent(q)}&yplx=${sp.yplx ?? ''}&page=${page - 1}`}
                    className={`inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-2 ${page <= 1 ? 'pointer-events-none opacity-50' : 'hover:bg-slate-100'}`}>← Trước</a>
                  <a aria-disabled={page >= totalPages} href={page >= totalPages ? undefined : `/?q=${encodeURIComponent(q)}&yplx=${sp.yplx ?? ''}&page=${page + 1}`}
                    className={`inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-2 ${page >= totalPages ? 'pointer-events-none opacity-50' : 'hover:bg-slate-100'}`}>Sau →</a>
                </span>
              </nav>
            </>
          ) : (
            <ErrorState title="Không tải được cách dùng thuốc" description="Kiểm tra BaseAPI 7001 đang chạy rồi tải lại trang." />
          )}
        </AppCard>
      </div>

      <div className="mb-6">
        <AppCard title="Trạng thái tích hợp API" subtitle="Probe trực tiếp từng endpoint khi tải trang — trạng thái thật, không giấu">
          <AppTable
            caption="Trạng thái tích hợp API"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Endpoint', render: (r) => <code className="text-xs">{r.endpoint}</code> },
              { key: 'status', header: 'Trạng thái', render: (r) => (r.status === 'fulfilled' ? '✓ Hoạt động' : '⛔ Cần JWT') },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated}
            emptyTitle="Không có endpoint để kiểm tra"
          />
          <p className="mt-3 text-sm text-slate-600">
            Các endpoint trên cần JWT BaseAPI. JWT do AuthCenter cấp (port 8015/8016, đang tạm dừng)
            và cần app đã đăng ký + key — quyết định “internal-client credential source” của user
            đang chờ từ 2026-10-27. BFF Phase 0 không tự mint JWT (cần AppSecret) và không đoán credential.
          </p>
        </AppCard>
      </div>

      <AppAlert tone="info" title="Trang mẫu Phase 0 — không phải portal thật">
        <p>
          Trang này chứng minh kiến trúc: Next.js (App Router) → Route Handler BFF → BaseAPI .NET thật (7001).
          Số liệu trên là dữ liệu thật từ DB demo. Portal thật đầu tiên (MRQC) làm ở P1.
        </p>
      </AppAlert>
    </main>
  );
}
