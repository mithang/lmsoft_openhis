import Link from 'next/link';
import { AppAlert, AppTable } from '@his-next/ui-web';
import { formatNumber } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

/**
 * Trang chủ Base HOSP (Home/Default .NET) — trang tổng quan quản trị bệnh viện.
 * Pattern admin console SaaS healthcare chuẩn (Epic/Cerner admin): tổng quan
 * trạng thái hệ thống + điều hướng theo luồng quản trị
 * (tổ chức → khoa/phòng → nhân viên → vai trò/quyền → danh mục dùng chung)
 * + dữ liệu tham chiếu thật.
 *
 * Chỉ hiển thị dữ liệu THẬT đã verify:
 * - Biểu đồ số lượng người khám 12 tháng (Home/GetVisitNum): BLOCKED-NO-API
 *   (ICommonDmnService.GetVisitNum, Base HOSP 5233) — KHÔNG vẽ biểu đồ với số
 *   bịa; hiển thị panel chặn thật. Bản .NET vẽ 12 tháng, đệm 0 khi thiếu.
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu Base HOSP — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE 5 endpoint cần JWT (401 thật thì ghi 401).
 * - Menu: bản .NET là menu ĐỘNG theo vai trò (GetMenuListByTopOrg, Base DB,
 *   53 zt=1, 44 nodes) — BFF chưa lấy được (BLOCKED-JWT); sidebar portal mới
 *   là nhóm điều hướng tĩnh theo inventory, KHÔNG giả vờ là menu theo vai trò.
 * - TUYỆT ĐỐI không gọi Home/GetNewFieldUniqueValue (HARD-BAN: ghi DB Sett)
 *   và không gọi YibaoUploadApi (HARD-BAN: gọi API BHYT ngoài).
 * - Deferred từ LOOP-1000 (không tự sửa logic .NET): K10-03 lưới tổ chức
 *   0 dòng (chờ quyết BA/PM), K10-06 thiếu xt_sffl (vendor DDL).
 */
const MENU_GROUPS: { name: string; items: { href: string; label: string }[] }[] = [
  {
    name: 'Tổ chức',
    items: [
      { href: '/to-chuc', label: 'Quản lý tổ chức' },
      { href: '/to-chuc/khoa-phong', label: 'Khoa / Phòng' },
      { href: '/to-chuc/nhan-vien', label: 'Nhân viên' },
      { href: '/to-chuc/vai-tro', label: 'Vai trò' },
      { href: '/to-chuc/nguoi-dung', label: 'Người dùng' },
    ],
  },
  {
    name: 'Dữ liệu cơ bản',
    items: [
      { href: '/du-lieu-co-ban/chan-doan', label: 'Chẩn đoán' },
      { href: '/du-lieu-co-ban/cach-dung-thuoc', label: 'Cách dùng thuốc' },
      { href: '/du-lieu-co-ban/dang-bao-che', label: 'Dạng bào chế thuốc' },
      { href: '/du-lieu-co-ban/don-vi-thuoc', label: 'Đơn vị thuốc' },
      { href: '/du-lieu-co-ban/thuoc', label: 'Thuốc (danh mục)' },
      { href: '/du-lieu-co-ban/khoa-duoc', label: 'Khoa dược' },
    ],
  },
  {
    name: 'Thanh toán & phục hồi',
    items: [
      { href: '/thanh-toan/phan-loai-phi', label: 'Phân loại phí (cây)' },
      { href: '/thanh-toan/hang-muc-phi', label: 'Hạng mục phí' },
      { href: '/thanh-toan/khu-phong', label: 'Khu / Buồng bệnh' },
      { href: '/thanh-toan/giuong-benh', label: 'Giường bệnh' },
      { href: '/phuc-hoi/phan-loai-phi', label: 'Phân loại phí phục hồi' },
      { href: '/san-pham/loai-san-pham', label: 'Loại sản phẩm' },
    ],
  },
];

