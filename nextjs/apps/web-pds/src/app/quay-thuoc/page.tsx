import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /quay-thuoc — dot-150 parity PharmacyWindowController (4 action). dot-1711: header px 'Sắp xếp', zt 'Hiệu lực' đúng gốc PharmacyWindow/Index (trước 'Thứ tự'/'Trạng thái'); yfckCode/yfckmc giữ 'Mã/Tên cửa sổ' rõ hơn 'Mã'/'Tên' gốc và khớp nhãn form. dot-1736: label form px 'Sắp xếp' đúng formTitle PharmacyWindow/Form (trước 'Thứ tự', header đã đúng dot-1711; zt form 'Trạng thái' giữ nguyên vì formTitle gốc là 'Trạng thái:' + checkbox 'Hiệu lực'). dot-1826: bổ sung cột audit gốc CreatorCode 'Người tạo'/CreateTime 'Thời gian tạo' sau zt đúng colModel PharmacyWindow/Index (SQL GetPagintionList select yfck.CreateTime/yfck.CreatorCode + PharmacyWindowVO đủ field nên dữ liệu thật, không sửa backend; LastModifierCode/LastModifyTime gốc chưa thêm vì SQL/VO danh sách không select/không có field — cần sửa backend riêng). dot-1846: thứ tự cột lưới + field form yfckmc 'Tên cửa sổ' trước yfckCode 'Mã cửa sổ' đúng colModel PharmacyWindow/Index ('Tên' trước 'Mã') và formTitle PharmacyWindow/Form (Tên trước Mã); trước FE mã trước tên lệch gốc. dot-1850: px bỏ align right (mặc định left) đúng colModel gốc align 'left'; zt gốc align 'left' nên giữ không align, khác tu-dien/kho-duoc zt center. dot-1858: searchPlaceholder 'Tên/Mã' đúng placeholder gốc PharmacyWindow/Index (trước 'Mã/tên cửa sổ' ngược thứ tự Tên/Mã, residual verify dot-1846). dot-1949: placeholder form yfckmc 'Vui lòng nhập tên' đúng PharmacyWindow/Form:25 (trước FE không placeholder; yfckCode gốc placeholder lỗi 'Vui lòng nhập tên' Form:31 không sao chép). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quầy thuốc / Cửa sổ phát</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục cửa sổ phát thuốc — dữ liệu thật từ API gốc, thêm/sửa đúng quy tắc xử lý gốc.</p>
      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyWindow/GetWindowsInformation', paged: true,
        columns: [
          { key: 'yfckmc', header: 'Tên cửa sổ' },
          { key: 'yfckCode', header: 'Mã cửa sổ' },
          { key: 'px', header: 'Sắp xếp' },
          { key: 'zt', header: 'Hiệu lực', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } },
          { key: 'CreatorCode', header: 'Người tạo' },
          { key: 'CreateTime', header: 'Thời gian tạo' },
        ],
        rowKey: 'yfckId',
        formFields: [
          { name: 'yfckmc', label: 'Tên cửa sổ', required: true, placeholder: 'Vui lòng nhập tên' },
          { name: 'yfckCode', label: 'Mã cửa sổ', required: true },
          { name: 'px', label: 'Sắp xếp', type: 'number', step: '1' },
          { name: 'zt', label: 'Trạng thái', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] },
        ],
        submitEndpoint: '/api/PharmacyWindow/submitForm',
        keyParam: 'keyValue', keyField: 'yfckId',
        searchPlaceholder: 'Tên/Mã',
        note: 'Tạo mới thuộc tổ chức của phiên đăng nhập; hệ thống vẫn kiểm tra cơ sở y tế như bản gốc, nếu bị từ chối thông điệp gốc sẽ hiện ở trên.',
      }} />
    </Shell>
  );
}
