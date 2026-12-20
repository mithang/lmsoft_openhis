import Link from 'next/link';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { filterDrugUsage, type YplxFilter } from '@/lib/drug-usage-dict';
import { requireOperator } from '@/lib/require-operator';
import { getMyPatients, getPatList, identityFromOperator } from '@/lib/emr-api';
import { DEMO_ORGANIZE_ID } from '@/lib/manage-api';
import { cellText, sexLabel } from '@/lib/emr-record';
import { identityText } from '@/lib/identity-text';
import { Shell } from '@/components/Shell';
import { intParamOf } from '@/lib/int-param';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string; yplx?: string }>;
}

/**
 * Dashboard EMR — chỉ hiển thị số liệu THẬT đã verify:
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu bệnh án — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE từng endpoint cần JWT (401 thật thì ghi 401).
 * - Mô-đun bệnh án: badge trạng thái thật (đã nối EMR.API dot-145/162;
 *   mẫu DCSoft HARD-BAN) — tuyệt đối không copy số KPI demo của
 *   Home/Default .NET (biểu đồ random) sang đây.
 * - Bảng bệnh án hôm nay (dot-162): bệnh nhân thật qua EMR.API GetPatList
 *   + đếm bệnh nhân của tôi GetMyPatients; lỗi thì ErrorState, không giả.
 */
