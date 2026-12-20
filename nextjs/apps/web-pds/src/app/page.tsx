import Link from 'next/link';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { filterDrugUsage, type YplxFilter } from '@/lib/drug-usage-dict';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';
import { BlockedPanel } from '@/components/BlockedPanel';
import { ParityPanel } from '@/components/ParityPanel';
import { Shell } from '@/components/Shell';
import { intParamOf } from '@/lib/int-param';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string; yplx?: string }>;
}

/**
 * Dashboard PDS — chỉ hiển thị số liệu THẬT đã verify:
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu dược — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE từng endpoint cần JWT (401 thật thì ghi 401).
 * - Mô-đun dược (nhập kho, mua thuốc, phát thuốc, tồn kho, kiểm kê, duyệt giá):
 *   KHÔNG có số liệu thật trong đợt 3 hạn chế (BLOCKED-JWT / BLOCKED-NO-API) nên chỉ
 *   liệt kê trạng thái + link tới trang shell. Home/Default .NET của PDS là dashboard
 *   thật (số liệu từ HomePageStatisticsApp: chờ xử lý, duyệt điều chỉnh giá...) —
 *   không copy số nào sang đây khi chưa mở khóa; chỉ giữ khung bảng cảnh báo.
 * - Luồng dược chuẩn Epic Willow / Cerner PharmNet: nhập thuốc → tồn kho →
 *   phát thuốc (kiểm tra dị ứng/liều) → kiểm kê → giá bán → cảnh báo hết hạn.
 * - Bảng cảnh báo thuốc + phát thuốc hôm nay (pattern Epic Willow / Cerner
 *   PharmNet): khung bảng cảnh báo hết hạn + hàng đợi phát thuốc, dữ liệu
 *   BLOCKED-NO-API / BLOCKED-JWT — không thuốc hay đơn thuốc giả.
 * - dot-1724: panel cảnh báo (cùng endpoint ExpiredDrugsQuery + cùng
 *   7 cột với trang Thuốc quá hạn) header yxq 'Hạn sử dụng', kcslStr
 *   'Số lượng tồn kho' đúng gốc ExpiredDrugsView (trước 'Hạn dùng'/'Tồn',
 *   đồng bộ dot-1711 ở trang Thuốc quá hạn). dot-1955: bảng cách dùng
 *   py 'Mã phiên âm' + yplx 'Loại thuốc' đúng colModel SysMedicineUsage/Index:54/55
 *   (trước 'Mã vần'/'Loại' cụt); placeholder trang chủ giữ nguyên chờ parent.
 */
