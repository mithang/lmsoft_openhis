import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dự án / gói mẫu (Project) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dự án / gói mẫu</h1>
      <BaseCrudClient config={{ title: "Dự án / gói mẫu", description: "Dự án gói mẫu: cây dự án + chi tiết mẫu gộp thuốc/vật tư. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Project_TreeViewdata', idField: 'id', fields: [{ name: 'text', label: 'Tên mục/dự án', hideInForm: true }, { name: 'value', label: 'Mã mục', hideInForm: true }, { name: 'parentId', label: 'Mã mục cấp trên', hideInForm: true }, { name: 'Ex1', label: 'Loại nút', type: 'select', hideInForm: true, options: [{ value: 'p', label: 'Nút cha' }, { value: 'c', label: 'Nút con' }] }, { name: 'kmmc', label: 'Tên mục/dự án', required: true, hideInTable: true }, { name: 'kmdm', label: 'Mã mục', required: true, hideInTable: true }, { name: 'sjkmdm', label: 'Mã mục cấp trên', hideInTable: true }, { name: 'xmlx', label: 'Loại dự án (mã số)', type: 'number', step: '1', hideInTable: true }, { name: 'gmlbz', label: 'Cờ gói mẫu (mã số)', type: 'number', step: '1', hideInTable: true }, { name: 'sl', label: 'Số lượng', type: 'number', hideInTable: true }, { name: 'zt', label: 'Trạng thái', hideInTable: true }], formAction: 'Project_GetMlByKmdm', formActionParams: { kmdm: 'id' }, submitAction: 'Project_InsertMl', updateAction: 'Project_UpdateMl', flatSubmit: true, note: "Cây dự án đọc qua bản gốc; chi tiết mẫu có trong danh sách cho phép của máy chủ.", hideKeyword: true }} />
    </Shell>
  );
}
