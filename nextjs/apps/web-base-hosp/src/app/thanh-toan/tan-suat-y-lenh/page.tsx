import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Tần suất y lệnh | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Tần suất y lệnh (SysMedicalOrderFrequency) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2422 review22 (A254/A257): đúng Index/Form gốc — chỉ Tạo mới/Sửa
 * (nút Xóa + btn_delete gốc bị comment nên bỏ deleteAction thừa; action
 * DeleteForm/API/allowlist giữ nguyên), thứ tự/nhãn lưới Mã/Tên tần
 * suất/Mô tả tên/Chu kỳ thực hiện/Đơn vị thời gian chu kỳ thực hiện/
 * zt Hiệu lực (trước Tên trước Mã, Mô tả/Mã tần suất/Chu kỳ/Trạng thái).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Tần suất y lệnh"
        group="Ủy quyền và y lệnh"
        accent="amber"
        iconPaths={["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M12 6v6l4 2"]}
        description="Danh mục tần suất thực hiện y lệnh với số lần, chu kỳ và thời gian thực hiện — chuẩn hóa cách kê và thực hiện y lệnh thuốc, dịch vụ trong điều trị."
        chips={["Số lần và chu kỳ", "Thời gian thực hiện", "Dữ liệu thật qua API gốc"]}
        highlights={[
          { value: '13 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: '8 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' },
          { value: 'Mã/Tên', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Tìm tần suất theo mã hoặc tên", "Kiểm tra số lần, chu kỳ và thời gian thực hiện", "Tạo mới hoặc sửa tần suất y lệnh", "Chuẩn hóa cách kê và thực hiện y lệnh"]}
      />
      <ThanhToanFinanceScope>
      <BaseCrudClient config={{ title: "Tần suất y lệnh", keywordPlaceholder: 'Mã/Tên', description: "Tần suất y lệnh: danh mục tần suất thực hiện y lệnh (số lần, chu kỳ, thời gian). Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicalOrderFrequency_GetGridJson', idField: 'yzpcId', fields: [{ name: 'yzpcCode', label: 'Mã', required: true, placeholder: '' }, { name: 'yzpcmc', label: 'Tên tần suất', required: true, placeholder: '' }, { name: 'yzpcmcsm', label: 'Mô tả tên', required: true, placeholder: 'VD:mỗi ngày 3 lần' }, { name: 'zxcs', label: 'Số lần thực hiện', type: 'number', step: '1', required: true, placeholder: '' }, { name: 'zxzq', label: 'Chu kỳ thực hiện', type: 'number', step: '1', required: true, placeholder: '' }, { name: 'zxzqdw', label: 'Đơn vị thời gian chu kỳ thực hiện', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'ngày' }, { value: '2', label: 'giờ' }, { value: '3', label: 'Phút' }] }, { name: 'zbz', label: 'Cờ tuần', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'zxsj', label: 'Thời gian thực hiện', required: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicalOrderFrequency_GetFormJson', submitAction: 'SysMedicalOrderFrequency_SubmitForm' }} />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
