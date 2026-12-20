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
import { formatTextValue, intParamOf } from '@/lib/money';
import { bffCount } from '@/lib/bff-envelope';
import { drugCodeText, filterDrugUsage, parseYplxFilter } from '@/lib/drug-usage-dict';
import { friendlyErrorMessage } from '@his-next/i18n';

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
 * - Mô-đun viện phí: dữ liệu/ghi thật qua Sett.API (dot-154–158);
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
  // dot-1590: searchParams lặp (?q=a&q=b) cho string[] dù type khai
  // string — trang này là trang duy nhất chưa guard typeof như các
  // trang anh em, (sp.q).trim crash; page=1e999 -> Infinity làm slice/
  // formatNumber hỏng. Fail-closed về mặc định, q/page/yplx thật giữ.
  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const rawPage = typeof sp.page === 'string' ? intParamOf(sp.page, NaN) : NaN; // dot-1675: ?page=0x10 không thành trang 16
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.trunc(rawPage) : 1;
  const rowsPerPage = 10;
  // dot-1878: ?yplx= 1 (deep-link) trim nhu q o tren. dot-1895
  // fix-forward verify dot-1878 CONDITIONAL: backend chi ap yplx khi
  // co code (SysMedicineService.DrugUsageDic) ma dashboard goi
  // getMediUsageList(undefined, yplx) khong code -> backend bo qua
  // yplx, filtered cu chi loc q nen ?yplx=1 van hien tat ca loai.
  // Loc local that o filtered ben duoi (filterDrugUsage nhu BFF
  // drug-usage); the tong drugs.length giu tong tham chieu.
  const yplxFilter = parseYplxFilter(sp.yplx);
  const yplx = yplxFilter === '' ? undefined : Number(yplxFilter);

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
  // dot-1895: loc local ca q + yplxFilter (xem tren) — bang/phan
  // trang theo filtered nay, khong con phu thuoc backend ap yplx.
  const filtered = drugs ? filterDrugUsage(drugs, q, yplxFilter) : null;
  const totalPages = filtered ? Math.max(1, Math.ceil(filtered.length / rowsPerPage)) : 1;
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered ? filtered.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage) : [];

  const gated: { name: string; endpoint: string; status: string; detail: string; unlock: string }[] = [
    {
      name: 'Tổ chức',
      endpoint: 'Dữ liệu thật qua API',
      status: orgRes.status,
      detail: orgRes.status === 'rejected' ? friendlyErrorMessage(orgRes.reason, 'Không kết nối được nguồn dữ liệu') : `${orgRes.value.length} tổ chức`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Khoa / Phòng',
      endpoint: 'Dữ liệu thật qua API',
      status: deptRes.status,
      detail: deptRes.status === 'rejected' ? friendlyErrorMessage(deptRes.reason, 'Không kết nối được nguồn dữ liệu') : `${deptRes.value.length} khoa`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Người dùng',
      endpoint: 'Dữ liệu thật qua API',
      status: userRes.status,
      detail: userRes.status === 'rejected' ? friendlyErrorMessage(userRes.reason, 'Không kết nối được nguồn dữ liệu') : `${bffCount(userRes.value.total, 0)} người dùng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Menu theo vai trò',
      endpoint: 'Dữ liệu thật qua API',
      status: menuRes.status,
      detail: menuRes.status === 'rejected' ? friendlyErrorMessage(menuRes.reason, 'Không kết nối được nguồn dữ liệu') : `${menuRes.value.length} mục menu`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Ứng dụng đã đăng ký',
      endpoint: 'Dữ liệu thật qua API',
      status: appsRes.status,
      detail: appsRes.status === 'rejected' ? friendlyErrorMessage(appsRes.reason, 'Không kết nối được nguồn dữ liệu') : `${appsRes.value.length} ứng dụng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  const settModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/dang-ky-ngoai-tru', name: 'Đăng ký khám ngoại trú', desc: 'Danh sách chờ khám THẬT qua Sett.API.', status: 'DỮ LIỆU THẬT' },
    { href: '/thu-ngan-ngoai-tru', name: 'Thu ngân ngoại trú', desc: 'Phí khám/chữa bệnh ngoại trú: phí khám, phí điều trị.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/quyet-toan-ngoai-tru', name: 'Quyết toán ngoại trú', desc: 'Quyết toán / đối soát thu phí ngoại trú theo ngày.', status: 'DỮ LIỆU THẬT' },
    { href: '/ghi-so-noi-tru', name: 'Ghi sổ nội trú', desc: 'Sổ phí điều trị nội trú theo kế hoạch.', status: 'DỮ LIỆU THẬT' },
    { href: '/quyet-toan-ra-vien', name: 'Quyết toán ra viện', desc: 'Quyết toán ra viện, duyệt bảo hiểm, in hóa đơn.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/xac-nhan-phi', name: 'Xác nhận phí', desc: 'Xác nhận phí điều trị trước khi tính tiền.', status: 'DỮ LIỆU THẬT (chỉ đọc — ghi gốc chưa triển khai)' },
    { href: '/bao-hiem', name: 'Bảo hiểm thương mại', desc: 'Hồ sơ bảo hiểm thương mại, đăng ký bảo hiểm.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/drg', name: 'Tải lên DRG / JG', desc: 'Danh sách DRG đã tải lên thật; tải lên DRG/JG gốc chưa triển khai/thiếu tích hợp giám định — ghi một phần đúng như gốc.', status: 'MỘT PHẦN — đọc thật, tải lên gốc chưa triển khai' },
    { href: '/thanh-toan-vi', name: 'Thanh toán ví', desc: 'Tra cứu giao dịch/hoàn tiền ví thật; thanh toán qua cổng ví gốc chưa triển khai — ghi một phần đúng như gốc.', status: 'MỘT PHẦN — đọc thật, cổng ví gốc chưa triển khai' },
    { href: '/bao-cao', name: 'Báo cáo viện phí', desc: 'Báo cáo doanh thu, báo cáo tháng, phân tích dữ liệu viện phí.', status: 'DỮ LIỆU THẬT' },
  ];

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Kế toán viện phí</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — đăng ký chờ khám thật từ hệ thống viện phí gốc.
          Menu hiển thị theo vai trò của tài khoản đăng nhập.
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
            Các nguồn dữ liệu có phân quyền yêu cầu mã truy cập dịch vụ; trang chủ đã kết nối bằng mã truy cập dịch vụ, lỗi còn lại là lỗi kết nối thật tới hệ thống gốc. Các mô-đun viện phí bên dưới vì vậy
            chưa có dữ liệu thật — trừ đăng ký chờ khám.
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
        <AppCard title="Ca chờ khám (dữ liệu thật)" subtitle="Danh sách chờ khám thật từ hệ thống viện phí gốc">
          {registrations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(bffCount(registrations.pagination?.records, registrations.list.length))}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Cách dùng thuốc — dữ liệu thật (Sett dùng cách dùng thuốc khi tính phí thuốc)">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="Dạng bào chế — dữ liệu thật">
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
        <AppCard title="Đăng ký chờ khám (dữ liệu thật qua Sett.API)" subtitle="Danh sách chờ khám thật. Đủ danh sách ở trang Đăng ký khám ngoại trú.">
          {registrations ? (
            <div className="overflow-x-auto">
              <AppTable
                caption="Danh sách đăng ký chờ khám"
                columns={[
                  { key: 'mzh', header: 'Số khám bệnh', render: (r) => formatTextValue(r.mzh) },
                  { key: 'brxm', header: 'Họ tên', render: (r) => formatTextValue(r.brxm) },
                  { key: 'ksmc', header: 'Khoa', render: (r) => formatTextValue(r.ksmc) },
                  { key: 'brxzmc', header: 'Đối tượng', render: (r) => formatTextValue(r.brxzmc) },
                  { key: 'ghsj', header: 'Giờ đăng ký', render: (r) => (typeof r.ghsj === 'string' && r.ghsj.trim() !== '' ? formatCellValue(r.ghsj, 'ghsj') : formatTextValue(r.ghsj)) },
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
        <AppCard title="Mô-đun viện phí" subtitle="Luồng chuẩn: đăng ký → thu ngân → ghi sổ → quyết toán → bảo hiểm → báo cáo. Dữ liệu/ghi thật qua Sett.API; DRG và ví ghi một phần đúng như gốc chưa triển khai.">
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
        <AppCard title="Biểu đồ lượt khám" subtitle="Lượt khám ngoại trú + nhập viện theo tháng thật qua Sett.API — cùng dữ liệu trang Biểu đồ.">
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
              Mở trang Biểu đồ lượt khám
            </Link>
          </p>
        </AppCard>
      </section>

      <section aria-label="Trạng thái kết nối API" className="mb-6" data-testid="connection-status">
        <AppCard title="Trạng thái kết nối API (kiểm tra trực tiếp khi tải trang)" subtitle="Nguồn dữ liệu nào bị từ chối quyền là chặn thật — không giấu, không bịa số.">
          <div className="overflow-x-auto">
          <AppTable
            caption="Trạng thái kết nối các API BaseAPI"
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
            emptyTitle="Không có API để kiểm tra"
          />
          </div>
        </AppCard>
      </section>

      <section aria-label="Cách dùng thuốc">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Tìm kiếm và phân trang ở máy chủ trên danh sách thật">
          <form method="get" className="mb-4 flex flex-wrap gap-2" role="search">
            <label className="sr-only" htmlFor="q">
              Tìm kiếm cách dùng thuốc
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Tìm theo tên / mã / mã tra nhanh..."
              className="min-h-[44px] min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
            <label className="sr-only" htmlFor="yplx">
              Loại thuốc
            </label>
            {/* dot-1633: defaultValue từ yplx đã chuẩn hóa — sp.yplx lặp/lạ không khớp option nào */}
            <select
              id="yplx"
              name="yplx"
              defaultValue={yplx ? String(yplx) : ''}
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
                  { key: 'yfCode', header: 'Mã', render: (r) => formatTextValue(r.yfCode) },
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => formatTextValue(r.yfmc) },
                  { key: 'py', header: 'Mã vần', render: (r) => formatTextValue(r.py) },
                  // dot-1878: yplx/zt quanh khoang trang khong thanh nhan la
                  // (dashboard inline chua qua yplxLabel da trim dot-1868).
                  { key: 'yplx', header: 'Loại', render: (r) => (drugCodeText(r.yplx) === '1' ? 'Thuốc tây' : drugCodeText(r.yplx) === '2' ? 'Thuốc đông y' : `Loại ${drugCodeText(r.yplx) || '—'}`) },
                  { key: 'zt', header: 'Hiệu lực', render: (r) => (drugCodeText(r.zt) === '1' ? '✓ Hiệu lực' : drugCodeText(r.zt) === '0' ? 'Ngừng dùng' : `Hiệu lực ${drugCodeText(r.zt) || '—'}`) },
                ]}
                rows={pageRows}
                emptyTitle="Không tìm thấy cách dùng thuốc"
                emptyDescription={q ? `Không có kết quả cho “${q}”. Thử từ khóa khác.` : yplxFilter ? 'Không có cách dùng thuộc loại thuốc đã chọn.' : 'Chưa có dữ liệu.'}
              />
              </div>
              <nav aria-label="Phân trang cách dùng thuốc" className="mt-4 flex items-center justify-between text-sm text-slate-700">
                <span>
                  Trang {formatNumber(safePage)} trên {formatNumber(totalPages)} — tổng {formatNumber(filtered.length)} cách dùng
                </span>
                <span className="flex gap-2">
                  {safePage > 1 ? (
                    <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${safePage - 1}${yplx ? `&yplx=${yplx}` : ''}`} className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100">
                      Trước
                    </Link>
                  ) : null}
                  {safePage < totalPages ? (
                    <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${safePage + 1}${yplx ? `&yplx=${yplx}` : ''}`} className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100">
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
