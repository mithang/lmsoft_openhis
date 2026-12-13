import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/phau-thuat/soan — Soạn phẫu thuật.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function OpEditPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Soạn phẫu thuật</h1>
      <p className="mt-1 text-sm text-slate-600">
        Soạn / sửa phẫu thuật trên trang bìa (MainOpEdit).
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của SubmitOpList (zyh, ssmc). Bấm “Lưu phẫu thuật” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'ssmc', label: 'Tên phẫu thuật (ssmc)', placeholder: 'Tên phẫu thuật' }]}
        submitLabel='Lưu phẫu thuật'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
