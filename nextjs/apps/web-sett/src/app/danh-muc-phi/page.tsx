import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-phi — Danh mục phí / Giá dịch vụ.
 * Gốc .NET: SysChargeItemController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục phí / Giá dịch vụ</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục phí / giá dịch vụ khám chữa bệnh (SysChargeItem / SysChargeCategory / SysChargeClassify).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — SysChargeItem (danh mục phí) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "sfxmmc", "label": "Tên khoản phí (sfxmmc)", "type": "text"}, {"name": "sfdl", "label": "Phân loại lớn (sfdl)", "type": "text"}, {"name": "sfxm", "label": "Mã khoản phí (sfxm)", "type": "text"}]}
        submitLabel="Tra cứu"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — SysChargeItem (danh mục phí) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
