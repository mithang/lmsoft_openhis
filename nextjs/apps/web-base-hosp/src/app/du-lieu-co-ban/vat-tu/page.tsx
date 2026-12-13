import { Shell } from '@/components/Shell';
import { MaterialSearch } from '@/components/MaterialSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /du-lieu-co-ban/vat-tu — Danh mục vật tư (dot-81 #81).
 * Bảng vật tư qua BFF /api/danh-muc/vat-tu ← WebAPI.Manage 8016 `GetMaterialItemPage`
 * (app-token PDS → API.Manage), phân trang server-side. Chỉ đọc.
 * Demo total 0 (sfdlCode='18', không có vật tư) — endpoint chạy đúng nên trang hiện
 * empty-state trung thực, không bịa số.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục vật tư</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục vật tư (SysChargeItemVO, sfdlCode=18): bảng vật tư có tìm kiếm theo tên/mã và
        phân trang server-side. Dữ liệu thật từ WebAPI.Manage 8016 qua BFF, chỉ đọc. Demo hiện
        chưa có dữ liệu vật tư (0 dòng).
      </p>
      <div className="mt-4">
        <MaterialSearch />
      </div>
    </Shell>
  );
}
