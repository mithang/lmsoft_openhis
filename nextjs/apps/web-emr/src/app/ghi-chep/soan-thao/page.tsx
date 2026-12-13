import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /ghi-chep/soan-thao — Soạn ghi chép lâm sàng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function RecordEditPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-dcsoft');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Soạn ghi chép lâm sàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Soạn ghi chép lâm sàng (MedicalRecordEdit / MedicalRecordEdiForAdd, bản V2 tương tự). Trình soạn gốc dùng DCSoft DCWriter (Windows-only) — portal mới không giả vờ soạn được bằng DCWriter; trang này hiện form đúng trường + trạng thái chặn.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của SavePatientBl / UpdatePatientBl (zyh, blh). Bấm “Lưu ghi chép” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'blh', label: 'Số bệnh án (blh)', placeholder: 'Số bệnh án' }]}
        submitLabel='Lưu ghi chép'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
