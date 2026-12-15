import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /phat-thuoc-noi-tru — dot-150 parity HospitalizationPharmacy đọc. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phát thuốc nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Bệnh nhân nội trú chờ phát thuốc thật từ PDS.API (bọc HospitalizationPharmacyController gốc, phần đọc). Chọn nhà thuốc nội trú để xem danh sách chờ phát.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/HospitalizationPharmacy/DispensePatientInfoQuery',
        columns: [
          { key: 'zyh', header: 'Số nội trú' }, { key: 'patientName', header: 'Bệnh nhân' }, { key: 'ypCode', header: 'Mã thuốc' },
          { key: 'slStr', header: 'Số lượng', align: 'right' }, { key: 'pcmc', header: 'Tần suất' },
          { key: 'ksrq', header: 'Ngày bắt đầu' },
        ],
        rowKey: 'zyh', filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        emptyTitle: 'Chưa có bệnh nhân chờ phát',
        note: 'Demo hiện chưa có bệnh nhân chờ phát ở kho đã chọn — danh sách trống là dữ liệu thật. Chi tiết đơn qua GetDispenseDrugDetail đã bọc; thao tác phát/trả thuốc thật chưa bọc vòng này (cần vòng riêng có probe đảo ngược tồn kho).',
      }} />
    </Shell>
  );
}
