import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /workspace — Bàn làm việc (Home/WorkSpace .NET).
 * Gốc: trang truy cập nhanh (menu phím tắt, có thể ghim/bỏ ghim) + chọn vai trò /
 * vị trí đăng nhập (thu ngân / bác sĩ / điều dưỡng) + thống kê theo vai trò
 * (số lượt khám, tiền thu, giường...). Tất cả dữ liệu qua domain service của
 * SSO Web .NET 5208 (IShortcutMenuDmnService, ISysUserStaffDutyDmnService) —
 * không có endpoint API cho BFF nên BLOCKED-NO-API. Form dưới đây có đúng
 * trường gốc (dutycode, tjrq) nhưng submit chỉ hiện trạng thái chặn thật.
 */
export default async function WorkspacePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bàn làm việc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Truy cập nhanh + thống kê theo vai trò đăng nhập (thu ngân / bác sĩ / điều dưỡng).
        Chọn vai trò rồi xem thống kê của ngày — dữ liệu lấy từ domain service của SSO Web .NET,
        chưa có đường API cho portal này.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được menu phím tắt"
        endpoint="Home/GetShortcutMenuList + SaveShortcutMenu (domain service SSO Web 5208)"
        unlock="Cần thêm endpoint (BaseAPI hoặc API riêng) cho menu phím tắt, hoặc giữ bàn làm việc ở bản .NET."
      />
      <BlockedActionForm
        fields={[
          { name: 'dutycode', label: 'Vai trò / vị trí (tollman = thu ngân, Doctor = bác sĩ, Nurse = điều dưỡng)', placeholder: 'Doctor' },
          { name: 'tjrq', label: 'Ngày thống kê (tjrq)', type: 'date' },
        ]}
        submitLabel="Xem thống kê theo vai trò"
        kind="BLOCKED-NO-API"
        endpoint="Home/GetUserDutyList + GetDutyTotalList (domain service SSO Web 5208)"
        unlock="Cần thêm endpoint cho thống kê theo vai trò, hoặc giữ ở bản .NET."
        hint="Ghim menu phím tắt (SaveShortcutMenu) cũng dùng chung đường domain service này — chưa lưu được ở portal mới."
      />
    </Shell>
  );
}
