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
 * Dashboard CIS — chỉ hiển thị số liệu THẬT đã verify:
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu khám — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE từng endpoint cần JWT (401 thật thì ghi 401).
 * - Mô-đun khám ngoại trú (đăng ký, khám, chỉ định, đơn thuốc, truyền dịch,
 *   nhập viện): KHÔNG có số liệu thật trong đợt 4 hạn chế (BLOCKED-JWT /
 *   BLOCKED-NO-API) nên chỉ liệt kê trạng thái + link tới trang shell.
 *   Home/Default .NET của CIS là trang trống 17 dòng (chỉ có ảnh nền) — HARD-BAN,
 *   không copy gì sang đây; dashboard Next.js này là khung mới theo chuẩn
 *   Epic Ambulatory / Athenahealth, không bịa số khám.
 * - Luồng khám chuẩn Epic Ambulatory / Athenahealth: đăng ký → khám →
 *   chỉ định → thuốc → viện phí → ra viện; encounter 1 trang + sticky header
 *   bệnh nhân (dị ứng/thuốc đang dùng luôn thấy); alert lâm sàng cố định.
 * - Hàng đợi khám hôm nay + cảnh báo dị ứng (pattern Epic Ambulatory):
 *   khung bảng hàng đợi + cảnh báo, dữ liệu BLOCKED-NO-API / BLOCKED-JWT —
 *   không bệnh nhân hay đơn thuốc giả.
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

  const cisModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/dang-ky-kham', name: 'Đăng ký khám', desc: 'Tra cứu đăng ký khám thật theo kh/mzh (OutpRegQuery #139, chỉ đọc); đặt lịch/đăng ký mới chờ ghi #1.', status: 'Dữ liệu thật (chỉ đọc)' },
    { href: '/danh-sach-benh-nhan', name: 'Danh sách bệnh nhân', desc: 'Bệnh nhân chờ khám; danh sách chờ qua Sett.API (SelectNotYetTreateList) cần token riêng.', status: 'BLOCKED-NO-API' },
    { href: '/kham-benh', name: 'Khám bệnh (Encounter)', desc: 'Bệnh án ngoại trú 1 trang (jzId): chẩn đoán, chỉ định, đơn thuốc; lưu bệnh án ký qua Sett.API.', status: 'BLOCKED-NO-API' },
    { href: '/don-thuoc', name: 'Đơn thuốc', desc: 'Đơn thuốc ngoại trú (cfh), kiểm tra dị ứng/liều trước khi kê.', status: 'BLOCKED-NO-API' },
    { href: '/chi-dinh', name: 'Chỉ định / Y lệnh', desc: 'Y lệnh, chỉ định xét nghiệm/CĐHA (sqdh), phẫu thuật (ssmc).', status: 'BLOCKED-NO-API' },
    { href: '/hang-doi', name: 'Hàng đợi / Gọi số', desc: 'Gọi số vào khám (CallNumber) qua Sett.API SignInState.', status: 'BLOCKED-JWT' },
    { href: '/truyen-dich', name: 'Truyền dịch / Tiêm', desc: 'Truyền dịch ngoại trú, in nhãn chai; đồng bộ toa qua Sett.API.', status: 'BLOCKED-NO-API' },
    { href: '/nhap-vien', name: 'Nhập viện / Vào khu', desc: 'Xếp giường, chuyển khu; danh sách chờ nhập viện qua Sett.API.', status: 'BLOCKED-NO-API' },
    { href: '/danh-sach-noi-tru', name: 'Danh sách nội trú', desc: 'Y lệnh, sinh hiệu, phí, trả thuốc nội trú theo khu/buồng.', status: 'BLOCKED-NO-API' },
    { href: '/bao-cao', name: 'Báo cáo khám chữa bệnh', desc: 'Báo cáo khám ngoại trú/nội trú theo khoảng ngày.', status: 'BLOCKED-NO-API' },
  ];

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Khám chữa bệnh ngoại trú</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — dữ liệu thật từ BaseAPI .NET qua BFF.
          Menu theo vai trò lấy qua `BuildLoginStatusOpr` + `GetMenuList` bằng JWT dịch vụ His.NextJS (dot-160).
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 endpoint chưa kết nối được`}>
            BaseAPI yêu cầu JWT Bearer token cho các endpoint có phân quyền; Trang chủ đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); lỗi còn lại là lỗi kết nối/backend thật. Các mô-đun khám bên dưới vì vậy
            chưa có dữ liệu thật — xem chi tiết ở từng trang.
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="api/system/GetMediUsageList — dữ liệu thật (CIS dùng cách dùng thuốc khi kê đơn ngoại trú)">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="api/system/GetDrugFormulationUsageList — dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Thuốc đông y" subtitle="Cách dùng có yplx = 2 (dữ liệu thật)">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.filter((d) => d.yplx === '2').length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <section aria-label="Mô-đun khám chữa bệnh" className="mb-6">
        <AppCard title="Mô-đun khám chữa bệnh" subtitle="Luồng chuẩn Ambulatory: đăng ký → khám → chỉ định → thuốc → viện phí → ra viện. Chưa có số liệu thật trong đợt 4 hạn chế — bấm vào từng mô-đun để xem lý do chặn.">
          <ul className="divide-y divide-slate-100">
            {cisModules.map((m) => (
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

      <section aria-label="Hàng đợi khám và cảnh báo dị ứng hôm nay" className="mb-6">
        <AppCard title="Hàng đợi khám + cảnh báo dị ứng hôm nay" subtitle="Pattern Epic Ambulatory / Athenahealth: hàng đợi theo trạng thái Chờ khám → Đang khám → Xong; dị ứng là alert cố định, không toast dismiss được.">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được hàng đợi khám hôm nay"
            endpoint="DB CIS nội bộ — PatientList / QueueInfo (chỉ CIS Web 5234 đọc được)"
            unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
          />
          <p className="mt-3 text-sm text-slate-600">
            Khi mở khóa, bảng này hiển thị bệnh nhân chờ khám theo phòng/khoa, cùng cảnh báo dị ứng
            (AllergyController) — không hiển thị bệnh nhân hay đơn thuốc giả trước lúc đó.
          </p>
          <BlockedPanel
            kind="BLOCKED-JWT"
            title="Chưa tải được danh sách chờ khám qua Sett.API"
            endpoint="Sett.API qua SiteSettAPIHelper — PatientList.SelectNotYetTreateList (cần token Sett.API)"
            unlock="Cần token Sett.API: GetTokenFromApi (quyết F-API-01 localhost-trust đang chờ user) + Sett.API 7002 đang chạy."
          />
        </AppCard>
      </section>

      <section aria-label="Trạng thái kết nối API" className="mb-6" data-testid="connection-status">
        <AppCard title="Trạng thái kết nối API (probe trực tiếp khi tải trang)" subtitle="Endpoint nào trả 401 là chặn thật — không giấu, không bịa số.">
          <div className="overflow-x-auto">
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
              <div className="overflow-x-auto">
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
              </div>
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
