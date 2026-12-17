import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-155 Sett phần 2 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu quyết toán</h1>
      <p className="mt-1 text-sm text-slate-600">Quyết toán ngoại trú thật theo hóa đơn/bệnh án/mã quyết toán.</p>
      <SettParityPanel sections={[
        { title: 'Tra cứu quyết toán', action: 'Refund_btnQueryFph', autoLoad: true,
          fields: [{ name: 'kh', label: 'Hóa đơn / bệnh án / mã quyết toán / họ tên' }],
          columns: [{ key: 'jsnm', label: 'Mã quyết toán' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }, { key: 'fph', label: 'Hóa đơn' }, { key: 'jszt', label: 'Trạng thái' }, { key: 'CreateTime', label: 'Ngày' }] },
      ]} />
    </Shell>
  );
}
