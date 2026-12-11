import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /co-so/ung-dung — Ứng dụng của cơ sở (Organize/Applications).
 * LƯU Ý ĐỐI CHIẾU: view Organize/Applications.cshtml TỒN TẠI nhưng KHÔNG CÓ
 * action nào trong OrganizeController trả về nó (grep toàn repo = 0 tham chiếu)
 * — view mồ côi trong bản .NET. Trang Next.js này giữ route để đối chiếu đủ,
 * dùng dữ liệu của action gần nhất: Organize/GetAuthOrganizeList?appid →
 * ISysApplicationDmnService — BLOCKED-NO-API.
 */
export default async function OrganizeApplicationsPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ứng dụng của cơ sở</h1>
      <p className="mt-1 text-sm text-slate-600">
        Xem các ứng dụng được cấp quyền cho một cơ sở (Organize/Applications). Danh sách gốc đọc qua domain service của
        Base Web .NET 5238, không có endpoint API cho BFF.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được danh sách ứng dụng của cơ sở"
        endpoint="Organize/GetAuthOrganizeList?appid → ISysApplicationDmnService.GetAuthedOrgListByAppId (Base Web 5238)"
        unlock="Dữ liệu nằm trong DB qua domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ trang này ở bản .NET."
      />
      <BlockedActionForm
        fields={[{ name: 'appid', label: 'Id ứng dụng (appid)', placeholder: 'Id ứng dụng cần xem cơ sở được cấp quyền' }]}
        submitLabel="Tải danh sách"
        kind="BLOCKED-NO-API"
        endpoint="Organize/GetAuthOrganizeList?appid → ISysApplicationDmnService (Base Web 5238)"
        unlock="Dữ liệu nằm trong DB qua domain service của Base Web .NET 5238, không có endpoint API cho BFF."
        hint="Trang gốc (Organize/Applications) chọn ứng dụng rồi liệt kê cơ sở được cấp quyền; nút tải ở portal mới chỉ hiện trạng thái chặn, không liệt kê giả."
      />
    </Shell>
  );
}
