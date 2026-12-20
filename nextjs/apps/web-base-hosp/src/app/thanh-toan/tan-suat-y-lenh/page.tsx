import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Tần suất y lệnh (SysMedicalOrderFrequency) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tần suất y lệnh</h1>
      <BaseCrudClient config={{ title: "Tần suất y lệnh", keywordPlaceholder: 'Mã/Tên', description: "Tần suất y lệnh: danh mục tần suất thực hiện y lệnh (số lần, chu kỳ, thời gian). Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicalOrderFrequency_GetGridJson', idField: 'yzpcId', fields: [{ name: 'yzpcmc', label: 'Tên tần suất' , required: true}, { name: 'yzpcmcsm', label: 'Mô tả' , required: true}, { name: 'yzpcCode', label: 'Mã tần suất' , required: true}, { name: 'zxcs', label: 'Số lần thực hiện', type: 'number', step: '1' , required: true}, { name: 'zxzq', label: 'Chu kỳ', type: 'number', step: '1' , required: true}, { name: 'zxzqdw', label: 'Đơn vị thời gian chu kỳ', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'ngày' }, { value: '2', label: 'giờ' }, { value: '3', label: 'Phút' }] }, { name: 'zbz', label: 'Cờ tuần', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'zxsj', label: 'Thời gian thực hiện', required: true }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicalOrderFrequency_GetFormJson', submitAction: 'SysMedicalOrderFrequency_SubmitForm', deleteAction: 'SysMedicalOrderFrequency_DeleteForm' }} />
    </Shell>
  );
}
