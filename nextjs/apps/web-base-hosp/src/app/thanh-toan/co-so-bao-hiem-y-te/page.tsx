import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { GzybCatalogueClient } from './GzybCatalogueClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Cơ sở dữ liệu BHYT | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Cơ sở dữ liệu BHYT (GzybBaseInfo) — dot-2393 (A071-A074): component
 * riêng đọc thật qua BFF /api/base ← BaseController trên HOSP.API:
 * chọn danh mục BHYT → GetVer + CatalogueData(tbname, key), nút lấy
 * GetGzybItemCode_MaxLsh. Trước đây lưới CRUD chung gọi CatalogueData
 * không tbname với cột Code/Name không có trong VO nên lưới không
 * bao giờ có dữ liệu. Tải BHYT cục bộ + ghi đối chiếu mã giữ chặn,
 * ghi rõ trên trang (không nút giả).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cơ sở dữ liệu BHYT</h1>
      <GzybCatalogueClient />
    </Shell>
  );
}
