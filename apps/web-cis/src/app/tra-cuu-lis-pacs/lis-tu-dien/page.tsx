import { Shell } from '@/components/Shell';
import { LisPacsBrowser } from '@/components/LisPacsBrowser';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-lis-pacs/lis-tu-dien — Từ điển LIS (dot-72 #89).
 * 3 bảng thật qua BFF /api/lis-pacs/* ← WebAPI.Manage 8016
 * POST api/lis/<Action> (app-token AuthCenter 8015, AppId CIS).
 * Cấu hình tab nằm trong LisPacsBrowser (client).
 */
export default async function LisTuDienPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ điển LIS</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu từ điển LIS: khoa, bác sĩ và hạng mục thu phí. Dữ liệu thật từ WebAPI.Manage 8016 qua BFF, chỉ
        đọc, 15 dòng/trang.
      </p>
      <div className="mt-4">
        <LisPacsBrowser variant="lis-tu-dien" testIdPrefix="lis-tu-dien" />
      </div>
    </Shell>
  );
}
