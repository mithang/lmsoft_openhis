import Link from 'next/link';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { filterDrugUsage, normalizeYplxCode, paginate, parsePaginationParam, parseYplxFilter } from '@/lib/drug-usage-dict';
import { requireOperator } from '@/lib/require-operator';
import { BlockedPanel } from '@/components/BlockedPanel';
import { Shell } from '@/components/Shell';
import { displayText, firstNonBlank, normalizeNumericCode, reasonText, unambiguousQueryValue } from '@/lib/text-normalize';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[]; yplx?: string | string[] }>;
}

/**
 * Dashboard CIS — chỉ hiển thị số liệu THẬT đã verify:
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu khám — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE từng endpoint cần JWT (401 thật thì ghi 401).
 * - Mô-đun khám ngoại trú: dữ liệu thật qua workspace dot-148 (CIS.API Invoke
 *   → domain gốc) + ghi dot-149; trang chủ chỉ liệt kê trạng thái thật từng
 *   mô-đun + link (dot-161 gỡ nhãn BLOCKED cũ sai).
 *   Home/Default .NET của CIS là trang trống 17 dòng (chỉ có ảnh nền) — HARD-BAN,
 *   không copy gì sang đây; dashboard Next.js này là khung mới theo chuẩn
 *   Epic Ambulatory / Athenahealth, không bịa số khám.
 * - Luồng khám chuẩn Epic Ambulatory / Athenahealth: đăng ký → khám →
 *   chỉ định → thuốc → viện phí → ra viện; encounter 1 trang + sticky header
 *   bệnh nhân (dị ứng/thuốc đang dùng luôn thấy); alert lâm sàng cố định.
 * - Hàng đợi khám hôm nay: danh sách thật ở /hang-doi (dot-148), gọi số còn
 *   chặn token Sett.API (F-API-01); danh sách chờ khám qua Sett.API còn chặn
 *   JWT — không bệnh nhân hay đơn thuốc giả trên trang chủ.
 */
