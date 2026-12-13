import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /co-so/chi-tiet — Chi tiết cơ sở (Organize/Details, kế thừa từ ControllerBase).
 * Đây là view Details DUY NHẤT có file .cshtml trong Base Web (16 controller
 * còn lại có action Details nhưng không có view). Dữ liệu qua
 * Organize/GetFormJson → ISysOrganizeRepository — BLOCKED-NO-API.
 */
export default async function OrganizeDetailsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết cơ sở</h1>
      <p className="mt-1 text-sm text-slate-600">
        Xem chi tiết một cơ sở (Organize/Details). Chọn cơ sở ở trang Quản lý cơ sở trước — danh sách cơ sở chưa tải được
        nên trang này hiển thị trạng thái chặn thật thay vì chi tiết giả.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được chi tiết cơ sở"
        endpoint="Organize/GetFormJson?keyValue → ISysOrganizeRepository (Base Web 5238)"
        unlock="Dữ liệu nằm trong DB qua repository của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ trang này ở bản .NET."
      />
      <BlockedActionForm
        fields={[
          { name: 'keyValue', label: 'Id cơ sở (keyValue)', placeholder: 'Id của cơ sở cần xem' },
          { name: 'Name', label: 'Tên cơ sở', placeholder: 'Tên đầy đủ' },
          { name: 'Code', label: 'Mã cơ sở', placeholder: 'Mã duy nhất' },
        ]}
        submitLabel="Tải chi tiết"
        kind="BLOCKED-NO-API"
        endpoint="Organize/GetFormJson?keyValue → ISysOrganizeRepository (Base Web 5238)"
        unlock="Dữ liệu nằm trong DB qua repository của Base Web .NET 5238, không có endpoint API cho BFF."
        hint="Form chi tiết gốc (Organize/Details + Form) dùng đúng các trường trên; nút tải ở portal mới chỉ hiện trạng thái chặn, không hiển thị chi tiết giả."
      />
    </Shell>
  );
}
