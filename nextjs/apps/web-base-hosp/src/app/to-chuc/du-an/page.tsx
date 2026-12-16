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
      <BaseCrudClient config={{ title: "Dự án / gói mẫu", description: "Dự án / gói mẫu (SysProject): cây dự án + chi tiết mẫu gộp thuốc/vật tư. Dữ liệu thật qua BaseController (Project) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'Project_TreeViewdata', idField: 'Id', fields: [{ name: 'kmmc', label: 'Tên mục/dự án', required: true }, { name: 'kmdm', label: 'Mã mục', required: true }, { name: 'sjkmdm', label: 'Mã mục cấp trên' }, { name: 'xmlx', label: 'Loại dự án (mã số)', type: 'number' }, { name: 'gmlbz', label: 'Cờ gói mẫu (mã số)', type: 'number' }, { name: 'sl', label: 'Số lượng', type: 'number' }, { name: 'zt', label: 'Trạng thái' }], submitAction: 'Project_InsertMl', flatSubmit: true, note: "Cây dự án đọc qua TreeViewdata gốc; chi tiết mẫu (GetProjectMx/InsertProjectMx/UpdateProjectMx/deleteMl) có trong allowlist BFF.", hideKeyword: true }} />
    </Shell>
  );
}
