import type { Metadata } from 'next';
import { ContentLink } from '@/components/ContentLink';
import { AppAlert, AppCard, AppTable, ErrorState } from '@his-next/ui-web';
import { formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { qcIndicatorBars } from '@/lib/home-default';
import { getNoticeUnReadProc } from '@/lib/manage-api';
import { getBlApplyList, getSysConfigList } from '@/lib/mrqc-api';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { normalizeSearchText } from '@/lib/browse-filter';
import { intParamOf } from '@/lib/int-param';
import { normalizedUserOrganizeId } from '@/lib/user-token';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string; yplx?: string }>;
}

/**
 * Dashboard MRQC — chỉ hiển thị số liệu THẬT đã verify:
 * - Cách dùng thuốc / dạng bào chế: AllowAnonymous, dữ liệu thật từ BaseAPI
 *   (dữ liệu tham chiếu, không phải số liệu kiểm soát chất lượng — ghi rõ nhãn).
 * - Trạng thái kết nối: probe LIVE từng endpoint cần JWT (401 thật thì ghi 401).
 * - Mô-đun QC (hồ sơ, chấm điểm, tin nhắn, đơn xin, hạng mục): liệt kê trạng
 *   thái + link tới trang thật — tuyệt đối không copy số KPI demo của
 *   Home/Default .NET sang đây.
 * Vòng 18 S6 (mục 43): đối chiếu từng khối Default.cshtml gốc (thẻ chỉ số
 * cứng, biểu đồ số ngẫu nhiên, danh sách cứng 2016) trong
 * docs/doi-chieu-muc-30-43-vong-18.md; khối chỉ số/biểu đồ/thông báo thay
 * bằng chỉ số QC dữ liệu thật (đơn xin chưa/đã phê duyệt, thông báo chưa
 * đọc, cấu hình hệ thống), nguồn lỗi hiện lỗi tường minh thay vì 0.
 * dot-1592: khi bảng dưới lọc theo loại thuốc (yplx), thẻ đếm phải nói rõ
 * đang đếm theo loại đã lọc (lọc thuốc tây không còn hiện "Thuốc đông y: 0");
 * trang vượt tổng bị kẹp về trang cuối thay vì bảng rỗng kèm "chưa có dữ
 * liệu"; rỗng kết luận đúng cả từ khóa lẫn loại thuốc đã lọc; banner nguồn
 * lỗi không khẳng định mọi mô-đun QC đều chưa có dữ liệu thật.
 */
export const metadata: Metadata = {
  title: 'Tổng quan kiểm soát chất lượng — MRQC | Viet HIS',
};

/**
 * vòng 26 S2: ô trống "—" trần bị trình đọc màn hình đọc thành
 * dấu gạch — mắt thấy gạch, trình đọc nghe rõ là trống như
 * ManageBrowse/Field chi tiết người dùng (vòng 23 S3).
 */
