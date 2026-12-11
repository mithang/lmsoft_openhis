import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /dieu-duong — Hồ sơ điều dưỡng.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function NursingPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-nursing');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hồ sơ điều dưỡng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Hồ sơ điều dưỡng nội trú (NursingRecord): phiếu theo dõi, phiếu sau mổ, vào/ra — theo dõi sinh hiệu (Srl/Scl: lượng vào/ra), chăm sóc điều dưỡng theo ca.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của GetPatWard / GetGridJson (zyh, bq). Bấm “Tìm hồ sơ điều dưỡng” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'bq', label: 'Khoa (bq)', placeholder: 'Mã khoa điều trị' }]}
        submitLabel='Tìm hồ sơ điều dưỡng'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
