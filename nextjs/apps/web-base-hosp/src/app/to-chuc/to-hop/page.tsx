import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Tổ hợp (mẫu gộp) (Combination) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tổ hợp (mẫu gộp)</h1>
      <BaseCrudClient config={{ title: "Tổ hợp (mẫu gộp)", description: "Mẫu gộp tổ hợp (SysCombination): danh sách thuốc/vật tư/hạng mục để gộp thành mẫu dùng chung (thuốc–BHYT, vật tư, hạng mục). Dữ liệu thật qua BaseController (Combination) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'Combination_GetYpxxList', idField: 'ypCode', fields: [{ name: 'ypCode', label: 'Mã thuốc' }, { name: 'ypmc', label: 'Tên thuốc' }], note: "Chỉ đọc danh sách đối chiếu. Lưu đối chiếu BHYT (SaveYpYb/SaveYpcl/SaveYpxm) là ghi đối chiếu BHYT nhạy cảm — không mở ở portal mới, giữ chặn.", searchFields: [{ name: 'ybCode', label: 'Mã BHYT' }] }} />
    </Shell>
  );
}
