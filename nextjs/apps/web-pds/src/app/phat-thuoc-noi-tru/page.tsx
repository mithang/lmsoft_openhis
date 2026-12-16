import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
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
        note: 'Demo hiện chưa có bệnh nhân chờ phát ở kho đã chọn — danh sách trống là dữ liệu thật. Thao tác phát/trả thuốc thật ở các form dưới (dot-151).',
      }} />

      <StockActionPanel config={{ title: 'Phát thuốc nội trú (DispensingDrugs)', endpoint: '/api/HospitalizationPharmacy/DispensingDrugs',
        confirmText: 'Phát thuốc cho bệnh nhân nội trú và trừ tồn?',
        fields: [{ name: 'fyls', label: 'Chi tiết phát (fyls JSON mảng DispensingDrugsParam)', type: 'json', required: true, placeholder: '[{"yzId":"...","zxId":"...","ypCode":"...","ph":"...","pc":"...","yfbmCode":"..."}]' }] }} />
      <StockActionPanel config={{ title: 'Trả thuốc nội trú (ExecuteReturnDrugV2)', endpoint: '/api/HospitalizationPharmacy/ExecuteReturnDrugV2',
        confirmText: 'Thực hiện trả thuốc nội trú và cộng tồn?',
        fields: [{ name: 'tyParams', label: 'Chi tiết trả (tyParams JSON mảng)', type: 'json', required: true, placeholder: '[{"yzId":"...","zxId":"...","ypCode":"...","ph":"...","pc":"...","yfbmCode":"..."}]' }] }} />
      <StockActionPanel config={{ title: 'Phát theo đơn xin của khoa (ApplyNoSendDrugs)', endpoint: '/api/HospitalizationPharmacy/ApplyNoSendDrugs',
        confirmText: 'Phát thuốc theo đơn xin đã chọn?',
        fields: [{ name: 'SqdArr', label: 'Số đơn xin (SqdArr)', required: true }] }} />
      <StockActionPanel config={{ title: 'Nhận trả theo đơn xin của khoa (ApplyNoReturnDrugs)', endpoint: '/api/HospitalizationPharmacy/ApplyNoReturnDrugs',
        confirmText: 'Nhận trả thuốc theo đơn xin đã chọn?',
        note: 'Giới hạn đã biết: action gốc gọi CIS API bằng token phiên; nếu CIS từ chối, lỗi hiện nguyên văn.',
        fields: [{ name: 'SqdArr', label: 'Số đơn xin (SqdArr)', required: true }] }} />
    </Shell>
  );
}
