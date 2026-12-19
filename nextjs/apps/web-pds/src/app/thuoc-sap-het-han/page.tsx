import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /thuoc-sap-het-han — dot-150 parity GetStockExpiredSearchByPage. dot-1472: Sửa hạn sử dụng theo dòng (DrugStockSearch/UpdateExpired, gốc ExpiredDateManage nút Sửa hạn sử dụng + form ExpiredDateForm bắt buộc nhập hạn, gửi kcId của dòng + yxq; backend chặn khác tổ chức/sai định dạng ngày, API chặn 0 dòng). dot-1711: cột đúng gốc ExpiredDateManage + SQL GetStockExpiredSearch — gg 'Quy cách thuốc', yxq 'Hạn sử dụng', tồn key slStr 'Số lượng tồn kho', nhà sản xuất key ycmc 'Nơi sản xuất thuốc'; trước key sccj không có trong SQL (chỉ ycmc) nên cột trống luôn, kcslStr/'Tồn', 'Hạn dùng'. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thuốc sắp hết hạn</h1>
      <p className="mt-1 text-sm text-slate-600">Sách tồn theo hạn dùng thật từ API gốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStockSearch/GetStockExpiredSearchByPage', paged: true,
        columns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách thuốc' }, { key: 'ph', header: 'Số lô' },
          { key: 'yxq', header: 'Hạn sử dụng' }, { key: 'slStr', header: 'Số lượng tồn kho', align: 'right' },
          { key: 'ycmc', header: 'Nơi sản xuất thuốc' },
        ],
        rowKey: 'kcId',
        rowActions: [
          { endpoint: '/api/DrugStockSearch/UpdateExpired', label: 'Sửa hạn sử dụng', keyParam: 'kcId', keyField: 'kcId',
            prompt: { param: 'yxq', label: 'Nhập hạn dùng mới (năm-tháng-ngày, ví dụ: 2030-12-31)', type: 'date' },
            confirmLabel: 'Bạn có chắc muốn sửa hạn dùng thành {value} không?',
            notice: 'Đã sửa hạn dùng.' },
        ],
        filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true }],
        searchPlaceholder: 'Mã/tên thuốc',
        note: 'Sửa hạn sử dụng theo từng dòng tồn; kiểm tra kỹ số lô và hạn in trên bao bì trước khi xác nhận.',
      }} />
    </Shell>
  );
}
