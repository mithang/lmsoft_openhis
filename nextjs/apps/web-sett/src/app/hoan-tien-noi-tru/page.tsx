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
      <p className="mt-1 text-sm text-slate-600">Quyết toán nội trú thật và hoàn tiền ghi sổ (bản ghi đảo ngược). Hoàn qua cổng thanh toán gốc chưa khả dụng.</p>
      <SettParityPanel sections={[
        { title: 'Quyết toán nội trú theo số nội trú', action: 'InpatientRefund_InpatientRefundQuery',
          fields: [{ name: 'zyh', label: 'Số nội trú', defaultValue: '01000' }],
          columns: [{ key: 'jsnm', label: 'Mã quyết toán' }, { key: 'zyh', label: 'Số nội trú' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }, { key: 'fph', label: 'Hóa đơn' }, { key: 'jszt', label: 'Trạng thái' }] },
        { title: 'Hoàn tiền nội trú', action: 'InpatientRefund_SaveRefund', submitLabel: 'Hoàn tiền', confirm: 'Hoàn tiền quyết toán nội trú này?',
          fields: [{ name: 'jsnm', label: 'jsnm cần hoàn', type: 'number', step: '1' , required: true}],
          columns: [{ key: 'cancelJsnm', label: 'jsnm hoàn' }, { key: 'cxjsnm', label: 'jsnm gốc' }, { key: 'zyh', label: 'Số nội trú' }, { key: 'zje', label: 'Số tiền' }] },
              // dot-158 phần 5: HospitalRefund đọc + hoàn phí chi tiết đảo ngược
        { title: 'Tra cứu phí nội trú theo số nhập viện', action: 'HospitalRefund_BtnQuery',
          fields: [{ name: 'zyh', label: 'Mã nhập viện' }, { name: 'xmmc', label: 'Hạng mục/thuốc' }],
          columns: [{ key: 'items', label: 'Hạng mục (dạng JSON)' }, { key: 'medicines', label: 'Thuốc (dạng JSON)' }] },
        { title: 'Hoàn phí chi tiết (dòng đảo ngược)', action: 'HospitalRefund_btnTuiFei',
          fields: [{ name: 'cxzyjfbbh', label: 'Mã dòng phí', type: 'number', step: '1' , required: true}, { name: 'is_sfxm', label: '1=hạng mục, 0=thuốc' }, { name: 'refundNum', label: 'Số lượng hoàn', type: 'number', step: '1' , required: true}],
          columns: [{ key: 'jfbbh', label: 'Dòng đảo' }, { key: 'cxzyjfbbh', label: 'Dòng gốc' }, { key: 'refundNum', label: 'SL hoàn' }],
          submitLabel: 'Hoàn phí', confirm: 'Tạo dòng hoàn phí đảo ngược?' },
      ]} />
    </Shell>
  );
}