export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const page = Math.max(1, intParamOf(sp.page, 1) || 1);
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

  const gated: { name: string; nguon: string; status: string; detail: string; unlock: string }[] = [
    {
      name: 'Tổ chức',
      nguon: 'Dữ liệu thật qua API',
      status: orgRes.status,
      detail: orgRes.status === 'rejected' ? friendlyErrorMessage(orgRes.reason, 'Không rõ lỗi') : `${orgRes.value.length} tổ chức`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Khoa / Phòng',
      nguon: 'Dữ liệu thật qua API',
      status: deptRes.status,
      detail: deptRes.status === 'rejected' ? friendlyErrorMessage(deptRes.reason, 'Không rõ lỗi') : `${deptRes.value.length} khoa`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Người dùng',
      nguon: 'Dữ liệu thật qua API',
      status: userRes.status,
      detail: userRes.status === 'rejected' ? friendlyErrorMessage(userRes.reason, 'Không rõ lỗi') : `${userRes.value.total} người dùng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Menu theo vai trò',
      nguon: 'Dữ liệu thật qua API',
      status: menuRes.status,
      detail: menuRes.status === 'rejected' ? friendlyErrorMessage(menuRes.reason, 'Không rõ lỗi') : `${menuRes.value.length} mục menu`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Ứng dụng đã đăng ký',
      nguon: 'Dữ liệu thật qua API',
      status: appsRes.status,
      detail: appsRes.status === 'rejected' ? friendlyErrorMessage(appsRes.reason, 'Không rõ lỗi') : `${appsRes.value.length} ứng dụng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  const pdsModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/nhap-kho', name: 'Nhập kho thuốc', desc: 'Phiếu nhập kho, nhập theo đơn mua, xác nhận nhập kho.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/mua-thuoc', name: 'Mua thuốc / Đặt hàng', desc: 'Kế hoạch mua, đơn đặt hàng, nhà cung cấp, trạng thái đơn.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/duyet-mua-thuoc', name: 'Duyệt chứng từ mua hàng', desc: 'Chứng từ mua chờ duyệt, duyệt/thu hồi duyệt/hủy bỏ theo trạng thái.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/phat-thuoc-ngoai-tru', name: 'Phát thuốc ngoại trú', desc: 'Đơn thuốc chờ phát, danh sách phát thuốc và chi tiết đơn — đọc thật qua Sett.API; ghi chờ quyết F-API-01.', status: 'DỮ LIỆU THẬT (đọc)' },
    { href: '/phat-thuoc-noi-tru', name: 'Phát thuốc nội trú', desc: 'Phát thuốc theo y lệnh nội trú, lĩnh thuốc khoa, trả thuốc.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/ton-kho', name: 'Tồn kho thuốc', desc: 'Tồn kho theo thuốc và dược, số lượng tồn, lô/hạn dùng.', status: 'DỮ LIỆU THẬT' },
    { href: '/kiem-ke', name: 'Kiểm kê kho', desc: 'Kiểm kê định kỳ, đối chiếu tồn thực tế với sổ sách.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/duyet-gia', name: 'Duyệt điều chỉnh giá', desc: 'Yêu cầu điều chỉnh giá bán, duyệt theo trạng thái.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/thuoc-qua-han', name: 'Thuốc quá hạn / sắp hết hạn', desc: 'Cảnh báo thuốc quá hạn và sắp hết hạn theo lô — cảnh báo cố định, không tự tắt.', status: 'DỮ LIỆU THẬT' },
    { href: '/bao-cao', name: 'Báo cáo dược', desc: 'Báo cáo tồn kho, sử dụng thuốc theo khoa, doanh thu dược.', status: 'DỮ LIỆU THẬT' },
    { href: '/he-thong', name: 'Quản trị hệ thống', desc: 'Người dùng hệ thống, vai trò, thông tin cá nhân.', status: 'DỮ LIỆU THẬT (danh bạ người dùng)' },
  ];

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Hệ thống dược</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — dữ liệu thật từ hệ thống gốc.
          Menu hiển thị theo vai trò của tài khoản đăng nhập.
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
            Các nguồn dữ liệu có phân quyền yêu cầu mã truy cập dịch vụ; trang chủ đã kết nối bằng mã truy cập dịch vụ, lỗi còn lại là lỗi kết nối thật tới hệ thống gốc. Các mô-đun dược bên dưới vì vậy
            chưa có dữ liệu thật — xem chi tiết ở từng trang.
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Cách dùng thuốc — dữ liệu thật (PDS dùng cách dùng thuốc khi phát thuốc ngoại trú)">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="Dạng bào chế — dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Thuốc đông y" subtitle="Cách dùng thuốc đông y — dữ liệu thật">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.filter((d) => d.yplx === '2').length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <section aria-label="Mô-đun dược" className="mb-6">
        <AppCard title="Mô-đun dược" subtitle="Luồng chuẩn: nhập thuốc → tồn kho → phát thuốc → kiểm kê → giá bán → cảnh báo. Dữ liệu/ghi thật qua API gốc; phát thuốc ngoại trú đọc thật qua Sett.API, ghi chờ quyết F-API-01.">
          <ul className="divide-y divide-slate-100">
            {pdsModules.map((m) => (
              <li key={m.href} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <Link prefetch={false} href={m.href} className="font-medium text-teal-800 underline hover:text-teal-900">
                    {m.name}
                  </Link>
                  <p className="text-sm text-slate-600">{m.desc}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${m.status.startsWith('DỮ LIỆU THẬT') ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-800'}`}>{m.status}</span>
              </li>
            ))}
          </ul>
        </AppCard>
      </section>

      <section aria-label="Bảng cảnh báo thuốc và phát thuốc hôm nay" className="mb-6">
        <AppCard title="Cảnh báo thuốc + phát thuốc hôm nay" subtitle="Cảnh báo hết hạn là cảnh báo cố định, không tự tắt được; phát thuốc theo trạng thái Chờ phát → Đang phát → Đã phát.">
          <ParityPanel config={{ 
            listEndpoint: '/api/DrugStockSearch/ExpiredDrugsQuery', paged: true,
            listParams: { gpyf: 0 },
            columns: [
              { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
              { key: 'gg', header: 'Quy cách' }, { key: 'ph', header: 'Số lô', align: 'center' },
              { key: 'yxq', header: 'Hạn sử dụng', align: 'center' }, { key: 'kcslStr', header: 'Số lượng tồn kho', align: 'center' },
              { key: 'sccj', header: 'Nhà sản xuất' },
            ],
            rowKey: 'ypdm', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true }],
            searchPlaceholder: 'Mã/tên thuốc',
            emptyTitle: 'Không có thuốc quá hạn / sắp hết hạn ở kho đã chọn',
            note: 'Thuốc quá hạn/sắp hết hạn theo lô thật (gốc) — cùng dữ liệu trang Thuốc quá hạn.',
          }} />
          <p className="mt-3 text-sm">
            <Link prefetch={false} href="/thuoc-qua-han" className="font-semibold text-teal-700 hover:underline">
              Mở trang Thuốc quá hạn / sắp hết hạn
            </Link>
          </p>
          <BlockedPanel
            kind="BLOCKED-JWT"
            title="Hàng đợi phát thuốc ngoại trú: đọc thật, ghi chờ quyết"
            endpoint="Hàng đợi phát thuốc ngoại trú từ hệ thống viện phí — đọc thật ở trang Phát thuốc ngoại trú; ghi chờ quyết F-API-01"
            unlock="Mở trang Phát thuốc ngoại trú để xem hàng chờ thật; ghi trạng thái phát chờ quyết F-API-01."
          />
        </AppCard>
      </section>

      <section aria-label="Trạng thái kết nối API" className="mb-6" data-testid="connection-status">
        <AppCard title="Trạng thái kết nối API (kiểm tra trực tiếp khi tải trang)" subtitle="Nguồn dữ liệu nào bị từ chối quyền là chặn thật — không giấu, không bịa số.">
          <div className="overflow-x-auto">
          <AppTable
            caption="Trạng thái kết nối các API BaseAPI"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'nguon', header: 'Điểm cuối API', render: (r) => r.nguon },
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
              placeholder="Tìm theo tên / mã / mã tra nhanh…"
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
                  { key: 'py', header: 'Mã phiên âm', render: (r) => r.py ?? '—' },
                  { key: 'yplx', header: 'Loại thuốc', render: (r) => (r.yplx === '1' ? 'Thuốc tây' : r.yplx === '2' ? 'Thuốc đông y' : `Loại ${r.yplx ?? '—'}`) },
                  { key: 'zt', header: 'Hiệu lực', render: (r) => (r.zt === '1' ? '✓ Hiệu lực' : r.zt === '0' ? 'Ngừng dùng' : `Hiệu lực ${r.zt ?? '—'}`) },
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
