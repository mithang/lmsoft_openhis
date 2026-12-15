import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /mua-thuoc — dot-150 parity PurchaseController. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mua thuốc / Đặt hàng</h1>
      <p className="mt-1 text-sm text-slate-600">Đơn mua thuốc thật từ PDS.API (bọc PurchaseController gốc). Hóa đơn mua ở bảng dưới. Upload lên sàn ngoài chưa bọc.</p>
      <ParityPanel config={{
        listEndpoint: '/api/Purchase/GetPurchaseGridJson', paged: true,
        listParams: { kssj: '2020-01-01', jssj: '2030-01-01', ddzt: -1 },
        columns: [
          { key: 'cgId', header: 'Mã đơn mua' }, { key: 'ddbh', header: 'Số đơn đặt' },
          { key: 'gysmc', header: 'Nhà cung cấp' }, { key: 'ddzt', header: 'Trạng thái đơn', align: 'center' },
          { key: 'CreateTime', header: 'Ngày tạo' }, { key: 'CreatorCode', header: 'Người tạo' },
        ],
        rowKey: 'cgId',
        searchPlaceholder: 'Từ khóa đơn mua',
        emptyTitle: 'Chưa có đơn mua',
        note: 'Demo hiện chưa có đơn mua nào trong khoảng lọc — bảng trống là dữ liệu thật, không phải lỗi. Tạo/sửa đơn qua endpoint SubmitPurchase đã bọc, chưa gắn form vòng này.',
      }} />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Hóa đơn mua</h2>
      <ParityPanel config={{
        listEndpoint: '/api/Purchase/GetBillStoreGridJson', paged: true,
        listParams: { kssj: '2020-01-01', jssj: '2030-01-01' },
        columns: [
          { key: 'fph', header: 'Số hóa đơn' }, { key: 'gysmc', header: 'Nhà cung cấp' },
          { key: 'fpzt', header: 'Trạng thái', align: 'center' }, { key: 'CreateTime', header: 'Ngày tạo' },
        ],
        rowKey: 'fph',
        emptyTitle: 'Chưa có hóa đơn mua',
      }} />
    </Shell>
  );
}
