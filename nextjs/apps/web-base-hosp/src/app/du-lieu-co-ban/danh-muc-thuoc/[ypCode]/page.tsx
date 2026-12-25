import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { MedicineDetail } from '@/components/MedicineDetail';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Chi tiết thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /du-lieu-co-ban/danh-muc-thuoc/[ypCode] — Chi tiết thuốc (dot-81 #81).
 * Thông tin 1 thuốc tra theo mã (ypCode) qua BFF /api/danh-muc/thuoc/[ypCode] ←
 * WebAPI.Manage 8016 `GetMedicinePage` (queryParams.ypdm). Chỉ đọc. Tên thuốc /
 * nhà sản xuất hiển thị đúng dữ liệu gốc (chưa dịch); dạng bào chế chỉ có mã jx.
 */
export default async function Page({ params }: { params: Promise<{ ypCode: string }> }) {
  const operator = await requireOperator();
  const { ypCode } = await params;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thông tin thuốc theo mã {decodeURIComponent(ypCode)}. Dữ liệu thật từ hệ thống gốc
        qua máy chủ, chỉ đọc.
      </p>
      <div className="mt-4">
        <MedicineDetail ypCode={decodeURIComponent(ypCode)} />
      </div>
    </Shell>
  );
}