function dashAware(value: string) {
  // MRQC r73 S2 (residual vòng 71): dashAware chỉ chặn "—" đúng
  // một dạng nên "-"/" — " đệm cột char hiện gạch trần; trim rồi
  // chặn cả hai dạng gạch, giá trị thật giữ nguyên.
  const trimmed = value.trim();
  return trimmed === '—' || trimmed === '-' ? (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">Không có dữ liệu</span>
    </>
  ) : (
    value
  );
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  // dot-1629: page phải là số nguyên >= 1 (?page=2.5 trước đây hiện
  // "Trang 2.5" và cắt dòng lệch trang).
  // dot-2087: guard finite/floor cũ vẫn cho '0x10'->16/'1e2'->100 qua;
  // intParamOf (mẫu sett dot-1675/dot-2086) chỉ nhận thập phân thuần,
  // còn lại về trang 1.
  const page = Math.max(1, intParamOf(sp.page, 1) || 1);
  const rowsPerPage = 10;
  const yplx = sp.yplx === '1' || sp.yplx === '2' ? Number(sp.yplx) : undefined;

  // Vòng 19 S4 + vòng 63 S1: org phiên chuẩn hóa top ->
  // organize (top trắng/vô hình/bẩn không chặn organizeId
  // thật, như JWT user); cả hai thiếu thì KHÔNG lùi cơ sở demo
  // nữa — chỉ số QC theo tổ chức hiện "Chưa tải được" như
  // nguồn lỗi, không đếm số của tổ chức khác.
  const organizeId = normalizedUserOrganizeId(operator);
  const missingOrg = () =>
    Promise.reject(new Error('Phiên đăng nhập thiếu mã tổ chức'));
  // Khoảng ngày mặc định cùng trang đơn xin (toàn bộ đơn hiện có).
  const applyRange = { page: 1, rows: 1, ksrq: '2020-01-01 00:00:00', jsrq: '2030-12-31 23:59:59' };
  const [drugRes, formRes, orgRes, deptRes, userRes, menuRes, appsRes, pendingRes, approvedRes, unreadRes, configRes] = await Promise.allSettled([
    getMediUsageList(undefined, yplx),
    getDrugFormulationUsageList(),
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(1, 1, undefined, operator),
    getMenuList(operator),
    getRegAppList(operator),
    organizeId ? getBlApplyList({ ...applyRange, applyStutas: '0' }, organizeId) : missingOrg(),
    organizeId ? getBlApplyList({ ...applyRange, applyStutas: '1' }, organizeId) : missingOrg(),
    organizeId ? getNoticeUnReadProc(organizeId) : missingOrg(),
    organizeId ? getSysConfigList('', organizeId) : missingOrg(),
  ]);

  // Chỉ số QC thật thay khối trình diễn Home/Default: nguồn lỗi là
  // null (hiện "Chưa tải được"), không bao giờ thành 0 giả.
  const qcBars = qcIndicatorBars({
    pendingApplies: pendingRes.status === 'fulfilled' ? pendingRes.value.records : null,
    approvedApplies: approvedRes.status === 'fulfilled' ? approvedRes.value.records : null,
    unreadNotices: unreadRes.status === 'fulfilled' ? unreadRes.value.length : null,
    sysConfigs: configRes.status === 'fulfilled' ? configRes.value.length : null,
  });

  const drugs = drugRes.status === 'fulfilled' ? drugRes.value : null;
  const formulations = formRes.status === 'fulfilled' ? formRes.value : null;
  const filtered = drugs
    ? q
      ? drugs.filter((r) => normalizeSearchText(`${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`).includes(normalizeSearchText(q)))
      : drugs
    : null;
  const totalPages = filtered ? Math.max(1, Math.ceil(filtered.length / rowsPerPage)) : 1;
  const effectivePage = Math.min(page, totalPages);
  // vòng 15 S2: cột char đệm hệ gốc cho ''/'   '/mã đệm ' 1' qua
  // schema — trim trước khi hiển thị, rỗng thành '—' thay vì ô
  // trống/'Mã loại    ', mã đệm khớp đúng nhãn đã xác minh.
  // MRQC r73 S2: gạch trần "-"/" — " cũng là trống như rỗng —
  // trước đây mã/tên/mã tra nhanh gạch trần hiện nguyên gạch,
  // loại/hiệu lực gạch trần thành "Mã loại -"/"Mã hiệu lực -";
  // mã lạ thật giữ nguyên đã trim.
  const clean = (v: string | null | undefined) => {
    const t = v?.trim() ?? '';
    return t === '' || t === '—' || t === '-' ? undefined : t;
  };
  const pageRows = filtered
    ? filtered.slice((effectivePage - 1) * rowsPerPage, effectivePage * rowsPerPage).map((r) => ({
        ...r,
        yfCode: clean(r.yfCode) ?? '—',
        yfmc: clean(r.yfmc) ?? '—',
        py: clean(r.py),
        yplx: clean(r.yplx),
        zt: clean(r.zt),
      }))
    : [];

  const gated: { name: string; endpoint: string; status: string; detail: string; unlock: string }[] = [
    {
      name: 'Tổ chức',
      endpoint: 'Hệ thống gốc',
      status: orgRes.status,
      detail: orgRes.status === 'rejected' ? friendlyErrorMessage(orgRes.reason, 'Không rõ lỗi') : `${orgRes.value.length} tổ chức`,
      unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra đăng nhập và cấu hình máy chủ.',
    },
    {
      name: 'Khoa / Phòng',
      endpoint: 'Hệ thống gốc',
      status: deptRes.status,
      detail: deptRes.status === 'rejected' ? friendlyErrorMessage(deptRes.reason, 'Không rõ lỗi') : `${deptRes.value.length} khoa`,
      unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra đăng nhập và cấu hình máy chủ.',
    },
    {
      name: 'Người dùng',
      endpoint: 'Hệ thống gốc',
      status: userRes.status,
      detail: userRes.status === 'rejected' ? friendlyErrorMessage(userRes.reason, 'Không rõ lỗi') : `${userRes.value.total} người dùng`,
      unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra đăng nhập và cấu hình máy chủ.',
    },
    {
      name: 'Menu theo vai trò',
      endpoint: 'Hệ thống gốc',
      status: menuRes.status,
      detail: menuRes.status === 'rejected' ? friendlyErrorMessage(menuRes.reason, 'Không rõ lỗi') : `${menuRes.value.length} mục menu`,
      unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra đăng nhập và cấu hình máy chủ.',
    },
    {
      name: 'Ứng dụng đã đăng ký',
      endpoint: 'Hệ thống gốc',
      status: appsRes.status,
      detail: appsRes.status === 'rejected' ? friendlyErrorMessage(appsRes.reason, 'Không rõ lỗi') : `${appsRes.value.length} ứng dụng`,
      unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra đăng nhập và cấu hình máy chủ.',
    },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;

  const qcModules: { href: string; name: string; desc: string; status: string }[] = [
    { href: '/ho-so', name: 'Danh sách hồ sơ chờ kiểm soát chất lượng', desc: 'Trung tâm kiểm soát chất lượng — danh sách bệnh nhân, cây văn bản, chẩn đoán, y lệnh.', status: 'DỮ LIỆU THẬT' },
    { href: '/ho-so/cham-diem', name: 'Chấm điểm kiểm soát chất lượng', desc: 'Chấm điểm hồ sơ theo hạng mục kiểm soát, lưu điểm vào cơ sở dữ liệu MRQC.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/don-xin', name: 'Đơn xin bệnh án', desc: 'Danh sách đơn xin bệnh án và phê duyệt.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/tin-nhan', name: 'Tin nhắn kiểm soát chất lượng', desc: 'Gửi phản hồi thiếu sót cho bác sĩ điều trị, tra cứu tin nhắn đã gửi.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/hang-muc', name: 'Bảo trì hạng mục kiểm soát chất lượng', desc: 'Bảo trì cây loại mẫu bệnh án và hạng mục chấm điểm.', status: 'DỮ LIỆU THẬT + GHI THẬT' },
    { href: '/nguoi-dung', name: 'Người dùng', desc: 'Người dùng hệ thống và vai trò đang giữ.', status: 'DỮ LIỆU THẬT' },
    { href: '/thong-tin-ca-nhan', name: 'Thông tin cá nhân', desc: 'Hồ sơ, vai trò và phiên của chính tài khoản đang đăng nhập.', status: 'DỮ LIỆU THẬT' },
  ];

  // MRQC r73 S2: tên chào gạch trần không chặn mã tài khoản thật.
  const greetingName = clean(operator.userName) ?? clean(operator.userCode) ?? '';
  const greetingCode = clean(operator.userCode) ?? '';

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan — Kiểm soát chất lượng hồ sơ bệnh án</h1>
        <p className="mt-1 break-words text-sm text-slate-600">
          {greetingName ? (
            <>
              Xin chào <strong>{greetingName}</strong>
              {greetingCode && greetingCode !== greetingName ? ` (${greetingCode})` : ''}.{' '}
            </>
          ) : null}
          Dữ liệu thật từ hệ thống gốc. Menu hiển thị theo vai trò của tài khoản đăng nhập.
        </p>
      </header>

      {blockedCount > 0 ? (
        <div className="mb-6" data-testid="jwt-blocked-banner">
          <AppAlert tone="danger" title={`Chưa kết nối được — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
            Các nguồn dữ liệu có phân quyền yêu cầu quyền truy cập của hệ thống; trang chủ đã kết nối bằng quyền này, lỗi còn lại là lỗi kết nối thật tới hệ thống gốc. Chỉ các nguồn
            liệt kê là chưa kết nối được ở lần tải này — mô-đun kiểm soát chất lượng khác vẫn xem trạng thái thật ở từng trang.
          </AppAlert>
        </div>
      ) : null}

      {/* Vòng 18 S6 (mục 43): khối chỉ số + biểu đồ của Home/Default
          gốc là số cứng/số ngẫu nhiên — thay bằng chỉ số QC thật,
          thanh tỉ lệ theo giá trị lớn nhất, nguồn lỗi ghi rõ. */}
      <section className="mb-6" data-testid="qc-indicators">
        <AppCard
          title="Chỉ số kiểm soát chất lượng (dữ liệu thật)"
          subtitle="Đếm trực tiếp khi tải trang từ hệ thống gốc trong cơ sở hiện tại. Nguồn nào chưa tải được sẽ ghi rõ, không hiện số 0 thay thế."
        >
          <ul className="divide-y divide-slate-100">
            {qcBars.map((b) => (
              <li key={b.key} className="py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <ContentLink href={b.href} className="inline-flex min-h-[44px] max-w-full items-center break-words font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
                    {b.label}
                  </ContentLink>
                  {b.value === null ? (
                    <span role="alert" className="text-sm font-medium text-red-800">
                      {/* MRQC r20 S3: alert lặp cùng một câu cho từng
                          chỉ số hỏng — kèm tên chỉ số cho trình đọc
                          màn hình, mắt thấy nguyên văn. */}
                      Chưa tải được từ hệ thống gốc
                      <span className="sr-only"> (chỉ số {b.label})</span>
                    </span>
                  ) : (
                    <span className="text-2xl font-bold text-[#003087]">{formatNumber(b.value)}</span>
                  )}
                </div>
                {b.widthPercent !== null ? (
                  // MRQC r20 S3: thanh tỉ lệ là mã hóa thị giác của
                  // giá trị đã có dạng chữ ngay trên (nhãn + số) —
                  // trang trí aria-hidden, không đọc trùng lần ba.
                  <div
                    className="mt-1 h-2 w-full rounded-sm bg-[#F0F4F5]"
                    aria-hidden="true"
                  >
                    <div className="h-2 rounded-sm bg-[#003087]" style={{ width: `${b.widthPercent}%` }} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-slate-600">
            Đơn xin đếm toàn bộ đơn hiện có theo trạng thái phê duyệt; thông báo chưa đọc là tin đã
            gửi quá 1 giờ chưa được đọc; cấu hình là số cấu hình hệ thống đang hiệu lực của cơ sở.
          </p>
        </AppCard>
      </section>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AppCard
          title="Cách dùng thuốc (tham chiếu)"
          subtitle={
            yplx
              ? `Cách dùng thuốc ${yplx === 1 ? 'tây' : 'đông y'} theo bộ lọc loại thuốc ở bảng dưới — dữ liệu thật, không phải số liệu kiểm soát chất lượng`
              : 'Cách dùng thuốc — dữ liệu thật, không phải số liệu kiểm soát chất lượng'
          }
        >
          {drugs ? <p className="text-3xl font-bold text-[#003087]">{formatNumber(drugs.length)}</p> : <ErrorState title="Không tải được số cách dùng thuốc" description="Chưa lấy được số liệu từ hệ thống gốc; thẻ trống này không có nghĩa là 0. Tải lại trang để thử lại." />}
        </AppCard>
        <AppCard title="Dạng bào chế ↔ cách dùng" subtitle="Dạng bào chế — dữ liệu thật">
          {formulations ? <p className="text-3xl font-bold text-[#003087]">{formatNumber(formulations.length)}</p> : <ErrorState title="Không tải được số dạng bào chế" description="Chưa lấy được số liệu từ hệ thống gốc; thẻ trống này không có nghĩa là 0. Tải lại trang để thử lại." />}
        </AppCard>
        <AppCard
          title="Thuốc đông y"
          subtitle={
            yplx === 1
              ? 'Bảng dưới đang lọc thuốc tây nên số đông y không áp dụng ở lần tải này'
              : 'Cách dùng thuốc đông y — dữ liệu thật'
          }
        >
          {drugs ? (
            <p className="text-3xl font-bold text-[#003087]">
              {yplx === 1 ? (
                <>
                  <span aria-hidden="true">—</span>
                  <span className="sr-only">Không áp dụng khi đang lọc thuốc tây</span>
                </>
              ) : (
                formatNumber(drugs.filter((d) => d.yplx?.trim() === '2').length)
              )}
            </p>
          ) : (
            <ErrorState title="Không tải được số thuốc đông y" description="Chưa lấy được số liệu từ hệ thống gốc; thẻ trống này không có nghĩa là 0. Tải lại trang để thử lại." />
          )}
        </AppCard>
      </div>

      <section className="mb-6">
        <AppCard title="Mô-đun kiểm soát chất lượng" subtitle="Luồng chuẩn: danh sách hồ sơ → chấm điểm → phản hồi → thống kê. Dữ liệu thật, ghi thật qua hệ thống gốc; xem trước toàn văn ở trang Xem trước hồ sơ.">
          <ul className="divide-y divide-slate-100">
            {qcModules.map((m) => (
              <li key={m.href} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div className="min-w-0">
                  <ContentLink href={m.href} aria-label={`${m.name} — trạng thái ${m.status.toLowerCase()}`} className="inline-flex min-h-[44px] max-w-full items-center break-words font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
                    {m.name}
                  </ContentLink>
                  <p className="break-words text-sm text-slate-600">{m.desc}</p>
                </div>
                <span className={`max-w-full break-words rounded-md border px-2 py-1 text-sm font-semibold ${m.status.startsWith('DỮ LIỆU THẬT') ? 'border-[#003087] bg-[#F0F4F5] text-[#003087]' : 'border-red-800 bg-white text-red-800'}`}>{m.status}</span>
              </li>
            ))}
          </ul>
        </AppCard>
      </section>

      {/* vòng 10 S2: ô bảng bọc span break-words + anywhere (chi tiết
          lỗi/mã/tên dài không khoảng trắng từng ép bảng tràn ngang
          mobile), ô chọn loại thuốc w-full + min-w-0 co theo cột. */}
      <section className="mb-6" data-testid="connection-status">
        <AppCard title="Trạng thái kết nối hệ thống (kiểm tra trực tiếp khi tải trang)" subtitle="Nguồn dữ liệu nào bị từ chối quyền là chặn thật — không giấu, không bịa số.">
          <AppTable
            caption="Trạng thái kết nối hệ thống"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => <span className="break-words [overflow-wrap:anywhere]">{r.name}</span> },
              { key: 'endpoint', header: 'Nguồn dữ liệu', render: (r) => <span className="break-words [overflow-wrap:anywhere]">{r.endpoint}</span> },
              {
                key: 'status',
                header: 'Trạng thái',
                render: (r) => <span className="break-words [overflow-wrap:anywhere]">{r.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — xem lỗi chi tiết'}</span>,
              },
              { key: 'detail', header: 'Chi tiết', render: (r) => <span className="break-words [overflow-wrap:anywhere]">{r.detail}</span> },
            ]}
            rows={gated}
            emptyTitle="Không có nguồn dữ liệu để kiểm tra"
          />
        </AppCard>
      </section>

      <section>
        <AppCard title="Cách dùng thuốc (tham chiếu)" subtitle="Tìm kiếm và phân trang ở máy chủ trên danh sách thật">
          <form method="get" className="mb-4 flex flex-wrap items-end gap-2" role="search" aria-label="Tìm kiếm cách dùng thuốc">
            <label className="flex min-w-0 grow flex-col gap-1 text-sm font-medium text-slate-800" htmlFor="q">
              Tìm kiếm cách dùng thuốc
              <input
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                id="q"
                name="q"
                defaultValue={q}
                placeholder="Tìm theo tên / mã / mã tra nhanh…"
                className="w-full min-h-[44px] min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"
              />
            </label>
            <label className="flex min-w-0 max-w-full flex-col gap-1 text-sm font-medium text-slate-800" htmlFor="yplx">
              Loại thuốc
              <select
                id="yplx"
                name="yplx"
                autoComplete="off"
                defaultValue={yplx ? String(yplx) : ''}
                className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"
              >
                <option value="">Tất cả loại thuốc</option>
                <option value="1">Thuốc tây</option>
                <option value="2">Thuốc đông y</option>
              </select>
            </label>
            <button type="submit" className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#003087] px-4 py-2 text-sm font-medium text-white shadow-none hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
              Tìm kiếm
            </button>
          </form>
          {filtered ? (
            <>
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  // MRQC r50 S2: Mã/Tên rỗng đã thành "—" ở bước map
                  // nhưng render trần — qua dashAware như py/yplx/zt
                  // để trình đọc màn hình nghe "Không có dữ liệu".
                  { key: 'yfCode', header: 'Mã', render: (r) => <span className="break-words [overflow-wrap:anywhere]">{dashAware(r.yfCode)}</span> },
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => <span className="break-words [overflow-wrap:anywhere]">{dashAware(r.yfmc)}</span> },
                  { key: 'py', header: 'Mã tra nhanh', render: (r) => <span className="break-words [overflow-wrap:anywhere]">{dashAware(r.py ?? '—')}</span> },
                  { key: 'yplx', header: 'Loại', render: (r) => <span className="break-words [overflow-wrap:anywhere]">{dashAware(r.yplx === '1' ? 'Thuốc tây' : r.yplx === '2' ? 'Thuốc đông y' : r.yplx ? `Mã loại ${r.yplx}` : '—')}</span> },
                  { key: 'zt', header: 'Hiệu lực', render: (r) => <span className="break-words [overflow-wrap:anywhere]">{r.zt === '1' ? (<><span aria-hidden="true">✓ </span>Hiệu lực</>) : dashAware(r.zt === '0' ? 'Ngừng dùng' : r.zt ? `Mã hiệu lực ${r.zt}` : '—')}</span> },
                ]}
                rows={pageRows}
                emptyTitle="Không tìm thấy cách dùng thuốc"
                emptyDescription={
                  q || yplx
                    ? `Không có cách dùng thuốc nào khớp ${[
                        q ? `từ khóa “${q}”` : '',
                        yplx ? `loại ${yplx === 1 ? 'thuốc tây' : 'thuốc đông y'}` : '',
                      ]
                        .filter(Boolean)
                        .join(' và ')} trong dữ liệu trả về. Thử từ khóa hoặc loại thuốc khác.`
                    : 'Chưa có cách dùng thuốc nào trong dữ liệu trả về.'
                }
              />
              {/* MRQC r39 S2: link Trước/Sau thêm sàn ngang
                  min-w-[44px] — chữ "Sau" ngắn, đích chạm hai
                  chiều 44px như nút phân trang anh em. */}
              <nav aria-label="Phân trang cách dùng thuốc" className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
                <span>
                  Trang {formatNumber(effectivePage)} trên {formatNumber(totalPages)} — tổng {formatNumber(filtered.length)} cách dùng
                </span>
                <span className="flex gap-2">
                  {effectivePage > 1 ? (
                    <ContentLink href={`/?q=${encodeURIComponent(q)}&page=${effectivePage - 1}${yplx ? `&yplx=${yplx}` : ''}`} aria-label="Trang trước cách dùng thuốc" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-slate-300 px-3 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
                      Trước
                    </ContentLink>
                  ) : null}
                  {effectivePage < totalPages ? (
                    <ContentLink href={`/?q=${encodeURIComponent(q)}&page=${effectivePage + 1}${yplx ? `&yplx=${yplx}` : ''}`} aria-label="Trang sau cách dùng thuốc" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-slate-300 px-3 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
                      Sau
                    </ContentLink>
                  ) : null}
                </span>
              </nav>
            </>
          ) : (
            <ErrorState title="Không tải được danh sách cách dùng thuốc" description="Hệ thống không trả dữ liệu. Thử tải lại trang." />
          )}
        </AppCard>
      </section>
    </Shell>
  );
}
