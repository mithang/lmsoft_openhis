import type { Metadata } from 'next';
import Link from 'next/link';
import { AppTable } from '@his-next/ui-web';
// Vòng 46 S2: cảnh báo mẫu 3 trắng trong, một xanh — không nền phấn nhiều màu của hộp dùng chung.
import { Mau3Alert as AppAlert } from '@/components/Mau3Alert';
import { mau3EmptyTableCls } from '@/components/Mau3States';
import { foldSearchText, formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getDrugFormulationUsageList, getMediUsageList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { VisitNumChart, describeOperationalError } from '@/components/VisitNumChart';
import { fetchVisitNum } from '@/lib/visit-num';
import { intParamOf } from '@/lib/int-param';
import { displayUserName } from '@/lib/display-name';

// Vòng 37 S5 mẫu 3: trang chủ trắng/xám, một xanh #003087 duy nhất,
// nội dung full màn hình (không gom giữa), đầu trang/thẻ/mục phẳng
// bằng class Tailwind tường minh tại chỗ — không còn class trang trí
// dùng chung của globals, không style nội tuyến đè nền/bóng; dữ
// liệu/logic giữ nguyên. Tiêu đề mục có vạch nhấn, vòng focus ô tìm
// kiếm đặc, nút xóa từ khóa khi đang lọc, phân trang có nhãn điều
// hướng, dải truy cập nhanh bốn danh mục dùng nhiều nhất, thẻ chỉ
// số có vòng mũi tên, nhóm danh mục có huy hiệu số mục thật và dấu
// › từng mục; số liệu lấy thẳng từ dữ liệu thật.
export const metadata: Metadata = {
  title: 'Trang chủ — Quản trị dữ liệu cơ sở | Base Web',
};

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
    items: [
      { href: '/tu-dien', label: 'Quản lý từ điển' },
      { href: '/quan-tri/nguoi-dung', label: 'Quản trị người dùng' },
    ],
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
      { href: '/du-lieu-co-ban/khoa', label: 'Khoa' },
      { href: '/du-lieu-co-ban/tinh-chat-benh-nhan', label: 'Tính chất bệnh nhân' },
      { href: '/du-lieu-co-ban/chuc-vu', label: 'Chức vụ' },
      { href: '/du-lieu-co-ban/khu-benh', label: 'Khu bệnh' },
      { href: '/du-lieu-co-ban/nhom-thu-phi', label: 'Nhóm thu phí' },
      { href: '/du-lieu-co-ban/phuong-thuc-tra-tien-mat', label: 'Phương thức trả tiền mặt' },
      { href: '/du-lieu-co-ban/sys-items', label: 'Từ điển dùng chung' },
      { href: '/du-lieu-co-ban/ma-loi', label: 'Đối chiếu mã lỗi' },
      { href: '/danh-muc-thuoc', label: 'Danh mục thuốc' },
      { href: '/danh-muc-thu-phi', label: 'Danh mục thu phí' },
    ],
  },
  {
    name: 'Chức năng bổ sung',
    items: [
      { href: '/ung-dung', label: 'Ứng dụng hệ thống' },
      { href: '/ung-dung/co-so', label: 'Cơ sở của ứng dụng' },
      { href: '/cau-hinh-toan-cuc', label: 'Cấu hình toàn cục' },
      { href: '/phuc-hoi/phan-loai-phi', label: 'Phân loại phí phục hồi' },
      { href: '/phuc-hoi/khoan-thu', label: 'Khoản thu phục hồi' },
      { href: '/du-lieu-co-ban/dang-bao-che/lien-he-cach-dung', label: 'Liên hệ dạng bào chế – cách dùng' },
      { href: '/gioi-thieu', label: 'Giới thiệu nền tảng' },
    ],
  },
];

