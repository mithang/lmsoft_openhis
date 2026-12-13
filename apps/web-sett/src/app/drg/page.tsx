import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /drg — Tải lên DRG / JG.
 * Gốc .NET: DRGUploadController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tải lên DRG / JG</h1>
      <p className="mt-1 text-sm text-slate-600">Tải dữ liệu DRG / JG lên bảo hiểm (DRGUpload / JGUpload / DRGTradUpload).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — DRGUpload (tải lên DRG) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}, {"name": "kssj", "label": "Từ ngày (kssj)", "type": "date"}, {"name": "jssj", "label": "Đến ngày (jssj)", "type": "date"}, {"name": "scqk", "label": "Trạng thái tải lên (scqk)", "type": "text"}, {"name": "tradiNumber", "label": "Số giao dịch (tradiNumber)", "type": "text"}]}
        submitLabel="Tra cứu để tải lên"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — DRGUpload (tải lên DRG) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
