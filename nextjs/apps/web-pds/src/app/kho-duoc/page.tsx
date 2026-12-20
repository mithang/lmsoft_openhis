import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /kho-duoc — dot-150 parity PharmacyDepartmentController Web (3 action). dot-1661: placeholder theo gốc PharmacyDepartment/Index + SQL keyword LIKE yfbmCode/yfbmmc/py (trước đây thiếu chữ đầu phiên âm). dot-1736: label form px 'Sắp xếp' đúng formTitle + grid PharmacyDepartment Form/Index (trước 'Thứ tự'; zt form 'Trạng thái' giữ nguyên vì formTitle gốc 'Trạng thái:' + checkbox 'Hiệu lực'). dot-1746: bổ sung cột lưới px 'Sắp xếp' cuối lưới đúng PharmacyDepartment/Index (trước chỉ có form px; GetGridJson select * xt_yfbm + VO px nên dữ liệu thật, align right như quay-thuoc/tu-dien). dot-1753: bổ sung nốt cột gốc còn thiếu py 'Chữ đầu phiên âm' (trước ksCode như colModel) + audit CreatorCode/CreateTime/LastModifierCode/LastModifyTime giữa zt và px đúng thứ tự gốc (VO có đủ 5 field + select * nên dữ liệu thật, không sửa backend; cột thêm mzzybz/yjbmjb giữ nguyên). dot-1765: lưới yfbmmc 'Tên' trước yfbmCode 'Mã' đúng colModel gốc (trước đảo thứ tự + nhãn mở rộng 'Mã/Tên bộ phận'); form đúng thứ tự/nhãn PharmacyDepartment/Form: yfbmmc 'Tên', yfbmCode 'Mã', ksCode 'Mã khoa tương ứng', bổ sung ynwbz 'Cờ trong/ngoài viện' + fybz 'Cờ phát thuốc' (checkbox gốc checked, ParityPanel không có checkbox nên select 1/0 default '1' như zt; backend submitForm MapFlag 1/0/true/false, tạo mới mặc định '1', sửa giữ nếu vắng — trước FE không gửi nên không đặt được 0), yjbmjb select 'Khoa dược cấp 1/2' đúng options gốc (trước number tự do, backend chỉ nhận 1/2), mzzybz 'Cờ ngoại trú/nội trú', py 'Chữ đầu phiên âm' (trước 'Chữ đầu mã vần'), zt default '1' như checkbox gốc checked. dot-1850: align đúng colModel PharmacyDepartment/Index — px/LastModifierCode/LastModifyTime bỏ align right/center (gốc 'left'), zt align 'center' (gốc center). dot-1942: placeholder form yfbmmc/yfbmCode/ksCode đúng PharmacyDepartment/Form:25/31/37 (trước FE không placeholder). dot-1955: header lưới mzzybz 'Cờ ngoại trú/nội trú' + yjbmjb 'Cấp khoa dược' đúng formTitle PharmacyDepartment/Form:67/49 và nhãn form cùng trang (trước 'Loại phát'/'Cấp' cụt; 2 cột FE bổ sung ngoài colModel Index nên lấy nhãn form gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kho dược / Bộ phận nhà thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách đầy đủ bộ phận nhà thuốc/kho dược — dữ liệu thật từ API gốc, thêm/sửa đúng quy tắc xử lý gốc. Tra cứu theo thuốc vẫn ở trang tra cứu bộ phận nhà thuốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDepartment/GetGridJson', paged: true,
        columns: [
          { key: 'yfbmmc', header: 'Tên' },
          { key: 'yfbmCode', header: 'Mã' },
          { key: 'py', header: 'Chữ đầu phiên âm' },
          { key: 'ksCode', header: 'Mã khoa' },
          { key: 'mzzybz', header: 'Cờ ngoại trú/nội trú', labels: { '0': 'Không phát thuốc', '1': 'Thuốc ngoại trú', '2': 'Thuốc nội trú', '3': 'Dùng chung' } },
          { key: 'yjbmjb', header: 'Cấp khoa dược', align: 'center' },
          { key: 'zt', header: 'Hiệu lực', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
          { key: 'CreatorCode', header: 'Người tạo' },
          { key: 'CreateTime', header: 'Thời gian tạo' },
          { key: 'LastModifierCode', header: 'Sửa cuối' },
          { key: 'LastModifyTime', header: 'Thời gian sửa cuối' },
          { key: 'px', header: 'Sắp xếp' },
        ],
        rowKey: 'yfbmId',
        formFields: [
          { name: 'yfbmmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' },
          { name: 'yfbmCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' },
          { name: 'ksCode', label: 'Mã khoa tương ứng', required: true, placeholder: 'Vui lòng nhập mã khoa' },
          { name: 'ynwbz', label: 'Cờ trong/ngoài viện', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Trong viện' }, { value: '0', label: 'Ngoài viện' }] },
          { name: 'yjbmjb', label: 'Cấp khoa dược', type: 'select', required: true, options: [
            { value: '1', label: 'Khoa dược cấp 1' }, { value: '2', label: 'Khoa dược cấp 2' }] },
          { name: 'fybz', label: 'Cờ phát thuốc', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Cho phép phát thuốc' }, { value: '0', label: 'Không cho phép phát thuốc' }] },
          { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [
            { value: '0', label: 'Không phát thuốc' }, { value: '1', label: 'Thuốc ngoại trú' },
            { value: '2', label: 'Thuốc nội trú' }, { value: '3', label: 'Dùng chung ngoại trú/nội trú' }] },
          { name: 'py', label: 'Chữ đầu phiên âm', required: true },
          { name: 'px', label: 'Sắp xếp', type: 'number', step: '1' },
          { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/PharmacyDepartment/submitForm',
        keyParam: 'keyValue', keyField: 'yfbmId',
        searchPlaceholder: 'Tên/Mã/Chữ đầu phiên âm',
      }} />
    </Shell>
  );
}
