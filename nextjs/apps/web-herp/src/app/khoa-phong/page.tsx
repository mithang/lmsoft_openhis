import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /khoa-phong — Khoa/phòng Herp (dot-146: DepartmentController gốc qua Herp.API). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView
        config={{
          title: 'Khoa / phòng',
          description: 'Khoa/phòng dùng trong cấp phát vật tư — đúng DepartmentController.DepartmentQuery gốc.',
          action: 'DepartmentQuery',
          paged: false,
          searchFields: [{ name: 'keyword', label: 'Từ khóa khoa/phòng' }],
        }}
      />
    </Shell>
  );
}
