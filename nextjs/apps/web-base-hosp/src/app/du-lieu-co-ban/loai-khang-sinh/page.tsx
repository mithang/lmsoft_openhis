import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { AntibioticTypeClient } from './AntibioticTypeClient';

export const dynamic = 'force-dynamic';

/**
 * Loại kháng sinh (AntibioticType) — dot-2415 (review 17/100):
 * master-detail đúng gốc AntibioticTypeQuerry.cshtml (nhóm lớn cấp 1
 * trái, phân loại chi tiết cấp 2 phải theo nhóm lớn đã chọn) thay
 * BaseCrudClient một lưới cấp 1 cũ (cấp 2 tạo ra không xem/sửa/xóa
 * được). Dữ liệu thật qua BFF /api/base ← HOSP.API BaseController
 * AntibioticType_* (SelectGridList/GetById/SubmitForm/DeleteData).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu loại kháng sinh</h1>
      <AntibioticTypeClient />
    </Shell>
  );
}
