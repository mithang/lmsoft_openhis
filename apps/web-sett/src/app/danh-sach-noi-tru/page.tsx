import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-sach-noi-tru — Danh sách bệnh nhân nội trú.
 * Gốc .NET: PatientInHosListController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách bệnh nhân nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách bệnh nhân đang nằm viện theo khu/buồng (PatientInHosList). Tra cứu thật theo mã/khám: xem trang Nhập viện.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — PatientInHosList (danh sách nội trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "xm", "label": "Họ tên (xm)", "type": "text"}, {"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}, {"name": "bq", "label": "Khu (bq)", "type": "text"}, {"name": "ksrq", "label": "Từ ngày (ksrq)", "type": "date"}, {"name": "jsrq", "label": "Đến ngày (jsrq)", "type": "date"}]}
        submitLabel="Tra cứu"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — PatientInHosList (danh sách nội trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
