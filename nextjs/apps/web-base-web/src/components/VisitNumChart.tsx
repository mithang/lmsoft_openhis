import Link from 'next/link';
import { AppTable } from '@his-next/ui-web';
import { mau3EmptyTableCls } from '@/components/Mau3States';
// Vòng 46 S2: cảnh báo mẫu 3 trắng trong, một xanh — không nền phấn nhiều màu của hộp dùng chung.
import { Mau3Alert as AppAlert } from '@/components/Mau3Alert';
import { formatNumber } from '@his-next/i18n';
import type { VisitNumData } from '@/lib/visit-num';

/**
 * dot-3387 (slice 6/6 vòng 7 web-base-web): diễn giải lỗi vận hành
 * thành tiếng Việt có dấu cho trang chủ + /co-so. Mã kỹ thuật gốc
 * (ví dụ IDENTITY_SIG_INVALID) được giữ để quản trị tra cứu, nhưng
 * câu chính luôn nói rõ nguyên nhân vận hành và việc cần làm; không
 * Vòng 13 slice 2: lưới ngang + nhãn trục tung, chú thích điểm
 * dữ liệu khi di chuột, chú giải nội trú nét đứt khớp đường vẽ,
 * nhãn tháng đầy đủ có dấu. Không đổi dữ liệu/logic.
 * bao giờ thay dữ liệu chưa tải được bằng số 0 hay danh sách rỗng
 * giả. Chỉ trình bày — không đổi logic gọi API/route.
 */
export function describeOperationalError(raw?: string | null): string {
  const detail = (raw ?? '').trim();
  if (/IDENTITY_SIG_INVALID|identity[_ -]?sig|chữ ký danh tính/i.test(detail)) {
    return 'Máy chủ chưa xác thực được danh tính của phiên làm việc nên chưa trả dữ liệu thật. Đây là lỗi xác thực/cấu hình phía máy chủ, không phải do thao tác của bạn và không có nghĩa là số liệu bằng 0. Hãy thử tải lại; nếu vẫn lỗi, báo quản trị hệ thống kiểm tra cấu hình ký danh tính giữa các máy chủ và gửi kèm mã lỗi IDENTITY_SIG_INVALID.';
  }
  if (/\b401\b|\b403\b|unauthorized|forbidden|không có quyền|chưa đăng nhập/i.test(detail)) {
    return 'Phiên làm việc hoặc mã truy cập dịch vụ chưa được hệ thống gốc chấp nhận nên dữ liệu thật chưa tải được. Hãy thử tải lại; nếu vẫn lỗi, đăng nhập lại hoặc báo quản trị hệ thống kiểm tra quyền truy cập của tài khoản.';
  }
  if (/\b502\b|\b503\b|\b504\b|bad gateway|service unavailable|gateway timeout/i.test(detail)) {
    return 'Hệ thống gốc đang không phản hồi hoặc phản hồi quá lâu nên dữ liệu thật chưa tải được. Hãy chờ ít phút rồi thử tải lại; nếu vẫn lỗi, báo quản trị hệ thống kiểm tra tình trạng máy chủ gốc.';
  }
  if (/không kết nối được máy chủ|phản hồi quá lâu/i.test(detail)) {
    return `${detail.replace(/\.?$/, '.')} Dữ liệu thật chưa tải được nên trang không hiển thị số 0 thay thế.`;
  }
  if (detail && /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i.test(detail)) {
    return detail;
  }
  return detail
    ? `Chưa tải được dữ liệu thật từ hệ thống gốc. Hãy thử tải lại; nếu vẫn lỗi, báo quản trị hệ thống và gửi kèm chi tiết kỹ thuật: ${detail}`
    : 'Chưa tải được dữ liệu thật từ hệ thống gốc và máy chủ không trả chi tiết lỗi. Hãy thử tải lại; nếu vẫn lỗi, báo quản trị hệ thống kiểm tra tình trạng kết nối.';
}

/**
 * Biểu đồ số lượng người khám 12 tháng (Home/GetVisitNum) — dot-161.
 * Dữ liệu thật từ HOSP.API Home_GetVisitNum qua BFF; vẽ đường SVG ngoại
 * trú/nội trú + bảng 12 tháng. dot-3387: API lỗi hoặc hệ thống gốc
 * không trả số liệu thì hiện cảnh báo tiếng Việt có dấu kèm nút thử
 * lại/điều hướng, KHÔNG vẽ biểu đồ/bảng số 0 giả.
 */
