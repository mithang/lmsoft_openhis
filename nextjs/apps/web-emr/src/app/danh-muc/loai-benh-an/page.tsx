import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/loai-benh-an — Loại bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function RecordTypePage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-basedata');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Loại bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Loại bệnh án (RecordType / RecordTypeForm / RecordTypeChildForm): cây loại văn bản bệnh án (GetBllxTreeList / GetBllxListGrid).
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của Common/SubmitForm (bllxmc, bllxdm). Bấm “Lưu loại bệnh án” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[{ name: 'bllxmc', label: 'Tên loại bệnh án (bllxmc)', placeholder: 'Tên loại bệnh án' }, { name: 'bllxdm', label: 'Mã loại (bllxdm)', placeholder: 'Mã loại bệnh án' }]}
        submitLabel='Lưu loại bệnh án'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