export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const rowsPerPage = 10;

  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, appsRes] = await Promise.allSettled([
    getMediUsageList(),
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
    { name: 'Tổ chức', endpoint: 'POST api/organize/OrgList', status: orgRes.status, detail: orgRes.status === 'rejected' ? String(orgRes.reason) : `${orgRes.value.length} tổ chức`, unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.' },
    { name: 'Khoa / Phòng', endpoint: 'POST api/organize/GetsysDepartList', status: deptRes.status, detail: deptRes.status === 'rejected' ? String(deptRes.reason) : `${deptRes.value.length} khoa`, unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.' },
    { name: 'Người dùng', endpoint: 'POST api/sysuser/GetSysUserPage', status: userRes.status, detail: userRes.status === 'rejected' ? String(userRes.reason) : `${userRes.value.total} người dùng`, unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.' },
    { name: 'Menu theo vai trò', endpoint: 'POST api/system/GetMenuList', status: menuRes.status, detail: menuRes.status === 'rejected' ? String(menuRes.reason) : `${menuRes.value.length} node`, unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.' },
    { name: 'Ứng dụng đã đăng ký', endpoint: 'POST api/system/GetRegAppList', status: appsRes.status, detail: appsRes.status === 'rejected' ? String(appsRes.reason) : `${appsRes.value.length} ứng dụng`, unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.' },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Trang chủ — Quản trị bệnh viện</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — portal quản trị bệnh viện (Base HOSP, AppId newtouch.base.web).
          Luồng quản trị: tổ chức → khoa/phòng → nhân viên → vai trò/quyền → danh mục dùng chung.
          Menu bản .NET là menu động theo vai trò (GetMenuListByTopOrg, Base DB); portal mới chưa lấy được menu động
          (BLOCKED-JWT) nên sidebar là nhóm điều hướng tĩnh theo inventory — không giả vờ lọc theo vai trò.
          Menu theo vai trò lấy qua `BuildLoginStatusOpr` + `GetMenuList` bằng JWT dịch vụ His.NextJS (dot-160).
        </p>
      </header>

      {blockedCount > 0 ? (
      <div data-testid="jwt-blocked-banner">
        <AppAlert tone="danger" title={`Chưa kết nối được dữ liệu có phân quyền — ${blockedCount}/5 endpoint chưa kết nối được`}>
          <p>
            Các danh sách tổ chức, khoa, người dùng, menu theo vai trò và ứng dụng đã đăng ký đều cần JWT BaseAPI.
            Trang chủ đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); lỗi còn lại là lỗi kết nối/backend thật — xem chi tiết từng endpoint bên dưới.
          </p>
        </AppAlert>
      </div>
      ) : null}

      <section aria-label="Biểu đồ số lượng người khám" className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Số lượng người khám (ngoại trú / nội trú, 12 tháng)</h2>
        <BlockedPanel
          kind="BLOCKED-NO-API"
          title="Chưa vẽ được biểu đồ — dữ liệu chưa kết nối"
          endpoint="Home/GetVisitNum → ICommonDmnService.GetVisitNum (Base HOSP 5233)"
          unlock="Dữ liệu nằm trong DB qua domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ biểu đồ này ở bản .NET."
        >
          <p className="mt-2 text-sm text-slate-600">
            Bản .NET vẽ biểu đồ đường 12 tháng (đệm 0 khi tháng thiếu số liệu). Portal mới không vẽ biểu đồ với số bịa —
            khi mở khóa sẽ vẽ đúng 12 tháng từ dữ liệu thật.
          </p>
        </BlockedPanel>
      </section>

      <section aria-label="Luồng quản trị" className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Luồng quản trị bệnh viện</h2>
        <p className="mt-1 text-sm text-slate-600">
          Thứ tự làm việc chuẩn của quản trị nền tảng: mở tổ chức, thêm khoa/phòng, thêm nhân viên,
          gán vai trò và phân quyền, rồi mới dùng các danh mục dùng chung (thuốc, phí, giường...).
          Hai mục deferred từ LOOP-1000 vẫn giữ nguyên trạng thái, không tự sửa logic .NET:
          K10-03 lưới tổ chức 0 dòng (chờ quyết BA/PM) và K10-06 thiếu bảng xt_sffl (vendor DDL).
        </p>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
          {MENU_GROUPS.map((g) => (
            <div key={g.name} className="min-w-0 rounded-md border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-900">{g.name}</h3>
              <ul className="mt-2 flex flex-col gap-1">
                {g.items.map((it) => (
                  <li key={it.href} className="min-w-0">
                    <Link href={it.href} className="break-words text-sm text-teal-800 underline hover:text-teal-900">
                      {it.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Đủ 59 trang theo inventory: <Link href="/to-chuc" className="text-teal-800 underline">tổ chức</Link>,{' '}
          <Link href="/tu-dien" className="text-teal-800 underline">từ điển</Link>,{' '}
          <Link href="/du-lieu-co-ban/thuoc" className="text-teal-800 underline">danh mục thuốc</Link>,{' '}
          <Link href="/thanh-toan/hang-muc-phi" className="text-teal-800 underline">thanh toán</Link>,{' '}
          <Link href="/phuc-hoi/hang-muc-phi" className="text-teal-800 underline">phục hồi</Link>,{' '}
          <Link href="/san-pham/loai-san-pham" className="text-teal-800 underline">sản phẩm</Link> và{' '}
          <Link href="/he-thong/cau-hinh-toan-cuc" className="text-teal-800 underline">hệ thống</Link>.
        </p>
      </section>

      <section aria-label="Trạng thái kết nối" className="mt-6" data-testid="connection-status">
        <h2 className="text-lg font-semibold text-slate-900">Trạng thái kết nối (probe live)</h2>
        <p className="mt-1 text-sm text-slate-600">
          {blockedCount === 0
            ? 'Tất cả 5 endpoint đã kết nối được.'
            : `${blockedCount}/5 endpoint chưa kết nối được — xem lỗi chi tiết từng endpoint. Chi tiết đầy đủ ở BFF GET /api/connection-status.`}
        </p>
        <div className="mt-3 overflow-x-auto">
          <AppTable
            caption="Kết quả probe endpoint BaseAPI"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Endpoint', render: (r) => r.endpoint },
              { key: 'status', header: 'Trạng thái', render: (r) => r.status },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated.map((g) => ({
              name: g.name,
              endpoint: g.endpoint,
              status: g.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — xem lỗi chi tiết',
              detail: g.detail,
            }))}
            emptyTitle="Không có kết quả probe"
          />
        </div>
      </section>

      <section aria-label="Dữ liệu tham chiếu thật" className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Dữ liệu tham chiếu thật — cách dùng thuốc</h2>
        <p className="mt-1 text-sm text-slate-600">
          Lấy từ BaseAPI <code>POST api/system/GetMediUsageList</code> (AllowAnonymous). Đây là dữ liệu tham chiếu chứng minh
          BFF → BaseAPI còn sống — <strong>không phải</strong> số liệu quản trị của Base HOSP.
          {formulations ? ` Có ${formatNumber(formulations.length)} dạng bào chế liên hệ cách dùng.` : ' Dạng bào chế chưa tải được.'}
        </p>
        {drugs === null ? (
          <div className="mt-3">
            <AppAlert tone="danger" title="Chưa tải được cách dùng thuốc">
              {drugRes.status === 'rejected' ? String(drugRes.reason) : 'Không rõ lỗi'}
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
                placeholder="Tìm theo tên / mã / mã vần..."
                className="min-h-[44px] min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
              />
              <button type="submit" className="inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
                Tìm kiếm
              </button>
            </form>
            <div className="mt-3 overflow-x-auto">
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
                  <Link href={`/?q=${encodeURIComponent(q)}&page=${page - 1}`} className="text-teal-800 underline">
                    Trang trước
                  </Link>
                </>
              ) : null}
              {page < totalPages ? (
                <>
                  {' '}
                  <Link href={`/?q=${encodeURIComponent(q)}&page=${page + 1}`} className="text-teal-800 underline">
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
