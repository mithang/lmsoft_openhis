import { Shell } from '@/components/Shell';
import { ChucVuClient } from '@/components/ChucVuClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Chức vụ (GetsysStaffDutyList) — 10 dòng thật qua BaseAPI POST api/organize/GetsysStaffDutyList.
 * Cột thật: dutyCode / dutyName / staffName / staffGh. Bấm 1 chức vụ → bảng bác sĩ
 * ngoại trú qua GetStaffByDutyCode (hiện trả rỗng do lỗi vendor — xem DutyDoctors).
 * Viết lại từ trang stub BLOCKED-NO-API (dot-112 #124, bằng app-token His.NextJS → HIS.BaseAPI).
 * Chỉ đọc — thêm/sửa/khóa là ghi, chờ quyết #1.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chức vụ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách 10 chức vụ nhân viên (bác sĩ khám sức khỏe, nhân viên thu phí…) — dùng khi phân công
        nhân viên theo chức vụ. Dữ liệu thật qua BaseAPI{' '}
        <code>POST api/organize/GetsysStaffDutyList</code>. Chỉ đọc — thêm/sửa/khóa là ghi, chờ quyết #1.
      </p>
      <div className="mt-4">
        <ChucVuClient />
      </div>
    </Shell>
  );
}
