import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { InHosPatientSearch } from '@/components/InHosPatientSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhap-vien — Nhập viện / Bệnh nhân nội trú.
 * Gốc .NET: InpatientController (Index + GetGridJson qua DmnService đọc thẳng
 * DB Sett — BLOCKED-NO-API cho đường ghi mới). Tra cứu bệnh nhân nội trú ở đây
 * là DỮ LIỆU THẬT qua Sett.API 7002 (InHosPatientQuery, không cần JWT).
 */
export default async function NhapVienPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhập viện / Bệnh nhân nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Tra cứu bệnh nhân nội trú thật từ Sett.API; làm thủ tục nhập viện mới (ghi vào zy_brjbxx) chưa mở được vì cần Sett Web .NET.</p>
      <InHosPatientSearch />
      <div className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Làm thủ tục nhập viện mới</h2>
        <BlockedActionForm
          fields={[{"name": "xm", "label": "Họ tên (xm)", "type": "text"}, {"name": "zjh", "label": "Số giấy tờ (zjh)", "type": "text"}, {"name": "bq", "label": "Khu (bq)", "type": "text"}, {"name": "cw", "label": "Giường (cw)", "type": "text"}, {"name": "ryrq", "label": "Ngày vào viện (ryrq)", "type": "date"}]}
          submitLabel="Nhập viện"
          kind="BLOCKED-NO-API"
          endpoint="DB Sett nội bộ — Inpatient / zy_brjbxx (chỉ Sett Web 5221 ghi được)"
          unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint nhập viện vào Sett.API 7002."
          hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
        />
      </div>
    </Shell>
  );
}
