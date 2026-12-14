import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { PHI_MO_LIMIT_NOTE, PHI_MO_TARGET_HREF, PHI_MO_TARGET_LABEL, PHI_MO_TARGET_SOURCE } from '@/lib/phi-mo';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /phi-mo — Báo cáo phí mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function FeeReportPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo phí mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Báo cáo phí mổ (OpFeeReport): báo cáo qua Report Server — phí theo ca mổ, theo khoa và theo thời gian. Báo cáo cần Report Server đang chạy và dữ liệu phí thật từ DB OR.
      </p>
      <div className="mb-4 mt-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <p>{PHI_MO_LIMIT_NOTE}</p>
        <Link
          href={PHI_MO_TARGET_HREF}
          className="mt-2 inline-block rounded-md bg-teal-700 px-3 py-1.5 font-medium text-white hover:bg-teal-800"
        >
          {PHI_MO_TARGET_LABEL}
        </Link>
        <p className="mt-2 text-xs">Nguồn dữ liệu trang đích: {PHI_MO_TARGET_SOURCE}.</p>
      </div>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ReportServer.HOST + DB OR nội bộ (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 + Report Server, hoặc thêm endpoint báo cáo vào OR.API 5331."
      />
      <p className="mt-4 text-sm text-slate-600">
        Trang này là khung xem báo cáo của Report Server — không có form nhập riêng. Khi Report Server
        và OR Web mở khóa, báo cáo phí thật sẽ hiển thị tại đây.
      </p>

    </Shell>
  );
}
