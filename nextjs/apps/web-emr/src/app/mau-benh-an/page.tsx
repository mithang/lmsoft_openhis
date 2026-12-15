import { Shell } from '@/components/Shell';
import { TemplatesView } from '@/components/EmrRecordViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-144 parity — dữ liệu thật Manage 8016, xem lib/emr-record.ts. */
export default async function TemplatePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">MedRecordTemplateController — danh sách mẫu bệnh án thật (MedicalblmbRecord), chỉ đọc/hiển thị, không sửa nội dung mẫu gốc.</p>
      <TemplatesView />
    </Shell>
  );
}
