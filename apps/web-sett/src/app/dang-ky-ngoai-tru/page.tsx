import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { RegistrationSearch } from '@/components/RegistrationSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /dang-ky-ngoai-tru — Đăng ký khám ngoại trú.
 * Gốc .NET: OutpatientRegController (Index + GetGridJson qua DmnService đọc
 * thẳng DB Sett — BLOCKED-NO-API cho đường ghi mới). NHƯNG danh sách chờ khám
 * hiển thị ở đây là DỮ LIỆU THẬT qua Sett.API 7002 (OutPatientRegistrationQuery,
 * không cần JWT — đã probe live). Form "ghi đăng ký mới" vẫn chặn thật vì ghi
 * mới cần Sett Web 5221.
 */
export default async function DangKyNgoaiTruPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký khám ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách chờ khám thật từ Sett.API; đăng ký mới (ghi vào mz_gh) chưa mở được vì cần Sett Web .NET.</p>
      <RegistrationSearch />
      <div className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Đăng ký khám mới</h2>
        <BlockedActionForm
          fields={[{"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}, {"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "ks", "label": "Khoa khám (ks)", "type": "text"}, {"name": "ys", "label": "Bác sĩ (ys)", "type": "text"}, {"name": "ghsj", "label": "Giờ đăng ký (ghsj)", "type": "date"}]}
          submitLabel="Đăng ký khám"
          kind="BLOCKED-NO-API"
          endpoint="DB Sett nội bộ — OutpatientReg / mz_gh (chỉ Sett Web 5221 ghi được)"
          unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint ghi đăng ký vào Sett.API 7002."
          hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
        />
      </div>
    </Shell>
  );
}
