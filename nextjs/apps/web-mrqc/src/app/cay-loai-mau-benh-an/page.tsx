import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BllxTree } from '@/components/BllxTree';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cay-loai-mau-benh-an — Cây loại mẫu bệnh án (dot-83 #86a, cây thật loại → mẫu).
 * Dữ liệu thật từ WebAPI.Manage 8016 qua app-token AuthCenter (BFF
 * /api/qc/cay-loai-mau gộp 6 loại `MedicalbllxRecord` + 14 mẫu
 * `MedicalblmbRecord`, ghép cây bằng mã loại Bllx — đã probe PASS dot-83:
 * loại 1 → 4 mẫu, 3 → 4 mẫu, 2 → 2 mẫu, yzd → 2 mẫu, 5 → 1 mẫu, 4 → 1 mẫu).
 * Chỉ đọc. Khác BFF dot-60 `/api/qc/cay-loai-mau-benh-an` (6 dòng phẳng).
 */
export const metadata: Metadata = {
  title: 'Cây loại mẫu bệnh án — MRQC | Viet HIS',
};

export default async function BllxTreePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cây loại mẫu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây loại bệnh án theo dữ liệu hệ thống gốc trả về, mỗi loại mở ra các mẫu bệnh án thuộc
        loại đó. Dữ liệu
        thật từ hệ thống gốc, kết nối bằng quyền truy cập của hệ thống — chỉ đọc, không ghi. Đường dẫn mẫu là dữ liệu gốc, hiển thị nguyên văn.
      </p>
      <BllxTree />
    </Shell>
  );
}
