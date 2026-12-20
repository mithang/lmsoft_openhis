import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /thuoc-qua-han — dot-150 parity DrugStockSearch.ExpiredDrugsQuery. dot-1641: select sel_gqrq gốc ExpiredDrugsView (0 Đã hết hạn mặc định/7 Hết hạn hôm nay/1-3 Hết hạn trong 1-3 tháng/4 Hết hạn sau 3 tháng/6 Hết hạn sau 6 tháng, gửi gpyf) trước đây bị hardcode listParams gpyf=0 nên chỉ xem được lô đã hết hạn — nay filter thật (API gpyf int, SQL switch gpyf theo DATEDIFF yxq; keyword LIKE ypCode/ypmc nên placeholder Mã/tên thuốc). Panel cảnh báo ở trang chủ giữ gpyf=0 cố định. dot-1711: header yxq 'Hạn sử dụng', kcslStr 'Số lượng tồn kho' đúng gốc ExpiredDrugsView (trước 'Hạn dùng'/'Tồn'). dot-1779: cột lưới đủ 15 cột đúng thứ tự/nhãn colModel ExpiredDrugsView (ypdm/ypmc/gg/py/sccj/gysmc/yxq/ph/pc/kcslStr/djslStr/jjdjdw/jjze/lsjdjdw/lsze), bổ sung py/gysmc/pc/djslStr/jjdjdw/jjze/lsjdjdw/lsze vốn thiếu và sccj về trước yxq như gốc (SQL SelectExpiredDrugs select đủ + DrugStockInfoVEntity có đủ field nên dữ liệu thật, không sửa backend; panel cảnh báo trang chủ giữ bộ cột tóm tắt). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thuốc quá hạn / sắp hết hạn theo lô</h1>
      <p className="mt-1 text-sm text-slate-600">Tồn kho theo lô và hạn dùng thật từ API gốc. Chọn kho để xem thuốc quá hạn/sắp hết hạn.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/DrugStockSearch/ExpiredDrugsQuery', paged: true,
        columns: [
          { key: 'ypdm', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'py', header: 'Mã phiên âm' },
          { key: 'sccj', header: 'Nhà sản xuất' }, { key: 'gysmc', header: 'Tên nhà cung cấp' },
          { key: 'yxq', header: 'Hạn sử dụng', align: 'center' }, { key: 'ph', header: 'Số lô', align: 'center' },
          { key: 'pc', header: 'Lô', align: 'center' },
          { key: 'kcslStr', header: 'Số lượng tồn kho', align: 'center' },
          { key: 'djslStr', header: 'Số lượng đóng băng', align: 'center' },
          { key: 'jjdjdw', header: 'Đơn vị giá nhập', align: 'center' },
          { key: 'jjze', header: 'Tổng giá nhập', align: 'center', format: 'money2' },
          { key: 'lsjdjdw', header: 'Đơn giá lẻ', align: 'center' },
          { key: 'lsze', header: 'Tổng giá lẻ', align: 'center', format: 'money2' },
        ],
        rowKey: 'ypdm', filters: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'gpyf', label: 'Hạn dùng', numeric: true, defaultValue: '0', options: [
            { value: '0', label: 'Đã hết hạn' }, { value: '7', label: 'Hết hạn hôm nay' },
            { value: '1', label: 'Hết hạn trong 1 tháng' }, { value: '2', label: 'Hết hạn trong 2 tháng' },
            { value: '3', label: 'Hết hạn trong 3 tháng' }, { value: '4', label: 'Hết hạn sau 3 tháng' },
            { value: '6', label: 'Hết hạn sau 6 tháng' },
          ] },
        ],
        searchPlaceholder: 'Mã/tên thuốc',
        note: 'Danh sách gồm lô đã quá hạn và sắp hết hạn theo quy tắc xử lý gốc; sửa hạn dùng theo dòng ở trang Thuốc sắp hết hạn.',
      }} />
    </Shell>
  );
}
