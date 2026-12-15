import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cơ sở dữ liệu BHYT (GzybBaseInfo) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cơ sở dữ liệu BHYT</h1>
      <BaseCrudClient config={{ title: "Cơ sở dữ liệu BHYT", description: "Cơ sở dữ liệu BHYT (SysGzybBaseInfo): danh mục BHYT + đối chiếu mã (SaveCodeConstrast). Dữ liệu thật qua BaseController (GzybBaseInfo) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'GzybBaseInfo_CatalogueData', idField: 'Id', fields: [{ name: 'Code', label: 'Mã' }, { name: 'Name', label: 'Tên danh mục BHYT' }], note: "Chỉ đọc danh mục BHYT. Lưu đối chiếu mã (SaveCodeConstrast) là ghi đối chiếu BHYT — không mở ở portal mới, giữ chặn." }} />
    </Shell>
  );
}
