import Link from 'next/link';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { getOutPatientRegistration } from '@/lib/settapi';
import { HOSPITAL_NOTICES, SAMPLE_BADGE } from '@/lib/hospital-notices';
import { requireOperator } from '@/lib/require-operator';
import { SettParityPanel } from '@/components/SettParityPanel';
import { Shell } from '@/components/Shell';
import { formatCellValue } from '@his-next/i18n';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string; yplx?: string }>;
}

/**
 * Dashboard Sett — chỉ hiển thị số liệu THẬT đã verify:
 * - Đăng ký chờ khám: DỮ LIỆU THẬT qua Sett.API 7002 (OutPatientRegistrationQuery,
 *   không cần JWT — đã probe live: 1 ca chờ khám mzh 2410120860003 "A Binh").
 *   Đây là điểm khác Sett với 10 portal trước: Sett.API mở, không cần token.
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu viện phí — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE từng endpoint cần JWT (401 thật thì ghi 401).
 * - Mô-đun viện phí: dữ liệu/ghi thật qua Sett.API parity (dot-154–158);
 *   DRG/ví ghi một phần đúng như gốc stub — nhãn ghi rõ từng mô-đun.
 * - Home/Default .NET của Sett KHÔNG phải trang trống (khác CIS): Default đọc
 *   số lượt khám thật — dashboard nhúng SettParityPanel
 *   Highcharts_GetVisitNum + Highcharts_GetInpatientVisitNum như /bieu-do
 *   (dot-162), không còn panel chặn.
 * - Luồng viện phí chuẩn Epic Resolute / Cerner Revenue Cycle / Athenahealth
 *   Collector: đăng ký → thu ngân → ghi sổ nội trú → quyết toán → bảo hiểm →
 *   báo cáo; tiền tệ vi-VN (37,5 không thành 375 — xem lib/money.ts).
 */
