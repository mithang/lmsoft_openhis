import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /bao-cao — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo dược</h1>
      <p className="mt-1 text-sm text-slate-600">Báo cáo dữ liệu thật từ dữ liệu gốc + PSI gốc. Các mẫu in của Web gốc chưa tích hợp — ghi rõ, không bịa số liệu.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/ReportManage/GetDrugDeliveryList',
        listParams: { startTime: '2020-01-01', endTime: '2030-01-01' },
        columns: [
          { key: 'xm', header: 'Bệnh nhân' }, { key: 'cfh', header: 'Số đơn thuốc' },
          { key: 'ypmc', header: 'Tên thuốc' }, { key: 'sl', header: 'Số lượng phát', align: 'right' },
          { key: 'fyrq', header: 'Ngày phát' },
        ],
        rowKey: 'cfh', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true }], emptyTitle: 'Chưa có số liệu phát thuốc trong kỳ',
        note: 'Thống kê phát thuốc ngoại trú.',
      }} />
      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDrugStorage/SelectStockTotal', paged: true,
        listParams: { sidx: 'ypCode', sord: 'asc' },
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'Kcslstr', header: 'Tồn kho', align: 'right' }, { key: 'dw', header: 'Đơn vị' },
        ],
        rowKey: 'ypCode', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true }], searchPlaceholder: 'Mã/tên thuốc', searchParam: 'inputCode', emptyTitle: 'Chưa có tồn kho',
        note: 'Tổng tồn theo kho (gốc).',
      }} />
      <StockActionPanel config={{ title: 'Danh sách đại loại thuốc', endpoint: '/api/ReportManage/GetDlList', fields: [],
        resultColumns: [
          { key: 'dlcode', header: 'Mã đại loại' }, { key: 'dlmc', header: 'Tên đại loại' },
        ],
        resultEmptyText: 'Chưa có đại loại thuốc.' }} />
      <StockActionPanel config={{ title: 'Phân loại thuốc', endpoint: '/api/ReportManage/GetMedicineClassification', fields: [],
        resultColumns: [
          { key: 'ypflCode', header: 'Mã phân loại' }, { key: 'ypflmc', header: 'Tên phân loại' },
          { key: 'py', header: 'Mã vần' }, { key: 'bz', header: 'Ghi chú' },
          { key: 'zt', header: 'Trạng thái', align: 'center', labels: { '1': 'Hiệu lực', '0': 'Không hiệu lực' } },
        ],
        resultEmptyText: 'Chưa có phân loại thuốc.' }} />
    </Shell>
  );
}
