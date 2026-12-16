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
      <BaseCrudClient config={{ title: "Ủy quyền thuốc", description: "Ủy quyền thuốc (SysMedicineAuthority): danh mục ủy quyền dùng thuốc theo thuộc tính/phân loại/khoa. Dữ liệu thật qua BaseController (SysMedicineAuthority) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysMedicineAuthority_GetGridJson', idField: 'Id', fields: [{ name: 'qxCode', label: 'Mã ủy quyền' , required: true}, { name: 'qxmc', label: 'Tên ủy quyền' }, { name: 'rel_lxcode', label: 'Loại liên hệ', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Thuốc đặc biệt' }, { value: '2', label: 'Nhóm thu phí lớn' }, { value: '3', label: 'Kháng sinh' }] }, { name: 'div_ypsx', label: 'Thuộc tính thuốc' }, { name: 'div_sfdl', label: 'Phân loại phí' }, { name: 'sfdlCode', label: 'Mã phân loại' , required: true}, { name: 'div_kss', label: 'Khoa' }, { name: 'rel_value', label: 'Giá trị liên hệ' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicineAuthority_GetFormJson', submitAction: 'SysMedicineAuthority_SubmitForm' }} />
    </Shell>
  );
}
