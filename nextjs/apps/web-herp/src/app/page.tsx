import Link from 'next/link';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { HerpGridView } from '@/components/HerpViews';
import { Shell } from '@/components/Shell';
import { PENDING_COUNT_COLUMNS } from '@/lib/danh-muc-grid';
import { callHerp, identityFromOperator, type HerpRow } from '@/lib/herp-api';
import { herpDashboardExpiredModule, WAREHOUSE_STORAGE_COLUMNS } from '@/lib/kho-grid';
import { intParamOf } from '@/lib/int-param';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string; yplx?: string }>;
}

/**
 * Dashboard Herp — chỉ hiển thị số liệu THẬT đã verify:
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu kho — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE từng endpoint cần JWT (401 thật thì ghi 401).
 * - Mô-đun kho (mua hàng, nhập/xuất, tồn kho, kiểm kê, điều chuyển, báo cáo):
 *   KHÔNG có số liệu thật trong đợt 3 hạn chế (BLOCKED-NO-API) nên chỉ liệt
 *   kê trạng thái + link tới trang shell — tuyệt đối không copy số KPI demo
 *   của Home/Default .NET sang đây. Home/Default .NET lấy số thật từ
 *   GetPsiByKf / GetRkCountByLx / GetPendingCount qua DmnService — không phải
 *   số demo cứng — nhưng các endpoint đó đọc DB Herp nội bộ nên BFF không gọi
 *   được (BLOCKED-NO-API).
 * - Bảng tồn kho theo trạng thái (pattern Epic Supply Chain / Oracle SCM):
 *   khung bảng theo trạng thái tồn kho, dữ liệu BLOCKED-NO-API — không vật tư giả.
 */
