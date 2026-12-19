import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /phat-thuoc-noi-tru — dot-150 parity HospitalizationPharmacy. dot-1400: DispensingDrugs/ExecuteReturnDrugV2/ApplyNoSendDrugs gửi yfbmCode tường minh (gốc lấy Constants.CurrentYfbm từ phiên, API đọc req.yfbmCode — trước đây FE không gửi nên null). ApplyNoReturnDrugs backend không đọc yfbmCode nên không thêm. dot-1435: thêm panel KcApplyNoReturnDrugsConfirm (F3 trang Trả thuốc khoa gốc, param Sqd + yfbmCode phiên) và ExecuteReturnDrug V1 (RepercussionIndex mặc định trả view 2019; bản 2021 là action riêng RepercussionIndex2021 dùng V2 kèm zytyapplyno — V1 không có trường đó, đồng bộ phí theo zyh). dot-1443: thêm panel DeleteYzxx (F7 DispenseIndex, yzId/zxId dòng chi tiết) + CancelArrangement (F6, pc/ph/ypCode/zxId/yzId + yfbmCode thay CurrentYfbm phiên); danh sách bệnh nhân chỉ có zyh nên hai panel nhập mã dòng chi tiết như các panel hiện có. dot-1460: thêm panel KcApplyNoReturnDrugs (F6 Trả lại trang Trả thuốc khoa gốc, chỉ Sqd, không yfbmCode/SqdArr; khác F3 KcApplyNoReturnDrugsConfirm nhận thuốc vào tồn kho khoa) — gốc gửi OrganizeId/SqdArray/UserCode sang CIS UpdateReturnApplyNoStatus (gate thzt='1' -> shzt=5), identity/org từ session/BFF; giới hạn token #106 chưa quyết nên CIS có thể từ chối, lỗi hiện nguyên văn. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phát thuốc nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Bệnh nhân nội trú chờ phát thuốc thật từ API gốc. Chọn nhà thuốc nội trú để xem danh sách chờ phát.</p>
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
        note: 'Hiện chưa có bệnh nhân chờ phát ở kho đã chọn — danh sách trống là dữ liệu thật. tác phát/trả thuốc thật ở các biểu mẫu dưới.',
      }} />

      <StockActionPanel config={{ title: 'Phát thuốc nội trú', endpoint: '/api/HospitalizationPharmacy/DispensingDrugs',
        confirmText: 'Phát thuốc cho bệnh nhân nội trú và trừ tồn?',
        fields: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, defaultValue: '00000019', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'fyls', label: 'Tiết phát', type: 'json', required: true, placeholder: '[{"yzId":"...","zxId":"...","ypCode":"...","ph":"...","pc":"...","yfbmCode":"..."}]' }] }} />
      <StockActionPanel config={{ title: 'Xóa y lệnh nội trú', endpoint: '/api/HospitalizationPharmacy/DeleteYzxx',
        confirmText: 'Bạn có chắc thực hiện xóa y lệnh không?',
        note: 'Trang gốc phát thuốc nội trú, phím Xóa y lệnh: nhập mã y lệnh và mã thực hiện y lệnh của dòng chi tiết; y lệnh đã phát thuốc hoặc trả thuốc sẽ bị hệ thống chặn.',
        fields: [
          { name: 'yzId', label: 'Mã y lệnh', required: true },
          { name: 'zxId', label: 'Mã thực hiện y lệnh', required: true }] }} />
      <StockActionPanel config={{ title: 'Hủy xếp thuốc nội trú', endpoint: '/api/HospitalizationPharmacy/CancelArrangement',
        confirmText: 'Bạn có chắc thực hiện hủy xếp thuốc không?',
        note: 'Trang gốc phát thuốc nội trú, phím Hủy xếp thuốc: nhập đúng dòng chi tiết đã xếp (y lệnh, thực hiện y lệnh, mã thuốc, số lô, lô) và chọn kho/nhà thuốc đã xếp; hủy sẽ giải phóng tồn kho đóng băng.',
        fields: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, defaultValue: '00000019', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'yzId', label: 'Mã y lệnh', required: true },
          { name: 'zxId', label: 'Mã thực hiện y lệnh', required: true },
          { name: 'ypCode', label: 'Mã thuốc', required: true },
          { name: 'ph', label: 'Số lô', required: true },
          { name: 'pc', label: 'Lô', required: true }] }} />
      <StockActionPanel config={{ title: 'Trả thuốc nội trú theo đơn xin trả thuốc (bản 2021)', endpoint: '/api/HospitalizationPharmacy/ExecuteReturnDrugV2',
        confirmText: 'Xác nhận thực hiện trả thuốc nội trú theo đơn xin trả thuốc và cộng tồn?',
        note: 'Bản 2021: mỗi dòng chi tiết phải kèm số đơn xin trả thuốc (zytyapplyno), số lượng trả (sl) và hệ số quy đổi (zhyz).',
        fields: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, defaultValue: '00000019', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'tyParams', label: 'Chi tiết thuốc trả', type: 'json', required: true, placeholder: '[{"applyNo":"...","yzId":"...","zxId":"...","ypCode":"...","ypmc":"...","ph":"...","pc":"...","sl":1,"zhyz":1,"zytyapplyno":"...","zsm":"","sfcl":2}]' }] }} />
      <StockActionPanel config={{ title: 'Trả thuốc nội trú (bản 2019)', endpoint: '/api/HospitalizationPharmacy/ExecuteReturnDrug',
        confirmText: 'Xác nhận thực hiện trả thuốc nội trú (bản 2019) và cộng tồn?',
        note: 'Bản gốc mặc định 2019: chi tiết trả kèm số nội trú (zyh), số lượng trả (sl) và hệ số quy đổi (zhyz), không kèm số đơn xin trả thuốc riêng như bản 2021; sau khi trả, hệ thống đồng bộ phí theo số nội trú.',
        fields: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, defaultValue: '00000019', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'tyParams', label: 'Chi tiết thuốc trả', type: 'json', required: true, placeholder: '[{"applyNo":"...","yzId":"...","zxId":"...","ypCode":"...","ypmc":"...","ph":"...","pc":"...","sl":1,"zhyz":1,"zyh":"...","zsm":"","sfcl":2}]' }] }} />
      <StockActionPanel config={{ title: 'Phát theo đơn xin của khoa', endpoint: '/api/HospitalizationPharmacy/ApplyNoSendDrugs',
        confirmText: 'Phát thuốc theo đơn xin đã chọn?',
        fields: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, defaultValue: '00000019', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'SqdArr', label: 'Số đơn xin', required: true }] }} />
      <StockActionPanel config={{ title: 'Xác nhận trả thuốc tồn kho khoa', endpoint: '/api/HospitalizationPharmacy/KcApplyNoReturnDrugsConfirm',
        confirmText: 'Bạn có chắc muốn nhận trả tất cả thuốc trong đơn đăng ký đã chọn vào tồn kho không?',
        note: 'Trang gốc Trả thuốc khoa, nút Xác nhận: nhập số đơn xin trả thuốc của khoa và chọn kho/nhà thuốc nhận trả.',
        fields: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, defaultValue: '00000019', options: [{ value: '00000018', label: 'Nhà thuốc Y học cổ truyền' }, { value: '00000019', label: 'Nhà thuốc Tây y' }, { value: '00000020', label: 'Kho thuốc Tây y' }, { value: '00000021', label: 'Kho thuốc Y học cổ truyền' }] },
          { name: 'Sqd', label: 'Số đơn xin trả thuốc khoa', required: true }] }} />
      <StockActionPanel config={{ title: 'Trả lại đơn xin trả thuốc tồn kho khoa', endpoint: '/api/HospitalizationPharmacy/KcApplyNoReturnDrugs',
        confirmText: 'Bạn có chắc muốn trả lại đơn đăng ký đã chọn không?',
        note: 'Trang gốc Trả thuốc khoa, nút Trả lại: chỉ nhập số đơn xin trả thuốc của khoa, không chọn kho. Khác nút Xác nhận ở trên (nhận thuốc vào tồn kho khoa): thao tác này trả lại đơn đăng ký. Giới hạn đã biết: thao tác gốc gọi CIS API bằng mã truy cập phiên; nếu CIS từ chối, lỗi hiện nguyên văn.',
        fields: [{ name: 'Sqd', label: 'Số đơn xin trả thuốc khoa', required: true }] }} />
      <StockActionPanel config={{ title: 'Nhận trả theo đơn xin của khoa', endpoint: '/api/HospitalizationPharmacy/ApplyNoReturnDrugs',
        confirmText: 'Nhận trả thuốc theo đơn xin đã chọn?',
        note: 'Giới hạn đã biết: thao tác gốc gọi CIS API bằng mã truy cập phiên; nếu CIS từ chối, lỗi hiện nguyên văn.',
        fields: [{ name: 'SqdArr', label: 'Số đơn xin', required: true }] }} />
    </Shell>
  );
}
