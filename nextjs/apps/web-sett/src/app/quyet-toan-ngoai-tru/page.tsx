import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-154 Sett parity phần 1 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quyết toán ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Đối soát quyết toán ngoại trú thật từ dữ liệu gốc theo ngày/từ khóa.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách quyết toán ngoại trú', action: 'OutpatCharge_GetpatientAccountList', autoLoad: true,
          fields: [{ name: 'kh', label: 'Từ khóa (tên/số bệnh án/mã quyết toán)' }, { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'jsnm', label: 'Mã quyết toán' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'zlfy', label: 'Phí điều trị' }, { key: 'zffy', label: 'Tự trả' }, { key: 'jzfy', label: 'BHYT trả' }, { key: 'xjzf', label: 'Tiền mặt' }, { key: 'fph', label: 'Số hóa đơn' }, { key: 'jszt', label: 'Trạng thái' }, { key: 'CreateTime', label: 'Ngày quyết toán' }] },
        { title: 'Chi tiết quyết toán', action: 'OutpatCharge_GetOutpatientSettDetailGridJson',
          fields: [{ name: 'jsnm', label: 'jsnm quyết toán', type: 'number', step: '1' }],
          columns: [{ key: 'jsmxnm', label: 'Mã chi tiết quyết toán' }, { key: 'mxnm', label: 'Mã dòng chi tiết' }, { key: 'sl', label: 'Số lượng' }, { key: 'jyje', label: 'Số tiền' }] },
      ]} />
    </Shell>
  );
}
