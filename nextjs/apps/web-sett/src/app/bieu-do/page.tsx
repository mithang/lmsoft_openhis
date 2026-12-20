import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-230: mặc định năm/tháng hiện tại, không cứng 2026/10.
  // dot-2044: theo lịch bệnh viện ICT — getter local trên server UTC
  // lùi 1 tháng (cả năm lúc giao thừa) sáng ngày 01 00:00-06:59 ICT.
  const nowParts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: 'numeric',
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  );
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Biểu đồ lượt khám thật</h1>
      <p className="mt-1 text-sm text-slate-600">Lượt khám ngoại trú/nội trú theo tháng thật từ dữ liệu gốc. Các biểu đồ mẫu cứng của nhà cung cấp không chuyển đổi (chặn cứng giữ nguyên).</p>
      <SettParityPanel sections={[
        { title: 'Lượt khám ngoại trú theo tháng', action: 'Highcharts_GetVisitNum', autoLoad: true,
          fields: [],
          columns: [{ key: 'thang', label: 'Tháng' }, { key: 'luot', label: 'Lượt khám' }] },
        { title: 'Lượt nhập viện theo tháng', action: 'Highcharts_GetInpatientVisitNum', autoLoad: true,
          fields: [],
          columns: [{ key: 'thang', label: 'Tháng' }, { key: 'luot', label: 'Lượt nhập viện' }] },
        { title: 'Chỉ số hiệu suất theo tháng', action: 'Echarts_SelectPerformanceIndicator', autoLoad: true,
          fields: [{ name: 'year', label: 'Năm', type: 'number', step: '1', defaultValue: nowParts.year }],
          columns: [{ key: 'thang', label: 'Tháng' }, { key: 'tongLuot', label: 'Tổng lượt' }, { key: 'binhQuanNgay', label: 'Bình quân/ngày' }] },
        { title: 'Chỉ số hiệu suất theo ngày', action: 'Echarts_PerformanceMonthIndicator',
          fields: [{ name: 'year', label: 'Năm', type: 'number', step: '1', defaultValue: nowParts.year }, { name: 'month', label: 'Tháng', type: 'number', step: '1', defaultValue: nowParts.month }],
          columns: [{ key: 'ngay', label: 'Ngày' }, { key: 'tongLuot', label: 'Tổng lượt' }] },
      ]} />
    </Shell>
  );
}
