import { AppAlert, AppTable } from '@his-next/ui-web';
import { formatNumber } from '@his-next/i18n';
import { isVisitNumEmpty, validateVisitNumData, type VisitNumData } from '@/lib/visit-num';

/**
 * Biểu đồ số lượng người khám 12 tháng (Home/GetVisitNum) — dot-161.
 * Dữ liệu thật từ HOSP.API Home_GetVisitNum qua BFF; vẽ đường SVG ngoại
 * trú/nội trú + bảng 12 tháng (đệm 0 tháng thiếu như bản .NET gốc).
 * API lỗi -> alert lỗi thật, không vẽ số bịa. Backend trả data null
 * (root) -> ghi rõ không thống kê, bảng đệm 0 như gốc.
 */
export function VisitNumChart({ data: rawData, error }: { data: VisitNumData | null; error?: string }) {
  // dot-2510 (review71 A077): khong tin typed tran — du lieu lech
  // bat bien (thieu/trung thang, tổng lech sum, am/le) hien alert
  // loi that thay vi ve duong/bang so gia.
  const data = validateVisitNumData(rawData);
  if (!data) {
    return (
      <div className="mt-3" data-testid="visit-num-error">
        <AppAlert tone="danger" title="Chưa tải được số lượng người khám">
          {typeof error === 'string' && error.trim()
            ? error.trim()
            : rawData
              ? 'Dữ liệu số lượng người khám không hợp lệ'
              : 'Không rõ lỗi'}{' '}
          — chưa kết nối được hệ thống gốc, vui lòng thử lại hoặc liên hệ quản trị.
        </AppAlert>
      </div>
    );
  }
  const max = Math.max(1, ...data.months.flatMap((m) => [m.outpatient, m.inpatient]));
  const W = 720;
  const H = 220;
  const PAD = 28;
  const x = (i: number) => PAD + (i * (W - PAD * 2)) / 11;
  const y = (v: number) => H - PAD - (v / max) * (H - PAD * 2);
  const line = (key: 'outpatient' | 'inpatient') =>
    data.months.map((m, i) => `${x(i)},${y(m[key])}`).join(' ');
  return (
    <div className="his-surface mt-3" data-testid="visit-num-chart">
      {!data.hasData ? (
        <AppAlert tone="info" title="Tài khoản này không có số liệu thống kê">
          Hệ thống gốc không trả dữ liệu cho tài khoản hiện tại. Bảng dưới đệm 0
          như bản gốc, không phải số liệu thật của cơ sở.
        </AppAlert>
      ) : null}
      {/* dot-2473: nhan panel goc Default.cshtml "Thong ke loai
          kham" + trang thai rong doughnut tổng 0 (cau goc). */}
      <h3 className="mt-3 text-base font-semibold text-slate-900">Thống kê loại khám</h3>
      {isVisitNumEmpty(data) ? (
        <p className="mt-2 text-sm text-slate-600" data-testid="visit-num-empty">
          Chưa có số liệu lượt khám để vẽ biểu đồ.
        </p>
      ) : null}
      <p className="mt-2 text-sm text-slate-600">
        Tổng 12 tháng năm hiện tại: ngoại trú <strong>{formatNumber(data.outpatientTotal)} người</strong>, nội trú{' '}
        <strong>{formatNumber(data.inpatientTotal)} người</strong> (phạm vi theo tài khoản đăng nhập).
      </p>
      <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Biểu đồ đường số lượng người khám 12 tháng (cuộn ngang)">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="min-w-[560px] w-full"
          role="img"
          aria-label={`Biểu đồ đường số lượng người khám 12 tháng: ngoại trú tổng ${data.outpatientTotal}, nội trú tổng ${data.inpatientTotal}`}
        >
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#cbd5e1" />
          <polyline points={line('outpatient')} fill="none" stroke="#0f766e" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          <polyline points={line('inpatient')} fill="none" stroke="#d97706" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {data.months.map((m, i) => (
            <g key={m.month}>
              <circle cx={x(i)} cy={y(m.outpatient)} r="3" fill="#0f766e" />
              <circle cx={x(i)} cy={y(m.inpatient)} r="3" fill="#d97706" />
              <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#475569">
                {m.month} Tháng
              </text>
            </g>
          ))}
        </svg>
      </div>
      <p className="mt-1 flex flex-wrap gap-4 text-sm text-slate-600">
        <span>
          <span aria-hidden="true" className="mr-1 inline-block h-2 w-4 rounded bg-teal-700" />
          Ngoại trú
        </span>
        <span>
          <span aria-hidden="true" className="mr-1 inline-block h-2 w-4 rounded bg-amber-600" />
          Nội trú
        </span>
      </p>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Số lượng người khám theo tháng (ngoại trú / nội trú) (cuộn ngang)">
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
