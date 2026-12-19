import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /thuoc-sap-het-han — dot-150 parity GetStockExpiredSearchByPage. dot-1472: Sửa hạn sử dụng theo dòng (DrugStockSearch/UpdateExpired, gốc ExpiredDateManage nút Sửa hạn sử dụng + form ExpiredDateForm bắt buộc nhập hạn, gửi kcId của dòng + yxq; backend chặn khác tổ chức/sai định dạng ngày, API chặn 0 dòng). */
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
          { key: 'gg', header: 'Quy cách' }, { key: 'ph', header: 'Số lô' },
          { key: 'yxq', header: 'Hạn dùng' }, { key: 'kcslStr', header: 'Tồn', align: 'right' },
          { key: 'sccj', header: 'Nhà sản xuất' },
        ],
        rowKey: 'kcId',
        rowActions: [
          { endpoint: '/api/DrugStockSearch/UpdateExpired', label: 'Sửa hạn sử dụng', keyParam: 'kcId', keyField: 'kcId',
            prompt: { param: 'yxq', label: 'Nhập hạn dùng mới (năm-tháng-ngày, ví dụ: 2030-12-31)', type: 'date' },
            confirmLabel: 'Bạn có chắc muốn sửa hạn dùng thành {value} không?',
            notice: 'Đã sửa hạn dùng.' },
        ],
        filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', defaultValue: '00000019', options: [
          { value: '00000018', label: 'Nhà thuốc Y học cổ truyền' },
          { value: '00000019', label: 'Nhà thuốc Tây y' },
          { value: '00000020', label: 'Kho thuốc Tây y' },
          { value: '00000021', label: 'Kho thuốc Y học cổ truyền' },
        ] }],
        searchPlaceholder: 'Mã/tên thuốc',
        note: 'Sửa hạn sử dụng theo từng dòng tồn; kiểm tra kỹ số lô và hạn in trên bao bì trước khi xác nhận.',
      }} />
    </Shell>
  );
}
