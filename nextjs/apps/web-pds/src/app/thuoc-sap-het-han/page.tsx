import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /thuoc-sap-het-han — dot-150 parity GetStockExpiredSearchByPage. dot-1472: Sửa hạn sử dụng theo dòng (DrugStockSearch/UpdateExpired, gốc ExpiredDateManage nút Sửa hạn sử dụng + form ExpiredDateForm bắt buộc nhập hạn, gửi kcId của dòng + yxq; backend chặn khác tổ chức/sai định dạng ngày, API chặn 0 dòng). dot-1711: cột đúng gốc ExpiredDateManage + SQL GetStockExpiredSearch — gg 'Quy cách thuốc', yxq 'Hạn sử dụng', tồn key slStr 'Số lượng tồn kho', nhà sản xuất key ycmc 'Nơi sản xuất thuốc'; trước key sccj không có trong SQL (chỉ ycmc) nên cột trống luôn, kcslStr/'Tồn', 'Hạn dùng'. dot-1812: đủ 10 cột hiển thị colModel ExpiredDateManage đúng thứ tự — bổ sung dw 'Đơn vị' (SQL s.bmdw dw), lsjdjdw 'Giá bán lẻ' (chuỗi kèm đơn vị SQL), pc 'Lô' trước ph 'Số lô', ycmc trước slStr và yxq sau lsjdjdw như gốc; trước thiếu 3 cột nên không đối chiếu được đơn vị/giá lẻ/lô khi sửa hạn, ph đứng trước yxq. Cột hidden gốc kcId/createtime không thêm (kcId vẫn rowKey/rowAction); gốc không formatter toFixed nên không money2. dot-1864: slStr bỏ align 'right' (mặc định left) đúng colModel ExpiredDateManage align 'left' + searchPlaceholder 'Tên thuốc/Mã' đúng placeholder gốc (trước 'Mã/tên thuốc' ngược thứ tự); dw align 'center' vốn đúng gốc giữ nguyên. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thuốc sắp hết hạn</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách tồn theo hạn dùng thật từ API gốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStockSearch/GetStockExpiredSearchByPage', paged: true,
        columns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách thuốc' }, { key: 'dw', header: 'Đơn vị', align: 'center' },
          { key: 'ycmc', header: 'Nơi sản xuất thuốc' },
          { key: 'slStr', header: 'Số lượng tồn kho' },
          { key: 'lsjdjdw', header: 'Giá bán lẻ' }, { key: 'yxq', header: 'Hạn sử dụng' },
          { key: 'pc', header: 'Lô' }, { key: 'ph', header: 'Số lô' },
        ],
        rowKey: 'kcId',
        rowActions: [
          { endpoint: '/api/DrugStockSearch/UpdateExpired', label: 'Sửa hạn sử dụng', keyParam: 'kcId', keyField: 'kcId',
            prompt: { param: 'yxq', label: 'Nhập hạn dùng mới (năm-tháng-ngày, ví dụ: 2030-12-31)', type: 'date' },
            confirmLabel: 'Bạn có chắc muốn sửa hạn dùng thành {value} không?',
            notice: 'Đã sửa hạn dùng.' },
        ],
        filters: [{ name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true }],
        searchPlaceholder: 'Tên thuốc/Mã',
        note: 'Sửa hạn sử dụng theo từng dòng tồn; kiểm tra kỹ số lô và hạn in trên bao bì trước khi xác nhận.',
      }} />
    </Shell>
  );
}
