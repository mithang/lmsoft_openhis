import Link from 'next/link';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { filterDrugUsage, type YplxFilter } from '@/lib/drug-usage-dict';
import { requireOperator } from '@/lib/require-operator';
import { BlockedPanel } from '@/components/BlockedPanel';
import { Shell } from '@/components/Shell';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string; yplx?: string }>;
}

/**
 * Dashboard OR — chỉ hiển thị số liệu THẬT đã verify:
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu mổ — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE từng endpoint cần JWT (401 thật thì ghi 401).
 * - Mô-đun mổ (đơn xin mổ, sắp xếp, ca mổ, sau mổ, phòng mổ, gây mê): KHÔNG có
 *   số liệu thật trong đợt 2 hạn chế (BLOCKED-JWT / BLOCKED-NO-API) nên chỉ
 *   liệt kê trạng thái + link tới trang shell — tuyệt đối không copy số KPI demo
 *   của Home/Default .NET (8/12/2/6/268, biểu đồ random, tin 2016) sang đây.
 * - Bảng trạng thái ca mổ hôm nay (pattern Epic OpTime / Cerner SurgiNet):
 *   khung bảng theo trạng thái ca mổ, dữ liệu BLOCKED-NO-API — không ca mổ giả.
 */
export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const rowsPerPage = 10;
  const yplx = sp.yplx === '1' || sp.yplx === '2' ? Number(sp.yplx) : undefined;

  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, appsRes] = await Promise.allSettled([
    getMediUsageList(undefined, yplx),
    getDrugFormulationUsageList(),
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(1, 1, undefined, operator),
    getMenuList(operator),
    getRegAppList(operator),
  ]);

  const drugs = drugRes.status === 'fulfilled' ? drugRes.value : null;
  const formulations = formRes.status === 'fulfilled' ? formRes.value : null;
  // Lọc yplx client-side (dot-47, #54): service gốc bỏ qua yplx khi không
  // kèm `code` nên GetMediUsageList trả đủ 43 dòng dù chọn tây/đông y —
  // đúng mẫu BFF dot-17/dot-39 đã dùng filterDrugUsage. Card "Thuốc đông y"
  // vẫn đếm trên toàn bộ `drugs` nên không đổi.
  const yplxFilter: YplxFilter = yplx === undefined ? '' : (String(yplx) as YplxFilter);
  const filtered = drugs ? filterDrugUsage(drugs, q, yplxFilter) : null;
  const totalPages = filtered ? Math.max(1, Math.ceil(filtered.length / rowsPerPage)) : 1;
  const pageRows = filtered ? filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage) : [];

  const gated: { name: string; endpoint: string; status: string; detail: string; unlock: string }[] = [
    {
      name: 'Tổ chức',
      endpoint: 'POST api/organize/OrgList',
      status: orgRes.status,
      detail: orgRes.status === 'rejected' ? String(orgRes.reason) : `${orgRes.value.length} tổ chức`,
      unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
    },
    {
      name: 'Khoa / Phòng',
      endpoint: 'POST api/organize/GetsysDepartList',
      status: deptRes.status,
      detail: deptRes.status === 'rejected' ? String(deptRes.reason) : `${deptRes.value.length} khoa`,
      unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
    },
    {
      name: 'Người dùng',
      endpoint: 'POST api/sysuser/GetSysUserPage',
      status: userRes.status,
      detail: userRes.status === 'rejected' ? String(userRes.reason) : `${userRes.value.total} người dùng`,
      unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
    },
    {
      name: 'Menu theo vai trò',
      endpoint: 'POST api/system/GetMenuList',
      status: menuRes.status,
      detail: menuRes.status === 'rejected' ? String(menuRes.reason) : `${menuRes.value.length} node`,
      unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
    },
    {
      name: 'Ứng dụng đã đăng ký',
      endpoint: 'POST api/system/GetRegAppList',
      status: appsRes.status,
      detail: appsRes.status === 'rejected' ? String(appsRes.reason) : `${appsRes.value.length} ứng dụng`,
      unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
    },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  const orModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/lich-mo', name: 'Đơn xin mổ / Lịch mổ', desc: 'Đơn xin mổ của bệnh nhân nội trú, danh sách chờ mổ theo khoa (bq) và phẫu thuật viên.', status: 'BLOCKED-NO-API' },
    { href: '/sap-xep', name: 'Sắp xếp ca mổ', desc: 'Xếp phòng mổ, ekip, gây mê và giờ mổ cho từng đơn đã duyệt — theo dõi trạng thái ca mổ theo thời gian thực.', status: 'BLOCKED-NO-API' },
    { href: '/ca-mo', name: 'Quản lý ca mổ', desc: 'Danh mục phẫu thuật (tên, mã, phân loại) dùng cho đơn xin mổ và sắp xếp.', status: 'BLOCKED-NO-API' },
    { href: '/ca-mo/dang-ky-sau-mo', name: 'Đăng ký sau mổ', desc: 'Ghi nhận sau mổ: đăng ký ca đã mổ, trạng thái đăng ký (djzt), hồ sơ sau mổ.', status: 'BLOCKED-NO-API' },
    { href: '/gay-me', name: 'Gây mê', desc: 'Danh mục phương pháp gây mê (mzys) và bác sĩ gây mê cho ca mổ.', status: 'BLOCKED-NO-API' },
    { href: '/phong-mo', name: 'Phòng mổ', desc: 'Danh mục phòng mổ, trạng thái sử dụng phòng theo ca.', status: 'BLOCKED-NO-API' },
    { href: '/nhan-vien', name: 'Nhân viên phòng mổ', desc: 'Nhân viên theo chức vụ (HisDoctor, chỉ đọc); danh mục OPStaff/GetFloatStaffList vẫn chưa có API.', status: 'Dữ liệu thật (chỉ đọc)' },
    { href: '/bao-cao', name: 'Báo cáo đăng ký / Thông báo mổ', desc: 'Báo cáo qua Report Server: danh sách đăng ký mổ, thông báo mổ theo số nhập viện (zyh) và số đơn (applyno).', status: 'BLOCKED-NO-API' },
    { href: '/nguoi-dung', name: 'Người dùng', desc: 'Người dùng hệ thống, vai trò, thông tin cá nhân.', status: 'BLOCKED-JWT' },
  ];

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Hệ thống phòng mổ</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — dữ liệu thật từ BaseAPI .NET qua BFF.
          Menu theo vai trò lấy qua `BuildLoginStatusOpr` + `GetMenuList` bằng JWT dịch vụ His.NextJS (dot-160).
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 endpoint chưa kết nối được`}>
            BaseAPI yêu cầu JWT Bearer cho các endpoint có phân quyền; Trang chủ đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); lỗi còn lại là lỗi kết nối/backend thật. Các mô-đun phòng mổ bên dưới vì vậy
            chưa có dữ liệu thật — xem chi tiết ở từng trang.
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="api/system/GetMediUsageList — dữ liệu thật, không phải số liệu mổ">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="api/system/GetDrugFormulationUsageList — dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Thuốc đông y" subtitle="Cách dùng có yplx = 2 (dữ liệu thật)">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.filter((d) => d.yplx === '2').length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <section aria-label="Mô-đun phòng mổ" className="mb-6">
        <AppCard title="Mô-đun phòng mổ" subtitle="Luồng chuẩn: đơn xin mổ → sắp xếp (phòng, ekip, gây mê) → ca mổ → đăng ký sau mổ → báo cáo. Chưa có số liệu thật trong đợt 2 hạn chế — bấm vào từng mô-đun để xem lý do chặn.">
          <ul className="divide-y divide-slate-100">
            {orModules.map((m) => (
              <li key={m.href} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <Link href={m.href} className="font-medium text-teal-800 underline hover:text-teal-900">
                    {m.name}
                  </Link>
                  <p className="text-sm text-slate-600">{m.desc}</p>
                </div>
                <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-800">{m.status}</span>
              </li>
            ))}
          </ul>
        </AppCard>
      </section>

      <section aria-label="Bảng trạng thái ca mổ hôm nay" className="mb-6">
        <AppCard title="Bảng trạng thái ca mổ hôm nay" subtitle="Pattern Epic OpTime / Cerner SurgiNet: ca mổ theo trạng thái Chờ mổ → Đang mổ → Đã mổ xong, cập nhật theo thời gian thực.">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được lịch mổ hôm nay"
            endpoint="DB OR nội bộ — OpApplyDmnService / OpArrangementDmnService (chỉ OR Web 5231 đọc được)"
            unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint lịch mổ vào OR.API 5331."
          />
          <p className="mt-3 text-sm text-slate-600">
            Khi mở khóa, bảng này hiển thị từng ca mổ với giờ mổ, phòng mổ, phẫu thuật viên, bác sĩ gây mê
            và checklist an toàn phẫu thuật — không hiển thị ca mổ giả trước lúc đó.
          </p>
        </AppCard>
      </section>

      <section aria-label="Trạng thái kết nối API" className="mb-6" data-testid="connection-status">
        <AppCard title="Trạng thái kết nối API (probe trực tiếp khi tải trang)" subtitle="Endpoint nào trả 401 là chặn thật — không giấu, không bịa số.">
          <AppTable
            caption="Trạng thái kết nối các endpoint BaseAPI"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Endpoint', render: (r) => r.endpoint },
              {
                key: 'status',
                header: 'Trạng thái',
                render: (r) => (r.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — xem lỗi chi tiết'),
              },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated}
            emptyTitle="Không có endpoint để probe"
          />
        </AppCard>
      </section>

      <section aria-label="Cách dùng thuốc">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Tìm kiếm + phân trang server-side (BFF) trên danh sách thật từ BaseAPI">
          <form method="get" className="mb-4 flex flex-wrap gap-2" role="search">
            <label className="sr-only" htmlFor="q">
              Tìm kiếm cách dùng thuốc
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Tìm theo tên / mã / pinyin..."
              className="min-h-[44px] flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
            <label className="sr-only" htmlFor="yplx">
              Loại thuốc
            </label>
            <select
              id="yplx"
              name="yplx"
              defaultValue={sp.yplx ?? ''}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            >
              <option value="">Tất cả loại thuốc</option>
              <option value="1">Thuốc tây</option>
              <option value="2">Thuốc đông y</option>
            </select>
            <button type="submit" className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
              Tìm kiếm
            </button>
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
                  { key: 'zt', header: 'Hiệu lực', render: (r) => (r.zt === '1' ? '✓ Hiệu lực' : `zt=${r.zt ?? '—'}`) },
                ]}
                rows={pageRows}
                emptyTitle="Không tìm thấy cách dùng thuốc"
                emptyDescription={q ? `Không có kết quả cho “${q}”. Thử từ khóa khác.` : 'Chưa có dữ liệu.'}
              />
              <nav aria-label="Phân trang cách dùng thuốc" className="mt-4 flex items-center justify-between text-sm text-slate-700">
                <span>
                  Trang {formatNumber(page)} trên {formatNumber(totalPages)} — tổng {formatNumber(filtered.length)} cách dùng
                </span>
                <span className="flex gap-2">
                  {page > 1 ? (
                    <Link href={`/?q=${encodeURIComponent(q)}&page=${page - 1}${yplx ? `&yplx=${yplx}` : ''}`} className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100">
                      Trước
                    </Link>
                  ) : null}
                  {page < totalPages ? (
                    <Link href={`/?q=${encodeURIComponent(q)}&page=${page + 1}${yplx ? `&yplx=${yplx}` : ''}`} className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100">
                      Sau
                    </Link>
                  ) : null}
                </span>
              </nav>
            </>
          ) : (
            <ErrorState title="Không tải được danh sách cách dùng thuốc" description="BaseAPI không trả dữ liệu. Thử tải lại trang." />
          )}
        </AppCard>
      </section>
    </Shell>
  );
}
