import { Shell } from '@/components/Shell';
import { ChargeItemSearch } from '@/components/ChargeItemSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /du-lieu-co-ban/danh-muc-thu-phi — Danh mục hạng mục thu phí (dot-81 #81).
 * Bảng hạng mục qua BFF /api/danh-muc/thu-phi ← WebAPI.Manage 8016 `GetChargeItemPage`
 * (app-token PDS → API.Manage): tìm theo tên/mã, lọc theo nhóm thu phí (57 nhóm),
 * phân trang server-side, bấm 1 dòng → trang chi tiết. Chỉ đọc; không nút
 * thêm/sửa/xóa hạng mục (ghi, chờ quyết #1).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục hạng mục thu phí</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục hạng mục thu phí (SysChargeItemVO): bảng hạng mục có tìm kiếm theo tên/mã, lọc
        theo nhóm thu phí và phân trang server-side. Dữ liệu thật từ WebAPI.Manage 8016 qua BFF,
        chỉ đọc. Bấm “Xem chi tiết” để xem thông tin một hạng mục.
      </p>
      <div className="mt-4">
        <ChargeItemSearch />
      </div>
    </Shell>
  );
}
