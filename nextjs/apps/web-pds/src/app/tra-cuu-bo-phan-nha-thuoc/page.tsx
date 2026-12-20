import { Shell } from '@/components/Shell';
import { PharmacyDeptSearch } from '@/components/PharmacyDeptSearch';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-bo-phan-nha-thuoc — Tra cứu bộ phận nhà thuốc theo thuốc
 * (tính năng #82, dot-73; mở lại #39 đợt 4).
 * Dữ liệu THẬT qua BFF /api/pds/pharmacy-departments: PDS.API 5337
 * `PharmacyDepartment/EmpowermentPharmacyDepartmentQuery` (không
 * [DefaultAuthorize]) — danh sách dược đã ủy quyền cho 1 thuốc theo ypId.
 * Chỉ đọc. ypId không tồn tại trả danh sách rỗng — không phải lỗi.
 */
export default async function PharmacyDeptPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu bộ phận nhà thuốc theo thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhập mã thuốc nội bộ để xem thuốc đó đã được ủy quyền cho những nhà thuốc / kho thuốc nào.
        Chưa biết mã thuốc nội bộ thì tìm thuốc theo tên hoặc mã ở khung dưới — bấm một thuốc trong kết quả để tra
        cứu ngay.
      </p>

      <PharmacyDeptSearch />
    </Shell>
  );
}