export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const page = Math.max(1, intParamOf(sp.page, 1) || 1);
  const rowsPerPage = 10;
  const yplx = sp.yplx === '1' || sp.yplx === '2' ? Number(sp.yplx) : undefined;

  const emrCtx = {
    identity: identityFromOperator(operator),
    organizeId: operator.topOrganizeId ?? operator.organizeId ?? DEMO_ORGANIZE_ID,
  };
  // dot-327: bệnh nhân không phụ thuộc đợt danh mục — một đợt song song duy nhất.
  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, appsRes, patRes, myPatRes] =
    await Promise.allSettled([
      getMediUsageList(undefined, yplx),
      getDrugFormulationUsageList(),
      getOrgList(operator),
      getDepartList(operator),
      getSysUserPage(1, 1, undefined, operator),
      getMenuList(operator),
      getRegAppList(operator),
      getPatList({ page: 1, rows: 10, type: '1' }, emrCtx),
      getMyPatients({ page: 1, rows: 1 }, emrCtx),
    ]);
  const patList = patRes.status === 'fulfilled' ? patRes.value : null;
  const patError = patRes.status === 'rejected' ? friendlyErrorMessage(patRes.reason, 'Không rõ lỗi') : null;
  const myPatCount =
    myPatRes.status === 'fulfilled' ? (myPatRes.value.records ?? myPatRes.value.rows.length) : null;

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

  const emrModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/benh-an', name: 'Bệnh nhân / Bệnh án', desc: 'Danh sách bệnh nhân nội trú, cây bệnh án theo loại, nộp duyệt và gửi duyệt bệnh án.', status: 'Đã nối thật' },
    { href: '/benh-an/trang-bia', name: 'Trang bìa bệnh án', desc: 'Trang bìa bệnh án: thông tin bệnh nhân, chẩn đoán, phẫu thuật, phí và phí BHYT.', status: 'Đã nối thật' },
    { href: '/ghi-chep', name: 'Ghi chép lâm sàng', desc: 'Soạn, xem trước, in và gộp ghi chép lâm sàng; bệnh án đã ký thì khóa, sửa sau thành bản bổ sung.', status: 'Đã nối thật' },
    { href: '/ghi-chep/y-lenh', name: 'Y lệnh', desc: 'Y lệnh dài hạn / tạm thời và kết quả xét nghiệm/chẩn đoán hình ảnh theo số đơn.', status: 'Đã nối thật' },
    { href: '/dieu-duong', name: 'Hồ sơ điều dưỡng', desc: 'Phiếu theo dõi, sau mổ, vào/ra — sinh hiệu và lượng vào/ra theo ca trực.', status: 'Đã nối thật' },
    { href: '/benh-an-ngoai-tru', name: 'Bệnh án ngoại trú', desc: 'Bệnh án ngoại trú và cây bệnh án ngoại trú.', status: 'Đã nối thật' },
    { href: '/quan-ly-benh-an', name: 'Quản lý bệnh án', desc: 'Danh sách bệnh án theo khoa, trạng thái hoàn thành và hiệu lực — nền cho kiểm soát chất lượng hồ sơ.', status: 'Đã nối thật' },
    { href: '/mau-benh-an', name: 'Mẫu bệnh án', desc: 'Trình soạn mẫu bệnh án DCSoft — 8 mẫu mục bị chặn cứng, không chuyển đổi.', status: 'Chặn cứng' },
    { href: '/nguoi-dung', name: 'Người dùng', desc: 'Người dùng hệ thống, vai trò, thông tin cá nhân.', status: 'Đã nối thật' },
  ];

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Bệnh án điện tử</h1>
        <p className="mt-1 text-sm text-slate-600">
          Xin chào <strong>{operator.userName ?? operator.userCode ?? ''}</strong>
          {operator.userCode ? ` (${operator.userCode})` : ''} — dữ liệu thật từ hệ thống gốc.
          Menu hiển thị theo vai trò của tài khoản đăng nhập.
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
            Các nguồn dữ liệu có phân quyền yêu cầu mã truy cập dịch vụ; trang chủ đã kết nối bằng mã truy cập dịch vụ, lỗi còn lại là lỗi kết nối thật tới hệ thống gốc. Chỉ các nguồn liệt kê là chưa kết nối được ở lần tải này — mô-đun bệnh án khác vẫn xem trạng thái thật ở từng trang.
          </AppAlert>
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Dữ liệu thật — không phải số liệu bệnh án">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="Dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-teal-700">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
        <AppCard title="Thuốc đông y" subtitle="Cách dùng thuốc đông y — dữ liệu thật">
          {drugs ? <p className="text-3xl font-bold text-teal-700">{formatNumber(drugs.filter((d) => d.yplx === '2').length)}</p> : <ErrorState title="Không tải được" />}
        </AppCard>
      </div>

      <section aria-label="Mô-đun bệnh án điện tử" className="mb-6">
        <AppCard title="Mô-đun bệnh án điện tử" subtitle="Luồng chuẩn: bệnh nhân → bệnh án → ghi chép lâm sàng → chỉ định → kết quả → ký duyệt. Trạng thái nối thật; mẫu bệnh án gốc bị chặn cứng.">
          <ul className="divide-y divide-slate-100">
            {emrModules.map((m) => (
              <li key={m.href} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <Link prefetch={false} href={m.href} className="font-medium text-teal-800 underline hover:text-teal-900">
                    {m.name}
                  </Link>
                  <p className="text-sm text-slate-600">{m.desc}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${m.status === 'Chặn cứng' ? 'bg-slate-200 text-slate-800' : 'bg-teal-100 text-teal-900'}`}>{m.status}</span>
              </li>
            ))}
          </ul>
        </AppCard>
      </section>

      <section aria-label="Bảng bệnh án hôm nay" className="mb-6">
        <AppCard
          title="Bảng bệnh án hôm nay"
          subtitle={`Bệnh nhân thật qua API gốc${myPatCount !== null ? ` · bệnh nhân của tôi: ${myPatCount}` : ''}. Bấm vào mô-đun Bệnh nhân / Bệnh án để xem cây bệnh án.`}
        >
          {patList ? (
            <div data-testid="home-patients">
              <AppTable
                caption="Bệnh nhân / bệnh án hôm nay"
                columns={[
                  { key: 'zyh', header: 'Số nhập viện', render: (r) => cellText(r.zyh ?? r.Zyh, 'zyh') },
                  { key: 'xm', header: 'Họ tên', render: (r) => cellText(r.xm ?? r.Xm, 'xm') },
                  // dot-1439: key thật PatListVO + serializer Newtonsoft
                  // exact-case (sex/age/bqmc/RecordStu). xb/nl/bazt không
                  // tồn tại; fallback ksmc (tên khoa) và blzt (trạng thái
                  // ký văn bản, enum khác RecordStu) đều sai nghĩa — bỏ.
                  { key: 'sex', header: 'Giới tính', render: (r) => sexLabel(r.sex as string) || '—' },
                  { key: 'age', header: 'Tuổi', render: (r) => cellText(r.age, 'age') },
                  { key: 'bqmc', header: 'Khu vực / khoa', render: (r) => cellText(r.bqmc, 'bqmc') },
                  { key: 'cwmc', header: 'Giường', render: (r) => cellText(r.cwmc ?? r.Cwmc, 'cwmc') },
                  { key: 'ryrq', header: 'Ngày vào viện', render: (r) => cellText(r.ryrq ?? r.Ryrq, 'ryrq') },
                  { key: 'RecordStu', header: 'Trạng thái bệnh án', render: (r) => cellText(r.RecordStu, 'RecordStu') },
                ]}
                rows={patList.rows}
                getRowKey={(r, i) => `${identityText(r.zyh) || identityText(r.Zyh) || 'row'}-${i}`}
                emptyTitle="Chưa có bệnh nhân nào"
                emptyDescription="Danh sách bệnh nhân từ API gốc hiện đang trống."
              />
              <p className="mt-2 text-sm text-slate-600">
                Tổng số: {patList.records ?? patList.rows.length} bệnh nhân (hiển thị {patList.rows.length} dòng đầu).
              </p>
            </div>
          ) : (
            <div data-testid="home-patients-error">
              <ErrorState
                title="Không tải được bệnh án hôm nay"
                description={patError ?? 'API gốc không trả dữ liệu bệnh nhân.'}
              />
            </div>
          )}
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
