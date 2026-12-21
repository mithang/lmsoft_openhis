import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AppAlert } from '@his-next/ui-web';
import { AppCard } from '@his-next/ui-web';
import { AppTable } from '@his-next/ui-web';
import { ErrorState } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { intParamOf } from '@/lib/int-param';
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
  // dot-2089: ?page=0x10/1e999 không thành trang giả/Infinity.
  const page = Math.max(1, intParamOf(sp.page, 1) || 1);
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

  // dot-2141: chi tiết lỗi qua friendlyErrorMessage như các cổng khác —
  // String(reason) hiện 'Error: ...' tiếng Anh thô / '[object Object]'.
  const gated: { name: string; endpoint: string; status: string; detail: string }[] = [
    { name: 'Tổ chức', endpoint: 'Danh sách tổ chức từ hệ thống gốc', status: orgRes.status, detail: orgRes.status === 'rejected' ? friendlyErrorMessage(orgRes.reason, 'Không tải được dữ liệu từ hệ thống gốc') : `${orgRes.value.length} tổ chức` },
    { name: 'Khoa / Phòng', endpoint: 'Danh mục khoa từ hệ thống gốc', status: deptRes.status, detail: deptRes.status === 'rejected' ? friendlyErrorMessage(deptRes.reason, 'Không tải được dữ liệu từ hệ thống gốc') : `${deptRes.value.length} khoa` },
    { name: 'Người dùng', endpoint: 'Danh sách người dùng từ hệ thống gốc', status: userRes.status, detail: userRes.status === 'rejected' ? friendlyErrorMessage(userRes.reason, 'Không tải được dữ liệu từ hệ thống gốc') : `${userRes.value.total} người dùng` },
    { name: 'Menu theo vai trò', endpoint: 'Menu hệ thống từ hệ thống gốc', status: menuRes.status, detail: menuRes.status === 'rejected' ? friendlyErrorMessage(menuRes.reason, 'Không tải được dữ liệu từ hệ thống gốc') : `${menuRes.value.length} mục` },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tổng quan hệ thống</h1>
          <p className="mt-1 text-sm text-slate-600">
            Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
            {operator.userCode ? ` (${operator.userCode})` : ''} — dữ liệu thật từ hệ thống gốc qua máy chủ.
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
        <AppCard title="Cách dùng thuốc" subtitle="Tìm kiếm + phân trang phía máy chủ (máy chủ) trên danh sách thật từ BaseAPI">
          <form method="get" className="mb-4 flex flex-wrap gap-2" role="search">
            <label className="sr-only" htmlFor="q">Tìm kiếm cách dùng thuốc</label>
            <input id="q" name="q" defaultValue={q} placeholder="Tìm theo tên / mã / mã vần…"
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
                  { key: 'py', header: 'Mã vần', render: (r) => r.py ?? '—' },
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
            <ErrorState title="Không tải được cách dùng thuốc" description="Kiểm tra BaseAPI đang chạy rồi tải lại trang." />
          )}
        </AppCard>
      </div>

      <div className="mb-6">
        <AppCard title="Trạng thái tích hợp API" subtitle="Kiểm tra trực tiếp trực tiếp từng điểm cuối API khi tải trang — trạng thái thật, không giấu">
          <AppTable
            caption="Trạng thái tích hợp API"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Điểm cuối', render: (r) => <code className="text-xs">{r.endpoint}</code> },
              { key: 'status', header: 'Trạng thái', render: (r) => (r.status === 'fulfilled' ? '✓ Hoạt động' : '⛔ Cần mã truy cập') },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated}
            emptyTitle="Không có điểm cuối API để kiểm tra"
          />
          <p className="mt-3 text-sm text-slate-600">
            Các điểm cuối trên cần mã truy cập BaseAPI do hệ thống xác thực cấp.
            và cần ứng dụng đã đăng ký + khóa — quyết định nguồn thông tin xác thực nội bộ của người dùng
            đang chờ từ 2026-10-27. Máy chủ không tự tạo mã truy cập và không đoán thông tin xác thực.
          </p>
        </AppCard>
      </div>

      <AppAlert tone="info" title="Trang mẫu Phase 0 — không phải cổng thật">
        <p>
          Trang này chứng minh kiến trúc: cổng mới → máy chủ → hệ thống gốc thật.
          Số liệu trên là dữ liệu thật từ DB mẫu. Cổng thật đầu tiên (MRQC) làm ở P1.
        </p>
      </AppAlert>
    </main>
  );
}
