import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { BILL_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/hoa-don — Hóa đơn mua hàng (dot-146; dot-1524 cursor fpmxbhcxtj='1' cố định như postData gốc Bill.cshtml, không nhập tay; dot-1530 btn_accept "Nghiệm thu chi tiết" đúng gốc BillForm: FPHSZJE prefill từ dòng, bắt buộc đúng câu DataValidate, POST BillAccept main YY132 {FPID=FPBH,FPDM,FPH,QYBM,FPYSJG='1' cố định như url gốc,FPHSZJE}). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Hóa đơn mua hàng', description: 'Hóa đơn mua hàng — đúng bản gốc.',
        action: 'BillGrid', paged: false, manualLoad: true, columns: BILL_COLUMNS, fixedParams: { fpmxbhcxtj: '1' },
        searchFields: [{ name: 'qybm', label: 'Nhà cung cấp', placeholder: 'Vui lòng chọn nhà cung cấp', required: true, supplierSelector: true }],
        rowActions: [{
          label: 'Nghiệm thu chi tiết', action: 'BillAccept', successMessage: 'Nghiệm thu thành công',
          nestedParams: { key: 'main', params: { FPID: 'FPBH', FPDM: 'FPDM', FPH: 'FPH', QYBM: 'QYBM', FPYSJG: '=1' } },
          promptFields: [
            { name: 'FPHSZJE', label: 'Tổng số tiền hóa đơn đã gồm thuế', required: true, number: true, defaultFromRow: 'FPHSZJE', requiredMessage: 'Tổng số tiền hóa đơn đã gồm thuế là bắt buộc' },
          ],
        }],
      }} />
    </Shell>
  );
}
