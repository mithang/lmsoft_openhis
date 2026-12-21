import Link from 'next/link';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { drugUsagePyText, drugUsageYplxCellText, drugUsageZtCellText, filterDrugUsage, type YplxFilter } from '@/lib/drug-usage-dict';
import { requireOperator } from '@/lib/require-operator';
import { cookies } from 'next/headers';
import { SSO_COOKIE } from '@/lib/cookies';
import { asArray, callParity, normalizeGrid } from '@/lib/or-api';
import { Shell } from '@/components/Shell';
import { clampListPage, dateTimeCellText, operatorGreetingText, plainCellText, operatorShellText } from '@/lib/or-lookup';
import { catalogNameLabel, parseRoomList } from '@/lib/or-catalog-options';
import { hospitalToday } from '@/lib/or-date-defaults';
import { intParamOf } from '@/lib/int-param';

export const dynamic = 'force-dynamic';

interface PageProps {
  // dot-1946: query trùng (?q=a&q=b) Next trả string[] như trang
  // /login đã khai — khai string trần là nói dối type ở runtime.
  searchParams: Promise<{ q?: string | string[]; page?: string | string[]; yplx?: string | string[] }>;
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
  const rawSp = await searchParams;
  // dot-1946: bản sao sót xử lý query trùng của trang /login
  // (sp.next string[] lấy [0]) — dashboard khai q/page/yplx string
  // trần nên ?q=a&q=b / ?yplx=1&yplx=2 làm (sp.q ?? '').trim() ném
  // TypeError 500 cả trang, ?page=2&page=3 qua Number(array)=NaN rơi
  // về trang 1. Lấy giá trị đầu như searchParams.get ở BFF/login,
  // trim/yplx 1-2/page clamp phía dưới giữ nguyên.
  const firstParam = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const sp = { q: firstParam(rawSp.q), page: firstParam(rawSp.page), yplx: firstParam(rawSp.yplx) };
  const q = (sp.q ?? '').trim();
  const page = Math.max(1, intParamOf(sp.page, 1) || 1);
  const rowsPerPage = 10;
  // dot-1802: bản sao sót route dot-1797 — yplx=' 1 ' qua so khớp trần
  // thành undefined bỏ lọc thuốc dashboard; trim trước khi nhận 1/2.
  const rawYplx = (sp.yplx ?? '').trim();
  const yplx = rawYplx === '1' || rawYplx === '2' ? Number(rawYplx) : undefined;

