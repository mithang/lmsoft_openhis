import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { APPLY_BILL_COLUMNS, APPLY_BILL_DETAIL_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/** kho/cap-phat — Cấp phát cho khoa (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Cấp phát cho khoa', description: 'Xin lĩnh + kho cấp phát — đúng bản gốc.',
 action: 'ApplyBillQueryV2', fixedParams: { kssj: '2020-01-01', jssj: '2030-12-31', applyProcesses: '1,2,3,4,5', applyType: '0', applyProcess: '0' },
 columns: APPLY_BILL_COLUMNS, detailColumns: APPLY_BILL_DETAIL_COLUMNS,
 searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }, { name: 'pdh', label: 'Số phiếu' }], detailAction: 'ApplyBillDetailBySldh', detailParam: 'sldId', idField: 'sldh', toolbarActions: [{ label: 'Sinh số phiếu lĩnh', action: 'NewKsSldh' }],
}} />
    </Shell>
  );
}
