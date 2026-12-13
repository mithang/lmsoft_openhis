import { Shell } from '@/components/Shell';
import { MedicineDetail } from '@/components/MedicineDetail';
import { requireOperator } from '@/lib/require-operator';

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
        Thông tin thuốc theo mã {decodeURIComponent(ypCode)}. Dữ liệu thật từ WebAPI.Manage 8016
        qua BFF, chỉ đọc.
      </p>
      <div className="mt-4">
        <MedicineDetail ypCode={decodeURIComponent(ypCode)} />
      </div>
    </Shell>
  );
}
