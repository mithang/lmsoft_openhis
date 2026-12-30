import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';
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
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="to-hop"
        description="Đối chiếu danh mục thuốc, vật tư và hạng mục với mã bảo hiểm y tế theo các tab tra cứu của hệ thống gốc."
        chips={['Đối chiếu bảo hiểm y tế', 'Thuốc · vật tư · hạng mục', 'Dữ liệu thật từ hệ thống gốc']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Tổ hợp (mẫu gộp)</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <CombinationClient />
    </div>
    </Shell>
  );
}
