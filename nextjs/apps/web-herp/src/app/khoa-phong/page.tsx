import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { DEPARTMENT_COLUMNS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** /khoa-phong — Khoa/phòng Herp (dot-146: DepartmentController gốc qua Herp.API). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView
        config={{
          title: 'Khoa / phòng',
          description: 'Phòng dùng trong cấp phát vật tư — đúng bản gốc.',
          action: 'DepartmentQuery', columns: DEPARTMENT_COLUMNS,
          paged: false,
          searchFields: [{ name: 'keyword', label: 'Từ khóa khoa/phòng' }],
        }}
      />
    </Shell>
  );
}
