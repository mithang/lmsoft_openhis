import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { CHUNG_TU_COLUMNS, CHUNG_TU_DETAIL_COLUMNS, RECEIPT_APPROVAL_DJLX_OPTIONS, RECEIPT_SHZT_OPTIONS, herpReceiptDjlxFromQuery } from '@/lib/chung-tu';

export const dynamic = 'force-dynamic';

/**
 * chung-tu/duyet — Duyệt chứng từ (dot-146 dữ liệu thật; dot-160 nút
 * duyệt/không đạt/hủy/trả lại đúng Approval.cshtml gốc: F6 shzt=1,
 * F7 shzt=2, F8 shzt=3, F9 BackToTemporary; payload dto BillApprovalDTO
 * {djId=crkId, djlx, shzt}).
 */
export default async function Page({ searchParams }: {
  searchParams: Promise<{ djlx?: string | string[] }>;
}) {
  const operator = await requireOperator();
  // dot-1658 đúng Approval.cshtml gốc: txtStartDate hôm nay
  // 00:00, txtEndDate hôm nay+1 giờ (ô date + BFF jssj cuối
  // ngày), initShzt mặc định Waiting=0, ddlDJLX theo cấp kho
  // (hợp 1..5) và ô deliveryNo; trước đây thiếu shzt/djlx/
  // deliveryNo, ngày trống hiện mọi ngày/mọi trạng thái.
  // dot-1672: querystring djlx gốc Approval — có djlx hợp lệ thì
  // kssj=1970-01-01 + ddlDJLX=djlx; lạ thì giữ mặc định hôm nay.
  const djlxQuery = herpReceiptDjlxFromQuery(
    (await searchParams).djlx, RECEIPT_APPROVAL_DJLX_OPTIONS,
  );
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const approval = (label: string, shzt: string) => ({
    label,
    action: 'ReceiptApproval',
    nestedParams: {
      key: 'dto',
      params: { djId: 'crkId', djlx: 'djlx', shzt: `=${shzt}` },
      numberParams: ['djId', 'djlx'],
    },
    confirm: `${label} chứng từ này?`,
  });
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Duyệt chứng từ', description: 'Duyệt/từ chối/hủy/trả lại chứng từ nhập/xuất chờ duyệt — đúng bản gốc.',
        action: 'ReceiptMain', fixedParams: { from: 'approval' }, idField: 'crkId',
        searchFields: [
          { name: 'shzt', label: 'Trạng thái duyệt', type: 'select', defaultValue: '0', optionsEmptyLabel: '==Tất cả==', options: RECEIPT_SHZT_OPTIONS },
          { name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: djlxQuery ? '1970-01-01' : today }, { name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today },
          { name: 'fph', label: 'Số hóa đơn' },
          { name: 'pdh', label: 'Số phiếu' },
          { name: 'djlx', label: 'Loại phiếu', type: 'select', defaultValue: djlxQuery, optionsEmptyLabel: 'Tất cả', options: RECEIPT_APPROVAL_DJLX_OPTIONS },
          { name: 'deliveryNo', label: 'Số phiếu giao hàng', placeholder: 'Số phiếu giao hàng' },
        ],
        columns: CHUNG_TU_COLUMNS,
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
        detailColumns: CHUNG_TU_DETAIL_COLUMNS,
        detailRowActions: [{
          label: 'Cập nhật số hóa đơn', action: 'UpdateReceiptFph',
          params: { crkmxId: 'crkmxId' },
          promptField: { name: 'fph', label: 'Số hóa đơn', required: true },
          visibleWhenEmptyField: 'fph',
        }],
        rowActions: [
          approval('Duyệt', '1'),
          approval('Không đạt', '2'),
          approval('Hủy chứng từ', '3'),
          { label: 'Trả lại đơn', action: 'BackToTemporary', params: { crkId: 'crkId' }, confirm: 'Trả chứng từ về lưu tạm?' },
        ],
      }} />
    </Shell>
  );
}
