import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { CombinationClient } from './CombinationClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Tổ hợp (mẫu gộp) | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Tổ hợp (mẫu gộp) (Combination) — dot-2391: 4 tab đối mã BHYT chỉ đọc
 * đúng 4 view gốc (Index/materialIndex/projectIndex/CatalogComparison),
 * nối UI caller cho 6 action BFF-only A022-A027 (GetMldzxx/GetClxx/
 * GetXmxx + GetYpypxx/GetYbclxx/GetYbxmxx) qua BFF /api/base ←
 * BaseController HOSP.API. Lưu đối chiếu BHYT giữ chặn (A030-A032).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tổ hợp (mẫu gộp)</h1>
      <CombinationClient />
    </Shell>
  );
}
