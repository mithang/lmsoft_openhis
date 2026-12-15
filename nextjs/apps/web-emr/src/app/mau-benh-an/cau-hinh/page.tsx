import { Shell } from '@/components/Shell';
import { TemplateDutyView } from '@/components/EmrAdminViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấu hình mẫu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Phân công quyền mẫu thật (GetTemplateDuty/AssignTemplateDuty); soạn nội dung mẫu DCSoft vẫn giới hạn, không sửa template gốc.</p>
      <TemplateDutyView />
    </Shell>
  );
}
