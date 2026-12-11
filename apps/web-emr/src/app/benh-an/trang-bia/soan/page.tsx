import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/trang-bia/soan — Soạn trang bìa bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function TrangBiaSoanPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Soạn trang bìa bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Soạn / sửa trang bìa bệnh án (MainEdit): thông tin cơ bản bệnh nhân, chẩn đoán, phẫu thuật. Lưu ý LOOP-1000 K39-D1: nav ở MainEdit bị overflow — deferred, chưa sửa ở vòng này.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form đúng trường gốc của SubmitPatBasic / SubmitMR (keyValue, zyh). Bấm “Lưu trang bìa” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả. SubmitMR gốc không có transaction (D-G20-SUBMITMR-TX-001).'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'keyValue', label: 'Mã bệnh án (keyValue)', placeholder: 'Mã trang bìa bệnh án' }]}
        submitLabel='Lưu trang bìa'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
