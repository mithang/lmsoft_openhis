import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { SupplierDetail } from '@/components/SupplierDetail';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chi tiết nhà cung cấp | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode] — Chi tiết nhà cung cấp thuốc (dot-77 #70).
 * Thông tin 1 NCC tra theo mã (gysCode) qua BFF /api/hosp/suppliers ← HOSP.API 5333
 * `MedicineSupplier/Query`. Chỉ đọc. Không có endpoint trả thuốc theo NCC nên trang chỉ hiện
 * thông tin NCC + ghi rõ "chưa có dữ liệu thuốc theo NCC".
 */
export default async function Page({ params }: { params: Promise<{ gysCode: string }> }) {
  const operator = await requireOperator();
  const { gysCode } = await params;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết nhà cung cấp</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thông tin nhà cung cấp thuốc theo mã {decodeURIComponent(gysCode)}. Dữ liệu thật từ API gốc 5333
        qua máy chủ, chỉ đọc.
      </p>
      <div className="mt-4">
        <SupplierDetail gysCode={decodeURIComponent(gysCode)} />
      </div>
    </Shell>
  );
}
