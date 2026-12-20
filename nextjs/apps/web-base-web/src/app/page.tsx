import Link from 'next/link';
import { AppAlert, AppTable } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { VisitNumChart } from '@/components/VisitNumChart';
import { fetchVisitNum } from '@/lib/visit-num';
import { intParamOf } from '@/lib/int-param';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

/**
 * Trang chủ Base Web (Home/Default .NET) — trang tổng quan quản trị dữ liệu cơ sở.
 * Pattern admin console SaaS healthcare chuẩn: tổng quan trạng thái hệ thống +
 * điều hướng theo nhóm danh mục + dữ liệu tham chiếu thật.
 *
 * Chỉ hiển thị dữ liệu THẬT đã verify:
 * - Biểu đồ số lượng người khám 12 tháng (Home/GetVisitNum): dữ liệu thật
 *   qua HOSP.API Home_GetVisitNum (dot-161), đệm 0 tháng thiếu như gốc;
 *   API lỗi thì alert lỗi thật, không vẽ số bịa.
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu Base Web — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE 5 endpoint cần JWT (401 thật thì ghi 401).
 * - Menu: STATIC 3 nhóm hardcode như bản .NET (không lọc theo vai trò).
 * - TUYỆT ĐỐI không gọi Home/GetNewFieldUniqueValue (HARD-BAN: ghi DB Sett).
 */
const MENU_GROUPS: { name: string; items: { href: string; label: string }[] }[] = [
  {
    name: 'Quản trị hệ thống',
    items: [{ href: '/tu-dien', label: 'Quản lý từ điển' }],
  },
  {
    name: 'Tổ chức',
    items: [
      { href: '/co-so', label: 'Quản lý cơ sở' },
      { href: '/co-so/chi-tiet', label: 'Chi tiết cơ sở' },
      { href: '/co-so/ung-dung', label: 'Ứng dụng của cơ sở' },
    ],
  },
  {
    name: 'Dữ liệu cơ bản',
    items: [
      { href: '/du-lieu-co-ban/don-vi-thuoc', label: 'Đơn vị thuốc' },
      { href: '/du-lieu-co-ban/dang-bao-che', label: 'Dạng bào chế thuốc' },
      { href: '/du-lieu-co-ban/cach-dung-thuoc', label: 'Cách dùng thuốc' },
      { href: '/du-lieu-co-ban/phan-loai-thuoc', label: 'Phân loại thuốc' },
      { href: '/du-lieu-co-ban/vi-tri', label: 'Vị trí hệ thống' },
      { href: '/du-lieu-co-ban/chan-doan', label: 'Chẩn đoán hệ thống' },
      { href: '/du-lieu-co-ban/quoc-tich', label: 'Quốc tịch hệ thống' },
      { href: '/du-lieu-co-ban/dan-toc', label: 'Dân tộc hệ thống' },
      { href: '/du-lieu-co-ban/phuong-thuc-nhap-xuat', label: 'Phương thức nhập/xuất thuốc' },
      { href: '/du-lieu-co-ban/chung-hau-dong-y', label: 'Chứng hậu Đông y' },
    ],
  },
];