/**
 * Vòng 56 S2: đệm trái tối thiểu cho nhãn trục tung của biểu đồ
 * số người khám. Nhãn cỡ chữ 14 (vòng 85), hệ số 7,5px/ký tự
 * vẫn đủ vì chữ số rộng khoảng 7,8px còn dấu chấm nghìn hẹp
 * hơn nhiều nên nhãn thật luôn ngắn hơn ước lượng; cộng 6px
 * khoảng cách tới trục và
 * 6px lề mép trái, không bao giờ nhỏ hơn đệm cũ 52 để biểu đồ
 * số nhỏ giữ nguyên hình. Hàm thuần để test khóa ngưỡng cắt chữ.
 */
export function visitNumChartPadLeft(tickLabels: string[]): number {
  const longest = Math.max(0, ...tickLabels.map((label) => label.length));
  return Math.max(52, Math.ceil(longest * 7.5) + 12);
}

export function VisitNumChart({ data, error }: { data: VisitNumData | null; error?: string }) {
  if (!data || !data.hasData) {
    return (
      <div className="mt-3 w-full min-w-0 max-w-none bg-white text-left" data-testid="visit-num-error">
        <AppAlert tone={data ? 'info' : 'danger'} title={data ? 'Chưa có số liệu người khám cho tài khoản này' : 'Chưa tải được số lượng người khám'}>
          <p className="min-w-0 break-words leading-relaxed">
            {data
              ? 'Hệ thống gốc không trả số liệu thống kê cho tài khoản hiện tại. Trang không hiển thị biểu đồ hay bảng số 0 thay thế vì đó không phải số liệu thật của cơ sở.'
              : describeOperationalError(error)}
          </p>
        </AppAlert>
        {/* Vòng 51 S3 a11y: liên kết hành động nằm ngoài Mau3Alert role="alert", vùng live assertive chỉ bọc câu chữ. */}
        <p className="mt-3 flex flex-wrap gap-2">
            <Link prefetch={false} href="/" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm bg-[#003087] shadow-none transition hover:bg-[#00215C] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 focus-visible:forced-colors:outline-[Highlight]">
              Thử tải lại trang chủ
            </Link>
            <Link prefetch={false} href="/#trang-thai-ket-noi" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#003087] hover:bg-[#F0F4F5] hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 focus-visible:forced-colors:outline-[Highlight]">
              Xem trạng thái kết nối
            </Link>
          </p>
      </div>
    );
  }
  // Vòng 43 S4: fail-closed ngay tại nơi vẽ — payload sai shape
  // (tháng thiếu/lệch, số âm/NaN/lẻ, tổng không khớp tháng) hiện
  // lỗi tiếng Việt có dấu thay vì vẽ đường/bảng số sai.
  if (!isValidVisitNumData(data)) {
    return (
      <div className="mt-3 w-full min-w-0 max-w-none bg-white text-left" data-testid="visit-num-error">
        <AppAlert tone="danger" title="Chưa tải được số lượng người khám">
          <p className="min-w-0 break-words leading-relaxed">
            Dữ liệu số lượng người khám trả về không đúng định dạng nên trang không hiển thị biểu đồ hay bảng số liệu. Hãy thử tải lại; nếu vẫn lỗi, báo quản trị hệ thống kiểm tra dữ liệu thống kê từ hệ thống gốc.
          </p>
        </AppAlert>
        {/* Vòng 51 S3 a11y: liên kết hành động nằm ngoài Mau3Alert role="alert", vùng live assertive chỉ bọc câu chữ. */}
        <p className="mt-3 flex flex-wrap gap-2">
            <Link prefetch={false} href="/" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm bg-[#003087] shadow-none transition hover:bg-[#00215C] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 focus-visible:forced-colors:outline-[Highlight]">
              Thử tải lại trang chủ
            </Link>
            <Link prefetch={false} href="/#trang-thai-ket-noi" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#003087] hover:bg-[#F0F4F5] hover:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 focus-visible:forced-colors:outline-[Highlight]">
              Xem trạng thái kết nối
            </Link>
          </p>
      </div>
    );
  }
  const max = Math.max(1, ...data.months.flatMap((m) => [m.outpatient, m.inpatient]));
  const W = 720;
  const H = 220;
  // Vòng 56 S2 mẫu 3: đệm trái của biểu đồ tính theo nhãn trục
  // tung dài nhất thay vì cố định 52 — nhãn căn phải tại x=46 nên
  // khi số khám tháng đạt 100.000 (nhãn 7 ký tự, rộng khoảng
  // 50px ở cỡ chữ 12) chữ số đầu bị cắt khỏi mép trái SVG, số
  // càng lớn càng mất nhiều chữ số và người xem đọc sai thang.
  // Đệm phải 36 thay vì 28 để nhãn "Tháng 12" căn giữa tại điểm
  // cuối không chạm mép phải. Màu trắng/xám/một xanh #003087,
  // dữ liệu, nhãn truy cập và data-testid giữ nguyên.
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const tickLabels = ticks.map((f) => formatNumber(Math.round(max * f)));
  const PAD_LEFT = visitNumChartPadLeft(tickLabels);
  const PAD_RIGHT = 36;
  const PAD_Y = 52;
  const x = (i: number) => PAD_LEFT + (i * (W - PAD_LEFT - PAD_RIGHT)) / 11;
  const y = (v: number) => H - PAD_Y - (v / max) * (H - PAD_Y * 2);
  const line = (key: 'outpatient' | 'inpatient') =>
    data.months.map((m, i) => `${x(i)},${y(m[key])}`).join(' ');
  // Vòng 71 S3 a11y forced-colors: viền tiêu điểm 4 liên kết +
  // 2 vùng cuộn ép Highlight (ring box-shadow bị gỡ); chuỗi
  // ngoại trú Highlight/nội trú GrayText cả đường, điểm, ô mẫu
  // chú giải và vạch thẻ tổng, lưới GrayText, trục/chữ
  // CanvasText — không còn hai chuỗi cùng CanvasText, ô mẫu
  // nét liền không biến mất khi nền màu bị ép về Canvas.
  // Vòng 67 S2 mẫu 3: ba khung gốc (hai lỗi, một biểu đồ), dải
  // đầu, lưới tổng, khung vẽ và hàng chú giải trắng trải hết
  // chiều ngang căn trái; vạch trái thẻ tổng giữ một xanh cho
  // ngoại trú, xám nét đứt nội trú phân biệt chuỗi dữ liệu.
  // Vòng 35 S2 mẫu 3: trắng/xám + một xanh #003087 (nội trú xám nét
  // đứt), bỏ vạch gradient trên thẻ tổng. Vòng 28 S3 (senior tự duyệt,
  // docs/round28-s3-premium.md): dòng phân loại + huy hiệu phạm vi,
  // tổng ngoại trú/nội trú thành thẻ số liệu trắng viền xám
  // (số thật đã tải, định dạng vi-VN đều cột), khung biểu đồ/bảng
  // viền trên xanh nhấn, chú giải thành chip ≥44px ghi rõ kiểu nét
  // bằng chữ. Không đổi dữ liệu, nhãn truy cập hay data-testid.
  // Vòng 77 S3 a11y: vạch trái huy hiệu/ghi chú rỗng/chip chú
  // giải có Highlight (xám nội trú GrayText) ở forced-colors.
  // Vòng 85 S2 mẫu 3: chữ SVG biểu đồ (tiêu đề trục, nhãn
  // trục tung, nhãn tháng) từ 12–13 lên sàn 14px như mọi chữ
  // hiển thị khác của cổng (vòng 82–83 quét text-xs nên sót
  // thuộc tính fontSize); đệm trái động vòng 56 vẫn đủ cho
  // nhãn ở cỡ 14, giữ nguyên hình học/màu/dữ liệu/aria.
  // Vòng 74 S2 mẫu 3: huy hiệu phạm vi và hai chip chú giải
  // thành hàng trắng hết ngang căn trái vạch trái (nội trú
  // xám phân biệt chuỗi); nét đứt chỉ còn mẫu nét nội trú.
  return (
    <div className="mt-3 w-full min-w-0 max-w-none bg-white text-left" data-testid="visit-num-chart">
      <div className="mt-2 flex w-full min-w-0 max-w-none flex-col items-start gap-3 bg-white text-left">
        <p className="border-l-4 border-l-[#003087] pl-3 forced-colors:border-l-[Highlight] text-sm font-bold uppercase tracking-[0.08em] text-[#003087]">
          Thống kê · 12 tháng
        </p>
        <span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-1 text-left text-sm font-bold text-[#003087] shadow-none forced-colors:border-l-[Highlight]">
          <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#003087] forced-colors:bg-[Highlight]" />
          Theo tài khoản đăng nhập
        </span>
      </div>
      {data.outpatientTotal === 0 && data.inpatientTotal === 0 ? (
        // Vòng 62 S2 mẫu 3: ghi chú số 0 thật bỏ nền xám phủ
        // khối và chữ xanh toàn đoạn, về hộp trắng trải hết
        // chiều ngang, viền xám mảnh, vạch trái một xanh
        // #003087, chữ thật tối căn trái như hộp rỗng các vòng
        // 55–61; màu chữ hộp ngoài giữ #003087 để vạch
        // currentColor của globals.css đúng một xanh. Giữ
        // nguyên điều kiện, câu chữ và data-testid.
        <p data-testid="visit-num-empty-note" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none forced-colors:border-l-[Highlight]">
          <span className="min-w-0 break-words text-[#212B32] [overflow-wrap:anywhere]">Hệ thống gốc đã trả số liệu nhưng chưa ghi nhận lượt khám ngoại trú hay nội trú nào trong 12 tháng đang hiển thị. Các số 0 dưới đây là số liệu thật hệ thống trả về, không phải số liệu mẫu.</span>
        </p>
      ) : null}
      <dl className="mt-3 grid w-full min-w-0 max-w-none gap-3 text-left sm:grid-cols-2">
        <div className="min-h-[44px] w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white p-4 shadow-none forced-colors:border-l-[Highlight]">
          <dt className="flex min-w-0 items-center gap-2 break-words text-sm font-bold uppercase tracking-[0.08em] text-[#5A6B76]">
            <span aria-hidden="true" className="h-1.5 w-6 shrink-0 bg-[#003087] forced-colors:bg-[Highlight]" />
            Tổng ngoại trú — nét liền
          </dt>
          <dd className="mt-1 break-words text-2xl font-extrabold tabular-nums text-[#003087]">
            {formatNumber(data.outpatientTotal)} <span className="text-sm font-bold text-[#5A6B76]">người</span>
          </dd>
        </div>
        <div className="min-h-[44px] w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#768692] bg-white p-4 shadow-none forced-colors:border-l-[GrayText]">
          <dt className="flex min-w-0 items-center gap-2 break-words text-sm font-bold uppercase tracking-[0.08em] text-[#5A6B76]">
            <span aria-hidden="true" className="h-0 w-6 shrink-0 border-t-[3px] border-dashed border-[#768692] forced-colors:border-[GrayText]" />
            Tổng nội trú — nét đứt
          </dt>
          <dd className="mt-1 break-words text-2xl font-extrabold tabular-nums text-[#003087]">
            {formatNumber(data.inpatientTotal)} <span className="text-sm font-bold text-[#5A6B76]">người</span>
          </dd>
        </div>
      </dl>
      <div role="region" aria-label="Biểu đồ số lượng người khám 12 tháng" tabIndex={0} className="mt-3 w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#D0D7DE] bg-white p-2 border-t-4 border-t-[#003087] shadow-none forced-colors:border-t-[Highlight] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto min-w-[560px] max-w-full w-full"
          role="img"
          aria-label={`Biểu đồ đường số lượng người khám 12 tháng: ngoại trú tổng ${formatNumber(data.outpatientTotal)} người, nội trú tổng ${formatNumber(data.inpatientTotal)} người`}
        >
          {/* Vòng 93 S3 a11y: chữ trục + nhóm điểm tháng aria-hidden
              như nhãn tick cùng SVG — số liệu tới qua aria-label tổng
              của role="img" và bảng tháng dưới, tránh đọc rời rạc
              từng nhãn tháng không kèm số; tooltip chuột giữ nguyên. */}
          <text x={PAD_LEFT} y={16} fontSize="14" fontWeight="600" fill="#5A6B76" aria-hidden="true" className="forced-colors:[fill:CanvasText]">Số người</text>
          {ticks.map((f, tickIndex) => (
            <g key={f} aria-hidden="true">
              <line x1={PAD_LEFT} y1={y(max * f)} x2={W - PAD_RIGHT} y2={y(max * f)} stroke="#D0D7DE" strokeWidth="1" className="forced-colors:[stroke:GrayText]" />
              <text x={PAD_LEFT - 6} y={y(max * f) + 4} textAnchor="end" fontSize="14" fill="#5A6B76" className="forced-colors:[fill:CanvasText]">
                {tickLabels[tickIndex]}
              </text>
            </g>
          ))}
          <line x1={PAD_LEFT} y1={H - PAD_Y} x2={W - PAD_RIGHT} y2={H - PAD_Y} stroke="#768692" className="forced-colors:[stroke:CanvasText]" />
          <polyline points={line('outpatient')} fill="none" stroke="#003087" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="forced-colors:[stroke:Highlight]" />
          <polyline points={line('inpatient')} fill="none" stroke="#768692" strokeWidth="2.5" strokeDasharray="6 3" strokeLinecap="round" strokeLinejoin="round" className="forced-colors:[stroke:GrayText]" />
          {data.months.map((m, i) => (
            <g key={m.month} aria-hidden="true">
              <title>{`Tháng ${m.month}: ngoại trú ${formatNumber(m.outpatient)} người, nội trú ${formatNumber(m.inpatient)} người`}</title>
              <circle cx={x(i)} cy={y(m.outpatient)} r="3.5" fill="#003087" stroke="#FFFFFF" strokeWidth="1.5" className="forced-colors:[fill:Highlight] forced-colors:[stroke:Canvas]" />
              <circle cx={x(i)} cy={y(m.inpatient)} r="3.5" fill="#768692" stroke="#FFFFFF" strokeWidth="1.5" className="forced-colors:[fill:GrayText] forced-colors:[stroke:Canvas]" />
              <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="14" fill="#5A6B76" className="forced-colors:[fill:CanvasText]">
                Tháng {m.month}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <p className="mt-2 flex w-full min-w-0 max-w-none flex-col gap-2 bg-white text-left text-sm font-semibold text-[#003087]">
        <span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-1 text-left shadow-none forced-colors:border-l-[Highlight]">
          <span aria-hidden="true" className="h-1.5 w-6 shrink-0 bg-[#003087] forced-colors:bg-[Highlight]" />
          Ngoại trú — nét liền
        </span>
        <span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#768692] bg-white px-3 py-1 text-left shadow-none forced-colors:border-l-[GrayText]">
          <span aria-hidden="true" className="h-0 w-6 shrink-0 border-t-[3px] border-dashed border-[#768692] forced-colors:border-[GrayText]" />
          Nội trú — nét đứt
        </span>
      </p>
      {/* Vòng 50 S2 mẫu 3: bảng trắng một viền, đầu bảng xám nhạt #f0f4f5 chữ tối, bỏ khung slate bo góc của AppTable dùng chung lồng trong khung ngoài (hai viền) như lưới BaseCrud/ChargeFee/ServerPaged; không đổi dữ liệu, nhãn truy cập hay data-testid. */}
      <div role="region" aria-label="Bảng số lượng người khám theo tháng" tabIndex={0} className={`his-crud-table his-crud-scroll mt-3 max-w-full overflow-x-auto rounded-sm border border-[#D0D7DE] bg-white border-t-4 border-t-[#003087] shadow-none forced-colors:border-t-[Highlight] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] w-full [&_table]:w-full [&_table]:!bg-white [&_thead_th]:!bg-[#f0f4f5] [&_thead_th]:![background-image:none] [&_thead_th]:!text-[#212b32] [&_thead_th]:!border-b [&_thead_th]:!border-[#d0d7de] [&_tbody_tr]:!bg-white [&_tbody_tr:hover]:!bg-[#f0f4f5] [&_tbody_tr:focus-within_td]:!bg-[#f0f4f5] [&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec] [&_tbody_td]:!text-[#212b32] [&>div]:!rounded-none [&>div]:!border-0 ${mau3EmptyTableCls}`}>
        <AppTable
          caption="Số lượng người khám theo tháng (ngoại trú / nội trú)"
          columns={[
            { key: 'month', header: 'Tháng', render: (r) => `Tháng ${r.month}` },
            { key: 'outpatient', header: 'Ngoại trú', render: (r) => formatNumber(r.outpatient) },
            { key: 'inpatient', header: 'Nội trú', render: (r) => formatNumber(r.inpatient) },
          ]}
          rows={data.months}
          emptyTitle="Chưa có số liệu người khám"
        />
      </div>
    </div>
  );
}

/**
 * Vòng 43 S4: kiểm tra shape lúc chạy trước khi vẽ (fail-closed).
 * Chỉ dữ liệu đủ 12 tháng đúng thứ tự 1..12, số người là số nguyên
 * không âm và tổng khớp từng tháng mới được vẽ; mọi lệch chuẩn
 * (kể cả NaN/chuỗi lọt qua kiểu tĩnh) đều về trạng thái lỗi.
 * Đặt cuối tệp để giữ thứ tự khóa cũ dot3387.
 */
export function isValidVisitNumData(data: VisitNumData | null | undefined): data is VisitNumData {
  try {
    if (!data || typeof data !== 'object' || data.hasData !== true) return false;
    if (!Array.isArray(data.months) || data.months.length !== 12) return false;
    let outpatientSum = 0;
    let inpatientSum = 0;
    for (let i = 0; i < 12; i += 1) {
      const m = data.months[i];
      if (!m || typeof m !== 'object' || m.month !== i + 1) return false;
      if (!Number.isSafeInteger(m.outpatient) || m.outpatient < 0) return false;
      if (!Number.isSafeInteger(m.inpatient) || m.inpatient < 0) return false;
      outpatientSum += m.outpatient;
      inpatientSum += m.inpatient;
    }
    return data.outpatientTotal === outpatientSum && data.inpatientTotal === inpatientSum;
  } catch {
    return false;
  }
}
