import Link from 'next/link';
import { findMrmsReportBridge } from '@/lib/mrms-report-bridge';

/**
 * dot-141 #151 — banner cầu nối cho stub báo cáo MRMS (mẫu dot-140/dot-136):
 * nêu giới hạn trung thực + link tới trang dữ liệu thật cùng portal + nguồn
 * dữ liệu trang đích. Phần gốc vẫn BLOCKED-NO-API ở BlockedPanel bên dưới.
 * Route không có trong map (vd /bao-cao/tu-vong) → không render gì.
 */
export function BridgePanel({ route }: { route: string }) {
  const bridge = findMrmsReportBridge(route);
  if (!bridge) return null;
  return (
    <div className="mb-4 mt-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <p>{bridge.note}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {bridge.targets.map((target) => (
          <Link prefetch={false}
            key={target.href}
            href={target.href}
            className="inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-3 py-1.5 font-medium text-white hover:bg-teal-800"
          >
            {target.label}
          </Link>
        ))}
      </div>
      {bridge.targets.map((target) => (
        <p key={target.href} className="mt-2 text-xs">
          Nguồn dữ liệu trang đích: {target.source}.
        </p>
      ))}
    </div>
  );
}