// Vòng 87 S3 a11y: ô trống hiện dấu gạch cho mắt nhưng trình
// đọc màn hình đọc rõ "Chưa có…" (mẫu vòng 45/85 S3) thay vì
// ô rỗng/dấu câu bị bỏ qua; chữ thật giữ nguyên.
function EmptyCellText({ text, srText }: { text: string; srText: string }) {
  if (text === '—' || text === '') {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{srText}</span>
      </>
    );
  }
  return <>{text}</>;
}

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
  // Vòng 43 S1: tìm cách dùng thuốc gấp dấu hai phía như API
  // drug-usage (foldSearchText) — gõ "uong" vẫn khớp "Uống",
  // trước đây chỉ thường hóa nên không dấu là không ra kết quả.
  const foldedQ = foldSearchText(q);
  const filtered = drugs
    ? q
      ? drugs.filter((r) => foldSearchText(`${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`).includes(foldedQ))
      : drugs
    : null;
  const totalPages = filtered ? Math.max(1, Math.ceil(filtered.length / rowsPerPage)) : 1;
  // Vòng 36 S4: trang vượt tổng số trang (gõ tay ?page=999 hoặc lọc
  // hẹp lại) trước đây hiện bảng rỗng kèm "Trang 999/N"; kẹp về
  // trang cuối thật để luôn thấy dữ liệu và nhãn phân trang đúng.
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered ? filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage) : [];

  // Vòng 43 S1: số trong cột chi tiết đi qua formatNumber như thẻ
  // chỉ số (1.234 thay vì 1234); hướng dẫn xử lý (unlock) trước đây
  // khai mà không hiển thị, nay ghép vào chi tiết khi nguồn lỗi.
  const gated: { name: string; endpoint: string; status: string; detail: string; unlock: string }[] = [
    { name: 'Tổ chức', endpoint: 'Hệ thống gốc', status: orgRes.status, detail: orgRes.status === 'rejected' ? describeOperationalError(friendlyErrorMessage(orgRes.reason, '')) : `${formatNumber(orgRes.value.length)} tổ chức`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Khoa / Phòng', endpoint: 'Hệ thống gốc', status: deptRes.status, detail: deptRes.status === 'rejected' ? describeOperationalError(friendlyErrorMessage(deptRes.reason, '')) : `${formatNumber(deptRes.value.length)} khoa`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Người dùng', endpoint: 'Hệ thống gốc', status: userRes.status, detail: userRes.status === 'rejected' ? describeOperationalError(friendlyErrorMessage(userRes.reason, '')) : `${formatNumber(userRes.value.total)} người dùng`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Danh mục theo vai trò', endpoint: 'Hệ thống gốc', status: menuRes.status, detail: menuRes.status === 'rejected' ? describeOperationalError(friendlyErrorMessage(menuRes.reason, '')) : `${formatNumber(menuRes.value.length)} mục danh mục`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
    { name: 'Ứng dụng đã đăng ký', endpoint: 'Hệ thống gốc', status: appsRes.status, detail: appsRes.status === 'rejected' ? describeOperationalError(friendlyErrorMessage(appsRes.reason, '')) : `${formatNumber(appsRes.value.length)} ứng dụng`, unlock: 'Đã kết nối bằng mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực và cấu hình máy chủ.' },
  ];
  const blockedCount = gated.filter((g) => g.status === 'rejected').length;
  // dot-3357: thẻ chỉ số trang chủ lấy thẳng từ dữ liệu thật ở trên;
  // nguồn lỗi hiện "Chưa kết nối", không hiện số 0 giả.
  const kpis: { label: string; value: string; href: string; note: string; connected: boolean }[] = [
    { label: 'Tổ chức / cơ sở', value: orgRes.status === 'fulfilled' ? formatNumber(orgRes.value.length) : 'Chưa kết nối', href: '/co-so', note: 'Mở danh sách cơ sở', connected: orgRes.status === 'fulfilled' },
    { label: 'Khoa / phòng', value: deptRes.status === 'fulfilled' ? formatNumber(deptRes.value.length) : 'Chưa kết nối', href: '/du-lieu-co-ban/khoa', note: 'Mở danh mục khoa', connected: deptRes.status === 'fulfilled' },
    { label: 'Người dùng', value: userRes.status === 'fulfilled' ? formatNumber(userRes.value.total) : 'Chưa kết nối', href: '/quan-tri/nguoi-dung', note: 'Mở quản trị người dùng', connected: userRes.status === 'fulfilled' },
    { label: 'Ứng dụng đã đăng ký', value: appsRes.status === 'fulfilled' ? formatNumber(appsRes.value.length) : 'Chưa kết nối', href: '/ung-dung', note: 'Mở ứng dụng hệ thống', connected: appsRes.status === 'fulfilled' },
  ];

  // Vòng 43 S1: thiếu tên hiển thị thì chào bằng mã người dùng,
  // không hiện "Xin chào (mã)" trống tên hay lặp mã hai lần.
  const greetingName = displayUserName(operator.userName) || operator.userCode || '';
  const showGreetingCode = Boolean(greetingName && operator.userCode && greetingName !== operator.userCode);

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6 w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-4 shadow-none sm:p-6">
        <p className="break-words text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Viet HIS — Base Web</p>
        <h1 className="mt-1 break-words text-2xl font-bold leading-tight text-[#1F2A33] sm:text-3xl">Trang chủ — Quản trị dữ liệu cơ sở</h1>
        {/* Vòng 54 S2: khoảng trắng tường minh {' '} sau biểu thức lời
            chào — JSX cắt khoảng trắng chứa xuống dòng giữa biểu thức
            và chữ nên trước đây hero hiện dính "cơ sở.Danh mục";
            break-words để tên người dùng dài không khoảng trắng
            không tràn/clip trong header overflow-hidden. */}
        <p className="mt-2 w-full max-w-none break-words text-sm leading-relaxed text-[#42525E]">
          {/* dot-3402: tên vai trò/quản trị không dấu từ DB hiện có dấu ở hero; tên thật giữ nguyên, không sửa DB. */}
          {greetingName ? (
            <>
              Xin chào <strong className="break-words text-[#1F2A33]">{greetingName}</strong>
              {showGreetingCode ? ` (${operator.userCode})` : ''} — cổng quản trị dữ liệu cơ sở.
            </>
          ) : (
            'Cổng quản trị dữ liệu cơ sở.'
          )}{' '}
          Danh mục điều hướng gồm các nhóm quản trị hệ thống, tổ chức, dữ liệu cơ bản và chức năng bổ sung, chưa lọc theo vai trò.
          Danh mục theo vai trò lấy từ hệ thống gốc.
        </p>
        <p className="mt-4 flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">
          <span aria-hidden="true" className={blockedCount === 0 ? 'h-2 w-2 shrink-0 rounded-full bg-[#003087]' : 'h-2 w-2 shrink-0 rounded-full bg-red-700'} />
          {blockedCount === 0
            ? 'Trạng thái kết nối: tất cả 5 nguồn dữ liệu đang kết nối'
            : `Trạng thái kết nối: ${blockedCount}/5 nguồn dữ liệu chưa kết nối — xem chi tiết bên dưới`}
        </p>
        {/* Vòng 50 S3 (a11y): 13 liên kết/nút trang chủ khai outline
            đặc 2px #003087 kèm ring — chỉ ring (bóng hộp) thì ở
            forced-colors tiêu điểm biến mất (residual vòng 42). */}
        <nav aria-label="Truy cập nhanh" className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {[
            { href: '/tu-dien', label: 'Quản lý từ điển' },
            { href: '/co-so', label: 'Quản lý cơ sở' },
            { href: '/quan-tri/nguoi-dung', label: 'Người dùng' },
            { href: '/cau-hinh-toan-cuc', label: 'Cấu hình toàn cục' },
          ].map((item, index) => (
            <Link
              key={item.href}
              prefetch={false}
              href={item.href}
              className={`inline-flex min-h-[44px] min-w-0 items-center justify-start gap-1.5 break-words rounded-sm px-3 py-2 text-left text-sm font-semibold shadow-none sm:flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 ${
                index === 0
                  ? 'bg-[#003087] text-white shadow-none hover:bg-[#00215C]'
                  : 'border border-[#768692] bg-white text-[#003087] hover:bg-[#F0F4F5]'
              }`}
            >
              <span className="min-w-0 break-words">{item.label}</span>
              <span aria-hidden="true" className="shrink-0 leading-none">›</span>
            </Link>
          ))}
        </nav>
        <ul aria-label="Chỉ số dữ liệu nền" className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {kpis.map((k) => (
            <li key={k.label} className="min-w-0">
              <Link
                prefetch={false}
                href={k.href}
                // Vòng 59 S3 (a11y, nhãn trong tên WCAG 2.5.3): tên
                // truy cập chứa đủ chữ nhìn thấy theo đúng thứ tự
                // trên thẻ (nhãn, giá trị, trạng thái kết nối, ghi
                // chú) — trước đây thiếu dòng trạng thái nên điều
                // khiển bằng giọng nói đọc chữ trên thẻ không khớp
                // tên liên kết.
                aria-label={k.connected ? `${k.label}: ${k.value}. Đang kết nối. ${k.note}` : `${k.label}: ${k.value}. Chưa kết nối được dữ liệu thật, số liệu chưa tải được và không phải bằng 0. ${k.note}`}
                className="block h-full min-h-[44px] min-w-0 break-words rounded-sm border border-[#D0D7DE] border-t-2 border-t-[#003087] bg-white p-4 shadow-none hover:border-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
              >
                <span className="flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">
                  <span className="flex min-w-0 items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-[#5A6B76]">
                    <span aria-hidden="true" className={k.connected ? 'h-2 w-2 shrink-0 rounded-full bg-[#003087]' : 'h-2 w-2 shrink-0 rounded-full bg-red-700'} />
                    <span className="min-w-0 break-words">{k.label}</span>
                  </span>
                </span>
                {/* Vòng 43 S1: "Chưa kết nối" không tô xanh như số thật. */}
                <span className={k.connected ? 'mt-1 block break-words text-2xl font-extrabold tabular-nums text-[#003087]' : 'mt-1 block break-words text-2xl font-extrabold tabular-nums text-red-700'}>{k.value}</span>
                {/* Vòng 15 S5: trạng thái kết nối đọc thành chữ kèm chấm,
                    không chỉ dựa vào màu (hồ sơ thiết kế mục 4.5). */}
                <span className={k.connected ? 'mt-1 inline-block text-sm font-bold text-[#003087]' : 'mt-1 inline-block text-sm font-bold text-red-700'}>
                  {k.connected ? 'Đang kết nối' : 'Chưa kết nối'}
                </span>
                {k.connected ? null : <span className="sr-only">Số liệu chưa tải được, không phải bằng 0.</span>}
                <span className="mt-1 block break-words text-sm font-medium text-[#003087]">{k.note} ›</span>
              </Link>
            </li>
          ))}
        </ul>
      </header>

      {blockedCount > 0 ? (
      <div data-testid="jwt-blocked-banner" className="w-full min-w-0 max-w-none">
        <AppAlert tone="danger" title={`Chưa tải được dữ liệu thật — ${blockedCount}/5 nguồn dữ liệu chưa kết nối được`}>
          <p className="min-w-0 break-words leading-relaxed">
            Các danh sách tổ chức, khoa, người dùng, danh mục theo vai trò và ứng dụng đã đăng ký đều cần mã truy cập dịch vụ.
            Nguồn nào lỗi thì thẻ chỉ số ghi rõ “Chưa kết nối” thay vì hiện số 0 giả; nguyên nhân vận hành của từng nguồn
            (kể cả lỗi xác thực danh tính phía máy chủ) được ghi ở mục trạng thái kết nối bên dưới.
          </p>
        </AppAlert>
        {/* Vòng 55 S3 a11y: liên kết hành động nằm ngoài Mau3Alert role="alert", vùng live assertive chỉ bọc câu chữ (mẫu VisitNumChart vòng 51). */}
        <p className="mt-3 flex flex-wrap gap-2">
          <Link prefetch={false} href="/" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm bg-[#003087] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
            Thử tải lại trang chủ
          </Link>
          <Link prefetch={false} href="/#trang-thai-ket-noi" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#003087] hover:bg-[#F0F4F5] hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
            Xem chi tiết từng nguồn
          </Link>
        </p>
      </div>
      ) : null}

      {/* Vòng 59 S3 (a11y): vùng lấy tên từ chính tiêu đề h2 nhìn
          thấy qua aria-labelledby như các trang khác của cổng,
          không dùng aria-label diễn giải khác chữ tiêu đề. */}
      <section aria-labelledby="trang-chu-bieu-do-tieu-de" className="mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5">
        <h2 id="trang-chu-bieu-do-tieu-de" className="border-l-4 border-l-[#003087] pl-3 text-lg font-bold leading-snug text-[#1F2A33]">Số lượng người khám (ngoại trú / nội trú, 12 tháng)</h2>
        <p className="mt-1 text-sm leading-relaxed text-[#5A6B76]">
          Dữ liệu thật từ hệ thống gốc, tách rõ ngoại trú và nội trú theo từng tháng.
        </p>
        <VisitNumChart
          data={visitRes.status === 'fulfilled' ? visitRes.value : null}
          error={visitRes.status === 'rejected' ? friendlyErrorMessage(visitRes.reason, 'Không rõ lỗi') : undefined}
        />
      </section>

      <section aria-labelledby="trang-chu-nhom-danh-muc-tieu-de" className="mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5">
        <h2 id="trang-chu-nhom-danh-muc-tieu-de" className="border-l-4 border-l-[#003087] pl-3 text-lg font-bold leading-snug text-[#1F2A33]">Nhóm danh mục quản trị</h2>
        <p className="mt-1 text-sm leading-relaxed text-[#5A6B76]">
          Toàn bộ {formatNumber(MENU_GROUPS.reduce((sum, g) => sum + g.items.length, 0))} danh mục nền, xếp theo nhóm nghiệp vụ để tra cứu nhanh.
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {MENU_GROUPS.map((g) => (
            <div key={g.name} className="rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
              <h3 className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">
                <span className="min-w-0 break-words">{g.name}</span>
                <span className="text-sm font-bold normal-case tracking-normal text-[#5A6B76]">
                  {g.items.length} mục
                </span>
              </h3>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link prefetch={false} href={it.href} className="flex min-h-[44px] min-w-0 items-center gap-1.5 break-words rounded-sm px-2 py-1.5 text-sm font-medium text-[#003087] hover:bg-[#F0F4F5] hover:text-[#003087] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
                      <span className="min-w-0 flex-1 break-words">{it.label}</span>
                      <span aria-hidden="true" className="shrink-0 leading-none text-[#5A6B76]">›</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="trang-thai-ket-noi" aria-labelledby="trang-thai-ket-noi-tieu-de" className="mt-6 w-full min-w-0 max-w-none scroll-mt-24 rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5" data-testid="connection-status">
        <h2 id="trang-thai-ket-noi-tieu-de" className="border-l-4 border-l-[#003087] pl-3 text-lg font-bold leading-snug text-[#1F2A33]">Trạng thái kết nối (kiểm tra trực tiếp)</h2>
        <p className="mt-1 text-sm leading-relaxed text-[#5A6B76]">
          {blockedCount === 0
            ? 'Tất cả 5 nguồn dữ liệu đã kết nối được.'
            : `${blockedCount}/5 nguồn dữ liệu chưa kết nối được — xem nguyên nhân vận hành của từng nguồn bên dưới, rồi thử tải lại trang chủ. Số liệu chưa tải được không được hiển thị thành 0.`}
        </p>
        {/* Vòng 45 S3 a11y: bảng cuộn ngang phải tới được bằng bàn
            phím (vùng region tabIndex 0 có nhãn + viền tiêu điểm)
            như mọi bảng khác của cổng; trước đây hai bảng trang chủ
            chỉ bọc div thường nên người dùng bàn phím không cuộn
            được khi bảng tràn ngang trên màn hình hẹp. */}
        <div role="region" aria-label="Bảng kết quả kiểm tra kết nối hệ thống, cuộn ngang để xem thêm cột" tabIndex={0} className={`his-crud-table his-crud-scroll mt-3 w-full min-w-0 max-w-none overflow-x-auto rounded-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 ${mau3EmptyTableCls}`}>
          <AppTable
            caption="Kết quả kiểm tra kết nối hệ thống"
            columns={[
              { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
              { key: 'endpoint', header: 'Nguồn dữ liệu', render: (r) => r.endpoint },
              {
                key: 'status',
                header: 'Trạng thái',
                // Vòng 35 S2 mẫu 3: trạng thái kèm chấm + chữ đầy đủ
                // (một xanh #003087 khi kết nối, đỏ khi lỗi), không
                // chỉ dựa vào màu.
                render: (r) => (
                  <span
                    className={`flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-1.5 break-words text-left text-sm font-bold leading-tight ${
                      r.status === 'Kết nối được' ? 'text-[#003087]' : 'text-[#B91C1C]'
                    }`}
                  >
                    <span aria-hidden="true" className={r.status === 'Kết nối được' ? 'h-2 w-2 shrink-0 rounded-full bg-[#003087]' : 'h-2 w-2 shrink-0 rounded-full bg-red-700'} />
                    <span className="min-w-0 break-words">{r.status}</span>
                  </span>
                ),
              },
              { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
            ]}
            rows={gated.map((g) => ({
              name: g.name,
              endpoint: g.endpoint,
              status: g.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — xem lỗi chi tiết',
              detail: g.status === 'fulfilled' ? g.detail : `${g.detail} ${g.unlock}`,
            }))}
            emptyTitle="Không có kết quả kiểm tra"
          />
        </div>
      </section>

      <section aria-labelledby="trang-chu-du-lieu-tham-chieu-tieu-de" className="mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5">
        <h2 id="trang-chu-du-lieu-tham-chieu-tieu-de" className="border-l-4 border-l-[#003087] pl-3 text-lg font-bold leading-snug text-[#1F2A33]">Dữ liệu tham chiếu thật — cách dùng thuốc</h2>
        <p className="mt-1 text-sm leading-relaxed text-[#5A6B76]">
          Dữ liệu thật từ hệ thống gốc. Đây là dữ liệu tham chiếu chứng minh
          kết nối tới hệ thống gốc còn hoạt động — <strong>không phải</strong> số liệu quản trị của Base Web.
          {formulations ? ` Có ${formatNumber(formulations.length)} dạng bào chế liên hệ cách dùng.` : ''}
        </p>
        {formulations ? null : (
          <div className="mt-3 w-full min-w-0 max-w-none" data-testid="formulations-error">
            <AppAlert tone="warning" title="Chưa tải được dạng bào chế liên hệ cách dùng">
              <p className="min-w-0 break-words leading-relaxed">
                {describeOperationalError(formRes.status === 'rejected' ? friendlyErrorMessage(formRes.reason, '') : '')}
              </p>
            </AppAlert>
            {/* Vòng 55 S3 a11y: liên kết hành động nằm ngoài hộp role="alert". */}
            <p className="mt-3 flex flex-wrap gap-2">
              <Link prefetch={false} href="/" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm bg-[#003087] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
                Thử tải lại trang chủ
              </Link>
              <Link prefetch={false} href="/du-lieu-co-ban/dang-bao-che" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#003087] hover:bg-[#F0F4F5] hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
                Mở danh mục dạng bào chế
              </Link>
            </p>
          </div>
        )}
        {drugs === null ? (
          <div className="mt-3 w-full min-w-0 max-w-none" data-testid="drug-usage-error">
            <AppAlert tone="danger" title="Chưa tải được cách dùng thuốc">
              <p className="min-w-0 break-words leading-relaxed">
                {describeOperationalError(drugRes.status === 'rejected' ? friendlyErrorMessage(drugRes.reason, '') : '')}
                {' '}Trang không hiển thị danh sách rỗng hay tổng số 0 thay cho dữ liệu thật.
              </p>
            </AppAlert>
            {/* Vòng 55 S3 a11y: liên kết hành động nằm ngoài hộp role="alert". */}
            <p className="mt-3 flex flex-wrap gap-2">
              <Link prefetch={false} href={q ? `/?q=${encodeURIComponent(q)}` : '/'} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm bg-[#003087] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
                Thử tải lại trang chủ
              </Link>
              <Link prefetch={false} href="/du-lieu-co-ban/cach-dung-thuoc" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#003087] hover:bg-[#F0F4F5] hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
                Mở danh mục cách dùng thuốc
              </Link>
            </p>
          </div>
        ) : (
          <>
            <form method="get" className="mt-3 flex flex-wrap gap-2" role="search" aria-label="Tìm kiếm cách dùng thuốc">
              <label className="sr-only" htmlFor="q">
                Tìm cách dùng thuốc
              </label>
              <input
                id="q"
                name="q"
                type="search"
                autoComplete="off"
                enterKeyHint="search"
                defaultValue={q}
                placeholder="Tìm theo tên / mã / mã vần…"
                className="min-h-[44px] min-w-0 flex-1 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#1F2A33] outline-none placeholder:text-[#5A6B76] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087]"
              />
              <button type="submit" className="inline-flex min-h-[44px] items-center rounded-sm bg-[#003087] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
                Tìm kiếm
              </button>
              {q ? (
                <Link prefetch={false} href="/" className="inline-flex min-h-[44px] items-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#003087] hover:bg-[#F0F4F5] hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
                  Xóa từ khóa
                </Link>
              ) : null}
            </form>
            <div role="region" aria-label="Bảng danh sách cách dùng thuốc, cuộn ngang để xem thêm cột" tabIndex={0} className={`his-crud-table his-crud-scroll mt-3 w-full min-w-0 max-w-none overflow-x-auto rounded-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 ${mau3EmptyTableCls}`}>
              <AppTable
                caption="Danh sách cách dùng thuốc"
                columns={[
                  { key: 'yfmc', header: 'Tên cách dùng', render: (r) => <EmptyCellText text={r.yfmc?.trim() ?? ''} srText="Chưa có tên cách dùng" /> },
                  { key: 'yfCode', header: 'Mã', render: (r) => <EmptyCellText text={r.yfCode?.trim() ?? ''} srText="Chưa có mã cách dùng" /> },
                  { key: 'py', header: 'Mã vần', render: (r) => <EmptyCellText text={r.py?.trim() ?? ''} srText="Chưa có mã vần" /> },
                ]}
                rows={pageRows.map((r) => ({ yfmc: r.yfmc, yfCode: r.yfCode, py: r.py }))}
                emptyTitle={q ? 'Không tìm thấy cách dùng thuốc nào' : 'Chưa có cách dùng thuốc'}
              />
            </div>
            {/* Vòng 43 S1: nhãn trạng thái trang không gắn aria-current (không phải liên kết); không từ khóa thì không gắn q rỗng vào URL phân trang. */}
            <nav aria-label="Phân trang cách dùng thuốc" className="mt-2 flex flex-wrap items-center gap-x-1 text-sm text-[#5A6B76]">
              <span>Trang {formatNumber(currentPage)}/{formatNumber(totalPages)} — tổng {formatNumber(filtered?.length ?? 0)} mục.</span>
              {currentPage > 1 ? (
                <>
                  {' '}
                  <Link prefetch={false} aria-label={`Trang trước, tới trang ${currentPage - 1} của danh sách cách dùng thuốc`} href={q ? `/?q=${encodeURIComponent(q)}&page=${currentPage - 1}` : `/?page=${currentPage - 1}`} className="inline-flex min-h-[44px] items-center rounded-sm px-2 font-medium text-[#003087] underline hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
                    Trang trước
                  </Link>
                </>
              ) : null}
              {currentPage < totalPages ? (
                <>
                  {' '}
                  <Link prefetch={false} aria-label={`Trang sau, tới trang ${currentPage + 1} của danh sách cách dùng thuốc`} href={q ? `/?q=${encodeURIComponent(q)}&page=${currentPage + 1}` : `/?page=${currentPage + 1}`} className="inline-flex min-h-[44px] items-center rounded-sm px-2 font-medium text-[#003087] underline hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
                    Trang sau
                  </Link>
                </>
              ) : null}
            </nav>
          </>
        )}
      </section>
    </Shell>
  );
}
