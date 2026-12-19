import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /duoc-khoa — Dược khoa / Kho thuốc khoa (dot-162).
 * Gốc .NET: PharmacyDrugStorageController — tồn tổng theo kho
 * (SelectStockTotal) + tồn chi tiết theo lô (SelectStockDetail) thật qua
 * PDS.API parity, thay panel chặn cũ.
 */
export default async function PharmacyDrugStoragePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dược khoa / Kho thuốc khoa</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tồn kho thuốc tại kho/khoa thật từ API gốc (bọc PharmacyDrugStorage gốc): tổng tồn theo thuốc
        và chi tiết theo lô/hạn dùng. Kiểm kê tại 
        <Link prefetch={false} href="/kiem-ke" className="font-semibold text-teal-700 underline">Kiểm kê kho</Link>, lĩnh
        thuốc tại <Link prefetch={false} href="/linh-thuoc" className="font-semibold text-teal-700 underline">Lĩnh thuốc</Link>,
        tra tồn toàn viện tại 
        <Link prefetch={false} href="/ton-kho" className="font-semibold text-teal-700 underline">Tồn kho thuốc</Link>.
      </p>
      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDrugStorage/SelectStockTotal', paged: true,
        listParams: { sidx: 'ypCode', sord: 'asc' },
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'deptName', header: 'Kho / bộ phận' },
          { key: 'Kcslstr', header: 'Tồn', align: 'right' }, { key: 'ycmc', header: 'Nhà sản xuất' },
        ],
        rowKey: 'ypCode', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        searchPlaceholder: 'Mã/tên thuốc',
        emptyTitle: 'Chưa có tồn kho ở kho đã chọn',
        note: 'Tổng tồn theo kho (gốc).',
      }} />
      <StockActionPanel config={{ title: 'Tồn chi tiết theo lô', endpoint: '/api/PharmacyDrugStorage/SelectStockDetail',
        note: 'Nhập mã thuốc để xem tồn từng lô/hạn dùng/vị trí kho của kho đã chọn (gốc).',
        fields: [
          { name: 'ypCode', label: 'Mã thuốc', required: true },
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, defaultValue: '00000019', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
        ],
        resultColumns: [
          { key: 'deptName', header: 'Tên khoa' }, { key: 'kcslstr', header: 'Số lượng tồn kho', align: 'right' },
          { key: 'djslstr', header: 'Số lượng đóng băng', align: 'right' },
          { key: 'jj', header: 'Giá nhập', align: 'right' }, { key: 'pfj', header: 'Giá bán buôn', align: 'right' },
          { key: 'lsj', header: 'Giá bán lẻ', align: 'right' }, { key: 'ljze', header: 'Tổng giá lẻ', align: 'right' },
          { key: 'pjze', header: 'Tổng giá buôn', align: 'right' },
          { key: 'ph', header: 'Số lô' }, { key: 'pc', header: 'Lô' }, { key: 'yxq', header: 'Hạn sử dụng' },
          { key: 'kzbz', header: 'Cờ kiểm soát', align: 'center' },
        ],
        resultEmptyText: 'Thuốc chưa có tồn chi tiết theo lô ở kho đã chọn.' }} />
    </Shell>
  );
}
