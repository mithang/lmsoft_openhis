import { Shell } from '@/components/Shell';
import { ParityGrid } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn nhân viên</h1>
      <p className="mt-1 text-sm text-slate-600">Nhân viên theo chức vụ thật (Common/GetStaffListByDutyCode) và khoa (Common/GetDepartment).</p>
      <ParityGrid endpoint="/api/Common/GetStaffListByDutyCode" columns={[]} filters={[{"name": "dutyCode", "label": "Mã chức vụ"}, {"name": "keyword", "label": "Từ khóa"}]} note="" />
      <ParityGrid endpoint="/api/Common/GetDepartment" columns={[]} filters={[{"name": "keyword", "label": "Từ khóa"}]} note="" />
    </Shell>
  );
}