  // dot-162: tóm tắt lịch mổ thật — ORPatList hôm nay + OpArrangement
  // GetGridList, cookie SSO như BFF parity, normalizeGrid cho grid sắp xếp.
  // dot-327: lịch mổ không phụ thuộc đợt danh mục — một đợt song song duy nhất.
  // dot-2044: hôm nay theo lịch bệnh viện ICT — getter local trên
  // server UTC tra ca mổ hôm qua lúc 00:00-06:59 ICT.
  const todayStr = hospitalToday();
  // dot-1867: token SSO đệm khoảng trắng chuyển tiếp trần sang
  // callParity -> cookie OR_... phía .NET tra trượt phiên, CreatorCode
  // không resolve đúng user thật; token toàn khoảng trắng truthy còn
  // gửi cookie rác. Bản sao sót trim validateSsoToken dot-1845 (chỉ
  // adopt mới trim, đường parity/dashboard chưa) -> trim, trắng = vắng.
  const ssoToken = (await cookies()).get(SSO_COOKIE)?.value?.trim() || undefined;
  const parityOperator = {
    // dot-1750: trim-pick như BFF parity.
    organizeId: operator.organizeId?.trim() || operator.topOrganizeId?.trim() || undefined,
    topOrganizeId: operator.topOrganizeId?.trim() || operator.organizeId?.trim() || undefined,
    // dot-1833: userCode đệm khoảng trắng lọt UserCode/rygh trần upstream.
    userCode: operator.userCode?.trim() || undefined,
  };
  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, roomRes, appsRes, patRes, arrangeRes] =
    await Promise.allSettled([
      getMediUsageList(undefined, yplx),
      getDrugFormulationUsageList(),
      getOrgList(operator),
      getDepartList(operator),
      getSysUserPage(1, 1, undefined, operator),
      getMenuList(operator),
      // dot-1574: oproom của GetGridList là OR_Room.Code -> tải danh mục
      // phòng gốc để join Name; lỗi tải -> null -> cột hiện mã gốc.
      callParity(parityOperator, '/api/Common/GetRoomlist', {}, ssoToken),
      getRegAppList(operator),
      callParity(parityOperator, '/api/ORPatient/ORPatList', { ksrq: todayStr, jsrq: todayStr, page: 1, rows: 20 }, ssoToken),
      callParity(parityOperator, '/api/OpArrangement/GetGridList', { page: 1, rows: 20, queryParams: { keyword: null, bq: null, room: null, sszt: null } }, ssoToken),
    ]);

  const drugs = drugRes.status === 'fulfilled' ? drugRes.value : null;
  const formulations = formRes.status === 'fulfilled' ? formRes.value : null;
  // Lọc yplx client-side (dot-47, #54): service gốc bỏ qua yplx khi không
  // kèm `code` nên GetMediUsageList trả đủ 43 dòng dù chọn tây/đông y —
  // đúng mẫu BFF dot-17/dot-39 đã dùng filterDrugUsage. Card "Thuốc đông y"
  // vẫn đếm trên toàn bộ `drugs` nên không đổi; dot-1845 đếm qua
  // filterDrugUsage thay vì d.yplx === '2' trần (bản sao sót trim
  // dot-1768/1797: yplx ' 2 ' hiện nhãn đông y + lọc được nhưng
  // card đếm thiếu).
  const yplxFilter: YplxFilter = yplx === undefined ? '' : (String(yplx) as YplxFilter);
  const filtered = drugs ? filterDrugUsage(drugs, q, yplxFilter) : null;
  const totalPages = filtered ? Math.max(1, Math.ceil(filtered.length / rowsPerPage)) : 1;
  // dot-1674: page URL vuot totalPages -> kep trang cuoi that thay vi
  // slice rong + "Khong tim thay" gia du tong > 0.
  const effectivePage = clampListPage(page, totalPages);
  const pageRows = filtered ? filtered.slice((effectivePage - 1) * rowsPerPage, effectivePage * rowsPerPage) : [];

  // dot-1961: detail lỗi cũ String(reason) hiện thô 'Error: fetch
  // failed'/''/'null' — bản sao sót friendlyErrorMessage mọi BFF/
  // client khác đã dùng; lỗi nghiệp vụ tiếng Việt giữ nguyên.
  const gated: { name: string; endpoint: string; status: string; detail: string; unlock: string }[] = [
    {
      name: 'Tổ chức',
      endpoint: 'Hệ thống gốc',
      status: orgRes.status,
      detail: orgRes.status === 'rejected' ? friendlyErrorMessage(orgRes.reason, 'Không rõ lỗi') : `${orgRes.value.length} tổ chức`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Khoa / Phòng',
      endpoint: 'Hệ thống gốc',
      status: deptRes.status,
      detail: deptRes.status === 'rejected' ? friendlyErrorMessage(deptRes.reason, 'Không rõ lỗi') : `${deptRes.value.length} khoa`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Người dùng',
      endpoint: 'Hệ thống gốc',
      status: userRes.status,
      detail: userRes.status === 'rejected' ? friendlyErrorMessage(userRes.reason, 'Không rõ lỗi') : `${userRes.value.total} người dùng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Menu theo vai trò',
      endpoint: 'Hệ thống gốc',
      status: menuRes.status,
      detail: menuRes.status === 'rejected' ? friendlyErrorMessage(menuRes.reason, 'Không rõ lỗi') : `${menuRes.value.length} mục menu`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
    {
      name: 'Ứng dụng đã đăng ký',
      endpoint: 'Hệ thống gốc',
      status: appsRes.status,
      detail: appsRes.status === 'rejected' ? friendlyErrorMessage(appsRes.reason, 'Không rõ lỗi') : `${appsRes.value.length} ứng dụng`,
      unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.',
    },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  // dot-2179: asArray/normalizeGrid fail-closed (payload lệch spec ném
  // lỗi thay lọc lặng/tổng giả) — bắt tại đây để hiện ErrorState như
  // lỗi tải, không 500 cả dashboard cũng không hiện 0 giả.
  let todayPats: Record<string, unknown>[] | null = null;
  let todayPatsError: unknown = patRes.status === 'rejected' ? patRes.reason : null;
  if (patRes.status === 'fulfilled') {
    try { todayPats = asArray(patRes.value); } catch (e) { todayPatsError = e; }
  }
  let arrangeGrid: ReturnType<typeof normalizeGrid<Record<string, unknown>>> | null = null;
  let arrangeError: unknown = arrangeRes.status === 'rejected' ? arrangeRes.reason : null;
  if (arrangeRes.status === 'fulfilled') {
    try { arrangeGrid = normalizeGrid(arrangeRes.value); } catch (e) { arrangeError = e; }
  }
  const roomOptions = roomRes.status === 'fulfilled' ? parseRoomList(roomRes.value) : null;

  const orModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/lich-mo', name: 'Đơn xin mổ / Lịch mổ', desc: 'Đơn xin mổ của bệnh nhân nội trú, danh sách chờ mổ theo khoa và phẫu thuật viên.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/sap-xep', name: 'Sắp xếp ca mổ', desc: 'Xếp phòng mổ, ekip, gây mê và giờ mổ cho từng đơn đã duyệt — theo dõi trạng thái ca mổ theo thời gian thực.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/ca-mo', name: 'Quản lý ca mổ', desc: 'Danh mục phẫu thuật (tên, mã, phân loại) dùng cho đơn xin mổ và sắp xếp.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/ca-mo/dang-ky-sau-mo', name: 'Đăng ký sau mổ', desc: 'Nhận sau mổ: đăng ký ca đã mổ, trạng thái đăng ký, hồ sơ sau mổ.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/gay-me', name: 'Gây mê', desc: 'Danh mục phương pháp gây mê và bác sĩ gây mê cho ca mổ.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/phong-mo', name: 'Phòng mổ', desc: 'Danh mục phòng mổ, trạng thái sử dụng phòng theo ca.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/nhan-vien', name: 'Nhân viên phòng mổ', desc: 'Nhân viên theo chức vụ + nhân viên khung nổi thật từ hệ thống gốc.', status: 'Dữ liệu thật (chỉ đọc)' },
    { href: '/bao-cao', name: 'Báo cáo đăng ký / Thông báo mổ', desc: 'Báo cáo mẫu in gốc: danh sách đăng ký mổ, thông báo mổ theo số nhập viện và số đơn.', status: 'DỮ LIỆU THẬT (mẫu in gốc chưa cấu hình)' },
    { href: '/nguoi-dung', name: 'Người dùng', desc: 'Người dùng hệ thống, vai trò, thông tin cá nhân.', status: 'DỮ LIỆU THẬT' },
  ];

  return (
    <Shell userCode={operatorShellText(operator.userCode, operator.userName)}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Hệ thống phòng mổ</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operatorGreetingText(operator.userName, operator.userCode)}</strong> — dữ liệu thật từ hệ thống gốc.
          Menu hiển thị theo vai trò của tài khoản đăng nhập.
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
            Các nguồn dữ liệu có phân quyền yêu cầu mã truy cập dịch vụ; trang chủ đã kết nối bằng mã truy cập dịch vụ, lỗi còn lại là lỗi kết nối thật tới hệ thống gốc. Các mô-đun phòng mổ bên dưới vì vậy
            chưa có dữ liệu thật — xem chi tiết ở từng trang.
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Cách dùng thuốc — dữ liệu thật, không phải số liệu mổ">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="Dạng bào chế — dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Thuốc đông y" subtitle="Cách dùng thuốc đông y — dữ liệu thật">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(filterDrugUsage(drugs, '', '2').length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <section aria-label="Mô-đun phòng mổ" className="mb-6">
        <AppCard title="Mô-đun phòng mổ" subtitle="Luồng chuẩn: đơn xin mổ → sắp xếp (phòng, ekip, gây mê) → ca mổ → đăng ký sau mổ → báo cáo. Dữ liệu/ghi thật từ hệ thống gốc.">
          <ul className="divide-y divide-slate-100">
            {orModules.map((m) => (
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

      <section aria-label="Bảng trạng thái ca mổ hôm nay" className="mb-6">
        <AppCard title="Lịch mổ hôm nay (dữ liệu thật)" subtitle="Đăng ký mổ hôm nay + lịch sắp xếp từ hệ thống gốc.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-slate-700">Đăng ký mổ hôm nay</p>
              {todayPats ? (
                <p className="text-3xl font-bold text-teal-700">{formatNumber(todayPats.length)}</p>
              ) : (
                <ErrorState title="Không tải được đăng ký mổ hôm nay" description={friendlyErrorMessage(todayPatsError, 'Không rõ lỗi')} />
              )}
              <p className="mt-1 text-sm">
                <Link prefetch={false} href="/lich-mo" className="font-semibold text-teal-700 hover:underline">Mở Đơn xin mổ / Lịch mổ</Link>
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">Ca đã sắp xếp (tổng lịch)</p>
              {arrangeGrid ? (
                <p className="text-3xl font-bold text-teal-700">{formatNumber(arrangeGrid.records || arrangeGrid.total)}</p>
              ) : (
                <ErrorState title="Không tải được lịch sắp xếp" description={friendlyErrorMessage(arrangeError, 'Không rõ lỗi')} />
              )}
              <p className="mt-1 text-sm">
                <Link prefetch={false} href="/sap-xep" className="font-semibold text-teal-700 hover:underline">Mở Sắp xếp ca mổ</Link>
              </p>
            </div>
          </div>
          {arrangeGrid && arrangeGrid.rows.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <AppTable
                caption="Lịch sắp xếp ca mổ gần nhất"
                columns={[
                  { key: 'Applyno', header: 'Số đơn', render: (r) => plainCellText(r.Applyno) },
                  { key: 'xm', header: 'Họ tên', render: (r) => plainCellText(r.xm) },
                  { key: 'ssmc', header: 'Phẫu thuật', render: (r) => plainCellText(r.ssmc) },
                  { key: 'sssj', header: 'Thời gian mổ', render: (r) => dateTimeCellText(r.sssj, 'sssj') },
                  { key: 'oproom', header: 'Phòng mổ', render: (r) => catalogNameLabel(r.oproom, roomOptions) },
                ]}
                rows={arrangeGrid.rows.slice(0, 5)}
                emptyTitle="Chưa có ca sắp xếp"
              />
              {arrangeGrid.rows.length > 5 ? (
                <p className="mt-1 text-xs text-slate-500">
                  Hiển thị 5 ca đầu trên tổng {arrangeGrid.rows.length} ca đã tải — mở
                  Sắp xếp ca mổ để xem toàn bộ.
                </p>
              ) : null}
            </div>
          ) : null}
        </AppCard>
      </section>

      <section aria-label="Trạng thái kết nối hệ thống" className="mb-6" data-testid="connection-status">
        <AppCard title="Trạng thái kết nối hệ thống (kiểm tra trực tiếp khi tải trang)" subtitle="Nguồn dữ liệu nào bị từ chối quyền là chặn thật — không giấu, không bịa số.">
          <AppTable
            caption="Trạng thái kết nối các nguồn dữ liệu"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Nguồn dữ liệu', render: (r) => r.endpoint },
              {
                key: 'status',
                header: 'Trạng thái',
                render: (r) => (r.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — xem lỗi chi tiết'),
              },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated}
            emptyTitle="Không có nguồn dữ liệu để kiểm tra"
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
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  { key: 'yfCode', header: 'Mã', render: (r) => plainCellText(r.yfCode) },
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => plainCellText(r.yfmc) },
                  { key: 'py', header: 'Mã vần', render: (r) => drugUsagePyText(r.py) },
                  { key: 'yplx', header: 'Loại', render: (r) => drugUsageYplxCellText(r.yplx) },
                  { key: 'zt', header: 'Hiệu lực', render: (r) => drugUsageZtCellText(r.zt) },
                ]}
                rows={pageRows}
                emptyTitle="Không tìm thấy cách dùng thuốc"
                emptyDescription={q ? `Không có kết quả cho “${q}”. Thử từ khóa khác.` : 'Chưa có dữ liệu.'}
              />
              <nav aria-label="Phân trang cách dùng thuốc" className="mt-4 flex items-center justify-between text-sm text-slate-700">
                <span>
                  Trang {formatNumber(effectivePage)} trên {formatNumber(totalPages)} — tổng {formatNumber(filtered.length)} cách dùng
                </span>
                <span className="flex gap-2">
                  {effectivePage > 1 ? (
                    <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${effectivePage - 1}${yplx ? `&yplx=${yplx}` : ''}`} className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100">
                      Trước
                    </Link>
                  ) : null}
                  {effectivePage < totalPages ? (
                    <Link prefetch={false} href={`/?q=${encodeURIComponent(q)}&page=${effectivePage + 1}${yplx ? `&yplx=${yplx}` : ''}`} className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100">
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
