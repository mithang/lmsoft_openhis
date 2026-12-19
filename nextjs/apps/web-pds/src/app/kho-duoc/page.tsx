import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /kho-duoc — dot-150 parity PharmacyDepartmentController Web (3 action). dot-1661: placeholder theo gốc PharmacyDepartment/Index + SQL keyword LIKE yfbmCode/yfbmmc/py (trước đây thiếu chữ đầu pinyin). dot-1736: label form px 'Sắp xếp' đúng formTitle + grid PharmacyDepartment Form/Index (trước 'Thứ tự'; zt form 'Trạng thái' giữ nguyên vì formTitle gốc 'Trạng thái:' + checkbox 'Hiệu lực'). dot-1746: bổ sung cột lưới px 'Sắp xếp' cuối lưới đúng PharmacyDepartment/Index (trước chỉ có form px; GetGridJson select * xt_yfbm + VO px nên dữ liệu thật, align right như quay-thuoc/tu-dien). dot-1753: bổ sung nốt cột gốc còn thiếu py 'Chữ đầu pinyin' (trước ksCode như colModel) + audit CreatorCode/CreateTime/LastModifierCode/LastModifyTime giữa zt và px đúng thứ tự gốc (VO có đủ 5 field + select * nên dữ liệu thật, không sửa backend; cột thêm mzzybz/yjbmjb giữ nguyên). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kho dược / Bộ phận nhà thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Sách đầy đủ bộ phận nhà thuốc/kho dược — dữ liệu thật từ API gốc, thêm/sửa đúng quy tắc xử lý gốc. cứu theo thuốc vẫn ở trang cứu bộ phận nhà thuốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDepartment/GetGridJson', paged: true,
        columns: [
          { key: 'yfbmCode', header: 'Mã bộ phận' },
          { key: 'yfbmmc', header: 'Tên bộ phận' },
          { key: 'py', header: 'Chữ đầu pinyin' },
          { key: 'ksCode', header: 'Mã khoa' },
          { key: 'mzzybz', header: 'Loại phát', labels: { '0': 'Không phát thuốc', '1': 'Thuốc ngoại trú', '2': 'Thuốc nội trú', '3': 'Dùng chung' } },
          { key: 'yjbmjb', header: 'Cấp', align: 'center' },
          { key: 'zt', header: 'Hiệu lực', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
          { key: 'CreatorCode', header: 'Người tạo' },
          { key: 'CreateTime', header: 'Thời gian tạo' },
          { key: 'LastModifierCode', header: 'Sửa cuối', align: 'center' },
          { key: 'LastModifyTime', header: 'Thời gian sửa cuối', align: 'center' },
          { key: 'px', header: 'Sắp xếp', align: 'right' },
        ],
        rowKey: 'yfbmId',
        formFields: [
          { name: 'yfbmCode', label: 'Mã bộ phận', required: true },
          { name: 'yfbmmc', label: 'Tên bộ phận', required: true },
          { name: 'ksCode', label: 'Mã khoa', required: true },
          { name: 'py', label: 'Chữ đầu mã vần', required: true },
          { name: 'mzzybz', label: 'Loại phát', type: 'select', required: true, options: [
            { value: '0', label: 'Không phát thuốc' }, { value: '1', label: 'Thuốc ngoại trú' },
            { value: '2', label: 'Thuốc nội trú' }, { value: '3', label: 'Dùng chung ngoại trú/nội trú' }] },
          { name: 'yjbmjb', label: 'Cấp khoa dược', type: 'number', required: true },
          { name: 'px', label: 'Sắp xếp', type: 'number' },
          { name: 'zt', label: 'Trạng thái', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/PharmacyDepartment/submitForm',
        keyParam: 'keyValue', keyField: 'yfbmId',
        searchPlaceholder: 'Tên/Mã/Chữ đầu pinyin',
      }} />
    </Shell>
  );
}