export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const page = Math.max(1, intParamOf(sp.page, 1) || 1);
  const rowsPerPage = 10;

  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, appsRes, visitRes] = await Promise.allSettled([
    getMediUsageList(),
    getDrugFormulationUsageList(),
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(1, 1, undefined, operator),
    getMenuList(operator),
    getRegAppList(operator),
    fetchVisitNum(operator),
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
    { name: 'Tổ chức', endpoint: 'Hệ thống gốc', status: orgRes.status, detail: orgRes.status === 'rejected' ? friendlyErrorMessage(orgRes.reason, 'Không rõ lỗi') : `${orgRes.value.length} tổ chức`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Khoa / Phòng', endpoint: 'Hệ thống gốc', status: deptRes.status, detail: deptRes.status === 'rejected' ? friendlyErrorMessage(deptRes.reason, 'Không rõ lỗi') : `${deptRes.value.length} khoa`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Người dùng', endpoint: 'Hệ thống gốc', status: userRes.status, detail: userRes.status === 'rejected' ? friendlyErrorMessage(userRes.reason, 'Không rõ lỗi') : `${userRes.value.total} người dùng`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Menu theo vai trò', endpoint: 'Hệ thống gốc', status: menuRes.status, detail: menuRes.status === 'rejected' ? friendlyErrorMessage(menuRes.reason, 'Không rõ lỗi') : `${menuRes.value.length} mục menu`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Ứng dụng đã đăng ký', endpoint: 'Hệ thống gốc', status: appsRes.status, detail: appsRes.status === 'rejected' ? friendlyErrorMessage(appsRes.reason, 'Không rõ lỗi') : `${appsRes.value.length} ứng dụng`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Trang chủ — Quản trị dữ liệu cơ sở</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — cổng quản trị dữ liệu cơ sở.
          Menu bên trái gồm 3 nhóm chức năng, chưa lọc theo vai trò.
          Menu theo vai trò lấy từ hệ thống gốc.
        </p>
      </header>

      {blockedCount > 0 ? (
      <div data-testid="jwt-blocked-banner">
        <AppAlert tone="danger" title={`Chưa kết nối được dữ liệu có phân quyền — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
          <p>
            Các danh sách tổ chức, khoa, người dùng, menu theo vai trò và ứng dụng đã đăng ký đều cần mã truy cập dịch vụ.
            Trang chủ đã kết nối bằng mã truy cập dịch vụ; lỗi còn lại là lỗi kết nối thật tới hệ thống gốc — xem chi tiết từng nguồn bên dưới.
          </p>
        </AppAlert>
      </div>
      ) : null}

      <section aria-label="Biểu đồ số lượng người khám" className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Số lượng người khám (ngoại trú / nội trú, 12 tháng)</h2>
        <VisitNumChart
          data={visitRes.status === 'fulfilled' ? visitRes.value : null}
          error={visitRes.status === 'rejected' ? friendlyErrorMessage(visitRes.reason, 'Không rõ lỗi') : undefined}
        />
      </section>

      <section aria-label="Nhóm danh mục quản trị" className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Nhóm danh mục quản trị</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {MENU_GROUPS.map((g) => (
            <div key={g.name} className="rounded-md border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-900">{g.name}</h3>
              <ul className="mt-2 flex flex-col gap-1">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link prefetch={false} href={it.href} className="text-sm text-teal-800 underline hover:text-teal-900">
                      {it.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Chức năng bổ sung gồm 5 mục: <Link prefetch={false} href="/ung-dung" className="text-teal-800 underline">Ứng dụng hệ thống</Link>,{' '}
          <Link prefetch={false} href="/cau-hinh-toan-cuc" className="text-teal-800 underline">Cấu hình toàn cục</Link>,{' '}
          <Link prefetch={false} href="/phuc-hoi/phan-loai-phi" className="text-teal-800 underline">Phân loại phí phục hồi</Link>,{' '}
          <Link prefetch={false} href="/phuc-hoi/khoan-thu" className="text-teal-800 underline">Khoản thu phục hồi</Link> và{' '}
          <Link prefetch={false} href="/gioi-thieu" className="text-teal-800 underline">Giới thiệu nền tảng</Link>.
        </p>
      </section>

      <section aria-label="Trạng thái kết nối" className="mt-6" data-testid="connection-status">
        <h2 className="text-lg font-semibold text-slate-900">Trạng thái kết nối (kiểm tra trực tiếp)</h2>
        <p className="mt-1 text-sm text-slate-600">
          {blockedCount === 0
            ? 'Tất cả 5 nguồn dữ liệu đã kết nối được.'
            : `${blockedCount}/5 nguồn dữ liệu chưa kết nối được — xem lỗi chi tiết từng nguồn bên dưới.`}
        </p>
        <div className="mt-3">
          <AppTable
            caption="Kết quả kiểm tra kết nối hệ thống"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Nguồn dữ liệu', render: (r) => r.endpoint },
              { key: 'status', header: 'Trạng thái', render: (r) => r.status },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated.map((g) => ({
              name: g.name,
              endpoint: g.endpoint,
              status: g.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — xem lỗi chi tiết',
              detail: g.detail,
            }))}
            emptyTitle="Không có kết quả kiểm tra"
          />
        </div>
      </section>

      <section aria-label="Dữ liệu tham chiếu thật" className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Dữ liệu tham chiếu thật — cách dùng thuốc</h2>
        <p className="mt-1 text-sm text-slate-600">
          Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu chứng minh
          Kết nối tới hệ thống gốc còn hoạt động — <strong>không phải</strong> số liệu quản trị của Base Web.
          {formulations ? ` Có ${formatNumber(formulations.length)} dạng bào chế liên hệ cách dùng.` : ' Dạng bào chế chưa tải được.'}
        </p>
        {drugs === null ? (
          <div className="mt-3">
            <AppAlert tone="danger" title="Chưa tải được cách dùng thuốc">
              {drugRes.status === 'rejected' ? friendlyErrorMessage(drugRes.reason, 'Không rõ lỗi') : 'Không rõ lỗi'}
            </AppAlert>
          </div>
        ) : (
          <>
            <form method="get" className="mt-3 flex flex-wrap gap-2" role="search">
              <label className="sr-only" htmlFor="q">
                Tìm cách dùng thuốc
              </label>
              <input
                id="q"
                name="q"
                defaultValue={q}
                placeholder="Tìm theo tên / mã / mã vần…"
                className="min-h-[44px] flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
              />
              <button type="submit" className="inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
                Tìm kiếm
              </button>
            </form>
            <div className="mt-3">
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => r.yfmc ?? '' },
                  { key: 'yfCode', header: 'Mã', render: (r) => r.yfCode ?? '' },
                  { key: 'py', header: 'Mã vần', render: (r) => r.py ?? '' },
                ]}
                rows={pageRows.map((r) => ({ yfmc: r.yfmc, yfCode: r.yfCode, py: r.py }))}
                emptyTitle={q ? 'Không tìm thấy cách dùng thuốc nào' : 'Chưa có cách dùng thuốc'}
              />
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Trang {formatNumber(page)}/{formatNumber(totalPages)} — tổng {formatNumber(filtered?.length ?? 0)} mục.
              {page > 1 ? (
                <>
                  {' '}
                  <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${page - 1}`} className="text-teal-800 underline">
                    Trang trước
                  </Link>
                </>
              ) : null}
              {page < totalPages ? (
                <>
                  {' '}
                  <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${page + 1}`} className="text-teal-800 underline">
                    Trang sau
                  </Link>
                </>
              ) : null}
            </p>
          </>
        )}
      </section>
    </Shell>
  );
}
