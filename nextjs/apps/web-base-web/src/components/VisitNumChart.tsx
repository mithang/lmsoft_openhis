import Link from 'next/link';
import { AppAlert, AppTable } from '@his-next/ui-web';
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
export function VisitNumChart({ data, error }: { data: VisitNumData | null; error?: string }) {
  if (!data || !data.hasData) {
    return (
      <div className="mt-3 min-w-0 max-w-full" data-testid="visit-num-error">
        <AppAlert tone={data ? 'info' : 'danger'} title={data ? 'Chưa có số liệu người khám cho tài khoản này' : 'Chưa tải được số lượng người khám'}>
          <p className="min-w-0 break-words leading-relaxed">
            {data
              ? 'Hệ thống gốc không trả số liệu thống kê cho tài khoản hiện tại. Trang không hiển thị biểu đồ hay bảng số 0 thay thế vì đó không phải số liệu thật của cơ sở.'
              : describeOperationalError(error)}
          </p>
          <p className="mt-3 flex flex-wrap gap-2">
            <Link prefetch={false} href="/" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] bg-[image:var(--his-gradient-primary)] shadow-[0_4px_14px_rgb(10_92_140/0.25)] transition hover:bg-[image:var(--his-gradient-primary-hover)] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2">
              Thử tải lại trang chủ
            </Link>
            <Link prefetch={false} href="/#trang-thai-ket-noi" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-bg)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2">
              Xem trạng thái kết nối
            </Link>
          </p>
        </AppAlert>
      </div>
    );
  }
  const max = Math.max(1, ...data.months.flatMap((m) => [m.outpatient, m.inpatient]));
  const W = 720;
  const H = 220;
  const PAD = 52;
  const x = (i: number) => PAD + (i * (W - PAD - 28)) / 11;
  const y = (v: number) => H - PAD - (v / max) * (H - PAD * 2);
  const line = (key: 'outpatient' | 'inpatient') =>
    data.months.map((m, i) => `${x(i)},${y(m[key])}`).join(' ');
  return (
    <div className="mt-3 min-w-0 max-w-full" data-testid="visit-num-chart">
      <p className="mt-2 break-words text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
        Tổng 12 tháng năm hiện tại: ngoại trú <strong className="text-[var(--his-ocean-deep)]">{formatNumber(data.outpatientTotal)} người</strong>, nội trú{' '}
        <strong className="text-[var(--his-ocean-deep)]">{formatNumber(data.inpatientTotal)} người</strong> (phạm vi theo tài khoản đăng nhập).
      </p>
      <div role="region" aria-label="Biểu đồ số lượng người khám 12 tháng" tabIndex={0} className="mt-2 max-w-full overflow-x-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-2 shadow-[0_4px_14px_rgb(7_59_92/0.08)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto min-w-[560px] max-w-full w-full"
          role="img"
          aria-label={`Biểu đồ đường số lượng người khám 12 tháng: ngoại trú tổng ${formatNumber(data.outpatientTotal)} người, nội trú tổng ${formatNumber(data.inpatientTotal)} người`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f} aria-hidden="true">
              <line x1={PAD} y1={y(max * f)} x2={W - 28} y2={y(max * f)} stroke="#D7E6EF" strokeWidth="1" />
              <text x={PAD - 6} y={y(max * f) + 4} textAnchor="end" fontSize="11" fill="#476274">
                {formatNumber(Math.round(max * f))}
              </text>
            </g>
          ))}
          <line x1={PAD} y1={H - PAD} x2={W - 28} y2={H - PAD} stroke="#5F8DAB" />
          <polyline points={line('outpatient')} fill="none" stroke="#0A5C8C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={line('inpatient')} fill="none" stroke="#1283C3" strokeWidth="2.5" strokeDasharray="6 3" strokeLinecap="round" strokeLinejoin="round" />
          {data.months.map((m, i) => (
            <g key={m.month}>
              <title>{`Tháng ${m.month}: ngoại trú ${formatNumber(m.outpatient)} người, nội trú ${formatNumber(m.inpatient)} người`}</title>
              <circle cx={x(i)} cy={y(m.outpatient)} r="3.5" fill="#0A5C8C" stroke="#FFFFFF" strokeWidth="1.5" />
              <circle cx={x(i)} cy={y(m.inpatient)} r="3.5" fill="#1283C3" stroke="#FFFFFF" strokeWidth="1.5" />
              <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#476274">
                Tháng {m.month}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <p className="mt-1 flex flex-wrap gap-4 text-sm text-[var(--his-ocean-text-muted)]">
        <span>
          <span aria-hidden="true" className="mr-1 inline-block h-2 w-4 rounded bg-[var(--his-ocean-primary)]" />
          Ngoại trú
        </span>
        <span>
          <span aria-hidden="true" className="mr-1 inline-block h-2 w-5 align-middle rounded bg-[var(--his-ocean-accent)] border-t-[3px] border-dashed border-white" />
          Nội trú
        </span>
      </p>
      <div role="region" aria-label="Bảng số lượng người khám theo tháng" tabIndex={0} className="his-crud-table his-crud-scroll mt-3 max-w-full overflow-x-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white shadow-[0_4px_14px_rgb(7_59_92/0.08)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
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
