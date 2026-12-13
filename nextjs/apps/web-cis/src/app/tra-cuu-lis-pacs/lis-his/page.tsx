import { Shell } from '@/components/Shell';
import { LisPacsBrowser } from '@/components/LisPacsBrowser';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-lis-pacs/lis-his — Danh mục HIS qua LIS (dot-72 #89).
 * 6 bảng HIS thật qua BFF /api/lis-pacs/* ← WebAPI.Manage 8016
 * POST api/lis/<Action> (app-token AuthCenter 8015, AppId CIS).
 * Tên chẩn đoán/phẫu thuật tiếng Trung giữ nguyên như API trả.
 * Cấu hình tab nằm trong LisPacsBrowser (client) — không truyền function
 * từ server component (Next.js cấm serialize function qua RSC boundary).
 */
export default async function LisHisPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục HIS qua LIS</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu danh mục HIS phục vụ LIS: khoa, bác sĩ, chẩn đoán, phẫu thuật, bệnh nhân và quan hệ khoa – nhân
        viên. Dữ liệu thật từ WebAPI.Manage 8016 qua BFF, chỉ đọc, 15 dòng/trang.
      </p>
      <div className="mt-4">
        <LisPacsBrowser variant="lis-his" testIdPrefix="lis-his" />
      </div>
    </Shell>
  );
}
