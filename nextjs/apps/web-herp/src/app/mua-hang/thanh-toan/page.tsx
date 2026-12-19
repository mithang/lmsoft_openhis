import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { BILL_PAY_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/**
 * mua-hang/thanh-toan — Thanh toán (dot-146; dot-1524 bọc `main`
 * QYBM + QSRQ/JZRQ/FPDM/FPH/FPBHCXTJ đúng getPostData gốc
 * BillPay.cshtml qua BFF, ô ngày mặc định đầu tháng -> hôm nay
 * như value gốc kssj/jssj, guard 30 ngày như btn_search gốc;
 * dot-1530 btn_accept "Xác nhận thanh toán" đúng gốc BillPayForm:
 * FPHSZJE prefill từ dòng, bắt buộc đúng câu DataValidate, POST
 * BillPayAccept main YY133 {FPID=FPBH,FPDM,FPH,QYBM,FPHSZJE}).
 */
export default async function Page() {
  const operator = await requireOperator();
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const firstOfMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Thanh toán', description: 'Toán hóa đơn mua — đúng bản gốc.',
        action: 'BillPayGrid', paged: false, manualLoad: true, columns: BILL_PAY_COLUMNS,
        searchDateRange30: { startField: 'QSRQ', endField: 'JZRQ', message: 'Ngày không được vượt quá 30 ngày' },
        searchFields: [{ name: 'QSRQ', label: 'Từ ngày', type: 'date', defaultValue: firstOfMonth }, { name: 'JZRQ', label: 'Đến ngày', type: 'date', defaultValue: today }, { name: 'qybm', label: 'Nhà cung cấp', placeholder: 'Vui lòng chọn nhà cung cấp', required: true, supplierSelector: true }],
        rowActions: [{
          label: 'Xác nhận thanh toán', action: 'BillPayAccept', successMessage: 'Nghiệm thu thành công',
          nestedParams: { key: 'main', params: { FPID: 'FPBH', FPDM: 'FPDM', FPH: 'FPH', QYBM: 'QYBM' } },
          promptFields: [
            { name: 'FPHSZJE', label: 'Tổng số tiền hóa đơn đã gồm thuế', required: true, number: true, defaultFromRow: 'FPHSZJE', requiredMessage: 'Tổng số tiền hóa đơn đã gồm thuế là bắt buộc' },
          ],
        }],
      }} />
    </Shell>
  );
}
