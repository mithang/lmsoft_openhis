import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ton-kho — Tồn kho thuốc (dot-162).
 * Gốc .NET: DrugStorageController + DrugStockSearchController — tồn theo
 * lô/hạn dùng thật (DrugAndStockSearchByPage) + tồn/đơn vị theo thuốc-dược
 * (Pharmacy/GetYpKcslAndYpdw) qua PDS.API parity. Bỏ DrugSearch/panel 503 cũ.
 */
export default async function StockPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tồn kho thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tồn kho thuốc toàn viện, tổng hợp theo thuốc và kho (không hiển thị lô/hạn dùng từng dòng). Tra cứu
        nhanh theo kho tại 
        <Link prefetch={false} href="/tra-cuu-ton-kho" className="font-semibold text-teal-700 underline">Tra cứu tồn kho</Link>,
        cảnh báo hạn dùng tại 
        <Link prefetch={false} href="/thuoc-qua-han" className="font-semibold text-teal-700 underline">Thuốc quá hạn / sắp hết hạn</Link>.
      </p>
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStockSearch/DrugAndStockSearchByPage', paged: true,
        columns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'dw', header: 'Đơn vị' },
          { key: 'kcsl', header: 'Tồn', align: 'right' },
          { key: 'kykc', header: 'Khả dụng', align: 'right' },
          { key: 'slStr', header: 'Tồn quy đổi' }, { key: 'sccj', header: 'Nhà sản xuất' },
        ],
        rowKey: 'ypdm', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        searchPlaceholder: 'Tên thuốc',
        emptyTitle: 'Chưa có tồn kho ở kho đã chọn',
        note: 'Tồn tổng hợp theo thuốc/kho: số lượng tồn, số khả dụng và tồn quy đổi; không hiển thị lô/hạn dùng từng dòng.',
      }} />
      <StockActionPanel config={{ title: 'Tồn + đơn vị theo thuốc/dược', endpoint: '/api/Pharmacy/GetYpKcslAndYpdw',
        note: 'Số lượng tồn và đơn vị thuốc đúng bản gốc.',
        fields: [
          { name: 'ypCode', label: 'Mã thuốc', required: true },
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, defaultValue: '00000019', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'fybm', label: 'Mã dược' },
        ],
        resultColumns: [
          { key: 'kcslandDw', header: 'Tồn kho + đơn vị' },
          { key: 'kcsl', header: 'Số lượng tồn (đơn vị nhỏ nhất)', align: 'right' },
          { key: 'dw', header: 'Đơn vị tại kho' }, { key: 'fybmdw', header: 'Đơn vị bộ phận phát thuốc' },
        ],
        resultEmptyText: 'Chưa có số tồn cho thuốc/kho đã chọn.' }} />
      <StockActionPanel config={{ title: 'Đặt trạng thái tồn kho theo lô', endpoint: '/api/DrugStockSearch/UpdateKcxxZt',
        confirmText: 'Bạn có chắc muốn đổi trạng thái hiệu lực của lô tồn kho này?',
        note: 'Trang gốc tra cứu tồn kho, nút bật/tắt trạng thái trên dòng chi tiết lô: nhập mã thuốc, số lô, lô và chọn kho cùng trạng thái đích; lô không hiệu lực sẽ không được cấp phát.',
        fields: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, defaultValue: '00000019', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'ypdm', label: 'Mã thuốc', required: true },
          { name: 'ph', label: 'Số lô', required: true },
          { name: 'pc', label: 'Lô', required: true },
          { name: 'zt', label: 'Trạng thái tồn kho', type: 'select', required: true, options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] },
        ] }} />
    </Shell>
  );
}