export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const qRaw = unambiguousQueryValue(sp.q);
  const q = (qRaw ?? '').trim();
  const pageRaw = unambiguousQueryValue(sp.page);
  // dot-1607: page thập phân/Infinity chuẩn hoá số nguyên (kẹp cuối ở paginate dưới).
  const page = parsePaginationParam(pageRaw, 1);
  // dot-1704 (residual dot-1696): q/page lặp mâu thuẫn (?q=a&q=b,
  // ?page=2&page=3) từng bỏ lọc/về trang 1 im lặng — người dùng tưởng
  // đang xem kết quả đã lọc. Cảnh báo như yplx lặp mâu thuẫn; lặp
  // giống hệt/đệm vẫn là một giá trị, không cảnh báo.
  const qConflict = Array.isArray(sp.q) && qRaw === undefined;
  const pageConflict = Array.isArray(sp.page) && pageRaw === undefined;
  const rowsPerPage = 10;
  const yplxRaw = unambiguousQueryValue(sp.yplx);
  const yplxFilter = parseYplxFilter(yplxRaw);
  // dot-1662: yplx lạ trên URL từng thành không lọc im lặng như
  // route drug-usage dot-1652 đã 400; trang chủ hiện cảnh báo rõ.
  // dot-1696: yplx lặp mâu thuẫn (?yplx=1&yplx=2) cũng là lọc không
  // xác định -> cảnh báo như yplx lạ, không lặng lẽ bỏ lọc.
  const yplxInvalid =
    ((yplxRaw ?? '').trim() !== '' && yplxFilter === '') ||
    (Array.isArray(sp.yplx) && yplxRaw === undefined);
  const yplx = yplxFilter === '' ? undefined : Number(yplxFilter);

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
  const filtered = drugs ? filterDrugUsage(drugs, q, yplxFilter) : null;
  // dot-1607: page vượt cuối kẹp về trang cuối — trước hiện 'Trang 999
  // trên 5' + bảng rỗng, link Trước lùi từng trang rỗng.
  const { pageRows, page: safePage, totalPages } = paginate(filtered ?? [], page, rowsPerPage);

  const gated: { name: string; endpoint: string; status: string; detail: string; unlock: string }[] = [
    {
      name: 'Tổ chức',
      endpoint: 'Dữ liệu thật qua API',
      status: orgRes.status,
      detail: orgRes.status === 'rejected' ? reasonText('Không rõ lỗi', orgRes.reason) : `${orgRes.value.length} tổ chức`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Khoa / Phòng',
      endpoint: 'Dữ liệu thật qua API',
      status: deptRes.status,
      detail: deptRes.status === 'rejected' ? reasonText('Không rõ lỗi', deptRes.reason) : `${deptRes.value.length} khoa`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Người dùng',
      endpoint: 'Dữ liệu thật qua API',
      status: userRes.status,
      detail: userRes.status === 'rejected' ? reasonText('Không rõ lỗi', userRes.reason) : `${userRes.value.total} người dùng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Menu theo vai trò',
      endpoint: 'Dữ liệu thật qua API',
      status: menuRes.status,
      detail: menuRes.status === 'rejected' ? reasonText('Không rõ lỗi', menuRes.reason) : `${menuRes.value.length} mục menu`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Ứng dụng đã đăng ký',
      endpoint: 'Dữ liệu thật qua API',
      status: appsRes.status,
      detail: appsRes.status === 'rejected' ? reasonText('Không rõ lỗi', appsRes.reason) : `${appsRes.value.length} ứng dụng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  const cisModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/dang-ky-kham', name: 'Đăng ký khám', desc: 'Tra cứu đăng ký khám thật theo số thẻ/số khám; đặt lịch/đăng ký mới chờ ghi.', status: 'Dữ liệu thật (chỉ đọc)' },
    { href: '/danh-sach-benh-nhan', name: 'Danh sách bệnh nhân', desc: 'Lượt khám thật qua khu làm việc; danh sách chờ từ hệ thống viện phí cần mã truy cập riêng.', status: 'Dữ liệu thật' },
    { href: '/kham-benh', name: 'Khám bệnh', desc: 'Bệnh án ngoại trú một trang: chẩn đoán, chỉ định, đơn thuốc; lưu bệnh án ký qua hệ thống viện phí.', status: 'Dữ liệu thật' },
    { href: '/don-thuoc', name: 'Đơn thuốc', desc: 'Đơn thuốc ngoại trú, kiểm tra dị ứng/liều trước khi kê.', status: 'Dữ liệu thật' },
    { href: '/chi-dinh', name: 'Chỉ định / Y lệnh', desc: 'Y lệnh, chỉ định xét nghiệm/CĐHA, phẫu thuật.', status: 'Dữ liệu thật' },
    { href: '/hang-doi', name: 'Hàng đợi / Gọi số', desc: 'Danh sách hàng đợi thật; gọi số qua hệ thống viện phí còn chờ quyết F-API-01.', status: 'Danh sách thật · gọi số chờ F-API-01' },
    { href: '/truyen-dich', name: 'Truyền dịch / Tiêm', desc: 'Truyền dịch ngoại trú, in nhãn chai; đồng bộ toa qua hệ thống viện phí.', status: 'Dữ liệu thật' },
    { href: '/nhap-vien', name: 'Nhập viện / Vào khu', desc: 'Danh sách nội trú thật, ghi xếp giường/chuyển khu; danh sách chờ nhập viện còn chờ mã truy cập hệ thống viện phí.', status: 'Dữ liệu thật' },
    { href: '/danh-sach-noi-tru', name: 'Danh sách nội trú', desc: 'Danh sách đi buồng thật; phí/trả thuốc/in ấn còn giới hạn thật trong trang.', status: 'Dữ liệu thật' },
    { href: '/bao-cao', name: 'Báo cáo khám chữa bệnh', desc: 'Báo cáo khám ngoại trú/nội trú theo khoảng ngày.', status: 'Dữ liệu thật' },
  ];

  return (
    <Shell userCode={firstNonBlank(operator.userCode, operator.userName)}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Khám chữa bệnh ngoại trú</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{displayText(firstNonBlank(operator.userName, operator.userCode))}</strong>
          {firstNonBlank(operator.userCode) ? ` (${firstNonBlank(operator.userCode)})` : ''} — dữ liệu thật từ hệ thống gốc.
          Menu hiển thị theo vai trò của tài khoản đăng nhập.
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
            Các nguồn dữ liệu có phân quyền yêu cầu mã truy cập dịch vụ; trang chủ đã kết nối bằng mã truy cập dịch vụ, lỗi còn lại là lỗi kết nối thật tới hệ thống gốc. Các mô-đun khám bên dưới vì vậy
            chưa có dữ liệu thật — xem chi tiết ở từng trang.
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_*]:min-w-0 [&_p]:break-words">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Cách dùng thuốc — dữ liệu thật (CIS dùng cách dùng thuốc khi kê đơn ngoại trú)">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="Dạng bào chế — dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Thuốc đông y" subtitle="Cách dùng thuốc đông y — dữ liệu thật">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.filter((d) => normalizeNumericCode(d.yplx) === '2').length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <section aria-label="Mô-đun khám chữa bệnh" className="mb-6">
        <AppCard title="Mô-đun khám chữa bệnh" subtitle="Luồng chuẩn: đăng ký → khám → chỉ định → thuốc → viện phí → ra viện. Dữ liệu thật qua khu làm việc ghi — bấm vào từng mô-đun để làm việc.">
          <ul className="divide-y divide-slate-100">
            {cisModules.map((m) => (
              <li key={m.href} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <Link prefetch={false} href={m.href} className="font-medium text-teal-800 underline hover:text-teal-900">
                    {m.name}
                  </Link>
                  <p className="text-sm text-slate-600">{m.desc}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${m.status.startsWith('BLOCKED') ? 'bg-red-100 text-red-800' : 'bg-teal-100 text-teal-800'}`}>{m.status}</span>
              </li>
            ))}
          </ul>
        </AppCard>
      </section>

      <section aria-label="Hàng đợi khám và cảnh báo dị ứng hôm nay" className="mb-6">
        <AppCard title="Hàng đợi khám + cảnh báo dị ứng hôm nay" subtitle="Hàng đợi theo trạng thái Chờ khám → Đang khám → Xong; dị ứng là cảnh báo cố định, không tự tắt được.">
          <p className="text-sm text-slate-600">
            Danh sách hàng đợi khám là dữ liệu thật ở trang{' '}
            <Link prefetch={false} href="/hang-doi" className="font-medium text-teal-800 underline hover:text-teal-900">
              Hàng đợi / Gọi số
            </Link>{' '}
            chỉ nút gọi số còn chờ mã truy cập hệ thống viện phí (quyết F-API-01). Cảnh báo dị ứng
            thật ở trang Dị ứng thuốc — trang chủ không hiển thị bệnh nhân hay đơn thuốc giả.
          </p>
          <BlockedPanel
            kind="BLOCKED-JWT"
            title="Chưa tải được danh sách chờ khám qua hệ thống viện phí"
            endpoint="Danh sách chờ khám từ hệ thống viện phí gốc (cần mã truy cập riêng)"
            unlock="Cần quyết F-API-01 về mã truy cập hệ thống viện phí, đang chờ người dùng quyết."
          />
        </AppCard>
      </section>

      <section aria-label="Trạng thái kết nối API" className="mb-6" data-testid="connection-status">
        <AppCard title="Trạng thái kết nối API (kiểm tra trực tiếp khi tải trang)" subtitle="Nguồn dữ liệu nào bị từ chối quyền là chặn thật — không giấu, không bịa số.">
          <div className="overflow-x-auto">
          <AppTable
            caption="Trạng thái kết nối các nguồn dữ liệu gốc"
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
              aria-label="Tìm kiếm cách dùng thuốc"
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Tìm theo tên / mã / mã tra nhanh..."
              className="min-h-[44px] flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
            <label className="sr-only" htmlFor="yplx">
              Loại thuốc
            </label>
            <select
              aria-label="Loại thuốc"
              id="yplx"
              name="yplx"
              defaultValue={yplxFilter}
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
          {/* dot-1727 (verify dot-1704 §3): khi danh sách lỗi tải
              (filtered=null) câu "danh sách dưới đây chưa lọc/đang
              hiển thị trang đầu" là sai — dưới là ErrorState; đổi
              chữ theo trạng thái tải thật, vẫn cảnh báo param. */}
          {yplxInvalid ? (
            <p role="alert" className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Tham số loại thuốc không hợp lệ — chỉ nhận thuốc tây hoặc thuốc đông y;{' '}
              {filtered
                ? 'danh sách dưới đây chưa lọc theo loại.'
                : 'danh sách chưa tải được nên chưa áp dụng lọc theo loại.'}
            </p>
          ) : null}
          {qConflict || pageConflict ? (
            <p role="alert" className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Tham số {qConflict && pageConflict ? 'tìm kiếm và phân trang' : qConflict ? 'tìm kiếm' : 'phân trang'} bị lặp với giá trị khác nhau
              {' — '}
              {filtered ? (
                <>
                  {qConflict ? 'danh sách dưới đây chưa lọc theo từ khóa' : ''}
                  {qConflict && pageConflict ? ' và ' : ''}
                  {pageConflict ? 'đang hiển thị trang đầu' : ''}
                </>
              ) : (
                'danh sách chưa tải được nên chưa áp dụng tìm kiếm/phân trang'
              )}
              . Hãy tìm kiếm lại để lọc đúng.
            </p>
          ) : null}
          {filtered ? (
            <>
              <div className="overflow-x-auto">
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  { key: 'yfCode', header: 'Mã', render: (r) => displayText(normalizeYplxCode(r.yfCode)) },
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => displayText(normalizeYplxCode(r.yfmc)) },
                  { key: 'py', header: 'Mã vần', render: (r) => displayText(normalizeYplxCode(r.py)) },
                  { key: 'yplx', header: 'Loại', render: (r) => { const c = normalizeYplxCode(r.yplx); const n = normalizeNumericCode(c); return n === '1' ? 'Thuốc tây' : n === '2' ? 'Thuốc đông y' : c ? `Loại ${c}` : '—'; } },
                  { key: 'zt', header: 'Hiệu lực', render: (r) => { const c = normalizeYplxCode(r.zt); const n = normalizeNumericCode(c); return n === '1' ? '✓ Hiệu lực' : n === '0' ? 'Ngừng dùng' : c ? `Hiệu lực ${c}` : '—'; } },
                ]}
                rows={pageRows}
                emptyTitle="Không tìm thấy cách dùng thuốc"
                emptyDescription={q ? `Không có kết quả cho “${q}”. Thử từ khóa khác.` : 'Chưa có dữ liệu.'}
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
            <ErrorState title="Không tải được danh sách cách dùng thuốc" description="Hệ thống gốc không trả dữ liệu. Thử tải lại trang." />
          )}
        </AppCard>
      </section>
    </Shell>
  );
}
