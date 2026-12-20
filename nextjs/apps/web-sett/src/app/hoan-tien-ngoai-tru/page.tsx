import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-155 Sett phần 2 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hoàn tiền ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Hóa đơn/quyết toán thật và hoàn tiền ghi sổ (bản ghi đảo ngược như hệ thống gốc). Hoàn qua cổng thanh toán gốc chưa khả dụng — đối soát thủ công.</p>
      <SettParityPanel sections={[
        { title: 'Tra hóa đơn / quyết toán', action: 'Refund_btnQueryFph', autoLoad: true,
          fields: [{ name: 'kh', label: 'Số hóa đơn / bệnh án / jsnm' }],
          columns: [{ key: 'jsnm', label: 'Mã quyết toán' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }, { key: 'fph', label: 'Hóa đơn' }, { key: 'jszt', label: 'Trạng thái' }] },
        { title: 'Chi tiết quyết toán', action: 'Refund_GetMZJSByJsnm',
          fields: [{ name: 'jsnm', label: 'Mã quyết toán', type: 'number', step: '1' }],
          columns: [{ key: 'jsnm', label: 'Mã quyết toán' }, { key: 'xm', label: 'Họ tên' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }, { key: 'jszt', label: 'Trạng thái' }] },
        { title: 'Hoàn tiền', action: 'Refund_btnReturn', submitLabel: 'Hoàn tiền', confirm: 'Hoàn tiền quyết toán này? Ghi sổ hoàn, không qua cổng thanh toán.',
          fields: [{ name: 'jsnm', label: 'jsnm cần hoàn', type: 'number', step: '1' , required: true}],
          columns: [{ key: 'refundJsnm', label: 'jsnm hoàn' }, { key: 'cxjsnm', label: 'jsnm gốc' }, { key: 'zje', label: 'Số tiền' }] },
      ]} />
    </Shell>
  );
}
