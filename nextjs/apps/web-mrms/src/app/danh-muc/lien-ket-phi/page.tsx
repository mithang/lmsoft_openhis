import Link from 'next/link';
import { Shell } from '@/components/Shell';
import {
  LIEN_KET_PHI_LIMIT_NOTE,
  LIEN_KET_PHI_TARGET_HREF,
  LIEN_KET_PHI_TARGET_LABEL,
  LIEN_KET_PHI_TARGET_SOURCE,
} from '@/lib/lien-ket-phi';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/lien-ket-phi — Liên kết phí (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (MrFeeRelDmnService — chỉ MRMS Web 5232 đọc/ghi được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Liên kết phí</h1>
      <p className="mt-1 text-sm text-slate-600">Liên kết phí trang đầu với phí HIS (MrFeeRel — GetPagintionList / GetFeeSel / Save).</p>
      <div className="mb-4 mt-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <p>{LIEN_KET_PHI_LIMIT_NOTE}</p>
        <Link
          href={LIEN_KET_PHI_TARGET_HREF}
          className="mt-2 inline-block rounded-md bg-teal-700 px-3 py-1.5 font-medium text-white hover:bg-teal-800"
        >
          {LIEN_KET_PHI_TARGET_LABEL}
        </Link>
        <p className="mt-2 text-xs">Nguồn dữ liệu trang đích: {LIEN_KET_PHI_TARGET_SOURCE}.</p>
      </div>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Liên kết phí chưa kết nối được"
        endpoint="DB MRMS nội bộ (MrFeeRelDmnService — chỉ MRMS Web 5232 đọc/ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint danh mục vào MRMS.API 5332."
      />

    </Shell>
  );
}
