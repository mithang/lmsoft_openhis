import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-155 Sett phần 2 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hoàn tiền nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Quyết toán nội trú zy_js thật và hoàn tiền ghi sổ (bản sao jszt=2). Hoàn qua cổng thanh toán gốc chưa khả dụng.</p>
      <SettParityPanel sections={[
        { title: 'Quyết toán nội trú theo số nội trú', action: 'InpatientRefund_InpatientRefundQuery',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)', defaultValue: '01000' }],
          columns: [{ key: 'jsnm', label: 'jsnm' }, { key: 'zyh', label: 'Số nội trú' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }, { key: 'fph', label: 'Hóa đơn' }, { key: 'jszt', label: 'Trạng thái' }] },
        { title: 'Hoàn tiền nội trú', action: 'InpatientRefund_SaveRefund', submitLabel: 'Hoàn tiền', confirm: 'Hoàn tiền quyết toán nội trú này?',
          fields: [{ name: 'jsnm', label: 'jsnm cần hoàn', type: 'number' }],
          columns: [{ key: 'cancelJsnm', label: 'jsnm hoàn' }, { key: 'cxjsnm', label: 'jsnm gốc' }, { key: 'zyh', label: 'Số nội trú' }, { key: 'zje', label: 'Số tiền' }] },
      ]} />
    </Shell>
  );
}
