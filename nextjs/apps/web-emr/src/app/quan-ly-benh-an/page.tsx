import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /quan-ly-benh-an — Quản lý bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function BlctglPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-mgmt');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Quản lý bệnh án (Blctgl/CTGLList): danh sách bệnh án theo khoa, trạng thái hoàn thành, hiệu lực (YXFHlist) — nền cho kiểm soát chất lượng hồ sơ.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của GetDiagnosisGrid / Getyxfhlist (bq, zyh). Bấm “Tìm bệnh án” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[{ name: 'bq', label: 'Khoa (bq)', placeholder: 'Mã khoa điều trị' }, { name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }]}
        submitLabel='Tìm bệnh án'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