export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const rowsPerPage = 10;
  const yplx = sp.yplx === '1' || sp.yplx === '2' ? Number(sp.yplx) : undefined;

  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, appsRes, regRes] = await Promise.allSettled([
    getMediUsageList(undefined, yplx),
    getDrugFormulationUsageList(),
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(1, 1, undefined, operator),
    getMenuList(operator),
    getRegAppList(operator),
    getOutPatientRegistration('', 1, 10),
  ]);

  const drugs = drugRes.status === 'fulfilled' ? drugRes.value : null;
  const formulations = formRes.status === 'fulfilled' ? formRes.value : null;
  const registrations = regRes.status === 'fulfilled' ? regRes.value : null;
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

  const settModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/dang-ky-ngoai-tru', name: 'Đăng ký khám ngoại trú', desc: 'Danh sách chờ khám THẬT qua Sett.API (OutPatientRegistrationQuery).', status: 'DỮ LIỆU THẬT' },
    { href: '/thu-ngan-ngoai-tru', name: 'Thu ngân ngoại trú', desc: 'Thu phí khám/chữa bệnh ngoại trú (OutpatCharge): phí khám (ghf), phí điều trị (zlf).', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/quyet-toan-ngoai-tru', name: 'Quyết toán ngoại trú', desc: 'Quyết toán / đối soát thu phí ngoại trú theo ngày.', status: 'DỮ LIỆU THẬT' },
    { href: '/ghi-so-noi-tru', name: 'Ghi sổ nội trú', desc: 'Ghi sổ phí điều trị nội trú theo kế hoạch (BookkeepInHos).', status: 'DỮ LIỆU THẬT' },
    { href: '/quyet-toan-ra-vien', name: 'Quyết toán ra viện', desc: 'Quyết toán ra viện, duyệt bảo hiểm, in hóa đơn (DischargeSettle).', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/xac-nhan-phi', name: 'Xác nhận phí', desc: 'Xác nhận phí điều trị trước khi tính tiền (FeeConfirm).', status: 'DỮ LIỆU THẬT (chỉ đọc — ghi gốc stub)' },
    { href: '/bao-hiem', name: 'Bảo hiểm thương mại', desc: 'Hồ sơ bảo hiểm thương mại, đăng ký bảo hiểm (CommercialInsurance).', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/drg', name: 'Tải lên DRG / JG', desc: 'Danh sách DRG đã upload thật (drg_upload); upload DRG/JG gốc stub/thiếu tích hợp giám định — ghi một phần đúng như gốc.', status: 'MỘT PHẦN — đọc thật, upload gốc stub' },
    { href: '/thanh-toan-vi', name: 'Thanh toán ví (MicroPay)', desc: 'Tra cứu giao dịch/hoàn tiền ví thật (Order_PayInfo/Order_RefundInfo); thanh toán qua cổng ví gốc stub SDK — ghi một phần đúng như gốc.', status: 'MỘT PHẦN — đọc thật, cổng ví gốc stub' },
    { href: '/bao-cao', name: 'Báo cáo viện phí', desc: 'Báo cáo doanh thu, báo cáo tháng, phân tích dữ liệu viện phí.', status: 'DỮ LIỆU THẬT' },
  ];

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Kế toán viện phí</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — đăng ký chờ khám thật từ Sett.API .NET qua BFF.
          Menu theo vai trò lấy qua `BuildLoginStatusOpr` + `GetMenuList` bằng JWT dịch vụ His.NextJS (dot-160).
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 endpoint chưa kết nối được`}>
            BaseAPI yêu cầu JWT Bearer token cho các endpoint có phân quyền; Trang chủ đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); lỗi còn lại là lỗi kết nối/backend thật. Các mô-đun viện phí bên dưới vì vậy
            chưa có dữ liệu thật — trừ đăng ký chờ khám (Sett.API mở, không cần JWT).
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
        <AppCard title="Ca chờ khám (dữ liệu thật)" subtitle="Sett.API api/Patient/OutPatientRegistrationQuery — không cần JWT">
          {registrations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(registrations.pagination?.records ?? registrations.list.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="api/system/GetMediUsageList — dữ liệu thật (Sett dùng cách dùng thuốc khi tính phí thuốc)">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="api/system/GetDrugFormulationUsageList — dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <section aria-label="Thông báo quan trọng" className="mb-6" data-testid="dashboard-hospital-notices">
        <AppCard title="Thông báo quan trọng" subtitle="Thông báo của bệnh viện — tối đa 2 tin mới nhất. Toàn bộ tin hiện tại đều là nội dung mẫu, chờ bệnh viện duyệt.">
          <ul className="divide-y divide-slate-100">
            {HOSPITAL_NOTICES.slice(0, 2).map((notice) => (
              <li key={notice.id} className="py-3">
                <p className="font-medium text-slate-900">{notice.title}</p>
                <p className="mt-1 text-sm text-slate-600">{notice.dateLabel}</p>
                <p className="mt-1 inline-block rounded bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">
                  {SAMPLE_BADGE}
                </p>
                <p className="mt-1 text-sm text-slate-700">{notice.summary}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            <Link prefetch={false} href="/thong-bao" data-testid="link-all-hospital-notices" className="font-semibold text-teal-700 hover:underline">
              Xem tất cả thông báo
            </Link>
          </p>
        </AppCard>
      </section>

      <section aria-label="Đăng ký chờ khám hôm nay" className="mb-6">
        <AppCard title="Đăng ký chờ khám (dữ liệu thật qua Sett.API)" subtitle="Danh sách chờ khám từ proc usp_interface_OutPatientRegistrationQuery — không cần JWT. Xem đủ danh sách ở trang Đăng ký khám ngoại trú.">
          {registrations ? (
            <div className="overflow-x-auto">
              <AppTable
                caption="Danh sách đăng ký chờ khám"
                columns={[
                  { key: 'mzh', header: 'Số khám bệnh (mzh)', render: (r) => r.mzh ?? '—' },
                  { key: 'brxm', header: 'Họ tên (brxm)', render: (r) => r.brxm ?? '—' },
                  { key: 'ksmc', header: 'Khoa (ksmc)', render: (r) => r.ksmc ?? '—' },
                  { key: 'brxzmc', header: 'Đối tượng (brxzmc)', render: (r) => r.brxzmc ?? '—' },
                  { key: 'ghsj', header: 'Giờ đăng ký (ghsj)', render: (r) => formatCellValue(r.ghsj, 'ghsj') },
                ]}
                rows={registrations.list}
                emptyTitle="Không có ca chờ khám"
                emptyDescription="Danh sách rỗng là kết quả đúng khi không có ca chờ khám — không phải lỗi."
              />
            </div>
          ) : (
            <ErrorState title="Không tải được danh sách chờ khám" description="Sett.API không trả dữ liệu. Thử tải lại trang." />
          )}
        </AppCard>
      </section>

      <section aria-label="Mô-đun viện phí" className="mb-6">
        <AppCard title="Mô-đun viện phí" subtitle="Luồng chuẩn Resolute / Revenue Cycle: đăng ký → thu ngân → ghi sổ → quyết toán → bảo hiểm → báo cáo. Dữ liệu/ghi thật qua Sett.API parity (dot-154–158); DRG và ví ghi một phần đúng như gốc stub.">
          <ul className="divide-y divide-slate-100">
            {settModules.map((m) => (
              <li key={m.href} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <Link prefetch={false} href={m.href} className="font-medium text-teal-800 underline hover:text-teal-900">
                    {m.name}
                  </Link>
                  <p className="text-sm text-slate-600">{m.desc}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${m.status.startsWith('DỮ LIỆU THẬT') ? 'bg-teal-100 text-teal-800' : m.status.startsWith('MỘT PHẦN') ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>{m.status}</span>
              </li>
            ))}
          </ul>
        </AppCard>
      </section>

      <section aria-label="Biểu đồ lượt khám" className="mb-6">
        <AppCard title="Biểu đồ lượt khám (Home/Default)" subtitle="Lượt khám ngoại trú + nhập viện theo tháng thật qua Sett.API parity — cùng dữ liệu trang Biểu đồ.">
          <SettParityPanel sections={[
            { title: 'Lượt khám ngoại trú theo tháng', action: 'Highcharts_GetVisitNum', autoLoad: true,
              fields: [],
              columns: [{ key: 'thang', label: 'Tháng' }, { key: 'luot', label: 'Lượt khám' }] },
            { title: 'Lượt nhập viện theo tháng', action: 'Highcharts_GetInpatientVisitNum', autoLoad: true,
              fields: [],
              columns: [{ key: 'thang', label: 'Tháng' }, { key: 'luot', label: 'Lượt nhập viện' }] },
          ]} />
          <p className="mt-3 text-sm">
            <Link prefetch={false} href="/bieu-do" className="font-semibold text-teal-700 hover:underline">
              Mở trang Biểu đồ lượt khám (kèm chỉ số hiệu suất Echarts)
            </Link>
          </p>
        </AppCard>
      </section>

      <section aria-label="Trạng thái kết nối API" className="mb-6" data-testid="connection-status">
        <AppCard title="Trạng thái kết nối API (probe trực tiếp khi tải trang)" subtitle="Endpoint nào trả 401 là chặn thật — không giấu, không bịa số.">
          <div className="overflow-x-auto">
          <AppTable
            caption="Trạng thái kết nối các endpoint BaseAPI"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Điểm cuối API', render: (r) => r.endpoint },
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
          </div>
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
              className="min-h-[44px] min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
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
              <div className="overflow-x-auto">
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  { key: 'yfCode', header: 'Mã', render: (r) => r.yfCode },
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => r.yfmc },
                  { key: 'py', header: 'Mã vần', render: (r) => r.py ?? '—' },
                  { key: 'yplx', header: 'Loại', render: (r) => (r.yplx === '1' ? 'Thuốc tây' : r.yplx === '2' ? 'Thuốc đông y' : `yplx=${r.yplx ?? '—'}`) },
                  { key: 'zt', header: 'Hiệu lực', render: (r) => (r.zt === '1' ? '✓ Hiệu lực' : `zt=${r.zt ?? '—'}`) },
                ]}
                rows={pageRows}
                emptyTitle="Không tìm thấy cách dùng thuốc"
                emptyDescription={q ? `Không có kết quả cho “${q}”. Thử từ khóa khác.` : 'Chưa có dữ liệu.'}
              />
              </div>
              <nav aria-label="Phân trang cách dùng thuốc" className="mt-4 flex items-center justify-between text-sm text-slate-700">
                <span>
                  Trang {formatNumber(page)} trên {formatNumber(totalPages)} — tổng {formatNumber(filtered.length)} cách dùng
                </span>
                <span className="flex gap-2">
                  {page > 1 ? (
                    <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${page - 1}${yplx ? `&yplx=${yplx}` : ''}`} className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100">
                      Trước
                    </Link>
                  ) : null}
                  {page < totalPages ? (
                    <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${page + 1}${yplx ? `&yplx=${yplx}` : ''}`} className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100">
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
