import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao — Báo cáo bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ReportPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-report');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Báo cáo bệnh án (Report/BasyReport): báo cáo trang bìa bệnh án (BASY) theo khoa / khoảng ngày.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của BasyReport (bq, ksrq). Bấm “Xem báo cáo” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả báo cáo giả.'
        fields={[{ name: 'bq', label: 'Khoa (bq)', placeholder: 'Mã khoa' }, { name: 'ksrq', label: 'Từ ngày (ksrq)', placeholder: 'Từ ngày' }]}
        submitLabel='Xem báo cáo'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
