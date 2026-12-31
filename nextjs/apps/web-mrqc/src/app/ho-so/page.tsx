import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { PatientSearch } from '@/components/PatientSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ho-so — Trung tâm kiểm soát chất lượng (MedicalCenter/Index gốc).
 * dot-143 sửa F-MRQC-1: worklist thật từ MedicalCenterPatInfo qua Manage
 * 8016 (trước đây stub 503 lỗi thời). Chọn hồ sơ để mở cây văn bản, chẩn
 * đoán, y lệnh, cận lâm sàng, chấm điểm, gửi tin với cùng số nhập viện.
 */
export const metadata: Metadata = {
  title: 'Trung tâm kiểm soát chất lượng — MRQC | Viet HIS',
};

export default async function PatientListPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trung tâm kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách hồ sơ chờ kiểm soát chất lượng — dữ liệu thật từ hệ thống gốc. Chọn một hồ sơ để xem cây văn bản, chẩn đoán, y lệnh, cận lâm sàng,
        chấm điểm và gửi tin kiểm soát chất lượng.
      </p>
      <PatientSearch />
    </Shell>
  );
}
