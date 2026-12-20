import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Loại kháng sinh (AntibioticType) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Loại kháng sinh</h1>
      <BaseCrudClient config={{ title: "Loại kháng sinh", hideKeyword: true, description: "Loại kháng sinh: tra cứu + cấu hình loại kháng sinh. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'AntibioticType_SelectGridList', fixedParams: { typelevel: '1' }, idField: 'Id', fields: [{ name: 'typeName', label: 'Tên phân loại', required: true }, { name: 'typelevel', label: 'Cấp phân loại', type: 'select', required: true, defaultValue: '1', options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Phân loại cấp 1' }, { value: '2', label: 'Phân loại cấp 2' }] }, { name: 'qxjb', label: 'Cấp quyền', type: 'select', defaultValue: '0', hideInTable: true, options: [{ value: '0', label: 'Thuốc dùng không hạn chế' }, { value: '1', label: 'Thuốc dùng hạn chế' }, { value: '2', label: 'Thuốc sử dụng đặc biệt' }] }, { name: 'qxjbmc', label: 'Cấp quyền', hideInForm: true }, { name: 'parentId', label: 'Nhóm lớn cha (khi cấp 2)', type: 'select', hideInTable: true, optionsAction: 'AntibioticType_SelectGridList', optionsParams: { typelevel: '1' }, optionsValueField: 'Id', optionsLabelField: 'typeName' }], formAction: 'AntibioticType_GetById', submitAction: 'AntibioticType_SubmitForm_AntibioticType', deleteAction: 'AntibioticType_DeleteData' }} />
    </Shell>
  );
}
