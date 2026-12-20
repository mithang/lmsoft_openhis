import Link from 'next/link';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { intParamOf } from '@/lib/int-param';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string; yplx?: string }>;
}

/**
 * Dashboard MRMS — chỉ hiển thị số liệu THẬT đã verify:
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu hồ sơ — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE từng endpoint cần JWT (401 thật thì ghi 401).
 * - Mô-đun hồ sơ (trang đầu, ký nhận, danh mục, báo cáo): đã nối dữ liệu
 *   thật qua MRMS.API (dot-153 parity); chỉ mẫu in Report Server + xuất gốc
 *   HARD-BAN còn chặn (lib/blocked). Không copy số liệu demo Home/Default.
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

  const qcModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/trang-dau-benh-an', name: 'Trang đầu bệnh án', desc: 'Lưu trữ hồ sơ: danh sách trang đầu, thông tin bệnh nhân, chẩn đoán, phẫu thuật, phí — lưu trữ / hủy lưu trữ.', status: 'DỮ LIỆU THẬT' },
    { href: '/nhan-ho-so', name: 'Ký nhận bệnh án', desc: 'Mượn / trả hồ sơ: danh sách chờ ký nhận, cây văn bản, xem trước, khóa / mở khóa bệnh án.', status: 'DỮ LIỆU THẬT' },
    { href: '/trang-dau-benh-an/tra-cuu-xuat-vien', name: 'Tra cứu BN xuất viện', desc: 'Danh sách bệnh nhân đã xuất viện theo EMR (trang đầu bệnh án EMR).', status: 'DỮ LIỆU THẬT' },
    { href: '/danh-muc/khoa', name: 'Danh mục khoa', desc: 'Danh mục khoa lưu trữ thật, thêm/sửa/xóa qua API gốc.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/danh-muc/phi', name: 'Danh mục phí', desc: 'Danh mục phí trang đầu thật, thêm/sửa/xóa qua API gốc.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/bao-cao/noi-tru', name: 'Báo cáo nội trú', desc: 'Thống kê nằm viện, chuyển viện theo khoa / khu vực, sắp xếp, tóm tắt bệnh án.', status: 'DỮ LIỆU THẬT' },
    { href: '/bao-cao/tu-vong', name: 'Sổ đăng ký tử vong', desc: 'Thống kê tử vong từ dữ liệu gốc (mẫu in gốc chưa có).', status: 'DỮ LIỆU THẬT' },
    { href: '/bao-cao/lich-su-benh-nhan', name: 'Lịch sử bệnh nhân', desc: 'Lịch sử nội trú / ngoại trú / phẫu thuật của bệnh nhân.', status: 'DỮ LIỆU THẬT' },
    { href: '/he-thong/nguoi-dung', name: 'Người dùng', desc: 'Người dùng hệ thống, vai trò, thông tin cá nhân (trang tương đương trên cổng SSO).', status: 'DỮ LIỆU THẬT' },
  ];

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Quản lý hồ sơ bệnh án</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — dữ liệu thật từ hệ thống gốc.
          Menu hiển thị theo vai trò của tài khoản đăng nhập.
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
            Các nguồn dữ liệu có phân quyền yêu cầu mã truy cập dịch vụ; trang chủ đã kết nối bằng mã truy cập dịch vụ, lỗi còn lại là lỗi kết nối thật tới hệ thống gốc. Chỉ các nguồn liệt kê là chưa kết nối được ở lần tải này — mô-đun hồ sơ khác vẫn xem trạng thái thật ở từng trang.
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Cách dùng thuốc — dữ liệu thật, không phải số liệu hồ sơ">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="Dạng bào chế — dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Thuốc đông y" subtitle="Cách dùng thuốc đông y — dữ liệu thật">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.filter((d) => d.yplx === '2').length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <section aria-label="Mô-đun quản lý hồ sơ" className="mb-6">
        <AppCard title="Mô-đun quản lý hồ sơ" subtitle="Luồng chuẩn: lưu trữ trang đầu → ký nhận / mượn-trả → số hóa / xem trước → danh mục → báo cáo thống kê. Dữ liệu thật qua API gốc; chỉ mẫu in gốc + xuất gốc còn chặn (xem trang tương ứng).">
          <ul className="divide-y divide-slate-100">
            {qcModules.map((m) => (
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

      <section aria-label="Trạng thái kết nối API" className="mb-6" data-testid="connection-status">
        <AppCard title="Trạng thái kết nối API (kiểm tra trực tiếp khi tải trang)" subtitle="Nguồn dữ liệu nào bị từ chối quyền là chặn thật — không giấu, không bịa số.">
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
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  { key: 'yfCode', header: 'Mã', render: (r) => r.yfCode },
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => r.yfmc },
                  { key: 'py', header: 'Mã vần', render: (r) => r.py ?? '—' },
                  { key: 'yplx', header: 'Loại', render: (r) => (r.yplx === '1' ? 'Thuốc tây' : r.yplx === '2' ? 'Thuốc đông y' : `Loại ${r.yplx ?? '—'}`) },
                  { key: 'zt', header: 'Hiệu lực', render: (r) => (r.zt === '1' ? '✓ Hiệu lực' : r.zt === '0' ? 'Ngừng dùng' : `Hiệu lực ${r.zt ?? '—'}`) },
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