export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const page = Math.max(1, intParamOf(sp.page, 1) || 1);
  const rowsPerPage = 10;
  const yplx = sp.yplx === '1' || sp.yplx === '2' ? Number(sp.yplx) : undefined;

  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, appsRes, kfRes] = await Promise.allSettled([
    getMediUsageList(undefined, yplx),
    getDrugFormulationUsageList(),
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(1, 1, undefined, operator),
    getMenuList(operator),
    getRegAppList(operator),
    // dot-1708: cấp kho hiện tại quyết đích widget quá hạn như
    // HomeApp gốc; lỗi/rỗng -> default kho khoa phòng trong helper.
    callHerp('CurrentUserKfList', {}, {
      identity: identityFromOperator(operator),
      organizeId: operator.topOrganizeId ?? operator.organizeId ?? '',
    }, 'rows') as Promise<HerpRow[]>,
  ]);
  const expiredModule = herpDashboardExpiredModule(
    kfRes.status === 'fulfilled' ? kfRes.value : null,
  );

  const drugs = drugRes.status === 'fulfilled' ? drugRes.value : null;
  const formulations = formRes.status === 'fulfilled' ? formRes.value : null;
  const filtered = drugs
    ? q
      ? drugs.filter((r) => `${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`.toLowerCase().includes(q.toLowerCase()))
      : drugs
    : null;
  const totalPages = filtered ? Math.max(1, Math.ceil(filtered.length / rowsPerPage)) : 1;
  const pageRows = filtered ? filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage) : [];

  const gated: { name: string; endpoint: string; status: string; detail: string; unlock: string }[] = [
    {
      name: 'Tổ chức',
      endpoint: 'Dữ liệu thật qua API',
      status: orgRes.status,
      detail: orgRes.status === 'rejected' ? friendlyErrorMessage(orgRes.reason, 'Không rõ lỗi') : `${orgRes.value.length} tổ chức`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Khoa / Phòng',
      endpoint: 'Dữ liệu thật qua API',
      status: deptRes.status,
      detail: deptRes.status === 'rejected' ? friendlyErrorMessage(deptRes.reason, 'Không rõ lỗi') : `${deptRes.value.length} khoa`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Người dùng',
      endpoint: 'Dữ liệu thật qua API',
      status: userRes.status,
      detail: userRes.status === 'rejected' ? friendlyErrorMessage(userRes.reason, 'Không rõ lỗi') : `${userRes.value.total} người dùng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Menu theo vai trò',
      endpoint: 'Dữ liệu thật qua API',
      status: menuRes.status,
      detail: menuRes.status === 'rejected' ? friendlyErrorMessage(menuRes.reason, 'Không rõ lỗi') : `${menuRes.value.length} mục menu`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Ứng dụng đã đăng ký',
      endpoint: 'Dữ liệu thật qua API',
      status: appsRes.status,
      detail: appsRes.status === 'rejected' ? friendlyErrorMessage(appsRes.reason, 'Không rõ lỗi') : `${appsRes.value.length} ứng dụng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  const herpModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/mua-hang/ke-hoach', name: 'Kế hoạch mua hàng', desc: 'Lập và duyệt kế hoạch mua vật tư theo khoa/kho.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/mua-hang/don-hang', name: 'Đơn mua hàng', desc: 'Đơn mua hàng từ kế hoạch đã duyệt, duyệt đơn trước khi nhập kho.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/mua-hang', name: 'Mua hàng', desc: 'Phiếu mua hàng vật tư: lập, sửa, xóa, đổi trạng thái.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/kho/nhap-kho', name: 'Nhập kho', desc: 'Nhập vật tư vào kho theo phiếu mua, theo lô/hạn dùng.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/kho/xuat-kho', name: 'Xuất kho', desc: 'Xuất vật tư khỏi kho cho khoa sử dụng.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/kho/cap-phat', name: 'Cấp phát cho khoa', desc: 'Khoa xin lĩnh, kho duyệt và cấp phát vật tư.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/kho/ton-kho', name: 'Tồn kho', desc: 'Tồn kho theo kho, theo lô và hạn dùng.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/kho/kiem-ke', name: 'Kiểm kê kho', desc: 'Kiểm kê định kỳ: bắt đầu, sửa số thực tế và lưu, hủy/kết thúc đợt.', status: 'Dữ liệu thật qua API gốc' },
    // dot-1708: đúng một entry quá/hết hạn theo cấp kho hiện tại
    // như HomeApp gốc (cấp 1 -> het-han, còn lại -> ton-kho?ygq);
    // trước hiện cả hai vô điều kiện.
    expiredModule,
    { href: '/chung-tu/duyet', name: 'Duyệt chứng từ kho', desc: 'Duyệt chứng từ nhập/xuất kho chờ duyệt.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/vat-tu', name: 'Danh mục vật tư', desc: 'Danh mục vật tư y tế, loại, đơn vị, phương thức nhập/xuất.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/nha-cung-cap', name: 'Nhà cung cấp', desc: 'Nhà cung cấp vật tư và giấy phép.', status: 'Dữ liệu thật qua API gốc' },
    { href: '/bao-cao', name: 'Báo cáo', desc: 'Báo cáo mẫu in gốc — chưa có bản chuyển đổi.', status: 'Chặn cứng' },
    { href: '/nguoi-dung', name: 'Người dùng', desc: 'Người dùng hệ thống, vai trò, thông tin cá nhân.', status: 'Danh bạ thật từ hệ thống gốc' },
  ];

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Vật tư &amp; Kho (Herp)</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — dữ liệu thật từ hệ thống gốc.
          Dữ liệu nghiệp vụ kho lấy từ hệ thống vật tư gốc.
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
            Các nguồn dữ liệu có phân quyền yêu cầu mã truy cập dịch vụ; trang chủ đã kết nối bằng mã truy cập dịch vụ, lỗi còn lại là lỗi kết nối thật tới hệ thống gốc. Các mô-đun kho bên dưới vì vậy
            chưa có dữ liệu thật — xem chi tiết ở từng trang.
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Cách dùng thuốc — dữ liệu thật, không phải số liệu kho">
          {drugs ? (
            <p className="text-2xl font-bold text-slate-900">{formatNumber(drugs.length)}</p>
          ) : (
            <ErrorState title="Chưa tải được cách dùng thuốc" description={drugRes.status === 'rejected' ? friendlyErrorMessage(drugRes.reason, 'Không rõ lỗi') : 'Không rõ lỗi'} />
          )}
          <p className="mt-1 text-xs text-slate-500">Dạng bào chế: {formulations ? formatNumber(formulations.length) : '—'} mục</p>
        </AppCard>
        <AppCard title="Mô-đun kho" subtitle="Luồng mua → nhập → xuất → tồn → kiểm kê → báo cáo">
          <p className="text-2xl font-bold text-slate-900">{herpModules.length}</p>
          <p className="mt-1 text-xs text-slate-500">Mô-đun nghiệp vụ — dữ liệu thật qua API gốc</p>
        </AppCard>
        <AppCard title="Trạng thái kết nối" subtitle="Kiểm tra trực tiếp 5 nguồn dữ liệu có phân quyền">
          <p className="text-2xl font-bold text-slate-900">{blockedCount}/5 chặn</p>
          <p className="mt-1 text-xs text-slate-500">Kiểm tra trực tiếp 5 nguồn dữ liệu có phân quyền</p>
        </AppCard>
      </div>

      <section aria-label="Mô-đun kho" className="mb-6">
        <AppCard title="Mô-đun kho" subtitle="Luồng chuẩn: mua hàng → nhập kho → xuất kho cấp phát → tồn kho → kiểm kê → điều chuyển → báo cáo. Dữ liệu thật từ hệ thống vật tư gốc — bấm vào từng mô-đun để làm việc.">
          <ul className="grid gap-3 md:grid-cols-2">
            {herpModules.map((m) => (
              <li key={m.href} className="rounded-md border border-slate-200 p-3">
                <Link prefetch={false} href={m.href} className="font-semibold text-teal-700 underline">{m.name}</Link>
                <p className="mt-1 text-sm text-slate-600">{m.desc}</p>
                <p className="mt-1 text-xs font-semibold text-slate-500">{m.status}</p>
              </li>
            ))}
          </ul>
        </AppCard>
      </section>

      <section aria-label="Việc chờ xử lý và tồn kho" className="mb-6">
        <HerpGridView
          config={{
            title: 'Việc chờ xử lý',
            description: 'Số việc chờ xử lý theo kho — đúng bản gốc qua API gốc.',
            action: 'PendingCount', columns: PENDING_COUNT_COLUMNS,
            paged: false,
            headingLevel: 2,
          }}
        />
        <div className="mt-6">
          <HerpGridView
            config={{
              title: 'Tồn kho',
              description: 'Tồn kho thật theo kho/lô/hạn dùng — đúng bản gốc.',
              action: 'WarehouseStorage', columns: WAREHOUSE_STORAGE_COLUMNS,
              headingLevel: 2,
              searchFields: [{ name: 'keyWord', label: 'Từ khóa vật tư' }, { name: 'warehouseId', label: 'Kho', type: 'select', optionsAction: 'CurrentUserKfList', optionsValueKey: 'kfId', optionsTextKey: 'kfName', optionsEmptyLabel: 'Kho hiện tại (mặc định)', optionsAutoSelectFirst: true }],
            }}
          />
        </div>
      </section>

      <section aria-label="Cách dùng thuốc tham chiếu" className="mb-6" data-testid="connection-status">
        <h2 className="mb-2 text-lg font-bold text-slate-900">Cách dùng thuốc (dữ liệu tham chiếu thật)</h2>
        {drugs ? (
          <>
            <form method="get" className="mb-3 flex flex-wrap gap-2" role="search">
              <label className="sr-only" htmlFor="q">Tìm cách dùng thuốc</label>
              <input id="q" name="q" defaultValue={q} placeholder="Tìm theo tên mã mã tra nhanh" className="min-h-[44px] flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600" />
              <button type="submit" className="min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white">Tìm</button>
            </form>
            <AppTable
              caption="Danh sách cách dùng thuốc"
              columns={[
                { key: 'yfmc', header: 'Cách dùng', render: (r) => r.yfmc ?? '—' },
                { key: 'code', header: 'Mã', render: (r) => r.yfCode ?? '—' },
                { key: 'py', header: 'Mã tra nhanh', render: (r) => r.py ?? '—' },
              ]}
              rows={pageRows}
              emptyTitle="Không tìm thấy cách dùng thuốc"
              emptyDescription="Thử từ khóa khác. Đây là dữ liệu tham chiếu thật từ BaseAPI — không phải số liệu kho."
            />
            <p className="mt-2 text-sm text-slate-600">Trang {page}/{totalPages} — {formatNumber(filtered?.length ?? 0)} mục.</p>
          </>
        ) : (
          <ErrorState title="Chưa tải được cách dùng thuốc" description="Tham chiếu không trả về dữ liệu." />
        )}
        <div className="mt-4">
          <h3 className="font-semibold text-slate-900">Trạng thái kết nối dữ liệu có phân quyền</h3>
          <AppTable
            caption="Kết quả kiểm tra API"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Điểm cuối API', render: (r) => r.endpoint },
              { key: 'status', header: 'Trạng thái', render: (r) => r.status },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated.map((g) => ({ ...g, status: g.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được' }))}
            emptyTitle="Không có kết quả kiểm tra"
          />
        </div>
      </section>
    </Shell>
  );
}
