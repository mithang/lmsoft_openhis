import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-155 Sett phần 2 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị hệ thống — danh mục Sett</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục thật: khoa/nhân viên (Base), loại bệnh nhân/phương thức thanh toán/đại loại phí (Sett). catalog: department, staff, brxz, xjzffs, sfdl.</p>
      <SettParityPanel sections={[
        { title: 'Danh mục', action: 'SystemManage_GetCatalogList', autoLoad: true,
          fields: [{ name: 'catalog', label: 'Danh mục', defaultValue: 'department' }, { name: 'keyword', label: 'Từ khóa' }],
          columns: [{ key: 'code', label: 'Mã' }, { key: 'name', label: 'Tên' }, { key: 'py', label: 'Viết tắt' }] },
      ]} />
    </Shell>
  );
}
