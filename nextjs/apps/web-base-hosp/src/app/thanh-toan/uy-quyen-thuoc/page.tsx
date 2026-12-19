import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Ủy quyền thuốc (SysMedicineAuthority) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ủy quyền thuốc</h1>
      <BaseCrudClient config={{ title: "Ủy quyền thuốc", description: "Ủy quyền thuốc: danh mục ủy quyền dùng thuốc theo thuộc tính/phân loại/khoa. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineAuthority_GetGridJson', idField: 'qxId', fields: [{ name: 'qxCode', label: 'Mã ủy quyền' , required: true}, { name: 'qxmc', label: 'Tên ủy quyền' }, { name: 'rel_lxcode', label: 'Loại liên hệ', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Thuốc đặc biệt' }, { value: '2', label: 'Nhóm thu phí lớn' }, { value: '3', label: 'Kháng sinh' }] }, { name: 'rel_lxname', label: 'Tên loại liên hệ', hideInForm: true }, { name: 'rel_value', label: 'Giá trị liên hệ', required: true }, { name: 'rel_name', label: 'Tên giá trị liên hệ', hideInForm: true }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineAuthority_GetFormJson', submitAction: 'SysMedicineAuthority_SubmitForm' }} />
    </Shell>
  );
}
