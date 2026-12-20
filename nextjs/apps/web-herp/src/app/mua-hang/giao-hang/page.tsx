import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { DELIVERY_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/giao-hang — Giao hàng (dot-146; dot-1524 cursor psmxbhcxtj='' cố định như postData gốc Delivery.cshtml, không nhập tay; dot-1530 btn_accept "Nghiệm thu chi tiết" đúng gốc DeliveryForm: psyslx 1/2 bắt buộc + ystgs/ysbgs bắt buộc đúng câu DataValidate + ysbzsm, POST DeliveryAccept vo {PSMXBH,HCTBDM,SCPH,PSL} từ dòng, API dựng main YY131 như web gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Giao hàng', description: 'Hàng mua + truy vấn giao nhập/xuất — đúng bản gốc.',
        action: 'DeliveryGrid', paged: false, manualLoad: true, columns: DELIVERY_COLUMNS, fixedParams: { psmxbhcxtj: '' },
        searchFields: [{ name: 'qybm', label: 'Nhà cung cấp', placeholder: 'Vui lòng chọn nhà cung cấp', required: true, supplierSelector: true }],
        rowActions: [{
          label: 'Nghiệm thu chi tiết', action: 'DeliveryAccept', successMessage: 'Nghiệm thu thành công',
          nestedParams: { key: 'vo', params: { PSMXBH: 'PSMXBH', HCTBDM: 'HCTBDM', SCPH: 'SCPH', PSL: 'PSL' }, numberParams: ['PSL'] },
          promptFields: [
            { name: 'PSYSLX', label: 'Loại nghiệm thu giao hàng (1: Kiểm nghiệm trước, 2: Nghiệm thu thử nghiệm)', required: true, allowedValues: ['1', '2'] },
            { name: 'YSTGS', label: 'Số lượng nghiệm thu đạt lần này', required: true, number: true, requiredMessage: 'Số lượng nghiệm thu đạt lần này là bắt buộc' },
            { name: 'YSBGS', label: 'Số lượng nghiệm thu không đạt lần này', required: true, number: true, requiredMessage: 'Số lượng nghiệm thu không đạt lần này là bắt buộc' },
            { name: 'YSBZSM', label: 'Giải thích ghi chú nghiệm thu' },
          ],
        }],
      }} />
    </Shell>
  );
}
