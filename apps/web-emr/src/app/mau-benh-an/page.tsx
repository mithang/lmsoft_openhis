import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /mau-benh-an — Mẫu bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function TemplatePage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-template');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Mẫu bệnh án (MedRecordTemplate / TemplateDesign): trình soạn mẫu bệnh án dùng DCSoft DCWriter (Windows-only) + ghi file mẫu xuống đĩa máy chủ. 8 template items là HARD-BAN (LOOP-1000) — portal mới KHÔNG migrate mẫu bệnh án, không có trình soạn mẫu, không lưu mẫu giả.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
